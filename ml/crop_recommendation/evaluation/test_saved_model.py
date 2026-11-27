# -*- coding: utf-8 -*-
"""Phase 3 checks for the saved crop recommendation model.

    python ml/crop_recommendation/evaluation/test_saved_model.py

Verifies, with real assertions rather than claims:

1. the saved model loads,
2. prediction works with valid input,
3. the predicted crop label is one of the trained classes,
4. the held-out test rows were never used for fitting (no leakage),
5. the feature contract is enforced (missing column raises, column order is
   name-based so a reordered frame still predicts identically),
6. re-running training with the same seed reproduces the stored metrics
   byte-for-byte.

Exit code 0 = all checks passed, 1 = at least one failure.
"""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
from pathlib import Path

import joblib

ML_ROOT = Path(__file__).resolve().parents[2]
if str(ML_ROOT) not in sys.path:
    sys.path.insert(0, str(ML_ROOT))

from crop_recommendation.evaluation.evaluate import assert_no_leakage  # noqa: E402
from crop_recommendation.preprocessing.preprocess import (  # noqa: E402
    FEATURES,
    RAW_ZIP,
    TARGET,
    load_dataset,
)

CROP_ROOT = ML_ROOT / "crop_recommendation"
MODELS_DIR = CROP_ROOT / "models"
MODEL_PATH = MODELS_DIR / "crop_recommendation_rf.joblib"
TRAIN_SCRIPT = CROP_ROOT / "training" / "train.py"
PYTHON = sys.executable

results: list[tuple[str, bool, str]] = []


def check(name: str, condition: bool, detail: str = "") -> None:
    results.append((name, bool(condition), detail))
    print(f"  [{'PASS' if condition else 'FAIL'}] {name}" + (f" — {detail}" if detail else ""))


def main() -> int:
    print("=" * 72)
    print("Phase 3 — saved model checks")
    print("=" * 72)

    # ---- 1. model loads ---------------------------------------------------
    print("\n1. model loads")
    try:
        model = joblib.load(MODEL_PATH)
        check("model file loads", True, f"{type(model).__name__} from {MODEL_PATH.name}")
    except Exception as exc:  # pragma: no cover
        check("model file loads", False, repr(exc))
        return _summary()

    has_steps = hasattr(model, "named_steps") and {"preprocess", "classifier"} <= set(model.named_steps)
    check("model is a preprocess+classifier pipeline", has_steps)

    classes = list(model.classes_)
    check("model exposes 22 class labels", len(classes) == 22, f"got {len(classes)}")

    # ---- 2/3. prediction works and returns a valid label -------------------
    print("\n2. prediction with valid input")
    frame = load_dataset(RAW_ZIP)
    with open(MODELS_DIR / "split_indices.json", encoding="utf-8") as handle:
        split = json.load(handle)
    test_idx = split["test"]

    x_test = frame.loc[test_idx, FEATURES]
    y_test = frame.loc[test_idx, TARGET]

    try:
        predictions = model.predict(x_test)
        check("predict() runs on held-out rows", True, f"{len(predictions)} predictions")
    except Exception as exc:
        check("predict() runs on held-out rows", False, repr(exc))
        return _summary()

    valid = set(predictions) <= set(classes)
    check("every predicted label is a trained class", valid,
          f"distinct predictions: {len(set(predictions))}")

    single = model.predict(x_test.iloc[[0]])[0]
    check("single-row prediction returns a plain label",
          isinstance(single, str) and single in classes, repr(single))

    agreement = float((predictions == y_test.to_numpy()).mean())
    check("test agreement is reported honestly (not asserted to be perfect)",
          0.0 <= agreement <= 1.0, f"accuracy = {agreement:.4f} on {len(test_idx)} rows")

    # ---- 4. no leakage ----------------------------------------------------
    print("\n3. no training data leakage")
    try:
        assert_no_leakage(split, frame)
        check("train / validation / test indices are disjoint", True)
        check("no feature vector appears on both sides of the split", True)
    except AssertionError as exc:
        check("leakage assertions", False, str(exc))

    # ---- 5. feature contract ----------------------------------------------
    print("\n4. feature contract")
    check("documented feature order",
          FEATURES == ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"],
          ", ".join(FEATURES))

    row = x_test.iloc[[0]]
    base = model.predict(row)[0]
    shuffled = row[list(reversed(FEATURES))]
    check("column order is name-based (reordered frame predicts the same)",
          model.predict(shuffled)[0] == base, f"prediction {base!r}")

    missing = row.drop(columns=["ph"])
    try:
        model.predict(missing)
        check("missing feature raises instead of guessing", False, "no error raised")
    except Exception:
        check("missing feature raises instead of guessing", True)

    # The preprocessor selects columns by NAME, so a bare array (which has no
    # column names) is refused rather than silently read positionally.
    import numpy as np

    try:
        model.predict(np.asarray(row.to_numpy(), dtype=float))
        check("unnamed array input is refused (forces named columns)", False,
              "no error raised — position could be misread")
    except Exception:
        check("unnamed array input is refused (forces named columns)", True,
              "caller must supply columns named " + ", ".join(FEATURES))

    # ---- 6. reproducibility ------------------------------------------------
    print("\n5. reproducibility (re-runs training with the same seed)")
    stored = (MODELS_DIR / "metrics.json").read_bytes()
    with tempfile.TemporaryDirectory() as tmp:
        proc = subprocess.run(
            [PYTHON, str(TRAIN_SCRIPT), "--models-dir", tmp],
            capture_output=True,
            text=True,
            timeout=900,
        )
        check("training script re-runs successfully", proc.returncode == 0,
              proc.stderr.strip().splitlines()[-1] if proc.returncode else "")
        rerun = Path(tmp) / "metrics.json"
        if rerun.is_file():
            identical = rerun.read_bytes() == stored
            check("metrics.json is byte-identical across runs", identical,
                  "same seed -> same numbers" if identical else "outputs differ")
        else:
            check("metrics.json is byte-identical across runs", False, "rerun produced no metrics.json")

    # stored metrics must also match what evaluate.py wrote
    eval_metrics = CROP_ROOT / "evaluation" / "metrics.json"
    if eval_metrics.is_file():
        same = json.loads(eval_metrics.read_text(encoding="utf-8")) == json.loads(stored)
        check("evaluation/metrics.json equals models/metrics.json", same)

    return _summary()


def _summary() -> int:
    passed = sum(1 for _, ok, _ in results if ok)
    failed = len(results) - passed
    print("\n" + "=" * 72)
    print(f"result: {passed} passed, {failed} failed, {len(results)} total")
    print("=" * 72)
    if failed:
        for name, ok, detail in results:
            if not ok:
                print(f"  FAILED: {name} {detail}")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())

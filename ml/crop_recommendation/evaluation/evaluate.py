# -*- coding: utf-8 -*-
"""Evaluate the saved crop recommendation model on the held-out test rows.

    python ml/crop_recommendation/evaluation/evaluate.py

This script deliberately re-loads the persisted split indices rather than
re-splitting, so it scores exactly the rows the training script never fitted on.
It writes the full reports into ``ml/crop_recommendation/evaluation/`` and
cross-checks its numbers against ``models/metrics.json``.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import joblib

ML_ROOT = Path(__file__).resolve().parents[2]
if str(ML_ROOT) not in sys.path:
    sys.path.insert(0, str(ML_ROOT))

from crop_recommendation.evaluation.metrics import (  # noqa: E402
    compute_metrics,
    format_metrics_block,
    write_reports,
)
from crop_recommendation.preprocessing.preprocess import (  # noqa: E402
    FEATURES,
    RAW_ZIP,
    TARGET,
    load_dataset,
)

CROP_ROOT = ML_ROOT / "crop_recommendation"
MODELS_DIR = CROP_ROOT / "models"
EVAL_DIR = CROP_ROOT / "evaluation"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Evaluate the saved crop model.")
    parser.add_argument("--models-dir", type=Path, default=MODELS_DIR)
    parser.add_argument("--output-dir", type=Path, default=EVAL_DIR)
    return parser.parse_args()


def load_split_indices(path: Path) -> dict[str, list[int]]:
    with open(path, encoding="utf-8") as handle:
        return json.load(handle)


def assert_no_leakage(split: dict[str, list[int]], frame) -> None:
    """Fail loudly if any test row was used for fitting or selection."""
    train = set(split["train"])
    validation = set(split["validation"])
    test = set(split["test"])

    if train & validation:
        raise AssertionError("train and validation indices overlap")
    if train & test:
        raise AssertionError("train and test indices overlap — data leakage")
    if validation & test:
        raise AssertionError("validation and test indices overlap — data leakage")
    if train | validation | test != set(range(len(frame))):
        raise AssertionError("split indices do not cover the dataset exactly once")

    # Content-level check: no feature vector may appear on both sides.
    train_vectors = set(map(tuple, frame.loc[sorted(train), FEATURES].to_numpy()))
    test_vectors = set(map(tuple, frame.loc[sorted(test), FEATURES].to_numpy()))
    if train_vectors & test_vectors:
        raise AssertionError("identical feature vectors appear in train and test")


def main() -> int:
    args = parse_args()
    models_dir = Path(args.models_dir)
    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    model_path = models_dir / "crop_recommendation_rf.joblib"
    split_path = models_dir / "split_indices.json"

    print(f"loading model  -> {model_path}")
    model = joblib.load(model_path)
    print(f"  type: {type(model).__name__}")

    split = load_split_indices(split_path)
    frame = load_dataset(RAW_ZIP)
    labels = sorted(frame[TARGET].unique().tolist())

    assert_no_leakage(split, frame)
    print(
        f"leakage check  -> OK (train {len(split['train'])}, "
        f"validation {len(split['validation'])}, test {len(split['test'])} disjoint)"
    )

    test_idx = split["test"]
    x_test = frame.loc[test_idx, FEATURES]
    y_test = frame.loc[test_idx, TARGET]

    predictions = model.predict(x_test)
    metrics = compute_metrics(y_test, predictions, labels)

    print(f"\nheld-out test set ({len(test_idx)} rows):")
    print(format_metrics_block(metrics))

    write_reports(output_dir, y_test, predictions, labels, metrics)
    print(f"\nwrote -> {output_dir / 'metrics.json'}")
    print(f"wrote -> {output_dir / 'classification_report.txt'}")
    print(f"wrote -> {output_dir / 'confusion_matrix.csv'}")
    print(f"wrote -> {output_dir / 'confusion_matrix.png'}")

    stored_path = models_dir / "metrics.json"
    if stored_path.is_file():
        with open(stored_path, encoding="utf-8") as handle:
            stored = json.load(handle)
        if stored == metrics:
            print("\ncross-check -> evaluation metrics match models/metrics.json exactly")
        else:
            print("\ncross-check -> MISMATCH with models/metrics.json")
            return 1

    return 0


if __name__ == "__main__":
    raise SystemExit(main())

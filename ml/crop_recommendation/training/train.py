# -*- coding: utf-8 -*-
"""Reproducible training script for the crop recommendation baseline.

Run from anywhere:

    python ml/crop_recommendation/training/train.py

What it does
------------
1. Reads the audited CSV straight out of ``datasets/raw/Crop_recommendation.zip``.
2. Makes a stratified 60 / 20 / 20 train-validation-test split (positional
   indices are stored, so the test rows can never be re-selected differently).
3. Fits the preprocessing step on **training rows only**.
4. Picks hyper-parameters by macro F1 on the validation set.
5. Refits the winning pipeline on train + validation, then evaluates **once**
   on the untouched test set.
6. Saves the model, the fitted preprocessor, split indices, feature
   importances and metrics.

Nothing outside ``ml/crop_recommendation/`` is written to.
"""

from __future__ import annotations

import argparse
import json
import platform
import sys
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.ensemble import RandomForestClassifier
from sklearn.pipeline import Pipeline

# Allow running as a plain script from any working directory.
ML_ROOT = Path(__file__).resolve().parents[2]
if str(ML_ROOT) not in sys.path:
    sys.path.insert(0, str(ML_ROOT))

from crop_recommendation.evaluation.metrics import compute_metrics, format_metrics_block  # noqa: E402
from crop_recommendation.preprocessing.preprocess import (  # noqa: E402
    FEATURES,
    RANDOM_SEED,
    RAW_ZIP,
    TARGET,
    build_preprocessor,
    load_dataset,
    sha256_of,
    split_dataset,
)

MODELS_DIR = ML_ROOT / "crop_recommendation" / "models"

# Small, explicitly documented search space. Selected on the validation set only.
CANDIDATES: list[dict] = [
    {"n_estimators": 300, "max_depth": None, "min_samples_leaf": 1},
    {"n_estimators": 300, "max_depth": 16, "min_samples_leaf": 2},
    {"n_estimators": 500, "max_depth": None, "min_samples_leaf": 2},
    {"n_estimators": 500, "max_depth": 24, "min_samples_leaf": 1},
]
SELECTION_METRIC = "f1_macro"


def build_model(params: dict, seed: int) -> Pipeline:
    return Pipeline(
        steps=[
            ("preprocess", build_preprocessor()),
            (
                "classifier",
                RandomForestClassifier(
                    random_state=seed,
                    n_jobs=-1,
                    **params,
                ),
            ),
        ]
    )


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Train the crop recommendation baseline.")
    parser.add_argument("--seed", type=int, default=RANDOM_SEED, help="random seed")
    parser.add_argument(
        "--models-dir",
        type=Path,
        default=MODELS_DIR,
        help="where to write model artifacts",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    seed = args.seed
    models_dir = Path(args.models_dir)
    models_dir.mkdir(parents=True, exist_ok=True)

    print(f"seed: {seed}")
    print(f"data: {RAW_ZIP}")

    frame = load_dataset(RAW_ZIP)
    labels = sorted(frame[TARGET].unique().tolist())
    print(f"rows: {len(frame)}   features: {FEATURES}")
    print(f"classes: {len(labels)}")

    split = split_dataset(frame, seed=seed)
    for name, rows in split.items():
        print(f"  {name:<11} {len(rows):5d} rows")

    x_all = frame[FEATURES]
    y_all = frame[TARGET]

    train_idx, val_idx, test_idx = split["train"], split["validation"], split["test"]

    # --- 4. hyper-parameter selection on the validation set ----------------
    print("\nselecting hyper-parameters (fit on train, scored on validation):")
    selection: list[dict] = []
    best_params, best_score, best_model = None, -1.0, None

    for number, params in enumerate(CANDIDATES, start=1):
        candidate = build_model(params, seed)
        candidate.fit(x_all.iloc[train_idx], y_all.iloc[train_idx])

        val_pred = candidate.predict(x_all.iloc[val_idx])
        val_metrics = compute_metrics(y_all.iloc[val_idx], val_pred, labels)
        score = val_metrics[SELECTION_METRIC]

        selection.append({"candidate": number, "params": params, "validation_metrics": val_metrics})
        print(
            f"  #{number} {params} -> val {SELECTION_METRIC} {score:.4f} "
            f"(acc {val_metrics['accuracy']:.4f})"
        )

        if score > best_score:
            best_params, best_score, best_model = params, score, candidate

    print(f"selected: {best_params} ({SELECTION_METRIC} {best_score:.4f})")

    # --- 5. refit on train + validation, evaluate once on the test set -----
    refit_rows = np.concatenate([train_idx, val_idx])
    final_model = build_model(best_params, seed)
    final_model.fit(x_all.iloc[refit_rows], y_all.iloc[refit_rows])

    test_pred = final_model.predict(x_all.iloc[test_idx])
    test_metrics = compute_metrics(y_all.iloc[test_idx], test_pred, labels)

    print(f"\nheld-out test set ({len(test_idx)} rows):")
    print(format_metrics_block(test_metrics))

    # --- 6. persist -------------------------------------------------------
    model_path = models_dir / "crop_recommendation_rf.joblib"
    preprocessor_path = models_dir / "preprocessor.joblib"
    joblib.dump(final_model, model_path)
    joblib.dump(final_model.named_steps["preprocess"], preprocessor_path)

    split_path = models_dir / "split_indices.json"
    with open(split_path, "w", encoding="utf-8") as handle:
        json.dump({name: rows.tolist() for name, rows in split.items()}, handle, indent=2)
        handle.write("\n")

    importances = final_model.named_steps["classifier"].feature_importances_
    pd.DataFrame({"feature": FEATURES, "importance": importances}).sort_values(
        "importance", ascending=False
    ).to_csv(models_dir / "feature_importance.csv", index=False)

    # metrics.json carries no timestamp: two runs must be byte-identical.
    with open(models_dir / "metrics.json", "w", encoding="utf-8") as handle:
        json.dump(test_metrics, handle, indent=2, ensure_ascii=False, sort_keys=True)
        handle.write("\n")

    metadata = {
        "model_name": "crop_recommendation_random_forest",
        "created_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "random_seed": seed,
        "dataset": {
            "archive": str(RAW_ZIP.name),
            "sha256": sha256_of(RAW_ZIP),
            "rows_used": int(len(frame)),
            "source_rows": int(len(frame)),
            "classes": len(labels),
            "class_labels": labels,
        },
        "features": FEATURES,
        "target": TARGET,
        "feature_order_note": "Prediction inputs must be supplied as "
        "[N, P, K, temperature, humidity, ph, rainfall] in this exact order.",
        "split": {
            "strategy": "stratified, positional indices stored in split_indices.json",
            "train_rows": int(len(train_idx)),
            "validation_rows": int(len(val_idx)),
            "test_rows": int(len(test_idx)),
            "test_fraction": 0.20,
            "val_fraction_of_remainder": 0.25,
        },
        "preprocessing": (
            "StandardScaler fitted on training rows only; ColumnTransformer is bound "
            "to the explicit feature list so renamed or reordered columns raise."
        ),
        "model": {
            "type": "RandomForestClassifier",
            "selected_params": best_params,
            "selection_metric": SELECTION_METRIC,
            "selection_note": "candidates fitted on train, scored on validation; "
            "final model refitted on train+validation; test set touched once",
            "candidates": selection,
        },
        "test_metrics": test_metrics,
        "library_versions": {
            "python": platform.python_version(),
            "scikit-learn": sklearn.__version__,
            "numpy": np.__version__,
            "pandas": pd.__version__,
            "joblib": joblib.__version__,
        },
        "artifacts": {
            "model": model_path.name,
            "preprocessor": preprocessor_path.name,
            "split_indices": split_path.name,
            "feature_importance": "feature_importance.csv",
            "metrics": "metrics.json",
        },
    }
    with open(models_dir / "metadata.json", "w", encoding="utf-8") as handle:
        json.dump(metadata, handle, indent=2, ensure_ascii=False)
        handle.write("\n")

    print(f"\nsaved model        -> {model_path}")
    print(f"saved preprocessor -> {preprocessor_path}")
    print(f"saved metadata     -> {models_dir / 'metadata.json'}")
    print("\nnext: python ml/crop_recommendation/evaluation/evaluate.py")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

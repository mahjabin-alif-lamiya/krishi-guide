# -*- coding: utf-8 -*-
"""Data loading and preprocessing for the crop recommendation model.

Design notes
------------
* The source CSV is read straight out of the ZIP archive. Nothing is extracted
  to disk and the original archive is never modified.
* ``FEATURES`` is the single source of truth for column order. The saved
  preprocessor is a ``ColumnTransformer`` bound to that list, so a prediction
  request whose columns are missing or renamed fails loudly instead of being
  silently mis-ordered.
* ``split_dataset`` returns *positional* row indices. Nothing about the split
  is re-derived later, so the held-out test rows can never drift into training.
"""

from __future__ import annotations

import hashlib
import zipfile
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

# ---------------------------------------------------------------------------
# Contract: these seven columns, in this exact order, are what the model takes.
# ---------------------------------------------------------------------------
FEATURES: list[str] = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
TARGET: str = "label"

ML_ROOT = Path(__file__).resolve().parents[2]          # .../ml
RAW_ZIP = ML_ROOT / "datasets" / "raw" / "Crop_recommendation.zip"
CSV_MEMBER = "Crop_recommendation.csv"

RANDOM_SEED = 42
TEST_FRACTION = 0.20                                   # of the whole dataset
VAL_FRACTION_OF_REMAINDER = 0.25                       # -> 20% of the whole dataset


def sha256_of(path: Path) -> str:
    """Content hash of a file, used to record exactly which data was trained on."""
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def load_dataset(zip_path: Path = RAW_ZIP) -> pd.DataFrame:
    """Load the audited crop recommendation CSV directly from its archive.

    Returns a frame with exactly ``FEATURES + [TARGET]`` in that column order.
    Raises ``ValueError`` if the schema has drifted from what was audited.
    """
    zip_path = Path(zip_path)
    if not zip_path.is_file():
        raise FileNotFoundError(f"dataset archive not found: {zip_path}")

    with zipfile.ZipFile(zip_path) as archive:
        if CSV_MEMBER not in archive.namelist():
            raise FileNotFoundError(f"{CSV_MEMBER} is missing from {zip_path.name}")
        with archive.open(CSV_MEMBER) as handle:
            frame = pd.read_csv(handle)

    expected = FEATURES + [TARGET]
    missing = [column for column in expected if column not in frame.columns]
    if missing:
        raise ValueError(f"dataset is missing expected columns: {missing}")

    unexpected = [column for column in frame.columns if column not in expected]
    if unexpected:
        raise ValueError(f"dataset has unexpected columns (schema drift): {unexpected}")

    frame = frame[expected]

    if frame.isna().any().any():
        bad = frame.columns[frame.isna().any()].tolist()
        raise ValueError(f"dataset contains missing values in: {bad}")

    duplicates = int(frame.duplicated().sum())
    if duplicates:
        # Exact duplicate rows are a leakage route: they can land on both sides
        # of a split. Drop them and report honestly rather than silently.
        frame = frame.drop_duplicates().reset_index(drop=True)
        print(f"preprocess: dropped {duplicates} exact duplicate rows")

    conflicts = frame.groupby(FEATURES)[TARGET].nunique()
    if int((conflicts > 1).sum()):
        raise ValueError("identical feature vectors carry conflicting labels")

    return frame.reset_index(drop=True)


def build_preprocessor() -> ColumnTransformer:
    """Feature-order-safe preprocessing step.

    ``StandardScaler`` does not change Random Forest splits (trees are
    invariant to monotonic scaling); it is kept so the same saved preprocessor
    stays valid if a linear baseline is added later, and so scaling is always
    fitted on training rows only.
    """
    return ColumnTransformer(
        transformers=[("numeric", StandardScaler(), FEATURES)],
        remainder="drop",           # anything not in FEATURES is discarded
        verbose_feature_names_out=False,
    )


def split_dataset(
    frame: pd.DataFrame,
    seed: int = RANDOM_SEED,
    test_fraction: float = TEST_FRACTION,
    val_fraction_of_remainder: float = VAL_FRACTION_OF_REMAINDER,
) -> dict[str, np.ndarray]:
    """Stratified train / validation / test split as positional row indices.

    60% train, 20% validation, 20% test. The preprocessor and every
    hyper-parameter choice are fitted using train and validation only; the
    test indices are never used for fitting or selection.
    """
    if not 0.0 < test_fraction < 1.0:
        raise ValueError("test_fraction must be between 0 and 1")
    if not 0.0 < val_fraction_of_remainder < 1.0:
        raise ValueError("val_fraction_of_remainder must be between 0 and 1")

    labels = frame[TARGET]
    all_rows = np.arange(len(frame))

    train_val_rows, test_rows = train_test_split(
        all_rows,
        test_size=test_fraction,
        stratify=labels,
        random_state=seed,
    )

    train_rows, val_rows = train_test_split(
        train_val_rows,
        test_size=val_fraction_of_remainder,
        stratify=labels.iloc[train_val_rows],
        random_state=seed,
    )

    split = {
        "train": np.sort(train_rows),
        "validation": np.sort(val_rows),
        "test": np.sort(test_rows),
    }

    # Hard guarantees against leakage.
    assert len(set(split["train"]) & set(split["validation"])) == 0
    assert len(set(split["train"]) & set(split["test"])) == 0
    assert len(set(split["validation"]) & set(split["test"])) == 0
    assert len(set(split["train"]) | set(split["validation"]) | set(split["test"])) == len(frame)

    return split

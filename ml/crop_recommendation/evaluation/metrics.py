# -*- coding: utf-8 -*-
"""Metric computation and report writing, shared by training and evaluation.

Keeping this in one place means the numbers produced by ``training/train.py``
and by ``evaluation/evaluate.py`` are computed by exactly the same code, which
is what makes the reproducibility check meaningful.
"""

from __future__ import annotations

import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")  # headless: no display server is needed
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402
from sklearn.metrics import (  # noqa: E402
    accuracy_score,
    classification_report,
    confusion_matrix,
    precision_recall_fscore_support,
)


def compute_metrics(y_true, y_pred, labels: list[str]) -> dict:
    """Accuracy, precision, recall and F1 (macro and weighted) plus per-class detail."""
    y_true = np.asarray(y_true)
    y_pred = np.asarray(y_pred)

    precision_macro, recall_macro, f1_macro, _ = precision_recall_fscore_support(
        y_true, y_pred, labels=labels, average="macro", zero_division=0
    )
    precision_weighted, recall_weighted, f1_weighted, _ = precision_recall_fscore_support(
        y_true, y_pred, labels=labels, average="weighted", zero_division=0
    )

    report_dict = classification_report(
        y_true, y_pred, labels=labels, output_dict=True, zero_division=0
    )

    return {
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "precision_macro": float(precision_macro),
        "recall_macro": float(recall_macro),
        "f1_macro": float(f1_macro),
        "precision_weighted": float(precision_weighted),
        "recall_weighted": float(recall_weighted),
        "f1_weighted": float(f1_weighted),
        "support": int(len(y_true)),
        "per_class": {
            label: {
                "precision": float(report_dict[label]["precision"]),
                "recall": float(report_dict[label]["recall"]),
                "f1-score": float(report_dict[label]["f1-score"]),
                "support": int(report_dict[label]["support"]),
            }
            for label in labels
        },
        "confusion_matrix": confusion_matrix(y_true, y_pred, labels=labels).tolist(),
    }


def write_reports(output_dir: Path, y_true, y_pred, labels: list[str], metrics: dict) -> None:
    """Write metrics.json, classification_report.txt and confusion_matrix.{csv,png}."""
    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    # metrics.json deliberately carries no timestamp so byte-comparison is a
    # valid reproducibility test.
    with open(output_dir / "metrics.json", "w", encoding="utf-8") as handle:
        json.dump(metrics, handle, indent=2, ensure_ascii=False, sort_keys=True)
        handle.write("\n")

    report_text = classification_report(
        y_true, y_pred, labels=labels, zero_division=0, digits=4
    )
    with open(output_dir / "classification_report.txt", "w", encoding="utf-8") as handle:
        handle.write(report_text)

    matrix = np.asarray(metrics["confusion_matrix"])
    frame = pd.DataFrame(matrix, index=labels, columns=labels)
    frame.index.name = "actual"
    frame.to_csv(output_dir / "confusion_matrix.csv")

    _save_confusion_matrix_png(matrix, labels, output_dir / "confusion_matrix.png")


def _save_confusion_matrix_png(matrix: np.ndarray, labels: list[str], path: Path) -> None:
    size = max(10.0, 0.45 * len(labels) + 4.0)
    fig, axis = plt.subplots(figsize=(size, size * 0.9))
    image = axis.imshow(matrix, interpolation="nearest", cmap="Blues")
    fig.colorbar(image, ax=axis, fraction=0.046, pad=0.04)

    axis.set(
        xticks=np.arange(len(labels)),
        yticks=np.arange(len(labels)),
        xticklabels=labels,
        yticklabels=labels,
        ylabel="Actual",
        xlabel="Predicted",
        title="Crop recommendation — confusion matrix (held-out test set)",
    )
    plt.setp(axis.get_xticklabels(), rotation=45, ha="right", rotation_mode="anchor", fontsize=8)
    plt.setp(axis.get_yticklabels(), fontsize=8)

    threshold = matrix.max() / 2.0 if matrix.size else 0
    for row in range(matrix.shape[0]):
        for col in range(matrix.shape[1]):
            if matrix[row, col]:
                axis.text(
                    col, row, str(matrix[row, col]),
                    ha="center", va="center",
                    color="white" if matrix[row, col] > threshold else "black",
                    fontsize=6,
                )

    fig.tight_layout()
    fig.savefig(path, dpi=140)
    plt.close(fig)


def format_metrics_block(metrics: dict) -> str:
    """Human-readable summary used in stdout."""
    return "\n".join(
        [
            f"  accuracy            {metrics['accuracy']:.4f}",
            f"  precision (macro)   {metrics['precision_macro']:.4f}",
            f"  recall    (macro)   {metrics['recall_macro']:.4f}",
            f"  f1        (macro)   {metrics['f1_macro']:.4f}",
            f"  precision (weighted) {metrics['precision_weighted']:.4f}",
            f"  recall    (weighted) {metrics['recall_weighted']:.4f}",
            f"  f1        (weighted) {metrics['f1_weighted']:.4f}",
            f"  rows evaluated      {metrics['support']}",
        ]
    )

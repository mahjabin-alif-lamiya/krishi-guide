import json
import sys
import zipfile
from pathlib import Path

import joblib
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from preprocessing.prepare import ARCHIVE, CLASSES, MANIFEST, ROOT
from training.train import MODEL, load_rows


def main():
    splits = json.loads(MANIFEST.read_text(encoding="utf-8"))["splits"]
    seen = set()
    for rows in splits.values():
        paths = {path for row in rows for path in row["group"]}
        if paths & seen:
            raise ValueError("Image group occurs in more than one split")
        seen.update(paths)

    with zipfile.ZipFile(ARCHIVE) as archive:
        test_x, test_y = load_rows(archive, splits["test"])
    prediction = joblib.load(MODEL).predict(test_x)
    labels = list(range(len(CLASSES)))
    report = {
        "test_count": len(test_y),
        "accuracy": accuracy_score(test_y, prediction),
        "classification": classification_report(test_y, prediction, labels=labels,
                                                  target_names=CLASSES, zero_division=0, output_dict=True),
        "confusion_labels": CLASSES,
        "confusion_matrix": confusion_matrix(test_y, prediction, labels=labels).tolist(),
    }
    (ROOT / "evaluation/test_metrics.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()

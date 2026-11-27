import json
import sys
import zipfile
from pathlib import Path

import joblib
import numpy as np
from PIL import ImageOps
from sklearn.metrics import f1_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from preprocessing.prepare import ARCHIVE, CLASSES, MANIFEST, ROOT, SIZE, decode, resize

MODEL = ROOT / "models/crop_detection.joblib"
MAPPING = ROOT / "models/classes.json"
CELL_SIZE = 12
BINS = 9


def gradient_features(image):
    gray = np.asarray(image.convert("L"), dtype=np.float32) / 255
    dy, dx = np.gradient(gray)
    magnitude = np.hypot(dx, dy)
    directions = (np.arctan2(dy, dx) % np.pi * (BINS / np.pi)).astype(int) % BINS
    cells = SIZE // CELL_SIZE
    histograms = np.zeros((cells, cells, BINS))
    for row in range(cells):
        for col in range(cells):
            cell = np.s_[row * CELL_SIZE:(row + 1) * CELL_SIZE,
                         col * CELL_SIZE:(col + 1) * CELL_SIZE]
            histograms[row, col] = np.bincount(
                directions[cell].ravel(), weights=magnitude[cell].ravel(), minlength=BINS
            )
    blocks = []
    for row in range(cells - 1):
        for col in range(cells - 1):
            block = histograms[row:row + 2, col:col + 2].ravel()
            blocks.append(block / max(np.linalg.norm(block), 1e-8))
    return np.concatenate(blocks)


def features(image):
    resized = resize(image)
    hsv = np.asarray(resized.convert("HSV"))
    parts = [gradient_features(resized)]
    regions = [hsv]
    half = SIZE // 2
    regions.extend(hsv[y:y + half, x:x + half] for y in (0, half) for x in (0, half))
    for region in regions:
        for channel in range(3):
            histogram = np.histogram(region[:, :, channel], bins=12, range=(0, 256))[0]
            parts.append(histogram / histogram.sum())
    return np.concatenate(parts)


def load_rows(archive, rows, augment=False):
    inputs, labels = [], []
    for row in rows:
        image, _ = decode(archive.read(row["image"]))
        variants = (image, ImageOps.mirror(image)) if augment else (image,)
        inputs.extend(features(variant) for variant in variants)
        labels.extend([CLASSES.index(row["label"])] * len(variants))
    return np.asarray(inputs), np.asarray(labels)


def main():
    splits = json.loads(MANIFEST.read_text(encoding="utf-8"))["splits"]
    with zipfile.ZipFile(ARCHIVE) as archive:
        train_x, train_y = load_rows(archive, splits["train"], augment=True)
        val_x, val_y = load_rows(archive, splits["validation"])
    trials = []
    best_model = None
    best_score = -1
    for c in (0.5, 2, 8):
        model = make_pipeline(StandardScaler(), SVC(C=c, kernel="rbf"))
        model.fit(train_x, train_y)
        score = f1_score(val_y, model.predict(val_x), average="macro", zero_division=0)
        trials.append({"C": c, "validation_macro_f1": score})
        if score > best_score:
            best_model, best_score = model, score

    joblib.dump(best_model, MODEL, compress=3)
    MAPPING.write_text(json.dumps(dict(enumerate(CLASSES)), indent=2) + "\n", encoding="utf-8")
    report = {"training_examples_with_augmentation": len(train_y), "trials": trials,
              "selected_C": best_model["svc"].C, "validation_macro_f1": best_score}
    (ROOT / "evaluation/training.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()

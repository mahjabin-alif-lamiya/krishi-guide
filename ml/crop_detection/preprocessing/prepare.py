import hashlib
import io
import json
import zipfile
from collections import Counter
from pathlib import Path, PurePosixPath

import numpy as np
from PIL import Image, ImageOps
from sklearn.model_selection import train_test_split

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = ROOT.parent / "datasets/raw/Agriculture_crop_images.zip"
MANIFEST = ROOT / "datasets/splits.json"
CLASSES = ("jute", "maize", "rice")
SEED = 42
SIZE = 96
EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp", ".gif", ".jfif"}


def decode(raw):
    with Image.open(io.BytesIO(raw)) as source:
        return ImageOps.exif_transpose(source).convert("RGB"), source.format


def resize(image):
    return ImageOps.pad(image, (SIZE, SIZE), Image.Resampling.BILINEAR, color=(127, 127, 127))


def fingerprints(image):
    gray = image.convert("L")
    hashes = []
    for _ in range(4):
        for variant in (gray, ImageOps.mirror(gray)):
            pixels = np.asarray(variant.resize((9, 8), Image.Resampling.LANCZOS))
            bits = np.packbits(pixels[:, 1:] > pixels[:, :-1])
            hashes.append(int.from_bytes(bits.tobytes(), "big"))
        gray = gray.transpose(Image.Transpose.ROTATE_90)
    return hashes


def split_groups(records):
    groups = []
    for path, label, digest, hashes in records:
        group = [(path, label, digest, hashes)]
        unmatched = []
        for other in groups:
            if any(
                digest == candidate_digest
                or min((a ^ b).bit_count() for a in hashes for b in candidate_hashes) <= 6
                for _, _, candidate_digest, candidate_hashes in other
            ):
                group.extend(other)
            else:
                unmatched.append(other)
        groups = unmatched + [group]

    eligible = []
    conflicts = []
    for group in groups:
        paths = sorted(row[0] for row in group)
        labels = {row[1] for row in group}
        if len(labels) != 1:
            conflicts.append(paths)
        else:
            eligible.append({"image": paths[0], "label": labels.pop(), "group": paths})

    eligible.sort(key=lambda row: row["image"])
    development, test = train_test_split(
        eligible, test_size=0.2, random_state=SEED, stratify=[x["label"] for x in eligible]
    )
    train, validation = train_test_split(
        development, test_size=0.25, random_state=SEED, stratify=[x["label"] for x in development]
    )
    return {"train": train, "validation": validation, "test": test}, conflicts


def main():
    folders, formats, pixel_counts, byte_counts = (Counter() for _ in range(4))
    records, unreadable, other_files = [], [], []
    with zipfile.ZipFile(ARCHIVE) as archive:
        for name in sorted(archive.namelist()):
            if name.endswith("/"):
                continue
            path = PurePosixPath(name)
            if path.suffix.lower() not in EXTENSIONS:
                other_files.append(name)
                continue
            folders[str(path.parent)] += 1
            try:
                raw = archive.read(name)
                image, fmt = decode(raw)
            except (OSError, ValueError, zipfile.BadZipFile):
                unreadable.append(name)
                continue
            formats[fmt] += 1
            digest = hashlib.sha256(str(image.size).encode() + image.tobytes()).hexdigest()
            pixel_counts[digest] += 1
            byte_counts[hashlib.sha256(raw).hexdigest()] += 1
            if len(path.parts) == 3 and path.parts[0] == "crop_images" and path.parts[1] in CLASSES:
                records.append((name, path.parts[1], digest, fingerprints(image)))

    splits, conflicts = split_groups(records)
    with ARCHIVE.open("rb") as archive_file:
        archive_sha256 = hashlib.file_digest(archive_file, "sha256").hexdigest()
    report = {
        "archive_sha256": archive_sha256,
        "seed": SEED,
        "classes": CLASSES,
        "resize": SIZE,
        "images_by_folder": dict(folders),
        "formats": dict(formats),
        "unreadable": unreadable,
        "non_image_files": other_files,
        "pixel_duplicate_extras": sum(n - 1 for n in pixel_counts.values()),
        "pixel_duplicate_groups": sum(n > 1 for n in pixel_counts.values()),
        "byte_duplicate_extras": sum(n - 1 for n in byte_counts.values()),
        "selected_originals": dict(Counter(row[1] for row in records)),
        "excluded_conflicting_groups": conflicts,
        "split_counts": {name: dict(Counter(row["label"] for row in rows)) for name, rows in splits.items()},
        "splits": splits,
    }
    MANIFEST.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({key: value for key, value in report.items() if key != "splits"}, indent=2))


if __name__ == "__main__":
    main()

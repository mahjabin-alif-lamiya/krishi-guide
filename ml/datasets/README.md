# Krishi Guide — ML Dataset Audit

**Audited:** 2026-11-27
**Scope:** Phase 1 only — dataset inspection. No dataset was extracted, re-packed, modified or deleted. Both original ZIP files were read in place and are unchanged.

```text
ml/datasets/raw/
├── Crop_recommendation.zip          63.7 KB    (tabular — crop recommendation)
└── Agriculture_crop_images.zip      61.1 MB    (images — crop detection, LATER phase)
```

Both archives passed `zipfile.testzip()` — **no corrupt entries**.

---

## 1. Crop_recommendation.zip

### 1.1 Contents

| Item | Value |
|---|---|
| Entries | 1 (`Crop_recommendation.csv`) |
| Size on disk | 63.7 KB |
| Rows | **2200** |
| Columns | **8** (7 features + 1 label) |
| Missing values | **0** in every column |
| Duplicate rows | **0** |
| Constant columns | none |

### 1.2 Columns and feature order

Exact column order as stored in the CSV — this is the required prediction input order:

| # | Column | dtype | Min | Max | Notes |
|---|---|---|---|---|---|
| 0 | `N` | int64 | 0 | 140 | Nitrogen |
| 1 | `P` | int64 | 5 | 145 | Phosphorus |
| 2 | `K` | int64 | 5 | 205 | Potassium |
| 3 | `temperature` | float64 | 8.826 | 43.675 | °C |
| 4 | `humidity` | float64 | 14.258 | 99.982 | % |
| 5 | `ph` | float64 | 3.505 | 9.935 | pH |
| 6 | `rainfall` | float64 | 20.211 | 298.560 | mm |
| 7 | `label` | str | — | — | target, 22 classes |

`temperature`, `humidity`, `ph`, `rainfall` are continuous (2200 distinct values each).
`N`, `P`, `K` are integer counts.

### 1.3 Classes

**22 classes, exactly 100 rows each — perfectly balanced (imbalance ratio 1.000).**

`rice`, `maize`, `chickpea`, `kidneybeans`, `pigeonpeas`, `mothbeans`, `mungbean`,
`blackgram`, `lentil`, `pomegranate`, `banana`, `mango`, `grapes`, `watermelon`,
`muskmelon`, `apple`, `orange`, `papaya`, `coconut`, `cotton`, `jute`, `coffee`

### 1.4 Data quality checks

| Check | Result |
|---|---|
| Missing values | 0 |
| Fully duplicate rows | 0 |
| Identical feature vectors (ignoring label) | 0 |
| Same features with conflicting labels | 0 |
| Constant / near-constant columns | none |
| Single feature that alone separates all classes | no — feature ranges overlap between classes |

### 1.5 ⚠ Critical finding: the CSV is sorted by label

Rows arrive in **22 contiguous label blocks** (first rows are all `rice`, last rows all `coffee`).

A naive `train_test_split(..., shuffle=False)` would put only a few classes in the test set
and produce meaningless metrics. **The training script must shuffle and stratify by `label`.**

### 1.6 Limitations

- The file carries **no provenance metadata** (no source URL, licence, collection method or date).
  Treat it as an unverified public dataset; do not present its outputs as agronomic advice.
- Feature ranges are wide and there are no outliers to remove, but the dataset is small
  (2200 rows / 22 classes = 100 per class), so per-class test support will be ~20 rows.
- `N`, `P`, `K` are given as bare numbers with no unit or soil-test method. The model must
  treat them as unitless inputs; do not label them with units in the UI.

---

## 2. Agriculture_crop_images.zip

> **Not trained in this phase.** Recorded here so Phase 2 (Crop Detection) starts from facts.

### 2.1 Top-level structure

```text
Agriculture_crop_images.zip
├── Crop_details.csv                    999 rows — labels for a subset of images
├── crop_images/          201 images    jute/ maize/ rice/ sugarcane/ wheat/  (40–41 each)
├── kag2/                 804 images    jute/ maize/ rice/ sugarcane/ wheat/  (160–164 each)
├── some_more_images/      50 images    some_more_images/{Wheat,jute,maize,rice,sugarcane}/ 10 each
└── test_crop_image/      45 images     flat folder, descriptive filenames
                                         ------------------------------------------------
                       1100 images + 1 CSV + directories = 1107 zip entries
```

### 2.2 File formats

| Item | Value |
|---|---|
| Image files | 1100 |
| Extensions | `.jpeg` 1006, `.jpg` 94 |
| Zero-byte files | 0 |
| Decode failures (PIL) | **0** |
| Colour modes | RGB 1099, RGBA 1 |
| Distinct resolutions | 79 — dominant is **224×224 (1005 of 1100)** |
| Extension/content mismatch | **1** — `some_more_images/.../maize/maize049a.jpg` is actually PNG |
| Duplicate filenames | none |

Largest files: `sugarcane` up to 5.6 MB, `maize` up to 1.9 MB, `Wheat` up to 1.5 MB —
resize before training.

### 2.3 Class folders as stored

| Folder | Images |
|---|---|
| `jute` | 210 |
| `maize` | 210 |
| `rice` | 210 |
| `sugarcane` | 210 |
| `wheat` | 205 |
| `Wheat` | 10 |
| `test_crop_image` | 45 |
| **Total** | **1100** |

**Real classes: 5** — `jute`, `maize`, `rice`, `sugarcane`, `wheat`.

Issues to handle before any training:

1. **Case collision:** `Wheat` (10 images, in `some_more_images/`) must be merged into `wheat`.
2. **`test_crop_image` is not a class.** It is a flat folder of 45 images with descriptive
   filenames (`jute-field.jpg`, `maize corn set2.jpg`, …). Do not treat it as a 6th class.
3. **Raw folder counts look imbalanced (ratio 21.0 = 210 vs 10)** — but that is an artefact of
   the three roots being different collections, not genuine imbalance (see 2.5).

### 2.4 Crop_details.csv

| Item | Value |
|---|---|
| Rows | 999 |
| Columns | `Unnamed: 0`, `path`, `crop`, `croplabel` |
| Missing values | 0 |
| Duplicate `path` values | 0 |
| Paths found in the ZIP | **999 / 999** |
| Zip images not covered by the CSV | 101 (= `some_more_images` 50 + `test_crop_image` 45 + 6 from `crop_images`/`kag2`) |

Label mapping stored in the CSV:

| `croplabel` | `crop` | rows |
|---|---|---|
| 0 | jute | 199 |
| 1 | maize | 199 |
| 2 | rice | 199 |
| 3 | sugarcane | 199 |
| 4 | wheat | 203 |

CSV paths are Kaggle-style (`/kaggle/input/kag2/...`) and do **not** match ZIP paths directly;
they must be resolved by class folder + filename.

Note: `path` is unique but only **798 distinct basenames** exist across the 999 rows, because
`crop_images/` and `kag2/` share 201 filenames.

### 2.5 Duplicate content (SHA-1 over raw bytes)

| Measure | Count |
|---|---|
| Image files in ZIP | 1100 |
| **Unique contents** | **788** |
| Redundant copies | **312** |
| Duplicate groups, same class | 300 |
| Duplicate groups, cross class | **1** (`jute` ↔ `test_crop_image`) |

Root overlap (unique content, not filenames):

| Root | Unique contents present | Exclusive to this root |
|---|---|---|
| `kag2` | 695 | 497 |
| `some_more_images` | 49 | 48 |
| `test_crop_image` | 45 | 44 |
| `crop_images` | 198 | **0** |

`crop_images/` is **fully contained in `kag2/`** — all 201 filenames are shared and it adds no
new content. It can be dropped without losing anything.

### 2.6 Usable labelled set (what Phase 2 should actually use)

Restricting to CSV-labelled paths and de-duplicating by content:

| Class | Unique images |
|---|---|
| wheat | 147 |
| jute | 142 |
| sugarcane | 135 |
| rice | 134 |
| maize | 133 |
| **Total** | **691** |

- All 999 CSV paths resolve to `.jpeg` files; **0 unresolved**.
- **0 hashes shared across class folders** → no label conflicts in the usable set.
- Imbalance ratio after de-duplication: **1.11** (147 / 133) — effectively balanced.

Additional unlabelled material available later:

- 44 contents found only in `test_crop_image` (45 minus 1 that duplicates a `jute` image).
- 48 contents found only in `some_more_images` — these have folder-derived labels but no CSV row.

### 2.7 Limitations

- No provenance, licence or capture conditions recorded for any image.
- 79 distinct resolutions; the CSV does not record how images were captured or resized.
- `test_crop_image` filenames imply classes but carry **no authoritative label** — do not
  assign labels from filenames without owner approval.
- 1 image is PNG data with a `.jpg` extension and 1 image is RGBA; both must be normalised.
- The dataset is small (691 unique labelled images ≈ 138 per class), so a deep model will
  overfit; expect a classical/CNN baseline with heavy augmentation, and report real numbers only.

---

## 3. Summary

| | Crop Recommendation | Crop Detection |
|---|---|---|
| Archive | `Crop_recommendation.zip` | `Agriculture_crop_images.zip` |
| Type | tabular CSV | images + label CSV |
| Raw size | 63.7 KB | 61.1 MB |
| Raw rows / files | 2200 rows | 1100 images |
| Usable after cleaning | **2200 rows** | **691 images** |
| Classes | 22 (balanced 100 each) | 5 (balanced, ratio 1.11) |
| Missing data | none | none |
| Duplicates | none | 312 redundant copies |
| Corrupt files | none | none (0 decode failures) |
| Blocking issue | **sorted by label — must shuffle/stratify** | `Wheat`/`wheat` case merge; drop `test_crop_image` from training |
| Status | audited, ready for Phase 2 | audited, **training not started (awaiting approval)** |

## 4. Handling rules used during this audit

- Both ZIPs opened read-only; **no extraction to disk, no re-zip, no modification, no deletion**.
- Duplicate detection by SHA-1 of raw bytes rather than extracting copies.
- Nothing in this file is an estimated, rounded-up or invented figure; every number comes from
  a direct read of the two archives.

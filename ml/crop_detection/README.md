# Crop Detection

This CPU baseline classifies jute, maize and rice. It uses images from the archive's `crop_images/` directory. The other two labeled classes, wheat and sugarcane, remain in the archive. The derived `kag2/` images, the additional labeled folder, and the flat `test_crop_image/` folder were excluded.

From the repository root, run these commands with Python 3.11+ and Pillow, NumPy, scikit-learn and joblib available.

```powershell
python -B ml/crop_detection/preprocessing/prepare.py
python -B ml/crop_detection/training/train.py
python -B ml/crop_detection/evaluation/evaluate.py
```

Preprocessing reads the ZIP in place and writes the audit and split manifest to `datasets/splits.json`. Within the selected classes, exact pixel hashes and 64-bit difference hashes group suspected copies, including rotated or mirrored variants. Groups spanning labels are excluded conservatively. The hash check can group visually similar images and can miss edits such as substantial crops. One representative per remaining group is assigned to a stratified split with seed 42.

The feature extractor pads images to 96 × 96, computes normalized local gradient histograms and extracts normalized HSV histograms. Training adds mirrored images only to the training split. The feature scaler is fitted on training data and the SVM regularization parameter is selected on validation macro F1. The evaluation script reloads the saved model and scores the held-out split.

The model and label mapping are in `models/`. To generate input vectors for the saved model, use `features` in `training/train.py`. Load joblib artifacts only from trusted sources. Validation and test results are in `evaluation/`. The test split comes from the same source archive, so these results give no measurement of performance on independent farm photos or on other crops.

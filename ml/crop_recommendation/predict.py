"""Run inference with the project's saved crop recommendation pipeline."""

import json
import sys
from pathlib import Path

import joblib
import pandas as pd


MODEL_PATH = Path(__file__).resolve().parent / "models" / "crop_recommendation_rf.joblib"
FEATURES = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]


def predict(values):
    # The trusted local artifact already includes the fitted preprocessing step.
    pipeline = joblib.load(MODEL_PATH)
    if list(pipeline.feature_names_in_) != FEATURES:
        raise ValueError("Saved model has an unexpected input schema")

    row = pd.DataFrame([[values[name] for name in FEATURES]], columns=FEATURES)
    return {"crop": str(pipeline.predict(row)[0])}


if __name__ == "__main__":
    print(json.dumps(predict(json.loads(sys.argv[1]))))

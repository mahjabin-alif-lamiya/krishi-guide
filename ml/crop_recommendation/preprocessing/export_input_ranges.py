"""Export observed crop ranges from the rows used to fit the saved model."""

import json
from pathlib import Path

from preprocess import FEATURES, RAW_ZIP, TARGET, load_dataset, sha256_of


def main():
    module = Path(__file__).resolve().parents[1]
    models = module / "models"
    metadata = json.loads((models / "metadata.json").read_text(encoding="utf-8"))
    if sha256_of(RAW_ZIP) != metadata["dataset"]["sha256"]:
        raise ValueError("Dataset does not match the saved model metadata")
    split = json.loads((models / "split_indices.json").read_text(encoding="utf-8"))
    fitted = load_dataset(RAW_ZIP).iloc[split["train"] + split["validation"]]
    ranges = {
        crop: {
            name: [float(group[name].min()), float(group[name].max())]
            for name in FEATURES
        }
        for crop, group in fitted.groupby(TARGET)
    }
    output = module.parents[1] / "src/data/cropAdvisorRanges.json"
    output.write_text(json.dumps(ranges, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()

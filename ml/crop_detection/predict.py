import io
import json
import sys

import joblib
from PIL import Image, UnidentifiedImageError

from preprocessing.prepare import decode
from training.train import MAPPING, MODEL, features

MAX_BYTES = 4 * 1024 * 1024
MAX_PIXELS = 20_000_000
FORMATS = {"image/jpeg": "JPEG", "image/png": "PNG", "image/webp": "WEBP"}


def predict(raw, media_type):
    try:
        with Image.open(io.BytesIO(raw)) as source:
            if source.format != FORMATS[media_type]:
                return {"error": "unsupported_image"}
            if source.width * source.height > MAX_PIXELS:
                return {"error": "image_too_large"}
            if getattr(source, "n_frames", 1) != 1:
                return {"error": "unsupported_image"}
            source.verify()
        image, _ = decode(raw)
    except Image.DecompressionBombError:
        return {"error": "image_too_large"}
    except (UnidentifiedImageError, OSError, ValueError, SyntaxError):
        return {"error": "invalid_image"}

    model = joblib.load(MODEL)
    classes = json.loads(MAPPING.read_text(encoding="utf-8"))
    label = str(model.predict([features(image)])[0])
    return {"prediction": {"crop": classes[label]}}


if __name__ == "__main__":
    raw = sys.stdin.buffer.read(MAX_BYTES + 1)
    result = {"error": "image_too_large"} if len(raw) > MAX_BYTES else predict(raw, sys.argv[1])
    print(json.dumps(result))

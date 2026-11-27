import json
import math
import sys
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

ML_ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ML_ROOT))
sys.path.insert(0, str(ML_ROOT / "crop_detection"))

from crop_detection.predict import predict as predict_crop_image  # noqa: E402
from crop_recommendation.predict import FEATURES, predict as predict_crop_advisor  # noqa: E402

MAX_IMAGE_BYTES = 4 * 1024 * 1024
MAX_ADVISOR_BODY_BYTES = 16 * 1024
IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)


def error(code, status):
    return JSONResponse({"error": code}, status_code=status,
                        headers={"Cache-Control": "no-store"})


@app.post("/crop-advisor")
async def crop_advisor(request: Request):
    raw = await request.body()
    if len(raw) > MAX_ADVISOR_BODY_BYTES:
        return error("invalid_request", 413)
    try:
        values = json.loads(raw)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return error("invalid_request", 400)
    if not isinstance(values, dict):
        return error("invalid_request", 400)
    if set(values) != set(FEATURES):
        return error("invalid_inputs", 400)
    if any(isinstance(values[name], bool) or
           not isinstance(values[name], (int, float)) or
           not math.isfinite(values[name]) for name in FEATURES):
        return error("invalid_inputs", 400)
    try:
        result = predict_crop_advisor(values)
    except Exception:
        return error("prediction_unavailable", 503)
    if not isinstance(result.get("crop"), str) or not result["crop"].strip():
        return error("prediction_unavailable", 503)
    return JSONResponse(result, headers={"Cache-Control": "no-store"})


@app.post("/crop-detection")
async def crop_detection(request: Request):
    media_type = request.headers.get("content-type", "").split(";", 1)[0].strip().lower()
    if media_type not in IMAGE_TYPES:
        return error("unsupported_image", 415)
    try:
        declared_size = int(request.headers.get("content-length", "0"))
    except ValueError:
        return error("invalid_image", 400)
    if declared_size > MAX_IMAGE_BYTES:
        return error("image_too_large", 413)
    raw = await request.body()
    if not raw:
        return error("invalid_image", 400)
    if len(raw) > MAX_IMAGE_BYTES:
        return error("image_too_large", 413)
    try:
        result = predict_crop_image(raw, media_type)
    except Exception:
        return error("prediction_unavailable", 503)
    statuses = {
        "invalid_image": 400,
        "unsupported_image": 415,
        "image_too_large": 413,
    }
    if result.get("error"):
        code = result["error"]
        return error(code, statuses.get(code, 503))
    if not isinstance(result.get("prediction", {}).get("crop"), str):
        return error("prediction_unavailable", 503)
    return JSONResponse(result, headers={"Cache-Control": "no-store"})

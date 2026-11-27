import { execFile } from "node:child_process";
import path from "node:path";
import { imageTypes, maxImageBytes } from "../../../lib/cropDetectionUpload";
import { callMlService } from "../../../lib/mlService";

export const runtime = "nodejs";

const worker = path.join(process.cwd(), "ml/crop_detection/predict.py");
let active = 0;

function reply(data, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

function error(code, status) {
  return reply({ error: { code } }, status);
}

function predict(image, type) {
  if (process.env.ML_SERVICE_URL) {
    return callMlService("crop-detection", {
      method: "POST",
      headers: { "Content-Type": type },
      body: image,
    }).then((remote) => {
      if (!remote?.data) throw new Error("ML service returned an invalid response");
      return JSON.stringify(remote.data);
    });
  }
  const python = process.env.CROP_MODEL_PYTHON || (process.platform === "win32" ? "python" : "python3");
  return new Promise((resolve, reject) => {
    const child = execFile(python, ["-B", worker, type], {
      timeout: 20_000, maxBuffer: 32 * 1024, windowsHide: true,
    }, (failure, stdout) => failure ? reject(failure) : resolve(stdout));
    child.stdin.on("error", reject);
    child.stdin.end(image);
  });
}

async function readImage(body) {
  const reader = body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return Buffer.concat(chunks, size);
      size += value.byteLength;
      if (size > maxImageBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request) {
  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (!imageTypes.includes(type)) return error("unsupported_image", 415);
  if (Number(request.headers.get("content-length")) > maxImageBytes) return error("image_too_large", 413);
  if (!request.body) return error("invalid_image", 400);

  let image;
  try {
    image = await readImage(request.body);
  } catch {
    return error("invalid_image", 400);
  }
  if (!image) return error("image_too_large", 413);
  if (!image.length) return error("invalid_image", 400);
  if (active >= 2) return error("busy", 503);

  active += 1;
  try {
    const result = JSON.parse(await predict(image, type));
    if (result.error === "invalid_image") return error(result.error, 400);
    if (result.error === "unsupported_image") return error(result.error, 415);
    if (result.error === "image_too_large") return error(result.error, 413);
    if (typeof result.prediction?.crop !== "string") throw new Error("Invalid model output");
    return reply(result);
  } catch (failure) {
    console.error("Crop detection failed", failure.code ?? failure.name);
    return error("prediction_unavailable", 503);
  } finally {
    active -= 1;
  }
}

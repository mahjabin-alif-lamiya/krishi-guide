import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { cropAdvisorInputs } from "../../../lib/cropAdvisorInputs";
import { assessCropInputs } from "../../../lib/cropAdvisorSupport";
import { callMlService } from "../../../lib/mlService";

export const runtime = "nodejs";

const run = promisify(execFile);
const worker = path.join(process.cwd(), "ml/crop_recommendation/predict.py");
const fields = Object.entries(cropAdvisorInputs);
let running = 0;

function reply(data, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return reply({ error: { code: "invalid_request" } }, 400);
  }

  const errors = {};
  const values = {};
  for (const [name, [min, max]] of fields) {
    const value = body[name];
    if (value === undefined || value === null) errors[name] = "required";
    else if (!Number.isFinite(value)) errors[name] = "number";
    else if (value < min || value > max) errors[name] = "range";
    else values[name] = value;
  }

  if (Object.keys(errors).length) {
    return reply({ error: { code: "invalid_inputs", fields: errors } }, 400);
  }
  const { unsupported, matchingCrops } = assessCropInputs(values);
  if (unsupported.length) {
    const fields = Object.fromEntries(unsupported.map((name) => [name, "unsupported"]));
    return reply({ error: { code: "unsupported_conditions", fields } }, 422);
  }
  if (!matchingCrops.length) {
    return reply({ error: { code: "conflicting_conditions" } }, 422);
  }
  if (running >= 2) return reply({ error: { code: "busy" } }, 503);

  running += 1;
  try {
    const remote = await callMlService("crop-advisor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    let prediction;
    if (remote) {
      if (!remote.ok) throw new Error("ML service request failed");
      prediction = remote.data;
    } else {
      const python = process.env.CROP_MODEL_PYTHON || (process.platform === "win32" ? "python" : "python3");
      const { stdout } = await run(python, ["-B", worker, JSON.stringify(values)], {
        timeout: 20_000,
        maxBuffer: 32 * 1024,
        windowsHide: true,
      });
      prediction = JSON.parse(stdout);
    }
    if (typeof prediction?.crop !== "string" || !prediction.crop.trim()) {
      throw new Error("The model returned an invalid prediction");
    }
    if (!matchingCrops.includes(prediction.crop)) {
      return reply({ error: { code: "unreliable_prediction" } }, 422);
    }
    return reply({ prediction });
  } catch (error) {
    console.error("Crop prediction failed", error.code ?? error.name);
    return reply({ error: { code: "prediction_unavailable" } }, 503);
  } finally {
    running -= 1;
  }
}

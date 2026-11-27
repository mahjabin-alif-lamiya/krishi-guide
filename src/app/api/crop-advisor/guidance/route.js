import { findCropCalendars } from "../../../../data/cropCalendars";
import { buildGuidancePrompt, validateGuidanceRequest } from "../../../../lib/cropAdvisorGuidance";
import { callGeminiJson } from "../../../../lib/gemini";

export const runtime = "nodejs";

const CACHE_TTL_MS = 30 * 60_000;
const CACHE_LIMIT = 64;
const guidanceCache = (globalThis.krishiGuideGuidanceCache ??= new Map());

const systemInstruction = `You are Krishi Guide's agricultural advisor for smallholder farmers in Bangladesh.
Be concise, practical, and plain-language. Use strictly the selected district, season, soil type, and optional crop.
Never claim this came from an ML soil-test model. Never fabricate weather forecasts, NPK/pH numbers, pesticide brands, or chemical doses.
Do not emit Markdown or URLs.`;

const schema = {
  type: "object",
  properties: {
    mainCrop: { type: "string" },
    shortExplanation: { type: "string" },
    alternatives: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          note: { type: "string" },
        },
        required: ["name", "note"],
      },
    },
    nextSteps: {
      type: "array",
      items: { type: "string" },
    },
    details: {
      type: "object",
      properties: {
        cultivation: { type: "string" },
        fertilizer: { type: "string" },
        water: { type: "string" },
        plantingTime: { type: "string" },
        extraNote: { type: "string" },
        caution: { type: "string" },
      },
      required: ["cultivation", "fertilizer", "water", "plantingTime", "extraNote", "caution"],
    },
    language: { type: "string", enum: ["bn", "en"] },
  },
  required: ["mainCrop", "shortExplanation", "alternatives", "nextSteps", "details", "language"],
};

const reply = (data, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

function isText(value, max, allowEmpty = false) {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!allowEmpty && !trimmed) return false;
  return trimmed.length <= max;
}

function isValidGuidance(output) {
  if (!output || typeof output !== "object") return false;
  if (!isText(output.mainCrop, 120)) return false;
  if (!isText(output.shortExplanation, 600)) return false;
  if (!Array.isArray(output.alternatives)) return false;
  if (output.alternatives.slice(0, 2).some((item) => !item || !isText(item.name, 120) || !isText(item.note, 300))) {
    return false;
  }
  if (!Array.isArray(output.nextSteps) || !output.nextSteps.length) return false;
  if (output.nextSteps.slice(0, 3).some((step) => !isText(step, 260))) return false;
  const d = output.details;
  if (!d || typeof d !== "object") return false;
  if (
    !isText(d.cultivation, 700) ||
    !isText(d.fertilizer, 700) ||
    !isText(d.water, 700) ||
    !isText(d.plantingTime, 450) ||
    !isText(d.extraNote, 600, true) ||
    !isText(d.caution, 550)
  ) {
    return false;
  }
  return ["bn", "en"].includes(output.language);
}

function normalizeGuidance(output) {
  return {
    mainCrop: output.mainCrop.trim(),
    shortExplanation: output.shortExplanation.trim(),
    alternatives: output.alternatives.slice(0, 2).map((item) => ({
      name: item.name.trim(),
      note: item.note.trim(),
    })),
    nextSteps: output.nextSteps.slice(0, 3).map((step) => step.trim()),
    details: {
      cultivation: output.details.cultivation.trim(),
      fertilizer: output.details.fertilizer.trim(),
      water: output.details.water.trim(),
      plantingTime: output.details.plantingTime.trim(),
      extraNote: output.details.extraNote.trim(),
      caution: output.details.caution.trim(),
    },
    language: output.language,
  };
}

function readCache(key) {
  const entry = guidanceCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.at > CACHE_TTL_MS) {
    guidanceCache.delete(key);
    return null;
  }
  return entry.payload;
}

function writeCache(key, payload) {
  if (guidanceCache.size >= CACHE_LIMIT) {
    const oldestKey = guidanceCache.keys().next().value;
    if (oldestKey) guidanceCache.delete(oldestKey);
  }
  guidanceCache.set(key, { at: Date.now(), payload });
}

export async function POST(request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return reply({ error: { code: "invalid_request" } }, 403);
  }
  if (Number(request.headers.get("content-length")) > 16_000) {
    return reply({ error: { code: "invalid_request" } }, 400);
  }

  const body = await request.json().catch(() => null);
  const validated = validateGuidanceRequest(body);
  if (validated.error) {
    return reply({ error: validated.error }, 400);
  }

  const input = validated.value;
  const cacheKey = `${input.district.id}:${input.season.id}:${input.soil.id}:${input.preferredCrop?.id ?? ""}:${input.language}`;
  const cached = readCache(cacheKey);
  if (cached) {
    return reply({ ...cached, cached: true });
  }

  const verifiedCalendars = input.district.calendarRegion
    ? findCropCalendars(input.district.calendarRegion, input.season.id)
    : [];

  const prompt = buildGuidancePrompt(input, verifiedCalendars, input.language);
  const result = await callGeminiJson({
    systemInstruction,
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    schema,
    maxOutputTokens: 2048,
    signal: request.signal,
  });

  if (!result.ok) {
    return reply(
      {
        error: { code: result.code === "unconfigured" ? "ai_unconfigured" : result.code === "busy" ? "busy" : "ai_unavailable" },
        verifiedCalendars,
      },
      result.status
    );
  }

  if (!isValidGuidance(result.data)) {
    return reply({ error: { code: "ai_unavailable" }, verifiedCalendars }, 502);
  }

  const payload = {
    guidance: normalizeGuidance(result.data),
    verifiedCalendars,
    source: "ai_guidance",
  };
  writeCache(cacheKey, payload);
  return reply(payload);
}

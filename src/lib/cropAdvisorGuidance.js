import {
  ADVISOR_CROPS,
  ADVISOR_SEASONS,
  ADVISOR_SOILS,
  BANGLADESH_DISTRICTS,
} from "../data/bangladeshDistricts.js";

const districtById = new Map(BANGLADESH_DISTRICTS.map((item) => [item.id, item]));
const seasonById = new Map(ADVISOR_SEASONS.map((item) => [item.id, item]));
const soilById = new Map(ADVISOR_SOILS.map((item) => [item.id, item]));
const cropById = new Map(ADVISOR_CROPS.map((item) => [item.id, item]));

export function findDistrict(id) {
  return typeof id === "string" ? districtById.get(id) ?? null : null;
}

export function findSeason(id) {
  return typeof id === "string" ? seasonById.get(id) ?? null : null;
}

export function findSoil(id) {
  return typeof id === "string" ? soilById.get(id) ?? null : null;
}

export function findAdvisorCrop(id) {
  return typeof id === "string" ? cropById.get(id) ?? null : null;
}

export function searchAdvisorItems(items, query) {
  const needle = typeof query === "string" ? query.trim().toLowerCase() : "";
  if (!needle) return items;
  return items.filter((item) => {
    const fields = [item.bn, item.en, item.id, ...(item.aliases ?? [])];
    return fields.some((value) => typeof value === "string" && value.toLowerCase().includes(needle));
  });
}

export function validateGuidanceRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: { code: "invalid_request" } };
  }

  const fields = {};
  const district = findDistrict(body.district);
  if (!district) fields.district = "required";

  const season = findSeason(body.season);
  if (!season) fields.season = "required";

  const soil = findSoil(body.soilType);
  if (!soil) fields.soilType = "required";

  let preferredCrop = null;
  if (body.preferredCrop !== undefined && body.preferredCrop !== null && body.preferredCrop !== "") {
    preferredCrop = findAdvisorCrop(body.preferredCrop);
    if (!preferredCrop) fields.preferredCrop = "invalid";
  }

  if (Object.keys(fields).length) {
    return { error: { code: "invalid_inputs", fields } };
  }

  const language = body.language === "en" ? "en" : "bn";
  return {
    value: {
      district,
      season,
      soil,
      preferredCrop,
      language,
    },
  };
}

export function buildGuidancePrompt(input, calendars, language) {
  const { district, season, soil, preferredCrop } = input;
  const targetLang = language === "en" ? "English" : "simple everyday Bangla (সহজ বাংলা)";
  const calendarLine = calendars.length
    ? calendars.map((c) => `${c.crop} (${c.region}, ${c.season})`).join(", ")
    : "None";

  return [
    `District: ${district.en} (${district.bn})`,
    `Season: ${season.en} (${season.bn}, ${season.bnSub})`,
    `Soil: ${soil.en} (${soil.bn})`,
    `Preferred crop: ${preferredCrop ? `${preferredCrop.en} (${preferredCrop.bn})` : "None"}`,
    `BAMIS calendars available: ${calendarLine}`,
    `Language: ${targetLang}.`,
    `Return concise farmer-friendly JSON:`,
    `- mainCrop: single best crop name.`,
    `- shortExplanation: 2 to 3 short sentences explaining why it fits the inputs.`,
    `- alternatives: up to 2 alternative crops, each with name and 1 short sentence note.`,
    `- nextSteps: exactly 3 short practical steps.`,
    `- details: concise 1-2 sentence notes for cultivation, fertilizer (no brand names or chemical doses), water, plantingTime, extraNote (evaluate preferred crop if given, else ""), and caution.`,
    `If soil is unknown, suggest adaptable crops and advise checking soil locally. Do NOT invent weather/NPK/pH numbers or claim ML model usage.`,
  ].join("\n");
}

function cleanText(value, limit = 160) {
  return typeof value === "string" ? value.replace(/[\r\n]+/g, " ").trim().slice(0, limit) : "";
}

export function buildAssistantContextText(context) {
  if (!context || typeof context !== "object" || Array.isArray(context)) return "";

  const parts = [];
  const district = findDistrict(context.district);
  const season = findSeason(context.season);
  const soil = findSoil(context.soilType);
  const preferredCrop = findAdvisorCrop(context.preferredCrop);

  if (district) parts.push(`District: ${district.en} (${district.bn})`);
  if (season) parts.push(`Season: ${season.en} (${season.bn})`);
  if (soil) parts.push(`Soil type: ${soil.en} (${soil.bn})`);
  if (preferredCrop) parts.push(`Preferred crop: ${preferredCrop.en} (${preferredCrop.bn})`);

  const focusedCrop = cleanText(context.focusedCrop, 80);
  if (focusedCrop) parts.push(`Crop the farmer is asking about: ${focusedCrop}`);

  const mainCrop = cleanText(context.mainCrop, 80);
  if (mainCrop) parts.push(`Recommended main crop: ${mainCrop}`);

  const alternatives = Array.isArray(context.alternatives)
    ? context.alternatives.map((name) => cleanText(name, 60)).filter(Boolean).slice(0, 3)
    : [];
  if (alternatives.length) parts.push(`Alternative crops: ${alternatives.join(", ")}`);

  const summary = cleanText(context.shortExplanation || context.guidanceSummary, 240);
  if (summary) parts.push(`Guidance summary: ${summary}`);

  const mlCrop = cleanText(context.mlCrop, 60);
  if (mlCrop) {
    parts.push(`Optional 7-input ML soil-test model estimate (NPK, temp, humidity, pH, rainfall only): ${mlCrop}`);
  }

  return parts.length ? `Current Crop Advisor context:\n${parts.join("\n")}` : "";
}

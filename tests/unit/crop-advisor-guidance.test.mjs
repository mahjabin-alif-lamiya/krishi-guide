import assert from "node:assert/strict";
import test from "node:test";
import { BANGLADESH_DISTRICTS } from "../../src/data/bangladeshDistricts.js";
import {
  buildAssistantContextText,
  buildGuidancePrompt,
  searchAdvisorItems,
  validateGuidanceRequest,
} from "../../src/lib/cropAdvisorGuidance.js";

test("includes all 64 unique Bangladesh districts with Bangla and English names", () => {
  assert.equal(BANGLADESH_DISTRICTS.length, 64);
  const ids = new Set(BANGLADESH_DISTRICTS.map((district) => district.id));
  assert.equal(ids.size, 64);
  assert.ok(BANGLADESH_DISTRICTS.every((district) => district.bn && district.en));
});

test("searches districts by Bangla, English, and common aliases", () => {
  assert.equal(searchAdvisorItems(BANGLADESH_DISTRICTS, "কুমিল্লা")[0]?.id, "cumilla");
  assert.equal(searchAdvisorItems(BANGLADESH_DISTRICTS, "comilla")[0]?.id, "cumilla");
  assert.equal(searchAdvisorItems(BANGLADESH_DISTRICTS, "bogra")[0]?.id, "bogura");
});

test("validates 4-step guidance inputs and allows optional preferred crop and unknown soil", () => {
  const invalid = validateGuidanceRequest({ district: "", season: "rabi", soilType: "loamy" });
  assert.equal(invalid.error?.code, "invalid_inputs");
  assert.equal(invalid.error?.fields?.district, "required");

  const badCrop = validateGuidanceRequest({
    district: "cumilla",
    season: "kharif2",
    soilType: "unknown",
    preferredCrop: "nonexistent",
  });
  assert.equal(badCrop.error?.fields?.preferredCrop, "invalid");

  const valid = validateGuidanceRequest({
    district: "cumilla",
    season: "kharif2",
    soilType: "unknown",
    preferredCrop: "",
    language: "bn",
  });
  assert.equal(valid.value?.district.id, "cumilla");
  assert.equal(valid.value?.season.id, "kharif2");
  assert.equal(valid.value?.soil.id, "unknown");
  assert.equal(valid.value?.preferredCrop, null);
  assert.equal(valid.value?.language, "bn");
});

test("builds grounded guidance prompt without claiming ML soil-test usage", () => {
  const { value } = validateGuidanceRequest({
    district: "dhaka",
    season: "rabi",
    soilType: "loamy",
    preferredCrop: "maize",
    language: "bn",
  });
  const prompt = buildGuidancePrompt(value, [{ crop: "maize", region: "dhaka", season: "rabi" }], "bn");
  assert.match(prompt, /Dhaka/);
  assert.match(prompt, /Winter planting/);
  assert.match(prompt, /Loamy/);
  assert.match(prompt, /Maize/);
  assert.match(prompt, /claim ML model usage/);
});

test("formats sanitized assistant context without fabricating missing fields", () => {
  const text = buildAssistantContextText({
    district: "cumilla",
    season: "rabi",
    soilType: "loamy",
    preferredCrop: "potato",
    focusedCrop: "আলু",
    mainCrop: "আলু",
    alternatives: ["সরিষা", "ভুট্টা"],
    mlCrop: "rice",
  });
  assert.match(text, /Cumilla/);
  assert.match(text, /Winter planting/);
  assert.match(text, /Loamy/);
  assert.match(text, /Potato/);
  assert.match(text, /Crop the farmer is asking about: আলু/);
  assert.match(text, /Recommended main crop: আলু/);
  assert.match(text, /Optional 7-input ML soil-test model estimate/);
  assert.equal(buildAssistantContextText(null), "");
});

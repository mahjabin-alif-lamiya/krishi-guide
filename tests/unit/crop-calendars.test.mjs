import assert from "node:assert/strict";
import test from "node:test";
import { findCalendarsForPrediction, findCropCalendars } from "../../src/data/cropCalendars.js";

test("filters verified crop calendars by region and season", () => {
  assert.deepEqual(findCropCalendars("bogura", "rabi").map(({ crop }) => crop), ["maize"]);
  assert.deepEqual(findCropCalendars("dhaka", "kharif1").map(({ crop }) => crop), ["mung", "maize"]);
});

test("does not infer a match for unknown or unsupported information", () => {
  assert.deepEqual(findCropCalendars("", "rabi"), []);
  assert.deepEqual(findCropCalendars("dhaka", ""), []);
  assert.deepEqual(findCropCalendars("sylhet", "rabi"), []);
});

test("uses the existing BAMIS records for model labels when available", () => {
  assert.ok(findCalendarsForPrediction("maize").length > 0);
  assert.ok(findCalendarsForPrediction("mungbean").some(({ crop }) => crop === "mung"));
  assert.deepEqual(findCalendarsForPrediction("rice"), []);
});

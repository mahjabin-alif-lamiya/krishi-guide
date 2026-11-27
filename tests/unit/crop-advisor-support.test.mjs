import assert from "node:assert/strict";
import test from "node:test";
import { assessCropInputs } from "../../src/lib/cropAdvisorSupport.js";

const rice = { N: 90, P: 42, K: 43, temperature: 20.87974371,
  humidity: 82.00274423, ph: 6.502985292, rainfall: 202.9355362 };

test("accepts a combination supported by the model's fitted rice rows", () => {
  assert.deepEqual(assessCropInputs(rice), { unsupported: [], matchingCrops: ["rice"] });
});

test("identifies an individually unsupported measurement", () => {
  assert.deepEqual(assessCropInputs({ ...rice, humidity: 100 }),
    { unsupported: ["humidity"], matchingCrops: [] });
});

test("identifies a conflict between individually supported measurements", () => {
  assert.deepEqual(assessCropInputs({ ...rice, humidity: 50 }),
    { unsupported: [], matchingCrops: [] });
});

import assert from "node:assert/strict";
import test from "node:test";
import { canChangeStatus } from "../../src/lib/planner.js";

test("allows task progress and rejects changes to a closed task", () => {
  assert.equal(canChangeStatus("pending", "in-progress"), true);
  assert.equal(canChangeStatus("in-progress", "done"), true);
  assert.equal(canChangeStatus("done", "pending"), false);
  assert.equal(canChangeStatus("skipped", "done"), false);
  assert.equal(canChangeStatus("unknown", "done"), false);
});

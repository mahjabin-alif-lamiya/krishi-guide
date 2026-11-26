import assert from "node:assert/strict";
import test from "node:test";
import password from "../../src/lib/password.js";

test("hashes with a fresh salt and verifies the matching password", async () => {
  const value = "test-password";
  const first = await password.hashPassword(value);
  const second = await password.hashPassword(value);
  assert.notEqual(first, second);
  assert.equal(await password.verifyPassword(value, first), true);
  assert.equal(await password.verifyPassword("wrong-password", first), false);
  assert.equal(await password.verifyPassword(value, "malformed"), false);
});

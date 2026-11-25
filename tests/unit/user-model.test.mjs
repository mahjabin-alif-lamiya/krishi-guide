import assert from "node:assert/strict";
import test from "node:test";
import User from "../../src/models/User.js";

test("normalizes account details and defaults to the farmer role", async () => {
  const user = new User({
    name: "  Farmer  ",
    email: "  Farmer@Example.com  ",
    passwordHash: "test-hash",
  });

  await user.validate();
  assert.equal(user.name, "Farmer");
  assert.equal(user.email, "farmer@example.com");
  assert.equal(user.role, "farmer");
  assert.ok(User.schema.indexes().some(([fields, options]) => fields.email === 1 && options.unique));
});

test("rejects invalid account details", async () => {
  const user = new User({ email: "invalid", role: "superuser" });

  await assert.rejects(user.validate(), (error) => {
    assert.deepEqual(Object.keys(error.errors).sort(), ["email", "name", "passwordHash", "role"]);
    return true;
  });
});

test("keeps the password hash out of ordinary queries and JSON", () => {
  const user = new User({ passwordHash: "test-hash" });

  assert.equal(User.schema.path("passwordHash").options.select, false);
  assert.equal(Object.hasOwn(user.toJSON(), "passwordHash"), false);
});

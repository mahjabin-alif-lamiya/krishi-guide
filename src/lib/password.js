const { randomBytes, scrypt, timingSafeEqual } = require("node:crypto");
const { promisify } = require("node:util");

const derive = promisify(scrypt);
const options = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = await derive(password, salt, 64, options);
  return `${salt}:${hash.toString("hex")}`;
}

async function verifyPassword(password, storedHash = "") {
  const [salt, encoded] = storedHash.split(":");
  const valid = /^[a-f0-9]{32}$/.test(salt) && /^[a-f0-9]{128}$/.test(encoded ?? "");
  const hash = await derive(password, valid ? salt : "0".repeat(32), 64, options);
  const expected = valid ? Buffer.from(encoded, "hex") : Buffer.alloc(64);
  return timingSafeEqual(hash, expected) && valid;
}

module.exports = { hashPassword, verifyPassword };

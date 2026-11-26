const mongoose = require("mongoose");

const attemptSchema = new mongoose.Schema({
  _id: String,
  count: { type: Number, required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
});

module.exports = mongoose.models.AccountAttempt ?? mongoose.model("AccountAttempt", attemptSchema);

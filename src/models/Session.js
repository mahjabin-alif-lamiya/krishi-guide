const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema({
  _id: String,
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
});

module.exports = mongoose.models.Session ?? mongoose.model("Session", sessionSchema);

const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    unique: true,
  },
  passwordHash: { type: String, required: true, select: false },
  role: {
    type: String,
    enum: ["farmer", "officer", "admin"],
    default: "farmer",
    required: true,
  },
  district: { type: String, trim: true },
  assignedDistricts: { type: [String], default: [] },
}, {
  timestamps: true,
  toJSON: {
    transform(_document, output) {
      delete output.passwordHash;
      return output;
    },
  },
});

module.exports = mongoose.models.User ?? mongoose.model("User", userSchema);

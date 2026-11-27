const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema({
  title: { type: String, trim: true, required: true, maxlength: 100 },
  due: { type: String, required: true },
  status: { type: String, enum: ["pending", "in-progress", "done", "skipped"], default: "pending" },
  revision: { type: Number, default: 0 },
  lastChange: String,
});

const farmSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, trim: true, required: true, maxlength: 80 },
  district: { type: String, trim: true, required: true, maxlength: 80 },
  areaAcres: { type: Number, min: 0.001, max: 1000, default: null },
  tasks: { type: [taskSchema], default: [] },
  revision: { type: Number, default: 0 },
  lastChange: String,
}, { timestamps: true });

module.exports = mongoose.models.Farm ?? mongoose.model("Farm", farmSchema);

import mongoose from "mongoose";
import { classifyMetric } from "../utils/classifyMetric.js";

const UNITS = { bp: "mmHg", sugar: "mg/dL", hr: "bpm" };
const isBP = function () { return this.type === "bp"; };
const isNotBP = function () { return this.type !== "bp"; };

const metricSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["bp", "sugar", "hr"], required: [true, "Type is required"] },
    // blood pressure has two numbers
    systolic: { type: Number, min: 50, max: 300, required: [isBP, "Systolic is required"] },
    diastolic: { type: Number, min: 30, max: 200, required: [isBP, "Diastolic is required"] },
    // blood sugar and heart rate have one
    value: { type: Number, min: 20, max: 600, required: [isNotBP, "Value is required"] },
    unit: { type: String },
    measuredAt: { type: Date, default: Date.now },
    category: { type: String },
    level: { type: String, enum: ["normal", "watch", "high"] },
    note: { type: String, trim: true, maxlength: 200, default: "" },
  },
  { timestamps: true }
);

// Time-series index: "this user's readings of this type, newest first" is fast
metricSchema.index({ user: 1, type: 1, measuredAt: -1 });

// The server sets the unit and the category, so the client can't fake them
metricSchema.pre("validate", function () {
  this.unit = UNITS[this.type];
  const { category, level } = classifyMetric(this);
  this.category = category;
  this.level = level;
});

export default mongoose.model("Metric", metricSchema);

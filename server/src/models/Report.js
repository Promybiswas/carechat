import mongoose from "mongoose";

const resultSchema = new mongoose.Schema(
  {
    test: { type: String, required: [true, "Test name is required"], trim: true },
    value: { type: Number, required: [true, "Value is required"] },
    unit: { type: String, trim: true, default: "" },
    refLow: { type: Number },
    refHigh: { type: Number },
    status: { type: String, enum: ["low", "normal", "high", "unknown"], default: "unknown" },
  },
  { _id: false }
);

const reportSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: [true, "Title is required"], trim: true, maxlength: 120 },
    reportDate: { type: Date, required: [true, "Report date is required"] },
    lab: { type: String, trim: true, default: "" },
    results: {
      type: [resultSchema],
      validate: [(arr) => arr.length > 0, "Add at least one result"],
    },
    notes: { type: String, trim: true, maxlength: 2000, default: "" },
    aiSummary: { type: String, default: "" },
    aiSummaryAt: { type: Date },
  },
  { timestamps: true }
);

// Before validating, mark each result low / normal / high from its reference range
reportSchema.pre("validate", function () {
  for (const r of this.results) {
    const hasLow = typeof r.refLow === "number";
    const hasHigh = typeof r.refHigh === "number";
    if (hasLow && r.value < r.refLow) r.status = "low";
    else if (hasHigh && r.value > r.refHigh) r.status = "high";
    else if (hasLow || hasHigh) r.status = "normal";
    else r.status = "unknown";
  }
});

export default mongoose.model("Report", reportSchema);
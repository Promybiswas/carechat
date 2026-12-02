// Sorts one reading into a category, using common published ranges.
// level: "normal" (green), "watch" (amber), "high" (red)
// Not a diagnosis: the app shows these as ranges, and the user's doctor decides what they mean.

export const classifyMetric = ({ type, systolic, diastolic, value }) => {
  if (type === "bp") {
    if (systolic > 180 || diastolic > 120) return { category: "Hypertensive crisis range", level: "high" };
    if (systolic >= 140 || diastolic >= 90) return { category: "Stage 2 range", level: "high" };
    if (systolic >= 130 || diastolic >= 80) return { category: "Stage 1 range", level: "watch" };
    if (systolic >= 120) return { category: "Elevated", level: "watch" };
    return { category: "Normal", level: "normal" };
  }

  if (type === "sugar") {
    // fasting blood sugar, mg/dL
    if (value < 70) return { category: "Low", level: "watch" };
    if (value <= 99) return { category: "Normal", level: "normal" };
    if (value <= 125) return { category: "Prediabetes range", level: "watch" };
    return { category: "Diabetes range", level: "high" };
  }

  if (type === "hr") {
    // resting heart rate, beats per minute
    if (value < 60) return { category: "Below typical range", level: "watch" };
    if (value <= 100) return { category: "Normal", level: "normal" };
    return { category: "Above typical range", level: "watch" };
  }

  return { category: "Unknown", level: "normal" };
};

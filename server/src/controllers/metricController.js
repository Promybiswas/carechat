import Metric from "../models/Metric.js";

// POST /api/metrics
export const createMetric = async (req, res) => {
  const { type, systolic, diastolic, value, measuredAt, note } = req.body;
  const metric = await Metric.create({
    user: req.user._id,
    type,
    systolic,
    diastolic,
    value,
    measuredAt,
    note,
  });
  res.status(201).json(metric);
};

// GET /api/metrics?type=bp&limit=30
export const getMetrics = async (req, res) => {
  const { type } = req.query;
  if (!["bp", "sugar", "hr"].includes(type)) {
    return res.status(400).json({ message: "type must be bp, sugar, or hr" });
  }
  const limit = Math.min(Number(req.query.limit) || 30, 100);

  // newest N readings, then put back in time order for charts
  const metrics = await Metric.find({ user: req.user._id, type })
    .sort({ measuredAt: -1 })
    .limit(limit);
  res.json(metrics.reverse());
};

// DELETE /api/metrics/:id
export const deleteMetric = async (req, res) => {
  const metric = await Metric.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!metric) return res.status(404).json({ message: "Reading not found" });
  res.json({ message: "Reading deleted" });
};

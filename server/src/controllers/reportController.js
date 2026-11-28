import Report from "../models/Report.js";

// POST /api/reports
export const createReport = async (req, res) => {
  const { title, reportDate, lab, results, notes } = req.body;
  const report = await Report.create({
    user: req.user._id,
    title,
    reportDate,
    lab,
    results,
    notes,
  });
  res.status(201).json(report);
};

// GET /api/reports
export const getReports = async (req, res) => {
  const reports = await Report.find({ user: req.user._id }).sort({ reportDate: -1 });
  res.json(reports);
};

// GET /api/reports/:id
export const getReport = async (req, res) => {
  const report = await Report.findOne({ _id: req.params.id, user: req.user._id });
  if (!report) return res.status(404).json({ message: "Report not found" });
  res.json(report);
};

// DELETE /api/reports/:id
export const deleteReport = async (req, res) => {
  const report = await Report.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!report) return res.status(404).json({ message: "Report not found" });
  res.json({ message: "Report deleted" });
};
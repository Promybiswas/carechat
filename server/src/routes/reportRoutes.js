import { Router } from "express";
import { createReport, getReports, getReport, deleteReport } from "../controllers/reportController.js";
import { protect } from "../middleware/authMiddleware.js";
import { analyzeReport } from "../controllers/aiController.js";

const router = Router();

router.use(protect); // every route below requires login

router.route("/").get(getReports).post(createReport);
router.route("/:id").get(getReport).delete(deleteReport);
router.post("/:id/analyze", analyzeReport)
export default router;
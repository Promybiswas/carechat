import { Router } from "express";
import { createMetric, getMetrics, deleteMetric } from "../controllers/metricController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect);
router.route("/").get(getMetrics).post(createMetric);
router.delete("/:id", deleteMetric);

export default router;

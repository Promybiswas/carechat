import { Router } from "express";
import { getHistory, sendMessage, clearHistory } from "../controllers/chatController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect);
router.route("/").get(getHistory).post(sendMessage).delete(clearHistory);

export default router;

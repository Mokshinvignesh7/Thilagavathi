const express = require("express");
const { moveTaskStage, getWorkflowHistory, assignReviewer, runAutomation } = require("../controllers/workflowController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/:taskId/move", protect, moveTaskStage);
router.get("/:taskId/history", protect, getWorkflowHistory);
router.post("/:taskId/reviewer", protect, assignReviewer);
router.post("/automation/run", protect, runAutomation);

module.exports = router;

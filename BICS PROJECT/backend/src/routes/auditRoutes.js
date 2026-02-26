const express = require("express");
const { getActivityLogs } = require("../controllers/auditController");
const { protect, authorize } = require("../middleware/authMiddleware");
const { ADMIN_ROLES } = require("../constants/roles");

const router = express.Router();
router.get("/", protect, authorize(...ADMIN_ROLES), getActivityLogs);

module.exports = router;

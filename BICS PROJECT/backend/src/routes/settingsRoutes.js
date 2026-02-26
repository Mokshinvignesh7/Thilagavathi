const express = require("express");
const { getSettings, upsertSetting } = require("../controllers/settingsController");
const { protect, authorize } = require("../middleware/authMiddleware");
const { ADMIN_ROLES } = require("../constants/roles");

const router = express.Router();
router.get("/", protect, getSettings);
router.post("/", protect, authorize(...ADMIN_ROLES), upsertSetting);

module.exports = router;

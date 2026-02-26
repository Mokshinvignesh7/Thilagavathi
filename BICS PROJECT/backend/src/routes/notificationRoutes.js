const express = require("express");
const { getNotifications, markAsRead, createNotificationByAdmin } = require("../controllers/notificationController");
const { protect, authorize } = require("../middleware/authMiddleware");
const { ADMIN_ROLES } = require("../constants/roles");

const router = express.Router();
router.get("/", protect, getNotifications);
router.post("/", protect, authorize(...ADMIN_ROLES), createNotificationByAdmin);
router.patch("/:id/read", protect, markAsRead);

module.exports = router;

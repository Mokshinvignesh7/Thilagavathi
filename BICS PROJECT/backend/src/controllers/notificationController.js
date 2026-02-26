const Notification = require("../models/Notification");
const User = require("../models/User");
const { createActivityLog } = require("../services/activityService");
const { EMPLOYEE_ROLES } = require("../constants/roles");

const getNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(notifications);
  } catch (error) {
    next(error);
  }
};

const markAsRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isRead: true },
      { new: true }
    );
    if (!notification) return res.status(404).json({ message: "Notification not found" });
    res.json(notification);
  } catch (error) {
    next(error);
  }
};

const createNotificationByAdmin = async (req, res, next) => {
  try {
    const { target = "single", userId, type, message } = req.body;
    if (!type || !message) {
      return res.status(400).json({ message: "type and message are required" });
    }

    let recipients = [];
    if (target === "single") {
      if (!userId) return res.status(400).json({ message: "userId is required for single target" });
      const user = await User.findById(userId).select("_id");
      if (!user) return res.status(404).json({ message: "Recipient not found" });
      recipients = [user._id];
    } else if (target === "allEmployees") {
      const users = await User.find({ role: { $in: EMPLOYEE_ROLES } }).select("_id");
      recipients = users.map((user) => user._id);
    } else if (target === "allUsers") {
      const users = await User.find().select("_id");
      recipients = users.map((user) => user._id);
    } else {
      return res.status(400).json({ message: "Invalid target" });
    }

    if (recipients.length === 0) {
      return res.status(400).json({ message: "No users found for this target" });
    }

    const docs = recipients.map((recipientId) => ({
      user: recipientId,
      type,
      message
    }));
    await Notification.insertMany(docs);

    await createActivityLog({
      userId: req.user._id,
      action: "CREATE_NOTIFICATION",
      module: "Notifications",
      details: { target, count: recipients.length, type },
      ipAddress: req.ip
    });

    res.status(201).json({
      message: "Notification(s) created",
      createdCount: recipients.length
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getNotifications, markAsRead, createNotificationByAdmin };

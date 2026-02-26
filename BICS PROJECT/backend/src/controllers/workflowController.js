const Task = require("../models/Task");
const WorkflowHistory = require("../models/WorkflowHistory");
const { createActivityLog } = require("../services/activityService");
const { createNotification } = require("../services/notificationService");
const { isAdminRole, isEmployeeRole } = require("../constants/roles");

const allowedStages = ["To-Do", "In-Progress", "Review", "Completed"];

const canAccessTask = (task, user) => {
  if (!task || !user) return false;
  if (isAdminRole(user.role)) return true;
  const userId = String(user._id);
  return String(task.createdBy) === userId || String(task.assignedTo) === userId || String(task.reviewer) === userId;
};

const moveTaskStage = async (req, res, next) => {
  try {
    const { toStage, note } = req.body;
    if (!allowedStages.includes(toStage)) {
      return res.status(400).json({ message: "Invalid stage" });
    }
    if (isEmployeeRole(req.user.role) && toStage === "Completed") {
      return res.status(403).json({ message: "Employees can submit to Review; only HR/Manager can complete" });
    }

    const task = await Task.findById(req.params.taskId);
    if (!task) return res.status(404).json({ message: "Task not found" });
    if (!canAccessTask(task, req.user)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const fromStage = task.stage;
    task.stage = toStage;
    await task.save();

    const history = await WorkflowHistory.create({
      task: task._id,
      fromStage,
      toStage,
      changedBy: req.user._id,
      note
    });

    await createActivityLog({
      userId: req.user._id,
      action: "MOVE_STAGE",
      module: "Workflow",
      details: { taskId: task._id, fromStage, toStage },
      ipAddress: req.ip
    });

    res.json({ task, history });
  } catch (error) {
    next(error);
  }
};

const getWorkflowHistory = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.taskId).select("_id assignedTo createdBy reviewer");
    if (!task) return res.status(404).json({ message: "Task not found" });
    if (!canAccessTask(task, req.user)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const history = await WorkflowHistory.find({ task: req.params.taskId })
      .populate("changedBy", "name email")
      .sort({ createdAt: -1 });
    res.json(history);
  } catch (error) {
    next(error);
  }
};

const assignReviewer = async (req, res, next) => {
  try {
    if (!isAdminRole(req.user.role)) {
      return res.status(403).json({ message: "Only HR / Manager can assign reviewers" });
    }
    const task = await Task.findByIdAndUpdate(
      req.params.taskId,
      { reviewer: req.body.reviewerId },
      { new: true }
    ).populate("reviewer", "name email role");

    if (!task) return res.status(404).json({ message: "Task not found" });

    await createActivityLog({
      userId: req.user._id,
      action: "ASSIGN_REVIEWER",
      module: "Workflow",
      details: { taskId: task._id, reviewerId: req.body.reviewerId },
      ipAddress: req.ip
    });

    if (req.body.reviewerId) {
      await createNotification({
        userId: req.body.reviewerId,
        type: "TaskUpdate",
        message: `You were assigned as reviewer for: ${task.title}`
      });
    }

    res.json(task);
  } catch (error) {
    next(error);
  }
};

const runAutomation = async (req, res, next) => {
  try {
    if (!isAdminRole(req.user.role)) {
      return res.status(403).json({ message: "Only HR / Manager can run automation rules" });
    }
    const now = new Date();
    const overdueTasks = await Task.find({
      deadline: { $lt: now },
      stage: { $ne: "Completed" }
    }).select("_id title assignedTo stage");

    const reminderWindowStart = new Date(now.getTime() - 60 * 60 * 1000);
    const reminderWindowEnd = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const reminderTasks = await Task.find({
      reminderAt: { $gte: reminderWindowStart, $lte: reminderWindowEnd },
      stage: { $ne: "Completed" },
      assignedTo: { $ne: null }
    }).select("_id title assignedTo");

    for (const task of reminderTasks) {
      await createNotification({
        userId: task.assignedTo,
        type: "DeadlineReminder",
        message: `Reminder: ${task.title} is approaching its deadline`
      });
    }

    res.json({
      message: "Automation simulation complete",
      rules: [
        "Identify overdue tasks not completed",
        "Create reminders for tasks whose reminder time falls within the next 24 hours"
      ],
      overdueTasks,
      remindersCreated: reminderTasks.length
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { moveTaskStage, getWorkflowHistory, assignReviewer, runAutomation };

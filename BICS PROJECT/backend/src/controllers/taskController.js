const Task = require("../models/Task");
const WorkflowHistory = require("../models/WorkflowHistory");
const { createNotification } = require("../services/notificationService");
const { createActivityLog } = require("../services/activityService");
const { isAdminRole, isEmployeeRole } = require("../constants/roles");

const canManageTask = (task, user) => {
  if (!task || !user) return false;
  if (isAdminRole(user.role)) return true;
  const userId = String(user._id);
  return String(task.createdBy) === userId || String(task.assignedTo) === userId;
};

const taskPopulate = [
  { path: "assignedTo", select: "name email role" },
  { path: "reviewer", select: "name email role" },
  { path: "attachments", select: "originalName mimetype size createdAt" },
  { path: "comments.createdBy", select: "name email role" }
];

const getTasks = async (req, res, next) => {
  try {
    const filter = isAdminRole(req.user.role) ? {} : { $or: [{ assignedTo: req.user._id }, { createdBy: req.user._id }] };
    const tasks = await Task.find(filter).populate(taskPopulate).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    next(error);
  }
};

const createTask = async (req, res, next) => {
  try {
    if (!isAdminRole(req.user.role)) {
      return res.status(403).json({ message: "Only HR / Manager can create and assign tasks" });
    }
    const payload = { ...req.body, createdBy: req.user._id };
    const task = await Task.create(payload);

    if (task.assignedTo) {
      await createNotification({
        userId: task.assignedTo,
        type: "AssignmentAlert",
        message: `You were assigned task: ${task.title}`
      });
    }

    await createActivityLog({
      userId: req.user._id,
      action: "CREATE_TASK",
      module: "Tasks",
      details: { taskId: task._id },
      ipAddress: req.ip
    });

    const createdTask = await task.populate(taskPopulate);
    res.status(201).json(createdTask);
  } catch (error) {
    next(error);
  }
};

const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });
    if (!canManageTask(task, req.user)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const updatePayload = { ...req.body };
    if (!isAdminRole(req.user.role)) {
      const allowedEmployeeFields = ["stage", "description"];
      Object.keys(updatePayload).forEach((key) => {
        if (!allowedEmployeeFields.includes(key)) {
          delete updatePayload[key];
        }
      });
      delete updatePayload.assignedTo;
      delete updatePayload.reviewer;
    }
    if (isEmployeeRole(req.user.role) && updatePayload.stage === "Completed") {
      return res.status(403).json({ message: "Employee cannot directly mark task as Completed" });
    }

    const previousStage = task.stage;
    Object.assign(task, updatePayload);
    const updated = await task.save();

    if (updatePayload.stage && updatePayload.stage !== previousStage) {
      await WorkflowHistory.create({
        task: task._id,
        fromStage: previousStage,
        toStage: updatePayload.stage,
        changedBy: req.user._id
      });
    }

    if (updated.assignedTo) {
      await createNotification({
        userId: updated.assignedTo,
        type: "TaskUpdate",
        message: `Task updated: ${updated.title}`
      });
    }

    await createActivityLog({
      userId: req.user._id,
      action: "UPDATE_TASK",
      module: "Tasks",
      details: { taskId: req.params.id },
      ipAddress: req.ip
    });

    const populatedTask = await updated.populate(taskPopulate);
    res.json(populatedTask);
  } catch (error) {
    next(error);
  }
};

const addTaskComment = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });
    if (!canManageTask(task, req.user)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const message = String(req.body.message || "").trim();
    if (!message) {
      return res.status(400).json({ message: "Comment message is required" });
    }

    task.comments.push({
      message,
      createdBy: req.user._id
    });
    const updatedTask = await task.save();

    await createActivityLog({
      userId: req.user._id,
      action: "ADD_TASK_COMMENT",
      module: "Tasks",
      details: { taskId: req.params.id },
      ipAddress: req.ip
    });

    const populatedTask = await updatedTask.populate(taskPopulate);
    res.status(201).json(populatedTask);
  } catch (error) {
    next(error);
  }
};

const deleteTask = async (req, res, next) => {
  try {
    if (!isAdminRole(req.user.role)) {
      return res.status(403).json({ message: "Only HR / Manager can delete tasks" });
    }
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });
    await task.deleteOne();

    await createActivityLog({
      userId: req.user._id,
      action: "DELETE_TASK",
      module: "Tasks",
      details: { taskId: req.params.id },
      ipAddress: req.ip
    });

    res.json({ message: "Task deleted" });
  } catch (error) {
    next(error);
  }
};

module.exports = { getTasks, createTask, updateTask, deleteTask, addTaskComment };

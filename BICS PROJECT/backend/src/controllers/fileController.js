const fs = require("fs");
const path = require("path");
const FileDocument = require("../models/FileDocument");
const Task = require("../models/Task");
const { isAdminRole } = require("../constants/roles");
const { createActivityLog } = require("../services/activityService");

const buildFileAccessFilter = (user) => (isAdminRole(user.role) ? {} : { employeeId: user._id });

const serializeFileDoc = (req, fileDoc) => ({
  _id: fileDoc._id,
  originalName: fileDoc.originalName,
  filename: fileDoc.filename,
  mimetype: fileDoc.mimetype,
  size: fileDoc.size,
  uploadedBy: fileDoc.uploadedBy,
  employeeId: fileDoc.employeeId,
  task: fileDoc.task,
  taskId: fileDoc.taskId,
  createdAt: fileDoc.createdAt,
  filePath: fileDoc.filePath,
  fileUrl: `${req.protocol}://${req.get("host")}${fileDoc.fileUrl}`
});

const uploadFile = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });
    const taskId = req.body.taskId || null;

    if (taskId) {
      const task = await Task.findById(taskId).select("assignedTo createdBy");
      if (!task) return res.status(404).json({ message: "Task not found" });
      const canUpload = isAdminRole(req.user.role)
        || String(task.assignedTo) === String(req.user._id)
        || String(task.createdBy) === String(req.user._id);
      if (!canUpload) return res.status(403).json({ message: "Forbidden" });
    }

    const fileDoc = await FileDocument.create({
      originalName: req.file.originalname,
      filename: req.file.filename,
      mimetype: req.file.mimetype,
      size: req.file.size,
      uploadedBy: req.user._id,
      employeeId: req.user._id,
      task: taskId,
      taskId,
      filePath: `/uploads/${req.file.filename}`,
      fileUrl: `/uploads/${req.file.filename}`
    });

    if (taskId) {
      await Task.findByIdAndUpdate(taskId, { $push: { attachments: fileDoc._id } });
    }

    await createActivityLog({
      userId: req.user._id,
      action: "UPLOAD_FILE",
      module: "Files",
      details: { fileId: fileDoc._id, taskId },
      ipAddress: req.ip
    });

    const populated = await fileDoc.populate("uploadedBy employeeId task", "name email role title");
    res.status(201).json(serializeFileDoc(req, populated));
  } catch (error) {
    next(error);
  }
};

const getFiles = async (req, res, next) => {
  try {
    const { sortBy = "date", order = "desc" } = req.query;
    const direction = order === "asc" ? 1 : -1;
    const files = await FileDocument.find(buildFileAccessFilter(req.user))
      .populate("uploadedBy employeeId", "name email role")
      .populate("task taskId", "title")
      .sort({ createdAt: -1 });

    const normalizedFiles = files.map((fileDoc) => serializeFileDoc(req, fileDoc));
    const sortedFiles = normalizedFiles.sort((a, b) => {
      if (sortBy === "employee") {
        const aName = a.employeeId?.name || a.uploadedBy?.name || "";
        const bName = b.employeeId?.name || b.uploadedBy?.name || "";
        return aName.localeCompare(bName) * direction;
      }
      if (sortBy === "task") {
        const aTask = a.taskId?.title || a.task?.title || "";
        const bTask = b.taskId?.title || b.task?.title || "";
        return aTask.localeCompare(bTask) * direction;
      }
      return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * direction;
    });

    res.json(sortedFiles);
  } catch (error) {
    next(error);
  }
};

const getTaskFiles = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id).select("_id createdBy assignedTo");
    if (!task) return res.status(404).json({ message: "Task not found" });

    const canViewTask = isAdminRole(req.user.role)
      || String(task.createdBy) === String(req.user._id)
      || String(task.assignedTo) === String(req.user._id);
    if (!canViewTask) return res.status(403).json({ message: "Forbidden" });

    const filter = {
      taskId: task._id,
      ...(isAdminRole(req.user.role) ? {} : { employeeId: req.user._id })
    };
    const files = await FileDocument.find(filter)
      .populate("uploadedBy employeeId", "name email role")
      .populate("task taskId", "title")
      .sort({ createdAt: -1 });
    res.json(files.map((fileDoc) => serializeFileDoc(req, fileDoc)));
  } catch (error) {
    next(error);
  }
};

const downloadFile = async (req, res, next) => {
  try {
    const fileDoc = await FileDocument.findById(req.params.id);
    if (!fileDoc) return res.status(404).json({ message: "File not found" });

    if (!isAdminRole(req.user.role) && String(fileDoc.employeeId) !== String(req.user._id)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const filePath = path.join(__dirname, "../uploads", fileDoc.filename);
    if (!fs.existsSync(filePath)) return res.status(404).json({ message: "File missing on server" });

    res.download(filePath, fileDoc.originalName);
  } catch (error) {
    next(error);
  }
};

module.exports = { uploadFile, getFiles, getTaskFiles, downloadFile };

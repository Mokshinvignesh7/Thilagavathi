const express = require("express");
const { getTasks, createTask, updateTask, deleteTask, addTaskComment } = require("../controllers/taskController");
const { getTaskFiles } = require("../controllers/fileController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", protect, getTasks);
router.post("/", protect, createTask);
router.put("/:id", protect, updateTask);
router.post("/:id/comments", protect, addTaskComment);
router.get("/:id/files", protect, getTaskFiles);
router.delete("/:id", protect, deleteTask);

module.exports = router;

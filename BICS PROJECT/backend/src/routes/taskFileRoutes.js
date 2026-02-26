const express = require("express");
const { getTaskFiles } = require("../controllers/fileController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/:id/files", protect, getTaskFiles);

module.exports = router;

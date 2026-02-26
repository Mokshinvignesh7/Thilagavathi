const express = require("express");
const { uploadFile, getFiles, downloadFile } = require("../controllers/fileController");
const { protect } = require("../middleware/authMiddleware");
const upload = require("../utils/upload");

const router = express.Router();
router.get("/", protect, getFiles);
router.post("/upload", protect, upload.single("file"), uploadFile);
router.get("/:id/download", protect, downloadFile);

module.exports = router;

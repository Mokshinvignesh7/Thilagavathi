const mongoose = require("mongoose");

const fileDocumentSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    filename: { type: String, required: true },
    mimetype: String,
    size: Number,
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    employeeId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    task: { type: mongoose.Schema.Types.ObjectId, ref: "Task" },
    taskId: { type: mongoose.Schema.Types.ObjectId, ref: "Task" },
    filePath: { type: String, required: true },
    fileUrl: { type: String, required: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model("FileDocument", fileDocumentSchema);

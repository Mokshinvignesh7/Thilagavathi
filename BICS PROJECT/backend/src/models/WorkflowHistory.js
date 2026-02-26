const mongoose = require("mongoose");

const workflowHistorySchema = new mongoose.Schema(
  {
    task: { type: mongoose.Schema.Types.ObjectId, ref: "Task", required: true },
    fromStage: String,
    toStage: String,
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    note: String
  },
  { timestamps: true }
);

module.exports = mongoose.model("WorkflowHistory", workflowHistorySchema);

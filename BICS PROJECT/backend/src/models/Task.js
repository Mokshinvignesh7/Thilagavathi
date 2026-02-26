const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: String,
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    priority: { type: String, enum: ["Low", "Medium", "High"], default: "Medium" },
    category: { type: String, default: "General" },
    deadline: Date,
    reminderAt: Date,
    stage: {
      type: String,
      enum: ["To-Do", "In-Progress", "Review", "Completed"],
      default: "To-Do"
    },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    attachments: [{ type: mongoose.Schema.Types.ObjectId, ref: "FileDocument" }],
    comments: [
      {
        message: { type: String, required: true },
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        createdAt: { type: Date, default: Date.now }
      }
    ]
  },
  { timestamps: true }
);

module.exports = mongoose.model("Task", taskSchema);

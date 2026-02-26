const mongoose = require("mongoose");
const { ALL_ROLES } = require("../constants/roles");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    role: { type: String, enum: ALL_ROLES, default: "Employee" },
    preferences: {
      theme: { type: String, default: "light" },
      notifications: { type: Boolean, default: true }
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);

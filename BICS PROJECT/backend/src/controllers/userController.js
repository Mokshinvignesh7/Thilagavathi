const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { createActivityLog } = require("../services/activityService");
const { ALL_ROLES } = require("../constants/roles");

const createUserByAdmin = async (req, res, next) => {
  try {
    const { name, email, password, role = "Employee" } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "name, email and password are required" });
    }

    if (!ALL_ROLES.includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    const existing = await User.findOne({ email: String(email).toLowerCase() });
    if (existing) return res.status(400).json({ message: "Email already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role
    });

    await createActivityLog({
      userId: req.user._id,
      action: "ADMIN_CREATE_USER",
      module: "Users",
      details: { createdUserId: user._id, role },
      ipAddress: req.ip
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    });
  } catch (error) {
    next(error);
  }
};

const getUsers = async (req, res, next) => {
  try {
    const users = await User.find().select("-password");
    res.json(users);
  } catch (error) {
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const { name, email, role, preferences } = req.body;
    const updated = await User.findByIdAndUpdate(req.params.id, { name, email, role, preferences }, {
      new: true,
      runValidators: true
    }).select("-password");
    if (!updated) return res.status(404).json({ message: "User not found" });

    await createActivityLog({
      userId: req.user._id,
      action: "UPDATE_USER",
      module: "Users",
      details: { userId: req.params.id },
      ipAddress: req.ip
    });

    res.json(updated);
  } catch (error) {
    next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "User not found" });

    await createActivityLog({
      userId: req.user._id,
      action: "DELETE_USER",
      module: "Users",
      details: { userId: req.params.id },
      ipAddress: req.ip
    });

    res.json({ message: "User deleted" });
  } catch (error) {
    next(error);
  }
};

const assignRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!ALL_ROLES.includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    await createActivityLog({
      userId: req.user._id,
      action: "ASSIGN_ROLE",
      module: "Users",
      details: { userId: req.params.id, role },
      ipAddress: req.ip
    });

    res.json(user);
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const updates = {};
    if (typeof req.body.name === "string") {
      updates.name = req.body.name.trim();
    }
    if (req.body.preferences && typeof req.body.preferences === "object") {
      updates.preferences = req.body.preferences;
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true
    }).select("-password");

    await createActivityLog({
      userId: req.user._id,
      action: "UPDATE_PROFILE",
      module: "Users",
      details: { userId: req.user._id },
      ipAddress: req.ip
    });

    res.json(user);
  } catch (error) {
    next(error);
  }
};

module.exports = { createUserByAdmin, getUsers, updateUser, deleteUser, assignRole, updateProfile };

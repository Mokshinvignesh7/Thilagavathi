const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { generateToken } = require("../utils/token");
const { createActivityLog } = require("../services/activityService");
const { isAdminRole, isEmployeeRole } = require("../constants/roles");

const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: "Email already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashedPassword, role: "Employee" });

    await createActivityLog({
      userId: user._id,
      action: "REGISTER",
      module: "Auth",
      details: { email },
      ipAddress: req.ip
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id)
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: "Invalid credentials" });

    const matched = await bcrypt.compare(password, user.password);
    if (!matched) return res.status(401).json({ message: "Invalid credentials" });

    await createActivityLog({
      userId: user._id,
      action: "LOGIN",
      module: "Auth",
      details: { email },
      ipAddress: req.ip
    });

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id)
    });
  } catch (error) {
    next(error);
  }
};

const loginByPortal = (portal) => async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: "Invalid credentials" });

    const matched = await bcrypt.compare(password, user.password);
    if (!matched) return res.status(401).json({ message: "Invalid credentials" });

    if (portal === "admin" && !isAdminRole(user.role)) {
      return res.status(403).json({ message: "Only HR / Manager can login here" });
    }
    if (portal === "employee" && !isEmployeeRole(user.role)) {
      return res.status(403).json({ message: "Employee login only" });
    }

    await createActivityLog({
      userId: user._id,
      action: portal === "admin" ? "LOGIN_ADMIN" : "LOGIN_EMPLOYEE",
      module: "Auth",
      details: { email },
      ipAddress: req.ip
    });

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id)
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res) => {
  res.json(req.user);
};

const loginEmployee = loginByPortal("employee");
const loginAdmin = loginByPortal("admin");

module.exports = { register, login, loginEmployee, loginAdmin, getMe };

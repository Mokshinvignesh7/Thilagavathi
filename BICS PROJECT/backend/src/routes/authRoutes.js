const express = require("express");
const { register, login, loginEmployee, loginAdmin, getMe } = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/login/employee", loginEmployee);
router.post("/login/admin", loginAdmin);
router.get("/me", protect, getMe);

module.exports = router;

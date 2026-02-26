const express = require("express");
const {
  createUserByAdmin,
  getUsers,
  updateUser,
  deleteUser,
  assignRole,
  updateProfile
} = require("../controllers/userController");
const { protect, authorize } = require("../middleware/authMiddleware");
const { ADMIN_ROLES } = require("../constants/roles");

const router = express.Router();

router.post("/", protect, authorize(...ADMIN_ROLES), createUserByAdmin);
router.get("/", protect, authorize(...ADMIN_ROLES), getUsers);
router.put("/profile", protect, updateProfile);
router.put("/:id", protect, authorize(...ADMIN_ROLES), updateUser);
router.delete("/:id", protect, authorize(...ADMIN_ROLES), deleteUser);
router.patch("/:id/role", protect, authorize(...ADMIN_ROLES), assignRole);

module.exports = router;

const express = require("express");
const router = express.Router();

const { authenticateToken } = require("../middlewares/auth");
const { requirePermission } = require("../middlewares/permissions");
const users = require("../controllers/usersController");
const upload = require("../middlewares/uploadUserPhoto");
const userPhoto = require("../controllers/userPhotoController");

router.use(authenticateToken);

// Roles
router.get("/roles", requirePermission("users.manage"), users.listRoles);
router.get("/permissions", requirePermission("permissions.manage"), users.listPermissions);
router.get("/roles/:roleId/permissions", requirePermission("permissions.manage"), users.getRolePermissions);
router.put("/roles/:roleId/permissions", requirePermission("permissions.manage"), users.saveRolePermissions);
router.get("/users/:id/permissions", requirePermission("permissions.manage"), users.getUserPermissions);
router.put("/users/:id/permissions", requirePermission("permissions.manage"), users.saveUserPermissions);

// Users
router.get("/users", requirePermission("users.manage"), users.listUsers);
router.get("/users/:id", requirePermission("users.manage"), users.getUser);
router.post("/users", requirePermission("users.manage"), users.createUser);
router.put("/users/:id", requirePermission("users.manage"), users.updateUser);
router.put("/users/:id/password", requirePermission("users.manage"), users.updatePassword);
router.patch("/users/:id/status", requirePermission("users.manage"), users.setStatus);
router.post("/users/:id/photo", requirePermission("users.manage"), upload.single("photo"), userPhoto.uploadPhoto);
router.delete("/users/:id", requirePermission("users.manage"), users.deleteUser);

module.exports = router;

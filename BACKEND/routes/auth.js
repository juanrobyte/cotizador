const router = require("express").Router();
const { authenticateToken } = require("../middlewares/auth");
const authController = require("../controllers/authController");

// POST /api/auth/login
router.post("/login", authController.login);

// GET /api/auth/me
router.get("/me", authenticateToken, authController.me);

// POST /api/auth/logout
router.post("/logout", authenticateToken, authController.logout);

module.exports = router;

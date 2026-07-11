const express = require("express");
const router = express.Router();

const { authenticateToken } = require("../middlewares/auth");
const { requirePermission } = require("../middlewares/permissions");
const c = require("../controllers/dashboardAdminController");

router.use(authenticateToken);

router.get("/dashboard_admin", requirePermission("cotizaciones.view"), c.getDashboardAdmin);
router.put("/dashboard_admin/shortcuts", c.saveShortcuts);

module.exports = router;

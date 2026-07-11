const express = require("express");
const router = express.Router();

const { authenticateToken } = require("../middlewares/auth");
const { requirePermission } = require("../middlewares/permissions");
const p = require("../controllers/pagosAdminController");

router.use(authenticateToken);

router.get("/pagos_admin", requirePermission("pagos.view"), p.listPagosAdmin);
router.get("/pagos_admin/:id", requirePermission("pagos.view"), p.getPagoAdmin);

router.post("/pagos_admin", requirePermission("pagos.manage"), p.createPagoAdmin);
router.put("/pagos_admin/:id", requirePermission("pagos.manage"), p.updatePagoAdmin);

// Soft delete (anular) y hard delete
router.patch("/pagos_admin/:id/anular", requirePermission("pagos.manage"), p.anularPagoAdmin);
router.delete("/pagos_admin/:id", requirePermission("pagos.manage"), p.deletePagoAdmin);

module.exports = router;

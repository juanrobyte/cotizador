// routes/planesAdmin.js
const express = require("express");
const router = express.Router();

const { authenticateToken } = require("../middlewares/auth");
const { requirePermission } = require("../middlewares/permissions");
const p = require("../controllers/planesAdminController");

router.use(authenticateToken);

// Planes CRUD
router.get("/planes_admin", requirePermission("planes.view"), p.listPlanesAdmin);
router.get("/planes_admin/:id", requirePermission("planes.view"), p.getPlanAdmin);
router.post("/planes_admin", requirePermission("planes.manage"), p.createPlanAdmin);
router.put("/planes_admin/:id", requirePermission("planes.manage"), p.updatePlanAdmin);
router.delete("/planes_admin/:id", requirePermission("planes.manage"), p.deletePlanAdmin);

// Acciones principales
router.get("/planes_admin/:id/tarifas", requirePermission("planes.view"), p.getPlanTarifasAdmin);
router.put("/planes_admin/:id/tarifas", requirePermission("planes.manage"), p.savePlanTarifasAdmin);

router.get("/planes_admin/:id/paises", requirePermission("planes.view"), p.getPlanPaisesAdmin);
router.put("/planes_admin/:id/paises", requirePermission("planes.manage"), p.savePlanPaisesAdmin);

router.get("/planes_admin/:id/destinos", requirePermission("planes.view"), p.getPlanDestinosAdmin);
router.put("/planes_admin/:id/destinos", requirePermission("planes.manage"), p.savePlanDestinosAdmin);

router.get("/planes_admin/:id/coberturas", requirePermission("planes.view"), p.getPlanCoberturasAdmin);
router.put("/planes_admin/:id/coberturas", requirePermission("planes.manage"), p.savePlanCoberturasAdmin);

// Lookup
router.get("/coberturas_admin", requirePermission("planes.view"), p.listCoberturasAdmin);

module.exports = router;

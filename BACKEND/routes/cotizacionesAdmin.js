// routes/cotizacionesAdmin.js
const express = require("express");
const router = express.Router();

const { authenticateToken } = require("../middlewares/auth");
const { requirePermission } = require("../middlewares/permissions");
const c = require("../controllers/cotizacionesAdminController");
const uploadPaymentProof = require("../middlewares/uploadPaymentProof");

router.use(authenticateToken);

router.get("/cotizaciones_admin", requirePermission("cotizaciones.view"), c.listCotizacionesAdmin);
router.get("/cotizaciones_admin/:id", requirePermission("cotizaciones.view"), c.getCotizacionAdmin);

router.post("/cotizaciones_admin", requirePermission("cotizaciones.manage"), c.createCotizacionAdmin);
router.post("/cotizaciones_admin/:id/finalizar", requirePermission("cotizaciones.manage"), c.finalizarCotizacionAdmin);
router.put("/cotizaciones_admin/:id", requirePermission("cotizaciones.manage"), c.updateCotizacionAdmin);
router.delete("/cotizaciones_admin/:id", requirePermission("cotizaciones.manage"), c.deleteCotizacionAdmin);

// Catálogos (según tu archivo actual)
router.get("/catalogos/proveedores", requirePermission("cotizaciones.view"), c.listProveedoresAdmin);
router.get("/catalogos/monedas", requirePermission("cotizaciones.view"), c.listMonedasAdmin);
router.get("/catalogos/planes", requirePermission("cotizaciones.view"), c.listPlanesAdmin);

// Cálculo (según tu archivo actual)
router.get("/catalogos/calc-plan", requirePermission("cotizaciones.manage"), c.calcPlanAdmin);
router.get("/catalogos/suggest-planes", requirePermission("cotizaciones.manage"), c.suggestPlanesAdmin);
router.post("/cotizaciones_admin/upload-comprobante", requirePermission("cotizaciones.manage"), uploadPaymentProof.single("file"), c.uploadPagoComprobanteAdmin);

module.exports = router;

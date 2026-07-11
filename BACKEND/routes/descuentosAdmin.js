const express = require("express");
const router = express.Router();

const { authenticateToken } = require("../middlewares/auth");
const { requirePermission } = require("../middlewares/permissions");
const d = require("../controllers/descuentosAdminController");

router.use(authenticateToken);

// CRUD base
router.get("/descuentos_admin", requirePermission("descuentos.view"), d.listDescuentosAdmin);

// IMPORTANTE: catálogos antes de /:id
router.get("/descuentos_admin/catalogos", requirePermission("descuentos.view"), d.getDescuentoCatalogosAdmin);

// relaciones
router.get("/descuentos_admin/:id/planes", requirePermission("descuentos.view"), d.getDescuentoPlanesAdmin);
router.put("/descuentos_admin/:id/planes", requirePermission("descuentos.manage"), d.saveDescuentoPlanesAdmin);

router.get("/descuentos_admin/:id/paises", requirePermission("descuentos.view"), d.getDescuentoPaisesAdmin);
router.put("/descuentos_admin/:id/paises", requirePermission("descuentos.manage"), d.saveDescuentoPaisesAdmin);

router.get("/descuentos_admin/:id/destinos", requirePermission("descuentos.view"), d.getDescuentoDestinosAdmin);
router.put("/descuentos_admin/:id/destinos", requirePermission("descuentos.manage"), d.saveDescuentoDestinosAdmin);

router.get("/descuentos_admin/:id/proveedores", requirePermission("descuentos.view"), d.getDescuentoProveedoresAdmin);
router.put("/descuentos_admin/:id/proveedores", requirePermission("descuentos.manage"), d.saveDescuentoProveedoresAdmin);

router.get("/descuentos_admin/:id/tclientes", requirePermission("descuentos.view"), d.getDescuentoTClientesAdmin);
router.put("/descuentos_admin/:id/tclientes", requirePermission("descuentos.manage"), d.saveDescuentoTClientesAdmin);

// /:id siempre después de rutas específicas
router.get("/descuentos_admin/:id", requirePermission("descuentos.view"), d.getDescuentoAdmin);
router.post("/descuentos_admin", requirePermission("descuentos.manage"), d.createDescuentoAdmin);
router.put("/descuentos_admin/:id", requirePermission("descuentos.manage"), d.updateDescuentoAdmin);
router.delete("/descuentos_admin/:id", requirePermission("descuentos.manage"), d.deleteDescuentoAdmin);

module.exports = router;

const express = require("express");
const router = express.Router();

const { authenticateToken } = require("../middlewares/auth");
const { requirePermission } = require("../middlewares/permissions");
const v = require("../controllers/vouchersAdminController");

router.use(authenticateToken);

router.get("/vouchers_admin", requirePermission("vouchers.view"), v.listVouchersAdmin);
router.post("/vouchers_admin", requirePermission("vouchers.manage"), v.createVoucherAdmin);
router.get("/vouchers_admin/:id", requirePermission("vouchers.view"), v.getVoucherAdmin);
router.put("/vouchers_admin/:id", requirePermission("vouchers.manage"), v.updateVoucherAdmin);
router.delete("/vouchers_admin/:id", requirePermission("vouchers.manage"), v.deleteVoucherAdmin);

module.exports = router;

// routes/vouchers.js
const express = require("express");
const router = express.Router();

const {
  postSendVoucherByCotizacion,
  postValidarVoucher,
  getVoucherPdfByCotizacion,
  getVoucherPdfByCodigo,
} = require("../controllers/vouchersController");

// POST /api/vouchers/:id/send  (id = cotizacionId)
router.post("/:id/send", postSendVoucherByCotizacion);

// GET /api/vouchers/:id/pdf  (id = cotizacionId)
router.get("/:id/pdf", getVoucherPdfByCotizacion);

// GET /api/vouchers/codigo/:codigo/pdf
router.get("/codigo/:codigo/pdf", getVoucherPdfByCodigo);

// POST /api/vouchers/validar
router.post("/validar", postValidarVoucher);

module.exports = router;

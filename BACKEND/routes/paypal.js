const express = require("express");
const { createOrder, captureOrder } = require("../controllers/paypalController");

const router = express.Router();

router.post("/paypal/create-order", createOrder);
router.post("/paypal/capture-order", captureOrder);

module.exports = router;

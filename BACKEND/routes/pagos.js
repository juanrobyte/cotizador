const express = require("express");
const { generatePayment } = require("../controllers/pagosController");

const router = express.Router();

router.post("/generatePayment", generatePayment);

module.exports = router;

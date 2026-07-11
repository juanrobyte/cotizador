const express = require("express");
const { getMonedas } = require("../controllers/monedasController");

const router = express.Router();

router.get("/monedas", getMonedas);

module.exports = router;

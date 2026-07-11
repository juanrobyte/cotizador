const express = require("express");
const { getPaisesDestinos } = require("../controllers/paisesController");

const router = express.Router();

router.get("/paises", getPaisesDestinos);

module.exports = router;

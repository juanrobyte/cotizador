const express = require("express");
const {
  getCotizaciones,
  postCotizacion,
  putTitularCotizacion,
  putPlanCotizacion,
} = require("../controllers/cotizacionesController");

const router = express.Router();

router.get("/cotizaciones", getCotizaciones);
router.post("/cotizar", postCotizacion);
router.put("/cotizaciones/:id/titular", putTitularCotizacion);
router.put("/cotizaciones/:id/plan", putPlanCotizacion);

module.exports = router;

const express = require("express");
const { getPlanes, getPlanDetalle } = require("../controllers/planesController");

const router = express.Router();

router.get("/planes", getPlanes);
router.get("/planes/:id/detalle", getPlanDetalle);

module.exports = router;

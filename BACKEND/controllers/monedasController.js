const { conn } = require("../config/db");
const { success, fail } = require("../utils/apiResponse");

// GET /api/monedas
const getMonedas = async (req, res) => {
  try {
    const [monedas] = await conn.query(
      "SELECT id, nombre, abrev, tasa, simbolo, status FROM monedas WHERE status=1"
    );
    return success(res, { monedas });
  } catch (err) {
    console.error("Error getMonedas:", err);
    return fail(res, 500, "DB error (monedas)");
  }
};

module.exports = { getMonedas };

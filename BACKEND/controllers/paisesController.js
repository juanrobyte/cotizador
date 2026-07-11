const { conn } = require("../config/db");
const { success, fail } = require("../utils/apiResponse");

const getPaisesDestinos = async (req, res) => {
  try {
    const [paises, destinos] = await Promise.all([
      conn.query("SELECT * FROM paises ORDER BY nombre ASC").then(([rows]) => rows),
      conn.query("SELECT * FROM destinos ORDER BY nombre ASC").then(([rows]) => rows),
    ]);
    return success(res, { paises, destinos });
  } catch (err) {
    console.error("Error al obtener países y destinos", err);
    return fail(res, 500, "DB error (paises y destinos)");
  }
};

module.exports = { getPaisesDestinos };

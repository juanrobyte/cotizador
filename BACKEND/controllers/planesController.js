const { conn } = require("../config/db");

const getPlanes = async (req, res) => {
  try {
    const queryPlanes = "SELECT * FROM planes";
    const [planes] = await conn.query(queryPlanes);

    res.send({ ok: true, planes });
  } catch (err) {
    console.error("Error al obtener planes", err);
    res.status(500).send({ ok: false, error: "DB error (planes)" });
  }
};

const getPlanDetalle = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, error: "ID inválido" });
    }

    const [[plan]] = await conn.query(
      `SELECT id, nombre, razonrecomendado, masinfo FROM planes WHERE id = ? LIMIT 1`,
      [id],
    );
    if (!plan) return res.status(404).json({ ok: false, error: "Plan no encontrado" });

    const [categorias] = await conn.query(
      `SELECT id, nombre FROM categorias ORDER BY orden ASC, id ASC`,
    );
    const [allCoberturas] = await conn.query(
      `SELECT id, nombre, categoria_id, svg, destacada, orden, informacion, filtro
       FROM coberturas
       ORDER BY categoria_id ASC, orden ASC, id ASC`,
    );
    const [coberturas] = await conn.query(
      `SELECT cobertura_id, alcance, alcance_eng
       FROM planes_coberturas
       WHERE plane_id = ?
       ORDER BY cobertura_id ASC`,
      [id],
    );

    return res.json({
      ok: true,
      data: {
        plan: { ...plan, condicionesgenerales: null },
        categorias,
        allCoberturas,
        coberturas,
      },
    });
  } catch (err) {
    console.error("Error getPlanDetalle:", err);
    return res.status(500).json({ ok: false, error: "DB error (plan detalle)" });
  }
};

module.exports = { getPlanes, getPlanDetalle };

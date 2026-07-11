const { conn } = require("../config/db");
const tracking = require("./trackingService");

const containsAll = (arr1, arr2) => arr2.every((x) => arr1.includes(x));
const sameMembers = (arr1, arr2) => containsAll(arr1, arr2) && containsAll(arr2, arr1);

function toMoney(v) {
  const n = Number(v || 0);
  return Number.isFinite(n) ? Number(n.toFixed(2)) : 0;
}

async function hasRestrictionMatch(table, field, descuentoId, values = []) {
  const [rows] = await conn.query(
    `SELECT ${field} AS id FROM ${table} WHERE descuento_id = ?`,
    [descuentoId]
  );

  const allowed = rows.map((r) => Number(r.id));
  if (!allowed.length) return true; // sin restricción

  const checkValues = Array.isArray(values)
    ? values.map((v) => Number(v)).filter(Number.isFinite)
    : [Number(values)].filter(Number.isFinite);

  return checkValues.some((v) => allowed.includes(v));
}

async function buscarDescuentoValido({
  cupon,
  daysDiff,
  viajerosCount,
  origen,
  destinos,
  cliente_id,
  tcliente_id,
}) {
  const nombre = String(cupon || "").trim();
  if (!nombre) return null;

  const [rows] = await conn.query(
    `
    SELECT *
    FROM descuentos
    WHERE status = 1
      AND LOWER(TRIM(nombre)) = LOWER(TRIM(?))
    LIMIT 1
    `,
    [nombre]
  );

  const descuento = rows?.[0] || null;
  if (!descuento) return null;

  if (viajerosCount < Number(descuento.minimo || 0)) return null;
  if (viajerosCount > Number(descuento.maximo || 0)) return null;
  if (daysDiff < Number(descuento.mindias || 0)) return null;
  if (daysDiff > Number(descuento.maxdias || 0)) return null;

  const okPais = await hasRestrictionMatch(
    "descuentos_paises",
    "paise_id",
    descuento.id,
    origen
  );
  if (!okPais) return null;

  const okDestino = await hasRestrictionMatch(
    "descuentos_destinos",
    "destino_id",
    descuento.id,
    destinos
  );
  if (!okDestino) return null;

  if (cliente_id !== undefined && cliente_id !== null && cliente_id !== "") {
    const okCliente = await hasRestrictionMatch(
      "descuentos_clientes",
      "cliente_id",
      descuento.id,
      cliente_id
    );
    if (!okCliente) return null;
  }

  if (tcliente_id !== undefined && tcliente_id !== null && tcliente_id !== "") {
    const okTCliente = await hasRestrictionMatch(
      "descuentos_tclientes",
      "tcliente_id",
      descuento.id,
      tcliente_id
    );
    if (!okTCliente) return null;
  }

  return descuento;
}

async function planAllowedForDiscount(descuentoId, planeId) {
  if (!descuentoId) return true;

  const [rows] = await conn.query(
    `SELECT plane_id FROM descuentos_planes WHERE descuento_id = ?`,
    [descuentoId]
  );

  const allowed = rows.map((r) => Number(r.plane_id));
  if (!allowed.length) return true;

  return allowed.includes(Number(planeId));
}

const calcularCotizacion = async (data) => {
  const {
    origen,
    destinos,
    fechaStart,
    fechaEnd,
    correo,
    telefono,
    viajeros,
    destinos2,
    origen2,
    cupon,
    cliente_id,
    tcliente_id,
    quote_session_uid,
  } = data;

  const destinosArr = Array.isArray(destinos) ? destinos.map((d) => String(d)) : [];
  const viajerosArr = Array.isArray(viajeros) ? viajeros : [];

  const edades = viajerosArr
    .map((v) => parseInt(v.age, 10))
    .filter((n) => Number.isFinite(n));

  const minusAge = edades.length ? Math.min(...edades) : 0;
  const maxAge = edades.length ? Math.max(...edades) : 0;

  const date1 = new Date(fechaStart);
  const date2 = new Date(fechaEnd);
  const daysDiff =
    Math.round((date2.getTime() - date1.getTime()) / (1000 * 3600 * 24)) + 1;

  const securePlans = [];

  const queryCotizacion = `
    INSERT INTO cotizaciones (paise_id, salida, retorno, dias, emailcp, telefonocp, viajeros)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;
  const [resultCotizacion] = await conn.query(queryCotizacion, [
    origen,
    fechaStart,
    fechaEnd,
    daysDiff,
    correo,
    telefono,
    viajerosArr.length,
  ]);
  const insertId = resultCotizacion.insertId;

  if (quote_session_uid) {
    await tracking.linkCotizacion(quote_session_uid, insertId, {
      status: "quoted",
      current_step: "quoted",
      origin_id: origen,
      destination_ids: destinosArr,
      travelers_count: viajerosArr.length,
      start_date: fechaStart,
      end_date: fechaEnd,
      correo,
      telefono,
    }).catch((e) => console.error("tracking linkCotizacion error:", e));
  }

  for (const v of viajerosArr) {
    await conn.query(
      "INSERT INTO cotizaciones_viajeros (cotizacione_id, edad) VALUES (?, ?)",
      [insertId, v.age]
    );
  }

  for (const d of destinosArr) {
    await conn.query(
      "INSERT INTO cotizaciones_destinos (cotizacione_id, destino_id) VALUES (?, ?)",
      [insertId, d]
    );
  }

  const descuentoAplicado = await buscarDescuentoValido({
    cupon,
    daysDiff,
    viajerosCount: viajerosArr.length,
    origen,
    destinos: destinosArr,
    cliente_id,
    tcliente_id,
  });

  const [planes] = await conn.query("SELECT * FROM planes WHERE status = '1'");
  const [categorias] = await conn.query("SELECT * FROM categorias");
  const [allCoberturas] = await conn.query("SELECT * FROM coberturas");

  for (const position of planes) {
    if (!(daysDiff >= position.mindias && daysDiff <= position.maxdias)) continue;
    if (!(minusAge >= position.minedad && maxAge <= position.maxedad)) continue;

    const [planesPaises] = await conn.query(
      "SELECT * FROM planes_paises WHERE plane_id=? AND paise_id=?",
      [position.id, origen]
    );
    if (!planesPaises || !planesPaises.length) continue;

    const checkedCountry = planesPaises[0].plane_id;

    const [planesDestinos] = await conn.query(
      "SELECT * FROM planes_destinos WHERE plane_id=? AND destino_id IN (?)",
      [checkedCountry, destinosArr]
    );

    const destinosIDS = (planesDestinos || []).map((x) => String(x.destino_id));
    if (sameMembers(destinosArr, destinosIDS) !== true) continue;

    const [proveedores] = await conn.query("SELECT * FROM proveedores WHERE id=?", [
      position.proveedore_id,
    ]);
    const proveedorDef = proveedores?.[0] || null;

    const [planesTarifas] = await conn.query(
      "SELECT * FROM planes_tarifas WHERE plane_id=? AND dia=?",
      [position.id, daysDiff]
    );
    const tarifaDefBase = planesTarifas?.[0] || null;

    let tarifaDef = tarifaDefBase;
    let descuentoPlan = null;

    const canApplyDiscountToThisPlan = descuentoAplicado
      ? await planAllowedForDiscount(descuentoAplicado.id, position.id)
      : false;

    if (tarifaDefBase && descuentoAplicado && canApplyDiscountToThisPlan) {
      const porcentaje = toMoney(descuentoAplicado.descuento);
      const tarifaventaOriginal = toMoney(tarifaDefBase.tarifaventa);
      const descuentoMonto = toMoney((tarifaventaOriginal * porcentaje) / 100);
      const tarifaventaConDescuento = toMoney(tarifaventaOriginal - descuentoMonto);

      tarifaDef = {
        ...tarifaDefBase,
        tarifaventa_original: tarifaventaOriginal,
        descuento_porcentaje: porcentaje,
        descuento_monto: descuentoMonto,
        tarifaventa: tarifaventaConDescuento,
        cupon_aplicado: String(descuentoAplicado.nombre || "").trim(),
      };

      descuentoPlan = {
        id: descuentoAplicado.id,
        nombre: descuentoAplicado.nombre,
        porcentaje: porcentaje,
      };
    }

    const [coberturas] = await conn.query("SELECT * FROM planes_coberturas WHERE plane_id=?", [
      position.id,
    ]);
    const coberturasSelected = (coberturas || []).map((v) => v.cobertura_id);

    const [coberturaFetch] = coberturasSelected.length
      ? await conn.query("SELECT * FROM coberturas WHERE id IN (?)", [coberturasSelected])
      : [[]];

    const coberturaDef = (coberturas || []).map((x) => ({
      id: x.id,
      plane_id: x.plane_id,
      alcance: x.alcance,
      coberturaDetailed: (coberturaFetch || []).filter((item) => item.id === x.cobertura_id),
    }));

    securePlans.push({
      plan: position,
      proveedor: proveedorDef,
      tarifa: tarifaDef,
      coberturas: coberturaDef,
      descuento: descuentoPlan,
    });
  }

  return {
    securePlans,
    allCoberturas,
    categorias,
    insertId,
    status: 200,
    viajeros: viajerosArr,
    destinos: destinosArr,
    destinos2,
    origen2,
    fechaStart,
    fechaEnd,
    daysDiff,
    cupon:
      descuentoAplicado
        ? {
            valido: true,
            id: descuentoAplicado.id,
            nombre: descuentoAplicado.nombre,
            porcentaje: toMoney(descuentoAplicado.descuento),
          }
        : {
            valido: false,
            nombre: String(cupon || "").trim(),
          },
  };
};

const updatePlanCotizacion = async ({
  cotizacionId,
  plane_id,
  tarifa,
  moneda_id,
  abrev,
  tipocambio,
  totalplan,
}) => {
  const sql = `
    UPDATE cotizaciones
    SET
      plane_id = ?,
      tarifa = ?,
      moneda_id = ?,
      abrev = ?,
      tipocambio = ?,
      totalplan = ?
    WHERE id = ?
    LIMIT 1
  `;

  const [result] = await conn.query(sql, [
    plane_id,
    tarifa,
    moneda_id,
    abrev,
    tipocambio,
    totalplan,
    cotizacionId,
  ]);

  return result;
};

module.exports = { calcularCotizacion, updatePlanCotizacion };

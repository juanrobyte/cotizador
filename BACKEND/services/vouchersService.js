const { conn } = require("../config/db");

function buildVoucherCode(voucherId) {
  // Código simple (puedes cambiar formato)
  // Ej: CS-000000492
  return `CS-${String(voucherId).padStart(9, "0")}`;
}

async function ensureVoucherForCotizacion(cotizacionId) {
  let db;
  try {
    db = await conn.getConnection();
    await db.beginTransaction();

  // 1) traer cotización
  const [rows] = await db.query(
    `SELECT 
     id,
     plane_id,
     salida,
     retorno,
     moneda_id,
     abrev,
     tarifa,
     totalplan,
     tipocambio,
     viajeros,
     emailcp,
     nombrecp,
     apellidocp,
     proveedore_id,
     voucher_id,
     pago_id,
     metodopago,
     status,
     status2
   FROM cotizaciones
    WHERE id = ?
    LIMIT 1
    FOR UPDATE`,
    [cotizacionId],
  );

  const c = rows?.[0];
  if (!c) throw new Error("Cotización no encontrada");
  // ✅ SOLO crear/enviar voucher si el pago está confirmado
  if (!c.pago_id || Number(c.pago_id) <= 0) {
    throw new Error("Pago no confirmado: la cotización aún no tiene pago_id.");
  }
  // ✅ EMAIL TITULAR: siempre emailcp
  const titularEmail = (c.emailcp || "").trim();
  if (!titularEmail)
    throw new Error("La cotización no tiene emailcp (correo del titular)");

  // Si ya existe voucher_id, devolvemos eso
  if (c.voucher_id && Number(c.voucher_id) > 0) {
    const [vRows] = await db.query(
      "SELECT * FROM vouchers WHERE id=? LIMIT 1",
      [c.voucher_id],
    );
    await db.commit();
    return { cotizacion: c, voucher: vRows?.[0] || null, titularEmail };
  }

  // Evita duplicados si una ejecución previa creó voucher pero no actualizó cotización.
  const [existingRows] = await db.query(
    "SELECT * FROM vouchers WHERE cotizacione_id=? ORDER BY id DESC LIMIT 1",
    [cotizacionId],
  );
  if (existingRows?.[0]) {
    await db.query("UPDATE cotizaciones SET voucher_id=? WHERE id=? LIMIT 1", [
      existingRows[0].id,
      cotizacionId,
    ]);
    await db.commit();
    return { cotizacion: c, voucher: existingRows[0], titularEmail };
  }

  if (!c.plane_id || Number(c.plane_id) <= 0) {
    throw new Error(
      "La cotización no tiene plane_id. Asegura que guardas el plan antes del pago.",
    );
  }
  if (!c.moneda_id || Number(c.moneda_id) <= 0) {
    throw new Error(
      "La cotización no tiene moneda_id. Asegura que guardas la moneda antes del pago.",
    );
  }

  // 2) proveedore_id: si cotizaciones.proveedore_id es 0, tomarlo de planes
  let proveedoreId = Number(c.proveedore_id || 0);
  if (!proveedoreId) {
    const [pRows] = await db.query(
      "SELECT proveedore_id FROM planes WHERE id=? LIMIT 1",
      [c.plane_id],
    );
    proveedoreId = Number(pRows?.[0]?.proveedore_id || 0);
  }
  if (!proveedoreId)
    throw new Error("No se pudo determinar proveedore_id para el voucher");

  // 3) tarifa_id: tu tabla vouchers lo exige NOT NULL -> lo buscamos en planes_tarifas
  // OJO: en tu cálculo, totalplan = tarifa * dias, y 'tarifa' es por día.
  // En planes_tarifas tú guardas por 'dia' (días del viaje). En tu cotización, días = dias.
  const [dRows] = await db.query(
    "SELECT dias FROM cotizaciones WHERE id=? LIMIT 1",
    [cotizacionId],
  );
  const dias = Number(dRows?.[0]?.dias || 0);

  const [tRows] = await db.query(
    `SELECT id FROM planes_tarifas
     WHERE plane_id=? AND dia <= ?
     ORDER BY (dia = ?) DESC, dia DESC
     LIMIT 1`,
    [c.plane_id, dias, dias],
  );
  const tarifaId = Number(tRows?.[0]?.id || 0);
  if (!tarifaId)
    throw new Error(
      "No se pudo determinar tarifa_id (planes_tarifas) para el voucher",
    );

  // 4) insertar voucher (mínimo requerido por tu schema)
  const created = new Date().toISOString().slice(0, 10); // YYYY-MM-DD

  const [ins] = await db.query(
    `INSERT INTO vouchers
      (cotizacione_id, plane_id, moneda_id, tarifa_id, total, cambio, pasajeros, status, status2, codigo, proveedore_id, creator, created)
     VALUES
      (?, ?, ?, ?, ?, ?, ?, 1, 1, '', ?, 'system', ?)`,
    [
      cotizacionId,
      c.plane_id,
      c.moneda_id,
      tarifaId,
      Number(c.totalplan || 0), // total en la moneda seleccionada
      Number(c.tipocambio || 1), // tipo de cambio guardado
      Number(c.viajeros || 1),
      proveedoreId,
      created,
    ],
  );

  const voucherId = ins.insertId;

  // 5) generar codigo y actualizar voucher
  const codigo = buildVoucherCode(voucherId);
  await db.query("UPDATE vouchers SET codigo=? WHERE id=? LIMIT 1", [
    codigo,
    voucherId,
  ]);

  // 6) guardar en cotizaciones.voucher_id
  await db.query("UPDATE cotizaciones SET voucher_id=? WHERE id=? LIMIT 1", [
    voucherId,
    cotizacionId,
  ]);

  const [voucherRows] = await db.query(
    "SELECT * FROM vouchers WHERE id=? LIMIT 1",
    [voucherId],
  );

  await db.commit();
  return { cotizacion: c, voucher: voucherRows?.[0] || null, titularEmail };
  } catch (e) {
    if (db) try { await db.rollback(); } catch {}
    throw e;
  } finally {
    if (db) db.release();
  }
}

module.exports = { ensureVoucherForCotizacion };

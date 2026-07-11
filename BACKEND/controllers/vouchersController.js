const { conn } = require("../config/db");
const { ensureVoucherForCotizacion } = require("../services/vouchersService");
const { buildVoucherPdfBuffer } = require("../services/voucherPdfService");
const { sendMail } = require("../utils/mailer");
const tracking = require("../services/trackingService");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeVoucherInput(voucher) {
  const raw = String(voucher || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "")
    .replace(/[^A-Z0-9-]/g, "");
  if (!raw) return "";
  return raw.startsWith("CS-")
    ? raw
    : raw.startsWith("CS") && raw.length > 2
      ? `CS-${raw.slice(2)}`
      : raw;
}

function getFrontendBaseUrl(req) {
  return (
    process.env.FRONTEND_URL ||
    process.env.PUBLIC_FRONTEND_URL ||
    req.headers.origin ||
    "https://tumarca.example"
  ).replace(/\/+$/, "");
}

function buildVoucherEmail({ req, cotizacion, voucher, to }) {
  const nombre = `${cotizacion?.nombrecp || ""} ${cotizacion?.apellidocp || ""}`.trim() || "viajero";
  const codigo = voucher?.codigo || "";
  const validateUrl = `${getFrontendBaseUrl(req)}/validar-voucher?voucher=${encodeURIComponent(codigo)}`;
  const pdfUrl = `${req.protocol}://${req.get("host")}/api/vouchers/codigo/${encodeURIComponent(codigo)}/pdf`;
  const salida = formatDDMMYYYY(cotizacion?.salida) || "-";
  const retorno = formatDDMMYYYY(cotizacion?.retorno) || "-";

  return {
    to,
    subject: `Tu voucher Tu Marca ${codigo}`,
    html: `
      <div style="font-family:Arial,sans-serif;color:#0c1b2a;line-height:1.5">
        <h2 style="color:#0b86d1;margin-bottom:8px">Tu asistencia de viaje está confirmada</h2>
        <p>Hola ${nombre},</p>
        <p>Tu voucher fue generado correctamente.</p>
        <div style="background:#f3fbff;border:1px solid #cfefff;border-radius:14px;padding:16px;margin:18px 0">
          <p style="margin:0 0 8px"><b>Voucher:</b> ${codigo}</p>
          <p style="margin:0 0 8px"><b>Salida:</b> ${salida}</p>
          <p style="margin:0"><b>Retorno:</b> ${retorno}</p>
        </div>
        <p>Puedes validar tu asistencia en el siguiente enlace:</p>
        <p><a href="${validateUrl}" style="display:inline-block;background:#009D8C;color:white;padding:12px 18px;border-radius:999px;text-decoration:none;font-weight:bold">Validar voucher</a></p>
        <p>También adjuntamos el PDF del voucher. Puedes descargarlo de nuevo aquí:</p>
        <p><a href="${pdfUrl}" style="color:#1478a8;font-weight:bold">Descargar voucher PDF</a></p>
        <p style="font-size:12px;color:#667085">Si el botón no funciona, copia este enlace: ${validateUrl}</p>
      </div>
    `,
  };
}

/**
 * Helpers de fechas (evitan bugs por timezone)
 */
const toYMD = (val) => {
  // Devuelve "YYYY-MM-DD" o null
  if (!val) return null;

  // Si viene como Date (mysql2 suele devolver Date)
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString().slice(0, 10);
  }

  // Si viene como "YYYY-MM-DD" o "YYYY-MM-DDTHH:mm:ss.sssZ"
  const s = String(val).trim();
  if (!s) return null;

  // Si ya es YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;

  // Intentar parsear
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);

  return null;
};

const formatDDMMYYYY = (val) => {
  const ymd = toYMD(val);
  if (!ymd) return null;
  const [y, m, d] = ymd.split("-");
  return `${d}/${m}/${y}`;
};

/**
 * POST /api/vouchers/:id/send
 * id = cotizacionId
 */
const postSendVoucherByCotizacion = async (req, res) => {
  try {
    const cotizacionId = Number(req.params.id);

    if (!Number.isFinite(cotizacionId) || cotizacionId <= 0) {
      return res.status(400).json({ ok: false, error: "ID inválido." });
    }

    const requestedEmail = String(req.body?.email || "").trim().toLowerCase();
    if (requestedEmail && !EMAIL_RE.test(requestedEmail)) {
      return res.status(400).json({ ok: false, error: "Email inválido." });
    }

    // Esto crea el voucher si no existe (y exige pago_id confirmado)
    const result = await ensureVoucherForCotizacion(cotizacionId);
    const to = requestedEmail || result.titularEmail;
    if (!to || !EMAIL_RE.test(to)) {
      return res.status(400).json({ ok: false, error: "La cotización no tiene un email válido." });
    }

    let mailInfo = null;
    try {
      const pdfBuffer = await buildVoucherPdfBuffer({ cotizacionId, req });
      mailInfo = await sendMail({
        ...buildVoucherEmail({
        req,
        cotizacion: result.cotizacion,
        voucher: result.voucher,
        to,
        }),
        attachments: [
          {
            filename: `voucher-${result.voucher?.codigo || cotizacionId}.pdf`,
            content: pdfBuffer,
            contentType: "application/pdf",
          },
        ],
      });
      if (result.voucher?.id) {
        await conn.query("UPDATE vouchers SET enviado=1 WHERE id=? LIMIT 1", [result.voucher.id]);
      }
    } catch (mailErr) {
      console.error("send voucher mail error:", mailErr);
      await tracking.recordEvent({
        cotizacionId,
        eventName: "voucher_send_failed",
        step: "voucher_send_failed",
        payload: { error: mailErr?.message || "mail error" },
      }).catch((e) => console.error("tracking voucher fail event error:", e));
      return res.status(502).json({
        ok: false,
        error: "Voucher generado, pero no se pudo enviar el correo.",
        voucher_codigo: result.voucher?.codigo || null,
      });
    }

    await tracking.updateSessionByCotizacion(cotizacionId, {
      status: "voucher_sent",
      current_step: "voucher_sent",
    }).catch((e) => console.error("tracking voucher update error:", e));
    await tracking.recordEvent({
      cotizacionId,
      eventName: "voucher_sent",
      step: "voucher_sent",
      payload: { voucher_codigo: result.voucher?.codigo || null, enviado_a: to },
    }).catch((e) => console.error("tracking voucher event error:", e));

    return res.json({
      ok: true,
      message: "Voucher generado y enviado correctamente.",
      enviado_a: to,
      voucher_codigo: result.voucher?.codigo || null,
      mail_message_id: mailInfo?.messageId || null,
      data: {
        cotizacionId,
        cotizacion: result.cotizacion || null,
        voucher: result.voucher || null,
        titularEmail: result.titularEmail || null,
      },
    });
  } catch (err) {
    console.error("postSendVoucherByCotizacion error:", err);

    const msg = String(err?.message || "Error interno.");

    if (
      msg.includes("Cotización no encontrada") ||
      msg.includes("Pago no confirmado") ||
      msg.includes("plane_id") ||
      msg.includes("moneda_id") ||
      msg.includes("proveedore_id") ||
      msg.includes("tarifa_id")
    ) {
      return res.status(400).json({ ok: false, error: msg });
    }

    return res.status(500).json({ ok: false, error: "Error interno." });
  }
};

const getVoucherPdfByCotizacion = async (req, res) => {
  try {
    const cotizacionId = Number(req.params.id);
    if (!Number.isFinite(cotizacionId) || cotizacionId <= 0) {
      return res.status(400).json({ ok: false, error: "ID inválido." });
    }
    const pdfBuffer = await buildVoucherPdfBuffer({ cotizacionId, req });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="voucher-cotizacion-${cotizacionId}.pdf"`);
    return res.send(pdfBuffer);
  } catch (err) {
    console.error("getVoucherPdfByCotizacion error:", err);
    return res.status(err.status || 500).json({ ok: false, error: err.message || "Error generando PDF." });
  }
};

const getVoucherPdfByCodigo = async (req, res) => {
  try {
    const codigo = normalizeVoucherInput(req.params.codigo);
    if (!codigo) return res.status(400).json({ ok: false, error: "Código de voucher inválido." });
    const pdfBuffer = await buildVoucherPdfBuffer({ codigo, req });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="voucher-${codigo}.pdf"`);
    return res.send(pdfBuffer);
  } catch (err) {
    console.error("getVoucherPdfByCodigo error:", err);
    return res.status(err.status || 500).json({ ok: false, error: err.message || "Error generando PDF." });
  }
};

const postValidarVoucher = async (req, res) => {
  try {
    const { voucher } = req.body;

    if (!voucher || String(voucher).trim().length < 4) {
      return res.status(400).json({ ok: false, error: "Voucher inválido." });
    }

    // Normaliza entrada (acepta CS000000123 -> CS-000000123, etc.)
    const code = normalizeVoucherInput(voucher);

    const db = await conn.getConnection();

    try {
      const [rows] = await db.query(
        `
        SELECT
          v.id,
          v.codigo,
          v.cotizacione_id,
          v.plane_id,
          v.status,
          v.status2,
          v.created,
          v.hora,
          v.fechaanulacion,
          v.anulacion,

          p.id       AS plan_id,
          p.nombre   AS plan_nombre,
          p.razonrecomendado AS plan_badge,
          p.masinfo  AS plan_masinfo
        FROM vouchers v
        LEFT JOIN planes p ON p.id = v.plane_id
        WHERE v.codigo = ?
        LIMIT 1
        `,
        [code],
      );

      if (!rows || rows.length === 0) {
        return res.json({
          ok: true,
          valid: false,
          message: "Voucher no encontrado.",
          data: null,
        });
      }

      const v = rows[0];

      // ✅ Activo/Inactivo según tu tabla real
      const isAnulado =
        !!v.fechaanulacion ||
        (v.anulacion && String(v.anulacion).trim() !== "");

      const isActivoPorStatus =
        !isAnulado && Number(v.status) === 1 && Number(v.status2) === 1;

      // Traer cotización para: titular + fechas de viaje + lo que quieras mostrar
      let cot = null;
      const cotId = Number(v.cotizacione_id || 0);
      if (cotId > 0) {
        const [cRows] = await db.query(
          `SELECT * FROM cotizaciones WHERE id = ? LIMIT 1`,
          [cotId],
        );
        cot = cRows?.[0] || null;
      }

      const nombreCompleto =
        `${(cot?.nombrecp || "").trim()} ${(cot?.apellidocp || "").trim()}`.trim() ||
        null;
      const email = (cot?.emailcp || "").trim() || null;

      // Detectar fechas de viaje (usando salida/retorno que son DATE)
      const fecha_inicio = cot?.salida ?? null;
      const fecha_fin = cot?.retorno ?? null;
      const dias_viaje = cot?.dias ?? null;

      /**
       * ✅ FIX: si ya pasó la fecha de retorno => FINALIZADO
       * Comparación por "YYYY-MM-DD" para evitar timezone issues.
       */
      const todayYMD = new Date().toISOString().slice(0, 10);
      const retornoYMD = toYMD(fecha_fin);

      const isFinalizado =
        !!retornoYMD && todayYMD > retornoYMD; // hoy es mayor que retorno

      const isActivo = isActivoPorStatus && !isFinalizado;

      // ✅ Armar planData como tu modal lo espera (igual a lo que ya hacías)
      let planData = null;

      if (v.plan_id) {
        const [cats] = await db.query(
          `
          SELECT id, nombre
          FROM categorias
          ORDER BY orden ASC, id ASC
          `,
        );

        const [allCob] = await db.query(
          `
          SELECT
            id,
            nombre,
            categoria_id,
            svg,
            destacada,
            orden,
            informacion,
            filtro
          FROM coberturas
          ORDER BY categoria_id ASC, orden ASC, id ASC
          `,
        );

        const [incs] = await db.query(
          `
          SELECT
            pc.cobertura_id,
            pc.alcance,
            pc.alcance_eng
          FROM planes_coberturas pc
          WHERE pc.plane_id = ?
          ORDER BY pc.cobertura_id ASC
          `,
          [v.plan_id],
        );

        planData = {
          plan: {
            id: v.plan_id,
            nombre: v.plan_nombre || null,
            razonrecomendado: v.plan_badge || null,
            masinfo: v.plan_masinfo || null,
            condicionesgenerales: null,
          },
          categorias: Array.isArray(cats) ? cats : [],
          allCoberturas: Array.isArray(allCob) ? allCob : [],
          coberturas: Array.isArray(incs) ? incs : [],
        };
      }

      // Estado final
      const estado = isAnulado
        ? "ANULADO"
        : isFinalizado
          ? "FINALIZADO"
          : isActivo
            ? "ACTIVO"
            : "INACTIVO";

      const message = isActivo
        ? "Voucher válido. Asistencia confirmada."
        : isAnulado
          ? "Voucher anulado."
          : isFinalizado
            ? "Voucher finalizado (viaje ya culminó)."
            : "Voucher no activo.";

      return res.json({
        ok: true,
        valid: isActivo,
        message,
        data: {
          voucher: v.codigo,
          estado,

          cotizacione_id: v.cotizacione_id || null,
          nombre: nombreCompleto,
          email,

          plan: v.plan_nombre || null,
          plan_id: v.plan_id || null,
          plan_badge: v.plan_badge || null,

          // ✅ Fechas de viaje (desde cotizaciones)
          // Mantengo las originales para no romper nada
          fecha_inicio: fecha_inicio || null,
          fecha_fin: fecha_fin || null,

          // ✅ Extras útiles (sin romper front)
          fecha_inicio_fmt: formatDDMMYYYY(fecha_inicio),
          fecha_fin_fmt: formatDDMMYYYY(fecha_fin),

          dias_viaje: dias_viaje || null,

          plan_masinfo: v.plan_masinfo || null,
          plan_condicionesgenerales: null,

          planData,
        },
      });
    } finally {
      db.release();
    }
  } catch (err) {
    console.error("postValidarVoucher error:", err);
    return res.status(500).json({ ok: false, error: "Error interno." });
  }
};

module.exports = {
  postSendVoucherByCotizacion,
  postValidarVoucher,
  getVoucherPdfByCotizacion,
  getVoucherPdfByCodigo,
};

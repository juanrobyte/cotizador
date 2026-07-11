const fs = require("fs");
const path = require("path");
const PDFDocument = require("pdfkit");
const QRCode = require("qrcode");
const { conn } = require("../config/db");

const LOGO_PATH = path.resolve(__dirname, "../../FRONTEND/src/static/white-label-logo.png");

function fmtDate(value) {
  if (!value) return "-";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10) || "-";
  return d.toLocaleDateString("es-CO", { year: "numeric", month: "2-digit", day: "2-digit" });
}

function money(value, currency = "USD") {
  const n = Number(value || 0);
  if (!Number.isFinite(n)) return `0 ${currency}`;
  return `${currency || "USD"} ${n.toLocaleString("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function text(value, fallback = "-") {
  const clean = String(value || "").trim();
  return clean || fallback;
}

function normalizeCode(voucher) {
  const raw = String(voucher || "").trim().toUpperCase().replace(/\s+/g, "");
  if (!raw) return "";
  return raw.startsWith("CS-") ? raw : raw.startsWith("CS") ? `CS-${raw.slice(2)}` : raw;
}

function getFrontendBaseUrl(req) {
  const origin = req?.headers?.origin;
  const referer = req?.headers?.referer || req?.headers?.referrer;
  const refererOrigin = referer ? (() => {
    try { return new URL(referer).origin; } catch { return ""; }
  })() : "";

  return (
    process.env.FRONTEND_URL ||
    process.env.PUBLIC_FRONTEND_URL ||
    origin ||
    refererOrigin ||
    "http://localhost:5196"
  ).replace(/\/+$/, "");
}

async function getVoucherPdfData({ cotizacionId, codigo }) {
  const params = [];
  const where = cotizacionId ? "c.id = ?" : "v.codigo = ?";
  params.push(cotizacionId || normalizeCode(codigo));

  const [[row]] = await conn.query(
    `SELECT
      v.id AS voucher_id,
      v.codigo,
      v.created AS voucher_created,
      v.status AS voucher_status,
      v.status2 AS voucher_status2,
      c.id AS cotizacion_id,
      c.salida,
      c.retorno,
      c.dias,
      c.viajeros,
      c.emailcp,
      c.nombrecp,
      c.apellidocp,
      c.totalplan,
      c.abrev,
      c.metodopago,
      c.pago_id,
      p.id AS plan_id,
      p.nombre AS plan_nombre,
      p.razonrecomendado AS plan_badge,
      p.masinfo AS plan_masinfo,
      pg.fechapago,
      pg.created AS pago_created,
      pg.referencia AS pago_referencia
     FROM vouchers v
     JOIN cotizaciones c ON c.id = v.cotizacione_id
     LEFT JOIN planes p ON p.id = v.plane_id
     LEFT JOIN pagos pg ON pg.id = c.pago_id
     WHERE ${where}
     ORDER BY v.id DESC
     LIMIT 1`,
    params,
  );

  if (!row) return null;

  const [coverages] = await conn.query(
    `SELECT
      cb.nombre,
      cb.informacion,
      cat.nombre AS categoria,
      pc.alcance,
      pc.alcance_eng
     FROM planes_coberturas pc
     JOIN coberturas cb ON cb.id = pc.cobertura_id
     LEFT JOIN categorias cat ON cat.id = cb.categoria_id
     WHERE pc.plane_id = ?
     ORDER BY cat.orden ASC, cb.orden ASC, cb.id ASC`,
    [row.plan_id || 0],
  );

  return { ...row, coverages };
}

function drawRoundedRect(doc, x, y, w, h, color, strokeColor) {
  doc.save();
  doc.roundedRect(x, y, w, h, 14);
  if (color) doc.fill(color);
  if (strokeColor) doc.stroke(strokeColor);
  doc.restore();
}

function drawLabelValue(doc, label, value, x, y, w) {
  doc.fillColor("#6b7c8d").fontSize(8).font("Helvetica-Bold").text(label.toUpperCase(), x, y, { width: w });
  doc.fillColor("#102235").fontSize(11).font("Helvetica-Bold").text(text(value), x, y + 12, { width: w });
}

function stripHtml(value) {
  return String(value || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

async function buildVoucherPdfBuffer({ cotizacionId, codigo, req }) {
  const data = await getVoucherPdfData({ cotizacionId, codigo });
  if (!data) {
    const err = new Error("Voucher no encontrado");
    err.status = 404;
    throw err;
  }

  const frontendUrl = getFrontendBaseUrl(req);
  const validateUrl = `${frontendUrl}/validar-voucher?voucher=${encodeURIComponent(data.codigo)}`;
  const termsUrl = `${frontendUrl}/terminos-condiciones`;
  const validationQr = await QRCode.toDataURL(validateUrl, { margin: 1, width: 210 });
  const validationQrBuffer = Buffer.from(validationQr.split(",")[1], "base64");
  const logoExists = fs.existsSync(LOGO_PATH);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 34, bufferPages: true });
    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const pageW = doc.page.width;
    const pageH = doc.page.height;
    const left = 34;
    const right = pageW - 34;
    const width = right - left;
    const bottomLimit = pageH - 46;

    const paintPageBackground = () => {
      doc.rect(0, 0, pageW, pageH).fill("#f4fbfc");
      doc.circle(70, 70, 160).fillOpacity(0.14).fill("#7f1d1d").fillOpacity(1);
      doc.circle(pageW - 30, 20, 170).fillOpacity(0.12).fill("#1d4ed8").fillOpacity(1);
    };

    const addContentPage = (title) => {
      doc.addPage();
      paintPageBackground();
      doc.fillColor("#102235").font("Helvetica-Bold").fontSize(14).text(title, left, 44, { width });
      return 70;
    };

    const ensureSpace = (y, needed, title = "Coberturas incluidas") => {
      if (y + needed <= bottomLimit) return y;
      return addContentPage(title);
    };

    paintPageBackground();

    drawRoundedRect(doc, left, 28, width, 110, "#ffffff", "#f8d7da");
    if (logoExists) doc.image(LOGO_PATH, left + 18, 50, { width: 145 });
    else doc.fillColor("#7f1d1d").font("Helvetica-Bold").fontSize(18).text("Tu Marca", left + 24, 66, { width: 140 });
    doc.fillColor("#7f1d1d").font("Helvetica-Bold").fontSize(9).text("VOUCHER DE ASISTENCIA AL VIAJERO", left + 190, 48, { width: 250 });
    doc.fillColor("#102235").fontSize(25).text(data.codigo, left + 190, 64, { width: 250 });
    doc.fillColor("#4d6375").font("Helvetica").fontSize(10).text("Documento emitido por Tu Marca", left + 190, 96, { width: 260 });
    drawRoundedRect(doc, right - 126, 48, 92, 34, "#fef3c7");
    doc.fillColor("#7f1d1d").font("Helvetica-Bold").fontSize(13).text("ACTIVO", right - 106, 58, { width: 58, align: "center" });

    drawRoundedRect(doc, left, 154, width, 92, "#7f1d1d");
    const heroTitle = "Tu asistencia de viaje está confirmada";
    const heroText = "Presenta este documento y el código de voucher cuando requieras asistencia durante tu viaje.";
    doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(22);
    const heroTitleHeight = doc.heightOfString(heroTitle, { width: width - 48, lineGap: 2 });
    doc.text(heroTitle, left + 24, 174, { width: width - 48, lineGap: 2 });
    doc.font("Helvetica").fontSize(10).fillColor("#dffaf7").text(heroText, left + 24, 174 + heroTitleHeight + 8, { width: width - 48, lineGap: 2 });

    drawRoundedRect(doc, left, 262, width, 94, "#ffffff", "#dbe9ee");
    doc.fillColor("#102235").font("Helvetica-Bold").fontSize(13).text("Datos del titular y contrato", left + 18, 278);
    drawLabelValue(doc, "Titular", `${data.nombrecp || ""} ${data.apellidocp || ""}`.trim(), left + 18, 304, 160);
    drawLabelValue(doc, "Correo", data.emailcp, left + 190, 304, 170);
    drawLabelValue(doc, "Cotización", data.cotizacion_id, left + 374, 304, 72);
    drawLabelValue(doc, "Fecha contrato", fmtDate(data.fechapago || data.pago_created || data.voucher_created), left + 462, 304, 88);

    drawRoundedRect(doc, left, 372, width, 98, "#ffffff", "#dbe9ee");
    doc.fillColor("#102235").font("Helvetica-Bold").fontSize(13).text("Datos del viaje", left + 18, 388);
    drawLabelValue(doc, "Salida", fmtDate(data.salida), left + 18, 414, 98);
    drawLabelValue(doc, "Retorno", fmtDate(data.retorno), left + 130, 414, 98);
    drawLabelValue(doc, "Duración", `${data.dias || "-"} días`, left + 242, 414, 86);
    drawLabelValue(doc, "Pasajeros", data.viajeros, left + 344, 414, 80);
    drawLabelValue(doc, "Pago", data.metodopago || "PayPal", left + 440, 414, 100);

    drawRoundedRect(doc, left, 486, width, 106, "#ffffff", "#dbe9ee");
    doc.fillColor("#102235").font("Helvetica-Bold").fontSize(13).text("Plan contratado", left + 18, 502);
    drawLabelValue(doc, "Plan", data.plan_nombre, left + 18, 528, 260);
    drawLabelValue(doc, "Total", money(data.totalplan, data.abrev || "USD"), left + 304, 528, 112);
    drawLabelValue(doc, "Código", data.codigo, left + 436, 528, 100);
    if (data.plan_masinfo) {
      doc.fillColor("#4d6375").font("Helvetica").fontSize(9).text(stripHtml(data.plan_masinfo).slice(0, 210), left + 18, 568, { width: width - 36, height: 18, ellipsis: true });
    }

    drawRoundedRect(doc, left, 608, width, 138, "#ffffff", "#dbe9ee");
    doc.image(validationQrBuffer, left + 20, 630, { width: 82 });
    doc.fillColor("#102235").font("Helvetica-Bold").fontSize(13).text("Consulta la validez de este voucher", left + 124, 630, { width: width - 160 });
    doc.fillColor("#4d6375").font("Helvetica").fontSize(10).text(
      "Escanea el código QR para confirmar que el voucher se encuentra registrado y activo en Tu Marca.",
      left + 124,
      652,
      { width: width - 160, lineGap: 2 },
    );
    doc.fillColor("#6b7c8d").font("Helvetica").fontSize(8).text(`Validación: ${validateUrl}`, left + 124, 694, { width: width - 160, height: 11, ellipsis: true });
    doc.fillColor("#6b7c8d").font("Helvetica").fontSize(8).text(
      `Este voucher está sujeto a los términos y condiciones de Tu Marca: ${termsUrl}`,
      left + 124,
      710,
      { width: width - 160, height: 24, ellipsis: true },
    );

    let y = addContentPage("Coberturas incluidas");

    const coverages = Array.isArray(data.coverages) ? data.coverages : [];
    coverages.forEach((cov, index) => {
      const name = text(cov.nombre);
      const category = text(cov.categoria, "General");
      const scope = text(cov.alcance);
      doc.font("Helvetica-Bold").fontSize(9);
      const nameH = doc.heightOfString(name, { width: 230, lineGap: 1 });
      doc.font("Helvetica").fontSize(8);
      const categoryH = doc.heightOfString(category, { width: 84, lineGap: 1 });
      doc.font("Helvetica-Bold").fontSize(9);
      const scopeH = doc.heightOfString(scope, { width: 158, align: "right", lineGap: 1 });
      const rowH = Math.max(40, Math.ceil(Math.max(nameH, categoryH, scopeH)) + 20);

      y = ensureSpace(y, rowH + 6);
      drawRoundedRect(doc, left, y, width, rowH, index % 2 === 0 ? "#ffffff" : "#f7fcfd", "#e4f0f2");
      doc.fillColor("#102235").font("Helvetica-Bold").fontSize(9).text(name, left + 12, y + 9, { width: 230, lineGap: 1 });
      doc.fillColor("#6b7c8d").font("Helvetica").fontSize(8).text(category, left + 258, y + 9, { width: 84, lineGap: 1 });
      doc.fillColor("#7f1d1d").font("Helvetica-Bold").fontSize(9).text(scope, left + 360, y + 9, { width: 158, align: "right", lineGap: 1 });
      y += rowH + 6;
    });

    if (!coverages.length) {
      doc.fillColor("#6b7c8d").font("Helvetica").fontSize(10).text("No se encontraron coberturas asociadas al plan en el sistema.", left, y);
      y += 28;
    }
    doc.end();
  });
}

module.exports = {
  buildVoucherPdfBuffer,
  getVoucherPdfData,
};

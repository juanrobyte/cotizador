const axios = require("axios").default;
const { conn } = require("../config/db");
const { success, fail, parsePositiveInt } = require("../utils/apiResponse");
const tracking = require("../services/trackingService");

/**
 * PayPal REST (Orders v2) - Sandbox/Live
 *
 * Requisitos .env:
 *   PAYPAL_CLIENT_ID=...
 *   PAYPAL_CLIENT_SECRET=...
 *   PAYPAL_ENV=sandbox   # o live
 */

const getPaypalBaseUrl = () => {
  const env = (process.env.PAYPAL_ENV || "sandbox").toLowerCase();
  return env === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";
};

const generateAccessToken = async () => {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("Faltan PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET en .env");
  }

  const baseURL = getPaypalBaseUrl();
  const url = `${baseURL}/v1/oauth2/token`;

  // PayPal exige x-www-form-urlencoded para el token
  const body = new URLSearchParams({ grant_type: "client_credentials" });

  const res = await axios.post(url, body.toString(), {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    auth: { username: clientId, password: clientSecret },
  });

  return res.data.access_token;
};

const ORDER_ID_RE = /^[A-Z0-9_-]{8,80}$/i;
const ALLOWED_CURRENCIES = new Set(["USD"]);

function publicPaypalError(error, fallback) {
  const paypal = error?.response?.data;
  const issue = paypal?.details?.[0]?.issue || paypal?.name || "";
  const description = paypal?.details?.[0]?.description || paypal?.message || "";

  if (error?.status) return { status: error.status, message: error.message };
  if (error?.code?.startsWith?.("ER_")) {
    return {
      status: 500,
      message: "El pago fue procesado por PayPal, pero no pudimos registrarlo en la base de datos. Contacta soporte antes de intentar pagar de nuevo.",
      details: { source: "database", code: error.code },
    };
  }
  if (issue === "AUTHENTICATION_FAILURE" || paypal?.error === "invalid_client") {
    return {
      status: 502,
      message: "PayPal rechazó la autenticación del comercio. Revisa las credenciales configuradas.",
      details: { source: "paypal", issue: issue || paypal?.error },
    };
  }
  if (issue || description) {
    return {
      status: 502,
      message: `PayPal rechazó la operación: ${description || issue}`,
      details: { source: "paypal", issue, debug_id: paypal?.debug_id || null },
    };
  }
  return { status: 500, message: fallback };
}

function money(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Number(n.toFixed(2)) : null;
}

async function getQuotePaymentData(cotizacionId, db = conn) {
  const [[quote]] = await db.query(
    `SELECT c.id, c.recibo_id, c.proveedore_id, c.total, c.totalcambio, c.totalplan,
            c.tipocambio, c.abrev, c.status, c.pago_id, m.abrev AS moneda_abrev
     FROM cotizaciones c
     LEFT JOIN monedas m ON m.id = c.moneda_id
     WHERE c.id = ?
     LIMIT 1`,
    [cotizacionId],
  );
  if (!quote) return null;

  const selectedCurrency = String(quote.abrev || quote.moneda_abrev || "USD").toUpperCase();
  const exchangeRate = money(quote.tipocambio) || 1;
  const totalPlan = money(quote.totalplan);
  const totalCambio = money(quote.totalcambio);
  const total = money(quote.total);

  let amount = null;
  if (selectedCurrency === "USD" && totalPlan) {
    amount = totalPlan;
  } else if (totalPlan && exchangeRate) {
    amount = money(totalPlan / exchangeRate);
  } else {
    amount = money(totalCambio || total);
  }

  return {
    ...quote,
    amount,
    currency: "USD",
  };
}

function assertOrderId(orderID) {
  const clean = String(orderID || "").trim();
  if (!ORDER_ID_RE.test(clean)) {
    const err = new Error("orderID inválido");
    err.status = 400;
    throw err;
  }
  return clean;
}

/**
 * POST /api/paypal/create-order
 * body: { amount: number|string, currency?: string, cotizacionId?: number|string }
 */
const createOrder = async (req, res) => {
  try {
    const { currency = "USD", cotizacionId } = req.body || {};
    const cid = parsePositiveInt(cotizacionId, "cotizacionId");
    const currencyCode = String(currency || "USD").toUpperCase();
    if (!ALLOWED_CURRENCIES.has(currencyCode)) return fail(res, 400, "currency inválida");

    const quote = await getQuotePaymentData(cid);
    if (!quote) return fail(res, 404, "Cotización no encontrada");
    if (!quote.amount) {
      return fail(res, 400, "No se pudo calcular el monto a pagar. Vuelve a seleccionar el plan antes de pagar.", {
        cotizacionId: cid,
        totalplan: quote.totalplan,
        total: quote.total,
        totalcambio: quote.totalcambio,
        tipocambio: quote.tipocambio,
        moneda: quote.abrev || quote.moneda_abrev || null,
      });
    }
    if (Number(quote.status) === 1 && quote.pago_id) return fail(res, 409, "La cotización ya está pagada");

    await tracking.updateSessionByCotizacion(cid, {
      status: "payment_started",
      current_step: "payment_started",
    }).catch((e) => console.error("tracking payment_started update error:", e));
    await tracking.recordEvent({
      cotizacionId: cid,
      eventName: "paypal_order_create_started",
      step: "payment_started",
      payload: { currency: currencyCode },
    }).catch((e) => console.error("tracking payment_started event error:", e));

    const accessToken = await generateAccessToken();
    const baseURL = getPaypalBaseUrl();

    console.log("PayPal create-order", {
      cotizacionId: cid,
      amount: quote.amount,
      currency: currencyCode,
      sourceCurrency: quote.abrev || quote.moneda_abrev || null,
      env: process.env.PAYPAL_ENV || "sandbox",
    });

    const payload = {
      intent: "CAPTURE",
      purchase_units: [
        {
          amount: {
            currency_code: currencyCode,
            value: quote.amount.toFixed(2),
          },
          custom_id: String(cid),
          description: "Tu Marca - asistencia al viajero",
        },
      ],
      application_context: {
        brand_name: "Tu Marca",
        user_action: "PAY_NOW",
      },
    };

    const response = await axios.post(`${baseURL}/v2/checkout/orders`, payload, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
    });

    await tracking.recordEvent({
      cotizacionId: cid,
      eventName: "paypal_order_created",
      step: "payment_started",
      payload: { paypal_order_id: response.data.id },
    }).catch((e) => console.error("tracking paypal_order_created error:", e));

    return success(res, { id: response.data.id, raw: response.data });
  } catch (error) {
    console.error("PayPal createOrder error:", error?.response?.data || error);
    const parsed = publicPaypalError(error, "No pudimos crear la orden en PayPal. Intenta nuevamente o contacta soporte.");
    return fail(res, parsed.status, parsed.message, parsed.details);
  }
};

/**
 * POST /api/paypal/capture-order
 * body: { orderID: string, cotizacionId?: number|string }
 */
/**
 * POST /api/paypal/capture-order
 * body: { orderID: string, cotizacionId: number|string }
 */
const captureOrder = async (req, res) => {
  let db;
  try {
    const { orderID, cotizacionId } = req.body || {};

    const cleanOrderID = assertOrderId(orderID);
    const cid = parsePositiveInt(cotizacionId, "cotizacionId");

    const [[alreadyPaid]] = await conn.query(
      `SELECT id FROM pagos WHERE referencia = ? AND cotizacione_id = ? LIMIT 1`,
      [cleanOrderID, cid],
    );
    if (alreadyPaid) {
      return success(res, {
        cotizacionId: cid,
        pagoId: alreadyPaid.id,
        paypal: { orderID: cleanOrderID, status: "COMPLETED" },
        idempotent: true,
      });
    }

    const accessToken = await generateAccessToken();
    const baseURL = getPaypalBaseUrl();

    console.log("PayPal capture-order started", { cotizacionId: cid, orderID: cleanOrderID });

    // 1) CAPTURE en PayPal
    const response = await axios.post(
      `${baseURL}/v2/checkout/orders/${encodeURIComponent(cleanOrderID)}/capture`,
      {},
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    const paypalStatus = response?.data?.status; // "COMPLETED" si todo OK
    console.log("PayPal capture-order response", { cotizacionId: cid, orderID: cleanOrderID, status: paypalStatus });
    if (paypalStatus !== "COMPLETED") {
      return fail(res, 400, "Pago no completado en PayPal", {
        paypal_status: paypalStatus,
        raw: response.data,
      });
    }

    // 2) Leer monto/currency desde la respuesta (por si lo necesitas)
    const pu = response?.data?.purchase_units?.[0];
    const cap = pu?.payments?.captures?.[0];
    const amountValue = cap?.amount?.value ? Number(cap.amount.value) : null;
    const currency = cap?.amount?.currency_code || "USD";
    const captureId = cap?.id || "";
    const customId = pu?.custom_id ? Number(pu.custom_id) : null;

    if (!captureId) return fail(res, 400, "PayPal no devolvió capture id");
    if (customId !== cid) return fail(res, 400, "La orden PayPal no corresponde a la cotización");
    if (!ALLOWED_CURRENCIES.has(String(currency).toUpperCase())) return fail(res, 400, "Currency PayPal inválida");

    // 3) Buscar datos de la cotización para insertar pago correctamente
    db = await conn.getConnection();
    await db.beginTransaction();

    const c = await getQuotePaymentData(cid, db);
    if (!c) {
      await db.rollback();
      return fail(res, 404, "Cotización no encontrada");
    }

    const [[existing]] = await db.query(
      `SELECT id FROM pagos WHERE paypal = ? LIMIT 1`,
      [captureId],
    );
    if (existing) {
      await db.commit();
      return success(res, {
        cotizacionId: cid,
        pagoId: existing.id,
        paypal: { orderID: cleanOrderID, captureId, status: paypalStatus, currency, amount: amountValue },
        idempotent: true,
      });
    }

    const expectedAmount = c.amount;
    if (!expectedAmount || Math.abs(Number(amountValue) - expectedAmount) > 0.01) {
      await db.rollback();
      return fail(res, 400, "PayPal confirmó un monto diferente al de la cotización. No registramos el pago por seguridad.", {
        expected: expectedAmount,
        received: amountValue,
        currency,
      });
    }

    const reciboId = Number(c.recibo_id || 0);
    const proveedoreId = Number(c.proveedore_id || 0);

    // Si PayPal no devolvió monto por alguna razón, usa el total de la cotización
    const monto = amountValue;

    // 4) Insertar en tabla pagos con status=1
    // OJO: en tu SQL, pagos.monto es float(11,0) (sin decimales),
    // así que lo redondeamos para evitar truncados raros.
    const montoDB = Math.round(monto);

    const created = new Date().toISOString().slice(0, 10);

    const [insPago] = await db.query(
      `INSERT INTO pagos
        (status, recibo_id, cotizacione_id, proveedore_id, canale_id, monto, referencia, created, paypal, metodo)
       VALUES
        (?,      ?,         ?,             ?,            ?,       ?,     ?,         ?,       ?,      ?)`,
      [
        1, // status pagado
        reciboId || 0,
        cid,
        proveedoreId || 0,
        null,
        montoDB,
        cleanOrderID, // referencia
        created,
        captureId || orderID, // paypal
        "paypal",
      ]
    );

    const pagoId = insPago.insertId;

    // 5) Marcar cotización como pagada y guardar pago_id
    await db.query(
      `UPDATE cotizaciones
       SET metodopago = ?, status = ?, pago_id = ?
       WHERE id = ?
       LIMIT 1`,
      ["paypal", 1, pagoId, cid]
    );

    await db.commit();

    await tracking.updateSessionByCotizacion(cid, {
      status: "payment_approved",
      current_step: "payment_approved",
    }).catch((e) => console.error("tracking payment approved update error:", e));
    await tracking.recordEvent({
      cotizacionId: cid,
      eventName: "payment_approved",
      step: "payment_approved",
      payload: { orderID: cleanOrderID, captureId, amount: monto, currency },
    }).catch((e) => console.error("tracking payment approved event error:", e));

    return success(res, {
      cotizacionId: cid,
      pagoId,
      paypal: {
        orderID: cleanOrderID,
        captureId,
        status: paypalStatus,
        currency,
        amount: monto,
      },
      raw: response.data,
    });
  } catch (error) {
    if (db) try { await db.rollback(); } catch {}
    console.error("PayPal captureOrder error:", error?.response?.data || error);
    const cid = Number(req.body?.cotizacionId || 0);
    if (cid) {
      await tracking.recordEvent({
        cotizacionId: cid,
        eventName: "payment_failed",
        step: "payment_started",
        payload: { error: error?.message || "capture error" },
      }).catch((e) => console.error("tracking payment_failed event error:", e));
    }
    const parsed = publicPaypalError(error, "PayPal no pudo confirmar el pago. Si el cargo aparece en tu cuenta, contacta soporte con el comprobante.");
    return fail(res, parsed.status, parsed.message, parsed.details);
  } finally {
    if (db) db.release();
  }
};


module.exports = { createOrder, captureOrder };

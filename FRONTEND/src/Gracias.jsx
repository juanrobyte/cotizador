import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./styles/Viajeros.css";
import "./styles/Gracias.css";
import axios from "axios";
import { FaCheckCircle } from "react-icons/fa";
import { FaChevronLeft } from "react-icons/fa6";
import Navbar from "./components/Navbar";
import { getCheckoutState, trackEvent, trackOnce, updateTrackingSession } from "./services/tracking";

function formatDestinos(raw) {
  if (Array.isArray(raw)) return raw.filter(Boolean).join(" - ");
  const s = raw ? String(raw) : "";
  if (!s) return "-";
  if (/[,\-\/•|]/.test(s)) return s;
  return s.replace(/([a-záéíóúñ])([A-ZÁÉÍÓÚÑ])/g, "$1 • $2");
}

export default function Gracias() {
  const [menuVisible, setMenuVisible] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // ✅ Soporta data por state (cuando vienes desde la app)
  // ✅ y también por query params (cuando vuelves del proveedor de pago)
  const state = location?.state || getCheckoutState() || {};
  const searchParams = useMemo(
    () => new URLSearchParams(location.search),
    [location.search],
  );

  const statusQP = (searchParams.get("status") || "").toLowerCase(); // success|approved|ok
  const orderIdQP =
    searchParams.get("order_id") || searchParams.get("orderId") || "";
  const emailQP = searchParams.get("email") || "";

  const isSuccess =
    statusQP === "success" ||
    statusQP === "approved" ||
    statusQP === "ok" ||
    state?.status === "success";

  const orderId = state?.order_id || state?.orderId || orderIdQP || "";
  const titularEmailFromViajeros = Array.isArray(state?.viajeros)
    ? state.viajeros.find((v) => v?.titular)?.correo ||
      state.viajeros.find((v) => v?.titular)?.email ||
      ""
    : "";
  const buyerEmail =
    (state?.fullData?.emailcp || "").trim() ||
    (titularEmailFromViajeros || "").trim() ||
    (state?.email || "").trim() ||
    (state?.buyerEmail || "").trim() ||
    (emailQP || "").trim() ||
    "";

  const planName = state?.planInfo?.plan?.nombre || "Tu plan";
  const totalUSD =
    state?.planInfo?.tarifa?.tarifaventa ?? state?.totalUSD ?? "—";
  const fechaStart = state?.fullData?.fechaStart || "—";
  const fechaEnd = state?.fullData?.fechaEnd || "—";
  const daysDiff = state?.fullData?.daysDiff || "—";
  const destinosLabel = formatDestinos(
    state?.fullData?.destinos2 ?? state?.fullData?.destinos,
  );

  const personas = Array.isArray(state?.viajeros)
    ? state.viajeros.length
    : state?.fullData?.personas || 1;

  // ===== envío de voucher/email =====
  const [sending, setSending] = useState(false);
  const [sentOk, setSentOk] = useState(false);
  const [sentErr, setSentErr] = useState("");
  const [displayEmail, setDisplayEmail] = useState(buyerEmail || "");
  const [voucherCodigo, setVoucherCodigo] = useState(
    state?.voucher_codigo || state?.voucherCodigo || "",
  );

  const [manualEmail, setManualEmail] = useState("");
  const [sentTo, setSentTo] = useState("");

  const cotizacionId =
    state?.fullData?.insertId ||
    state?.fullData?.cotizacionId ||
    state?.insertId ||
    state?.cotizacionId ||
    null;

  const API = import.meta.env.VITE_API_URL?.replace(/\/+$/, "") || "";

  const sendVoucher = async () => {
    if (!cotizacionId) {
      setSentErr("No pude detectar la cotización (cotizacionId).");
      return;
    }

    try {
      setSending(true);
      setSentErr("");
      setSentOk(false);
      trackEvent("voucher_send_started", { cotizacionId }, { step: "voucher_send_started" });

      // ✅ Email opcional (override). Si no se envía, backend usa cotizaciones.emailcp
      const payload = {};
      if ((manualEmail || "").trim()) payload.email = manualEmail.trim();

      const res = await axios.post(
        `${API}/api/vouchers/${cotizacionId}/send`,
        payload,
      );

      if (res?.data?.ok) {
        setSentOk(true);

        // ✅ Usa lo que realmente usó el backend
        const usedEmail = (
          res.data.enviado_a ||
          res.data?.data?.titularEmail ||
          payload.email ||
          buyerEmail ||
          ""
        ).trim();
        if (usedEmail) {
          setSentTo(usedEmail);
          setDisplayEmail(usedEmail);
        }

        // ✅ Voucher real (vouchers.codigo)
        const code = res.data.voucher_codigo || res.data?.data?.voucher?.codigo;
        if (code) setVoucherCodigo(code);
        trackEvent("voucher_sent", { cotizacionId, voucher_codigo: code || voucherCodigo }, { step: "voucher_sent" });
        updateTrackingSession({ status: "voucher_sent", current_step: "voucher_sent" });
      } else {
        setSentErr(res?.data?.error || "No se pudo enviar el voucher.");
      }
    } catch (e) {
      trackEvent("voucher_send_failed", { cotizacionId, error: e?.response?.data?.error || e?.message || "voucher error" }, { step: "voucher_send_failed" });
      setSentErr(
        e?.response?.data?.error ||
          "Error enviando el voucher (backend). Revisa logs.",
      );
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (buyerEmail) setDisplayEmail(buyerEmail);
  }, [buyerEmail]);

  useEffect(() => {
    trackOnce("thank_you_viewed", "thank_you_viewed", { cotizacionId, status: isSuccess ? "success" : "pending" }, { step: "thank_you" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-enviar una vez si la compra fue exitosa
  useEffect(() => {
    if (!isSuccess) return;
    if (sentOk) return;

    if (cotizacionId) sendVoucher();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSuccess, orderId, cotizacionId]);

  return (
    <div className="vx-page gx-page" id="Gracias-seccion">
      {/* ===== HERO (igual estilo Viajeros) ===== */}
      <div className="vx-hero">
        <div className="vx-heroInner">
          <h1 className="vx-title">¡Gracias por tu compra!</h1>
          <p className="vx-subtitle">
            {isSuccess
              ? "Tu pago fue procesado correctamente."
              : "Estamos validando tu pago."}
          </p>

          {/* ✅ Stepper mismo que Planes/Viajeros/Pagos, todos completos */}
          <div className="planesTop">
            <div className="planesStepper" aria-label="Progreso">
              <div className="step isDone">
                <span className="dot" />
                Cotización
              </div>

              <span className="line" />

              <div className="step isDone">
                <span className="dot" />
                Planes
              </div>

              <span className="line" />

              <div className="step isDone">
                <span className="dot" />
                Viajeros
              </div>

              <span className="line" />

              <div className="step isDone">
                <span className="dot" />
                Pago
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ===== CONTENIDO ===== */}
      <div className="vx-wrap">
        <div className="vx-topbar">
          <button
            className="vx-back"
            onClick={() => navigate("/")}
            type="button"
          >
            <FaChevronLeft />
            <span>Ir al inicio</span>
          </button>
        </div>

        <div className="vx-grid">
          {/* LEFT */}
          <div className="vx-left">
            <div className="vx-card gx-card">
              <div className="vx-cardHead">
                <div className="vx-cardHeadLeft">
                  <div className="gx-successIcon">
                    <FaCheckCircle />
                  </div>
                  <div className="vx-cardHeadText">
                    <h3 className="vx-cardTitle">Compra confirmada</h3>
                    <div className="vx-miniMeta">
                      {voucherCodigo ? (
                        <>
                          Voucher <b>#{voucherCodigo}</b>
                        </>
                      ) : isSuccess ? (
                        "Generando voucher..."
                      ) : (
                        "Pago en validación"
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="vx-cardBody">
                <div className="gx-info">
                  <div className="gx-infoRow">
                    <span className="gx-k">Voucher y asistencia</span>
                    <span className="gx-v">
                      {displayEmail ? (
                        <>
                          Enviaremos el voucher y la información de asistencia a{" "}
                          <b>{displayEmail}</b>.
                        </>
                      ) : (
                        <>
                          No detecté el email. Puedes reenviarlo manualmente
                          abajo.
                        </>
                      )}
                    </span>
                  </div>

                  <div className="gx-infoRow">
                    <span className="gx-k">Estado</span>
                    <span className={`gx-v ${isSuccess ? "is-ok" : "is-warn"}`}>
                      {isSuccess ? "Pago aprobado" : "En validación"}
                    </span>
                  </div>
                </div>

                {/* Estado envío */}
                <div className="gx-sendBox">
                  {sentOk ? (
                    <div className="gx-sentOk">
                      ✅ Voucher enviado a{" "}
                      <b>{sentTo || displayEmail || "tu correo"}</b>. Revisa tu
                      bandeja (y spam/promociones).
                    </div>
                  ) : (
                    <>
                      {sentErr ? (
                        <div className="gx-sentErr">⚠️ {sentErr}</div>
                      ) : null}

                      {/* ✅ AQUÍ VA EL INPUT */}
                      <div className="gx-manualEmail">
                        <label className="gx-k">
                          Reenviar a otro correo (opcional)
                        </label>
                        <input
                          type="email"
                          value={manualEmail}
                          onChange={(e) => setManualEmail(e.target.value)}
                          placeholder="correo@ejemplo.com"
                          className="vx-input"
                        />
                      </div>

                      <button
                        type="button"
                        className={`vx-cta ${sending || !isSuccess ? "is-disabled" : ""}`}
                        disabled={sending || !isSuccess}
                        onClick={sendVoucher}
                      >
                        {sending
                          ? "Enviando voucher..."
                          : "Reenviar voucher al email"}
                      </button>

                      <div className="vx-lock gx-lock">
                        <span className="vx-lockIco">📩</span>
                        <span>
                          El envío depende del correo detectado y del endpoint
                          del backend.
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: resumen (igual que Viajeros) */}
          <aside className="vx-right">
            <div className="vx-summary">
              <div className="vx-summaryTitle">Resumen de tu compra</div>

              <div className="vx-summaryPlan">
                <div className="vx-summaryPlanName">{planName}</div>
              </div>

              <div className="vx-summaryDivider" />

              <div className="vx-summarySection">
                <div className="vx-summarySectionTitle">
                  Detalle del servicio
                </div>

                <div className="vx-summaryRow">
                  <span className="vx-summaryK">Fechas</span>
                  <span className="vx-summaryV">
                    {fechaStart} — {fechaEnd}{" "}
                    <b className="vx-days">({daysDiff} días)</b>
                  </span>
                </div>

                <div className="vx-summaryRow">
                  <span className="vx-summaryK">Destino</span>
                  <span className="vx-summaryV">{destinosLabel}</span>
                </div>

                <div className="vx-summaryRow">
                  <span className="vx-summaryK">Personas</span>
                  <span className="vx-summaryV">{personas}</span>
                </div>
              </div>

              <div className="vx-summaryDivider" />

              <div className="vx-total">
                <span>TOTAL</span>
                <b>USD {totalUSD}</b>
              </div>

              <div className="vx-lock">
                <span className="vx-lockIco">🔒</span>
                <span>Gracias por confiar en Tu Marca.</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

import React, { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./styles/Pagos.css";
import { FaChevronLeft } from "react-icons/fa6";
import { FaRegCreditCard } from "react-icons/fa";
import { FaPaypal } from "react-icons/fa6";
import Navbar from "./components/Navbar";
import axios from "axios";
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import { getCheckoutState, persistCheckoutState, trackEvent, trackOnce, updateTrackingSession } from "./services/tracking";

// helpers (mismo enfoque que Viajeros)
function formatDestinos(raw) {
  if (Array.isArray(raw)) return raw.filter(Boolean).join(" - ");
  const s = raw ? String(raw) : "";
  if (!s) return "-";
  if (/[,\-\/•|]/.test(s)) return s;
  return s.replace(/([a-záéíóúñ])([A-ZÁÉÍÓÚÑ])/g, "$1 • $2");
}

const Pagos = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [menuVisible, setMenuVisible] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState(""); // "card" | "paypal"
  const [paymentError, setPaymentError] = useState("");
  const paymentErrorRef = React.useRef("");

  const data = state || getCheckoutState() || {};
  const planName = data?.planInfo?.plan?.nombre || "Plan seleccionado";
  const fechaStart = data?.fullData?.fechaStart || "-";
  const fechaEnd = data?.fullData?.fechaEnd || "—";
  const daysDiff = data?.fullData?.daysDiff || "—";
  const destinosLabel = formatDestinos(
    data?.fullData?.destinos2 ?? data?.fullData?.destinos
  );

  const personas = useMemo(() => {
    const v = data?.viajeros;
    if (Array.isArray(v)) return v.length;
    return 1;
  }, [data]);

  const totalUSDValue = useMemo(() => {
    const tarifaUSD = Number(data?.planInfo?.tarifa?.tarifaventa);
    const days = Number(data?.fullData?.daysDiff || data?.fullData?.dias || 1);
    if (!Number.isFinite(tarifaUSD) || tarifaUSD <= 0) return null;
    return tarifaUSD * Math.max(personas, 1) * Math.max(days, 1);
  }, [data, personas]);

  const totalUSD = totalUSDValue ? totalUSDValue.toFixed(2) : "—";

  const titular = useMemo(() => {
    const v = data?.viajeros;
    if (!Array.isArray(v)) return null;
    return v.find((x) => x?.titular) || null;
  }, [data]);

  const emergency = data?.emergency || null;

  const handleGoBack = (e) => {
    e.preventDefault();
    window.history.back();
  };

  const canPay = selectedMethod === "paypal";

  // Para enlazar el pago con la cotización
  const cotizacionId =
    data?.fullData?.insertId ||
    data?.fullData?.cotizacionId ||
    data?.insertId ||
    data?.cotizacionId ||
    null;

  // PayPal sandbox client-id (desde .env del FRONTEND)
  const paypalClientId = import.meta.env.VITE_PAYPAL_CLIENT_ID || "";

  const amountValue = useMemo(() => {
    const n = Number(totalUSDValue);
    return Number.isFinite(n) ? n.toFixed(2) : null;
  }, [totalUSDValue]);

  React.useEffect(() => {
    trackOnce("payment_page_viewed", "payment_page_viewed", { cotizacionId }, { step: "payment_started" });
    updateTrackingSession({ status: "payment_started", current_step: "payment_started" });
  }, [cotizacionId]);

  const handlePay = () => {
    if (!canPay) return;

    // ✅ Aquí conectas tarjeta real luego (Stripe/Square/etc).
    console.log("Pagar con:", selectedMethod, { data });
  };

  const getPaymentErrorMessage = (err, fallback) => {
    const backendMessage = err?.response?.data?.error;
    const backendDetails = err?.response?.data?.details;
    if (backendMessage) {
      if (backendDetails?.debug_id) return `${backendMessage} ID PayPal: ${backendDetails.debug_id}`;
      return backendMessage;
    }
    if (err?.message) return err.message;
    return fallback;
  };

  const showPaymentError = (message) => {
    paymentErrorRef.current = message;
    setPaymentError(message);
  };

  const clearPaymentError = () => {
    paymentErrorRef.current = "";
    setPaymentError("");
  };

  return (
    <div className="pg-page" id="Pagos-seccion">
      <Navbar menuVisible={menuVisible} setMenuVisible={setMenuVisible} />
      {/* ===== HERO ===== */}
      <div className="pg-hero">
        <div className="pg-heroInner">
          <h1 className="pg-title">Selecciona tu método de pago</h1>
          <p className="pg-subtitle">
            Pago seguro • Encriptación SSL • Confirmación inmediata
          </p>

          {/* Stepper (mismo que Planes/Viajeros) */}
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
              <div className="step isActive">
                <span className="dot" />
                Pago
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ===== WRAP ===== */}
      <div className="pg-wrap">
        <div className="pg-topbar">
          <button className="pg-back" onClick={handleGoBack} type="button">
            <FaChevronLeft />
            <span>Volver</span>
          </button>
        </div>

        <div className="pg-grid">
          {/* LEFT */}
          <div className="pg-left">
            <div className="pg-card">
              <div className="pg-cardHead">
                <div className="pg-cardHeadLeft">
                  <div className="pg-avatar">
                    <FaRegCreditCard />
                  </div>
                  <div className="pg-cardHeadText">
                    <h3 className="pg-cardTitle">Medios de pago</h3>
                    <div className="pg-miniMeta">
                      Selecciona uno para continuar.
                    </div>
                  </div>
                </div>
              </div>

              <div className="pg-cardBody">
                {/* ===== Método: Tarjeta ===== */}
                <button
                  type="button"
                  className="pg-method is-disabled"
                  disabled
                  aria-disabled="true"
                >
                  <span className="pg-radio">
                    <span className="pg-radioDot" />
                  </span>

                  <div className="pg-methodInfo">
                    <div className="pg-methodTitle">
                      Tarjeta <small>Próximamente</small>
                    </div>
                    <div className="pg-methodSub">
                      Estamos integrando el procesador de tarjetas.
                    </div>
                  </div>

                  <div className="pg-methodIcon">
                    <FaRegCreditCard />
                  </div>
                </button>

                {/* ===== Método: PayPal ===== */}
                <button
                  type="button"
                  className={`pg-method ${
                    selectedMethod === "paypal" ? "is-on" : ""
                  }`}
                  onClick={() => {
                    setSelectedMethod("paypal");
                    clearPaymentError();
                    trackEvent("payment_method_selected", { cotizacionId, method: "paypal" }, { step: "payment_started" });
                  }}
                >
                  <span
                    className={`pg-radio ${
                      selectedMethod === "paypal" ? "is-on" : ""
                    }`}
                  >
                    <span className="pg-radioDot" />
                  </span>

                  <div className="pg-methodInfo">
                    <div className="pg-methodTitle">PayPal</div>
                    <div className="pg-methodSub">
                      Paga con tu cuenta o tarjeta a través de PayPal
                    </div>
                  </div>

                  <div className="pg-methodIcon is-paypal">
                    <FaPaypal />
                  </div>
                </button>

                {selectedMethod === "paypal" && (
                  <div className="pg-methodPanel">
                    {paymentError ? (
                      <div className="pg-safe pg-safe--error" role="alert">
                        <span className="pg-safeIco">!</span>
                        <span>{paymentError}</span>
                      </div>
                    ) : null}
                    {!paypalClientId ? (
                      <div className="pg-safe">
                        <span className="pg-safeIco">⚠️</span>
                        <span>
                          Falta configurar <b>VITE_PAYPAL_CLIENT_ID</b> en tu{" "}
                          <code style={{ marginLeft: 8 }}>.env</code> del
                          frontend.
                        </span>
                      </div>
                    ) : !amountValue ? (
                      <div className="pg-safe">
                        <span className="pg-safeIco">⚠️</span>
                        <span>
                          No se pudo calcular el monto en USD para PayPal. Revisa{" "}
                          <b>planInfo.tarifa.tarifaventa</b>.
                        </span>
                      </div>
                    ) : (
                      <PayPalScriptProvider
                        options={{
                          "client-id": paypalClientId,
                          currency: "USD",
                          intent: "capture",
                        }}
                      >
                        <div style={{ marginTop: 12 }}>
                          <PayPalButtons
                            style={{ layout: "vertical" }}
                            createOrder={async () => {
                              clearPaymentError();
                              try {
                                const res = await axios.post(
                                  "/api/paypal/create-order",
                                  {
                                    amount: amountValue,
                                    currency: "USD",
                                    cotizacionId,
                                  },
                                  {
                                    headers: { "Content-Type": "application/json" },
                                  }
                                );
                                trackEvent("paypal_order_created", { cotizacionId, orderID: res.data.id }, { step: "payment_started" });
                                return res.data.id; // PayPal orderID
                              } catch (err) {
                                const message = getPaymentErrorMessage(err, "No pudimos crear la orden en PayPal.");
                                showPaymentError(message);
                                trackEvent("payment_failed", { cotizacionId, error: message }, { step: "payment_started" });
                                throw new Error(message);
                              }
                            }}
                            onApprove={async (dataPP) => {
                              clearPaymentError();
                              try {
                                await axios.post(
                                  "/api/paypal/capture-order",
                                  {
                                    orderID: dataPP.orderID,
                                    cotizacionId,
                                  },
                                  {
                                    headers: { "Content-Type": "application/json" },
                                  }
                                );
                              } catch (err) {
                                const message = getPaymentErrorMessage(err, "PayPal no pudo confirmar el pago.");
                                showPaymentError(message);
                                trackEvent("payment_failed", { cotizacionId, orderID: dataPP.orderID, error: message }, { step: "payment_started" });
                                throw new Error(message);
                              }

                              trackEvent("payment_approved", { cotizacionId, orderID: dataPP.orderID }, { step: "payment_approved" });
                              updateTrackingSession({ status: "payment_approved", current_step: "payment_approved" });

                              const nextState = {
                                route: "/gracias",
                                ...data,
                                status: "success",
                                order_id: dataPP.orderID,
                                payment_method: "paypal",
                              };
                              persistCheckoutState(nextState);

                              navigate("/gracias", { state: nextState });
                            }}
                            onCancel={() => {
                              showPaymentError("El pago fue cancelado antes de confirmarse. No se realizó ningún cargo desde Tu Marca.");
                              trackEvent("payment_cancelled", { cotizacionId }, { step: "payment_started" });
                              console.log("Pago PayPal cancelado");
                            }}
                            onError={(err) => {
                              const message = paymentErrorRef.current || "PayPal no pudo completar la operación. Si estás probando en sandbox, usa una cuenta comprador sandbox; una cuenta o tarjeta real será rechazada en este ambiente.";
                              showPaymentError(message);
                              trackEvent("payment_failed", { cotizacionId, error: String(err?.message || message) }, { step: "payment_started" });
                              console.error("PayPal error:", err);
                            }}
                          />
                        </div>
                      </PayPalScriptProvider>
                    )}

                    <div className="pg-safe">
                      <span className="pg-safeIco">🧾</span>
                      <span>
                        Al continuar, PayPal abrirá el flujo de pago y luego
                        regresarás a Tu Marca.
                      </span>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  className={`pg-cta ${canPay ? "" : "is-disabled"}`}
                  onClick={handlePay}
                  disabled={!canPay || selectedMethod === "paypal"}
                >
                  {selectedMethod === "paypal" ? "Usa el botón de PayPal" : "Selecciona PayPal para continuar"}
                </button>

                <div className="pg-lock">
                  <span className="pg-lockIco">🔒</span>
                  <span>
                    Tus datos están protegidos. Podrás revisar antes de confirmar.
                  </span>
                </div>
              </div>
            </div>

            {/* Card compacto de datos */}
            <div className="pg-card pg-cardSoft">
              <div className="pg-cardBody">
                <div className="pg-softGrid">
                  <div>
                    <div className="pg-softK">Titular</div>
                    <div className="pg-softV">
                      {titular
                        ? `${titular.nombre || ""} ${
                            titular.apellidos || ""
                          }`.trim() || "—"
                        : "—"}
                    </div>
                  </div>

                  <div>
                    <div className="pg-softK">Contacto emergencia</div>
                    <div className="pg-softV">
                      {emergency
                        ? `${emergency.nombre || ""} ${
                            emergency.apellidos || ""
                          }`.trim() || "—"
                        : "—"}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Summary sticky */}
          <aside className="pg-right">
            <div className="pg-summary">
              <div className="pg-summaryTitle">Resumen de tu compra</div>

              <div className="pg-summaryPlan">
                <div className="pg-summaryPlanName">{planName}</div>
              </div>

              <div className="pg-summaryDivider" />

              <div className="pg-summarySection">
                <div className="pg-summarySectionTitle">Detalle del servicio</div>

                <div className="pg-summaryRow">
                  <span className="pg-summaryK">Fechas</span>
                  <span className="pg-summaryV">
                    {fechaStart} - {fechaEnd}{" "}
                    <b className="pg-days">({daysDiff} días)</b>
                  </span>
                </div>

                <div className="pg-summaryRow">
                  <span className="pg-summaryK">Destino</span>
                  <span className="pg-summaryV">{destinosLabel}</span>
                </div>

                <div className="pg-summaryRow">
                  <span className="pg-summaryK">Personas</span>
                  <span className="pg-summaryV">{personas}</span>
                </div>
              </div>

              <div className="pg-summaryDivider" />

              <div className="pg-total">
                <span>TOTAL</span>
                <b>USD {totalUSD}</b>
              </div>

              <div className="pg-note">
                El método seleccionado se mostrará aquí antes de confirmar.
              </div>

              <div className="pg-chipRow">
                <span
                  className={`pg-chip ${
                    selectedMethod === "card" ? "is-on" : "is-disabled"
                  }`}
                >
                  Tarjeta próximamente
                </span>
                <span
                  className={`pg-chip ${
                    selectedMethod === "paypal" ? "is-on" : ""
                  }`}
                >
                  PayPal
                </span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default Pagos;

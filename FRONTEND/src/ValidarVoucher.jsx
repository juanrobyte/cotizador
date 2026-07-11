import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import "./styles/Viajeros.css";
import "./styles/ValidarVoucher.css";
import "./Planes.css";
import axios from "axios";
import { FaCheckCircle } from "react-icons/fa";
import { FaTriangleExclamation } from "react-icons/fa6";
import { FiDownload, FiHash, FiInfo, FiSearch, FiX, FiXCircle } from "react-icons/fi";
import Navbar from "./components/Navbar";
import { trackEvent } from "./services/tracking";
import { createPortal } from "react-dom";
import csColor from "./static/brand-mark-color.png";

export default function ValidarVoucher() {
  const [menuVisible, setMenuVisible] = useState(false);
  const location = useLocation();

  const searchParams = useMemo(
    () => new URLSearchParams(location.search),
    [location.search],
  );
  const voucherFromQP = (searchParams.get("voucher") || "").trim();

  const [voucher, setVoucher] = useState(voucherFromQP);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null); // { valid, message, data }
  const [error, setError] = useState("");

  // Modal de detalles del plan (Ver beneficios)
  const [benefitsOpen, setBenefitsOpen] = useState(false);
  const [detailsTab, setDetailsTab] = useState("conditions");
  const [planData, setPlanData] = useState(null);

  const API = import.meta.env.VITE_API_URL?.replace(/\/+$/, "") || "";

  const normalizeVoucher = (v) =>
    String(v || "")
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "")
      .replace(/[^A-Z0-9\-]/g, "");

  const fetchPlanDataById = async (planId) => {
    // Endpoint opcional si quieres fallback cuando el validar no devuelva planData
    const r = await axios.get(`${API}/api/planes/${planId}/detalle`);
    if (r?.data?.ok) return r.data.data;
    return null;
  };

  const validate = async (v) => {
    const code = normalizeVoucher(v);
    if (!code || code.length < 4) {
      setError("Ingresa un número de voucher válido.");
      setResult(null);
      return;
    }

    try {
      setLoading(true);
      setError("");
      setResult(null);

      // ✅ 1) Validar en backend (arreglado: res se declara antes de usarse)
      const res = await axios.post(
        `${API}/api/vouchers/validar`,
        { voucher: code },
        { headers: { "Content-Type": "application/json" } },
      );

      if (!res?.data?.ok) {
        setError(res?.data?.error || "No se pudo validar el voucher.");
        return;
      }

      const payload = {
        valid: !!res.data.valid,
        message:
          res.data.message ||
          (res.data.valid ? "Voucher válido" : "Voucher no válido"),
        data: res.data.data || null,
      };

      setResult(payload);
      trackEvent("voucher_validated", { voucher: code, valid: payload.valid }, { step: "voucher_validation", requireSession: false });

      // ✅ 2) PlanData completo (categorías + coberturas) para modal estilo Planes
      // Preferimos: res.data.data.planData
      // Fallback: si solo viene plan_id => pedimos detalle por endpoint
      const backendData = res.data?.data || null;
      const pd = backendData?.planData || null;

      if (pd?.categorias?.length && pd?.allCoberturas?.length) {
        setPlanData(pd);
        const firstCatId = pd?.categorias?.[0]?.id ?? null;
        setDetailsTab(firstCatId ?? "conditions");
      } else {
        const pid = backendData?.plan_id;
        if (pid) {
          try {
            const full = await fetchPlanDataById(pid);
            if (full?.categorias?.length && full?.allCoberturas?.length) {
              setPlanData(full);
              const firstCatId = full?.categorias?.[0]?.id ?? null;
              setDetailsTab(firstCatId ?? "conditions");
            } else {
              setPlanData(null);
              setDetailsTab("conditions");
            }
          } catch (e) {
            setPlanData(null);
            setDetailsTab("conditions");
          }
        } else {
          setPlanData(null);
          setDetailsTab("conditions");
        }
      }
    } catch (e) {
      setError(
        e?.response?.data?.error ||
          "Error conectando con el servidor. Verifica el endpoint /api/vouchers/validar.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (voucherFromQP) validate(voucherFromQP);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * ✅ PLAN DATA:
   * - Preferimos el nuevo formato: planData (categorías + coberturas)
   * - Fallback: result.data.planData
   */
  const modalPlanData = planData || result?.data?.planData || null;

  const hasFullPlanData =
    !!planData?.plan?.id &&
    Array.isArray(planData?.categorias) &&
    planData.categorias.length > 0 &&
    Array.isArray(planData?.allCoberturas) &&
    planData.allCoberturas.length > 0;

  const hasAnyPlanInfo =
    !!planData?.plan?.nombre && (hasFullPlanData || !!planData?.plan?.masinfo);

  const openPlanModal = () => {
    if (!hasAnyPlanInfo) return;

    if (hasFullPlanData) {
      const firstCatId = planData?.categorias?.[0]?.id ?? null;
      setDetailsTab((prev) => {
        if (prev === "conditions") return prev;
        const ok = planData?.categorias?.some(
          (c) => String(c.id) === String(prev),
        );
        return ok ? prev : (firstCatId ?? "conditions");
      });
    } else {
      setDetailsTab("conditions");
    }

    setBenefitsOpen(true);
  };

  const formatDateDMY = (value) => {
    if (!value) return null;

    // Acepta Date, ISO, "YYYY-MM-DD", etc.
    const d = value instanceof Date ? value : new Date(value);

    // Si no es fecha válida
    if (Number.isNaN(d.getTime())) return null;

    // Formato dd/mm/yyyy (forzado)
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = String(d.getFullYear());

    return `${dd}/${mm}/${yyyy}`;
  };

  const getVoucherPdfUrl = (code) => {
    const clean = normalizeVoucher(code);
    if (!clean) return "";
    return `${API}/api/vouchers/codigo/${encodeURIComponent(clean)}/pdf`;
  };

  return (
    <div className="vx-page vv-page" id="ValidarVoucher-seccion">
      <Navbar menuVisible={menuVisible} setMenuVisible={setMenuVisible} />

      <div className="vx-hero">
        <div className="vx-heroInner">
          <h1 className="vx-title">Validar asistencia</h1>
          <p className="vx-subtitle">
            Ingresa tu número de voucher para confirmar tu asistencia
          </p>
        </div>
      </div>

      <div className="vx-wrap">
        <div className="vv-center">
          <div className="vx-card vv-card">
            <div className="vx-cardHead">
              <div className="vx-cardHeadLeft">
                <div className="vv-iconBubble">
                  {result?.valid ? (
                    <FaCheckCircle />
                  ) : (
                    <FaTriangleExclamation />
                  )}
                </div>
                <div className="vx-cardHeadText">
                  <h3 className="vx-cardTitle">Validar voucher</h3>
                  <div className="vx-miniMeta">Ej: CS-7F3A91 o 7F3A91</div>
                </div>
              </div>
            </div>

            <div className="vx-cardBody">
              <div className="vv-form">
                <div className={`vv-field ${error ? "is-error" : ""}`}>
                  <span className="vv-ico" aria-hidden="true">
                    <FiHash />
                  </span>
                  <input
                    className="vv-input"
                    placeholder="Número de voucher"
                    value={voucher}
                    onChange={(e) => setVoucher(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") validate(voucher);
                    }}
                    autoFocus
                  />
                </div>

                {error ? (
                  <div className="vv-error">
                    <span className="vv-errorIco" aria-hidden="true">
                      <FaTriangleExclamation />
                    </span>
                    <span>{error}</span>
                  </div>
                ) : null}

                <button
                  type="button"
                  className={`vx-cta ${loading ? "is-disabled" : ""}`}
                  onClick={() => validate(voucher)}
                  disabled={loading}
                >
                  {loading ? "Validando..." : "Validar asistencia"}
                </button>

                <div className="vx-lock vv-lock">
                  <span className="vx-lockIco" aria-hidden="true">
                    <FiSearch />
                  </span>
                  <span>Este proceso verifica el voucher en el sistema.</span>
                </div>
              </div>

              {/* RESULTADO */}
              {result ? (
                <div
                  className={`vv-result ${result.valid ? "is-ok" : "is-bad"}`}
                >
                  <div className="vv-resultHead">
                    <div className="vv-resultTitle">
                      <span className="vv-resultTitleIco" aria-hidden="true">
                        {result.valid ? <FaCheckCircle /> : <FiXCircle />}
                      </span>
                      <span>
                        {result.valid ? "Voucher válido" : "Voucher no válido"}
                      </span>
                    </div>
                    <div className="vv-resultMsg">{result.message}</div>
                  </div>

                  {result.data ? (
                    <div className="vv-details">
                      {result.data?.nombre ? (
                        <div className="vv-detailRow">
                          <span className="vv-k">Nombre</span>
                          <span className="vv-v">{result.data.nombre}</span>
                        </div>
                      ) : null}

                      {result.data?.evento ? (
                        <div className="vv-detailRow">
                          <span className="vv-k">Evento</span>
                          <span className="vv-v">{result.data.evento}</span>
                        </div>
                      ) : null}

                      {result.data?.plan ? (
                        <div className="vv-detailRow">
                          <span className="vv-k">Plan</span>
                          <span className="vv-v">{result.data.plan}</span>
                        </div>
                      ) : null}

                      {result.data?.estado ? (
                        <div className="vv-detailRow">
                          <span className="vv-k">Estado</span>
                          <span className="vv-v">{result.data.estado}</span>
                        </div>
                      ) : null}

                      {result.data?.fecha_inicio || result.data?.fecha_fin ? (
                        <div className="vv-detailRow">
                          <span className="vv-k">Viaje</span>
                          <span className="vv-v">
                            Fecha de Salida:{" "}
                            {formatDateDMY(result.data?.fecha_inicio) || "—"} <br/>
                            Fecha de Retorno:{" "}
                            {formatDateDMY(result.data?.fecha_fin) || "—"}
                          </span>
                        </div>
                      ) : null}

                      {result.data?.dias_viaje ? (
                        <div className="vv-detailRow">
                          <span className="vv-k">Días</span>
                          <span className="vv-v">{result.data.dias_viaje}</span>
                        </div>
                      ) : null}

                      {result.data?.voucher ? (
                        <div className="vv-downloadBox">
                          <div className="vv-downloadIcon" aria-hidden="true">
                            <FiDownload />
                          </div>
                          <div className="vv-downloadText">
                            <strong>Descargar voucher PDF</strong>
                            <span>
                              Puedes guardar nuevamente el documento con el código, datos del viaje,
                              plan y coberturas incluidas.
                            </span>
                          </div>
                          <a
                            className="vv-downloadBtn"
                            href={getVoucherPdfUrl(result.data.voucher)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Descargar PDF
                          </a>
                        </div>
                      ) : null}

                      {/* ✅ BOTÓN ABAJO DE ESTADO */}
                      {result.valid && hasAnyPlanInfo ? (
                        <button
                          type="button"
                          className="vx-cta vv-benefitsCta"
                          onClick={openPlanModal}
                        >
                          Ver beneficios
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>

          <div className="vv-help">
            <div className="vv-helpTitle">¿No tienes el voucher?</div>
            <div className="vv-helpText">
              Revisa tu correo (spam/promociones) o solicita reenvío contactando
              a nuestra área de soporte.
            </div>
          </div>
        </div>
      </div>

      {/* Modal beneficios estilo Planes */}
      <VoucherPlanDetailsModal
        open={benefitsOpen}
        onClose={() => setBenefitsOpen(false)}
        planData={modalPlanData}
        activeTab={detailsTab}
        setActiveTab={setDetailsTab}
      />
    </div>
  );
}

/**
 * =========================================================
 * MODAL (frame estilo Planes)
 * - Si hay full planData: tabs + todas coberturas (igual Planes.jsx)
 * - Si NO hay: fallback a masinfo (HTML)
 * =========================================================
 */
function VoucherPlanDetailsModal({
  open,
  onClose,
  planData,
  activeTab,
  setActiveTab,
}) {
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const plan = planData?.plan || {};
  const planName = plan?.nombre || "Plan";

  const categorias = Array.isArray(planData?.categorias)
    ? planData.categorias
    : [];
  const allCoberturas = Array.isArray(planData?.allCoberturas)
    ? planData.allCoberturas
    : [];
  const hasFull = categorias.length > 0 && allCoberturas.length > 0;

  // Badge: en Planes.jsx usan razonrecomendado
  const badge =
    plan?.razonrecomendado || plan?.badge || planData?.plan_badge || "";

  // Condiciones generales
  const conditionsHtml =
    plan?.condicionesgenerales ||
    plan?.condiciones_generales ||
    plan?.condiciones ||
    "";

  // Fallback -> masinfo
  const fallbackHtml = plan?.masinfo || plan?.plan_masinfo || "";

  const allTabs = hasFull
    ? [
        ...categorias.map((t) => ({ id: t.id, label: t.nombre })),
        { id: "conditions", label: "Condiciones Generales" },
      ]
    : [{ id: "conditions", label: "Beneficios" }];

  // Tab seguro
  const activeOk =
    activeTab === "conditions" ||
    categorias.some((c) => String(c.id) === String(activeTab));
  const safeActiveTab = activeOk
    ? activeTab
    : (categorias?.[0]?.id ?? "conditions");

  const coveragesForTab =
    safeActiveTab === "conditions"
      ? []
      : allCoberturas.filter(
          (c) => String(c.categoria_id) === String(safeActiveTab),
        );

  // Index de coberturas incluidas por id
  const includedIndex = new Map(
    (Array.isArray(planData?.coberturas) ? planData.coberturas : []).map(
      (x) => [String(x?.cobertura_id ?? x?.id), x],
    ),
  );

  return createPortal(
    <div className="pdOverlay" role="dialog" aria-modal="true">
      <div className="pdBackdrop" onClick={onClose} />
      <div className="pdDialog" role="document">
        <button
          className="pdClose"
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
        >
          <FiX />
        </button>

        <div className="pdHeader">
          <div className="pdBrand">
            <img src={csColor} alt="Tu Marca" draggable={false} />
          </div>

          <div className="pdTitle">
            <div
              className="pdTitleRow"
              style={{ gap: 10, alignItems: "center" }}
            >
              <div className="pdPlanName">{planName}</div>

              {badge ? (
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 900,
                    padding: "6px 10px",
                    borderRadius: 999,
                    background: "rgba(43,43,191,.10)",
                    border: "1px solid rgba(43,43,191,.18)",
                    color: "#1d1d8f",
                    whiteSpace: "nowrap",
                  }}
                >
                  {badge}
                </span>
              ) : null}
            </div>

            <div className="pdSubtitle">
              {hasFull
                ? "Consulta las coberturas y condiciones del plan"
                : "Beneficios del plan contratado en este voucher"}
            </div>
          </div>
        </div>

        {/* Tabs SOLO si hay full data (igual Planes.jsx) */}
        <div className="pdTabs" aria-label="Categorías">
          {allTabs.map((t) => (
            <button
              key={String(t.id)}
              type="button"
              className={`pdTab ${
                String(safeActiveTab) === String(t.id) ? "active" : ""
              }`}
              onClick={() => setActiveTab?.(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="pdBody">
          {/* FULL: condiciones */}
          {hasFull && safeActiveTab === "conditions" ? (
            <div className="pdConditions">
              {conditionsHtml ? (
                <div
                  className="pdConditionsHtml"
                  dangerouslySetInnerHTML={{ __html: conditionsHtml }}
                />
              ) : (
                <div className="pdEmpty">
                  No hay condiciones generales disponibles para este plan.
                </div>
              )}
            </div>
          ) : null}

          {/* FULL: listado coberturas */}
          {hasFull && safeActiveTab !== "conditions" ? (
            <div className="pdList">
              {coveragesForTab.map((cov) => {
                const inc = includedIndex.get(String(cov.id));
                const isIncluded = !!inc;
                const value = isIncluded
                  ? inc?.alcance || "Incluida"
                  : "No incluida";

                return (
                  <div className="pdRow" key={cov.id}>
                    <div className="pdLeft">
                      <div className="pdIcon" aria-hidden="true">
                        <FiInfo />
                      </div>
                      <div className="pdName">
                        {cov.nombre}
                        {cov?.asterisco === 1 ? "*" : ""}
                      </div>
                    </div>

                    <div className={`pdValue ${isIncluded ? "ok" : "no"}`}>
                      {value}
                    </div>
                  </div>
                );
              })}

              {!coveragesForTab.length && (
                <div className="pdEmpty">
                  No hay coberturas en esta categoría.
                </div>
              )}
            </div>
          ) : null}

          {/* FALLBACK: si no hay full data, mostramos masinfo */}
          {!hasFull ? (
            fallbackHtml ? (
              <div
                className="pdConditionsHtml"
                dangerouslySetInnerHTML={{ __html: fallbackHtml }}
              />
            ) : (
              <div className="pdEmpty">
                No hay beneficios disponibles para este plan.
              </div>
            )
          ) : null}
        </div>

        <div className="pdFooter">
          <div className="pdNote">
            * Consulta las condiciones para más información
          </div>
          <button className="pdCta" type="button" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

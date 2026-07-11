import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import "./styles/Viajeros.css";
import axios from "axios";
import "./styles/Home.css";
import DocumentTypeSelect from "./components/DocumentTypeSelect.jsx";
import PhoneInput from "./components/PhoneInput.jsx";
import DateRangeInput from "./components/DateRangeInput.jsx";
import { FaChevronLeft } from "react-icons/fa6";
import { FaRegUser, FaIdCard, FaRegCalendarAlt } from "react-icons/fa";
import GenderSelect from "./components/GenderSelect.jsx";
import { getCheckoutState, persistCheckoutState, trackEvent, trackOnce, updateTrackingSession } from "./services/tracking";

/** ===== helpers ===== */
function toISODate(d) {
  if (!d) return "";
  const x = new Date(d);
  const yyyy = x.getFullYear();
  const mm = String(x.getMonth() + 1).padStart(2, "0");
  const dd = String(x.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function safeString(v) {
  return v == null ? "" : String(v);
}

/**
 * FIX NaN:
 * Si viene "#1" o "Viajero #1", extrae el número.
 * Si viene número, lo devuelve.
 * Si no hay nada, usa fallback.
 */
function normalizeIndex(raw, fallbackIndex = 0) {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  const s = safeString(raw);
  const digits = s.replace(/\D/g, ""); // deja solo números
  const n = parseInt(digits || "", 10);
  if (Number.isFinite(n)) return n;
  return fallbackIndex;
}

function formatISOToDDMMYYYY(iso) {
  if (!iso) return "";
  // iso: YYYY-MM-DD
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return "";
  return `${d}/${m}/${y}`;
}

const DOC_OPTIONS = [
  { value: "", label: "Tipo de documento" },
  { value: "documentoIdentidad", label: "Documento de identidad" },
  { value: "pasaporte", label: "Pasaporte" },
  { value: "juridico", label: "Jurídico" },
];

const Viajeros = () => {
  const location = useLocation();
  const data = location?.state || getCheckoutState() || {};
  const navigate = useNavigate();

  const [menuVisible, setMenuVisible] = useState(false);
  const [geol, setGeol] = useState("");

  const [saving, setSaving] = useState(false);

  // ===== Viajeros base =====
  const viajerosBase = useMemo(() => {
    const arr = Array.isArray(data?.viajeros) ? data.viajeros : [];
    return arr.slice().reverse();
  }, [data]);

  // ===== Form state (uno por viajero) =====
  const [viajerosForm, setViajerosForm] = useState([]);

  // ===== Contacto emergencia =====
  const [emergency, setEmergency] = useState({
    nombre: "",
    apellidos: "",
    correo: "",
    telefono: "",
  });

  // ===== Errores =====
  const [errors, setErrors] = useState({
    viajeros: [], // array por viajero
    emergency: {},
  });

  // Inicializa/Resetea el form cuando cambie la data
  useEffect(() => {
    const initial = viajerosBase.map((v, idx) => ({
      uiIndex: normalizeIndex(v?.index, idx) + 1,
      age: v?.age ?? "",
      nombre: "",
      apellidos: "",
      tipoDocumento: "",
      numeroDocumento: "",
      fechaNacimiento: "", // ISO YYYY-MM-DD
      genero: "", // ✅ nuevo (opcional)
      titular: idx === 0,
    }));
    setViajerosForm(initial);
    setErrors({ viajeros: initial.map(() => ({})), emergency: {} });
  }, [viajerosBase]);

  useEffect(() => {
    trackOnce("travelers_form_started", "travelers_form_started", { cotizacionId: getCotizacionId() }, { step: "travelers_started" });
    updateTrackingSession({ status: "travelers_started", current_step: "travelers_started" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    axios
      .get("https://api.country.is/")
      .then((response) => setGeol(response.data.country))
      .catch(() => {});
  }, []);

  const handleGoBack = (e) => {
    e.preventDefault();
    window.history.back();
  };

  const setTravellerField = (i, field, value) => {
    setViajerosForm((prev) => {
      const next = [...prev];
      next[i] = { ...next[i], [field]: value };
      return next;
    });
  };

  const setEmergencyField = (field, value) => {
    setEmergency((prev) => ({ ...prev, [field]: value }));
  };

  const setTitular = (i) => {
    setViajerosForm((prev) =>
      prev.map((t, idx) => ({ ...t, titular: idx === i })),
    );
  };

  const validateTraveller = (t) => {
    const e = {};
    if (!t.nombre.trim()) e.nombre = "Nombre requerido";
    if (!t.apellidos.trim()) e.apellidos = "Apellidos requeridos";
    if (!t.tipoDocumento) e.tipoDocumento = "Selecciona un documento";
    if (!t.numeroDocumento.trim()) e.numeroDocumento = "Documento requerido";
    if (!t.fechaNacimiento) e.fechaNacimiento = "Fecha requerida";
    if (!t.genero) e.genero = "Selecciona un género";
    return e;
  };

  const validateEmergency = (x) => {
    const e = {};
    if (!x.nombre.trim()) e.nombre = "Nombre requerido";
    if (!x.apellidos.trim()) e.apellidos = "Apellidos requeridos";
    if (!x.correo.trim()) e.correo = "Correo requerido";
    if (!x.telefono.trim()) e.telefono = "Teléfono requerido";
    return e;
  };

  const computeAllErrors = () => {
    const vErr = viajerosForm.map((t) => validateTraveller(t));
    const eErr = validateEmergency(emergency);
    setErrors({ viajeros: vErr, emergency: eErr });
    return { vErr, eErr };
  };

  const isFormComplete = useMemo(() => {
    if (!viajerosForm.length) return false;
    const hasTitular = viajerosForm.some((t) => !!t.titular);
    if (!hasTitular) return false;

    const vOk = viajerosForm.every(
      (t) => Object.keys(validateTraveller(t)).length === 0,
    );
    const eOk = Object.keys(validateEmergency(emergency)).length === 0;

    return vOk && eOk;
  }, [viajerosForm, emergency]);

  const getCotizacionId = () => {
    // ✅ Normalmente viene en data.fullData.insertId (del /api/cotizar)
    return (
      data?.fullData?.insertId ||
      data?.fullData?.cotizacionId ||
      data?.insertId ||
      data?.cotizacionId ||
      null
    );
  };

  const handleContinue = async () => {
    const { vErr, eErr } = computeAllErrors();
    const vHas = vErr.some((x) => Object.keys(x).length > 0);
    const eHas = Object.keys(eErr).length > 0;
    if (vHas || eHas) return;

    const cotizacionId = getCotizacionId();
    if (!cotizacionId) {
      alert(
        "No se encontró el ID de la cotización. Vuelve a cotizar e intenta de nuevo.",
      );
      return;
    }

    const titular = viajerosForm.find((t) => t.titular);
    if (!titular) {
      alert("Selecciona un titular para continuar.");
      return;
    }

    // Payload para backend (tabla cotizaciones)
    const payload = {
      nombrecp: titular.nombre,
      apellidocp: titular.apellidos,
      nacimientocp: titular.fechaNacimiento || null,
      tipodoccp: titular.tipoDocumento || null,
      documentocp: titular.numeroDocumento || null,
      generocp: titular.genero || null,

      // contacto emergencia (en tu tabla cotizaciones existen esos campos)
      contactoemergencia: `${emergency.nombre} ${emergency.apellidos}`.trim(),
      telefonoemergencia: emergency.telefono,
      emailemergencia: emergency.correo,
    };

    try {
      setSaving(true);

      // ✅ usa mismo dominio con reverse proxy (/api)
      await axios.put(`/api/cotizaciones/${cotizacionId}/titular`, payload);

      trackEvent("travelers_completed", { cotizacionId }, { step: "travelers_completed" });
      updateTrackingSession({ status: "travelers_completed", current_step: "travelers_completed" });

      // ✅ luego navega a pagos (igual que ya lo haces)
      const nextState = {
          route: "/pagos",
          planInfo: data?.planInfo,
          fullData: data?.fullData,
          viajeros: viajerosForm,
          emergency,
          countryCode: (data?.countryCode || geol || "US").toUpperCase(),
      };
      persistCheckoutState(nextState);
      navigate("/pagos", { state: nextState });
    } catch (err) {
      console.error("Error guardando titular:", err);
      alert(
        "No se pudo guardar el titular. Revisa la consola / logs del servidor.",
      );
    } finally {
      setSaving(false);
    }
  };

  // ===== Resumen (a prueba de nulls) =====
  const planName = data?.planInfo?.plan?.nombre || "Plan seleccionado";
  const totalUSD = data?.planInfo?.tarifa?.tarifaventa ?? "—";
  const fechaStart = data?.fullData?.fechaStart || "-";
  const fechaEnd = data?.fullData?.fechaEnd || "—";
  const daysDiff = data?.fullData?.daysDiff || "—";

  // destinos label
  const destinosLabel = (() => {
    const raw = data?.fullData?.destinos2 ?? data?.fullData?.destinos;
    if (Array.isArray(raw)) return raw.filter(Boolean).join(" - ");
    const s = raw ? String(raw) : "";
    if (!s) return "-";
    if (/[,\-\/•|]/.test(s)) return s;
    return s.replace(/([a-záéíóúñ])([A-ZÁÉÍÓÚÑ])/g, "$1 • $2");
  })();

  const personas = Array.isArray(data?.viajeros)
    ? data.viajeros.length
    : viajerosForm.length;

  return (
    <div className="vx-page" id="Viajeros-seccion">
      <Navbar
        section={4}
        menuVisible={menuVisible}
        setMenuVisible={setMenuVisible}
      />

      <div className="vx-hero">
        <div className="vx-heroInner">
          <h1 className="vx-title">Completa los datos de los viajeros</h1>
          <p className="vx-subtitle">Solo te tomará un minuto</p>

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

              <div className="step isActive">
                <span className="dot" />
                Viajeros
              </div>

              <span className="line" />

              <div className="step">
                <span className="dot" />
                Pago
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="vx-wrap">
        <div className="vx-topbar">
          <button className="vx-back" onClick={handleGoBack} type="button">
            <FaChevronLeft />
            <span>Volver</span>
          </button>
        </div>

        <div className="vx-grid">
          <div className="vx-left">
            {viajerosForm.map((t, i) => {
              const e = errors?.viajeros?.[i] || {};
              const docLabel =
                DOC_OPTIONS.find((x) => x.value === t.tipoDocumento)?.label ||
                "—";

              const resumenDoc = t.numeroDocumento
                ? `#${t.numeroDocumento}`
                : "—";
              const resumenNac = t.fechaNacimiento
                ? formatISOToDDMMYYYY(t.fechaNacimiento)
                : "—";
              const resumenTit = t.titular ? "Sí" : "No";

              return (
                <div className="vx-card" key={`trav-${i}`}>
                  <div className="vx-cardHead">
                    <div className="vx-cardHeadLeft">
                      <div className="vx-avatar">
                        <FaRegUser />
                      </div>
                      <div className="vx-cardHeadText">
                        <div className="vx-cardTitleRow">
                          <h3 className="vx-cardTitle">
                            Viajero {t.uiIndex}
                            {t.age !== "" ? (
                              <span className="vx-agePill">{t.age} años</span>
                            ) : null}
                          </h3>
                        </div>

                        <div className="vx-miniMeta">
                          <span>
                            Documento:{" "}
                            <b>
                              {t.tipoDocumento ? docLabel : "—"}{" "}
                              {t.numeroDocumento ? resumenDoc : ""}
                            </b>
                          </span>
                          <span className="vx-dotSep">•</span>
                          <span>
                            Nacimiento: <b>{resumenNac}</b>
                          </span>
                          <span className="vx-dotSep">•</span>
                          <span>
                            Titular: <b>{resumenTit}</b>
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="vx-pillBtn"
                      onClick={() => {
                        const el = document.getElementById(`vx-nombre-${i}`);
                        if (el) el.focus();
                      }}
                    >
                      Editar
                    </button>
                  </div>

                  <div className="vx-cardBody">
                    <div className="vx-sectionTitle">Identidad</div>

                    <div className="vx-row2">
                      <div className={`vx-field ${e.nombre ? "is-error" : ""}`}>
                        <span className="vx-ico">
                          <FaRegUser />
                        </span>
                        <input
                          id={`vx-nombre-${i}`}
                          className="vx-input"
                          placeholder="Nombre"
                          value={t.nombre}
                          onChange={(ev) =>
                            setTravellerField(i, "nombre", ev.target.value)
                          }
                          autoComplete="given-name"
                        />
                        {e.nombre ? (
                          <span className="vx-err">{e.nombre}</span>
                        ) : null}
                      </div>

                      <div
                        className={`vx-field ${e.apellidos ? "is-error" : ""}`}
                      >
                        <span className="vx-ico">
                          <FaRegUser />
                        </span>
                        <input
                          className="vx-input"
                          placeholder="Apellidos"
                          value={t.apellidos}
                          onChange={(ev) =>
                            setTravellerField(i, "apellidos", ev.target.value)
                          }
                          autoComplete="family-name"
                        />
                        {e.apellidos ? (
                          <span className="vx-err">{e.apellidos}</span>
                        ) : null}
                      </div>
                    </div>

                    <div className="vx-row2">
                      <div
                        className={`vx-field ${errors?.viajeros?.[i]?.tipoDocumento ? "is-error" : ""}`}
                      >
                        <span className="vx-ico">
                          <FaIdCard />
                        </span>

                        <DocumentTypeSelect
                          value={t.tipoDocumento}
                          onChange={(v) =>
                            setTravellerField(i, "tipoDocumento", v)
                          }
                          placeholder="Tipo de documento"
                          title="TIPO DE DOCUMENTO"
                          error={!!errors?.viajeros?.[i]?.tipoDocumento}
                          className="vx-docSelect"
                        />
                      </div>

                      <div
                        className={`vx-field ${e.numeroDocumento ? "is-error" : ""}`}
                      >
                        <span className="vx-ico">
                          <FaIdCard />
                        </span>
                        <input
                          className="vx-input"
                          placeholder="N° de documento"
                          value={t.numeroDocumento}
                          onChange={(ev) =>
                            setTravellerField(
                              i,
                              "numeroDocumento",
                              ev.target.value,
                            )
                          }
                          inputMode="numeric"
                        />
                        {e.numeroDocumento ? (
                          <span className="vx-err">{e.numeroDocumento}</span>
                        ) : null}
                      </div>
                    </div>

                    {/* ✅ Género + Fecha (lado a lado) */}
                    <div className="vx-row2">
                      {/* Género (1/2) */}
                      <div
                        className={`vx-field ${errors?.viajeros?.[i]?.genero ? "is-error" : ""}`}
                      >
                        <span className="vx-ico">⚥</span>

                        <GenderSelect
                          value={t.genero}
                          onChange={(v) => setTravellerField(i, "genero", v)}
                          placeholder="Género"
                          title="GÉNERO"
                          error={!!errors?.viajeros?.[i]?.genero}
                          className="vx-docSelect"
                        />
                        {errors?.viajeros?.[i]?.genero ? (
                          <span className="vx-err">
                            {errors.viajeros[i].genero}
                          </span>
                        ) : null}
                      </div>

                      {/* Fecha nacimiento (1/2) */}
                      <div
                        className={`vx-field ${e.fechaNacimiento ? "is-error" : ""}`}
                      >
                        <span className="vx-ico">
                          <FaRegCalendarAlt />
                        </span>

                        <DateRangeInput
                          mode="single"
                          value={[
                            t.fechaNacimiento
                              ? new Date(`${t.fechaNacimiento}T00:00:00`)
                              : null,
                            null,
                          ]}
                          onChange={(val) => {
                            const d = val?.[0] || null;
                            setTravellerField(
                              i,
                              "fechaNacimiento",
                              d ? toISODate(d) : "",
                            );
                          }}
                          placeholder="Fecha de nacimiento"
                          maxDate={new Date()}
                          minDate={null}
                          liftParentSelector=".vx-card"
                          liftClassName="vx-card--selectOpen"
                        />

                        {e.fechaNacimiento ? (
                          <span className="vx-err">{e.fechaNacimiento}</span>
                        ) : null}
                      </div>
                    </div>

                    {/* ✅ Titular (fila aparte para que no quede vacío) */}
                    <div className="vx-row2">
                      <button
                        type="button"
                        className={`vx-titularBtn ${t.titular ? "is-on" : ""}`}
                        onClick={() => setTitular(i)}
                        aria-pressed={t.titular}
                        title="Marcar como titular"
                        style={{ gridColumn: "1 / -1" }}
                      >
                        <span className="vx-titularDot" />
                        <span className="vx-titularText">
                          Este viajero es el titular
                        </span>
                      </button>
                    </div>

                    <p className="vx-hint">
                      El titular recibirá la confirmación y será el contacto
                      principal.
                    </p>
                  </div>
                </div>
              );
            })}

            {/* ===== Contacto emergencia ===== */}
            <div className="vx-card vx-cardEmergency">
              <div className="vx-cardHead">
                <div className="vx-cardHeadLeft">
                  <div className="vx-avatar is-emer">
                    <FaRegUser />
                  </div>
                  <div className="vx-cardHeadText">
                    <h3 className="vx-cardTitle">Contacto de emergencia</h3>
                    <div className="vx-miniMeta">
                      En caso de asistencia, usaremos estos datos.
                    </div>
                  </div>
                </div>
              </div>

              <div className="vx-cardBody">
                <div className="vx-row2">
                  <div
                    className={`vx-field ${errors?.emergency?.nombre ? "is-error" : ""}`}
                  >
                    <span className="vx-ico">
                      <FaRegUser />
                    </span>
                    <input
                      className="vx-input"
                      placeholder="Nombre"
                      value={emergency.nombre}
                      onChange={(ev) =>
                        setEmergencyField("nombre", ev.target.value)
                      }
                      autoComplete="given-name"
                    />
                    {errors?.emergency?.nombre ? (
                      <span className="vx-err">{errors.emergency.nombre}</span>
                    ) : null}
                  </div>

                  <div
                    className={`vx-field ${errors?.emergency?.apellidos ? "is-error" : ""}`}
                  >
                    <span className="vx-ico">
                      <FaRegUser />
                    </span>
                    <input
                      className="vx-input"
                      placeholder="Apellidos"
                      value={emergency.apellidos}
                      onChange={(ev) =>
                        setEmergencyField("apellidos", ev.target.value)
                      }
                      autoComplete="family-name"
                    />
                    {errors?.emergency?.apellidos ? (
                      <span className="vx-err">
                        {errors.emergency.apellidos}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="vx-row2">
                  <div
                    className={`vx-field ${errors?.emergency?.correo ? "is-error" : ""}`}
                  >
                    <span className="vx-ico">@</span>
                    <input
                      className="vx-input"
                      placeholder="Correo electrónico"
                      value={emergency.correo}
                      onChange={(ev) =>
                        setEmergencyField("correo", ev.target.value)
                      }
                      autoComplete="email"
                    />
                    {errors?.emergency?.correo ? (
                      <span className="vx-err">{errors.emergency.correo}</span>
                    ) : null}
                  </div>

                  <div
                    className={`vx-field ${errors?.emergency?.telefono ? "is-error" : ""}`}
                  >
                    <span className="vx-ico">☎</span>
                    <PhoneInput
                      value={emergency.telefono}
                      onChange={(v) => setEmergencyField("telefono", v)}
                      placeholder="Teléfono"
                      geoLookup={false}
                      defaultCountry={(
                        data?.countryCode ||
                        geol ||
                        "US"
                      ).toUpperCase()}
                      liftParentSelector=".vx-card"
                      liftClassName="vx-card--selectOpen"
                    />
                    {errors?.emergency?.telefono ? (
                      <span className="vx-err">
                        {errors.emergency.telefono}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: summary */}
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
                    {fechaStart} - {fechaEnd}{" "}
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

              <button
                type="button"
                className={`vx-cta ${isFormComplete && !saving ? "" : "is-disabled"}`}
                onClick={handleContinue}
                disabled={!isFormComplete || saving}
              >
                {saving ? "Guardando..." : "Continuar a pago"}
              </button>

              <div className="vx-lock">
                <span className="vx-lockIco">🔒</span>
                <span>
                  Tus datos están protegidos. Podrás revisar antes de pagar.
                </span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default Viajeros;

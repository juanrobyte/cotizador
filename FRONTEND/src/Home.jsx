import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import InitialLoader from "./components/InitialLoader";
import HeroCarousel from "./components/HeroCarousel";
import "./styles/Home.css";

import Select from "react-select";
import {
  FaPlane,
  FaLocationDot,
  FaCalendarDays,
  FaUsers,
  FaEnvelope,
  FaPhone,
  FaTag,
} from "react-icons/fa6";

import DateRangeInput from "./components/DateRangeInput";
import TravellersInput from "./components/TravellersInput";
import PhoneInput from "./components/PhoneInput";
import ApiSelectInput, {
  mapPaisesToOptions,
} from "./components/ApiSelectInput";
import {
  ensureQuoteSession,
  clearCheckoutState,
  getCheckoutState,
  getQuoteDraft,
  getQuoteSessionUid,
  persistCheckoutState,
  persistQuoteDraft,
  trackEvent,
  trackOnce,
  updateTrackingSession,
} from "./services/tracking";

import HomePromoCarousel from "./components/HomePromoCarousel";

const promoSlides = [
  { kicker: "Coberturas flexibles", title: "Viaja con respaldo desde el primer minuto", body: "Cotiza planes claros, elige coberturas y recibe tu voucher digital sin papeleo." },
  { kicker: "Proceso digital", title: "Compara opciones sin llamadas", body: "Filtra por destino, fechas y edades para encontrar una asistencia ajustada a cada viaje." },
  { kicker: "Operación lista", title: "BackOffice para gestionar ventas", body: "Tu equipo puede cotizar, registrar pagos y emitir vouchers desde un panel centralizado." },
  { kicker: "Marca blanca", title: "Adapta esta plataforma a tu negocio", body: "Reemplaza textos, dominio, colores y canales para lanzar tu propia experiencia comercial." },
];

const promoSlidesMobile = [
  ...promoSlides,
];

const slides = [
  { eyebrow: "Tu Marca", title: "Cotiza asistencias de viaje en minutos", body: "Una experiencia white label para vender planes, gestionar pagos y emitir vouchers digitales.", cta: "Empieza tu cotización" },
  { eyebrow: "Viajes protegidos", title: "Planes claros para cada destino", body: "Compara cobertura médica, equipaje, cancelaciones y beneficios desde una interfaz simple.", cta: "Ver opciones" },
];

export default function Home() {
  const API = import.meta.env.VITE_API_URL?.replace(/\/+$/, "") || "";
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [paisesOptions, setPaisesOptions] = useState([]);
  const [destinosOptions, setDestinosOptions] = useState([]);
  const [origen, setOrigen] = useState(null); // value (id)
  const [destino, setDestino] = useState([]);
  const [travelRange, setTravelRange] = useState([null, null]);
  const [travellers, setTravellers] = useState({
    passengers: [{ id: "p1", age: "" }],
  });
  const [phone, setPhone] = useState("");
  const [phoneCountry, setPhoneCountry] = useState("US");
  const [email, setEmail] = useState("");
  const [coupon, setCoupon] = useState("");
  const [showCoupon, setShowCoupon] = useState(false);
  const [resumeState, setResumeState] = useState(null);
  const [formError, setFormError] = useState(null); // { field: string, message: string }
  const origenRef = useRef(null);
  const destinoRef = useRef(null);
  const fechasRef = useRef(null);
  const viajanRef = useRef(null);
  const emailRef = useRef(null);
  const telRef = useRef(null);
  const cuponRef = useRef(null);

  const showError = (field, message) => {
    setFormError({ field, message });

    const map = {
      origen: origenRef,
      destino: destinoRef,
      fechas: fechasRef,
      viajan: viajanRef,
      email: emailRef,
      tel: telRef,
      cupon: cuponRef,
    };

    const r = map[field];
    if (r?.current) {
      r.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const clearFieldError = (field) => {
    setFormError((prev) => (prev?.field === field ? null : prev));
  };

  const toDateOrNull = (value) => {
    if (!value) return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  };

  const getResumeTarget = (state) => {
    if (!state) return "/";
    if (state.route) return state.route;
    if (state.status === "success" || state.order_id) return "/gracias";
    if (state.emergency && state.viajeros && state.planInfo) return "/pagos";
    if (state.planInfo) return "/viajeros";
    if (state.data) return "/planes";
    return "/";
  };

  const resumeLabel = (state) => {
    const target = getResumeTarget(state);
    if (target === "/planes") return "Continuar viendo planes";
    if (target === "/viajeros") return "Continuar con datos de viajeros";
    if (target === "/pagos") return "Continuar al pago";
    if (target === "/gracias") return "Ver confirmación";
    return "Continuar cotización";
  };

  const applyDraft = (draft) => {
    if (!draft) return;
    setOrigen(draft.origen || null);
    setDestino(Array.isArray(draft.destino) ? draft.destino : []);
    setTravelRange([toDateOrNull(draft.fechaStart), toDateOrNull(draft.fechaEnd)]);
    setTravellers(draft.travellers || { passengers: [{ id: "p1", age: "" }] });
    setPhone(draft.phone || "");
    setPhoneCountry(draft.phoneCountry || "US");
    setEmail(draft.email || "");
    setCoupon(draft.coupon || "");
    setShowCoupon(!!draft.coupon);
    setTimeout(() => {
      document.querySelector(".cotizador-wrap")?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
  };

  const continuePreviousQuote = () => {
    const state = resumeState?.checkout;
    const draft = resumeState?.draft;
    const target = getResumeTarget(state);

    trackEvent("quote_resume_clicked", { target }, { step: "resume", requireSession: false });

    if (state && target !== "/") {
      navigate(target, { state });
      return;
    }

    applyDraft(draft);
    setResumeState(null);
  };

  const startNewQuote = () => {
    clearCheckoutState();
    setResumeState(null);
    trackEvent("quote_resume_declined", {}, { step: "resume", requireSession: false });
  };

  useEffect(() => {
    const checkout = getCheckoutState();
    const draft = getQuoteDraft();
    if (checkout || draft) setResumeState({ checkout, draft });
  }, []);

  useEffect(() => {
    let cancel = false;

    (async () => {
      try {
        const url = API ? `${API}/api/paises` : `/api/paises`;
        const res = await fetch(url);
        const data = await res.json();

        if (cancel) return;

        const paises = mapPaisesToOptions(data?.paises || []);
        setPaisesOptions(paises);
        setDestinosOptions(paises);
      } catch (e) {
        console.error("Error cargando /api/paises", e);
      }
    })();

    return () => {
      cancel = true;
    };
  }, [API]);

  useEffect(() => {
    const [start, end] = travelRange || [];
    persistQuoteDraft({
      origen,
      destino,
      fechaStart: start ? new Date(start).toISOString() : "",
      fechaEnd: end ? new Date(end).toISOString() : "",
      travellers,
      phone,
      phoneCountry,
      email,
      coupon,
    });
  }, [origen, destino, travelRange, travellers, phone, phoneCountry, email, coupon]);

  const handleCotizar = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const quoteSessionUid = await ensureQuoteSession({ current_step: "quote_submitted" });

    const [start, end] = travelRange || [];

    // limpia alerta anterior
    setFormError(null);

    if (!origen) {
      showError("origen", "Selecciona el ORIGEN para poder cotizar.");
      return;
    }

    const destinosArr = Array.isArray(destino)
      ? destino
      : destino
        ? [destino]
        : [];
    if (!destinosArr.length) {
      showError(
        "destino",
        "Selecciona al menos un DESTINO para poder cotizar.",
      );
      return;
    }

    if (!start || !end) {
      showError("fechas", "Selecciona el RANGO de FECHAS para tu viaje.");
      return;
    }

    const pax = travellers?.passengers || [];
    if (!pax.length) {
      showError("viajan", "Agrega al menos 1 viajero.");
      return;
    }

    // valida edad por pasajero
    for (let i = 0; i < pax.length; i++) {
      const rawAge = String(pax[i]?.age ?? "").trim();
      const ageNum = Number(rawAge);

      if (!rawAge) {
        showError("viajan", `Falta la edad del pasajero #${i + 1}.`);
        return;
      }
      if (!Number.isFinite(ageNum) || ageNum <= 0) {
        showError("viajan", `La edad del pasajero #${i + 1} no es válida.`);
        return;
      }
      // si quieres límite razonable (opcional):
      if (ageNum > 120) {
        showError(
          "viajan",
          `La edad del pasajero #${i + 1} parece incorrecta.`,
        );
        return;
      }
    }

    if (!email?.trim()) {
      showError("email", "Escribe tu CORREO ELECTRÓNICO.");
      return;
    }

    if (!phone?.trim()) {
      showError("tel", "Escribe tu NÚMERO DE CELULAR.");
      return;
    }

    const fmt = (d) => new Date(d).toLocaleDateString("en-CA"); // YYYY-MM-DD

    const findLabel = (opts, v) =>
      opts.find((o) => o.value === v)?.label || String(v);

    const origen2 = findLabel(paisesOptions, origen);
    const destinos2 = destinosArr.map((v) => findLabel(destinosOptions, v));

    const payload = {
      origen,
      destinos: destinosArr,
      origen2,
      destinos2,
      fechaStart: fmt(start),
      fechaEnd: fmt(end),
      viajeros: travellers.passengers,
      correo: email.trim(),
      telefono: phone.trim(),
      cupon: coupon?.trim() || "",
      quote_session_uid: quoteSessionUid,
    };

    const base = (API || "").replace(/\/+$/, "");
    const url = "/api/cotizar";

    try {
      setSubmitting(true);
      trackEvent("quote_submitted", payload, { step: "quote_submitted" });

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Error cotizando");

      const quoteData = json?.data ?? json;
      persistCheckoutState({ route: "/planes", data: quoteData, countryCode: phoneCountry || "VE" });
      updateTrackingSession({
        status: "quoted",
        current_step: "quoted",
        cotizacion_id: quoteData?.insertId || quoteData?.cotizacionId || null,
        origin_id: origen,
        destination_ids: destinosArr,
        travelers_count: travellers.passengers.length,
        start_date: fmt(start),
        end_date: fmt(end),
        correo: email.trim(),
        telefono: phone.trim(),
      });

      navigate("/planes", {
        state: {
          data: quoteData,
          countryCode: phoneCountry || "VE",
        },
      });
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full overflow-x-hidden">
      <InitialLoader />
      {/* NAVBAR */}
      <Navbar />

      {/* HERO */}
      <div style={{ paddingTop: 22 }}>
        <HeroCarousel
          slides={slides}
          intervalMs={4500}
          slidesMobile={slides}
        />
      </div>

      {/* COMPARADOR */}
      {/* FORMULARIO COTIZADOR (CSS puro) */}
      <section className="cotizador-wrap">
        {resumeState ? (
          <div className="quote-resume">
            <div>
              <span className="quote-resume__kicker">Cotización guardada</span>
              <h2>¿Deseas continuar con la cotización anterior?</h2>
              <p>Tenemos datos guardados de tu último avance para que no tengas que empezar de nuevo.</p>
            </div>
            <div className="quote-resume__actions">
              <button type="button" className="quote-resume__secondary" onClick={startNewQuote}>
                Nueva cotización
              </button>
              <button type="button" className="quote-resume__primary" onClick={continuePreviousQuote}>
                {resumeLabel(resumeState.checkout)}
              </button>
            </div>
          </div>
        ) : null}
        <div className="cotizador">
          <div className="cotizador-tab">
            <span className="cotizador-dots">
              <span className="cotizador-dot" />
              <span className="cotizador-dot" />
              <span className="cotizador-dot" />
            </span>
            <span className="cotizador-title">¡COTIZA EN MINUTOS SIN LLAMADAS Y SIN PAPELEO!</span>
          </div>

          <div className="cotizador-body">
            <div className="cotizador-intro">
              <div>
                <h1>Encuentra tu asistencia de viaje</h1>
                {/* <span className="cotizador-kicker">Sin llamadas y sin papeleo</span> */}
              </div>
            </div>

            <form className="cotizador-grid" onSubmit={handleCotizar}>
              {formError?.message && (
                <div
                  className="cotizador-alert"
                  role="alert"
                  aria-live="polite"
                >
                  {formError.message}
                </div>
              )}

              <div
                ref={origenRef}
                className={`cotizador-field field-origen ${formError?.field === "origen" ? "is-error" : ""}`}
              >
                <span className="cotizador-icon" aria-hidden="true">
                  <FaPlane size={14} />
                </span>
                <ApiSelectInput
                  options={paisesOptions}
                  value={origen}
                  onChange={(v) => {
                    setOrigen(v);
                    clearFieldError("origen");
                    trackOnce("origin_selected", "origin_selected", { origin_id: v }, { step: "quote_form" });
                  }}
                  placeholder="ORIGEN"
                />
              </div>

              <div
                ref={destinoRef}
                className={`cotizador-field field-destino ${formError?.field === "destino" ? "is-error" : ""}`}
              >
                <span className="cotizador-icon" aria-hidden="true">
                  <FaLocationDot size={14} />
                </span>
                <ApiSelectInput
                  options={destinosOptions}
                  value={destino}
                  onChange={(v) => {
                    setDestino(v);
                    clearFieldError("destino");
                    trackOnce("destination_selected", "destination_selected", { destination_ids: v }, { step: "quote_form" });
                  }}
                  placeholder="DESTINO(S)"
                  multiple
                />
              </div>

              <div
                ref={fechasRef}
                className={`cotizador-field field-fecha ${formError?.field === "fechas" ? "is-error" : ""}`}
              >
                <span className="cotizador-icon" aria-hidden="true">
                  <FaCalendarDays size={14} />
                </span>

                <div className="cotizador-rs-wrap">
                  <DateRangeInput
                    value={travelRange}
                    onChange={(val) => {
                      setTravelRange(val || [null, null]);
                      clearFieldError("fechas");
                      trackOnce("dates_selected", "dates_selected", {}, { step: "quote_form" });
                    }}
                    placeholder="¿CUÁNDO VIAJAS?"
                    character=" - "
                    minDate={new Date()}
                  />
                </div>
              </div>

              <div
                ref={viajanRef}
                className={`cotizador-field field-viajan ${formError?.field === "viajan" ? "is-error" : ""}`}
              >
                <span className="cotizador-icon" aria-hidden="true">
                  <FaUsers size={14} />
                </span>
                <TravellersInput
                  value={travellers}
                  onChange={(v) => {
                    setTravellers(v);
                    clearFieldError("viajan");
                    trackOnce("travelers_selected", "travelers_selected", { travelers_count: v?.passengers?.length || 0 }, { step: "quote_form" });
                  }}
                  placeholder="¿CUÁNTOS VIAJAN?"
                  min={1}
                  max={50}
                />
              </div>

              <div
                ref={emailRef}
                className={`cotizador-field field-email ${formError?.field === "email" ? "is-error" : ""}`}
              >
                <span className="cotizador-icon" aria-hidden="true">
                  <FaEnvelope size={14} />
                </span>
                <input
                  className="cotizador-input"
                  autoComplete="email"
                  type="email"
                  placeholder="CORREO ELECTRÓNICO"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError("email");
                    trackOnce("contact_entered", "contact_entered", { field: "email" }, { step: "quote_form" });
                  }}
                />
              </div>

              <div
                ref={telRef}
                className={`cotizador-field field-tel ${formError?.field === "tel" ? "is-error" : ""}`}
              >
                <span className="cotizador-icon" aria-hidden="true">
                  <FaPhone size={14} />
                </span>
                <PhoneInput
                  value={phone}
                  onChange={(v) => {
                    setPhone(v);
                    clearFieldError("tel");
                    trackOnce("phone_entered", "contact_entered", { field: "phone" }, { step: "quote_form" });
                  }}
                  country={phoneCountry}
                  onCountryChange={setPhoneCountry}
                  placeholder="CELULAR"
                  defaultCountry="VE"
                  geoLookup={true}
                />
              </div>

              {showCoupon ? (
                <div className="cotizador-field field-cupon">
                  <span className="cotizador-icon" aria-hidden="true">
                    <FaTag size={14} />
                  </span>
                  <input
                    className="cotizador-input"
                    type="text"
                    placeholder="Código de cupón"
                    value={coupon}
                    onChange={(e) => {
                      setCoupon(e.target.value);
                      trackOnce("coupon_entered", "coupon_entered", {}, { step: "quote_form" });
                    }}
                  />
                </div>
              ) : (
                <button
                  className="cotizador-couponToggle field-cupon"
                  type="button"
                  onClick={() => setShowCoupon(true)}
                >
                  <FaTag size={14} />
                  Tengo un cupón
                </button>
              )}

              <div className="field-btn cotizador-btnWrap">
                <button
                  className="cotizador-btn"
                  type="submit"
                  disabled={submitting}
                >
                  {submitting ? "COTIZANDO..." : "COTIZAR"}
                </button>
              </div>
            </form>

            <div className="cotizador-terms">
              Al continuar estás aceptando nuestros{" "}
              <a href="/terms">Términos y Condiciones</a>
            </div>
          </div>
        </div>
      </section>

      {/* TÍTULO DEBAJO DEL COTIZADOR */}
      <section className="homeHeadlineWrap">
        <h2 className="homeHeadline">TU TRANQUILIDAD COMIENZA AQUÍ</h2>
      </section>

      <section style={{ marginTop: 10 }}>
        <HomePromoCarousel
          slides={promoSlides}
          slidesMobile={promoSlidesMobile}
          autoPlayMs={4500}
        />
      </section>

      {/* SECCIÓN PASOS (GRADIENTE) */}
      <section className="homeSteps">
        <div className="homeSteps-inner">
          <header className="homeSteps-head">
            <h2 className="homeSteps-title">ADQUIERE TU SEGURO DE VIAJE</h2>
            <h3 className="homeSteps-subtitle">FÁCIL Y SIN PAPELEO</h3>
          </header>

          <div className="homeSteps-grid">
            <article className="homeStep">
              <span className="homeStep-iconText" aria-hidden="true">01</span>
              <h4 className="homeStep-h">Ingresa tus datos</h4>
              <p className="homeStep-p">
                Solo necesitas la información básica: fechas y destinos. ¡Nada
                de trámites largos!
              </p>
            </article>

            <article className="homeStep">
              <span className="homeStep-iconText" aria-hidden="true">02</span>
              <h4 className="homeStep-h">Compara opciones</h4>
              <p className="homeStep-p">
                Te recomendaremos los mejores planes que se ajusten a tus
                necesidades.
              </p>
            </article>

            <article className="homeStep">
              <span className="homeStep-iconText" aria-hidden="true">03</span>
              <h4 className="homeStep-h">Paga tu seguro</h4>
              <p className="homeStep-p">
                Realiza el pago de manera rápida y segura. No más procesos
                engorrosos.
              </p>
            </article>

            <article className="homeStep">
              <span className="homeStep-iconText" aria-hidden="true">04</span>
              <h4 className="homeStep-h">Recibe tu voucher</h4>
              <p className="homeStep-p">
                Recibe el comprobante en tu correo electrónico de inmediato, sin
                complicaciones.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* SECCIÓN 5 RAZONES (ACORDEÓN HOVER 400ms + CLICK) */}
      <section className="homeRazones">
        <div className="homeRazones-inner">
          {/* Header (5 + título en la MISMA LÍNEA como Figma) */}
          <header className="homeRazones-headTop">
            <div className="homeRazones-five">5</div>

            <h2 className="homeRazones-titleTop">
              <span className="homeRazones-titleStrong">RAZONES CLAVE</span>{" "}
              <span className="homeRazones-titleLight">
                PARA ELEGIR EL MEJOR SEGURO
              </span>
              <br />
              <span className="homeRazones-titleLight">DE VIAJE CON </span>
              <span className="homeRazones-brand">TU MARCA</span>{" "}
              <span className="homeRazones-titleLight">HOY MISMO</span>
            </h2>
          </header>

          <div className="homeRazones-body">
            <div className="homeRazones-left">
              <div className="homeRazones-placeholder" aria-label="Tu Marca">
                <span className="homeRazones-placeholderMark">TM</span>
                <strong>Tu Marca</strong>
                <small>Asistencia digital para viajeros</small>
              </div>
            </div>

            {/* Derecha: acordeón */}
            <RazonesAccordion
              items={[
                {
                  key: "medica",
                  icon: "01",
                  titleBold: "Cobertura Médica:",
                  titleMuted: "No te arriesgues, protege tu salud",
                  body: "Protege tu salud y viaja sin preocupaciones. No viajes sin cobertura médica. Enfrentar una emergencia en otro país puede ser costoso y estresante. Asegúrate de elegir un seguro que cubra tratamientos y condiciones preexistentes, para que puedas disfrutar de tu viaje sin sorpresas.",
                },
                {
                  key: "cancelacion",
                  icon: "02",
                  titleBold: "Cancelación e Interrupción del Viaje:",
                  titleMuted: "Tranquilidad frente a lo inesperado",
                  body: "Los imprevistos suceden, y tener que cancelar un viaje puede ser emocional y financieramente muy difícil. Asegúrate de que las opciones que elijas incluyan cobertura para cancelaciones e interrupciones, para que puedas recuperar tu dinero si algo ocurre. Solo necesitas adquirir el seguro antes de reservar tu paquete turístico, boletos, hoteles y demás. No dejes que la falta de protección te cueste caro, elige siempre estar respaldado.",
                },
                {
                  key: "equipaje",
                  icon: "03",
                  titleBold: "Cobertura de Equipaje:",
                  titleMuted: "No pierdas tus pertenencias más valiosas",
                  body: "La pérdida de equipaje, el robo o los daños pueden arruinar cualquier aventura. Con Tu Marca, puedes elegir entre diferentes asistencias que ofrecen protección para tus pertenencias y aseguran compensación adecuada si algo ocurre. Viaja tranquilo, sabiendo que tu equipaje está cubierto.",
                },
                {
                  key: "repatriaciones",
                  icon: "04",
                  titleBold: "Repatriaciones:",
                  titleMuted: "Seguridad en Situaciones Críticas",
                  body: "Nadie quiere pensar en lo peor, pero estar preparado es esencial. Asegúrate de que tu seguro incluya la evacuación de emergencia médica y la repatriación en caso de fallecimiento. Esto te garantiza que estarás cubierto en momentos difíciles.",
                },
                {
                  key: "exclusiones",
                  icon: "05",
                  titleBold: "Exclusiones y Limitaciones:",
                  titleMuted: "Elimina sorpresas y toma decisiones informadas",
                  body: "Sabemos lo importante que es saber exactamente qué estás comprando. Lee las exclusiones y limitaciones de la póliza. Saber lo que está y no está cubierto te permite elegir con confianza y evitar sorpresas.",
                },
              ]}
            />
          </div>
        </div>
      </section>

      {/* SECCIÓN ¿QUIERES SABER MÁS? (GRADIENTE + 2 CARDS) */}
      <section className="homeSaberMas">
        <div className="homeSaberMas-inner">
          <h2 className="homeSaberMas-title">¿QUIERES SABER MÁS?</h2>

          <div className="homeSaberMas-grid">
            <a className="homeSaberMas-card" href="/blog" aria-label="Blog">
              <span className="homeSaberMas-tag">BLOG</span>

              <div className="homeSaberMas-media homeSaberMas-cardText"><strong>Guías prácticas</strong><span>Consejos para vender y elegir asistencias de viaje.</span></div>
            </a>

            <a className="homeSaberMas-card" href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram">
              <span className="homeSaberMas-tag">INSTAGRAM</span>

              <div className="homeSaberMas-media homeSaberMas-cardText"><strong>Contenido de marca</strong><span>Publicaciones listas para adaptar a tus canales.</span></div>
            </a>
          </div>
        </div>
      </section>

      {/* SPONSORS + PREGUNTAS FRECUENTES */}
      <section className="homeFaqSponsors">
        <div className="homeFaqSponsors-inner">
          {/* Sponsors */}
          <h3 className="homeFaqSponsors-title">ALIADOS Y PROVEEDORES CONFIGURABLES</h3>

          <div className="homeFaqSponsors-logos" aria-label="Marcas aliadas">
            {["Proveedor A", "Proveedor B", "Proveedor C", "Proveedor D", "Proveedor E", "Proveedor F"].map((name) => (
              <div className="homeFaqSponsors-logo homeFaqSponsors-logoText" key={name}>{name}</div>
            ))}
          </div>

          {/* FAQ */}
          <h2 className="homeFaq-title">PREGUNTAS FRECUENTES</h2>

          <HomeFaqAccordion
            items={[
              {
                q: "¿Por qué debo comprar mi seguro con anticipación?",
                a: "Comprar el seguro con anticipación te permite elegir mejores opciones y evitar costos altos. Además, te protege si debes cancelar el viaje por una emergencia, asegurándote el reembolso siempre que la póliza incluya cobertura de cancelación.",
              },
              {
                q: "¿Qué pasa si mi viaje incluye actividades de riesgo?",
                a: "Si planeas actividades de aventura (como esquí o buceo), verifica si están cubiertas. Muchas pólizas no incluyen deportes extremos y requieren un seguro adicional para cubrirlos.",
              },
              {
                q: "¿Puedo comprar un seguro de viaje si ya estoy en mi destino?",
                a: "Sí, pero muchas aseguradoras aplican un período de carencia de 5 días antes de que el seguro entre en vigencia, durante el cual no estarás cubierto. Además, algunas compañías no venden seguros una vez que ya estés en el destino, por lo que es importante que consultes antes de comprar.",
              },
              {
                q: "¿El seguro de viaje cubre enfermedades preexistentes?",
                a: "Generalmente, las enfermedades preexistentes no están cubiertas, pero algunas pólizas ofrecen una cobertura limitada. Verifica el límite de cobertura que ofrecen las distintas opciones y si es posible incluir estas condiciones pagando un costo adicional. Asegúrate de revisar bien las exclusiones para evitar sorpresas.",
              },
              {
                q: "¿Qué pasa si mi viaje se extiende más de lo planeado?",
                a: "Puedes extender la póliza previa autorización. Para ello, comunícate con nosotros al menos 72 horas antes del vencimiento y espera nuestra confirmación.",
              },
              {
                q: "¿Cómo hago para cancelar un voucher que compré?",
                a: "Si el servicio no ha comenzado, puedes modificarlo o cancelarlo. Una vez iniciada la vigencia, no es posible cancelar el seguro. Contacta a nuestro equipo de Atención al Cliente para más detalles.",
              },
            ]}
          />
        </div>
      </section>

      {/* OPINIONES (FIGMA) */}
      <section className="homeOpiniones">
        <div className="homeOpiniones-inner">
          <header className="homeOpiniones-head">
            <span className="homeOpiniones-comillasText" aria-hidden="true">“</span>
            <h2 className="homeOpiniones-title">
              LO QUE OPINAN SOBRE NOSOTROS
            </h2>
          </header>

          <div className="homeOpiniones-grid">
            <article className="homeOpinionCard">
              <div className="homeOpinionAvatar">TM</div>

              <div className="homeOpinionStars">
                <span aria-label="5 estrellas">★★★★★</span>
              </div>

              <p className="homeOpinionText">
                Contraté mi seguro de viaje y nunca había sido tan sencillo. La
                página web es súper intuitiva y me guió paso a paso en todo el
                proceso. En pocos minutos tenía mi póliza y la tranquilidad de
                saber que estoy cubierto en mi próximo viaje. ¡Recomendadísima!
              </p>
            </article>

            <article className="homeOpinionCard">
              <div className="homeOpinionAvatar">TM</div>

              <div className="homeOpinionStars">
                <span aria-label="5 estrellas">★★★★★</span>
              </div>

              <p className="homeOpinionText">
                Tuve una duda antes de contratar el seguro y el equipo de
                atención al cliente fue increíble. Me atendieron de manera
                rápida y amable, resolviendo todas mis preguntas. ¡Se nota que
                se preocupan por sus clientes!
              </p>
            </article>

            <article className="homeOpinionCard">
              <div className="homeOpinionAvatar">TM</div>

              <div className="homeOpinionStars">
                <span aria-label="5 estrellas">★★★★★</span>
              </div>

              <p className="homeOpinionText">
                Soy un viajero frecuente y he probado varias plataformas para
                contratar seguros de viaje. Sin duda, esta es la más sencilla y
                rápida. La contratación en línea es muy ágil y la asistencia al
                cliente está disponible las 24 horas. ¡Muy satisfecho!
              </p>
            </article>

            <article className="homeOpinionCard">
              <div className="homeOpinionAvatar">TM</div>

              <div className="homeOpinionStars">
                <span aria-label="5 estrellas">★★★★★</span>
              </div>

              <p className="homeOpinionText">
                Por fin un servicio donde contratar un seguro de viaje es una
                experiencia agradable. La página es muy visual y el proceso de
                compra es muy intuitivo. Además, me encantó que pude
                personalizar mi póliza según mis necesidades. ¡La recomiendo al
                100%!
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <Footer />
    </div>
  );
}

function RazonesAccordion({ items = [] }) {
  const [openKey, setOpenKey] = useState(null);
  const hoverTimer = useRef(null);

  // En mobile no existe hover: el acordeón debe abrir/cerrar SOLO por click.
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mq = window.matchMedia("(max-width: 860px)");
    const onChange = () => setIsMobile(!!mq.matches);
    onChange();

    // Safari viejo
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else mq.addListener(onChange);

    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", onChange);
      else mq.removeListener(onChange);
    };
  }, []);

  const scheduleOpen = (key) => {
    if (isMobile) return;
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => {
      setOpenKey(key);
    }, 70);
  };

  const cancelTimer = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
  };

  const onLeaveItem = (key) => {
    if (isMobile) return;
    cancelTimer();
    setOpenKey((curr) => (curr === key ? null : curr));
  };

  const toggle = (key) => {
    cancelTimer();
    setOpenKey((curr) => (curr === key ? null : key));
  };

  return (
    <div className="homeRazones-right">
      <div className="homeAcc">
        {items.map((it) => {
          const isOpen = openKey === it.key;

          return (
            <div
              key={it.key}
              className={`homeAcc-item ${isOpen ? "is-open" : ""}`}
              onMouseEnter={isMobile ? undefined : () => scheduleOpen(it.key)}
              onMouseLeave={isMobile ? undefined : () => onLeaveItem(it.key)}
            >
              <div className="homeAcc-row">
                <span className="homeAcc-icoText" aria-hidden="true">{it.icon}</span>

                <div className="homeAcc-text">
                  <div className="homeAcc-line">
                    <span className="homeAcc-bold">{it.titleBold}</span>{" "}
                    <span className="homeAcc-muted">{it.titleMuted}</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="homeAcc-plusBtn"
                  onClick={() => toggle(it.key)}
                  aria-label={isOpen ? "Cerrar" : "Abrir"}
                >
                  <span className="homeAcc-plus">
                    <span />
                    <span />
                  </span>
                </button>
              </div>

              <div className="homeAcc-body">
                <div className="homeAcc-sep" />
                <p className="homeAcc-par">{it.body}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function HomeFaqAccordion({ items = [] }) {
  const [openIndex, setOpenIndex] = useState(0); // abre el primero por defecto (si quieres ninguno, pon null)

  const toggle = (idx) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <div className="homeFaqAcc" role="list">
      {items.map((it, idx) => {
        const isOpen = openIndex === idx;

        return (
          <div
            key={`${it.q}-${idx}`}
            className={`homeFaqItem ${isOpen ? "is-open" : ""}`}
            role="listitem"
          >
            <button
              type="button"
              className="homeFaqHead"
              onClick={() => toggle(idx)}
              aria-expanded={isOpen}
            >
              <span className="homeFaqQ">{it.q}</span>
              <span
                className={`homeFaqCaret ${isOpen ? "open" : ""}`}
                aria-hidden="true"
              />
            </button>

            <div className={`homeFaqPanel ${isOpen ? "open" : ""}`}>
              <div className="homeFaqPanelInner">
                <p className="homeFaqA">{it.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

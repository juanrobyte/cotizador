import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

const DEFAULT_CONFIG = {
  sections: {"reasons": [{"key": "medica", "icon": "01", "titleBold": "Cobertura Médica:", "titleMuted": "No te arriesgues, protege tu salud", "body": "Protege tu salud y viaja sin preocupaciones. No viajes sin cobertura médica. Enfrentar una emergencia en otro país puede ser costoso y estresante. Asegúrate de elegir un seguro que cubra tratamientos y condiciones preexistentes, para que puedas disfrutar de tu viaje sin sorpresas."}, {"key": "cancelacion", "icon": "02", "titleBold": "Cancelación e Interrupción del Viaje:", "titleMuted": "Tranquilidad frente a lo inesperado", "body": "Los imprevistos suceden, y tener que cancelar un viaje puede ser emocional y financieramente muy difícil. Asegúrate de que las opciones que elijas incluyan cobertura para cancelaciones e interrupciones, para que puedas recuperar tu dinero si algo ocurre. Solo necesitas adquirir el seguro antes de reservar tu paquete turístico, boletos, hoteles y demás. No dejes que la falta de protección te cueste caro, elige siempre estar respaldado."}, {"key": "equipaje", "icon": "03", "titleBold": "Cobertura de Equipaje:", "titleMuted": "No pierdas tus pertenencias más valiosas", "body": "La pérdida de equipaje, el robo o los daños pueden arruinar cualquier aventura. Con Tu Marca, puedes elegir entre diferentes asistencias que ofrecen protección para tus pertenencias y aseguran compensación adecuada si algo ocurre. Viaja tranquilo, sabiendo que tu equipaje está cubierto."}, {"key": "repatriaciones", "icon": "04", "titleBold": "Repatriaciones:", "titleMuted": "Seguridad en Situaciones Críticas", "body": "Nadie quiere pensar en lo peor, pero estar preparado es esencial. Asegúrate de que tu seguro incluya la evacuación de emergencia médica y la repatriación en caso de fallecimiento. Esto te garantiza que estarás cubierto en momentos difíciles."}, {"key": "exclusiones", "icon": "05", "titleBold": "Exclusiones y Limitaciones:", "titleMuted": "Elimina sorpresas y toma decisiones informadas", "body": "Sabemos lo importante que es saber exactamente qué estás comprando. Lee las exclusiones y limitaciones de la póliza. Saber lo que está y no está cubierto te permite elegir con confianza y evitar sorpresas."}], "faqs": [{"q": "¿Por qué debo comprar mi seguro con anticipación?", "a": "Comprar el seguro con anticipación te permite elegir mejores opciones y evitar costos altos. Además, te protege si debes cancelar el viaje por una emergencia, asegurándote el reembolso siempre que la póliza incluya cobertura de cancelación."}, {"q": "¿Qué pasa si mi viaje incluye actividades de riesgo?", "a": "Si planeas actividades de aventura (como esquí o buceo), verifica si están cubiertas. Muchas pólizas no incluyen deportes extremos y requieren un seguro adicional para cubrirlos."}, {"q": "¿Puedo comprar un seguro de viaje si ya estoy en mi destino?", "a": "Sí, pero muchas aseguradoras aplican un período de carencia de 5 días antes de que el seguro entre en vigencia, durante el cual no estarás cubierto. Además, algunas compañías no venden seguros una vez que ya estés en el destino, por lo que es importante que consultes antes de comprar."}, {"q": "¿El seguro de viaje cubre enfermedades preexistentes?", "a": "Generalmente, las enfermedades preexistentes no están cubiertas, pero algunas pólizas ofrecen una cobertura limitada. Verifica el límite de cobertura que ofrecen las distintas opciones y si es posible incluir estas condiciones pagando un costo adicional. Asegúrate de revisar bien las exclusiones para evitar sorpresas."}, {"q": "¿Qué pasa si mi viaje se extiende más de lo planeado?", "a": "Puedes extender la póliza previa autorización. Para ello, comunícate con nosotros al menos 72 horas antes del vencimiento y espera nuestra confirmación."}, {"q": "¿Cómo hago para cancelar un voucher que compré?", "a": "Si el servicio no ha comenzado, puedes modificarlo o cancelarlo. Una vez iniciada la vigencia, no es posible cancelar el seguro. Contacta a nuestro equipo de Atención al Cliente para más detalles."}], "testimonials": [{"name": "TM", "body": "Contraté mi seguro de viaje y nunca había sido tan sencillo. La página web es súper intuitiva y me guió paso a paso en todo el proceso. En pocos minutos tenía mi póliza y la tranquilidad de saber que estoy cubierto en mi próximo viaje. ¡Recomendadísima!"}, {"name": "TM", "body": "Tuve una duda antes de contratar el seguro y el equipo de atención al cliente fue increíble. Me atendieron de manera rápida y amable, resolviendo todas mis preguntas. ¡Se nota que se preocupan por sus clientes!"}, {"name": "TM", "body": "Soy un viajero frecuente y he probado varias plataformas para contratar seguros de viaje. Sin duda, esta es la más sencilla y rápida. La contratación en línea es muy ágil y la asistencia al cliente está disponible las 24 horas. ¡Muy satisfecho!"}, {"name": "TM", "body": "Por fin un servicio donde contratar un seguro de viaje es una experiencia agradable. La página es muy visual y el proceso de compra es muy intuitivo. Además, me encantó que pude personalizar mi póliza según mis necesidades. ¡La recomiendo al 100%!"}]},
  contact: {"phone": "+57 300 000 0000", "whatsapp": "+57 300 000 0000", "weekdays": "Lunes a viernes", "weekdayHours": "8:00 am - 4:00 pm", "weekends": "Sábados, domingos y feriados", "weekendHours": "9:00 am - 3:00 pm", "instagram": "https://instagram.com", "facebook": "https://facebook.com"},
  brand: { name: "Tu Marca", shortName: "TM", logoUrl: "", footerLogoUrl: "", faviconUrl: "" },
  colors: { primary: "#7f1d1d", secondary: "#be123c", accent: "#f59e0b", accent2: "#f97316", ink: "#170b24", background: "#fff7ed", surface: "#fff1df", muted: "#7c2d12" },
  assets: { navLogo: "", footerLogo: "", heroDesktop: [], heroMobile: [], promoDesktop: [], promoMobile: [], steps: [{"icon": "01", "title": "Ingresa tus datos", "body": "Solo necesitas la información básica: fechas y destinos. ¡Nada de trámites largos!"}, {"icon": "02", "title": "Compara opciones", "body": "Te recomendaremos los mejores planes que se ajusten a tus necesidades."}, {"icon": "03", "title": "Paga tu seguro", "body": "Realiza el pago de manera rápida y segura. No más procesos engorrosos."}, {"icon": "04", "title": "Recibe tu voucher", "body": "Recibe el comprobante en tu correo electrónico de inmediato, sin complicaciones."}], featureDesktop: "", featureMobile: "", sponsors: [], icons: {}, ogImage: "" },
  typography: { fontFamily: "Montserrat, Arial, sans-serif", headingFontFamily: "Montserrat, Arial, sans-serif" },
  content: {"reasonsTitle":"RAZONES CLAVE PARA ELEGIR TU SEGURO DE VIAJE","featureCaption":"Asistencia digital para viajeros","sponsorsTitle":"ALIADOS Y PROVEEDORES","faqTitle":"PREGUNTAS FRECUENTES","testimonialsTitle":"LO QUE OPINAN SOBRE NOSOTROS","learnMoreTitle":"¿QUIERES SABER MÁS?", heroTitle: "Encuentra tu asistencia de viaje", heroSubtitle: "Cotiza en minutos sin llamadas y sin papeleo", headline: "TU TRANQUILIDAD COMIENZA AQUÍ", stepsTitle: "ADQUIERE TU SEGURO DE VIAJE", stepsSubtitle: "FÁCIL Y SIN PAPELEO" },
};

const SiteConfigContext = createContext({ config: DEFAULT_CONFIG, assetUrl: (url) => url || "" });

function mergeConfig(base, incoming) {
  if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) return base;
  const out = { ...base };
  for (const [key, value] of Object.entries(incoming)) out[key] = value && typeof value === "object" && !Array.isArray(value) && base[key] && typeof base[key] === "object" && !Array.isArray(base[key]) ? mergeConfig(base[key], value) : value;
  return out;
}

function apiOrigin() {
  const api = import.meta.env.VITE_API_URL?.replace(/\/+$/, "") || "";
  return api.replace(/\/api$/, "");
}

function resolveAssetUrl(url) {
  if (!url) return "";
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  return `${apiOrigin()}${url.startsWith("/") ? url : `/${url}`}`;
}

function contrastText(hex = "#ffffff") {
  const rgb = /^#[a-f0-9]{6}$/i.test(hex) ? hex.slice(1).match(/../g).map(x => parseInt(x, 16) / 255) : [1, 1, 1];
  const linear = rgb.map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  const luminance = linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722;
  return luminance > .179 ? "#000000" : "#ffffff";
}

function applyCssVariables(config) {
  const c = config.colors || {};
  const vars = { "--site-on-surface": contrastText(c.surface), "--site-on-background": contrastText(c.background), "--site-primary": c.primary, "--site-secondary": c.secondary, "--site-accent": c.accent, "--site-accent-2": c.accent2, "--site-ink": c.ink, "--site-background": c.background, "--site-surface": c.surface, "--site-muted": c.muted, "--site-font": config.typography?.fontFamily, "--site-heading-font": config.typography?.headingFontFamily, "--c-primary": c.primary, "--c-accent": c.accent, "--c-accent-2": c.accent2, "--c-input-bg": c.surface, "--c-text-muted": c.muted, "--cs-blue-1": c.primary, "--cs-blue-2": c.secondary, "--cs-teal-1": c.accent, "--cs-teal-2": c.accent2, "--cs-ink": c.ink };
  Object.entries(vars).forEach(([key, value]) => value && document.documentElement.style.setProperty(key, value));
  let style = document.getElementById("site-config-dynamic-css");
  if (!style) { style = document.createElement("style"); style.id = "site-config-dynamic-css"; document.head.appendChild(style); }
  style.textContent = `
    body { font-family: var(--site-font) !important; background: var(--site-background); color: var(--site-ink); }
    h1,h2,h3,h4,h5,h6,.homeHeadline,.homeSteps-title,.homeRazones-titleTop,.cotizador-title { font-family: var(--site-heading-font) !important; }
    .cs-navbar { background: var(--site-background) !important; }
    .cs-pill--blue,.cotizador-btn,.quote-resume__primary { background: linear-gradient(90deg, var(--site-primary), var(--site-secondary)) !important; }
    .cs-pill--burger,.cotizador-tab,.promoCarousel-dot.is-active,.hc-dot--active .hc-dot__inner { background: linear-gradient(135deg, var(--site-accent), var(--site-accent-2)) !important; }
    .cotizador-icon,.homeRazones-brand,.cs-dd__item:hover { color: var(--site-accent) !important; }
    .cotizador-field,.cotizador-input,.cotizador-rs-wrap,.homeStep,.promoCarousel-card { background: var(--site-surface) !important; }
    .homeSteps,.homeRazones { background: linear-gradient(135deg, color-mix(in srgb, var(--site-primary) 12%, white), color-mix(in srgb, var(--site-accent) 12%, white)) !important; }
    .homeSteps-inner { background: var(--site-background); border: 1px solid #d6dae1; }
    .homeSteps-title,.homeSteps-subtitle { color: var(--site-on-background); }
    .homeStep { border-radius: 20px; padding: 24px 18px; height: 100%; border: 1px solid #d6dae1; }
    .homeSteps-grid { align-items: stretch; }
    .homeStep-h,.homeStep-p { color: var(--site-on-surface); overflow-wrap: anywhere; }
    .homeStep-p { line-height: 1.6; }
    .hc-copy { color: #fff; }
    .promoCarousel-copy { color: #fff; }
  `;
}

export function SiteConfigProvider({ children }) {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  useEffect(() => {
    let cancelled = false;
    const api = `${apiOrigin()}/api`;
    const controller = new AbortController();
    const refresh = () => {
      if (document.visibilityState === "hidden") return;
      fetch(`${api}/site-config`, { cache: "no-store", signal: controller.signal })
        .then((res) => res.ok ? res.json() : null)
        .then((data) => { if (!cancelled && data?.config) setConfig(mergeConfig(DEFAULT_CONFIG, data.config)); })
        .catch(() => {});
    };
    refresh();
    window.addEventListener("focus", refresh);
    const timer = window.setInterval(refresh, 60000);
    return () => { cancelled = true; controller.abort(); clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, []);
  useEffect(() => {
    applyCssVariables(config);
    document.title = config.brand.name;
    let meta = document.querySelector('meta[property="og:image"]');
    if (!meta) { meta = document.createElement("meta"); meta.setAttribute("property", "og:image"); document.head.appendChild(meta); }
    meta.content = resolveAssetUrl(config.assets.ogImage);
    const favicon = resolveAssetUrl(config.brand?.faviconUrl || config.assets?.faviconUrl || "");
    if (favicon) {
      let link = document.querySelector('link[rel="icon"]');
      if (!link) { link = document.createElement("link"); link.rel = "icon"; document.head.appendChild(link); }
      link.href = favicon;
    }
  }, [config]);
  const value = useMemo(() => ({ config, assetUrl: resolveAssetUrl }), [config]);
  return <SiteConfigContext.Provider value={value}>{children}</SiteConfigContext.Provider>;
}

export function useSiteConfig() { return useContext(SiteConfigContext); }
export { DEFAULT_CONFIG, resolveAssetUrl };

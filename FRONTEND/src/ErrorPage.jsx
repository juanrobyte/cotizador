import React from "react";
import { Link, isRouteErrorResponse, useRouteError } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import logo from "./static/brand-mark-color.png";
import "./styles/ErrorPage.css";

function getErrorCopy(error, variant) {
  if (variant === "404") {
    return {
      code: "404",
      eyebrow: "Ruta no encontrada",
      title: "Este destino no está en nuestro mapa",
      body: "La página que buscas pudo moverse, cambiar de nombre o no existir. Puedes volver al inicio y retomar tu cotización en minutos.",
      hint: "Si estabas validando un voucher, revisa que el enlace esté completo.",
    };
  }

  if (isRouteErrorResponse(error)) {
    return {
      code: String(error.status || "Error"),
      eyebrow: "Algo no salió como esperábamos",
      title: error.statusText || "No pudimos cargar esta sección",
      body: error.data?.message || error.data || "Intenta actualizar la página. Si el problema continúa, nuestro equipo puede ayudarte.",
      hint: "No se realizó ningún cobro ni cambio automático por este error.",
    };
  }

  return {
    code: "Error",
    eyebrow: "Interrupción temporal",
    title: "No pudimos completar la solicitud",
    body: error?.message || "La página encontró un problema inesperado. Intenta nuevamente o regresa al inicio.",
    hint: "Tus datos de cotización pueden recuperarse si ya habías avanzado en el proceso.",
  };
}

export default function ErrorPage({ variant }) {
  const error = useRouteError();
  const copy = getErrorCopy(error, variant);
  const [menuVisible, setMenuVisible] = React.useState(false);

  return (
    <div className="error-page">
      <Navbar menuVisible={menuVisible} setMenuVisible={setMenuVisible} />
      <main className="error-shell">
        <section className="error-card" aria-labelledby="error-title">
          <div className="error-orbit" aria-hidden="true">
            <span className="error-orbit__ring" />
            <span className="error-orbit__pin error-orbit__pin--one" />
            <span className="error-orbit__pin error-orbit__pin--two" />
            <span className="error-orbit__pin error-orbit__pin--three" />
            <img src={logo} alt="Tu Marca" className="error-logo" />
          </div>

          <div className="error-content">
            <span className="error-eyebrow">{copy.eyebrow}</span>
            <div className="error-code">{copy.code}</div>
            <h1 id="error-title">{copy.title}</h1>
            <p>{copy.body}</p>
            <div className="error-hint">{copy.hint}</div>

            <div className="error-actions">
              <Link className="error-btn error-btn--primary" to="/">
                Volver al inicio
              </Link>
              <Link className="error-btn error-btn--ghost" to="/contactanos">
                Contactar soporte
              </Link>
              <Link className="error-btn error-btn--light" to="/validar-voucher">
                Validar voucher
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

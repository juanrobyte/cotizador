import React from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import "./styles/Conocenos.css";
import { FaArrowRight, FaHandshake, FaPlane, FaStore, FaUsers } from "react-icons/fa6";

const profiles = [
  {
    icon: <FaStore />,
    title: "Agencias de viaje",
    text: "Ofrece asistencias como complemento a tus paquetes y mejora la experiencia del viajero.",
  },
  {
    icon: <FaUsers />,
    title: "Asesores y afiliados",
    text: "Conecta viajeros con planes disponibles y acompaña el proceso comercial.",
  },
  {
    icon: <FaPlane />,
    title: "Aliados turísticos",
    text: "Hoteles, operadores y comunidades de viaje que quieren sumar protección a su oferta.",
  },
];

export default function FormaParte() {
  return (
    <div className="about-page public-page">
      <Navbar />

      <main className="about-section">
        <div className="about-container">
          <section className="public-hero public-hero--partner">
            <span className="public-kicker"><FaHandshake /> Forma parte</span>
            <h1>Construyamos una red de viajes más seguros</h1>
            <p>
              Integra asistencias de viaje a tu oferta comercial y acompaña a
              tus clientes con una experiencia de cotización, compra y emisión
              más simple.
            </p>
            <a className="public-heroCta" href="/contactanos">
              Quiero conversar <FaArrowRight />
            </a>
          </section>

          <section className="public-card">
            <div className="section-head">
              <h2 className="section-title">¿Quiénes pueden sumarse?</h2>
              <p className="section-desc">
                Trabajamos con aliados que buscan vender de forma más clara,
                ordenada y respaldada.
              </p>
            </div>

            <div className="public-featureGrid">
              {profiles.map((item) => (
                <article className="public-feature" key={item.title}>
                  <span className="public-feature__icon">{item.icon}</span>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="public-card public-stepsCard">
            <h2>Proceso sugerido para aliados</h2>
            <div className="public-steps">
              {[
                ["1", "Conversemos", "Entendemos tu canal, volumen y tipo de cliente."],
                ["2", "Definimos la operación", "Acordamos productos, soporte, reportes y reglas comerciales."],
                ["3", "Activamos la venta", "Te damos flujo de cotización y seguimiento de vouchers."],
              ].map(([num, title, text]) => (
                <article className="public-step" key={num}>
                  <span>{num}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}

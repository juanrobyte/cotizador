import React from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import "./styles/Conocenos.css";
import { FaBookOpen, FaClock, FaPlaneDeparture } from "react-icons/fa6";

const posts = [
  "5 consejos antes de comprar una asistencia de viaje",
  "Qué revisar en una cobertura médica internacional",
  "Cómo validar tu voucher antes de viajar",
];

export default function Blog() {
  return (
    <div className="about-page public-page">
      <Navbar />

      <main className="about-section">
        <div className="about-container">
          <section className="public-hero public-hero--partner">
            <span className="public-kicker"><FaBookOpen /> Blog</span>
            <h1>Guías para viajar más informado</h1>
            <p>
              Consejos prácticos para comparar asistencias, entender coberturas
              y preparar mejor cada viaje.
            </p>
          </section>

          <section className="public-card">
            <div className="public-featureGrid">
              {posts.map((title) => (
                <article className="public-feature" key={title}>
                  <span className="public-feature__icon"><FaPlaneDeparture /></span>
                  <h3>{title}</h3>
                  <p>
                    Una guía rápida para tomar mejores decisiones antes, durante
                    y después de tu compra.
                  </p>
                </article>
              ))}
            </div>
          </section>

          <section className="public-card public-alertCard">
            <strong><FaClock /> Nuevas guías cada temporada</strong>
            <p>
              Publicamos recomendaciones sobre documentación, salud, equipaje,
              cancelaciones y uso correcto del voucher.
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}

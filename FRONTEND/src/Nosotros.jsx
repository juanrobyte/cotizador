import React from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import "./styles/Conocenos.css";

import {
  FaPlaneDeparture,
  FaHandshake,
  FaHeadset,
  FaArrowRight,
  FaShieldAlt,
  FaUsers,
  FaGlobeAmericas,
  FaCheckCircle,
  FaClock,
  FaRoute,
  FaHeart,
  FaMapMarkedAlt,
} from "react-icons/fa";

import heroTravel from "./static/hero-travel-team.webp";
import diff1 from "./static/team-1.webp";
import diff2 from "./static/team-2.webp";
import diff3 from "./static/team-3.webp";

export default function Conocenos() {
  const navigate = useNavigate();

  return (
    <div className="about-page">
      <Navbar />

      <main className="about-section">
        <section className="about-wideHero">
          <div className="about-wideHero__content">
            <div className="about-kicker about-kicker--light">
              <FaShieldAlt className="about-kicker__icon" />
              <span>Conócenos</span>
            </div>
            <h1>Viajar protegido debería ser una decisión fácil</h1>
            <p>
              Tu Marca organiza planes, coberturas y precios en una
              experiencia clara para que cada viajero pueda elegir con confianza.
            </p>
            <div className="about-wideHero__actions">
              <button className="vx-cta vx-cta--solid" onClick={() => navigate("/")} type="button">
                Cotiza tu asistencia <FaArrowRight />
              </button>
              <span><FaGlobeAmericas /> Comparación simple para viajeros reales</span>
            </div>
          </div>

          <div className="about-wideHero__media">
            <img src={heroTravel} alt="Equipo de viajeros revisando una ruta" loading="lazy" />
          </div>
        </section>

        <section className="about-strip">
          {[
            [<FaRoute />, "Un solo flujo", "Cotiza, compara, paga y valida desde la web."],
            [<FaClock />, "Disponible 24/7", "Valida tu voucher cuando lo necesites."],
            [<FaCheckCircle />, "Información clara", "Precio, cobertura y beneficios en contexto."],
          ].map(([icon, title, text]) => (
            <article key={title}>
              <span>{icon}</span>
              <div>
                <strong>{title}</strong>
                <p>{text}</p>
              </div>
            </article>
          ))}
        </section>

        <section className="about-manifest">
          <div className="about-manifest__lead">
            <span>Lo que buscamos</span>
            <h2>Que entiendas qué compras antes de pagar</h2>
          </div>
          <div className="about-manifest__text">
            <p>
              La asistencia de viaje suele compararse solo por precio. Nosotros
              ponemos la información importante en primer plano: cobertura médica,
              vigencia, beneficios, condiciones y canales de atención.
            </p>
            <p>
              Así puedes elegir una opción alineada con tu destino, duración del
              viaje, edad de los viajeros y presupuesto.
            </p>
          </div>
        </section>

        <section className="about-valuesWide">
          <div className="about-valuesWide__heading">
            <h2>Nuestra forma de trabajar</h2>
            <p>Tecnología para comparar, criterio para explicar y soporte para acompañar.</p>
          </div>
          <div className="about-valuesWide__grid">
            {[
              [<FaHeart />, "Claridad primero", "Evitamos que el viajero se pierda entre condiciones dispersas."],
              [<FaMapMarkedAlt />, "Diseñado para el viaje", "Todo parte de destino, fechas, edades y necesidades reales."],
              [<FaHeadset />, "Acompañamiento", "Después de comprar, el voucher queda listo para validación y soporte."],
            ].map(([icon, title, text]) => (
              <article key={title}>
                <span>{icon}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="about-differenceWide">
          <div className="about-differenceWide__head">
            <span><FaUsers /> Qué nos diferencia</span>
            <h2>Menos ruido. Más decisiones útiles.</h2>
          </div>
          <div className="about-differenceWide__grid">
            {[
              { img: diff1, title: "Hablamos claro", text: "Traducimos las condiciones en información práctica para elegir." },
              { img: diff2, title: "Comparamos contigo", text: "Mostramos opciones para balancear precio, cobertura y alcance." },
              { img: diff3, title: "Cerramos el ciclo", text: "La compra termina con voucher emitido y validación disponible." },
            ].map((card) => (
              <article key={card.title}>
                <img src={card.img} alt={card.title} loading="lazy" />
                <div>
                  <h3>{card.title}</h3>
                  <p>{card.text}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="about-channelBand">
          <div>
            <h2>Canales para cada etapa</h2>
            <p>Ventas, alianzas y atención al cliente trabajan alrededor del mismo objetivo: que viajes con más tranquilidad.</p>
          </div>
          <div className="about-channelBand__items">
            <span><FaPlaneDeparture /> Ventas</span>
            <span><FaHandshake /> Alianzas</span>
            <span><FaHeadset /> Atención</span>
          </div>
        </section>

        <section className="about-finalWide">
          <h2>¿Listo para viajar con tranquilidad?</h2>
          <button className="vx-cta vx-cta--solid" onClick={() => navigate("/")} type="button">
            Cotiza tu asistencia ahora <FaArrowRight />
          </button>
        </section>
      </main>

      <Footer />
    </div>
  );
}

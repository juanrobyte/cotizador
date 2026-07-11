import React from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import "./styles/Conocenos.css";
import {
  FaAmbulance,
  FaCapsules,
  FaFileMedical,
  FaHospital,
  FaPassport,
  FaPlaneDeparture,
  FaPhoneAlt,
  FaShieldAlt,
} from "react-icons/fa";

const benefits = [
  {
    icon: <FaHospital />,
    title: "Atención médica por accidente o enfermedad",
    text: "Orientación para acceder a centros médicos, consultas, urgencias y servicios incluidos según el plan contratado.",
  },
  {
    icon: <FaAmbulance />,
    title: "Traslados y emergencias",
    text: "Coordinación de ambulancia, traslado médico o repatriación cuando esté contemplado por la cobertura.",
  },
  {
    icon: <FaCapsules />,
    title: "Medicamentos y gastos relacionados",
    text: "Apoyo frente a gastos médicos derivados de una atención cubierta durante el viaje.",
  },
  {
    icon: <FaPlaneDeparture />,
    title: "Incidencias de viaje",
    text: "Algunos planes pueden incluir demora o pérdida de equipaje, cancelaciones y otros eventos de viaje.",
  },
  {
    icon: <FaPassport />,
    title: "Asistencia documental",
    text: "Guía ante pérdida de documentos, pasaporte o contactos de emergencia en destino.",
  },
  {
    icon: <FaFileMedical />,
    title: "Condiciones del plan",
    text: "Cada cobertura depende de edad, destino, días de viaje, proveedor, límites, exclusiones y vigencia.",
  },
];

export default function AsistenciaMedica() {
  return (
    <div className="about-page public-page">
      <Navbar />

      <main className="about-section">
        <div className="about-container">
          <section className="public-hero public-hero--medical">
            <span className="public-kicker"><FaFileMedical /> Asistencia médica</span>
            <h1>Viaja con respaldo ante imprevistos de salud</h1>
            <p>
              La asistencia médica de viaje ayuda a coordinar atención, soporte
              y beneficios cuando ocurre una emergencia fuera de casa. Compara
              planes según destino, duración, edad de los viajeros y coberturas
              disponibles.
            </p>
          </section>

          <section className="medical-quickGrid">
            {[
              [<FaShieldAlt />, "Cobertura internacional", "Opciones para emergencias médicas durante el viaje."],
              [<FaPhoneAlt />, "Central de asistencia", "Canales de atención indicados en el voucher emitido."],
              [<FaFileMedical />, "Condiciones claras", "Límites, exclusiones y beneficios visibles antes de comprar."],
            ].map(([icon, title, text]) => (
              <article className="medical-quick" key={title}>
                <span>{icon}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </section>

          <section className="public-card">
            <div className="section-head">
              <h2 className="section-title">Coberturas frecuentes</h2>
              <p className="section-desc">
                Beneficios habituales que pueden estar disponibles según el plan
                seleccionado y las condiciones del proveedor.
              </p>
            </div>

            <div className="public-featureGrid public-featureGrid--wide">
              {benefits.map((item) => (
                <article className="public-feature" key={item.title}>
                  <span className="public-feature__icon">{item.icon}</span>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="public-card public-splitInfo">
            <div>
              <h2>¿Cómo usar la asistencia?</h2>
              <p>
                El viajero compra su asistencia, recibe un voucher y conserva
                los canales de atención del proveedor. En caso de evento, debe
                comunicarse con la central indicada antes de incurrir en gastos,
                salvo emergencia vital.
              </p>
            </div>
            <div>
              <h2>¿Qué debe revisar?</h2>
              <p>
                Límite de cobertura médica, preexistencias, deportes, edad
                máxima, deducibles, exclusiones, territorio cubierto y requisitos
                de activación del servicio.
              </p>
            </div>
          </section>

          <section className="public-card medical-flow">
            <h2>Ruta de atención</h2>
            <div className="medical-flow__steps">
              {[
                ["1", "Ten tu voucher a la mano"],
                ["2", "Contacta la central indicada"],
                ["3", "Sigue la autorización o instrucciones"],
                ["4", "Conserva soportes y documentos"],
              ].map(([num, text]) => (
                <article key={num}>
                  <span>{num}</span>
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

import React, { useState } from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ApiSelectInput from "./components/ApiSelectInput";
import "./styles/Home.css";
import "./styles/Conocenos.css";
import {
  FaEnvelope,
  FaHeadset,
  FaLocationDot,
  FaPhone,
  FaWhatsapp,
} from "react-icons/fa6";

const channels = [
  {
    icon: <FaWhatsapp />,
    title: "WhatsApp",
    value: "+57 300 000 0000",
    text: "Atención rápida para dudas de cotización, compra y voucher.",
  },
  {
    icon: <FaEnvelope />,
    title: "Correo",
    value: "soporte@tumarca.example",
    text: "Ideal para solicitudes, documentos o seguimiento de casos.",
  },
  {
    icon: <FaPhone />,
    title: "Teléfono",
    value: "+57 601 000 0000",
    text: "Lunes a viernes de 8:00 a.m. a 5:00 p.m.",
  },
];

const reasonOptions = [
  { value: "cotizacion", label: "Cotización" },
  { value: "pago", label: "Pago" },
  { value: "voucher", label: "Voucher" },
  { value: "asistencia", label: "Asistencia médica" },
  { value: "alianzas", label: "Alianzas" },
];

export default function Contactanos() {
  const [sent, setSent] = useState(false);
  const [reason, setReason] = useState(null);
  const [reasonError, setReasonError] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!reason) {
      setReasonError(true);
      return;
    }
    setSent(true);
    setReason(null);
    setReasonError(false);
    event.currentTarget.reset();
  };

  return (
    <div className="about-page public-page">
      <Navbar />

      <main className="about-section">
        <div className="about-container">
          <section className="public-hero public-hero--contact">
            <span className="public-kicker"><FaHeadset /> Contáctanos</span>
            <h1>Estamos listos para ayudarte a viajar más tranquilo</h1>
            <p>
              Nuestro equipo puede orientarte con cotizaciones, pagos, reenvío
              de voucher, validación de asistencia y dudas sobre coberturas.
            </p>
          </section>

          <section className="public-grid public-grid--contact">
            <div className="public-card public-formCard">
              <h2>Escríbenos</h2>
              <p>
                Déjanos tus datos y un asesor de Tu Marca te contactará.
              </p>

              {sent ? (
                <div className="public-success" role="status">
                  Recibimos tu solicitud. Un asesor revisará el caso y te
                  contactará por los canales suministrados.
                </div>
              ) : null}

              <form className="public-form" onSubmit={handleSubmit}>
                <label>
                  Nombre
                  <input type="text" name="name" placeholder="Tu nombre" required />
                </label>
                <label>
                  Correo
                  <input type="email" name="email" placeholder="correo@ejemplo.com" required />
                </label>
                <label className={reasonError ? "is-error" : ""}>
                  Motivo
                  <div className="public-selectWrap">
                    <ApiSelectInput
                      options={reasonOptions}
                      value={reason}
                      onChange={(value) => {
                        setReason(value);
                        setReasonError(false);
                      }}
                      placeholder="SELECCIONA EL MOTIVO"
                    />
                    <input type="hidden" name="reason" value={reason || ""} />
                  </div>
                  {reasonError ? (
                    <span className="public-fieldError">Selecciona el motivo de contacto.</span>
                  ) : null}
                </label>
                <label>
                  Mensaje
                  <textarea name="message" rows="5" placeholder="Cuéntanos cómo podemos ayudarte" required />
                </label>
                <button type="submit" className="vx-cta vx-cta--solid">
                  Enviar mensaje
                </button>
              </form>
            </div>

            <aside className="public-card public-contactAside">
              <h2>Canales de atención</h2>
              <div className="public-channelList">
                {channels.map((item) => (
                  <article className="public-channel" key={item.title}>
                    <span>{item.icon}</span>
                    <div>
                      <h3>{item.title}</h3>
                      <strong>{item.value}</strong>
                      <p>{item.text}</p>
                    </div>
                  </article>
                ))}
              </div>

              <div className="public-address">
                <FaLocationDot />
                <div>
                  <strong>Oficina principal</strong>
                  <p>Bogotá, Colombia. Atención comercial y soporte digital.</p>
                </div>
              </div>
            </aside>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}

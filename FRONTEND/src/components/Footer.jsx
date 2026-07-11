import React, { useState } from "react";
import "../styles/Footer.css";

import Logo from "../static/Home/brand-footer.webp";
import Insta from "../static/Home/Insta.png";
import Facebook from "../static/Home/Facebook.png";
import Telefono from "../static/Home/telefono.png";
import Whatsapp from "../static/Home/whatsapp.png";

// NUEVOS
import MailIcon from "../static/Home/Mail footer.png";
import FlechaIcon from "../static/Home/flecha.png";

export default function Footer() {
  const [email, setEmail] = useState("");

  const onSubmit = (e) => {
    e.preventDefault();
    if (email.trim()) setEmail("");
  };

  return (
    <footer className="cs-footer">
      <div className="cs-footer__wrap">
        {/* Logo (más a la izquierda como Figma) */}
        <div className="cs-footer__brand">
          <img className="cs-footer__logo" src={Logo} alt="Tu Marca" />
        </div>

        {/* Centro: Compañía + Atención */}
        <div className="cs-footer__middle">
          <div className="cs-footer__cols">
            <div className="cs-footer__col">
              <h4 className="cs-footer__title">Compañía</h4>
              <a className="cs-footer__link" href="/conocenos">Conócenos</a>
              <a className="cs-footer__link" href="/forma-parte">Forma parte</a>
              <a className="cs-footer__link" href="/contactanos">Contáctanos</a>
              <a className="cs-footer__link" href="/asistencia-medica">Asistencia Médica</a>
            </div>

            <div className="cs-footer__col">
              <h4 className="cs-footer__title">Atención al Cliente</h4>

              <div className="cs-footer__info">
                <div className="cs-footer__contactRow">
                  <img className="cs-footer__icon" src={Telefono} alt="Teléfono" />
                  <span>+57 300 000 0000</span>
                </div>

                <div className="cs-footer__contactRow">
                  <img className="cs-footer__icon" src={Whatsapp} alt="WhatsApp" />
                  <span>+57 300 000 0000</span>
                </div>

                <div className="cs-footer__infoRow cs-footer__muted">
                  <span>Lunes a viernes</span>
                  <span>8:00 am - 4:00 pm</span>
                </div>

                <div className="cs-footer__infoRow cs-footer__muted">
                  <span>Sábados, domingos y feriados</span>
                </div>

                <div className="cs-footer__infoRow cs-footer__muted">
                  <span>9:00 am - 3:00 pm</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Derecha: Newsletter + Social */}
        <div className="cs-footer__right">
          <h4 className="cs-footer__title cs-footer__title--small">
            ¿Quieres obtener más ofertas exclusivas?
          </h4>

          {/* Input estilo figma con icono mail + flecha imagen */}
          <form className="cs-footer__newsletter" onSubmit={onSubmit}>
            <img className="cs-footer__mailIcon" src={MailIcon} alt="Mail" />
            <input
              className="cs-footer__input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="INGRESA TU MAIL"
              aria-label="Ingresa tu correo"
            />
            <button className="cs-footer__send" type="submit" aria-label="Enviar">
              <img className="cs-footer__sendIcon" src={FlechaIcon} alt="Enviar" />
            </button>
          </form>

          <div className="cs-footer__social">
            <span className="cs-footer__socialText">SÍGUENOS:</span>

            <a className="cs-footer__socialBtn" href="https://instagram.com" target="_blank" rel="noreferrer">
              <img src={Insta} alt="Instagram" />
            </a>

            <a className="cs-footer__socialBtn" href="https://facebook.com" target="_blank" rel="noreferrer">
              <img src={Facebook} alt="Facebook" />
            </a>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="cs-footer__bottom">
        <div className="cs-footer__bottomWrap">
          <span className="cs-footer__bottomLeft">
            Tu Marca 2024. Todos los derechos
          </span>

          <a className="cs-footer__bottomCenter" href="/politicas-privacidad">
            Políticas de Privacidad
          </a>

          <a className="cs-footer__bottomRight" href="/terminos-condiciones">
            Términos y Condiciones
          </a>
        </div>
      </div>
    </footer>
  );
}

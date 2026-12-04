import React, { useState } from "react";
import "../styles/Footer.css";
import { useSiteConfig } from "../siteConfig.jsx";

export default function Footer() {
  const { config, assetUrl } = useSiteConfig();
  const brandName = config.brand?.name || "Tu Marca";
  const shortName = config.brand?.shortName || "TM";
  const footerLogo = assetUrl(config.assets?.footerLogo || config.brand?.footerLogoUrl || config.assets?.navLogo || config.brand?.logoUrl);
  const contact = config.contact;
  const [email, setEmail] = useState("");

  const onSubmit = (e) => {
    e.preventDefault();
    if (email.trim()) setEmail("");
  };

  return (
    <footer className="cs-footer">
      <div className="cs-footer__wrap">
        <div className="cs-footer__brand">
          {footerLogo ? <img className="cs-footer__logo" src={footerLogo} alt={brandName} /> : <span className="footer-wordmark" aria-label={brandName}><span className="footer-wordmark__mark">{shortName}</span><span className="footer-wordmark__text">{brandName}</span></span>}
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
                  <span className="cs-footer__iconText" aria-hidden="true">TEL</span>
                  <span>{contact.phone}</span>
                </div>

                <div className="cs-footer__contactRow">
                  <span className="cs-footer__iconText" aria-hidden="true">WA</span>
                  <span>{contact.whatsapp}</span>
                </div>

                <div className="cs-footer__infoRow cs-footer__muted">
                  <span>{contact.weekdays}</span>
                  <span>{contact.weekdayHours}</span>
                </div>

                <div className="cs-footer__infoRow cs-footer__muted">
                  <span>{contact.weekends}</span>
                </div>

                <div className="cs-footer__infoRow cs-footer__muted">
                  <span>{contact.weekendHours}</span>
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
            <span className="cs-footer__mailIconText" aria-hidden="true">@</span>
            <input
              className="cs-footer__input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="INGRESA TU MAIL"
              aria-label="Ingresa tu correo"
            />
            <button className="cs-footer__send" type="submit" aria-label="Enviar">
              <span className="cs-footer__sendIconText" aria-hidden="true">→</span>
            </button>
          </form>

          <div className="cs-footer__social">
            <span className="cs-footer__socialText">SÍGUENOS:</span>

            <a className="cs-footer__socialBtn" href={contact.instagram || undefined} target="_blank" rel="noreferrer">
              <span aria-hidden="true">IG</span>
            </a>

            <a className="cs-footer__socialBtn" href={contact.facebook || undefined} target="_blank" rel="noreferrer">
              <span aria-hidden="true">FB</span>
            </a>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="cs-footer__bottom">
        <div className="cs-footer__bottomWrap">
          <span className="cs-footer__bottomLeft">
            {brandName} {new Date().getFullYear()}. Todos los derechos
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

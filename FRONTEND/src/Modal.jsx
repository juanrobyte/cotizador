import React from "react";
import "./Modal.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEnvelope } from "@fortawesome/free-solid-svg-icons";

// 🔹 Imports de imágenes (antes eran require)
import csColor from "./static/brand-mark-color.png";
import alertIcon from "./static/alert.png";
import closeIcon from "./static/icon-x.png";
import backArrow from "./static/backArrow.png";

const Modal = ({
  children,
  isOpen,
  closeModal,
  header,
  headerText,
  turnAround,
  setTurnAround,
  isMobile,
  navBar,
}) => {
  const handleModalContainerClick = (e) => e.stopPropagation();

  return (
    <article
      className={`modal ${isOpen && "is-open"} ${isMobile && "isMobile"}`}
      onClick={closeModal}
    >
      <div className="modal-container" onClick={handleModalContainerClick}>
        <div className="boton-container">
          {header !== undefined && (
            <>
              {"plan" in header && (
                <>
                  <div className="planes-card2">
                    <img
                      draggable={false}
                      src={csColor}
                      className="img-card-planes2"
                      alt="Tu Marca"
                    />
                    <div className="apart">
                      <p className="namePlan">{header.plan.nombre}</p>
                      <span className="pricePlan">
                        USD {header.tarifa.tarifaventa}
                      </span>
                      <p className="subtext">
                        Vendido por ultima vez hace 3 horas
                      </p>
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {headerText !== undefined && (
            <div className="headerText">
              <img
                src={alertIcon}
                style={{ width: 35, height: 35 }}
                alt="alerta"
              />
              <span className="headlineText">{headerText}</span>
            </div>
          )}

          <a className="modal-close" onClick={closeModal}>
            <img src={closeIcon} alt="close-modal" />
          </a>
        </div>

        <div className="comparationContainer">
          {children}

          {navBar !== undefined && (
            <div className="cotizacion-form">
              <div className="footerBanner">
                <h2>¡Recibe esta cotización en tu email!</h2>
              </div>
              <form>
                <div className="email-input">
                  <FontAwesomeIcon icon={faEnvelope} className="email-icon" />
                  <input type="email" placeholder="email@email.com" />
                </div>
                <div className="Enviar">
                  <img
                    src={backArrow}
                    className="backArrow"
                    alt="enviar cotización"
                  />
                  <span>Enviar ahora</span>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};

export default Modal;

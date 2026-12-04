import React, { useEffect, useMemo, useRef, useState } from "react";
import "../styles/Navbar.css";
import { useSiteConfig } from "../siteConfig.jsx";

const Navbar = ({
  // Soporta modo controlado (si ya lo manejas desde arriba)
  menuVisible,
  setMenuVisible,
  notSticky = false,
}) => {
  const { config, assetUrl } = useSiteConfig();
  const brandName = config.brand?.name || "Tu Marca";
  const shortName = config.brand?.shortName || "TM";
  const navLogo = assetUrl(config.assets?.navLogo || config.brand?.logoUrl);
  const [internalOpen, setInternalOpen] = useState(false);

  const isControlled =
    typeof menuVisible === "boolean" && typeof setMenuVisible === "function";
  const open = isControlled ? menuVisible : internalOpen;

  const setOpen = useMemo(() => {
    if (isControlled) return setMenuVisible;
    return setInternalOpen;
  }, [isControlled, setMenuVisible]);

  const dropdownRef = useRef(null);
  const burgerRef = useRef(null);

  // Cerrar al hacer click fuera (solo en desktop dropdown, no cuando es fullscreen)
  useEffect(() => {
    const onDown = (e) => {
      if (!open) return;

      const isMobile = window.matchMedia("(max-width: 720px)").matches;
      if (isMobile) return; // en fullscreen no cerramos por click fuera

      const dd = dropdownRef.current;
      const bg = burgerRef.current;

      const clickedInside =
        (dd && dd.contains(e.target)) || (bg && bg.contains(e.target));

      if (!clickedInside) setOpen(false);
    };

    window.addEventListener("mousedown", onDown);
    window.addEventListener("touchstart", onDown, { passive: true });
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("touchstart", onDown);
    };
  }, [open, setOpen]);

  // Cerrar con ESC
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);

  // Bloquear scroll del body cuando el menú full-screen está abierto en móvil
  useEffect(() => {
    if (!open) {
      document.body.style.overflow = "";
      return;
    }
    const isMobile = window.matchMedia("(max-width: 720px)").matches;
    if (isMobile) document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const closeMenu = () => setOpen(false);

  return (
    <header
      className={`cs-navbar ${notSticky ? "cs-navbar--notSticky" : ""} ${
        open ? "cs-navbar--menuOpen" : ""
      }`}
    >
      <div className="cs-navbar__inner">
        <a className="cs-navbar__brand" href="/" aria-label="Inicio">
          {navLogo ? <img className="cs-navbar__logo" src={navLogo} alt={brandName} /> : <span className="brand-wordmark" aria-label={brandName}><span className="brand-wordmark__mark">{shortName}</span><span className="brand-wordmark__text">{brandName}</span></span>}
        </a>

        {/* Acciones */}
        <nav className="cs-navbar__actions" aria-label="Navegación principal">
          {/* Desktop pills */}
          <a className="cs-pill cs-pill--blue" href="/contactanos">
            CONTÁCTANOS
          </a>
          <a className="cs-pill cs-pill--blue" href="/blog">
            BLOG
          </a>

          <div className="cs-menu" ref={burgerRef}>
            <button
              type="button"
              className="cs-pill cs-pill--burger"
              aria-label={open ? "Cerrar menú" : "Abrir menú"}
              aria-haspopup="menu"
              aria-expanded={open ? "true" : "false"}
              onClick={() => setOpen(!open)}
            >
              <span className="cs-burger" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            </button>

            <div
              ref={dropdownRef}
              className={`cs-dropdown ${open ? "cs-dropdown--open" : ""}`}
              role="menu"
              aria-hidden={open ? "false" : "true"}
            >
              {/* ✅ Top row del menú: Logo (home) + botón X */}
              <div className="cs-dd__top">
                <a
                  role="menuitem"
                  href="/"
                  className="cs-dd__home"
                  onClick={closeMenu}
                  aria-label="Ir al inicio"
                >
                  {navLogo ? <img src={navLogo} alt={brandName} className="cs-dd__homeLogo" draggable={false} /> : <span className="brand-wordmark brand-wordmark--mini" aria-label={brandName}><span className="brand-wordmark__mark">{shortName}</span><span className="brand-wordmark__text">{brandName}</span></span>}
                </a>

                <button
                  type="button"
                  className="cs-dd__close"
                  aria-label="Cerrar menú"
                  onClick={closeMenu}
                >
                  <span aria-hidden="true">×</span>
                </button>
              </div>

              <div className="cs-dd__items">
                <a
                  role="menuitem"
                  href="/conocenos"
                  className="cs-dd__item"
                  onClick={closeMenu}
                >
                  CONÓCENOS
                </a>

                <a
                  role="menuitem"
                  href="/forma-parte"
                  className="cs-dd__item"
                  onClick={closeMenu}
                >
                  FORMA PARTE
                </a>

                <a
                  role="menuitem"
                  href="/asistencia-medica"
                  className="cs-dd__item"
                  onClick={closeMenu}
                >
                  ASISTENCIA MÉDICA
                </a>

                <a
                  role="menuitem"
                  href="/validar-voucher"
                  className="cs-dd__item"
                  onClick={closeMenu}
                >
                  VALIDAR VOUCHER
                </a>

                <a
                  role="menuitem"
                  href="/blog"
                  className="cs-dd__item cs-dd__item--mobileOnly"
                  onClick={closeMenu}
                >
                  BLOG
                </a>

                <a
                  role="menuitem"
                  href="/contactanos"
                  className="cs-dd__item cs-dd__item--mobileOnly"
                  onClick={closeMenu}
                >
                  CONTÁCTANOS
                </a>
              </div>
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
};

export default Navbar;

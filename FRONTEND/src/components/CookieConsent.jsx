import React, { useEffect, useState } from "react";
import { getCookieConsent, saveCookieConsent } from "../services/tracking";
import "../styles/CookieConsent.css";

export default function CookieConsent() {
  const [open, setOpen] = useState(false);
  const [config, setConfig] = useState(false);
  const [prefs, setPrefs] = useState({ preferences: true, analytics: true, marketing: false });

  useEffect(() => {
    if (!getCookieConsent()) setOpen(true);
  }, []);

  if (!open) return null;

  const accept = async (value) => {
    await saveCookieConsent(value);
    setOpen(false);
  };

  return (
    <div className="cookie-consent" role="dialog" aria-live="polite" aria-label="Preferencias de cookies">
      <div className="cookie-consent__text">
        <strong>Tu experiencia en Tu Marca</strong>
        <p>
          Usamos cookies necesarias para operar la cotización y cookies opcionales para mejorar la experiencia y medir el uso del sitio.
        </p>
        {config ? (
          <div className="cookie-consent__checks">
            <label><input type="checkbox" checked readOnly /> Necesarias</label>
            <label><input type="checkbox" checked={prefs.preferences} onChange={(e) => setPrefs((p) => ({ ...p, preferences: e.target.checked }))} /> Preferencias</label>
            <label><input type="checkbox" checked={prefs.analytics} onChange={(e) => setPrefs((p) => ({ ...p, analytics: e.target.checked }))} /> Analíticas</label>
            <label><input type="checkbox" checked={prefs.marketing} onChange={(e) => setPrefs((p) => ({ ...p, marketing: e.target.checked }))} /> Marketing</label>
          </div>
        ) : null}
      </div>
      <div className="cookie-consent__actions">
        {config ? (
          <button type="button" onClick={() => accept(prefs)}>Guardar</button>
        ) : (
          <button type="button" onClick={() => setConfig(true)}>Configurar</button>
        )}
        <button type="button" onClick={() => accept({ preferences: false, analytics: false, marketing: false })}>Rechazar opcionales</button>
        <button type="button" className="is-primary" onClick={() => accept({ preferences: true, analytics: true, marketing: true })}>Aceptar todas</button>
      </div>
    </div>
  );
}

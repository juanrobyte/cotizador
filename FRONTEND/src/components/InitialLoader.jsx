import React, { useEffect, useState } from "react";
import logo from "../static/brand-logo.webp";

export default function InitialLoader() {
  const [visible, setVisible] = useState(true);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const startedAt = Date.now();
    let exitTimer;
    let removeTimer;

    const finish = () => {
      const elapsed = Date.now() - startedAt;
      const delay = Math.max(0, 1300 - elapsed);

      exitTimer = window.setTimeout(() => {
        setLeaving(true);
        removeTimer = window.setTimeout(() => setVisible(false), 520);
      }, delay);
    };

    if (document.readyState === "complete") {
      finish();
    } else {
      window.addEventListener("load", finish, { once: true });
    }

    return () => {
      window.removeEventListener("load", finish);
      window.clearTimeout(exitTimer);
      window.clearTimeout(removeTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div className={`initial-loader ${leaving ? "is-leaving" : ""}`} role="status" aria-label="Cargando Tu Marca">
      <div className="initial-loader__mark">
        <img src={logo} alt="Tu Marca" />
      </div>
    </div>
  );
}

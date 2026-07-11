import React, { useEffect, useMemo, useRef, useState } from "react";
import countries from "i18n-iso-countries";
import es from "i18n-iso-countries/langs/es.json";
import { getCountries, getCountryCallingCode } from "libphonenumber-js/min";

countries.registerLocale(es);

function flagEmoji(cca2) {
  // "US" -> 🇺🇸
  if (!cca2 || cca2.length !== 2) return "🏳️";
  const codePoints = cca2
    .toUpperCase()
    .split("")
    .map((c) => 127397 + c.charCodeAt());
  return String.fromCodePoint(...codePoints);
}

function flagImg(cca2, size = 20) {
  // FlagCDN usa ISO2 en minúsculas: us, ve, pr...
  const code = (cca2 || "").toLowerCase();
  if (!code || code.length !== 2) return null;

  // w20 para 1x, w40 para pantallas retina
  return {
    src: `https://flagcdn.com/w${size}/${code}.png`,
    srcSet: `https://flagcdn.com/w${size * 2}/${code}.png 2x`,
  };
}

function digitsOnly(s) {
  return (s || "").replace(/[^\d]/g, "");
}

export default function PhoneInput({
  value = "", // E.164 o digits, tú decides; yo guardo E.164
  onChange,
  country = "", // "US", "VE", etc (controlado opcional)
  onCountryChange,
  placeholder = "CELULAR",
  defaultCountry = "US",
  geoLookup = true,
  geoEndpoint = "https://ipapi.co/json/",
  maxNationalDigits = 15,
  liftParentSelector = "",
  liftClassName = "",
}) {
  const wrapRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const [internalCountry, setInternalCountry] = useState(defaultCountry);
  const activeCountry = country || internalCountry;

  // national number en UI (sin +código)
  const [national, setNational] = useState(() => {
    // si viene E.164 tipo +1xxxx, intentamos dejarlo como digits para el input
    return digitsOnly(value);
  });

  // 🔥 Opcional: levantar el contenedor (card) para que el popover no quede recortado por overflow
  useEffect(() => {
    if (!liftParentSelector || !liftClassName) return;

    const wrap = wrapRef.current;
    if (!wrap) return;

    const parent = wrap.closest(liftParentSelector);
    if (!parent) return;

    if (open) parent.classList.add(liftClassName);
    else parent.classList.remove(liftClassName);

    return () => parent.classList.remove(liftClassName);
  }, [open, liftParentSelector, liftClassName]);

  // Detect mobile
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 680px)");
    const onMq = () => setIsMobile(!!mq.matches);
    onMq();
    if (mq.addEventListener) mq.addEventListener("change", onMq);
    else mq.addListener(onMq);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", onMq);
      else mq.removeListener(onMq);
    };
  }, []);

  // Close outside + ESC
  useEffect(() => {
    if (!open) return;

    const onDown = (e) => {
      const w = wrapRef.current;
      if (!w) return;
      if (!w.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Geo-lookup por IP para elegir país
  useEffect(() => {
    if (!geoLookup) return;

    let cancelled = false;

    (async () => {
      try {
        const res = await fetch(geoEndpoint, { method: "GET" });
        const data = await res.json();

        // ipapi: country_code; otros: country / countryCode
        const cc = (
          data?.country_code ||
          data?.country ||
          data?.countryCode ||
          ""
        )
          .toString()
          .toUpperCase();

        if (!cancelled && cc && cc.length === 2) {
          setInternalCountry(cc);
          onCountryChange?.(cc);
        }
      } catch {
        // silencioso: si falla, se queda defaultCountry
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geoLookup, geoEndpoint]);

  const allCountries = useMemo(() => {
    // getCountries() -> ["US","VE",...]
    const list = getCountries()
      .map((cca2) => {
        const name = countries.getName(cca2, "es") || cca2;
        let dial = "";
        try {
          dial = getCountryCallingCode(cca2);
        } catch {
          dial = "";
        }
        return { cca2, name, dial };
      })
      .filter((x) => x.dial) // nos quedamos solo con países que tengan calling code
      .sort((a, b) => a.name.localeCompare(b.name, "es"));
    return list;
  }, []);

  const activeDial = useMemo(() => {
    try {
      return getCountryCallingCode(activeCountry);
    } catch {
      return "";
    }
  }, [activeCountry]);

  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allCountries;

    return allCountries.filter((c) => {
      const n = c.name.toLowerCase();
      const code = c.cca2.toLowerCase();
      const dial = c.dial;
      return n.includes(q) || code.includes(q) || `+${dial}`.includes(q);
    });
  }, [allCountries, query]);

  const setCountrySafe = (cca2) => {
    setInternalCountry(cca2);
    onCountryChange?.(cca2);
    setOpen(false);

    // Re-emite value en E.164 con el nuevo país
    const nat = digitsOnly(national).slice(0, maxNationalDigits);
    const e164 = nat ? `+${getCountryCallingCode(cca2)}${nat}` : "";
    onChange?.(e164);
  };

  const onNationalChange = (e) => {
    const nat = digitsOnly(e.target.value).slice(0, maxNationalDigits);
    setNational(nat);

    if (!activeDial) {
      onChange?.(nat ? `+${nat}` : "");
      return;
    }

    const e164 = nat ? `+${activeDial}${nat}` : "";
    onChange?.(e164);
  };

  const clear = () => {
    setNational("");
    onChange?.("");
  };

  const ok = () => {
    // aquí el input ya está emitido en onChange
    // si quieres exigir mínimo de dígitos, aquí lo validas
    setOpen(false);
  };

  const cancel = () => setOpen(false);

  const selectedLabel = useMemo(() => {
    const name = countries.getName(activeCountry, "es") || activeCountry;
    return `${flagEmoji(activeCountry)} +${activeDial} · ${name}`;
  }, [activeCountry, activeDial]);

  const CountryPanel = (
    <div className={`phn-panel ${isMobile ? "is-mobile" : ""}`}>
      <div className="phn-head">
        <div className="phn-title">Selecciona tu país</div>
        <input
          className="phn-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar país, +código o ISO (ej: Venezuela, +58, VE)"
        />
      </div>

      <div className="phn-list">
        {filtered.map((c) => (
          <button
            key={c.cca2}
            type="button"
            className={`phn-item ${c.cca2 === activeCountry ? "is-active" : ""}`}
            onClick={() => setCountrySafe(c.cca2)}
          >
            <span className="phn-flag">
              {flagImg(c.cca2, 20) ? (
                <img
                  className="phn-flagImg"
                  alt={c.cca2}
                  loading="lazy"
                  {...flagImg(c.cca2, 20)}
                />
              ) : (
                <span className="phn-flagFallback">{flagEmoji(c.cca2)}</span>
              )}
            </span>
            <span className="phn-name">{c.name}</span>
            <span className="phn-dial">+{c.dial}</span>
          </button>
        ))}
      </div>

      <div className="phn-footer">
        <button
          type="button"
          className="phn-ghost"
          onClick={() => setQuery("")}
        >
          Limpiar búsqueda
        </button>
        <div className="phn-actions">
          <button type="button" className="phn-ghost" onClick={cancel}>
            Cancelar
          </button>
          <button type="button" className="phn-ok" onClick={ok}>
            OK
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="phn-wrap" ref={wrapRef}>
      <div className="phn-inputRow">
        <button
          type="button"
          className="phn-countryBtn"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="dialog"
          aria-expanded={open}
          title="Cambiar país"
        >
          <span className="phn-countryMini">
            {flagImg(activeCountry, 20) ? (
              <img
                className="phn-flagImg"
                alt={activeCountry}
                loading="lazy"
                {...flagImg(activeCountry, 20)}
              />
            ) : (
              <span className="phn-flagFallback">
                {flagEmoji(activeCountry)}
              </span>
            )}
            <span className="phn-dialMini">+{activeDial}</span>
          </span>
        </button>

        <span className="phn-divider" aria-hidden="true" />

        <input
          className="phn-number"
          placeholder={placeholder}
          inputMode="tel"
          value={national}
          onChange={onNationalChange}
          autoComplete="tel"
        />

        {!!national && (
          <button
            type="button"
            className="phn-clear"
            onClick={clear}
            title="Limpiar"
            aria-label="Limpiar"
          >
            ✕
          </button>
        )}
      </div>

      {open && !isMobile && <div className="phn-popover">{CountryPanel}</div>}

      {open && isMobile && (
        <div className="phn-overlay" role="dialog" aria-modal="true">
          <div className="phn-sheet">{CountryPanel}</div>
        </div>
      )}
    </div>
  );
}

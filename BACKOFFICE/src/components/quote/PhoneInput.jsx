import React, { useEffect, useMemo, useRef, useState } from "react";
import countries from "i18n-iso-countries";
import es from "i18n-iso-countries/langs/es.json";
import { getCountries, getCountryCallingCode } from "libphonenumber-js/min";

countries.registerLocale(es);

function flagEmoji(cca2) {
  if (!cca2 || cca2.length !== 2) return "🏳️";
  return String.fromCodePoint(...cca2.toUpperCase().split("").map((c) => 127397 + c.charCodeAt()));
}
function flagImg(cca2, size = 20) {
  const code = (cca2 || "").toLowerCase();
  if (!code || code.length !== 2) return null;
  return { src: `https://flagcdn.com/w${size}/${code}.png`, srcSet: `https://flagcdn.com/w${size * 2}/${code}.png 2x` };
}
function digitsOnly(s) { return (s || "").replace(/[^\d]/g, ""); }

export default function PhoneInput({ value = "", onChange, country = "", onCountryChange, placeholder = "CELULAR", defaultCountry = "US", geoLookup = true, geoEndpoint = "https://ipapi.co/json/", maxNationalDigits = 15 }) {
  const wrapRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [internalCountry, setInternalCountry] = useState(defaultCountry);
  const activeCountry = country || internalCountry;
  const [national, setNational] = useState(() => digitsOnly(value));
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 680px)");
    const onMq = () => setIsMobile(!!mq.matches);
    onMq(); mq.addEventListener?.("change", onMq) || mq.addListener(onMq);
    return () => mq.removeEventListener?.("change", onMq) || mq.removeListener(onMq);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown); document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);
  useEffect(() => {
    if (!geoLookup) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(geoEndpoint);
        const data = await res.json();
        const cc = (data?.country_code || data?.country || data?.countryCode || "").toString().toUpperCase();
        if (!cancelled && cc.length === 2) { setInternalCountry(cc); onCountryChange?.(cc); }
      } catch {}
    })();
    return () => { cancelled = true; };
  }, [geoLookup, geoEndpoint]);

  const allCountries = useMemo(() => getCountries().map((cca2) => {
    const name = countries.getName(cca2, "es") || cca2;
    let dial = "";
    try { dial = getCountryCallingCode(cca2); } catch {}
    return { cca2, name, dial };
  }).filter((x) => x.dial).sort((a, b) => a.name.localeCompare(b.name, "es")), []);
  const activeDial = useMemo(() => { try { return getCountryCallingCode(activeCountry); } catch { return ""; } }, [activeCountry]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? allCountries.filter((c) => c.name.toLowerCase().includes(q) || c.cca2.toLowerCase().includes(q) || `+${c.dial}`.includes(q)) : allCountries;
  }, [allCountries, query]);

  function emit(cca2, nat) {
    const clean = digitsOnly(nat).slice(0, maxNationalDigits);
    let dial = activeDial;
    try { dial = getCountryCallingCode(cca2); } catch {}
    onChange?.(clean ? `+${dial}${clean}` : "");
  }
  function setCountrySafe(cca2) { setInternalCountry(cca2); onCountryChange?.(cca2); setOpen(false); emit(cca2, national); }
  function onNationalChange(e) { const nat = digitsOnly(e.target.value).slice(0, maxNationalDigits); setNational(nat); emit(activeCountry, nat); }
  function clear() { setNational(""); onChange?.(""); }

  const CountryPanel = <div className={`phn-panel ${isMobile ? "is-mobile" : ""}`}><div className="phn-head"><div className="phn-title">Selecciona tu país</div><input className="phn-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar país, +código o ISO" /></div><div className="phn-list">{filtered.map((c) => <button key={c.cca2} type="button" className={`phn-item ${c.cca2 === activeCountry ? "is-active" : ""}`} onClick={() => setCountrySafe(c.cca2)}><span className="phn-flag">{flagImg(c.cca2, 20) ? <img className="phn-flagImg" alt={c.cca2} loading="lazy" {...flagImg(c.cca2, 20)} /> : <span>{flagEmoji(c.cca2)}</span>}</span><span className="phn-name">{c.name}</span><span className="phn-dial">+{c.dial}</span></button>)}</div><div className="phn-footer"><button type="button" className="phn-ghost" onClick={() => setQuery("")}>Limpiar búsqueda</button><div className="phn-actions"><button type="button" className="phn-ghost" onClick={() => setOpen(false)}>Cancelar</button><button type="button" className="phn-ok" onClick={() => setOpen(false)}>OK</button></div></div></div>;
  return <div className="phn-wrap" ref={wrapRef}><div className="phn-inputRow"><button type="button" className="phn-countryBtn" onClick={() => setOpen((v) => !v)} title="Cambiar país"><span className="phn-countryMini">{flagImg(activeCountry, 20) ? <img className="phn-flagImg" alt={activeCountry} loading="lazy" {...flagImg(activeCountry, 20)} /> : <span>{flagEmoji(activeCountry)}</span>}<span className="phn-dialMini">+{activeDial}</span></span></button><span className="phn-divider" /><input className="phn-number" placeholder={placeholder} inputMode="tel" value={national} onChange={onNationalChange} autoComplete="tel" />{!!national && <button type="button" className="phn-clear" onClick={clear}>×</button>}</div>{open && !isMobile ? <div className="phn-popover">{CountryPanel}</div> : null}{open && isMobile ? <div className="phn-overlay" role="dialog" aria-modal="true"><div className="phn-sheet">{CountryPanel}</div></div> : null}</div>;
}

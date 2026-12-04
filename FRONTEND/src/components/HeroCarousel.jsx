import React, { useEffect, useMemo, useRef, useState } from "react";
import "../styles/HeroCarousel.css";
import { useSiteConfig } from "../siteConfig.jsx";

export default function HeroCarousel({
  slides = [],
  slidesMobile = [],
  intervalMs = 5000,
  className = "",
  mobileBp = 900,
}) {
  const [index, setIndex] = useState(0);

  // Detectar mobile
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const apply = () => setIsMobile(window.innerWidth <= mobileBp);
    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, [mobileBp]);

  // Slides activos según viewport
  const activeSlides = isMobile && slidesMobile?.length ? slidesMobile : slides;
  const len = activeSlides.length;

  // Ajustar index si cambia el set de slides (desktop <-> mobile)
  useEffect(() => {
    if (!len) return;
    setIndex((i) => Math.min(i, len - 1));
  }, [len]);

  // Pausas
  const [hovered, setHovered] = useState(false);
  const [userInteracting, setUserInteracting] = useState(false);

  // Animación simple entre slides
  const [dir, setDir] = useState(null); // "next" | "prev" | null
  const [pending, setPending] = useState(null);
  const resumeTimerRef = useRef(null);

  const safeIndex = (i) => (len ? (i + len) % len : 0);

  const goTo = (target, direction, source = "user") => {
    if (!len) return;
    if (target === index) return;
    if (dir) return; // ya animando

    setDir(direction);
    setPending(target);

    if (source === "user") {
      setUserInteracting(true);
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = setTimeout(() => {
        setUserInteracting(false);
      }, 1200);
    }
  };

  const goNext = (source = "auto") => {
    const target = safeIndex(index + 1);
    goTo(target, "next", source);
  };

  const goPrev = (source = "user") => {
    const target = safeIndex(index - 1);
    goTo(target, "prev", source);
  };

  const isPaused = !len || hovered || userInteracting || dir !== null;

  // Autoplay (solo si no está pausado)
  useEffect(() => {
    if (isPaused) return;
    const id = setInterval(() => goNext("auto"), intervalMs);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPaused, intervalMs, index, len]);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, []);

  const current = activeSlides[index];

  const incoming = useMemo(() => {
    if (!dir || pending === null) return null;
    return activeSlides[pending];
  }, [dir, pending, activeSlides]);

  const onAnimEnd = () => {
    if (pending === null) return;
    setIndex(pending);
    setPending(null);
    setDir(null);
  };

  if (!len) return null;

  return (
    <section
      className={`hc ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label="Carousel de banners"
    >
      <div className="hc-main">
        {/* Slide actual */}
        <div
          className={`hc-slide hc-slide--current ${
            dir ? `hc-${dir}--out` : ""
          }`}
        >
          {current?.src ? (
            <><img className="hc-img" src={current.src} alt={current?.alt || ""} draggable={false} />{(current.title || current.body || current.cta) && <div className="hc-overlay"><HeroSlideContent slide={current} /></div>}</>
          ) : (
            <HeroSlideContent slide={current} />
          )}
        </div>

        {/* Slide entrante durante animación */}
        {dir && incoming && (
          <div
            className={`hc-slide hc-slide--incoming hc-${dir}--in`}
            onAnimationEnd={onAnimEnd}
          >
            {incoming?.src ? (
              <><img className="hc-img" src={incoming.src} alt={incoming?.alt || ""} draggable={false} />{(incoming.title || incoming.body || incoming.cta) && <div className="hc-overlay"><HeroSlideContent slide={incoming} /></div>}</>
            ) : (
              <HeroSlideContent slide={incoming} />
            )}
          </div>
        )}

        {/* Stepper (dots + línea punteada) */}
        <div
          className="hc-stepper"
          onMouseEnter={() => setUserInteracting(true)}
          onMouseLeave={() => setUserInteracting(false)}
        >
          <button
            type="button"
            className="hc-dot hc-dot--active"
            aria-label="Banner anterior"
            onClick={() => goPrev("user")}
          >
            <span className="hc-dot__inner" />
          </button>

          <span className="hc-stepper__line" aria-hidden="true" />

          <button
            type="button"
            className="hc-dot"
            aria-label="Siguiente banner"
            onClick={() => goNext("user")}
          >
            <span className="hc-dot__inner" />
          </button>
        </div>
      </div>
    </section>
  );
}

function HeroSlideContent({ slide }) {
  const { config } = useSiteConfig();
  return (
    <div className="hc-content">
      <div className="hc-copy">
        <span className="hc-eyebrow">{slide?.eyebrow || config.brand.name}</span>
        <h1>{slide?.title}</h1>
        <p>{slide?.body}</p>
        <a className="hc-cta" href="#cotizar">{slide?.cta || "Cotizar ahora"}</a>
      </div>
      <div className="hc-brandCard" aria-hidden="true">
        <span>{config.brand.shortName}</span>
        <strong>{config.brand.name}</strong>
        <small>White label</small>
      </div>
    </div>
  );
}

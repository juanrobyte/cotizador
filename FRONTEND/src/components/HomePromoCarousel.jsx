import { useSiteConfig } from "../siteConfig.jsx";
import { useEffect, useMemo, useRef, useState } from "react";

/**
 * HomePromoCarousel
 * - Desktop: 2 slides visibles
 * - Mobile: 1 slide visible (y usa slidesMobile si se pasan)
 * - Flechas laterales + dots
 * - Autoplay opcional
 * - Swipe en mobile (touch) para cambiar
 */
export default function HomePromoCarousel({
  slides = [],
  slidesMobile = [],
  autoPlayMs = 5000,
  pauseOnHover = true,
  mobileBp = 820,
}) {
  const { config } = useSiteConfig();
  const [page, setPage] = useState(0);
  const [perView, setPerView] = useState(2);
  const [isHover, setIsHover] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Swipe state
  const viewportRef = useRef(null);
  const draggingRef = useRef(false);
  const startXRef = useRef(0);
  const deltaXRef = useRef(0);

  const [dragPx, setDragPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  // Responsive: 2 en desktop, 1 en mobile
  useEffect(() => {
    const apply = () => {
      const w = window.innerWidth;
      const mobile = w < mobileBp;
      setIsMobile(mobile);
      setPerView(mobile ? 1 : 2);
    };
    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, [mobileBp]);

  // Slides activos según viewport (mobile usa slidesMobile si existen)
  const activeSlides = useMemo(() => {
    if (isMobile && slidesMobile?.length) return slidesMobile;
    return slides;
  }, [isMobile, slides, slidesMobile]);

  const totalPages = useMemo(() => {
    if (!activeSlides?.length) return 0;
    return Math.ceil(activeSlides.length / perView);
  }, [activeSlides, perView]);

  // Ajustar page si cambia perView o cantidad
  useEffect(() => {
    if (!totalPages) return;
    setPage((p) => Math.min(p, totalPages - 1));
  }, [totalPages]);

  const goPrev = () => {
    if (!totalPages) return;
    setPage((p) => (p - 1 + totalPages) % totalPages);
  };

  const goNext = () => {
    if (!totalPages) return;
    setPage((p) => (p + 1) % totalPages);
  };

  // Autoplay
  useEffect(() => {
    if (!autoPlayMs || autoPlayMs < 1000) return;
    if (!totalPages || totalPages <= 1) return;
    if (pauseOnHover && isHover) return;
    if (isDragging) return;

    const t = setInterval(goNext, autoPlayMs);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlayMs, totalPages, pauseOnHover, isHover, isDragging]);

  // ===== Swipe handlers =====
  const onTouchStart = (e) => {
    if (!isMobile) return;
    if (!viewportRef.current) return;

    draggingRef.current = true;
    setIsDragging(true);

    const x = e.touches?.[0]?.clientX ?? 0;
    startXRef.current = x;
    deltaXRef.current = 0;
    setDragPx(0);
  };

  const onTouchMove = (e) => {
    if (!isMobile) return;
    if (!draggingRef.current) return;

    const x = e.touches?.[0]?.clientX ?? 0;
    const dx = x - startXRef.current;
    deltaXRef.current = dx;

    // limitar un poco el arrastre para que no se vaya infinito
    const limited = Math.max(Math.min(dx, 120), -120);
    setDragPx(limited);
  };

  const endSwipe = () => {
    if (!isMobile) return;

    draggingRef.current = false;
    setIsDragging(false);

    const dx = deltaXRef.current;
    setDragPx(0);

    // Threshold (si arrastras más de 45px cambia)
    if (Math.abs(dx) > 45) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  const onTouchEnd = () => endSwipe();
  const onTouchCancel = () => endSwipe();

  if (!activeSlides?.length) return null;

  // transform base: -page*100% + drag (en px)
  const trackStyle = {
    transform: `translateX(calc(-${page * 100}% + ${dragPx}px))`,
    transition: isDragging ? "none" : undefined,
  };

  return (
    <section
      className="promoCarousel"
      onMouseEnter={() => setIsHover(true)}
      onMouseLeave={() => setIsHover(false)}
    >
      <button
        type="button"
        className="promoCarousel-arrow promoCarousel-arrowLeft"
        onClick={goPrev}
        aria-label="Anterior"
      >
        <svg viewBox="0 0 24 24" className="promoCarousel-arrowIcon" aria-hidden="true">
          <path
            d="M15 6l-6 6 6 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <div
        ref={viewportRef}
        className="promoCarousel-viewport"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchCancel}
      >
        <div className="promoCarousel-track" style={trackStyle}>
          {activeSlides.map((s, idx) => (
            <div
              key={idx}
              className="promoCarousel-slide"
              style={{ flexBasis: `${100 / perView}%` }}
            >
              <div className="promoCarousel-card">
                {s.src ? (
                  <img src={s.src} alt={s.alt || `Banner ${idx + 1}`} className="promoCarousel-img" draggable="false" />
                ) : null}
                {(s.title || s.body || s.cta || !s.src) && (
                  <div className="promoCarousel-copy">
                    <span>{s.kicker || config.brand.name}</span>
                    <strong>{s.title}</strong>
                    <p>{s.body}</p>
                    {s.cta && <a href="#cotizar">{s.cta}</a>}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        className="promoCarousel-arrow promoCarousel-arrowRight"
        onClick={goNext}
        aria-label="Siguiente"
      >
        <svg viewBox="0 0 24 24" className="promoCarousel-arrowIcon" aria-hidden="true">
          <path
            d="M9 6l6 6-6 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <div className="promoCarousel-dots" aria-label="Paginación">
        {Array.from({ length: totalPages }).map((_, i) => (
          <button
            key={i}
            type="button"
            className={`promoCarousel-dot ${i === page ? "is-active" : ""}`}
            onClick={() => setPage(i)}
            aria-label={`Ir a página ${i + 1}`}
          />
        ))}
      </div>
    </section>
  );
}

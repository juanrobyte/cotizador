import "./App.css";
import logo from "./static/icon.png";
import logo_iso from "./static/brand-mark-white.png";
import login from "./static/login3.svg";
import { useMemo, useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import "./terms.css";
import "./Planes.css";
import ReactDOM from "react-dom";

// Range slider (native) styled in Planes.css

import Modal from "./Modal";
import useModal from "./hooks/useModal";
import Navbar from "./components/Navbar";
import TriggerRendererProp from "./components/overlay";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import Rating from "./components/Rating";

import arrowRightie from "./static/arrow-rightie.png";
import arrowLeftie from "./static/arrow-leftie.png";
import editarBoton from "./static/Editar boton.png";
import botonEditarPlanes from "./static/botoneditarplanes.png";
import botonFiltrosPlanes from "./static/botonfiltrosplanes.png";
import csColor from "./static/brand-mark-color.png";
import star from "./static/star.png";
import plusIcon from "./static/Plus.png";
import alertIcon from "./static/Alert.png";

import DateRangeInput from "./components/DateRangeInput";
import TravellersInput from "./components/TravellersInput";
import ApiSelectInput, {
  mapPaisesToOptions,
} from "./components/ApiSelectInput";
import { getCheckoutState, persistCheckoutState, trackEvent, trackOnce, updateTrackingSession } from "./services/tracking";
import {
  FiEdit2,
  FiSliders,
  FiMapPin,
  FiCalendar,
  FiUsers,
  FiPlusCircle,
  FiXCircle,
  FiX,
  FiInfo,
  FiChevronDown,
} from "react-icons/fi";
import { FaStar, FaRegStar } from "react-icons/fa";
import { FaStarHalfStroke } from "react-icons/fa6";
import { FaPlaneDeparture, FaReceipt } from "react-icons/fa6";

const API = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");

const options = [
  { value: "highPrice", label: "Precio: mayor a menor" },
  { value: "lowPrice", label: "Precio: menor a mayor" },
];

function clamp(n, min, max) {
  const nn = Number.isFinite(Number(n)) ? Number(n) : 0;
  return Math.min(Math.max(nn, min), max);
}

function currencyUSD(value) {
  if (value === null || value === undefined || value === "") return "N/A";
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value);
  return n.toLocaleString("en-US", { maximumFractionDigits: 0 });
}
function formatMoney(value, moneda) {
  if (value === null || value === undefined || value === "") return "N/A";
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value);

  const sym = moneda?.simbolo || (moneda?.abrev === "USD" ? "$" : "");
  return `${sym}${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

// Asumimos que planes_tarifas viene en USD base (tasa USD = 1.00)
function convertFromUSD(usdValue, moneda) {
  const n = Number(usdValue);
  if (!Number.isFinite(n)) return usdValue;

  const tasa = Number(moneda?.tasa ?? 1);
  return n * tasa;
}

/** UI pieces (kept inside this file to keep integration simple) */
function Stepper() {
  return (
    <div className="planesStepper" aria-label="Progreso">
      <div className="step isDone">
        <span className="dot" />
        <span className="label">Cotización</span>
      </div>
      <span className="line" />
      <div className="step isActive">
        <span className="dot" />
        <span className="label">Planes</span>
      </div>
      <span className="line" />
      <div className="step">
        <span className="dot" />
        <span className="label">Viajeros</span>
      </div>
      <span className="line" />
      <div className="step">
        <span className="dot" />
        <span className="label">Pago</span>
      </div>
    </div>
  );
}

function QuotePill({
  origenLabel,
  destinosLabel,
  fechaStart,
  fechaEnd,
  onEdit,
  onFilters,
  isMobile,

  // edit mode
  isEditing,
  onCancelEdit,
  onApplyEdit,
  saving,

  paisesOptions,
  destinosOptions,
  editOrigen,
  setEditOrigen,
  editDestino,
  setEditDestino,
  editTravelRange,
  setEditTravelRange,
  editTravellers,
  setEditTravellers,

  quoteError,
  showQuoteError,
  clearQuoteError,

  origenRef,
  destinoRef,
  fechasRef,
  viajanRef,
}) {
  // ✅ En mobile: bloquear scroll del fondo + mandar foco al primer campo
  useEffect(() => {
    if (!isMobile || !isEditing) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // foco al primer campo (Origen)
    setTimeout(() => {
      const el =
        origenRef?.current?.querySelector(
          'button, input, textarea, [tabindex]:not([tabindex="-1"])',
        ) || null;

      el?.focus?.();
      el?.scrollIntoView?.({ block: "center", behavior: "smooth" });
    }, 0);

    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isMobile, isEditing, origenRef]);

  if (!isEditing) {
    return (
      <div className="quotePill">
        <div className="pillRow">
          <div className="pillItem">
            <div className="pillIcon" aria-hidden="true">
              <FaPlaneDeparture />
            </div>
            <div className="pillText">
              <div className="pillLabel">Origen</div>
              <div className="pillValue">{origenLabel || "—"}</div>
            </div>
          </div>

          <div className="pillDivider" />

          <div className="pillItem">
            <div className="pillIcon" aria-hidden="true">
              <FiMapPin />
            </div>
            <div className="pillText">
              <div className="pillLabel">Destino</div>
              <div className="pillValue">
                {Array.isArray(destinosLabel) && destinosLabel.length
                  ? destinosLabel.join(", ")
                  : "—"}
              </div>
            </div>
          </div>

          <div className="pillDivider hideOnMobile" />

          <div className="pillItem hideOnMobile">
            <div className="pillIcon" aria-hidden="true">
              <FiCalendar />
            </div>
            <div className="pillText">
              <div className="pillLabel">Fechas</div>
              <div className="pillValue">
                {fechaStart || "—"} — {fechaEnd || "—"}
              </div>
            </div>
          </div>

          <div className="pillActions">
            <button className="pillBtn" type="button" onClick={onEdit}>
              <FiEdit2 className="pillBtnIcon" aria-hidden="true" />
              <span className="pillBtnLabel">Editar</span>
            </button>
            <button
              className="pillBtn pillBtnSecondary onlyMobile"
              type="button"
              onClick={onFilters}
            >
              <FiSliders className="pillBtnIcon" aria-hidden="true" />
              <span className="pillBtnLabel">Filtros</span>
            </button>
          </div>
        </div>

        {isMobile && (
          <div className="pillRow pillRowMobileDates">
            <div className="pillItem">
              <div className="pillIcon" aria-hidden="true">
                <FiCalendar />
              </div>
              <div className="pillText">
                <div className="pillLabel">Fechas</div>
                <div className="pillValue">
                  {fechaStart || "—"} — {fechaEnd || "—"}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // EDIT MODE (misma lógica de inputs del Home)
  return (
    <>
      {isMobile && <div className="quoteEditBackdrop" />}

      {/* ✅ Sheet abajo (mobile) */}
      <div
        className={`quotePill quotePillEditing ${isMobile ? "quotePillEditingMobile" : ""}`}
      >
        <div className="pillRow pillRowEditHead">
          <div className="pillItem" style={{ minWidth: "unset" }}>
            <div className="pillIcon" aria-hidden="true">
              <FiEdit2 />
            </div>
            <div className="pillText">
              <div className="pillLabel">Editar cotización</div>
              <div className="pillValue">Actualiza y recalcula sin salir</div>
            </div>
          </div>

          <div className="pillActions">
            <button
              className="pillBtn pillBtnSecondary"
              type="button"
              onClick={onCancelEdit}
              disabled={saving}
            >
              Cancelar
            </button>
            <button
              className="pillBtn pillBtnPrimary"
              type="button"
              onClick={onApplyEdit}
              disabled={saving}
            >
              {saving ? "Recalculando…" : "Recalcular"}
            </button>
          </div>
        </div>

        {quoteError?.message && (
          <div className="quoteEditError" role="alert" aria-live="polite">
            {quoteError.message}
          </div>
        )}

        <div className="quoteEditGrid">
          <div
            ref={origenRef}
            className={`quoteEditField ${quoteError?.field === "origen" ? "is-error" : ""}`}
          >
            <span className="quoteEditIcon" aria-hidden="true">
              <FaPlaneDeparture />
            </span>
            <ApiSelectInput
              options={paisesOptions}
              value={editOrigen}
              onChange={(v) => {
                setEditOrigen(v);
                clearQuoteError("origen");
              }}
              placeholder="ORIGEN"
            />
          </div>

          <div
            ref={destinoRef}
            className={`quoteEditField ${quoteError?.field === "destino" ? "is-error" : ""}`}
          >
            <span className="quoteEditIcon" aria-hidden="true">
              <FiMapPin />
            </span>
            <ApiSelectInput
              options={destinosOptions}
              value={editDestino}
              onChange={(v) => {
                setEditDestino(v);
                clearQuoteError("destino");
              }}
              placeholder="DESTINO(S)"
              multiple
            />
          </div>

          <div
            ref={fechasRef}
            className={`quoteEditField ${quoteError?.field === "fechas" ? "is-error" : ""}`}
          >
            <span className="quoteEditIcon" aria-hidden="true">
              <FiCalendar />
            </span>
            <div className="quoteEditInner">
              <DateRangeInput
                value={editTravelRange}
                onChange={(val) => {
                  setEditTravelRange(val || [null, null]);
                  clearQuoteError("fechas");
                }}
                placeholder="¿CUÁNDO VIAJAS?"
                character=" - "
                minDate={new Date()}
              />
            </div>
          </div>

          <div
            ref={viajanRef}
            className={`quoteEditField ${quoteError?.field === "viajan" ? "is-error" : ""}`}
          >
            <span className="quoteEditIcon" aria-hidden="true">
              <FiUsers />
            </span>
            <TravellersInput
              value={editTravellers}
              onChange={(v) => {
                setEditTravellers(v);
                clearQuoteError("viajan");
              }}
              placeholder="¿CUÁNTOS VIAJAN?"
              min={1}
              max={50}
            />
          </div>
        </div>
      </div>
    </>
  );
}

function FiltersPanel({
  cobert,
  provider,
  precioMinimo,
  precioMaximo,
  precioMaximoDefault,
  setPrecioMinimo,
  setPrecioMaximo,
  coberturaSelected,
  setCoberturaSelected,
  providerSelected,
  setProviderSelected,
  onClear,
  onSort,
  resultsCount,
}) {
  const maxDefault = Number(precioMaximoDefault || 0);
  const minVal = clamp(precioMinimo, 0, maxDefault);
  const maxVal = clamp(precioMaximo, 0, maxDefault);
  const safeMin = Math.min(minVal, maxVal);
  const safeMax = Math.max(minVal, maxVal);

  return (
    <div className="filtersCard">
      <div className="filtersHeader">
        <h3>Filtros</h3>
        <button className="filtersClearLink" type="button" onClick={onClear}>
          Limpiar →
        </button>
      </div>

      <div className="filtersGroup">
        <div className="filtersLabel">Ordenar por</div>
        <div className="filtersSelectWrap">
          <select
            className="filtersSelect"
            defaultValue={options[0].value}
            onChange={(e) => onSort(e.target.value)}
          >
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <FiChevronDown className="selectChevron" aria-hidden="true" />
        </div>
      </div>

      <div className="filtersGroup">
        <div className="filtersLabel">Precio</div>
        <div className="filtersMinMax">
          <label className="minmax">
            <span>Mín</span>
            <input
              type="number"
              value={safeMin}
              onChange={(e) => {
                const nextMin = clamp(e.target.value, 0, safeMax);
                setPrecioMinimo(nextMin);
              }}
            />
          </label>
          <label className="minmax">
            <span>Máx</span>
            <input
              type="number"
              value={safeMax}
              onChange={(e) => {
                const nextMax = clamp(e.target.value, safeMin, maxDefault);
                setPrecioMaximo(nextMax);
              }}
            />
          </label>
        </div>
      </div>

      <div className="filtersGroup">
        <div className="filtersLabel">Coberturas destacadas</div>
        <div className="filtersChecks">
          {cobert.map((x) => (
            <label className="checkRow" key={x.id}>
              <input
                type="checkbox"
                checked={coberturaSelected.includes(x.id)}
                onChange={(e) => {
                  if (e.target.checked) {
                    setCoberturaSelected((old) => [...old, x.id]);
                  } else {
                    setCoberturaSelected((old) =>
                      old.filter((item) => item !== x.id),
                    );
                  }
                }}
              />
              <span>{x.nombre}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="filtersGroup">
        <div className="filtersLabel">Compañía</div>
        <div className="filtersChecks">
          {provider.map((x) => (
            <label className="checkRow" key={x.id}>
              <input
                type="checkbox"
                checked={providerSelected.includes(x.id)}
                onChange={(e) => {
                  if (e.target.checked) {
                    setProviderSelected((old) => [...old, x.id]);
                  } else {
                    setProviderSelected((old) =>
                      old.filter((item) => item !== x.id),
                    );
                  }
                }}
              />
              <span>{x.nombrecomercial}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

function CoverageRow({ icon, title, value }) {
  return (
    <div className="coverageRow">
      <div className="coverageLeft">
        <div className="coverageIcon" aria-hidden="true">
          {icon}
        </div>
        <div className="coverageTitle">{title}</div>
      </div>

      <div className="coverageRight">
        <div className="coverageValue">{value}</div>
      </div>
    </div>
  );
}

function StarsWithHover({ rating = 0, numReviews = 0 }) {
  const r = Math.max(0, Math.min(5, Number(rating) || 0));
  const full = Math.floor(r);
  const hasHalf = r - full >= 0.25 && r - full < 0.75;
  const extraFull = r - full >= 0.75 ? 1 : 0;

  const stars = [];
  const totalFull = Math.min(5, full + extraFull);

  for (let i = 0; i < 5; i++) {
    if (i < totalFull) stars.push(<FaStar key={i} />);
    else if (i === totalFull && hasHalf)
      stars.push(<FaStarHalfStroke key={i} />);
    else stars.push(<FaRegStar key={i} />);
  }

  return (
    <div className="planRatingMini" aria-label={`Rating ${r.toFixed(1)} de 5`}>
      <div className="planStarsWrap">
        <div className="planStars" role="img" aria-hidden="true">
          {stars}
        </div>

        {/* tooltip hover */}
        <div className="planReviewsHover" role="tooltip">
          {Number(numReviews).toLocaleString("en-US")} Reviews
        </div>
      </div>

      <span className="planScore">{r.toFixed(1)}</span>
    </div>
  );
}

function PlanCard({
  plan,
  isRecommended,
  recommendedText,
  rating,
  numReviews,
  featured,
  price,
  currency,
  onBuy,
  onMore,
  onKnow,
  isSelected,
  onToggleCompare,
  buyDisabled,
}) {
  const safeFeatured = Array.isArray(featured) ? featured : [];

  return (
    <article className="planCard">
      <div className="planCardTop">
        <div className="planBrand">
          <img src={csColor} alt="Proveedor" draggable={false} />
          <div className="planBrandMeta">
            <div
              className="planNameWithRating"
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                gap: 4,
                flexWrap: "wrap",
              }}
            >
              <div className="planName">{plan}</div>
              <div
                className="planRating"
                style={{
                  display: "flex",
                  alignItems: "center",
                  fontSize: 12,
                }}
              >
                <StarsWithHover rating={rating} numReviews={numReviews} />
              </div>
            </div>
          </div>
        </div>

        <div className="planTopRight">
          {isRecommended && (
            <div className="badgeRecommended">
              <span className="badgeText">
                {recommendedText || "Recomendado"}
              </span>
              <img src={star} alt="estrella" draggable={false} />
            </div>
          )}
          <div className="planSub">
            Desde <b>{formatMoney(price)}</b> {currency?.abrev || ""} / persona
          </div>
        </div>
      </div>

      <div className="planCardBody">
        {safeFeatured.slice(0, 3).map((f, idx) => (
          <CoverageRow
            key={`${f.nombre}-${idx}`}
            icon={
              idx === 0 ? (
                <FiPlusCircle />
              ) : idx === 1 ? (
                <FaReceipt />
              ) : (
                <FiXCircle />
              )
            }
            title={f.nombre}
            value={f.alcance}
          />
        ))}

        {safeFeatured.length === 0 && (
          <div className="planEmptyFeatured">
            Este plan no tiene coberturas destacadas configuradas.
          </div>
        )}

        <div className="planLinks">
          <button className="linkBtn" type="button" onClick={onMore}>
            <img src={plusIcon} alt="+" draggable={false} />
            Ver beneficios
          </button>
          <button className="linkBtn" type="button" onClick={onKnow}>
            <img src={alertIcon} alt="!" draggable={false} />
            Lo que debes saber
          </button>
        </div>
      </div>

      <div className="planCardFooter">
        <button
          className="ctaBtn"
          type="button"
          onClick={onBuy}
          disabled={buyDisabled}
        >
          {buyDisabled ? "Guardando..." : "Contratar"}
        </button>

        <label className="compareToggle">
          <input
            type="checkbox"
            checked={!!isSelected}
            onChange={(e) => onToggleCompare(e.target.checked)}
          />
          <span>Comparar</span>
        </label>
      </div>
    </article>
  );
}

function CompareBar({ count, onOpen, onClear }) {
  if (count <= 0) return null;
  return (
    <div className="compareBar">
      <div className="compareBarInner">
        <div className="compareLeft">
          <div className="comparePill">
            Comparando <span>{count}</span>
          </div>
        </div>
        <div className="compareRight">
          <button className="compareClear" type="button" onClick={onClear}>
            Limpiar
          </button>
          <button className="compareGo" type="button" onClick={onOpen}>
            Ver comparación →
          </button>
        </div>
      </div>
    </div>
  );
}

/** New Plan Details Modal (fresh UI like your frame) */
function PlanDetailsModal({
  open,
  onClose,
  planSelection,
  categorias,
  allCoberturas,
  activeTab,
  setActiveTab,
  onBuy,
  brandLogo,
  currency,
}) {
  // Scroll lock + ESC close
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const planName = planSelection?.plan?.nombre || "Plan";
  const price = convertFromUSD(planSelection?.tarifa?.tarifaventa, currency);

  const tabs = Array.isArray(categorias) ? categorias : [];
  const allTabs = [
    ...tabs.map((t) => ({ id: t.id, label: t.nombre })),
    { id: "conditions", label: "Condiciones Generales" },
  ];

  const conditionsHtml =
    planSelection?.plan?.condicionesgenerales ||
    planSelection?.plan?.condiciones_generales ||
    planSelection?.plan?.condiciones ||
    planSelection?.plan?.masinfo ||
    "";

  const coveragesForTab =
    activeTab === "conditions"
      ? []
      : (Array.isArray(allCoberturas) ? allCoberturas : []).filter(
          (c) => c.categoria_id === activeTab,
        );

  return createPortal(
    <div className="pdOverlay" role="dialog" aria-modal="true">
      <div className="pdBackdrop" onClick={onClose} />
      <div className="pdDialog" role="document">
        <button
          className="pdClose"
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
        >
          <FiX aria-hidden="true" />
        </button>

        <div className="pdHeader">
          <div className="pdBrand">
            <img src={brandLogo} alt="Proveedor" draggable={false} />
          </div>

          <div className="pdTitle">
            <div className="pdTitleRow">
              <div className="pdPlanName">{planName}</div>
              <div className="pdPrice">
                {formatMoney(price, currency)} {currency?.abrev || ""}
              </div>
            </div>
            <div className="pdSubtitle">
              Consulta las coberturas y condiciones del plan
            </div>
          </div>
        </div>

        <div className="pdTabs" aria-label="Categorías">
          {allTabs.map((t) => (
            <button
              key={String(t.id)}
              type="button"
              className={`pdTab ${activeTab === t.id ? "active" : ""}`}
              onClick={() => setActiveTab?.(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="pdBody">
          {activeTab === "conditions" ? (
            <div className="pdConditions">
              {conditionsHtml ? (
                <div
                  className="pdConditionsHtml"
                  dangerouslySetInnerHTML={{ __html: conditionsHtml }}
                />
              ) : (
                <div className="pdEmpty">
                  No hay condiciones generales disponibles para este plan.
                </div>
              )}
            </div>
          ) : (
            <div className="pdList">
              {coveragesForTab.map((cov) => {
                const matchingItem = (planSelection?.coberturas || []).find(
                  (yy) => yy?.coberturaDetailed?.[0]?.id === cov.id,
                );
                const value = matchingItem
                  ? matchingItem.alcance
                  : "No incluida";
                const isIncluded = !!matchingItem;

                return (
                  <div className="pdRow" key={cov.id}>
                    <div className="pdLeft">
                      <div className="pdIcon" aria-hidden="true">
                        <FiInfo />
                      </div>
                      <div className="pdName">
                        {cov.nombre}
                        {cov?.asterisco === 1 ? "*" : ""}
                      </div>
                    </div>

                    <div className={`pdValue ${isIncluded ? "ok" : "no"}`}>
                      {value}
                    </div>
                  </div>
                );
              })}

              {!coveragesForTab.length && (
                <div className="pdEmpty">
                  No hay coberturas en esta categoría.
                </div>
              )}
            </div>
          )}
        </div>

        <div className="pdFooter">
          <div className="pdNote">
            * Consulta las condiciones para más información
          </div>
          <button className="pdCta" type="button" onClick={onBuy}>
            Contratar
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** New Compare Modal (same frame as details, but comparison layout) */
function PlanCompareModal({
  open,
  onClose,
  planIndexes, // planSelected (indexes)
  securePlans, // securePlans array
  categorias, // categorias array
  allCoberturas, // allCoberturas array
  activeTab,
  setActiveTab,
  onBuyPlan, // function(planObj)
  brandLogo,
  currency,
}) {
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const selectedPlans = (Array.isArray(planIndexes) ? planIndexes : [])
    .map((idx) => securePlans?.[idx])
    .filter(Boolean);

  const tabs = Array.isArray(categorias) ? categorias : [];
  const allTabs = tabs.map((t) => ({ id: t.id, label: t.nombre }));

  const coveragesForTab = (
    Array.isArray(allCoberturas) ? allCoberturas : []
  ).filter((c) => c.categoria_id === activeTab);

  return createPortal(
    <div className="pdOverlay" role="dialog" aria-modal="true">
      <div className="pdBackdrop" onClick={onClose} />
      <div className="pdDialog pcDialog" role="document">
        <button
          className="pdClose"
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
        >
          <FiX aria-hidden="true" />
        </button>

        {/* Header (igual a detalles, pero texto “Comparación” y logo de marca) */}
        <div className="pdHeader">
          <div className="pdBrand">
            <img src={brandLogo} alt="Tu Marca" draggable={false} />
          </div>

          <div className="pdTitle">
            <div className="pdTitleRow">
              <div className="pdPlanName">Comparación</div>
            </div>
            <div className="pdSubtitle">
              Compara coberturas y condiciones entre tus planes seleccionados
            </div>
          </div>
        </div>

        {/* Tabs (idénticos a Detalles, solo cambia data) */}
        <div className="pdTabs" aria-label="Categorías">
          {allTabs.map((t) => (
            <button
              key={String(t.id)}
              type="button"
              className={`pdTab ${activeTab === t.id ? "active" : ""}`}
              onClick={() => setActiveTab?.(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="pdBody pcBody">
          {selectedPlans.length >= 2 ? (
            <>
              {/* Cards Top (planes) */}
              <div
                className="pcPlansTop"
                style={{
                  gridTemplateColumns: `repeat(${selectedPlans.length}, minmax(0, 1fr))`,
                }}
              >
                {selectedPlans.map((p, i) => (
                  <div className="pcPlanCard" key={`pc-plan-${i}`}>
                    <img
                      className="pcPlanLogo"
                      src={brandLogo}
                      alt="Compara"
                      draggable={false}
                    />

                    <div className="pcPlanName">
                      {p?.plan?.nombre || "Plan"}
                    </div>
                    <div className="pcPlanPrice">
                      {formatMoney(
                        convertFromUSD(p?.tarifa?.tarifaventa, currency),
                        currency,
                      )}{" "}
                      {currency?.abrev || ""}
                    </div>

                    <button
                      className="pcPlanCta"
                      type="button"
                      onClick={() => onBuyPlan?.(p)}
                    >
                      Contratar
                    </button>
                  </div>
                ))}
              </div>

              {/* Listado comparativo */}
              <div className="pcCompareList">
                {coveragesForTab.map((cov) => (
                  <div className="pcRow" key={cov.id}>
                    <div className="pcRowTitle">
                      {cov.nombre}
                      {cov?.asterisco === 1 ? "*" : ""}
                    </div>

                    <div
                      className="pcRowValues"
                      style={{
                        gridTemplateColumns: `repeat(${selectedPlans.length}, minmax(0, 1fr))`,
                      }}
                    >
                      {selectedPlans.map((p, i) => {
                        const matchingItem = (p?.coberturas || []).find(
                          (yy) => yy?.coberturaDetailed?.[0]?.id === cov.id,
                        );
                        return (
                          <div
                            className="pcCell"
                            key={`pc-cell-${cov.id}-${i}`}
                          >
                            <div className="pcCellTag">
                              {p?.plan?.nombre || `Plan ${i + 1}`}
                            </div>
                            {matchingItem ? (
                              <div className="pcCellValue ok">
                                {matchingItem.alcance}
                              </div>
                            ) : (
                              <div className="pcCellValue no">No incluida</div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}

                {!coveragesForTab.length && (
                  <div className="pdEmpty">
                    No hay coberturas en esta categoría.
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="compareEmpty">
              Selecciona al menos <b>2 planes</b> para comparar.
            </div>
          )}
        </div>

        <div className="pdFooter">
          <div className="pdNote">
            * Consulta las condiciones para más información
          </div>

          {/* Botón como en el frame (contrata el primer plan seleccionado) */}
          <button
            className="pdCta"
            type="button"
            disabled={selectedPlans.length < 1}
            onClick={() => selectedPlans[0] && onBuyPlan?.(selectedPlans[0])}
          >
            Contratar
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function PlanKnowModal({ open, onClose, html, onContract }) {
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return ReactDOM.createPortal(
    <div className="pdOverlay" role="dialog" aria-modal="true">
      <div className="pdBackdrop" onClick={onClose} />

      <div className="pdDialog pkDialog" role="document">
        <button
          className="pdClose"
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
        >
          <FiX aria-hidden="true" />
        </button>

        {/* Header idéntico al frame (pero con “info” en vez de logo) */}
        <div className="pdHeader">
          <div className="pkBrand" aria-hidden="true">
            i
          </div>

          <div className="pdTitle">
            <div className="pdTitleRow">
              <div className="pdPlanName">Lo que debes saber</div>
            </div>
            <div className="pdSubtitle">
              Políticas, condiciones y notas importantes del plan
            </div>
          </div>
        </div>

        {/* Body frame + card interna como tu 2da imagen */}
        <div className="pdBody pkBody">
          <div className="pkCard">
            <div
              className="pkScroll"
              dangerouslySetInnerHTML={{ __html: html || "" }}
            />
          </div>
        </div>

        {/* Footer idéntico a los otros */}
        <div className="pdFooter">
          <div className="pdNote">
            * Consulta las condiciones para más información
          </div>
          <button className="pdCta" type="button" onClick={onContract}>
            Contratar
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Planes() {
  const [menuVisible, setMenuVisible] = useState(false);

  const [isOpenCompare, openCompare, closeCompare] = useModal(false);
  const [isOpenEditQuote, openEditQuote, closeEditQuote] = useModal(false);
  const [isOpenBenefits, openBenefits, closeBenefits] = useModal(false);
  const [detailsTab, setDetailsTab] = useState(1);
  const [isOpenKnow, openKnow, closeKnow] = useModal(false);

  const prevArrow = (
    <div className="arrowContainer">
      <img className="imgSVG" src={arrowRightie} alt="Prev" />
    </div>
  );
  const nextArrow = (
    <div className="arrowContainer">
      <img className="imgSVG" src={arrowLeftie} alt="Next" />
    </div>
  );

  const sliderSettings = useMemo(
    () => ({
      dots: false,
      slidesToScroll: 1,
      className: "variable-width sliderex",
      slidesToShow: 1,
      variableWidth: true,
      infinite: true,
      speed: 500,
      cssEase: "linear",
      nextArrow: prevArrow,
      prevArrow: nextArrow,
    }),
    [],
  );

  const [cobert, setCobert] = useState([]);
  const [provider, setProvider] = useState([]);
  const [tarifas, setTarifas] = useState([]);

  const [fullData, setFullData] = useState([]);
  const [viajeros, setViajeros] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [destinos, setDestinos] = useState([]);
  const [securePlans, setSecurePlans] = useState([]);
  const [precioMinimo, setPrecioMinimo] = useState(0);
  const [precioMaximo, setPrecioMaximo] = useState(0);
  const [precioMaximoDefault, setPrecioMaximoDefault] = useState(0);

  const [providerSelected, setProviderSelected] = useState([]);
  const [coberturaSelected, setCoberturaSelected] = useState([]);
  const [allCoberturas, setAllCoberturas] = useState([]);

  const [actualCategory, setActualCategory] = useState(1);
  const [planSelected, setPlanSelected] = useState([]);
  const [planSelection, setPlanSelection] = useState({ loading: true });

  const [filtersOpenMobile, setFiltersOpenMobile] = useState(false);

  const [editQuoteForm, setEditQuoteForm] = useState({
    origen: "",
    destinosText: "",
    fechaStart: "",
    fechaEnd: "",
  });
  const [recotizando, setRecotizando] = useState(false);
  const [recotizarError, setRecotizarError] = useState(null);

  const [isEditingQuote, setIsEditingQuote] = useState(false);
  const [quoteError, setQuoteError] = useState(null); // { field, message }
  const [savingQuote, setSavingQuote] = useState(false);

  const [paisesOptions, setPaisesOptions] = useState([]);
  const [destinosOptions, setDestinosOptions] = useState([]);

  const [editOrigen, setEditOrigen] = useState(null); // id
  const [editDestino, setEditDestino] = useState([]); // ids[]
  const [editTravelRange, setEditTravelRange] = useState([null, null]); // [Date,Date]
  const [editTravellers, setEditTravellers] = useState({
    passengers: [{ id: "p1", age: "" }],
  });

  const [monedas, setMonedas] = useState([]);
  const [monedaSel, setMonedaSel] = useState(null);
  const [savingPlan, setSavingPlan] = useState(false);

  const monedaActiva = monedaSel || {
    id: null,
    abrev: "USD",
    tasa: 1,
    simbolo: "$",
  };

  // refs (para scroll igual que Home)
  const origenRef = useRef(null);
  const destinoRef = useRef(null);
  const fechasRef = useRef(null);
  const viajanRef = useRef(null);

  const showQuoteError = (field, message) => {
    setQuoteError({ field, message });
    const map = {
      origen: origenRef,
      destino: destinoRef,
      fechas: fechasRef,
      viajan: viajanRef,
    };
    map[field]?.current?.scrollIntoView?.({
      behavior: "smooth",
      block: "center",
    });
  };
  const clearQuoteError = (field) => {
    setQuoteError((prev) => (prev?.field === field ? null : prev));
  };

  let location = useLocation();
  let navigate = useNavigate();
  const data = location.state || getCheckoutState();

  useEffect(() => {
    let cancel = false;

    (async () => {
      try {
        const url = `/api/paises`; // igual que en Home (sin depender de .env)
        const res = await fetch(url);
        const json = await res.json();

        if (cancel) return;

        const opts = mapPaisesToOptions(json?.paises || []);
        setPaisesOptions(opts);
        setDestinosOptions(opts);
      } catch (e) {
        console.error("Error cargando /api/paises", e);
      }
    })();

    return () => {
      cancel = true;
    };
  }, []);

  useEffect(() => {
    let cancel = false;

    (async () => {
      try {
        const res = await fetch("/api/monedas");
        const json = await res.json();

        if (cancel) return;

        const list = Array.isArray(json?.monedas) ? json.monedas : [];
        setMonedas(list);

        // Default: moneda_id = 1 (USD) si existe, sino la primera
        const usd = list.find((m) => m.abrev === "USD") || list[0] || null;
        setMonedaSel(usd);
      } catch (e) {
        console.error("Error cargando /api/monedas", e);
      }
    })();

    return () => {
      cancel = true;
    };
  }, []);

  /** Keep your existing data loading logic (no API calls added) */
  useEffect(() => {
    if (data === null) {
      navigate("/");
      return;
    }

    trackOnce("plans_viewed", "plans_viewed", {
      cotizacionId: data?.data?.insertId || data?.data?.cotizacionId || null,
      plans_count: data?.data?.securePlans?.length || 0,
    }, { step: "plans_viewed" });

    const cobertx = [];
    const providerx = [];
    const tarifax = [];

    setSecurePlans(data.data.securePlans);
    setFullData(data.data);
    setViajeros(data.data.viajeros);
    setCategorias(data.data.categorias);
    setDestinos(data.data.destinos2);
    setAllCoberturas(data.data.allCoberturas);

    for (var x in data.data.securePlans) {
      const plan = data.data.securePlans[x];
      const coberturas = plan.coberturas || [];
      const prov = plan.proveedor;
      const tarifa = plan.tarifa;

      if (tarifa && tarifa.tarifaventa) tarifax.push(tarifa.tarifaventa);

      coberturas.forEach((element) => {
        if (element?.coberturaDetailed?.[0] !== undefined) {
          if (element.coberturaDetailed[0].filtro === 1) {
            if (
              !cobertx.some((e) => e.id === element.coberturaDetailed[0].id)
            ) {
              cobertx.push(element.coberturaDetailed[0]);
            }
          }
        }
      });

      if (prov && !providerx.some((e) => e.id === prov.id))
        providerx.push(prov);
    }

    setCobert(cobertx);
    setProvider(providerx);
    setTarifas(tarifax);
  }, []);

  useEffect(() => {
    if (!fullData) return;

    const toDate = (s) => (s ? new Date(`${s}T00:00:00`) : null);

    // IMPORTANTE: aquí usamos IDs reales si vienen del backend (como Home payload)
    setEditOrigen(fullData?.origen ?? null);
    setEditDestino(Array.isArray(fullData?.destinos) ? fullData.destinos : []);

    setEditTravelRange([
      toDate(fullData?.fechaStart),
      toDate(fullData?.fechaEnd),
    ]);

    // viajeros: intentamos mantener lo mismo que usaste en /api/cotizar desde Home
    const pax = Array.isArray(fullData?.viajeros)
      ? fullData.viajeros
      : viajeros;
    const passengers =
      Array.isArray(pax) && pax.length
        ? pax.map((p, idx) => ({
            id: p?.id || `p${idx + 1}`,
            age: String(p?.age ?? p?.edad ?? "").trim(),
          }))
        : [{ id: "p1", age: "" }];

    setEditTravellers({ passengers });
  }, [fullData]);

  useEffect(() => {
    const max = Math.max(...tarifas.filter((n) => Number.isFinite(Number(n))));
    const min = Math.min(...tarifas.filter((n) => Number.isFinite(Number(n))));
    if (Number.isFinite(max)) {
      setPrecioMaximo(max);
      setPrecioMaximoDefault(max);
    }
    if (Number.isFinite(min)) {
      setPrecioMinimo(min);
    }
  }, [tarifas]);

  const handlePrices = (target) => {
    if (!Array.isArray(securePlans)) return;
    if (target === "lowPrice") {
      const newOrder = [...securePlans].sort((p1, p2) =>
        p1.tarifa.tarifaventa > p2.tarifa.tarifaventa
          ? 1
          : p1.tarifa.tarifaventa < p2.tarifa.tarifaventa
            ? -1
            : 0,
      );
      setSecurePlans(newOrder);
    } else {
      const newOrder = [...securePlans].sort((p1, p2) =>
        p1.tarifa.tarifaventa < p2.tarifa.tarifaventa
          ? 1
          : p1.tarifa.tarifaventa > p2.tarifa.tarifaventa
            ? -1
            : 0,
      );
      setSecurePlans(newOrder);
    }
  };

  const preCheckout = async (planInfo, viajerosList) => {
    if (savingPlan) return;

    const cotizacionId = fullData?.insertId;
    const planId = planInfo?.plan?.id;

    const days = Number(fullData?.daysDiff ?? fullData?.dias ?? 1);
    const paxCount = Array.isArray(viajerosList)
      ? viajerosList.length
      : Number(fullData?.viajeros || 1);

    const tarifaUSD = planInfo?.tarifa?.tarifaventa;
    const tarifaConv = convertFromUSD(tarifaUSD, monedaActiva);
    const totalplan = Number(tarifaConv || 0) * paxCount * days;

    if (!cotizacionId || !planId) {
      alert("No se pudo detectar la cotización o el plan para guardar en BD.");
      return;
    }

    try {
      setSavingPlan(true);
      trackEvent("plan_selected", { cotizacionId, plan_id: planId, provider_id: planInfo?.proveedor?.id || null, totalplan }, { step: "plan_selected" });
      updateTrackingSession({
        status: "plan_selected",
        current_step: "plan_selected",
        selected_plan_id: planId,
        selected_provider_id: planInfo?.proveedor?.id || null,
        selected_currency: monedaActiva?.abrev || null,
      });

      const res = await fetch(`/api/cotizaciones/${cotizacionId}/plan`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan_id: planId,
          tarifa: tarifaConv,
          moneda_id: monedaActiva?.id ?? null,
          abrev: monedaActiva?.abrev ?? null,
          tipocambio: monedaActiva?.tasa ?? 1,
          totalplan,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok)
        throw new Error(
          json?.error || "No se pudo guardar plan/moneda en la cotización",
        );

      const nextState = {
          route: "/viajeros",
          planInfo,
          viajeros: viajerosList,
          fullData,
          countryCode: data.countryCode,
          monedaActiva,
      };
      persistCheckoutState(nextState);
      navigate("/viajeros", { state: nextState });
    } catch (e) {
      alert(e?.message || "Error guardando el plan en la BD");
    } finally {
      setSavingPlan(false);
    }
  };

  const clearFilters = () => {
    setProviderSelected([]);
    setCoberturaSelected([]);
    if (tarifas.length) {
      const max = Math.max(...tarifas);
      const min = Math.min(...tarifas);
      setPrecioMinimo(min);
      setPrecioMaximo(max);
    }
  };

  const clearCompare = () => setPlanSelected([]);

  const resultsFiltered = useMemo(() => {
    const min = clamp(precioMinimo, 0, precioMaximoDefault || Infinity);
    const max = clamp(precioMaximo, 0, precioMaximoDefault || Infinity);

    return (securePlans || []).filter((x) => {
      const price = Number(x?.tarifa?.tarifaventa ?? 0);

      const passProvider =
        providerSelected.length === 0 ||
        providerSelected.includes(x.proveedor.id);

      const passCob =
        coberturaSelected.length === 0 ||
        coberturaSelected.every((v) =>
          (x.coberturas || []).some((e) => e?.coberturaDetailed?.[0]?.id === v),
        );

      const passPrice = Number.isFinite(price)
        ? price >= min && price <= max
        : true;

      return passProvider && passCob && passPrice;
    });
  }, [
    securePlans,
    providerSelected,
    coberturaSelected,
    precioMinimo,
    precioMaximo,
    precioMaximoDefault,
  ]);

  async function applyQuoteEdits() {
    if (savingQuote) return;
    trackEvent("quote_edit_started", { cotizacionId: fullData?.insertId || null }, { step: "plans_viewed" });

    const [start, end] = editTravelRange || [];

    setQuoteError(null);

    if (!editOrigen) {
      showQuoteError("origen", "Selecciona el ORIGEN para poder cotizar.");
      return;
    }

    const destArr = Array.isArray(editDestino)
      ? editDestino
      : editDestino
        ? [editDestino]
        : [];

    if (!destArr.length) {
      showQuoteError(
        "destino",
        "Selecciona al menos un DESTINO para poder cotizar.",
      );
      return;
    }

    if (!start || !end) {
      showQuoteError("fechas", "Selecciona el RANGO de FECHAS para tu viaje.");
      return;
    }

    const pax = editTravellers?.passengers || [];
    if (!pax.length) {
      showQuoteError("viajan", "Agrega al menos 1 viajero.");
      return;
    }

    for (let i = 0; i < pax.length; i++) {
      const rawAge = String(pax[i]?.age ?? "").trim();
      const ageNum = Number(rawAge);
      if (!rawAge) {
        showQuoteError("viajan", `Falta la edad del pasajero #${i + 1}.`);
        return;
      }
      if (!Number.isFinite(ageNum) || ageNum <= 0) {
        showQuoteError(
          "viajan",
          `La edad del pasajero #${i + 1} no es válida.`,
        );
        return;
      }
    }

    const fmt = (d) => new Date(d).toLocaleDateString("en-CA"); // YYYY-MM-DD
    const findLabel = (opts, v) =>
      opts.find((o) => o.value === v)?.label || String(v);

    const origen2 = findLabel(paisesOptions, editOrigen);
    const destinos2 = destArr.map((v) => findLabel(destinosOptions, v));

    // mantenemos correo/teléfono/cupón que ya venían del primer quote
    const payload = {
      origen: editOrigen,
      destinos: destArr,
      origen2,
      destinos2,
      fechaStart: fmt(start),
      fechaEnd: fmt(end),
      viajeros: pax,
      correo: fullData?.correo || "",
      telefono: fullData?.telefono || "",
      cupon: fullData?.cupon || "",
    };

    try {
      setSavingQuote(true);

      const res = await fetch("/api/cotizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Error recotizando");

      const newData = json?.data ?? json;

      // rehacemos exactamente el seteo que ya haces al cargar la pantalla:
      const cobertx = [];
      const providerx = [];
      const tarifax = [];
      const newSecurePlans = newData.securePlans || [];

      setSecurePlans(newSecurePlans);
      setFullData(newData);
      setViajeros(newData.viajeros || pax);
      setCategorias(newData.categorias || categorias);
      setDestinos(newData.destinos2 || destinos2);
      setAllCoberturas(newData.allCoberturas || allCoberturas);

      for (const p of newSecurePlans) {
        const coberturas = p.coberturas || [];
        const prov = p.proveedor;
        const tarifa = p.tarifa;
        if (tarifa?.tarifaventa) tarifax.push(tarifa.tarifaventa);

        coberturas.forEach((element) => {
          const det = element?.coberturaDetailed?.[0];
          if (det && det.filtro === 1) {
            if (!cobertx.some((e) => e.id === det.id)) cobertx.push(det);
          }
        });

        if (prov && !providerx.some((e) => e.id === prov.id))
          providerx.push(prov);
      }

      setCobert(cobertx);
      setProvider(providerx);
      setTarifas(tarifax);

      setIsEditingQuote(false);
    } catch (e) {
      setQuoteError({
        field: null,
        message: e?.message || "Error recotizando",
      });
    } finally {
      setSavingQuote(false);
    }
  }

  const isMobile = useMemo(
    () => window.matchMedia && window.matchMedia("(max-width: 900px)").matches,
    [],
  );

  return (
    <div className="planesPage" id="planesC">
      {!(isMobile && filtersOpenMobile) && (
        <Navbar
          section={4}
          notSticky={true}
          menuVisible={menuVisible}
          setMenuVisible={setMenuVisible}
        />
      )}
      <header className="planesHero">
        <div className="planesHeroInner">
          <h1>Planes disponibles para tu viaje</h1>
          <p>Compara coberturas y elige el mejor</p>
        </div>
      </header>

      <div className="planesTop">
        <Stepper />
        <QuotePill
          origenLabel={fullData?.origen2}
          destinosLabel={destinos}
          fechaStart={fullData?.fechaStart}
          fechaEnd={fullData?.fechaEnd}
          onEdit={() => setIsEditingQuote(true)}
          onFilters={() => setFiltersOpenMobile(true)}
          isMobile={isMobile}
          isEditing={isEditingQuote}
          onCancelEdit={() => {
            setIsEditingQuote(false);
            setQuoteError(null);
          }}
          onApplyEdit={applyQuoteEdits}
          saving={savingQuote}
          paisesOptions={paisesOptions}
          destinosOptions={destinosOptions}
          editOrigen={editOrigen}
          setEditOrigen={setEditOrigen}
          editDestino={editDestino}
          setEditDestino={setEditDestino}
          editTravelRange={editTravelRange}
          setEditTravelRange={setEditTravelRange}
          editTravellers={editTravellers}
          setEditTravellers={setEditTravellers}
          quoteError={quoteError}
          showQuoteError={showQuoteError}
          clearQuoteError={clearQuoteError}
          origenRef={origenRef}
          destinoRef={destinoRef}
          fechasRef={fechasRef}
          viajanRef={viajanRef}
        />
      </div>

      <main className="planesLayout">
        <aside className="planesSidebar">
          <FiltersPanel
            cobert={cobert}
            provider={provider}
            precioMinimo={precioMinimo}
            precioMaximo={precioMaximo}
            precioMaximoDefault={precioMaximoDefault}
            setPrecioMinimo={setPrecioMinimo}
            setPrecioMaximo={setPrecioMaximo}
            coberturaSelected={coberturaSelected}
            setCoberturaSelected={setCoberturaSelected}
            providerSelected={providerSelected}
            setProviderSelected={setProviderSelected}
            onClear={clearFilters}
            onSort={handlePrices}
            resultsCount={resultsFiltered.length}
          />
        </aside>

        <section className="planesResults">
          <div className="resultsHeader">
            <div className="resultsCount">
              {resultsFiltered.length} planes encontrados
            </div>

            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <span style={{ fontSize: 13, opacity: 0.8 }}>Moneda</span>
              <select
                value={monedaActiva?.id ?? ""}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  const found = monedas.find((m) => m.id === id);
                  setMonedaSel(found || null);
                }}
              >
                {(monedas || []).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.abrev}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="plansGrid">
            {resultsFiltered.map((x, i) => {
              const priceUSD = x?.tarifa?.tarifaventa;
              const priceConv = convertFromUSD(priceUSD, monedaActiva);

              const featured = (x?.coberturas || [])
                .map((el) => el?.coberturaDetailed?.[0])
                .filter(Boolean)
                .filter((det) => det?.filtro === 1);

              return (
                <PlanCard
                  key={`${x?.plan?.id ?? "plan"}-${i}`}
                  plan={x?.plan?.nombre || "Plan"}
                  isRecommended={x?.plan?.recomendado === 1}
                  recommendedText={x?.plan?.razonrecomendado}
                  rating={4.24}
                  numReviews={1684}
                  featured={featured}
                  price={priceConv}
                  currency={monedaActiva}
                  buyDisabled={savingPlan}
                  onBuy={() => preCheckout(x, viajeros)}
                  onMore={() => {
                    setDetailsTab(
                      categorias && categorias[0] && categorias[0].id
                        ? categorias[0].id
                        : 1,
                    );
                    openBenefits();
                    setPlanSelection(x);
                  }}
                  onKnow={() => {
                    openKnow();
                    setPlanSelection(x);
                  }}
                  isSelected={planSelected.includes(i)}
                  onToggleCompare={(checked) => {
                    if (checked) {
                      setPlanSelected((old) =>
                        old.includes(i) ? old : [...old, i],
                      );
                    } else {
                      setPlanSelected((old) => old.filter((idx) => idx !== i));
                    }
                  }}
                />
              );
            })}
          </div>
        </section>
      </main>

      {/* Mobile filters drawer */}
      <div
        className={`planesDrawer ${filtersOpenMobile ? "open" : ""}`}
        role="dialog"
        aria-modal="true"
      >
        <div
          className="drawerOverlay"
          onClick={() => setFiltersOpenMobile(false)}
        />
        <div className="drawerPanel">
          <div className="drawerHeader">
            <h3>Filtros</h3>
            <button
              className="drawerClose"
              type="button"
              onClick={() => setFiltersOpenMobile(false)}
              aria-label="Cerrar"
            >
              <FiX aria-hidden="true" />
            </button>
          </div>
          <FiltersPanel
            cobert={cobert}
            provider={provider}
            precioMinimo={precioMinimo}
            precioMaximo={precioMaximo}
            precioMaximoDefault={precioMaximoDefault}
            setPrecioMinimo={setPrecioMinimo}
            setPrecioMaximo={setPrecioMaximo}
            coberturaSelected={coberturaSelected}
            setCoberturaSelected={setCoberturaSelected}
            providerSelected={providerSelected}
            setProviderSelected={setProviderSelected}
            onClear={clearFilters}
            onSort={handlePrices}
            resultsCount={resultsFiltered.length}
          />
          <div className="drawerFooter">
            <button
              className="drawerApply"
              type="button"
              onClick={() => setFiltersOpenMobile(false)}
            >
              Ver {resultsFiltered.length} planes
            </button>
          </div>
        </div>
      </div>

      {/* Compare bar */}
      {!(
        isOpenCompare ||
        isOpenBenefits ||
        isOpenKnow ||
        filtersOpenMobile ||
        isOpenEditQuote
      ) && (
        <CompareBar
          count={planSelected.length}
          onOpen={openCompare}
          onClear={clearCompare}
        />
      )}

      {/* Compare Modal (new frame UI) */}
      <PlanCompareModal
        open={isOpenCompare}
        onClose={closeCompare}
        planIndexes={planSelected}
        securePlans={securePlans}
        categorias={categorias}
        allCoberturas={allCoberturas}
        activeTab={actualCategory}
        setActiveTab={setActualCategory}
        brandLogo={csColor}
        onBuyPlan={(planObj) => preCheckout(planObj, viajeros)}
        currency={monedaActiva}
      />

      {/* Plan Details Modal (new UI) */}
      <PlanDetailsModal
        open={isOpenBenefits}
        onClose={closeBenefits}
        planSelection={planSelection}
        categorias={categorias}
        allCoberturas={allCoberturas}
        activeTab={detailsTab}
        setActiveTab={setDetailsTab}
        brandLogo={csColor}
        currency={monedaActiva}
        onBuy={() => {
          if (!("plan" in planSelection)) return;
          preCheckout(planSelection, viajeros);
        }}
      />

      {/* Know Modal */}
      <PlanKnowModal
        open={isOpenKnow}
        onClose={closeKnow}
        html={planSelection?.plan?.masinfo || ""}
        onContract={() => preCheckout(planSelection, viajeros)}
      />
    </div>
  );
}

export default Planes;

import React, { useState, useEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router-dom";

const itemBase =
  "group relative flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-all duration-200 select-none";

const labelBase =
  "text-[13px] font-semibold tracking-wide text-gray-800 dark:text-gray-100 lg:opacity-0 lg:sidebar-expanded:opacity-100 2xl:opacity-100 duration-200";

const iconWrapBase =
  "grid place-items-center h-10 w-10 rounded-xl border transition-all duration-200";

function getItemClass(isActive) {
  return [
    itemBase,
    isActive
      ? "bg-sky-50 text-sky-950 dark:bg-sky-500/10"
      : "bg-transparent text-gray-700 dark:text-gray-200",
    "hover:-translate-y-[1px] hover:bg-sky-50/80 dark:hover:bg-white/5",
  ].join(" ");
}

function getIconWrapClass(isActive) {
  return [
    iconWrapBase,

    isActive
      ? "border-amber-300 bg-amber-500/10 shadow-[0_12px_30px_-20px_rgba(127,29,29,.9)]"
      : "border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900/40 group-hover:border-amber-300",
  ].join(" ");
}

function getIconClass(isActive) {
  return [
    "h-5 w-5 transition-colors duration-200",
    "stroke-current",
    "fill-none",

    // INACTIVO: negro en light, blanco en dark
    !isActive ? "text-gray-700 dark:text-gray-200" : "text-amber-600 dark:text-amber-300",
    !isActive ? "group-hover:text-amber-600 dark:group-hover:text-amber-300" : "",
  ].join(" ");
}
function Sidebar({ sidebarOpen, setSidebarOpen, variant = "default" }) {
  const location = useLocation();
  const { pathname } = location;

  const trigger = useRef(null);
  const sidebar = useRef(null);

  const storedSidebarExpanded = localStorage.getItem("sidebar-expanded");
  const [sidebarExpanded, setSidebarExpanded] = useState(
    storedSidebarExpanded === null ? false : storedSidebarExpanded === "true",
  );

  // close on click outside
  useEffect(() => {
    const clickHandler = ({ target }) => {
      if (!sidebar.current || !trigger.current) return;
      if (
        !sidebarOpen ||
        sidebar.current.contains(target) ||
        trigger.current.contains(target)
      )
        return;
      setSidebarOpen(false);
    };
    document.addEventListener("click", clickHandler);
    return () => document.removeEventListener("click", clickHandler);
  });

  // close if the esc key is pressed
  useEffect(() => {
    const keyHandler = ({ keyCode }) => {
      if (!sidebarOpen || keyCode !== 27) return;
      setSidebarOpen(false);
    };
    document.addEventListener("keydown", keyHandler);
    return () => document.removeEventListener("keydown", keyHandler);
  });

  useEffect(() => {
    localStorage.setItem("sidebar-expanded", sidebarExpanded);
    if (sidebarExpanded) {
      document.querySelector("body").classList.add("sidebar-expanded");
    } else {
      document.querySelector("body").classList.remove("sidebar-expanded");
    }
  }, [sidebarExpanded]);

  return (
    <div className="min-w-fit">
      {/* Sidebar backdrop (mobile only) */}
      <div
        className={`fixed inset-0 bg-gray-900/30 z-40 lg:hidden lg:z-auto transition-opacity duration-200 ${
          sidebarOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        aria-hidden="true"
      ></div>

      {/* Sidebar */}
      <div
        id="sidebar"
        ref={sidebar}
        className={`flex lg:flex! flex-col absolute z-40 left-0 top-0 lg:static lg:left-auto lg:top-auto lg:translate-x-0 h-[100dvh] overflow-y-scroll lg:overflow-y-auto no-scrollbar w-64 lg:w-20 lg:sidebar-expanded:!w-64 2xl:w-64! shrink-0 bg-white dark:bg-gray-900 p-4 transition-all duration-200 ease-in-out ${
          sidebarOpen ? "translate-x-0" : "-translate-x-64"
        } ${
          variant === "v2"
            ? "border-r border-gray-200 dark:border-gray-700/60"
            : "rounded-r-3xl shadow-sm border-r border-gray-100 dark:border-gray-800"
        }`}
      >
        {/* Sidebar header */}
        <div className="flex justify-between mb-10 pr-3 sm:px-2">
          {/* Close button */}
          <button
            ref={trigger}
            className="lg:hidden text-gray-500 hover:text-gray-400"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-controls="sidebar"
            aria-expanded={sidebarOpen}
          >
            <span className="sr-only">Close sidebar</span>
            <svg
              className="w-6 h-6 fill-current"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M10.7 18.7l1.4-1.4L7.8 13H20v-2H7.8l4.3-4.3-1.4-1.4L4 12z" />
            </svg>
          </button>

          {/* Logo */}
          <NavLink end to="/" className="flex items-center gap-3">
            <span className="wl-sidebar-logo" aria-hidden="true">TM</span>
            <div className="leading-tight">
              <h1 className="text-base font-black text-gray-900 dark:text-gray-100">
                Tu Marca
              </h1>
              <span className="block text-[11px] font-bold tracking-[0.16em] text-amber-600 dark:text-amber-300">
                BACKOFFICE
              </span>
            </div>
          </NavLink>
        </div>

        {/* Links */}
        <div className="space-y-8">
          <div>
            <div className="px-3 text-[10px] font-semibold tracking-[0.18em] text-gray-400 dark:text-gray-500">
              TABLERO
            </div>

            <ul className="mt-3 space-y-2">
              {/* Principal */}
              <li>
                <NavLink
                  end
                  to="/"
                  className={({ isActive }) => getItemClass(isActive)}
                >
                  {({ isActive }) => (
                    <>
                      <div className={getIconWrapClass(isActive)}>
                        <svg
                          className={getIconClass(isActive)}
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M3 10.5 12 3l9 7.5" />
                          <path d="M5 9.5V21h14V9.5" />
                        </svg>
                      </div>
                      <span className={labelBase}>Principal</span>

                      {/* Glow activo */}
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-xl"
                          style={{
                            boxShadow:
                              "0 0 0 1px var(--color-accent-2), 0 18px 40px -22px var(--color-accent-2)",
                          }}
                        />
                      )}
                    </>
                  )}
                </NavLink>
              </li>

              {/* Usuarios */}
              <li>
                <NavLink
                  end
                  to="/users"
                  className={({ isActive }) => getItemClass(isActive)}
                >
                  {({ isActive }) => (
                    <>
                      <div className={getIconWrapClass(isActive)}>
                        <svg
                          className={getIconClass(isActive)}
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M20 21a8 8 0 0 0-16 0" />
                          <circle cx="12" cy="8" r="4" />
                        </svg>
                      </div>
                      <span className={labelBase}>Usuarios</span>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-xl"
                          style={{
                            boxShadow:
                              "0 0 0 1px var(--color-accent-2), 0 18px 40px -22px var(--color-accent-2)",
                          }}
                        />
                      )}
                    </>
                  )}
                </NavLink>
              </li>

              {/* Cotizaciones */}
              <li>
                <NavLink
                  end
                  to="/cotizaciones"
                  className={({ isActive }) => getItemClass(isActive)}
                >
                  {({ isActive }) => (
                    <>
                      <div className={getIconWrapClass(isActive)}>
                        <svg
                          className={getIconClass(isActive)}
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <path d="M14 2v6h6" />
                          <path d="M8 13h8" />
                          <path d="M8 17h8" />
                        </svg>
                      </div>
                      <span className={labelBase}>Cotizaciones</span>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-xl"
                          style={{
                            boxShadow:
                              "0 0 0 1px var(--color-accent-2), 0 18px 40px -22px var(--color-accent-2)",
                          }}
                        />
                      )}
                    </>
                  )}
                </NavLink>
              </li>

              {/* Planes */}
              <li>
                <NavLink
                  end
                  to="/planes"
                  className={({ isActive }) => getItemClass(isActive)}
                >
                  {({ isActive }) => (
                    <>
                      <div className={getIconWrapClass(isActive)}>
                        <svg
                          className={getIconClass(isActive)}
                          viewBox="0 0 24 24"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M7 4h10a2 2 0 0 1 2 2v14l-7-3-7 3V6a2 2 0 0 1 2-2Z"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                      <span className={labelBase}>Planes</span>

                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-xl"
                          style={{
                            boxShadow:
                              "0 0 0 1px var(--color-accent-2), 0 18px 40px -22px var(--color-accent-2)",
                          }}
                        />
                      )}
                    </>
                  )}
                </NavLink>
              </li>

              {/* Vouchers */}
              <li>
                <NavLink
                  end
                  to="/vouchers"
                  className={({ isActive }) => getItemClass(isActive)}
                >
                  {({ isActive }) => (
                    <>
                      <div className={getIconWrapClass(isActive)}>
                        <svg
                          className={getIconClass(isActive)}
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <path d="M14 2v6h6" />
                          <path d="M8 13h8" />
                          <path d="M8 17h8" />
                        </svg>
                      </div>
                      <span className={labelBase}>Vouchers</span>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-xl"
                          style={{
                            boxShadow:
                              "0 0 0 1px var(--color-accent-2), 0 18px 40px -22px var(--color-accent-2)",
                          }}
                        />
                      )}
                    </>
                  )}
                </NavLink>
              </li>
              {/* Pagos */}
              <li>
                <NavLink
                  end
                  to="/pagos"
                  className={({ isActive }) => getItemClass(isActive)}
                >
                  {({ isActive }) => (
                    <>
                      <div className={getIconWrapClass(isActive)}>
                        <svg
                          className={getIconClass(isActive)}
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <rect x="3" y="5" width="18" height="14" rx="2" />
                          <path d="M3 10h18" />
                          <path d="M7 15h4" />
                        </svg>
                      </div>
                      <span className={labelBase}>Pagos</span>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-xl"
                          style={{
                            boxShadow:
                              "0 0 0 1px var(--color-accent-2), 0 18px 40px -22px var(--color-accent-2)",
                          }}
                        />
                      )}
                    </>
                  )}
                </NavLink>
              </li>
              {/* Descuentos */}
              <li>
                <NavLink
                  end
                  to="/descuentos"
                  className={({ isActive }) => getItemClass(isActive)}
                >
                  {({ isActive }) => (
                    <>
                      <div className={getIconWrapClass(isActive)}>
                        <svg
                          className={getIconClass(isActive)}
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M20.59 13.41 11 3.83a2 2 0 0 0-1.41-.58H4a2 2 0 0 0-2 2v5.59a2 2 0 0 0 .58 1.41l9.59 9.59a2 2 0 0 0 2.83 0l5.59-5.59a2 2 0 0 0 0-2.83Z" />
                          <circle cx="7.5" cy="7.5" r="1.5" />
                        </svg>
                      </div>
                      <span className={labelBase}>Descuentos</span>

                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-xl"
                          style={{
                            boxShadow:
                              "0 0 0 1px var(--color-accent-2), 0 18px 40px -22px var(--color-accent-2)",
                          }}
                        />
                      )}
                    </>
                  )}
                </NavLink>
              </li>
              <li>
                <NavLink
                  end
                  to="/configuracion-sitio"
                  className={({ isActive }) => getItemClass(isActive)}
                >
                  {({ isActive }) => (
                    <>
                      <div className={getIconWrapClass(isActive)}>
                        <svg
                          className={getIconClass(isActive)}
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <circle cx="13.5" cy="6.5" r="2.5" />
                          <circle cx="17.5" cy="13.5" r="2.5" />
                          <circle cx="8" cy="14" r="3" />
                          <path d="M2 12C2 6.48 6.48 2 12 2s10 4.48 10 10c0 4.42-3.58 8-8 8h-1.5a2.5 2.5 0 0 0-2.5 2.5" />
                        </svg>
                      </div>
                      <span className={labelBase}>Configuración del sitio web</span>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-xl"
                          style={{
                            boxShadow:
                              "0 0 0 1px var(--color-accent-2), 0 18px 40px -22px var(--color-accent-2)",
                          }}
                        />
                      )}
                    </>
                  )}
                </NavLink>
              </li>
              <li>
                <NavLink
                  end
                  to="/trazabilidad"
                  className={({ isActive }) => getItemClass(isActive)}
                >
                  {({ isActive }) => (
                    <>
                      <div className={getIconWrapClass(isActive)}>
                        <svg
                          className={getIconClass(isActive)}
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M3 3v18h18" />
                          <path d="m7 15 4-4 3 3 5-7" />
                          <circle cx="7" cy="15" r="1" />
                          <circle cx="11" cy="11" r="1" />
                          <circle cx="14" cy="14" r="1" />
                          <circle cx="19" cy="7" r="1" />
                        </svg>
                      </div>
                      <span className={labelBase}>Trazabilidad</span>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-xl"
                          style={{
                            boxShadow:
                              "0 0 0 1px var(--color-accent-2), 0 18px 40px -22px var(--color-accent-2)",
                          }}
                        />
                      )}
                    </>
                  )}
                </NavLink>
              </li>
            </ul>
          </div>
        </div>

        {/* Expand / collapse button */}
        <div className="pt-3 hidden lg:inline-flex 2xl:hidden justify-end mt-auto">
          <div className="w-12 pl-4 pr-3 py-2">
            <button
              className="text-gray-400 hover:text-gray-500 dark:text-gray-500 dark:hover:text-gray-400"
              onClick={() => setSidebarExpanded(!sidebarExpanded)}
            >
              <span className="sr-only">Expand / collapse sidebar</span>
              <svg
                className="shrink-0 fill-current text-gray-400 dark:text-gray-500 sidebar-expanded:rotate-180"
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 16 16"
              >
                <path d="M15 16a1 1 0 0 1-1-1V1a1 1 0 1 1 2 0v14a1 1 0 0 1-1 1ZM8.586 7H1a1 1 0 1 0 0 2h7.586l-2.793 2.793a1 1 0 1 0 1.414 1.414l4.5-4.5A.997.997 0 0 0 12 8.01M11.924 7.617a.997.997 0 0 0-.217-.324l-4.5-4.5a1 1 0 0 0-1.414 1.414L8.586 7M12 7.99a.996.996 0 0 0-.076-.373Z" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Sidebar;

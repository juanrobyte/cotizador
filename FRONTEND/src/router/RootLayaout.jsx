import React, { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import CookieConsent from "../components/CookieConsent";

export default function RootLayout() {
  const location = useLocation();

  useEffect(() => {
    if (window.gtag) {
      window.gtag("event", "page_view", {
        page_path: location.pathname + location.search,
        page_location: window.location.href,
        page_title: document.title,
      });
    }
  }, [location]);

  return (
    <>
      <Outlet />
      <CookieConsent />
    </>
  );
}

import React from "react";
import { createBrowserRouter } from "react-router-dom";
import RootLayout from "../router/RootLayaout.jsx";
import Home from "../Home";
import Planes from "../Planes";
import Nosotros from "../Nosotros";
import Contactanos from "../Contactanos";
import FormaParte from "../FormaParte";
import AsistenciaMedica from "../AsistenciaMedica";
import Blog from "../Blog";
import Terms from "../Terms";
import PrivacyPolicy from "../PrivacyPolicy";
import Products from "../Productos";
import App from "../App";
import Viajeros from "../Viajeros";
import Pagos from "../Pagos";
import Gracias from "../Gracias";
import ValidarVoucher from "../ValidarVoucher";
import ErrorPage from "../ErrorPage";

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <ErrorPage />,
    children: [
      {
        path: "/",
        element: <Home />,
      },
      {
        path: "/planes",
        element: <Planes />,
      },
      {
        path: "/Conocenos",
        element: <Nosotros />,
      },
      {
        path: "/conocenos",
        element: <Nosotros />,
      },
      {
        path: "/contactanos",
        element: <Contactanos />,
      },
      {
        path: "/forma-parte",
        element: <FormaParte />,
      },
      {
        path: "/asistencia-medica",
        element: <AsistenciaMedica />,
      },
      {
        path: "/blog",
        element: <Blog />,
      },
      {
        path: "/terms",
        element: <Terms />,
      },
      {
        path: "/terminos-condiciones",
        element: <Terms />,
      },
      {
        path: "/politicas-privacidad",
        element: <PrivacyPolicy />,
      },
      {
        path: "/productos",
        element: <Products />,
      },
      {
        path: "/Testing",
        element: <App />,
      },
      {
        path: "/Viajeros",
        element: <Viajeros />,
      },
      {
        path: "/pagos",
        element: <Pagos />,
      },
      {
        path: "/gracias",
        element: <Gracias />,
      },
      {
        path: "/validar-voucher",
        element: <ValidarVoucher />,
      },
      {
        path: "*",
        element: <ErrorPage variant="404" />,
      },
    ],
  },
]);

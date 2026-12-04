import React, { useEffect } from 'react';
import { Toaster } from 'sonner';
import {
  Routes,
  Route,
  Navigate,
  useLocation
} from 'react-router-dom';

import './css/style.css';

import './charts/ChartjsConfig';

// Import pages
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import RequireAuth from './utils/RequireAuth';
import Users from './pages/Users'
import Cotizaciones from './pages/Cotizaciones';
import CotizacionWizard from './pages/CotizacionWizard';
import Vouchers from './pages/Vouchers';
import Planes from './pages/Planes';
import Pagos from './pages/Pagos'
import Descuentos from './pages/Descuentos';
import Trazabilidad from './pages/Trazabilidad';
import ConfiguracionSitio from './pages/ConfiguracionSitio';

function App() {

  const location = useLocation();

  useEffect(() => {
    document.querySelector('html').style.scrollBehavior = 'auto'
    window.scroll({ top: 0 })
    document.querySelector('html').style.scrollBehavior = ''
  }, [location.pathname]); // triggered on route change

  return (
    <>
      <Toaster richColors closeButton position="top-right" />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<RequireAuth />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/users" element={<Users />} />
          <Route path="/cotizaciones" element={<Cotizaciones/>} />
          <Route path="/cotizaciones/nueva" element={<CotizacionWizard />} />
          <Route path="/cotizaciones/:id/continuar" element={<CotizacionWizard />} />
          <Route path="/vouchers" element={<Vouchers />} />
          <Route path="/planes" element={<Planes />} />
          <Route path="/pagos" element={<Pagos />} />
          <Route path="/descuentos" element={<Descuentos />} />
          <Route path="/trazabilidad" element={<Trazabilidad />} />
          <Route path="/configuracion-sitio" element={<ConfiguracionSitio />} />
          <Route path="/apariencia" element={<Navigate to="/configuracion-sitio" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;

import React from 'react';
import ReactDOM from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { ParallaxProvider } from 'react-scroll-parallax';
import { router } from './router';  
import './index.css';
import 'rsuite/dist/rsuite-no-reset.min.css';
import { SiteConfigProvider } from './siteConfig.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ParallaxProvider>
      <SiteConfigProvider>
        <RouterProvider router={router} />
      </SiteConfigProvider>
    </ParallaxProvider>
  </React.StrictMode>,
);

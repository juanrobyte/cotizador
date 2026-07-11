# Tu Marca Cotizador

Plataforma white label para cotizar, comparar y vender asistencias de viaje. El proyecto está organizado como monorepo con API, sitio público y BackOffice administrativo.

## Aplicaciones

- `BACKEND`: API REST en Node.js/Express con MySQL.
- `FRONTEND`: sitio público React/Vite para cotización, compra y validación de vouchers.
- `BACKOFFICE`: panel React/Vite para operación interna.

## Funcionalidades

- Cotizador por origen, destino, fechas, edades, cantidad de viajeros, contacto y cupón.
- Comparación de planes, coberturas, precios y proveedores operativos internos.
- Flujo público de viajeros, pago PayPal y confirmación de compra.
- Generación, envío, validación y descarga de voucher PDF.
- Recuperación de cotización anterior desde el navegador.
- Consentimiento de cookies y trazabilidad de eventos no bloqueante.
- BackOffice con dashboard, usuarios, permisos, cotizaciones, planes, descuentos, pagos, vouchers y analíticas.
- Wizard interno para cotizar, registrar viajeros, cargar comprobantes y emitir vouchers.

## Estructura

```text
cotizador/
├── BACKEND/      API, controladores, servicios, rutas y generación de PDF
├── FRONTEND/     Sitio público del cliente final
└── BACKOFFICE/   Panel administrativo interno
```

## Requisitos

- Node.js 20 o superior recomendado.
- npm.
- MySQL/MariaDB.
- Credenciales PayPal REST API si se habilitan pagos.
- Credenciales SMTP si se enviarán vouchers por correo.

## Instalación

```bash
cd BACKEND && npm install
cd ../FRONTEND && npm install
cd ../BACKOFFICE && npm install
```

Copia y completa las variables de entorno:

```bash
cp BACKEND/.env.example BACKEND/.env
cp FRONTEND/.env.example FRONTEND/.env
cp BACKOFFICE/.env.example BACKOFFICE/.env
```

## Variables De Entorno

- `BACKEND/.env.example`: base de datos, URL pública del frontend, PayPal, SMTP y JWT.
- `FRONTEND/.env.example`: URL del backend y client ID público de PayPal.
- `BACKOFFICE/.env.example`: URL de API administrativa incluyendo `/api`.

No commitear `.env` reales ni secretos.

## Desarrollo

Backend:

```bash
cd BACKEND
node app.js
```

Frontend público:

```bash
cd FRONTEND
npm run dev
```

BackOffice:

```bash
cd BACKOFFICE
npm run dev
```

Puertos por defecto:

- Backend: `9344`.
- Frontend: `5196`.
- BackOffice: revisar `BACKOFFICE/vite.config.js`.

## Cómo Funciona

El usuario cotiza desde el frontend público. La API calcula planes válidos según origen, destino, fechas, edades y reglas comerciales. Después el usuario selecciona un plan, registra viajeros, paga y recibe un voucher PDF por correo. El voucher también puede validarse desde la web mediante código o QR.

El BackOffice permite gestionar catálogos, planes, descuentos, usuarios, permisos, cotizaciones, pagos y vouchers. También incluye un wizard interno para que el equipo operativo cotice por el cliente, registre datos de viajeros, cargue comprobantes y emita el voucher.

El tracking registra eventos de navegación y cotización para analítica operativa. Si el tracking falla, no bloquea cotización, pago ni emisión de voucher.

## Voucher PDF

El PDF se genera con `pdfkit` y `qrcode`.

Endpoints principales:

- `GET /api/vouchers/:id/pdf`: PDF por `cotizacionId`.
- `GET /api/vouchers/codigo/:codigo/pdf`: PDF por código de voucher.
- `POST /api/vouchers/:id/send`: genera/envía voucher y adjunta PDF.
- `POST /api/vouchers/validar`: valida voucher.

El PDF incluye logo, datos del titular, contrato, viaje, plan, QR de validación y coberturas en páginas separadas.

## PayPal

El backend calcula el monto desde la cotización y no confía en montos enviados por frontend. Si la cotización está en COP u otra moneda, convierte a USD usando `tipocambio` para PayPal.

Configurar:

- `PAYPAL_ENV=sandbox|live`.
- `PAYPAL_CLIENT_ID`.
- `PAYPAL_CLIENT_SECRET`.
- `VITE_PAYPAL_CLIENT_ID`.

Con `sandbox` se debe pagar con cuentas sandbox.

## Marca Blanca

Textos visibles fueron preparados con el placeholder `Tu Marca`. Para cada cliente reemplazar:

- Nombre comercial y textos legales.
- Logos en `FRONTEND/src/static/` y `BACKOFFICE/src/images/`.
- Colores base en `FRONTEND/src/styles/Home.css`, `FRONTEND/src/styles/Pagos.css`, `FRONTEND/src/styles/Viajeros.css` y `BACKOFFICE/src/css/style.css`.
- Dominio público en `.env`, metadatos de `FRONTEND/index.html` y `FRONTEND_URL` del backend.
- Correos, teléfonos y enlaces sociales.

Algunos archivos de imagen conservan nombres heredados para no romper imports; reemplaza el contenido del asset por el logo de la marca final o renombra los imports si deseas limpiar nombres internos.

## Verificaciones

```bash
cd BACKEND
node --check app.js
node --check controllers/paypalController.js
node --check controllers/vouchersController.js
node --check services/trackingService.js
node --check services/voucherPdfService.js

cd ../FRONTEND
npm run build

cd ../BACKOFFICE
npm run build
```

Después de builds locales, no conservar `FRONTEND/dist` ni `BACKOFFICE/dist` en el repositorio.

## Despliegue Orientativo Con PM2

```bash
pm2 start app.js --name cotizador-backend --cwd /ruta/al/cotizador/BACKEND
pm2 start npm --name cotizador-frontend --cwd /ruta/al/cotizador/FRONTEND -- run dev -- --host 0.0.0.0 --port 5196
pm2 start npm --name cotizador-backoffice --cwd /ruta/al/cotizador/BACKOFFICE -- run dev -- --host 0.0.0.0
```

Para producción se recomienda servir los builds de Vite con Nginx o un servidor estático y dejar PM2 solo para el backend.

## Seguridad

- No guardar datos completos de tarjetas, CVV ni credenciales PayPal.
- PayPal procesa el pago; el sistema conserva referencias transaccionales.
- Tracking sanitiza datos sensibles y usa hashes para email/teléfono cuando aplica.
- Las cookies se usan para experiencia, recuperación y consentimiento.
- Revisar CORS para producción.

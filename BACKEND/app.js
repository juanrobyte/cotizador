require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

const paisesRoutes = require("./routes/paises");
const planesRoutes = require("./routes/planes");
const cotizacionesRoutes = require("./routes/cotizaciones");
const pagosRoutes = require("./routes/pagos");
const paypalRoutes = require("./routes/paypal");
const trackingRoutes = require("./routes/tracking");
const monedasRoutes = require("./routes/monedas");
const vouchersRoutes = require("./routes/vouchers");
const authRoutes = require("./routes/auth");
const usersRoutes = require("./routes/users");
const cotizacionesAdminRoutes = require("./routes/cotizacionesAdmin");
const vouchersAdminRoutes = require("./routes/vouchersAdmin");
const planesAdminRoutes = require("./routes/planesAdmin");
const descuentosAdminRoutes = require("./routes/descuentosAdmin");
const pagosAdminRoutes = require("./routes/pagosAdmin");
const dashboardAdminRoutes = require("./routes/dashboardAdmin");
const siteConfigRoutes = require("./routes/siteConfig");

const app = express();
const PORT = process.env.PORT || 9344;
const HOST = process.env.HOST || "0.0.0.0";
// Apache terminates HTTPS and connects through the loopback interface.
app.set("trust proxy", "loopback");

// ✅ Ruta absoluta fija a /backend/uploads
const UPLOADS_DIR = path.join(__dirname, "uploads");

// ✅ CORS (si quieres permitir varios orígenes, ajusta "origin")
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

// ✅ Subir límite del body para evitar PayloadTooLargeError
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

/**
 * ✅ IMPORTANTE:
 * Sirve uploads ANTES de rutas o cualquier fallback SPA.
 * fallthrough:false evita que un 404 en uploads caiga a otro handler y termine devolviendo HTML 200.
 */

app.use(
  "/uploads",
  express.static(UPLOADS_DIR, {
    fallthrough: false,
    etag: true,
    maxAge: "1h",
    setHeaders: (res) => {
      // útil para evitar sorpresas de cache al estar probando
      res.setHeader("Cache-Control", "no-cache");
    },
  })
);


// ✅ API routes
app.use("/api", paisesRoutes);
app.use("/api", planesRoutes);
app.use("/api", cotizacionesRoutes);
app.use("/api", pagosRoutes);
app.use("/api", paypalRoutes);
app.use("/api", trackingRoutes);
app.use("/api", monedasRoutes);
app.use("/api", siteConfigRoutes);
app.use("/api/vouchers", vouchersRoutes);
app.use("/api/auth", authRoutes);
app.use("/api", usersRoutes);
app.use("/api", cotizacionesAdminRoutes);
app.use("/api", vouchersAdminRoutes);
app.use("/api", planesAdminRoutes);
app.use("/api", descuentosAdminRoutes);
app.use("/api", pagosAdminRoutes);
app.use("/api", dashboardAdminRoutes);


// ✅ Manejo explícito de errores de uploads (evita respuestas HTML)
app.use((err, req, res, next) => {
  if (err && err.code === "ENOENT" && req.originalUrl.startsWith("/uploads/")) {
    return res.status(404).send("Not found");
  }
  if (err && req.originalUrl.startsWith("/uploads/")) {
    return res.status(500).send("Upload error");
  }
  console.error("Unhandled API error:", err);
  return res.status(err?.status || 500).json({
    ok: false,
    error: err?.message || "Error interno",
  });
});

// ✅ Si no existe la ruta (y NO es uploads), responde JSON en vez de HTML
app.use((req, res) => {
  res.status(404).json({ ok: false, error: "Ruta no encontrada" });
});

app.listen(PORT, HOST, () => {
  console.log(`Server is running on port ${PORT}`);
});

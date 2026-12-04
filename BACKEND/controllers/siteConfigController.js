const { getVisualConfig, saveVisualConfig } = require("../services/siteConfigService");

exports.getPublicSiteConfig = async (req, res) => {
  try { res.set("Cache-Control", "no-store").json({ ok: true, config: await getVisualConfig() }); }
  catch (e) { console.error("getPublicSiteConfig error:", e); res.status(500).json({ ok: false, error: "No se pudo obtener la configuracion visual" }); }
};

exports.getSiteConfigAdmin = async (req, res) => {
  try { res.set("Cache-Control", "no-store").json({ ok: true, config: await getVisualConfig() }); }
  catch (e) { console.error("getSiteConfigAdmin error:", e); res.status(500).json({ ok: false, error: "No se pudo obtener la configuracion visual" }); }
};

exports.saveSiteConfigAdmin = async (req, res) => {
  try { res.json({ ok: true, config: await saveVisualConfig(req.body?.config || req.body || {}) }); }
  catch (e) { res.status(e.status === 400 ? 400 : 500).json({ ok: false, error: e.status === 400 ? e.message : "No se pudo guardar la configuración visual" }); }
};

exports.uploadSiteAssetAdmin = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ ok: false, error: "Archivo requerido" });
    res.json({ ok: true, url: `/uploads/site/${req.file.filename}`, file: { name: req.file.filename, original_name: req.file.originalname, mime: req.file.mimetype, size: req.file.size } });
  } catch (e) { console.error("uploadSiteAssetAdmin error:", e); res.status(500).json({ ok: false, error: "No se pudo subir el archivo" }); }
};

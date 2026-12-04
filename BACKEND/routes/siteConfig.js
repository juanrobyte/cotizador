const express = require("express");
const router = express.Router();
const { authenticateToken, authorizeRoles } = require("../middlewares/auth");
const uploadSiteAsset = require("../middlewares/uploadSiteAsset");
const c = require("../controllers/siteConfigController");

router.get("/site-config", c.getPublicSiteConfig);
router.get("/site-config_admin", authenticateToken, authorizeRoles(1), c.getSiteConfigAdmin);
router.put("/site-config_admin", authenticateToken, authorizeRoles(1), c.saveSiteConfigAdmin);
router.post("/site-config_admin/assets", authenticateToken, authorizeRoles(1), uploadSiteAsset.single("file"), c.uploadSiteAssetAdmin);

module.exports = router;

const express = require("express");
const router = express.Router();
const tracking = require("../controllers/trackingController");
const { authenticateToken } = require("../middlewares/auth");
const { requirePermission } = require("../middlewares/permissions");

router.post("/tracking/session/start", tracking.startTrackingSession);
router.post("/tracking/event", tracking.postTrackingEvent);
router.patch("/tracking/session/:sessionUid", tracking.patchTrackingSession);
router.get("/tracking/session/:sessionUid/recover", tracking.recoverTrackingSession);
router.post("/tracking/consent", tracking.postCookieConsent);

router.get("/tracking_admin/summary", authenticateToken, requirePermission("tracking.view"), tracking.adminSummary);
router.get("/tracking_admin/funnel", authenticateToken, requirePermission("tracking.view"), tracking.adminFunnel);
router.get("/tracking_admin/sessions", authenticateToken, requirePermission("tracking.view"), tracking.adminSessions);
router.get("/tracking_admin/sessions/:id", authenticateToken, requirePermission("tracking.view"), tracking.adminSessionDetail);
router.get("/tracking_admin/cotizaciones/:id/timeline", authenticateToken, requirePermission("tracking.view"), tracking.adminCotizacionTimeline);

module.exports = router;

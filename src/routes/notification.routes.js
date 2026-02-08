const router = require("express").Router();
const controller = require("../controllers/notification.controller");
const { verifyToken, authorize } = require("../middleware/auth.middleware");

// All authenticated users (including admins/managers) can read their notifications
router.get("/me", verifyToken, controller.getMyNotifications);
router.patch("/:id/read", verifyToken, controller.markAsRead);
router.patch("/read-all", verifyToken, controller.markAllAsRead);

// Creating notifications - restrict to MANAGER and above
router.post("/", verifyToken, authorize("MANAGER"), controller.createNotification);

module.exports = router;


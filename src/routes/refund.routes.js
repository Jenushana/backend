const router = require("express").Router();
const controller = require("../controllers/refund.controller");
const { verifyToken, authorize } = require("../middleware/auth.middleware");

// User Routes
router.post("/request", verifyToken, controller.requestRefund);
router.get("/my-refunds", verifyToken, controller.getByUser);

// Manager/Admin Routes
router.get("/", verifyToken, authorize("MANAGER"), controller.getAll);
router.get("/:id", verifyToken, authorize("MANAGER"), controller.getById);
router.put("/:id/status", verifyToken, authorize("MANAGER"), controller.updateStatus);
router.put("/settings/config", verifyToken, authorize("MANAGER"), controller.updateSettings);

module.exports = router;

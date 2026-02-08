const router = require("express").Router();
const controller = require("../controllers/refundTracking.controller");
const { verifyToken, authorize } = require("../middleware/auth.middleware");

// Manager/Admin can view refund tracking timeline
router.get("/refund/:refundId", verifyToken, authorize("MANAGER"), controller.getByRefundId);

module.exports = router;


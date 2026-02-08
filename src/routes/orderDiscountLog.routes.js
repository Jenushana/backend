const router = require("express").Router();
const controller = require("../controllers/orderDiscountLog.controller");
const { verifyToken, authorize } = require("../middleware/auth.middleware");

router.get("/", verifyToken, authorize("MANAGER"), controller.getAll);
router.get("/order/:orderId", verifyToken, controller.getByOrderId);
router.get("/user/:userId", verifyToken, authorize("MANAGER"), controller.getByUserId);

module.exports = router;

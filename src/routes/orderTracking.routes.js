const router = require("express").Router();
const controller = require("../controllers/orderTracking.controller");
const { verifyToken, authorize } = require("../middleware/auth.middleware");

router.post("/", verifyToken, authorize("MANAGER"), controller.save);
router.put("/:id", verifyToken, authorize("MANAGER"), controller.update);
router.get("/", verifyToken, authorize("MANAGER"), controller.getAll);
router.get("/:id", verifyToken, authorize("MANAGER"), controller.getById);
// Allow both customers and managers to view an order's tracking timeline
router.get("/order/:orderId", verifyToken, authorize("USER"), controller.getByOrderId);
router.get("/filter/date", verifyToken, authorize("MANAGER"), controller.getByDateRange);
router.get("/status/:status", verifyToken, authorize("MANAGER"), controller.getByOrderStatus);
router.delete("/:id", verifyToken, authorize("DEVELOPER"), controller.delete);

module.exports = router;

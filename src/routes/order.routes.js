const router = require("express").Router();
const controller = require("../controllers/order.controller");
const { verifyToken, authorize } = require("../middleware/auth.middleware");

router.post("/", verifyToken, authorize("USER"), controller.save);
router.put("/:id", verifyToken, authorize("USER"), controller.update);
router.get("/", verifyToken, authorize("MANAGER"), controller.getAll);
router.get("/:id", verifyToken, authorize("MANAGER"), controller.getById);
router.get("/status/:status", verifyToken, authorize("MANAGER"), controller.getByStatus);
router.get("/filter/date", verifyToken, authorize("MANAGER"), controller.getByDateRange);
router.get("/user/:userId", verifyToken, authorize("USER"), controller.getByUserId);
router.delete("/:id", verifyToken, authorize("DEVELOPER"), controller.delete);

module.exports = router;

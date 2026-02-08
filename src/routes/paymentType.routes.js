const router = require("express").Router();
const controller = require("../controllers/paymentType.controller");
const { verifyToken, authorize } = require("../middleware/auth.middleware");

router.post("/", verifyToken, authorize("MANAGER"), controller.save);
router.put("/:id", verifyToken, authorize("MANAGER"), controller.update);
router.get("/", controller.getAll);
router.get("/:id", controller.getById);
router.delete("/:id", verifyToken, authorize("DEVELOPER"), controller.delete);

module.exports = router;

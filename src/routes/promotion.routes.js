const router = require("express").Router();
const controller = require("../controllers/promotion.controller");
const { verifyToken, authorize } = require("../middleware/auth.middleware");
const { upload } = require("../config/cloudinary");

router.post("/", verifyToken, authorize("MANAGER"), upload.single("promotionImg"), controller.save);
router.put("/:id", verifyToken, authorize("MANAGER"), upload.single("promotionImg"), controller.update);
router.get("/", controller.getAll);
router.get("/:id", controller.getById);
router.get("/level/:level", controller.getByLevel);
router.get("/order/:order", controller.getByOrder);
router.delete("/:id", verifyToken, authorize("MANAGER"), controller.delete);

module.exports = router;

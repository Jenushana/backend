const router = require("express").Router();
const controller = require("../controllers/offer.controller");
const { verifyToken, authorize } = require("../middleware/auth.middleware");
const { upload } = require("../config/cloudinary");

router.post("/", verifyToken, authorize("MANAGER"), upload.single("bannerImg"), controller.save);
router.put("/:id", verifyToken, authorize("MANAGER"), upload.single("bannerImg"), controller.update);
router.get("/", controller.getAll);
router.get("/:id", controller.getById);
router.get("/offer-type/:typeId", controller.getByOfferTypeId);
router.get("/product/:productId", controller.getByProductId);
router.delete("/:id", verifyToken, authorize("MANAGER"), controller.delete);

module.exports = router;

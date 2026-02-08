const router = require("express").Router();
const controller = require("../controllers/product.controller");
const { verifyToken, authorize } = require("../middleware/auth.middleware");
const { upload } = require("../config/cloudinary");

router.post("/", verifyToken, authorize("MANAGER"), upload.none(), controller.save);
router.put("/:id", verifyToken, authorize("MANAGER"), upload.none(), controller.update);
router.get("/", controller.getAll);
router.get("/paginated", controller.getAllPaginated);
router.get("/:id", controller.getById);
router.get("/search/query", controller.search);
router.get("/brand/:brandId", controller.getByBrand);
router.get("/category/:categoryId", controller.getByCategory);
router.get("/price/range", controller.getByPriceRange);
router.delete("/:id", verifyToken, authorize("MANAGER"), controller.delete);

// Image routes - Managing individual images
router.post("/:productId/images", verifyToken, authorize("MANAGER"), upload.single("image"), controller.saveImage);
router.put("/images/:imageId", verifyToken, authorize("MANAGER"), upload.single("image"), controller.updateImage);
router.delete("/images/:imageId", verifyToken, authorize("MANAGER"), controller.deleteImage);

module.exports = router;

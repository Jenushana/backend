const router = require("express").Router();
const controller = require("../controllers/brand.controller");
const { verifyToken, authorize } = require("../middleware/auth.middleware");
const { upload } = require("../config/cloudinary");

router.post("/", verifyToken, authorize("MANAGER"), upload.single("brandImg"), controller.save);
router.put("/:id", verifyToken, authorize("MANAGER"), upload.single("brandImg"), controller.update);
router.get("/", controller.getAll);
router.get("/:id", controller.getById);
router.get("/search/query", controller.search);
router.delete("/:id", verifyToken, authorize("MANAGER"), controller.delete);

module.exports = router;

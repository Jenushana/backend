const router = require("express").Router();
const controller = require("../controllers/settings.controller");
const { verifyToken, authorize } = require("../middleware/auth.middleware");
const { upload } = require("../config/cloudinary");

// Admin/Manager/Developer settings access
router.get("/", verifyToken, authorize("MANAGER"), controller.getSettings);
router.put("/shop", verifyToken, authorize("MANAGER"), controller.updateShopDetails);
router.put("/store-settings", verifyToken, authorize("MANAGER"), controller.updateStoreSettings);

// Shop logo upload
router.post(
    "/logo",
    verifyToken,
    authorize("MANAGER"),
    upload.single("logo"),
    controller.uploadLogo
);

module.exports = router;


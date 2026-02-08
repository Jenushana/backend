const router = require("express").Router();
const controller = require("../controllers/stockLog.controller");
const { verifyToken, authorize } = require("../middleware/auth.middleware");
const { upload } = require("../config/cloudinary");

router.get("/", verifyToken, authorize("MANAGER"), controller.getAll);
router.get("/paginated", verifyToken, authorize("MANAGER"), controller.getPaginated);
router.get("/pending", verifyToken, authorize("ADMIN"), controller.getPendingApprovals);
router.post("/adjust", verifyToken, authorize("MANAGER"), upload.single("evidencePhoto"), controller.adjustStock);
router.patch("/approve/:id", verifyToken, authorize("ADMIN"), controller.approveRemoval);

module.exports = router;

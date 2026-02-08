const express = require("express");
const router = express.Router();
const controller = require("../controllers/coupon.controller");
const { verifyToken, authorize } = require("../middleware/auth.middleware");

router.get("/", verifyToken, authorize("MANAGER", "ADMIN"), controller.getAll);
router.get("/:id", verifyToken, authorize("MANAGER", "ADMIN"), controller.getById);
router.post("/", verifyToken, authorize("MANAGER", "ADMIN"), controller.save);
router.put("/:id", verifyToken, authorize("MANAGER", "ADMIN"), controller.update);
router.delete("/:id", verifyToken, authorize("MANAGER", "ADMIN"), controller.delete);

router.post("/validate", verifyToken, controller.validate);

module.exports = router;

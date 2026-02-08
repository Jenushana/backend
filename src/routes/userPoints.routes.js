const router = require("express").Router();
const controller = require("../controllers/userPoints.controller");
const { verifyToken, authorize } = require("../middleware/auth.middleware");

router.get("/user/:userId", verifyToken, authorize("USER"), controller.getByUserId);
router.put("/user/:userId", verifyToken, authorize("DEVELOPER"), controller.updatePoints);

module.exports = router;

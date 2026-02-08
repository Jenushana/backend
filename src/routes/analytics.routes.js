const router = require("express").Router();
const controller = require("../controllers/analytics.controller");
const { verifyToken, authorize } = require("../middleware/auth.middleware");

// Manager/Admin/Developer analytics
router.get("/summary", verifyToken, authorize("MANAGER"), controller.getSummary);

module.exports = router;


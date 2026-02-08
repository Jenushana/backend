const router = require("express").Router();
const controller = require("../controllers/dashboard.controller");
const { verifyToken, authorize } = require("../middleware/auth.middleware");

// Manager/Admin dashboard summary
router.get("/summary", verifyToken, authorize("MANAGER"), controller.getSummary);

module.exports = router;


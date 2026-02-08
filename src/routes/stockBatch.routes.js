const express = require("express");
const router = express.Router();
const stockBatchController = require("../controllers/stockBatch.controller");
// Assuming there's some auth middleware, but I'll check other routes first.

const { verifyToken, authorize } = require("../middleware/auth.middleware");

router.post("/", verifyToken, authorize("MANAGER"), stockBatchController.addBatch);
router.get("/", verifyToken, authorize("MANAGER"), stockBatchController.getAll);
router.get("/product/:productId", verifyToken, authorize("MANAGER"), stockBatchController.getByProductId);
router.put("/:id", verifyToken, authorize("MANAGER"), stockBatchController.update);
router.delete("/:id", verifyToken, authorize("MANAGER"), stockBatchController.delete);


module.exports = router;

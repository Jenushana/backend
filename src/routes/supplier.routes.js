const router = require("express").Router();
const controller = require("../controllers/supplier.controller");
const { verifyToken, authorize } = require("../middleware/auth.middleware");

router.post("/", verifyToken, authorize("MANAGER"), controller.save);
router.put("/:id", verifyToken, authorize("MANAGER"), controller.update);
router.get("/", controller.getAll);
router.get("/:id", controller.getById);
router.get("/search/query", controller.search);
router.delete("/:id", verifyToken, authorize("MANAGER"), controller.delete);

module.exports = router;

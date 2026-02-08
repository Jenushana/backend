const router = require("express").Router();
const controller = require("../controllers/shippingAddress.controller");
const { verifyToken } = require("../middleware/auth.middleware");

// All routes require authentication
router.use(verifyToken);

router.post("/", controller.save);
router.put("/:id", controller.update);
router.get("/my-addresses", controller.getByUser);
router.get("/:id", controller.getById);
router.delete("/:id", controller.delete);

module.exports = router;

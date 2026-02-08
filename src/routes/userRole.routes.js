const router = require("express").Router();
const controller = require("../controllers/userRole.controller");

router.post("/", controller.save);
router.put("/:id", controller.update);
router.get("/", controller.getAll);
router.get("/:id", controller.getById);
router.delete("/:id", controller.delete);

module.exports = router;

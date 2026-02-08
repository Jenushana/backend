const router = require("express").Router();
const controller = require("../controllers/user.controller");
const { verifyToken, authorize } = require("../middleware/auth.middleware");
const { upload } = require("../config/cloudinary");

router.post("/register", controller.register);
router.post("/login", controller.login);
router.post("/verify-email-otp", controller.verifyEmailOtp);
router.post("/forgot-password", controller.forgotPassword);
router.post("/reset-password", controller.resetPassword);

router.put("/:id", controller.updateUser);
router.get("/", controller.getAll);
router.get("/:id", controller.getById);
router.get("/email/:email", controller.getByEmail);
router.delete("/:id", controller.deleteUser);

// Upload / update user profile image
router.post(
  "/:id/profile-image",
  verifyToken,
  authorize("USER"),
  upload.single("image"),
  controller.updateProfileImage
);

module.exports = router;

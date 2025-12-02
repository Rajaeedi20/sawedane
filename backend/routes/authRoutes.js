const router = require("express").Router();
const auth = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

router.post("/register", auth.register);
router.get("/verify-email/:token", auth.verifyEmail);

router.post("/login", auth.login);
router.post("/verify-2fa", auth.verify2FA);

router.get("/profile", protect, auth.getProfile);
router.put("/profile", protect, auth.updateProfile);

module.exports = router;

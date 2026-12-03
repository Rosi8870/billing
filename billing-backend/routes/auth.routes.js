const router = require("express").Router();
const auth = require("../controllers/auth.controller");
const authMiddleware = require("../middleware/authMiddleware");

router.post("/register", auth.register);
router.post("/login", auth.login);
router.get("/me", authMiddleware, auth.me);
router.post("/change-password", authMiddleware, auth.changePassword);
router.get("/users", authMiddleware, authMiddleware.requireRole("admin"), auth.listUsers);
router.post("/users", authMiddleware, authMiddleware.requireRole("admin"), auth.createStaff);
router.delete("/users/:id", authMiddleware, authMiddleware.requireRole("admin"), auth.deleteUser);

module.exports = router;

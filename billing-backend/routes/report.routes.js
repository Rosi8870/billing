const router = require("express").Router();
const report = require("../controllers/report.controller");
const auth = require("../middleware/authMiddleware");

router.use(auth);

router.get("/daily", report.dailySales);
router.get("/monthly", report.monthlySales);
router.get("/top-products", report.topProducts);

module.exports = router;

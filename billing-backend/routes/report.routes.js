const router = require("express").Router();
const report = require("../controllers/report.controller");
const auth = require("../middleware/authMiddleware");

router.use(auth);

router.get("/daily", report.dailySales);
router.get("/monthly", report.monthlySales);
router.get("/top-products", report.topProducts);
router.get("/payment-summary", report.paymentSummary);
router.get("/profit-summary", report.profitSummary);
router.get("/overview", report.overview);

module.exports = router;

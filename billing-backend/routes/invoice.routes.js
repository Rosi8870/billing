const router = require("express").Router();
const controller = require("../controllers/invoice.controller");
const auth = require("../middleware/authMiddleware");

router.use(auth);

router.post("/", controller.createInvoice);
router.get("/", controller.getInvoices);
router.get("/:id", controller.getInvoiceById);
router.get("/:id/pdf", controller.downloadInvoicePDF);
router.put("/:id/status", controller.updateStatus);
router.post("/:id/return", controller.returnInvoice);
router.post("/:id/payment", controller.recordPayment);
router.delete("/:id", auth.requireRole("admin"), controller.deleteInvoice);

module.exports = router;

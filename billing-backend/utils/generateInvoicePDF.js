const PDFDocument = require("pdfkit");
const Settings = require("../models/Settings");

module.exports = async function generateInvoicePDF(invoice, res) {
  const settings = await Settings.findOne() || {
    businessName: "BillPro Inc.",
    address: "123 Business Street, Tech City",
    phone: "+1 234 567 890",
    email: "contact@billpro.com",
    gstNumber: "GSTIN123456789"
  };

  const doc = new PDFDocument({ size: "A4", margin: 40 });

  /* ---------------- RESPONSE ---------------- */
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `inline; filename=invoice-${invoice.invoiceNumber}.pdf`
  );

  doc.pipe(res);

  /* ---------------- HELPERS ---------------- */
  const drawLine = (y) => {
    doc
      .strokeColor("#cccccc")
      .lineWidth(1)
      .moveTo(40, y)
      .lineTo(555, y)
      .stroke();
  };

  const currency = (v) => `Rs. ${Number(v || 0).toFixed(2)}`;

  /* ---------------- HEADER ---------------- */
  doc
    .font("Helvetica-Bold")
    .fontSize(14)
    .text(settings.businessName, 40, 40);

  doc
    .font("Helvetica")
    .fontSize(9)
    .text(settings.address)
    .text(`Phone: ${settings.phone}`)
    .text(`Email: ${settings.email}`)
    .text(`GSTIN: ${settings.gstNumber}`);

  const hasGst = (invoice.gstTotal || 0) > 0;
  doc
    .font("Helvetica-Bold")
    .fontSize(18)
    .text(hasGst ? "TAX INVOICE" : "INVOICE", 400, 40, { align: "right" });

  doc
    .font("Helvetica")
    .fontSize(9)
    .text(`Invoice No: ${invoice.invoiceNumber}`, 400, 65, { align: "right" })
    .text(
      `Date: ${new Date(invoice.createdAt).toLocaleDateString()}`,
      400,
      80,
      { align: "right" }
    );

  drawLine(110);

  /* ---------------- BILL TO ---------------- */
  doc
    .font("Helvetica-Bold")
    .fontSize(10)
    .text("Bill To", 40, 125);

  doc
    .font("Helvetica")
    .fontSize(10)
    .text(invoice.customer?.name || "Walk-in Customer", 40, 140);

  let billToY = 155;
  if (invoice.customer?.phone) {
    doc.text(`Phone: ${invoice.customer.phone}`, 40, billToY);
    billToY += 15;
  }
  if (invoice.customer?.gstNumber) {
    doc.text(`GSTIN: ${invoice.customer.gstNumber}`, 40, billToY);
  }

  /* ---------------- TABLE HEADER ---------------- */
  let tableY = 190;

  doc.font("Helvetica-Bold").fontSize(10);
  doc.text("Item", 40, tableY);
  doc.text("Qty", 260, tableY, { width: 40, align: "right" });
  doc.text("Rate", 310, tableY, { width: 70, align: "right" });
  if (hasGst) {
    doc.text("GST %", 390, tableY, { width: 50, align: "right" });
  }
  doc.text("Amount", 450, tableY, { width: 90, align: "right" });

  drawLine(tableY + 15);

  /* ---------------- TABLE ROWS ---------------- */
  doc.font("Helvetica").fontSize(10);

  let rowY = tableY + 25;
  const rowHeight = 20;

  invoice.items.forEach((item) => {
    if (rowY > 700) {
      doc.addPage();
      rowY = 50;
    }

    doc.text(item.name, 40, rowY, { width: 200 });
    doc.text(String(item.quantity), 260, rowY, { width: 40, align: "right" });
    doc.text(currency(item.price), 310, rowY, { width: 70, align: "right" });
    if (hasGst) {
      doc.text(`${item.gstPercent}%`, 390, rowY, { width: 50, align: "right" });
    }
    doc.text(currency(item.total), 450, rowY, { width: 90, align: "right" });

    rowY += rowHeight;
  });

  if (rowY > 680) {
    doc.addPage();
    rowY = 50;
  }

  drawLine(rowY);

  /* ---------------- TOTALS ---------------- */
  const totalsY = rowY + 20;
  const totalsX = 350;
  let offsetY = 0;

  doc.font("Helvetica").fontSize(10);

  doc.text("Subtotal", totalsX, totalsY + offsetY);
  doc.text(currency(invoice.subTotal), totalsX + 120, totalsY + offsetY, {
    align: "right",
  });
  offsetY += 15;

  if (invoice.discountAmount > 0) {
    doc.text(`Discount (${invoice.discountPercent || 0}%)`, totalsX, totalsY + offsetY);
    doc.text(`-${currency(invoice.discountAmount)}`, totalsX + 120, totalsY + offsetY, {
      align: "right",
    });
    offsetY += 15;
  }

  if (hasGst) {
    doc.text("GST", totalsX, totalsY + offsetY);
    doc.text(currency(invoice.gstTotal), totalsX + 120, totalsY + offsetY, {
      align: "right",
    });
    offsetY += 15;
  }

  drawLine(totalsY + offsetY + 5);

  doc.font("Helvetica-Bold").fontSize(12);
  doc.text("Grand Total", totalsX, totalsY + offsetY + 15);
  doc.text(currency(invoice.grandTotal), totalsX + 120, totalsY + offsetY + 15, {
    align: "right",
  });

  if (invoice.paymentMethod) {
    doc.font("Helvetica").fontSize(9).fillColor("#444444");
    doc.text(`Payment Mode: ${invoice.paymentMethod}`, 40, totalsY + offsetY + 17);
  }

  /* ---------------- FOOTER ---------------- */
  const footerBase =
    settings.receiptFooter || "This is a computer-generated invoice. No signature required.";
  const footerText = settings.whiteLabel ? footerBase : `${footerBase}  |  Powered by SoftGenz`;
  doc
    .fontSize(9)
    .font("Helvetica")
    .fillColor("#666666")
    .text(footerText, 40, 780, { align: "center", width: 515 });

  doc.end();
};

// src/utils/generateInvoice.js
const PDFDocument = require("pdfkit");

/**
 * Generate invoice PDF buffer for an order
 * @param {Object} order - Sequelize order instance (with orderItems + product)
 * @returns {Promise<Buffer>}
 */
async function generateInvoiceBuffer(order) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50 });

      const chunks = [];
      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", (err) => reject(err));

      // ---------- HEADER ----------
      doc
        .fontSize(20)
        .text(process.env.SHOP_NAME || "Your Store Name", { align: "center" })
        .moveDown(0.5);

      doc
        .fontSize(12)
       
        .text(`Invoice #: ${order.id}`, { align: "right" })
        .text(`Date: ${new Date().toLocaleDateString("en-IN")}`, {
          align: "right",
        })
        .moveDown(1);

      // ---------- CUSTOMER INFO ----------
      doc.fontSize(12).text("Bill To:", { underline: true }).moveDown(0.3);

      const customerName = `${order.firstName || ""} ${order.lastName || ""}`.trim();
      doc.text(customerName || "Customer");
      if (order.address) doc.text(order.address);
      if (order.fullAddress) doc.text(order.fullAddress);
      if (order.townOrCity || order.pinCode) {
        doc.text(`${order.townOrCity || ""} - ${order.pinCode || ""}`);
      }
      if (order.state || order.country) {
        doc.text(`${order.state || ""}, ${order.country || ""}`);
      }
      if (order.mobileNumber) doc.text(`Phone: ${order.mobileNumber}`);
      if (order.emailAddress) doc.text(`Email: ${order.emailAddress}`);
      doc.moveDown(1);

      // ---------- TABLE HEADER ----------
      doc
        .fontSize(12)
        .text("Item", 50, doc.y, { continued: true })
        .text("Qty", 280, doc.y, { continued: true })
        .text("Price", 330, doc.y, { continued: true })
        .text("Total", 420, doc.y);

      doc
        .moveTo(50, doc.y + 5)
        .lineTo(550, doc.y + 5)
        .stroke()
        .moveDown(0.7);

      // ---------- TABLE ROWS ----------
      const items = Array.isArray(order.orderItems) ? order.orderItems : [];
      let grandTotal = 0;

      items.forEach((it) => {
        const prod = it.product || {};
        const name = prod.name || `Product ${it.productId || ""}`;
        const qty = it.quantity || 1;
        const price = it.priceAtPurchase != null ? parseFloat(it.priceAtPurchase) : 0;
        const lineTotal = qty * price;
        grandTotal += lineTotal;

        const currentY = doc.y;
        doc
          .fontSize(11)
          .text(name, 50, currentY, { width: 220 })
          .text(qty.toString(), 280, currentY, { width: 40 })
          .text(`Rs${price.toFixed(2)}`, 330, currentY, { width: 80 })
          .text(`Rs${lineTotal.toFixed(2)}`, 420, currentY, { width: 80 })
          .moveDown(0.5);
      });

      doc.moveDown(0.5);
      doc
        .moveTo(50, doc.y)
        .lineTo(550, doc.y)
        .stroke()
        .moveDown(0.7);

      // ---------- TOTAL ----------
      doc
        .fontSize(12)
        .text("Grand Total:", 330, doc.y, { continued: true })
        .text(`Rs${grandTotal.toFixed(2)}`, 430, doc.y);

      doc.moveDown(2);
      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = generateInvoiceBuffer;

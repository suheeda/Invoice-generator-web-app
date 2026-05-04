const express     = require("express");
const router      = express.Router();
const Invoice     = require("../models/Invoice");
const PDFDocument = require("pdfkit");

// ── Helpers ───────────────────────────────────────────────────────────────────
async function generateInvoiceNumber() {
  const year   = new Date().getFullYear();
  const count  = await Invoice.countDocuments();
  const padded = String(count + 1).padStart(4, "0");
  return `INV-${year}-${padded}`;
}

function formatDate(d) {
  return new Date(d).toLocaleDateString("en-IN", {
    year: "numeric", month: "long", day: "numeric",
  });
}

function fmtINR(n) {
  return "Rs. " + parseFloat(n || 0).toFixed(2);
}

function getHealthInsights(totalCalories, totalProtein) {
  let rating, starsFilled, suggestion, proteinLabel;

  if (totalCalories < 400) {
    rating = "Light Meal";  starsFilled = 5;
    suggestion = "Great for weight management";
  } else if (totalCalories <= 800) {
    rating = "Balanced";    starsFilled = 4;
    suggestion = "Well-balanced meal choice";
  } else {
    rating = "Heavy Meal";  starsFilled = 3;
    suggestion = "Consider adding a low-calorie side";
  }

  if (totalProtein >= 40)      proteinLabel = "High Protein";
  else if (totalProtein >= 20) proteinLabel = "Moderate Protein";
  else                         proteinLabel = "Low Protein";

  // ASCII stars — Helvetica cannot render unicode ★ reliably
  const starsStr = "****".slice(0, starsFilled) + "----".slice(0, 5 - starsFilled);
  return { rating, starsStr, starsFilled, suggestion, proteinLabel };
}

// ── GET all invoices ──────────────────────────────────────────────────────────
router.get("/", async (req, res) => {
  try {
    const invoices = await Invoice.find()
      .select("invoiceNumber customer invoiceDate grandTotal createdAt")
      .sort({ createdAt: -1 });
    res.json(invoices);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET single invoice ────────────────────────────────────────────────────────
router.get("/:id", async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });
    res.json(invoice);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── POST create invoice ───────────────────────────────────────────────────────
router.post("/", async (req, res) => {
  try {
    const invoiceNumber = await generateInvoiceNumber();
    const invoiceDate   = new Date();
    const dueDate       = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000);

    const invoice = new Invoice({
      invoiceNumber,
      invoiceDate,
      dueDate,
      customer:      req.body.customer,
      lineItems:     req.body.lineItems     || [],
      subtotal:      req.body.subtotal      || 0,
      totalDiscount: req.body.totalDiscount || 0,
      totalGST:      req.body.totalGST      || 0,
      grandTotal:    req.body.grandTotal    || 0,
    });

    const saved = await invoice.save();
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ── DELETE invoice ────────────────────────────────────────────────────────────
router.delete("/:id", async (req, res) => {
  try {
    const deleted = await Invoice.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Invoice not found" });
    res.json({ message: "Invoice deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET PDF ───────────────────────────────────────────────────────────────────
router.get("/:id/pdf", async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${invoice.invoiceNumber}.pdf"`);

    const doc = new PDFDocument({ margin: 0, size: "A4" });
    doc.pipe(res);

    // ── Layout constants ───────────────────────────────────────────────────
    const PW      = 595.28;
    const PH      = 841.89;
    const M       = 45;           // left/right page margin
    const CW      = PW - M * 2;   // 505.28 usable width

    const GREEN   = "#2e7d32";
    const LGREEN  = "#66bb6a";
    const BGGREEN = "#f1f8e9";
    const BGGRNBDR = "#c8e6c9";
    const WHITE   = "#ffffff";
    const DARK    = "#111111";
    const MID     = "#333333";
    const GREY    = "#666666";
    const LGREY   = "#f5f5f5";
    const BDR     = "#e0e0e0";
    const RED     = "#c62828";
    const BLUE    = "#1565c0";

    const cust      = invoice.customer  || {};
    const lineItems = invoice.lineItems || [];

    // ── 1. HEADER ─────────────────────────────────────────────────────────
    // Taller header for breathing room (matches reference)
    doc.rect(0, 0, PW, 90).fill(GREEN);

    doc.fontSize(22).fillColor(WHITE).font("Helvetica-Bold")
       .text("HealthyChef", M, 22);

    doc.fontSize(9).fillColor(LGREEN).font("Helvetica")
       .text("Fresh. Healthy. Delivered.", M, 50);

    doc.fontSize(28).fillColor(WHITE).font("Helvetica-Bold")
       .text("INVOICE", 0, 27, { align: "right", width: PW - M });

    // Accent line
    doc.rect(0, 90, PW, 3).fill(LGREEN);

    // ── 2. META BAND ──────────────────────────────────────────────────────
    // Taller band, proper padding, clear separation
    const META_H = 32;
    doc.rect(0, 93, PW, META_H).fill(BGGREEN);

    // Draw a bottom border on the meta band
    doc.moveTo(0, 93 + META_H).lineTo(PW, 93 + META_H)
       .strokeColor(BGGRNBDR).lineWidth(0.8).stroke();

    const metaTextY = 93 + (META_H - 8) / 2; // vertically centre the text

    doc.fontSize(8).fillColor(GREY).font("Helvetica");
    doc.text(`Invoice No: ${invoice.invoiceNumber}`,          M,       metaTextY);
    doc.text(`Issue: ${formatDate(invoice.invoiceDate)}`,     M + 140, metaTextY);
    doc.text(`Due: ${formatDate(invoice.dueDate)}`,           M + 305, metaTextY);

    doc.fontSize(8).fillColor(GREEN).font("Helvetica-Bold")
       .text("GENERATED", M + 450, metaTextY);

    let y = 93 + META_H + 18; // gap below meta band

    // ── 3. BILLED TO / FROM ───────────────────────────────────────────────
    // Two columns — label tiny uppercase, value bold, details regular
    const COL_L = M;
    const COL_R = M + 270;

    // Labels
    doc.fontSize(7).fillColor(GREEN).font("Helvetica-Bold")
       .text("BILLED TO", COL_L, y)
       .text("FROM",      COL_R, y);

    y += 12;

    // Names
    doc.fontSize(11).fillColor(DARK).font("Helvetica-Bold")
       .text(cust.fullName || "—", COL_L, y, { width: 230 });
    doc.fontSize(11).fillColor(DARK).font("Helvetica-Bold")
       .text("HealthyChef Kitchen",    COL_R, y);

    y += 16;

    // Details — 9pt, grey
    doc.fontSize(9).fillColor(GREY).font("Helvetica");

    doc.text(`Phone: ${cust.phone   || "—"}`, COL_L, y, { width: 230 });
    doc.text("support@healthychef.in",         COL_R, y);
    y += 13;

    doc.text(`Email: ${cust.email   || "—"}`, COL_L, y, { width: 230 });
    doc.text("+91 98765 43210",                COL_R, y);
    y += 13;

    doc.text(`Address: ${cust.address || "—"}`, COL_L, y, { width: 230 });
    doc.text("Bengaluru, Karnataka",             COL_R, y);
    y += 20;

    // Full-width divider
    doc.moveTo(M, y).lineTo(PW - M, y).strokeColor(BDR).lineWidth(0.8).stroke();
    y += 14;

    // ── 4. LINE ITEMS TABLE ───────────────────────────────────────────────
    // Column positions — 7 cols, total width = CW = 505
    // Item(138) Variant(72) Qty(30) UnitPrice(62) GST(36) Disc(54) Total(69)
    // Gaps:  0   +148       +228    +268           +338    +378     +440
    const C = {
      item:    M,
      variant: M + 148,
      qty:     M + 228,
      unit:    M + 268,
      gst:     M + 338,
      disc:    M + 378,
      total:   M + 440,
    };
    const W = {
      item:    138,
      variant: 72,
      qty:     32,
      unit:    62,
      gst:     32,
      disc:    54,
      total:   65,
    };

    // Header row
    const HDR_H = 26;
    doc.rect(M, y, CW, HDR_H).fill(GREEN);

    doc.fontSize(7.5).fillColor(WHITE).font("Helvetica-Bold");
    const hdrY = y + 9; // vertical centre of header row
    doc.text("ITEM",       C.item,    hdrY, { width: W.item    });
    doc.text("VARIANT",    C.variant, hdrY, { width: W.variant  });
    doc.text("QTY",        C.qty,     hdrY, { width: W.qty,     align: "center" });
    doc.text("UNIT PRICE", C.unit,    hdrY, { width: W.unit,    align: "right"  });
    doc.text("GST%",       C.gst,     hdrY, { width: W.gst,     align: "center" });
    doc.text("DISCOUNT",   C.disc,    hdrY, { width: W.disc,    align: "center" });
    doc.text("TOTAL",      C.total,   hdrY, { width: W.total,   align: "right"  });

    y += HDR_H;

    // Data rows — 28pt tall for breathing room
    const ROW_H = 28;
    lineItems.forEach((item, i) => {
      doc.rect(M, y, CW, ROW_H).fill(i % 2 === 0 ? WHITE : LGREY);

      // Bottom row separator
      doc.moveTo(M, y + ROW_H).lineTo(PW - M, y + ROW_H)
         .strokeColor(BDR).lineWidth(0.5).stroke();

      const discDisplay = item.discountType === "percent"
        ? `${parseFloat(item.discountValue || 0)}%`
        : fmtINR(item.discountValue || 0);

      const rowTextY = y + (ROW_H - 9) / 2; // vertically centre text in row

      // Item name — bold, dark
      doc.fontSize(9).fillColor(DARK).font("Helvetica-Bold")
         .text(item.itemName || "—", C.item, rowTextY, { width: W.item });

      // Remaining columns — regular, grey
      doc.fontSize(9).fillColor(GREY).font("Helvetica");
      doc.text(item.variant || "—",        C.variant, rowTextY, { width: W.variant             });
      doc.text(String(item.quantity || 0), C.qty,     rowTextY, { width: W.qty,   align: "center" });
      doc.text(fmtINR(item.basePrice),     C.unit,    rowTextY, { width: W.unit,  align: "right"  });
      doc.text(`${item.gstPercent ?? 0}%`, C.gst,     rowTextY, { width: W.gst,   align: "center" });
      doc.text(discDisplay,                C.disc,    rowTextY, { width: W.disc,  align: "center" });

      // Total — green bold
      doc.fontSize(9).fillColor(GREEN).font("Helvetica-Bold")
         .text(fmtINR(item.rowTotal),      C.total,   rowTextY, { width: W.total, align: "right"  });

      y += ROW_H;
    });

    y += 16; // gap after table

    // ── 5. SUMMARY BLOCK ──────────────────────────────────────────────────
    // Right-aligned block starting at 60% of content width
    const SUM_X = M + Math.round(CW * 0.55);   // ~323 from left edge
    const SUM_W = PW - M - SUM_X;               // fills to right margin

    const subtotal      = parseFloat(invoice.subtotal      || 0);
    const totalDiscount = parseFloat(invoice.totalDiscount || 0);
    const totalGST      = parseFloat(invoice.totalGST      || 0);
    const grandTotal    = parseFloat(invoice.grandTotal    || 0);

    // Helper to draw one summary row
    function drawSumRow(label, value, valColor, bold) {
      doc.fontSize(9).fillColor(GREY).font("Helvetica")
         .text(label, SUM_X, y);
      doc.fillColor(valColor || DARK).font(bold ? "Helvetica-Bold" : "Helvetica")
         .text(value, SUM_X, y, { width: SUM_W, align: "right" });

      // Subtle underline
      doc.moveTo(SUM_X, y + 14).lineTo(SUM_X + SUM_W, y + 14)
         .strokeColor(BDR).lineWidth(0.4).stroke();
      y += 18;
    }

    drawSumRow("Subtotal",     fmtINR(subtotal), DARK,  false);

    if (totalDiscount > 0) {
      drawSumRow("Total Discount", `- ${fmtINR(totalDiscount)}`, RED, true);
    }

    drawSumRow("Total GST",   `+ ${fmtINR(totalGST)}`, BLUE, true);

    // Grand Total bar — taller, bolder
    const GT_H = 32;
    doc.rect(SUM_X, y, SUM_W, GT_H).fill(GREEN);

    doc.fontSize(11).fillColor(WHITE).font("Helvetica-Bold")
       .text("GRAND TOTAL", SUM_X + 10, y + (GT_H - 11) / 2);
    doc.text(fmtINR(grandTotal), SUM_X, y + (GT_H - 11) / 2,
             { width: SUM_W - 10, align: "right" });

    y += GT_H + 20;

    // ── 6. HEALTH SUMMARY CARD ────────────────────────────────────────────
    const totalCalories = lineItems.reduce(
      (s, r) => s + parseFloat(r.calories || 0) * parseInt(r.quantity || 0, 10), 0
    );
    const totalProtein = lineItems.reduce(
      (s, r) => s + parseFloat(r.protein || 0) * parseInt(r.quantity || 0, 10), 0
    );
    const dietCategories = [...new Set(
      lineItems.map(r => r.dietType || "General").filter(Boolean)
    )].join(", ");

    const { rating, starsStr, suggestion, proteinLabel } =
      getHealthInsights(totalCalories, totalProtein);

    // Card dimensions — reference shows it as a proper padded card
    const HS_PAD  = 14;   // inner padding
    const HS_LH   = 22;   // line height inside card
    const HS_ROWS = 4;    // Title + 3 data rows
    const HS_H    = HS_PAD * 2 + 14 + HS_ROWS * HS_LH; // ~96pt

    doc.rect(M, y, CW, HS_H).fill(BGGREEN);
    doc.rect(M, y, CW, HS_H).strokeColor(BGGRNBDR).lineWidth(0.8).stroke();

    // Card title bar (like reference screenshot has a slightly darker header row)
    doc.rect(M, y, CW, 24).fill("#dcedc8"); // very light green header strip

    doc.fontSize(8.5).fillColor(GREEN).font("Helvetica-Bold")
       .text("HEALTH SUMMARY", M + HS_PAD, y + 8);

    let hy = y + 24 + HS_PAD - 4;

    // Row helper: label (grey, regular) + value (dark, bold) — reference layout
    function drawHealthRow(label, value, valColor) {
      doc.fontSize(9).fillColor(GREY).font("Helvetica")
         .text(label, M + HS_PAD, hy, { width: 130 });
      doc.fillColor(valColor || DARK).font("Helvetica-Bold")
         .text(value, M + HS_PAD + 135, hy, { width: CW - HS_PAD * 2 - 135 });
      hy += HS_LH;
    }

    drawHealthRow("Total Calories", `${totalCalories.toFixed(0)} kcal`,  "#e65100");
    drawHealthRow("Total Protein",  `${totalProtein.toFixed(1)} g  (${proteinLabel})`, "#880e4f");
    drawHealthRow("Diet Categories", dietCategories || "General",         GREEN);

    // Rating row — stars prominent, larger font
    doc.fontSize(9).fillColor(GREY).font("Helvetica")
       .text("Rating", M + HS_PAD, hy, { width: 130 });

    // Stars in bold courier-style — slightly larger so they read clearly
    doc.fontSize(11).fillColor(GREEN).font("Helvetica-Bold")
       .text(starsStr, M + HS_PAD + 135, hy - 1);

    // Rating label right after stars
    const starsWidth = starsStr.length * 7.5; // approximate width
    doc.fontSize(9).fillColor(GREEN).font("Helvetica-Bold")
       .text(rating, M + HS_PAD + 135 + starsWidth + 6, hy);

    // Suggestion in grey italics
    doc.fontSize(8).fillColor(GREY).font("Helvetica")
       .text(`  -  ${suggestion}`, M + HS_PAD + 135 + starsWidth + 6 + 70, hy);

    y += HS_H + 18;

    // ── 7. TERMS & CONDITIONS ─────────────────────────────────────────────
    doc.moveTo(M, y).lineTo(PW - M, y).strokeColor(BDR).lineWidth(0.8).stroke();
    y += 12;

    doc.fontSize(8.5).fillColor(GREEN).font("Helvetica-Bold")
       .text("Terms & Conditions", M, y);
    y += 14;

    const terms = [
      "1. Payment is due within 15 days of the invoice date.",
      "2. A late fee of 2% per month applies to overdue balances.",
      "3. All disputes are subject to Bengaluru jurisdiction only.",
      "4. Nutritional values are approximate and may vary by preparation method.",
      "5. Thank you for choosing HealthyChef - Eat Healthy, Live Better!",
    ];

    terms.forEach((line) => {
      doc.fontSize(8).fillColor(GREY).font("Helvetica")
         .text(line, M, y, { width: CW });
      y += 14;
    });

    // ── 8. FOOTER ─────────────────────────────────────────────────────────
    // Always pinned near page bottom — at least 40pt from content, or PH-50
    const FOOTER_H = 36;
    const footerY  = Math.max(y + 24, PH - FOOTER_H - 10);

    doc.rect(0, footerY, PW, FOOTER_H).fill(GREEN);

    doc.fontSize(8).fillColor(LGREEN).font("Helvetica")
       .text(
         "Generated with HealthyChef AI Insights  |  Eat Smart. Stay Fit.  |  healthychef.app",
         0,
         footerY + (FOOTER_H - 8) / 2,
         { align: "center", width: PW }
       );

    doc.end();

  } catch (err) {
    console.error("PDF generation error:", err);
    if (!res.headersSent) res.status(500).json({ message: err.message });
  }
});

module.exports = router;
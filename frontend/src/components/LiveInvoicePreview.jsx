import { useMemo } from "react";

// ── Helpers ───────────────────────────────────────────────────────────────────
function fmtINR(n) {
  return "₹" + parseFloat(n || 0).toFixed(2);
}

function formatDate(d) {
  return new Date(d).toLocaleDateString("en-IN", {
    year: "numeric", month: "long", day: "numeric",
  });
}

function getHealthInsights(totalCalories, totalProtein) {
  let rating, starsFilled, suggestion, proteinLabel;

  if (totalCalories < 400) {
    rating = "Light Meal 🌿"; starsFilled = 5;
    suggestion = "Great for weight management";
  } else if (totalCalories <= 800) {
    rating = "Balanced 👍"; starsFilled = 4;
    suggestion = "Well-balanced meal choice";
  } else {
    rating = "Heavy Meal ⚠️"; starsFilled = 3;
    suggestion = "Consider adding a low-calorie side";
  }

  if (totalProtein >= 40)      proteinLabel = "High Protein 💪";
  else if (totalProtein >= 20) proteinLabel = "Moderate Protein";
  else                         proteinLabel = "Low Protein ⚠️";

  return { rating, starsFilled, suggestion, proteinLabel };
}

function Stars({ filled }) {
  return (
    <span style={{ fontSize: "0.78rem", letterSpacing: 1 }}>
      {"★".repeat(filled)}
      <span style={{ color: "#ccc" }}>{"★".repeat(5 - filled)}</span>
    </span>
  );
}

// ── Design tokens ─────────────────────────────────────────────────────────────
const GREEN  = "#2e7d32";
const LGREEN = "#66bb6a";
const DARK   = "#111";
const GREY   = "#555";
const LGREY  = "#f7f7f7";
const BORDER = "#ddd";
const BGGREEN = "#f1f8e9";

export default function LiveInvoicePreview({ customer, lineItems, summary }) {
  const today  = formatDate(new Date());
  const dueD   = new Date(Date.now() + 15 * 86400000);
  const dueStr = formatDate(dueD);

  const totalCal = useMemo(
    () => lineItems.reduce((s, r) => s + (parseFloat(r.calories || 0) * parseInt(r.quantity || 0, 10)), 0),
    [lineItems]
  );
  const totalPro = useMemo(
    () => lineItems.reduce((s, r) => s + (parseFloat(r.protein || 0) * parseInt(r.quantity || 0, 10)), 0),
    [lineItems]
  );

  const { rating, starsFilled, suggestion, proteinLabel } = getHealthInsights(totalCal, totalPro);

  const subtotal      = parseFloat(summary?.subtotal      || 0);
  const totalDiscount = parseFloat(summary?.totalDiscount || 0);
  const totalGST      = parseFloat(summary?.totalGST      || 0);
  const grandTotal    = parseFloat(summary?.grandTotal    || 0);

  // shared cell style
  const th = (extra = {}) => ({
    padding: "6px 8px",
    textAlign: "left",
    fontSize: "0.65rem",
    fontWeight: 700,
    color: "#fff",
    background: GREEN,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    borderRight: "1px solid rgba(255,255,255,0.15)",
    ...extra,
  });
  const td = (extra = {}) => ({
    padding: "6px 8px",
    fontSize: "0.7rem",
    color: DARK,
    borderBottom: `1px solid ${BORDER}`,
    verticalAlign: "middle",
    ...extra,
  });

  return (
    <div style={{
      background: "#fff",
      border: `1px solid ${BORDER}`,
      borderRadius: 6,
      fontFamily: "'Plus Jakarta Sans', sans-serif",
      fontSize: 13,
      color: DARK,
      overflow: "hidden",
      boxShadow: "0 2px 16px rgba(0,0,0,0.09)",
    }}>

      {/* ── HEADER ──────────────────────────────────────────────────────────── */}
      <div style={{
        background: GREEN,
        padding: "18px 24px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: "1.1rem", color: "#fff", letterSpacing: "-0.01em" }}>
            HealthyChef
          </div>
          <div style={{ fontSize: "0.68rem", color: LGREEN, marginTop: 2 }}>
            Fresh. Healthy. Delivered.
          </div>
        </div>
        <div style={{ fontWeight: 800, fontSize: "1.35rem", color: "#fff", letterSpacing: "0.08em" }}>
          INVOICE
        </div>
      </div>

      {/* ── INVOICE META ────────────────────────────────────────────────────── */}
      <div style={{
        background: BGGREEN,
        padding: "10px 24px",
        display: "flex",
        gap: 32,
        borderBottom: `1px solid ${BORDER}`,
        fontSize: "0.7rem",
        color: GREY,
        flexWrap: "wrap",
      }}>
        <span><strong style={{ color: DARK }}>Invoice No:</strong> Auto on save</span>
        <span><strong style={{ color: DARK }}>Issue Date:</strong> {today}</span>
        <span><strong style={{ color: DARK }}>Due Date:</strong> {dueStr}</span>
        <span style={{ color: GREEN, fontWeight: 700 }}>● GENERATED</span>
      </div>

      {/* ── BILLED TO / FROM ───────────────────────────────────────────────── */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: 0,
        borderBottom: `1px solid ${BORDER}`,
      }}>
        {/* Billed To */}
        <div style={{ padding: "14px 24px", borderRight: `1px solid ${BORDER}` }}>
          <div style={{
            fontSize: "0.6rem", fontWeight: 800, color: GREEN,
            textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 6,
          }}>
            Billed To
          </div>
          <div style={{ fontWeight: 700, fontSize: "0.82rem", color: DARK }}>
            {customer?.fullName || <span style={{ color: "#bbb", fontStyle: "italic" }}>Customer name</span>}
          </div>
          <div style={{ fontSize: "0.7rem", color: GREY, marginTop: 3 }}>{customer?.phone  || "—"}</div>
          <div style={{ fontSize: "0.7rem", color: GREY }}>{customer?.email  || "—"}</div>
          <div style={{ fontSize: "0.7rem", color: GREY, marginTop: 2, lineHeight: 1.4 }}>
            {customer?.address || "—"}
          </div>
        </div>

        {/* From */}
        <div style={{ padding: "14px 24px" }}>
          <div style={{
            fontSize: "0.6rem", fontWeight: 800, color: GREEN,
            textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 6,
          }}>
            From
          </div>
          <div style={{ fontWeight: 700, fontSize: "0.82rem", color: DARK }}>HealthyChef Kitchen</div>
          <div style={{ fontSize: "0.7rem", color: GREY, marginTop: 3 }}>support@healthychef.in</div>
          <div style={{ fontSize: "0.7rem", color: GREY }}>+91 98765 43210</div>
          <div style={{ fontSize: "0.7rem", color: GREY, marginTop: 2 }}>Bengaluru, Karnataka</div>
        </div>
      </div>

      {/* ── LINE ITEMS TABLE ───────────────────────────────────────────────── */}
      <div style={{ padding: "0 24px" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 14 }}>
          <thead>
            <tr>
              <th style={th()}>Item</th>
              <th style={th({ textAlign: "left" })}>Variant</th>
              <th style={th({ textAlign: "center", width: 36 })}>Qty</th>
              <th style={th({ textAlign: "right", width: 68 })}>Unit Price</th>
              <th style={th({ textAlign: "center", width: 42 })}>GST%</th>
              <th style={th({ textAlign: "center", width: 58 })}>Discount</th>
              <th style={th({ textAlign: "right", width: 68, borderRight: "none" })}>Total</th>
            </tr>
          </thead>
          <tbody>
            {lineItems.length === 0 ? (
              <tr>
                <td colSpan={7} style={{
                  ...td(), textAlign: "center", padding: "20px 8px",
                  color: "#bbb", fontStyle: "italic",
                }}>
                  No items added yet
                </td>
              </tr>
            ) : (
              lineItems.map((item, i) => {
                const discDisplay = item.discountType === "percent"
                  ? `${parseFloat(item.discountValue || 0)}%`
                  : fmtINR(item.discountValue || 0);
                return (
                  <tr key={i} style={{ background: i % 2 === 0 ? "#fff" : LGREY }}>
                    <td style={td({ fontWeight: 600 })}>{item.itemName || "—"}</td>
                    <td style={td({ color: GREY })}>{item.variant || "—"}</td>
                    <td style={td({ textAlign: "center" })}>{item.quantity}</td>
                    <td style={td({ textAlign: "right" })}>{fmtINR(item.basePrice)}</td>
                    <td style={td({ textAlign: "center", color: GREY })}>{item.gstPercent ?? 0}%</td>
                    <td style={td({ textAlign: "center", color: GREY })}>{discDisplay}</td>
                    <td style={td({ textAlign: "right", fontWeight: 700, color: GREEN })}>
                      {fmtINR(item.rowTotal)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ── SUMMARY ────────────────────────────────────────────────────────── */}
      {lineItems.length > 0 && (
        <div style={{
          display: "flex",
          justifyContent: "flex-end",
          padding: "14px 24px 0",
        }}>
          <div style={{
            minWidth: 220,
            borderTop: `2px solid ${BORDER}`,
            paddingTop: 10,
          }}>
            {[
              { label: "Subtotal",   val: fmtINR(subtotal),       color: DARK },
              totalDiscount > 0
                ? { label: "Discount", val: `– ${fmtINR(totalDiscount)}`, color: "#c62828" }
                : null,
              { label: "GST",        val: `+ ${fmtINR(totalGST)}`, color: "#1565c0" },
            ].filter(Boolean).map((r) => (
              <div key={r.label} style={{
                display: "flex", justifyContent: "space-between",
                padding: "4px 0", borderBottom: `1px solid ${BORDER}`,
                fontSize: "0.72rem",
              }}>
                <span style={{ color: GREY }}>{r.label}</span>
                <span style={{ fontWeight: 600, color: r.color }}>{r.val}</span>
              </div>
            ))}
            <div style={{
              display: "flex", justifyContent: "space-between",
              marginTop: 8, padding: "9px 12px",
              background: GREEN, borderRadius: 5,
              fontWeight: 700, fontSize: "0.85rem", color: "#fff",
            }}>
              <span>Grand Total</span>
              <span>{fmtINR(grandTotal)}</span>
            </div>
          </div>
        </div>
      )}

      {/* ── HEALTH SUMMARY (inline, no card) ────────────────────────────────── */}
      {lineItems.length > 0 && (
        <div style={{
          margin: "14px 24px 0",
          padding: "10px 14px",
          background: BGGREEN,
          borderRadius: 5,
          border: `1px solid #c8e6c9`,
          fontSize: "0.7rem",
          color: GREY,
        }}>
          <div style={{
            fontWeight: 700, color: GREEN, fontSize: "0.72rem",
            marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.05em",
          }}>
            Health Summary
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 24px" }}>
            <span><strong style={{ color: DARK }}>Calories:</strong> {totalCal.toFixed(0)} kcal</span>
            <span><strong style={{ color: DARK }}>Protein:</strong> {totalPro.toFixed(0)}g ({proteinLabel})</span>
            <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <strong style={{ color: DARK }}>Rating:</strong>
              <Stars filled={starsFilled} />
              <span style={{ color: GREEN, fontWeight: 700 }}>{rating}</span>
            </span>
            <span style={{ color: "#555", fontStyle: "italic" }}>{suggestion}</span>
          </div>
        </div>
      )}

      {/* ── TERMS & CONDITIONS ──────────────────────────────────────────────── */}
      <div style={{
        margin: "14px 24px 0",
        padding: "10px 14px",
        borderTop: `1px solid ${BORDER}`,
        fontSize: "0.67rem",
        color: GREY,
        lineHeight: 1.7,
      }}>
        <div style={{
          fontWeight: 700, color: DARK, fontSize: "0.7rem",
          marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.04em",
        }}>
          Terms &amp; Conditions
        </div>
        <div>1. Payment is due within 15 days of the invoice date.</div>
        <div>2. A late fee of 2% per month applies to overdue balances.</div>
        <div>3. All disputes are subject to Bengaluru jurisdiction only.</div>
        <div>4. Thank you for choosing HealthyChef — Eat Healthy, Live Better!</div>
      </div>

      {/* ── FOOTER ──────────────────────────────────────────────────────────── */}
      <div style={{
        background: GREEN,
        color: LGREEN,
        textAlign: "center",
        padding: "10px 24px",
        fontSize: "0.65rem",
        marginTop: 16,
      }}>
        Generated with HealthyChef AI Insights 🍃 &nbsp;|&nbsp; Eat Smart. Stay Fit.
      </div>
    </div>
  );
}
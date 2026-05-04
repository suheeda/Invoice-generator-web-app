import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api                from "../api/axios";
import Button             from "../components/Button";
import QuantityStepper    from "../components/QuantityStepper";
import LiveInvoicePreview from "../components/LiveInvoicePreview";
import DietBadge          from "../components/DietBadge";

// ── Safe import of imageMap with fallback ─────────────────────────────────────
// If imageMap.js is missing or broken, this prevents the entire page from
// crashing silently — which was causing the blank/black page symptom.
let getItemImage = () => null;
let DIET_FILTER_IMAGES = {};

try {
  const imageMap = await import("../components/imageMap").catch(() => null);
  if (imageMap) {
    getItemImage        = imageMap.getItemImage        || (() => null);
    DIET_FILTER_IMAGES  = imageMap.DIET_FILTER_IMAGES  || {};
  }
} catch (_) {
  // imageMap unavailable — fallback emoji will be used
}

const DIET_TYPES    = ["General", "Weight Loss", "High Protein", "Diabetic", "Vegan", "Keto"];
const emptyCustomer = { fullName: "", phone: "", email: "", address: "" };

const itemIsVeg = (item) => item.isVeg !== false;

function calcRow(row) {
  const base    = (parseFloat(row.basePrice) || 0) * (parseFloat(row.quantity) || 0);
  const discVal = parseFloat(row.discountValue) || 0;
  const disc    = row.discountType === "percent" ? (base * discVal) / 100 : discVal;
  const after   = base - disc;
  const gstAmt  = (after * (parseFloat(row.gstPercent) || 0)) / 100;
  return parseFloat((after + gstAmt).toFixed(2));
}

// ── Selector card ─────────────────────────────────────────────────────────────
function SelectorCard({ item, selected, onToggle }) {
  const [imgErr, setImgErr] = useState(false);
  const isVeg = itemIsVeg(item);

  // Safe image URL — never throws
  const imgSrc = !imgErr && typeof getItemImage === "function"
    ? getItemImage(item.name, item.dietType, isVeg)
    : null;

  return (
    <div
      className={"item-card" + (selected ? " selected" : "")}
      onClick={() => onToggle(item)}
      style={{ cursor: "pointer" }}
    >
      <div className="item-card-thumb" style={{ height: 108, position: "relative" }}>
        {imgSrc ? (
          <img
            src={imgSrc}
            alt={item.name}
            loading="lazy"
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
            onError={() => setImgErr(true)}
          />
        ) : (
          <div
            className="item-card-thumb-fallback"
            style={{
              width: "100%", height: "100%",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "2rem", background: "#f1f8e9",
            }}
          >
            {isVeg ? "🥗" : "🍗"}
          </div>
        )}

        {/* Veg indicator dot */}
        <div
          className="veg-indicator"
          style={{
            position: "absolute", top: 8, left: 8,
            width: 12, height: 12, borderRadius: "50%",
            background: isVeg ? "#2e7d32" : "#c62828",
            border: "2px solid white",
            boxShadow: "0 1px 4px rgba(0,0,0,0.3)",
          }}
        />

        {/* Selected overlay */}
        {selected && (
          <div style={{
            position: "absolute", inset: 0,
            background: "rgba(46,125,50,0.18)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <div style={{
              background: "#2e7d32", color: "#fff", borderRadius: "50%",
              width: 30, height: 30, display: "flex", alignItems: "center",
              justifyContent: "center", fontSize: "0.95rem", fontWeight: 800,
              boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
            }}>✓</div>
          </div>
        )}
      </div>

      <div className="item-card-body" style={{ padding: "10px 12px", display: "flex", flexDirection: "column", gap: 5 }}>
        <div className="item-card-name" style={{ fontSize: "0.82rem", fontWeight: 600 }}>
          {item.name}
        </div>
        <div className="nutrition-pills" style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
          <DietBadge type={item.dietType} />
          {item.calories > 0 && (
            <span
              className="nutrition-pill"
              style={{ background: "#fff8e1", color: "#e65100", fontSize: "0.65rem", padding: "2px 6px", borderRadius: 99 }}
            >
              🔥 {item.calories}
            </span>
          )}
        </div>
      </div>

      <div
        className="item-card-footer"
        style={{ padding: "8px 12px", display: "flex", alignItems: "center", justifyContent: "space-between" }}
      >
        <div className="item-card-price" style={{ fontSize: "0.92rem", fontWeight: 700 }}>
          ₹{parseFloat(item.basePrice || 0).toFixed(0)}
        </div>
        <button
          className={"add-btn" + (selected ? " added" : "")}
          style={{
            width: 28, height: 28, fontSize: "0.85rem",
            borderRadius: "50%", border: "none", cursor: "pointer",
            background: selected ? "#2e7d32" : "#e8f5e9",
            color: selected ? "#fff" : "#2e7d32",
            fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center",
          }}
          onClick={(e) => { e.stopPropagation(); onToggle(item); }}
        >
          {selected ? "✓" : "+"}
        </button>
      </div>
    </div>
  );
}

// ── Cart row ──────────────────────────────────────────────────────────────────
function CartRow({ row, idx, onChange, onRemove }) {
  const item    = row.item;
  const isVeg   = itemIsVeg(item);
  const imgSrc  = typeof getItemImage === "function"
    ? getItemImage(item.name, item.dietType, isVeg)
    : null;

  const rowTotal = calcRow({
    basePrice: item.basePrice, quantity: row.quantity,
    gstPercent: row.gstPercent, discountType: row.discountType,
    discountValue: row.discountValue,
  });

  return (
    <div
      className="cart-row fade-in"
      style={{
        background: "#fafafa", border: "1px solid #e8f5e9",
        borderRadius: 10, padding: "12px 14px",
        display: "flex", flexDirection: "column", gap: 10,
      }}
    >
      {/* Header row */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {imgSrc ? (
          <img
            src={imgSrc}
            alt={item.name}
            style={{ width: 38, height: 38, borderRadius: 8, objectFit: "cover", flexShrink: 0 }}
            onError={(e) => { e.currentTarget.style.display = "none"; }}
          />
        ) : (
          <div style={{
            width: 38, height: 38, borderRadius: 8, flexShrink: 0,
            background: "#e8f5e9", display: "flex", alignItems: "center",
            justifyContent: "center", fontSize: "1.2rem",
          }}>
            {isVeg ? "🥗" : "🍗"}
          </div>
        )}

        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            className="cart-row-name"
            style={{ fontWeight: 600, fontSize: "0.88rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
          >
            {item.name}
          </div>
          <div style={{ fontSize: "0.72rem", color: "#888", marginTop: 2 }}>
            ₹{parseFloat(item.basePrice || 0).toFixed(2)} each
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          <QuantityStepper value={row.quantity} onChange={(v) => onChange(idx, "quantity", v)} />
          <button
            onClick={() => onRemove(idx)}
            title="Remove"
            style={{
              width: 28, height: 28, borderRadius: "50%",
              background: "#fff0f0", border: "1px solid #fecaca",
              cursor: "pointer", fontSize: "0.75rem",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >✕</button>
        </div>
      </div>

      {/* Controls */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
        {/* Variant */}
        {item.variants?.length > 0 ? (
          <div className="form-group">
            <label style={{ fontSize: "0.67rem" }}>Variant</label>
            <select
              value={row.variant}
              onChange={(e) => onChange(idx, "variant", e.target.value)}
              style={{ fontSize: "0.75rem", padding: "5px 10px", width: "100%" }}
            >
              {item.variants.map((v, i) => (
                <option key={i} value={`${v.label}: ${v.value}`}>{v.label}: {v.value}</option>
              ))}
              <option value="">None</option>
            </select>
          </div>
        ) : <div />}

        {/* GST */}
        <div className="form-group">
          <label style={{ fontSize: "0.67rem" }}>GST %</label>
          <select
            value={row.gstPercent}
            onChange={(e) => onChange(idx, "gstPercent", parseFloat(e.target.value))}
            style={{ fontSize: "0.75rem", padding: "5px 10px", width: "100%" }}
          >
            {[0, 5, 12, 18, 28].map((g) => <option key={g} value={g}>{g}%</option>)}
          </select>
        </div>

        {/* Discount */}
        <div className="form-group">
          <label style={{ fontSize: "0.67rem" }}>Discount</label>
          <div style={{ display: "flex", gap: 4 }}>
            <select
              value={row.discountType}
              onChange={(e) => onChange(idx, "discountType", e.target.value)}
              style={{ fontSize: "0.72rem", padding: "5px 6px", width: 54 }}
            >
              <option value="percent">%</option>
              <option value="absolute">₹</option>
            </select>
            <input
              type="number" min="0" step="0.01"
              value={row.discountValue}
              onChange={(e) => onChange(idx, "discountValue", e.target.value)}
              style={{ fontSize: "0.75rem", padding: "5px 8px", width: "100%" }}
              placeholder="0"
            />
          </div>
        </div>
      </div>

      {/* Row total */}
      <div style={{ textAlign: "right", fontSize: "0.82rem", fontWeight: 700, color: "#2e7d32" }}>
        Row Total: ₹{rowTotal.toFixed(2)}
      </div>
    </div>
  );
}

// ── Suggested strip ───────────────────────────────────────────────────────────
function SuggestedStrip({ items, cartIds, onAdd }) {
  const picks = useMemo(() =>
    items.filter((i) => !cartIds.has(i._id)).slice(0, 5),
    [items, cartIds]
  );

  if (picks.length === 0) return null;

  return (
    <div style={{ marginBottom: 14 }}>
      <div
        className="recommended-label"
        style={{ fontSize: "0.72rem", fontWeight: 700, color: "#666", marginBottom: 8 }}
      >
        <span>⚡</span> Quick add suggestions
      </div>
      <div
        className="recommended-strip"
        style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}
      >
        {picks.map((item) => {
          const imgSrc = typeof getItemImage === "function"
            ? getItemImage(item.name, item.dietType, itemIsVeg(item))
            : null;
          return (
            <div
              key={item._id}
              className="recommended-pill"
              onClick={() => onAdd(item)}
              style={{
                display: "flex", alignItems: "center", gap: 6,
                padding: "6px 10px", borderRadius: 20,
                background: "#f1f8e9", border: "1px solid #c8e6c9",
                cursor: "pointer", flexShrink: 0,
                transition: "all 0.15s",
              }}
            >
              {imgSrc && (
                <img
                  src={imgSrc}
                  alt={item.name}
                  style={{ width: 22, height: 22, borderRadius: 4, objectFit: "cover" }}
                  onError={(e) => { e.currentTarget.style.display = "none"; }}
                />
              )}
              <span className="recommended-pill-name" style={{ fontSize: "0.75rem", fontWeight: 600, color: "#1b5e20" }}>
                {item.name}
              </span>
              <span className="recommended-pill-price" style={{ fontSize: "0.72rem", color: "#2e7d32", fontWeight: 700 }}>
                ₹{parseFloat(item.basePrice || 0).toFixed(0)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function NewInvoice() {
  const [items,      setItems]      = useState([]);
  const [customer,   setCustomer]   = useState(emptyCustomer);
  const [cart,       setCart]       = useState([]);
  const [saving,     setSaving]     = useState(false);
  const [dietFilter, setDietFilter] = useState("All");
  const [vegFilter,  setVegFilter]  = useState("All");
  const [searchQ,    setSearchQ]    = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/items")
       .then(({ data }) => setItems(data))
       .catch(() => toast.error("Could not load items"));
  }, []);

  useEffect(() => {
    window.__hcState = { items, cart };
  }, [items, cart]);

  useEffect(() => {
    return () => { window.__hcState = { items: [], cart: [] }; };
  }, []);

  const cartIds = useMemo(() => new Set(cart.map((r) => r.item._id)), [cart]);

  const toggleItem = (item) => {
    if (cartIds.has(item._id)) {
      setCart((c) => c.filter((r) => r.item._id !== item._id));
      toast(`${item.name} removed`, { icon: "🗑️", duration: 1200 });
    } else {
      setCart((c) => [
        ...c,
        {
          item,
          quantity:      1,
          gstPercent:    5,
          discountType:  "percent",
          discountValue: 0,
          variant:       item.variants?.[0]
            ? `${item.variants[0].label}: ${item.variants[0].value}`
            : "",
        },
      ]);
      toast.success(`${item.name} added!`, { duration: 1200 });
    }
  };

  const updateCart   = (idx, field, val) =>
    setCart((c) => c.map((r, i) => i === idx ? { ...r, [field]: val } : r));

  const removeFromCart = (idx) =>
    setCart((c) => c.filter((_, i) => i !== idx));

  const lineItems = useMemo(() =>
    cart.map((r) => ({
      itemId:        r.item._id,
      itemName:      r.item.name,
      variant:       r.variant,
      quantity:      r.quantity,
      basePrice:     r.item.basePrice,
      gstPercent:    parseFloat(r.gstPercent)    || 0,
      discountType:  r.discountType,
      discountValue: parseFloat(r.discountValue) || 0,
      rowTotal:      calcRow({
        basePrice:     r.item.basePrice,
        quantity:      r.quantity,
        gstPercent:    r.gstPercent,
        discountType:  r.discountType,
        discountValue: r.discountValue,
      }),
      calories: r.item.calories || 0,
      protein:  r.item.protein  || 0,
      dietType: r.item.dietType || "General",
    })),
  [cart]);

  const summary = useMemo(() => {
    let subtotal = 0, totalDiscount = 0, totalGST = 0;
    cart.forEach((r) => {
      const base    = (r.item.basePrice || 0) * (r.quantity || 0);
      const discVal = parseFloat(r.discountValue) || 0;
      const disc    = r.discountType === "percent" ? (base * discVal) / 100 : discVal;
      const after   = base - disc;
      const gst     = (after * (parseFloat(r.gstPercent) || 0)) / 100;
      subtotal += base; totalDiscount += disc; totalGST += gst;
    });
    return {
      subtotal:      parseFloat(subtotal.toFixed(2)),
      totalDiscount: parseFloat(totalDiscount.toFixed(2)),
      totalGST:      parseFloat(totalGST.toFixed(2)),
      grandTotal:    parseFloat((subtotal - totalDiscount + totalGST).toFixed(2)),
    };
  }, [cart]);

  const filteredItems = useMemo(() => items.filter((it) => {
    const matchDiet   = dietFilter === "All" || it.dietType === dietFilter;
    let   matchVeg    = true;
    if (vegFilter === "Veg")     matchVeg = itemIsVeg(it);
    if (vegFilter === "Non-Veg") matchVeg = it.isVeg === false;
    const matchSearch = !searchQ || it.name.toLowerCase().includes(searchQ.toLowerCase());
    return matchDiet && matchVeg && matchSearch;
  }), [items, dietFilter, vegFilter, searchQ]);

  const today = new Date().toLocaleDateString("en-IN", {
    year: "numeric", month: "long", day: "numeric",
  });

  const handleSave = async () => {
    const { fullName, phone, email, address } = customer;
    if (!fullName.trim() || !phone.trim() || !email.trim() || !address.trim()) {
      toast.error("Please fill in all customer details"); return;
    }
    if (cart.length === 0) { toast.error("Add at least one item"); return; }

    setSaving(true);
    try {
      const { data } = await api.post("/invoices", { customer, lineItems, ...summary });
      toast.success(`✅ Invoice ${data.invoiceNumber} saved!`);

      const pdfRes = await fetch(`/api/invoices/${data._id}/pdf`);
      if (!pdfRes.ok) throw new Error("PDF failed");
      const blob = await pdfRes.blob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href = url; a.download = `${data.invoiceNumber}.pdf`;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);

      navigate("/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save invoice");
    } finally {
      setSaving(false);
    }
  };

  // ── Render ──────────────────────────────────────────────────────────────────
  // FIX: Replaced React Fragment <> with a real wrapper div.
  // FIX: Replaced all CSS class-only layout with explicit inline styles on
  //      the critical structural divs so layout works even if CSS fails to load.
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh", padding: "0 0 40px" }}>

      {/* ── Page header ── */}
      <div
        className="page-header fade-in"
        style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "20px 28px", flexWrap: "wrap", gap: 12,
          borderBottom: "1px solid #e8f5e9", background: "#fff",
          position: "sticky", top: 0, zIndex: 10,
        }}
      >
        <div>
          <h1 className="page-title" style={{ margin: 0, fontSize: "1.4rem", fontWeight: 800 }}>
            Create Invoice
          </h1>
          <p className="page-subtitle" style={{ margin: "4px 0 0", color: "#666", fontSize: "0.85rem" }}>
            Select items · fill details · download PDF
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Button variant="secondary" onClick={() => navigate("/dashboard")} disabled={saving}>
            ← Back
          </Button>
          <Button size="lg" loading={saving} onClick={handleSave}>
            💾 Save & Download PDF
          </Button>
        </div>
      </div>

      {/* ── Split screen ── */}
      <div
        className="split-screen"
        style={{
          display: "grid",
          // FIX: explicit grid columns with inline style — not dependent on CSS class
          gridTemplateColumns: "1fr 420px",
          gap: 0,
          alignItems: "start",
          flex: 1,
        }}
      >
        {/* ── LEFT panel ── */}
        <div
          className="split-left"
          style={{
            display: "flex", flexDirection: "column", gap: 20,
            padding: "24px 20px 24px 28px",
            overflowY: "auto",
            // FIX: explicit min-height so content isn't collapsed
            minHeight: "calc(100vh - 80px)",
          }}
        >

          {/* Customer details card */}
          <div
            className="card fade-in"
            style={{
              background: "#fff", borderRadius: 12,
              border: "1px solid #e2e8f0",
              boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
              padding: "20px 22px",
            }}
          >
            <h2
              className="card-title"
              style={{ fontSize: "1rem", fontWeight: 700, marginBottom: 16, color: "#1a1a1a" }}
            >
              👤 Customer Details
            </h2>
            <div className="form-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <div className="form-group" style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <label style={{ fontSize: "0.78rem", fontWeight: 600, color: "#444" }}>Full Name *</label>
                <input
                  style={{ padding: "9px 12px", borderRadius: 8, border: "1.5px solid #e2e8f0", fontSize: "0.88rem", outline: "none" }}
                  value={customer.fullName}
                  onChange={(e) => setCustomer({ ...customer, fullName: e.target.value })}
                  placeholder="e.g. Rahul Sharma"
                />
              </div>
              <div className="form-group" style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <label style={{ fontSize: "0.78rem", fontWeight: 600, color: "#444" }}>Phone *</label>
                <input
                  style={{ padding: "9px 12px", borderRadius: 8, border: "1.5px solid #e2e8f0", fontSize: "0.88rem", outline: "none" }}
                  value={customer.phone}
                  onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                />
              </div>
            </div>
            <div className="form-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 14 }}>
              <div className="form-group" style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <label style={{ fontSize: "0.78rem", fontWeight: 600, color: "#444" }}>Email *</label>
                <input
                  type="email"
                  style={{ padding: "9px 12px", borderRadius: 8, border: "1.5px solid #e2e8f0", fontSize: "0.88rem", outline: "none" }}
                  value={customer.email}
                  onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                  placeholder="rahul@example.com"
                />
              </div>
              <div className="form-group" style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <label style={{ fontSize: "0.78rem", fontWeight: 600, color: "#444" }}>Invoice Date</label>
                <input
                  style={{ padding: "9px 12px", borderRadius: 8, border: "1.5px solid #e2e8f0", fontSize: "0.88rem", background: "#f8fafc", color: "#666" }}
                  value={today}
                  disabled
                />
              </div>
            </div>
            <div className="form-group" style={{ display: "flex", flexDirection: "column", gap: 5, marginTop: 14 }}>
              <label style={{ fontSize: "0.78rem", fontWeight: 600, color: "#444" }}>Address *</label>
              <input
                style={{ padding: "9px 12px", borderRadius: 8, border: "1.5px solid #e2e8f0", fontSize: "0.88rem", outline: "none" }}
                value={customer.address}
                onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                placeholder="Full delivery / billing address"
              />
            </div>
          </div>

          {/* Item picker card */}
          <div
            className="card fade-in"
            style={{
              background: "#fff", borderRadius: 12,
              border: "1px solid #e2e8f0",
              boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
              padding: "20px 22px",
            }}
          >
            <h2
              className="card-title"
              style={{ fontSize: "1rem", fontWeight: 700, marginBottom: 16, color: "#1a1a1a" }}
            >
              🍽️ Select Items
            </h2>

            {/* Quick suggestions */}
            <SuggestedStrip items={items} cartIds={cartIds} onAdd={toggleItem} />

            {/* Diet filter chips */}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
              {["All", ...DIET_TYPES].map((f) => {
                const cfg = DIET_FILTER_IMAGES[f] || {};
                return (
                  <button
                    key={f}
                    onClick={() => setDietFilter(f)}
                    style={{
                      display: "flex", alignItems: "center", gap: 5,
                      padding: "5px 12px", borderRadius: 100,
                      border: "1.5px solid",
                      borderColor: dietFilter === f ? "#388e3c" : "#ddd",
                      background:  dietFilter === f ? "#e8f5e9" : "#f9fafb",
                      color:       dietFilter === f ? "#1b5e20" : "#555",
                      fontWeight: 700, cursor: "pointer", fontSize: "0.75rem",
                      transition: "all 0.15s",
                    }}
                  >
                    {cfg.emoji || ""} {f}
                  </button>
                );
              })}
            </div>

            {/* Veg toggle + Search */}
            <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 16, flexWrap: "wrap" }}>
              <div style={{ display: "flex", gap: 6 }}>
                {[
                  { val: "All",     icon: "🍽️" },
                  { val: "Veg",     icon: "🌱" },
                  { val: "Non-Veg", icon: "🍗" },
                ].map((o) => (
                  <button
                    key={o.val}
                    onClick={() => setVegFilter(o.val)}
                    style={{
                      padding: "6px 12px", borderRadius: 20,
                      border: "1.5px solid",
                      borderColor: vegFilter === o.val ? "#388e3c" : "#ddd",
                      background: vegFilter === o.val
                        ? (o.val === "Non-Veg" ? "#fce4ec" : "#e8f5e9")
                        : "#f9fafb",
                      color: vegFilter === o.val
                        ? (o.val === "Non-Veg" ? "#c62828" : "#1b5e20")
                        : "#555",
                      fontWeight: 700, cursor: "pointer", fontSize: "0.75rem",
                    }}
                  >
                    {o.icon} {o.val}
                  </button>
                ))}
              </div>

              <div
                className="search-wrap"
                style={{
                  flex: 1, minWidth: 140,
                  display: "flex", alignItems: "center", gap: 8,
                  border: "1.5px solid #ddd", borderRadius: 20,
                  padding: "6px 12px", background: "#fff",
                }}
              >
                <span className="search-icon" style={{ fontSize: "0.85rem" }}>🔍</span>
                <input
                  className="search-input"
                  placeholder="Search items…"
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  style={{ border: "none", outline: "none", fontSize: "0.82rem", flex: 1, background: "transparent" }}
                />
              </div>
            </div>

            {/* Items grid */}
            {filteredItems.length === 0 ? (
              <div
                className="empty-state"
                style={{
                  padding: "32px 16px", textAlign: "center",
                  color: "#999", display: "flex", flexDirection: "column",
                  alignItems: "center", gap: 8,
                }}
              >
                <span style={{ fontSize: "2.2rem" }}>📦</span>
                <h3 style={{ fontSize: "0.95rem", margin: 0 }}>No items match</h3>
                <p style={{ margin: 0, fontSize: "0.82rem" }}>Try a different filter or add items from the Items page.</p>
              </div>
            ) : (
              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(168px, 1fr))",
                gap: 12,
              }}>
                {filteredItems.map((item) => (
                  <SelectorCard
                    key={item._id}
                    item={item}
                    selected={cartIds.has(item._id)}
                    onToggle={toggleItem}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Cart card */}
          {cart.length > 0 && (
            <div
              className="card fade-in"
              style={{
                background: "#fff", borderRadius: 12,
                border: "1px solid #e2e8f0",
                boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
                padding: "20px 22px",
              }}
            >
              <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                marginBottom: 14, paddingBottom: 12, borderBottom: "1px solid #f0f0f0",
              }}>
                <h2 style={{ margin: 0, fontSize: "1rem", fontWeight: 700 }}>
                  🛒 Cart ({cart.length} item{cart.length !== 1 ? "s" : ""})
                </h2>
                <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#2e7d32" }}>
                  ₹{summary.grandTotal.toFixed(2)} total
                </span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {cart.map((row, idx) => (
                  <CartRow
                    key={row.item._id}
                    row={row} idx={idx}
                    onChange={updateCart}
                    onRemove={removeFromCart}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Bottom save CTA */}
          <Button size="lg" loading={saving} onClick={handleSave} style={{ width: "100%" }}>
            💾 Save Invoice & Download PDF
          </Button>
        </div>

        {/* ── RIGHT panel — live preview ── */}
        <div
          className="split-right"
          style={{
            padding: "24px 24px 24px 12px",
            position: "sticky",
            top: 80,
            // FIX: explicit max-height + overflow so preview scrolls independently
            maxHeight: "calc(100vh - 80px)",
            overflowY: "auto",
            alignSelf: "start",
          }}
        >
          <div style={{
            fontSize: "0.7rem", fontWeight: 700, color: "#999",
            textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 8,
          }}>
            Live Preview
          </div>
          <LiveInvoicePreview
            customer={customer}
            lineItems={lineItems}
            summary={summary}
          />
        </div>
      </div>
    </div>
  );
}
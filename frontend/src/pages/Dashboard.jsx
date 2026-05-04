import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from "recharts";
import api      from "../api/axios";
import StatCard from "../components/StatCard";
import Button   from "../components/Button";

const formatDate = (d) =>
  new Date(d).toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
  });

const fmtINR = (n) =>
  "₹" + parseFloat(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 });

// ── Custom chart tooltip ──────────────────────────────────────────────────────
function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "#fff", border: "1px solid #e4ebe4",
      borderRadius: 12, padding: "10px 16px",
      boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
      fontSize: "0.82rem",
    }}>
      <div style={{ fontWeight: 700, marginBottom: 4, color: "#0d1f0e" }}>{label}</div>
      <div style={{ color: "#2e7d32", fontWeight: 600 }}>
        Revenue: {fmtINR(payload[0].value)}
      </div>
    </div>
  );
}

// ── Invoice preview modal ─────────────────────────────────────────────────────
function PreviewModal({ invoice, onClose, onDownload, downloading }) {
  if (!invoice) return null;

  // Safe accessors — guard against missing nested fields
  const cust = invoice.customer || {};

  return (
    <div
      style={{
        position: "fixed", inset: 0,
        background: "rgba(0,0,0,0.5)",
        display: "flex", alignItems: "center", justifyContent: "center",
        zIndex: 1000, padding: 20,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "#fff", borderRadius: 16,
          width: "100%", maxWidth: 740,
          maxHeight: "90vh", overflowY: "auto",
          boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal header */}
        <div style={{
          background: "linear-gradient(135deg, #2e7d32, #388e3c)",
          padding: "24px 28px",
          display: "flex", justifyContent: "space-between", alignItems: "flex-start",
          borderRadius: "16px 16px 0 0",
        }}>
          <div>
            <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#fff" }}>
              🥗 HealthyChef
            </div>
            <div style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.7)", marginTop: 2 }}>
              Fresh. Healthy. Delivered.
            </div>
          </div>
          <div style={{ textAlign: "right", color: "#fff" }}>
            <div style={{ fontSize: "1rem", fontWeight: 800 }}>INVOICE</div>
            <div style={{ fontSize: "0.82rem", opacity: 0.8, marginTop: 2 }}>
              {invoice.invoiceNumber}
            </div>
          </div>
        </div>

        <div style={{ padding: "24px 28px" }}>
          {/* Billing */}
          <div style={{ display: "flex", gap: 24, marginBottom: 20 }}>
            <div style={{ flex: 1 }}>
              <div style={{
                fontSize: "0.68rem", fontWeight: 700, color: "#2e7d32",
                textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4,
              }}>
                Billed To
              </div>
              <div style={{ fontWeight: 700, color: "#0d1f0e", fontSize: "0.95rem" }}>
                {cust.fullName || "—"}
              </div>
              <div style={{ fontSize: "0.8rem", color: "#7a9480", marginTop: 2 }}>
                {cust.email || "—"}
              </div>
              <div style={{ fontSize: "0.8rem", color: "#7a9480" }}>
                {cust.phone || "—"}
              </div>
              <div style={{ fontSize: "0.75rem", color: "#7a9480", marginTop: 2 }}>
                {cust.address || "—"}
              </div>
            </div>
            <div style={{ fontSize: "0.8rem", color: "#7a9480", textAlign: "right" }}>
              <div>
                <strong style={{ color: "#3d5a3e" }}>Date:</strong>{" "}
                {formatDate(invoice.invoiceDate || invoice.createdAt)}
              </div>
              <div style={{ marginTop: 4 }}>
                <strong style={{ color: "#3d5a3e" }}>Due:</strong>{" "}
                {invoice.dueDate ? formatDate(invoice.dueDate) : "Upon Receipt"}
              </div>
            </div>
          </div>

          {/* Line items table */}
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem", marginBottom: 16 }}>
            <thead>
              <tr style={{ background: "#2e7d32" }}>
                {["Item", "Variant", "Qty", "Unit Price", "GST", "Discount", "Total"].map((h) => (
                  <th key={h} style={{
                    padding: "9px 10px", color: "#fff",
                    textAlign: ["Total", "Unit Price"].includes(h) ? "right"
                              : ["Qty", "GST", "Discount"].includes(h) ? "center"
                              : "left",
                    fontWeight: 600, fontSize: "0.72rem", letterSpacing: "0.02em",
                  }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(invoice.lineItems || []).map((it, i) => (
                <tr key={i} style={{
                  background: i % 2 === 0 ? "#f8faf8" : "#fff",
                  borderBottom: "1px solid #e4ebe4",
                }}>
                  <td style={{ padding: "9px 10px", fontWeight: 600, color: "#0d1f0e" }}>
                    {it.itemName}
                  </td>
                  <td style={{ padding: "9px 10px", color: "#7a9480" }}>
                    {it.variant || "—"}
                  </td>
                  <td style={{ padding: "9px 10px", textAlign: "center", color: "#3d5a3e" }}>
                    {it.quantity}
                  </td>
                  <td style={{ padding: "9px 10px", textAlign: "right", color: "#3d5a3e" }}>
                    ₹{parseFloat(it.basePrice || 0).toFixed(2)}
                  </td>
                  <td style={{ padding: "9px 10px", textAlign: "center", color: "#7a9480" }}>
                    {it.gstPercent}%
                  </td>
                  <td style={{ padding: "9px 10px", textAlign: "center", color: "#7a9480" }}>
                    {it.discountType === "percent"
                      ? `${it.discountValue}%`
                      : `₹${parseFloat(it.discountValue || 0).toFixed(2)}`}
                  </td>
                  <td style={{ padding: "9px 10px", textAlign: "right", fontWeight: 700, color: "#2e7d32" }}>
                    ₹{parseFloat(it.rowTotal || 0).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 20 }}>
            <div style={{ minWidth: 260 }}>
              {[
                { label: "Subtotal",       val: fmtINR(invoice.subtotal),      color: "#0d1f0e" },
                { label: "Total Discount", val: `– ${fmtINR(invoice.totalDiscount)}`, color: "#c62828" },
                { label: "Total GST",      val: `+ ${fmtINR(invoice.totalGST)}`, color: "#1565c0" },
              ].map((r) => (
                <div key={r.label} style={{
                  display: "flex", justifyContent: "space-between",
                  padding: "6px 0", borderBottom: "1px solid #e4ebe4", fontSize: "0.85rem",
                }}>
                  <span style={{ color: "#7a9480", fontWeight: 500 }}>{r.label}</span>
                  <span style={{ color: r.color, fontWeight: 600 }}>{r.val}</span>
                </div>
              ))}
              <div style={{
                display: "flex", justifyContent: "space-between",
                background: "#2e7d32", color: "#fff",
                padding: "12px 16px", borderRadius: 10, marginTop: 10,
                fontWeight: 700, fontSize: "1rem",
              }}>
                <span>GRAND TOTAL</span>
                <span>{fmtINR(invoice.grandTotal)}</span>
              </div>
            </div>
          </div>

          {/* Health summary */}
          <div style={{
            background: "#f1f8e9", border: "1px solid #a5d6a7",
            borderRadius: 12, padding: "14px 18px",
            display: "flex", gap: 24, justifyContent: "space-around", marginBottom: 20,
          }}>
            {[
              {
                label: "Total Calories",
                value: (invoice.lineItems || [])
                  .reduce((s, r) => s + (r.calories || 0) * (r.quantity || 0), 0)
                  .toFixed(0) + " kcal",
                icon: "🔥",
              },
              {
                label: "Total Protein",
                value: (invoice.lineItems || [])
                  .reduce((s, r) => s + (r.protein || 0) * (r.quantity || 0), 0)
                  .toFixed(1) + " g",
                icon: "💪",
              },
              {
                label: "Diet Type",
                value: [...new Set((invoice.lineItems || []).map(r => r.dietType || "General"))].join(", "),
                icon: "🥗",
              },
            ].map((r) => (
              <div key={r.label} style={{ textAlign: "center" }}>
                <div style={{
                  fontSize: "0.65rem", color: "#7a9480", fontWeight: 600,
                  textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4,
                }}>
                  {r.label}
                </div>
                <div style={{ fontWeight: 700, color: "#0d1f0e", fontSize: "0.9rem" }}>
                  {r.icon} {r.value}
                </div>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <Button variant="secondary" onClick={onClose}>Close</Button>
            <Button
              variant="primary"
              loading={downloading}
              onClick={() => onDownload(invoice)}
            >
              ⬇ Download PDF
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Confirm delete modal ──────────────────────────────────────────────────────
function ConfirmDeleteModal({ invoice, onClose, onConfirm, deleting }) {
  if (!invoice) return null;
  return (
    <div
      style={{
        position: "fixed", inset: 0,
        background: "rgba(0,0,0,0.5)",
        display: "flex", alignItems: "center", justifyContent: "center",
        zIndex: 1000, padding: 20,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "#fff", borderRadius: 16, padding: 32,
          width: "100%", maxWidth: 420,
          boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
          textAlign: "center",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ fontSize: "2.4rem", marginBottom: 12 }}>🗑️</div>
        <h2 style={{ fontSize: "1.15rem", fontWeight: 800, color: "#0d1f0e", marginBottom: 10 }}>
          Delete Invoice?
        </h2>
        <p style={{ fontSize: "0.875rem", color: "#7a9480", lineHeight: 1.6, marginBottom: 24 }}>
          You're about to permanently delete{" "}
          <strong style={{ color: "#0d1f0e" }}>{invoice.invoiceNumber}</strong> for{" "}
          <strong style={{ color: "#0d1f0e" }}>{invoice.customer?.fullName}</strong>.
          <br />This action cannot be undone.
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
          <Button variant="secondary" onClick={onClose} disabled={deleting}>
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={deleting}
            onClick={() => onConfirm(invoice._id)}
          >
            Delete Invoice
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Main Dashboard ────────────────────────────────────────────────────────────
export default function Dashboard() {
  const [invoices,       setInvoices]       = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [downloading,    setDownloading]    = useState(null);
  const [deleting,       setDeleting]       = useState(null);
  const [previewInv,     setPreviewInv]     = useState(null);
  const [previewLoading, setPreviewLoading] = useState(null);
  const [deleteTarget,   setDeleteTarget]   = useState(null);
  const navigate = useNavigate();

  // ✅ FIX: fetchInvoices defined outside useEffect so it can be called by Refresh
  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/invoices");
      // ✅ FIX: Guard — ensure data is always an array before setting state
      setInvoices(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error("Failed to load invoices");
      setInvoices([]); // ✅ FIX: never leave state as undefined
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchInvoices(); }, []);

  const downloadPDF = async (inv) => {
    setDownloading(inv._id);
    try {
      const res = await fetch(`/api/invoices/${inv._id}/pdf`);
      if (!res.ok) throw new Error(`PDF failed: ${res.status}`);
      const blob = await res.blob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href = url; a.download = `${inv.invoiceNumber}.pdf`;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
      toast.success("PDF downloaded! 📄");
    } catch (err) {
      console.error(err);
      toast.error("PDF download failed");
    } finally {
      setDownloading(null);
    }
  };

  const openPreview = async (inv) => {
    setPreviewLoading(inv._id);
    try {
      const { data } = await api.get(`/invoices/${inv._id}`);
      setPreviewInv(data);
    } catch {
      toast.error("Could not load invoice details");
    } finally {
      setPreviewLoading(null);
    }
  };

  const handleDeleteConfirm = async (id) => {
    setDeleting(id);
    try {
      await api.delete(`/invoices/${id}`);
      toast.success("Invoice deleted");
      setDeleteTarget(null);
      fetchInvoices();
    } catch {
      toast.error("Delete failed");
    } finally {
      setDeleting(null);
    }
  };

  // ✅ FIX: All derived values guard against empty/undefined array
  const totalRevenue  = invoices.reduce((s, i) => s + (i.grandTotal || 0), 0);
  const totalInvoices = invoices.length;
  const avgOrder      = totalInvoices > 0 ? totalRevenue / totalInvoices : 0;
  const thisMonth     = invoices.filter((i) => {
    const d = new Date(i.invoiceDate || i.createdAt);
    const n = new Date();
    return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
  }).length;

  const chartData = useMemo(() => {
    const map = {};
    invoices.forEach((inv) => {
      const d   = new Date(inv.invoiceDate || inv.createdAt);
      const key = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
      map[key]  = (map[key] || 0) + (inv.grandTotal || 0);
    });
    return Object.entries(map)
      .slice(-8)
      .map(([month, revenue]) => ({ month, revenue: parseFloat(revenue.toFixed(2)) }));
  }, [invoices]);

  // ✅ FIX: Replaced React Fragment <> with a real div wrapper
  //         so layout engine has a proper DOM root for flex/grid measurement
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>

      {/* ── Page Header ─────────────────────────────────────────────────── */}
      <div
        className="page-header fade-in"
        style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          flexWrap: "wrap", gap: 12, marginBottom: 24,
        }}
      >
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>Invoice Dashboard</h1>
          <p className="page-subtitle" style={{ margin: "4px 0 0", color: "#7a9480" }}>
            Track revenue, manage invoices, monitor business health
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Button variant="secondary" onClick={fetchInvoices}>↻ Refresh</Button>
          <Button size="lg" onClick={() => navigate("/invoices/new")}>＋ New Invoice</Button>
        </div>
      </div>

      {/* ── Stat Cards ──────────────────────────────────────────────────── */}
      <div
        className="stats-grid stagger"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: 16, marginBottom: 24,
        }}
      >
        <StatCard
          icon="📄" label="Total Invoices" value={totalInvoices}
          iconBg="#e8f5e9" iconColor="#2e7d32"
          trend={totalInvoices > 0 ? `${thisMonth} this month` : "No invoices yet"}
        />
        <StatCard
          icon="💰" label="Total Revenue" value={totalRevenue}
          iconBg="#fff8e1" iconColor="#e65100"
          trend="All time earnings"
        />
        <StatCard
          icon="📈" label="Avg. Order Value" value={avgOrder}
          iconBg="#e3f2fd" iconColor="#1565c0"
          trend="Per invoice average"
        />
        <StatCard
          icon="🥗" label="Healthy Servings" value={totalInvoices * 3}
          iconBg="#f3e5f5" iconColor="#6a1b9a"
          trend="Estimated meals served"
        />
      </div>

      {/* ── Quick Actions ───────────────────────────────────────────────── */}
      <div style={{ display: "flex", gap: 10, marginBottom: 24, flexWrap: "wrap" }}>
        {[
          { icon: "➕", label: "New Invoice",  action: () => navigate("/invoices/new") },
          { icon: "🍽️", label: "Manage Items", action: () => navigate("/items") },
          { icon: "💪", label: "High Protein", action: () => navigate("/items") },
          { icon: "⚖️", label: "Weight Loss",  action: () => navigate("/items") },
        ].map((qa) => (
          <button
            key={qa.label}
            onClick={qa.action}
            style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "9px 18px", borderRadius: 10,
              background: "#f8faf8", border: "1.5px solid #e4ebe4",
              cursor: "pointer", fontSize: "0.82rem", fontWeight: 600,
              color: "#3d5a3e", transition: "all 0.18s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background  = "#e8f5e9";
              e.currentTarget.style.borderColor = "#a5d6a7";
              e.currentTarget.style.transform   = "translateY(-1px)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background  = "#f8faf8";
              e.currentTarget.style.borderColor = "#e4ebe4";
              e.currentTarget.style.transform   = "none";
            }}
          >
            <span style={{ fontSize: "0.95rem" }}>{qa.icon}</span>
            {qa.label}
          </button>
        ))}
      </div>

      {/* ── Revenue Chart ───────────────────────────────────────────────── */}
      {chartData.length > 0 && (
        <div
          className="chart-card fade-in"
          style={{
            background: "#fff", borderRadius: 14,
            border: "1px solid #e4ebe4", padding: "20px 24px",
            marginBottom: 24,
          }}
        >
          <h2 style={{ fontSize: "1rem", fontWeight: 700, marginBottom: 16 }}>
            📊 Revenue Overview
          </h2>
          <ResponsiveContainer width="100%" height={230}>
            <AreaChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#2e7d32" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#2e7d32" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4ebe4" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: "#7a9480" }}
                axisLine={false} tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => "₹" + (v >= 1000 ? (v / 1000).toFixed(1) + "k" : v)}
                tick={{ fontSize: 11, fill: "#7a9480" }}
                axisLine={false} tickLine={false} width={60}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone" dataKey="revenue"
                stroke="#2e7d32" strokeWidth={2.5} fill="url(#revGrad)"
                dot={{ fill: "#2e7d32", r: 4, strokeWidth: 2, stroke: "#fff" }}
                activeDot={{ r: 6, fill: "#2e7d32" }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* ── Invoices Table ──────────────────────────────────────────────── */}
      <div
        style={{
          background: "#fff", borderRadius: 14,
          border: "1px solid #e4ebe4", overflow: "hidden",
        }}
      >
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "20px 24px 16px",
        }}>
          <h2 style={{ margin: 0, fontSize: "1rem", fontWeight: 700 }}>🧾 All Invoices</h2>
          <span style={{ fontSize: "0.78rem", color: "#7a9480", fontWeight: 600 }}>
            {totalInvoices} record{totalInvoices !== 1 ? "s" : ""}
          </span>
        </div>

        {loading ? (
          <div style={{
            display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center",
            padding: "48px 20px", gap: 12, color: "#7a9480",
          }}>
            <div style={{
              width: 36, height: 36,
              border: "3px solid #e4ebe4",
              borderTopColor: "#2e7d32",
              borderRadius: "50%",
              animation: "spin 0.8s linear infinite",
            }} />
            <span>Loading invoices…</span>
          </div>

        ) : invoices.length === 0 ? (
          <div style={{
            display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center",
            padding: "60px 20px", gap: 12, textAlign: "center",
          }}>
            <span style={{ fontSize: "3rem" }}>📄</span>
            <h3 style={{ margin: 0, color: "#0d1f0e" }}>No invoices yet</h3>
            <p style={{ margin: 0, color: "#7a9480", fontSize: "0.88rem" }}>
              Create your first invoice to start tracking revenue.
            </p>
            <Button onClick={() => navigate("/invoices/new")} style={{ marginTop: 8 }}>
              ＋ Create Invoice
            </Button>
          </div>

        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "#f8faf8", borderBottom: "1px solid #e4ebe4" }}>
                  {["Invoice #", "Customer", "Email", "Date", "Amount", "Actions"].map((h) => (
                    <th key={h} style={{
                      padding: "12px 16px", textAlign: "left",
                      fontSize: "0.75rem", fontWeight: 700,
                      color: "#7a9480", textTransform: "uppercase",
                      letterSpacing: "0.04em",
                      ...(h === "Actions" ? { textAlign: "center", minWidth: 200 } : {}),
                    }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr
                    key={inv._id}
                    onClick={() => openPreview(inv)}
                    style={{
                      borderBottom: "1px solid #f0f4f0",
                      cursor: "pointer",
                      transition: "background 0.15s",
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = "#f8faf8"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                  >
                    <td style={{ padding: "14px 16px" }}>
                      <span style={{
                        background: "#e8f5e9", color: "#2e7d32",
                        padding: "3px 10px", borderRadius: 99,
                        fontSize: "0.75rem", fontWeight: 700,
                      }}>
                        {inv.invoiceNumber}
                      </span>
                    </td>

                    <td style={{ padding: "14px 16px" }}>
                      <span style={{ fontWeight: 700, color: "#0d1f0e" }}>
                        {/* ✅ FIX: safe access — inv.customer could be undefined if
                            the DB document was saved with a different schema */}
                        {inv.customer?.fullName || "—"}
                      </span>
                    </td>

                    <td style={{ padding: "14px 16px" }}>
                      <span style={{ color: "#7a9480", fontSize: "0.85rem" }}>
                        {inv.customer?.email || "—"}
                      </span>
                    </td>

                    <td style={{ padding: "14px 16px" }}>
                      <span style={{ color: "#7a9480", fontSize: "0.85rem" }}>
                        {formatDate(inv.invoiceDate || inv.createdAt)}
                      </span>
                    </td>

                    <td style={{ padding: "14px 16px" }}>
                      <span style={{ fontWeight: 800, color: "#2e7d32", fontSize: "0.95rem" }}>
                        {fmtINR(inv.grandTotal)}
                      </span>
                    </td>

                    <td
                      style={{ padding: "14px 16px" }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                        <Button
                          variant="secondary" size="sm"
                          loading={previewLoading === inv._id}
                          onClick={() => openPreview(inv)}
                        >
                          👁 View
                        </Button>
                        <Button
                          variant="blue" size="sm"
                          loading={downloading === inv._id}
                          onClick={() => downloadPDF(inv)}
                        >
                          ⬇ PDF
                        </Button>
                        <button
                          onClick={() => setDeleteTarget(inv)}
                          style={{
                            height: 32, padding: "0 10px", borderRadius: 7,
                            border: "1.5px solid #fecaca", background: "#fff0f0",
                            color: "#c62828", cursor: "pointer",
                            fontSize: "0.78rem", fontWeight: 600,
                            display: "flex", alignItems: "center", gap: 4,
                            transition: "all 0.18s ease",
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.background = "#fee2e2"; }}
                          onMouseLeave={(e) => { e.currentTarget.style.background = "#fff0f0"; }}
                        >
                          🗑 Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Modals ──────────────────────────────────────────────────────── */}
      {previewInv && (
        <PreviewModal
          invoice={previewInv}
          onClose={() => setPreviewInv(null)}
          onDownload={(inv) => { downloadPDF(inv); setPreviewInv(null); }}
          downloading={!!downloading}
        />
      )}

      {deleteTarget && (
        <ConfirmDeleteModal
          invoice={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDeleteConfirm}
          deleting={!!deleting}
        />
      )}
    </div>
  );
}
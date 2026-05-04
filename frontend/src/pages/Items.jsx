import { useState, useEffect, useMemo } from "react";
import toast from "react-hot-toast";
import api from "../api/axios";
import Button from "../components/Button";
import DietBadge from "../components/DietBadge";
import { getItemImage, DIET_FILTER_IMAGES } from "../components/imageMap";

const DIET_TYPES = ["General", "Weight Loss", "High Protein", "Diabetic", "Vegan", "Keto"];

const emptyForm = {
  name: "",
  description: "",
  basePrice: "",
  calories: "",
  protein: "",
  dietType: "General",
  isVeg: true,
  variants: [{ label: "", value: "" }],
};

// ── Strict veg check — ALWAYS use this helper, never inline ──────────────────
// isVeg stored as boolean. Old data may have undefined → treat as veg.
const itemIsVeg = (item) => item.isVeg !== false;

const SAMPLE_ITEMS = [
  { _id: "s1",  name: "Paneer Tikka",      basePrice: 249, dietType: "High Protein", isVeg: true,  calories: 320, protein: 24, description: "Soft paneer cubes marinated in spiced yogurt, char-grilled to perfection.", variants: [] },
  { _id: "s2",  name: "Veg Salad Bowl",    basePrice: 199, dietType: "Weight Loss",  isVeg: true,  calories: 180, protein: 8,  description: "Fresh seasonal vegetables tossed in a light lemon-herb dressing.", variants: [] },
  { _id: "s3",  name: "Dal Rice",          basePrice: 149, dietType: "General",      isVeg: true,  calories: 410, protein: 14, description: "Wholesome yellow dal served with steamed basmati rice.", variants: [] },
  { _id: "s4",  name: "Grilled Chicken",   basePrice: 299, dietType: "High Protein", isVeg: false, calories: 280, protein: 38, description: "Tender chicken breast grilled with herbs, served with steamed broccoli.", variants: [] },
  { _id: "s5",  name: "Chicken Curry",     basePrice: 279, dietType: "General",      isVeg: false, calories: 390, protein: 32, description: "Classic home-style chicken curry cooked in aromatic spices.", variants: [] },
  { _id: "s6",  name: "Fish Fry",          basePrice: 320, dietType: "Keto",         isVeg: false, calories: 260, protein: 34, description: "Crispy pan-fried fish fillet seasoned with coastal spices.", variants: [] },
  { _id: "s7",  name: "Avocado Salad",     basePrice: 220, dietType: "Vegan",        isVeg: true,  calories: 210, protein: 5,  description: "Creamy avocado with cherry tomatoes, cucumber and citrus dressing.", variants: [] },
  { _id: "s8",  name: "Mushroom Stir Fry", basePrice: 210, dietType: "Vegan",        isVeg: true,  calories: 190, protein: 7,  description: "Button and shiitake mushrooms stir-fried in garlic and sesame oil.", variants: [] },
  { _id: "s9",  name: "Egg Bhurji",        basePrice: 180, dietType: "High Protein", isVeg: false, calories: 240, protein: 18, description: "Scrambled eggs cooked with onions, tomatoes and Indian spices.", variants: [] },
  { _id: "s10", name: "Oats Bowl",         basePrice: 130, dietType: "Weight Loss",  isVeg: true,  calories: 220, protein: 9,  description: "Rolled oats cooked with almond milk, topped with fresh berries.", variants: [] },
];

// ── Diet filter bar ──────────────────────────────────────────────────────────
function DietFilterBar({ active, onChange }) {
  return (
    <div className="filter-section">
      <div className="filter-label">Filter by Diet</div>
      <div className="diet-filters">
        {["All", ...DIET_TYPES].map((f) => {
          const cfg = DIET_FILTER_IMAGES[f] || DIET_FILTER_IMAGES["General"];
          return (
            <button
              key={f}
              className={"diet-filter-card" + (active === f ? " active" : "")}
              onClick={() => onChange(f)}
            >
              <img
                src={cfg.img}
                alt={f}
                className="diet-filter-img"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                  e.currentTarget.nextSibling && (e.currentTarget.nextSibling.style.display = "flex");
                }}
              />
              <span className="diet-filter-label">{cfg.emoji} {f}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── Veg toggle ───────────────────────────────────────────────────────────────
function VegToggle({ active, onChange }) {
  const opts = [
    { val: "All",     icon: "🍽️", label: "All",     activeClass: "active-all" },
    { val: "Veg",     icon: "🌱", label: "Veg",     activeClass: "active-veg" },
    { val: "Non-Veg", icon: "🍗", label: "Non-Veg", activeClass: "active-nonveg" },
  ];
  return (
    <div className="veg-toggle">
      {opts.map((o) => (
        <button
          key={o.val}
          className={"veg-btn" + (active === o.val ? " " + o.activeClass : "")}
          onClick={() => onChange(o.val)}
        >
          {o.icon} {o.label}
        </button>
      ))}
    </div>
  );
}

// ── Recommended strip ────────────────────────────────────────────────────────
function RecommendedStrip({ items, dietFilter }) {
  // Stable picks — re-compute only when filter changes, not on every render
  const picks = useMemo(() => {
    const pool = dietFilter !== "All"
      ? items.filter((i) => i.dietType === dietFilter)
      : items;
    // Deterministic shuffle: sort by _id then slice
    return [...pool].sort((a, b) => (a._id > b._id ? 1 : -1)).slice(0, 5);
  }, [items, dietFilter]);

  if (picks.length === 0) return null;

  return (
    <div className="recommended-section">
      <div className="recommended-label">
        <span>⚡</span>
        {dietFilter !== "All" ? `Top ${dietFilter} picks` : "Recommended for you"}
      </div>
      <div className="recommended-strip">
        {picks.map((item) => (
          <div key={item._id} className="recommended-pill">
            <img
              src={getItemImage(item.name, item.dietType, itemIsVeg(item))}
              alt={item.name}
              onError={(e) => { e.currentTarget.style.display = "none"; }}
            />
            <span className="recommended-pill-name">{item.name}</span>
            <span className="recommended-pill-price">₹{parseFloat(item.basePrice).toFixed(0)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Item Card ────────────────────────────────────────────────────────────────
function ItemCard({ item, onEdit, onDelete }) {
  const [imgError, setImgError] = useState(false);
  const isVeg = itemIsVeg(item);
  // Pass isVeg so image resolver picks correct non-veg fallback if needed
  const imgSrc = getItemImage(item.name, item.dietType, isVeg);

  return (
    <div className="item-card fade-in">
      {/* Thumbnail */}
      <div className="item-card-thumb">
        {!imgError ? (
          <img
            src={imgSrc}
            alt={item.name}
            loading="lazy"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="item-card-thumb-fallback">
            {isVeg ? "🥗" : "🍗"}
          </div>
        )}

        {/* Veg / Non-veg dot — FSSAI style */}
        <div
          className="veg-indicator"
          title={isVeg ? "Vegetarian" : "Non-Vegetarian"}
          style={{
            borderColor: isVeg ? "#2e7d32" : "#c62828",
            color:       isVeg ? "#2e7d32" : "#c62828",
          }}
        >
          ●
        </div>
      </div>

      {/* Body */}
      <div className="item-card-body">
        <div className="item-card-name">{item.name}</div>
        {item.description && (
          <div className="item-card-desc">{item.description}</div>
        )}

        <div className="nutrition-pills">
          <DietBadge type={item.dietType} />
          {item.calories > 0 && (
            <span className="nutrition-pill" style={{ background: "#fff8e1", color: "#e65100" }}>
              🔥 {item.calories} kcal
            </span>
          )}
          {item.protein > 0 && (
            <span className="nutrition-pill" style={{ background: "#fce4ec", color: "#880e4f" }}>
              💪 {item.protein}g protein
            </span>
          )}
        </div>

        {item.variants?.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 2 }}>
            {item.variants.map((v, i) => (
              <span key={i} className="badge badge-grey" style={{ fontSize: "0.68rem" }}>
                {v.label}: {v.value}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="item-card-footer">
        <div className="item-card-price">₹{parseFloat(item.basePrice).toFixed(2)}</div>
        <div style={{ display: "flex", gap: 6 }}>
          <button
            className="icon-action-btn edit-btn"
            onClick={() => onEdit(item)}
            title="Edit item"
          >
            ✏️
          </button>
          <button
            className="icon-action-btn delete-btn"
            onClick={() => onDelete(item._id, item.name)}
            title="Delete item"
          >
            🗑️
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Items page ──────────────────────────────────────────────────────────
export default function Items() {
  const [items,      setItems]      = useState([]);
  const [showModal,  setShowModal]  = useState(false);
  const [form,       setForm]       = useState(emptyForm);
  const [editId,     setEditId]     = useState(null);
  const [loading,    setLoading]    = useState(false);
  const [fetching,   setFetching]   = useState(true);
  const [dietFilter, setDietFilter] = useState("All");
  const [vegFilter,  setVegFilter]  = useState("All");
  const [searchQ,    setSearchQ]    = useState("");

  useEffect(() => { fetchItems(); }, []);

  const fetchItems = async () => {
    setFetching(true);
    try {
      const { data } = await api.get("/items");
      setItems(data);
    } catch {
      toast.error("Failed to load items");
    } finally {
      setFetching(false);
    }
  };

  const openCreate = () => { setForm(emptyForm); setEditId(null); setShowModal(true); };

  const openEdit = (item) => {
    setForm({
      name:        item.name,
      description: item.description || "",
      basePrice:   item.basePrice,
      calories:    item.calories || "",
      protein:     item.protein  || "",
      dietType:    item.dietType || "General",
      isVeg:       itemIsVeg(item),           // ← strict
      variants:    item.variants?.length > 0 ? item.variants : [{ label: "", value: "" }],
    });
    setEditId(item._id);
    setShowModal(true);
  };

  const closeModal = () => { setShowModal(false); setForm(emptyForm); setEditId(null); };

  const handleVariantChange = (i, field, val) =>
    setForm({ ...form, variants: form.variants.map((v, idx) => idx === i ? { ...v, [field]: val } : v) });

  const addVariant    = () => setForm({ ...form, variants: [...form.variants, { label: "", value: "" }] });
  const removeVariant = (i) => setForm({ ...form, variants: form.variants.filter((_, idx) => idx !== i) });

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}"?`)) return;
    try {
      await api.delete(`/items/${id}`);
      toast.success("Item deleted");
      fetchItems();
    } catch {
      toast.error("Delete failed");
    }
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) { toast.error("Item name is required"); return; }
    if (!form.basePrice || parseFloat(form.basePrice) < 0) { toast.error("Valid price required"); return; }

    const payload = {
      name:        form.name.trim(),
      description: form.description.trim(),
      basePrice:   parseFloat(form.basePrice),
      calories:    parseFloat(form.calories)  || 0,
      protein:     parseFloat(form.protein)   || 0,
      dietType:    form.dietType,
      isVeg:       form.isVeg,               // ← store strict boolean
      variants:    form.variants.filter((v) => v.label.trim() && v.value.trim()),
    };

    setLoading(true);
    try {
      if (editId) {
        await api.put(`/items/${editId}`, payload);
        toast.success("Item updated ✅");
      } else {
        await api.post("/items", payload);
        toast.success("Item created ✅");
      }
      closeModal();
      fetchItems();
    } catch (err) {
      toast.error(err.response?.data?.message || "Save failed");
    } finally {
      setLoading(false);
    }
  };

  // ── FILTER — strict isVeg === true / isVeg === false ─────────────────────
  const filtered = useMemo(() => items.filter((item) => {
    const matchDiet = dietFilter === "All" || item.dietType === dietFilter;

    let matchVeg = true;
    if (vegFilter === "Veg")     matchVeg = itemIsVeg(item);          // isVeg !== false
    if (vegFilter === "Non-Veg") matchVeg = item.isVeg === false;     // strictly false

    const matchSearch = !searchQ || item.name.toLowerCase().includes(searchQ.toLowerCase());
    return matchDiet && matchVeg && matchSearch;
  }), [items, dietFilter, vegFilter, searchQ]);

  // ── Fallback to SAMPLE_ITEMS when catalogue is empty ─────────────────────
  const displayItems = items.length === 0 ? SAMPLE_ITEMS : filtered;

  return (
    <>
      {/* ── Header ── */}
      <div className="page-header fade-in">
        <div>
          <h1 className="page-title">Items & Inventory</h1>
          <p className="page-subtitle">
            {items.length} product{items.length !== 1 ? "s" : ""} in catalogue
            {filtered.length !== items.length && ` · ${filtered.length} shown`}
          </p>
        </div>
        <Button onClick={openCreate} size="lg">＋ Add Item</Button>
      </div>

      {/* ── Diet filter bar ── */}
      <DietFilterBar active={dietFilter} onChange={setDietFilter} />

      {/* ── Veg toggle + Search ── */}
      <div className="flex-between flex-wrap gap-3" style={{ marginBottom: 20 }}>
        <VegToggle active={vegFilter} onChange={setVegFilter} />
        <div className="search-wrap" style={{ width: 240 }}>
          <span className="search-icon">🔍</span>
          <input
            className="search-input"
            placeholder="Search items…"
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
          />
        </div>
      </div>

      {/* ── Recommended strip ── */}
      {!fetching && items.length > 0 && (
        <RecommendedStrip items={items} dietFilter={dietFilter} />
      )}

      {/* ── Items grid ── */}
      {fetching ? (
        <div className="loading-center">
          <div className="spinner" />
          <span>Loading inventory…</span>
        </div>
      ) : displayItems.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-icon">📦</span>
          <h3>No items found</h3>
          <p>
            {items.length === 0
              ? 'Click "＋ Add Item" to build your catalogue.'
              : "Try a different filter or search term."}
          </p>
          {items.length === 0 && <Button onClick={openCreate}>＋ Add First Item</Button>}
        </div>
      ) : (
        <div className="items-grid stagger">
          {displayItems.map((item) => (
            <ItemCard key={item._id} item={item} onEdit={openEdit} onDelete={handleDelete} />
          ))}
        </div>
      )}

      {/* ── Add / Edit modal ── */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">
              {editId ? "✏️ Edit Item" : "➕ Add New Item"}
            </h2>

            {/* Auto image preview */}
            {form.name.trim() && (
              <div style={{ marginBottom: 16, borderRadius: 12, overflow: "hidden", height: 110, position: "relative" }}>
                <img
                  src={getItemImage(form.name, form.dietType, form.isVeg)}
                  alt="preview"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  onError={(e) => { e.currentTarget.style.display = "none"; }}
                />
                <div style={{
                  position: "absolute", inset: 0,
                  background: "linear-gradient(to top, rgba(0,0,0,0.55) 0%, transparent 60%)",
                  display: "flex", alignItems: "flex-end", padding: "8px 12px",
                }}>
                  <span style={{ color: "#fff", fontSize: "0.7rem", fontWeight: 600 }}>
                    Auto-matched image preview
                  </span>
                </div>
              </div>
            )}

            {/* Name + Price */}
            <div className="form-row">
              <div className="form-group">
                <label>Item Name *</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Grilled Chicken Bowl"
                  autoFocus
                />
              </div>
              <div className="form-group">
                <label>Base Price (₹) *</label>
                <input
                  type="number" min="0" step="0.01"
                  value={form.basePrice}
                  onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
                  placeholder="0.00"
                />
              </div>
            </div>

            {/* Description */}
            <div className="form-group" style={{ marginBottom: 14 }}>
              <label>Description</label>
              <input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Short description of this item"
              />
            </div>

            {/* Nutrition */}
            <div className="form-row">
              <div className="form-group">
                <label>Calories (kcal)</label>
                <input
                  type="number" min="0"
                  value={form.calories}
                  onChange={(e) => setForm({ ...form, calories: e.target.value })}
                  placeholder="e.g. 420"
                />
              </div>
              <div className="form-group">
                <label>Protein (g)</label>
                <input
                  type="number" min="0" step="0.1"
                  value={form.protein}
                  onChange={(e) => setForm({ ...form, protein: e.target.value })}
                  placeholder="e.g. 32"
                />
              </div>
              <div className="form-group">
                <label>Diet Type</label>
                <select
                  value={form.dietType}
                  onChange={(e) => setForm({ ...form, dietType: e.target.value })}
                >
                  {DIET_TYPES.map((dt) => <option key={dt} value={dt}>{dt}</option>)}
                </select>
              </div>
            </div>

            {/* Veg / Non-veg */}
            <div className="form-group" style={{ marginBottom: 14 }}>
              <label>Food Type</label>
              <div style={{ display: "flex", gap: 10 }}>
                {[
                  { label: "🌱 Vegetarian",     val: true,  activeColor: "#2e7d32", activeBg: "#e8f5e9" },
                  { label: "🍗 Non-Vegetarian", val: false, activeColor: "#c62828", activeBg: "#fce4ec" },
                ].map((opt) => (
                  <button
                    key={String(opt.val)}
                    type="button"
                    onClick={() => setForm({ ...form, isVeg: opt.val })}
                    style={{
                      padding: "8px 20px", borderRadius: 100,
                      border: "1.5px solid",
                      borderColor: form.isVeg === opt.val ? opt.activeColor : "var(--border-2)",
                      background:  form.isVeg === opt.val ? opt.activeBg   : "var(--surface)",
                      color:       form.isVeg === opt.val ? opt.activeColor : "var(--text-muted)",
                      fontWeight: 700, cursor: "pointer", fontSize: "0.82rem",
                      transition: "var(--transition)",
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Variants */}
            <div className="form-group" style={{ marginBottom: 12 }}>
              <label>Variants (optional)</label>
              {form.variants.map((v, i) => (
                <div className="variant-row" key={i}>
                  <input
                    value={v.label}
                    onChange={(e) => handleVariantChange(i, "label", e.target.value)}
                    placeholder="Label (e.g. Size)"
                  />
                  <input
                    value={v.value}
                    onChange={(e) => handleVariantChange(i, "value", e.target.value)}
                    placeholder="Value (e.g. Large)"
                  />
                  <Button variant="danger" size="xs" onClick={() => removeVariant(i)}>✕</Button>
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={addVariant} className="mt-2">
                + Add Variant
              </Button>
            </div>

            <div className="modal-actions">
              <Button variant="secondary" onClick={closeModal}>Cancel</Button>
              <Button variant="primary" loading={loading} onClick={handleSubmit}>
                {editId ? "Update Item" : "Create Item"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
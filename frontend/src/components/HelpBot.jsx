import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import toast from "react-hot-toast";

/**
 * HelpBot — Context-aware AI Assistant for HealthyChef
 * 
 * FIXED: cart is [{item, quantity, gstPercent, ...}] — use row.item and row.quantity
 * FIXED: items and cart are now read from window.__hcState (shared global) 
 *        so HelpBot doesn't need props from parent.
 */

// ---------------- CONTEXT SUGGESTIONS ----------------
const CONTEXT_SUGGESTIONS = {
  "/dashboard": [
    { icon: "➕", text: "Create a new invoice",       action: "nav:/invoices/new" },
    { icon: "🍽️", text: "Manage your item catalogue", action: "nav:/items" },
    { icon: "💪", text: "Add High Protein items",     action: "nav:/items?diet=High+Protein" },
    { icon: "⚖️", text: "Add Weight Loss items",      action: "nav:/items?diet=Weight+Loss" },
    { icon: "📊", text: "View revenue summary",       action: "scroll:stats" },
  ],
  "/items": [
    { icon: "➕", text: "Add a new item",         action: "addItem" },
    { icon: "💪", text: "Filter: High Protein",   action: "filter:High Protein" },
    { icon: "⚖️", text: "Filter: Weight Loss",    action: "filter:Weight Loss" },
    { icon: "🌱", text: "Filter: Vegan items",    action: "filter:Vegan" },
    { icon: "🥑", text: "Filter: Keto items",     action: "filter:Keto" },
    { icon: "🧾", text: "Go create an invoice",   action: "nav:/invoices/new" },
  ],
  "/invoices/new": [
    { icon: "💪", text: "Show High Protein items", action: "filter:High Protein" },
    { icon: "⚖️", text: "Show Weight Loss items",  action: "filter:Weight Loss" },
    { icon: "🌱", text: "Show Veg items only",     action: "vegfilter:Veg" },
    { icon: "🍗", text: "Show Non-Veg items",      action: "vegfilter:Non-Veg" },
    { icon: "🏠", text: "Back to dashboard",       action: "nav:/dashboard" },
  ],
};

// ---------------- AI ENGINE ----------------
// cart = [{item, quantity, gstPercent, discountType, discountValue, variant}, ...]
// items = [{_id, name, calories, protein, dietType, isVeg, basePrice, ...}, ...]
function getAIResponse(input, { items, cart }) {
  const text = input.toLowerCase().trim();

  // Helper: total calories from cart (cart rows have .item.calories and .quantity)
  const cartTotalCals = () =>
    cart.reduce((sum, row) => sum + (row.item?.calories || 0) * (row.quantity || 1), 0);

  // Helper: total protein from cart
  const cartTotalPro = () =>
    cart.reduce((sum, row) => sum + (row.item?.protein || 0) * (row.quantity || 1), 0);

  // ── Cart: calories ──────────────────────────────────────────────────────
  if (
    (text.includes("calorie") || text.includes("kcal")) &&
    (text.includes("cart") || text.includes("order") || text.includes("selected") || text.includes("my"))
  ) {
    if (cart.length === 0) {
      return "🛒 Your cart is empty right now. Add some items first, then I can calculate your total calories!";
    }
    const total = cartTotalCals();
    const assessment =
      total < 400  ? "That's quite light — great for weight loss! 🌿" :
      total < 700  ? "That's a balanced, healthy meal range. 👍" :
      total < 1000 ? "That's on the higher side — consider swapping one item for something lighter." :
                     "That's a heavy meal. Try replacing some items with salads or low-cal options.";
    return `🔥 Your current cart has approximately ${total} kcal. ${assessment}`;
  }

  // ── Cart: protein ───────────────────────────────────────────────────────
  if (
    text.includes("protein") &&
    (text.includes("cart") || text.includes("my") || text.includes("order") || text.includes("selected"))
  ) {
    if (cart.length === 0) {
      return "🛒 Your cart is empty. Add some items and I'll tell you how much protein you're getting!";
    }
    const total = cartTotalPro();
    const assessment =
      total < 20 ? "That's low on protein. Consider adding a High Protein item like Grilled Chicken or Paneer Tikka." :
      total < 40 ? "Good protein intake! You're on track for a balanced diet. 💪" :
                   "Excellent protein intake! Perfect for muscle recovery and a high-protein diet. 🏋️";
    return `💪 Your cart has approximately ${total}g of protein. ${assessment}`;
  }

  // ── General calorie question ────────────────────────────────────────────
  if (text.includes("calorie") || text.includes("kcal")) {
    const low = items
      .filter(i => (i.calories || 0) > 0)
      .sort((a, b) => (a.calories || 0) - (b.calories || 0))
      .slice(0, 3)
      .map(i => `${i.name} (${i.calories} kcal)`);
    return low.length
      ? `🥗 Lowest calorie options available: ${low.join(", ")}. Add them to your cart for a light meal!`
      : "I don't have calorie data for items yet. Make sure calories are filled in when adding items.";
  }

  // ── Protein suggestion ──────────────────────────────────────────────────
  if (text.includes("protein")) {
    const list = items
      .filter(i => (i.protein || 0) >= 10)
      .sort((a, b) => (b.protein || 0) - (a.protein || 0))
      .slice(0, 4)
      .map(i => `${i.name} (${i.protein}g)`);
    return list.length
      ? `💪 Top high-protein items: ${list.join(", ")}. Great for muscle building and staying full longer!`
      : "No high-protein items found yet. Add items with protein data to get suggestions.";
  }

  // ── Weight loss ─────────────────────────────────────────────────────────
  if (text.includes("weight loss") || text.includes("lose weight") || text.includes("diet")) {
    const list = items
      .filter(i => i.dietType === "Weight Loss" || (i.calories || 0) < 250)
      .slice(0, 4)
      .map(i => i.name);
    return list.length
      ? `⚖️ For weight loss, I recommend: ${list.join(", ")}. These are low-calorie and nutrient-dense options!`
      : "Try filtering by 'Weight Loss' in the Items page to see diet-specific options.";
  }

  // ── Healthy / is my diet good ───────────────────────────────────────────
  if (
    text.includes("healthy") ||
    text.includes("is my diet") ||
    text.includes("good meal") ||
    text.includes("balanced")
  ) {
    if (cart.length === 0) {
      return "🥗 Your cart is empty. Add some items and I'll evaluate your meal's health score!";
    }
    const totalCal = cartTotalCals();
    const totalPro = cartTotalPro();
    const hasVeg   = cart.some(row => row.item?.isVeg !== false);
    const rating =
      totalCal < 600 && totalPro >= 20 ? "✅ Excellent! Your meal looks very healthy and balanced." :
      totalCal < 800 && totalPro >= 15 ? "👍 Your meal is reasonably healthy. Add a salad to make it even better!" :
                                         "⚠️ Your meal is calorie-heavy. Consider swapping one item with a low-calorie option.";
    return `${rating} Total: ${totalCal} kcal, ${totalPro}g protein.${hasVeg ? " Good mix of veg items too! 🌱" : ""}`;
  }

  // ── Suggest / recommend ─────────────────────────────────────────────────
  if (
    text.includes("suggest") ||
    text.includes("recommend") ||
    text.includes("what should i") ||
    text.includes("best item") ||
    text.includes("better option")
  ) {
    const best = items
      .filter(i => (i.calories || 0) > 0 && (i.protein || 0) > 0)
      .sort((a, b) => {
        const scoreA = (a.protein || 0) / ((a.calories || 1) / 100);
        const scoreB = (b.protein || 0) / ((b.calories || 1) / 100);
        return scoreB - scoreA;
      })
      .slice(0, 3)
      .map(i => `${i.name} (${i.calories} kcal, ${i.protein}g protein)`);
    return best.length
      ? `⭐ Best protein-to-calorie ratio items: ${best.join(", ")}. These give you the most nutrition per calorie!`
      : "Add items with calorie and protein data so I can give you smart recommendations!";
  }

  // ── Keto ────────────────────────────────────────────────────────────────
  if (text.includes("keto")) {
    const list = items.filter(i => i.dietType === "Keto").slice(0, 4).map(i => i.name);
    return list.length
      ? `🥑 Keto-friendly items available: ${list.join(", ")}. Low carb, high fat — great for ketosis!`
      : "No Keto items added yet. Add items with 'Keto' diet type to see them here.";
  }

  // ── Vegan ────────────────────────────────────────────────────────────────
  if (text.includes("vegan") || text.includes("plant based") || text.includes("plant-based")) {
    const list = items.filter(i => i.dietType === "Vegan").slice(0, 4).map(i => i.name);
    return list.length
      ? `🌱 Vegan options: ${list.join(", ")}. Completely plant-based and guilt-free!`
      : "No Vegan items added yet. Add items with 'Vegan' diet type to see them here.";
  }

  // ── Diabetic ────────────────────────────────────────────────────────────
  if (text.includes("diabetic") || text.includes("diabetes") || text.includes("sugar")) {
    const list = items.filter(i => i.dietType === "Diabetic").slice(0, 4).map(i => i.name);
    return list.length
      ? `🩺 Diabetic-friendly items: ${list.join(", ")}. These are low-GI, balanced meals suitable for blood sugar management.`
      : "No Diabetic items found. Filter by 'Diabetic' in the Items page to explore options.";
  }

  // ── Invoice / billing ───────────────────────────────────────────────────
  if (
    text.includes("invoice") ||
    text.includes("bill") ||
    text.includes("create order") ||
    text.includes("how to order")
  ) {
    return "🧾 To create an invoice: Go to Dashboard → click '＋ New Invoice' → select your items → fill in customer details → click 'Save & Download PDF'. Done! 📄";
  }

  // ── What is HealthyChef ─────────────────────────────────────────────────
  if (
    text.includes("healthychef") ||
    text.includes("what is this") ||
    text.includes("what is the app") ||
    text.includes("about") ||
    text.includes("purpose") ||
    text.includes("what do you do")
  ) {
    return "🥗 HealthyChef is a smart food & invoice management system. It helps food businesses track calories & protein, manage meal items, create professional invoices, and promote healthy eating — all in one place!";
  }

  // ── Hello / hi ──────────────────────────────────────────────────────────
  if (
    text === "hi" || text === "hello" || text === "hey" ||
    text.includes("good morning") || text.includes("good evening")
  ) {
    return "👋 Hey there! I'm your HealthyChef AI assistant. Ask me about calories, protein, healthy suggestions, or how to use the app!";
  }

  // ── Thanks ──────────────────────────────────────────────────────────────
  if (text.includes("thank") || text.includes("thanks") || text.includes("great") || text.includes("awesome")) {
    return "😊 Happy to help! Feel free to ask me anything about your meals, nutrition, or the app anytime!";
  }

  // ── Help / what can you do ──────────────────────────────────────────────
  if (
    text.includes("help") ||
    text.includes("what can you") ||
    text.includes("capabilities") ||
    text.includes("features")
  ) {
    return "🤖 I can help you with:\n• 🔥 Calculate cart calories & protein\n• 💪 Suggest high-protein or low-cal items\n• ⚖️ Evaluate if your meal is healthy\n• 🥑 Recommend Keto, Vegan, or Diabetic options\n• 🧾 Guide you to create invoices\nJust ask away!";
  }

  // ── Fallback — guided, never generic ───────────────────────────────────
  const cartNote = cart.length > 0
    ? `You have ${cart.length} item(s) in your cart.`
    : "Your cart is currently empty.";
  return `🥗 ${cartNote} You can ask me about calories, protein, healthy meal suggestions, diet types, or how to use HealthyChef. I'm here to help!`;
}

// ---------------- EVENT EMITTER ----------------
function emitBotAction(type, payload) {
  window.dispatchEvent(new CustomEvent("helpbot-action", { detail: { type, payload } }));
}

// ---------------- GLOBAL STATE SYNC ----------------
// NewInvoice pushes its items + cart here on every render via useEffect.
// HelpBot reads from here so it always has current data without prop drilling.
if (!window.__hcState) {
  window.__hcState = { items: [], cart: [] };
}

// ---------------- COMPONENT ----------------
// HelpBot no longer needs items/cart props — it reads from window.__hcState.
// NewInvoice calls window.__hcState = {items, cart} on every state change.
export default function HelpBot() {
  const [open,     setOpen]     = useState(false);
  const [pulse,    setPulse]    = useState(false);
  const [input,    setInput]    = useState("");
  const [tab,      setTab]      = useState("chat");
  const [messages, setMessages] = useState([
    { from: "bot", text: "👋 Hi! I'm your HealthyChef AI. Ask me about calories, protein, or healthy meal suggestions!" }
  ]);
  // Local snapshot of global state — updated on every render tick via the send handler
  const [liveItems, setLiveItems] = useState([]);
  const [liveCart,  setLiveCart]  = useState([]);

  const navigate  = useNavigate();
  const location  = useLocation();
  const bottomRef = useRef(null);

  // Pulse attention after 4 seconds
  useEffect(() => {
    const t  = setTimeout(() => setPulse(true),  4000);
    const t2 = setTimeout(() => setPulse(false), 7000);
    return () => { clearTimeout(t); clearTimeout(t2); };
  }, []);

  // Auto-scroll chat to bottom on new message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Sync live state from global whenever popup opens or tab changes
  useEffect(() => {
    if (open) {
      setLiveItems(window.__hcState?.items || []);
      setLiveCart(window.__hcState?.cart   || []);
    }
  }, [open]);

  const path        = location.pathname;
  const suggestions = CONTEXT_SUGGESTIONS[path] || CONTEXT_SUGGESTIONS["/dashboard"];

  const pageLabel = {
    "/dashboard":    "Dashboard",
    "/items":        "Items page",
    "/invoices/new": "Invoice builder",
  }[path] || "HealthyChef";

  // ── Handle suggestion button clicks ──────────────────────────────────
  const handleSuggestion = (action) => {
    setOpen(false);
    if (action.startsWith("nav:")) {
      navigate(action.slice(4));
      return;
    }
    if (action.startsWith("filter:")) {
      emitBotAction("set-diet-filter", action.slice(7));
      toast.success(`Filtering: ${action.slice(7)} 🎯`, { duration: 2000 });
      return;
    }
    if (action.startsWith("vegfilter:")) {
      emitBotAction("set-veg-filter", action.slice(10));
      toast.success(`Showing ${action.slice(10)} items 🌿`, { duration: 2000 });
      return;
    }
    if (action === "addItem") {
      emitBotAction("open-add-item", null);
      return;
    }
    if (action === "scroll:stats") {
      document.querySelector(".stats-grid")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
  };

  // ── Send chat message ─────────────────────────────────────────────────
  const sendMessage = () => {
    const trimmed = input.trim();
    if (!trimmed) return;

    // Always pull freshest data at the moment user sends
    const freshItems = window.__hcState?.items || [];
    const freshCart  = window.__hcState?.cart  || [];

    // Keep local snapshots in sync for the header badges
    setLiveItems(freshItems);
    setLiveCart(freshCart);

    const userMsg = { from: "user", text: trimmed };
    const botText = getAIResponse(trimmed, { items: freshItems, cart: freshCart });
    const botMsg  = { from: "bot",  text: botText };

    setMessages(prev => [...prev, userMsg, botMsg]);
    setInput("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // ── Cart summary for header badge ─────────────────────────────────────
  const cartCals = liveCart.reduce((s, row) => s + (row.item?.calories || 0) * (row.quantity || 1), 0);
  const cartPro  = liveCart.reduce((s, row) => s + (row.item?.protein  || 0) * (row.quantity || 1), 0);

  return (
    <>
      {open && (
        <div
          className="help-popup"
          style={{
            width: 310,
            maxHeight: 480,
            display: "flex",
            flexDirection: "column",
            padding: 0,
            overflow: "hidden",
            borderRadius: 16,
            boxShadow: "0 8px 40px rgba(0,0,0,0.18)",
            border: "1px solid var(--border)",
            background: "var(--surface)",
          }}
        >
          {/* ── Header ── */}
          <div style={{
            background: "linear-gradient(135deg, #2e7d32, #43a047)",
            padding: "14px 16px 10px",
            color: "#fff",
            flexShrink: 0,
          }}>
            <div style={{ fontWeight: 800, fontSize: "0.92rem", marginBottom: 2 }}>
              🤖 HealthyChef AI
            </div>
            <div style={{ fontSize: "0.68rem", opacity: 0.82 }}>
              📍 {pageLabel} · {liveItems.length} items available
            </div>

            {/* Cart nutrition summary */}
            {liveCart.length > 0 && (
              <div style={{
                marginTop: 8,
                background: "rgba(255,255,255,0.15)",
                borderRadius: 8,
                padding: "5px 10px",
                display: "flex",
                gap: 14,
                fontSize: "0.7rem",
                fontWeight: 600,
              }}>
                <span>🛒 {liveCart.length} item{liveCart.length !== 1 ? "s" : ""}</span>
                <span>🔥 {cartCals} kcal</span>
                <span>💪 {cartPro}g protein</span>
              </div>
            )}

            {/* Tab switcher */}
            <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
              {["chat", "quick"].map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  style={{
                    padding: "3px 12px",
                    borderRadius: 100,
                    border: "none",
                    background: tab === t ? "#fff" : "rgba(255,255,255,0.2)",
                    color: tab === t ? "#2e7d32" : "#fff",
                    fontWeight: 700,
                    fontSize: "0.7rem",
                    cursor: "pointer",
                    transition: "all 0.15s",
                  }}
                >
                  {t === "chat" ? "💬 Chat" : "⚡ Quick"}
                </button>
              ))}
            </div>
          </div>

          {/* ── CHAT TAB ── */}
          {tab === "chat" && (
            <>
              <div style={{
                flex: 1,
                overflowY: "auto",
                padding: "12px 12px 6px",
                display: "flex",
                flexDirection: "column",
                gap: 8,
                minHeight: 0,
                maxHeight: 260,
              }}>
                {messages.map((m, i) => (
                  <div
                    key={i}
                    style={{
                      alignSelf:    m.from === "user" ? "flex-end"        : "flex-start",
                      background:   m.from === "user" ? "#2e7d32"         : "var(--surface-2)",
                      color:        m.from === "user" ? "#fff"             : "var(--text-primary)",
                      padding:      "7px 11px",
                      borderRadius: m.from === "user" ? "12px 12px 2px 12px" : "12px 12px 12px 2px",
                      fontSize:     "0.76rem",
                      maxWidth:     "85%",
                      lineHeight:   1.45,
                      fontWeight:   500,
                      boxShadow:    "0 1px 3px rgba(0,0,0,0.07)",
                      whiteSpace:   "pre-wrap",
                    }}
                  >
                    {m.text}
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>

              {/* Input */}
              <div style={{
                padding: "8px 12px 12px",
                borderTop: "1px solid var(--border)",
                display: "flex",
                gap: 6,
                flexShrink: 0,
                background: "var(--surface)",
              }}>
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about calories, protein…"
                  style={{
                    flex: 1,
                    fontSize: "0.78rem",
                    padding: "7px 10px",
                    borderRadius: 8,
                    border: "1.5px solid var(--border-2)",
                    fontFamily: "var(--font-body)",
                    outline: "none",
                    background: "var(--surface-2)",
                    color: "var(--text-primary)",
                  }}
                  onFocus={(e) => { e.currentTarget.style.borderColor = "#4caf50"; }}
                  onBlur={(e)  => { e.currentTarget.style.borderColor = "var(--border-2)"; }}
                />
                <button
                  onClick={sendMessage}
                  style={{
                    padding: "7px 13px",
                    background: "#2e7d32",
                    color: "#fff",
                    border: "none",
                    borderRadius: 8,
                    fontWeight: 700,
                    fontSize: "0.78rem",
                    cursor: "pointer",
                    transition: "background 0.15s",
                    fontFamily: "var(--font-body)",
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = "#388e3c"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = "#2e7d32"; }}
                >
                  Send
                </button>
              </div>
            </>
          )}

          {/* ── QUICK TAB ── */}
          {tab === "quick" && (
            <div style={{
              flex: 1,
              overflowY: "auto",
              padding: "10px 12px 14px",
              display: "flex",
              flexDirection: "column",
              gap: 0,
            }}>
              <div style={{
                fontSize: "0.68rem",
                fontWeight: 700,
                color: "var(--text-muted)",
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                marginBottom: 8,
              }}>
                Quick actions for this page
              </div>
              {suggestions.map((s) => (
                <button
                  key={s.action}
                  className="help-suggestion"
                  onClick={() => handleSuggestion(s.action)}
                >
                  <span style={{ fontSize: "1rem" }}>{s.icon}</span>
                  <span>{s.text}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Floating button ── */}
      <button
        className="help-btn"
        onClick={() => {
          setOpen(o => {
            const next = !o;
            if (next) {
              // Sync fresh data whenever popup opens
              setLiveItems(window.__hcState?.items || []);
              setLiveCart(window.__hcState?.cart   || []);
            }
            return next;
          });
          setPulse(false);
        }}
        title={open ? "Close assistant" : "Open HealthyChef AI"}
        aria-label="Toggle HealthyChef AI assistant"
        style={{
          animation: pulse && !open ? "helpPulse 0.8s ease 3" : "none",
        }}
      >
        {open ? "✕" : "💬"}
      </button>

      <style>{`
        @keyframes helpPulse {
          0%   { box-shadow: 0 4px 20px rgba(46,125,50,0.25), 0 0 0 0 rgba(46,125,50,0.5); }
          70%  { box-shadow: 0 4px 20px rgba(46,125,50,0.25), 0 0 0 14px rgba(46,125,50,0); }
          100% { box-shadow: 0 4px 20px rgba(46,125,50,0.25), 0 0 0 0 rgba(46,125,50,0); }
        }
      `}</style>
    </>
  );
}
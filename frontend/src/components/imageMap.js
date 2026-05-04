/**
 * imageMap.js — UI-FIRST IMAGE SYSTEM (NO BROKEN IMAGES)
 */

// ─────────────────────────────────────────────
// 🍀 VEG IMAGE POOLS (10+ each)
// ─────────────────────────────────────────────

const VEG_IMAGES = {
  salad: [
    "https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg",
    "https://images.pexels.com/photos/1213710/pexels-photo-1213710.jpeg",
    "https://images.pexels.com/photos/5938/food-salad-healthy-lunch.jpg",
    "https://images.pexels.com/photos/1092730/pexels-photo-1092730.jpeg",
    "https://images.pexels.com/photos/1211887/pexels-photo-1211887.jpeg",
  ],

  paneer: [
    "https://images.pexels.com/photos/9609844/pexels-photo-9609844.jpeg",
    "https://images.pexels.com/photos/7625056/pexels-photo-7625056.jpeg",
    "https://images.pexels.com/photos/9609838/pexels-photo-9609838.jpeg",
    "https://images.pexels.com/photos/5410400/pexels-photo-5410400.jpeg",
  ],

  indian: [
    "https://images.pexels.com/photos/958545/pexels-photo-958545.jpeg",
    "https://images.pexels.com/photos/2474661/pexels-photo-2474661.jpeg",
    "https://images.pexels.com/photos/7625056/pexels-photo-7625056.jpeg",
    "https://images.pexels.com/photos/5410400/pexels-photo-5410400.jpeg",
  ],

  default: [
    "https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg",
    "https://images.pexels.com/photos/1213710/pexels-photo-1213710.jpeg",
    "https://images.pexels.com/photos/1092730/pexels-photo-1092730.jpeg",
  ]
};

// ─────────────────────────────────────────────
// 🍗 NON-VEG IMAGE POOLS
// ─────────────────────────────────────────────

const NONVEG_IMAGES = {
  chicken: [
    "https://images.pexels.com/photos/410648/pexels-photo-410648.jpeg",
    "https://images.pexels.com/photos/616354/pexels-photo-616354.jpeg",
    "https://images.pexels.com/photos/2338407/pexels-photo-2338407.jpeg",
    "https://images.pexels.com/photos/2233729/pexels-photo-2233729.jpeg",
  ],

  fish: [
    "https://images.pexels.com/photos/3298637/pexels-photo-3298637.jpeg",
    "https://images.pexels.com/photos/725991/pexels-photo-725991.jpeg",
  ],

  meat: [
    "https://images.pexels.com/photos/1639562/pexels-photo-1639562.jpeg",
    "https://images.pexels.com/photos/2338407/pexels-photo-2338407.jpeg",
  ],

  default: [
    "https://images.pexels.com/photos/410648/pexels-photo-410648.jpeg",
    "https://images.pexels.com/photos/616354/pexels-photo-616354.jpeg",
    "https://images.pexels.com/photos/2233729/pexels-photo-2233729.jpeg",
  ]
};

// ─────────────────────────────────────────────
// 🎯 RANDOM PICK (for variation)
// ─────────────────────────────────────────────

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// ─────────────────────────────────────────────
// 🔥 MAIN FUNCTION
// ─────────────────────────────────────────────

export function getItemImage(name = "", dietType = "General", isVeg = true) {
  const n = name.toLowerCase();

  // ── VEG LOGIC ──
  if (isVeg) {
    if (n.includes("paneer")) return pick(VEG_IMAGES.paneer);
    if (n.includes("salad"))  return pick(VEG_IMAGES.salad);
    if (n.includes("dal") || n.includes("roti") || n.includes("rice"))
      return pick(VEG_IMAGES.indian);

    return pick(VEG_IMAGES.default);
  }

  // ── NON VEG LOGIC ──
  if (n.includes("chicken")) return pick(NONVEG_IMAGES.chicken);
  if (n.includes("fish"))    return pick(NONVEG_IMAGES.fish);
  if (n.includes("mutton") || n.includes("meat"))
    return pick(NONVEG_IMAGES.meat);

  return pick(NONVEG_IMAGES.default);
}

// ─────────────────────────────────────────────
// 🧠 FILTER ICON IMAGES (STATIC SAFE)
// ─────────────────────────────────────────────

export const DIET_FILTER_IMAGES = {
  "All":          { img: "https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg", emoji: "🍽️" },
  "General":      { img: "https://images.pexels.com/photos/1213710/pexels-photo-1213710.jpeg", emoji: "🥗" },
  "Weight Loss":  { img: "https://images.pexels.com/photos/1092730/pexels-photo-1092730.jpeg", emoji: "⚖️" },
  "High Protein": { img: "https://images.pexels.com/photos/410648/pexels-photo-410648.jpeg", emoji: "💪" },
  "Diabetic":     { img: "https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg", emoji: "🩺" },
  "Vegan":        { img: "https://images.pexels.com/photos/1213710/pexels-photo-1213710.jpeg", emoji: "🌱" },
  "Keto":         { img: "https://images.pexels.com/photos/70497/pexels-photo-70497.jpeg", emoji: "🥑" },
};
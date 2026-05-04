const DIET_CONFIG = {
  "General":      { emoji: "🥗", label: "General" },
  "Weight Loss":  { emoji: "⚖️", label: "Weight Loss" },
  "High Protein": { emoji: "💪", label: "High Protein" },
  "Diabetic":     { emoji: "🩺", label: "Diabetic" },
  "Vegan":        { emoji: "🌱", label: "Vegan" },
  "Keto":         { emoji: "🥑", label: "Keto" },
};

export default function DietBadge({ type }) {
  const cfg = DIET_CONFIG[type] || DIET_CONFIG["General"];
  const cls = `diet-badge diet-${(type || "General").replace(/\s+/g, "-")}`;
  return (
    <span className={cls}>
      {cfg.emoji} {cfg.label}
    </span>
  );
}

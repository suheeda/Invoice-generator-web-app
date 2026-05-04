import { useEffect, useRef, useState } from "react";

function useCountUp(target, duration = 1200) {
  const [count, setCount] = useState(0);
  const frame = useRef(null);

  useEffect(() => {
    const numTarget = parseFloat(String(target).replace(/[^0-9.]/g, "")) || 0;
    if (numTarget === 0) { setCount(0); return; }
    let start = null;
    const step = (ts) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(eased * numTarget));
      if (progress < 1) frame.current = requestAnimationFrame(step);
      else setCount(numTarget);
    };
    frame.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame.current);
  }, [target, duration]);

  return count;
}

export default function StatCard({ icon, label, value, iconBg, iconColor, trend }) {
  const isNumeric = typeof value === "number" || /^[\d,₹.]+$/.test(String(value));
  const numericPart = isNumeric ? parseFloat(String(value).replace(/[^0-9.]/g, "")) : 0;
  const prefix = String(value).startsWith("₹") ? "₹" : "";
  const animated = useCountUp(numericPart);

  const displayValue = isNumeric && numericPart > 0
    ? prefix + animated.toLocaleString("en-IN")
    : value;

  return (
    <div className="stat-card fade-in">
      <div className="stat-icon" style={{ background: iconBg || "#e8f5e9" }}>
        <span style={{ fontSize: "1.3rem" }}>{icon}</span>
      </div>
      <div className="stat-info">
        <div className="stat-label">{label}</div>
        <div className="stat-value" style={{ color: iconColor || "var(--text-primary)" }}>
          {displayValue}
        </div>
        {trend && <div className="stat-trend">{trend}</div>}
      </div>
    </div>
  );
}

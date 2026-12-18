import React, { useEffect, useRef, useState } from "react";

/**
 * Animates the number inside a formatted string ("Rs. 1,234.50", "+Rs.2,000", "14").
 * Keeps prefix/suffix and decimals, so it can wrap any existing KPI value. Respects reduced-motion.
 */
const NUM = /-?\d[\d,]*(?:\.\d+)?/;

const CountUp = ({ value, duration = 900 }) => {
  const text = String(value ?? "");
  const match = text.match(NUM);
  const [shown, setShown] = useState(match ? 0 : null);
  const raf = useRef(null);

  useEffect(() => {
    if (!match) return undefined;
    const target = parseFloat(match[0].replace(/,/g, ""));
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !Number.isFinite(target)) { setShown(target); return undefined; }
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(target * eased);
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
    // eslint-disable-next-line
  }, [text]);

  if (!match || shown === null) return <>{text}</>;

  const raw = match[0];
  const decimals = raw.includes(".") ? raw.split(".")[1].length : 0;
  const useCommas = raw.includes(",") || Math.abs(parseFloat(raw.replace(/,/g, ""))) >= 1000;
  const formatted = shown.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: useCommas,
  });
  const idx = match.index;
  return <>{text.slice(0, idx)}{formatted}{text.slice(idx + raw.length)}</>;
};

export default CountUp;

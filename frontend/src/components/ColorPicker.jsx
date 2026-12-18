import React, { useState } from "react";

const clamp = (value, max = 100) => Math.max(0, Math.min(max, value));
const toHsv = (hex) => {
  const [r, g, b] = hex.slice(1).match(/../g).map(v => parseInt(v, 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
  let h = 0;
  if (delta) {
    h = max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max ? delta / max * 100 : 0, v: max * 100 };
};
const toHex = ({ h, s, v }) => {
  const saturation = s / 100, brightness = v / 100;
  const channel = n => {
    const k = (n + h / 60) % 6;
    const value = brightness * (1 - saturation * Math.max(0, Math.min(k, 4 - k, 1)));
    return Math.round(value * 255).toString(16).padStart(2, "0");
  };
  return `#${channel(5)}${channel(3)}${channel(1)}`;
};

export default function ColorPicker({ value, onChange, disabled = false }) {
  // Keep hue while passing through gray or black, where hue cannot be recovered from RGB.
  const [selection, setSelection] = useState(() => ({ ...toHsv(value), hex: value }));
  const hsv = selection.hex === value ? selection : toHsv(value);
  const update = (patch) => {
    const next = { ...hsv, ...patch };
    const hex = toHex(next);
    setSelection({ ...next, hex });
    onChange(hex);
  };
  const pick = event => {
    if (disabled) return;
    const rect = event.currentTarget.getBoundingClientRect();
    update({ s: clamp((event.clientX - rect.left) / rect.width * 100), v: clamp(100 - (event.clientY - rect.top) / rect.height * 100) });
  };
  return (
    <div className="full-color-picker">
      <div className="color-spectrum" style={{ backgroundColor: `hsl(${hsv.h}, 100%, 50%)` }}
        aria-hidden="true"
        onPointerDown={event => {
          if (disabled || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          pick(event);
        }}
        onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) pick(event); }}>
        <span className="color-spectrum-cursor" style={{ left: `${hsv.s}%`, top: `${100 - hsv.v}%`, backgroundColor: value }} />
      </div>
      <p className="small text-muted mt-2 mb-3">Drag across the palette to choose a shade. Use the rainbow slider to explore every color.</p>
      <label htmlFor="accent-hue" className="form-label">Color</label>
      <input id="accent-hue" className="color-range color-hue" type="range" min="0" max="360" step="1" value={hsv.h} disabled={disabled} onChange={e => update({ h: Number(e.target.value) })} />
      <div className="color-adjustments">
        <div>
          <label htmlFor="accent-saturation" className="form-label">Saturation</label>
          <input id="accent-saturation" className="color-range" type="range" min="0" max="100" step="1" value={hsv.s} disabled={disabled} onChange={e => update({ s: Number(e.target.value) })} />
        </div>
        <div>
          <label htmlFor="accent-brightness" className="form-label">Brightness</label>
          <input id="accent-brightness" className="color-range" type="range" min="0" max="100" step="1" value={hsv.v} disabled={disabled} onChange={e => update({ v: Number(e.target.value) })} />
        </div>
      </div>
      <div className="color-preview">
        <span className="color-preview-swatch" style={{ backgroundColor: value }} />
        <span>Selected color</span>
      </div>
    </div>
  );
}

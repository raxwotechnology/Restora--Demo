import React, { useState } from 'react';
import ColorPicker from './ColorPicker';
import { DEFAULT_PALETTE, foreground, validColor } from '../utils/palette';
const roles = [['accentColor', 'Primary', 'Main actions, links & active navigation'], ['secondaryColor', 'Secondary', 'Summary cards, tabs, icons & chart series'], ['tertiaryColor', 'Third color', 'Chart comparisons & subtle accents']];
const presets = [
  ['Sage', '#398553', '#0d9488', '#eab308'],
  ['Slate', '#334e82', '#0284c7', '#f59e0b'],
  ['Graphite', '#374151', '#7c3aed', '#f97316'],
  ['Olive', '#65851b', '#ca8a04', '#ea580c'],
  ['Forest', '#15803d', '#0d9488', '#fbbf24'],
  ['Ocean', '#0369a1', '#06b6d4', '#fb923c'],
  ['Navy', '#1e40af', '#0891b2', '#f59e0b'],
  ['Teal', '#0f9488', '#2563eb', '#f97316'],
  ['Espresso', '#783f23', '#d97706', '#0d9488'],
  ['Terracotta', '#c2410c', '#0d9488', '#f5b51b'],
  ['Burgundy', '#9f1239', '#9333ea', '#f59e0b'],
  ['Plum', '#86198f', '#db2777', '#fbbf24'],
  ['Indigo', '#4f46e5', '#0d9488', '#f97316'],
  ['Steel', '#036b8a', '#2563eb', '#f59e0b'],
  ['Walnut', '#854d0e', '#16a34a', '#f59e0b'],
  ['Charcoal', '#283444', '#06b6d4', '#f43f5e'],
  ['Rose', '#e11d48', '#7c3aed', '#f59e0b'],
  ['Saffron', '#d97706', '#059669', '#dc2626'],
  ['Coastal', '#0284c7', '#14b8a6', '#fb7185'],
  ['Lavender', '#8b5cf6', '#db2777', '#06b6d4'],
  ['Emerald', '#059669', '#0284c7', '#fbbf24']
].map(([name, accentColor, secondaryColor, tertiaryColor]) => [name, { accentColor, secondaryColor, tertiaryColor }]);
export default function PaletteSettings({ value, onChange, disabled }) {
  const [selected, setSelected] = useState('accentColor');
  const [hex, setHex] = useState(null);
  const change = color => { setHex(null); onChange({ ...value, [selected]: color }); };
  return <fieldset className="appearance-settings mb-4" disabled={disabled}>
    <legend className="h6">App color palette</legend>
    <p className="text-muted small">Choose three colors for all teams and the login screen. Preview below, then Save Settings to apply throughout the app.</p>
    <div className="palette-roles">{roles.map(([key, label, detail]) => <button type="button" className="palette-role" key={key} aria-pressed={selected === key} onClick={() => { setSelected(key); setHex(null); }}><span style={{ background: value[key] }} /><strong>{label}</strong><small>{detail}</small><code>{value[key]}</code></button>)}</div>
    <div className="palette-editor"><div><h6>Edit {roles.find(([key]) => key === selected)[1].toLowerCase()}</h6><ColorPicker key={selected} value={value[selected]} onChange={change} disabled={disabled} /><label className="form-label mt-3" htmlFor="palette-hex">Hex color</label><input id="palette-hex" className="form-control" value={hex ?? value[selected]} pattern="#[0-9a-fA-F]{6}" required maxLength={7} onChange={e => { const next = e.target.value; setHex(next); if (validColor(next)) onChange({ ...value, [selected]: next }); }} aria-describedby="palette-hex-help" /><small id="palette-hex-help" className="text-muted">Six-digit hex code, such as #527c78.</small></div>
    <div className="palette-sample"><small>PALETTE PREVIEW</small><h5>Your restaurant, your style</h5><p>See how the three colors work together before saving.</p><div className="palette-sample-actions">{roles.slice(0, 2).map(([key, label]) => <span key={key} style={{ background: value[key], color: foreground(value[key]) }}>{label} action</span>)}</div><span className="palette-highlight" style={{ background: value.tertiaryColor, color: foreground(value.tertiaryColor) }}>Third color highlight</span><div className="palette-sample-bars" aria-label="Chart palette preview">{[60, 85, 45, 75, 55, 95].map((height, i) => <span key={i} style={{ height: `${height}%`, background: value[roles[i % 3][0]] }} />)}</div><p className="small">Primary leads key actions. Secondary shapes summary cards, tabs and supporting details. All three colors appear in charts.</p></div></div>
    <h6 className="mt-4">Preset palettes</h6><p className="text-muted small">Choose a coordinated starting point, then fine-tune any color.</p><div className="palette-presets">{presets.map(([label, palette]) => <button className="btn btn-light btn-sm" type="button" key={label} aria-pressed={roles.every(([key]) => value[key]?.toLowerCase() === palette[key].toLowerCase())} onClick={() => { onChange(palette); setHex(null); }}>{Object.values(palette).map((color, i) => <span key={i} style={{ background: color }} />)}{label}</button>)}<button className="btn btn-outline-secondary btn-sm" type="button" onClick={() => { onChange(DEFAULT_PALETTE); setHex(null); }}>Reset palette</button></div>
  </fieldset>;
}

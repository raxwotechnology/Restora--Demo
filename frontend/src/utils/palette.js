export const DEFAULT_PALETTE = { accentColor: '#527c78', secondaryColor: '#64748b', tertiaryColor: '#94a3b8' };
export const validColor = color => typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color);
export const normalizePalette = palette => Object.fromEntries(Object.entries(DEFAULT_PALETTE).map(([key, fallback]) => [key, validColor(palette?.[key]) ? palette[key] : fallback]));
const rgb = color => color.slice(1).match(/../g).map(v => parseInt(v, 16));
export const mixColor = (color, target, weight) => `rgb(${rgb(color).map(v => Math.round(v + (target - v) * weight)).join(', ')})`;
export const foreground = color => {
  const c = rgb(color).map(v => { const n = v / 255; return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4; });
  return c[0] * .2126 + c[1] * .7152 + c[2] * .0722 > .179 ? '#000000' : '#ffffff';
};
export function paletteTokens(palette, theme) {
  const dark = theme === 'dark'; const tokens = {};
  for (const [name, color] of [['primary', palette.accentColor], ['secondary', palette.secondaryColor], ['tertiary', palette.tertiaryColor], ['success', '#527b65'], ['warning', '#9a743c'], ['danger', '#ad5555'], ['info', palette.secondaryColor]]) {
    const channels = rgb(color).join(', ');
    Object.assign(tokens, { [name]: color, [`${name}-rgb`]: channels, [`${name}-dark`]: mixColor(color, 0, .2), [`${name}-light`]: mixColor(color, 255, .2), [`${name}-lighter`]: mixColor(color, 255, .45), [`on-${name}`]: foreground(color), [`bs-${name}`]: color, [`bs-${name}-rgb`]: channels });
    [50,100,200,300,400,500,600,700,800,900].forEach((step, index) => {
      tokens[`${name}-${step}`] = index < 5 ? (dark ? `rgba(${channels}, ${.12 + index * .06})` : mixColor(color, 255, [.94,.88,.75,.6,.4][index])) : mixColor(color, dark ? 255 : 0, dark ? .25 + (index - 5) * .1 : (index - 5) * .13);
    });
  }
  Object.assign(tokens, {
    'border-focus': palette.accentColor,
    'bs-link-color': mixColor(palette.accentColor, dark ? 255 : 0, dark ? .45 : .3),
    'bs-link-hover-color': mixColor(palette.accentColor, dark ? 255 : 0, .5),
    'bs-focus-ring-color': `rgba(${rgb(palette.accentColor).join(', ')}, .2)`,
    'hero-gradient': `linear-gradient(125deg, ${mixColor(palette.accentColor, 0, .55)}, ${mixColor(palette.accentColor, 0, .65)})`,
    'on-hero': '#ffffff',
    'summary-gradient': `linear-gradient(125deg, ${mixColor(palette.secondaryColor, 0, .6)}, ${mixColor(palette.secondaryColor, 0, .72)})`,
    'on-summary': '#ffffff',
    'bg-secondary': dark ? '#111820' : '#f7f8fa',
    'bg-tertiary': dark ? '#202a35' : '#edf0f3',
    'border-light': dark ? '#303b47' : '#e2e6eb',
  });
  return tokens;
}

/* themes.js: colour themes. Each player picks one; it applies on their own phone. Loaded in <head> so the page never flashes the wrong colours. */
// keys: wool page, card surfaces, given sudoku cells, line borders, mline empty duel lines, sadu header/main, sadu-d headings,
// camel accent, camel-l light accent, camel-t accent text, on-camel text on accent, indigo second colour, indigo-l light, night text, stone, soft muted text
const THEME_KEYS = ['wool', 'card', 'given', 'line', 'mline', 'sadu', 'sadu-d', 'camel', 'camel-l', 'camel-t', 'on-camel', 'indigo', 'indigo-l', 'night', 'stone', 'soft'];
const T = (name, dark, ...v) => ({ name, dark, vars: Object.fromEntries(THEME_KEYS.map((k, i) => [k, v[i]])) });
const THEMES = {
  sadu:     T('سدو', false, '#FFFCF7', '#FFFFFF', '#F6F0E6', '#E8DDCC', '#9A8C78', '#A3242B', '#7E1A20', '#C9893B', '#F3E3C7', '#8A5A1C', '#2A2035', '#2F4B7C', '#DCE4F1', '#2A2035', '#756D62', '#5E5566'),
  sea:      T('بحر الخليج', false, '#F4F9FB', '#FFFFFF', '#E6F0F4', '#D3E3EA', '#8FA5B0', '#0E5A7A', '#0B4560', '#E0A43B', '#FBEBC9', '#8A5A10', '#10222E', '#1D4E89', '#DCE8F5', '#10222E', '#5E6A72', '#4E5F6A'),
  desert:   T('رمال', false, '#FBF5EC', '#FFFDF8', '#F3E8D6', '#E6D6BD', '#A8957A', '#8C3F14', '#6E300E', '#D9A441', '#F6E6C2', '#7F5410', '#2B1D12', '#3D5A6C', '#DDE6EA', '#2B1D12', '#6E5F4F', '#5F4E3E'),
  night:    T('ليل', true, '#15121C', '#221D2C', '#2C2638', '#3A3347', '#6E6680', '#B8323A', '#F0B7A0', '#D99A45', '#3A2E22', '#E8B26A', '#1E1A22', '#4D74B8', '#24304A', '#F2ECE4', '#5E5866', '#B8AFC2'),
  garden:   T('حديقة', false, '#F5FAF3', '#FFFFFF', '#E8F1E3', '#D4E3CC', '#94A68E', '#2F6B3A', '#24542D', '#E6A1B0', '#F8E1E6', '#9B3A52', '#1C2A1E', '#3B5BA0', '#DFE6F4', '#1C2A1E', '#5F6B5B', '#4D5C4F'),
  candy:    T('حلاوة', false, '#FFF7FB', '#FFFFFF', '#FBE9F2', '#F2D3E2', '#B39AAA', '#B0306A', '#8A2453', '#F2B33D', '#FDEBC7', '#8A5A00', '#2E1A2A', '#5B4BB7', '#E5E1F7', '#2E1A2A', '#6E5C69', '#634E5E'),
  ramadan:  T('رمضان', true, '#0F1630', '#18213F', '#1F2A4D', '#2C3860', '#5A6690', '#263A7A', '#E9C46A', '#E9C46A', '#3A3520', '#F1D27F', '#1A1A2E', '#3F6FD1', '#22305A', '#F4EFE2', '#4E5878', '#B9C0D8'),
  eid:      T('العيد', false, '#FFFBF2', '#FFFFFF', '#FFF0D6', '#F0DDB8', '#B8A88A', '#0F7B6C', '#0B5E52', '#F4B942', '#FDEFC8', '#8A5C00', '#22201A', '#7B3FA0', '#EEE2F5', '#22201A', '#6B6354', '#5E5648'),
  national: T('العيد الوطني', false, '#FBFCFA', '#FFFFFF', '#EEF4EF', '#D7E4DA', '#9AA59D', '#007A3D', '#005C2E', '#F4A6AE', '#FBE3E5', '#A30E1F', '#1A1A1A', '#CE1126', '#FBE3E5', '#1A1A1A', '#666C68', '#4F5A52'),
  winter:   T('الكشتة', false, '#F7F3EE', '#FFFFFF', '#EFE6DA', '#E0D3C2', '#A89886', '#5A3A22', '#4A2F1B', '#E07A2F', '#F8DCC4', '#9A4A12', '#1F1A16', '#2F5D50', '#DCEAE5', '#1F1A16', '#6E6258', '#5C5046')
};
const EVERYDAY = ['sadu', 'sea', 'desert', 'night', 'garden', 'candy'], SEASONAL = ['ramadan', 'eid', 'national', 'winter'];

// Which season it is today in Kuwait: Hijri dates from the phone's own calendar, no library
function season(d = new Date()) {
  try {
    const p = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { month: 'numeric', day: 'numeric' }).formatToParts(d);
    const hm = +p.find(x => x.type === 'month').value, hd = +p.find(x => x.type === 'day').value;
    if ((hm === 10 && hd <= 3) || (hm === 12 && hd >= 9 && hd <= 13)) return 'eid';
    if (hm === 9 && !(d.getMonth() === 1 && (d.getDate() === 25 || d.getDate() === 26))) return 'ramadan'; // National and Liberation days win over Ramadan
  } catch {}
  const m = d.getMonth() + 1, day = d.getDate();
  if (m === 2 && day >= 20) return 'national'; // National Day 25 Feb, Liberation Day 26 Feb
  if ((m === 11 && day >= 15) || m === 12 || m === 1 || m === 2 || (m === 3 && day <= 15)) return 'winter'; // camping season
  return null;
}

/* ---------- make your own: a readable theme from two colours ---------- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = c => '#' + c.map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => hex(rgb(a).map((x, i) => x + (rgb(b)[i] - x) * t));
const lum = h => { const c = rgb(h).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4 }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2] };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) };
const darkUntil = (c, bg, need) => { for (let i = 0; i < 20 && contrast(c, bg) < need; i++) c = mix(c, '#000000', .12); return c };
function customTheme(p, a) {
  const main = darkUntil(p, '#FFFFFF', 4.5), wool = mix(p, '#FFFFFF', .95), ink = '#221E26';
  if (Math.max(contrast(a, ink), contrast(a, '#FFFFFF')) < 4.5) a = darkUntil(a, '#FFFFFF', 4.5); // mid-tone accents get darkened until text on them reads
  const onA = contrast(a, ink) >= contrast(a, '#FFFFFF') ? ink : '#FFFFFF';
  return T('ألواني', false, wool, '#FFFFFF', mix(p, '#FFFFFF', .88), mix(p, '#FFFFFF', .8), darkUntil(mix(p, '#888888', .5), wool, 3),
    main, darkUntil(mix(main, '#000000', .2), wool, 7), a, mix(a, '#FFFFFF', .75), darkUntil(a, wool, 4.5), onA,
    main, mix(p, '#FFFFFF', .85), ink, darkUntil(mix(p, '#777777', .7), '#FFFFFF', 4.5), darkUntil(mix(p, '#555555', .7), wool, 4.5));
}
const okHex = c => /^#[0-9a-f]{6}$/i.test(c || '');
// A profile's setting ('auto', a theme key, or 'custom' with two colours) to the theme to show today
function themeFor(p) {
  if (p && p.t === 'custom' && Array.isArray(p.tc) && okHex(p.tc[0]) && okHex(p.tc[1])) return customTheme(p.tc[0], p.tc[1]);
  if (p && THEMES[p.t]) return THEMES[p.t];
  return THEMES[season()] || THEMES.sadu; // 'auto' and new players follow the season
}
function applyTheme(p) {
  const th = themeFor(p);
  const css = Object.entries(th.vars).map(([k, v]) => `--${k}:${v}`).join(';') + (th.dark ? ';color-scheme:dark;--nmbg:#F6EFE6;--nmpad:0 .35em' : '');
  document.documentElement.style.cssText = css;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', th.vars.sadu);
  try { localStorage.setItem('mh_theme_css', css) } catch {}
  return th;
}
try { document.documentElement.style.cssText = localStorage.getItem('mh_theme_css') || '' } catch {}
if (typeof module !== 'undefined') module.exports = { THEMES, EVERYDAY, SEASONAL, season, customTheme, contrast, themeFor };

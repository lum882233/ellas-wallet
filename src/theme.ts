import type { ThemeColors } from './types';

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((x) => clampByte(x).toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixHex(hexA: string, hexB: string, ratioB: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex(
    a.r + (b.r - a.r) * ratioB,
    a.g + (b.g - a.g) * ratioB,
    a.b + (b.b - a.b) * ratioB
  );
}

function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getReadableTextColor(bgHex: string): string {
  const lum = relativeLuminance(bgHex);
  return lum > 0.52 ? '#3D1A2B' : '#FFFFFF';
}

export function isLightColor(hex: string): boolean {
  return relativeLuminance(hex) > 0.44;
}

export function applyTheme(theme: ThemeColors): void {
  const root = document.documentElement;
  const lightBg = isLightColor(theme.background);
  const isDefaultPink = theme.background.toLowerCase() === '#fce7f0';

  const surface = isDefaultPink
    ? '#FFF7FA'
    : lightBg
      ? mixHex(theme.background, '#ffffff', 0.76)
      : mixHex(theme.background, '#ffffff', 0.08);

  const surfaceElevated = isDefaultPink
    ? '#FFFFFF'
    : lightBg
      ? mixHex(theme.background, '#ffffff', 0.92)
      : mixHex(theme.background, '#ffffff', 0.14);

  const surfaceSubtle = isDefaultPink
    ? '#FDEFF5'
    : lightBg
      ? mixHex(theme.background, '#ffffff', 0.35)
      : mixHex(theme.background, '#000000', 0.18);

  const text = isDefaultPink ? '#3D1A2B' : lightBg ? '#3D1A2B' : '#FDF2F6';
  const textMuted = isDefaultPink ? '#8A5A70' : lightBg ? '#7B4E63' : '#D2AEBD';
  const textSubtle = isDefaultPink ? '#8A5A70' : lightBg ? '#8A5A70' : '#A98395';
  const border = isDefaultPink
    ? '#F0B8CF'
    : lightBg
      ? mixHex(theme.background, '#a64d74', 0.24)
      : 'rgba(247, 189, 214, 0.18)';
  const borderStrong = isDefaultPink
    ? '#E597B8'
    : lightBg
      ? mixHex(theme.background, '#a64d74', 0.38)
      : 'rgba(247, 189, 214, 0.34)';

  root.style.setProperty('--bg', theme.background);
  root.style.setProperty('--surface', surface);
  root.style.setProperty('--surface-elevated', surfaceElevated);
  root.style.setProperty('--surface-subtle', surfaceSubtle);
  root.style.setProperty('--text', text);
  root.style.setProperty('--text-muted', textMuted);
  root.style.setProperty('--text-subtle', textSubtle);
  root.style.setProperty('--border', border);
  root.style.setProperty('--border-strong', borderStrong);
  root.style.setProperty('--color-scheme', lightBg ? 'light' : 'dark');

  root.style.setProperty('--accent', theme.accent);
  root.style.setProperty('--accent-hover', mixHex(theme.accent, '#ff6ea8', 0.18));
  root.style.setProperty('--accent-text', getReadableTextColor(theme.accent));
  root.style.setProperty(
    '--accent-soft',
    isDefaultPink && theme.accent.toLowerCase() === '#d6336c'
      ? '#FAD8E6'
      : mixHex(surface, theme.accent, lightBg ? 0.14 : 0.22)
  );

  root.style.setProperty('--income-btn', theme.incomeBtn);
  root.style.setProperty('--income-btn-text', getReadableTextColor(theme.incomeBtn));
  root.style.setProperty(
    '--income',
    lightBg ? mixHex(theme.incomeBtn, '#0c4d27', 0.12) : mixHex(theme.incomeBtn, '#d7f2e1', 0.32)
  );
  root.style.setProperty(
    '--income-soft',
    lightBg ? mixHex('#ffffff', theme.incomeBtn, 0.13) : mixHex(surface, theme.incomeBtn, 0.22)
  );

  root.style.setProperty('--expense-btn', theme.expenseBtn);
  root.style.setProperty('--expense-btn-text', getReadableTextColor(theme.expenseBtn));
  root.style.setProperty(
    '--expense',
    lightBg ? mixHex(theme.expenseBtn, '#751828', 0.1) : mixHex(theme.expenseBtn, '#ffd8dc', 0.32)
  );
  root.style.setProperty(
    '--expense-soft',
    lightBg ? mixHex('#ffffff', theme.expenseBtn, 0.13) : mixHex(surface, theme.expenseBtn, 0.22)
  );

  root.style.setProperty('--save-btn', theme.saveBtn);
  root.style.setProperty('--save-btn-text', getReadableTextColor(theme.saveBtn));

  root.style.setProperty('--cancel-btn', theme.cancelBtn);
  root.style.setProperty('--cancel-btn-text', getReadableTextColor(theme.cancelBtn));

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', theme.background);
  }
}

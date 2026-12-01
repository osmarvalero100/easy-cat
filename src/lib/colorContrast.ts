/**
 * Utilities for WCAG 2.1 contrast calculation and accessible color fallbacks.
 */

function parseHexToRgb(hex: string): [number, number, number] | null {
  if (!hex || typeof hex !== 'string') return null;
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return [r, g, b];
  }
  return null;
}

function channelLuminance(channel: number): number {
  const srgb = channel / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

export function getRelativeLuminance(hex: string): number | null {
  const rgb = parseHexToRgb(hex);
  if (!rgb) return null;
  const [r, g, b] = rgb;
  return 0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b);
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = getRelativeLuminance(hex1);
  const l2 = getRelativeLuminance(hex2);
  if (l1 === null || l2 === null) return 21;
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Returns a foreground hex color that meets at least minRatio (default 4.5:1 WCAG AA)
 * against the given background color, falling back cleanly if the preferred color is too faint.
 */
export function getAccessibleTextColor(
  preferredHex: string | undefined,
  backgroundHex: string = '#FFFFFF',
  fallbackHex?: string,
  minRatio: number = 4.5
): string {
  const bg = parseHexToRgb(backgroundHex) ? backgroundHex : '#FFFFFF';
  if (preferredHex && getContrastRatio(preferredHex, bg) >= minRatio) {
    return preferredHex;
  }
  if (fallbackHex && getContrastRatio(fallbackHex, bg) >= minRatio) {
    return fallbackHex;
  }
  const bgLum = getRelativeLuminance(bg) ?? 1;
  return bgLum > 0.5 ? '#1C1917' : '#FAF9F6';
}

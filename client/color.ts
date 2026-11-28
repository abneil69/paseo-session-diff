/** Return #rrggbbaa with opacity `a` in [0, 1]; non-hex strings return unchanged. */
export function alpha(color: string, a: number): string {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color);
  if (!m) return color;
  const hex = m[1]!.length === 3 ? [...m[1]!].map((ch) => ch + ch).join("") : m[1]!;
  const clampA = Math.max(0, Math.min(1, a));
  return `#${hex}${Math.round(clampA * 255).toString(16).padStart(2, "0")}`;
}

/** Estimate whether a theme surface color is dark based on perceived luminance. */
export function isDarkColor(color: string): boolean {
  const hexMatch = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(color.trim());
  let r: number;
  let g: number;
  let b: number;

  if (hexMatch) {
    const raw = hexMatch[1]!;
    const full = raw.length === 3 ? [...raw].map((ch) => ch + ch).join("") : raw.slice(0, 6);
    r = Number.parseInt(full.slice(0, 2), 16);
    g = Number.parseInt(full.slice(2, 4), 16);
    b = Number.parseInt(full.slice(4, 6), 16);
  } else {
    const rgbMatch = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(color.trim());
    if (!rgbMatch) return false;
    r = Number(rgbMatch[1]);
    g = Number(rgbMatch[2]);
    b = Number(rgbMatch[3]);
  }

  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance < 128;
}

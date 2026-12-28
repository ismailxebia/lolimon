/** Ukuran dan bentuk Kartu Suci yang dipakai bersama oleh alat pahat (tools/kartu/pahat.ts) dan shader (kartuSuci.ts). Satuan kartu: 60 x 84, titik nol di tengah, y ke atas. */
export const W = 60, H = 84;
/** jari-jari sudut lempengnya. */
export const SUDUT = 2.6;
/** segel besar di pintu, dan jarak dua segel kecil di atas dan di bawahnya. */
export const SEGEL = -5.4, JARAK = 18.6;
/** ambang gapura: setengah lebar, dasar, garis lengkung, puncak. */
export const AMBANG = { a: 20, bawah: -32, bahu: 5, puncak: 23.5 };
/** jarak ke tepi ambang; negatif = di dalamnya. */
export function ambang(x: number, y: number) {
  const { a, bawah, bahu, puncak } = AMBANG, X = Math.abs(x); if (y <= bahu) return Math.max(X - a, bawah - y);
  // lengkung lancip: dua busur yang bertemu di puncak
  const t = puncak - bahu, r = (a * a + t * t) / (2 * a), d = Math.hypot(X + r - a, y - bahu) - r; return d;
}
/** rentang tinggi yang disimpan di peta bahan: 0 = Z0, 1 = Z1. */
export const Z0 = -5, Z1 = 11;
/** bentuk yang sama untuk shader. */
export const GLSL_BENTUK = `float ambang(vec2 p){ float X = abs(p.x); if (p.y <= ${AMBANG.bahu.toFixed(1)}) return max(X - ${AMBANG.a.toFixed(1)}, ${AMBANG.bawah.toFixed(1)} - p.y); const float t = ${(AMBANG.puncak - AMBANG.bahu).toFixed(2)}, r = (${AMBANG.a.toFixed(1)} * ${AMBANG.a.toFixed(1)} + t * t) / ${(2 * AMBANG.a).toFixed(1)}; return length(vec2(X + r - ${AMBANG.a.toFixed(1)}, p.y - ${AMBANG.bahu.toFixed(1)})) - r; }
  float tepiKartu(vec2 p){ const float r = ${SUDUT.toFixed(2)}; vec2 a = abs(p) - vec2(${W / 2}.0, ${H / 2}.0) + r; return r - (length(max(a, 0.0)) + min(max(a.x, a.y), 0.0)); }`;

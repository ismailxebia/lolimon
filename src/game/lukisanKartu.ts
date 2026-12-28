/** AKSARA MANTRA yang menyala di segel pintu Kartu Suci. Batunya sendiri dipahat lebih dulu oleh tools/kartu/pahat.ts. */
const jepit = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));

export const N_MANTRA = 8, SEL_MANTRA = 96;
/** delapan aksara rekaan (bukan aksara sungguhan): goresan pena pipih yang ditarik lewat titik-titik ini, kotak 100x100, y ke bawah. */
const GORESAN = [
  [[12, 78, 14, 40, 24, 24, 34, 40, 34, 76], [34, 46, 44, 26, 54, 40, 54, 74, 63, 84, 72, 72, 72, 32, 82, 20, 90, 32, 82, 42]],
  [[72, 28, 50, 16, 27, 30, 21, 52, 35, 71, 55, 65, 58, 47, 45, 39, 37, 50], [55, 65, 70, 85, 88, 72, 86, 46]],
  [[12, 32, 21, 21, 30, 34, 30, 72, 40, 82, 49, 70, 49, 32, 59, 20, 69, 34, 69, 70, 79, 83, 90, 70], [30, 48, 18, 50, 14, 61, 23, 67]],
  [[14, 50, 34, 29, 60, 29, 84, 50, 60, 71, 36, 71, 14, 50], [49, 41, 58, 50, 49, 59, 40, 50, 49, 41], [49, 27, 43, 16, 54, 6], [49, 73, 55, 84, 44, 95]],
  [[80, 24, 55, 13, 31, 24, 37, 43, 62, 53, 71, 71, 52, 87, 27, 80, 21, 64], [62, 53, 80, 44, 90, 56]],
  [[18, 22, 17, 52, 33, 67, 50, 54, 50, 12], [50, 54, 67, 67, 83, 52, 82, 22], [50, 60, 50, 92], [31, 82, 50, 92, 69, 82]],
  [[16, 84, 17, 36, 33, 19, 48, 36, 40, 55, 26, 49], [48, 36, 63, 19, 80, 35, 80, 66, 65, 81, 53, 69, 63, 57, 80, 60]],
  [[15, 34, 28, 19, 43, 33, 43, 66, 29, 82, 15, 69, 25, 56, 43, 60], [43, 44, 60, 28, 77, 43, 77, 86], [60, 58, 60, 86], [77, 43, 90, 28]],
];
/** delapan sel berjajar, satu saluran: 1 di dalam goresan, luruh mulus di tepinya. Mipmapnya dipakai shader sebagai cahaya kabur. */
export function lukisMantra() {
  const S = SEL_MANTRA, W = S * N_MANTRA, d = new Uint8Array(W * S * 4), c = Math.cos(-0.7), s = Math.sin(-0.7);
  GORESAN.forEach((G, n) => {
    const F = new Float32Array(S * S).fill(9);
    for (const g of G) {
      const P: number[][] = []; for (let i = 0; i < g.length; i += 2) P.push([g[i], g[i + 1]]); const T: number[][] = [], M = P.length, K = 7;
      for (let i = 0; i < M - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], e = P[i + 1], f = P[Math.min(M - 1, i + 2)]; for (let k = 0; k < K + (i === M - 2 ? 1 : 0); k++) { const t = k / K, t2 = t * t, t3 = t2 * t; T.push([0, 1].map((q) => 0.5 * (2 * b[q] + (e[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * e[q] - f[q]) * t2 + (3 * b[q] - a[q] - 3 * e[q] + f[q]) * t3))); } }
      // ruang pena: diputar lalu dipipihkan, jadi goresannya tebal tipis menurut arah
      const pena = (x: number, y: number) => [(x * c - y * s) / 5.2, (x * s + y * c) / 2.7], Q = T.map(([x, y], i) => [...pena(x, y), 0.62 + 0.38 * Math.sin(Math.PI * jepit((i + 1.5) / (T.length + 2)))]);
      for (let i = 0; i < Q.length - 1; i++) { const [ax, ay, ar] = Q[i], [bx, by] = Q[i + 1], [px, py] = T[i], [qx, qy] = T[i + 1], u = bx - ax, v = by - ay, l = u * u + v * v || 1, m = 13, k = S / 100, x0 = Math.max(0, Math.floor((Math.min(px, qx) - m) * k)), x1 = Math.min(S - 1, Math.ceil((Math.max(px, qx) + m) * k)), y0 = Math.max(0, Math.floor((Math.min(py, qy) - m) * k)), y1 = Math.min(S - 1, Math.ceil((Math.max(py, qy) + m) * k)); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const [X, Y] = pena(x / k, y / k), t = jepit(((X - ax) * u + (Y - ay) * v) / l), e = Math.hypot(X - ax - u * t, Y - ay - v * t) / ar; if (e < F[y * S + x]) F[y * S + x] = e; } }
    }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = Math.round(jepit(1.5 - F[y * S + x]) * 255); d.set([v, v, v, 255], ((S - 1 - y) * W + n * S + x) * 4); }
  });
  return { data: d, w: W, h: S };
}

/**
 * DENAH Padang Watu Tegak: padang rumput di timur Lembah Banyu Undak, tempat orang-orang sebelum zaman candi menegakkan batu. Koordinat setempat (tengah = 0,0).
 * Pemain datang dari barat dan berjalan ke timur, searah dengan jembatan di Lembah.
 *   jalan masuk berapit batu tegak | pelataran datar y = 0,2 berisi tiga batu geser | punden berundak di utara, puncaknya y = 2,5 | kubur batu di barat laut
 * Mataharinya lebih rendah daripada di map lain. Arah bayangannya (ARAH) dipakai teka-teki: tiga batu yang segaris dengannya menyambung bayangan sampai ke Watu Peta.
 */
import { type Alas, type P2, type Tempat } from "./denah";

export const HX = -820, BATAS = -750;
export const X0 = -23, X1 = 23, Z0 = -20, Z1 = 19;
export const WILAYAH: Tempat = { x0: HX + X0, x1: HX + X1, z0: Z0, z1: Z1, kiri: HX - 19.4, kanan: HX + 18.6, belakang: -16.6, depan: 13.4 };
/** ujung jalan timur, ke Pasar Telaga; bisa dicapai sesudah pedati Pak Karta jalan. */
export const TIMUR = { x: 17.7, z: 2.85, tiba: { x: 15.9, z: 2.95 } };
/** pintu ke Lembah di ujung barat; TIBA = tempat berdiri saat baru masuk, menghadap timur. */
export const PINTU = { x: -18.3, z: 3.6 }, TIBA = { x: -16.2, z: 3.7 };

const halus = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
type P3 = [number, number, number];
function diGaris(P: P3[], x: number, z: number) {
  let m = 1e9, y = 0;
  for (let i = 1; i < P.length; i++) { const [a, b, h] = P[i - 1], [c, d, k] = P[i], u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))), q = Math.hypot(x - a - u * t, z - b - v * t); if (q < m) { m = q; y = h + (k - h) * t; } }
  return { d: m, y };
}

/* ---------- matahari dan batu geser ---------- */
/** arah KE matahari (belum dinormalkan) dan arah bayangan jatuh di tanah; bayangan = PANJANG kali tinggi batunya. */
export const SURYA = [-0.72, 0.6, 0.36] as const;
const dtr = Math.hypot(SURYA[0], SURYA[2]);
export const ARAH: P2 = [-SURYA[0] / dtr, -SURYA[2] / dtr], PANJANG = dtr / SURYA[1];
/** arah alur batu: tegak lurus bayangan, mendekat ke kamera. */
export const ALUR: P2 = [-ARAH[1], ARAH[0]];
export const DATAR = 0.2, LANGKAH = 0.95, HENTI = 5, TINGGI_GESER = 2.55, JARAK = 3.35;
/** tiap batu: letak benarnya, perhentian yang benar, dan perhentian awalnya. */
const PANGKAL: P2 = [-1.5, 1.9];
export const GESER = [{ benar: 3, awal: 1 }, { benar: 1, awal: 4 }, { benar: 2, awal: 0 }].map((q, i) => ({ ...q, x: PANGKAL[0] + ARAH[0] * JARAK * i, z: PANGKAL[1] + ARAH[1] * JARAK * i }));
/** letak batu ke-`i` di perhentian `s` (boleh pecahan). */
export const letakGeser = (i: number, s: number): P2 => { const q = GESER[i], k = (s - q.benar) * LANGKAH; return [q.x + ALUR[0] * k, q.z + ALUR[1] * k]; };
/** Watu Peta: lempeng bundar di ujung garis bayangan. */
export const PETA_BATU = { x: PANGKAL[0] + ARAH[0] * (JARAK * 3 + 0.35), z: PANGKAL[1] + ARAH[1] * (JARAK * 3 + 0.35), r: 1.15 };

/** jarak ke garis geser batu terdekat: tanah di sini terkikis karena batunya sering didorong. */
export const diAlur = (x: number, z: number) => { let m = 9; for (let i = 0; i < GESER.length; i++) { const [a, b] = letakGeser(i, 0), [c, d] = letakGeser(i, HENTI - 1), u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); m = Math.min(m, Math.hypot(x - a - u * t, z - b - v * t)); } return m; };

/* ---------- punden berundak ---------- */
export const PUNDEN = { x: 3.6, puncak: 2.5, tangga: { w: 0.95, z0: -8.0, z1: -12.2 } };
/** [setengah lebar, muka depan, muka belakang, tinggi] dari bawah ke atas. */
export const UNDAK: [number, number, number, number][] = [[6.4, -8.7, -19.0, 0.95], [4.9, -10.3, -18.0, 1.75], [3.4, -11.9, -17.0, 2.5]];
const diUndak = (x: number, z: number, [w, a, b]: [number, number, number, number]) => Math.min(w - Math.abs(x - PUNDEN.x), a - z, z - b);
export const diTangga = (x: number, z: number) => Math.abs(x - PUNDEN.x) < PUNDEN.tangga.w && z < PUNDEN.tangga.z0 && z > PUNDEN.tangga.z1;
const lantaiTangga = (z: number) => DATAR + ((PUNDEN.tangga.z0 - z) / (PUNDEN.tangga.z0 - PUNDEN.tangga.z1)) * (PUNDEN.puncak - DATAR);
/** lantai puncak yang boleh diinjak. */
export const diPuncak = (x: number, z: number) => diUndak(x, z, UNDAK[2]) > 0;

/* ---------- jalan: [titik x, z, tinggi], setengah lebar ---------- */
export const UTAMA: P3[] = [[-46, 7.6, 1.6], [-30, 5.6, 0.7], [-22, 4.0, 0.25], [-18, 3.6, 0.2], [-14.6, 3.9, 0.2], [-11, 4.8, 0.2], [-7, 6.0, 0.2], [-2.5, 6.8, 0.2], [2, 6.8, 0.2], [6.5, 5.9, 0.2], [10.5, 4.4, 0.25], [14, 3.3, 0.35], [18, 2.8, 0.45], [23, 2.9, 0.6], [32, 4.4, 1.2], [46, 6, 2.2]];
export const JALAN: [P3[], number][] = [
  [UTAMA, 0.95],
  [[[-4.6, 6.5, 0.2], [-4.4, 4.6, 0.2], [-3.4, 2.6, 0.2]], 0.7],
  [[[6.3, 5.9, 0.2], [6.6, 4.2, 0.2], [6.0, 2.4, 0.2]], 0.7],
  // ke kubur batu, lalu memutar ke kaki punden
  [[[-11, 4.8, 0.2], [-11.8, 2.0, 0.3], [-12.4, -1.2, 0.4], [-11.4, -4.2, 0.4], [-8.2, -5.6, 0.3], [-4, -6.2, 0.2], [0, -6.6, 0.2], [3.6, -6.6, 0.2]], 0.68],
  [[[3.6, -3.6, 0.2], [3.6, -6.6, 0.2], [3.6, -8.2, 0.2]], 0.85],
  [[[3.6, -6.6, 0.2], [7.6, -6.2, 0.2], [11.4, -4.2, 0.35], [13.4, -1.6, 0.4], [13.6, 1.2, 0.35], [14, 3.3, 0.35]], 0.66],
];
export function diJalan(x: number, z: number) { let d = 1e9, y = 0; for (const [P, w] of JALAN) { const q = diGaris(P, x, z); if (q.d - w < d) { d = q.d - w; y = q.y; } } return { d, y }; }
/** pelataran batu geser, kubur batu, dan tempat berhenti gerobak. */
const HALAMAN = [[2.6, 0.2, 5.9, 4.3], [-13.6, -5.0, 3.0, 1.9], [PETA_BATU.x, PETA_BATU.z, 2.2, 1.9], [16.4, 2.9, 2.0, 1.6]] as const;
const diHalaman = (x: number, z: number) => { let d = 1e9; for (const [a, b, r, s] of HALAMAN) d = Math.min(d, (Math.hypot((x - a) / r, (z - b) / s) - 1) * Math.min(r, s)); return d; };
export const dekatJalan = (x: number, z: number) => Math.min(diJalan(x, z).d, diHalaman(x, z));
/** jalannya tanah; pelatarannya rumput pendek yang bolong-bolong karena sering diinjak. */
export const pasir = (x: number, z: number) => { const g = 0.12 * Math.sin(1.8 * x + 2 * z) + 0.07 * Math.cos(x * 3 - z * 3.5); return Math.max(0.94 * (1 - halus(0.22, 0.62, diAlur(x, z) + g * 1.6)), 1 - halus(-0.28, 0.3, diJalan(x, z).d + g), (0.62 + 0.3 * Math.sin(x * 0.9 + 1.4) * Math.cos(z * 1.1)) * (1 - halus(-1.0, 0.35, diHalaman(x, z) + g * 2))); };

/* ---------- petak ilalang ---------- */
export const SEMAK = [[-16.2, -1.4, 2.7, 2.6], [-14.6, 9.8, 4.6, 2.5], [-3.6, 11.4, 4.4, 1.7], [11.6, 9.6, 5.2, 2.7], [17.2, -3.4, 2.6, 3.4], [-6.6, -10.6, 3.4, 2.4], [-17.6, -10.6, 3.6, 3.2], [13.0, -11.0, 3.0, 2.8]] as const;
export function rimbun(x: number, z: number) {
  if (dekatJalan(x, z) < 0.35 || Math.abs(x - PUNDEN.x) < 7.2 && z < -8.2) return 0;
  let m = 0; const g = 0.1 * Math.sin(x * 2.7 + z) + 0.08 * Math.sin(z * 3.1 - x * 1.6); for (const [a, b, r, s] of SEMAK) m = Math.max(m, 1 - Math.hypot((x - a) / r, (z - b) / s) + g); return Math.max(0, m);
}
export const gelapDepan = (x: number, z: number) => 1 - 0.18 * halus(17, 28, (x + z) * 0.7071);

/* ---------- tinggi ---------- */
/** padang tanpa jalan dan punden: ombak rendah, lalu bukit rumput di utara dan barat laut. */
function padang(x: number, z: number) {
  const ombak = 0.3 + 0.24 * Math.sin(x * 0.33 + 0.8) * Math.cos(z * 0.29) + 0.12 * Math.sin(x * 0.61 - z * 0.47 + 2), n = Math.max(0, -16.5 - z + 0.9 * Math.sin(x * 0.21 + 1)), s = Math.max(0, z - 15), sisi = Math.max(0, Math.abs(x + 1) - 21);
  return ombak + 0.42 * n * n / (n + 7) * (1 + 0.45 * Math.sin(x * 0.12 - 0.7)) - 0.1 * s * s / (s + 6) + 0.2 * sisi * sisi / (sisi + 9) * (z < 6 ? 1 : 0.4);
}
/** tanah yang digambar. */
export function dasar(x: number, z: number) {
  let h = padang(x, z); const p = diHalaman(x, z); if (p < 2.2) h += (DATAR + (x < -9 ? 0.2 : x > 12 ? 0.2 : 0) - h) * (1 - halus(0.1, 2.2, p));
  const j = diJalan(x, z); if (j.d < 1.4) h += (j.y - h) * (1 - halus(0.1, 1.4, j.d));
  for (const u of UNDAK) { const d = diUndak(x, z, u); if (d > -2.4) h += (Math.min(h, 0.3) - h) * halus(-2.4, -0.2, d) * (u === UNDAK[0] && z > -17 ? 1 : 0); if (d > -0.1) h += (u[3] - h) * halus(-0.1, 0.12, d); }
  return diTangga(x, z) ? lantaiTangga(z) : h;
}
export const tinggi = dasar;
export const tepiAir = () => 9;
export const curam = (x: number, z: number, e = 0.22) => Math.hypot(dasar(x + e, z) - dasar(x - e, z), dasar(x, z + e) - dasar(x, z - e)) / (2 * e);
/** undakan punden hanya dinaiki lewat tangganya. */
export function tertutup(x: number, z: number) {
  if (diTangga(x, z)) return Math.abs(x - PUNDEN.x) > PUNDEN.tangga.w - 0.22;
  if (diPuncak(x, z)) return diUndak(x, z, UNDAK[2]) < 0.3 && Math.abs(x - PUNDEN.x) > 0.7;
  if (diUndak(x, z, UNDAK[0]) > -0.35) return Math.abs(x - PUNDEN.x) > PUNDEN.tangga.w - 0.22 || z < -9;
  return diJalan(x, z).d > 0 && (z < -15.2 || curam(x, z) > 0.62);
}
export function alas(x: number, z: number): Alas { return diTangga(x, z) || diPuncak(x, z) || Math.hypot(x - PETA_BATU.x, z - PETA_BATU.z) < PETA_BATU.r ? "batu" : pasir(x, z) > 0.55 ? "tanah" : "rumput"; }

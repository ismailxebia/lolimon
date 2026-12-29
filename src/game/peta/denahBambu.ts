/**
 * DENAH Desa Bambu: desa di tengah lereng gunung, di hilir Lembah Banyu Undak. Koordinat setempat (tengah = 0,0); di dunia letaknya di HX.
 * Pemain datang dari utara (atas) dan berjalan menurun ke selatan, searah dengan jalan di Lembah. Tiga teras menuruni lereng:
 *   teras atas y = 7,8 (gerbang, penggilingan) | teras tengah y = 3,7 (balai) | teras bawah y = 0,15 (warung, kali, titian) | air y = -0,5
 * Aturan letaknya: rumah berdiri di utara jalan terasnya, jadi kamera (selatan atau tenggara) tidak pernah terhalang rumah di teras yang sama,
 * dan atap teras bawah tidak lebih tinggi dari jalan di teras atasnya. Kali kecil turun di sisi timur, seperti kali di Lembah.
 */
import { jarakGaris, type Alas, type P2, type Tempat } from "./denah";

export const HX = -540, BATAS = -470;
export const X0 = -20, X1 = 20, Z0 = -20, Z1 = 20;
export const WILAYAH: Tempat = { x0: HX - 26, x1: HX + X1, z0: Z0, z1: Z1, kiri: HX - 25.6, kanan: HX + 14.6, belakang: -18.9, depan: 17.5 };
/** pintu ke Lembah di ujung utara; TIBA = tempat berdiri saat baru masuk, menghadap selatan. */
export const PINTU = { x: 4.4, z: -18.1 }, TIBA = { x: 4.5, z: -16 };
export const GERBANG = { x: 4.4, z: -17.5, w: 1.72 };
export const ATAS = 7.8, TENGAH = 3.7, BAWAH = 0.15;
/** titian searah z, menyeberangi kali ke tempat memandang lembah. */
export const TITIAN = { x: 2, z0: 10.5, z1: 15.4, lebar: 2.2, y0: 0.15, y1: 0.35 };
/** `y` = tinggi pekarangannya, `putar` = serongnya (radian) supaya desanya tidak berbaris kaku. */
export const RUMAH = [
  { x: 11.2, z: -16.3, w: 4.6, d: 3.8, y: 7.6, putar: 0, jenis: "giling" },
  { x: -1.4, z: -13.7, w: 4.5, d: 3.7, y: ATAS, putar: 0.07, jenis: "rumah" },
  { x: -8.6, z: -13.3, w: 4.3, d: 3.6, y: ATAS, putar: -0.1, jenis: "rumah" },
  { x: -1.8, z: -3.9, w: 6.0, d: 4.4, y: TENGAH, putar: 0.03, jenis: "balai" },
  { x: -12.5, z: -4.0, w: 4.3, d: 3.6, y: TENGAH, putar: 0.12, jenis: "rumah" },
  { x: -2.0, z: 6.0, w: 4.5, d: 2.7, y: BAWAH, putar: -0.06, jenis: "warung" },
  { x: -12.3, z: 5.4, w: 4.2, d: 3.5, y: BAWAH, putar: 0.09, jenis: "rumah" },
] as const;

const halus = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
type P3 = [number, number, number];
/** letak dan tinggi terdekat di sebuah garis bertinggi [x, z, y]; `l` = jarak yang sudah ditempuh dari pangkalnya. */
function diGaris(P: P3[], x: number, z: number) {
  let m = 1e9, y = 0, l = 0, L = 0;
  for (let i = 1; i < P.length; i++) { const [a, b, h] = P[i - 1], [c, d, k] = P[i], u = c - a, v = d - b, n = Math.hypot(u, v), t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (n * n))), q = Math.hypot(x - a - u * t, z - b - v * t); if (q < m) { m = q; y = h + (k - h) * t; l = L + n * t; } L += n; }
  return { d: m, y, l };
}

/* ---------- jalan: [titik x, z, tinggi], setengah lebar ---------- */
/** jalan desa menurun di sisi timur, dari gerbang sampai tepi kali. */
export const UTAMA: P3[] = [[5.2, -34, 20.5], [4.6, -26, 14.2], [4.4, -21, 10.2], [4.4, -18.6, 8.6], [4.5, -16, 8.0], [5.0, -13, 7.8], [5.3, -10.3, 7.75], [7.2, -8.3, 7.0], [9.0, -6.2, 6.0], [9.4, -4.0, 5.0], [8.2, -1.6, 4.1], [6.2, 0.3, 3.7], [7.8, 2.0, 3.1], [9.6, 3.8, 2.25], [9.4, 6.0, 1.3], [7.4, 7.9, 0.5], [4.8, 8.8, 0.15], [2.0, 9.4, 0.15], [2.0, 11, 0.15]];
export const JALAN: [P3[], number][] = [
  [UTAMA, 0.98],
  [[[5.0, -12.6, 7.8], [8.0, -12.9, 7.65], [11.2, -13.1, 7.6]], 0.8],
  [[[5.3, -10.3, 7.75], [2.2, -10.4, 7.8], [-1.6, -10.3, 7.8], [-5.4, -10.4, 7.8], [-9.2, -10.0, 7.8]], 0.84],
  [[[6.2, 0.3, 3.7], [3, 0.5, 3.7], [-1.4, 0.6, 3.7], [-5.6, 0.5, 3.7], [-8.6, 0.3, 3.7], [-12.8, -0.6, 3.7]], 0.9],
  [[[2.0, 9.4, 0.15], [-1, 9.3, 0.15], [-5.4, 9.2, 0.15], [-8.4, 9.1, 0.15], [-12.4, 8.7, 0.15]], 0.86],
  // dua undakan kecil di barat, di sela rumah, jadi desanya bisa dikelilingi tanpa berbalik
  [[[-8.6, -10.1, 7.8], [-8.9, -8.2, 6.9], [-8.3, -5.6, 5.5], [-8.7, -2.8, 4.1], [-8.6, 0.3, 3.7]], 0.68],
  [[[-8.6, 0.3, 3.7], [-8.2, 2.2, 3.0], [-8.9, 4.4, 1.8], [-8.3, 6.8, 0.6], [-8.4, 9.1, 0.15]], 0.68],
  // setapak tersembunyi: masuk ke rumpun bambu di ujung teras, berkelok turun ke goa keramat di lereng bawah
  [[[-12.8, -0.6, 3.7], [-14.6, 0.5, 3.6], [-16.2, 1.5, 3.1], [-17.3, 3.0, 2.4], [-18.2, 4.7, 1.75], [-19.6, 6.0, 1.25], [-21.4, 6.8, 1.0]], 0.6],
  [[[2.0, 15.0, 0.35], [2.0, 16.4, 0.35], [-0.6, 16.7, 0.35]], 0.8],
];
/** jarak ke tepi jalan terdekat (negatif di atas jalan) dan tinggi jalannya. */
export function diJalan(x: number, z: number) { let d = 1e9, y = 0; for (const [P, w] of JALAN) { const q = diGaris(P, x, z); if (q.d - w < d) { d = q.d - w; y = q.y; } } return { d, y }; }
const HALAMAN = [[-1.8, 0.2, 3.7, 1.7], [4.9, -12.6, 1.9, 2.0], [-2.2, 8.7, 2.9, 1.2], [0.6, 16.3, 2.4, 0.9], [-21.9, 6.6, 1.9, 1.3]] as const;
export function dekatJalan(x: number, z: number) { let d = diJalan(x, z).d; for (const [a, b, r, s] of HALAMAN) d = Math.min(d, (Math.hypot((x - a) / r, (z - b) / s) - 1) * Math.min(r, s)); return d; }
export const pasir = (x: number, z: number) => 1 - halus(-0.24, 0.34, dekatJalan(x, z) + 0.09 * Math.sin(1.8 * x + 2 * z) + 0.05 * Math.cos(x * 3 - z * 3.5));
export const rimbun = (x: number, z: number) => 0.2 * halus(15, 19, Math.max(Math.abs(x), -z));
export const gelapDepan = (x: number, z: number) => 1 - 0.2 * halus(17, 27, (x + z) * 0.7071);

/* ---------- air ---------- */
const KALI: P2[] = [[-60, 14], [-30, 12.8], [-20, 13.4], [-12, 12.6], [-6, 13.2], [-1, 12.7], [2, 12.9], [7, 13.3], [12, 12.7], [18, 13.3], [30, 12.6], [60, 14]];
/** garis patah -> lengkung yang melewati semua titiknya (Catmull-Rom), supaya kali tidak berbelok menyiku. */
const lengkung = (P: P3[], n = 4) => { const o: P3[] = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let q = 0; q < n; q++) { const t = q / n, f = (k: number) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); o.push([f(0), f(1), b[2] + (c[2] - b[2]) * t]); } } o.push(P[P.length - 1]); return o; };
/** kali kecil yang turun dari gunung di sisi timur, bertingkat-tingkat pendek di antara batu. Di bawah ia berkelok, melebar, lalu menyatu dengan kali besar searah arusnya (ke barat). */
export const ANAK: P3[] = lengkung([[18.5, -40, 23.5], [17.4, -31, 17.2], [15.4, -23.5, 11.8], [14.6, -20.4, 9.2], [14.3, -18.2, 7.1], [14.2, -15.6, 6.7], [14.0, -12.6, 6.3], [14.7, -8.6, 5.1], [14.1, -4.6, 3.9], [13.3, -1.4, 2.9], [14.1, 1.8, 1.9], [13.5, 4.8, 0.95], [12.6, 7.2, 0.2], [12.3, 8.8, -0.36], [11.9, 10.2, -0.5], [11.0, 11.6, -0.5], [9.8, 12.9, -0.5]]);
/** muara: 0 di hulu, 1 di tempat kalinya bertemu kali besar; di situ alurnya melebar dan makin dalam. */
export const muara = (z: number) => halus(7.6, 11.4, z);
/** tinggi genangan-genangannya; jaraknya tidak sama, jadi tidak seperti tangga. */
const JENJANG = (() => { const o = [-0.5]; for (let i = 0; o[i] < 26; i++) o.push(o[i] + 0.2 + 0.75 * Math.abs(Math.sin(i * 2.7 + 1.3)) ** 2); return o; })();
/** tinggi muka air anak kali: genangan yang hampir rata, lalu jatuh pendek ke genangan berikutnya. */
export const muka = (y: number) => { let k = 0; while (k < JENJANG.length - 2 && JENJANG[k + 1] <= y) k++; const a = JENJANG[k], n = JENJANG[k + 1] - a, f = Math.max(0, Math.min(1, (y - a) / n)); return a + n * (0.7 * halus(0, 0.42, f) + 0.3 * f); };
/** `d` = jarak ke tengah alur dibagi lebarnya di situ (tepi airnya sekitar 0,85), sudah termasuk lekuk kecil tepinya. */
export const anak = (x: number, z: number) => { if (x < 6) return { d: 9, y: 0, l: 0 }; const q = diGaris(ANAK, x, z); return { d: (q.d + 0.13 * Math.sin(z * 2.3 + x) + 0.07 * Math.sin(z * 4.7)) / (1 + 0.95 * muara(z)), y: muka(q.y), l: q.l }; };
const tepiKali = (x: number, z: number) => jarakGaris(KALI, x, z) - 1.72 + 0.14 * Math.sin(x * 1.5 + z * 1.1) + 0.08 * Math.sin(x * 3.1 - z * 1.4);
export const tepiAnak = (x: number, z: number) => (anak(x, z).d - 0.85) * (1 + 0.95 * muara(z));
export const tepiAir = (x: number, z: number) => Math.min(tepiKali(x, z), tepiAnak(x, z));
/** poros kincir: di sisi timur penggilingan, sudunya masuk ke anak kali. */
export const KINCIR = { x: 14.15, y: 7.85, z: -16.3, r: 1.49 };

/* ---------- goa keramat ---------- */
/** muka goa di lereng bawah, jauh di barat dan hampir tiga satuan di bawah teras tengah, di balik rumpun bambu: `x, z` = tengah ambangnya, `y` = lantainya, `putar` = arah hadapnya (selatan agak timur, jadi terbaca dari kedua arah kamera).
 *  `batu` = batu besar yang menutup mulutnya; `w` = setengah lebar mukanya. */
export const GOA = { x: -23.6, z: 4.6, y: 1.0, putar: 0.62, w: 4.6, batu: { x: -22.87, z: 5.62, r: 1.22 } };
const gx = Math.sin(GOA.putar), gz = Math.cos(GOA.putar);
/** letak menurut muka goa: `s` = jarak di depannya, `t` = ke kanan. */
export const depanGoa = (x: number, z: number) => ({ s: (x - GOA.x) * gx + (z - GOA.z) * gz, t: (x - GOA.x) * gz - (z - GOA.z) * gx });
export const diGoa = (s: number, t: number, y = 0): [number, number, number] => [GOA.x + gx * s + gz * t, GOA.y + y, GOA.z + gz * s - gx * t];
/** pelataran kecil yang rata, lalu tebingnya. Di belakang mulut goa tebingnya mundur, jadi lorongnya punya ruang. */
function tanahGoa(x: number, z: number, h: number) {
  if (x > -14 || z < -8 || z > 11.5) return h; const { s, t } = depanGoa(x, z), a = Math.abs(t);
  const rata = Math.hypot(t / 1.65, s - 1.7); h += (GOA.y - h) * (1 - halus(2.3, 4.6, rata + 0.3 * Math.sin(t * 1.9)));
  const mundur = 0.8 * (1 - halus(1.3, 2.0, a)), tebing = halus(0.15, -0.6, s + mundur + 0.12 * Math.sin(t * 2.3)) * halus(5.8, 4.1, Math.abs(t + 0.2) + 0.3 * Math.sin(s * 1.3)) * halus(-10, -5, s);
  return h + Math.max(0, GOA.y + 5.5 - 0.16 * t + 0.4 * Math.sin(t * 1.1 + 1) + 0.25 * Math.sin(s * 1.4) - h) * tebing;
}

/* ---------- lereng ---------- */
/** lereng tanpa jalan, rumah, dan air. */
export function lereng(x: number, z: number) {
  const s = z + 0.62 * Math.sin(x * 0.42 + 0.8) + 0.3 * Math.sin(x * 1.05 + 2), naik = Math.max(0, -16.4 - s), turun = Math.max(0, z - 18 + 0.4 * Math.sin(x * 0.7));
  const teras = BAWAH + (TENGAH - BAWAH) * (1 - halus(2.0, 4.1, s)) + (ATAS - TENGAH) * (1 - halus(-9.0, -6.6, s)), landai = BAWAH + 8.2 * (1 - halus(-19, 11, z)) + 0.5 * Math.sin(x * 0.5 + z * 0.4) * halus(9, 4, z);
  const sisi = halus(11, 16.5, Math.abs(x + 1.4)), kering = halus(1, 6, tepiKali(x, z));
  return tanahGoa(x, z, teras + (landai - teras) * sisi + 0.84 * naik * naik / (naik + 1.6) - 0.6 * turun * turun / (turun + 1.2) + (2.6 * halus(15.5, 26, -x) - 1.2 * halus(16, 26, x)) * kering + 0.1 * Math.sin(x * 0.7) * Math.cos(z * 0.58) * kering);
}
export function dasar(x: number, z: number) {
  let h = lereng(x, z);
  for (const r of RUMAH) { const d = Math.hypot(Math.max(0, Math.abs(x - r.x) - r.w / 2 - 0.7), Math.max(0, Math.abs(z - r.z) - r.d / 2 - 0.8)); if (d < 1.2) h += (r.y - h) * (1 - halus(0, 1.2, d)); }
  const j = diJalan(x, z); if (j.d < 0.95) h += (j.y - h) * (1 - halus(0.1, 0.95, j.d));
  const k = tepiKali(x, z); if (k <= 1.4) h = Math.min(h, 0.35) * halus(0.1, 1.2, k) + Math.max(0, h - 0.35) * halus(0.5, 1.4, k) - 1.46 * (1 - halus(-1.2, 0.48, k));
  // alur anak kali digali paling akhir, menembus tepi kali besar. Bibirnya selalu lebih tinggi dari airnya, jadi airnya tidak pernah terapung di atas tanah.
  const a = anak(x, z); if (a.d > 2.4) return h;
  const m = muara(z), alur = a.y - 0.34 - 0.5 * m, bibir = h + Math.max(0, a.y + 0.13 - h) * halus(0.15, 1.1, k), t = a.d < 1.12 ? alur + (bibir - alur) * halus(0.42, 1.12, a.d) : bibir + (h - bibir) * halus(1.12, 2.4, a.d);
  return k < 0.15 ? Math.min(h, t) : t;
}
export const diTitian = (x: number, z: number) => z >= TITIAN.z0 && z <= TITIAN.z1 && Math.abs(x - TITIAN.x) <= TITIAN.lebar / 2;
export const lantai = (z: number) => { const t = (z - TITIAN.z0) / (TITIAN.z1 - TITIAN.z0); return 0.05 + TITIAN.y0 + (TITIAN.y1 - TITIAN.y0) * t + 0.42 * Math.sin(Math.PI * t); };
/** tangga dan lorong serambi balai: satu-satunya rumah yang bisa dimasuki. `keluar` = tempat berdiri sesudah keluar, menghadap selatan. */
export const PINTU_BALAI = { x: -1.8, z: -2.36, keluar: { x: -1.8, z: -0.35 } };
const SERAMBI = { x: -1.8, w: 0.88, z0: -2.95, z1: -1.7, z2: -0.74, y: TENGAH + 0.61 };
export const diSerambi = (x: number, z: number) => Math.abs(x - SERAMBI.x) < SERAMBI.w && z > SERAMBI.z0 && z < SERAMBI.z2;
const lantaiSerambi = (z: number) => SERAMBI.y - (SERAMBI.y - TENGAH) * Math.max(0, (z - SERAMBI.z1) / (SERAMBI.z2 - SERAMBI.z1));
export const tinggi = (x: number, z: number) => (diTitian(x, z) ? lantai(z) : diSerambi(x, z) ? lantaiSerambi(z) : dasar(x, z));
/** curamnya tanah di titik ini (naik per satuan mendatar). */
export const curam = (x: number, z: number, e = 0.22) => Math.hypot(dasar(x + e, z) - dasar(x - e, z), dasar(x, z + e) - dasar(x, z - e)) / (2 * e);
/** yang tidak boleh diinjak: pinggir titian, air, dan dinding teras. Di atas jalan selalu boleh. */
export function tertutup(x: number, z: number) {
  if (diTitian(x, z)) return Math.abs(x - TITIAN.x) > TITIAN.lebar / 2 - 0.28;
  if (diSerambi(x, z)) return false;
  if (tepiAir(x, z) < 0.28) return true;
  if (x < -15.4 && Math.hypot(x - diGoa(2.1, 0)[0], (z - diGoa(2.1, 0)[2]) * 1.1) > 2.5 && diJalan(x, z).d > 0.5) return true;
  return diJalan(x, z).d > -0.12 && (z < -16.9 || curam(x, z) > 0.62);
}
export const alas = (x: number, z: number): Alas => (diTitian(x, z) || diSerambi(x, z) ? "kayu" : pasir(x, z) > 0.5 ? "tanah" : "rumput");

/**
 * DENAH Lembah Banyu Undak: tebing di selatan hutan, jembatan gantung di atas jurang berair terjun, lalu jalan menurun melewati sawah berundak
 * sampai dasar lembah. Koordinat di sini setempat (tengah = 0,0); di dunia letaknya jauh di barat gelanggang (HX).
 *   dataran utara y = 6 | punggung selatan y = 4,96 | sawah turun tiap 0,62 | dasar lembah y = 0 | sungai y = -0,5
 * Bentuk yang terlihat dan yang bisa diinjak dibaca dari sini, sama seperti tempat lain.
 */
import { dalam, jarakGaris, type Alas, type P2, type Tempat } from "./denah";

export const HX = -400, BATAS = -330;
export const X0 = -22, X1 = 22, Z0 = -22, Z1 = 22;
export const WILAYAH: Tempat = { x0: HX + X0, x1: HX + X1, z0: Z0, z1: Z1, kiri: HX - 18.5, kanan: HX + 17.5, belakang: -19.4, depan: 18.6 };
/** jalan pulang ke hutan di ujung utara; TIBA = tempat berdiri saat baru masuk. */
export const PINTU = { x: 0.4, z: -18.4 }, TIBA = { x: 0.3, z: -16.4 };
export const UTARA = 6, UNDAK = 0.62, SELATAN = UNDAK * 8;
/** jembatan gantung searah z, dari bibir utara ke bibir selatan. */
export const JEMBATAN = { x: 0, w: 1.7, z0: -10.9, z1: -2.5, lentur: 0.62 };
/** air terjun jatuh dari tebing utara di timur jembatan. */
export const TERJUN = { x: 6.9, z: -10.7 };
export const SAUNG = { x: -5.6, z: 15.2 };

const halus = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------- jembatan yang bergoyang ---------- */
/** keadaan goyangan, diisi tiap frame: waktu, kuat, letak pemain di jembatan (0..1, -1 = tidak di atasnya), dan bobot injakannya. */
export const AYUN = { t: 0, kuat: 0.35, di: -1, bobot: 0 };
export const letakJembatan = (z: number) => (z - JEMBATAN.z0) / (JEMBATAN.z1 - JEMBATAN.z0);
/** tinggi lantai jembatan di t = 0..1; ikut melendut di bawah kaki pemain. */
export function lantai(t: number) {
  const s = Math.sin(Math.PI * t), d = (t - AYUN.di) * 5.5;
  return UTARA + (SELATAN - UTARA) * t - JEMBATAN.lentur * 4 * t * (1 - t) + s * (0.045 * AYUN.kuat * Math.sin(AYUN.t * 2.3 + t * 7) - 0.13 * AYUN.bobot * Math.exp(-d * d));
}
/** geseran ke samping di t; nol di kedua ujung. */
export const samping = (t: number) => Math.sin(Math.PI * t) * AYUN.kuat * (0.075 * Math.sin(AYUN.t * 1.25) + 0.03 * Math.sin(AYUN.t * 2.9 + t * 5));
export const diJembatan = (x: number, z: number) => z > JEMBATAN.z0 && z < JEMBATAN.z1 && Math.abs(x - JEMBATAN.x) < JEMBATAN.w / 2;

/* ---------- air ---------- */
const KALI: P2[] = [[-46, -6.2], [-26, -6.8], [-16, -6.3], [-8, -6.9], [0, -6.5], [6, -6.6], [10.2, -4.2], [12.6, 0.6], [12.4, 6], [10.4, 11], [9.4, 16], [10.6, 23], [10, 46]];
/** sungai kecil di dataran utara yang menuju bibir air terjun. */
export const HULU: P2[] = [[TERJUN.x, -9.6], [7.0, -13.4], [9.2, -17.2], [9.0, -22], [11, -46]];
export function tepiAir(x: number, z: number) { return Math.min(jarakGaris(KALI, x, z) - 2.0, Math.hypot(x - TERJUN.x, z + 9.0) - 2.0) + 0.16 * Math.sin(x * 1.3 + z * 1.9) + 0.09 * Math.sin(z * 3.1 - x * 1.7); }

/** dasar sungai saja, untuk peta kedalaman air. */
export const dasarAir = (x: number, z: number) => 0.4 - 1.9 * (1 - halus(-1.2, 0.55, tepiAir(x, z)));

/* ---------- tebing ---------- */
const BIBIR_U: P2[] = [[-60, -11.2], [-22, -10.6], [-14, -10.0], [-8, -11.2], [-4.4, -10.4], [-1.7, -10.9], [1.7, -10.9], [4.2, -10.4], [6.9, -10.9], [10, -11.0], [13.4, -9.2], [16.2, -5.8], [19.4, -3.4], [26, -1.4], [60, 2]];
const TANAH_U: P2[] = [...BIBIR_U, [60, -90], [-60, -90]];
const BIBIR_S: P2[] = [[-60, -2.0], [-24, -2.4], [-15, -3.1], [-9, -2.2], [-4.6, -2.9], [-1.7, -2.5], [1.7, -2.5], [2.9, -1.4], [4.6, 0.8], [6.4, 3.4], [7.2, 6.6], [6.6, 9.8], [5.6, 13], [5.2, 17], [4, 21], [2, 60]];
const TANAH_S: P2[] = [...BIBIR_S, [-60, 60]];
/** tinggi lereng selatan sebelum diundak. */
const lereng = (x: number, z: number) => 5.2 - 0.325 * (z + 1.7) - 0.035 * x - 0.055 * Math.max(0, x - 2) ** 1.5 + 0.24 * Math.sin(x * 0.46 + 0.8) * Math.cos(z * 0.27) + 0.1 * Math.sin(x * 1.05 - z * 0.62);
const RATA = { x: 0, z: -1.5, r: 2.5 };

/* ---------- jalan ---------- */
/** jalan menurun dari ujung jembatan: [x, z, tinggi]. Tingginya diturunkan merata di antara titik-titik ini. */
export const TURUN: [number, number, number][] = [[0, -3.2, 4.96], [0, -0.9, 4.96], [-1.0, 1.0, 4.62], [-4.2, 3.0, 3.92], [-7.6, 4.3, 3.3], [-9.1, 5.9, 2.9], [-8.2, 7.7, 2.46], [-5.2, 8.9, 1.96], [-1.8, 9.6, 1.42], [0.6, 11.1, 0.86], [1.0, 13.0, 0.36], [0.0, 15.0, 0], [-1.6, 16.4, 0], [-3.6, 16.7, 0]];
const JALAN_T: P2[] = TURUN.map(([x, z]) => [x, z]);
const JALAN_U: P2[] = [[0.6, -40], [0.4, -19], [0.2, -15.5], [-0.3, -13], [0, -10.4]], JALAN_AIR: P2[] = [[0.6, 14.2], [3.4, 14.8], [6.2, 14.6]];
export const LEBAR = 0.92;
/** jarak ke tengah jalan menurun dan tinggi jalannya di titik itu. */
export function diTurunan(x: number, z: number) {
  let m = 1e9, y = 0;
  for (let i = 1; i < TURUN.length; i++) { const [a, b, h] = TURUN[i - 1], [c, d, k] = TURUN[i], u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))), q = Math.hypot(x - a - u * t, z - b - v * t); if (q < m) { m = q; y = h + (k - h) * t; } }
  return { d: m, y };
}

/* ---------- sawah ---------- */
export interface Petak { /** tingkat, 0 = dasar lembah. */ k: number; /** 0 di bibir bawah .. 1 di kaki undakan atasnya. */ f: number; tinggi: number }
/** undakan di titik ini, tanpa jalan. */
export function petak(x: number, z: number): Petak { const h = Math.min(SELATAN + UNDAK * 0.5, lereng(x, z)) / UNDAK, k = Math.max(0, Math.floor(h)); return { k, f: k ? h - k : 1, tinggi: k * UNDAK }; }
/** pematang melintang membagi tiap undakan jadi beberapa petak: jarak ke pematang terdekat dan nomor petaknya. */
function bagi(x: number, z: number, k: number) { const L = 5.4 + (k % 3) * 0.8, u = (x + z * 0.22 + k * 2.3) / L, n = Math.floor(u), f = u - n; return { n, d: Math.min(f, 1 - f) * L }; }
export type Padi = "semai" | "hijau" | "kuning";
const acak = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
/** sawah di titik ini: isinya dan jarak ke pematang; kosong kalau bukan sawah. */
export function sawah(x: number, z: number): { jenis: Padi; tepi: number; muka: number } | undefined {
  if (x < -34 || z < -1.4 || z > 17 || !dalam(TANAH_S, x, z)) return;
  const p = petak(x, z); if (p.k < 1 || p.k > 7) return;
  const b = bagi(x, z, p.k), tepi = Math.min((p.f - 0.13) * 1.75, (0.985 - p.f) * 1.75, b.d - 0.17, jarakGaris(BIBIR_S, x, z) - 1.15, diTurunan(x, z).d - LEBAR - 0.5, Math.hypot(x - RATA.x, z - RATA.z) - RATA.r - 0.7);
  if (tepi < -0.05) return; const a = acak(p.k * 1.7, b.n); return { jenis: a < 0.4 ? "semai" : a < 0.74 ? "hijau" : "kuning", tepi, muka: p.tinggi - 0.05 };
}

/* ---------- tinggi ---------- */
/** profil dinding jurang: 1 di bibir, 0 di kakinya, berbongkah seperti batu lapis. */
function cadas(d: number, x: number, z: number, lebar: number) {
  const n = 0.5 + 0.5 * Math.sin(x * 1.9 + z * 1.3) * Math.cos(z * 2.3 - x * 0.7), t = Math.max(0, Math.min(1, d / lebar + (n - 0.5) * 0.2)), b = Math.floor(t * 4 + n * 0.6) / 4;
  return 1 - Math.max(0, Math.min(1, t * 0.45 + b * 0.55 + (t > 0.98 ? 1 : 0)));
}
/** tanah yang digambar (tanpa jembatan). */
export function dasar(x: number, z: number) {
  const a = tepiAir(x, z), kaki = 0.16 * Math.sin(x * 0.7 + 1) * Math.cos(z * 0.55) + 0.1, bawah = kaki * halus(0.3, 1.6, a) - 1.55 * (1 - halus(-1.2, 0.55, a));
  // dataran utara dan tebingnya
  const jU = jarakGaris(BIBIR_U, x, z);
  if (dalam(TANAH_U, x, z)) { const h = jarakGaris(HULU, x, z); return UTARA + 0.1 * halus(1, 3, jU) * Math.sin(x * 0.6) * Math.cos(z * 0.5) + 2.4 * halus(-19.5, -27, z + 0.12 * x) * halus(1.4, 4, h) - 0.75 * (1 - halus(0.75, 1.5, h)); }
  if (jU < 1.5 && z < -1) { const atas = UTARA - 0.75 * (1 - halus(0.75, 1.5, jarakGaris(HULU, x, z))), w = 0.22 + 1.28 * halus(1.2, 2.3, Math.abs(x - TERJUN.x)); return Math.max(bawah, bawah + (atas - bawah) * cadas(jU, x, z, w)); }
  // lereng selatan
  const jS = jarakGaris(BIBIR_S, x, z), T = diTurunan(x, z);
  if (dalam(TANAH_S, x, z)) {
    const p = petak(x, z); let h = p.tinggi, s: ReturnType<typeof sawah>;
    if (p.k) { s = sawah(x, z); h += s ? 0.05 - 0.24 * halus(0, 0.24, s.tepi) : 0.05 * halus(0.4, 0.1, p.f); } else h = bawah * halus(-0.6, 0.2, 0);
    const rata = 1 - halus(RATA.r, RATA.r + 0.5, Math.hypot(x - RATA.x, z - RATA.z)); h += (SELATAN - h) * rata;
    if (!p.k && !rata) h = Math.min(h, 0.2) + (bawah < 0 ? bawah : 0);
    const j = 1 - halus(LEBAR + 0.12, LEBAR + 0.5, T.d); return h + (T.y - h) * j;
  }
  // sisi yang menghadap sungai: makin ke hilir makin landai karena lerengnya sendiri sudah rendah
  if (jS < 1.7) { const atas = Math.max(0, Math.max(petak(x, z).tinggi, SELATAN * (1 - halus(RATA.r, RATA.r + 0.8, Math.hypot(x - RATA.x, z - RATA.z))))); if (atas > 0) return Math.max(bawah, bawah + (atas - bawah) * cadas(jS, x, z, 0.7 + atas * 0.2)); }
  return bawah;
}
/** pijakan. */
export const tinggi = (x: number, z: number) => (diJembatan(x, z) ? lantai(letakJembatan(z)) : dasar(x, z));

/** yang tidak boleh dilewati walaupun tanahnya rata: sawah, pematang, dan bibir tebing. */
export function tertutup(x: number, z: number) {
  if (diJembatan(x, z)) return false; if (z < -8 && dasar(x, z) > 3) return jarakGaris(HULU, x, z) < 1.6 || (jarakGaris(BIBIR_U, x, z) < 0.55 && Math.abs(x) > 0.85);
  if (Math.hypot(x - RATA.x, z - RATA.z) < RATA.r) return jarakGaris(BIBIR_S, x, z) < 0.45 && Math.abs(x) > 0.85;
  return dasar(x, z) > 0.24 && diTurunan(x, z).d > LEBAR + 0.02;
}

/* ---------- lukisan tanah ---------- */
export function dekatJalan(x: number, z: number) { return Math.min(diTurunan(x, z).d - LEBAR + 0.1, jarakGaris(JALAN_U, x, z) - 0.72, jarakGaris(JALAN_AIR, x, z) - 0.5); }
export function pasir(x: number, z: number) {
  const g = 0.12 * Math.sin(x * 1.9 + z * 1.2), lapang = Math.min(Math.hypot((x + 1.8) / 3.4, (z - 15.9) / 1.9), Math.hypot(x / 1.8, (z + 1.3) / 1.5), Math.hypot(x / 1.7, (z + 11.9) / 1.4));
  return Math.max(1 - halus(-0.2, 0.3, dekatJalan(x, z) + g), 1 - halus(0.72, 1.12, lapang + g));
}
export const rimbun = () => 0;
export const gelapDepan = (x: number, z: number) => 1 - 0.24 * halus(17, 27, (x + z) * 0.7071);
export function alas(x: number, z: number): Alas { return diJembatan(x, z) ? "kayu" : pasir(x, z) > 0.5 ? "tanah" : "rumput"; }
export const bibirU = BIBIR_U, bibirS = BIBIR_S;
export const diUtara = (x: number, z: number) => dalam(TANAH_U, x, z), diSelatan = (x: number, z: number) => dalam(TANAH_S, x, z);

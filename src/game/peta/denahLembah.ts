/**
 * DENAH Lembah Banyu Undak: tebing di selatan hutan, jembatan gantung di atas jurang bersungai, lalu jalan menurun melewati sawah berundak
 * sampai dasar lembah. Koordinat di sini setempat (tengah = 0,0); di dunia letaknya jauh di barat gelanggang (HX).
 *   dataran utara y = 6 | punggung selatan y = 4,96 | sawah turun tiap 0,71 | dasar lembah y = 0 | sungai y = -0,5
 * Bentuk yang terlihat dan yang bisa diinjak dibaca dari sini, sama seperti tempat lain. Muka tebingnya sendiri digambar di `tebingLembah.ts`.
 */
import { dalam, jarakGaris, type Alas, type P2, type Tempat } from "./denah";
import type { Zona } from "./denahHutan";

export const HX = -400, BATAS = -330;
export const X0 = -22, X1 = 22, Z0 = -22, Z1 = 22;
export const WILAYAH: Tempat = { x0: HX + X0, x1: HX + X1, z0: Z0, z1: Z1, kiri: HX - 18.5, kanan: HX + 17.5, belakang: -19.4, depan: 18.6 };
/** jalan pulang ke hutan di ujung utara; TIBA = tempat berdiri saat baru masuk. */
export const PINTU = { x: 0.4, z: -18.4 }, TIBA = { x: 0.3, z: -16.4 };
export const UTARA = 6, SELATAN = 4.96, UNDAK = SELATAN / 7;
/** jembatan gantung searah z, dari bibir utara ke bibir selatan. */
export const JEMBATAN = { x: 0, w: 1.7, z0: -10.9, z1: -2.5, lentur: 0.62 };
/** taman bunga di dataran utara, timur jembatan; di bibir tebingnya bunga menjuntai ke jurang. */
export const TAMAN = { x: 8.2, z: -15.2, a: 5.6, b: 4.0 }, JUNTAI = { x: 7.2, z: -11.7 };
/** ujung selatan: jalan turunan diteruskan lurus ke hilir, menuruni lereng ke Desa Bambu. `tiba` = tempat muncul saat pulang dari desa. */
export const HILIR = { x: 0.1, z: 17.9, tiba: { x: 0.1, z: 16.1 } };
const JALAN_HILIR: P2[] = [[0.2, 14.4], [0.2, 16.2], [0.1, 18], [-0.4, 21], [-0.2, 25], [0.8, 34]];
/** jembatan ke timur di ujung jalan air. `jadi` = sudah dibangun; sebelum itu hanya sisa tiang lama dan airnya tidak bisa diseberangi. */
export const TITIAN = { z: 14.6, x0: 5.85, x1: 12.75, lebar: 1.5, jadi: false };
/** jalan di seberang kali. Dimatikan selama lembahnya ditanami, supaya susunan tanaman yang lama tidak bergeser. */
export const TIMUR = { aktif: true, x: 16.7, z: 13.75, tiba: { x: 14.5, z: 14.25 } };
export const JALAN_TIMUR: P2[] = [[12.3, 14.6], [14.2, 14.3], [16.4, 13.8], [18.4, 13.4], [24, 12.6], [34, 11]];
export const diTimur = (x: number, z: number) => (x < 9 ? 9 : jarakGaris(JALAN_TIMUR, x, z));
export const diTitian = (x: number, z: number) => TITIAN.jadi && x > TITIAN.x0 && x < TITIAN.x1 && Math.abs(z - TITIAN.z) < TITIAN.lebar / 2;
export const lantaiTitian = (x: number) => { const t = (x - TITIAN.x0) / (TITIAN.x1 - TITIAN.x0); return 0.14 + 0.44 * Math.sin(Math.PI * Math.max(0, Math.min(1, t))); };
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
export function tepiAir(x: number, z: number) { return jarakGaris(KALI, x, z) - 2.0 + 0.16 * Math.sin(x * 1.3 + z * 1.9) + 0.09 * Math.sin(z * 3.1 - x * 1.7); }

/** dasar sungai saja, untuk peta kedalaman air. */
export const dasarAir = (x: number, z: number) => 0.4 - 1.9 * (1 - halus(-1.2, 0.55, tepiAir(x, z)));

/* ---------- tebing ---------- */
/** garis patah jadi lengkung halus lewat semua titiknya; bagian tempat jembatan bertumpu tetap lurus. */
function lengkung(p: P2[], n = 5): P2[] {
  const o: P2[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; o.push(b);
    if (Math.abs(b[0]) > 30 || Math.abs(c[0]) > 30 || (Math.abs(b[0]) < 2 && Math.abs(c[0]) < 2)) continue;
    for (let k = 1; k < n; k++) { const t = k / n, f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); o.push([f(0), f(1)]); }
  }
  o.push(p[p.length - 1]); return o;
}
const BIBIR_U: P2[] = lengkung([[-60, -11.2], [-27, -10.8], [-21.4, -9.7], [-17.8, -11.0], [-14.2, -9.8], [-10.8, -11.5], [-7.4, -11.7], [-4.7, -10.3], [-1.7, -10.9], [1.7, -10.9], [4.1, -10.2], [6.4, -11.6], [8.8, -11.8], [11.0, -10.4], [13.5, -9.3], [15.8, -6.2], [19.4, -3.6], [26, -1.4], [60, 2]]);
const TANAH_U: P2[] = [...BIBIR_U, [60, -90], [-60, -90]];
const BIBIR_S: P2[] = lengkung([[-60, -2.0], [-24, -2.4], [-15, -3.1], [-9, -2.2], [-4.6, -2.9], [-1.7, -2.5], [1.7, -2.5], [3.1, -1.2], [4.4, 1.0], [6.5, 3.2], [7.0, 6.4], [6.4, 9.8], [5.6, 13], [5.2, 17], [4, 21], [2, 60]]);
const TANAH_S: P2[] = [...BIBIR_S, [-60, 60]];
/** tinggi lereng selatan sebelum diundak. Jauh dari jalan garis tingginya berkelok lebar mengikuti lekuk bukit, dekat jalan mendekati tinggi jalannya. */
function lereng(x: number, z: number) {
  return 5.2 - 0.325 * (z + 1.7) - 0.035 * x - 0.055 * Math.max(0, x - 2) ** 1.5 + (0.52 * Math.sin(x * 0.34 + 1.5) + 0.2 * Math.sin(x * 0.62 - z * 0.34)) * (0.3 + 0.7 * halus(1, 6, diTurunan(x, z).d));
}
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
export interface Petak { /** tingkat, 0 = dasar lembah. */ k: number; /** 0 di kaki dinding undakannya, 1 di kaki undakan di atasnya. */ f: number; tinggi: number }
/** bagian undakan yang jadi dinding berumput; sesudahnya pematang, lalu petak sawah. */
const DINDING = 0.2;
/** undakan di titik ini, tanpa jalan. */
export function petak(x: number, z: number): Petak { const h = Math.max(0, Math.min(SELATAN + UNDAK * 0.5, lereng(x, z)) / UNDAK), k = Math.floor(h), f = h - k; return { k, f: k ? f : 1, tinggi: k ? (k - 1 + halus(0, DINDING, f)) * UNDAK : 0 }; }
/** pematang melintang membagi tiap undakan jadi beberapa petak: jarak ke pematang terdekat dan nomor petaknya. */
function bagi(x: number, z: number, k: number) { const L = 7.2 + (k % 3) * 1.1, u = (x + 0.7 * Math.sin(z * 0.6 + k * 1.3) + z * 0.18 + k * 3.1) / L, n = Math.floor(u), f = u - n; return { n, d: Math.min(f, 1 - f) * L }; }
export type Padi = "semai" | "hijau" | "kuning";
/** isi petak berurutan menyerong bukit, jadi petak yang bersebelahan serasi dan tidak belang. */
const URUT: Padi[] = ["hijau", "semai", "hijau", "kuning", "hijau", "semai", "kuning"];
/** sawah di titik ini: isinya dan jarak ke pematang; kosong kalau bukan sawah. */
export function sawah(x: number, z: number): { jenis: Padi; tepi: number; muka: number } | undefined {
  if (x < -34 || z < -1.4 || z > 17 || !dalam(TANAH_S, x, z)) return;
  const p = petak(x, z); if (p.k < 1 || p.k > 7) return;
  const b = bagi(x, z, p.k), tepi = Math.min((p.f - DINDING - 0.09) * 2.4, (0.975 - p.f) * 2.4, b.d - 0.2, jarakGaris(BIBIR_S, x, z) - 1.3, diTurunan(x, z).d - LEBAR - 0.62, Math.hypot(x - RATA.x, z - RATA.z) - RATA.r - 1.1);
  if (tepi < -0.05) return; return { jenis: URUT[(((b.n + p.k * 2) % 7) + 7) % 7], tepi, muka: p.k * UNDAK - 0.05 };
}

/* ---------- tinggi ---------- */
/** tinggi punggung bukit di bibir jurang selatan: lereng polos tanpa undakan. */
export function punggung(x: number, z: number) { const h = Math.max(0, Math.min(SELATAN, lereng(x, z) - 0.35)); return h + (SELATAN - h) * (1 - halus(RATA.r, RATA.r + 1.2, Math.hypot(x - RATA.x, z - RATA.z))); }
/** tanah yang digambar (tanpa jembatan). */
export function dasar(x: number, z: number) {
  const a = tepiAir(x, z), kaki = 0.16 * Math.sin(x * 0.7 + 1) * Math.cos(z * 0.55) + 0.1, bawah = kaki * halus(0.3, 1.6, a) - 1.55 * (1 - halus(-1.2, 0.55, a));
  // dataran utara; di luar bibirnya tanah langsung turun di balik muka tebing
  const jU = jarakGaris(BIBIR_U, x, z);
  if (dalam(TANAH_U, x, z)) { const t = TAMAN; return UTARA + 0.1 * halus(1, 3, jU) * Math.sin(x * 0.6) * Math.cos(z * 0.5) + 0.42 * halus(0.8, 2.4, jU) * Math.exp(-(((x - t.x - 1) / 3.8) ** 2) - ((z - t.z) / 2.6) ** 2) + 2.4 * halus(-19.5, -27, z + 0.12 * x); }
  if (jU < 0.6 && z < 3) return Math.max(bawah, bawah + (UTARA - bawah) * (1 - halus(0.02, 0.5, jU)));
  // lereng selatan
  const jS = jarakGaris(BIBIR_S, x, z), T = diTurunan(x, z);
  if (dalam(TANAH_S, x, z)) {
    const p = petak(x, z); let h = p.tinggi;
    if (p.k) { const s = sawah(x, z); h += s ? 0.07 - 0.26 * halus(0, 0.26, s.tepi) : 0.07 * halus(0.1, DINDING, p.f) * (1 - halus(DINDING + 0.08, DINDING + 0.2, p.f)); } else h = bawah * 0.84;
    const rata = 1 - halus(RATA.r, RATA.r + 1.1, Math.hypot(x - RATA.x, z - RATA.z)); h += (SELATAN - h) * rata;
    if (!p.k && !rata) h = Math.min(h, 0.2) + (bawah < 0 ? bawah : 0);
    const pg = punggung(x, z); if (pg > 0.05) h += (pg - h) * halus(1.3, 0.5, jS);
    const j = 1 - halus(LEBAR + 0.12, LEBAR + 0.72, T.d); return h + (T.y - h) * j;
  }
  // sisi yang menghadap sungai: makin ke hilir makin landai karena lerengnya sendiri sudah rendah
  if (jS < 1.7) { const atas = punggung(x, z); if (atas > 0.05) return Math.max(bawah, bawah + (atas - bawah) * (1 - halus(0.02, 0.5 + 1.1 * halus(1.3, 0.4, atas), jS))); }
  return bawah;
}
/** pijakan. */
export const tinggi = (x: number, z: number) => (diJembatan(x, z) ? lantai(letakJembatan(z)) : diTitian(x, z) ? lantaiTitian(x) : dasar(x, z));

/** yang tidak boleh dilewati walaupun tanahnya rata: sawah, pematang, dan bibir tebing. */
export function tertutup(x: number, z: number) {
  if (diJembatan(x, z)) return false; if (diTitian(x, z)) return Math.abs(z - TITIAN.z) > TITIAN.lebar / 2 - 0.27; if (diTimur(x, z) < 0.95 && tepiAir(x, z) > 0.2) return false; if (z < -8 && dasar(x, z) > 3) return jarakGaris(BIBIR_U, x, z) < 0.55 && Math.abs(x) > 0.85;
  if (Math.hypot(x - RATA.x, z - RATA.z) < RATA.r) return jarakGaris(BIBIR_S, x, z) < 0.45 && Math.abs(x) > 0.85;
  return dasar(x, z) > 0.24 && diTurunan(x, z).d > LEBAR + 0.02;
}

/* ---------- lukisan tanah ---------- */
export function dekatJalan(x: number, z: number) { return Math.min(jarakGaris(JALAN_HILIR, x, z) - 0.82, diTurunan(x, z).d - LEBAR + 0.1, jarakGaris(JALAN_U, x, z) - 0.72, jarakGaris(JALAN_AIR, x, z) - 0.5, TIMUR.aktif ? diTimur(x, z) - 0.72 : 9); }
export function pasir(x: number, z: number) {
  const g = 0.12 * Math.sin(x * 1.9 + z * 1.2), lapang = Math.min(Math.hypot((x + 1.8) / 3.4, (z - 15.9) / 1.9), Math.hypot(x / 1.8, (z + 1.3) / 1.5), Math.hypot(x / 1.7, (z + 11.9) / 1.4));
  return Math.max(1 - halus(-0.2, 0.3, dekatJalan(x, z) + g), 1 - halus(0.72, 1.12, lapang + g));
}
/** petak ilalang di kedua ujung jembatan timur, tempat monster liar bersembunyi. */
export const SEMAK: { x: number; z: number; r: number; s: number }[] = [{ x: 4.0, z: 17.1, r: 2.5, s: 1.3 }, { x: 4.4, z: 11.5, r: 1.6, s: 1.3 }, { x: 14.9, z: 11.0, r: 2.5, s: 1.8 }, { x: 15.5, z: 17.1, r: 2.4, s: 1.5 }];
export const zonaDi = (): Zona => "lembah";
export function rimbun(x: number, z: number) {
  if (z < 8 || x < 1 || tepiAir(x, z) < 0.5 || dekatJalan(x, z) < 0.2 || diTimur(x, z) < 0.95 || (x > TITIAN.x0 - 1 && x < TITIAN.x1 + 1 && Math.abs(z - TITIAN.z) < 1.15) || sawah(x, z) || dasar(x, z) > 0.42) return 0;
  let m = 0; const g = 0.09 * Math.sin(x * 2.7 + z) + 0.07 * Math.sin(z * 3.1 - x * 1.6); for (const q of SEMAK) m = Math.max(m, 1 - Math.hypot((x - q.x) / q.r, (z - q.z) / q.s) + g); return Math.max(0, m);
}
export const gelapDepan = (x: number, z: number) => 1 - 0.24 * halus(17, 27, (x + z) * 0.7071);
export function alas(x: number, z: number): Alas { return diJembatan(x, z) || diTitian(x, z) ? "kayu" : pasir(x, z) > 0.5 ? "tanah" : "rumput"; }
/** 1 di tengah taman bunga, 0 di luarnya; tepinya bergelombang. */
export const taman = (x: number, z: number) => 1 - halus(0.7, 1.08, Math.hypot((x - TAMAN.x) / TAMAN.a, (z - TAMAN.z) / TAMAN.b) + 0.1 * Math.sin(x * 1.1 + z * 0.8));
export const bibirU = BIBIR_U, bibirS = BIBIR_S;
export const diUtara = (x: number, z: number) => dalam(TANAH_U, x, z), diSelatan = (x: number, z: number) => dalam(TANAH_S, x, z);

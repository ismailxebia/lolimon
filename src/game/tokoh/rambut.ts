/** Gaya rambut untuk samping dan belakang kepala. Konsep hanya memperlihatkan depan, sisanya diteruskan dari sana. */
import type { CatRambut } from "./templat";

/**
 * rambut pendek berantakan. Atas polos, tengah memakai gumpalan dan kilau dari gambar konsep sendiri (kolom `corak`)
 * yang diteruskan bolak-balik, bawah helai turun ke tengkuk dengan garis gelap makin rapat ke ujung.
 */
export const rambutPendek = ({ corak: [a, b], ubun = 5, helai = 12, tengkuk = 19 }: { corak: [number, number]; ubun?: number; helai?: number; tengkuk?: number }): CatRambut => (r, x, konsep) => {
  if (r <= ubun) return r > ubun - 2 && Math.floor(x + 45) % 11 === r - 1 ? "k" : "h";
  if (r < helai) { const p = b - a + 1, q = Math.abs(Math.floor(x + 45.5)) % (2 * p), h = konsep(r, a + (q < p ? q : 2 * p - 1 - q)); return "hkj".includes(h) ? h : "k"; }
  const q = x + 60 - (r - helai) * 0.2 * Math.sign(x || 1), n = Math.floor(q / 4.4), f = q - n * 4.4, ujung = tengkuk + (n % 2), ke = r - helai - (n % 3) * 2;
  if (f < 1 && (r + n * 2) % 7 !== 0) return "k";
  if (r > ujung && (f < 2 || f > 3.4)) return "k";
  return f >= 2 && f < 3 && ke >= 0 && ke < 2 ? "k" : "h";
};

/**
 * rambut bergumpal: tiap gumpal selebar `lebar` piksel dengan ujung runcing dan bayangan di bawahnya, kilau berupa pita putus-putus.
 * Huruf: h dasar, j kilau, `teduh` bayangan. Cocok untuk rambut terang; siluet acaknya ditambah lewat `helaian` (aksesoris.ts).
 */
export const rambutGumpal = ({ teduh, kilau = 8, lebar = 5, bawah = 21 }: { teduh: string; kilau?: number; lebar?: number; bawah?: number }): CatRambut => (r, x) => {
  const lapis = r < 10 ? 0 : r < 15 ? 1 : 2, q = x + 60 + lapis * lebar * 0.5, n = Math.floor(q / lebar), f = q - n * lebar, t = Math.abs(f - lebar / 2) / (lebar / 2); // t: 0 tengah gumpal, 1 celah
  if (r > bawah) return "k";
  if (lapis === 0) return r >= kilau - 1 && r <= kilau + 1 && r === kilau + ((n % 3) - 1) && t < 0.75 ? "j" : r < kilau - 1 && t > 0.8 && (n + r) % 3 === 0 ? teduh : r === 9 && t > 0.7 ? teduh : "h";
  const ujung = (lapis === 1 ? 15 : bawah) - (n % 2), sisa = ujung - r; // makin dekat ujung, gumpal makin sempit
  if (lapis === 1 && r === 11 && t < 0.4) return "j";
  return t > 0.35 + sisa * 0.17 ? teduh : "h";
};

/** rambut cepak dengan samping makin tipis ke bawah. `pudar` = baris mulai menipis, `habis` = baris kulit. */
export const rambutCepak = ({ tipis, pudar = 13, habis = 18 }: { tipis: string; pudar?: number; habis?: number }): CatRambut => (r, x) =>
  r >= habis ? (r > 20 ? "r" : "S") : r < pudar ? "h" : (Math.floor(x + 60) + r) % 2 && r > pudar ? tipis : r >= habis - 2 ? tipis : "h";

/**
 * rambut panjang bergelombang: helai selebar `lebar` piksel yang meliuk turun, celahnya makin gelap ke bawah, kilau di tiga tempat.
 * Huruf: h dasar, j kilau, `teduh` sisi helai, `gelap` celah. `ujung` = baris terakhir; tiap helai berhenti di baris yang sedikit berbeda.
 */
export const rambutGelombang = ({ teduh, gelap, ujung, lebar = 5, kilau = 9 }: { teduh: string; gelap: string; ujung: number; lebar?: number; kilau?: number }): CatRambut => (r, x) => {
  const liuk = r < 7 ? 0 : 1.1 * Math.sin((r - 7) * 0.42 + (x > 0 ? 0 : 1.1)), q = x + 60 + liuk, n = Math.floor(q / lebar), f = q - n * lebar, akhir = ujung - ((n * 2) % 3);
  if (r > akhir || (r === akhir && (f < 1 || f >= lebar - 1))) return "_";
  if (r === akhir) return "k";
  if (r < 6) return (n + r) % 4 === 0 && f < 1 ? teduh : "h";
  const puncak = [kilau, kilau + 10, kilau + 18].some((b) => Math.abs(r - b - (n % 2)) < 1.5);
  if (f < 1) return r < 9 ? teduh : gelap;
  if (f < 2) return r > 20 && (r + n) % 4 < 2 ? gelap : teduh;
  return puncak && f >= 2 && f < 4 ? "j" : r > ujung - 5 && f >= lebar - 1 ? teduh : "h";
};

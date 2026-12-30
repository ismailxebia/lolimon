/** Isi Padang Watu Tegak: padang rumput, batu tegak, punden berundak dari balok andesit bersegi, arca leluhur, kubur batu, tiga batu geser, Watu Peta, dan gerobak yang mogok. */
import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { hemat, HP } from "../mutu";
import { rng } from "../textures";
import { alam, tembus } from "./angin";
import { bahan, Bak } from "./bangun";
import { bahanLereng } from "./bambuBangun";
import { texKayu } from "./cat";
import { ARAH as SERONG, DEPAN, type Bulat, type Halangan } from "./denah";
import * as T from "./denahWatu";
import { ilalang, tajuk } from "./hutanBangun";
import { catHutan, texIlalang } from "./hutanCat";
import { texJerami, texTali } from "./lembahCat";
import type { Lod } from "./lod";
import { kisiHemat, petakkan, tanpaPantul } from "./ringan";
import { bahanBatu, bongkah, Kartu, kartuMaterial, kebun, RONA, type Rgb } from "./tanaman";
import { kain, texPeta, texWatu } from "./watuCat";

const V = THREE.Vector3, W = (x: number) => x + T.HX;
type Jeda = () => Promise<void>;
type V3 = [number, number, number];
const M = (p: V3, r: V3 = [0, 0, 0], s: V3 | number = 1) => new THREE.Matrix4().compose(new V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === "number" ? new V(s, s, s) : new V(...s));

/* ---------- pahatan ---------- */
/** Batu tegak: tiang dari beberapa bidang belahan yang tidak sejajar, melebar di kaki, pucuknya terpotong miring. Kakinya lebih gelap karena lembap. */
export function tegak(benih: number, h: number, w: number, d: number, lancip = 0.35) {
  const rd = rng(benih), seg = 14, naik = 12, bid = Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * 6.283 + rd() * 0.6; return { c: Math.cos(a), s: Math.sin(a), d: 0.8 + rd() * 0.24, m: (rd() - 0.5) * 0.26 }; }), pa = rd() * 6.28, pm = 0.14 + rd() * 0.2;
  const g0 = new THREE.CylinderGeometry(1, 1, 1, seg, naik); g0.deleteAttribute("uv"); g0.deleteAttribute("normal"); const g1 = mergeVertices(g0, 1e-3), p1 = g1.attributes.position, c1 = new Float32Array(p1.count * 3), q = new V();
  for (let i = 0; i < p1.count; i++) {
    q.fromBufferAttribute(p1, i); const t = q.y + 0.5, R0 = Math.hypot(q.x, q.z), a = Math.atan2(q.z, q.x), ca = Math.cos(a), sa = Math.sin(a); let r = 0; for (const b of bid) { const k = ca * b.c + sa * b.s; if (k > 0.05) r += Math.exp(-9 * ((b.d + b.m * (t - 0.4)) / k)); } r = -Math.log(r) / 9;
    const kecil = 1 + 0.16 * (1 - t) ** 4 - lancip * Math.max(0, t - 0.25) ** 1.5 - 0.3 * Math.max(0, t - 0.88) * 4 * lancip, kasar = 1 + 0.045 * Math.sin(t * 9 + a * 2 + benih) + 0.03 * Math.sin(t * 21 - a * 3), X = ca * r * R0 * kecil * kasar, Z = sa * r * R0 * kecil * kasar;
    const y = t * h - Math.max(0, t - 0.7) / 0.3 * h * pm * 0.5 * (1 + Math.cos(a - pa) * Math.min(1, R0)) * 0.8; p1.setXYZ(i, X * w * 0.5, y, Z * d * 0.5);
    const k = 0.82 + 0.4 * Math.min(1, t * 2.4) + (R0 < 0.01 ? 0.1 : 0); c1.set([k, k, k * 0.98], i * 3);
  }
  g1.computeVertexNormals(); g1.setAttribute("color", new THREE.BufferAttribute(c1, 3)); const g = g1.toNonIndexed(), p = g.attributes.position, uv = new THREE.BufferAttribute(new Float32Array(p.count * 2), 2); g.setAttribute("uv", uv);
  const n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i)); uv.setXY(i, (nx > nz && nx > ny ? p.getZ(i) : p.getX(i)) / 4 + benih * 0.13, (ny > nx && ny > nz ? p.getZ(i) : p.getY(i)) / 4 + benih * 0.29); }
  return g;
}
/** gambar batunya sama besar di semua benda: petak gambar dihitung dari ukuran bendanya. */
const bubut = (P: [number, number][], n = 14) => new THREE.LatheGeometry(P.map(([a, b]) => new THREE.Vector2(a, b)), n);
/** Arca leluhur: badan jongkok yang bulat, kepala besar bermata bundar, tangan terlipat di perut. Tingginya sekitar 1,75. */
function arca(bk: Bak, m: THREE.Matrix4, tint = 1) {
  const di = (g: THREE.BufferGeometry, p: V3, r: V3 = [0, 0, 0], s: V3 | number = 1, k = 1, u: [number, number] = [0.6, 0.4]) => bk.bentuk(g, m.clone().multiply(M(p, r, s)), tint * k, u), bola = new THREE.SphereGeometry(1, 14, 10), cincin = (R: number, r: number) => new THREE.TorusGeometry(R, r, 6, 14);
  di(bubut([[0.001, 0], [0.5, 0], [0.56, 0.14], [0.53, 0.42], [0.45, 0.72], [0.3, 0.92], [0.22, 1.0], [0.001, 1.0]]), [0, 0, 0], [0, 0, 0], [1, 1, 0.86], 0.96);
  di(bola, [0, 1.28, 0.03], [0.06, 0, 0], [0.4, 0.42, 0.37], 1.08); di(cincin(0.375, 0.05), [0, 1.46, 0.02], [Math.PI / 2 - 0.08, 0, 0], [1, 0.92, 1], 1.16); di(bola, [0, 1.62, 0], [0, 0, 0], [0.24, 0.16, 0.22], 1);
  for (const s of [-1, 1]) {
    di(cincin(0.088, 0.03), [s * 0.15, 1.33, 0.352], [0, s * 0.32, 0], 1, 1.3); di(bola, [s * 0.15, 1.33, 0.35], [0, 0, 0], [0.055, 0.055, 0.035], 0.95); di(bola, [s * 0.39, 1.24, 0.0], [0, 0, 0], [0.06, 0.15, 0.09], 1.05);
    const T0 = [[0.42, 0.8, 0.06], [0.56, 0.56, 0.2], [0.4, 0.42, 0.42], [0.1, 0.44, 0.5]].map(([a, b, c]) => new V(a * s, b, c)); di(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(T0), 12, 0.085, 7), [0, 0, 0], [0, 0, 0], 1, 1.16, [1, 0.5]);
    di(bola, [s * 0.34, 0.14, 0.34], [0, 0, 0], [0.21, 0.19, 0.27], 1.08);
  }
  di(new THREE.CylinderGeometry(0.03, 0.062, 0.18, 6), [0, 1.24, 0.385], [-0.1, 0, 0], 1, 1.2); di(cincin(0.07, 0.022), [0, 1.08, 0.335], [0.25, 0, 0], [1.25, 0.6, 1], 1.15); di(cincin(0.27, 0.04), [0, 0.93, 0.02], [Math.PI / 2, 0, 0], [1, 0.9, 1], 1.2);
}

/* ---------- letak ---------- */
/** batu tegak: [x, z, tinggi, lebar, condong x, condong z]. Yang tinggi di utara jalan; yang di selatan pendek supaya pemain tidak tertutup. */
export const TEGAK: [number, number, number, number, number, number][] = [
  // barisan di jalan masuk
  [-16.9, 1.5, 3.1, 0.95, 0.03, 0.05], [-14.1, 1.6, 2.2, 0.8, -0.05, -0.08], [-9.7, 2.7, 3.7, 1.05, 0.02, 0.04], [-7.3, 3.8, 2.4, 0.85, 0.05, -0.07], [-15.7, 5.9, 1.05, 0.7, 0.1, 0.06], [-12.0, 6.9, 0.8, 0.62, -0.08, 0.1], [-8.6, 8.1, 1.1, 0.74, 0.06, -0.12], [-4.4, 8.6, 0.72, 0.6, 0.12, 0.05],
  // lingkaran di sekeliling pelataran
  [-6.3, 1.0, 1.9, 0.8, 0.04, 0.06], [-6.2, -1.9, 2.5, 0.92, -0.03, 0.09], [-4.6, -4.0, 3.1, 0.98, 0.02, -0.05], [-2.1, -4.9, 3.6, 1.1, 0.04, 0.03], [0.7, -5.1, 4.2, 1.2, -0.02, -0.03], [5.9, -5.0, 3.9, 1.12, 0.03, 0.04], [8.6, -5.0, 3.0, 0.95, -0.04, -0.06], [10.7, -2.6, 2.2, 0.86, 0.06, -0.05], [10.6, 0.6, 1.5, 0.76, -0.05, -0.1],
  [9.3, 3.0, 0.95, 0.68, 0.1, 0.07], [3.8, 4.95, 0.7, 0.62, 0.08, -0.05], [1.1, 5.2, 0.92, 0.66, -0.06, 0.09], [-1.4, 5.0, 0.72, 0.6, 0.05, 0.1],
  // puncak punden
  [1.0, -12.9, 0.95, 0.5, 0.05, 0.04], [6.2, -12.9, 0.95, 0.5, 0.04, -0.04], [1.2, -15.9, 1.9, 0.66, -0.02, 0.05], [6.0, -16.0, 2.3, 0.72, 0.03, -0.05], [2.3, -16.6, 1.5, 0.6, 0.02, 0.03],
  // yang menyendiri di padang
  [12.2, 6.9, 1.0, 0.7, 0.12, 0.1], [16.4, 0.2, 2.6, 0.9, 0.03, -0.08], [-18.2, -4.4, 2.8, 0.95, -0.05, 0.05], [15.2, -8.4, 3.3, 1.0, 0.04, 0.02], [-9.4, -13.4, 3.0, 0.95, 0.02, -0.04], [12.0, -14.6, 3.4, 1.05, -0.03, 0.05], [-14.4, -14.4, 3.5, 1.05, 0.05, 0.04], [18.6, 6.4, 0.9, 0.7, 0.1, -0.1],
];
/** benda lain yang padat: kubur batu, watu kenong, dan arca. */
const DOLMEN = { x: -14.9, z: -6.3 }, SARKOFAGUS = [[-16.0, -3.5, 0.5], [-11.6, -7.4, -0.25]] as const, KENONG = [[-8.7, -7.3], [-7.5, -7.6], [-6.3, -7.7], [-5.1, -7.8], [-8.2, -8.4], [-6.9, -8.7]] as const;
export const GEROBAK = { x: 16.2, z: 2.9, putar: 0.22 };

/* ---------- tanah ---------- */
async function tanah(grup: THREE.Group, rintang: Halangan, pohon: { x: number; z: number; r: number }[], jeda: Jeda) {
  const cat = await catHutan(rintang, pohon, jeda, T), w = T.X1 - T.X0, d = T.Z1 - T.Z0, n = hemat(4, 5), luar = 24, nx = w * n + luar * 2, nz = d * n + luar * 2;
  const g = new THREE.PlaneGeometry(1, 1, nx, nz), { position: p, uv } = g.attributes, jarak = (i: number, L: number) => (i < 0 ? i * 1.7 : i > L * n ? L + (i - L * n) * 1.7 : i / n), lipat = (s: number, k = 3) => k - Math.abs((s % (2 * k)) - k), catDi = (s: number, L: number, k = 3) => (s < 0 ? lipat(-s) : s > L ? L - lipat(s - L, k) : s) / L;
  for (let j = 0; j <= nz; j++) { if (j % 30 === 0) await jeda(); const v = jarak(j - luar, d), z = T.Z0 + v; for (let i = 0; i <= nx; i++) { const u = jarak(i - luar, w), x = T.X0 + u, a = j * (nx + 1) + i; p.setXYZ(a, W(x), T.dasar(x, z), z); uv.setXY(a, catDi(u, w), 1 - catDi(v, d)); } }
  g.computeVertexNormals(); kisiHemat(g, nx + 1, nz + 1, hemat(0.04, 0.024)); const mat = bahanLereng(cat.map, cat.normal); mat.color.set("#fff3d2"); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true;
  grup.add(tanpaPantul(petakkan(m, hemat(10, 16)), () => false)); await jeda();
}

/* ---------- punden ---------- */
/** dindingnya balok andesit bersegi enam yang ditumpuk melintang, seperti di Gunung Padang; anak tangganya balok yang sama. */
function punden(bk: Bak) {
  const rd = rng(771), R = (a: number, b: number) => a + rd() * (b - a), P = T.PUNDEN, prisma = (x: number, y: number, z: number, L: number, r: number, ry: number, k: number) => bk.bentuk(new THREE.CylinderGeometry(r, r * R(0.94, 1.04), L, 6).rotateY(R(-0.07, 0.07)).toNonIndexed(), M([0, 0, 0], [0, ry, Math.PI / 2]).setPosition(W(x), y, z), k, [r * 1.6, L / 4]);
  let bawah = 0.05; for (const [w, a, b, h] of T.UNDAK) {
    const t = h - bawah, baris = Math.round(t / 0.27);
    for (let j = 0; j < baris; j++) { const y = bawah + (j + 0.5) * (t / baris), k = 0.86 + 0.24 * (j / Math.max(1, baris - 1)), m = 0.14 + 0.045 * (baris - j);
      for (let x = -w - 0.1; x < w; ) { const L = R(0.8, 1.7), c = x + L / 2; if (Math.abs(c) > P.tangga.w + L / 2 - 0.12) prisma(P.x + c, y, a + m + R(-0.03, 0.04), L * 0.98, 0.185, R(-0.03, 0.03), k * R(0.88, 1.14)); x += L; }
      if (j === baris - 1) for (let x = -w - 0.05; x < w; ) { const L = R(0.7, 1.4), c = x + L / 2; if (Math.abs(c) > P.tangga.w + L / 2 - 0.12) prisma(P.x + c, h - 0.1, a - 0.12, L * 0.98, 0.17, R(-0.04, 0.04), R(1.0, 1.2)); x += L; }
      for (const s of [-1, 1]) for (let z = a; z > b + 2; ) { const L = R(0.8, 1.7); prisma(P.x + s * (w + m), y, z - L / 2, L * 0.98, 0.185, Math.PI / 2 + R(-0.03, 0.03), k * R(0.86, 1.1)); if (j === baris - 1) prisma(P.x + s * (w - 0.12), h - 0.1, z - L / 2, L * 0.96, 0.17, Math.PI / 2 + R(-0.04, 0.04), R(0.98, 1.15)); z -= L; } }
    bawah = h;
  }
  const n = 12, { z0, z1, w } = P.tangga; for (let i = 0; i < n; i++) { const z = z0 + ((z1 - z0) * (i + 0.5)) / n, y = T.DATAR + ((P.puncak - T.DATAR) * (i + 0.5)) / n; for (const s of [-1, 0, 1]) prisma(P.x + s * w * 0.66, y - 0.1, z + R(-0.02, 0.02), w * 0.66, 0.2, R(-0.04, 0.04), R(1.02, 1.24)); }
  // pipi tangga
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const t = (i + 0.5) / 5, z = z0 + (z1 - z0) * t; prisma(P.x + s * (w + 0.12), T.DATAR + (P.puncak - T.DATAR) * t + 0.12, z, 0.9, 0.17, Math.PI / 2, R(0.95, 1.12)); }
}

/* ---------- reruntuhan ---------- */
/** sisa yang sudah lama roboh: batu tegak yang patah, kaki tembok dari balok andesit, umpak, dan pecahan yang berserakan. Semuanya terbenam sebagian dan rendah, jadi pemain tidak tertutup. */
function reruntuhan(bk: Bak, rintang: Halangan) {
  const rd = rng(3317), R = (a: number, b: number) => a + rd() * (b - a), Y = T.dasar, P = Math.PI;
  /** balok andesit bersegi enam rebah searah `ry`. */
  const prisma = (x: number, y: number, z: number, L: number, r: number, ry: number, k: number, rz = 0) => bk.bentuk(new THREE.CylinderGeometry(r * R(0.88, 1), r, L, 6).rotateY(R(-0.3, 0.3)).toNonIndexed(), new THREE.Matrix4().makeTranslation(W(x), y, z).multiply(M([0, 0, 0], [0, ry, 0])).multiply(M([0, 0, 0], [0, 0, P / 2 + rz])), k, [r * 1.6, L / 4]);
  // batu tegak yang tumbang dan patah: pangkalnya masih menancap miring, sisanya rebah
  for (const [x, z, ry, h, w, n] of [[-9.0, -1.9, 0.55, 3.3, 0.95, 1], [-1.6, 9.4, -0.2, 2.7, 0.84, 2], [12.2, -7.3, 0.9, 3.5, 1.0, 3], [-17.0, 7.9, 0.35, 2.4, 0.8, 4]] as const) {
    const cx = Math.cos(ry), cz = -Math.sin(ry), rebah = (geser: number, p: number, l: number, belok: number, k: number) => { const a = x + cx * geser, b = z + cz * geser; bk.tambah(tegak(1200 + n * 31 + k, p, l, l * 0.72, k ? 0.42 : 0.05).applyMatrix4(new THREE.Matrix4().makeTranslation(W(a), Y(a, b) + l * 0.2, b).multiply(M([0, 0, 0], [0, ry + belok, 0])).multiply(M([0, 0, 0], [R(-0.3, 0.3), 0, -P / 2 + R(-0.03, 0.05)])))); for (let q = 0.2; q < p; q += 0.42) rintang.tambahBulat(W(a + Math.cos(ry + belok) * q), b - Math.sin(ry + belok) * q, l * 0.42); };
    bk.tambah(tegak(1190 + n * 17, h * 0.3 + 0.3, w * 1.05, w * 0.8, 0.02).applyMatrix4(M([W(x - cx * 0.7), Y(x, z) - 0.32, z - cz * 0.7], [0.14, ry, 0.2]))); rintang.tambahBulat(W(x - cx * 0.7), z - cz * 0.7, w * 0.46); rebah(0, h * 0.42, w, 0, 0); rebah(h * 0.42 + 0.22, h * 0.36, w * 0.86, R(-0.32, 0.32), 1);
  }
  // kaki tembok: satu sampai tiga lapis, makin ke ujung makin habis
  const tembok = (x0: number, z0: number, x1: number, z1: number, lapis: number) => {
    const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(z0 - z1, x1 - x0); for (let j = 0; j < lapis; j++) for (let s = j * 0.35 + R(0, 0.2); s < L - j * 0.7; ) { const l = R(0.6, 1.15), c = s + l / 2, x = x0 + ((x1 - x0) * c) / L, z = z0 + ((z1 - z0) * c) / L; if (rd() > 0.12 + j * 0.2) prisma(x + R(-0.04, 0.04), Y(x, z) + 0.06 + j * 0.27, z + R(-0.05, 0.05), l * 0.96, 0.18, ry + R(-0.09, 0.09), R(0.84, 1.08) + j * 0.06, R(-0.05, 0.05)); s += l; }
    for (let s = 0.2; s < L; s += 0.4) rintang.tambahBulat(W(x0 + ((x1 - x0) * s) / L), z0 + ((z1 - z0) * s) / L, 0.24);
  };
  // bekas bangunan kecil di selatan pelataran, dan sisa pagar batu di timur punden serta di jalan masuk
  tembok(2.2, 8.75, 5.4, 8.6, 2); tembok(2.15, 8.9, 2.3, 11.2, 2); tembok(5.6, 8.9, 5.75, 10.0, 1); tembok(13.4, -5.4, 15.4, -6.5, 3); tembok(15.5, -6.4, 16.3, -5.2, 2); tembok(-13.0, 7.2, -10.6, 8.1, 2);
  for (const [x, z] of [[3.3, 9.7], [4.6, 9.75], [3.35, 10.9], [4.75, 11.0]]) { const k = R(0.9, 1.1); bk.bentuk(new THREE.CylinderGeometry(0.2, 0.31, 0.3, 4).rotateY(P / 4).toNonIndexed(), M([W(x), Y(x, z) + R(0.02, 0.1), z], [R(-0.12, 0.12), R(-0.2, 0.2), R(-0.12, 0.12)]), k, [1.2, 0.3]); rintang.tambahBulat(W(x), z, 0.26); }
  // serakan di sekitarnya; tidak pernah di jalan, di garis geser, atau di dekat Watu Peta
  for (const [cx, cz, r, n] of [[-3.6, -7.9, 1.5, 6], [10.9, -9.4, 1.3, 7], [-8.4, -0.4, 1.7, 6], [-4.7, -1.4, 1.2, 5], [0.3, -3.2, 1.3, 4], [9.6, 0.6, 1.4, 6], [6.6, 1.2, 0.9, 3], [3.8, 9.6, 2.4, 9], [-0.6, 9.9, 1.7, 5], [13.6, -6.6, 2.0, 8], [-11.6, 8.6, 1.8, 7], [-16.6, 6.9, 1.4, 5], [-13.6, -2.8, 1.4, 5], [16.0, 6.4, 1.6, 5]] as const) for (let i = 0, k = 0; i < 40 && k < n; i++) {
    const a = rd() * 6.283, q = Math.sqrt(rd()) * r, x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q, s = 0.13 + rd() ** 1.6 * 0.3; if (T.diJalan(x, z).d < s + 0.22 || T.diAlur(x, z) < 1.25 + s || Math.hypot(x - T.PETA_BATU.x, z - T.PETA_BATU.z) < 1.9 + s || (Math.abs(x - T.PUNDEN.x) < 7.0 + s && z < -8.3 + s) || rintang.bulat.some((b) => Math.hypot(b.x - W(x), b.z - z) < b.r + s * 0.7)) continue;
    k++; if (i % 3) prisma(x, Y(x, z) + s * 0.25, z, s * R(2.0, 3.6), s * 0.62, rd() * 6.283, R(0.82, 1.14), R(-0.3, 0.3)); else bk.tambah(tegak(1500 + i * 5 + k, s * 1.9, s * 2.2, s * 1.7, 0.2).applyMatrix4(M([W(x), Y(x, z) - s * 0.35, z], [R(-0.5, 0.5), rd() * 6, R(-0.5, 0.5)]))); if (s > 0.2) rintang.tambahBulat(W(x), z, s * 0.9);
  }
}

/* ---------- semuanya ---------- */
export async function bangunWatu(rintang: Halangan, lod: Lod, jeda: Jeda) {
  const grup = new THREE.Group(), rumput = new THREE.Group(), pohon: { x: number; z: number; r: number }[] = [], tw = texWatu(), bk = Bak.dari(tw), rd = rng(4203), R = (a: number, b: number) => a + rd() * (b - a);
  // berdiri: batu tegak, arca, kubur batu
  TEGAK.forEach(([x, z, h, w, rx, rz], i) => { bk.tambah(tegak(300 + i * 7, h + 0.25, w, w * R(0.55, 0.8), i % 3 ? 0.32 : 0.12).applyMatrix4(M([W(x), T.dasar(x, z) - 0.25, z], [rx, i * 1.9, rz]))); rintang.tambahBulat(W(x), z, w * 0.42); }); await jeda();
  punden(bk); await jeda();
  const A = (x: number, z: number, r: V3, s: number, turun = 0, k = 1) => { arca(bk, M([W(x), T.dasar(x, z) - turun, z], r, s), k); rintang.tambahBulat(W(x), z, 0.52 * s); };
  A(T.PUNDEN.x + 0.1, -15.5, [0, 0.12, 0], 1.12); A(-10.0, 0.4, [0.05, 0.5, 0.12], 0.78, 0.06, 0.95); A(7.7, 8.2, [-0.18, 0.7, -0.2], 0.72, 0.5, 0.95);
  // lempeng alas arca puncak
  for (const [x, z, w, d, k] of [[3.7, -15.45, 1.9, 1.6, 1.05], [3.6, -14.3, 1.1, 0.5, 1.15]] as const) bk.bentuk(new THREE.CylinderGeometry(0.5, 0.54, 0.22, 7), M([W(x), T.PUNDEN.puncak + 0.03, z], [0, 0.4, 0], [w, 1, d]), k, [2, 0.1]);
  { // dolmen: meja batu di atas empat kaki
    const { x, z } = DOLMEN, y = T.dasar(x, z); for (const [a, b] of [[-0.95, -0.5], [0.95, -0.45], [-0.85, 0.5], [0.9, 0.52]]) bk.tambah(tegak(80 + a * 3 + b, 1.0, 0.55, 0.5, 0.05).applyMatrix4(M([W(x + a), y - 0.15, z + b], [0, a * 3, 0])));
    bk.bentuk(new THREE.CylinderGeometry(1, 1.06, 0.36, 9).toNonIndexed(), M([W(x), y + 0.98, z], [0.05, 0.3, -0.04], [1.62, 1, 1.05]), 1.16, [2.6, 0.1]); rintang.tambahKotak(W(x), z, 3.0, 1.9); }
  for (const [x, z, ry] of SARKOFAGUS) { // sarkofagus: palung dan tutupnya, bertonjolan di kedua ujung
    const y = T.dasar(x, z), m = M([W(x), y, z], [0, ry, 0]), di = (g: THREE.BufferGeometry, p: V3, r: V3, s: V3, k: number) => bk.bentuk(g, m.clone().multiply(M(p, r, s)), k, [1.2, 0.6]);
    di(new THREE.CylinderGeometry(0.5, 0.5, 2.1, 9), [0, 0.32, 0], [0, 0, Math.PI / 2], [1, 1, 1.05], 0.95); di(new THREE.CylinderGeometry(0.5, 0.5, 2.2, 9), [0.06, 0.72, 0.04], [0, 0.07, Math.PI / 2], [0.8, 1, 1.12], 1.12);
    for (const s of [-1, 1]) for (const h of [0.34, 0.8]) di(new THREE.CylinderGeometry(0.13, 0.15, 0.24, 8), [s * 1.2, h, 0], [0, 0, Math.PI / 2], [1, 1, 1], 1.1); for (const s of [-0.7, 0, 0.7]) rintang.tambahBulat(W(x + Math.cos(ry) * s), z - Math.sin(ry) * s, 0.52); }
  // watu kenong: tiang pendek bertonjolan di puncaknya
  KENONG.forEach(([x, z], i) => { const h = 0.62 + 0.2 * Math.sin(i * 2.3); bk.bentuk(bubut([[0.001, 0], [0.36, 0], [0.37, h * 0.5], [0.33, h], [0.17, h + 0.03], [0.17, h + 0.13], [0.1, h + 0.2], [0.001, h + 0.21]], 12), M([W(x), T.dasar(x, z) - 0.06, z], [R(-0.05, 0.05), i, R(-0.06, 0.06)]), R(0.95, 1.15), [1, 0.4]); rintang.tambahBulat(W(x), z, 0.38); });
  reruntuhan(bk, rintang); await jeda();
  const badan = bk.jala(tembus(alam(bahan(tw), 0.3, true), true)); grup.add(petakkan(badan, 12)); await jeda();

  /* ---- tiga batu geser: bersih karena sering dipegang, dengan gelang pahatan ---- */
  const bersih = tembus(alam(bahan(tw), 0.1, true), true), geser = T.GESER.map((_, i) => { const b = Bak.dari(tw), h = T.TINGGI_GESER; b.tambah(tegak(910 + i * 13, h, 0.78, 0.62, 0.22)); for (const y of [0.62, 0.78]) b.bentuk(new THREE.TorusGeometry(0.37, 0.035, 5, 16).rotateX(Math.PI / 2), M([0, y, 0], [0, 0, 0], [1.02, 1, 0.84]), 1.35, [1, 0.1]); b.bentuk(new THREE.CylinderGeometry(0.46, 0.5, 0.16, 10), M([0, 0.07, 0], [0, 0, 0], [1, 1, 0.86]), 1.1, [1.6, 0.05]); const o = b.jala(bersih); o.frustumCulled = false; grup.add(o); return o; });
  /* ---- Watu Peta ---- */
  const L = texPeta(), Q = T.PETA_BATU, matPeta = new THREE.MeshStandardMaterial({ map: L.map, emissiveMap: L.nyala, emissive: "#ffffff", emissiveIntensity: 0, roughness: 0.9 }), muka = new THREE.Mesh(new THREE.CircleGeometry(Q.r * 0.98, 28).rotateX(-Math.PI / 2), matPeta), alasPeta = new THREE.Mesh(new THREE.CylinderGeometry(Q.r, Q.r * 1.05, 0.2, 14), bersih); alasPeta.geometry.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(alasPeta.geometry.attributes.position.count * 3).fill(1.05), 3));
  const peta = new THREE.Group(); peta.add(muka, alasPeta); muka.position.y = 0.104; muka.rotation.y = 0.785; muka.receiveShadow = alasPeta.receiveShadow = alasPeta.castShadow = true; peta.position.set(W(Q.x), T.DATAR + 0.0, Q.z); grup.add(peta);

  /* ---- gerobak yang mogok di jalan timur ---- */
  const gerobak = new THREE.Group(), sekatGerobak: Bulat[] = [], sekat = (x: number, z: number, r: number) => sekatGerobak.push(rintang.tambahBulat(x, z, r)); grup.add(gerobak);
  { const ky = Bak.dari(texKayu()), jr = Bak.dari(texJerami()), { x, z, putar } = GEROBAK, y = T.dasar(x, z), m = M([W(x), y, z], [0, putar, 0]), miring = M([0, 0.62, 0], [-0.13, 0, 0.02]), di = (b: Bak, g: THREE.BufferGeometry, q: THREE.Matrix4, k: number, u: [number, number]) => b.bentuk(g, m.clone().multiply(q), k, u), papan = (p: V3, s: V3, k = 1) => di(ky, new THREE.BoxGeometry(...s), miring.clone().multiply(M(p)), k, [Math.max(s[0], s[2]) / 2, 0.3]);
    papan([0, 0, 0], [2.5, 0.1, 1.3]); for (const s of [-1, 1]) { papan([0, 0.24, s * 0.62], [2.5, 0.36, 0.08], 1.1); for (const e of [-1.1, 0, 1.1]) papan([e, 0.72, s * 0.6], [0.08, 1.3, 0.08], 0.9); papan([1.85, -0.02, s * 0.36], [1.4, 0.09, 0.09], 0.95); } papan([-1.24, 0.24, 0], [0.08, 0.36, 1.26], 1.05); papan([2.5, 0.02, 0], [0.12, 0.12, 1.1], 0.9);
    // atap lengkung dari ilalang
    { const g = new THREE.CylinderGeometry(0.86, 0.86, 2.7, 12, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).toNonIndexed(); g.computeVertexNormals(); di(jr, g, miring.clone().multiply(M([0, 1.1, 0], [0, 0, 0], [1, 0.72, 0.94])), 1.1, [2.4, 1.6]); }
    // roda: satu masih terpasang, satu lepas dan bersandar
    const roda = (q: THREE.Matrix4) => { di(ky, new THREE.TorusGeometry(0.6, 0.07, 6, 18), q, 0.95, [4, 0.4]); di(ky, new THREE.CylinderGeometry(0.13, 0.13, 0.24, 9).rotateX(Math.PI / 2), q, 1.1, [1, 0.3]); for (let i = 0; i < 4; i++) di(ky, new THREE.BoxGeometry(1.2, 0.07, 0.06), q.clone().multiply(M([0, 0, 0], [0, 0, (i * Math.PI) / 4])), 1.05, [0.6, 0.1]); };
    roda(M([0, 0.62, -0.84])); roda(M([-1.55, 0.6, 0.62], [-0.28, 0.75, 0.3])); di(ky, new THREE.CylinderGeometry(0.2, 0.24, 0.5, 9), M([0.1, 0.24, 0.84]), 0.9, [1, 0.3]);
    gerobak.add(ky.jala(tembus(bahan(texKayu()), true)), jr.jala(tembus(bahan(texJerami(), { side: THREE.DoubleSide }), true)));
    const isi = new THREE.Group(), karung = kain("#d8c08c"), bulat = new THREE.SphereGeometry(1, 9, 7); for (const [a, b, c, s] of [[-0.7, 0.32, 0.1, 0.36], [-0.05, 0.3, -0.15, 0.33], [0.62, 0.3, 0.12, 0.35]] as const) { const o = new THREE.Mesh(bulat, karung); o.applyMatrix4(miring.clone().multiply(M([a, b, c], [0, a * 2, 0], [s, s * 0.85, s * 0.8]))); isi.add(o); }
    // kelapa dan keranjang yang sudah diturunkan
    for (const [a, c, r] of [[-1.1, 1.62, 0.17], [-0.78, 1.72, 0.15], [-0.95, 1.4, 0.16]] as const) { const o = new THREE.Mesh(bulat, kain("#8aa04a")); o.position.set(a, r * 0.85, c); o.scale.setScalar(r); isi.add(o); } const ker = new THREE.Mesh(bubut([[0, 0], [0.24, 0], [0.32, 0.3], [0.34, 0.32], [0.3, 0.3], [0.2, 0.06], [0, 0.06]], 12), kain("#c79a52")); ker.position.set(-0.3, 0, 1.55); isi.add(ker); isi.traverse((o) => { o.castShadow = o.receiveShadow = true; }); isi.applyMatrix4(m); gerobak.add(isi);
    for (const s of [-1.1, -0.35, 0.4, 1.15, 1.9, 2.5]) sekat(W(x + Math.cos(putar) * s), z - Math.sin(putar) * s, 0.84); sekat(W(x - 0.7), z + 1.6, 0.5); }
  await jeda();

  /* ---- tumbuhan ---- */
  const K = kebun(rintang, 2207, (z, x) => T.gelapDepan(x - T.HX, z)), rona = [RONA.hijau, RONA.muda, RONA.zaitun, RONA.kuning, RONA.teduh], kr = K.R;
  // dua trembesi tua yang menaungi padang, dan beberapa pohon kecil di punggung bukit
  for (const [x, z, h, r, w, n] of [[17.6, -8.0, 7.6, 4.2, RONA.zaitun, 190], [-18.8, -8.2, 7.0, 3.6, RONA.muda, 170], [-6.4, -15.6, 5.6, 2.3, RONA.kuning, 100], [13.2, -17.6, 6.0, 2.4, RONA.hijau, 100], [-13.0, -18.6, 6.2, 2.4, RONA.zaitun, 100], [20.6, -13.6, 6.6, 2.6, RONA.jingga, 100], [-21.4, 0.4, 5.4, 2.2, RONA.hijau, 90], [21.6, -1.2, 5.0, 2.0, RONA.kuning, 90]] as const) { pohon.push({ x, z, r }); K.pohon(W(x), z, h, r, w, hemat(Math.round(n * 0.75), n)); }
  for (let i = 0; i < 44; i++) { const b = Math.floor(i / 15), x = -52 + (i % 15) * 7.4 + b * 2.4 + kr(-2, 2), z = -29 - b * 6 + kr(-2, 2); tajuk(K, W(x), z, kr(6, 9.5) + b, rona[(i * 3) % 5]); if (i % 12 === 0) await jeda(); }
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const z = -24 + i * 3.4; if (z > 0) continue; tajuk(K, W(s * (31 + (i % 3) * 5) + kr(-1, 1)), z, kr(6, 8.5), rona[(i + 2) % 5]); }
  const kosong = (x: number, z: number, r: number) => T.dekatJalan(x, z) > r && !rintang.bulat.some((b) => Math.hypot(b.x - W(x), b.z - z) < b.r + r * 0.8) && !rintang.kotak.some((b) => W(x) > b.x0 - r && W(x) < b.x1 + r && z > b.z0 - r && z < b.z1 + r) && !(Math.abs(x - T.PUNDEN.x) < 7.2 && z < -8 && z > -19.5);
  for (let i = 0, n = 0; i < 2600 && n < hemat(40, 54); i++) { const x = kr(-26, 26), z = kr(-26, 26), r = kr(0.3, 0.72); if (!kosong(x, z, r + 0.3) || T.rimbun(x, z) > 0.1) continue; n++; K.semak(W(x), z, r, rona[n % 5], n % 13 === 0 ? "putih" : n % 3 ? "runcing" : "daun", false); }
  await jeda();
  // rumput padang: tinggi dan keemasan jauh dari jalan, pendek dan hijau di dekatnya
  const emas = (x: number, z: number): Rgb => { const k = 0.5 + 0.5 * Math.sin(x * 0.31 + Math.sin(z * 0.27) * 1.7) * Math.cos(z * 0.24 + 0.5), g = K.R(0.8, 1.02); return [g * (0.86 + 0.2 * k), g * (0.92 + 0.02 * k), g * (0.74 - 0.06 * k)]; };
  for (let i = 0, n = 0; i < 40000 && n < hemat(4300, 6600); i++) { if (i % 1600 === 0) await jeda(); const x = kr(-29, 29), z = kr(-26, 24), d = T.dekatJalan(x, z); if (d < -0.1 && (T.pasir(x, z) > 0.42 || i % 2) || !kosong(x, z, d < 0 ? -9 : 0.03) && d > 0 || d < 0 && Math.hypot(x - T.PETA_BATU.x, z - T.PETA_BATU.z) < 1.3 || T.curam(x, z) > 1) continue; n++; const jauh = Math.min(1, Math.max(0, d / 2.4)); K.helai(W(x), z, kr(0.24, 0.42) + jauh * kr(0.1, 0.32), n % 4, emas(x, z)); }
  // bunga liar: beberapa rumpun saja
  for (const [cx, cz, j] of [[-13.4, 0.2, 6], [-5.2, 9.6, 6], [8.6, 6.9, 11], [12.6, -6.4, 6], [-16.8, -8.0, 11], [0.4, -8.0, 6], [15.0, 8.4, 6]] as const) for (let i = 0; i < hemat(9, 13); i++) { const a = K.rd() * 6.28, r = Math.sqrt(K.rd()) * 0.85, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r * 0.8; if (kosong(x, z, 0.05)) K.helai(W(x), z, kr(0.42, 0.62), j, [1, 1, 0.94]); }
  // rumput di kaki tiap batu
  for (const b of rintang.bulat) for (let i = 0; i < 5; i++) { const a = K.rd() * 6.28, x = b.x - T.HX + Math.cos(a) * (b.r + 0.06), z = b.z + Math.sin(a) * (b.r + 0.06); if (T.diJalan(x, z).d > 0 && !(Math.abs(x - T.PUNDEN.x) < 3.4 && z < -11)) K.helai(b.x + Math.cos(a) * (b.r + 0.06), z, kr(0.26, 0.44), i % 4, emas(x, z)); }
  await jeda();
  /* ---- ilalang ---- */
  const tinggiK = new Kartu(), cek = rng(655); for (const [a, b, r, s] of T.SEMAK) for (let i = 0; i < r * s * hemat(26, 40); i++) { const x = a + (cek() * 2 - 1) * r * 1.15, z = b + (cek() * 2 - 1) * s * 1.15; if (kosong(x, z, 0.1)) ilalang(tinggiK, cek, x, z, T); }
  tinggiK.warnai([1.1, 0.98, 0.84]); rumput.add(tinggiK.jala(kartuMaterial(texIlalang(), 4, 1, true), true, true, lod));
  /* ---- batu kecil ---- */
  const o = new THREE.Object3D(), kecil: { m: THREE.Matrix4; c: THREE.Color }[] = []; for (let i = 0; i < 900 && kecil.length < 96; i++) { const x = R(-22, 22), z = R(-17, 15), s = 0.08 + rd() ** 3 * 0.5; if (!kosong(x, z, s * 0.6 + 0.08)) continue; o.position.set(W(x), T.dasar(x, z) + s * 0.1, z); o.rotation.set(R(-0.2, 0.2), rd() * 6.3, R(-0.2, 0.2)); o.scale.set(s * R(1.3, 1.7), s * R(1.0, 1.4), s * R(1.2, 1.5)); o.updateMatrix(); const c = R(0.95, 1.3); kecil.push({ m: o.matrix.clone(), c: new THREE.Color(c, c, c) }); if (s > 0.36) rintang.tambahBulat(W(x), z, s * 0.6); }
  grup.add(lod.sebar([2, 1, 0].map((q) => bongkah(77, 0.7, q)), bahanBatu(), kecil));
  /* ---- janur dan kain di gerbang masuk: tali ijuk di antara dua batu, penanda tanah yang dihormati ---- */
  { const a = new V(W(-9.7), T.dasar(-9.7, 2.7) + 2.7, 2.95), b = new V(W(-7.3), T.dasar(-7.3, 3.8) + 1.9, 4.0), c = new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, 0.5).add(new V(0, -0.6, 0)), b), tali = new THREE.Mesh(new THREE.TubeGeometry(c, 14, 0.035, 6), new THREE.MeshLambertMaterial({ map: texTali() })); tali.castShadow = true; grup.add(tali);
    for (let i = 1; i < 12; i++) { const p = c.getPoint(i / 12); for (let q = 0; q < 2; q++) { const h = 0.3 - q * 0.03, x = new V(Math.cos(SERONG) * h * 0.7, 0, -Math.sin(SERONG) * h * 0.7), y = new V(0, h, 0); K.daun.tambah(p.clone().setY(p.y - 0.14 - q * 0.2), x, y, new V(DEPAN.x, 0.4, DEPAN.z).normalize(), [1.5, 1.3, 0.62], [q % 2, 0], 1.4); } } }
  const hidup = new THREE.Group(); K.selesai(hidup, rumput, lod);
  if (HP) for (const q of [...hidup.children]) { if (!(q instanceof THREE.Mesh) || !q.geometry.hasAttribute("aAkar")) continue; hidup.remove(q); hidup.add(petakkan(q, 12)); }
  rumput.traverse((q) => q.layers.set(1)); grup.add(hidup, rumput); await jeda();
  // pedatinya nanti pergi, jadi bayangan kakinya tidak ikut dicat ke tanah
  const jari = sekatGerobak.map((b) => b.r); for (const b of sekatGerobak) b.r = -9;
  await tanah(grup, rintang, pohon, jeda);
  sekatGerobak.forEach((b, i) => (b.r = jari[i]));
  /** pucuk batu tegak terdekat dari titik ini, untuk adegan yang melompat dari batu ke batu. */
  const pucuk = (x: number, z: number) => { let m = 1e9, o = TEGAK[0]; for (const q of TEGAK) { const d = Math.hypot(q[0] - x, q[1] - z); if (d < m) { m = d; o = q; } } return new V(W(o[0]), T.dasar(o[0], o[1]) + o[2] * 0.95, o[1]); };
  return { grup, geser, pucuk, gerobak: { grup: gerobak, sekat: sekatGerobak.map((b) => ({ b, r: b.r })) }, peta: { grup: peta, mat: matPeta } };
}
export type IsiWatu = Awaited<ReturnType<typeof bangunWatu>>;

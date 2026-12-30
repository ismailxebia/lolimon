/** LAPAK Pasar Telaga: rangka bambu, atap kain dan rumbia, dagangan, perahu, dermaga, dan bale-bale. Per bahan satu jala untuk seluruh pasar; warnanya satu keluarga (nila, hijau pupus, krem, bata, merah tua kalem). */
import * as THREE from "three";
import { fbm, h2, hx, paint, pick, rng } from "../textures";
import { alam, tembus } from "./angin";
import { bahan, Bak } from "./bangun";
import { buluh } from "./bambuRumah";
import { texBambu, texGedek, texRumbia } from "./bambuCat";
import { texKayu } from "./cat";
import { AIR, type Halangan } from "./denah";
import * as T from "./denahTelaga";
import { bahanSerat, SERAT, skalaSerat } from "./serat";

const V = THREE.Vector3, W = (x: number) => x + T.HX;
export type V3 = [number, number, number];
export const M = (p: V3, r: V3 = [0, 0, 0], s: V3 | number = 1) => new THREE.Matrix4().compose(new V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === "number" ? new V(s, s, s) : new V(...s));
export const NADA = { nila: "#46698a", biru: "#7fa3b4", pupus: "#93b48e", lumut: "#5f8468", krem: "#f0e4c6", gading: "#e2d0a4", bata: "#c4805c", tua: "#9a5548", kunyit: "#dcae58", mawar: "#d3a094" } as const;

/** benda berwarna: kain, buah, gerabah, anyaman. */
/** jenis permukaan menurut bentuknya, kalau pemanggil tidak menyebut: tali dan gelang dari jerami, kerucut dari daun. */
const SERAT_BENTUK: Record<string, number> = { TorusGeometry: SERAT.jerami, TubeGeometry: SERAT.jerami, ConeGeometry: SERAT.daun };
export class Rona {
  geos: THREE.BufferGeometry[] = []; private c = new THREE.Color();
  /** `warna` boleh berupa fungsi dari nomor segitiga, untuk kain bergaris dan bintik buah. */
  bentuk(g: THREE.BufferGeometry, m: THREE.Matrix4, warna: string | ((i: number) => string), k = 1, serat = SERAT_BENTUK[g.type] ?? g.userData.serat ?? SERAT.kain) {
    g = g.index ? g.toNonIndexed() : g.clone(); g.applyMatrix4(m); const n = g.attributes.position.count, col = new Float32Array(n * 3), uv = g.attributes.uv ?? new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2); if (!g.attributes.uv) g.setAttribute("uv", uv);
    const ulang = skalaSerat(g.attributes.position, uv); g.setAttribute("aSerat", new THREE.BufferAttribute(new Float32Array(n).fill(serat), 1));
    for (let i = 0; i < n; i++) { if (i % 3 === 0) this.c.set(typeof warna === "string" ? warna : warna(i / 3)).multiplyScalar(k); col.set([this.c.r, this.c.g, this.c.b], i * 3); uv.setXY(i, uv.getX(i) * ulang[0], uv.getY(i) * ulang[1]); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); if (!g.attributes.normal) g.computeVertexNormals(); this.geos.push(g); return this;
  }
}
/** benda bundar hasil putaran; tanpa sebutan lain dianggap gerabah. */
export const putar = (P: [number, number][], n = 12, serat: number = SERAT.gerabah) => { const g = new THREE.LatheGeometry(P.map(([a, b]) => new THREE.Vector2(a, b)), n); g.userData.serat = serat; return g; };
/** lembar bebas: `f(u, v)` memberi letak; tiap petak dua segitiga. */
export function lembar(nu: number, nv: number, f: (u: number, v: number) => V3, uvf: (u: number, v: number) => [number, number] = (u, v) => [u, v]) {
  const p: number[] = [], t: number[] = [], id: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...f(i / nu, j / nv)); t.push(...uvf(i / nu, j / nv)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; id.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(t, 2)); g.setIndex(id); g.computeVertexNormals(); return g;
}

/* ---------- kumpulan bahan ---------- */
export class Laci {
  bambu = Bak.dari(texBambu(false)); kayu = Bak.dari(texKayu()); rumbia = Bak.dari(texRumbia()); gedek = Bak.dari(texGedek()); rona = new Rona();
  rd = rng(7719); R = (a: number, b: number) => a + this.rd() * (b - a);
  /** balok kayu di ruang `m`. */
  papan(m: THREE.Matrix4, p: V3, s: V3, k = 1, r: V3 = [0, 0, 0]) { this.kayu.bentuk(new THREE.BoxGeometry(...s), m.clone().multiply(M(p, r)), k * this.R(0.93, 1.07), [Math.max(s[0], s[2]) / 2, Math.max(0.2, Math.min(s[0], s[2]) / 1.4)]); }
  buluh(m: THREE.Matrix4, a: V3, b: V3, r = 0.05, k = 1) { const p = new V(...a).applyMatrix4(m), q = new V(...b).applyMatrix4(m); buluh(this.bambu, [p.x, p.y, p.z], [q.x, q.y, q.z], r, k * this.R(0.9, 1.1)); }
  isi(m: THREE.Matrix4, g: THREE.BufferGeometry, p: V3, warna: string | ((i: number) => string), s: V3 | number = 1, r: V3 = [0, 0, 0], k = 1, serat?: number) { this.rona.bentuk(g, m.clone().multiply(M(p, r, s)), warna, k, serat); }
}
/** buah: segitiganya sedikit, tapi normalnya bola penuh, jadi cahayanya membulat. */
const bola = (n: number) => { const g = new THREE.IcosahedronGeometry(1, n), p = g.attributes.position; for (let i = 0; i < p.count; i++) g.attributes.normal.setXYZ(i, p.getX(i), p.getY(i), p.getZ(i)); g.userData.serat = SERAT.buah; return g; };
const BULAT = bola(1), KECIL = bola(0);

/* ---------- atap ---------- */
/** tenda kain bergaris: melendut di antara tiangnya, tepi depannya berlidah-lidah. Muka depan di z = +d/2. */
function tenda(L: Laci, m: THREE.Matrix4, w: number, d: number, depan: number, belakang: number, a: string, b: string) {
  const W2 = w / 2 + 0.28, D0 = -d / 2 - 0.2, D1 = d / 2 + 0.42, n = Math.round(W2 * 2 / 0.32), y = (u: number, v: number) => belakang + (depan - belakang) * v - 0.17 * Math.sin(Math.PI * v) * (0.7 + 0.3 * Math.sin(u * 9)) - 0.09 * Math.sin(Math.PI * u) - 0.02 * Math.cos(u * n * Math.PI * 2);
  const f = (u: number, v: number): V3 => [-W2 + u * W2 * 2, y(u, v), D0 + v * (D1 - D0)], garis = (i: number) => (Math.floor((i >> 1) / 2) % n % 2 ? a : b);
  L.rona.bentuk(lembar(n * 2, 7, f), m, garis);
  // lidah kain di tepi depan dan samping
  for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n, um = (u0 + u1) / 2, P = [f(u0, 1), f(u1, 1), f(um, 1)], g = new THREE.BufferGeometry(), t = 0.27, q = (p: V3, y1: number, z: number): V3 => [p[0], p[1] - y1, p[2] + z];
    const p = [P[0], q(P[0], t * 0.62, 0.02), P[1], P[1], q(P[0], t * 0.62, 0.02), q(P[1], t * 0.62, 0.02), q(P[0], t * 0.62, 0.02), q(P[2], t, 0.03), q(P[1], t * 0.62, 0.02)]; g.setAttribute("position", new THREE.Float32BufferAttribute(p.flat(), 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(p.flatMap(([X, Y]) => [X * 2, Y * 2]), 2)); g.computeVertexNormals(); L.rona.bentuk(g, m, i % 2 ? a : b, 0.92); }
}
/** atap rumbia satu lereng, tebal di cucuran, dengan bubungan yang diikat bambu. */
function rumbia(L: Laci, m: THREE.Matrix4, w: number, d: number, depan: number, belakang: number) {
  const W2 = w / 2 + 0.3, D0 = -d / 2 - 0.28, D1 = d / 2 + 0.46, f = (t: number) => (u: number, v: number): V3 => [-W2 + u * W2 * 2, belakang + (depan - belakang) * v + 0.05 * Math.sin(u * 13) * v - t * (0.6 + 0.4 * v) + 0.1 * Math.sin(Math.PI * v), D0 + v * (D1 - D0) + (t ? -0.03 : 0)];
  const uv = (u: number, v: number): [number, number] => [(u * W2 * 2) / 3, 1 - (v * (D1 - D0)) / 2]; for (const t of [0, 0.15]) L.rumbia.bentuk(lembar(10, 5, f(t), uv), m, t ? 0.55 : 1.12);
  L.rumbia.bentuk(lembar(14, 1, (u, v) => { const [x, y, z] = f(0)(u, 1); return [x, y - v * (0.2 + 0.07 * Math.sin(u * 41)), z + 0.02]; }, (u, v) => [(u * W2 * 2) / 3, 0.3 - v * 0.24]), m, 0.92);
  L.buluh(m, [-W2, belakang + 0.06, D0 + 0.03], [W2, belakang + 0.06, D0 + 0.03], 0.07); L.buluh(m, [-W2, (depan + belakang) / 2 + 0.13, (D0 + D1) / 2], [W2, (depan + belakang) / 2 + 0.13, (D0 + D1) / 2], 0.035);
}
/** limasan kecil dari rumbia untuk bale-bale. */
function limas(L: Laci, m: THREE.Matrix4, w: number, d: number, y: number, h: number) {
  for (const s of [-1, 1]) for (const muka of [true, false]) { const lebar = muka ? w : d, jauh = muka ? d : w, ujung = muka ? 0.3 : 0.04;
    const f = (u: number, v: number): V3 => { const a = (u * 2 - 1) * (lebar / 2) * (1 - v) + (u * 2 - 1) * ujung * v, b = s * (jauh / 2) * (1 - v) + (muka ? 0 : s * 0.3 * v), Y = y + h * (0.5 * v + 0.5 * v * v) + 0.12 * (1 - v) * Math.abs(u * 2 - 1) ** 3; return muka ? [a * s, Y, b] : [b, Y, -a * s]; };
    L.rumbia.bentuk(lembar(8, 6, f, (u, v) => [(u * lebar) / 3, (v * Math.hypot(jauh / 2, h)) / 2]), m, muka ? 1.12 : 0.94);
    L.rumbia.bentuk(lembar(12, 1, (u, v) => { const p = f(u, 0); return [p[0], p[1] - v * (0.17 + 0.06 * Math.sin(u * 37)), p[2]]; }, (u, v) => [(u * lebar) / 3, 0.3 - v * 0.2]), m, 0.86); }
  L.buluh(m, [-0.34, y + h + 0.03, 0], [0.34, y + h + 0.03, 0], 0.06);
}
/** payung kain besar bertangkai bambu. */
export function payung(L: Laci, m: THREE.Matrix4, r: number, h: number, a: string, b: string) {
  const n = 12; L.buluh(m, [0, -0.2, 0], [0, h + 0.18, 0], 0.045); const g = lembar(n * 2, 3, (u, v) => { const s = u * Math.PI * 2, q = r * v * (1 - 0.045 * v * (1 - Math.cos(s * n))); return [Math.cos(s) * q, h - 0.42 * r * v ** 1.5 * 0.9, -Math.sin(s) * q]; });
  L.rona.bentuk(g, m, (i) => (((i >> 1) % (n * 2)) >> 1) % 2 ? a : b);
  for (let i = 0; i < 6; i++) { const s = (i / 6) * 6.283; L.buluh(m, [0, h - 0.46, 0], [Math.cos(s) * r * 0.62, h - 0.42 * r * 0.44 - 0.02, Math.sin(s) * r * 0.62], 0.014); }
}

/* ---------- dagangan ---------- */
/** nampan miring penuh buah: barisnya rapat, puncaknya menggunung sedikit. */
function nampan(L: Laci, m: THREE.Matrix4, p: V3, w: number, d: number, r: number, warna: string[], gepeng = 0.92) {
  const q = m.clone().multiply(M(p, [0.3, 0, 0])); L.papan(q, [0, 0, 0], [w, 0.05, d], 0.95); for (const s of [-1, 1]) { L.papan(q, [0, 0.06, (s * d) / 2], [w, 0.15, 0.04], 1.05); L.papan(q, [(s * w) / 2, 0.06, 0], [0.04, 0.15, d], 1.02); }
  const nx = Math.floor((w - 0.06) / (r * 1.9)), nz = Math.floor((d - 0.06) / (r * 1.8)); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = (i - (nx - 1) / 2) * r * 1.92 + (j % 2 ? r * 0.4 : 0), z = (j - (nz - 1) / 2) * r * 1.82, t = Math.cos((x / w) * 2.6) * Math.cos((z / d) * 2.6); L.isi(q, r > 0.075 ? BULAT : KECIL, [x + L.R(-0.01, 0.01), 0.05 + r * 0.7 + t * 0.07, z], warna[Math.floor(L.rd() * warna.length)], [r, r * gepeng, r], [L.R(0, 3), L.R(0, 3), 0], L.R(0.9, 1.1)); }
}
const KENDI: [number, number][][] = [
  [[0.001, 0], [0.2, 0], [0.34, 0.16], [0.36, 0.3], [0.26, 0.46], [0.15, 0.52], [0.15, 0.6], [0.2, 0.64], [0.13, 0.62]],
  [[0.001, 0], [0.24, 0], [0.3, 0.1], [0.31, 0.24], [0.27, 0.3], [0.3, 0.33], [0.25, 0.32]],
  [[0.001, 0], [0.15, 0], [0.24, 0.2], [0.21, 0.42], [0.09, 0.56], [0.075, 0.74], [0.12, 0.78], [0.07, 0.76]],
  [[0.001, 0], [0.12, 0], [0.22, 0.12], [0.26, 0.24], [0.24, 0.25], [0.12, 0.08], [0.001, 0.07]],
];
const BATA = ["#b9714c", "#a95f42", "#c78a62", "#94533f", "#b88468"];
function kendi(L: Laci, m: THREE.Matrix4, p: V3, i: number, s = 1, warna = BATA[Math.floor(L.rd() * BATA.length)]) { const P = KENDI[i % KENDI.length], n = 14; L.isi(m, putar(P, n), p, (t) => (Math.floor(t / 2) % (P.length - 1) === 3 ? NADA.krem : warna), s, [0, L.R(0, 6), 0]); }
/** bakul anyaman; `isi` = warna isinya. */
export function bakul(L: Laci, m: THREE.Matrix4, p: V3, r: number, h: number, isi?: string[], warna = "#c79a5c") {
  L.isi(m, putar([[0.001, 0.01], [r * 0.74, 0], [r * 0.9, h * 0.5], [r, h], [r * 1.07, h + 0.02], [r * 0.94, h], [r * 0.7, h * 0.4], [0.001, h * 0.34]], 14, SERAT.anyam), p, (i) => (i >> 1) % 7 === 3 ? "#a87a44" : warna, 1, [0, L.R(0, 6), 0]);
  if (isi) for (let i = 0; i < 11; i++) { const a = i * 2.4, q = Math.sqrt(i / 11) * r * 0.8; L.isi(m, KECIL, [p[0] + Math.cos(a) * q, p[1] + h * (0.98 - (q / r) * 0.16) + 0.02, p[2] + Math.sin(a) * q], isi[i % isi.length], r * 0.25, [i, i, 0], L.R(0.9, 1.1)); }
}
const IKAN = (() => { const b = new THREE.SphereGeometry(1, 8, 6).scale(0.19, 0.062, 0.04).toNonIndexed(), e = new THREE.ConeGeometry(0.075, 0.11, 4).rotateZ(-Math.PI / 2).scale(1, 1, 0.3).translate(-0.21, 0, 0).toNonIndexed(), p = [...(b.attributes.position.array as Float32Array), ...(e.attributes.position.array as Float32Array)], g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(p.filter((_, i) => i % 3 < 2).map((c) => c * 2), 2)); g.computeVertexNormals(); g.userData.serat = SERAT.ikan; return g; })();
const caping = (L: Laci, m: THREE.Matrix4, p: V3, r: V3, s = 1) => L.isi(m, putar([[0.4, 0], [0.24, 0.12], [0.08, 0.24], [0.001, 0.29]], 14, SERAT.jerami), p, "#dcb572", s, r);

/** satu lapak lengkap. Muka depan di z positif. */
function lapak(L: Laci, q: (typeof T.LAPAK)[number], rintang: Halangan) {
  const { w, d } = q, y = T.dasar(q.x, q.z), m = M([W(q.x), y, q.z], [0, q.putar, 0]), H = 2.42, B = 2.08, R = L.R, rumbiaAtap = q.jenis === "ikan" || q.jenis === "anyam" || q.jenis === "gerabah";
  for (const s of [-1, 1]) { L.buluh(m, [(s * w) / 2, -0.4, d / 2], [(s * w) / 2, H + 0.02, d / 2], 0.055); L.buluh(m, [(s * w) / 2, -0.4, -d / 2], [(s * w) / 2, B, -d / 2], 0.055); L.buluh(m, [(s * w) / 2, H - 0.06, d / 2 + 0.16], [(s * w) / 2, B - 0.04, -d / 2 - 0.14], 0.04); L.buluh(m, [(s * w) / 2, 1.5, d / 2], [(s * w) / 2 - s * 0.42, H - 0.08, d / 2], 0.028); }
  L.buluh(m, [-w / 2 - 0.18, H - 0.04, d / 2], [w / 2 + 0.18, H - 0.04, d / 2], 0.045); L.buluh(m, [-w / 2 - 0.18, B - 0.04, -d / 2], [w / 2 + 0.18, B - 0.04, -d / 2], 0.045);
  const kain: Record<string, [string, string]> = { sayur: [NADA.pupus, NADA.krem], kain: [NADA.nila, NADA.gading], jamu: [NADA.mawar, NADA.krem] }; if (rumbiaAtap) rumbia(L, m, w, d, H, B); else tenda(L, m, w, d, H, B, ...kain[q.jenis]);
  // meja: papan di atas kaki bambu, dengan tirai gedek di mukanya
  const meja = (h: number, dalam: number, z: number, lebar = w - 0.3) => { L.papan(m, [0, h, z], [lebar, 0.06, dalam], 1.1); for (const a of [-1, 1]) for (const b of [-1, 1]) L.buluh(m, [a * (lebar / 2 - 0.1), -0.3, z + b * (dalam / 2 - 0.08)], [a * (lebar / 2 - 0.1), h, z + b * (dalam / 2 - 0.08)], 0.04); L.gedek.bentuk(new THREE.PlaneGeometry(lebar - 0.16, h - 0.14), m.clone().multiply(M([0, h / 2 + 0.02, z + dalam / 2 - 0.05])), 0.92, [(lebar - 0.16) / 2, (h - 0.14) / 2]); };
  switch (q.jenis) {
    case "sayur": {
      meja(0.62, 0.95, 0.24); const n: [number, string[], number][] = [[-1.1, ["#e8963a", "#f0aa48", "#dc8430"], 0.085], [-0.37, ["#a9b84c", "#c8c25a", "#8fa844"], 0.095], [0.37, ["#c8503c", "#d8644a", "#b04434"], 0.07], [1.1, ["#7d5a86", "#8f6a94", "#6b4c78"], 0.08]]; for (const [x, c, r] of n) nampan(L, m, [x, 0.8, 0.26], 0.68, 0.86, r, c);
      // pisang setandan-setandan di bawah palang, labu dan kubis di lantai
      for (const x of [-1.2, -0.3, 0.75]) { const u = R(0, 6); L.isi(m, new THREE.CylinderGeometry(0.025, 0.02, 0.5, 5), [x, H - 0.34, d / 2 - 0.12], "#8a9a4a"); for (let j = 0; j < 14; j++) { const a = u + j * 1.26, t = Math.floor(j / 5); L.isi(m, KECIL, [x + Math.cos(a) * 0.09, H - 0.42 - t * 0.13, d / 2 - 0.12 + Math.sin(a) * 0.09], j % 4 ? "#e4c050" : "#b9b850", [0.035, 0.1, 0.035], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]); } }
      for (const [x, r] of [[-1.35, 0.2], [-0.95, 0.16], [1.3, 0.21], [0.92, 0.15]]) L.isi(m, BULAT, [x, r * 0.7, d / 2 + 0.22 + r * 0.2], x < 0 ? "#cf8a40" : "#9cb87a", [r, r * 0.76, r], [0, x * 3, 0]); bakul(L, m, [0, 0, d / 2 + 0.24], 0.24, 0.24, ["#d8c27a", "#c8ae60"]); break; }
    case "kain": {
      meja(0.6, 0.8, 0.18); const c = [NADA.nila, NADA.bata, NADA.pupus, NADA.gading, NADA.mawar, NADA.biru, NADA.kunyit, NADA.lumut]; for (let i = 0; i < 6; i++) { let h = 0.63; for (let j = 0, n = 3 + (i * 5) % 3; j < n; j++) { const t = R(0.055, 0.08); L.isi(m, new THREE.BoxGeometry(0.4, t, 0.52), [(i - 2.5) * 0.47, h + t / 2, 0.2], c[(i * 3 + j * 2) % 8], 1, [0, R(-0.08, 0.08), 0]); h += t + 0.004; } }
      // gulungan kain bersandar di belakang
      for (let i = 0; i < 7; i++) L.isi(m, new THREE.CylinderGeometry(0.085, 0.085, 1.2, 9), [(i - 3) * 0.4, 0.62, -d / 2 + 0.24], c[(i * 5 + 1) % 8], 1, [-0.16, 0, R(-0.05, 0.05)]); break; }
    case "jamu": {
      meja(0.64, 0.8, 0.2); for (let i = 0; i < 6; i++) kendi(L, m, [(i - 2.5) * 0.42, 0.67, 0.0 + (i % 2) * 0.12], i % 2 ? 2 : 1, 0.62, ["#7f9a86", "#c8b48c", "#a9674c"][i % 3]); for (let i = 0; i < 5; i++) { kendi(L, m, [(i - 2) * 0.36 - 0.1, 0.67, 0.46], 3, 0.5, "#d9c49a"); L.isi(m, KECIL, [(i - 2) * 0.36 - 0.1, 0.76, 0.46], ["#d9a03c", "#b8683c", "#8a9a50", "#e0c890", "#7a4a38"][i], [0.09, 0.045, 0.09]); }
      // rak dan ikatan daun kering menggantung terbalik
      L.papan(m, [0, 1.3, -d / 2 + 0.2], [w - 0.3, 0.05, 0.34], 1); for (let i = 0; i < 6; i++) kendi(L, m, [(i - 2.5) * 0.42, 1.33, -d / 2 + 0.2], (i * 3) % 4, 0.58); for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.38, c = ["#8fa468", "#b8a45a", "#7d9270", "#a88a6a"][i % 4]; L.isi(m, new THREE.ConeGeometry(0.1, 0.36, 7), [x, H - 0.3, d / 2 - 0.08], c, 1, [0, i, 0]); L.isi(m, new THREE.ConeGeometry(0.05, 0.16, 5), [x, H - 0.12, d / 2 - 0.08], "#b08a54", 1, [Math.PI, 0, 0]); } break; }
    case "gerabah": {
      meja(0.5, 0.7, 0.05); for (let i = 0; i < 7; i++) kendi(L, m, [(i - 3) * 0.42, 0.53, 0.05 + ((i * 3) % 2) * 0.12], (i * 3 + 1) % 4, R(0.66, 0.84)); L.papan(m, [0, 1.16, -d / 2 + 0.22], [w - 0.3, 0.05, 0.36], 1); for (let i = 0; i < 7; i++) kendi(L, m, [(i - 3) * 0.42, 1.19, -d / 2 + 0.22], (i * 5 + 2) % 4, 0.62);
      for (const [x, z, i, s] of [[-1.35, 1.12, 0, 1.15], [-0.75, 1.24, 1, 1.0], [-0.2, 1.1, 0, 0.8], [0.5, 1.2, 2, 1.0], [1.15, 1.1, 0, 1.3], [1.72, 1.36, 1, 0.8], [1.9, 0.6, 0, 1.1], [1.98, -0.1, 2, 1.0]] as const) kendi(L, m, [x, -0.02, z - 0.08], i, s); break; }
    case "ikan": {
      // para-para: ikan berjajar di atas bara, asapnya naik dari sini
      for (const x of [-0.95, 0.35]) for (const z of [-0.2, 0.55]) L.buluh(m, [x, -0.2, z], [x, 1.34, z], 0.04); for (const y0 of [0.86, 1.28]) { for (const z of [-0.2, 0.55]) L.buluh(m, [-1.1, y0, z], [0.5, y0, z], 0.028); for (let i = 0; i < 6; i++) { const x = -0.9 + i * 0.24; L.buluh(m, [x, y0 + 0.03, -0.28], [x, y0 + 0.03, 0.64], 0.014); for (const z of [-0.08, 0.18, 0.44]) L.isi(m, IKAN, [x, y0 - 0.12, z], ["#c08a4a", "#a87038", "#d0a05c"][(i + Math.round(z * 9)) % 3 | 0] ?? "#b87c40", 1, [Math.PI / 2, 0, Math.PI / 2 + R(-0.15, 0.15)]); } }
      L.isi(m, putar([[0.001, 0.02], [0.5, 0], [0.56, 0.2], [0.5, 0.22], [0.44, 0.1], [0.001, 0.12]], 14, SERAT.arang), [-0.3, 0, 0.18], "#8a5a48", [1.2, 1, 0.8]); for (let i = 0; i < 12; i++) L.isi(m, KECIL, [-0.3 + R(-0.4, 0.4), 0.13, 0.18 + R(-0.24, 0.24)], i % 3 ? "#4a3a38" : "#e8763a", 0.07, [i, i * 2, 0], 1, SERAT.arang);
      L.papan(m, [1.14, 0.66, 0.3], [0.86, 0.06, 0.8], 1.1); for (const a of [-1, 1]) for (const b of [-1, 1]) L.buluh(m, [1.14 + a * 0.36, -0.2, 0.3 + b * 0.32], [1.14 + a * 0.36, 0.66, 0.3 + b * 0.32], 0.035); for (let i = 0; i < 8; i++) L.isi(m, IKAN, [1.14 + (i % 2) * 0.36 - 0.18, 0.72, 0.02 + Math.floor(i / 2) * 0.18], i % 3 ? "#c08a4a" : "#d8b070", 1.05, [Math.PI / 2, 0, R(-0.15, 0.15)]);
      bakul(L, m, [1.5, 0, 1.05], 0.28, 0.26, ["#8fa8b0", "#b8c8cc"]); for (let i = 0; i < 7; i++) L.kayu.bentuk(new THREE.CylinderGeometry(0.07, 0.08, 0.7, 6), m.clone().multiply(M([-1.42 + (i % 3) * 0.02, 0.08 + Math.floor(i / 3) * 0.13, -0.3 + (i % 3) * 0.16 + Math.floor(i / 3) * 0.07], [0, 0, Math.PI / 2])), 0.85, [1, 0.4]); break; }
    case "anyam": {
      meja(0.52, 0.8, 0.1); for (let i = 0; i < 5; i++) bakul(L, m, [(i - 2) * 0.52, 0.55, 0.1], R(0.17, 0.23), R(0.16, 0.3), undefined, ["#d8b070", "#c79a5c", "#b98a5a"][i % 3]); for (let i = 0; i < 5; i++) caping(L, m, [(i - 2) * 0.55, H - 0.52 + (i % 2) * 0.08, d / 2 + 0.05], [0.95, 0, R(-0.1, 0.1)], 0.86);
      for (let i = 0; i < 4; i++) L.isi(m, new THREE.CylinderGeometry(0.1, 0.1, 1.3, 8), [-1.0 + i * 0.24, 0.62, -d / 2 + 0.2], i % 2 ? "#b9c08a" : "#d8bc84", 1, [-0.12, 0, R(-0.06, 0.06)], 1, SERAT.jerami); bakul(L, m, [-1.1, 0, 1.1], 0.3, 0.36, undefined); bakul(L, m, [-0.45, 0, 1.2], 0.25, 0.22, ["#e8d8b0"], "#b98a5a"); bakul(L, m, [1.15, 0, 1.12], 0.34, 0.3, ["#a9b84c", "#c8c25a"]); break; }
  }
  // badan lapak padat; tiang dan barang di lantai depannya ikut
  rintang.tambahKotak(W(q.x), q.z + 0.16, w + 0.16, d + (q.jenis === "gerabah" || q.jenis === "anyam" ? 0.9 : 0.62)); return m;
}

/* ---------- perahu ---------- */
/** jukung: lunasnya melengkung, haluan dan buritannya naik. Panjangnya searah x, dasarnya di y = 0 (garis air sekitar 0,2). */
function jukung(L: Laci, p: number, b: number, k: number) {
  const m = new THREE.Matrix4(), y = (u: number) => 0.44 + 0.42 * Math.abs(u * 2 - 1) ** 2.6, half = (u: number) => b * Math.max(0.02, Math.sin(Math.PI * (0.03 + 0.94 * u))) ** 0.62;
  const badan = (t: number) => (u: number, v: number): V3 => { const s = v * 2 - 1, e = Math.abs(s), dasar = 0.02 + 0.55 * Math.abs(u * 2 - 1) ** 3.4 + t; return [(u - 0.5) * p * (1 - t * 0.3), dasar + (y(u) - dasar) * e ** 2.4, Math.sign(s) * half(u) * (1 - t) * Math.sin(e * 1.5)]; };
  L.kayu.bentuk(lembar(16, 10, badan(0), (u, v) => [(u * p) / 2, v * 1.2]), m, k * 0.86); L.kayu.bentuk(lembar(16, 10, badan(0.07), (u, v) => [(u * p) / 2, v * 1.2]), m, k * 1.12);
  for (const s of [-1, 1]) L.kayu.bentuk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 11 }, (_, i) => new V((i / 10 - 0.5) * p, y(i / 10) + 0.01, s * half(i / 10)))), 18, 0.038, 5), m, k * 1.25, [4, 0.3]);
  L.papan(m, [0, 0.25, 0], [p * 0.66, 0.04, b * 1.34], k); for (const x of [-0.3, 0.3]) L.papan(m, [x * p, 0.42, 0], [0.24, 0.05, b * 1.5], k * 1.15);
}
export interface Perahu { g: THREE.Group; p: THREE.Vector3; ry: number; s: number }
function perahu(jenis: number, bh: Bahan) {
  const L = new Laci(), g = new THREE.Group(), m = new THREE.Matrix4(); L.rd = rng(300 + jenis * 17); jukung(L, [3.6, 3.2, 3.0, 2.8][jenis], [0.5, 0.46, 0.44, 0.42][jenis], [1, 0.86, 1.1, 0.94][jenis]);
  if (jenis === 0) { bakul(L, m, [-0.7, 0.27, 0], 0.32, 0.24, ["#e8963a", "#f0aa48"]); bakul(L, m, [0.02, 0.27, 0.04], 0.33, 0.24, ["#a9b84c", "#c8c25a"]); bakul(L, m, [0.7, 0.27, -0.02], 0.3, 0.24, ["#c8503c", "#d8644a"]); payung(L, M([1.12, 0.3, 0], [0.06, 0, -0.1]), 0.92, 1.72, NADA.lumut, NADA.krem); }
  if (jenis === 1) { for (let i = 0; i < 5; i++) kendi(L, m, [-0.8 + i * 0.4, 0.26, (i % 2) * 0.16 - 0.08], (i * 3) % 4, 0.72); L.isi(m, new THREE.CylinderGeometry(0.12, 0.12, 0.7, 8), [1.02, 0.42, 0], NADA.nila, 1, [Math.PI / 2, 0, 0]); }
  if (jenis === 2) for (const x of [-0.55, 0.15]) { bakul(L, m, [x, 0.27, 0], 0.3, 0.2); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = Math.sqrt(i / 9) * 0.24; L.isi(m, new THREE.ConeGeometry(0.075, 0.15, 6), [x + Math.cos(a) * r, 0.52, Math.sin(a) * r], i % 3 ? "#f0c4cc" : "#fdf0ea", 1, [Math.PI + Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3]); } }
  if (jenis === 3) { for (let i = 0; i < 3; i++) L.isi(m, new THREE.TorusGeometry(0.26 - i * 0.03, 0.05, 5, 14), [-0.3, 0.3 + i * 0.07, 0], "#b9a67a", 1, [Math.PI / 2, 0, 0]); bakul(L, m, [0.4, 0.27, 0], 0.24, 0.3); }
  L.buluh(m, [-1.2, 0.46, 0.2], [1.35, 0.5, -0.12], 0.028); g.add(...tutup(L, bh)); return g;
}

/* ---------- bahan bersama ---------- */
const PAPAN = ["#33241f", "#4f392f", "#6c5040", "#876752", "#a08066", "#b8987a"].map(hx);
/** papan dermaga: serat panjang searah papan, mata kayu, retak halus, dan paku di dekat ujungnya. 64 piksel per satuan. */
const texPapan = () => paint(128, 16, (x, y) => {
  const mata = [[34, 5], [97, 11]].reduce((m, [a, b]) => Math.min(m, Math.hypot((x - a) / 2.4, y - b)), 9), gelung = Math.max(0, 1 - mata / 4), s = fbm(x / 32, y / 2 + gelung * 2.4, 4, 41), halus = h2(x >> 3, y, 42), retak = Math.abs(fbm(x / 21.4, y / 4, 6, 43) - 0.5) < 0.012 && x % 64 > 20, paku = (x % 64 === 5 || x % 64 === 6) && (y === 4 || y === 11);
  return { c: pick(PAPAN, paku ? 0.02 : retak ? 0.08 : mata < 1.2 ? 0.14 : 0.52 + (s - 0.5) * 0.9 + (halus - 0.5) * 0.16 - gelung * 0.16), h: paku ? 1 : retak ? 0 : 0.5 + (s - 0.5) * 0.8 };
}, true, 1.2);
export function buatBahan() {
  const ganda = { side: THREE.DoubleSide } as const;
  return { bambu: tembus(bahan(texBambu(false))), kayu: tembus(alam(bahan(texKayu(), ganda), 0.16), true), rumbia: tembus(bahan(texRumbia(), ganda)), gedek: tembus(bahan(texGedek(), ganda), true), rona: tembus(bahanSerat()), dermaga: alam(bahan(texPapan()), 0.07) };
}
export type Bahan = ReturnType<typeof buatBahan>;
/** isi laci jadi jala, satu per bahan. */
export function tutup(L: Laci, b: Bahan) {
  const o: THREE.Mesh[] = []; for (const k of ["bambu", "kayu", "rumbia", "gedek"] as const) if (L[k].geos.length) o.push(L[k].jala(b[k])); if (L.rona.geos.length) { const t = new Bak(1, 1); t.geos = L.rona.geos; o.push(t.jala(b.rona)); } return o;
}

/* ---------- dermaga dan bale-bale ---------- */
function dermaga(L: Laci, bh: Bahan, rintang: Halangan) {
  const bk = new Bak(64, 8), R = L.R, y = T.LANTAI, I = new THREE.Matrix4(), [A, B] = T.DERMAGA;
  for (let z = A.z0; z < A.z1 - 0.02; z += 0.27) bk.balok([W((A.x0 + A.x1) / 2 + R(-0.03, 0.03)), y - 0.05, z + 0.13], [A.x1 - A.x0 + R(0, 0.12), 0.09, 0.245], R(0.94, 1.12), [0, R(-0.012, 0.012), 0]);
  for (let x = B.x0; x < B.x1 - 0.02; x += 0.27) bk.balok([W(x + 0.13), y - 0.05, (B.z0 + B.z1) / 2 + R(-0.03, 0.03)], [0.245, 0.09, B.z1 - B.z0 + R(0, 0.12)], R(0.92, 1.1), [0, R(-0.012, 0.012), 0], undefined, 1, true);
  // papan melintang: seratnya diputar mengikuti panjang papan, dan karena teksturnya memanjang ulangannya ikut ditukar
  for (const g of bk.geos.slice(-Math.ceil((B.x1 - B.x0 - 0.02) / 0.27))) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 8, uv.getY(i) * 8); }
  const tiang = (x: number, z: number, naik: number) => { L.kayu.bentuk(new THREE.CylinderGeometry(0.095, 0.115, naik + 2.4, 8), M([W(x), y + naik / 2 - 1.2, z], [R(-0.02, 0.02), R(0, 6), R(-0.02, 0.02)]), 0.8, [1, 1.4]); if (naik > 0.2) L.isi(I, new THREE.TorusGeometry(0.115, 0.03, 5, 10), [W(x), y + naik - 0.16, z], "#d8c08c", 1, [Math.PI / 2, 0, 0]); };
  for (const z of [3.2, 4.8, 6.4]) for (const s of [A.x0 - 0.02, A.x1 + 0.02]) tiang(s, z, 0.52); for (const x of [-5.4, -2.2, 0.1, 3.3]) for (const z of [B.z0, B.z1]) tiang(x, z, x === -2.2 && z === B.z0 ? 0.02 : 0.52);
  // tali di antara tiang, melendut
  const tali = (a: V3, b: V3, turun: number) => L.isi(I, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new V(...a), new V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - turun, (a[2] + b[2]) / 2), new V(...b)), 8, 0.02, 4), [0, 0, 0], "#c4aa74"); const h = y + 0.38;
  for (const s of [A.x0 - 0.02, A.x1 + 0.02]) { tali([W(s), h, 3.2], [W(s), h, 4.8], 0.26); tali([W(s), h, 4.8], [W(s), h, 6.4], 0.26); } tali([W(-5.4), h, 7.9], [W(-5.4), h, 10.7], 0.4);
  // bale-bale: lantai rendah, empat tiang, atap rumbia, tikar, bantal, dan perangkat minum
  { const m = M([W(T.BALE.x), y, T.BALE.z]); L.papan(m, [0, 0.27, 0], [2.7, 0.08, 2.3], 1.12); L.papan(m, [0, 0.13, 1.08], [2.6, 0.2, 0.08], 0.95); L.papan(m, [1.28, 0.13, 0], [0.08, 0.2, 2.2], 0.9); for (const a of [-1, 1]) for (const b of [-1, 1]) { L.buluh(m, [a * 1.24, -0.1, b * 1.04], [a * 1.24, 2.2, b * 1.04], 0.07); L.buluh(m, [a * 1.24, 1.66, b * 1.04], [a * 0.8, 2.14, b * 1.04], 0.03); } for (const b of [-1, 1]) { L.buluh(m, [-1.4, 2.14, b * 1.04], [1.4, 2.14, b * 1.04], 0.05); L.buluh(m, [b * 1.24, 2.18, -1.2], [b * 1.24, 2.18, 1.2], 0.05); }
    limas(L, m, 3.6, 3.2, 2.12, 1.25); for (const z of [-1.04]) for (const q of [0.56, 0.86]) L.buluh(m, [-1.24, q, z], [1.24, q, z], 0.03); L.buluh(m, [-1.24, 0.86, -1.04], [-1.24, 0.86, 1.04], 0.03);
    L.isi(m, new THREE.BoxGeometry(2.2, 0.02, 1.8), [0, 0.325, 0], (i) => (i < 4 || i > 7 ? NADA.pupus : "#cdbd86"), 1, [0, 0, 0], 1, SERAT.jerami); for (const [x, z, c, r] of [[-0.86, -0.5, NADA.nila, 0.2], [-0.8, 0.44, NADA.bata, -0.3], [0.78, -0.56, NADA.kunyit, 0.5]] as const) L.isi(m, BULAT, [x, 0.42, z], c, [0.27, 0.1, 0.27], [0, r, 0], 1, SERAT.kain);
    L.papan(m, [0.06, 0.44, 0.0], [0.72, 0.05, 0.5], 1.2); for (const a of [-0.28, 0.4]) L.papan(m, [a, 0.38, 0], [0.05, 0.1, 0.4], 0.9); kendi(L, m, [0.0, 0.465, -0.04], 0, 0.36, "#7f9a86"); for (const [x, z] of [[0.26, 0.1], [-0.2, 0.14], [0.24, -0.14]]) kendi(L, m, [x, 0.465, z], 3, 0.24, "#d9c49a"); rintang.tambahKotak(W(T.BALE.x), T.BALE.z, 2.7, 2.3); }
  // barang turun dari perahu
  bakul(L, M([W(2.75), y, 8.3]), [0, 0, 0], 0.28, 0.3, ["#d8c27a", "#c8ae60"]); bakul(L, M([W(2.2), y, 8.2]), [0, 0, 0], 0.22, 0.22, ["#a9b84c"]); rintang.tambahKotak(W(2.5), 8.2, 1.0, 0.5);
  const j = bk.jala(bh.dermaga); return j;
}

/** tikar di tanah dengan gundukan dagangan. */
function tikar(L: Laci, x: number, z: number, ry: number, warna: string, isi: string[][], rintang: Halangan) {
  const m = M([W(x), T.dasar(x, z) + 0.03, z], [0, ry, 0]); L.isi(m, new THREE.BoxGeometry(1.9, 0.03, 1.15), [0, 0, 0], (i) => (i > 3 && i < 8 ? warna : NADA.gading), 1, [0, 0, 0], 1, SERAT.jerami); isi.forEach((c, k) => { const a = (k - (isi.length - 1) / 2) * 0.6; for (let i = 0; i < 13; i++) { const s = i * 2.4, r = Math.sqrt(i / 13) * 0.23; L.isi(m, KECIL, [a + Math.cos(s) * r, 0.07 + (0.23 - r) * 0.5, Math.sin(s) * r], c[i % c.length], 0.075, [i, i, 0], L.R(0.9, 1.1)); } }); rintang.tambahKotak(W(x), z, 1.75, 1.0);
}

export interface IsiLapak { perahu: Perahu[]; gantung: { o: THREE.Object3D; s: number }[]; asap: THREE.Vector3[]; uap: THREE.Vector3; ayunan: THREE.Group }
export function bangunLapak(grup: THREE.Group, rintang: Halangan, bh: Bahan): IsiLapak {
  const L = new Laci(), asap: THREE.Vector3[] = [], uap = new V(), gantung: IsiLapak["gantung"] = [], letak = T.LAPAK.map((q) => ({ q, m: lapak(L, q, rintang) }));
  for (const { q, m } of letak) {
    if (q.jenis === "ikan") asap.push(new V(-0.3, 1.5, 0.18).applyMatrix4(m));
    // kain panjang menggantung di palang lapak kain; tiap helai berayun sendiri
    if (q.jenis === "kain") [NADA.bata, NADA.krem, NADA.nila, NADA.pupus].forEach((c, i) => { const S = new Laci(), kiri = i < 2, g = new THREE.Group(), w = 0.52; S.rona.bentuk(lembar(6, 8, (u, v) => [(u - 0.5) * w, -v * 1.35, 0.045 * Math.sin(u * 9 + i) * v]), new THREE.Matrix4(), (t) => { const b = Math.floor((t >> 1) / 6); return b === 1 || b === 6 ? (c === NADA.krem ? NADA.bata : NADA.krem) : c; }); g.add(...tutup(S, bh)); g.position.set(kiri ? -1.28 + i * 0.6 : 0.74 + (i - 2) * 0.6, 2.36, q.d / 2 + 0.02).applyMatrix4(m); g.rotation.y = q.putar; grup.add(g); gantung.push({ o: g, s: i * 1.7 }); });
    // anglo jamu di samping lapaknya
    if (q.jenis === "jamu") { const p: V3 = [q.w / 2 + 0.55, 0, 0.5]; L.isi(m, putar([[0.001, 0], [0.24, 0], [0.18, 0.16], [0.28, 0.4], [0.24, 0.41], [0.001, 0.3]], 12), p, "#a5674c"); kendi(L, m, [p[0], 0.4, p[2]], 0, 0.72, "#6b5a54"); uap.set(p[0], 0.98, p[2]).applyMatrix4(m); const k = new V(p[0], 0, p[2]).applyMatrix4(m); rintang.tambahBulat(k.x, k.z, 0.32); }
  }
  tikar(L, -7.2, 1.15, 0.08, NADA.pupus, [["#c8503c", "#d8644a"], ["#e6d8a4", "#d8c27a"], ["#7d5a86", "#8f6a94"]], rintang); tikar(L, 5.6, 1.75, -0.16, NADA.biru, [["#b88a5a", "#a87848"], ["#a9b84c", "#c8c25a"], ["#e8963a", "#f0aa48"]], rintang);
  // payung besar di sela lapak
  for (const [x, z, r, a, b] of [[3.35, -3.1, 1.15, NADA.bata, NADA.krem], [-11.35, -2.3, 1.0, NADA.biru, NADA.krem]] as const) { const m = M([W(x), T.dasar(x, z), z], [0.04, x, -0.05]); payung(L, m, r, 2.3, a, b); for (let i = 0; i < 2; i++) { const s = i * 2.6 + x; bakul(L, m, [Math.cos(s) * 0.5, 0, Math.sin(s) * 0.36], 0.25, 0.24, [["#e8963a"], ["#d8c27a", "#c8ae60"], ["#8f6a94"]][(i + (x > 0 ? 0 : 1)) % 3]); } rintang.tambahBulat(W(x), z, 0.6); }
  // bangku panjang menghadap telaga
  for (const [x, z, ry] of [[-3.6, 0.55, 0.06], [3.9, 1.35, -0.12]] as const) { const m = M([W(x), T.dasar(x, z), z], [0, ry, 0]); L.papan(m, [0, 0.36, 0], [1.5, 0.08, 0.36], 1.15); for (const s of [-0.55, 0.55]) L.papan(m, [s, 0.16, 0], [0.1, 0.36, 0.3], 0.9); rintang.tambahKotak(W(x), z, 1.5, 0.42); }
  grup.add(dermaga(L, bh, rintang)); grup.add(...tutup(L, bh));
  // ayunan: dua tali dari dahan, papannya berayun pelan
  const ayunan = new THREE.Group(); { const S = new Laci(), I = new THREE.Matrix4(), h = 3.5; S.papan(I, [0, -h, 0], [0.86, 0.06, 0.32], 1.2); for (const s of [-0.36, 0.36]) S.isi(I, new THREE.CylinderGeometry(0.022, 0.022, h, 5), [s, -h / 2, 0], "#c4aa74"); ayunan.add(...tutup(S, bh)); ayunan.position.set(W(T.AYUNAN.x), T.dasar(T.AYUNAN.x, T.AYUNAN.z) + h + 0.46, T.AYUNAN.z); ayunan.rotation.y = 0.35; grup.add(ayunan); rintang.tambahKotak(W(T.AYUNAN.x), T.AYUNAN.z, 0.95, 0.5); }
  // perahu dagang yang bersandar
  const kapal = ([[4.35, 9.2, 1.5, 0], [2.75, 5.3, 1.62, 1], [-1.0, 11.55, 0.06, 2], [-9.4, 6.4, 0.5, 3]] as const).map(([x, z, ry, i]): Perahu => { const g = perahu(i, bh); grup.add(g); return { g, p: new V(W(x), AIR - 0.2, z), ry, s: i * 2.1 }; });
  return { perahu: kapal, gantung, asap, uap, ayunan };
}

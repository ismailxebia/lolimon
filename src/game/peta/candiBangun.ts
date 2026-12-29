/** Bangunan Candi Wening: teras berundak, dua pilar agung, dinding berukir kalpataru dan kerawang, tiang-tiang patah, stupa, petirtaan, puing, dan candi jauh di lembah berkabut. */
import * as THREE from "three";
import { finish, rng } from "../textures";
import { buatAir, type Air } from "./air";
import { alam, angin, tembus } from "./angin";
import { Bak, bahan } from "./bangun";
import { bacaRelief, catCandi, texAndesit, texHalus, texPadma, texStupa, texSulur, texUndak, UNDAK, type Pahatan } from "./candiCat";
import { texTeratai, texUkir } from "./cat";
import { AIR, KANAN, tinggi, type Halangan } from "./denah";
import * as C from "./denahCandi";
import { AMBANG, HX as HX_HUTAN } from "./denahHutan";
import { bidang, tajuk } from "./hutanBangun";
import type { Lod } from "./lod";
import { KALA, LEMBAR, PANEL, SEL, type Panel } from "./reliefCandi";
import { airBerundak, bacaNaga, batuSendang, dasarKolam } from "./pancuran";
import { bahanBatu, bongkah, kebun, RONA, type Rgb } from "./tanaman";

const V = THREE.Vector3, W = (x: number) => x + C.HX;
type V3 = [number, number, number];
export const mtx = (p: V3, r: V3 = [0, 0, 0], s: V3 | number = 1) => new THREE.Matrix4().compose(new V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === "number" ? new V(s, s, s) : new V(...s));
export const putaran = (p: [number, number][], seg = 8) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), seg);
/** arah muka: 0 = selatan (+z), 1 = timur (+x), 2 = utara, 3 = barat. */
const PUTARAN = [0, Math.PI / 2, Math.PI, -Math.PI / 2];

const lukis = () => ({ andesit: texAndesit(), halus: texHalus(), sulur: texSulur(), padma: texPadma(), ukir: texUkir(), stupa: texStupa(), undak: texUndak() });
/** dilukis sekali, dipakai candi, situs, dan ambang di hutan. */
let texBersama: ReturnType<typeof lukis> | undefined;
const bahanCandi = (x: ReturnType<typeof lukis>["halus"], k: number) => tembus(alam(bahan(x), k));
/** bahan batu yang dipakai lebih dari satu map. */
export async function batuBersama(): Promise<BahanBatu> { const B = new Batu(await bacaRelief()); return { pahat: B.pahat, andesit: bahanCandi(B.tex.andesit, 0.36), halus: bahanCandi(B.tex.halus, 0.3), relief: tembus(bahan(B.pahat.map, { side: THREE.DoubleSide })) }; }

/** semua bahan batu candi. Tiap bahan satu jala, jadi seluruh bangunan hanya beberapa perintah gambar. */
export class Batu {
  tex = (texBersama ??= lukis());
  andesit = Bak.dari(this.tex.andesit); halus = Bak.dari(this.tex.halus); sulur = Bak.dari(this.tex.sulur); padma = Bak.dari(this.tex.padma); ukir = Bak.dari(this.tex.ukir); stupa = Bak.dari(this.tex.stupa); undak = Bak.dari(this.tex.undak); relief = new Bak(LEMBAR.w, LEMBAR.h);
  constructor(readonly pahat: Pahatan) {}
  /** sabuk ukir keliling: gambarnya pas setinggi sabuknya. */
  sabuk(bk: Bak, lebar: number, [x, y, z]: V3, [w, h, d]: V3, tint = 1) {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const nx = Math.abs(n.getX(i)) > 0.5, ny = Math.abs(n.getY(i)) > 0.5, a = nx ? p.getZ(i) + z : p.getX(i) + x; uv.setXY(i, (a * 32) / lebar, ny ? 0.06 : p.getY(i) > 0 ? 0.995 : 0.005); const k = tint * (ny ? (n.getY(i) > 0 ? 1.1 : 0.5) : p.getY(i) < 0 ? 0.8 : 1); c.set([k, k, k], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3)); bk.tambah(g.translate(x, y, z)); return this;
  }
  /** panel sulur tegak di satu muka. */
  panel(p: V3, w: number, h: number, arah: number, tint = 1) {
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), (uv.getY(i) * h) / (4 * w) + p[1] * 0.13);
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(tint), 3)); this.sulur.tambah(g.applyMatrix4(mtx(p, [0, PUTARAN[arah], 0]))); return this;
  }
  /** relief sungguhan: tiap dua piksel gambarnya menjadi satu petak geometri yang terangkat, jadi matahari rendah menjatuhkan bayangan di lekuknya. `ambang` = hanya yang lebih tinggi dari ini. */
  relief3(sel: { x: number; y: number; w: number; h: number }, w: number, h: number, dalam: number, m: THREE.Matrix4, tint = 1, ambang = -1, potong?: (u: number, v: number) => boolean) {
    const nx = sel.w >> 1, ny = sel.h >> 1, T = this.pahat.tinggi, p: number[] = [], uv: number[] = [], id: number[] = [], t: number[] = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const x = Math.min(sel.w - 1, i * 2), y = Math.min(sel.h - 1, j * 2); let q = 0, n = 0; for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0) continue; q += T[(sel.y + Y) * LEMBAR.w + sel.x + X]; n++; } q /= n;
      p.push((i / nx - 0.5) * w, (0.5 - j / ny) * h, (q - Math.max(0, ambang)) * dalam); uv.push((sel.x + 0.02 + (i / nx) * (sel.w - 0.04)) / LEMBAR.w, 1 - (sel.y + 0.02 + (j / ny) * (sel.h - 0.04)) / LEMBAR.h); t.push(q);
    }
    const n = nx + 1; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * n + i; if (Math.min(t[a], t[a + 1], t[a + n], t[a + n + 1]) < ambang || potong?.(i / nx, 1 - j / ny)) continue; id.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id);
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(p.length).fill(tint), 3)); this.relief.tambah(g.applyMatrix4(m)); return this;
  }
  /** medali teratai bundar, dipotong dari panel teratai: hiasan mahkota pilar dan gerbang. */
  medali(p: V3, lebar: number, arah: number, tint = 1.1, rot: V3 = [0, 0, 0]) { return this.relief3({ x: PANEL.indexOf("teratai") * SEL.w + 7, y: 21, w: 58, h: 58 }, lebar, lebar, lebar * 0.34, new THREE.Matrix4().multiplyMatrices(mtx(p, [0, PUTARAN[arah], 0]), mtx([0, 0, 0], rot)), tint, 0.1, (u, v) => Math.hypot(u - 0.5, v - 0.5) > 0.497); }
  kala(p: V3, lebar: number, arah: number, tint = 1.05, rot: V3 = [0, 0, 0]) { return this.relief3(KALA, lebar, (lebar * KALA.h) / KALA.w, lebar * 0.4, new THREE.Matrix4().multiplyMatrices(mtx(p, [0, PUTARAN[arah], 0]), mtx([0, 0, 0], rot)), tint, 0.5); }
  /** tumpukan pelipit: [lebar, tinggi, bahan]; h = halus, a = andesit, p = kelopak padma, u = ukiran. */
  susun(x: number, z: number, y: number, L: [number, number, "h" | "a" | "p" | "u"][], pipih = 1, tint = 1) {
    for (const [w, h, b] of L) { const c: V3 = [x, y + h / 2, z], s: V3 = [w, h, w * pipih]; if (b === "p") this.sabuk(this.padma, 64, c, s, 1.08 * tint); else if (b === "u") this.sabuk(this.ukir, 128, c, s, 1.08 * tint); else (b === "h" ? this.halus : this.andesit).balok(c, s, (b === "h" ? 1.1 : 1) * tint); y += h; } return y;
  }
}

/** PILAR AGUNG: batur berpelipit, empat tiang kecil mengapit teras berelief, mahkota segitiga bermedali teratai, lalu batang bersulur yang menjulang keluar layar. */
function pilarAgung(B: Batu, x: number, z: number, y: number, H: number, utuh: boolean, S = 1, jauh = false) {
  const s = (n: number) => n * S, q = (L: [number, number, "h" | "a" | "p" | "u"][]) => L.map(([w, h, b]): [number, number, "h" | "a" | "p" | "u"] => [s(w), s(h), b]);
  let t = B.susun(x, z, y - 0.1, q([[2.9, 0.34, "h"], [2.66, 0.2, "a"], [2.78, 0.1, "h"], [2.6, 0.3, "p"], [2.72, 0.09, "h"]]));
  // badan bata dengan empat tiang di sudutnya
  const b0 = t, hb = s(2.05); B.andesit.balok([x, t + hb / 2, z], [s(1.62), hb, s(1.62)], 0.92);
  const tiang = putaran(([[0, 0], [0.27, 0], [0.27, 0.1], [0.22, 0.14], [0.25, 0.22], [0.19, 0.3], [0.175, 0.92], [0.215, 0.97], [0.215, 1.07], [0.175, 1.12], [0.17, 1.66], [0.22, 1.72], [0.19, 1.79], [0.27, 1.92], [0.27, 2.05], [0, 2.05]] as [number, number][]).map(([a, b]) => [s(a), s(b)]), 8);
  for (const a of [-1, 1]) for (const b of [-1, 1]) B.halus.bentuk(tiang, mtx([x + a * s(0.98), b0, z + b * s(0.98)], [0, Math.PI / 8, 0]), 1.12, [1.2, 2]);
  if (!jauh) for (const m of [0, 1]) { const [dx, dz] = m ? [1, 0] : [0, 1]; B.panel([x + dx * s(0.83), b0 + hb * 0.5, z + dz * s(0.83)], s(0.86), hb * 0.94, m, 1.1); }
  t = B.susun(x, z, t + hb, q([[2.62, 0.12, "h"], [2.4, 0.3, "u"], [2.7, 0.1, "h"], [2.86, 0.12, "h"]]));
  // mahkota: atap limas pendek, segitiga berukir di empat sisi, medali teratai di tengahnya
  const atap = new THREE.CylinderGeometry(s(0.94), s(1.86), s(0.95), 4, 1, true).rotateY(Math.PI / 4); B.andesit.bentuk(atap, mtx([x, t + s(0.47), z]), 0.95, [5, 0.9]);
  const segi = new THREE.Shape([new THREE.Vector2(-1.18, 0), new THREE.Vector2(1.18, 0), new THREE.Vector2(1.1, 0.2), new THREE.Vector2(0.14, 1.16), new THREE.Vector2(-0.14, 1.16), new THREE.Vector2(-1.1, 0.2)].map((p) => p.multiplyScalar(S)));
  for (const m of jauh ? [0, 1] : [0, 1, 2, 3]) {
    const g = new THREE.ExtrudeGeometry(segi, { depth: s(0.2), bevelEnabled: true, bevelSize: s(0.05), bevelThickness: s(0.05), bevelSegments: 1 }), a = PUTARAN[m]; B.halus.bentuk(g, mtx([x + Math.sin(a) * s(1.12), t, z + Math.cos(a) * s(1.12)], [-0.12, a, 0, ] as V3), 1.06, [0.5, 0.5]);
    if (!jauh) B.medali([x + Math.sin(a) * s(1.34), t + s(0.46), z + Math.cos(a) * s(1.34)], s(0.92), m, 1.12, [-0.12, 0, 0]);
  }
  const simbar = new THREE.ConeGeometry(s(0.2), s(0.62), 4).rotateY(Math.PI / 4); for (const a of [-1, 1]) for (const b of [-1, 1]) B.halus.bentuk(simbar, mtx([x + a * s(1.24), t + s(0.3), z + b * s(1.24)]), 1.1, [1, 1]);
  t = B.susun(x, z, t + s(0.88), q([[1.78, 0.14, "h"], [1.6, 0.26, "p"], [1.72, 0.1, "h"]]));
  // batang: bingkai di sudut, panel sulur cekung di tiap muka
  const h = H - (t - y), w = s(1.34); B.andesit.balok([x, t + h / 2, z], [w - s(0.14), h, w - s(0.14)], 0.94);
  for (const a of [-1, 1]) for (const b of [-1, 1]) B.halus.balok([x + a * (w / 2 - s(0.09)), t + h / 2, z + b * (w / 2 - s(0.09))], [s(0.18), h, s(0.18)], 1.05);
  for (let m = 0; m < 4; m++) { if (jauh && m > 1) continue; const a = PUTARAN[m]; B.panel([x + Math.sin(a) * (w / 2 - s(0.05)), t + h / 2, z + Math.cos(a) * (w / 2 - s(0.05))], w - s(0.36), h, m, 1.04); }
  for (const k of [0.34, 0.68]) { const yy = t + h * k; B.halus.balok([x, yy, z], [w + s(0.2), s(0.12), w + s(0.2)], 1.12).balok([x, yy + s(0.32), z], [w + s(0.2), s(0.1), w + s(0.2)], 1.1); B.sabuk(B.padma, 64, [x, yy + s(0.16), z], [w + s(0.08), s(0.24), w + s(0.08)], 1.05); }
  t += h;
  if (utuh) t = B.susun(x, z, t, q([[1.6, 0.14, "h"], [1.5, 0.34, "p"], [1.8, 0.12, "h"], [2.1, 0.3, "u"], [2.34, 0.16, "h"], [1.5, 0.4, "a"], [1.7, 0.12, "h"], [0.96, 0.36, "a"], [1.12, 0.1, "h"]]));
  else for (const [dx, dz, hh, r] of [[-0.3, -0.28, 0.55, 0.1], [0.34, -0.3, 0.26, -0.16], [-0.34, 0.33, 0.3, 0.2]]) B.andesit.balok([x + s(dx), t + s(hh) / 2 - 0.05, z + s(dz)], [s(0.62), s(hh), s(0.6)], 1, [r * 0.3, r, r * 0.4]);
  return t;
}
/** tiang jajar yang lebih ramping. */
function tiang(B: Batu, x: number, z: number, y: number, H: number, utuh: boolean) {
  let t = B.susun(x, z, y - 0.1, [[1.6, 0.3, "h"], [1.42, 0.16, "a"], [1.5, 0.08, "h"], [1.38, 0.26, "p"], [1.48, 0.08, "h"]]); const h = H - (t - y); B.andesit.balok([x, t + h / 2, z], [0.94, h, 0.94], 0.98);
  for (const a of [-1, 1]) for (const b of [-1, 1]) B.halus.balok([x + a * 0.44, t + h / 2, z + b * 0.44], [0.14, h, 0.14], 1.05);
  for (let m = 0; m < 4; m++) { const a = PUTARAN[m]; B.panel([x + Math.sin(a) * 0.485, t + h / 2, z + Math.cos(a) * 0.485], 0.7, h * 0.96, m, 1.02); }
  B.halus.balok([x, t + h * 0.5, z], [1.12, 0.1, 1.12], 1.12); t += h;
  if (utuh) return B.susun(x, z, t, [[1.12, 0.1, "h"], [1.06, 0.26, "p"], [1.3, 0.12, "h"], [1.46, 0.14, "h"]]);
  B.andesit.balok([x - 0.16, t + 0.16, z - 0.1], [0.6, 0.42, 0.7], 1, [0.06, 0.12, -0.1]).balok([x + 0.26, t + 0.02, z + 0.18], [0.4, 0.2, 0.46], 1, [0, 0.3, 0.12]); return t;
}

/** satu ruas galeri menghadap selatan: kaki, panel ukiran, pita ukir, dan deretan simbar. `runtuh` = bagian atas panel terakhir hilang. */
function galeri(B: Batu, x: number, z: number, y: number, isi: Panel[], runtuh = false) {
  const pw = SEL.w / 32, ph = SEL.h / 32, n = isi.length, w = n * pw + (n + 1) * 0.16, x0 = x - w / 2; B.halus.balok([x, y + 0.12, z + 0.16], [w + 0.5, 0.36, 1.5], 1.1); B.sabuk(B.padma, 64, [x, y + 0.45, z + 0.1], [w + 0.3, 0.32, 1.34], 1.06); B.halus.balok([x, y + 0.65, z + 0.12], [w + 0.42, 0.1, 1.44], 1.14);
  const yp = y + 0.7, mundur = z + 0.18;
  isi.forEach((id, i) => {
    const px = x0 + 0.16 + pw / 2 + i * (pw + 0.16), k = PANEL.indexOf(id), pecah = runtuh && i === n - 1, tepi = (u: number) => 0.56 + 0.16 * Math.sin(u * 5 + 1) + 0.07 * Math.sin(u * 17); const hh = pecah ? ph * 0.56 : ph;
    // kerawangnya berlubang sungguhan: langit terlihat dari sela kisinya
    const tembusKisi = id === "kerawang", lubang = (u: number, v: number) => { const X = SEL.w * k + Math.min(SEL.w - 1, Math.round(u * SEL.w) + 1), Y = Math.min(SEL.h - 1, Math.round((1 - v) * SEL.h) + 1); return B.pahat.tinggi[Y * LEMBAR.w + X] < 0.2 && Math.abs(u - 0.5) < 0.34 && v > 0.14 && v < 0.88; };
    if (tembusKisi) { B.andesit.balok([px, yp + 0.22, z - 0.24], [pw + 0.16, 0.44, 0.8], 0.95); B.relief3({ x: k * SEL.w, y: 0, ...SEL }, pw, ph, 0.5, mtx([px, yp + ph / 2, mundur - 0.3]), 0.62, -1, lubang); } else B.andesit.balok([px, yp + hh / 2, z - 0.24], [pw + 0.16, hh, 0.9], 0.95);
    B.relief3({ x: k * SEL.w, y: 0, ...SEL }, pw, ph, 0.6, mtx([px, yp + ph / 2, mundur + 0.02]), 1.1, -1, pecah ? (u, v) => v > tepi(u) : tembusKisi ? lubang : undefined);
    if (pecah) for (const [a, b, c] of [[-0.8, 0.12, 0.5], [-0.3, 0.3, 0.62], [0.36, 0.08, 0.44], [0.86, -0.12, 0.4]]) B.andesit.balok([px + a, yp + hh + b, z - 0.2 + a * 0.1], [0.52, c, 0.8], 1, [0, a * 0.2, a * 0.08]);
  });
  for (let i = 0; i <= n; i++) { const px = x0 + 0.08 + i * (pw + 0.16), hh = runtuh && i === n ? ph * 0.5 : ph; B.halus.balok([px, yp + hh / 2, mundur + 0.16], [0.24, hh, 0.72], 1.12); }
  const m = runtuh ? n - 1 : n, wa = m * pw + (m + 1) * 0.16, xa = x0 + wa / 2, t = B.susunPita(xa, yp + ph, z, wa); const simbar = new THREE.ConeGeometry(0.17, 0.44, 4).rotateY(Math.PI / 4), ratna = putaran([[0, 0], [0.26, 0], [0.22, 0.1], [0.3, 0.24], [0.22, 0.46], [0.09, 0.62], [0.06, 0.86], [0, 1.0]], 8);
  for (let i = 0; i < m * 3; i++) B.halus.bentuk(simbar, mtx([x0 + ((i + 0.5) / (m * 3)) * wa, t + 0.2, z + 0.5]), 1.08);
  for (let i = 0; i <= m; i++) { const px = x0 + 0.1 + i * (pw + 0.16); B.susun(px, z - 0.1, t, [[0.62, 0.16, "h"], [0.46, 0.18, "a"], [0.56, 0.08, "h"]]); B.halus.bentuk(ratna, mtx([px, t + 0.42, z - 0.1]), 1.12, [1, 1]); }
  return { x0, w };
}
export interface Batu { susunPita(x: number, y: number, z: number, w: number): number }
Batu.prototype.susunPita = function (this: Batu, x: number, y: number, z: number, w: number) { this.halus.balok([x, y + 0.06, z], [w + 0.2, 0.12, 1.24], 1.1); this.sabuk(this.ukir, 128, [x, y + 0.31, z - 0.04], [w + 0.04, 0.38, 1.1], 1.08); this.halus.balok([x, y + 0.56, z + 0.02], [w + 0.34, 0.12, 1.36], 1.14).balok([x, y + 0.67, z], [w + 0.5, 0.1, 1.5], 1.14); return y + 0.72; };

/** undakan keliling teras: bibir batu lebar di atas, lalu anak tangga yang sudutnya bertemu rapi. */
function undakan(B: Batu) {
  const T = C.TERAS, hs = T.t / T.n, tv = (y: number) => 1 - y / 64, p: number[] = [], uv: number[] = [], nm: number[] = [], w: number[] = [], id: number[] = [];
  const muka = (o0: number, y0: number, o1: number, y1: number, [v0, v1]: readonly [number, number], tint: number) => {
    const A = C.sudutTeras(o0), Z = C.sudutTeras(o1); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, a = A[i], b = A[j], c = Z[j], d = Z[i], L = Math.hypot(d[0] - c[0], d[1] - c[1]), ux = (c[0] - d[0]) / L, uz = (c[1] - d[1]) / L, q = p.length / 3, sg = (P: readonly number[]) => ((P[0] - d[0]) * ux + (P[1] - d[1]) * uz + i * 7.3) / 4;
      p.push(W(a[0]), y0, a[1], W(b[0]), y0, b[1], W(c[0]), y1, c[1], W(d[0]), y1, d[1]); uv.push(sg(a), tv(v0 + 0.05), sg(b), tv(v0 + 0.05), sg(c), tv(v1 - 0.05), sg(d), tv(v1 - 0.05)); const rata = Math.abs(y0 - y1) < 1e-4; for (let k = 0; k < 4; k++) { nm.push(rata ? 0 : -uz, rata ? 1 : 0, rata ? 0 : ux); w.push(tint, tint, tint); } id.push(q, q + 2, q + 1, q, q + 3, q + 2); }
  };
  for (let i = 0; i < T.n; i++) { const y = T.t - i * hs, o = i * T.d, L = 0.05; if (i === 0) muka(-1.06, y + 0.006, L, y + 0.006, UNDAK.bibir, 1.12); else muka(o - T.d - 0.01, y, o + L, y, UNDAK.injak, 1.12); muka(o + L, y, o + L, y - 0.11, UNDAK.lis, 1.08); muka(o, y - 0.11, o, y - hs, UNDAK.badan, 0.95); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nm, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(w, 3)); g.setIndex(id); B.undak.tambah(g);
}

/** langkan: pagar batu rendah dengan tiang-tiang bulat kecil. */
const BALUSTER = putaran([[0, 0], [0.1, 0], [0.1, 0.05], [0.06, 0.1], [0.11, 0.22], [0.1, 0.32], [0.055, 0.44], [0.1, 0.5], [0.1, 0.54], [0, 0.54]], 6);
function langkan(B: Batu, x0: number, z0: number, x1: number, z1: number, y = 0, patah: number[] = []) {
  const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), n = Math.max(1, Math.round(L / 2.3)), di = (t: number): [number, number] => [W(x0 + (x1 - x0) * t), z0 + (z1 - z0) * t];
  for (let i = 0; i <= n; i++) { const [x, z] = di(i / n); B.halus.balok([x, y + 0.5, z], [0.36, 1.04, 0.36], 1.05, [0, a, 0]).balok([x, y + 1.06, z], [0.5, 0.12, 0.5], 1.14, [0, a, 0]).balok([x, y + 0.08, z], [0.48, 0.18, 0.48], 1.05, [0, a, 0]); }
  for (let i = 0; i < n; i++) { if (patah.includes(i)) continue; const [x, z] = di((i + 0.5) / n), l = L / n - 0.34; B.halus.balok([x, y + 0.86, z], [l, 0.14, 0.32], 1.12, [0, a, 0]).balok([x, y + 0.13, z], [l, 0.16, 0.32], 1.02, [0, a, 0]); for (let k = 0; k < 4; k++) { const [bx, bz] = di((i + 0.5 + ((k - 1.5) / 4) * 0.86) / n); B.halus.bentuk(BALUSTER, mtx([bx, y + 0.22, bz]), 1.08); } }
}

/** stupa berkisi; `pecah` = gentanya terbuka separuh. */
function stupa(B: Batu, x: number, z: number, y: number, S: number, pecah = false) {
  const t = B.susun(x, z, y - 0.06, [[2.0 * S, 0.24, "h"], [1.8 * S, 0.12, "a"]]), g = (p: [number, number][], seg: number, awal = 0, penuh = Math.PI * 2) => new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a * S, b * S)), seg, awal, penuh);
  B.halus.bentuk(g([[0, 0.34], [0.8, 0.34], [0.86, 0.26], [0.8, 0.14], [0.9, 0.08], [0.9, 0], [0, 0]].reverse() as [number, number][], 16), mtx([x, t, z]), 1.1, [4, 1]);
  const genta: [number, number][] = [[0.74, 0.32], [0.75, 0.62], [0.7, 0.9], [0.58, 1.12], [0.4, 1.26], [0.3, 1.3]]; B.stupa.bentuk(g(genta, 16, pecah ? 2.2 : 0, pecah ? 4.2 : Math.PI * 2), mtx([x, t, z]), 1.05, [pecah ? 1.6 : 2.4, 1]);
  if (!pecah) { B.halus.balok([x, t + 1.38 * S, z], [0.46 * S, 0.2 * S, 0.46 * S], 1.12); B.halus.bentuk(g([[0.17, 1.46], [0.13, 1.7], [0.08, 1.95], [0, 2.1]], 8), mtx([x, t, z]), 1.14); }
}
/** candi jauh di lembah: hanya siluet bertingkat, tanpa relief. */
function candiJauh(B: Batu, x: number, z: number, y: number, S: number) {
  let t = y, w = 4.6 * S; B.andesit.balok([x, y + 1.2 * S, z], [w * 1.3, 2.4 * S, w * 1.3], 0.95); t += 2.4 * S; B.andesit.balok([x, t + 1.7 * S, z], [w, 3.4 * S, w], 0.92); B.halus.balok([x, t + 3.5 * S, z], [w * 1.16, 0.4 * S, w * 1.16], 1.05); t += 3.7 * S;
  for (let i = 0; i < 6; i++) { const h = (1.5 - i * 0.12) * S; w *= 0.8; B.andesit.balok([x, t + h / 2, z], [w, h, w], 0.95); B.halus.balok([x, t + h, z], [w * 1.14, 0.24 * S, w * 1.14], 1.05); for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if (a || b) B.halus.bentuk(new THREE.ConeGeometry(w * 0.12, w * 0.5, 5), mtx([x + a * w * 0.48, t + h + w * 0.22, z + b * w * 0.48]), 1.02); t += h; }
  B.halus.bentuk(putaran([[0, 0], [0.7, 0], [0.8, 0.5], [0.5, 1.0], [0.16, 1.5], [0, 2.4]], 8), mtx([x, t, z], [0, 0, 0], S), 1.05);
}
/** tembok tinggi berpintu lengkung, sisa jalan air tua. */
function lengkung(B: Batu, x: number, z: number, y: number, a: number, n: number, S = 1, runtuh = 0) {
  const p = 4.2 * S, h = 7.4 * S, s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(n * p, 0); if (runtuh) { s.lineTo(n * p, h * 0.5); s.lineTo((n - 0.3) * p, h * 0.62); s.lineTo((n - 0.45) * p, h * 0.9); s.lineTo((n - 0.8) * p, h); } else s.lineTo(n * p, h); s.lineTo(0, h);
  for (let i = 0; i < n; i++) { const c = (i + 0.5) * p, r = 1.35 * S, q = new THREE.Path(); q.moveTo(c - r, 0.02); q.lineTo(c - r, 3.4 * S); q.absarc(c, 3.4 * S, r, Math.PI, 0, true); q.lineTo(c + r, 0.02); s.holes.push(q); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.6 * S, bevelEnabled: false, curveSegments: 7 }); B.andesit.bentuk(g, mtx([x, y, z], [0, a, 0]), 0.95, [32 / 130, 32 / 130]);
  const d = new V(Math.cos(a), 0, -Math.sin(a)), e = new V(Math.sin(a), 0, Math.cos(a)), L = (n - (runtuh ? 0.8 : 0)) * p; B.halus.balok([x + (d.x * L) / 2 + e.x * 0.8 * S, y + h, z + (d.z * L) / 2 + e.z * 0.8 * S], [L, 0.4 * S, 2.1 * S], 1.05, [0, a, 0]);
}

/** kabut lembah: tiga lapis selimut berpiksel yang hanyut pelan, makin dalam makin pekat; yang menghadap matahari lebih keemasan. */
export function kabutLembah() {
  const u = { uT: angin.uT, uTerang: { value: new THREE.Color("#ffdcaa") }, uTeduh: { value: new THREE.Color("#c4a8a4") }, uK: { value: 1 } }, grup = new THREE.Group();
  [[-1.5, 0.5, 0], [-2.7, 0.74, 9], [-4.2, 0.96, 21]].forEach(([y, k, s], i) => {
    const m = new THREE.ShaderMaterial({ uniforms: { ...u, uTebal: { value: k }, uS: { value: s }, uMulai: { value: [1.6, 2.0, 2.5][i] } }, transparent: true, depthWrite: false, fog: false,
      vertexShader: "varying vec3 w; varying float vD; void main(){ vec4 a = modelMatrix * vec4(position, 1.0); w = a.xyz; a = viewMatrix * a; vD = -a.z; gl_Position = projectionMatrix * a; }",
      fragmentShader: `varying vec3 w; varying float vD; uniform float uT, uTebal, uS, uK, uMulai; uniform vec3 uTerang, uTeduh;
        float h(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main(){ vec2 p = (floor(w.xz * 8.0) + 0.5) / 8.0 - vec2(${(C.HX).toFixed(1)}, 0.0); vec2 q = p * 0.11 + uS + vec2(uT * 0.012, uT * 0.004); float a = n(q + n(q * 2.1 - uT * 0.01) * 0.8) * 0.6 + n(q * 3.1 + uT * 0.02) * 0.28 + n(q * 8.0) * 0.12;
          vec2 b = abs(p - vec2(0.0, 0.4)) - vec2(11.4, 11.0); float darat = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 4.2; // makin dekat tebing makin tipis, jadi tidak ada garis potong di tanahnya
          float gumpal = smoothstep(0.18, 0.78, a + uTebal * 0.24) * smoothstep(uMulai, uMulai + 5.5, darat + (a - 0.5) * 2.4), tepi = smoothstep(128.0, 78.0, vD), sisi = clamp(0.5 - dot(p, vec2(0.90, -0.44)) * 0.014, 0.0, 1.0); vec3 c = mix(uTeduh, uTerang, clamp(sisi * 0.75 + (a - 0.5) * 1.9, 0.0, 1.0));
          gl_FragColor = vec4(c, gumpal * uTebal * tepi * uK); }` });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), m); q.position.set(C.HX, y, 0); q.renderOrder = 2 + (2 - i) * -0.1; q.layers.set(1); grup.add(q);
  });
  return { grup, u };
}

/** batu prasasti: tujuh baris aksara yang berpijar pelan. */
function texAksara() {
  const w = 34, h = 50, d = new Uint8Array(w * h * 4), rd = rng(77), set = (x: number, y: number) => { if (x > 2 && x < w - 3 && y > 2 && y < h - 3) d.set([255, 255, 255, 255], ((h - 1 - y) * w + x) * 4); };
  for (let i = 0; i < w * h; i++) d[i * 4 + 3] = 255;
  for (let b = 0; b < 6; b++) for (let k = 0; k < 4; k++) { const x = 5 + k * 6 + (b % 2), y = 7 + b * 6, t = Math.floor(rd() * 5); for (let i = 0; i < 4; i++) { set(x, y + i); set(x + (t % 2 ? 3 : 2), y + i); } for (let i = 0; i < 3; i++) set(x + i, y + (t > 2 ? 0 : 3)); if (t === 1) set(x + 1, y - 1); if (t === 3) { set(x + 4, y + 3); set(x + 4, y + 4); } if (rd() < 0.12) break; }
  return finish(w, h, d, true, false);
}

export interface IsiCandi { grup: THREE.Group; air: Air; dian: THREE.Vector3[]; palang: THREE.Object3D; pijar: { value: number }; /** baris aksara yang sedang dibaca, 0..6; di luar itu tidak ada. */ telunjuk: { value: number }; kabut: ReturnType<typeof kabutLembah>; kuntum: THREE.Vector3[] }
export async function bangunCandi(rintang: Halangan, L: Lod, kamera: THREE.PerspectiveCamera, m: BahanBatu, jeda: () => Promise<void>): Promise<IsiCandi> {
  const grup = new THREE.Group(), rumputGrup = new THREE.Group(), B = new Batu(m.pahat), K = kebun(rintang, 5201, (z, x) => C.gelapDepan(x - C.HX, z)), { R, rd } = K, T = RONA, dian: THREE.Vector3[] = [], kuntum: THREE.Vector3[] = [], ty = C.TERAS.t; await jeda();
  const kotak = (x: number, z: number, w: number, d: number) => rintang.tambahKotak(W(x), z, w, d), bulat = (x: number, z: number, r: number) => rintang.tambahBulat(W(x), z, r);

  /* ---- teras, pilar, galeri ---- */
  undakan(B);
  const G = C.PILAR; for (const m of [-1, 1]) { pilarAgung(B, W(m * G.x), G.z, ty, 10.4, true); kotak(m * G.x, G.z, 2.9, 2.9); }
  for (const x of [-6.5, 6.5]) { const g = galeri(B, W(x), -11.85, ty, ["kerawang", "kalpataru", "kerawang"]); kotak(x, -11.75, g.w + 0.5, 1.6); }
  for (const s of [-1, 1]) pilarAgung(B, W(s * 7.9), -17.8, -3.6, 16.6, true, 1.12, true);
  await jeda();

  /* ---- tiang jajar di barat: bayangannya jatuh berbaris di pelataran ---- */
  for (const [z, H, utuh] of [[11.0, 5.6, false], [7.0, 7.4, true], [1.0, 7.4, true], [-3.6, 4.2, false]] as const) { tiang(B, W(-13.4), z, 0, H, utuh); kotak(-13.4, z, 1.6, 1.6); }
  { const x = W(-13.4), y = 8.0; B.halus.balok([x, y + 0.08, 4], [1.3, 0.2, 7.8], 1.1); B.sabuk(B.ukir, 128, [x, y + 0.38, 4], [1.16, 0.4, 7.6], 1.08); B.halus.balok([x, y + 0.66, 4], [1.5, 0.18, 7.9], 1.14); B.medali([x + 0.6, y + 0.4, 4], 1.1, 1); for (let i = 0; i < 7; i++) B.halus.bentuk(new THREE.ConeGeometry(0.2, 0.5, 4).rotateY(Math.PI / 4), mtx([x + 0.4, y + 0.98, 0.7 + i * 1.1]), 1.08); }
  // pasangannya di timur tinggal tunggul-tunggul rendah, jadi lembah di belakangnya tetap terlihat
  for (const [z, H] of [[11.0, 2.3], [7.0, 3.3], [1.0, 3.5], [-3.6, 2.7]] as const) { tiang(B, W(13.4), z, 0, H, false); kotak(13.4, z, 1.6, 1.6); }
  // tangga barat turun ke arah hutan
  for (let i = 0; i < 9; i++) B.halus.balok([W(-15.3 - i * 0.5), -0.16 - i * 0.34, 4], [0.62, 0.34, 2.9], 1.05); for (const s of [-1, 1]) B.andesit.balok([W(-17.2), -1.5, 4 + s * 1.7], [4.6, 3.4, 0.5], 0.95);

  /* ---- gerbang selatan: candi bentar rendah dan palang batu ---- */
  for (const s of [-1, 1]) { const x = W(s * 2.75); B.susun(x, 14.0, -0.1, [[1.7, 0.36, "h"], [1.44, 0.3, "p"], [1.5, 0.1, "h"], [1.24, 0.8, "a"], [1.42, 0.12, "h"], [1.0, 0.4, "a"], [1.16, 0.1, "h"], [0.7, 0.3, "a"], [0.82, 0.1, "h"]]); B.halus.bentuk(putaran([[0, 0], [0.24, 0], [0.2, 0.1], [0.27, 0.22], [0.2, 0.42], [0.08, 0.58], [0, 0.9]], 8), mtx([x, 2.48, 14.0]), 1.12); B.medali([x, 1.02, 14.0 + 0.62], 0.7, 0); kotak(s * 2.75, 14.0, 1.8, 1.8); }
  const pb = new Bak(130, 130), ph = new Bak(64, 64); pb.balok([W(0), 0.42, 13.7], [3.9, 0.7, 0.62], 1.02); ph.balok([W(0), 0.82, 13.7], [4.0, 0.14, 0.78], 1.14).balok([W(0), 0.06, 13.7], [4.0, 0.16, 0.8], 1.06); for (const x of [-1.2, 0, 1.2]) ph.balok([W(x), 0.44, 14.02], [0.4, 0.4, 0.06], 1.16, [0, 0, Math.PI / 4]).balok([W(x), 0.44, 13.38], [0.4, 0.4, 0.06], 1.16, [0, 0, Math.PI / 4]);

  /* ---- langkan di tepi lembah ---- */
  langkan(B, -14.7, -11.6, -14.7, -5.4, 0, [1]); langkan(B, -14.7, -1.6, -14.7, 2.2); langkan(B, -14.7, 5.8, -14.7, 9.6); langkan(B, -12.4, -14.3, -3.0, -14.3); langkan(B, -3.0, -14.3, 3.0, -14.3); langkan(B, 3.0, -14.3, 12.4, -14.3); langkan(B, 14.7, -11.6, 14.7, -5.4, 0, [1]); langkan(B, 14.7, -1.6, 14.7, 9.6); langkan(B, -12.4, 14.6, -4.0, 14.6); langkan(B, 4.0, 14.6, 12.4, 14.6);

  /* ---- stupa, dian batu, prasasti ---- */
  for (const s of [-1, 1]) for (const [x, z, q] of [[9.95, 0.75, 0.96], [5.3, 8.75, 1.0]]) { stupa(B, W(s * x), z, 0, q); bulat(s * x, z, q * 1.05); }
  for (const [x, z] of [[-2.55, 2.0], [2.55, 2.0], [-2.55, 10.6], [2.55, 10.6]]) { dianBatu(B, W(x), 0, z); dian.push(new V(W(x), 1.36, z)); bulat(x, z, 0.3); }
  for (const s of [-1, 1]) { const z = C.PRASASTI.z - 0.35; dianBatu(B, W(s * 1.6), ty, z, 0.8); dian.push(new V(W(s * 1.6), ty + 1.08, z)); bulat(s * 1.6, z, 0.26); }
  const pijar = { value: 0.4 }, telunjuk = { value: -9 }, P = C.PRASASTI; { const x = W(P.x), z = P.z - 0.35, y = B.susun(x, z, ty - 0.05, [[1.9, 0.24, "h"], [1.6, 0.26, "p"], [1.7, 0.09, "h"]], 0.62), s = new THREE.Shape(); s.moveTo(-0.58, 0); s.lineTo(0.58, 0); s.lineTo(0.62, 1.36); s.quadraticCurveTo(0.42, 1.86, 0, 1.96); s.quadraticCurveTo(-0.42, 1.86, -0.62, 1.36); B.halus.bentuk(new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 }), mtx([x, y, z - 0.14]), 1.16, [0.5, 0.5]);
    const m = new THREE.ShaderMaterial({ uniforms: { t: { value: texAksara() }, k: pijar, b: telunjuk }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec2 u; uniform sampler2D t; uniform float k, b; void main(){ float a = texture2D(t, u).r; if (a < 0.5) discard; float d = b - (floor((0.89 - u.y) * 50.0 / 6.0) + clamp((u.x - 0.1) / 0.8, 0.0, 1.0)); float nyala = step(0.0, d) * step(-1.0, b) * exp(-d * 0.62); float n = max(k, nyala * 1.05); gl_FragColor = vec4(mix(vec3(0.10, 0.06, 0.06), vec3(1.7, 1.15, 0.55), n), 0.92); }" }), q = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 1.56), m); q.position.set(x, y + 0.84, z + 0.165); grup.add(q); kotak(P.x, z, 1.9, 1.1); }

  /* ---- sendang kembar ---- */
  const ratnaKecil = putaran([[0, 0], [0.22, 0], [0.26, 0.16], [0.18, 0.34], [0.06, 0.5], [0, 0.66]], 8); batuSendang(B, rintang, (p, s = 1) => B.halus.bentuk(ratnaKecil, mtx(p, [0, 0, 0], s), 1.14));
  const naga = await bacaNaga(B.tex.halus); grup.add(naga); await jeda();

  /* ---- pecahan kecil di kaki tiang dan dinding, sama banyak di kedua sisi ---- */
  { const petakan = [B.andesit, B.halus, B.andesit, B.andesit]; for (const m of [-1, 1]) for (const [x, z, n, r] of [[8.7, -9.8, 6, 0.7], [12.0, 9.0, 7, 0.8], [11.9, -1.5, 7, 0.8], [4.8, 12.7, 6, 0.8], [8.4, -4.9, 4, 0.5]]) for (let i = 0; i < n; i++) { const a = rd() * 6.28, d = Math.sqrt(rd()) * r, s = R(0.12, 0.38), px = m * x + Math.cos(a) * d, pz = z + Math.sin(a) * d; petakan[i % 4].balok([W(px), tinggi(W(px), pz) + s * 0.24, pz], [s * R(1, 1.6), s * 0.7, s], R(0.92, 1.12), [R(-0.3, 0.3), rd() * 3, R(-0.3, 0.3)]); if (s > 0.3) bulat(px, pz, s * 0.5); } }
  await jeda();

  /* ---- lembah: candi jauh, jalan air tua, dan pucuk pohon ---- */
  { const J = new Batu(B.pahat); candiJauh(J, W(-3), -47, -8, 1.35); candiJauh(J, W(-31), -36, -8, 1.15); candiJauh(J, W(24), -42, -8, 0.95); candiJauh(J, W(-46), -10, -8, 1.05); candiJauh(J, W(-15), -58, -8, 1.0); lengkung(J, W(-34), -24, -8, 0.32, 5, 1.0, 1); lengkung(J, W(8), -29, -8, -0.12, 5, 1.05); lengkung(J, W(-29.5), 20, -8, 1.42, 6, 1.0, 1);
    for (const [bk, t] of [[J.andesit, B.tex.andesit], [J.halus, B.tex.halus]] as const) { const m = bk.jala(bahan(t), false); m.receiveShadow = false; grup.add(m); }
    const hias = [T.zaitun, T.teduh, T.jingga, T.hijau, T.kuning]; for (let i = 0; i < 64; i++) { const a = rd() * 6.283, r = R(23, 46), x = Math.cos(a) * r, z = Math.sin(a) * r * 0.95; if (x + z > (r < 32 ? -5 : 3)) continue; tajuk(K, W(x), z, R(7, 11), hias[i % 5]); } }
  await jeda();

  /* ---- pohon kamboja: cabang gemuk bercabang dua, bunga putih kuning di ujungnya ---- */
  const pohonDi: { x: number; z: number; r: number }[] = [];
  const kamboja = (x: number, z: number, h: number, r: number) => { pohonDi.push({ x, z, r }); bulat(x, z, 0.3); K.setanaman(W(x), z, h, () => { const y = tinggi(W(x), z), cab = (p: THREE.Vector3, a: number, naik: number, L: number, t: number, lv: number) => { const q = new V(p.x + Math.cos(a) * L * Math.cos(naik), p.y + Math.sin(naik) * L, p.z + Math.sin(a) * L * Math.cos(naik)); K.tabung([p.clone(), p.clone().lerp(q, 0.5).add(new V(0, -L * 0.07, 0)), q], t, t * 0.72, 7);
        if (lv === 0) { K.gumpal(q.clone().add(new V(0, 0.16, 0)), 0.62, 0.62, 13, rd() < 0.5 ? T.muda : T.hijau, () => (rd() < 0.46 ? [3, 0] : K.lebar()), 0.66, 0.8); kuntum.push(q.clone()); return; } const n = lv > 1 ? 3 : 2; for (let i = 0; i < n; i++) cab(q, a + (i - (n - 1) / 2) * (lv > 1 ? 2.0 : 1.25) + R(-0.25, 0.25), R(0.5, 1.0), L * R(0.68, 0.84), t * 0.7, lv - 1); };
      cab(new V(W(x), y - 0.1, z), R(0, 6), 1.35, h * 0.36, h * 0.056, 3); }); };
  for (const s of [-1, 1]) { kamboja(s * 10.6, 10.4, 3.9, 2.2); kamboja(s * 11.8, -6.8, 4.2, 2.4); }
  // beringin tua yang akarnya memeluk ujung galeri
  { const x = -12.3, z = -11.7; pohonDi.push({ x, z, r: 4 }); K.pohon(W(x), z, 9.6, 3.9, T.zaitun, 150); K.setanaman(W(x), z, 9.6, () => { for (const [a, b, c] of [[1.7, 5.2, 0.5], [2.6, 5.9, 0.1], [0.9, 4.6, 1.1], [3.4, 5.9, 0.7]]) K.tabung([new V(W(x) + 0.2, 4.6, z), new V(W(x + a * 0.6), b + 0.5, z + c), new V(W(x + a), b - 1.4, z + 0.7 + c * 0.3), new V(W(x + a * 1.02), ty + 0.1, z + 1.35)], 0.13, 0.09, 6); }); }
  pohonDi.push({ x: 12.7, z: -12.0, r: 3.8 }); K.pohon(W(12.7), -12.0, 9.2, 3.7, T.jingga, 140); K.pohon(W(-16.6), 13.6, 6.0, 2.4, T.teduh, 90, false);
  // tanaman rambat keemasan di pilar, seperti menempel di batunya
  const rambat = (x: number, z: number, w: number, y0: number, y1: number, muka: number, n: number, rona: Rgb) => { const a = PUTARAN[muka]; for (let i = 0; i < n; i++) { const t = rd(), y = y0 + (y1 - y0) * t, u = (rd() - 0.5) * w * (0.4 + 0.6 * Math.abs(Math.sin(t * 5 + x))), g = R(0.7, 1.12); K.kartu(new V(W(x) + Math.sin(a) * (w / 2 + 0.06) + Math.cos(a) * u, y, z + Math.cos(a) * (w / 2 + 0.06) - Math.sin(a) * u), R(0.34, 0.56), new V(Math.sin(a), 0.4, Math.cos(a)).normalize(), [rona[0] * g, rona[1] * g, rona[2] * g], K.lebar(), 0.5, 0.5); } };
  rambat(-G.x, G.z, 1.34, 7.6, 11.4, 0, 54, T.jingga); rambat(-G.x, G.z, 1.34, 8.4, 11.4, 1, 34, T.jingga); rambat(G.x, G.z, 1.34, 7.4, 11.4, 1, 54, T.kuning); rambat(G.x, G.z, 1.34, 8.4, 11.4, 0, 34, T.jingga); rambat(-13.4, 7, 0.96, 3.4, 8.2, 1, 40, T.zaitun); rambat(-13.4, 1, 0.96, 5.0, 8.4, 0, 26, T.jingga);
  for (const [x, y, z, r, w] of [[-9.9, 6.6, -11.4, 0.7, T.zaitun], [-4.2, 6.3, -11.5, 0.5, T.jingga], [9.9, 6.6, -11.4, 0.7, T.jingga], [4.2, 6.4, -11.5, 0.5, T.muda]] as [number, number, number, number, Rgb][]) K.gumpal(new V(W(x), y, z), r, 0.6, 22, w, K.lebar, 0.6, 0.7);

  /* ---- semak, rumput, dan bunga di tepi yang ubinnya sudah lepas ---- */
  const hias = [T.hijau, T.zaitun, T.muda, T.teduh, T.kuning], jenis = ["daun", "pink", "runcing", "putih", "daun"] as const;
  for (let i = 0, n = 0; i < 900 && n < 56; i++) { const x = R(-15.4, 15.4), z = R(-14.4, 15.2), p = C.pasir(x, z), t = C.tepiLembah(x, z); if (p > 0.18 || t > 0.6 || C.jarakTeras(x, z) < 2 || C.tepiAir(x, z) < 1 || Math.abs(z - 4) < 1.8 && x < 0 || Math.abs(x) < 3 && z > 10 || !rintang.bisa(W(x), z, 0, 0.5) && x < 12 && x > -12 && z < 12.6) continue; n++; K.semak(W(x), z, R(0.3, x + z > 8 ? 0.55 : 0.72), hias[n % 5], jenis[n % 5], Math.abs(x) < 12.6 && z < 13); }
  for (let i = 0, n = 0; i < 500 && n < 38; i++) { const a = R(-2.2, 2.2), r = R(16.2, 21), x = Math.cos(a) * r, z = Math.sin(a) * r; if (x + z < -4 || Math.abs(x) < 3.2) continue; n++; K.semak(W(x), z, R(0.7, 1.25), hias[n % 5], n % 6 === 0 ? "pink" : "daun", false); }
  for (let i = 0, n = 0; i < 16000 && n < 2600; i++) { const x = R(-17, 17), z = R(-16, 17), p = C.pasir(x, z), teras = C.jarakTeras(x, z) < 1.7; if (C.tepiAir(x, z) < 0.6 || C.tepiLembah(x, z) > 2.2 || (teras ? rd() > 0.012 : p > 0.42 && rd() > 0.035)) continue; const r = rd(), j = r < 0.76 ? Math.floor(rd() * 4) : r < 0.9 ? 7 : r < 0.95 ? 6 : 11, g = R(0.7, 0.98); n++; K.helai(W(x), z, (j === 7 ? R(0.45, 0.8) : R(0.24, 0.48)) * (p > 0.42 ? 0.72 : 1), j, [g * 1.04, g, g * 0.84]); }
  { const mB = bahanBatu(), o = new THREE.Object3D(), titik: [number, number, number][] = []; for (let i = 0; i < 90; i++) { const x = R(-15, 15), z = R(-14, 15); if (C.pasir(x, z) > 0.3 || C.tepiLembah(x, z) > 1.5 || C.jarakTeras(x, z) < 1.8) continue; titik.push([x, z, 0.08 + rd() ** 3 * 0.42]); } ([[31, 0.7], [32, 0.6]] as const).forEach(([s, g], k) => grup.add(L.sebar([3, 1, 0].map((q) => bongkah(s, g, q)), mB, titik.filter((_, i) => i % 2 === k).map(([a, b, q]) => { o.position.set(W(a), tinggi(W(a), b) + q * 0.14, b); o.rotation.set(R(-0.16, 0.16), rd() * 6.3, R(-0.16, 0.16)); o.scale.set(q * 1.5, q * 1.3, q * 1.4); o.updateMatrix(); const c = R(1, 1.3); return { m: o.matrix.clone(), c: new THREE.Color(c, c * 0.97, c * 0.92) }; })))); }
  // teratai di petirtaan
  { const k = C.KOLAM, ter = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m = new THREE.MeshLambertMaterial({ map: texTeratai(), alphaTest: 0.5, side: THREE.DoubleSide }), t = [-1, 1].flatMap((m) => ([[1.4, 0.1, 0.6], [1.1, 0.62, 0.44], [1.5, 1.0, 0.4], [-1.45, 0.5, 0.52], [-1.2, 1.0, 0.4], [-1.5, -0.3, 0.4]] as const).map(([a, b, s]): [number, number, number] => [m * (k.x + a), b, s])), im = new THREE.InstancedMesh(ter, m, t.length), o = new THREE.Object3D(); t.forEach(([a, b, s], i) => { o.position.set(W(a), AIR + 0.03, k.z + b); o.rotation.y = rd() * 6; o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (i % 2 === 0) K.daunRumput(new V(W(a), AIR - 0.02, k.z + b), new V(KANAN.x * 0.5, 0, KANAN.z * 0.5), 0.5, 10, [1.08, 1.02, 1]); }); im.receiveShadow = true; grup.add(im); }
  await jeda();

  /* ---- lantai, air, dan jala ---- */
  const tanah = await catCandi(rintang, pohonDi, jeda), lantai = new THREE.Mesh(bidang(C), new THREE.MeshStandardMaterial({ map: tanah.map, normalMap: tanah.normal, normalScale: new THREE.Vector2(0.95, 0.95), roughness: 0.92 })); lantai.receiveShadow = true;
  K.selesai(grup, rumputGrup, L); rumputGrup.traverse((q) => q.layers.set(1)); grup.add(lantai, rumputGrup);
  const pasang = (bk: Bak, m: THREE.Material) => { if (bk.geos.length) grup.add(bk.jala(m)); }, t = B.tex, batu = bahanCandi, mAnd = m.andesit, mHal = m.halus, mRel = m.relief;
  pasang(B.andesit, mAnd); pasang(B.halus, mHal); pasang(B.sulur, batu(t.sulur, 0.2)); pasang(B.padma, batu(t.padma, 0.24)); pasang(B.ukir, batu(t.ukir, 0.24)); pasang(B.stupa, batu(t.stupa, 0.3)); pasang(B.undak, batu(t.undak, 0.24)); pasang(B.relief, mRel);
  const palang = new THREE.Group(); palang.add(pb.jala(mAnd), ph.jala(mHal)); grup.add(palang);
  const k = C.KOLAM, air = buatAir(kamera, { nama: "AirCandi", lx: W(-k.x - k.a) - 0.5, lz: k.z - k.b - 0.5, lw: (k.x + k.a) * 2 + 1, lh: k.b * 2 + 1, dasar: (x, z) => dasarKolam(x - C.HX, z), darat: (x, z) => C.tepiAir(x - C.HX, z) > -0.22 && z > k.z - k.b + 0.3, juram: [k.x, k.z - k.b + 0.4], kembar: C.HX, arus: "vec2(0.0, 0.10)", terjun: false, bidang: [(k.x + k.a) * 2, k.b * 2, C.HX, k.z] }); air.grup.add(airBerundak(air)); grup.add(air.grup);
  const kabut = kabutLembah(); grup.add(kabut.grup);
  return { grup, air, dian, palang, pijar, telunjuk, kabut, kuntum };
}
/** lampu batu bersumbu: tiang kecil, cawan, dan apinya digambar tiap frame. */
function dianBatu(B: Batu, x: number, y: number, z: number, S = 1) { B.susun(x, z, y - 0.04, [[0.66 * S, 0.2 * S, "h"], [0.5 * S, 0.12 * S, "a"], [0.3 * S, 0.5 * S, "h"], [0.44 * S, 0.1 * S, "h"]]); B.halus.bentuk(putaran([[0, 0], [0.16, 0], [0.13, 0.08], [0.3, 0.24], [0.34, 0.3], [0.24, 0.3], [0, 0.22]], 8), mtx([x, y + 0.88 * S, z], [0, 0, 0], S), 1.12); }
export interface BahanBatu { pahat: Pahatan; andesit: THREE.Material; halus: THREE.Material; relief: THREE.Material }
/** AMBANG di reruntuhan hutan: tiang kanan disambung, balok bermedali teratai dipasang kembali, dan di lubangnya ada cahaya sore dari seberang. */
export function ambang(m: BahanBatu) {
  const B = new Batu(m.pahat), A = AMBANG, x = A.x + HX_HUTAN, z = -9.6, grup = new THREE.Group(), u = { uT: { value: 0 } };
  for (let i = 0; i < 4; i++) { const y = (A.y / 4) * (i + 1); B.halus.balok([x, y / 2 - 0.06, -8.36 - i * 0.225], [1.72 - i * 0.08, y + 0.12, 0.27], 1.12); }
  B.halus.balok([x + 0.88, 1.62, z], [0.5, 1.2, 0.58], 1.08).balok([x + 0.88, 2.13, z], [0.72, 0.2, 0.78], 1.12).balok([x - 0.87, 2.13, z], [0.76, 0.22, 0.8], 1.12);
  B.halus.balok([x, 2.32, z], [2.66, 0.2, 0.86], 1.12); B.sabuk(B.ukir, 128, [x, 2.56, z], [2.4, 0.3, 0.74], 1.08); B.halus.balok([x, 2.78, z], [2.8, 0.16, 0.94], 1.14); B.andesit.balok([x + 0.06, 3.0, z], [1.7, 0.3, 0.7], 1).balok([x - 0.1, 3.24, z], [1.0, 0.22, 0.56], 1.04, [0, 0.06, 0]); B.medali([x, 2.62, z + 0.42], 0.86, 0, 1.14);
  for (const s of [-1.15, 1.2]) B.halus.bentuk(new THREE.ConeGeometry(0.17, 0.44, 4).rotateY(Math.PI / 4), mtx([x + s, 3.06, z + 0.14]), 1.1);
  const mu = bahan(B.tex.ukir); grup.add(B.andesit.jala(m.andesit), B.halus.jala(m.halus), B.ukir.jala(mu), B.relief.jala(m.relief));
  const cahaya = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 1.5), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 u; uniform float uT; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec2 p = (floor(u * vec2(40.0, 48.0)) + 0.5) / vec2(40.0, 48.0); float t = min(min(p.x, 1.0 - p.x) * 5.0, (1.0 - p.y) * 5.0), a = n(p * vec2(4.0, 5.0) + vec2(0.0, -uT * 0.35)) * 0.6 + n(p * vec2(9.0, 11.0) + vec2(uT * 0.2, -uT * 0.6)) * 0.4, k = smoothstep(0.0, 1.0, t);
        vec3 c = mix(vec3(0.95, 0.46, 0.16), vec3(1.55, 1.18, 0.66), clamp(k * 0.7 + (a - 0.45) * 0.9, 0.0, 1.0)); gl_FragColor = vec4(c, 0.55 + 0.4 * k); }` })); cahaya.position.set(x, A.y + 0.74, z - 0.05); cahaya.layers.set(1); grup.add(cahaya);
  return { grup, u };
}

/** BANGUNAN kampung: tembok, tebing, tangga, jembatan, rumah genteng, gapura, dan perabot. Balok digabung per bahan; genteng satu-satu tapi ter-instance. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { bannerTex, brickTex, hx, rng, vnoise, type Tex } from "../textures";
import { spriteMaterial, type Sheet } from "../sprite";
import { PPU, texBatang, texBatik, texGenteng, texJendela, texKali, texKayu, texLampion, texPintu, texPlester, redamLumut, texLempeng, texTebing, texTunggul, texUkir } from "./cat";
import { tembus, alam } from "./angin";
import { menyingkir, tandai, penyingkir, type Gedung, type Lod } from "./lod";
import { ARAH, JAUH, JEMBATAN, L1, L2, lengkung, LUAR, TANGGA1, TANGGA2, TEPI1, TEPI2, tepiAir, WILAYAH1, WILAYAH2, X0, X1, Z0, Z1, tinggi0, type Halangan, type P2 } from "./denah";

type V = [number, number, number];
const UP = new THREE.Vector3(0, 1, 0);
export const bahan = (t: Tex, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, roughness: 0.92, metalness: 0, vertexColors: true, ...extra });
const cetakPolos = (t: THREE.Texture, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, alphaTest: 0.5, ...extra });

/** kumpulan geometri satu bahan. UV memakai koordinat dunia, jadi piksel di semua benda sama besar. */
export class Bak {
  geos: THREE.BufferGeometry[] = [];
  constructor(private w: number, private h: number, private rd = rng(5)) {}
  static dari(t: Tex) { return new Bak(t.w, t.h); }
  private cat(g: THREE.BufferGeometry, tint: number) {
    if (!g.attributes.color) g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(tint), 3));
    return g;
  }
  /** `sisi` = gelapnya muka tegak dibanding muka atas; `putar` = serat kayu melintang. */
  balok(c: V, s: V, tint = 1, rot: V = [0, 0, 0], geser = this.rd() * 8, sisi = 1, putar = false) {
    const g = new THREE.BoxGeometry(...s), uv = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const nx = Math.abs(n.getX(i)) > 0.5, ny = Math.abs(n.getY(i)) > 0.5, x = p.getX(i) + c[0], y = p.getY(i) + c[1], z = p.getZ(i) + c[2];
      const a = (((nx ? z : x) + geser) * PPU) / this.w, b = (((ny ? z : y) + geser * 0.37) * PPU) / this.h; uv.setXY(i, putar ? b : a, putar ? a : b);
      const k = tint * (ny ? (n.getY(i) > 0 ? 1.12 : 0.5) : (p.getY(i) < 0 ? 0.66 : 1) * sisi); col.set([k, k, k], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    if (rot[0] || rot[1] || rot[2]) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)));
    this.geos.push(g.translate(...c)); return this;
  }
  /** bentuk bebas; `ulang` = berapa petak tekstur melintang dan memanjang. */
  bentuk(g: THREE.BufferGeometry, m: THREE.Matrix4, tint = 1, ulang: [number, number] = [1, 1]) {
    if (g.index) g = g.toNonIndexed(); else g = g.clone();
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ulang[0], uv.getY(i) * ulang[1]);
    this.geos.push(this.cat(g.applyMatrix4(m), tint)); return this;
  }
  tambah(g: THREE.BufferGeometry) { this.geos.push(this.cat(g, 1)); return this; }
  /** `gedung` diisi = tiap potong ikut menyingkir bersama bangunannya (bahannya harus `menyingkir`). */
  jala(mat: THREE.Material, bayang = true, gedung?: Gedung[]) {
    const m = new THREE.Mesh(mergeGeometries(this.geos.map((g) => { const q = g.index ? g.toNonIndexed() : g; return gedung ? tandai(q, gedung) : q; })), mat);
    m.castShadow = bayang; m.receiveShadow = true; return m;
  }
}
const mtx = (p: V, r: V = [0, 0, 0], s: V | number = 1) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
/** permukaan parametrik dengan normal datar. */
function lembar(nu: number, nv: number, f: (u: number, v: number) => V, uvf: (u: number, v: number) => [number, number], warna: (u: number, v: number) => number = () => 1, datar = false) {
  const p: number[] = [], t: number[] = [], c: number[] = [];
  const q = (i: number, j: number) => { const u = i / nu, v = j / nv, k = warna(u, v); p.push(...f(u, v)); t.push(...uvf(u, v)); c.push(k, k, k); };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { q(i, j); q(i + 1, j); q(i + 1, j + 1); q(i, j); q(i + 1, j + 1); q(i, j + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(t, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
  g.computeVertexNormals(); void datar; return g;
}

/* ---------- genteng ---------- */
class Genteng {
  isi: { m: THREE.Matrix4; c: THREE.Color }[] = []; tutup: { m: THREE.Matrix4; c: THREE.Color }[] = [];
  /** tiap atap berdiri sendiri supaya rinciannya bisa mengikuti jaraknya ke kamera. */
  private atap: { x: number; z: number; isi: Genteng["isi"]; tutup: Genteng["tutup"] }[] = [];
  mulai(x: number, z: number) { this.isi = []; this.tutup = []; this.atap.push({ x, z, isi: this.isi, tutup: this.tutup }); }
  private rd = rng(77);
  private warna() { const k = 0.8 + this.rd() * 0.42, tua = this.rd() < 0.1 ? 0.62 : 1; return new THREE.Color(k * tua, k * tua * (0.94 + this.rd() * 0.12), k * tua); }
  /** satu bidang atap: e = arah keluar, W0/W1 setengah lebar di bawah/atas, D0/D1 jarak dari poros di bawah/atas. */
  bidang(c: V, e: P2, W0: number, W1: number, D0: number, D1: number, h: number, naik: number, vMaks = 1, dasar?: Bak, kayu?: Bak) {
    const f: P2 = [-e[1], e[0]]; // arah melintang
    const prof = (v: number) => v * (0.6 + 0.4 * v), W = (v: number) => W0 + (W1 - W0) * v, D = (v: number) => D0 + (D1 - D0) * v;
    const P = (u: number, v: number, turun = 0): V => { const x = u * W(v), d = D(v); return [c[0] + f[0] * x + e[0] * d, c[1] + h * prof(v) + naik * Math.abs(u) ** 4 * (1 - v) ** 2 - turun, c[2] + f[1] * x + e[1] * d]; };
    const S = 0.235, R = 0.27, L = Math.hypot(D0 - D1, h) * vMaks, nv = Math.max(2, Math.round(L / R)), nx = Math.floor(W0 / S);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3();
    for (let j = 0; j < nv; j++) for (let i = -nx; i <= nx; i++) {
      const v = ((j + 0.05) / nv) * vMaks, w = W(v), px = i * S; if (Math.abs(px) > w - 0.06) continue;
      const u = px / w; a.set(...P(u, v)); b.set(...P(Math.max(-1, Math.min(1, px / W(v + 0.02))), v + 0.02)); y.subVectors(b, a).normalize();
      x.set(...P(Math.min(1, u + 0.02), v)).sub(b.set(...P(Math.max(-1, u - 0.02), v))).normalize(); z.crossVectors(x, y).normalize(); if (z.y < 0) z.negate(); x.crossVectors(y, z); // punggung genteng selalu ke langit
      // bibir bawah sedikit terangkat: tiap baris punya bayangan sendiri
      const m = new THREE.Matrix4().makeBasis(x, y, z).setPosition(a), g = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.1 + (this.rd() - 0.5) * 0.05, 0, (this.rd() - 0.5) * 0.07));
      this.isi.push({ m: m.multiply(g), c: this.warna() });
    }
    dasar?.tambah(lembar(14, 6, (u, v) => P(u * 2 - 1, v * vMaks, 0.03), (u, v) => [u * 6, v * 3], () => 0.4));
    // lisplang: papan di bibir atap
    kayu?.tambah(lembar(16, 1, (u, v) => { const q = P(u * 2 - 1, 0, 0.02 + (1 - v) * 0.13); return [q[0] - e[0] * 0.02, q[1], q[2] - e[1] * 0.02]; }, (u, v) => [u * W0, v * 0.12], () => 0.85));
    return P;
  }
  /** bubungan sepanjang garis. `ujung` = ukel terangkat di awal garis. */
  bubung(titik: V[], lebar = 1, ujung = true) {
    const a = new THREE.Vector3(), y = new THREE.Vector3(), x = new THREE.Vector3(), z = new THREE.Vector3();
    const jalan: THREE.Vector3[] = []; let sisa = 0;
    for (let i = 1; i < titik.length; i++) { const p = new THREE.Vector3(...titik[i - 1]), q = new THREE.Vector3(...titik[i]), L = p.distanceTo(q); for (let d = sisa; d < L; d += 0.25) jalan.push(p.clone().lerp(q, d / L)); sisa = (sisa - L) % 0.25; if (sisa < 0) sisa += 0.25; }
    jalan.forEach((p, i) => {
      y.subVectors(jalan[Math.min(jalan.length - 1, i + 1)], jalan[Math.max(0, i - 1)]).normalize(); x.crossVectors(y, UP).normalize(); z.crossVectors(x, y); a.copy(p).addScaledVector(z, 0.05);
      const k = lebar * (ujung && i < 3 ? 1.12 : 1);
      this.tutup.push({ m: new THREE.Matrix4().makeBasis(x.clone().multiplyScalar(k), y, z.clone().multiplyScalar(k)).setPosition(a), c: this.warna().multiplyScalar(1.12) });
    });
    if (ujung && jalan.length > 1) { const p = jalan[0], d = p.clone().sub(jalan[1]).setY(0).normalize(); x.crossVectors(d, UP).normalize(); for (let i = 1; i <= 3; i++) { const t = i * 0.42; y.copy(d).multiplyScalar(Math.cos(t)).addScaledVector(UP, Math.sin(t)); z.crossVectors(x, y).negate(); this.tutup.push({ m: new THREE.Matrix4().makeBasis(x.clone().multiplyScalar(lebar * (1.05 - i * 0.2)), y.clone(), z.clone().multiplyScalar(-lebar * (1.05 - i * 0.2))).setPosition(p.clone().addScaledVector(d, i * 0.13).add(new THREE.Vector3(0, i * i * 0.028 + 0.03, 0))), c: this.warna().multiplyScalar(1.15) }); } }
  }
  jala(L: Lod) {
    const t = texGenteng(), mat = new THREE.MeshStandardMaterial({ map: t.map, roughness: 0.36, metalness: 0.0, side: THREE.DoubleSide }), grup = new THREE.Group();
    menyingkir(tembus(mat), true);
    const bentuk = (r: number, p: number, seg: number) => { const g = new THREE.CylinderGeometry(r * 0.9, r, p, seg, 1, true, -Math.PI / 2, Math.PI); g.translate(0, p / 2 - 0.03, 0); g.scale(1, 1, 0.82); return g; };
    const G = [6, 3, 2].map((q) => [bentuk(0.125, 0.33, q), bentuk(0.17, 0.3, q)]);
    for (const a of this.atap) {
      const milik = G.map((g) => g.map((q) => tandai(q.clone(), GEDUNG, a)));
      const tingkat = G.map(() => new THREE.Group());
      [a.isi, a.tutup].forEach((isi, j) => { let dasar: THREE.InstancedMesh | undefined; if (!isi.length) return; milik.forEach((g, i) => {
        const im = new THREE.InstancedMesh(g[j], mat, isi.length); im.castShadow = im.receiveShadow = true;
        // letak dan warna genteng dipakai bersama oleh ketiga tingkat
        if (dasar) { im.instanceMatrix = dasar.instanceMatrix; im.instanceColor = dasar.instanceColor; } else { isi.forEach((q, k) => { im.setMatrixAt(k, q.m); im.setColorAt(k, q.c); }); dasar = im; } im.computeBoundingSphere(); tingkat[i].add(im); }); });
      L.tingkat(tingkat, a.x, a.z); grup.add(...tingkat);
    }
    return grup;
  }
}

/** bangunan yang menyingkir utuh saat menghalangi pandangan. Tembok belakang candi dihitung per ruas, jadi hanya bagian tengahnya yang membuka. */
const GEDUNG: Gedung[] = [
  { x0: -5.25, x1: 1.85, z0: -8.4, z1: -3.0, lantai: L1, puncak: L1 + 6.2 }, { x0: 10.8, x1: 16.6, z0: -7.0, z1: -1.4, lantai: L1, puncak: L1 + 4.4 }, { x0: 14.2, x1: 19, z0: -12.3, z1: -8.2, lantai: L2, puncak: L2 + 3.5 },
  { x0: 4.75, x1: 10.45, z0: -13.4, z1: -11.3, lantai: L2, puncak: L2 + 7 }, { x0: 0.8, x1: 4.75, z0: -13.4, z1: -11.3, lantai: L2, puncak: L2 + 2.8 }, { x0: 10.45, x1: 14.4, z0: -13.4, z1: -11.3, lantai: L2, puncak: L2 + 2.8 },
  ...Array.from({ length: 9 }, (_, i) => ({ x0: -1.8 + i * 2.6, x1: 0.8 + i * 2.6, z0: -18.5, z1: -16.8, lantai: L2, puncak: L2 + 3.6 })),
  ...([[1.4, -21, 1.25], [14, -22, 1.5], [7.6, -26, 2.1], [20.5, -18.5, 1]] as const).map(([x, z, s]) => ({ x0: x - 2.5 * s, x1: x + 2.5 * s, z0: z - 2.3 * s, z1: z + 2.3 * s, lantai: L2, puncak: L2 + 10 * s })),
];

/* ---------- lampion & pintu yang bergerak ---------- */
export interface Ayun { g: THREE.Object3D; s: number; k: number }
export interface Bangunan {
  grup: THREE.Group;
  /** arca mengikuti arah kamera; bangunan yang menghalangi pandangan menyingkir. */
  toleh: (az: number, dt: number) => void;
  /** benda gantung yang ikut angin. */
  gantung: Ayun[];
  /** cahaya jendela, lampion, dan lampu batu: 0..1 dari sore ke malam. */
  nyala: (k: number) => void;
  daun: [THREE.Group, THREE.Group];
  /** celah cahaya di balik pintu gapura. */
  celah: THREE.ShaderMaterial;
  api: THREE.Vector3; obor: THREE.Vector3[]; lampu: THREE.Vector3[]; asap: THREE.Vector3[];
  kain: { value: number }[];
  /** kepala Kala di ambang gapura. */
  kala: ReturnType<typeof spriteMaterial>;
  /** tempat sulur dan rumput menjuntai: [x, y, z, putaran]. */
  sulur: [number, number, number, number][];
  tebing: P2[];
}

export function bangun(sheets: Record<string, Sheet>, rintang: Halangan, L: Lod): Bangunan {
  const rd = rng(42), R = (a: number, b: number) => a + rd() * (b - a), grup = new THREE.Group();
  const ANDESIT = ["#2e2b38", "#494450", "#6a6163", "#8c8075", "#ad9f8a", "#ccbda0", "#e8dbbc"].map(hx), BATA = ["#4c2a2e", "#703c36", "#944f40", "#b2664c", "#ca8160", "#de9f7c", "#efc3a0"].map(hx);
  const tKali = texKali(), tBata = redamLumut(brickTex(3, 256, 16, 0.24, ANDESIT)), tMerah = redamLumut(brickTex(8, 128, 8, 0.12, BATA)), tLem = texLempeng(), tUkir = texUkir(), tPles = texPlester(), tKayu = texKayu(), tHalus = texKayu(9, 16), tTeb = texTebing(), tBat = texBatang();
  const lem = Bak.dari(tLem), kali = Bak.dari(tKali), bata = Bak.dari(tBata), merah = Bak.dari(tMerah), ukir = Bak.dari(tUkir), ples = Bak.dari(tPles), kayu = Bak.dari(tKayu), balok = Bak.dari(tHalus), tebing = Bak.dari(tTeb), batang = Bak.dari(tBat);
  const gt = new Genteng(), gantung: Ayun[] = [], lampu: THREE.Vector3[] = [], asap: THREE.Vector3[] = [], sulur: Bangunan["sulur"] = [], obor: THREE.Vector3[] = [], kain: { value: number }[] = [];

  /* ---- tanah tiap tingkat ---- */
  // (bahannya dipasang di peta.ts: satu lukisan untuk semuanya)

  /* ---- tembok lurus dengan panel ukir, tiang, dan batu penutup ---- */
  const tembok = (x0: number, x1: number, z: number, y0: number, y1: number, isi: Bak, lubang: P2[] = []) => {
    isi.balok([(x0 + x1) / 2, (y0 + y1 - 0.5) / 2, z - 0.24], [x1 - x0, y1 - 0.5 - y0, 0.6], 0.92, [0, 0, 0], 0);
    isi.balok([(x0 + x1) / 2, y0 + 0.16, z + 0.1], [x1 - x0, 0.36, 0.24], 0.86, [0, 0, 0], 3);
    ukir.balok([(x0 + x1) / 2, y1 - 0.3, z - 0.2], [x1 - x0, 0.5, 0.62], 1, [0, 0, 0], 0);
    lem.balok([(x0 + x1) / 2, y1 - 0.58, z - 0.16], [x1 - x0, 0.1, 0.66], 1.05);
    for (let x = x0; x < x1 - 0.1;) { const w = Math.min(R(0.5, 0.86), x1 - x); if (!lubang.some(([a, b]) => x + w > a && x < b)) lem.balok([x + w / 2, y1 + 0.03 + R(-0.015, 0.025), z - 0.12 + R(-0.02, 0.02)], [w - 0.025, 0.16, 0.6], R(0.95, 1.3), [0, R(-0.02, 0.02), 0]); x += w; }
    for (let x = x0 + 0.24; x < x1; x += 3.05) {
      if (lubang.some(([a, b]) => x > a - 0.3 && x < b + 0.3)) continue;
      lem.balok([x, (y0 + y1) / 2 + 0.06, z + 0.02], [0.42, y1 - y0 + 0.24, 0.36], 0.9).balok([x, y1 + 0.24, z - 0.06], [0.54, 0.12, 0.54], 1.25).balok([x, y1 + 0.34, z - 0.06], [0.34, 0.1, 0.34], 1.2);
    }
  };
  /** pagar batu rendah yang sebagian sudah runtuh. */
  const pagar = (x0: number, x1: number, z: number, y: number, baris = 2) => {
    for (let j = 0; j < baris; j++) for (let x = x0 + j * 0.24 + R(0, 0.1); x < x1 - j * 0.2;) { const w = R(0.36, 0.62); if (x + w > x1 - j * 0.16 + 0.1) break; lem.balok([x + w / 2, y + 0.12 + j * 0.22, z + R(-0.025, 0.025)], [w - 0.02, 0.215, 0.34], R(0.98, 1.34), [0, R(-0.04, 0.04), R(-0.015, 0.015)]); x += w; }
    rintang.tambahKotak((x0 + x1) / 2, z, x1 - x0, 0.3);
  };
  tembok(-2.3, TANGGA1.x0 - 0.02, 0.6, -1.5, L1, kali); tembok(TANGGA1.x1 + 0.02, X1 + LUAR, 0.6, -1.5, L1, kali);
  tembok(2.7, X1 + LUAR, -6.8, L1, L2, bata, [[TANGGA2.x0 - 0.1, TANGGA2.x1 + 0.1]]);
  pagar(-1.9, 0.3, 0.28, L1, 2); pagar(0.75, 1.75, 0.28, L1, 1); pagar(5.4, 7.9, 0.28, L1, 2); pagar(9.3, 10.6, 0.28, L1, 3); pagar(11.4, 13.6, 0.28, L1, 1); pagar(14.2, 17.2, 0.28, L1, 2);
  pagar(3.1, 5.6, -7.1, L2, 2); pagar(9.6, 12.6, -7.1, L2, 1); pagar(13, 16.4, -7.1, L2, 2);
  for (const [x, z, y] of [[-1.5, 0.72, L1], [0.9, 0.72, L1], [5.9, 0.72, L1], [8.6, 0.72, L1], [12.2, 0.72, L1], [15.6, 0.72, L1], [4.2, -6.62, L2], [11.2, -6.62, L2], [15, -6.62, L2]]) sulur.push([x, y + 0.08, z, 0]);

  /* ---- tebing alami ---- */
  const cadas = (p: P2[], y0: number, y1: number, s: number) => {
    const t: { x: number; z: number; nx: number; nz: number; l: number }[] = []; let l = 0;
    for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i], L = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(L / 0.36)); for (let k = i === 1 ? 0 : 1; k <= n; k++) t.push({ x: a + ((c - a) * k) / n, z: b + ((d - b) * k) / n, nx: (d - b) / L, nz: -(c - a) / L, l: l + (L * k) / n }); l += L; }
    for (let i = 1; i < t.length - 1; i++) { const a = t[i - 1], b = t[i + 1], q = t[i]; q.nx = (a.nx + q.nx + b.nx) / 3; q.nz = (a.nz + q.nz + b.nz) / 3; }
    const nv = Math.round((y1 - y0) / 0.34), H = nv + 2;
    tebing.tambah(lembar(t.length - 1, H, (u, v) => {
      const q = t[Math.round(u * (t.length - 1))], j = Math.round(v * H), k = Math.min(1, j / nv), y = y0 + (y1 - y0) * k;
      const b = Math.floor(vnoise(q.l * 0.8 + s, y * 1.3 + s, 512, 3) * 5) / 5, kecil = vnoise(q.l * 2.6, y * 2.8 + s, 512, 6) - 0.5;
      let o = 0.1 + (1 - k) * 0.5 + b * 0.55 + kecil * 0.26, yy = y + kecil * 0.12;
      if (j === nv) { o = 0.14 + b * 0.24; yy = y1 - 0.05; } if (j === nv + 1) { o = 0.05 + b * 0.16; yy = y1 + 0.05; } if (j === nv + 2) { o = -0.34; yy = y1 + 0.012; }
      return [q.x + q.nx * o, yy, q.z + q.nz * o];
    }, (u, v) => { const q = t[Math.round(u * (t.length - 1))]; return [(q.l * PPU) / 256, ((y0 + (y1 - y0) * v) * PPU) / 256]; }, (u, v) => (v > nv / H ? 1.25 : 0.5 + 0.62 * v)));
    return t;
  };
  const tb1 = cadas(TEPI1.slice(1), -1.7, L1, 2), tb2 = cadas(TEPI2.slice(1).filter(([x]) => x > -7), L1 - 0.1, L2, 9), tb3 = cadas(TEPI2.filter(([x]) => x <= -6.9), -1.7, L2, 17);
  for (const [t, y] of [[tb1, L1], [tb2, L2], [tb3, L2]] as const) t.forEach((q, i) => { if (i % 4 === 2 && rd() < 0.62) sulur.push([q.x + q.nx * 0.46, y + 0.06, q.z + q.nz * 0.46, Math.atan2(q.nx, q.nz)]); });

  /* ---- tangga ---- */
  const undak = (k: typeof TANGGA1, y0: number, y1: number, n: number) => {
    const w = k.x1 - k.x0, cx = (k.x0 + k.x1) / 2, d = (k.z1 - k.z0) / n, t = (y1 - y0) / n;
    for (let i = 0; i < n; i++) {
      const y = y0 + t * (i + 1), z = k.z1 - d * (i + 0.5);
      // badan anak tangga mundur sedikit dan gelap, papan injaknya menonjol dan terang: undakannya terbaca dari jauh
      lem.balok([cx, y - 0.07 - t / 2 - 0.12, z + 0.02], [w, t + 0.2, d], 0.62, [0, 0, 0], R(0, 8), 0.72);
      for (let x = k.x0; x < k.x1 - 0.05;) { let q = Math.min(R(0.6, 1.15), k.x1 - x); if (k.x1 - x - q < 0.3) q = k.x1 - x; lem.balok([x + q / 2, y - 0.045 + R(-0.008, 0.008), z + 0.035], [q - 0.022, 0.09, d + 0.075], R(1.02, 1.36), [0, 0, 0], R(0, 8), 1.12); x += q; }
      if (y0 > 1) lem.balok([cx, (y0 + y) / 2 - 0.3, z], [w, y - y0, d], 0.6);
    }
  };
  undak(TANGGA1, 0.14, L1, 11); undak(TANGGA2, L1, L2, 13);
  for (const x of [TANGGA1.x0 - 0.16, TANGGA1.x1 + 0.16]) {
    kali.balok([x, 0.75, -1.05], [0.3, 2.3, 3.3], 0.85);
    for (let z = -2.6; z < 0.5; z += 0.62) lem.balok([x, L1 + 0.05, z + 0.3], [0.42, 0.18, 0.6], R(1.05, 1.28), [0, R(-0.02, 0.02), 0]);
    rintang.tambahKotak(x, -1.05, 0.34, 3.4);
  }
  const mir = Math.atan2(L2 - L1, TANGGA2.z1 - TANGGA2.z0), pj = Math.hypot(L2 - L1, TANGGA2.z1 - TANGGA2.z0);
  for (const x of [TANGGA2.x0 - 0.2, TANGGA2.x1 + 0.2]) {
    ukir.balok([x, (L1 + L2) / 2 + 0.05, -5.2], [0.34, 0.5, pj], 1, [mir, 0, 0], 0); lem.balok([x, (L1 + L2) / 2 + 0.34, -5.2], [0.46, 0.14, pj + 0.1], 1.2, [mir, 0, 0]);
    for (let i = 0; i < 6; i++) bata.balok([x, L1 + (i * 0.34) / 2, -3.9 - i * 0.52], [0.34, i * 0.34 + 0.1, 0.52], 0.86);
    lem.balok([x, L1 + 0.42, -3.36], [0.56, 0.9, 0.56], 1.0).balok([x, L1 + 0.92, -3.36], [0.7, 0.14, 0.7], 1.25).balok([x, L2 + 0.35, -7.0], [0.5, 0.74, 0.5], 1.06).balok([x, L2 + 0.78, -7.0], [0.62, 0.12, 0.62], 1.25);
    rintang.tambahKotak(x, -5.1, 0.42, 4.0);
  }

  /* ---- jembatan kayu ---- */
  const J = JEMBATAN, jx = (J.x0 + J.x1) / 2, jw = J.x1 - J.x0;
  for (let z = J.z0 + 0.12; z < J.z1; z += 0.245) { const y = lengkung(z), m = Math.atan((lengkung(z - 0.1) - lengkung(z + 0.1)) / 0.2); kayu.balok([jx + R(-0.05, 0.05), y - 0.045 + R(-0.012, 0.012), z], [jw + R(0.02, 0.18), 0.09, 0.225], R(1.25, 1.95), [m, R(-0.02, 0.02), 0], R(0, 8), 0.7, true); }
  for (const x of [J.x0 - 0.02, J.x1 + 0.02]) {
    const tg = [J.z1 - 0.1, 2.9, 1.7, J.z0 + 0.25];
    tg.forEach((z, i) => { const y = lengkung(z); balok.balok([x, y + 0.1 - (i % 3 ? 0.5 : 0), z], [0.15, i % 3 ? 1.9 : 1.1, 0.15], 1.05); balok.balok([x, y + 0.67 + (i % 3 ? 0 : 0), z], [0.21, 0.07, 0.21], 1.4); });
    for (let i = 1; i < tg.length; i++) { const a = tg[i - 1], b = tg[i], ya = lengkung(a), yb = lengkung(b); for (const h of [0.5, 0.26]) balok.balok([x, (ya + yb) / 2 + h, (a + b) / 2], [0.07, 0.07, Math.hypot(a - b, ya - yb)], 1.2, [Math.atan2(yb - ya, a - b), 0, 0]); }
    rintang.tambahKotak(x, (J.z0 + J.z1) / 2, 0.1, J.z1 - J.z0);
  }

  /* ---- atap limasan ---- */
  const limas = (cx: number, y: number, cz: number, a: number, b: number, r: number, h: number, naik: number, vM = 1, muka = [0, 1, 2]) => {
    gt.mulai(cx, cz); const c: V = [cx, y, cz], bd = kayu, F = gt.bidang(c, [0, 1], a, r, b, 0, h, naik, vM, bd, balok);
    if (muka.includes(1)) gt.bidang(c, [-1, 0], b, 0, a, r, h, naik, vM, bd, balok); if (muka.includes(2)) gt.bidang(c, [1, 0], b, 0, a, r, h, naik, vM, bd, balok);
    bd.tambah(lembar(8, 4, (u, v) => { const x = (u * 2 - 1) * (a + (r - a) * v * vM), z = -b * (1 - v * vM); return [cx - x, y + h * v * vM * (0.6 + 0.4 * v * vM), cz + z]; }, (u, v) => [u * 4, v * 2], () => 0.4));
    for (const s of [-1, 1]) { const g: V[] = []; for (let i = 0; i <= 14; i++) { const q = F(s, (i / 14) * vM); g.push(q); } gt.bubung(g, 1); }
    if (vM === 1) { const t = y + h + 0.04; gt.bubung([[cx - r, t, cz], [cx + r, t, cz]], 1.15, false); gt.bubung([[cx + r + 0.05, t, cz], [cx + r - 0.3, t, cz]], 1.15); gt.bubung([[cx - r - 0.05, t, cz], [cx - r + 0.3, t, cz]], 1.15); }
  };
  const lathe = (p: P2[], seg = 12) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), seg);
  const mustaka = lathe([[0, 0], [0.2, 0.02], [0.13, 0.1], [0.2, 0.2], [0.24, 0.3], [0.15, 0.42], [0.07, 0.48], [0.11, 0.56], [0.03, 0.68], [0, 0.86]], 8);
  const tanahLiat = new THREE.MeshStandardMaterial({ color: "#a8502e", roughness: 0.6, flatShading: true, vertexColors: true }), liat: THREE.BufferGeometry[] = [];
  const liatIn = (g: THREE.BufferGeometry, m: THREE.Matrix4, w = "#ffffff") => { const q = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m), c = new THREE.Color(w), n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); q.setAttribute("color", new THREE.BufferAttribute(a, 3)); q.deleteAttribute("uv"); liat.push(q); };

  /* ---- rumah ---- */
  const jen = texJendela(), mPintu = cetakPolos(texPintu(), { roughness: 0.7 }), mJen = cetakPolos(jen.map, { emissive: "#ffffff", emissiveMap: jen.nyala, emissiveIntensity: 1.6 });
  const tempel = (g: THREE.PlaneGeometry, m: THREE.Material, p: V, ry = 0) => { const q = new THREE.Mesh(g, m); q.position.set(...p); q.rotation.y = ry; q.receiveShadow = true; grup.add(q); return q; };
  const gJen = new THREE.PlaneGeometry(31 / PPU, 31 / PPU), gPin = new THREE.PlaneGeometry(40 / PPU, 62 / PPU);
  const dinding = (cx: number, cz: number, y: number, w: number, d: number, h: number) => {
    bata.balok([cx, y + 0.2, cz], [w + 0.22, 0.42, d + 0.22], 1.05); bata.balok([cx, y + 0.43, cz], [w + 0.3, 0.09, d + 0.3], 1.28);
    ples.balok([cx, y + 0.42 + (h - 0.42) / 2, cz], [w, h - 0.42, d], 1.5, [0, 0, 0], 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) balok.balok([cx + (sx * w) / 2, y + 0.4 + (h - 0.4) / 2, cz + (sz * d) / 2], [0.2, h - 0.4, 0.2], 1.05);
    for (const yy of [h - 0.08, 0.56]) { balok.balok([cx, y + yy, cz + d / 2 + 0.02], [w, 0.14, 0.1], 0.95); for (const s of [-1, 1]) balok.balok([cx + (s * w) / 2 + s * 0.02, y + yy, cz], [0.1, 0.14, d], 0.9); }
    rintang.tambahKotak(cx, cz, w + 0.3, d + 0.3);
  };
  const kusen = (x: number, y: number, z: number, w: number, h: number) => { balok.balok([x, y + h / 2 + 0.05, z], [w + 0.42, 0.14, 0.2], 1.3).balok([x, y + h / 2 + 0.14, z + 0.02], [w + 0.6, 0.07, 0.28], 1.5).balok([x, y - h / 2 - 0.04, z], [w + 0.3, 0.1, 0.2], 1.15); for (const s of [-1, 1]) balok.balok([x + s * (w / 2 + 0.05), y, z - 0.02], [0.12, h + 0.08, 0.14], 1.1); };
  const pintu = (x: number, y: number, z: number) => { tempel(gPin, mPintu, [x, y + 62 / 64, z + 0.03]); kusen(x, y + 0.98, z, 1.25, 1.94); bata.balok([x, y - 0.02, z + 0.3], [1.7, 0.16, 0.56], 1.3).balok([x, y + 0.03, z + 0.14], [1.5, 0.2, 0.3], 1.3); };
  const jendela = (x: number, y: number, z: number, ry = 0) => { tempel(gJen, mJen, [x + Math.sin(ry) * 0.04, y, z + Math.cos(ry) * 0.04], ry); if (!ry) kusen(x, y, z - 0.02, 0.97, 0.97); lampu.push(new THREE.Vector3(x + Math.sin(ry) * 0.5, y, z + Math.cos(ry) * 0.5)); };
  /** sisi kanan bangunan ikut terlihat dari kamera isometrik: jendela berkusen, tiang, dan palang. */
  const kusenSisi = (x: number, y: number, z: number, w: number, h: number, s0 = 1) => { balok.balok([x, y + h / 2 + 0.05, z], [0.2, 0.14, w + 0.42], 1.3).balok([x + 0.02 * s0, y + h / 2 + 0.14, z], [0.28, 0.07, w + 0.6], 1.5).balok([x, y - h / 2 - 0.04, z], [0.2, 0.1, w + 0.3], 1.15); for (const s of [-1, 1]) balok.balok([x - 0.02 * s0, y, z + s * (w / 2 + 0.05)], [0.14, h + 0.08, 0.12], 1.1); };
  const jendelaSisi = (x: number, y: number, z: number, s = 1) => { jendela(x, y, z, (s * Math.PI) / 2); kusenSisi(x, y, z, 0.97, 0.97, s); };

  { // rumah utama: limasan tumpang
    const x = -1.7, z = -5.7, w = 5.3, d = 3.5, h = 2.3, y = L1, f = z + d / 2;
    dinding(x, z, y, w, d, h);
    pintu(x, y + 0.08, f + 0.02); jendela(x - 1.75, y + 1.32, f + 0.02); jendela(x + 1.75, y + 1.32, f + 0.02);
    for (const s of [-0.95, 0.95]) balok.balok([x + s, y + 0.4 + (h - 0.4) / 2, f + 0.02], [0.13, h - 0.4, 0.1], 1);
    jendelaSisi(x + w / 2 + 0.02, y + 1.32, z + 0.2); jendelaSisi(x - w / 2 - 0.02, y + 1.32, z + 0.2, -1); for (const s of [-0.75, 1.15]) balok.balok([x + w / 2 + 0.02, y + 0.4 + (h - 0.4) / 2, z + s], [0.1, h - 0.4, 0.13], 1); for (let i = -4; i <= 4; i++) balok.balok([x + w / 2 + 0.55, y + h - 0.02, z + i * 0.42], [0.8, 0.1, 0.09], 0.9, [0, 0, -0.12]);
    limas(x, y + h + 0.02, z, w / 2 + 0.85, d / 2 + 0.9, 1.0, 2.1, 0.34, 0.6);
    const y2 = y + h + 0.02 + 2.1 * 0.6 * 0.84; // leher tumpang
    balok.balok([x, y2 + 0.2, z], [3.5, 0.9, 2.1], 0.8); for (let i = -4; i <= 4; i++) balok.balok([x + i * 0.4, y2 + 0.3, z + 1.07], [0.1, 0.5, 0.08], 1.35); for (let i = -2; i <= 2; i++) balok.balok([x + 1.77, y2 + 0.3, z + i * 0.4], [0.08, 0.5, 0.1], 1.35); ples.balok([x + 1.71, y2 + 0.3, z], [0.1, 0.44, 2.0], 0.9); ples.balok([x, y2 + 0.3, z + 1.0], [3.4, 0.44, 0.1], 0.9);
    limas(x, y2 + 0.52, z, 2.55, 1.75, 1.05, 1.55, 0.3);
    for (const s of [-1, 1]) liatIn(mustaka, mtx([x + s * 1.05, y2 + 2.1, z], [0, 0, 0], 0.8), "#ffd9b0"); liatIn(mustaka, mtx([x, y2 + 2.12, z], [0, 0, 0], 1.25), "#ffe2b8");
    for (let i = -7; i <= 7; i++) balok.balok([x + i * 0.46, y + h - 0.02, f + 0.55], [0.09, 0.1, 0.8], 0.9, [0.12, 0, 0]);
    asap.push(new THREE.Vector3(x + 1.6, y2 + 0.4, z - 0.8));
  }
  { // warung: atap pelana menghadap kolam, tenda kain di depan
    const x = 13.7, z = -4.6, w = 4.2, d = 2.9, h = 2.0, y = L1, f = z + d / 2;
    dinding(x, z, y, w, d, h); jendela(x - 1.35, y + 1.25, f + 0.02); jendelaSisi(x + w / 2 + 0.02, y + 1.15, z + 0.1); jendelaSisi(x - w / 2 - 0.02, y + 1.15, z + 0.1, -1);
    const c: V = [x, y + h + 0.02, z], b = d / 2 + 0.75, a = w / 2 + 0.75;
    gt.mulai(x, z); for (const s of [-1, 1] as const) gt.bidang(c, [s, 0], b, b, a, 0, 1.95, 0.16, 1, kayu, balok);
    const prof = (v: number) => c[1] + 1.95 * v * (0.6 + 0.4 * v) + 0.16 * (1 - v) ** 2;
    for (const s of [-1, 1]) { const g: V[] = []; for (let i = 0; i <= 12; i++) g.push([x + s * a * (1 - i / 12), prof(i / 12) + 0.03, z + b]); gt.bubung(g, 1.05); }
    gt.bubung([[x, prof(1) + 0.05, z + b + 0.1], [x, prof(1) + 0.05, z - b]], 1.2);
    const seg = new THREE.Shape(); seg.moveTo(-w / 2, 0); seg.lineTo(w / 2, 0); seg.lineTo(0, 1.55); const sg = new THREE.ShapeGeometry(seg); const uv = sg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.5, uv.getY(i) * 0.5); kayu.bentuk(sg, mtx([x, y + h, f + 0.02]), 0.95);
    balok.balok([x, y + h + 0.66, f + 0.06], [0.14, 1.4, 0.1], 1.3).balok([x, y + h + 0.5, f + 0.06], [2.6, 0.12, 0.1], 1.3); liatIn(mustaka, mtx([x, prof(1) + 0.02, z + b], [0, 0, 0], 0.9), "#ffd9b0");
    // tenda dan meja dagangan
    const tz = f + 1.05, tx = x + 0.75; for (const s of [-1, 1]) balok.balok([tx + s * 1.25, y + 0.85, tz], [0.1, 1.7, 0.1], 1.2);
    const td = tempel(new THREE.PlaneGeometry(2.8, 1.3, 1, 1), cetakPolos(texBatik(1), { side: THREE.DoubleSide }), [tx, y + 1.86, f + 0.52]); td.rotation.x = -Math.PI / 2 + 0.34; td.castShadow = true;
    kayu.balok([tx, y + 0.62, f + 0.62], [2.4, 0.09, 0.72], 1.5).balok([tx, y + 0.3, f + 0.9], [2.3, 0.56, 0.06], 1.1); rintang.tambahKotak(tx, f + 0.6, 2.6, 0.9);
    const buah = new THREE.IcosahedronGeometry(0.085, 1); for (const [bx, warna] of [[-0.85, "#ffb02e"], [-0.25, "#e8402c"], [0.4, "#9ccc3a"], [0.95, "#d86a1c"]] as const) { liatIn(lathe([[0, 0], [0.2, 0], [0.27, 0.15], [0.24, 0.16]], 9), mtx([tx + bx, y + 0.67, f + 0.62]), "#d8a860"); for (let i = 0; i < 9; i++) liatIn(buah, mtx([tx + bx + R(-0.15, 0.15), y + 0.82 + (i > 5 ? 0.09 : 0), f + 0.62 + R(-0.13, 0.13)]), new THREE.Color(warna).multiplyScalar(R(1.1, 1.9)).getStyle()); }
  }
  { // lumbung kecil di belakang kiri, setengah tertutup: hanya atapnya yang bicara
    const x = 16.6, z = -10.2, y = L2; dinding(x, z, y, 3.2, 2.4, 1.7); limas(x, y + 1.7, z, 2.35, 1.95, 0.7, 1.7, 0.3); jendela(x - 0.3, y + 1.05, z + 1.22); jendelaSisi(x + 1.62, y + 1.0, z); jendelaSisi(x - 1.62, y + 1.0, z, -1);
  }

  /* ---- gapura candi ---- */
  const GX = 7.6, GZ = -12.4, gy = L2, susun = (x: number, z: number, y: number, t: [number, number, number][], pojok = 0.12) => { let q = y; t.forEach(([w, h, d], i) => { (i % 2 ? bata : i % 4 === 2 ? merah : ukir).balok([x, q + h / 2, z], [w, h, d], i % 2 ? 1.05 : 1.12, [0, 0, 0], x); if (i % 2 === 0 && i > 1) for (const sx of [-1, 1]) bata.balok([x + sx * (w / 2 - pojok * 0.6), q + h + 0.1, z + d / 2 - pojok * 0.6], [pojok, 0.26, pojok], 1.3).balok([x + sx * (w / 2 - pojok * 0.6), q + h + 0.28, z + d / 2 - pojok * 0.6], [pojok * 0.55, 0.14, pojok * 0.55], 1.4); q += h; }); return q; };
  const ratna = lathe([[0, 0], [0.24, 0], [0.2, 0.1], [0.27, 0.22], [0.2, 0.42], [0.08, 0.58], [0.05, 0.8], [0, 0.98]], 8), rat = (x: number, y: number, z: number, s = 1) => bata.bentuk(ratna, mtx([x, y, z], [0, 0.39, 0], s), 1.25);
  for (const s of [-1, 1]) {
    const x = GX + s * 1.95;
    rat(x, susun(x, GZ, gy, [[1.7, 0.42, 1.6], [1.36, 1.5, 1.26], [1.6, 0.26, 1.5], [1.2, 0.5, 1.1], [1.42, 0.2, 1.3], [0.98, 0.42, 0.9], [1.16, 0.17, 1.06], [0.72, 0.36, 0.66], [0.84, 0.14, 0.78]]), GZ);
    merah.balok([x, gy + 1.18, GZ + 0.62], [0.76, 1.1, 0.1], 1.2); ukir.balok([x, gy + 1.18, GZ + 0.66], [0.4, 0.62, 0.1], 1.25);
    // sayap tembok rendah berundak
    for (let i = 0; i < 3; i++) { const w = 1.3, xx = x + s * (1.4 + i * 1.28), h = 2.1 - i * 0.42; bata.balok([xx, gy + h / 2, GZ], [w, h, 0.8], 1); ukir.balok([xx, gy + h + 0.08, GZ], [w + 0.08, 0.3, 0.94], 1.1); bata.balok([xx + s * 0.5, gy + h + 0.32, GZ + 0.3], [0.16, 0.3, 0.16], 1.3); }
    rintang.tambahKotak(x + s * 1.6, GZ, 5.0, 1.7);
  }
  bata.balok([GX, gy + 0.07, GZ + 0.2], [2.7, 0.16, 1.7], 1.25); ukir.balok([GX, gy + 2.86, GZ], [2.7, 0.44, 1.2], 1.15); merah.balok([GX, gy + 3.2, GZ], [2.9, 0.26, 1.1], 1.1);
  rat(GX, susun(GX, GZ, gy + 3.3, [[3.2, 0.2, 1.4], [2.4, 0.62, 1.04], [2.7, 0.18, 1.2], [1.8, 0.46, 0.9], [2.05, 0.16, 1.04], [1.2, 0.4, 0.76], [1.4, 0.14, 0.86], [0.7, 0.34, 0.56], [0.84, 0.12, 0.66]]), GZ, 1.25);
  const kala = spriteMaterial(sheets.kala), km = sheets.kala.meta; kala.u.uCell.value.set(0, 0, 1, 1); kala.u.uNear.value = 0; kala.u.uGlow.value = 0.5;
  const kMesh = new THREE.Mesh(new THREE.PlaneGeometry(km.w / 52, km.h / 52), kala); kMesh.position.set(GX, gy + 3.55, GZ + 0.78); grup.add(kMesh);
  const daunP: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(), p = new Bak(tKayu.w, tKayu.h); p.balok([-s * 0.63, 1.27, 0], [1.24, 2.52, 0.12], 1.1); for (const yy of [0.3, 1.27, 2.24]) p.balok([-s * 0.63, yy, 0.07], [1.2, 0.12, 0.06], 1.6); for (const xx of [0.14, 1.12]) p.balok([-s * xx, 1.27, 0.07], [0.12, 2.4, 0.06], 1.5);
    g.add(p.jala(bahan(tKayu)));
    const e = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 6, 12), new THREE.MeshStandardMaterial({ color: "#e8b048", roughness: 0.35, metalness: 0.5 })); e.position.set(-s * 1.0, 1.25, 0.13); g.add(e);
    g.position.set(GX + s * 1.26, gy + 0.12, GZ + 0.14); g.name = "utuh"; grup.add(g); daunP.push(g);
  }
  const celah = new THREE.ShaderMaterial({ uniforms: { k: { value: 0 }, t: { value: 0 } }, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 u; uniform float k, t; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){ vec2 p = floor(u * vec2(80.0, 82.0)) / 80.0; float a = n(p * 5.0 + vec2(0.0, -t * 1.6)) * 0.6 + n(p * 13.0 + vec2(t, -t * 3.0)) * 0.4; float r = 1.0 - length((p - vec2(0.5, 0.42)) * vec2(1.4, 1.0)); vec3 c = mix(vec3(0.01, 0.05, 0.07), vec3(0.18, 1.5, 1.3), smoothstep(0.35, 0.8, a * r + r * 0.35)); c += vec3(1.6, 2.4, 2.2) * smoothstep(0.62, 1.0, a * r + 0.25); gl_FragColor = vec4(mix(vec3(0.004, 0.01, 0.016), c, k), 1.0); }` });
  const cm = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.7), celah); cm.position.set(GX, gy + 1.4, GZ - 0.1); grup.add(cm);
  // sepasang arca penjaga
  const am = sheets.arca.meta, arca: { q: THREE.Mesh; m: ReturnType<typeof spriteMaterial>; k: number }[] = [];
  for (const s of [-1, 1]) {
    const m = spriteMaterial(sheets.arca), g = new THREE.PlaneGeometry(am.w / PPU, am.h / PPU).translate((am.w / 2 - am.ox) / PPU, (am.oy - am.h / 2) / PPU, 0), q = new THREE.Mesh(g, m); m.u.uCell.value.set(0, 1 - ((s > 0 ? 2 : 0) + 1) / 8, 1, 1 / 8); m.u.uNear.value = 0.3;
    q.position.set(GX + s * 3.5, gy + 0.42, GZ + 1.7); q.rotation.set(-0.4, ARAH, 0, "YXZ"); q.scale.setScalar(0.86); grup.add(q); arca.push({ q, m, k: s > 0 ? 2 : 0 });
    bata.balok([GX + s * 3.5, gy + 0.2, GZ + 1.7], [1.3, 0.44, 1.1], 1.1); ukir.balok([GX + s * 3.5, gy + 0.36, GZ + 1.72], [1.36, 0.16, 1.16], 1.2); rintang.tambahKotak(GX + s * 3.5, GZ + 1.7, 1.3, 1.1);
    const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.9, 2, 6), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); c.castShadow = true; c.position.set(GX + s * 3.5, gy + 1.2, GZ + 1.7); grup.add(c);
    // obor
    const ox = GX + s * 2.0, oz = GZ + 3.0; bata.balok([ox, gy + 0.3, oz], [0.44, 0.62, 0.44], 1.05).balok([ox, gy + 0.64, oz], [0.58, 0.1, 0.58], 1.25); bata.bentuk(lathe([[0, 0], [0.16, 0], [0.13, 0.12], [0.3, 0.3], [0.32, 0.36], [0.2, 0.34]], 8), mtx([ox, gy + 0.68, oz]), 1.1); obor.push(new THREE.Vector3(ox, gy + 1.05, oz)); rintang.tambahBulat(ox, oz, 0.3);
  }

  /* ---- kompleks candi di latar ---- */
  const candi = (x: number, z: number, y: number, s: number) => { let q = y; for (const [w, h] of [[4.6, 0.7], [4.0, 2.4], [4.7, 0.4], [3.5, 1.1], [4.0, 0.3], [2.7, 0.95], [3.1, 0.26], [1.9, 0.8], [2.2, 0.22], [1.1, 0.7]]) { (h < 0.5 ? ukir : bata).balok([x, q + (h * s) / 2, z], [w * s, h * s, w * s * 0.9], 1); if (h < 0.5) for (let i = -2; i <= 2; i++) bata.balok([x + (i * w * s) / 4.4, q + h * s + 0.2 * s, z + w * s * 0.43], [0.26 * s, 0.44 * s, 0.26 * s], 1.25); q += h * s; } rat(x, q, z, 2.4 * s); };
  for (let x = -0.5; x < X1 + 1; x += 2.6) { const a = Math.abs(x - GX) < 2; if (!a) { bata.balok([x, L2 + 1.5, -17.6], [2.6, 3.0, 1.2], 0.95, [0, 0, 0], 0); ukir.balok([x, L2 + 3.1, -17.6], [2.7, 0.42, 1.5], 1.1, [0, 0, 0], 0); bata.balok([x + 1.1, L2 + 3.5, -17.3], [0.5, 0.5, 0.5], 1.25); } }
  candi(1.4, -21, L2, 1.25); candi(14, -22, L2, 1.5); candi(7.6, -26, L2, 2.1); candi(20.5, -18.5, L2, 1.0);

  /* ---- perabot ---- */
  const silinder = (r: number, L: number, seg = 10) => new THREE.CylinderGeometry(r, r * 1.05, L, seg, 1, false), tung = texTunggul(), mTung = cetakPolos(tung);
  const kayuBulat = (x: number, y: number, z: number, r: number, L: number, ry: number, rx = 0) => { batang.bentuk(silinder(r, L), new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, Math.PI / 2, "YXZ"))), 1.35, [Math.max(1, Math.round(r * 3.5)), L / 2]); for (const s of [-1, 1]) { const m = tempel(new THREE.PlaneGeometry(r * 2.04, r * 2.04), mTung, [x + Math.cos(ry) * s * (L / 2 + 0.012), y, z - Math.sin(ry) * s * (L / 2 + 0.012)], ry + (s * Math.PI) / 2); m.castShadow = false; } };
  const tunggul = (x: number, y: number, z: number, r: number, h: number) => { batang.bentuk(silinder(r, h), mtx([x, y + h / 2, z]), 1.35, [Math.round(r * 5), h]); const m = tempel(new THREE.PlaneGeometry(r * 2, r * 2), mTung, [x, y + h + 0.012, z]); m.rotation.x = -Math.PI / 2; rintang.tambahBulat(x, z, r); };
  const peti = (x: number, y: number, z: number, s: number, ry = 0) => { kayu.balok([x, y + s / 2, z], [s, s, s], 1.2, [0, ry, 0]); for (const yy of [0.06, s - 0.06]) balok.balok([x, y + yy, z], [s + 0.05, 0.1, s + 0.05], 1.35, [0, ry, 0]); };
  const guci = lathe([[0, 0], [0.2, 0], [0.33, 0.2], [0.36, 0.38], [0.27, 0.58], [0.16, 0.66], [0.21, 0.74], [0.18, 0.75], [0.12, 0.66]], 12), gentong = (x: number, y: number, z: number, s: number, w = "#ffffff") => { liatIn(guci, mtx([x, y, z], [0, rd() * 6, 0], s), w); rintang.tambahBulat(x, z, 0.3 * s); };
  const lampuBatu = (x: number, y: number, z: number) => { bata.balok([x, y + 0.08, z], [0.5, 0.18, 0.5], 1.05).balok([x, y + 0.42, z], [0.2, 0.56, 0.2], 1.1).balok([x, y + 0.74, z], [0.46, 0.1, 0.46], 1.2).balok([x, y + 1.12, z], [0.56, 0.1, 0.56], 1.25).balok([x, y + 1.21, z], [0.34, 0.1, 0.34], 1.2); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bata.balok([x + a * 0.16, y + 0.93, z + b * 0.16], [0.08, 0.3, 0.08], 1.1); const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.2), mLampu); m.position.set(x, y + 0.9, z); grup.add(m); lampu.push(new THREE.Vector3(x, y + 0.92, z)); rintang.tambahBulat(x, z, 0.24); };
  const mLampu = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.0, 0.3) });
  lampuBatu(J.x0 - 0.62, 0, 4.35); lampuBatu(J.x1 + 0.62, 0, 4.35); lampuBatu(5.62, L1, -3.68); lampuBatu(-5.0, L1, -2.3);

  // perkemahan: api, tungku, kayu duduk, lentera di tunggul
  const ax = -7.4, az = 6.5, api = new THREE.Vector3(ax, 0.12, az);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; bata.balok([ax + Math.cos(a) * 0.5, 0.07, az + Math.sin(a) * 0.42], [R(0.2, 0.28), R(0.16, 0.24), R(0.18, 0.24)], R(0.8, 1.2), [R(-0.3, 0.3), a, R(-0.3, 0.3)]); }
  for (let i = 0; i < 5; i++) batang.bentuk(silinder(0.055, 0.7, 6), new THREE.Matrix4().makeTranslation(ax, 0.13, az).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, i * 1.256, 1.2, "YXZ"))).multiply(new THREE.Matrix4().makeTranslation(0, 0.2, 0)), 0.7, [1, 0.4]);
  for (const s of [-1, 1]) for (const k of [-1, 1]) balok.balok([ax + s * 0.74 + k * 0.07 * s, 0.62, az + k * 0.17], [0.07, 1.34, 0.07], 1.1, [k * 0.27, 0, s * 0.05]);
  balok.balok([ax, 1.2, az], [1.8, 0.07, 0.07], 1.3);
  const panci = new THREE.Group(), pm = new THREE.Mesh(lathe([[0, 0], [0.18, 0.02], [0.25, 0.14], [0.22, 0.28], [0.27, 0.32], [0.2, 0.3]], 12), new THREE.MeshStandardMaterial({ color: "#4a4a54", roughness: 0.4, metalness: 0.7 })); pm.position.y = -0.62; pm.castShadow = true; const tali = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.34, 0.02), pm.material); tali.position.y = -0.17; panci.add(pm, tali); panci.position.set(ax, 1.18, az); grup.add(panci); gantung.push({ g: panci, s: 1.3, k: 0.35 });
  rintang.tambahBulat(ax, az, 0.75); asap.push(new THREE.Vector3(ax, 1.0, az));
  kayuBulat(-9.9, 0.27, 5.2, 0.27, 2.6, 0.22); rintang.tambahKotak(-9.9, 5.2, 2.6, 0.5); kayuBulat(-9.6, 0.24, 8.3, 0.24, 1.7, -0.42); rintang.tambahKotak(-9.6, 8.3, 1.6, 0.7); kayuBulat(-5.3, 0.24, 8.4, 0.24, 1.5, 0.35); rintang.tambahKotak(-5.3, 8.4, 1.5, 0.6);
  { // batang berongga
    const g = new THREE.CylinderGeometry(0.5, 0.58, 1.9, 12, 1, true), d = new THREE.CylinderGeometry(0.4, 0.46, 1.9, 12, 1, true), m = new THREE.Matrix4().makeTranslation(-13.3, 0.42, 10.5).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, -0.95, Math.PI / 2, "YXZ")));
    batang.bentuk(g, m, 1.35, [2, 1]); const dl = new THREE.Mesh(d, new THREE.MeshBasicMaterial({ color: "#0d0806", side: THREE.BackSide })); dl.applyMatrix4(m); grup.add(dl); const rg = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.54, 12), mTung); rg.position.set(-13.3 + Math.cos(-0.95) * 0.955, 0.42, 10.5 + Math.sin(0.95) * 0.955); rg.rotation.y = Math.PI / 2 - 0.95; grup.add(rg); rintang.tambahBulat(-13.3, 10.5, 0.95);
  }
  const lenteraKaca = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.7, 0.7) }), logam = new THREE.MeshStandardMaterial({ color: "#b9a98a", roughness: 0.35, metalness: 0.75 });
  const lentera = (x: number, y: number, z: number, s = 1) => { const g = new THREE.Group(), c = (r0: number, r1: number, h: number, yy: number, m: THREE.Material) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 10), m); q.position.y = yy; q.castShadow = m === logam; g.add(q); }; c(0.15, 0.18, 0.09, 0.05, logam); c(0.12, 0.13, 0.26, 0.22, lenteraKaca); c(0.05, 0.16, 0.12, 0.41, logam); const r = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.015, 5, 12), logam); r.position.y = 0.55; g.add(r); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.28, 0.02), logam); b.position.set(Math.cos(i * 1.57) * 0.13, 0.22, Math.sin(i * 1.57) * 0.13); g.add(b); } g.position.set(x, y, z); g.scale.setScalar(s); grup.add(g); lampu.push(new THREE.Vector3(x, y + 0.24, z)); };
  tunggul(-3.6, 0, 8.7, 0.42, 0.56); lentera(-3.6, 0.57, 8.7, 1.25); lentera(-10.9, 0.0, 9.3);
  // bekal: karung, tong, keranjang
  const karung = lathe([[0, 0], [0.26, 0.02], [0.32, 0.18], [0.24, 0.4], [0.1, 0.5], [0.15, 0.58], [0, 0.56]], 10); liatIn(karung, mtx([-4.5, 0, 9.3], [0, 0, 0.1]), "#e6c48e"); liatIn(karung, mtx([-5.05, 0, 9.55], [0.2, 1, -0.1], 0.82), "#d2a870"); rintang.tambahBulat(-4.7, 9.4, 0.42);
  const tong = lathe([[0, 0], [0.27, 0], [0.33, 0.35], [0.27, 0.7], [0, 0.7]], 12); batang.bentuk(tong, mtx([-4.25, 0.33, 10.0], [0, 0.3, Math.PI / 2]), 1.5, [3, 1]);
  { // gerobak Gani
    const x = -1.5, z = 7.8, m = new THREE.MeshStandardMaterial({ color: "#7a4a2c", roughness: 0.8 }); kayu.balok([x, 0.66, z], [1.9, 0.1, 1.0], 1.3); for (const s of [-1, 1]) kayu.balok([x, 0.86, z + s * 0.5], [1.9, 0.34, 0.07], 1.25); for (const s of [-1, 1]) kayu.balok([x + s * 0.93, 0.86, z], [0.07, 0.34, 1.0], 1.15); for (const s of [-1, 1]) balok.balok([x - 1.5, 0.52, z + s * 0.36], [1.3, 0.08, 0.08], 1.3, [0, 0, 0.16]);
    for (const [zz, xx, rx] of [[z + 0.6, x + 0.2, 0], [z - 0.6, x + 0.2, 0]] as const) { const r = new THREE.Group(), t = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.055, 6, 16), m); t.castShadow = true; r.add(t); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 0.05), m); b.rotation.z = (i * Math.PI) / 4; r.add(b); } r.position.set(xx, 0.5, zz); r.rotation.x = rx; grup.add(r); }
    peti(x + 0.4, 0.72, z, 0.5, 0.2); liatIn(karung, mtx([x - 0.35, 0.7, z + 0.05], [0, 0, 0.1], 0.9), "#d9b680"); rintang.tambahKotak(x, z, 2.1, 1.35); balok.balok([x - 1.9, 0.24, z], [0.08, 0.5, 0.08], 1);
  }
  peti(1.95, L1, -4.6, 0.72, 0.1); peti(2.5, L1, -5.3, 0.6, -0.2); peti(1.98, L1 + 0.72, -4.65, 0.5, 0.4); rintang.tambahKotak(2.15, -4.9, 1.4, 1.5); peti(16.6, L1, -3.2, 0.66, 0.2); rintang.tambahBulat(16.6, -3.2, 0.45);
  gentong(-4.55, L1, -3.35, 1.15); gentong(-5.1, L1, -3.9, 0.85, "#e8c8a0"); gentong(11.1, L1, -2.75, 1.05); gentong(10.6, L1, -3.3, 0.8, "#d8b090"); gentong(5.7, L2, -7.9, 1, "#e0c0a0"); gentong(-1.2, 0, 3.9, 0.9);
  { // sumur beratap
    const x = 9.6, z = -0.95, y = L1; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; for (let j = 0; j < 3; j++) bata.balok([x + Math.cos(a + j * 0.26) * 0.62, y + 0.13 + j * 0.23, z + Math.sin(a + j * 0.26) * 0.62], [0.2, 0.22, 0.34], R(0.95, 1.25), [0, -a - j * 0.26, 0]); } const air = new THREE.Mesh(new THREE.CircleGeometry(0.55, 14), new THREE.MeshStandardMaterial({ color: "#0c2a30", roughness: 0.12 })); air.rotation.x = -Math.PI / 2; air.position.set(x, y + 0.42, z); grup.add(air);
    for (const s of [-1, 1]) balok.balok([x + s * 0.78, y + 0.95, z], [0.12, 1.9, 0.12], 1.15); balok.balok([x, y + 1.42, z], [1.5, 0.09, 0.09], 1.3); limas(x, y + 1.82, z, 1.15, 0.72, 0.62, 0.62, 0.14); const e = new THREE.Group(), b = new THREE.Mesh(lathe([[0, 0], [0.12, 0], [0.16, 0.24], [0.13, 0.24]], 9), new THREE.MeshStandardMaterial({ color: "#8a5a34", roughness: 0.8 })); b.position.y = -0.72; b.castShadow = true; const t = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.5, 0.02), b.material); t.position.y = -0.25; e.add(b, t); e.position.set(x + 0.2, y + 1.4, z); grup.add(e); gantung.push({ g: e, s: 1.0, k: 0.7 }); rintang.tambahBulat(x, z, 0.78);
  }
  // kain jemuran batik
  const kainMat = (t: THREE.Texture, amp: number) => { const u = { value: 0 }, m = new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, alphaTest: 0.5, roughness: 0.95 }); m.onBeforeCompile = (s) => { s.uniforms.uT = u; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", `#include <begin_vertex>\n{ float k = 1.0 - uv.y; vec4 w = modelMatrix * vec4(position, 1.0); transformed.z += (sin(uT * 1.9 + w.x * 1.7 + k * 2.6) * ${amp.toFixed(3)} + ${(amp * 0.7).toFixed(3)}) * k; transformed.x += sin(uT * 1.3 + w.x + k * 3.0) * ${(amp * 0.25).toFixed(3)} * k; }`); }; kain.push(u); return m; };
  { const z = -3.95, x0 = 9.4, x1 = 11.0; void z; void x0; void x1; }
  { const y = L2, z = -8.35; for (const x of [9.9, 13.7]) { balok.balok([x, y + 0.9, z], [0.1, 1.8, 0.1], 1.2); balok.balok([x, y + 1.74, z], [0.36, 0.07, 0.07], 1.3); rintang.tambahBulat(x, z, 0.12); } balok.balok([11.8, y + 1.7, z], [3.8, 0.025, 0.025], 1.4); const g = new THREE.PlaneGeometry(1.1, 0.95, 4, 6).translate(0, -0.47, 0); [10.6, 11.85, 13.05].forEach((x, i) => { const m = new THREE.Mesh(g, kainMat(texBatik(i), 0.13)); m.position.set(x, y + 1.7, z + 0.02); m.castShadow = true; grup.add(m); }); rintang.tambahKotak(11.8, z, 3.6, 0.25); }
  // panji batik di gapura
  { const m = kainMat(bannerTex(), 0.12), g = new THREE.PlaneGeometry(0.62, 1.9, 2, 8).translate(0, -0.95, 0); for (const s of [-1, 1]) { const q = new THREE.Mesh(g, m); q.position.set(GX + s * 4.7, gy + 3.0, GZ + 0.95); q.castShadow = true; grup.add(q); balok.balok([GX + s * 4.7, gy + 1.6, GZ + 0.88], [0.1, 3.2, 0.1], 1.2).balok([GX + s * 4.7, gy + 3.02, GZ + 0.92], [0.8, 0.06, 0.06], 1.35); rintang.tambahBulat(GX + s * 4.7, GZ + 0.88, 0.15); } }

  /* ---- untaian lampion ---- */
  const mLp = new THREE.MeshStandardMaterial({ map: texLampion(), emissive: "#ff5a28", emissiveIntensity: 0.75, roughness: 0.7 }), gLp = new THREE.SphereGeometry(0.17, 10, 8).scale(1, 0.92, 1), mRumbai = new THREE.MeshStandardMaterial({ color: "#d8342a", roughness: 0.9 }), mTali = new THREE.MeshStandardMaterial({ color: "#5a1c18", roughness: 1 });
  const lampion = (x: number, y: number, z: number, s = 1) => { const g = new THREE.Group(), b = new THREE.Mesh(gLp, mLp), r = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.24, 6).rotateX(Math.PI), mRumbai), t = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.14, 0.015), mTali); t.position.y = -0.06; b.position.y = -0.28; r.position.y = -0.54; b.castShadow = true; g.add(b, r, t); g.position.set(x, y, z); g.scale.setScalar(s); grup.add(g); gantung.push({ g, s: rd() * 9, k: 1 }); };
  const untai = (a: V, b: V, turun: number, n: number) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), at = (t: number) => A.clone().lerp(B, t).add(new THREE.Vector3(0, -turun * 4 * t * (1 - t), 0)), c = new THREE.CatmullRomCurve3([0, 0.17, 0.33, 0.5, 0.67, 0.83, 1].map(at)), m = new THREE.Mesh(new THREE.TubeGeometry(c, 26, 0.018, 4), mTali); m.castShadow = true; grup.add(m);
    for (let i = 1; i <= n; i++) { const p = at(i / (n + 1)); lampion(p.x, p.y, p.z); }
    // kibaran kecil di sela lampion
    for (let i = 0; i < n * 4; i++) { const p = at((i + 0.5) / (n * 4)), f = new THREE.Mesh(gBendera, i % 2 ? mBen1 : mBen2); f.position.copy(p); f.rotation.y = R(-0.4, 0.4); grup.add(f); }
  };
  const sb = new THREE.Shape(); sb.moveTo(-0.08, 0); sb.lineTo(0.08, 0); sb.lineTo(0, -0.17); const gBendera = new THREE.ShapeGeometry(sb), mBen1 = new THREE.MeshStandardMaterial({ color: "#c8322a", side: THREE.DoubleSide, roughness: 1 }), mBen2 = new THREE.MeshStandardMaterial({ color: "#e8b84a", side: THREE.DoubleSide, roughness: 1 });
  const tiang = (x: number, y: number, z: number, h: number) => { balok.balok([x, y + h / 2, z], [0.13, h, 0.13], 1.15); balok.balok([x, y + h, z], [0.24, 0.08, 0.24], 1.4); rintang.tambahBulat(x, z, 0.16); return [x, y + h - 0.06, z] as V; };
  const t1 = tiang(5.0, L1, -0.35, 3.0), t2 = tiang(1.75, 0, 4.7, 2.9), t3 = tiang(11.2, L1, -0.6, 3.0);
  untai([1.5, L1 + 2.35, -3.1], t1, 0.5, 3); untai(t1, t2, 0.6, 4); untai(t1, t3, 0.62, 4); untai(t3, [12.0, L1 + 2.15, -2.6], 0.25, 1);
  for (const x of [-4.95, 1.5]) lampion(x, L1 + 2.2, -3.1, 1.15);

  /* ---- papan petunjuk di ujung jalan ---- */
  balok.balok([5.4, 0.7, 4.9], [0.13, 1.4, 0.13], 1.1); kayu.balok([5.62, 1.12, 4.98], [0.95, 0.24, 0.06], 1.6, [0, 0, 0.05]).balok([5.3, 0.78, 4.98], [0.8, 0.22, 0.06], 1.45, [0, 0, -0.06]); rintang.tambahBulat(5.4, 4.9, 0.18);
  // dermaga kecil tempat memancing
  for (let i = 0; i < 6; i++) kayu.balok([9.6 + R(-0.03, 0.03), 0.03, 3.75 - i * 0.26], [1.3, 0.08, 0.24], R(1.3, 1.9), [0, 0, 0], R(0, 8), 0.7, true); for (const s of [-1, 1]) for (const z of [3.4, 2.4]) balok.balok([9.6 + s * 0.62, -0.4, z], [0.13, 1.2, 0.13], 1.1);
  // pagar bambu depan
  for (let x = -17; x < 18; x += 0.9) { if (rd() < 0.12) continue; const z = 11.9 + Math.sin(x * 0.4) * 0.25; balok.balok([x, 0.36, z], [0.1, R(0.7, 0.95), 0.1], 1.1, [R(-0.06, 0.06), 0, R(-0.05, 0.05)]); if (rd() > 0.15) balok.balok([x + 0.45, 0.42, z], [0.98, 0.07, 0.06], 1.2, [0, 0, R(-0.05, 0.05)]); if (rd() > 0.3) balok.balok([x + 0.45, 0.2, z], [0.98, 0.06, 0.06], 1.1, [0, 0, R(-0.05, 0.05)]); }

  /* ---- jadikan mesh ---- */
  grup.add(gt.jala(L));
  grup.add(lem.jala(menyingkir(tembus(alam(bahan(tLem), 0.3)), true), true, GEDUNG), kali.jala(alam(bahan(tKali), 0.5)), bata.jala(menyingkir(tembus(alam(bahan(tBata), 0.4)), true), true, GEDUNG), merah.jala(menyingkir(tembus(bahan(tMerah)), true), true, GEDUNG), ukir.jala(menyingkir(tembus(alam(bahan(tUkir), 0.34)), true), true, GEDUNG), ples.jala(menyingkir(tembus(bahan(tPles)), true), true, GEDUNG), kayu.jala(menyingkir(tembus(bahan(tKayu, { side: THREE.DoubleSide })), true), true, GEDUNG), balok.jala(menyingkir(tembus(bahan(tHalus, { side: THREE.DoubleSide })), true), true, GEDUNG), tebing.jala(alam(bahan(tTeb, { side: THREE.DoubleSide }), 0.56)), batang.jala(alam(bahan(tBat, { side: THREE.DoubleSide }), 0.5)));
  const lm = new THREE.Mesh(mergeGeometries(liat.map((g) => { g.computeVertexNormals(); return tandai(g, GEDUNG); })), menyingkir(tanahLiat, true)); lm.castShadow = lm.receiveShadow = true; grup.add(lm);

  const sembunyi = penyingkir(grup.children, GEDUNG);
  // arca itu gambar delapan arah: menghadap kamera, tetapi memperlihatkan sisi badan yang sesuai
  const toleh = (az: number, dt: number) => { for (const a of arca) { a.q.rotation.y = az; const k = (((a.k + Math.round((az - ARAH) / (Math.PI / 4))) % 8) + 8) % 8; a.m.u.uCell.value.set(0, 1 - (k + 1) / 8, 1, 1 / 8); } sembunyi(dt); };

  return { grup, toleh, gantung, daun: daunP as [THREE.Group, THREE.Group], celah, api, obor, lampu, asap, kain, kala, sulur, tebing: [],
    nyala: (k) => { mJen.emissiveIntensity = 1.3 + k * 1.7; mLp.emissiveIntensity = 0.6 + k * 1.5; mLampu.color.setRGB(1.35 + k * 2.2, 0.68 + k * 1.2, 0.2 + k * 0.3); lenteraKaca.color.setRGB(1.5 + k * 2.6, 0.85 + k * 1.4, 0.32 + k * 0.4); } };
}

/** bidang tanah tiap tingkat; UV = letak di dunia supaya semuanya memakai satu lukisan. */
export function bidangTanah() {
  const uvDunia = (g: THREE.BufferGeometry) => { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) uv.set([(p.getX(i) - X0) / (X1 - X0), 1 - (p.getZ(i) - Z0) / (Z1 - Z0)], i * 2); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; };
  // tanah bawah: rapat hanya di sekitar air, tempat dasarnya melandai; selebihnya datar dan cukup petak besar
  const lipat = (t: number, L: number) => { const q = ((t % (2 * L)) + 2 * L) % (2 * L); return q < L ? q : 2 * L - q; }, garis = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / n);
  const gx = [...garis(X0 - JAUH, X0, JAUH / 3), ...garis(X0, X1, 19), ...garis(X1, X1 + JAUH, JAUH / 3), X1 + JAUH], gz = [...garis(Z0, Z1, 14), ...garis(Z1, Z1 + JAUH, JAUH / 3), Z1 + JAUH], p: number[] = [], uv: number[] = [], id: number[] = [];
  for (let j = 0; j < gz.length - 1; j++) for (let i = 0; i < gx.length - 1; i++) {
    const x0 = gx[i], x1 = gx[i + 1], z0 = gz[j], z1 = gz[j + 1]; let dekat = false; for (let a = 0; a <= 6 && !dekat; a++) for (let b = 0; b <= 6; b++) if (tepiAir(x0 + ((x1 - x0) * a) / 6, z0 + ((z1 - z0) * b) / 6) < 0.62) { dekat = true; break; }
    const n = dekat ? Math.round((x1 - x0) * 4) : 1, awal = p.length / 3, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    for (let b = 0; b <= n; b++) for (let a = 0; a <= n; a++) {
      const x = x0 + ((x1 - x0) * a) / n, z = z0 + ((z1 - z0) * b) / n; p.push(x, dekat ? tinggi0(x, z) : 0, z);
      // di luar map lukisannya mengulang tiga satuan terluar, bukan mencerminkan kolam dan jalan
      const u = mx < X0 ? X0 + lipat(X0 - x, 3) : mx > X1 ? X1 - lipat(x - X1, 3) : x, w = mz > Z1 ? Z1 - lipat(z - Z1, 3) : z; uv.push((u - X0) / (X1 - X0), 1 - (w - Z0) / (Z1 - Z0));
      if (a < n && b < n) { const q = awal + b * (n + 1) + a; id.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); }
    }
  }
  const a = new THREE.BufferGeometry(); a.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); a.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); a.setIndex(id); a.computeVertexNormals();
  const datar = (t: P2[], y: number) => { const s = new THREE.Shape(t.map(([x, z]) => new THREE.Vector2(x, -z))); return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, y, 0); };
  const T = TANGGA1, lekuk: P2[] = [WILAYAH1[0], [T.x1, 0.6], [T.x1, T.z0], [T.x0, T.z0], [T.x0, 0.6], ...WILAYAH1.slice(1)];
  return [a, uvDunia(datar(lekuk, L1)), uvDunia(datar(WILAYAH2, L2))];
}

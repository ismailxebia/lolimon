/**
 * ALAT SITUS: sekop, cangkir, dan kuas yang benar-benar dipegang. Bentuknya digambar oleh shader tokoh yang sama, jadi pikselnya, garis tepinya, dan urutan jari di depan gagang ikut benar.
 * Letaknya dibaca dari kedua telapak setelah posenya jadi: tangan yang memimpin, alatnya ikut.
 */
import * as THREE from "three";
import { L as LAPIS, T } from "./cetak";
import { tulang } from "./gerak";
import { ARKEOLOG, PUNDAK } from "./gerakSitus";
import { Tokoh } from "./piksel";
import type { Actor } from "../sprite";

const V = THREE.Vector3, v = (x: number, y: number, z: number) => new V(x, y, z), PPU = 46;
interface Bagian { huruf: string; g: THREE.BufferGeometry; /** 1 = tanah di bilah, bisa disembunyikan */ muatan?: boolean }
const tabung = (r0: number, r1: number, y0: number, y1: number, n = 8, tutup = false) => new THREE.CylinderGeometry(r1, r0, y1 - y0, n, 1, !tutup).translate(0, (y0 + y1) / 2, 0);

/** panjang sekop dari gagang atas ke ujung bilah, dalam piksel tokoh. */
export const PANJANG = 46;
/** sekop: titik nol di gagang atas, bilahnya ke -y, sisi cekungnya ke +z. */
function bagianSekop(): Bagian[] {
  const o: Bagian[] = [], tambah = (huruf: string, g: THREE.BufferGeometry, muatan = false) => o.push({ huruf, g, muatan });
  tambah("t", new THREE.CylinderGeometry(1.15, 1.15, 6.4, 8).rotateZ(Math.PI / 2)); for (const s of [-1, 1]) tambah("d", tabung(0.6, 0.8, -4.6, 0, 6).rotateZ(s * 0.36).translate(s * 0.7, 0, 0));
  tambah("T", tabung(1.15, 1.0, -31, -3.6, 9)); tambah("u", tabung(1.5, 1.45, -34.5, -29.5, 9));
  // bilah: pelat cekung yang meruncing, dua sisi
  const nu = 8, nv = 8, y0 = -33, y1 = -PANJANG, lebar = (k: number) => (k < 0.12 ? 3.4 + k * 14 : k < 0.62 ? 5.1 : 5.1 * Math.sqrt(Math.max(0.012, 1 - ((k - 0.62) / 0.4) ** 2)));
  for (const s of [1, -1]) { const p: number[] = [], id: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = j / nv, u = (i / nu) * 2 - 1; p.push(u * lebar(k), y0 + (y1 - y0) * k, 1.9 * u * u - 1.5 + 1.5 * k * k * 0.5 + s * 0.5); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; id.push(...(s > 0 ? [a, b, a + 1, a + 1, b, b + 1] : [a, a + 1, b, a + 1, b + 1, b])); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); tambah(s > 0 ? "x" : "v", g); }
  tambah("d", new THREE.SphereGeometry(1, 10, 7).scale(4.7, 5.4, 3.6).translate(0, -39.4, 0.9), true); tambah("t", new THREE.SphereGeometry(1, 8, 6).scale(2.7, 3, 2.2).translate(1.1, -38.4, 3.2), true);
  return o;
}
function bagianCangkir(): Bagian[] { return [{ huruf: "w", g: tabung(2.5, 2.9, -2.6, 2.6, 12) }, { huruf: "e", g: new THREE.CylinderGeometry(2.4, 2.4, 0.3, 12).translate(0, 1.7, 0) }, { huruf: "w", g: new THREE.CylinderGeometry(2.4, 2.4, 0.3, 12).translate(0, -2.5, 0) }, { huruf: "u", g: tabung(2.72, 2.78, 0.3, 1.1, 12) }, { huruf: "x", g: new THREE.TorusGeometry(1.5, 0.55, 6, 10).translate(3.7, 0, 0) }]; }
/** kuas: titik nol di genggaman, bulunya ke -y. */
function bagianKuas(): Bagian[] { return [{ huruf: "t", g: tabung(1.0, 0.75, -3.5, 4.5, 7, true) }, { huruf: "u", g: tabung(1.6, 1.2, -5, -3.3, 8) }, { huruf: "w", g: tabung(2.3, 1.55, -8.6, -4.9, 8, true).scale(1.15, 1, 0.7) }]; }

/** satu alat di ruang tokoh; titiknya dihitung ulang tiap frame. */
class Alat {
  geo = new THREE.BufferGeometry(); mesh: THREE.Mesh; private p0: Float32Array; private n0: Float32Array; private muatan: Uint8Array;
  constructor(isi: Bagian[], kode: (h: string) => number, bahan: THREE.Material, nomor: number) {
    const p: number[] = [], n: number[] = [], uv: number[] = [], info: number[] = [], kulit: number[] = [], benda: number[] = [], m: number[] = [], idx: number[] = [];
    isi.forEach(({ huruf, g, muatan }, b) => { const a = p.length / 3, P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); uv.push(kode(huruf), 0); info.push(LAPIS.benda, 3); kulit.push(T.panggul, T.panggul, 1, 60); benda.push(nomor + (muatan ? 9 : b > 3 ? 1 : 0), 0, 0); m.push(muatan ? 1 : 0); } for (let i = 0; i < g.index!.count; i++) idx.push(a + g.index!.getX(i)); });
    this.p0 = new Float32Array(p); this.n0 = new Float32Array(n); this.muatan = new Uint8Array(m); const set = (k: string, a: number[] | Float32Array, s: number) => this.geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s).setUsage(k === "position" || k === "normal" ? THREE.DynamicDrawUsage : THREE.StaticDrawUsage));
    set("position", p, 3); set("normal", n, 3); set("aUv", uv, 2); set("aInfo", info, 2); set("aKulit", kulit, 4); set("aBenda", benda, 3); this.geo.setIndex(idx); this.mesh = new THREE.Mesh(this.geo, bahan); this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  /** `m` = letak alat di ruang tokoh, `balik` = kebalikan tulang panggul. Yang masuk ke bawah `batas` dilipat naik sepanjang gagang: bilahnya terbenam di tanah. */
  taruh(m: THREE.Matrix4, balik: THREE.Matrix4, batas: number, muatan: number) {
    const P = this.geo.attributes.position as THREE.BufferAttribute, N = this.geo.attributes.normal as THREE.BufferAttribute, a = new V(), d = new V(0, 1, 0).transformDirection(m), pusat = new V(0, -39, 0);
    for (let i = 0; i < P.count; i++) {
      a.fromArray(this.p0, i * 3); if (this.muatan[i]) a.sub(pusat).multiplyScalar(muatan).add(pusat); a.applyMatrix4(m); if (a.y < batas && d.y > 0.2) a.addScaledVector(d, (batas - a.y) / d.y); a.applyMatrix4(balik); P.setXYZ(i, a.x, a.y, a.z);
      a.fromArray(this.n0, i * 3).transformDirection(m).transformDirection(balik); N.setXYZ(i, a.x, a.y, a.z);
    }
    P.needsUpdate = N.needsUpdate = true;
  }
}
/** kerangka alat dari arah gagang ke bilah: sisi cekungnya menghadap ke depan saat tegak dan ke atas saat rebah. */
const basis = new THREE.Matrix4();
function kerangka(out: THREE.Matrix4, asal: THREE.Vector3, d: THREE.Vector3, depan: THREE.Vector3, gulung = 0) {
  const datar = v(d.x, 0, d.z).add(depan.clone().multiplyScalar(0.35)).normalize(), n = datar.multiplyScalar(0.72).add(v(0, 0.69, 0)); n.addScaledVector(d, -n.dot(d)).normalize(); if (gulung) n.applyAxisAngle(d, gulung);
  const y = d.clone().negate(), x = y.clone().cross(n).normalize(); return out.copy(basis.makeBasis(x, y, n)).setPosition(asal);
}

export type Pegangan = "" | "sekop" | "cangkir" | "kuas";
/** Damar si arkeolog dengan alat di tangannya. */
export class Arkeolog extends Tokoh {
  pakai: Pegangan = "";
  /** permukaan tanah terhadap telapak kaki (piksel): bilah di bawahnya tidak digambar. */ batas = -40;
  /** 0..1 gumpalan tanah di atas bilah. */ muatan = 0;
  private alat: Record<Exclude<Pegangan, "">, Alat>; private arah = v(0, -1, 0); private geser = -2; private terakhir = ""; private m = new THREE.Matrix4(); private balik = new THREE.Matrix4();
  constructor(r: THREE.WebGLRenderer) {
    super(r, ARKEOLOG); const kode = this["cetakan"].tinta.kode, b = this["bentuk"]; this.alat = { sekop: new Alat(bagianSekop(), kode, b, 20), cangkir: new Alat(bagianCangkir(), kode, b, 40), kuas: new Alat(bagianKuas(), kode, b, 60) }; for (const a of Object.values(this.alat)) this["adegan"].add(a.mesh);
  }
  override pose(klip: string, t: number, dt: number, kedip = false, pos?: THREE.Vector3, hadap?: number) {
    super.pose(klip, t, dt, kedip, pos, hadap); for (const [n, a] of Object.entries(this.alat)) a.mesh.visible = n === this.pakai; if (!this.pakai) return;
    // `tulang` masih berisi rangka tokoh ini: super.pose baru saja menghitungnya
    const S = this["sendi"], telapak = (n: "R" | "L") => S["gelang" + n].clone().add(v(0, -3.5, 0.4)).applyMatrix4(tulang[n === "R" ? T.tanganR : T.tanganL]), R = telapak("R"), L = telapak("L"), depan = v(0, 0, 1).transformDirection(tulang[T.dada]); this.balik.copy(tulang[T.panggul]).invert();
    if (this.pakai === "sekop") {
      const satu = klip === "panggul" || klip === "bangkitKayu", d = satu ? (klip === "panggul" ? v(...PUNDAK).transformDirection(tulang[T.dada]) : v(-0.1, -0.99, 0.06)).normalize() : L.clone().sub(R).normalize(); if (this.terakhir !== klip && dt < 0.5) this.terakhir = klip; this.geser += ((klip === "panggul" ? -9 : klip === "bangkitKayu" ? -2 : -0.4) - this.geser) * (dt >= 0.5 ? 1 : 1 - Math.exp(-dt * 10)); this.arah.lerp(d, dt >= 0.5 ? 1 : satu ? 1 - Math.exp(-dt * 9) : 1 - Math.exp(-dt * 40)).normalize();
      kerangka(this.m, R.clone().addScaledVector(this.arah, this.geser), this.arah, depan);
    } else if (this.pakai === "cangkir") { const s = klip === "bangkitKayu" ? L : R.clone().lerp(L, 0.5), miring = Math.max(0, Math.min(1, (s.y - 34) / 9)) * 0.55; this.m.makeRotationX(-miring).setPosition(s.x, s.y + 0.6, s.z + 0.6); }
    else { const d = v(0.12, -0.86, 0.5).normalize(); kerangka(this.m, R.clone().add(v(0, -0.4, 0.6)), d, depan); }
    this.alat[this.pakai].taruh(this.m, this.balik, this.batas, this.muatan);
  }
  /** titik di alat yang sedang dipegang, di ruang tokoh. */
  titik(y: number, z = 0) { return v(0, y, z).applyMatrix4(this.m); }
  /** titik ruang tokoh ke dunia. */
  dunia(a: Actor, q: THREE.Vector3) { const s = Math.sin(a.facing), c = Math.cos(a.facing), k = a.scale / PPU; return v(a.pos.x + (s * q.z + c * q.x) * k, a.pos.y + q.y * k, a.pos.z + (c * q.z - s * q.x) * k); }
  override buang() { for (const a of Object.values(this.alat)) a.geo.dispose(); super.buang(); }
}

/** alat yang sama sebagai benda di dunia: sekop yang bersandar menunggu, cangkir yang ditinggal di batang kayu. */
export function alatDunia(jenis: "sekop" | "cangkir"): THREE.Mesh {
  const warna: Record<string, string> = { T: "#c2a47b", t: "#a78562", d: "#9c7859", e: "#5e3a30", u: "#978f90", v: "#c5c5c1", w: "#f4f4e7", x: "#dcd8cf" }, p: number[] = [], n: number[] = [], c: number[] = [];
  for (const { huruf, g, muatan } of jenis === "sekop" ? bagianSekop() : bagianCangkir()) { if (muatan) continue; const q = g.toNonIndexed(), P = q.attributes.position, M = q.attributes.normal, w = new THREE.Color(warna[huruf]); for (let i = 0; i < P.count; i++) { p.push(P.getX(i) / PPU, P.getY(i) / PPU, P.getZ(i) / PPU); n.push(M.getX(i), M.getY(i), M.getZ(i)); c.push(w.r, w.g, w.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; return m;
}

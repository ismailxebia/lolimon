/** SATWA: ayam yang mengais dan kabur kalau didekati, kupu-kupu di atas bunga, burung yang terbang serempak, ikan yang meloncat. */
import * as THREE from "three";
import { finish, hx, type RGB } from "../textures";
import { blobTexture } from "../sprite";
import { ARAH, kini, tinggi, type Halangan } from "./denah";

const V = THREE.Vector3, R = (a: number, b: number) => a + Math.random() * (b - a);
/** gambar huruf -> tekstur; tiap bingkai berjajar ke kanan. */
export function huruf(bingkai: string[][], warna: Record<string, string>) {
  const w = bingkai[0][0].length, h = bingkai[0].length, W = w * bingkai.length, d = new Uint8Array(W * h * 4), pal: Record<string, RGB> = Object.fromEntries(Object.entries(warna).map(([k, v]) => [k, hx(v)]));
  bingkai.forEach((b, f) => b.forEach((s, y) => [...s].forEach((c, x) => { if (pal[c]) d.set([...pal[c], 255], ((h - 1 - y) * W + f * w + x) * 4); })));
  const t = finish(W, h, d, true, false); t.generateMipmaps = false; t.minFilter = THREE.NearestFilter; return t;
}
// ayam menghadap kanan, 18 x 16: berdiri, langkah 1, langkah 2, mematuk
const AYAM = [
  ["..................", "............rr....", "...........rrrr...", "..........kbbbk...", ".kk.......kbebyy..", "kttk......kbbbr...", "kttkk....kbbbrk...", "ktttkkkkkbbbbk....", ".kttbbbbbbbbbk....", ".kkbbwwwbbbbbk....", "..kbwwwwwbbbbk....", "..kbbwwwbbbbk.....", "...kkbbbbbkk......", ".....kyykk........", ".....y..y.........", "....yy.yy........."],
  ["..................", "............rr....", "...........rrrr...", "..........kbbbk...", ".kk.......kbebyy..", "kttk......kbbbr...", "kttkk....kbbbrk...", "ktttkkkkkbbbbk....", ".kttbbbbbbbbbk....", ".kkbbwwwbbbbbk....", "..kbwwwwwbbbbk....", "..kbbwwwbbbbk.....", "...kkbbbbbkk......", ".....ykkyk........", "....y....y........", "...yy.....yy......"],
  ["............rr....", "...........rrrr...", "..........kbbbk...", ".kk.......kbebyy..", "kttk......kbbbr...", "kttkk....kbbbrk...", "ktttkkkkkbbbbk....", ".kttbbbbbbbbbk....", ".kkbbwwwbbbbbk....", "..kbwwwwwbbbbk....", "..kbbwwwbbbbk.....", "...kkbbbbbkk......", ".....kkkkk........", "......yy..........", "......yy..........", ".....yy.y........."],
  ["..................", "..................", "..................", "..................", "..kk..............", ".kttk.............", ".ktttk............", ".kttttkkkk........", "..kttbbbbbkk......", "..kkbbwwwbbbkk....", "...kbwwwwwbbbbk...", "...kbbwwwbbbbbbk..", "....kkbbbbkkbebk..", "......kyykk.kbrr..", "......y..y...yyrr.", ".....yy.yy...y...."],
];
const BURUNG = [["......kk..", ".kk..kbbyy", "kbbkkbbbk.", ".kwwwwbk..", "..kkkkk...", "...y.y...."], ["kbk.......", ".kbbk.kk..", "..kbbkbbyy", "..kwwwbk..", "...kkkk...", ".........."], ["..........", "......kk..", ".kkkkkbbyy", "kbbwwwbk..", ".kbbkkk...", "..kk......"]];

export const KUPU = [["bb.....bb", "bwb...bwb", "bwwb.bwwb", ".bwwkwwb.", "..bbkbb..", ".bwbkbwb.", ".bbb.bbb."]];
interface Hewan { g: THREE.Group; m: THREE.Mesh; mat: THREE.MeshLambertMaterial; p: THREE.Vector3; ke: THREE.Vector3; t: number; mode: "diam" | "patuk" | "jalan" | "kabur" | "terbang"; f: number; hadap: number; y0: number; v: THREE.Vector3; pulang: THREE.Vector3 }
export class Satwa {
  grup = new THREE.Group();
  private ayam: Hewan[] = []; private burung: Hewan[] = []; private kupu: { m: THREE.Mesh; c: THREE.Vector3; s: number }[] = [];
  private ikanT = 4;
  constructor(private rintang: Halangan, private hub: { bunyi: (n: string, p?: number) => void; bulu: (p: THREE.Vector3) => void; ikan: (p: THREE.Vector3) => void }) {
    const buat = (tex: THREE.Texture, n: number, w: number, h: number, x: number, z: number, blob: number): Hewan => {
      const map = tex.clone(); map.repeat.set(1 / n, 1); map.needsUpdate = true;
      const mat = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide }), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), mat), g = new THREE.Group(), b = new THREE.Mesh(new THREE.PlaneGeometry(blob, blob * 0.7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, color: 0, opacity: 0.5 }));
      b.position.y = 0.02; m.rotation.set(-0.35, ARAH, 0, "YXZ"); m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ map, alphaTest: 0.5 }); g.add(m, b); this.grup.add(g);
      const p = new V(x, tinggi(x, z), z); return { g, m, mat, p, ke: p.clone(), t: R(0.5, 3), mode: "diam", f: 0, hadap: Math.random() < 0.5 ? 1 : -1, y0: 0, v: new V(), pulang: p.clone() };
    };
    const w1 = huruf(AYAM, { k: "#3a1c14", b: "#d8a05a", w: "#f2d8a0", r: "#d8322a", y: "#f0a83a", t: "#4a2a20", e: "#1a0c0a" }), w2 = huruf(AYAM, { k: "#2a1a1a", b: "#f0e6d0", w: "#fffaf0", r: "#e03a30", y: "#f0a83a", t: "#c8b898", e: "#1a0c0a" });
    for (const [x, z, w] of [[-3.2, -1.3, w1], [-0.2, -0.9, w2], [12.2, -0.9, w1], [7.3, -1.4, w2]] as const) this.ayam.push(buat(w, 4, 18 / 32, 16 / 32, x, z, 0.62));
    const bt = huruf(BURUNG, { k: "#3a2418", b: "#8a5a34", w: "#e0c498", y: "#f0b040" }); for (const [x, z] of [[0.6, 7.2], [1.1, 7.6], [0.2, 7.8], [1.5, 7.1], [6.8, -9.2], [8.3, -9.6], [8.9, -8.9]]) this.burung.push(buat(bt, 3, 10 / 32, 6 / 32, x, z, 0.3));
    const kg = new THREE.PlaneGeometry(9 / 40, 7 / 40), warna = [["#e8a02a", "#ffe07a"], ["#b8401c", "#ff9a4a"], ["#c8b48a", "#fff6e0"], ["#2a6a9a", "#8ad8ff"]].map(([b, w]) => huruf(KUPU, { b, w, k: "#2a1812" }));
    for (const [i, [x, y, z]] of ([[-11.6, 0.9, 9.4], [0.5, 0.8, 8.4], [7.8, 1.0, 9.0], [14.4, 0.9, 5.0], [-4.4, 2.8, -2.6], [5.5, 5.0, -7.6]] as const).entries()) { const m = new THREE.Mesh(kg, new THREE.MeshLambertMaterial({ map: warna[i % 4], alphaTest: 0.5, side: THREE.DoubleSide })); m.rotation.order = "YXZ"; m.rotation.y = ARAH; this.grup.add(m); this.kupu.push({ m, c: new V(x, y, z), s: i * 7.3 }); }
  }
  /** semua burung dan ayam kaget (hentakan Ki Arga). */
  kaget(dari: THREE.Vector3, r = 30) { for (const b of this.burung) if (b.mode !== "terbang" && b.p.distanceTo(dari) < r) this.terbang(b, dari); for (const a of this.ayam) if (a.p.distanceTo(dari) < r) this.kabur(a, dari); }
  private terbang(b: Hewan, dari: THREE.Vector3) { b.mode = "terbang"; b.t = 0; const s = Math.sign((b.p.x - dari.x) * kini.kanan.x + (b.p.z - dari.z) * kini.kanan.z) || 1, u = s * R(2.2, 3.6), w = R(-2.2, -0.6); b.v.set(kini.kanan.x * u + kini.depan.x * w, R(2.4, 3.4), kini.kanan.z * u + kini.depan.z * w); b.hadap = s; this.hub.bunyi("kepak", Math.random()); }
  private kabur(a: Hewan, dari: THREE.Vector3) { if (a.mode === "kabur") return; const d = a.p.clone().sub(dari).setY(0).normalize(); for (let i = 0; i < 8; i++) { const s = Math.atan2(d.x, d.z) + R(-0.9, 0.9), x = a.p.x + Math.sin(s) * R(1.6, 2.8), z = a.p.z + Math.cos(s) * R(1.2, 2.2); if (this.rintang.bisa(x, z, a.p.y, 0.15)) { a.ke.set(x, a.p.y, z); break; } } a.mode = "kabur"; a.t = 1.2; this.hub.bunyi("ayam"); this.hub.bulu(a.p); }
  /** kupu-kupu terdekat, untuk dikejar monster imut. */
  kupuDekat(p: THREE.Vector3, r: number) { let m = r, h: THREE.Vector3 | undefined; for (const k of this.kupu) { const d = k.m.position.distanceTo(p); if (d < m) { m = d; h = k.m.position; } } return h; }
  update(dt: number, T: number, pemain: THREE.Vector3, laju: number, pet?: { pos: THREE.Vector3; kecepatan: number }) {
    for (const h of [this.ayam, this.burung, this.kupu]) for (const q of h) q.m.rotation.y = kini.az;
    for (const a of this.ayam) {
      a.t -= dt; const jauh = a.p.distanceTo(pemain);
      if (jauh < 1.15 && laju > 0.4 && a.mode !== "kabur") this.kabur(a, pemain); if (pet && pet.kecepatan > 0.8 && a.mode !== "kabur" && a.p.distanceTo(pet.pos) < 0.85) this.kabur(a, pet.pos);
      if (a.t < 0) { const q = Math.random(); if (q < 0.45) { a.mode = "patuk"; a.t = R(0.8, 2); } else if (q < 0.7) { a.mode = "diam"; a.t = R(0.6, 2.2); } else { a.mode = "jalan"; a.t = R(1, 2.4); a.ke.copy(a.pulang).add(new V(R(-1.6, 1.6), 0, R(-0.9, 0.9))); } }
      let f = 0;
      if (a.mode === "jalan" || a.mode === "kabur") { const d = a.ke.clone().sub(a.p).setY(0), L = d.length(), s = a.mode === "kabur" ? 3.4 : 0.6; if (L < 0.08) { a.mode = "diam"; a.t = Math.min(a.t, 0.8); } else { d.multiplyScalar(Math.min(1, (s * dt) / L)); if (this.rintang.bisa(a.p.x + d.x, a.p.z + d.z, a.p.y, 0.13)) a.p.add(d); else a.t = 0; { const k = d.x * kini.kanan.x + d.z * kini.kanan.z; a.hadap = k > 0.0005 ? 1 : k < -0.0005 ? -1 : a.hadap; } a.f += dt * (a.mode === "kabur" ? 16 : 6); f = 1 + (Math.floor(a.f) % 2); } } else if (a.mode === "patuk") f = Math.sin(T * 9 + a.pulang.x) > -0.1 ? 3 : 0;
      a.mat.map!.offset.x = f / 4; a.m.scale.x += (a.hadap - a.m.scale.x) * Math.min(1, dt * 14); a.g.position.copy(a.p); a.m.position.y = a.mode === "kabur" ? Math.abs(Math.sin(a.f * 1.57)) * 0.12 : 0;
    }
    for (const b of this.burung) {
      if (b.mode === "terbang") { b.t += dt; b.f += dt * 17; b.p.addScaledVector(b.v, dt); b.v.y += dt * 0.6; b.mat.map!.offset.x = (1 + (Math.floor(b.f) % 2)) / 3; b.g.visible = b.t < 5; if (b.t > 22 && b.pulang.distanceTo(pemain) > 9) { b.mode = "diam"; b.p.copy(b.pulang); b.t = R(1, 3); b.g.visible = true; } }
      else { b.t -= dt; b.mat.map!.offset.x = 0; if (b.t < 0) { b.t = R(0.25, 1.8); b.hadap = Math.random() < 0.5 ? 1 : -1; b.p.x = b.pulang.x + R(-0.25, 0.25); b.y0 = 0.16; } b.y0 = Math.max(0, b.y0 - dt * 0.7); if (b.p.distanceTo(pemain) < 1.9) for (const c of this.burung) if (c.mode !== "terbang" && c.p.distanceTo(b.p) < 2) this.terbang(c, pemain); }
      b.m.scale.x = b.hadap; b.g.position.copy(b.p); b.g.children[1].visible = b.mode !== "terbang"; if (b.mode !== "terbang") b.m.position.y = Math.sin((b.y0 / 0.16) * Math.PI) * 0.09;
    }
    for (const k of this.kupu) { const t = T * 0.5 + k.s; k.m.position.set(k.c.x + Math.sin(t * 1.3) * 0.9 + Math.sin(t * 3.7) * 0.2, k.c.y + Math.sin(t * 2.1) * 0.25 + Math.abs(Math.sin(t * 9)) * 0.06, k.c.z + Math.cos(t) * 0.5); k.m.scale.x = 0.25 + Math.abs(Math.sin(T * 13 + k.s)) * 0.9; k.m.rotation.z = Math.sin(t * 2) * 0.4; }
    this.ikanT -= dt; if (this.ikanT < 0) { this.ikanT = R(3.5, 8); this.hub.ikan(Math.random() < 0.65 ? new V(R(-13, -7.5), -0.5, R(-5, 1)) : new V(R(-1, 14), -0.5, R(1.4, 2.4))); }
  }
}

/**
 * PUING: batu berfisika untuk adegan di map. Tiap batu benda tegar sungguhan: punya massa, momen lembam, dan putaran, menumbuk lantai lewat delapan sudutnya
 * (jadi terguling, bergesek, dan rebah di sisi yang datar), saling bertumbukan, memantul dari tiang gerbang dan badan tokoh, jatuh dari tepi teras, dan tercebur ke air.
 * Selain bebas, batu bisa melayang mengitari satu titik, ditarik pegas ke tempatnya (merakit wajah Kala), atau tersedot.
 */
import * as THREE from "three";
import { AIR, L2, tinggi } from "./denah";

type V3 = THREE.Vector3;
const V = THREE.Vector3, acak = (a: number, b: number) => a + Math.random() * (b - a);
const BERAT = 17, LANGKAH = 1 / 90, MAKS = 280, GESEK = 0.62;
export type Rupa = "balok" | "pecahan" | "taring";
type Mode = "bebas" | "apung" | "pasang" | "hisap";
export interface Batu {
  p: V3; v: V3; q: THREE.Quaternion; w: V3;
  /** setengah ukuran tiap sumbu; `r` = jari-jari rata-rata, `R` = jari-jari terluar. */
  h: V3; r: number; R: number; im: number; ii: V3; rupa: Rupa; mode: Mode;
  /** 0..1 urat menyala; padam sendiri secepat `padam` per detik menuju `bara`. */
  panas: number; padam: number; bara: number;
  umur: number; akhir: number; kecil: number;
  /** sisa detik menembus lantai (sedang tercabut dari tanah). */
  tembus: number; diam: number; tidur: boolean; basah: boolean; tapak: boolean;
  orbit: { r: number; a: number; y: number; w: number; s: number };
  tuju: { p: V3; q: THREE.Quaternion; k: number }; kena: boolean; corak: number;
}
export interface Dinding { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
export interface Tubuh { p: V3; r: number; h: number }
interface Hub { /** batu menghantam sesuatu: `k` = momentum yang diserap. */ hantam(b: Batu, k: number): void; cebur(p: V3, r: number): void; /** batu terkunci di tempatnya. */ kunci(b: Batu): void }

/** tiga bentuk dasar dalam kotak -1..1, bersisi patah dan bernormal datar. */
function rupa(j: Rupa) {
  const g: THREE.BufferGeometry = j === "balok" ? new THREE.BoxGeometry(2, 2, 2, 2, 2, 2) : j === "pecahan" ? new THREE.IcosahedronGeometry(1.12, 1) : new THREE.CylinderGeometry(0.02, 1, 2, 5, 3), p = g.attributes.position;
  const h = (a: number, b: number, c: number) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = h(Math.round(x * 50), Math.round(y * 50), Math.round(z * 50)), m = h(Math.round(z * 50), Math.round(x * 50), Math.round(y * 50));
    if (j === "balok") { const s = [x, y, z].filter((q) => Math.abs(q) > 0.9).length, c = s === 3 ? 0.76 + k * 0.2 : s === 2 ? 0.88 + k * 0.12 : 0.97 + k * 0.05; x *= c; y *= s === 3 ? 0.8 + m * 0.2 : c; z *= s === 3 ? 0.78 + (1 - k) * 0.2 : c; }
    else if (j === "pecahan") { const c = 0.72 + k * 0.32; x *= c; y *= c * 0.96; z *= c; }
    else { const t = (y + 1) / 2, c = (1 - t * t) * (0.86 + k * 0.28), a = Math.atan2(z, x); if (Math.hypot(x, z) > 0.03) { x = Math.cos(a) * c; z = Math.sin(a) * c; } x += t * t * 0.16; }
    p.setXYZ(i, x, y, z);
  }
  const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); n.deleteAttribute("uv"); return n;
}

export class Puing {
  grup = new THREE.Group();
  batu: Batu[] = [];
  /** warna urat batu: toska selama gerbang murka, emas saat dikalahkan. */
  urat = { value: new THREE.Color("#2ff0cf") };
  pusat = new V(7.6, L2, -10.6); lubang = new V(7.6, L2 + 1.5, -12.3);
  /** kekangan melayang: 1 = biasa, 0 = nyaris lepas. */
  daya = 1;
  dinding: Dinding[] = []; tubuh: Tubuh[] = [];
  /** dorongan udara ke semua batu bebas (satuan per detik kuadrat). */
  angin = new V();
  private jala: Record<Rupa, { m: THREE.InstancedMesh; ukur: THREE.InstancedBufferAttribute; isi: THREE.InstancedBufferAttribute }>;
  private kisi?: Float32Array; private t = 0;

  constructor(private hub: Hub) {
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, flatShading: true });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uUrat = this.urat;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aUkur; attribute vec2 aIsi; varying vec3 vL; varying vec2 vI;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvL = position * aUkur; vI = aIsi;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
        uniform vec3 uUrat; varying vec3 vL; varying vec2 vI;
        float hB(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float nB(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(hB(i), hB(i+vec3(1,0,0)), f.x), mix(hB(i+vec3(0,1,0)), hB(i+vec3(1,1,0)), f.x), f.y), mix(mix(hB(i+vec3(0,0,1)), hB(i+vec3(1,0,1)), f.x), mix(hB(i+vec3(0,1,1)), hB(i+vec3(1,1,1)), f.x), f.y), f.z); }
        vec3 pB;`)
        .replace("#include <map_fragment>", `
        vec3 kB = floor(vL * 34.0 + 0.137); pB = (kB + 0.5) / 34.0 + vI.y * 23.0;
        // batu candi: empat tahap warna berpiksel, sedikit lumut
        float aB = nB(pB * 3.4) * 0.52 + nB(pB * 9.1) * 0.33 + hB(kB) * 0.15;
        diffuseColor.rgb = aB < 0.34 ? vec3(0.17, 0.142, 0.13) : aB < 0.5 ? vec3(0.29, 0.245, 0.21) : aB < 0.66 ? vec3(0.44, 0.38, 0.315) : vec3(0.62, 0.55, 0.45);
        if (nB(pB * 2.1 + 41.0) > 0.72) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.19, 0.25, 0.09), 0.62);`)
        .replace("#include <emissivemap_fragment>", `
        { float u = abs(nB(pB * 1.35 + 7.0) - 0.5), v = abs(nB(pB * 2.7 + 19.0) - 0.5); float inti = step(u, 0.008 + 0.018 * vI.x) + 0.5 * step(v, 0.013 * vI.x) , sisi = smoothstep(0.1, 0.02, u);
          totalEmissiveRadiance += uUrat * (min(1.0, inti) * 2.6 * vI.x + sisi * sisi * 0.3 * vI.x * vI.x); }`);
    };
    const buat = (j: Rupa) => {
      const g = rupa(j), m = new THREE.InstancedMesh(g, mat, MAKS), ukur = new THREE.InstancedBufferAttribute(new Float32Array(MAKS * 3), 3), isi = new THREE.InstancedBufferAttribute(new Float32Array(MAKS * 2), 2);
      g.setAttribute("aUkur", ukur); g.setAttribute("aIsi", isi); for (const a of [m.instanceMatrix, ukur, isi]) a.setUsage(THREE.DynamicDrawUsage);
      m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.visible = false; this.grup.add(m); return { m, ukur, isi };
    };
    this.jala = { balok: buat("balok"), pecahan: buat("pecahan"), taring: buat("taring") };
  }
  get sibuk() { return this.batu.length > 0; }
  bersih() { this.batu.length = 0; this.angin.set(0, 0, 0); this.daya = 1; this.urat.value.set("#2ff0cf"); this.gambar(); }

  lahir(p: V3, h: V3 | number, o: Partial<Pick<Batu, "rupa" | "mode" | "panas" | "padam" | "bara" | "akhir" | "tembus">> & { v?: V3; w?: V3; q?: THREE.Quaternion } = {}): Batu | undefined {
    if (this.batu.length >= MAKS) return;
    const u = typeof h === "number" ? new V(h * acak(0.8, 1.25), h * acak(0.7, 1.05), h * acak(0.75, 1.2)) : h.clone(), j = o.rupa ?? (Math.random() < 0.55 ? "balok" : "pecahan"), m = u.x * u.y * u.z * 8 * (j === "taring" ? 0.5 : j === "pecahan" ? 0.7 : 1) + 0.004;
    const b: Batu = {
      p: p.clone(), v: o.v?.clone() ?? new V(), q: o.q?.clone() ?? new THREE.Quaternion().random(), w: o.w?.clone() ?? new V(acak(-4, 4), acak(-4, 4), acak(-4, 4)), h: u, r: (u.x + u.y + u.z) / 3, R: u.length(), im: 1 / m,
      ii: new V(3 / (m * (u.y * u.y + u.z * u.z)), 3 / (m * (u.x * u.x + u.z * u.z)), 3 / (m * (u.x * u.x + u.y * u.y))), rupa: j, mode: o.mode ?? "bebas", panas: o.panas ?? 0, padam: o.padam ?? 0.5, bara: o.bara ?? 0,
      umur: 0, akhir: o.akhir ?? Infinity, kecil: 1, tembus: o.tembus ?? 0, diam: 0, tidur: false, basah: false, tapak: false, orbit: { r: acak(2.6, 5), a: acak(0, 6.28), y: acak(1.6, 5), w: acak(0.3, 0.55), s: acak(0.8, 1.7) }, tuju: { p: p.clone(), q: new THREE.Quaternion(), k: 0 }, kena: false, corak: Math.random(),
    };
    this.batu.push(b); return b;
  }
  /** ledakan: semua yang tidak terpasang terlempar menjauh dari `c`. */
  ledak(c: V3, jari: number, kuat: number, atas = 0.4) {
    const d = new V(); for (const b of this.batu) { if (b.mode === "pasang") continue; const L = d.subVectors(b.p, c).length() || 1, f = Math.max(0, 1 - L / jari); if (!f) continue; const s = (kuat * f * acak(0.75, 1.2)) / Math.max(0.75, Math.cbrt(1 / b.im) * 1.35); b.v.addScaledVector(d.multiplyScalar(1 / L), s); b.v.y += s * atas; b.w.set(b.w.x + acak(-1, 1) * s * 1.6, b.w.y + acak(-1, 1) * s, b.w.z + acak(-1, 1) * s * 1.6); this.bangun(b); }
  }
  /** sentakan: yang melayang terguncang di tempat. */
  sentak(k: number) { for (const b of this.batu) if (b.mode !== "pasang") { b.v.x += acak(-1, 1) * k; b.v.y += acak(-1.2, 0.6) * k; b.v.z += acak(-0.4, 1) * k; b.w.x += acak(-3, 3) * k; b.w.z += acak(-3, 3) * k; this.bangun(b); } }
  semua(mode: Mode, pilih: (b: Batu) => boolean = () => true) { for (const b of this.batu) if (pilih(b)) { b.mode = mode; this.bangun(b); } }
  /** batu yang sudah rebah menyusut lalu hilang bergantian. */
  sapu(mulai: number, sela: number) { for (const b of this.batu) if (b.akhir === Infinity) b.akhir = b.umur + mulai + Math.random() * sela; }
  bangun(b: Batu) { b.tidur = false; b.diam = 0; }

  /** tinggi tanah dari kisi yang dihitung sekali; di luar kisi dihitung langsung. */
  private tanah(x: number, z: number) {
    const S = 0.125, X = -4, Z = -18, W = 184, H = 192; if (x < X || z < Z || x >= X + W * S || z >= Z + H * S) return tinggi(x, z);
    if (!this.kisi) { this.kisi = new Float32Array(W * H); for (let i = 0; i < W * H; i++) this.kisi[i] = tinggi(X + ((i % W) + 0.5) * S, Z + (Math.floor(i / W) + 0.5) * S); }
    return this.kisi[Math.floor((z - Z) / S) * W + Math.floor((x - X) / S)];
  }
  siapkan() { this.tanah(0, 0); }

  /* ---------- tumbukan ---------- */
  private R9 = new Float64Array(9);
  private putar(b: Batu) { const { x, y, z, w } = b.q, R = this.R9; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w); R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w); R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y); }
  /** kebalikan momen lembam di sumbu dunia dikalikan (x, y, z). */
  private inersia(b: Batu, x: number, y: number, z: number, o: V3) { const R = this.R9, a = (R[0] * x + R[3] * y + R[6] * z) * b.ii.x, c = (R[1] * x + R[4] * y + R[7] * z) * b.ii.y, d = (R[2] * x + R[5] * y + R[8] * z) * b.ii.z; return o.set(R[0] * a + R[1] * c + R[2] * d, R[3] * a + R[4] * c + R[5] * d, R[6] * a + R[7] * c + R[8] * d); }
  private s1 = new V(); private s2 = new V(); private vc = new V(); private rn = new V(); private tg = new V();
  /** satu titik sentuh: dorongan tegak lurus dengan pantulan, lalu gesekan Coulomb. Mengembalikan besar dorongannya. */
  private sentuh(b: Batu, c: V3, n: V3, pantul: number) {
    const { vc, rn, s1, s2, tg } = this; vc.crossVectors(b.w, c).add(b.v); const vn = vc.dot(n); if (vn >= 0) return 0;
    rn.crossVectors(c, n); this.inersia(b, rn.x, rn.y, rn.z, s1); const j = (-(1 + (vn < -1.5 ? pantul : 0)) * vn) / (b.im + s1.dot(rn)); b.v.addScaledVector(n, j * b.im); b.w.addScaledVector(s1, j);
    vc.crossVectors(b.w, c).add(b.v); tg.copy(vc).addScaledVector(n, -vc.dot(n)); const vt = tg.length(); if (vt > 1e-4) { tg.multiplyScalar(-1 / vt); rn.crossVectors(c, tg); this.inersia(b, rn.x, rn.y, rn.z, s2); const k = Math.min(GESEK * j, vt / (b.im + s2.dot(rn))); b.v.addScaledVector(tg, k * b.im); b.w.addScaledVector(s2, k); }
    return j;
  }
  private c = new V(); private n = new V();
  private lantai(b: Batu) {
    b.tapak = false; if (b.p.y - b.R > L2 + 0.01) return;
    const R = this.R9, { c, n } = this, { x: hx, y: hy, z: hz } = b.h; let dalam = 0, keras = 0;
    for (let i = 0; i < 8; i++) {
      const s = b.rupa === "taring" && i & 2 ? 0.12 : 0.9, a = (i & 1 ? hx : -hx) * s, e = (i & 2 ? hy : -hy) * 0.95, f = (i & 4 ? hz : -hz) * s; c.set(R[0] * a + R[1] * e + R[2] * f, R[3] * a + R[4] * e + R[5] * f, R[6] * a + R[7] * e + R[8] * f);
      const x = b.p.x + c.x, y = b.p.y + c.y, z = b.p.z + c.z; if (y > L2 + 0.01) continue; const d = this.tanah(x, z) - y; if (d <= 0) continue;
      if (d > 0.5) { // menembus sisi tembok teras: didorong ke sisi yang lebih rendah
        n.set(this.tanah(x - 0.3, z) - this.tanah(x + 0.3, z), 0, this.tanah(x, z - 0.3) - this.tanah(x, z + 0.3)); if (n.lengthSq() < 1e-4) n.set(0, 1, 0); n.normalize(); this.sentuh(b, c, n, 0.3); b.p.addScaledVector(n, Math.min(0.05, d * 0.1)); continue;
      }
      n.set(0, 1, 0); keras += this.sentuh(b, c, n, 0.3); if (d > dalam) dalam = d; b.tapak = true;
    }
    if (dalam > 0.004) b.p.y += dalam * 0.6; if (keras * b.im > 1.6) this.hub.hantam(b, keras);
  }
  /** kotak dan badan tokoh diuji sebagai bola: cukup untuk memantul dan bergeser. */
  private benda(b: Batu) {
    const { c, n } = this, r = b.r * 0.92; let keras = 0;
    for (const k of this.dinding) {
      const x = Math.max(k.x0, Math.min(k.x1, b.p.x)), y = Math.max(k.y0, Math.min(k.y1, b.p.y)), z = Math.max(k.z0, Math.min(k.z1, b.p.z)); n.set(b.p.x - x, b.p.y - y, b.p.z - z); let L = n.length(); if (L > r) continue;
      if (L < 1e-4) { const s = [k.x1 - b.p.x, b.p.x - k.x0, k.z1 - b.p.z, k.y1 - b.p.y], i = s.indexOf(Math.min(...s)); n.set(i === 0 ? 1 : i === 1 ? -1 : 0, i === 3 ? 1 : 0, i === 2 ? 1 : 0); L = -Math.min(0.2, s[i]); } else n.multiplyScalar(1 / L);
      c.copy(n).multiplyScalar(-r); keras += this.sentuh(b, c, n, 0.36); b.p.addScaledVector(n, (r - L) * 0.7); if (n.y > 0.6) b.tapak = true;
    }
    for (const t of this.tubuh) { if (b.p.y > t.p.y + t.h + r || b.p.y < t.p.y - r) continue; n.set(b.p.x - t.p.x, 0, b.p.z - t.p.z); const L = n.length() || 1; if (L > t.r + r) continue; n.multiplyScalar(1 / L); c.copy(n).multiplyScalar(-r); this.sentuh(b, c, n, 0.4); b.p.addScaledVector(n, (t.r + r - L) * 0.6); }
    if (keras * b.im > 1.6) this.hub.hantam(b, keras);
  }
  private antar() {
    const B = this.batu.filter((b) => b.tembus <= 0 && b.mode !== "hisap").sort((a, b) => a.p.x - b.p.x), { n } = this;
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], b = B[j]; if (b.p.x - a.p.x > a.r + 0.95) break; if ((a.tidur && b.tidur) || (a.mode === "pasang" && b.mode === "pasang")) continue;
      const s = (a.r + b.r) * 0.96; n.subVectors(b.p, a.p); const L2_ = n.lengthSq(); if (L2_ > s * s || L2_ < 1e-8) continue; const L = Math.sqrt(L2_); n.multiplyScalar(1 / L);
      const ia = a.mode === "pasang" ? 0 : a.im, ib = b.mode === "pasang" ? 0 : b.im, jumlah = ia + ib, vn = (b.v.x - a.v.x) * n.x + (b.v.y - a.v.y) * n.y + (b.v.z - a.v.z) * n.z, geser = ((s - L) * 0.4) / jumlah; a.p.addScaledVector(n, -geser * ia); b.p.addScaledVector(n, geser * ib);
      if (vn < 0) {
        const k = (-(1 + (vn < -1.5 ? 0.25 : 0)) * vn) / jumlah; a.v.addScaledVector(n, -k * ia); b.v.addScaledVector(n, k * ib);
        // geseran permukaan memindahkan putaran
        this.tg.subVectors(b.v, a.v).addScaledVector(n, -((b.v.x - a.v.x) * n.x + (b.v.y - a.v.y) * n.y + (b.v.z - a.v.z) * n.z)); this.rn.crossVectors(n, this.tg); a.w.addScaledVector(this.rn, 0.25 / Math.max(0.1, a.r)); b.w.addScaledVector(this.rn, 0.25 / Math.max(0.1, b.r)); if (vn < -0.6) { this.bangun(a); this.bangun(b); }
      }
    }
  }

  private qs = new THREE.Quaternion(); private ar = new V();
  private gaya(b: Batu, dt: number) {
    const { ar } = this;
    if (b.mode === "bebas") { b.v.y -= BERAT * dt; b.v.addScaledVector(this.angin, dt); }
    else if (b.mode === "apung") {
      const o = b.orbit; o.a += o.w * dt; const s = Math.sin(this.t * o.s + b.corak * 9); ar.set(this.pusat.x + Math.cos(o.a) * o.r, this.pusat.y + o.y + s * 0.22, this.pusat.z + Math.sin(o.a) * o.r * 0.62).sub(b.p).multiplyScalar(9 * this.daya); const L = ar.length(); if (L > 34) ar.multiplyScalar(34 / L);
      b.v.y -= BERAT * dt * (1 - this.daya); b.v.addScaledVector(ar, dt).multiplyScalar(Math.exp(-dt * 3 * this.daya)); b.w.multiplyScalar(Math.exp(-dt * 0.7)); b.w.y += dt * o.w * 0.9;
    } else if (b.mode === "pasang") {
      const T = b.tuju; T.k = Math.min(1, T.k + dt * 1.1); const K = 14 + T.k * T.k * 210, D = 2 * Math.sqrt(K) * 0.92; ar.subVectors(T.p, b.p); const jauh = ar.length(); ar.multiplyScalar(K).addScaledVector(b.v, -D); const L = ar.length(), M = 60 + T.k * 340; if (L > M) ar.multiplyScalar(M / L); b.v.addScaledVector(ar, dt);
      const q = this.qs.copy(b.q).invert().premultiply(T.q); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const S = Math.sqrt(Math.max(0, 1 - q.w * q.w)), A = 2 * Math.acos(Math.min(1, q.w)); if (S > 1e-4) b.w.addScaledVector(ar.set(q.x / S, q.y / S, q.z / S), A * K * dt); b.w.multiplyScalar(Math.exp(-dt * D));
      if (!b.kena && jauh < 0.16) { b.kena = true; b.panas = 1; this.hub.kunci(b); }
    } else { ar.subVectors(this.lubang, b.p); const L = ar.length() || 1; ar.multiplyScalar(1 / L); b.v.addScaledVector(ar, (22 + 52 / (L + 0.6)) * dt); b.v.x += -ar.z * 9 * dt; b.v.z += ar.x * 9 * dt; b.v.multiplyScalar(Math.exp(-dt * 1.1)); if (L < 0.95) b.akhir = Math.min(b.akhir, b.umur); }
  }
  private langkah(dt: number) {
    this.t += dt;
    for (const b of this.batu) {
      if (b.tidur) continue; this.gaya(b, dt); const L = b.w.length(); if (L > 22) b.w.multiplyScalar(22 / L);
      b.p.addScaledVector(b.v, dt); const w = b.w, q = b.q, h = dt * 0.5; q.set(q.x + h * (w.x * q.w + w.y * q.z - w.z * q.y), q.y + h * (w.y * q.w + w.z * q.x - w.x * q.z), q.z + h * (w.z * q.w + w.x * q.y - w.y * q.x), q.w - h * (w.x * q.x + w.y * q.y + w.z * q.z)).normalize();
      if (b.tembus > 0) { b.tembus -= dt; continue; } if (b.mode === "pasang" || b.mode === "hisap") continue;
      this.putar(b); this.lantai(b); if (b.mode === "bebas") this.benda(b);
      if (b.p.y < AIR && this.tanah(b.p.x, b.p.z) < AIR) { if (!b.basah) { b.basah = true; this.hub.cebur(b.p, b.r); b.akhir = Math.min(b.akhir, b.umur + 0.7); } b.v.multiplyScalar(Math.exp(-dt * 6)); }
      if (b.tapak && b.mode === "bebas") { b.w.multiplyScalar(Math.exp(-dt * 1.4)); if (b.v.lengthSq() < 0.05 && b.w.lengthSq() < 0.16) { b.diam += dt; if (b.diam > 0.3) { b.tidur = true; b.v.set(0, 0, 0); b.w.set(0, 0, 0); } } else b.diam = 0; }
    }
    this.antar();
  }
  update(dt: number) {
    if (!this.batu.length) return;
    // jumlah langkah mengikuti waktu adegan, jadi gerak lambat tetap mulus
    if (dt > 0) { const n = Math.min(5, Math.ceil(dt / LANGKAH)), h = Math.min(dt, 0.06) / n; for (let i = 0; i < n; i++) this.langkah(h); }
    let n = 0; for (const b of this.batu) { b.umur += dt; b.panas = b.panas > b.bara ? Math.max(b.bara, b.panas - b.padam * dt) : Math.min(b.bara, b.panas + 2.4 * dt); if (b.umur > b.akhir) b.kecil -= dt * (b.mode === "hisap" ? 4.5 : 1.7); if (b.kecil > 0 && b.p.y > -8) this.batu[n++] = b; } this.batu.length = n;
    this.gambar();
  }
  private o = new THREE.Matrix4(); private sk = new V();
  private gambar() {
    const n: Record<Rupa, number> = { balok: 0, pecahan: 0, taring: 0 };
    for (const b of this.batu) { const J = this.jala[b.rupa], i = n[b.rupa]++; J.m.setMatrixAt(i, this.o.compose(b.p, b.q, this.sk.copy(b.h).multiplyScalar(b.kecil))); J.ukur.setXYZ(i, b.h.x, b.h.y, b.h.z); J.isi.setXY(i, b.panas, b.corak); }
    for (const k in this.jala) { const J = this.jala[k as Rupa], c = n[k as Rupa]; J.m.count = c; J.m.visible = c > 0; if (c) { J.m.instanceMatrix.needsUpdate = J.ukur.needsUpdate = J.isi.needsUpdate = true; } }
  }
}

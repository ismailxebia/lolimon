/**
 * Petir untuk adegan di peta: saluran tipis yang bentuknya fraktal (dibelah dua berulang, patahan besar dan kecil sekaligus), bukan zigzag rata.
 * Urutan hidupnya mengikuti petir sungguhan: menjalar dari pangkal, menyala putih, cabangnya padam duluan, saluran utamanya tersambar ulang beberapa kali dengan patahan kecil yang berganti, lalu tinggal bara yang putus-putus.
 */
import * as THREE from "three";
import type { Peta } from "./peta";

type V3 = THREE.Vector3;
/** satu titik saluran; `t` = saat sambaran sampai di titik itu. */
interface Titik { p: V3; t: number }
interface Saluran { kasar: Titik[]; halus: Titik[]; tebal: number[]; r: number; kacau: number; usia: number; ulang: number[]; ke: number; cabang: boolean; benih: number }
export interface AturPetir { /** setengah lebar inti salurannya (satuan dunia). */ tebal?: number; kacau?: number; cabang?: number; usia?: number; /** lama menjalar dari pangkal ke ujung. */ jalar?: number; ulang?: number }

const rnd = (a: number, b: number) => a + Math.random() * (b - a), PENDAR = 4, MAKS = 5200;
const lonceng = () => Math.random() + Math.random() + Math.random() - 1.5;

export class Petir {
  private S: Saluran[] = []; private t = 0; private geo = new THREE.BufferGeometry(); private pos = new Float32Array(MAKS * 6); private sifat = new Float32Array(MAKS * 8); private pandang = new THREE.Vector3(0, 0, -1); private mati = false;
  constructor(private P: Peta, dur: number) {
    const idx: number[] = []; for (let i = 0; i < MAKS - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    this.geo.setIndex(idx); this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); this.geo.setAttribute("aS", new THREE.BufferAttribute(this.sifat, 4).setUsage(THREE.DynamicDrawUsage));
    const vs = "attribute vec4 aS; varying vec4 s; void main(){ s = aS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
    // s.x = sisi -1..1 (inti = 1/PENDAR), s.y = panas 0..1, s.z = jarak sepanjang saluran, s.w = sisa umur
    const fs = (inti: boolean) => `varying vec4 s; float h(float x){ return fract(sin(x * 127.1) * 43758.5453); } float n(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h(i), h(i + 1.0), f); }
      void main(){ float a = abs(s.x) * ${PENDAR}.0, q = clamp(s.y, 0.0, 1.0); if (q < 0.015) discard; float putus = smoothstep(0.0, 0.16, n(s.z * 5.0) * 0.6 + n(s.z * 17.0) * 0.4 - (1.0 - s.w) * 0.75 + 0.12); float lebar = 0.45 + 0.55 * q;
        vec3 bara = mix(vec3(0.75, 0.2, 0.03), vec3(1.25, 0.66, 0.14), smoothstep(0.05, 0.4, q)); vec3 pijar = mix(bara, vec3(2.1, 1.95, 1.5), smoothstep(0.35, 0.8, q));
        ${inti ? "if (a > lebar || putus < 0.5) discard; gl_FragColor = vec4(1.0);" : "vec3 c = a < lebar ? pijar * (0.4 + 0.6 * q) * putus : vec3(1.0, 0.56, 0.14) * pow(max(0.0, 1.0 - (a - lebar) / (4.0 - lebar)), 2.6) * 0.42 * q * putus; if (c.r < 0.006) discard; gl_FragColor = vec4(c, 1.0);"} }`;
    const m = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: vs, fragmentShader: fs(false) })); m.frustumCulled = false; m.renderOrder = 8; m.userData.own = true;
    // intinya dicatat di kedalaman supaya tetap tajam dan tidak ikut buram bersama latar
    const d = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ transparent: true, colorWrite: false, side: THREE.DoubleSide, vertexShader: vs, fragmentShader: fs(true) })); d.frustumCulled = false; d.renderOrder = 9; d.userData.own = true; m.add(d);
    P.fx.run(dur, (_k, dt) => this.maju(dt), m);
  }
  selesai() { this.mati = true; this.S = []; }
  /** arah melintang di bidang layar, supaya patahannya selalu terlihat. */
  private sisi(d: V3) { return d.clone().cross(this.pandang).normalize(); }
  /** membelah tiap ruas dua kali lipat sampai ruasnya pendek; simpangannya sebanding dengan panjang ruas, jadi patahan besar dan kecil punya watak yang sama. */
  private belah(A: Titik[], kacau: number, pendek: number) {
    let Q = A; for (let z = 0; z < 7; z++) { let ada = false; const R: Titik[] = [Q[0]]; for (let i = 0; i < Q.length - 1; i++) { const a = Q[i], b = Q[i + 1], d = b.p.clone().sub(a.p), L = d.length(); if (L > pendek) { ada = true; const f = rnd(0.36, 0.64); R.push({ p: a.p.clone().addScaledVector(d, f).addScaledVector(this.sisi(d), lonceng() * kacau * L * 1.5).addScaledVector(this.pandang, lonceng() * kacau * L * 0.4), t: a.t + (b.t - a.t) * f }); } R.push(b); } Q = R; if (!ada) break; } return Q;
  }
  private buat(kasar: Titik[], r: number, kacau: number, usia: number, ulang: number, cabang: boolean) {
    const s: Saluran = { kasar, halus: [], tebal: [], r, kacau, usia, cabang, ke: 0, benih: rnd(0, 99), ulang: [] }; let t = 0; for (let i = 0; i < ulang; i++) s.ulang.push((t += rnd(0.05, 0.13))); this.rinci(s); this.S.push(s); return s;
  }
  private rinci(s: Saluran) { s.halus = this.belah(s.kasar, s.kacau, Math.max(0.07, s.r * 4)); let w = rnd(0.7, 1.2); s.tebal = s.halus.map(() => (w = Math.min(1.45, Math.max(0.55, w + rnd(-0.16, 0.16))))); }
  /** saluran lewat titik-titik yang sudah punya waktu. Cabangnya condong ke arah sambaran, makin ke ujung makin halus, sebagian bercabang lagi. */
  alur(titik: Titik[], o: AturPetir = {}) {
    if (this.mati || titik.length < 2) return; const { tebal = 0.02, kacau = 0.15, cabang = 3, usia = 0.45, ulang = 2 } = o; this.P.g.camera.getWorldDirection(this.pandang); for (const q of titik) if (!q.t) q.t = this.t;
    const s = this.buat(titik, tebal, kacau, usia, ulang, false), H = s.halus; let L = 0; for (let i = 1; i < H.length; i++) L += H[i].p.distanceTo(H[i - 1].p);
    const dahan = (H: Titik[], L: number, r: number, n: number, anak: boolean) => { for (let i = 0; i < n; i++) {
      const j = Math.floor(H.length * rnd(0.08, 0.85)), q = H[j], m = H[Math.min(H.length - 1, j + 5)].p.clone().sub(H[Math.max(0, j - 3)].p); if (m.lengthSq() < 1e-6) continue; m.normalize(); const a = rnd(0.3, 0.85) * (Math.random() < 0.5 ? -1 : 1), p = Math.min(1.7, L * rnd(0.08, 0.3) * (0.5 + Math.random())), d = m.clone().multiplyScalar(Math.cos(a)).addScaledVector(this.sisi(m), Math.sin(a)); d.y -= 0.12;
      const c = this.buat([{ p: q.p.clone(), t: q.t }, { p: q.p.clone().addScaledVector(d, p), t: q.t + p * 0.03 }], r, kacau * 1.25, usia * rnd(0.22, 0.5), Math.random() < 0.4 ? 1 : 0, true); if (anak && Math.random() < 0.55) dahan(c.halus, p, r * 0.6, 1, false);
    } }; dahan(H, L, tebal * 0.55, cabang, true);
  }
  sambar(a: V3, b: V3, o: AturPetir = {}) { this.alur([{ p: a.clone(), t: this.t + 1e-4 }, { p: b.clone(), t: this.t + (o.jalar ?? 0.035) }], o); }
  /** waktu petir sekarang, untuk menyusun alur yang menyusul gerakan. */
  get kini() { return this.t; }
  private maju(dt: number) {
    this.t += dt; const T = this.t, c = new THREE.Vector3(), d = new THREE.Vector3(), w = new THREE.Vector3(), p = this.pos, u = this.sifat; this.P.g.camera.getWorldDirection(c); this.pandang.copy(c); let n = 0; this.S = this.S.filter((s) => T - s.kasar[s.kasar.length - 1].t < s.usia);
    for (const s of this.S) {
      while (s.ke < s.ulang.length && T - s.kasar[s.kasar.length - 1].t > s.ulang[s.ke]) { s.ke++; if (!s.cabang) this.rinci(s); }
      const H = s.halus, m = H.length; if (n + m + 2 > MAKS) break; let jarak = s.benih, awal = true;
      for (let i = 0; i < m; i++) {
        const q = H[i], umur = T - q.t; if (umur < 0) break; const k = Math.min(1, umur / s.usia); let panas = Math.exp(-umur / 0.075); for (const x of s.ulang) if (umur > x) panas = Math.max(panas, 0.85 * Math.exp(-(umur - x) / 0.05)); panas = Math.max(panas, (s.cabang ? 0.3 : 0.46) * (1 - k) ** 1.5);
        d.subVectors(H[Math.min(m - 1, i + 1)].p, H[Math.max(0, i - 1)].p); if (i) jarak += q.p.distanceTo(H[i - 1].p); w.crossVectors(d, c).normalize().multiplyScalar(s.r * PENDAR * s.tebal[i] * (s.cabang ? 1 - 0.85 * (i / (m - 1)) : 1));
        const tulis = (kosong: boolean) => { const f = kosong ? 0 : 1, j = n * 6, l = n * 8; p[j] = q.p.x + w.x * f; p[j + 1] = q.p.y + w.y * f; p[j + 2] = q.p.z + w.z * f; p[j + 3] = q.p.x - w.x * f; p[j + 4] = q.p.y - w.y * f; p[j + 5] = q.p.z - w.z * f; u[l] = 1; u[l + 4] = -1; u[l + 1] = u[l + 5] = kosong ? 0 : panas; u[l + 2] = u[l + 6] = jarak; u[l + 3] = u[l + 7] = 1 - k; n++; };
        if (awal) { tulis(true); awal = false; } tulis(false); if (i === m - 1 || H[i + 1].t > T) tulis(true);
      }
    }
    this.geo.setDrawRange(0, Math.max(0, n - 1) * 6); this.geo.attributes.position.needsUpdate = this.geo.attributes.aS.needsUpdate = true;
  }
}

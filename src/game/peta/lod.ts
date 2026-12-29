/**
 * LOD (tingkat rincian). Yang dekat pusat kamera digambar penuh; makin jauh makin sederhana; yang di luar layar tidak digambar.
 *  - daun & rumput: dibagi petak. Kartu tiap petak diacak urutannya, jadi menggambar `n` kartu pertama saja sudah mewakili bentuknya. Yang tersisa membesar
 *    supaya rimbunnya sama, dan kartu yang hampir hilang mengecil dulu: tidak pernah ada yang mendadak muncul.
 *  - batu, genteng: tiga bentuk (halus, sedang, kasar), berganti menurut jarak dengan jeda supaya tidak bolak-balik.
 *  - pantulan air dan bayangan: memakai kartu yang lebih sedikit lagi.
 */
import * as THREE from "three";
import { hemat } from "../mutu";
import { rng } from "../textures";
import { GABUNG, JalaBanyak, jalaKartu, type Potong } from "./gabung";

const DEKAT = 8, BATAS = 27, SISA = 0.3, PITA = 0.12, PETAK = 7;
/** jarak ganti bentuk batu dan genteng; lebih jauh dari `HILANG` tidak digambar. */
const GANTI = [9, 17], HILANG = 40, JEDA = 0.8;
export const lod = { uFokus: { value: new THREE.Vector3() }, uPas: { value: 1 }, uWarnaLod: { value: 0 }, uPandang: { value: new THREE.Vector4(0.7, 0.7, 0.4, 0.9) } };
const jepit = (x: number) => Math.max(0, Math.min(1, x)), f = (n: number) => n.toFixed(3);
/** kerapatan kartu (0..1) menurut jarak mendatar dari pusat kamera. */
export const rapat = (r: number) => { const t = jepit((r - DEKAT) / (BATAS - DEKAT)); return 1 - (1 - SISA) * t * t * (3 - 2 * t); };
export const GLSL_LOD = `uniform vec3 uFokus; uniform float uPas, uWarnaLod;
  float rapat(vec2 p){ return 1.0 - ${f(1 - SISA)} * smoothstep(${f(DEKAT)}, ${f(BATAS)}, distance(p, uFokus.xz)); }
  /** x = skala kartu ini, 0 = tidak terlihat */
  float ukuranLod(vec2 p, float u, float hemat){ float d = rapat(p) * uPas * hemat, e = d * ${f(1 + PITA)}; return (1.0 - smoothstep(e - ${f(PITA)}, e, u)) * min(2.1, inversesqrt(d)); }
  vec3 warnaLod(vec2 p){ float d = rapat(p); return mix(vec3(1.0), d > 0.86 ? vec3(0.5, 1.5, 0.6) : d > 0.55 ? vec3(1.7, 1.4, 0.35) : vec3(1.9, 0.45, 0.4), uWarnaLod); }`;
/** Yang berdiri di antara kamera dan pusat pandangan menyingkir utuh; yang di pinggir layar tetap ada sebagai bingkai. 1 = digambar, 0 = menyingkir.
 *  Pohon dihitung di shader dari pangkalnya (x, z, tinggi pucuk). uPandang = sin/cos arah kamera, sin/cos sudut turunnya. */
export const GLSL_BUKA = `uniform vec4 uPandang;
  float bukaanPohon(vec3 akar){ if (akar.z < -50.0) return 1.0; vec2 q = akar.xy - uFokus.xz; float s = dot(q, uPandang.xy), r = abs(dot(q, vec2(uPandang.y, -uPandang.x))), t = (akar.z - uFokus.y) * uPandang.w - s * uPandang.z;
    return 1.0 - smoothstep(2.0, 4.5, s) * smoothstep(-3.4, -2.0, t) * max(1.0 - smoothstep(3.5, 6.0, r), smoothstep(12.0, 14.5, s)); }`;
/** batas banyaknya gedung; tiap gedung punya satu nilai yang berganti pelan, jadi tidak pernah berhenti setengah hilang. */
const MAKS_GEDUNG = 24, uGedung = { value: new Array<number>(MAKS_GEDUNG).fill(1) };
/** benda yang menyingkir utuh, bertitik-titik hanya selama peralihannya: batang dan pelepah bersama daunnya (atribut aAkar), atau satu gedung (atribut aGedung). */
export function menyingkir<T extends THREE.Material>(m: T, gedung = false): T {
  const lama = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { lama.call(m, s, r); s.uniforms.uFokus = lod.uFokus; s.uniforms.uPandang = lod.uPandang; s.uniforms.uGedung = uGedung;
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nvarying float vBuka; ${gedung ? `attribute float aGedung; uniform float uGedung[${MAKS_GEDUNG}];` : `uniform vec3 uFokus; attribute vec3 aAkar; ${GLSL_BUKA}`}`).replace("#include <begin_vertex>", `#include <begin_vertex>\nvBuka = ${gedung ? "aGedung < -0.5 ? 1.0 : uGedung[int(aGedung + 0.5)]" : "bukaanPohon(aAkar)"};`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vBuka;").replace("#include <map_fragment>", "{ vec2 b_ = mod(floor(gl_FragCoord.xy / 2.0), 4.0); if (mod(b_.x * 5.0 + b_.y * 7.0 + b_.x * b_.y * 3.0, 16.0) / 16.0 >= vBuka) discard; }\n#include <map_fragment>"); };
  const kunci = m.customProgramCacheKey; m.customProgramCacheKey = () => `singkir${gedung}` + kunci.call(m); return m;
}
/** satu bangunan: tapaknya, tinggi lantai dan puncaknya. Fondasi dan barang rendah di dalamnya tidak ikut hilang. */
export interface Gedung { x0: number; x1: number; z0: number; z1: number; lantai: number; puncak: number }
const milik = (G: Gedung[], x: number, z: number, bawah: number, atas: number) => G.findIndex((q) => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 && (bawah > q.lantai + 0.35 || atas > q.lantai + 1.2));
/** tandai sepotong bangunan dengan gedung tempatnya berdiri. `di` dipakai untuk potongan yang disebar (genteng). */
export function tandai(g: THREE.BufferGeometry, G: Gedung[], di?: { x: number; z: number }) {
  g.computeBoundingBox(); const b = g.boundingBox!, i = di ? milik(G, di.x, di.z, 99, 99) : milik(G, (b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2, b.min.y, b.max.y);
  g.setAttribute("aGedung", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(i), 1)); return g;
}
/** gedung mana yang sedang menghalangi pandangan. `isi` = benda satuan (jendela, pintu, panji) yang disembunyikan bersama gedungnya. */
export function penyingkir(isi: THREE.Object3D[], G: Gedung[]) {
  const D = isi.map((o) => ({ o, i: milik(G, o.position.x, o.position.z, o.name === "utuh" ? 99 : o.position.y, o.position.y) })).filter((q) => q.i >= 0), hilang = G.map(() => false), nilai = uGedung.value;
  return (dt: number) => {
    const P = lod.uPandang.value, F = lod.uFokus.value;
    G.forEach((g, i) => {
      const x = (g.x0 + g.x1) / 2 - F.x, z = (g.z0 + g.z1) / 2 - F.z, w = (g.x1 - g.x0) / 2, s = x * P.x + z * P.y, r = Math.abs(x * P.y - z * P.x), t = (g.puncak - F.y) * P.w - s * P.z, j = hilang[i] ? 0.5 : 0; // jeda: tidak bolak-balik di ambang batas
      hilang[i] = s > w * 0.25 + 1 - j && t > -0.9 - j && (r < w * 0.6 + 0.7 + j || s > 12.5 - j); nilai[i] += ((hilang[i] ? 0 : 1) - nilai[i]) * (1 - Math.exp(-dt * 9)); if (Math.abs(nilai[i] - (hilang[i] ? 0 : 1)) < 0.03) nilai[i] = hilang[i] ? 0 : 1;
    });
    for (const q of D) q.o.visible = nilai[q.i] > 0.5;
  };
}
/** bayangan cukup separuh kartu. */
export const HEMAT_BAYANG = hemat(0.42, 0.55);
const PANTUL = hemat(0.24, 0.36);
/** arah bayangan jatuh per satuan tinggi. */
export const JATUH = new THREE.Vector3(1.1, 0, -0.77);

/** ruang di luar layar untuk batu: bayangan dan pantulannya bisa masuk layar walau batunya tidak. */
const LONGGAR = 3;

interface Petak { m?: THREE.Mesh; g?: THREE.InstancedBufferGeometry; n: number; c: THREE.Vector3; r: number; bayang: boolean; pakai: number }
/** HP: petak di dalam satu jala gabungan. `n` = seluruh indeksnya, `petak` = angka LOD-nya, `jatuh` = bayangannya mengenai layar. */
interface PotongPetak extends Potong { petak: Petak & { jatuh?: boolean } }
interface Sebaran { im: THREE.InstancedMesh[]; isi: { m: THREE.Matrix4; c: THREE.Color; x: number; z: number; r: number; k: number }[] }
interface Bentuk { m: THREE.Object3D[]; x: number; z: number; k: number }
export interface AngkaLod { kartu: number; semua: number; petak: number; petakSemua: number; batu: number[]; atap: number[]; tokoh: number[]; pantul: boolean }

export class Lod {
  private petak: (Petak & { jatuh?: boolean })[] = []; private mantul = false; private sebaran: Sebaran[] = []; private bentuk: Bentuk[] = [];
  private pf = new THREE.Vector3(1e9, 0, 0); private pk = new THREE.Quaternion(0, 0, 0, 0); private pl = 0; private fr = new THREE.Frustum(); private pv = new THREE.Matrix4(); private bola = new THREE.Sphere(); private pv3 = new THREE.Vector3();
  angka: AngkaLod = { kartu: 0, semua: 0, petak: 0, petakSemua: 0, batu: [0, 0, 0], atap: [0, 0, 0], tokoh: [0, 0, 0], pantul: true };

  /** kartu daun atau rumput -> beberapa mesh sepetak. `a` = nilai per kartu (tiga angka tiap kartu). */
  kartu(a: Record<string, number[]>, dasar: THREE.BufferGeometry, mat: { m: THREE.Material; d: THREE.Material }, bayang: boolean) {
    const grup = new THREE.Group(), rd = rng(311), P = a.iPos, laci = new Map<string, number[]>();
    for (let i = 0; i < P.length / 3; i++) { const k = `${Math.floor(P[i * 3] / PETAK)},${Math.floor(P[i * 3 + 2] / PETAK)}`; if (!laci.has(k)) laci.set(k, []); laci.get(k)!.push(i); }
    for (const id of laci.values()) for (let i = id.length - 1; i > 0; i--) { const j = Math.floor(rd() * (i + 1)); [id[i], id[j]] = [id[j], id[i]]; }
    if (GABUNG) {
      const J = dasar.index!.count, semua = [...laci.values()], v = new THREE.Vector3(), Q: PotongPetak[] = []; let mulai = 0;
      for (const id of semua) {
        const b = new THREE.Box3(); id.forEach((s) => b.expandByPoint(v.set(P[s * 3], P[s * 3 + 1], P[s * 3 + 2]))); const s = b.getBoundingSphere(new THREE.Sphere()), petak = { n: id.length, c: s.center, r: s.radius + 1.3, bayang, pakai: id.length, jatuh: true };
        this.petak.push(petak); Q.push({ mulai, n: id.length * J, c: petak.c, r: petak.r, petak }); mulai += id.length * J;
      }
      const m = new JalaBanyak(jalaKartu(a, dasar, semua), mat.m, Q, ({ petak: q }, B) => (B ? (q.jatuh ? Math.ceil(q.pakai * HEMAT_BAYANG) : 0) : this.mantul ? Math.ceil(q.pakai * PANTUL) : q.pakai) * J, true);
      m.customDepthMaterial = mat.d; m.castShadow = bayang; m.receiveShadow = true; grup.add(m); return grup;
    }
    for (const id of laci.values()) {
      const g = new THREE.InstancedBufferGeometry(), n = id.length, kotak = new THREE.Box3(), v = new THREE.Vector3(); g.setIndex(dasar.index); for (const k of ["position", "uv", "normal"]) g.setAttribute(k, dasar.attributes[k]);
      for (const [k, isi] of Object.entries(a)) { const o = new Float32Array(n * 3); id.forEach((s, i) => { o[i * 3] = isi[s * 3]; o[i * 3 + 1] = isi[s * 3 + 1]; o[i * 3 + 2] = isi[s * 3 + 2]; }); g.setAttribute(k, new THREE.InstancedBufferAttribute(o, 3)); }
      g.setAttribute("iU", new THREE.InstancedBufferAttribute(new Float32Array(id.map((_, i) => (i + 0.5) / n)), 1)); g.instanceCount = n;
      id.forEach((s) => kotak.expandByPoint(v.set(P[s * 3], P[s * 3 + 1], P[s * 3 + 2]))); g.boundingBox = kotak; g.boundingSphere = kotak.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 1.3;
      const m = new THREE.Mesh(g, mat.m); m.customDepthMaterial = mat.d; m.castShadow = bayang; m.receiveShadow = true; grup.add(m);
      const p: Petak = { m, g, n, c: g.boundingSphere.center, r: g.boundingSphere.radius, bayang, pakai: n }; this.petak.push(p);
      if (bayang) { m.onBeforeShadow = () => { g.instanceCount = Math.ceil(p.pakai * HEMAT_BAYANG); }; m.onAfterShadow = () => { g.instanceCount = p.pakai; }; }
    }
    return grup;
  }
  /** benda yang tersebar (batu): tiap butir memilih bentuknya sendiri. */
  sebar(geo: THREE.BufferGeometry[], mat: THREE.Material, isi: { m: THREE.Matrix4; c: THREE.Color }[]) {
    const grup = new THREE.Group(), im = geo.map((g) => { const q = new THREE.InstancedMesh(g, mat, isi.length); q.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(isi.length * 3), 3); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; q.count = 0; grup.add(q); return q; });
    this.sebaran.push({ im, isi: isi.map((q) => ({ ...q, x: q.m.elements[12], z: q.m.elements[14], r: q.m.getMaxScaleOnAxis() * 1.3 + LONGGAR, k: -1 })) }); return grup;
  }
  /** satu benda besar (atap) dengan beberapa bentuk siap pakai. */
  tingkat(m: THREE.Object3D[], x: number, z: number) { m.forEach((q, i) => (q.visible = i === 0)); this.bentuk.push({ m, x, z, k: 0 }); }

  private pilih(r: number, k: number, n: number) { let q = r < GANTI[0] ? 0 : r < GANTI[1] ? 1 : 2; if (k >= 0 && q !== k && Math.abs(r - GANTI[Math.min(q, k)]) < JEDA) q = k; return Math.min(q, n - 1); }
  /** dipanggil tiap frame setelah kamera digerakkan. */
  update(fokus: THREE.Vector3, kamera: THREE.Camera) {
    lod.uFokus.value.copy(fokus); this.fr.setFromProjectionMatrix(this.pv.multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse));
    const A = this.angka; A.kartu = A.semua = A.petak = 0; A.petakSemua = this.petak.length;
    for (const p of this.petak) {
      const r = Math.max(0, Math.hypot(p.c.x - fokus.x, p.c.z - fokus.z) - p.r), tampak = this.fr.intersectsSphere(this.bola.set(p.c, p.r));
      p.pakai = Math.min(p.n, Math.ceil(p.n * rapat(r) * (1 + PITA))); if (p.g) p.g.instanceCount = p.pakai;
      if (p.bayang) { if (!tampak) { this.bola.center.copy(p.c).addScaledVector(JATUH, 4); this.bola.radius = p.r + 4; } p.jatuh = tampak || this.fr.intersectsSphere(this.bola); if (p.m) p.m.castShadow = p.jatuh; }
      A.semua += p.n; if (tampak) { A.petak++; A.kartu += p.pakai; }
    }
    // batu dipilih ulang saat pusat pandangan bergeser, kamera menoleh, atau bidikannya melebar
    const q0 = kamera.quaternion, luas = kamera.position.distanceTo(fokus); if (Math.hypot(fokus.x - this.pf.x, fokus.z - this.pf.z) < 0.5 && Math.abs(q0.dot(this.pk)) > 0.99996 && Math.abs(luas - this.pl) < 0.5) return; this.pf.copy(fokus); this.pk.copy(q0); this.pl = luas;
    A.batu = [0, 0, 0]; A.atap = [0, 0, 0];
    for (const s of this.sebaran) {
      const n = s.im.map(() => 0);
      for (const q of s.isi) { const r = Math.hypot(q.x - fokus.x, q.z - fokus.z); if (r > HILANG || !this.fr.intersectsSphere(this.bola.set(this.pv3.setFromMatrixPosition(q.m), q.r))) { q.k = -1; continue; } q.k = this.pilih(r, q.k, s.im.length); const im = s.im[q.k]; im.setMatrixAt(n[q.k], q.m); im.setColorAt(n[q.k]++, q.c); A.batu[q.k]++; }
      s.im.forEach((im, i) => { im.count = n[i]; im.visible = n[i] > 0; im.instanceMatrix.needsUpdate = im.instanceColor!.needsUpdate = true; });
    }
    for (const b of this.bentuk) { b.k = this.pilih(Math.hypot(b.x - fokus.x, b.z - fokus.z), b.k, b.m.length); b.m.forEach((m, i) => (m.visible = i === b.k)); A.atap[b.k]++; }
  }
  /** pantulan di air cukup sepertiga kartu. */
  pantul(nyala: boolean) { lod.uPas.value = nyala ? PANTUL : 1; this.mantul = nyala; for (const p of this.petak) if (p.g) p.g.instanceCount = nyala ? Math.ceil(p.pakai * PANTUL) : p.pakai; }
  /** apakah salah satu titik ini ada di layar? */
  tampak(titik: THREE.Vector3[], r: number) { for (const c of titik) if (this.fr.intersectsSphere(this.bola.set(c, r))) return true; return false; }
}

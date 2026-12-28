/**
 * GABUNG (hanya HP): banyak benda diam digambar dengan satu perintah. Bentuk, bahan, dan shadernya tetap yang asli; yang hilang cuma ongkos prosesor
 * untuk menyiapkan benda satu per satu.
 *  - `JalaBanyak`: satu mesh berisi banyak potong. Tiap lintasan (gambar utama, bayangan, pantulan) memilih sendiri potong mana yang digambar.
 *  - `Penggabung`: perabot diam yang bahannya sama. Benda aslinya tetap di tempatnya sebagai penanda: disembunyikan seperti biasa ikut hilang, dan kalau ternyata
 *    bergerak atau berganti bahan ia dikeluarkan dari gabungan dan digambar sendiri lagi.
 */
import * as THREE from "three";
import { HP } from "../mutu";

/** `?gabung=0` di alamat mematikannya, untuk membandingkan gambar dan kecepatannya. */
export const GABUNG = HP && new URLSearchParams(location.search).get("gabung") !== "0";
/** satu potong: letaknya di daftar indeks dan bola pembungkusnya (ruang jalanya). */
export interface Potong { mulai: number; n: number; c: THREE.Vector3; r: number }
type Pilih<P> = (p: P, bayang: boolean) => number;

const fr = new THREE.Frustum(), pv = new THREE.Matrix4(), mv = new THREE.Matrix4(), bola = new THREE.Sphere();
export class JalaBanyak<P extends Potong> extends THREE.Mesh {
  private awal: Int32Array; private banyak: Int32Array; private isi = 0; private urut: { p: P; z: number }[];
  /** `pilih` = berapa indeks dari potong ini yang digambar (0 = tidak ada); selalu dari depan daftarnya. `dekatDulu` = urutkan dari yang terdekat, supaya yang tertutup tidak dihitung. */
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, potong: P[], private pilih: Pilih<P>, private dekatDulu = false) {
    super(geo, mat); this.frustumCulled = false; this.awal = new Int32Array(potong.length); this.banyak = new Int32Array(potong.length); this.urut = potong.map((p) => ({ p, z: 0 }));
    this.onBeforeRender = (_r, _s, k) => this.susun(k, false); this.onAfterRender = (r) => this.sisanya(r);
    this.onBeforeShadow = (_r, _o, _k, matahari) => this.susun(matahari, true); this.onAfterShadow = (r) => this.sisanya(r);
  }
  private susun(kamera: THREE.Camera, bayang: boolean) {
    // dihitung di ruang jala ini sendiri: gelanggang duel liar digeser dari titik nol
    fr.setFromProjectionMatrix(pv.multiplyMatrices(kamera.projectionMatrix, mv.multiplyMatrices(kamera.matrixWorldInverse, this.matrixWorld))); const U = this.urut;
    if (this.dekatDulu && !bayang) { // hampir selalu sudah urut dari frame sebelumnya, jadi sisipan paling murah
      const e = mv.elements; for (const q of U) q.z = -(e[2] * q.p.c.x + e[6] * q.p.c.y + e[10] * q.p.c.z);
      for (let i = 1; i < U.length; i++) { const q = U[i]; let j = i - 1; for (; j >= 0 && U[j].z > q.z; j--) U[j + 1] = U[j]; U[j + 1] = q; }
    }
    let n = 0; for (const { p } of U) { const k = this.pilih(p, bayang); if (k > 0 && fr.intersectsSphere(bola.set(p.c, p.r))) { this.awal[n] = p.mulai * 4; this.banyak[n++] = k; } }
    // potong pertama digambar three.js seperti biasa; sisanya menyusul dengan shader dan data yang masih terpasang
    this.isi = n; this.geometry.setDrawRange(n ? this.awal[0] / 4 : 0, n ? this.banyak[0] : 0);
  }
  private sisanya(r: THREE.WebGLRenderer) {
    const n = this.isi - 1; if (n < 1) return; const gl = r.getContext(), md = gl.getExtension("WEBGL_multi_draw"); let jumlah = 0;
    if (md) md.multiDrawElementsWEBGL(gl.TRIANGLES, this.banyak, 1, gl.UNSIGNED_INT, this.awal, 1, n);
    for (let i = 1; i <= n; i++) { jumlah += this.banyak[i]; if (!md) gl.drawElements(gl.TRIANGLES, this.banyak[i], gl.UNSIGNED_INT, this.awal[i]); }
    const I = r.info.render; I.calls += md ? 1 : n; I.triangles += jumlah / 3;
  }
}

/** kartu daun atau rumput sepetak-sepetak -> satu geometri biasa (4 titik per kartu). Nama atributnya sama dengan yang ter-instance, jadi shadernya tidak tahu bedanya. */
export function jalaKartu(a: Record<string, number[]>, dasar: THREE.BufferGeometry, petak: number[][]) {
  const g = new THREE.BufferGeometry(), N = petak.reduce((s, q) => s + q.length, 0), D = dasar.attributes, T = D.position.count, ix = dasar.index!, J = ix.count;
  // letak dan arah tetap presisi penuh; sisanya cukup setengah presisi (galatnya jauh di bawah satu tingkat warna layar)
  for (const [k, isi] of Object.entries(a)) {
    const o = new Float32Array(N * T * 3); let w = 0; for (const id of petak) for (const s of id) for (let t = 0; t < T; t++) { o[w++] = isi[s * 3]; o[w++] = isi[s * 3 + 1]; o[w++] = isi[s * 3 + 2]; }
    g.setAttribute(k, k === "iN" || k === "iC" || k === "iS" ? new THREE.Float16BufferAttribute(Uint16Array.from(o, THREE.DataUtils.toHalfFloat), 3) : new THREE.BufferAttribute(o, 3));
  }
  const u = new Float32Array(N * T); { let w = 0; for (const id of petak) for (let i = 0; i < id.length; i++) for (let t = 0; t < T; t++) u[w++] = (i + 0.5) / id.length; } g.setAttribute("iU", new THREE.BufferAttribute(u, 1));
  for (const k of ["position", "uv", "normal"]) { const s = D[k], b = s.itemSize, o = new Uint16Array(N * T * b); for (let i = 0; i < N * T; i++) for (let c = 0; c < b; c++) o[i * b + c] = THREE.DataUtils.toHalfFloat(s.getComponent(i % T, c)); g.setAttribute(k, new THREE.Float16BufferAttribute(o, b)); }
  const idx = new Uint32Array(N * J); for (let i = 0; i < N; i++) for (let j = 0; j < J; j++) idx[i * J + j] = i * T + ix.getX(j); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}

interface Benda extends Potong { o: THREE.Mesh; m: THREE.Material; e: number[]; lapis: number; tampak: boolean; keluar: boolean }
const polos = THREE.Material.prototype.onBeforeCompile, SATU = new THREE.Matrix4();
export class Penggabung {
  private isi: { akar: THREE.Object3D; B: Benda[] }[] = [];
  /** `akar` = satu map; harus berdiri di titik nol. Dipanggil sekali, setelah semua letak dihitung. */
  tambah(akar: THREE.Object3D) {
    if (!GABUNG) return; const laci = new Map<string, THREE.Mesh[]>(), H = THREE.Object3D.prototype;
    akar.traverse((q) => {
      const o = q as THREE.Mesh, m = o.material as THREE.Material, g = o.geometry; if (!o.isMesh || o instanceof JalaBanyak || (o as THREE.InstancedMesh).isInstancedMesh || (o as THREE.SkinnedMesh).isSkinnedMesh || !o.layers.mask) return;
      if (Array.isArray(m) || m.transparent || !g.attributes.position || (g as THREE.InstancedBufferGeometry).isInstancedBufferGeometry || g.morphAttributes.position || g.drawRange.count !== Infinity || o.onBeforeRender !== H.onBeforeRender || o.onBeforeShadow !== H.onBeforeShadow || !o.frustumCulled) return;
      if (Object.values(g.attributes).some((a) => !("usage" in a) || a.usage !== THREE.StaticDrawUsage)) return;
      // shader buatan sendiri bisa membaca letak setempat, jadi hanya digabung kalau bendanya memang tidak dipindah
      const asli = o.matrixWorld.equals(SATU); if (!asli && (m.onBeforeCompile !== polos || (m as THREE.ShaderMaterial).isShaderMaterial || g.attributes.tangent)) return;
      const k = [m.uuid, o.layers.mask, o.castShadow, o.receiveShadow, o.renderOrder, o.customDepthMaterial?.uuid, ...Object.keys(g.attributes).sort().map((n) => { const a = g.attributes[n]; return `${n}${a.itemSize}${a.array.constructor.name}${a.normalized}`; })].join("|");
      if (!laci.has(k)) laci.set(k, []); laci.get(k)!.push(o);
    });
    const B: Benda[] = []; for (const M of laci.values()) if (M.length > 1) B.push(...this.satukan(akar, M)); this.isi.push({ akar, B });
  }
  private satukan(akar: THREE.Object3D, M: THREE.Mesh[]) {
    const g = new THREE.BufferGeometry(), G0 = M[0].geometry.attributes, N = M.reduce((s, o) => s + o.geometry.attributes.position.count, 0), J = M.reduce((s, o) => s + (o.geometry.index ?? o.geometry.attributes.position).count, 0), idx = new Uint32Array(J), B: Benda[] = [], v = new THREE.Vector3(), nm = new THREE.Matrix3();
    for (const k of Object.keys(G0)) { const s = G0[k]; g.setAttribute(k, new THREE.BufferAttribute(new (s.array.constructor as Float32ArrayConstructor)(N * s.itemSize), s.itemSize, s.normalized)); }
    let t = 0, j = 0;
    for (const o of M) {
      const q = o.geometry, n = q.attributes.position.count, w = o.matrixWorld, ix = q.index, c = (ix ?? q.attributes.position).count, balik = w.determinant() < 0; nm.getNormalMatrix(w);
      for (const k of Object.keys(G0)) (g.attributes[k].array as Float32Array).set(q.attributes[k].array as Float32Array, t * G0[k].itemSize);
      if (!w.equals(SATU)) for (let i = t; i < t + n; i++) { const P = g.attributes.position, R = g.attributes.normal; v.fromBufferAttribute(P, i).applyMatrix4(w); P.setXYZ(i, v.x, v.y, v.z); if (R) { v.fromBufferAttribute(R, i).applyMatrix3(nm).normalize(); R.setXYZ(i, v.x, v.y, v.z); } }
      for (let i = 0; i < c; i++) { const s = balik ? i - (i % 3) + (2 - (i % 3)) : i; idx[j + i] = t + (ix ? ix.getX(s) : s); }
      if (!q.boundingSphere) q.computeBoundingSphere(); bola.copy(q.boundingSphere!).applyMatrix4(w);
      B.push({ mulai: j, n: c, c: bola.center.clone(), r: bola.radius, o, m: o.material as THREE.Material, e: w.elements.slice(), lapis: o.layers.mask, tampak: false, keluar: false }); t += n; j += c;
    }
    g.setIndex(new THREE.BufferAttribute(idx, 1)); const a = M[0], jala = new JalaBanyak(g, a.material as THREE.Material, B, (p) => (p.tampak ? p.n : 0), true);
    jala.layers.mask = a.layers.mask; jala.castShadow = a.castShadow; jala.receiveShadow = a.receiveShadow; jala.renderOrder = a.renderOrder; jala.customDepthMaterial = a.customDepthMaterial; jala.name = "gabungan"; akar.add(jala);
    for (const o of M) o.layers.mask = 0; return B;
  }
  /** tiap frame, setelah letak benda dihitung: ikuti yang disembunyikan, lepaskan yang ternyata bergerak. */
  periksa() {
    for (const { akar, B } of this.isi) {
      if (!akar.visible) continue;
      for (const b of B) {
        if (b.keluar) continue; const o = b.o, w = o.matrixWorld.elements; let p: THREE.Object3D | null = o, ada = true;
        while (p && p !== akar) { ada &&= p.visible; p = p.parent; } b.tampak = ada && p === akar;
        if (o.material !== b.m || b.e.some((x, i) => Math.abs(x - w[i]) > 1e-6)) { b.keluar = true; b.tampak = false; o.layers.mask = b.lapis; }
      }
    }
  }
}

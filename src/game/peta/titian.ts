/** JEMBATAN TIMUR di Lembah Banyu Undak. Sebelum dibangun hanya sisa tiang dan papan lapuk; sesudahnya jembatan bambu yang dirakit batang demi batang: tiang, silang, gelagar, lantai, lalu pagar. Semua sambungannya diikat rotan, tanpa paku. */
import * as THREE from "three";
import { alam } from "./angin";
import { bahan, Bak } from "./bangun";
import { texKayu } from "./cat";
import * as L from "./denahLembah";
import { texTali } from "./lembahCat";
import { BUKU, PANJANG_CAT, texBambuTua, texPelupuh } from "./titianCat";

const V = THREE.Vector3, NAIK = new V(0, 1, 0), { x0, x1, z: Z, lebar } = L.TITIAN, W = (x: number) => x + L.HX, RUAS = 1.25;
/** `papan` = bilah pelupuh lantai; sisanya batang bulat. */
interface Batang { a: THREE.Vector3; b: THREE.Vector3; r: number; t: number; c: number; papan?: boolean; putar?: THREE.Quaternion; w?: number }
/** rona tiap batang: jerami, zaitun kering, kelabu, cokelat. Bambu yang ditebang bersamaan pun tuanya tidak sama. */
const RONA = [[1.1, 1.03, 0.9], [0.96, 1.0, 0.82], [1.0, 0.99, 0.95], [0.98, 0.88, 0.74], [1.16, 1.08, 0.94]], LEBAR_PAPAN = 0.225, TEBAL = 0.05;
/** satu ruas batang: menggembung tipis tepat di letak buku pada gambarnya. */
function ruas() {
  const P: [number, number][] = [[1, 0]]; for (const b of [...BUKU, PANJANG_CAT]) { const v = 1 - b / PANJANG_CAT; for (const [d, r] of [[-0.03, 1], [0.012, 1.13], [0.05, 1]]) { const q = v + d; if (q > 0.001 && q < 0.999) P.push([r, q]); } } P.push([1, 1]); P.sort((a, b) => a[1] - b[1]);
  const g = new THREE.LatheGeometry(P.map(([r, q]) => new THREE.Vector2(r, (q - 0.5) * RUAS)), 9), u = g.attributes.uv, y = g.attributes.position; for (let i = 0; i < u.count; i++) u.setY(i, y.getY(i) / RUAS + 0.5); return g;
}
/** satu papan pelupuh: muka atas dan bawahnya memakai jalur gambar yang berbeda, jadi dibalik pun tampak seperti papan lain. */
function bilah() {
  const g = new THREE.BoxGeometry(LEBAR_PAPAN, 1, TEBAL), u = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position;
  for (let i = 0; i < u.count; i++) { const a = p.getX(i) / LEBAR_PAPAN + 0.5, b = p.getY(i) + 0.5, sisi = n.getZ(i); if (Math.abs(sisi) > 0.5) u.setXY(i, sisi > 0 ? a * 0.25 : 0.5 + a * 0.25, b); else u.setXY(i, 0.02, b); } return g;
}
const polos = (g: THREE.BufferGeometry) => { g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
const LAMA = 0.05, jepit = (x: number) => Math.min(1, Math.max(0, x));
/** kapan tiap babak rakitannya mulai (0..1). */
export const BABAK = { tiang: 0, silang: 0.2, gelagar: 0.3, lantai: 0.44, pagar: 0.78 };

export class Titian {
  grup = new THREE.Group(); private sisa = new THREE.Group(); private batang: Batang[] = []; private ikat: { p: THREE.Vector3; t: number; r: number; d: THREE.Vector3 }[] = [];
  private mBatang: THREE.InstancedMesh; private mPapan: THREE.InstancedMesh; private mIkat: THREE.InstancedMesh; private k = -1; private o = new THREE.Object3D(); private q = new V();
  constructor() {
    this.rancang(); const papan = this.batang.filter((b) => b.papan), bulat = this.batang.filter((b) => !b.papan); this.batang = [...bulat, ...papan];
    this.mBatang = new THREE.InstancedMesh(polos(ruas()), bahan(texBambuTua()), bulat.length); this.mPapan = new THREE.InstancedMesh(polos(bilah()), bahan(texPelupuh(), { roughness: 1 }), papan.length);
    this.batang.forEach((b, i) => {
      const [r, g, u] = RONA[(i * 7 + (i >> 3)) % RONA.length], c = new THREE.Color(b.c * r, b.c * g, b.c * u), d = b.b.clone().sub(b.a).normalize(); if (!b.papan) { b.putar = new THREE.Quaternion().setFromUnitVectors(NAIK, d).multiply(new THREE.Quaternion().setFromAxisAngle(NAIK, i * 2.4)); this.mBatang.setColorAt(i, c); return; }
      // papan rebah mengikuti lengkung lantainya; dibalik bergantian supaya gambarnya tidak berulang
      const n = i - bulat.length, s = b.w!, x = new V(Math.cos(s), Math.sin(s), 0), y = d.clone().negate(), z = new V().crossVectors(x, y); b.putar = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); if (n % 2) b.putar.multiply(new THREE.Quaternion().setFromAxisAngle(NAIK, Math.PI)); if (n % 3 === 1) b.putar.multiply(new THREE.Quaternion().setFromAxisAngle(new V(0, 0, 1), Math.PI)); this.mPapan.setColorAt(n, c);
    });
    this.mIkat = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.3, 5, 10), new THREE.MeshLambertMaterial({ map: texTali(), color: "#a08560" }), this.ikat.length);
    for (const m of [this.mBatang, this.mPapan, this.mIkat]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.grup.add(m); }
    this.lapuk(); this.grup.add(this.sisa); this.susun(0);
  }
  /** batang panjang dipecah jadi ruas pendek supaya bisa mengikuti lengkung lantainya. */
  private pasang(a: THREE.Vector3, b: THREE.Vector3, r: number, t: number, c = 1, basah = false) { const n = Math.max(1, Math.round(a.distanceTo(b) / RUAS)); for (let i = 0; i < n; i++) this.batang.push({ a: a.clone().lerp(b, i / n), b: a.clone().lerp(b, (i + 1) / n), r, t: t + i * 0.006, c: basah && !i ? c * 0.62 : c }); }
  private rancang() {
    const h = lebar / 2, kaki = [0.25, 2.35, 4.55, 6.65].map((q) => x0 + q), P = (x: number, y: number, z: number) => new V(W(x), y, z), y = L.lantaiTitian, acak = (i: number) => 0.9 + ((i * 7) % 5) * 0.05;
    kaki.forEach((x, i) => { const dasar = Math.min(-0.3, L.dasar(x, Z)) - 0.25; for (const s of [-1, 1]) { this.pasang(P(x - 0.04, dasar, Z + s * (h + 0.3)), P(x, y(x) + 0.92, Z + s * (h + 0.04)), 0.075, BABAK.tiang + i * 0.045 + (s > 0 ? 0.02 : 0), acak(i), true); this.ikat.push({ p: P(x, y(x) - 0.12, Z + s * (h + 0.07)), t: BABAK.silang + 0.03 + i * 0.015, r: 0.1, d: NAIK }); }
      this.pasang(P(x, y(x) - 0.16, Z - h - 0.24), P(x, y(x) - 0.16, Z + h + 0.24), 0.065, BABAK.silang + i * 0.02, acak(i + 2)); if (i === 1 || i === 2) for (const s of [-1, 1]) this.pasang(P(x + 0.06, dasar + 0.7, Z - s * (h + 0.22)), P(x + 0.06, y(x) - 0.2, Z + s * (h + 0.05)), 0.045, BABAK.silang + 0.05 + i * 0.01, acak(i + 1)); });
    const N = 6, X = (i: number) => x0 + ((x1 - x0) * i) / N; // gelagar dan pagar mengikuti lengkungnya
    for (const s of [-0.62, 0, 0.62]) for (let i = 0; i < N; i++) this.batang.push({ a: P(X(i), y(X(i)) - 0.11, Z + s * h), b: P(X(i + 1), y(X(i + 1)) - 0.11, Z + s * h), r: 0.062, t: BABAK.gelagar + (s + 1) * 0.03 + i * 0.012, c: acak(i) });
const lebarPapan = (x1 - x0) / Math.round((x1 - x0) / 0.24), n = Math.round((x1 - x0) / 0.24); for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * lebarPapan, a = ((i * 13) % 7 - 3) * 0.016, e = ((i * 5) % 7 - 3) * 0.014, s = ((i * 11) % 5 - 2) * 0.007, naik = ((i * 3) % 4) * 0.004; this.batang.push({ a: P(x - s, y(x) - 0.03 + naik, Z - h + a), b: P(x + s, y(x) - 0.03 + naik, Z + h + e), r: 1, t: BABAK.lantai + (i / n) * 0.32, c: 0.92 + ((i * 11) % 6) * 0.05, papan: true, w: Math.atan2(y(x + 0.1) - y(x - 0.1), 0.2) }); }
    // bilah penjepit di kedua tepi lantai
    for (const s of [-1, 1]) for (let i = 0; i < N; i++) this.batang.push({ a: P(X(i), y(X(i)) + 0.025, Z + s * (h - 0.09)), b: P(X(i + 1), y(X(i + 1)) + 0.025, Z + s * (h - 0.09)), r: 0.03, t: BABAK.pagar - 0.05 + i * 0.006, c: acak(i + 2) });
    for (const s of [-1, 1]) for (const [naik, r] of [[0.8, 0.052], [0.42, 0.036]]) for (let i = 0; i < N; i++) { this.batang.push({ a: P(X(i), y(X(i)) + naik, Z + s * (h + 0.05)), b: P(X(i + 1), y(X(i + 1)) + naik, Z + s * (h + 0.05)), r, t: BABAK.pagar + (naik < 0.5 ? 0.05 : 0) + i * 0.012, c: acak(i + 3) }); if (i) this.ikat.push({ p: P(X(i), y(X(i)) + naik, Z + s * (h + 0.05)), t: 0.9 + i * 0.006, r: r + 0.016, d: new V(1, 0, 0) }); }
    for (const s of [-1, 1]) for (let i = 1; i < N; i++) this.batang.push({ a: P(X(i), y(X(i)) - 0.12, Z + s * (h + 0.05)), b: P(X(i), y(X(i)) + 0.9, Z + s * (h + 0.05)), r: 0.042, t: BABAK.pagar - 0.02 + i * 0.008, c: acak(i + 1) });
  }
  /** yang tersisa dari jembatan lama. */
  private lapuk() {
    const bk = Bak.dari(texKayu()), B = (x: number, y: number, z: number, s: [number, number, number], r: [number, number, number], k: number) => bk.balok([W(x), y, z], s, k, r, 1.3, 0.8, true);
    for (const [x, s, h, a, b] of [[6.1, -1, 1.0, 0.05, 0.08], [6.15, 1, 0.8, -0.1, 0.05], [8.2, -1, 0.75, 0.16, -0.12], [8.35, 1, 0.3, -0.05, 0.2], [10.3, 1, 0.55, 0.1, -0.24], [10.4, -1, 0.02, 0.3, 0.1], [12.5, -1, 0.95, -0.08, -0.1], [12.45, 1, 0.6, 0.12, -0.05]]) { const d = Math.min(-0.1, L.dasar(x, Z)) - 0.2, t = h - d; B(x, d + t / 2, Z + s * 0.66, [0.15, t, 0.15], [a, 0.3 * s, b], 0.72); }
    for (const [x, y, z, l, ry, rz] of [[6.05, 0.16, 0, 1.4, 0.03, 0.02], [6.4, 0.15, 0.04, 1.36, -0.05, 0.01], [6.78, 0.12, -0.12, 1.1, 0.12, -0.05], [7.3, 0.02, 0.2, 0.8, 0.4, -0.35], [12.3, 0.16, 0, 1.36, -0.04, 0.0], [11.92, 0.1, -0.2, 0.9, 0.2, 0.12]]) B(x, y, Z + z, [0.27, 0.07, l], [0.02, ry, rz], 0.8);
    B(9.5, -0.47, Z + 0.5, [0.26, 0.06, 1.1], [0.02, 0.9, 0.04], 0.62); const m = bk.jala(alam(bahan(texKayu()), 0.5)); m.castShadow = m.receiveShadow = true; this.sisa.add(m);
    const tali = new THREE.MeshLambertMaterial({ map: texTali(), color: "#b89a74" }); for (const [a, b, t] of [[[6.1, 0.95, -0.66], [8.2, 0.7, -0.66], -0.35], [[12.5, 0.9, -0.66], [11.2, -0.5, -0.5], 0.1]] as const) { const p = new V(W(a[0]), a[1], Z + a[2]), q = new V(W(b[0]), b[1], Z + b[2]), c = p.clone().lerp(q, 0.5); c.y += t; const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p, c, q), 10, 0.028, 5), tali); o.castShadow = true; this.sisa.add(o); }
  }
  /** rakitan sampai `k` (0 = belum ada, 1 = jadi). Mengembalikan letak batang yang baru mendarat. */
  susun(k: number): THREE.Vector3 | null {
    if (k === this.k) return null; const lalu = this.k, { o, q } = this, akhir = 1 - LAMA, nb = this.mBatang.count; this.k = k; this.sisa.visible = k <= 0; this.mBatang.visible = this.mPapan.visible = this.mIkat.visible = k > 0; let baru: THREE.Vector3 | null = null;
    this.batang.forEach((b, i) => { const t = Math.min(b.t, akhir), u = jepit((k - t) / LAMA), j = 1 - (1 - u) ** 2.4, l = q.subVectors(b.b, b.a).length(); o.position.addVectors(b.a, b.b).multiplyScalar(0.5); o.position.y += (1 - j) * 1.5; o.quaternion.copy(b.putar!); (b.papan ? o.scale.set(1, l, 1) : o.scale.set(b.r, (l / RUAS) * 1.03, b.r)).multiplyScalar(u > 0 ? 1 : 1e-4); o.updateMatrix(); if (i < nb) this.mBatang.setMatrixAt(i, o.matrix); else this.mPapan.setMatrixAt(i - nb, o.matrix); if (u >= 1 && jepit((lalu - t) / LAMA) < 1) baru = o.position.clone(); });
    this.ikat.forEach((b, i) => { const u = jepit((k - Math.min(b.t, akhir)) / LAMA); o.position.copy(b.p); o.quaternion.setFromUnitVectors(new V(0, 0, 1), b.d); o.scale.set(b.r, b.r, 0.07).multiplyScalar(Math.max(1e-4, u)); o.updateMatrix(); this.mIkat.setMatrixAt(i, o.matrix); });
    this.mBatang.instanceMatrix.needsUpdate = this.mPapan.instanceMatrix.needsUpdate = this.mIkat.instanceMatrix.needsUpdate = true; return baru;
  }
}

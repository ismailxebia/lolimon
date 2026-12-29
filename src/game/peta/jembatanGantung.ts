/** JEMBATAN GANTUNG Lembah Banyu Undak: papan, tali, dan penggantungnya bergerak satu per satu; papan di bawah kaki pemain melendut. Bentuknya dibaca dari `lantai` dan `samping` di denah, jadi telapak selalu di atas papan. */
import * as THREE from "three";
import { alam } from "./angin";
import { Bak, bahan } from "./bangun";
import { texKayu } from "./cat";
import { texTali } from "./lembahCat";
import * as L from "./denahLembah";

const V = THREE.Vector3, J = L.JEMBATAN, PJ = J.z1 - J.z0, PAPAN = 36, RUAS = 24, GANTUNG = 18, TALI = 1.0;
const W = (x: number) => x + L.HX, NAIK = new V(0, 1, 0);
export class JembatanGantung {
  grup = new THREE.Group(); private papan: THREE.InstancedMesh; private tali: THREE.InstancedMesh;
  private o = new THREE.Object3D(); private a = new V(); private b = new V(); private q = new V(); private n = 0;
  constructor() {
    const bk = Bak.dari(texKayu()); bk.balok([0, 0, 0], [J.w, 0.08, (PJ / PAPAN) * 0.84], 1.05, [0, 0, 0], 1.3, 0.8, true); const g = bk.geos[0];
    this.papan = new THREE.InstancedMesh(g, alam(bahan(texKayu()), 0.22), PAPAN); this.tali = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 7), new THREE.MeshLambertMaterial({ map: texTali() }), RUAS * 6 + GANTUNG * 4);
    for (let i = 0; i < PAPAN; i++) { const k = 1.5 + ((i * 7) % 5) * 0.12, abu = (i * 11) % 4 === 0 ? 0.9 : 1; this.papan.setColorAt(i, new THREE.Color(k * 1.35 * abu, k * 1.24 * abu, k * 1.02)); }
    for (const m of [this.papan, this.tali]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.grup.add(m); }
    this.susun();
  }
  /** `h` = 0 tali bawah, 0.5 tali tengah, 1 tali pegangan. */
  private titik(o: THREE.Vector3, t: number, s: number, h: number) { const y = L.lantai(t), e = 2 * t - 1; return o.set(W(J.x + s * (J.w / 2 - 0.03 + (TALI - J.w / 2 + 0.03) * h)) + L.samping(t) * (1 - 0.25 * h), y - 0.05 + h * (0.7 + 0.82 * e * e), J.z0 + PJ * t); }
  private ruas(r: number) { const { a, b, o, q } = this; q.subVectors(b, a); const l = q.length(); o.position.addVectors(a, b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(NAIK, q.divideScalar(l)); o.scale.set(r, l * 1.04, r); o.updateMatrix(); this.tali.setMatrixAt(this.n++, o.matrix); }
  private susun() {
    const o = this.o; o.scale.setScalar(1);
    for (let i = 0; i < PAPAN; i++) { const t = (i + 0.5) / PAPAN, e = 0.02, y = L.lantai(t), dy = (L.lantai(t + e) - L.lantai(t - e)) / (2 * e * PJ), s = L.samping(t); o.position.set(W(J.x) + s, y - 0.04, J.z0 + PJ * t); o.position.x += ((i * 13) % 7 - 3) * 0.011; o.rotation.set(-Math.atan(dy) + ((i * 7) % 5 - 2) * 0.012, ((i * 5) % 7 - 3) * 0.012, -s * 0.7 + ((i * 3) % 4 - 1.5) * 0.009); o.scale.set(0.96 + ((i * 17) % 6) * 0.018, 1, 0.9 + ((i * 5) % 4) * 0.05); o.updateMatrix(); this.papan.setMatrixAt(i, o.matrix); }
    this.n = 0;
    for (const s of [-1, 1]) {
      for (const [h, r] of [[1, 0.038], [0.5, 0.018], [0, 0.034]] as const) for (let i = 0; i < RUAS; i++) { this.titik(this.a, i / RUAS, s, h); this.titik(this.b, (i + 1) / RUAS, s, h); this.ruas(r); }
      // anyaman: tiap simpul di bawah bercabang dua ke tali pegangan, jadi pagarnya berbentuk jaring
      for (let i = 0; i < GANTUNG; i++) for (const k of [-0.5, 0.5]) { const t = (i + 0.5) / GANTUNG; this.titik(this.a, t, s, 0); this.titik(this.b, t + k / GANTUNG, s, 1); this.ruas(0.013); }
    }
    this.papan.instanceMatrix.needsUpdate = this.tali.instanceMatrix.needsUpdate = true;
  }
  /** `di` = letak pemain di jembatan (0..1) atau -1. */
  update(dt: number, T: number, di: number, laju: number) {
    const A = L.AYUN, k = 1 - Math.exp(-dt * 3); A.t = T; if (di >= 0) A.di = A.bobot < 0.02 ? di : A.di + (di - A.di) * (1 - Math.exp(-dt * 16)); A.bobot += ((di >= 0 ? 1 + 0.35 * Math.sin(T * 13) * Math.min(1, laju / 3) : 0) - A.bobot) * (1 - Math.exp(-dt * 8)); A.kuat += ((di >= 0 ? 0.55 + laju * 0.16 : 0.35) - A.kuat) * k; this.susun();
  }
}

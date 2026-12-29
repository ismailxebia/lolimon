/** TIGA PINTU AIR di tepi jalan Lembah: dua patok, palang, dan papan yang diangkat. Letaknya dicari dari denah: di pematang antara jalan dan petak yang diairinya. */
import * as THREE from "three";
import type { Bak } from "./bangun";
import * as L from "./denahLembah";

export interface TitikPintu { /** letak pintu dan petak di baliknya, setempat lembah. */ x: number; z: number; petak: [number, number]; y: number; /** arah dari jalan ke petak. */ arah: number }
/** petak yang dituju tiap pintu: atas, tengah, bawah. */
const TUJU: [number, number][] = [[-3.6, 0.8], [-10.6, 5.2], [0.2, 9.0]];
export const LETAK_PINTU: TitikPintu[] = TUJU.map(([px, pz]) => {
  let m = 1e9, jx = 0, jz = 0; for (let i = 1; i < L.TURUN.length; i++) for (let k = 0; k <= 20; k++) { const [a, b] = L.TURUN[i - 1], [c, d] = L.TURUN[i], x = a + ((c - a) * k) / 20, z = b + ((d - b) * k) / 20, q = Math.hypot(px - x, pz - z); if (q < m) { m = q; jx = x; jz = z; } }
  const t = Math.min(1, (L.LEBAR + 0.4) / m), x = jx + (px - jx) * t, z = jz + (pz - jz) * t; return { x, z, petak: [px, pz], y: L.dasar(x, z), arah: Math.atan2(px - jx, pz - jz) };
});
export class PintuAir {
  grup = new THREE.Group(); private papan: THREE.Mesh[] = [];
  /** 0 = tertutup, 1 = terangkat penuh. */ buka = [1, 1, 1];
  constructor(kayu: Bak, bahan: THREE.Material) {
    for (const q of LETAK_PINTU) {
      const X = L.HX + q.x, c = Math.cos(q.arah), s = Math.sin(q.arah), sisi = (k: number, y: number): [number, number, number] => [X + c * k, q.y + y, q.z - s * k];
      for (const k of [-0.42, 0.42]) kayu.balok(sisi(k, 0.42), [0.12, 1.16, 0.12], 0.95, [0, q.arah, 0]);
      kayu.balok(sisi(0, 0.98), [1.12, 0.11, 0.14], 1.12, [0, q.arah, 0]).balok(sisi(0, 0.02), [0.96, 0.14, 0.2], 0.8, [0, q.arah, 0]);
      const g = new THREE.BoxGeometry(0.7, 0.62, 0.07); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1.25), 3));
      const m = new THREE.Mesh(g, bahan); m.position.set(X, q.y + 0.34, q.z); m.rotation.y = q.arah; m.castShadow = true; m.userData.y = q.y + 0.34; this.papan.push(m); this.grup.add(m);
    }
  }
  update() { this.papan.forEach((m, i) => { m.position.y = m.userData.y + 0.5 * this.buka[i]; }); }
}

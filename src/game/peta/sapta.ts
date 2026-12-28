/** TUJUH BATU SAPTA: warna, nama yang sudah diketahui, dan wujudnya. Urutannya sama di adegan, di layar, dan di hitungan. */
import * as THREE from "three";

export interface BatuSapta { id: string; warna: string; nama?: string }
export const SAPTA: BatuSapta[] = [
  { id: "bara", warna: "#ff7a4a" }, { id: "surya", warna: "#f6c24e" }, { id: "rimba", warna: "#9ae06a" }, { id: "lumut", warna: "#6fc4b0" },
  { id: "tirta", warna: "#62b8ff", nama: "Batu Tirta" }, { id: "wengi", warna: "#b48cff" }, { id: "kembang", warna: "#ff9ac4" },
];
const geo = new THREE.DodecahedronGeometry(0.27, 0);
/** satu batu bersisi dua belas. `redup` = bayangan batu yang belum ditemukan. */
export function buatBatu(warna: string, redup = false) {
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial(redup ? { color: "#9aa3b2", emissive: warna, emissiveIntensity: 0.22, flatShading: true, roughness: 0.8, transparent: true, opacity: 0.72 } : { color: warna, emissive: warna, emissiveIntensity: 0.75, flatShading: true, roughness: 0.5 }));
  m.layers.set(1); m.scale.setScalar(1e-3); return m;
}

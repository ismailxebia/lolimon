/** KENDI Nyi Kenanga: tembikar berleher dan bercerat, dilukis piksel dengan dua pita batik. Dibawa pemain selama mencari tiga air. */
import * as THREE from "three";
import { finish, rng } from "../textures";

const TANAH = ["#5a2a1e", "#7d3b26", "#a04f30", "#bf6a3e", "#d88a55", "#efb27a"], KREM = "#f3dcae", TOSKA = "#4f9c96";
/** u = keliling, v = dari kaki ke bibir. */
function texKendi() {
  const w = 64, h = 32, d = new Uint8Array(w * h * 4), r = rng(71), c = new THREE.Color();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = y / h, pita = (y >= 11 && y <= 15) || y === 23, bunga = y >= 11 && y <= 15 && Math.abs((x % 8) - 3.5) + Math.abs(y - 13) < 2.6, sela = y === 11 || y === 15;
    const n = Math.max(0, Math.min(5, Math.floor(1.6 + t * 3 + Math.sin((x / w) * 6.283 + 0.8) * 0.9 + (r() - 0.5) * 1.1)));
    c.set(pita ? (sela || y === 23 ? KREM : bunga ? KREM : TOSKA) : TANAH[n]).convertLinearToSRGB();
    d.set([c.r * 255, c.g * 255, c.b * 255, 255], (y * w + x) * 4);
  }
  return finish(w, h, d, true, true);
}
/** titik asalnya di tengah perut, jadi enak diputar dan dimiringkan. */
export function buatKendi() {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ map: texKendi(), color: new THREE.Color(1.5, 1.42, 1.34), emissive: "#4a2414", emissiveIntensity: 0.5 }), gelap = new THREE.MeshLambertMaterial({ color: "#3a1c14" });
  const badan = new THREE.Mesh(new THREE.LatheGeometry([[0.07, -0.18], [0.1, -0.17], [0.16, -0.1], [0.185, 0], [0.16, 0.09], [0.09, 0.15], [0.052, 0.19], [0.05, 0.26], [0.082, 0.3], [0.07, 0.31]].map(([a, b]) => new THREE.Vector2(a, b)), 18), m);
  const mulut = new THREE.Mesh(new THREE.CircleGeometry(0.068, 12).rotateX(-Math.PI / 2), gelap); mulut.position.y = 0.3;
  const cerat = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.05, 0.17, 9), m); cerat.position.set(0.2, 0.07, 0); cerat.rotation.z = -0.85;
  g.add(badan, mulut, cerat); g.traverse((o) => { o.castShadow = true; }); g.visible = false; return g;
}

/** UNGGAS sawah: bebek berenang beriringan di sungai, dan kuntul putih yang mencari makan di petak semai lalu terbang kalau didekati. */
import * as THREE from "three";
import { ARAH, kini } from "./denah";
import * as L from "./denahLembah";
import { texBebek, texKuntul } from "./lembahCat";

const V = THREE.Vector3, W = (x: number) => x + L.HX, R = (a: number, b: number) => a + Math.random() * (b - a);
interface Ekor { m: THREE.Mesh; mat: THREE.MeshLambertMaterial; p: THREE.Vector3; rumah: THREE.Vector3; v: THREE.Vector3; t: number; terbang: boolean; hadap: number; s: number }
/** lingkaran renang bebek di lubuk dekat dermaga. */
const LUBUK = { x: 9.7, z: 11.6, a: 0.95, b: 2.5 };
export class Unggas {
  grup = new THREE.Group(); private bebek: Ekor[] = []; private kuntul: Ekor[] = [];
  constructor(private hub: { bunyi: (n: string, p?: number) => void; riak: (x: number, z: number, k: number) => void }) {
    const buat = (tex: THREE.Texture, n: number, w: number, h: number, p: THREE.Vector3, s: number): Ekor => { const map = tex.clone(); map.repeat.set(1 / n, 1); map.needsUpdate = true; const mat = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide }), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), mat); m.rotation.set(-0.3, ARAH, 0, "YXZ"); m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ map, alphaTest: 0.5 }); this.grup.add(m); return { m, mat, p, rumah: p.clone(), v: new V(), t: R(0.5, 3), terbang: false, hadap: 1, s }; };
    const b = texBebek(), k = texKuntul(); for (let i = 0; i < 4; i++) this.bebek.push(buat(b, 1, (14 / 32) * (i ? 0.72 : 1), (10 / 32) * (i ? 0.72 : 1), new V(), i));
    const petak: [number, number][] = []; for (let z = 0; z < 15; z += 0.55) for (let x = -14; x < 5; x += 0.55) { const q = L.sawah(x, z); if (q?.jenis === "semai" && q.tepi > 0.35) petak.push([x, z]); }
    for (let i = 0; i < 6 && petak.length; i++) { const [x, z] = petak[Math.floor(((i + 0.5) / 6) * petak.length)]; this.kuntul.push(buat(k, 4, 18 / 30, 18 / 30, new V(W(x), L.sawah(x, z)!.muka - 0.05, z), i * 2.1)); }
  }
  pulih() { for (const k of this.kuntul) { k.terbang = false; k.p.copy(k.rumah); k.m.visible = true; k.t = R(0.5, 3); } }
  update(dt: number, T: number, pemain: THREE.Vector3) {
    for (const b of this.bebek) { const a = T * 0.16 - b.s * 0.27 - (b.s ? 0.1 : 0), x = W(LUBUK.x + Math.cos(a) * LUBUK.a), z = LUBUK.z + Math.sin(a) * LUBUK.b, dx = x - b.p.x, dz = z - b.p.z, k = dx * kini.kanan.x + dz * kini.kanan.z; if (Math.abs(k) > 2e-4) b.hadap = Math.sign(k); b.p.set(x, -0.55 + Math.sin(T * 2.2 + b.s) * 0.012, z); if ((b.t -= dt) < 0) { b.t = R(0.9, 1.6); this.hub.riak(x, z, 0.35); } b.m.position.copy(b.p); b.m.rotation.y = kini.az; b.m.scale.x += (b.hadap - b.m.scale.x) * Math.min(1, dt * 5); }
    for (const k of this.kuntul) {
      k.t -= dt; let f = 0;
      if (k.terbang) { k.v.y += dt * 0.25; k.p.addScaledVector(k.v, dt); f = 2 + (Math.floor(T * 7 + k.s) % 2); if (k.t < -4.5) k.m.visible = false; if (k.t < -20 && k.rumah.distanceTo(pemain) > 9) { k.terbang = false; k.p.copy(k.rumah); k.m.visible = true; k.t = R(1, 3); } }
      else {
        if (k.t < 0) { k.t = R(1.2, 4); if (Math.random() < 0.3) k.hadap *= -1; } f = Math.sin(T * 0.9 + k.s) > 0.35 ? 1 : 0;
        if (k.p.distanceTo(pemain) < 2.7) { const s = Math.sign((k.p.x - pemain.x) * kini.kanan.x + (k.p.z - pemain.z) * kini.kanan.z) || 1; k.terbang = true; k.t = 0; k.hadap = s; k.v.set(kini.kanan.x * s * R(2, 2.8) - kini.depan.x * R(0.6, 1.6), R(1.3, 1.9), kini.kanan.z * s * R(2, 2.8) - kini.depan.z * R(0.6, 1.6)); this.hub.bunyi("kepak", Math.random()); }
      }
      k.mat.map!.offset.x = f / 4; k.m.position.copy(k.p); k.m.rotation.y = kini.az; k.m.scale.x = k.hadap;
    }
  }
}

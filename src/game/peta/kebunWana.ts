/** KEBUN KI WANA di bawah pohon sesepuh: hamparan bunga, balai bambu, gentong, lentera gantung, dan kupu-kupu. Koordinat setempat hutan. */
import * as THREE from "three";
import { Bak, bahan } from "./bangun";
import { texKayu } from "./cat";
import { kini, tinggi, type Halangan } from "./denah";
import * as H from "./denahHutan";
import type { Lod } from "./lod";
import { huruf, KUPU } from "./satwa";
import { kebun, RONA, type Rgb } from "./tanaman";

const V = THREE.Vector3, W = (x: number) => x + H.HX;
/** tempat Ki Wana berdiri, menghadap altar; TAMU = tempat pemain berdiri di seberangnya. */
export const WANA = { x: -15.35, z: -3.05, hadap: 0.55 }, TAMU = { x: -12.35, z: -5.0 };
/** tengah kebun. */
const C = { x: -14.5, z: -4.0 }, BALAI = { x: -18.1, z: -3.9, ry: 0.62 };
const PINK: Rgb = [1.06, 0.84, 0.96], KREM: Rgb = [1.08, 1.04, 0.9], UNGU: Rgb = [0.98, 0.94, 1.08];

export function bangunKebun(grup: THREE.Group, rintang: Halangan, L: Lod) {
  const daun = new THREE.Group(), bunga = new THREE.Group(), K = kebun(rintang, 5519), { R, rd } = K;
  /** bebas ditanami: bukan jalan, tanah lapang, air, rumput tinggi, batang sesepuh, atau perabot. */
  const boleh = (x: number, z: number, j = 0.18) => H.dekatJalan(x, z) > j && H.pasir(x, z) < 0.62 && H.tepiAir(x, z) > 0.4 && H.rimbun(x, z) <= 0.02 && Math.hypot(x - H.SESEPUH.x, z - H.SESEPUH.z) > 1.75 && Math.hypot(x - BALAI.x, z - BALAI.z) > 1.15 && Math.hypot(x - WANA.x, z - WANA.z) > 0.6 && Math.hypot(x - TAMU.x, z - TAMU.z) > 0.7;

  // semak berbunga membingkai kebun; yang di sisi kamera rendah supaya altar tetap terbuka
  for (const [x, z, r, w, j] of [[-10.6, -6.9, 0.62, RONA.hijau, "pink"], [-11.3, -8.2, 0.7, RONA.muda, "putih"], [-19.4, -5.4, 0.66, RONA.muda, "pink"], [-20.1, -2.4, 0.7, RONA.hijau, "putih"], [-10.0, -4.9, 0.46, RONA.zaitun, "putih"], [-10.7, -3.4, 0.36, RONA.muda, "pink"], [-14.9, -0.7, 0.36, RONA.hijau, "pink"], [-13.4, -8.7, 0.6, RONA.hijau, "pink"]] as const) if (H.dekatJalan(x, z) > r * 0.6) K.semak(W(x), z, r, w, j);

  // hamparan bunga: rumpun-rumpun sejenis, rapat di tepi tanah lapang dan makin jarang keluar
  const rumpun: [number, number, number][] = []; for (let i = 0; i < 900 && rumpun.length < 46; i++) { const a = rd() * 6.283, r = 1.9 + 4.9 * Math.pow(rd(), 0.8), x = C.x + Math.cos(a) * r * 1.12, z = C.z + Math.sin(a) * r; if (boleh(x, z) && rumpun.every(([p, q]) => Math.hypot(p - x, q - z) > 0.62)) rumpun.push([x, z, r]); }
  rumpun.forEach(([a, b, r], k) => {
    const jenis = [6, 11, 6, 7, 11, 6, 5][k % 7], w = [PINK, UNGU, KREM][k % 3], depan = (a + b - C.x - C.z) * 0.7071 > 1.2;
    for (let i = 0; i < (jenis === 5 ? 4 : 9); i++) { const x = a + R(-0.62, 0.62), z = b + R(-0.5, 0.5); if (!boleh(x, z, 0.12)) continue; const g = R(0.88, 1.1), s = (jenis === 5 ? R(0.85, 1.1) : R(0.46, 0.82)) * (depan ? 0.72 : 1) * (1 - Math.max(0, r - 5) * 0.06); K.helai(W(x), z, s, jenis, [w[0] * g, w[1] * g, w[2] * g]); }
  });
  // rumput pendek mengisi sela-selanya
  for (let i = 0, n = 0; i < 1500 && n < 260; i++) { const x = C.x + R(-6.4, 6.4), z = C.z + R(-5, 5); if (!boleh(x, z, 0.05)) continue; n++; const g = R(0.72, 0.92); K.helai(W(x), z, R(0.24, 0.42), Math.floor(rd() * 4), [g, g, g * 0.88]); }
  // bunga kecil di kaki altar
  for (const [x, z] of [[-15.2, -4.5], [-15.15, -5.35], [-13.45, -5.55], [-13.35, -4.35], [-14.9, -4.05], [-13.8, -4.0]]) for (let i = 0; i < 4; i++) K.helai(W(x + R(-0.16, 0.16)), z + R(-0.14, 0.14), R(0.28, 0.44), i % 2 ? 6 : 11, i % 2 ? PINK : UNGU);

  /* ---- balai kecil, tikar, dan seduhan ---- */
  const kayu = Bak.dari(texKayu()), y0 = tinggi(W(BALAI.x), BALAI.z), co = Math.cos(BALAI.ry), si = Math.sin(BALAI.ry), di = (x: number, y: number, z: number): [number, number, number] => [W(BALAI.x) + x * co + z * si, y0 + y, BALAI.z - x * si + z * co];
  for (let i = 0; i < 7; i++) kayu.balok(di(0, 0.46, -0.39 + i * 0.13), [1.72, 0.06, 0.115], 1.0 + (i % 3) * 0.07, [0, BALAI.ry, 0]);
  for (const s of [-1, 1]) { kayu.balok(di(s * 0.74, 0.39, 0), [0.09, 0.09, 0.92], 0.86, [0, BALAI.ry, 0]); for (const d of [-1, 1]) kayu.balok(di(s * 0.74, 0.14, d * 0.36), [0.1, 0.62, 0.1], 0.86, [0, BALAI.ry, 0]); }
  grup.add(kayu.jala(bahan(texKayu()))); rintang.tambahBulat(...((q) => [q[0], q[2]] as const)(di(-0.45, 0, 0)), 0.42); rintang.tambahBulat(...((q) => [q[0], q[2]] as const)(di(0.45, 0, 0)), 0.42);
  const tikar = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.025, 0.76), new THREE.MeshLambertMaterial({ map: anyam() })); tikar.position.set(...di(-0.2, 0.505, 0)); tikar.rotation.y = BALAI.ry; tikar.receiveShadow = true; grup.add(tikar);
  const putar = (p: [number, number][], seg = 12) => new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), seg), tanah = (c: string) => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide, flatShading: true });
  const taruh = (g: THREE.BufferGeometry, m: THREE.Material, q: [number, number, number], ry = 0) => { const o = new THREE.Mesh(g, m); o.position.set(...q); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; grup.add(o); return o; };
  const GERABAH = tanah("#b0623c"), TUA = tanah("#7d4632"), HIJAU = tanah("#6d9a86");
  // teko dan dua cangkir
  taruh(putar([[0, 0], [0.12, 0.01], [0.15, 0.09], [0.12, 0.17], [0.05, 0.2], [0.02, 0.24], [0, 0.245]]), HIJAU, di(-0.38, 0.515, -0.08)); taruh(new THREE.CylinderGeometry(0.014, 0.026, 0.16, 6).rotateZ(-0.9), HIJAU, di(-0.21, 0.62, -0.08), BALAI.ry);
  for (const [x, z] of [[-0.04, 0.12], [-0.46, 0.2]]) taruh(putar([[0, 0.005], [0.035, 0], [0.05, 0.075], [0.04, 0.07], [0, 0.03]], 9), tanah("#f0e2c4"), di(x, 0.515, z));
  // gentong berisi bunga dan satu gentong air
  const gentong: [number, number][] = [[0, 0], [0.17, 0], [0.29, 0.16], [0.3, 0.3], [0.2, 0.44], [0.24, 0.5], [0.19, 0.49], [0.16, 0.42], [0, 0.4]];
  for (const [x, z, s, m, isi] of [[-19.35, -4.5, 1.05, GERABAH, 6], [-16.9, -3.05, 0.72, TUA, 11], [-12.3, -6.6, 0.95, GERABAH, 5], [-11.55, -6.35, 0.62, TUA, 6]] as const) { const y = tinggi(W(x), z); const o = taruh(putar(gentong), m, [W(x), y - 0.04, z]); o.scale.setScalar(s); rintang.tambahBulat(W(x), z, 0.27 * s); const p = new V(W(x), y + 0.36 * s, z); for (let i = 0; i < 7; i++) { const a = R(-0.6, 0.6) - 0.7854, h = R(0.5, 0.72) * s ** 0.5; K.daunRumput(p.clone().add(new V(R(-0.12, 0.12) * s, 0, R(-0.12, 0.12) * s)), new V(Math.cos(a) * h, 0, Math.sin(a) * h), h, i < 5 ? isi : i % 4, [1, 0.96, 0.98]); } }

  /* ---- lentera kertas di dahan rendah: tali, badan krem, dan tutup kayu ---- */
  const lentera: THREE.Vector3[] = [], kertas = new THREE.MeshLambertMaterial({ color: "#ffe2a8", emissive: "#ff9a3c", emissiveIntensity: 0.75, flatShading: true }), gelap = new THREE.MeshLambertMaterial({ color: "#5a3c2c" });
  for (const [x, z, y, s] of [[-18.55, -5.7, 2.75, 1], [-15.9, -4.6, 3.35, 0.82], [-13.05, -6.9, 2.9, 0.95]] as const) { const p = new V(W(x), tinggi(W(x), z) + y, z); lentera.push(p); const b = taruh(new THREE.SphereGeometry(0.17 * s, 8, 6).scale(1, 1.18, 1), kertas, p.toArray()); b.castShadow = false; for (const k of [-1, 1]) taruh(new THREE.CylinderGeometry(0.085 * s, 0.085 * s, 0.045, 8), gelap, [p.x, p.y + k * 0.2 * s, p.z]); taruh(new THREE.CylinderGeometry(0.012, 0.012, 3.4, 4), gelap, [p.x, p.y + 0.2 * s + 1.7, p.z]).castShadow = false; }

  K.selesai(daun, bunga, L); bunga.traverse((q) => q.layers.set(1)); grup.add(daun, bunga); return { lentera };
}
/** tikar pandan: anyaman krem dan toska berpiksel. */
function anyam() {
  const c = document.createElement("canvas"), n = 36, m = 26, g = c.getContext("2d")!; c.width = n; c.height = m;
  for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) { const t = x < 2 || y < 2 || x > n - 3 || y > m - 3, a = ((x >> 1) + (y >> 1)) % 2, p = (x + y * 2) % 12 < 2 && x > 5 && x < n - 6; g.fillStyle = t ? "#4f8f80" : p ? "#6fb09a" : a ? "#e8cf98" : "#d6b87c"; g.fillRect(x, y, 1, 1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
}

/** kupu-kupu kebun: empat warna, satu perintah gambar per warna. Adegan bisa mengumpulkannya jadi pusaran di sekeliling satu titik. */
export class KupuBanyak {
  grup = new THREE.Group(); private im: THREE.InstancedMesh[] = [];
  private q: { c: THREE.Vector3; p: THREE.Vector3; s: number; r: number; w: number; n: number }[] = [];
  /** 0 = tersebar di bunga; 1 = berputar naik mengelilingi `pusat`. */
  kumpul = 0; pusat = new V(); jari = 1.5;
  private o = new THREE.Object3D(); private t = new V();
  /** `di` = titik dunia yang dikerumuni; bawaannya kebun Ki Wana. */
  constructor(banyak = 24, private di = { x: W(C.x), z: C.z }) {
    const C0 = this.di;
    const g = new THREE.PlaneGeometry(9 / 40, 7 / 40), warna = [["#e8a02a", "#ffe07a"], ["#c84c7a", "#ffc0d8"], ["#c8b48a", "#fff6e0"], ["#2a6a9a", "#8ad8ff"]], per = Math.ceil(banyak / 4); this.o.rotation.order = "YXZ";
    warna.forEach(([b, w], i) => { const im = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ map: huruf(KUPU, { b, w, k: "#2a1812" }), alphaTest: 0.5, side: THREE.DoubleSide, emissive: w, emissiveIntensity: 0.12 }), per); im.frustumCulled = false; im.layers.set(1); this.grup.add(im); this.im.push(im);
      for (let k = 0; k < per; k++) { const n = i + k * 4, a = n * 2.399, r = 1.7 + (n / banyak) * 3.9, x = C0.x + Math.cos(a) * r * 1.1, z = C0.z + Math.sin(a) * r, c = new V(x, tinggi(x, z) + 0.65 + (n % 5) * 0.16, z); this.q.push({ c, p: c.clone(), s: n * 7.3, r: 0.72 + ((n * 0.618) % 1) * 0.6, w: i, n: k }); } });
  }
  update(dt: number, T: number, f: THREE.Vector3) {
    const dekat = Math.hypot(f.x - this.di.x, f.z - this.di.z) < 17; this.grup.visible = dekat; if (!dekat) return; const K = this.kumpul, o = this.o;
    for (const b of this.q) {
      const t = T * 0.5 + b.s; this.t.set(b.c.x + Math.sin(t * 1.3) * 0.9 + Math.sin(t * 3.7) * 0.2, b.c.y + Math.sin(t * 2.1) * 0.25 + Math.abs(Math.sin(t * 9)) * 0.06, b.c.z + Math.cos(t) * 0.6);
      if (K > 0) { const a = T * (1.15 + b.r * 0.35) + b.s, h = (b.s * 0.0847 + T * 0.13) % 1, r = this.jari * b.r * (0.75 + 0.35 * Math.sin(h * Math.PI)); this.t.lerp(new V(this.pusat.x + Math.cos(a) * r, this.pusat.y - 1.0 + h * 2.4, this.pusat.z + Math.sin(a) * r), K); }
      // mengejar tujuannya dengan jeda, jadi perpindahannya selalu terbang dan tidak pernah melompat
      b.p.lerp(this.t, 1 - Math.exp(-dt * (2.2 + K * 1.4))); o.position.copy(b.p); o.rotation.set(0, kini.az, Math.sin(t * 2) * 0.4); o.scale.set(0.25 + Math.abs(Math.sin(T * (13 + K * 4) + b.s)) * 0.9, 1, 1); o.updateMatrix(); this.im[b.w].setMatrixAt(b.n, o.matrix);
    }
    for (const m of this.im) m.instanceMatrix.needsUpdate = true;
  }
}

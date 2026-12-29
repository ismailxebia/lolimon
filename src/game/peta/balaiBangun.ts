/** Ruang dalam balai: lantai papan, dinding gedek berjendela, dapur kecil, amben, dan meja pendek di atas tikar.
 *  Atap dan dinding selatan tidak digambar, tetapi tetap menahan matahari. Jadi yang masuk benar-benar hanya cahaya dari jendela. */
import * as THREE from "three";
import { rng, type Tex } from "../textures";
import { angin } from "./angin";
import { MATAHARI_BALAI } from "./balai";
import { texGunungan, texPolos, texTaman, texTikar } from "./balaiCat";
import { texBambu, texGedek, texKertas, texRanting, texRumbia } from "./bambuCat";
import { buluh } from "./bambuRumah";
import { bahan, Bak } from "./bangun";
import { PPU, texBatik, texKayu } from "./cat";
import type { Halangan } from "./denah";
import { AMBANG, BULAT, HX, JENDELA_BARAT, JENDELA_UTARA, LX, LZ, PERABOT, PINTU, TINGGI } from "./denahBalai";

type P = [number, number, number];
const V = THREE.Vector3, W = (x: number) => HX + x, v = (x: number, y: number, z: number) => new V(HX + x, y, z);
const di = (x: number, y: number, z: number, putar = 0) => new THREE.Matrix4().makeRotationY(putar).setPosition(HX + x, y, z);
export interface IsiBalai { grup: THREE.Group; timur: THREE.Group; nyala: THREE.MeshStandardMaterial; bara: THREE.MeshBasicMaterial; api: THREE.Vector3; uap: THREE.Vector3[]; pelita: THREE.Vector3; lampu: THREE.Vector3[]; sorot: { a: THREE.Vector3; z: number; y: number }[] }

/** sorot jendela: lembar tipis sejajar arah matahari, satu di tiap sela jeruji. */
function sorotJendela(grup: THREE.Group) {
  const p: number[] = [], uv: number[] = [], d = MATAHARI_BALAI.clone().negate(), x0 = -LX + 0.02, sorot: IsiBalai["sorot"] = [];
  for (const [z, w] of JENDELA_BARAT) {
    sorot.push({ a: v(x0, (AMBANG[0] + AMBANG[1]) / 2, z), z: w, y: AMBANG[1] - AMBANG[0] });
    for (let i = 0; i < 10; i++) {
      const Z = z - w / 2 + 0.08 + ((w - 0.16) * (i + 0.5)) / 10, titik = (y: number) => { const t = (y - 0.02) / -d.y; return [[x0, y, Z], [x0 + d.x * t, 0.02, Z + d.z * t]]; };
      const [a, b] = titik(AMBANG[0] + 0.05), [c, e] = titik(AMBANG[1] - 0.05); for (const [q, s, t] of [[a, 0, 0], [b, 1, 0], [e, 1, 1], [a, 0, 0], [e, 1, 1], [c, 0, 1]] as const) { p.push(W(q[0]), q[1], q[2]); uv.push(s, t); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: angin.uT },
    vertexShader: "varying vec2 u; varying vec3 w; void main(){ u = uv; w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 u; varying vec3 w; uniform float uT;
      float h(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec3 q = floor(w * 16.0) / 16.0; float k = smoothstep(0.0, 0.16, u.y) * smoothstep(1.0, 0.84, u.y) * smoothstep(1.0, 0.7, u.x) * (1.0 - 0.45 * u.x);
        k *= 0.62 + 0.6 * n(vec2(q.x * 1.3 - uT * 0.1, q.y * 2.0 + q.z * 3.0 + uT * 0.06)); gl_FragColor = vec4(vec3(1.0, 0.72, 0.36) * k * 0.066, 1.0); }` }));
  m.renderOrder = 6; m.layers.set(1); grup.add(m); return sorot;
}

export async function bangunBalai(rintang: Halangan, jeda: () => Promise<void>): Promise<IsiBalai> {
  const grup = new THREE.Group(), timur = new THREE.Group(), rd = rng(2207), R = (a: number, b: number) => a + rd() * (b - a);
  const kayu = texKayu(41, 6), bambu = texBambu(false), gedek = texGedek(), polos = texPolos(), kertas = texKertas(), rumbia = texRumbia();
  const K = Bak.dari(kayu), B = Bak.dari(bambu), D = Bak.dari(gedek), T = Bak.dari(polos), A = Bak.dari(rumbia), L = new Bak(16, 16), kain = new Bak(40, 30), Kt = Bak.dari(kayu), Bt = Bak.dari(bambu), Dt = Bak.dari(gedek);
  for (const [x, z, w, d] of PERABOT) rintang.tambahKotak(W(x), z, w, d); for (const [x, z, r] of BULAT) rintang.tambahBulat(W(x), z, r);

  /** benda berwarna: tanah liat, kain, perunggu, buah. */
  const warna = (g: THREE.BufferGeometry, m: THREE.Matrix4, hex: string, ulang: [number, number] = [1, 1], beda = 0) => {
    const c = new THREE.Color(hex).multiplyScalar(1.18 + (rd() - 0.5) * beda), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); T.bentuk(g, m, 1, ulang);
  };
  const bubut = (p: [number, number][], n = 12) => new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), n), kotak = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
  const papan = (bak: Bak, x: number, y: number, z: number, w: number, h: number, d: number, k = 1, putar = 0) => bak.balok([W(x), y, z], [w, h, d], k, [0, putar, 0], undefined, 1, w >= h && w >= d);
  const batang = (bak: Bak, a: P, b: P, r: number, k = 1) => buluh(bak, [W(a[0]), a[1], a[2]], [W(b[0]), b[1], b[2]], r, k);
  const lembar = (bak: Bak, x: number, y: number, z: number, w: number, h: number, putar = 0) => bak.bentuk(new THREE.PlaneGeometry(w, h), di(x, y, z, putar));

  /* ---------- lantai ---------- */
  const lajur = 14, lebar = (LZ * 2 + 0.3) / lajur;
  for (let i = 0; i < lajur; i++) { const z = -LZ - 0.15 + lebar * (i + 0.5); let x = -LX - 0.15; while (x < LX + 0.14) { let w = Math.min(R(1.7, 3.4), LX + 0.15 - x); if (LX + 0.15 - x - w < 0.7) w = LX + 0.15 - x; papan(K, x + w / 2, -0.06, z, w - 0.018, 0.12, lebar - 0.018, R(1.0, 1.3)); x += w; } }
  papan(K, 0, -0.26, 0, LX * 2 + 0.2, 0.26, LZ * 2 + 0.2, 0.5);
  for (let i = 0; i <= 8; i++) batang(B, [-LX + (LX * 2 * i) / 8, -1.15, LZ + 0.02], [-LX + (LX * 2 * i) / 8, -0.34, LZ + 0.02], 0.09, 0.6);
  for (let i = 0; i < 6; i++) batang(B, [LX + 0.02, -1.15, -LZ + (LZ * 2 * i) / 6], [LX + 0.02, -0.34, -LZ + (LZ * 2 * i) / 6], 0.09, 0.6);
  // ambang pintu, sisa dinding yang dipotong, dan papan pijakan ke serambi
  papan(K, PINTU.x, -0.08, LZ + 0.5, 1.9, 0.12, 0.72, 0.92); papan(K, PINTU.x, 0.02, LZ + 0.02, PINTU.w * 2, 0.07, 0.2, 0.7);
  for (const s of [-1, 1]) { const a = PINTU.w, w = LX + 0.12 - a; papan(D, s * (a + w / 2), 0.1, LZ + 0.06, w, 0.2, 0.12, 0.95); papan(K, s * (a + w / 2), 0.21, LZ + 0.06, w, 0.05, 0.19, 0.86); papan(K, s * (a + 0.05), 0.27, LZ + 0.05, 0.17, 0.55, 0.2, 0.78); }
  for (const z of [0]) { papan(D, LX + 0.07, 0.06, z, 0.12, 0.12, LZ * 2 + 0.1, 0.9); papan(K, LX + 0.07, 0.13, z, 0.18, 0.04, LZ * 2 + 0.2, 0.82); }
  warna(kotak(1.05, 0.035, 0.52), di(0, 0.02, 2.32), "#8a4a34", [2, 1]); warna(kotak(0.86, 0.04, 0.34), di(0, 0.024, 2.32), "#c08a4c", [2, 1]); await jeda();

  /* ---------- dinding ---------- */
  /** satu dinding berlubang jendela. `s` = sisi: U utara, B barat, T timur. */
  const dinding = (s: "U" | "B" | "T", jendela: readonly (readonly [number, number])[], k: Bak, b: Bak, d: Bak) => {
    const pj = s === "U" ? LX : LZ, muka = s === "U" ? -LZ : s === "B" ? -LX : LX, luar = s === "T" ? 1 : -1, tebal = 0.14;
    const blok = (bak: Bak, a: number, y: number, w: number, h: number, t: number, c: number, maju = 0) => { const q = muka + luar * (tebal / 2 - maju); if (s === "U") papan(bak, a, y, q, w, h, t, c); else papan(bak, q, y, a, t, h, w, c); };
    const ged = (a0: number, a1: number, y0: number, y1: number) => { if (a1 - a0 > 0.01) { const q = muka + luar * tebal / 2, a = (a0 + a1) / 2, y = (y0 + y1) / 2; d.balok(s === "U" ? [W(a), y, q] : [W(q), y, a], s === "U" ? [a1 - a0, y1 - y0, tebal] : [tebal, y1 - y0, a1 - a0], 1.02, [0, 0, 0], 0); } };
    let x = -pj - 0.14; for (const [c, w] of jendela) { ged(x, c - w / 2, 0, TINGGI); ged(c - w / 2, c + w / 2, 0, AMBANG[0]); ged(c - w / 2, c + w / 2, AMBANG[1], TINGGI); x = c + w / 2; } ged(x, pj + 0.14, 0, TINGGI);
    blok(k, 0, 0.1, pj * 2, 0.2, 0.2, 0.72, 0.03); blok(k, 0, TINGGI - 0.02, pj * 2 + 0.4, 0.16, 0.3, 0.8); blok(k, 0, TINGGI - 0.34, pj * 2, 0.08, 0.2, 0.7, 0.02);
    for (const [c, w] of jendela) {
      for (const e of [-1, 1]) blok(k, c + e * (w / 2 + 0.03), (AMBANG[0] + AMBANG[1]) / 2, 0.11, AMBANG[1] - AMBANG[0] + 0.16, 0.24, 0.92, 0.03);
      blok(k, c, AMBANG[0] - 0.03, w + 0.3, 0.09, 0.36, 1.08, 0.08); blok(k, c, AMBANG[1] + 0.04, w + 0.24, 0.11, 0.26, 0.86, 0.04);
      const q = muka + luar * 0.07; for (let i = 1; i < 5; i++) { const a = c - w / 2 + (w * i) / 5; batang(b, s === "U" ? [a, AMBANG[0], q] : [q, AMBANG[0], a], s === "U" ? [a, AMBANG[1], q] : [q, AMBANG[1], a], 0.028, 1.05); }
    }
  };
  const tiang = (b: Bak, k: Bak, x: number, z: number) => { batang(b, [x, 0, z], [x, TINGGI, z], 0.1, 0.95); for (const y of [0.18, TINGGI - 0.36]) k.bentuk(new THREE.CylinderGeometry(0.118, 0.118, 0.13, 8), di(x, y, z), 0.6); };
  dinding("U", JENDELA_UTARA, K, B, D); dinding("B", JENDELA_BARAT, K, B, D); dinding("T", [[0.2, 1.4]], Kt, Bt, Dt);
  for (const x of [-LX + 0.06, -2.02, 0.31, 2.42, LX - 0.02]) tiang(B, K, x, -LZ + 0.05); for (const z of [-0.18, LZ - 0.05]) tiang(B, K, -LX + 0.05, z); tiang(Bt, Kt, LX - 0.05, LZ - 0.05);
  // sisa cucuran atap di atas dinding: rusuk bambu dan rumbia, jadi ruangnya terasa beratap
  for (let i = 0; i <= 9; i++) { const x = -LX + (LX * 2 * i) / 9; batang(B, [x, TINGGI + 0.04, -LZ - 0.42], [x, TINGGI + 0.42, -LZ + 0.42], 0.048, 0.85); }
  for (let i = 1; i <= 6; i++) { const z = -LZ + (LZ * 2 * i) / 6; batang(B, [-LX - 0.42, TINGGI + 0.04, z], [-LX + 0.42, TINGGI + 0.42, z], 0.048, 0.85); }
  A.balok([W(0), TINGGI + 0.2, -LZ - 0.12], [LX * 2 + 1.0, 0.13, 0.78], 1, [-0.43, 0, 0]); A.balok([W(-LX - 0.12), TINGGI + 0.2, 0.12], [0.78, 0.13, LZ * 2 + 0.7], 1, [0, 0, 0.43]);
  await jeda();

  /* ---------- lampu gantung ---------- */
  const lampu: THREE.Vector3[] = [], lampion = (x: number, y: number, z: number, a: P) => {
    lampu.push(v(x, y, z)); L.bentuk(new THREE.CylinderGeometry(0.17, 0.165, 0.44, 8), di(x, y, z)); for (const s of [-1, 1]) K.balok([W(x), y + s * 0.236, z], [0.34, 0.05, 0.34], 0.66);
    batang(B, [x, y + 0.24, z], [x, y + 0.5, z], 0.014, 0.6); batang(K, a, [x + (x - a[0]) * 0.18, y + 0.5, z + (z - a[2]) * 0.18], 0.035, 0.75);
  };
  lampion(-2.02, 1.86, -LZ + 0.55, [-2.02, 2.36, -LZ]); lampion(2.42, 1.86, -LZ + 0.55, [2.42, 2.36, -LZ]); lampion(-LX + 0.55, 1.86, -0.18, [-LX, 2.36, -0.18]);

  /* ---------- meja pendek di atas tikar ---------- */
  const meja = (() => { const x = 0, z = -0.35; papan(K, x, 0.4, z, 1.56, 0.07, 0.86, 1.2); papan(K, x, 0.33, z, 1.4, 0.08, 0.7, 0.74); for (const a of [-1, 1]) for (const b of [-1, 1]) papan(K, x + a * 0.62, 0.16, z + b * 0.29, 0.12, 0.32, 0.12, 0.84); return { x, y: 0.436, z }; })();
  { const bantal = ["#a8402f", "#2f5672", "#c98a34", "#4f7348"]; ([[-0.42, 0.44, 0.05], [0.46, 0.42, -0.08], [-0.4, -1.12, 0.06], [0.5, -1.1, -0.1]] as const).forEach(([x, z, a], i) => { warna(kotak(0.56, 0.1, 0.5), di(x, 0.07, z, a), bantal[i], [1, 1]); warna(kotak(0.46, 0.06, 0.4), di(x, 0.14, z, a), bantal[i], [1, 1], 0.3); warna(kotak(0.07, 0.03, 0.07), di(x, 0.18, z, a), "#ecd29a"); }); }
  const cangkir = (x: number, y: number, z: number, c = "#d8cdb4") => { warna(bubut([[0, 0], [0.045, 0], [0.07, 0.09], [0.058, 0.09], [0.045, 0.05], [0, 0.05]], 9), di(x, y, z), c); warna(new THREE.CircleGeometry(0.056, 9).rotateX(-Math.PI / 2), di(x, y + 0.068, z), "#6a3a1a"); };
  { const { x, y, z } = meja; warna(bubut([[0, 0], [0.1, 0], [0.16, 0.08], [0.14, 0.18], [0.07, 0.22], [0.02, 0.25], [0.03, 0.28], [0, 0.29]]), di(x - 0.12, y, z), "#8a4a30"); // teko tanah liat
    warna(new THREE.CylinderGeometry(0.018, 0.034, 0.17, 7).rotateZ(-0.95), di(x + 0.07, y + 0.13, z), "#8a4a30"); warna(new THREE.TorusGeometry(0.075, 0.015, 5, 10, Math.PI), di(x - 0.12, y + 0.22, z), "#5a3420");
    cangkir(x - 0.48, y, z + 0.24); cangkir(x + 0.4, y, z + 0.27); cangkir(x - 0.42, y, z - 0.25); cangkir(x + 0.18, y, z - 0.28);
    warna(bubut([[0, 0], [0.12, 0], [0.2, 0.05], [0.18, 0.05], [0.1, 0.02], [0, 0.02]]), di(x + 0.5, y, z - 0.06), "#cfb98a"); for (let i = 0; i < 5; i++) warna(new THREE.IcosahedronGeometry(0.062, 1), di(x + 0.5 + 0.075 * Math.cos(i * 1.57) * (i < 4 ? 1 : 0), y + (i < 4 ? 0.07 : 0.14), z - 0.06 + 0.075 * Math.sin(i * 1.57) * (i < 4 ? 1 : 0)), ["#ee8f22", "#f3a634", "#8cac3c", "#ea8420", "#f09a2a"][i]); }
  const pelita = v(meja.x + 0.18, meja.y + 0.2, meja.z + 0.05); warna(bubut([[0, 0], [0.085, 0], [0.095, 0.03], [0.05, 0.06], [0.055, 0.1], [0, 0.1]], 9), di(meja.x + 0.18, meja.y, meja.z + 0.05), "#b8863a");

  /* ---------- amben di bawah jendela ---------- */
  { const x = -3.62, z = 1.05, p = 2.1; papan(K, x, 0.34, z, 0.94, 0.1, p, 0.95); for (const a of [-1, 1]) for (const b of [-1, 1]) batang(B, [x + a * 0.38, 0, z + b * (p / 2 - 0.12)], [x + a * 0.38, 0.32, z + b * (p / 2 - 0.12)], 0.065, 0.95); for (let i = 0; i < 9; i++) batang(B, [x + 0.45, 0.12, z - p / 2 + 0.2 + i * 0.212], [x + 0.45, 0.3, z - p / 2 + 0.2 + i * 0.212], 0.022, 1.1);
    warna(kotak(0.86, 0.13, p - 0.1), di(x, 0.45, z), "#d9c49a", [1, 2]); warna(kotak(0.89, 0.035, 0.95), di(x, 0.52, z + 0.38), "#2f5672", [1, 1]); warna(kotak(0.9, 0.04, 0.12), di(x, 0.523, z - 0.06), "#e6cf98"); warna(kotak(0.9, 0.04, 0.05), di(x, 0.524, z + 0.12), "#a8402f");
    warna(kotak(0.52, 0.15, 0.3), di(x - 0.04, 0.58, z - 0.82, 0.08), "#a8402f"); warna(kotak(0.4, 0.13, 0.24), di(x + 0.1, 0.6, z - 0.54, -0.25), "#d39a40"); kain.bentuk(new THREE.PlaneGeometry(0.92, 0.34), di(x + 0.452, 0.36, z + 0.42, Math.PI / 2)); }

  /* ---------- dinding utara: lemari, peti, rak, gunungan ---------- */
  { const x = -3.2, z = -LZ + 0.33, w = 1.4; papan(K, x, 0.98, z, w, 1.7, 0.5, 0.95); papan(K, x, 1.88, z + 0.02, w + 0.16, 0.12, 0.62, 0.95); papan(K, x, 0.08, z + 0.01, w + 0.1, 0.16, 0.56, 0.6);
    for (const s of [-1, 1]) { papan(K, x + s * w * 0.24, 1.0, z + 0.262, w * 0.44, 1.5, 0.04, 1.5); papan(K, x + s * w * 0.24, 1.36, z + 0.285, w * 0.3, 0.52, 0.03, 1.05); papan(K, x + s * w * 0.24, 0.62, z + 0.285, w * 0.3, 0.52, 0.03, 1.05); warna(new THREE.IcosahedronGeometry(0.035, 1), di(x + s * 0.07, 1.02, z + 0.31), "#e2b04a"); }
    for (const [a, r, h] of [[-0.4, 0.2, 0.26], [0.05, 0.16, 0.2]] as const) { D.bentuk(new THREE.CylinderGeometry(r, r * 0.8, h, 11), di(x + a, 1.94 + h / 2, z), 1.05, [r * 6, h]); K.bentuk(new THREE.CylinderGeometry(r * 1.05, r * 1.05, 0.045, 11), di(x + a, 1.94 + h, z), 0.8); } for (let i = 0; i < 3; i++) warna(new THREE.CylinderGeometry(0.045, 0.045, 0.46, 7).rotateX(Math.PI / 2), di(x + 0.38 + i * 0.095, 1.99, z), ["#e4d3a4", "#d2b980", "#e4d3a4"][i]); }
  { const x = -0.5, z = -LZ + 0.28; papan(K, x, 0.24, z, 1.14, 0.4, 0.44, 0.88); papan(K, x, 0.47, z, 1.2, 0.09, 0.5, 1.05); for (const s of [-1, 1]) warna(kotak(0.07, 0.44, 0.46), di(x + s * 0.38, 0.25, z + 0.005), "#c0903c"); warna(kotak(0.13, 0.13, 0.03), di(x, 0.38, z + 0.235), "#e2b04a"); warna(kotak(0.46, 0.05, 0.34), di(x - 0.25, 0.54, z), "#4f7348"); warna(kotak(0.44, 0.05, 0.32), di(x - 0.25, 0.59, z), "#c98a34"); warna(kotak(0.42, 0.05, 0.31), di(x - 0.25, 0.64, z, 0.04), "#a8402f"); }
  { const x = 1.2, z = -LZ + 0.24, w = 1.5; for (const s of [-1, 1]) papan(K, x + s * w / 2, 0.86, z, 0.08, 1.72, 0.38, 0.78); for (const y of [0.2, 0.7, 1.2, 1.7]) papan(K, x, y, z, w, 0.06, 0.4, 1.08);
    for (let i = 0; i < 3; i++) warna(bubut([[0, 0], [0.1, 0], [0.15, 0.1], [0.14, 0.2], [0.08, 0.28], [0.1, 0.31], [0, 0.31]], 10), di(x - 0.5 + i * 0.42, 0.23, z), ["#a8603c", "#8a4a30", "#b8764a"][i]);
    for (let i = 0; i < 8; i++) { const h = R(0.24, 0.34); warna(kotak(0.075, h, 0.24), di(x - 0.64 + i * 0.086, 0.73 + h / 2, z), ["#8f3a2a", "#c4a055", "#2f4d6a", "#d9ba6e", "#4f7348", "#b0503a", "#6a4a2a", "#c4a055"][i]); }
    D.bentuk(new THREE.CylinderGeometry(0.2, 0.15, 0.2, 10), di(x + 0.42, 0.83, z), 1.05, [2, 0.5]); for (let i = 0; i < 6; i++) warna(new THREE.IcosahedronGeometry(0.07, 1), di(x + 0.42 + 0.1 * Math.cos(i * 1.25), 0.95 + (i % 2) * 0.03, z + 0.09 * Math.sin(i * 1.25)), ["#8a2f4a", "#a33a4c"][i % 2]);
    for (let i = 0; i < 4; i++) { warna(bubut([[0, 0], [0.06, 0], [0.11, 0.07], [0.095, 0.07], [0, 0.02]], 9), di(x - 0.52 + i * 0.24, 1.23, z + 0.03), ["#cfc2a4", "#7fa0a0"][i % 2]); if (i < 2) warna(bubut([[0, 0.05], [0.06, 0.05], [0.11, 0.12], [0.095, 0.12], [0, 0.07]], 9), di(x - 0.52 + i * 0.24, 1.23, z + 0.03), "#d8cdb4"); } warna(bubut([[0, 0], [0.09, 0], [0.11, 0.12], [0.04, 0.24], [0.05, 0.3], [0, 0.3]], 9), di(x + 0.52, 1.23, z), "#48707a");
    D.bentuk(new THREE.ConeGeometry(0.34, 0.2, 14, 1), di(x - 0.3, 1.83, z), 1.1, [5, 1]); warna(bubut([[0, 0], [0.09, 0], [0.13, 0.1], [0.08, 0.2], [0, 0.2]], 9), di(x + 0.4, 1.73, z), "#a8603c"); }
  // gentong air di samping rak
  warna(bubut([[0, 0], [0.18, 0], [0.29, 0.2], [0.3, 0.42], [0.18, 0.58], [0.23, 0.66], [0.18, 0.66], [0.15, 0.54], [0, 0.54]], 13), di(2.2, 0, -2.5), "#a05a38", [3, 2]); K.bentuk(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 12), di(2.2, 0.68, -2.5), 0.9); batang(K, [2.12, 0.74, -2.44], [2.42, 0.82, -2.36], 0.02, 0.9);

  /* ---------- tungku ---------- */
  const api = v(3.0, 0.2, -1.98), uap = [v(3.5, 1.06, -2.4), v(meja.x + 0.13, meja.y + 0.26, meja.z)];
  { const x = 3.2, z = -2.42; for (const [a, b, w, d] of [[0, -0.2, 1.56, 0.36], [-0.66, 0.12, 0.24, 0.5], [0.12, 0.12, 0.24, 0.5], [0.66, 0.12, 0.24, 0.5]] as const) warna(kotak(w, 0.5, d), di(x + a, 0.25, z + b), "#a5623e", [2, 1]); warna(kotak(1.6, 0.1, 0.8), di(x, 0.53, z), "#b87450", [2, 1]); warna(kotak(1.3, 0.05, 0.4), di(x, 0.03, z + 0.14), "#3a2a26");
    for (const [a, c, r] of [[-0.3, "#4a3c3c", 0.26], [0.3, "#5c4436", 0.21]] as const) { warna(bubut([[0, 0], [r * 0.7, 0], [r, 0.13], [r * 0.9, 0.27], [r * 0.78, 0.3], [r * 0.96, 0.33], [r * 0.7, 0.33], [0, 0.31]], 12), di(x + a, 0.58, z), c); warna(bubut([[r * 0.86, 0], [r * 0.5, 0.07], [0.03, 0.1], [0.035, 0.14], [0, 0.15]], 12), di(x + a, 0.91, z), a < 0 ? "#8a5a34" : "#6a4a38"); }
    for (let i = 0; i < 4; i++) K.bentuk(new THREE.CylinderGeometry(0.04, 0.045, 0.5, 6).rotateX(Math.PI / 2 - 0.12), di(x - 0.36 + i * 0.07, 0.09 + (i % 2) * 0.05, z + 0.42, (i - 1.5) * 0.16), 0.62);
    // para-para di atas tungku: jagung, bawang, dan wajan digantung supaya kering
    batang(B, [x - 0.8, 2.02, z + 0.12], [x + 0.8, 2.02, z + 0.12], 0.035, 1); for (const s of [-1, 1]) batang(K, [x + s * 0.62, 2.02, z + 0.12], [x + s * 0.62, 2.36, -LZ], 0.02, 0.7);
    for (let i = 0; i < 6; i++) { const X = x - 0.62 + i * 0.13; warna(new THREE.CapsuleGeometry(0.036, 0.13, 2, 7), di(X, 1.8 - (i % 2) * 0.05, z + 0.12), i % 3 ? "#eab23c" : "#d9842c", [1, 1], 0.2); warna(new THREE.ConeGeometry(0.045, 0.1, 6), di(X, 1.93 - (i % 2) * 0.05, z + 0.12), "#b8a860"); }
    for (let i = 0; i < 9; i++) warna(new THREE.IcosahedronGeometry(0.045, 1), di(x + 0.26 + (i % 2) * 0.07, 1.94 - (i >> 1) * 0.08, z + 0.12 + (i % 3) * 0.02), i % 3 ? "#efe6d2" : "#d9b8b0"); warna(bubut([[0, 0], [0.12, 0.02], [0.18, 0.07], [0.17, 0.07], [0, 0.03]], 12).rotateX(Math.PI / 2), di(x + 0.56, 1.76, z + 0.1), "#4a4248"); batang(K, [x + 0.56, 1.92, z + 0.12], [x + 0.56, 2.04, z + 0.12], 0.018, 0.8); }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 5 - j; i++) K.bentuk(new THREE.CylinderGeometry(0.085, 0.09, R(0.5, 0.58), 7).rotateZ(Math.PI / 2), di(3.72 + R(-0.03, 0.03), 0.09 + j * 0.15, -1.2 + (i - 2 + j / 2) * 0.18), R(0.62, 1.05), [1, 1]);

  /* ---------- saron, tanaman, bakul ---------- */
  { const x = 3.55, z = 1.15; papan(K, x, 0.18, z, 0.4, 0.26, 1.44, 0.78); for (const s of [-1, 1]) { papan(K, x, 0.24, z + s * 0.74, 0.48, 0.42, 0.1, 0.95); } for (let i = 0; i < 7; i++) warna(kotak(0.42 - i * 0.022, 0.035, 0.145), di(x, 0.345, z - 0.555 + i * 0.185), "#d6a23e", [1, 1], 0.24); batang(K, [x - 0.16, 0.39, z + 0.1], [x + 0.2, 0.39, z + 0.34], 0.018, 1.1); warna(new THREE.CylinderGeometry(0.05, 0.05, 0.11, 7).rotateX(1.2), di(x - 0.17, 0.4, z + 0.09), "#8a5a34"); warna(kotak(0.42, 0.09, 0.44), di(2.95, 0.05, z, 0.1), "#4f7348"); }
  { const x = 3.55, z = 2.4; D.bentuk(new THREE.CylinderGeometry(0.24, 0.17, 0.26, 11), di(x, 0.13, z), 1.05, [3, 0.7]); K.bentuk(new THREE.CylinderGeometry(0.25, 0.25, 0.045, 11), di(x, 0.26, z), 0.85); for (let i = 0; i < 9; i++) warna(new THREE.IcosahedronGeometry(0.08, 1), di(x + 0.14 * Math.cos(i * 2.4) * (i > 1 ? 1 : 0.2), 0.29 + (i < 3 ? 0.07 : 0), z + 0.14 * Math.sin(i * 2.4) * (i > 1 ? 1 : 0.2)), ["#ee8f22", "#e87c1c", "#a4b23e"][i % 3]); }
  const pot = [-3.6, 2.45] as const; warna(bubut([[0, 0], [0.17, 0], [0.24, 0.3], [0.27, 0.32], [0.24, 0.36], [0.2, 0.32], [0, 0.31]], 12), di(pot[0], 0, pot[1]), "#7a4a5a", [2, 1]); await jeda();
  const daun = new Bak(64, 40); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.05 + (i % 3) * 0.05, h = 0.6 + (i % 4) * 0.2; batang(B, [pot[0] + r * Math.cos(a), 0.3, pot[1] + r * Math.sin(a)], [pot[0] + 0.17 * Math.cos(a), h + 0.25, pot[1] + 0.17 * Math.sin(a)], 0.017, 0.9); for (let k = 0; k < 2; k++) daun.bentuk(new THREE.PlaneGeometry(0.78, 0.5).translate(0, 0.18, 0).rotateX(-0.4), di(pot[0] + 0.12 * Math.cos(a), h + k * 0.2, pot[1] + 0.12 * Math.sin(a), a + k * 1.5), R(0.85, 1.15)); }

  /* ---------- hiasan dinding ---------- */
  D.bentuk(new THREE.ConeGeometry(0.33, 0.17, 14).rotateX(Math.PI / 2), di(-LX + 0.1, 1.5, 2.25, Math.PI / 2), 1.15, [5, 1]);
  const tempel = (t: THREE.Texture, w: number, h: number, m: THREE.Matrix4, terang = 1) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h).applyMatrix4(m), new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.9, color: new THREE.Color(terang, terang, terang) })); o.receiveShadow = true; grup.add(o); };
  { const w = 3.5, h = 2.5; tempel(texTikar(w * PPU, h * PPU), w, h, new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(W(0), 0.012, -0.32), 1.1); }
  tempel(texGunungan(), 0.58, 0.8, di(-1.6, 1.5, -LZ + 0.05), 1.15);

  /* ---------- pemandangan di luar jendela, penahan matahari, sorot ---------- */
  { const t = texTaman(), m = new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.15, 1.12, 0.95), fog: false }), g: [number, number, number, number, number][] = [...JENDELA_BARAT.map(([z, w]): [number, number, number, number, number] => [-LX - 0.17, z, w + 0.1, Math.PI / 2, 0]), ...JENDELA_UTARA.map(([x, w]): [number, number, number, number, number] => [x, -LZ - 0.17, w + 0.1, 0, 0])];
    for (const [x, z, w, a] of g) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.1).applyMatrix4(di(x, 1.49, z, a)), m); grup.add(o); }
    const et = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1).applyMatrix4(di(LX + 0.17, 1.49, 0.2, -Math.PI / 2)), m); timur.add(et); }
  { const g = new Bak(1, 1); g.balok([W(0), TINGGI + 0.02, 0], [LX * 2 + 1.2, 0.3, LZ * 2 + 1.2]); g.balok([W(0), 1.2, LZ + 0.5], [LX * 2 + 1.2, 4, 0.1]); const o = g.jala(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); o.receiveShadow = false; o.name = "penahan"; grup.add(o); }
  const sorot = sorotJendela(grup);

  const pasang = (ke: THREE.Object3D, bak: Bak, t: Tex, dua = false, kasar = 0.92) => ke.add(bak.jala(bahan(t, { roughness: kasar, side: dua ? THREE.DoubleSide : THREE.FrontSide })));
  pasang(grup, K, kayu, false, 0.8); pasang(grup, B, bambu); pasang(grup, D, gedek); pasang(grup, T, polos, true, 0.74); pasang(grup, A, rumbia); pasang(timur, Kt, kayu); pasang(timur, Bt, bambu); pasang(timur, Dt, gedek);
  const nyala = new THREE.MeshStandardMaterial({ map: kertas, emissiveMap: kertas, emissive: "#fff3c8" }); grup.add(L.jala(nyala, false), kain.jala(new THREE.MeshStandardMaterial({ map: texBatik(2), side: THREE.DoubleSide, alphaTest: 0.48 }), false), daun.jala(new THREE.MeshStandardMaterial({ map: texRanting(), side: THREE.DoubleSide, alphaTest: 0.5, vertexColors: true })));
  const bara = new THREE.MeshBasicMaterial({ color: "#ff7a22" }), ember = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.26).applyMatrix4(di(2.9, 0.09, -2.24)), bara), sumbu = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5).applyMatrix4(new THREE.Matrix4().makeTranslation(pelita.x, pelita.y - 0.07, pelita.z)), bara); grup.add(ember, sumbu, timur);
  return { grup, timur, nyala, bara, api, uap, pelita, lampu, sorot };
}

/** SENDANG KEMBAR: arca naga di bibir teras memuntahkan air, airnya menuruni tiga palung berundak, lalu jatuh ke kolam pemandian. Kiri dan kanan bayangan cermin. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { alam, angin, tembus } from "./angin";
import type { Air } from "./air";
import { bahan, type Bak } from "./bangun";
import { AIR, type Halangan } from "./denah";
import * as C from "./denahCandi";
import { CAT } from "./reliefCandi";

type V3 = [number, number, number];
/** yang dibutuhkan dari tukang batu candi. */
export interface Tukang {
  tex: { halus: { map: THREE.Texture; normal: THREE.Texture; w: number; h: number } }; andesit: Bak; halus: Bak; padma: Bak; ukir: Bak;
  sabuk(bk: Bak, lebar: number, p: V3, s: V3, tint?: number): unknown;
  medali(p: V3, lebar: number, arah: number, tint?: number): unknown;
}
const K = C.KOLAM, W = (x: number) => x + C.HX, LANTAI = C.TERAS.t;
/** muka dinding naga, tempat air keluar dari mulutnya, dan tempat ia jatuh di palung pertama. */
const DINDING = -3.5, BESAR = 1.3, MULUT = { y: LANTAI + 1.36, z: DINDING + 1.6 }, JATUH = { z: -1.4 };
/** palung dari atas ke bawah: muka air, tepi belakang, bibir, setengah lebar. */
const PALUNG = [{ y: 1.44, z0: -2.3, z1: -1.0, w: 0.72 }, { y: 1.0, z0: -1.0, z1: -0.26, w: 0.9 }, { y: 0.54, z0: -0.26, z1: 0.88, w: 1.08 }] as const;
/** seberapa jauh air terlempar dari bibir sebelum menyentuh yang di bawahnya. */
const LEMPAR = [0.17, 0.18, 0.24] as const;
const bawah = (i: number) => (i < 2 ? PALUNG[i + 1].y : AIR);

/** arca naga: dua arca, satu jala. */
export async function bacaNaga(tex: Tukang["tex"]["halus"]): Promise<THREE.Mesh> {
  const d = new DataView(await (await fetch("/candi/naga.bin")).arrayBuffer()), n = d.getUint32(0, true), m = d.getUint32(4, true), g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), q = new Float32Array(n * 3), c = new Float32Array(n * 3), id = new Uint16Array(m);
  for (let i = 0; i < n; i++) { const o = 8 + i * 12, t = d.getUint8(o + 9) / 255, r = CAT[d.getUint8(o + 10)]; for (let a = 0; a < 3; a++) { p[i * 3 + a] = d.getInt16(o + a * 2, true) / 8192; q[i * 3 + a] = d.getInt8(o + 6 + a) / 127; c[i * 3 + a] = r[a] * (0.14 + 0.86 * t * t); } }
  for (let i = 0; i < m; i++) id[i] = d.getUint16(8 + n * 12 + i * 2, true);
  g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.BufferAttribute(q, 3)); g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(new THREE.BufferAttribute(id, 1));
  const jala = new THREE.Mesh(mergeGeometries([-1, 1].map((s) => g.clone().scale(BESAR, BESAR, BESAR).translate(W(s * K.x), LANTAI, DINDING))), tembus(alam(bahan(tex as Parameters<typeof bahan>[0]), 0.04, true))); jala.castShadow = jala.receiveShadow = true; jala.layers.set(1); return jala; // lapis 1: tidak ikut dipantulkan air
}

/** batunya: dinding naga, palung, pipi undakan, bibir kolam, dan tangga ke dalam air. */
export function batuSendang(B: Tukang, rintang: Halangan, ratna: (p: V3, s?: number) => void) {
  for (const s of [-1, 1]) {
    const x = W(s * K.x), z = DINDING - 0.3; let y = LANTAI - 0.06;
    // dinding
    B.halus.balok([x, y + 0.16, z], [3.7, 0.32, 1.0], 1.1); y += 0.32; B.sabuk(B.padma, 64, [x, y + 0.14, z], [3.5, 0.28, 0.86], 1.08); y += 0.28; B.halus.balok([x, y + 0.05, z], [3.62, 0.1, 0.94], 1.14); y += 0.1;
    B.andesit.balok([x, y + 0.62, z], [3.2, 1.24, 0.6], 0.66); for (const a of [-1, 1]) { B.halus.balok([x + a * 1.55, y + 0.62, z], [0.3, 1.24, 0.76], 1.1); }
    y += 1.24; B.halus.balok([x, y + 0.06, z], [3.54, 0.12, 0.88], 1.12); B.sabuk(B.ukir, 128, [x, y + 0.27, z], [3.3, 0.3, 0.72], 1.1); B.halus.balok([x, y + 0.48, z], [3.66, 0.12, 0.96], 1.16); y += 0.54;
    for (const a of [-1, 1]) { B.halus.balok([x + a * 1.52, y + 0.09, z], [0.48, 0.18, 0.6], 1.12); ratna([x + a * 1.52, y + 0.18, z]); } B.andesit.balok([x, y + 0.1, z], [1.7, 0.2, 0.54], 1.02); B.halus.balok([x, y + 0.24, z], [1.4, 0.1, 0.62], 1.14);
    rintang.tambahKotak(x, z + 0.1, 3.7, 1.1);
    // palung: dasar, muka depan berkelopak padma, bibir, dan pipinya
    PALUNG.forEach((q, i) => {
      const l = q.z1 - q.z0, zc = (q.z0 + q.z1) / 2, turun = q.y - bawah(i), lebar = q.w * 2 + 0.66;
      B.andesit.balok([x, q.y - 0.17, zc], [lebar - 0.1, 0.14, l], 0.8); B.halus.balok([x, q.y - 0.1, q.z1 - 0.09], [lebar - 0.2, 0.16, 0.24], 1.14); B.sabuk(B.padma, 64, [x, q.y - 0.3, q.z1 - 0.14], [lebar - 0.16, 0.26, 0.24], 1.02); B.andesit.balok([x, q.y - 0.42 - turun / 2, q.z1 - 0.2], [lebar - 0.2, turun, 0.24], 0.86);
      for (const a of [-1, 1]) { const px = x + a * (q.w + 0.18), h = q.y + 0.3 + (i === 2 ? 0.5 : 0.4); B.andesit.balok([px, q.y + 0.1 - h / 2, zc], [0.34, h, l + 0.02], 0.98); B.halus.balok([px, q.y + 0.15, zc + 0.02], [0.44, 0.12, l + 0.1], 1.16); }
      if (i === 0) B.halus.balok([x, q.y - 0.02, q.z0 - 0.08], [lebar, 0.4, 0.22], 1.08);
    });
    { const q = PALUNG[2]; for (const a of [-1, 1]) { B.halus.balok([x + a * (q.w + 0.18), q.y + 0.27, q.z1 - 0.16], [0.4, 0.14, 0.4], 1.12); ratna([x + a * (q.w + 0.18), q.y + 0.34, q.z1 - 0.16], 0.82); } }
    rintang.tambahKotak(x, (PALUNG[0].z0 + K.z - K.b) / 2 - 0.1, 2.9, K.z - K.b - PALUNG[0].z0 + 0.1);
    // kolam: sisi utara bersatu dengan undakan, tiga sisi lain berbibir lebar untuk duduk
    B.andesit.balok([x, -0.52, K.z - K.b - 0.28], [K.a * 2 + 0.7, 1.4, 0.56], 0.95); B.halus.balok([x, 0.2, K.z - K.b - 0.26], [K.a * 2 + 0.76, 0.1, 0.62], 1.14); B.sabuk(B.padma, 64, [x, 0.02, K.z - K.b - 0.25], [K.a * 2 + 0.72, 0.26, 0.58], 1.04);
    B.halus.balok([x, -0.46, K.z + K.b + 0.04], [K.a * 2 + 0.7, 1.36, 0.56], 1.08); B.sabuk(B.padma, 64, [x, 0.06, K.z + K.b + 0.18], [K.a * 2 + 0.8, 0.26, 0.4], 1.05);
    for (const a of [-1, 1]) { B.halus.balok([x + a * (K.a + 0.04), -0.46, K.z], [0.56, 1.36, K.b * 2 + 0.5], 1.08); B.sabuk(B.padma, 64, [x + a * (K.a + 0.18), 0.06, K.z], [0.4, 0.26, K.b * 2 + 0.7], 1.05); for (const t of [-1, 1]) { const px = x + a * (K.a + 0.06), pz = K.z + t * (K.b + 0.06); B.halus.balok([px, 0.23, pz], [0.72, 0.26, 0.72], 1.1); B.andesit.balok([px, 0.45, pz], [0.54, 0.2, 0.54], 1); B.halus.balok([px, 0.59, pz], [0.66, 0.08, 0.66], 1.14); ratna([px, 0.63, pz]); } }
    TANGGA.forEach(([y1, z1], i) => B.halus.balok([x, y1 - 0.4, z1], [K.a * 2 - 0.3, 0.8, 0.5], 1.1 - i * 0.06));
    rintang.tambahKotak(x, K.z, K.a * 2 + 0.9, K.b * 2 + 0.9);
  }
}
/** anak tangga di dalam kolam: [tinggi, z]. */
const TANGGA: [number, number][] = [[-0.36, K.z + K.b - 0.42], [-0.68, K.z + K.b - 0.9], [-0.96, K.z + K.b - 1.38]];
/** dasar kolam menurut airnya, termasuk anak tangganya. */
export const dasarKolam = (x: number, z: number) => { for (const [y, t] of TANGGA) if (z > t - 0.25) return y; return C.dasar(x, z); };

/** air yang bergerak: pancaran dari mulut naga, muka air tiap palung, dan tirai di antaranya. Satu jala untuk kedua sendang. */
export function airBerundak(A: Air) {
  const p: number[] = [], sifat: number[] = [], lebar: number[] = [], id: number[] = [];
  /** f(u, v) -> letak dan [melintang, panjang, jatuh, busa]; u -1..1. */
  const lembar = (nu: number, nv: number, w: (v: number) => number, f: (u: number, v: number) => { p: V3; s: [number, number, number, number] }, tutup = false) => { const q = p.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const o = f((i / nu) * 2 - 1, j / nv); p.push(...o.p); sifat.push(...o.s); lebar.push(tutup ? 9 : w(j / nv)); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = q + j * (nu + 1) + i; id.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2); } };
  for (const s of [-1, 1]) {
    const x = W(s * K.x); let L = s * 3.7 + 9;
    { const turun = MULUT.y - PALUNG[0].y, maju = JATUH.z - MULUT.z; lembar(10, 12, () => 9, (u, v) => { const a = u * Math.PI, r = 0.085 + 0.045 * v + 0.02 * Math.sin(v * 9 + a * 2), t = v; return { p: [x + Math.sin(a) * r * 1.5, MULUT.y - turun * (0.12 * t + 0.88 * t * t) + Math.cos(a) * r * 0.55, MULUT.z + maju * t + Math.cos(a) * r * 0.9], s: [a * 0.16, L + v * 1.3, 1, 0.12 + v * v * 0.35] }; }, true); L += 1.3; }
    PALUNG.forEach((q, i) => {
      const l = q.z1 - q.z0, tiba = i ? PALUNG[i - 1].z1 + LEMPAR[i - 1] : JATUH.z, lb = i ? PALUNG[i - 1].w : 0.12, L0 = L;
      lembar(10, 10, () => q.w, (u, v) => { const z = q.z0 + l * v, d = Math.hypot(Math.max(0, Math.abs(u * q.w) - lb), z - tiba); return { p: [x + u * q.w, q.y, z], s: [u * q.w, L0 + l * v, 0, Math.exp(-d * d * (i ? 22 : 12))] }; }); L += l;
      const turun = q.y - bawah(i), L1 = L; lembar(10, 10, () => q.w * 0.97, (u, v) => ({ p: [x + u * q.w * (0.97 + 0.04 * v), q.y + 0.004 - turun * v ** 2.1, q.z1 - 0.03 + (LEMPAR[i] + 0.03) * v + 0.025 * Math.cos(u * 7 + i) * v], s: [u * q.w, L1 + turun * v, Math.min(1, v * 3), 0.05 + 0.5 * v ** 5] })); L += turun;
    });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("aSifat", new THREE.Float32BufferAttribute(sifat, 4)); g.setAttribute("aLebar", new THREE.Float32BufferAttribute(lebar, 1)); g.setIndex(id);
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { uT: angin.uT, uGel: A.uGel, uSurya: A.uSurya, uDalam: A.uDalam, uDangkal: A.uDangkal },
    vertexShader: "attribute vec4 aSifat; attribute float aLebar; varying vec4 s; varying float w; void main(){ s = aSifat; w = aLebar; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec4 s; varying float w; uniform float uT; uniform sampler2D uGel; uniform vec3 uSurya, uDalam, uDangkal;
      void main(){ vec2 p = (floor(s.xy * 32.0) + 0.5) / 32.0; float j = s.z, st = dot(uSurya, vec3(0.3, 0.5, 0.2));
        // helai memanjang searah jatuhnya; di palung yang datar polanya melebar jadi riak
        float a = texture2D(uGel, vec2(p.x * 0.30 + 0.1, p.y * mix(0.26, 0.12, j) - uT * mix(0.05, 0.20, j))).b, b = texture2D(uGel, vec2(p.x * mix(0.6, 1.15, j) + a * 0.05, p.y * mix(0.5, 0.17, j) - uT * mix(0.11, 0.33, j))).b, r = texture2D(uGel, vec2(p.x * 0.8 - a * 0.06, p.y * mix(0.8, 0.3, j) - uT * mix(0.13, 0.42, j))).a;
        float tepi = w - abs(p.x) + (b - 0.5) * 0.12 * j; if (tepi < 0.0) discard;
        float k = a * 0.40 + b * 0.62 + r * 0.18 + j * 0.05 + smoothstep(0.12, 0.0, tepi) * 0.16 * j + s.w * (0.30 + 0.30 * b);
        vec3 c = mix(uDalam * 0.9 + vec3(0.02, 0.05, 0.05), mix(uDangkal, uDalam * 2.2, 0.35) * st * 0.92, smoothstep(0.38, 0.62, k)); c = mix(c, mix(vec3(st), uSurya, 0.3) * vec3(0.95, 1.03, 1.06), smoothstep(0.66, 0.84, k)); c += uSurya * smoothstep(0.86, 0.98, k) * 0.35;
        gl_FragColor = vec4(c, clamp(mix(0.66, 0.74, j) + smoothstep(0.5, 0.8, k) * 0.3, 0.0, 0.97)); }` });
  const jala = new THREE.Mesh(g, m); jala.renderOrder = 1; jala.frustumCulled = false; return jala;
}
/** tempat air mendarat: [titik, setengah lebar], untuk butir percikannya. */
export const PERCIK: { p: THREE.Vector3; w: number; k: number }[] = [-1, 1].flatMap((s) => [{ p: new THREE.Vector3(W(s * K.x), PALUNG[0].y + 0.03, JATUH.z), w: 0.12, k: 1 }, ...PALUNG.map((q, i) => ({ p: new THREE.Vector3(W(s * K.x), bawah(i) + 0.03, q.z1 + LEMPAR[i]), w: q.w * 0.92, k: i === 2 ? 1.6 : 0.6 }))]);

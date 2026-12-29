/** GOA KERAMAT di balik rumpun bambu: wajah penjaga raksasa yang dipahat langsung di tebingnya, batu besar yang tergigit di mulutnya, akar beringin,
 *  stupa kecil, pohon kamboja, dan sisa undakannya. Susunannya memakai arah muka goa: t = ke kanan, y = ke atas, s = ke depan. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { hemat } from "../mutu";
import { rng } from "../textures";
import { alam, angin, tembus } from "./angin";
import { bahan, Bak } from "./bangun";
import { texHalus } from "./candiCat";
import type { Halangan } from "./denah";
import * as B from "./denahBambu";
import { lukisGoa, MEDALI, MUKA, MULUT, type MukaGoa } from "./goaCat";
import { bahanBatu, bongkah, RONA, type kebun } from "./tanaman";

const V = THREE.Vector3, G = B.GOA, W = (x: number) => x + B.HX;
/** dari (t, y, s) ke dunia. */
const RANGKA = new THREE.Matrix4().makeRotationY(G.putar).setPosition(W(G.x), G.y, G.z);
const di = (t: number, y: number, s: number) => new V(t, y, s).applyMatrix4(RANGKA);
const halus = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const M = (p: [number, number, number], r: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1]) => new THREE.Matrix4().compose(new V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new V(...s));

/** batu tebing tidak bulat licin: mukanya terbelah lapis-lapis miring dengan celah di antaranya. */
function tatah(g: THREE.BufferGeometry, benih: number) {
  const p = g.attributes.position, w = g.attributes.color, q = new V(); g.computeBoundingBox(); const c = g.boundingBox!.getCenter(new V());
  for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i).sub(c); const L = q.y * 1.55 + q.x * 0.42 + Math.sin(q.x * 1.7 + benih) * 0.28 + Math.sin(q.z * 2.1 + benih * 2) * 0.22 + benih, f = L - Math.floor(L), k = 1 + 0.1 * halus(0, 0.25, f) - 0.13 * halus(0.55, 1, f), celah = f > 0.86 || f < 0.05 ? 0.62 : 1; q.x *= k; q.z *= k; q.add(c); p.setXYZ(i, q.x, q.y, q.z); w.setXYZ(i, w.getX(i) * celah, w.getY(i) * celah, w.getZ(i) * celah); }
  g.computeVertexNormals();
}
/** kulit tebing: tiap beberapa piksel pahatannya menjadi satu titik. Tepinya melengkung masuk ke tanah dan bukit, jadi tidak ada pinggir yang terlihat. */
function kulit(m: MukaGoa) {
  const L = hemat(3, 2), nx = Math.floor(MUKA.w / L), ny = Math.floor(MUKA.h / L), p: number[] = [], uv: number[] = [], id: number[] = [], buang: boolean[] = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const px = Math.min(MUKA.w - 1, i * L), py = Math.min(MUKA.h - 1, j * L), t = (px - MUKA.x0) / 32, y = (MUKA.y0 - py) / 32; let q = 0, n = 0;
    for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { const X = px + a, Y = py + b; if (X < 0 || Y < 0) continue; q += m.tinggi[Y * MUKA.w + X]; n++; }
    const puncak = 5.75 - 0.14 * t + 0.3 * Math.sin(t * 1.3 + 0.6), luar = halus(3.95, 4.75, Math.abs(t)) ** 1.4 * 1.7 + (Math.abs(t) > 1.5 || y > 6 ? halus(puncak - 0.3, puncak + 0.55, y) ** 1.3 * 1.7 : 0), cekung = -0.05 * t * t * 0.3;
    p.push(t * (1 - 0.012 * y), y, q / n - 0.3 - luar + cekung - 0.02 * Math.max(0, y)); uv.push((px + 0.5) / MUKA.w, 1 - (py + 0.5) / MUKA.h);
    buang.push(y > MULUT.y ? Math.hypot(t, y - MULUT.y) < MULUT.r - 0.02 : Math.abs(t) < MULUT.r - 0.02);
  }
  const N = nx + 1; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * N + i; if (buang[a] || buang[a + 1] || buang[a + N] || buang[a + N + 1]) continue; id.push(a, a + N, a + 1, a + 1, a + N, a + N + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(p.length).fill(1.3), 3)); g.setIndex(id); g.computeVertexNormals(); return g.applyMatrix4(RANGKA);
}

/** gelap di dalam lorong. Kedalamannya semu: lengkung-lengkungnya mengecil menurut arah pandang, dengan cahaya gaib yang bernapas di ujungnya. */
function lorong() {
  const u = { uT: angin.uT, uNyala: { value: 1 } }, g = new THREE.PlaneGeometry(2.7, 2.9).translate(0, 1.35, -0.42).applyMatrix4(RANGKA);
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: "varying vec2 q; varying vec3 vP; void main(){ q = (uv - vec2(0.5, 0.0)) * vec2(2.7, 2.9); vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }",
    fragmentShader: `varying vec2 q; varying vec3 vP; uniform float uT, uNyala;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec3 d = normalize(vP - cameraPosition); d = vec3(d.x * ${Math.cos(G.putar).toFixed(4)} - d.z * ${Math.sin(G.putar).toFixed(4)}, d.y, d.x * ${Math.sin(G.putar).toFixed(4)} + d.z * ${Math.cos(G.putar).toFixed(4)}); vec2 g = d.xy / max(0.35, -d.z);
        vec3 c = vec3(0.004, 0.012, 0.014); vec2 p0 = (floor(q * 32.0) + 0.5) / 32.0 - vec2(0.0, 0.1);
        for (int i = 6; i >= 0; i--) { float k = float(i), z = k * 0.62; vec2 p = p0 + g * z; float r = p.y > 1.32 ? length(p - vec2(0.0, 1.32)) : abs(p.x); r += (n(p * 3.1 + k * 9.0) - 0.5) * 0.24;
          if (r > 1.16 || p.y < 0.06) c = mix(vec3(0.012, 0.018, 0.017), vec3(0.055, 0.115, 0.085), k / 6.0 * uNyala) * (0.45 + 0.9 * n(p * vec2(4.0, 9.0) + k * 3.0)); else if (i == 6) { float e = smoothstep(1.35, 0.0, length((p - vec2(0.0, 0.75)) * vec2(1.0, 0.8))) + (n(p * 5.0) - 0.5) * 0.22; c = mix(vec3(0.03, 0.075, 0.06), vec3(0.42, 0.66, 0.42), floor(clamp(e, 0.0, 1.0) * 6.0 + 0.5) / 6.0) * uNyala; } }
        // kabut tipis merayap di lantainya
        float a = n(p0 * vec2(1.6, 3.0) + vec2(uT * 0.10, -uT * 0.05)) * 0.6 + n(p0 * vec2(4.0, 7.0) - vec2(uT * 0.16, 0.0)) * 0.4; c += vec3(0.13, 0.21, 0.15) * smoothstep(0.42, 0.8, a) * smoothstep(1.7, 0.1, p0.y) * 0.5 * uNyala;
        gl_FragColor = vec4(c, 1.0); }` });
  const j = new THREE.Mesh(g, m); j.layers.set(1); return { j, u };
}

/** batu penutup: satu bongkah besar, dan di mukanya teratai ketujuh yang sudah aus. */
function batuBesar(m: MukaGoa, mat: THREE.Material) {
  const { s, t } = B.depanGoa(G.batu.x, G.batu.z), g = bongkah(316, 0.94, 9).applyMatrix4(M([t, 0.86, s], [0.06, 0.7, -0.1], [2.95, 2.75, 2.55]));
  const besar = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), sinar = new THREE.Raycaster(), n = 30, R = 0.62, p: number[] = [], uv: number[] = [], ada: boolean[] = [], id: number[] = [], pusat = [t + 0.02, 1.02], turun = new V(0, 0, -1);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const a = (i / n) * 2 - 1, b = 1 - (j / n) * 2; sinar.set(new V(pusat[0] + a * R, pusat[1] + b * R, 6), turun); const k = sinar.intersectObject(besar)[0], X = Math.round(MEDALI.x + a * MEDALI.r * 1.02), Y = Math.round(MEDALI.y - b * MEDALI.r * 1.02), q = m.tinggi[Y * MUKA.w + X];
    p.push(pusat[0] + a * R, pusat[1] + b * R, (k ? k.point.z : 0) + q * 0.62 - 0.012); uv.push((X + 0.5) / MUKA.w, 1 - (Y + 0.5) / MUKA.h); ada.push(!!k && Math.hypot(a, b) < 1);
  }
  const N = n + 1; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * N + i; if (ada[a] && ada[a + 1] && ada[a + N] && ada[a + N + 1]) id.push(a, a + N, a + 1, a + 1, a + N, a + N + 1); }
  const h = new THREE.BufferGeometry(); h.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); h.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); h.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(p.length).fill(1.7), 3)); h.setIndex(id); h.computeVertexNormals();
  const j = new THREE.Mesh(h.applyMatrix4(RANGKA), mat); j.receiveShadow = true; return { g: g.applyMatrix4(RANGKA), medali: j };
}

export function bangunGoa(grup: THREE.Group, K: ReturnType<typeof kebun>, rintang: Halangan) {
  const rd = rng(4417), R = (a: number, b: number) => a + rd() * (b - a), m = lukisGoa(), mat = tembus(alam(bahan(m.map), 0.24), true), muka = new THREE.Mesh(kulit(m), mat); muka.castShadow = muka.receiveShadow = true;
  const gelap = lorong(), tutup = batuBesar(m, mat), tl = texHalus(), H = Bak.dari(tl);
  // dinding dalam ambang, setebal kulit tebingnya
  { const n = 26, p: number[] = [], uv: number[] = [], w: number[] = [], id: number[] = [], tepi: [number, number][] = []; for (let i = 0; i <= 5; i++) tepi.push([-MULUT.r, -0.4 + (i / 5) * (MULUT.y + 0.4)]); for (let i = 1; i < n; i++) { const a = Math.PI - (i / n) * Math.PI; tepi.push([Math.cos(a) * MULUT.r, MULUT.y + Math.sin(a) * MULUT.r]); } for (let i = 5; i >= 0; i--) tepi.push([MULUT.r, -0.4 + (i / 5) * (MULUT.y + 0.4)]);
    tepi.forEach(([a, b], i) => { for (const [q, s] of [0.62, 0.2, -0.5].entries()) { p.push(a, b, s); uv.push(i * 0.16, s * 0.5); const k = [1.05, 0.6, 0.14][q]; w.push(k, k, k); } if (i) for (const q of [0, 1]) { const a0 = (i - 1) * 3 + q; id.push(a0, a0 + 1, a0 + 3, a0 + 3, a0 + 1, a0 + 4); } });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(w, 3)); g.setIndex(id); g.computeVertexNormals(); H.tambah(g); }
  // undakan yang pecah, pelita padam, tiga stupa kecil di satu sisi, dan sebuah tiang yang sudah rebah di sisi lain
  for (const [s, y, l] of [[1.05, 0.05, 3.3], [1.7, -0.05, 4.0]] as const) for (let i = 0, t = -l / 2; t < l / 2; i++) { const w = R(0.5, 0.95); if (!(s > 1.2 && i === 3)) H.balok([t + w / 2, y, s + R(-0.04, 0.04)], [w - 0.04, 0.26, 0.5], R(0.92, 1.12), [R(-0.05, 0.05), R(-0.05, 0.05), R(-0.05, 0.05)]); t += w; }
  const bubut = (P: number[][], n = 9) => new THREE.LatheGeometry(P.map(([a, b]) => new THREE.Vector2(a, b)), n), stupa = bubut([[0, 0], [0.5, 0], [0.5, 0.14], [0.42, 0.16], [0.42, 0.28], [0.36, 0.3], [0.38, 0.52], [0.33, 0.78], [0.2, 0.93], [0.13, 0.96], [0.13, 1.06], [0.08, 1.1], [0.05, 1.45], [0, 1.52]], 10);
  for (const [t, s, k, rx, rz] of [[-3.35, 2.1, 1.15, 0, 0.03], [-2.55, 2.55, 0.8, 0.05, -0.04], [-4.05, 2.95, 0.66, -0.12, 0.16]] as const) H.bentuk(stupa, M([t, -0.06, s], [rx, rd() * 6, rz], [k, k, k]), R(0.95, 1.15), [2, 1.4]);
  H.bentuk(bubut([[0, 0], [0.24, 0], [0.24, 0.12], [0.13, 0.2], [0.12, 0.62], [0.2, 0.7], [0.33, 0.84], [0.35, 0.94], [0.26, 0.94], [0, 0.86]]), M([2.05, 0, 1.95]), 1.1, [2, 1]);
  const tiang = bubut([[0, 0], [0.3, 0], [0.3, 0.2], [0.21, 0.28], [0.2, 1.5], [0.27, 1.56], [0.27, 1.7], [0, 1.72]], 8); H.bentuk(tiang, M([2.9, 0.16, 2.3], [1.42, 0, -1.15]), 1.05, [2, 1.6]); H.bentuk(tiang, M([3.55, -0.2, 1.55], [0.1, 0.4, 0.13], [1, 0.62, 1]), 1, [2, 1]);
  // gigi dan taring: benda sungguhan yang menggantung di bibirnya, jadi batunya benar-benar tergigit
  const gigi = (a: number, L: number, l: number, maju: number, miring = 0) => { const g = new THREE.ConeGeometry(l, L, 7, 3); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.5 - p.getY(i) / L, w = l * (0.35 + 0.65 * Math.sqrt(Math.min(1, k * 1.6))) / Math.max(1e-3, l * k); if (k > 0.02) p.setXYZ(i, p.getX(i) * Math.min(3, w), p.getY(i), p.getZ(i) * Math.min(3, w) * 0.8); } } g.translate(0, L * 0.5, 0); const x = Math.cos(a) * (MULUT.r + 0.04), y = MULUT.y + Math.sin(a) * (MULUT.r + 0.04); H.bentuk(g.translate(0, -L, 0), M([x, y + 0.06, maju], [0.06, 0, miring]), 1.42, [1, 1]); };
  for (let i = 0; i < 7; i++) if (i !== 5) { const a = 0.86 + (i / 6) * (Math.PI - 1.72); gigi(a, 0.3 + 0.05 * Math.sin(i * 2.1), 0.15, 0.52); }
  gigi(0.42, 0.98, 0.2, 0.62, -0.1); gigi(Math.PI - 0.42, 1.12, 0.21, 0.62, 0.1);
  const halusJ = H.jala(tembus(alam(bahan(tl, { side: THREE.DoubleSide }), 0.42), true)); halusJ.geometry.applyMatrix4(RANGKA);

  // bongkah pengapit: yang di kaki menopang batu penutup, yang di atas menyambung kulit tebing ke bukitnya
  const batu = [tutup.g], taruh = (t: number, y: number, s: number, r: number, benih: number, gepeng = 0.8) => { const besar = r > 0.9, c = R(0.82, 1.12), g = bongkah(benih, gepeng, besar ? 6 : 3).applyMatrix4(M([t, y, s], besar ? [R(-0.35, 0.35), rd() * 6.3, R(-0.45, 0.45)] : [R(-0.2, 0.2), rd() * 6.3, R(-0.2, 0.2)], besar ? [r * R(1.5, 2.1), r * R(2.3, 3.3), r * R(1.4, 1.9)] : [r * 2, r * 1.8, r * 1.8])); if (besar) tatah(g, benih); const w = g.attributes.color; for (let i = 0; i < w.count; i++) w.setXYZ(i, w.getX(i) * c, w.getY(i) * c, w.getZ(i) * c); batu.push(g.applyMatrix4(RANGKA)); };
  // bahunya tidak sama tinggi: kiri menjulang dan menaungi, kanan runtuh
  for (const [t, y, s, r, k] of [[-1.3, 0.2, 1.5, 0.42, 41], [1.42, 0.24, 1.35, 0.5, 42], [1.05, 0.1, 2.2, 0.3, 43], [-0.85, 0.05, 2.3, 0.22, 44],
    [-4.7, 0.05, 0.6, 1.15, 47], [-5.4, -0.8, 0.8, 1.35, 57], [-5.5, 1.5, -0.2, 1.4, 58], [-5.3, 3.2, -0.4, 1.35, 48], [-4.9, 4.8, -0.2, 1.3, 49], [-3.9, 6.0, 0.15, 1.2, 50], [-2.7, 6.45, 0.35, 0.95, 60], [-1.5, 6.9, -0.6, 0.95, 51],
    [1.4, 6.5, -0.7, 0.85, 52], [2.7, 5.9, -0.3, 1.05, 53], [3.8, 5.1, -0.1, 1.1, 54], [4.9, 3.8, -0.3, 1.25, 61], [5.2, 2.0, -0.2, 1.3, 59], [4.7, 0.2, 0.4, 1.1, 55], [5.6, 0.2, 0.2, 1.2, 62], [4.1, 0.05, 1.5, 0.5, 56], [3.3, 0.02, 2.9, 0.34, 63]] as const) taruh(t, y, s, r, k);
  const batuJ = new THREE.Mesh(mergeGeometries(batu), bahanBatu()); batuJ.castShadow = batuJ.receiveShadow = true;
  grup.add(muka, gelap.j, tutup.medali, halusJ, batuJ);

  /* ---- yang tumbuh ---- */
  const T = RONA, akar = di(2.1, 0, -1.7), kulitDi = (t: number, y: number) => { const X = Math.round(MUKA.x0 + t * 32), Y = Math.round(MUKA.y0 - y * 32); return X < 0 || Y < 0 || X >= MUKA.w || Y >= MUKA.h ? 0.3 : m.tinggi[Y * MUKA.w + X] - 0.3 - 0.015 * t * t; };
  // beringin di bahu kanan: akarnya mencengkeram kepala penjaganya, turun lewat mata yang sudah pecah, lalu menyebar di pipi
  K.pohon(akar.x, akar.z, 5.8, 2.9, T.zaitun, hemat(90, 130), false);
  const rambat = (P: [number, number][], r: number, ujung = 0.4) => { const c = new THREE.CatmullRomCurve3(P.map(([t, y]) => new V(t, y, 0))), n = 9, o: THREE.Vector3[] = []; for (let i = 0; i <= n; i++) { const q = c.getPoint(i / n), t = q.x + 0.05 * Math.sin(i * 2.3 + r * 90), z = Math.max(kulitDi(t, q.y), kulitDi(t, q.y - 0.12), kulitDi(t, q.y + 0.12)); o.push(di(t, q.y, q.y > 6 ? -0.5 : z + r * 0.35)); } K.tabung(o, r, r * ujung, 6); };
  rambat([[1.9, 6.6], [1.75, 5.6], [2.05, 4.7], [1.72, 3.7], [2.0, 2.9], [2.55, 2.1], [2.7, 0.9], [2.6, 0]], 0.15); rambat([[2.2, 6.5], [2.75, 5.5], [3.1, 4.6], [2.95, 3.4], [3.3, 2.3], [3.75, 1.2], [3.9, 0]], 0.13);
  rambat([[1.5, 6.6], [0.95, 5.9], [1.1, 5.2], [0.78, 4.5], [0.95, 3.9]], 0.075); rambat([[1.75, 5.7], [1.35, 5.0], [1.5, 4.0], [1.12, 3.4], [1.42, 2.75], [1.66, 2.0]], 0.07); rambat([[2.95, 3.6], [3.7, 2.9], [4.0, 2.0], [4.35, 0.9]], 0.07);
  rambat([[2.05, 2.9], [1.78, 2.1], [1.82, 1.1], [1.7, 0.1]], 0.06); rambat([[-3.1, 6.3], [-2.95, 5.4], [-3.2, 4.6], [-3.0, 4.2]], 0.07); rambat([[-4.2, 5.6], [-4.35, 4.4], [-4.3, 2.8], [-4.4, 1.2]], 0.1);
  // rambatan menjuntai: tebal di bahu kiri yang menaungi, tipis di dahi
  for (let i = 0; i < 20; i++) { const t = i < 9 ? R(-4.6, -2.3) : i < 12 ? R(-1.9, 0.2) : R(1.9, 4.6), atas = 6.0 - 0.16 * t + R(-0.1, 0.2), L = (i < 9 ? R(0.9, 2.3) : i < 12 ? 0.4 : R(0.5, 1.5)); for (let d = 0; d < L; d += 0.15) { const g = R(0.8, 1.2) * (1 - (d / L) * 0.3), T2 = i % 5 === 0 ? T.kuning : T.muda; K.kartu(di(t + Math.sin(d * 4 + i) * 0.06, atas - d, (i < 9 ? 0.75 : 0.25) + 0.2 * Math.min(1, d * 2) + (i < 9 ? 0 : Math.max(0, kulitDi(t, atas - d)))), R(0.24, 0.4) * (1 - (d / L) * 0.35), di(t, 1, 1).sub(di(t, 0.5, 0)).normalize(), [T2[0] * g, T2[1] * g, T2[2] * g], K.lebar(), 0.5 + d * 0.3); } }
  for (const [t, y, s, r, w] of [[-4.6, 5.9, 0.5, 0.75, T.hijau], [-3.3, 6.9, 0.3, 0.7, T.zaitun], [-1.2, 7.3, -0.5, 0.6, T.hijau], [2.6, 6.6, -0.2, 0.55, T.muda], [4.5, 5.0, 0.2, 0.6, T.zaitun], [5.0, 2.9, 0.6, 0.5, T.hijau], [-5.2, 2.5, 0.7, 0.55, T.muda]] as const) K.gumpal(di(t, y, s), r, 0.62, 20, w, K.lebar, 0.6, 0.7);
  // pakis dan bunga putih kecil di kaki tebing
  for (const [t, s, r, j] of [[-3.5, 1.3, 0.34, "runcing"], [-4.4, 2.2, 0.5, "daun"], [3.6, 1.2, 0.3, "runcing"], [-2.35, 1.1, 0.22, "putih"], [2.9, 1.0, 0.24, "runcing"], [1.95, 1.05, 0.2, "daun"]] as const) { const p = di(t, 0, s); K.semak(p.x, p.z, r, j === "putih" ? T.muda : T.hijau, j, false); }
  for (let i = 0; i < 120; i++) { const t = R(-4, 4), s = R(0.7, 2.6), p = di(t, 0, s); if (Math.abs(t) < 1.5 && s < 2.1 || B.dekatJalan(p.x - B.HX, p.z) < -0.15 && i % 4) continue; K.helai(p.x, p.z, R(0.22, 0.42), i % 9 === 0 ? 6 : i % 4, [0.86, 0.94, 0.78]); }
  // kamboja tua di kiri muka goa; bunganya gugur ke pelataran
  const kuntum: THREE.Vector3[] = [], kb = di(-5.6, 0, 2.6);
  K.setanaman(kb.x, kb.z, 2.2, () => { const y = B.dasar(kb.x - B.HX, kb.z), cab = (p: THREE.Vector3, a: number, naik: number, L: number, tb: number, lv: number) => { const q = new V(p.x + Math.cos(a) * L * Math.cos(naik), p.y + Math.sin(naik) * L, p.z + Math.sin(a) * L * Math.cos(naik)); K.tabung([p.clone(), p.clone().lerp(q, 0.5).add(new V(0, -L * 0.07, 0)), q], tb, tb * 0.72, 7);
      if (lv === 0) { K.gumpal(q.clone().add(new V(0, 0.14, 0)), 0.5, 0.62, 11, rd() < 0.5 ? T.muda : T.hijau, () => (rd() < 0.5 ? [3, 0] : K.lebar()), 0.58, 0.8); kuntum.push(q.clone()); return; } const n = lv > 1 ? 3 : 2; for (let i = 0; i < n; i++) cab(q, a + (i - (n - 1) / 2) * (lv > 1 ? 2.0 : 1.25) + R(-0.25, 0.25), R(0.5, 1.0), L * R(0.68, 0.84), tb * 0.7, lv - 1); };
    cab(new V(kb.x, y - 0.1, kb.z), 0.4, 1.3, 1.25, 0.19, 3); });
  rintang.tambahBulat(kb.x, kb.z, 0.32);

  // penghalang: batu penutup, bongkah di kakinya, dan seluruh kaki tebing
  rintang.tambahBulat(W(G.batu.x), G.batu.z, G.batu.r); for (const [t, s, r] of [[-1.3, 1.5, 0.42], [1.42, 1.35, 0.48], [1.05, 2.2, 0.26], [-3.35, 2.1, 0.55], [-2.55, 2.55, 0.38], [-4.05, 2.95, 0.34], [2.05, 1.95, 0.28], [2.9, 2.1, 0.4], [3.5, 2.7, 0.4], [3.55, 1.55, 0.34], [-4.7, 0.6, 1.1], [4.7, 0.4, 1.0]]) { const p = di(t, 0, s); rintang.tambahBulat(p.x, p.z, r); }
  for (let t = -3.9; t <= 3.9; t += 0.5) { const p = di(t, 0, 0.45); rintang.tambahBulat(p.x, p.z, 0.5); }
  return { u: gelap.u, kuntum, cahaya: di(-0.5, 3.1, 3.3), celah: [di(-1.0, 1.5, 0.75), di(1.0, 1.6, 0.75), di(0, 2.35, 0.8)], pandang: di(0, 2.4, 0.9), bayang: [muka, batuJ] };
}

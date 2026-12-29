/** TEBING JURANG Lembah Banyu Undak: muka batu yang benar-benar berbentuk. Bongkah besar dan kecil menonjol berselang-seling, ada birai datar berumput
 *  di beberapa ketinggian, kakinya melebar ke dasar jurang, dan rumput dari atas menjuntai menutupi bibirnya. */
import * as THREE from "three";
import { hemat } from "../mutu";
import { jarakGaris, type P2 } from "./denah";
import * as L from "./denahLembah";
import { texCadas } from "./lembahCat";
import { petakkan } from "./ringan";

const V = THREE.Vector3, W = (x: number) => x + L.HX;
const halus = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const acak = (a: number, b: number, c: number) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const riak = (x: number, y: number, c: number) => { const i = Math.floor(x), j = Math.floor(y), f = halus(0, 1, x - i), g = halus(0, 1, y - j); return (acak(i, j, c) * (1 - f) + acak(i + 1, j, c) * f) * (1 - g) + (acak(i, j + 1, c) * (1 - f) + acak(i + 1, j + 1, c) * f) * g; };
/** bongkah berselang-seling: tonjolan 0..1 yang mukanya miring acak, dan jarak ke celah di sekelilingnya. */
function bongkahan(u: number, v: number, c: number) {
  const i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9, t = 0;
  for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const I = i + p, J = j + q, x = I + 0.14 + acak(I, J, c) * 0.72 - u, y = J + 0.14 + acak(I, J, c + 1) * 0.72 - v, d = Math.hypot(x, y); if (d < a) { b = a; a = d; t = acak(I, J, c + 2) + x * (acak(I, J, c + 3) - 0.5) * 0.9 + y * (acak(I, J, c + 4) - 0.35) * 0.9; } else if (d < b) b = d; }
  return { t, celah: b - a };
}
export interface Birai { p: THREE.Vector3; keluar: THREE.Vector3 }
export interface Tebing { mesh: THREE.Object3D; /** tempat datar di muka tebing yang bisa ditumbuhi. */ birai: Birai[]; /** titik muka tebing di garis bibir ke-i, `d` satuan di bawah bibir. */ muka: (i: number, d: number) => THREE.Vector3; /** garis bibirnya: letak setempat, arah keluar, dan tinggi dindingnya. */ bibir: { x: number; z: number; nx: number; nz: number; h: number }[] }

/** `atas` = tinggi tanah di bibirnya; `dalam` = benar kalau titiknya di atas dataran. */
function muka(garis: P2[], atas: (x: number, z: number) => number, dalam: (x: number, z: number) => boolean, benih: number) {
  const ds = hemat(0.26, 0.17), dy = hemat(0.24, 0.16), titik: P2[] = []; let sisa = 0;
  for (let i = 1; i < garis.length; i++) { const [a, b] = garis[i - 1], [c, d] = garis[i], l = Math.hypot(c - a, d - b); for (let q = sisa; q < l; q += ds) { const t = q / l, x = a + (c - a) * t, z = b + (d - b) * t; if (x > -44 && x < 27 && z < 22) titik.push([x, z]); } sisa = (sisa - l) % ds; if (sisa < 0) sisa += ds; }
  const bibir: Tebing["bibir"] = titik.map(([x, z], i) => { const k = Math.round(0.8 / ds), a = titik[Math.max(0, i - k)], b = titik[Math.min(titik.length - 1, i + k)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if (dalam(x + nx * 0.4, z + nz * 0.4)) { nx = -nx; nz = -nz; } return { x, z, nx, nz, h: atas(x, z) + 0.75 }; });
  // arah keluar dirata-ratakan ke tetangganya supaya bahu tebing mengalir, tidak bergaris mengikuti patahan garis bibirnya
  { const k = Math.round(0.9 / ds), rata = bibir.map((_, i) => { let x = 0, z = 0; for (let q = -k; q <= k; q++) { const b = bibir[Math.max(0, Math.min(bibir.length - 1, i + q))]; x += b.nx; z += b.nz; } const l = Math.hypot(x, z) || 1; return [x / l, z / l]; }); rata.forEach(([x, z], i) => { bibir[i].nx = x; bibir[i].nz = z; }); }
  const tinggi = Math.max(...bibir.map((b) => b.h)), M = Math.ceil(tinggi / dy) + 3, n = bibir.length;
  /** jarak menonjol dari bibir pada kedalaman d. */
  const tonjol = (i: number, d: number) => {
    const { h } = bibir[i], s = i * ds, y = h - d, kuat = halus(0.05, 0.7, d) * halus(0.5, 2.2, h), g = riak(s * 0.9, y * 0.9, benih) - 0.5, e = riak(s * 1.1 + 40, y, benih + 1) - 0.5;
    const A = bongkahan(s / 1.75 + g * 0.55, y / 1.2 + e * 0.5, benih + 3), B = bongkahan(s / 0.72 + e * 0.5, y / 0.52 + g * 0.4, benih + 11);
    // birai: di bawah garis yang naik turun ini batunya maju, jadi punggungnya datar dan berumput
    let maju = 0; for (const [q, b] of [[0.66, 0], [0.36, 7]] as const) { const garisB = h * q + (riak(s * 0.3, b, benih + 20) - 0.5) * 1.5; maju += halus(garisB + 0.12, garisB - 0.12, y) * halus(0.34, 0.62, riak(s * 0.24, b + 3, benih + 21)) * 0.42; }
    return { o: 0.2 + 0.2 * halus(0, 0.6, d) + 0.42 * (d / h) ** 1.4 * Math.min(1, h / 5) + kuat * (0.5 * riak(s / 4.2, y / 7, benih + 9) + A.t * 0.52 + halus(0, 0.2, A.celah) * 0.16 + B.t * 0.17 + halus(0, 0.22, B.celah) * 0.07 + maju - 0.28), gelap: Math.min(halus(-0.04, 0.24, A.celah), 0.55 + 0.45 * halus(-0.05, 0.26, B.celah)) };
  };
  const p = new Float32Array(n * M * 3), uv = new Float32Array(n * M * 2), w = new Float32Array(n * M * 3), turun = new Float32Array(n * M), id: number[] = [];
  for (let i = 0; i < n; i++) {
    const b = bibir[i], s = i * ds;
    for (let j = 0; j < M; j++) {
      const k = i * M + j, d = j < 2 ? 0 : ((j - 1) / (M - 2)) * b.h, t = j < 2 ? { o: j ? 0.12 : -0.4, gelap: 1 } : tonjol(i, d), y = b.h - 0.75 - d + (j === 1 ? 0.035 : j === 0 ? -0.04 : 0);
      p.set([W(b.x + b.nx * t.o), y, b.z + b.nz * t.o], k * 3); uv.set([(s + t.o * 0.4) / 8, y / 8], k * 2); turun[k] = d;
      const g = (0.42 + 0.58 * t.gelap) * (0.74 + 0.26 * halus(0, 4.5, y)); w.set([g, g * (0.97 + 0.03 * t.gelap), g * (1.08 - 0.08 * t.gelap)], k * 3);
      if (i && j && Math.max(b.h, bibir[i - 1].h) > 1.0) id.push(k - M - 1, k - M, k - 1, k - 1, k - M, k);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.BufferAttribute(w, 3)); g.setAttribute("aTurun", new THREE.BufferAttribute(turun, 1)); g.setIndex(id); g.computeVertexNormals();
  { // muka segitiganya harus menghadap keluar
    const N = g.attributes.normal; let s = 0; for (let i = 0; i < n; i++) { const k = i * M + (M >> 1); s += N.getX(k) * bibir[i].nx + N.getZ(k) * bibir[i].nz; }
    if (s < 0) { for (let i = 0; i < id.length; i += 3) { const a = id[i]; id[i] = id[i + 1]; id[i + 1] = a; } g.setIndex(id); g.computeVertexNormals(); }
  }
  const N = g.attributes.normal, birai: Birai[] = []; for (let i = 1; i < n - 1; i++) for (let j = 5; j < M - 3; j++) { const k = i * M + j; if (N.getY(k) > 0.6 && p[k * 3 + 1] > 0.5 && bibir[i].h > 2) birai.push({ p: new V(p[k * 3], p[k * 3 + 1], p[k * 3 + 2]), keluar: new V(bibir[i].nx, 0, bibir[i].nz) }); }
  return { g, birai, bibir, muka: (i: number, d: number) => { const b = bibir[i], o = tonjol(i, d).o; return new V(W(b.x + b.nx * o), b.h - 0.75 - d, b.z + b.nz * o); } };
}

const lin = (h: string) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
/** batu kelabu, bukan tanah; rumput menutupi yang datar dan menjuntai tak rata dari bibir, lumut di celah, kakinya gelap dan basah. */
export function bahanTebing() {
  const t = texCadas(), m = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.93, vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aTurun; varying vec3 vMw, vMn; varying float vTr;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvMw = (modelMatrix * vec4(position, 1.0)).xyz; vMn = normal; vTr = aTurun;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vMw, vMn; varying float vTr;
      float hM(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
      float nM(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hM(i), hM(i + vec2(1, 0)), f.x), mix(hM(i + vec2(0, 1)), hM(i + vec2(1, 1)), f.x), f.y); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
      { vec3 n_ = normalize(vMn), P = (floor(vMw * 32.0) + 0.5) / 32.0; vec2 u_ = vec2(P.x - P.z, P.y); float a = nM(u_ * 0.7 + 3.0), b = nM(u_ * vec2(3.2, 2.4)), c = nM(u_ * vec2(8.0, 6.5) + 9.0), h = hM(floor(vMw.xy * 32.0) + floor(vMw.z * 32.0) * 3.0);
        // batu: sisi yang menghadap langit pucat, sisi bawah teduh kebiruan
        diffuseColor.rgb *= mix(vec3(1.02, 1.0, 1.06), vec3(1.60, 1.57, 1.50), smoothstep(-0.45, 0.6, n_.y + (b - 0.5) * 0.3)) * (0.86 + a * 0.34);
        float jumbai = 0.03 + 0.12 * a + 0.26 * c * b, datar = n_.y + (b - 0.5) * 0.35 + (a - 0.5) * 0.3, r = max(smoothstep(jumbai + 0.03, jumbai - 0.03, vTr), smoothstep(0.70, 0.78, datar));
        float t = b * 0.34 + c * 0.42 + h * 0.3 + n_.y * 0.2 - 0.14; vec3 rumput = t < 0.24 ? ${lin("#33603a")} : t < 0.42 ? ${lin("#4a7d3c")} : t < 0.62 ? ${lin("#669a42")} : t < 0.82 ? ${lin("#8cb24b")} : ${lin("#b3c95e")};
        float lumut = smoothstep(0.74, 0.86, a * 0.62 + b * 0.36 + n_.y * 0.34 + (1.0 - vColor.g) * 0.12);
        diffuseColor.rgb = mix(diffuseColor.rgb, rumput * 0.8, lumut * 0.75); diffuseColor.rgb = mix(diffuseColor.rgb, rumput * mix(0.8, 1.05, vColor.g), r);
        diffuseColor.rgb *= 1.0 - 0.42 * smoothstep(-0.15, -0.42, P.y); }`);
  };
  m.customProgramCacheKey = () => "tebingLembah"; return m;
}

/** tebing utara dan sisi timur punggung selatan. Sisi yang membelakangi kamera di kedua arah pandang tidak digambar. */
export function buatTebing(): Tebing[] {
  const bahan = bahanTebing(), iS = L.bibirS.findIndex(([x]) => x > 1.2);
  return [muka(L.bibirU, () => L.UTARA, L.diUtara, 5), muka(L.bibirS.slice(iS), (x, z) => L.punggung(x, z), L.diSelatan, 31)].map(({ g, ...q }) => { const mesh = new THREE.Mesh(g, bahan); mesh.castShadow = mesh.receiveShadow = true; return { mesh: petakkan(mesh, 20), ...q }; });
}
export const jarakBibir = (x: number, z: number) => Math.min(jarakGaris(L.bibirU, x, z), jarakGaris(L.bibirS, x, z));

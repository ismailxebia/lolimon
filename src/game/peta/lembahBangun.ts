/** Isi Lembah Banyu Undak: tebing dan jurang, air terjun, tiang jembatan, jalan berundak kayu, sawah berundak yang memantulkan langit, saung, dan rimba di sekelilingnya. */
import * as THREE from "three";
import { rng } from "../textures";
import { hemat } from "../mutu";
import { airTerjun, buatAir, type Air } from "./air";
import { alam, angin, tembus } from "./angin";
import { Bak, bahan } from "./bangun";
import { texKali, texKayu, texTebing } from "./cat";
import { ARAH, DEPAN, jarakGaris, tinggi, type Halangan } from "./denah";
import * as H from "./denahHutan";
import * as L from "./denahLembah";
import { tajuk } from "./hutanBangun";
import { catHutan, texPapan } from "./hutanCat";
import { texJerami, texPadi } from "./lembahCat";
import type { Lod } from "./lod";
import { bahanBatu, bongkah, Kartu, kartuMaterial, kebun, RONA, type Rgb } from "./tanaman";

const V = THREE.Vector3, W = (x: number) => x + L.HX;
type V3 = [number, number, number];
/** lukisan tanahnya memakai cat hutan dengan denah lembah. */
const LAHAN = { ...L, tepiAir: L.tepiAir };

/* ---------- tanah ---------- */
/** satu kisi rapat untuk seluruh medan; yang curam dilukis batu atau tanah menurut arah permukaannya, jadi tebing dan undakan tidak butuh bentuk terpisah. */
async function medan(jeda: () => Promise<void>) {
  const S = hemat(0.27, 0.2), n = Math.round((L.X1 - L.X0) / S), garis = (a: number, b: number, k: number) => Array.from({ length: k }, (_, i) => a + ((b - a) * i) / k), lipat = (t: number) => { const q = ((t % 6) + 6) % 6; return q < 3 ? q : 6 - q; };
  const luar = (a: number) => [...garis(a - 26, a, 26)], gx = [...luar(L.X0), ...garis(L.X0, L.X1, n), ...garis(L.X1, L.X1 + 26, 26), L.X1 + 26], gz = [...luar(L.Z0), ...garis(L.Z0, L.Z1, n), ...garis(L.Z1, L.Z1 + 26, 26), L.Z1 + 26], m = gx.length, p = new Float32Array(m * gz.length * 3), uv = new Float32Array(m * gz.length * 2), jenis = new Float32Array(m * gz.length), id: number[] = [];
  for (let j = 0; j < gz.length; j++) {
    if (j % 16 === 0) await jeda(); const z = gz[j], w = z < L.Z0 ? L.Z0 + lipat(L.Z0 - z) : z > L.Z1 ? L.Z1 - lipat(z - L.Z1) : z;
    for (let i = 0; i < m; i++) { const x = gx[i], k = j * m + i, u = x < L.X0 ? L.X0 + lipat(L.X0 - x) : x > L.X1 ? L.X1 - lipat(x - L.X1) : x; p.set([W(x), L.dasar(x, z), z], k * 3); uv.set([(u - L.X0) / (L.X1 - L.X0), 1 - (w - L.Z0) / (L.Z1 - L.Z0)], k * 2); jenis[k] = z > -2 && L.diSelatan(x, z) && jarakGaris(L.bibirS, x, z) > 0.7 ? 1 : 0; if (i < m - 1 && j < gz.length - 1) id.push(k, k + m, k + 1, k + 1, k + m, k + m + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setAttribute("aTanah", new THREE.BufferAttribute(jenis, 1)); g.setIndex(id); g.computeVertexNormals(); return g;
}
function bahanMedan(map: THREE.Texture, normal: THREE.Texture) {
  const m = new THREE.MeshStandardMaterial({ map, normalMap: normal, normalScale: new THREE.Vector2(0.75, 0.75), roughness: 0.95 }), uTebing = { value: texTebing().map };
  m.onBeforeCompile = (s) => {
    s.uniforms.uTebing = uTebing;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aTanah; varying vec3 vMw, vMn; varying float vMt;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvMw = (modelMatrix * vec4(position, 1.0)).xyz; vMn = normal; vMt = aTanah;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      uniform sampler2D uTebing; varying vec3 vMw, vMn; varying float vMt;
      float hM(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
      float nM(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hM(i), hM(i + vec2(1, 0)), f.x), mix(hM(i + vec2(0, 1)), hM(i + vec2(1, 1)), f.x), f.y); }`)
      .replace("#include <map_fragment>", `#include <map_fragment>
      { vec3 n_ = normalize(vMn), P = (floor(vMw * 32.0) + 0.5) / 32.0; vec2 u_ = abs(n_.x) > abs(n_.z) ? vMw.zy : vMw.xy; float d1 = nM(P.xz * 2.1 + P.y * 1.7), d2 = nM(vec2(u_.x * 5.0, u_.y * 7.0)), curam = smoothstep(0.86, 0.70, n_.y + (d2 - 0.5) * 0.10);
        vec3 batu = texture2D(uTebing, u_ * vec2(0.125)).rgb; batu *= mix(vec3(0.50, 0.60, 0.66), vec3(1.10, 1.04, 0.94), smoothstep(-0.6, 5.2, P.y));
        // tanah undakan: cokelat lembap dengan rumput merambat dari atas
        vec3 tanah = texture2D(uTebing, u_ * vec2(0.19)).rgb * vec3(0.98, 0.78, 0.52); tanah = mix(tanah, vec3(0.10, 0.20, 0.045) * (0.6 + d2 * 1.3), smoothstep(0.42, 0.62, d1 * 0.6 + d2 * 0.5));
        // lumut di celah tebing yang menghadap langit
        batu = mix(batu, vec3(0.075, 0.165, 0.045) * (0.55 + d2 * 1.4), smoothstep(0.62, 0.86, d1 * 0.75 + n_.y * 0.55 + (d2 - 0.5) * 0.35));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(batu, tanah, vMt), curam); diffuseColor.rgb *= 1.0 - 0.45 * smoothstep(-0.22, -0.42, P.y); }`);
  };
  m.customProgramCacheKey = () => "medanLembah"; return m;
}

/* ---------- air sawah ---------- */
/** permukaan air di petak-petak sawah dan sungai kecil di hulu: cermin langit berpiksel, riak angin, dan kilau matahari. */
function airSawah(uSurya: { value: THREE.Color }, uGel: { value: THREE.Texture }) {
  const S = 0.4, p: number[] = [], a: number[] = [], kotak = (x: number, z: number, y: number, k: number) => { p.push(W(x), y, z, W(x), y, z + S, W(x + S), y, z, W(x + S), y, z, W(x), y, z + S, W(x + S), y, z + S); for (let i = 0; i < 6; i++) a.push(k); };
  for (let z = -1.4; z < 17; z += S) for (let x = -30; x < 8; x += S) { const q = L.sawah(x + S / 2, z + S / 2); if (!q || q.jenis === "kuning") continue; if ([[0, 0], [S, 0], [0, S], [S, S]].every(([u, v]) => { const c = L.sawah(x + u, z + v); return !c || c.muka === q.muka; })) kotak(x, z, q.muka, q.jenis === "semai" ? 1 : 0.45); }
  for (let z = -46; z < -10.9 - S; z += S) for (let x = 4; x < 13; x += S) if (jarakGaris(L.HULU, x + S / 2, z + S / 2) < 1.7) kotak(x, z, L.UTARA - 0.34, 2);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("aK", new THREE.Float32BufferAttribute(a, 1));
  const u = { uT: angin.uT, uSurya, uGel, uAtas: { value: new THREE.Color("#4f9fe6") }, uBawah: { value: new THREE.Color("#c4ecf6") } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: "attribute float aK; varying vec3 w; varying float k; void main(){ w = (modelMatrix * vec4(position, 1.0)).xyz; k = aK; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }",
    fragmentShader: `varying vec3 w; varying float k; uniform float uT; uniform vec3 uSurya, uAtas, uBawah; uniform sampler2D uGel;
      void main(){ vec2 p = (floor(w.xz * 32.0) + 0.5) / 32.0; float alir = step(1.5, k); vec2 a = alir * vec2(-0.02, 0.16) * uT; vec4 g1 = texture2D(uGel, (p - a) * 0.16 + uT * vec2(0.006, 0.004)), g2 = texture2D(uGel, (p - a) * 0.47 - uT * vec2(0.010, 0.014));
        vec2 s = (g1.xy - 0.5) * 0.16 + (g2.xy - 0.5) * 0.12 * (1.0 + alir * 2.0); vec3 V = normalize(cameraPosition - w), N = normalize(vec3(-s.x, 1.0, -s.y)), R = reflect(-V, N);
        // awan di langit yang dipantulkan: hanyut pelan, jadi tiap petak terlihat hidup
        vec2 q = p * 0.05 + R.xz * 0.35 + uT * vec2(0.004, -0.002); float awan = smoothstep(0.50, 0.72, texture2D(uGel, q * 0.6).b * 0.6 + texture2D(uGel, q * 1.7 + 0.3).b * 0.4); vec3 langit = mix(uBawah, uAtas, clamp(R.y * 1.7, 0.0, 1.0)); langit = mix(langit, mix(uBawah, vec3(1.0), 0.55), awan * 0.85);
        vec3 lumpur = vec3(0.20, 0.15, 0.085) * (0.75 + g2.b * 0.5); lumpur = mix(lumpur, vec3(0.10, 0.34, 0.38), alir); float F = mix(0.42, 0.95, pow(1.0 - max(dot(N, V), 0.0), 1.6)) * mix(0.75, 1.0, smoothstep(0.4, 1.0, k)); vec3 c = mix(lumpur, langit * 0.86, F);
        vec3 Hh = normalize(V + normalize(vec3(-0.34, 0.8, 0.49))); c += uSurya * smoothstep(0.35, 0.8, pow(max(dot(normalize(vec3(-s.x * 2.2, 1.0, -s.y * 2.2)), Hh), 0.0), 240.0)) * 1.1; c = mix(c, vec3(0.93, 1.0, 1.0), alir * 0.8 * smoothstep(0.80, 0.92, g2.a * 0.55 + g1.a * 0.5)); gl_FragColor = vec4(c, 1.0); }` }));
  return { m, u };
}

/* ---------- papan nama dan lentera ---------- */
const lentera = () => new THREE.MeshLambertMaterial({ color: "#ffe2a8", emissive: "#ff9a3c", emissiveIntensity: 0.8, flatShading: true });
/** tiang kayu berpapan nama; `ke` = arah muka papannya. */
function rambu(x: number, z: number, kiri: boolean, kayu: Bak, grup: THREE.Object3D, ke = ARAH * 0.55) {
  const y = tinggi(x, z); kayu.balok([x, y + 0.62, z], [0.11, 1.34, 0.11], 0.95); const t = texPapan(kiri), m = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.49, 0.06), [0, 1, 2, 3, 4, 5].map((i) => (i === 4 ? new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5 }) : new THREE.MeshLambertMaterial({ color: "#6b4a34" })))); m.position.set(x + Math.sin(ke) * 0.09, y + 1.12, z + Math.cos(ke) * 0.09); m.rotation.y = ke; m.castShadow = true; grup.add(m);
}
/** tiang rendah berlentera di kiri dan kanan jalan. */
function tiangLentera(x: number, z: number, h: number, kayu: Bak, grup: THREE.Object3D, mat: THREE.Material, lampu: THREE.Vector3[], masuk: number) {
  const y = tinggi(x, z); kayu.balok([x, y + h / 2 - 0.1, z], [0.13, h + 0.2, 0.13], 0.9).balok([x + masuk * 0.16, y + h - 0.08, z], [0.5, 0.08, 0.08], 1); const p = new V(x + masuk * 0.34, y + h - 0.34, z), b = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.24, 0.17), mat); b.position.copy(p); grup.add(b); kayu.balok([p.x, p.y + 0.15, p.z], [0.24, 0.05, 0.24], 0.7).balok([p.x, p.y - 0.14, p.z], [0.2, 0.04, 0.2], 0.7); lampu.push(p);
}
/** tanda jalan ke lembah di sisi hutan: papan nama dan dua lentera di awal jalannya. */
export function tandaHutan(grup: THREE.Object3D, rintang: Halangan) {
  const kayu = Bak.dari(texKayu()), mat = lentera(), g = new THREE.Group(), l: THREE.Vector3[] = [], X = (x: number) => x + H.HX;
  rambu(X(-2.15), 10.35, true, kayu, g); rintang.tambahBulat(X(-2.15), 10.35, 0.12); for (const [x, z, s] of [[-5.05, 13.2, 1], [-2.75, 13.2, -1]] as const) { tiangLentera(X(x), z, 1.25, kayu, g, mat, l, s); rintang.tambahBulat(X(x), z, 0.12); }
  g.add(kayu.jala(alam(bahan(texKayu()), 0.3))); grup.add(g); return l;
}

export interface IsiLembah { grup: THREE.Group; air: Air; lampu: THREE.Vector3[]; langit: { uAtas: { value: THREE.Color }; uBawah: { value: THREE.Color } } }
export async function bangunLembah(rintang: Halangan, lod: Lod, kamera: THREE.PerspectiveCamera, jeda: () => Promise<void>): Promise<IsiLembah> {
  const grup = new THREE.Group(), rumputGrup = new THREE.Group(), K = kebun(rintang, 7741, (z, x) => L.gelapDepan(x - L.HX, z)), { R, rd } = K, T = RONA, hias: Rgb[] = [T.hijau, T.muda, T.zaitun, T.teduh, T.kuning, T.hijau, T.muda], pohonDi: { x: number; z: number; r: number }[] = [];
  const jauhDari = (x: number, z: number, r: number) => pohonDi.every((p) => Math.hypot(p.x - x, p.z - z) > r + p.r * 0.45), bibirU = (x: number, z: number) => jarakGaris(L.bibirU, x, z), bibirS = (x: number, z: number) => jarakGaris(L.bibirS, x, z), hulu = (x: number, z: number) => jarakGaris(L.HULU, x, z);
  const landai = (x: number, z: number, m = 0.28) => { const y = L.dasar(x, z); return [[0.22, 0], [-0.22, 0], [0, 0.22], [0, -0.22]].every(([a, b]) => Math.abs(L.dasar(x + a, z + b) - y) < m); };

  /* ---- pohon dataran utara: membuka di sekitar jalan dan di atas air terjun ---- */
  for (let i = 0, n = 0; i < 700 && n < 17; i++) { const x = R(-21, 21), z = R(-21, -5), k = Math.abs(x - 0.3); if (!L.diUtara(x, z) || bibirU(x, z) < 1.3 || hulu(x, z) < 1.9 || k < 2.6 || (k < 6 && z > -14.5)) continue; const h = R(5.4, 7.6), r = h * R(0.29, 0.35); if (!jauhDari(x, z, r * 0.8 + 0.6)) continue; n++; pohonDi.push({ x, z, r }); K.pohon(W(x), z, h, r, i % 9 === 0 ? T.jingga : hias[n % 7], 92); }
  await jeda();
  for (let i = 0, n = 0; i < 500 && n < 26; i++) { const x = R(-30, 34), z = R(-31, -19.5); if (!L.diUtara(x, z) || hulu(x, z) < 1.8 || Math.abs(x - 0.5) < 1.9) continue; const h = R(7, 10), r = h * R(0.25, 0.31); if (!jauhDari(x, z, r * 0.6 + 0.5)) continue; n++; pohonDi.push({ x, z, r }); if (n % 3 === 0) K.cemara(W(x), z, h * 1.05, hias[n % 7], 62); else K.pohon(W(x), z, h, r, hias[(n + 2) % 7], 74, false); if (n % 9 === 0) await jeda(); }
  for (let i = 0; i < 22; i++) tajuk(K, W(-40 + i * 3.9 + R(-0.8, 0.8)), -35 - (i % 3) * 3 + R(-1, 1), R(9, 13), hias[i % 5]);
  // barat dan timur: rimba menutup cakrawala, tidak pernah berdiri di antara kamera dan jalan
  for (let i = 0; i < 13; i++) tajuk(K, W(-26 - (i % 3) * 4 + R(-1, 1)), -1 + i * 1.7, R(6.5, 9), hias[(i + 1) % 5]); for (let i = 0; i < 9; i++) tajuk(K, W(-27 - (i % 3) * 4), -13 - i * 1.9, R(8, 11), hias[(i + 2) % 5]); for (let i = 0; i < 12; i++) tajuk(K, W(25 + (i % 3) * 4 + R(-1, 1)), -4.5 - i * 2, R(7, 10), hias[(i + 3) % 5]);
  for (const [x, z, h, w] of [[-18.6, 1.2, 5.6, T.muda], [-20.4, 5.6, 6.2, T.hijau], [-19.6, 11.4, 5.4, T.zaitun], [-9.4, -0.4, 4.6, T.kuning], [-15.2, 17.6, 4.8, T.hijau], [-10.4, 16.2, 5.0, T.jingga], [-7.9, 18.6, 3.8, T.muda]] as const) { if (L.tepiAir(x, z) < 1) continue; const r = h * 0.36; pohonDi.push({ x, z, r }); K.pohon(W(x), z, h, r, w, 105); }
  await jeda();

  /* ---- semak: bibir tebing, tepi sungai, dasar lembah, dan bingkai depan yang rendah ---- */
  const semak = ["daun", "runcing", "pink", "daun", "putih", "runcing"] as const;
  for (let i = 0, n = 0; i < 900 && n < 38; i++) { const x = R(-21, 21), z = R(-13.5, 0.5), utara = L.diUtara(x, z), j = utara ? bibirU(x, z) : bibirS(x, z); if (!(utara || L.diSelatan(x, z)) || j > 1.1 || j < 0.3 || Math.abs(x) < 2 || (utara && hulu(x, z) < 2) || L.sawah(x, z) || L.dekatJalan(x, z) < 0.6 || L.dasar(x, z) < 1) continue; n++; K.semak(W(x), z, R(0.3, 0.6), hias[n % 7], semak[n % 6], false); }
  for (let i = 0, n = 0; i < 900 && n < 30; i++) { const x = R(-19, 21), z = R(-2, 20); if (L.diJembatan(x, z) || L.dasar(x, z) > 0.4 || L.tepiAir(x, z) < 0.7 || L.dekatJalan(x, z) < 0.7 || L.pasir(x, z) > 0.1 || Math.hypot(x - L.SAUNG.x, z - L.SAUNG.z) < 2.6 || !jauhDari(x, z, 0.5) || L.sawah(x, z)) continue; n++; K.semak(W(x), z, R(0.34, 0.7), hias[n % 7], semak[(n * 5) % 6]); }
  for (let i = 0, n = 0; i < 500 && n < 26; i++) { const x = R(-20, 34), z = R(4, 34), d = (x + z) * 0.7071; if (!(z > 20 || x > 17.5) || d < 11 || d > 34 || L.tepiAir(x, z) < 0.6) continue; n++; K.semak(W(x), z, R(0.6, 1.1), hias[n % 7], n % 4 === 0 ? "pink" : "daun", false); }
  // sulur menjuntai dari bibir tebing utara
  for (let i = 0, n = 0; i < 400 && n < 34; i++) { const x = R(-20, 19), z = R(-11.6, -2); if (L.diUtara(x, z) || bibirU(x, z) > 0.18 || Math.abs(x) < 1.6 || Math.abs(x - L.TERJUN.x) < 1.7) continue; n++; const jml = 2 + Math.floor(rd() * 3); for (let k = 0; k < jml; k++) { const ox = R(-0.6, 0.6), P = R(0.7, 2.6); for (let d = 0; d < P; d += 0.17) { const g = R(0.8, 1.15) * (1 - (d / P) * 0.35); K.kartu(new V(W(x + ox + Math.sin(d * 3 + k) * 0.06), L.UTARA + 0.08 - d, z + 0.3 + d * 0.16), R(0.3, 0.5) * (1 - (d / P) * 0.35), new V(-0.1, 0.4, 0.9).normalize(), [T.muda[0] * g, T.muda[1] * g, T.muda[2] * g], K.lebar(), 0.3 + d * 0.3, 0.5); } } }
  await jeda();

  /* ---- rumput: padat di rumput dan pematang, menggantung di bibir undakan ---- */
  for (let i = 0, n = 0; i < 30000 && n < 5200; i++) { const x = R(-26, 28), z = R(-21, 26); if (L.diJembatan(x, z) || L.pasir(x, z) > 0.4 || L.tepiAir(x, z) < 0.3 || L.sawah(x, z) || hulu(x, z) < 1.2 || !landai(x, z)) continue; const r = rd(), jenis = r < 0.8 ? Math.floor(rd() * 4) : r < 0.89 ? 7 : r < 0.94 ? 6 : r < 0.965 ? 11 : 4, pt = 0.5 + 0.5 * Math.sin(x * 0.9 + Math.sin(z * 0.7) * 1.6) * Math.cos(z * 0.8 + x * 0.23), g = R(0.68, 0.95) * (0.78 + pt * 0.4); n++; K.helai(W(x), z, R(0.3, 0.54) * (0.8 + pt * 0.35), jenis, [g * 0.96, g, g * 0.86]); if (i % 3000 === 0) await jeda(); }
  for (let i = 0, n = 0; i < 26000 && n < 2100; i++) { const x = R(-24, 7), z = R(-1, 17), p = L.petak(x, z); if (!p.k || p.f > 0.17 || !L.diSelatan(x, z) || L.diTurunan(x, z).d < L.LEBAR + 0.25 || bibirS(x, z) < 0.2) continue; n++; const g = R(0.72, 1.0); K.helai(W(x), z, R(0.24, 0.42), n % 23 === 0 ? 6 : Math.floor(rd() * 4), [g, g * 1.02, g * 0.8]); }
  for (let i = 0, n = 0; i < 4000 && n < 150; i++) { const x = R(-16, 17), z = R(-10, 21), a = L.tepiAir(x, z); if (L.diJembatan(x, z) || a < -0.45 || a > 0.5 || Math.sin(x * 1.3 + z * 0.7) < -0.1 || L.dasar(x, z) > 0.9 || L.dekatJalan(x, z) < 0.2) continue; n++; const jenis = a < 0 ? 8 : [9, 7, 9, 4][n % 4]; K.helai(W(x), z, jenis === 8 ? R(0.8, 1.2) : R(0.65, 1.0), jenis, [0.86, 0.9, 0.82]); }
  await jeda();

  /* ---- padi: berbaris mengikuti undakannya ---- */
  const padi = new Kartu(), cek = rng(1207), rumpun = (x: number, z: number, y: number, s: number, sel: number, g: number) => { const a = (cek() - 0.5) * 0.7 - ARAH, w = s * 0.86; padi.tambah(new V(W(x), y - 0.03, z), new V(Math.cos(a) * w, 0, Math.sin(a) * w), new V(-DEPAN.x * s * 0.22, s, -DEPAN.z * s * 0.22), new V(-0.15, 0.95, 0.35).normalize(), [g, g, g * 0.94], [sel, 0], 0.7); };
  for (let z = -1.4; z < 17; z += 0.3) { for (let x = -29; x < 8; x += 0.3) { const q = L.sawah(x, z); if (!q || q.tepi < 0.14) continue; if (q.jenis === "semai") { if (Math.round(x / 0.3) % 2 || Math.round(z / 0.3) % 2) continue; rumpun(x + (cek() - 0.5) * 0.07, z + (cek() - 0.5) * 0.07, q.muka, 0.66 * (0.85 + cek() * 0.3), 0, 1.15 + cek() * 0.2); } else { const g = (0.84 + cek() * 0.24) * (0.94 + 0.08 * Math.sin(x * 1.2 + z)); rumpun(x + (cek() - 0.5) * 0.2, z + (cek() - 0.5) * 0.2, q.muka - 0.06, (q.jenis === "hijau" ? 0.66 : 0.72) * (0.86 + cek() * 0.28), q.jenis === "hijau" ? 1 : 2 + Math.floor(cek() * 2), g); } } }
  rumputGrup.add(padi.jala(kartuMaterial(texPadi(), 4, 1, true), true, true, lod)); await jeda();

  /* ---- batu: dasar jurang, tepi sungai, kaki tebing ---- */
  const letak: [number, number, number][] = [[4.2, -8.6, 0.85], [9.4, -8.7, 1.0], [9.9, -7.6, 0.55], [4.6, -7.4, 0.5], [-3.4, -8.9, 0.9], [-6.2, -4.4, 0.8], [13.6, -3.4, 0.9], [9.4, 1.6, 0.8], [9.0, 5.2, 0.6]], o = new THREE.Object3D(), mB = bahanBatu();
  for (let i = 0, n = 0; i < 2600 && n < 104; i++) { const x = R(-20, 17), z = R(-10, 21), a = L.tepiAir(x, z); if (a < -0.55 || a > 0.5 || L.dekatJalan(x, z) < 0.2 || L.dasar(x, z) > 0.8) continue; n++; letak.push([x, z, 0.14 + rd() ** 2 * 0.58]); }
  for (let i = 0, n = 0; i < 900 && n < 46; i++) { const x = R(-20, 20), z = R(-19, 19); if (L.tepiAir(x, z) < 0.5 || L.dekatJalan(x, z) < 0.12 || L.sawah(x, z) || !landai(x, z, 0.5) || L.pasir(x, z) > 0.3) continue; n++; letak.push([x, z, 0.08 + rd() ** 3 * 0.34]); }
  ([[11, 0.72], [12, 0.58], [13, 0.86], [14, 0.66]] as const).forEach(([seed, gepeng], k) => grup.add(lod.sebar([3, 1, 0].map((q) => bongkah(seed, gepeng, q)), mB, letak.filter((_, i) => i % 4 === k).map(([a, b, s]) => { o.position.set(W(a), L.dasar(a, b) + s * 0.14, b); o.rotation.set(R(-0.16, 0.16), rd() * 6.3, R(-0.16, 0.16)); o.scale.set(s * R(1.35, 1.7), s * R(1.2, 1.5), s * R(1.25, 1.5)); o.updateMatrix(); const c = R(0.95, 1.3); return { m: o.matrix.clone(), c: new THREE.Color(c, c, c * R(0.94, 1.02)) }; }))));

  /* ---- tiang jembatan, undakan kayu, pagar, dan saung ---- */
  const kayu = Bak.dari(texKayu()), kali = Bak.dari(texKali()), jerami = Bak.dari(texJerami()), mat = lentera(), lampu: THREE.Vector3[] = [], J = L.JEMBATAN, tali = new THREE.MeshLambertMaterial({ color: "#cfa968" });
  const batang = (a: V3, b: V3, r: number, m: THREE.Material, bayang = true) => { const p = new V(...a), q = new V(...b), d = q.clone().sub(p), t = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, d.length(), 6), m); t.position.copy(p).lerp(q, 0.5); t.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize()); t.castShadow = bayang; grup.add(t); };
  for (const [z, y, s] of [[J.z0 - 0.02, L.UTARA, -1], [J.z1 + 0.02, L.SELATAN, 1]] as const) {
    kali.balok([W(0), y - 0.42, z + s * 0.28], [2.5, 0.86, 0.7], 1.05);
    for (const k of [-1, 1]) { const x = W(k * 0.98); kayu.balok([x, y + 0.85, z], [0.2, 2.3, 0.2], 1.02).balok([x, y + 2.03, z], [0.27, 0.1, 0.27], 1.2).balok([x, y + 0.12, z], [0.32, 0.3, 0.32], 0.8); rintang.tambahBulat(x, z, 0.13); for (let i = 0; i < 3; i++) kayu.balok([x, y + 1.42 + i * 0.07, z], [0.235, 0.045, 0.235], 1.55); batang([x, y + 1.5, z], [W(k * 1.25), L.dasar(k * 1.25, z + s * 1.7) + 0.05, z + s * 1.7], 0.034, tali); kayu.balok([W(k * 1.25), L.dasar(k * 1.25, z + s * 1.7) + 0.12, z + s * 1.7], [0.12, 0.42, 0.12], 0.8, [s * 0.35, 0, 0]); const p = new V(x - k * 0.02, y + 1.72, z + s * 0.26), b = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.24, 0.17), mat); b.position.copy(p); grup.add(b); kayu.balok([p.x, p.y + 0.15, p.z], [0.24, 0.05, 0.24], 0.7).balok([p.x, p.y + 0.2, z + s * 0.14], [0.07, 0.07, 0.36], 1); lampu.push(p); }
  }
  // anak tangga dari batang kayu melintang; makin curam makin rapat
  { let sisa = 0.4; for (let i = 1; i < L.TURUN.length - 2; i++) { const [a, b, h] = L.TURUN[i - 1], [c, d, k] = L.TURUN[i], P = Math.hypot(c - a, d - b), arah = Math.atan2(c - a, d - b); if (h - k < 0.05) continue; for (let q = sisa; q < P; q += 0.62) { const t = q / P, x = a + (c - a) * t, z = b + (d - b) * t; kayu.balok([W(x), L.dasar(x, z) + 0.0, z], [1.62, 0.13, 0.15], 0.98 + ((i * 3 + Math.round(q * 5)) % 4) * 0.07, [0, arah + R(-0.05, 0.05), 0]); for (const s of [-1, 1]) kayu.balok([W(x + Math.cos(arah) * s * 0.74), L.dasar(x, z) + 0.03, z - Math.sin(arah) * s * 0.74 + 0.02], [0.09, 0.24, 0.09], 0.78); } sisa = 0.3; } }
  // pagar bambu di tikungan yang menghadap lereng
  const bambu = new THREE.MeshLambertMaterial({ color: "#c2a552" }), pagar = (P: [number, number][]) => { const q: V3[] = P.map(([x, z]) => [W(x), L.dasar(x, z), z]); q.forEach((a, i) => { batang([a[0], a[1] - 0.1, a[2]], [a[0], a[1] + 0.72, a[2]], 0.045, bambu); if (i) for (const h of [0.34, 0.6]) batang([q[i - 1][0], q[i - 1][1] + h, q[i - 1][2]], [a[0], a[1] + h, a[2]], 0.03, bambu); }); };
  pagar([[-9.6, 4.5], [-10.15, 5.3], [-10.2, 6.2], [-9.8, 7.1], [-9.0, 8.1]]); pagar([[1.75, -0.4], [1.2, 0.35], [0.35, 1.35], [-0.6, 2.35]]);
  rambu(W(-1.75), -14.3, true, kayu, grup); rintang.tambahBulat(W(-1.75), -14.3, 0.12); tiangLentera(W(-0.95), 13.3, 1.3, kayu, grup, mat, lampu, 1); rintang.tambahBulat(W(-0.95), 13.3, 0.12); tiangLentera(W(1.55), -17.2, 1.25, kayu, grup, mat, lampu, -1); tiangLentera(W(-0.85), -17.2, 1.25, kayu, grup, mat, lampu, 1); for (const x of [1.55, -0.85]) rintang.tambahBulat(W(x), -17.2, 0.12);
  { // saung: panggung kayu beratap jerami, tempat petani berteduh
    const { x, z } = L.SAUNG, y = L.dasar(x, z), X = W(x); kayu.balok([X, y + 0.46, z], [2.5, 0.1, 1.9], 1.1); for (const a of [-1, 1]) { for (const b of [-1, 1]) { kayu.balok([X + a * 1.12, y + 1.05, z + b * 0.82], [0.13, 2.3, 0.13], 0.95); kali.balok([X + a * 1.12, y + 0.02, z + b * 0.82], [0.32, 0.24, 0.32], 1); } kayu.balok([X + a * 1.12, y + 2.18, z], [0.12, 0.12, 2.1], 0.9); kayu.balok([X, y + 2.18, z + a * 0.82], [2.6, 0.12, 0.12], 0.9); }
    kayu.balok([X, y + 0.8, z - 0.84], [2.2, 0.09, 0.07], 1.1).balok([X, y + 1.02, z - 0.84], [2.2, 0.09, 0.07], 1.1).balok([X - 1.13, y + 0.92, z], [0.07, 0.09, 1.6], 1.1).balok([X + 0.3, y + 0.2, z + 1.12], [0.9, 0.12, 0.34], 1);
    for (const [r, h, d] of [[1.98, 1.16, 2.12], [1.52, 0.94, 2.42]] as const) { const g = new THREE.CylinderGeometry(0.18, r, h, 4, 3, true).toNonIndexed().rotateY(Math.PI / 4).scale(1.02, 1, 0.84); g.computeVertexNormals(); const uv = g.attributes.uv, P = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, (P.getY(i) * 32 * 1.5) / 64); jerami.bentuk(g, new THREE.Matrix4().makeTranslation(X, y + d + h / 2 - 0.12, z), 1.12); }
    jerami.balok([X, y + 3.28, z], [0.62, 0.2, 0.34], 1.1); rintang.tambahKotak(X, z, 2.6, 2.0);
    const p = new V(X + 0.72, y + 1.72, z + 0.72), b = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.18), mat); b.position.copy(p); grup.add(b); batang([p.x, p.y + 0.12, p.z], [p.x, y + 2.16, p.z], 0.012, tali, false); lampu.push(p);
    // tampah berisi padi dan kendi
    const tampah = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.27, 0.09, 12), new THREE.MeshLambertMaterial({ color: "#d9b46a" })), isi = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 5).scale(1, 0.36, 1), new THREE.MeshLambertMaterial({ color: "#f2cf62", flatShading: true })), kendi = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.11, 0], [0.17, 0.12], [0.13, 0.24], [0.05, 0.3], [0.07, 0.38], [0, 0.38]].map(([a, c]) => new THREE.Vector2(a, c)), 10), new THREE.MeshLambertMaterial({ color: "#b0623c" })); tampah.position.set(X - 0.35, y + 0.56, z + 0.15); isi.position.set(X - 0.35, y + 0.61, z + 0.15); kendi.position.set(X + 0.55, y + 0.51, z - 0.35); for (const m of [tampah, isi, kendi]) { m.castShadow = true; grup.add(m); }
  }
  // dermaga kecil di ujung jalan air
  { const y = 0.12; for (let i = 0; i < 7; i++) kayu.balok([W(5.9 + i * 0.3), y - 0.03, 14.6 + ((i * 7) % 3 - 1) * 0.02], [0.27, 0.08, 1.15], 0.96 + ((i * 5) % 4) * 0.06, [0, 0, 0], undefined, 1); for (const [x, z] of [[6.0, 14.05], [6.0, 15.15], [7.7, 14.05], [7.7, 15.15]]) kayu.balok([W(x), y - 0.3, z], [0.13, 1.3, 0.13], 0.82); }
  // orang-orangan sawah menjaga petak yang menguning
  { let di: [number, number] | undefined; for (let z = 5; z < 12 && !di; z += 0.4) for (let x = -5; x > -15; x -= 0.4) { const q = L.sawah(x, z); if (q?.jenis === "kuning" && q.tepi > 0.6) { di = [x, z]; break; } }
    if (di) { const [x, z] = di, y = L.dasar(x, z), X = W(x), g = new THREE.Group(), lam = (c: string) => new THREE.MeshLambertMaterial({ color: c, flatShading: true }), tambah = (q: THREE.BufferGeometry, c: string, p: V3, rz = 0) => { const m = new THREE.Mesh(q, lam(c)); m.position.set(...p); m.rotation.z = rz; m.castShadow = true; g.add(m); }; tambah(new THREE.CylinderGeometry(0.035, 0.04, 1.7, 5), "#8a6238", [0, 0.75, 0]); tambah(new THREE.CylinderGeometry(0.03, 0.03, 1.15, 5), "#8a6238", [0, 1.12, 0], Math.PI / 2); tambah(new THREE.BoxGeometry(0.42, 0.5, 0.2), "#b8483a", [0, 1.02, 0]); for (const s of [-1, 1]) tambah(new THREE.BoxGeometry(0.34, 0.17, 0.17), "#c25a44", [s * 0.36, 1.13, 0]); tambah(new THREE.SphereGeometry(0.16, 8, 6), "#e8cf98", [0, 1.44, 0]); tambah(new THREE.ConeGeometry(0.36, 0.24, 10), "#d9b25c", [0, 1.63, 0]); g.position.set(X, y, z); g.rotation.y = ARAH * 0.7; grup.add(g); } }
  grup.add(kayu.jala(tembus(alam(bahan(texKayu()), 0.24))), kali.jala(alam(bahan(texKali()), 0.5)), jerami.jala(tembus(bahan(texJerami(), { side: THREE.DoubleSide })))); await jeda();

  K.selesai(grup, rumputGrup, lod); rumputGrup.traverse((q) => q.layers.set(1)); await jeda();
  const cat = await catHutan(rintang, pohonDi, jeda, LAHAN), lantai = new THREE.Mesh(await medan(jeda), bahanMedan(cat.map, cat.normal)); lantai.receiveShadow = lantai.castShadow = true; grup.add(lantai, rumputGrup);
  const air = buatAir(kamera, { nama: "AirLembah", lx: W(-24), lz: -14, lw: 48, lh: 40, dasar: (x, z) => L.dasarAir(x - L.HX, z), darat: () => false, juram: [W(L.TERJUN.x), -9.7], arus: "vec2(0.34, 0.26)", terjun: false, bidang: [84, 66, W(0), 14] }); grup.add(air.grup);
  const tirai = airTerjun(air, L.UTARA - 0.36); tirai.position.set(W(L.TERJUN.x), 0, L.TERJUN.z - 0.02); grup.add(tirai);
  const s = airSawah(air.uSurya, air.uGel); s.m.layers.set(1); grup.add(s.m);
  return { grup, air, lampu, langit: s.u };
}

/** Isi Lembah Banyu Undak: tebing dan jurang, taman bunga di bibirnya, tiang jembatan, jalan tanah berbatu pijak, sawah berundak yang memantulkan langit, saung, dan rimba di sekelilingnya. */
import * as THREE from "three";
import { rng } from "../textures";
import { hemat } from "../mutu";
import { buatAir, type Air } from "./air";
import { alam, angin, tembus } from "./angin";
import { Bak, bahan } from "./bangun";
import { texBatu, texKali, texKayu } from "./cat";
import { ARAH, DEPAN, jarakGaris, tinggi, type Halangan, type P2 } from "./denah";
import * as H from "./denahHutan";
import * as L from "./denahLembah";
import { ilalang, tajuk } from "./hutanBangun";
import { catHutan, texIlalang, texPapan } from "./hutanCat";
import { texCadas, texJerami, texPadi } from "./lembahCat";
import type { Lod } from "./lod";
import { PintuAir } from "./pintuAir";
import { kisiHemat, petakkan, satukan, tanpaPantul } from "./ringan";
import { buatTebing, type Tebing } from "./tebingLembah";
import { bahanBatu, bongkah, Kartu, kartuMaterial, kebun, RONA, type Rgb } from "./tanaman";

const V = THREE.Vector3, W = (x: number) => x + L.HX;
type V3 = [number, number, number];
/** lukisan tanahnya memakai cat hutan dengan denah lembah. */
const LAHAN = { ...L, tepiAir: L.tepiAir };

/* ---------- tanah ---------- */
/** satu kisi rapat untuk seluruh medan; yang curam dilukis batu atau tanah menurut arah permukaannya, jadi tebing dan undakan tidak butuh bentuk terpisah. */
async function medan(jeda: () => Promise<void>) {
  const S = hemat(0.3, 0.25), n = Math.round((L.X1 - L.X0) / S), garis = (a: number, b: number, k: number) => Array.from({ length: k }, (_, i) => a + ((b - a) * i) / k), lipat = (t: number) => { const q = ((t % 6) + 6) % 6; return q < 3 ? q : 6 - q; };
  const luar = (a: number, n = 26) => garis(a - 26, a, n), gx = [...luar(L.X0, 62), ...garis(L.X0, L.X1, n), ...garis(L.X1, L.X1 + 26, 26), L.X1 + 26], gz = [...luar(L.Z0), ...garis(L.Z0, L.Z1, n), ...garis(L.Z1, L.Z1 + 26, 26), L.Z1 + 26], m = gx.length, p = new Float32Array(m * gz.length * 3), uv = new Float32Array(m * gz.length * 2), jenis = new Float32Array(m * gz.length), id: number[] = [];
  for (let j = 0; j < gz.length; j++) {
    if (j % 16 === 0) await jeda(); const z = gz[j], w = z < L.Z0 ? L.Z0 + lipat(L.Z0 - z) : z > L.Z1 ? L.Z1 - lipat(z - L.Z1) : z;
    for (let i = 0; i < m; i++) { const x = gx[i], k = j * m + i, u = x < L.X0 ? L.X0 + lipat(L.X0 - x) : x > L.X1 ? L.X1 - lipat(x - L.X1) : x; p.set([W(x), L.dasar(x, z), z], k * 3); uv.set([(u - L.X0) / (L.X1 - L.X0), 1 - (w - L.Z0) / (L.Z1 - L.Z0)], k * 2); jenis[k] = z > -2 && L.diSelatan(x, z) && jarakGaris(L.bibirS, x, z) > 0.2 ? 1 : 0; if (i < m - 1 && j < gz.length - 1) id.push(k, k + m, k + 1, k + 1, k + m, k + m + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setAttribute("aTanah", new THREE.BufferAttribute(jenis, 1)); g.setIndex(id); g.computeVertexNormals(); return kisiHemat(g, m, gz.length, hemat(0.036, 0.028));
}
function bahanMedan(map: THREE.Texture, normal: THREE.Texture) {
  const m = new THREE.MeshStandardMaterial({ map, normalMap: normal, normalScale: new THREE.Vector2(0.75, 0.75), roughness: 0.95 }), uTebing = { value: texCadas().map };
  m.onBeforeCompile = (s) => {
    s.uniforms.uTebing = uTebing;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aTanah; varying vec3 vMw, vMn; varying float vMt;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvMw = (modelMatrix * vec4(position, 1.0)).xyz; vMn = normal; vMt = aTanah;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      uniform sampler2D uTebing; varying vec3 vMw, vMn; varying float vMt;
      float hM(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
      float nM(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hM(i), hM(i + vec2(1, 0)), f.x), mix(hM(i + vec2(0, 1)), hM(i + vec2(1, 1)), f.x), f.y); }`)
      .replace("#include <map_fragment>", `#include <map_fragment>
      { vec3 n_ = normalize(vMn), P = (floor(vMw * 32.0) + 0.5) / 32.0; vec2 u_ = abs(n_.x) > abs(n_.z) ? vMw.zy : vMw.xy; float d1 = nM(P.xz * 2.1 + P.y * 1.7), d2 = nM(vec2(u_.x * 5.0, u_.y * 7.0)), curam = smoothstep(0.86, 0.70, n_.y + (d2 - 0.5) * 0.10);
        vec3 batu = texture2D(uTebing, u_ * vec2(0.125)).rgb; batu *= mix(vec3(0.66, 0.70, 0.76), vec3(1.16, 1.13, 1.08), smoothstep(-0.6, 5.2, P.y));
        // tanah undakan: cokelat lembap dengan rumput merambat dari atas
        vec3 tanah = mix(vec3(0.20, 0.115, 0.055), vec3(0.42, 0.26, 0.125), floor((d2 * 0.6 + d1 * 0.25 + nM(P.xz * 11.0 + P.y * 13.0) * 0.3) * 5.0) / 5.0);
        // rumput pematang menjuntai dari atas dinding, panjangnya tak rata; kakinya disapu lumut
        float naik_ = fract(P.y / ${L.UNDAK.toFixed(5)}), helai_ = nM(vec2((P.x - P.z) * 10.0, P.y * 2.2)), hijau_ = max(smoothstep(0.02, -0.02, 0.62 - 0.5 * d1 - 0.42 * helai_ + 0.08 - naik_ * 0.62), smoothstep(0.60, 0.68, d1 * 0.7 + d2 * 0.4 - naik_ * 0.35));
        tanah = mix(tanah, mix(vec3(0.085, 0.20, 0.040), vec3(0.30, 0.48, 0.085), floor(clamp(helai_ * 0.45 + d2 * 0.25 + naik_ * 0.45 - 0.1, 0.0, 1.0) * 5.0) / 5.0), hijau_);
        // lumut di celah tebing yang menghadap langit
        batu = mix(batu, vec3(0.075, 0.165, 0.045) * (0.55 + d2 * 1.4), smoothstep(0.62, 0.86, d1 * 0.75 + n_.y * 0.55 + (d2 - 0.5) * 0.35));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(batu, tanah, vMt), curam); diffuseColor.rgb *= 1.0 - 0.45 * smoothstep(-0.22, -0.42, P.y); }`);
  };
  m.customProgramCacheKey = () => "medanLembah"; return m;
}

/* ---------- air sawah ---------- */
/** permukaan air di petak-petak sawah: cermin langit yang lembut, bayangan pematang di tepinya, ganggang kecil yang mengapung, dan kilau matahari. `aK` = [banyaknya air terbuka, jarak ke pematang]. */
function airSawah(uSurya: { value: THREE.Color }, uGel: { value: THREE.Texture }) {
  const S = 0.3, p: number[] = [], a: number[] = [], kotak = (x: number, z: number, y: number, k: number, t: number[]) => { p.push(W(x), y, z, W(x), y, z + S, W(x + S), y, z, W(x + S), y, z, W(x), y, z + S, W(x + S), y, z + S); for (const i of [0, 1, 2, 2, 1, 3]) a.push(k, t[i]); };
  for (let z = -1.4; z < 17; z += S) for (let x = -30; x < 8; x += S) { const q = L.sawah(x + S / 2, z + S / 2); if (!q || q.jenis === "kuning") continue; const c = [[0, 0], [0, S], [S, 0], [S, S]].map(([u, v]) => L.sawah(x + u, z + v)); if (c.every((e) => !e || e.muka === q.muka)) kotak(x, z, q.muka, q.jenis === "semai" ? 1 : 0.45, c.map((e) => Math.max(0, e?.tepi ?? 0))); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("aK", new THREE.Float32BufferAttribute(a, 2));
  const u = { uT: angin.uT, uSurya, uGel, uAtas: { value: new THREE.Color("#6fb0c4") }, uBawah: { value: new THREE.Color("#dcefdc") }, uKering: { value: new Array<number>(8).fill(0) } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: "attribute vec2 aK; uniform float uKering[8]; varying float r; varying vec3 w; varying vec2 k; void main(){ w = (modelMatrix * vec4(position, 1.0)).xyz; k = aK; r = uKering[int(clamp(floor(w.y / " + L.UNDAK.toFixed(5) + " + 0.5), 0.0, 7.0))]; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }",
    fragmentShader: `varying vec3 w; varying vec2 k; varying float r; uniform float uT; uniform vec3 uSurya, uAtas, uBawah; uniform sampler2D uGel;
      void main(){ vec2 p = (floor(w.xz * 32.0) + 0.5) / 32.0; vec4 g1 = texture2D(uGel, p * 0.16 + uT * vec2(0.006, 0.004)), g2 = texture2D(uGel, p * 0.47 - uT * vec2(0.010, 0.014)), g3 = texture2D(uGel, p * 0.9 + 0.37);
        vec2 s = (g1.xy - 0.5) * 0.14 + (g2.xy - 0.5) * 0.09; float terang = dot(uSurya, vec3(0.3, 0.5, 0.2)); vec3 V = normalize(cameraPosition - w), N = normalize(vec3(-s.x, 1.0, -s.y)), R = reflect(-V, N);
        // awan di langit yang dipantulkan: hanyut pelan, jadi tiap petak terlihat hidup
        vec2 q = p * 0.05 + R.xz * 0.35 + uT * vec2(0.004, -0.002); float awan = smoothstep(0.50, 0.72, texture2D(uGel, q * 0.6).b * 0.6 + texture2D(uGel, q * 1.7 + 0.3).b * 0.4); vec3 langit = mix(uBawah, uAtas, clamp(R.y * 1.5, 0.0, 1.0)); langit = mix(langit, mix(uBawah, vec3(1.0, 0.98, 0.92), 0.5), awan * 0.7);
        // dekat pematang airnya dangkal, bening kecokelatan, dan memantulkan rumput di tepinya
        float tepi = k.y + (g2.b - 0.5) * 0.16, tengah = smoothstep(0.02, 0.62, tepi); vec3 lumpur = mix(vec3(0.30, 0.215, 0.115), vec3(0.17, 0.185, 0.11), tengah) * (0.75 + g2.b * 0.5) * terang;
        float F = mix(0.30, 0.80, pow(1.0 - max(dot(N, V), 0.0), 1.4)) * mix(0.75, 1.0, smoothstep(0.4, 1.0, k.x)); vec3 c = mix(lumpur, langit * 0.86, F * (0.35 + 0.65 * tengah)); c = mix(c, vec3(0.09, 0.19, 0.06) * terang, 0.5 * smoothstep(0.34, 0.05, tepi));
        float ganggang = g3.b * 0.55 + g1.b * 0.45 + 0.10 * smoothstep(0.6, 0.0, tepi); if (ganggang > 0.70) c = mix(vec3(0.16, 0.33, 0.07), vec3(0.33, 0.52, 0.12), step(0.76, ganggang + (g3.a - 0.5) * 0.2)) * terang;
        vec3 Hh = normalize(V + normalize(vec3(-0.34, 0.8, 0.49))); c += uSurya * smoothstep(0.35, 0.8, pow(max(dot(normalize(vec3(-s.x * 2.2, 1.0, -s.y * 2.2)), Hh), 0.0), 240.0)) * 0.9;
        // airnya surut: tepinya mundur ke tengah petak, meninggalkan lumpur yang makin kering makin terang dan retak
        if (r > 0.001) { float sisa = k.y + (g1.b * 0.6 + g2.b * 0.4 - 0.5) * 0.5 - (r * 1.9 - 0.3), air = smoothstep(0.0, 0.05, sisa), celah = smoothstep(0.42, 0.62, texture2D(uGel, p * 0.34).a) * smoothstep(0.45, 1.0, r);
          vec3 tanah = mix(vec3(0.27, 0.18, 0.10), vec3(0.47, 0.345, 0.20), floor((g3.b * 0.6 + 0.4 * smoothstep(-0.2, -1.1, sisa)) * 5.0) / 5.0) * terang; tanah *= 1.0 - 0.62 * celah; c = mix(tanah, c, air); }
        gl_FragColor = vec4(c, 1.0); }` }));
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

/* ---------- tanaman ---------- */
type Kebun = ReturnType<typeof kebun>;
/** rumput, semak, dan bunga di birai tebing; sulur dan juntaian bunga dari bibirnya. */
function hiasTebing(K: Kebun, tebing: Tebing[], hias: Rgb[]) {
  const { R, rd } = K, T = RONA, x = new V(), jumbai = (p: THREE.Vector3, s: number, jenis: number, g: number) => { const a = R(-0.5, 0.5) - ARAH; x.set(Math.cos(a) * s, 0, Math.sin(a) * s); K.daunRumput(p, x, s, jenis, [g * 0.95, g, g * 0.82]); };
  tebing.forEach((t, ke) => {
    const B = t.birai, jml = Math.min(hemat(200, 320), Math.round(B.length * 0.5)); for (let i = 0; i < jml; i++) { const b = B[Math.floor(rd() * B.length)], p = b.p.clone().addScaledVector(b.keluar, R(-0.1, 0.06)); p.y -= 0.05; jumbai(p, R(0.28, 0.5), i % 13 === 0 ? 6 : i % 9 === 0 ? 7 : Math.floor(rd() * 4), R(0.7, 0.98)); }
    for (let i = 0; i < Math.min(hemat(14, 20), B.length / 8); i++) { const b = B[Math.floor(rd() * B.length)], r = R(0.2, 0.42), w = hias[i % 7]; K.gumpal(b.p.clone().addScaledVector(b.keluar, 0.05).setY(b.p.y + r * 0.4), r, 0.75, Math.round(10 + r * 30), w, () => (i % 4 === 0 && rd() < 0.4 ? [i % 8 ? 2 : 3, 0] : K.lebar()), 0.55, 0.7); }
    // rumput dan bunga kecil di sepanjang bibir, sebagian condong ke jurang
    for (let i = 0; i < hemat(ke ? 200 : 420, ke ? 300 : 680); i++) { const b = t.bibir[Math.floor(rd() * t.bibir.length)], q = rd() * 1.25 - 0.55, x0 = b.x - b.nx * q, z0 = b.z - b.nz * q; if (b.h < 1.4 || L.dekatJalan(x0, z0) < 0.1 || (Math.abs(b.x) < 1.2 && !ke)) continue; const g = R(0.76, 1.02); if (q > 0.05) K.helai(W(x0), z0, R(0.3, 0.52), i % 12 === 0 ? 6 : i % 15 === 0 ? 11 : i % 9 === 0 ? 7 : i % 4, [g, g, g * 0.84]); else { const p = t.muka(t.bibir.indexOf(b), rd() ** 1.3 * 0.85); p.y -= 0.14; jumbai(p, R(0.3, 0.5), i % 14 === 0 ? 6 : i % 4, g); } }
    // sulur: mengikuti lekuk batunya, menipis ke ujung
    const n = t.bibir.length; for (let i = 0; i < (ke ? 8 : 24); i++) { const k = 2 + Math.floor(rd() * (n - 4)), b = t.bibir[k]; if (b.h < 2.4 || (Math.abs(b.x) < 1.6 && ke === 0)) continue; const P = R(0.6, Math.min(3.2, b.h * 0.55)), w = i % 3 ? T.muda : T.hijau; for (let d = 0.04; d < P; d += 0.19) { const g = R(0.78, 1.12) * (1 - (d / P) * 0.3), p = t.muka(k, d); p.x += b.nx * 0.09 + Math.sin(d * 3 + i) * 0.07; p.z += b.nz * 0.09; K.kartu(p, R(0.26, 0.42) * (1 - (d / P) * 0.4), new V(b.nx, 0.5, b.nz).normalize(), [w[0] * g, w[1] * g, w[2] * g], K.lebar(), 0.25 + d * 0.2, 0.5); } }
    if (ke) return;
    // juntaian bunga di bawah taman: beberapa untaian saja, supaya batunya tetap terlihat
    for (const [cx, lebar, panjang, sel, jml] of [[L.JUNTAI.x, 1.3, 2.7, 2, 110], [-8.4, 0.9, 1.9, 2, 48], [-14.4, 0.8, 1.6, 3, 36]] as const) for (let i = 0; i < jml; i++) {
      const u = (rd() + rd()) - 1, tx = cx + u * lebar; let k = 0, m = 9; t.bibir.forEach((b, q) => { const e = Math.abs(b.x - tx) + (b.z > -8.5 ? 9 : 0); if (e < m) { m = e; k = q; } });
      const untai = 0.45 + 0.55 * Math.abs(Math.sin(k * 1.7 + cx)), d = rd() ** 1.25 * panjang * (1 - u * u * 0.7) * untai, b = t.bibir[k], p = t.muka(k, d), g = R(0.86, 1.12) * (1 - (d / panjang) * 0.12); p.x += b.nx * R(0.06, 0.2); p.z += b.nz * R(0.06, 0.2);
      const bunga = rd() < 0.62, w: Rgb = bunga ? (sel === 2 ? [1.7, 1.3, 1.65] : [1.45, 1.4, 1.25]) : [1.2, 1.25, 0.9]; K.kartu(p, R(0.42, 0.64) * (1 - (d / panjang) * 0.3), new V(b.nx * 0.8, 0.6, b.nz * 0.8).normalize(), [w[0] * g, w[1] * g, w[2] * g], bunga ? [sel, 0] : K.lebar(), 0.3 + d * 0.16, 0.7); }
  });
}
/** taman bunga di bekas aliran hulu: beberapa rumpun saja, berjarak satu sama lain dengan rumput di antaranya. Bunga matahari di belakang, lavender dan bunga kecil di depan. */
function tamanBunga(K: Kebun) {
  const { R, rd } = K, t = L.TAMAN, rumpun: P2[] = [];
  for (let i = 0; i < 900 && rumpun.length < 13; i++) {
    const cx = t.x + R(-1, 1) * t.a, cz = t.z + R(-1, 1) * t.b, luas = R(0.42, 0.72); if (L.taman(cx, cz) < 0.25 || L.dekatJalan(cx, cz) < 0.9 || jarakGaris(L.bibirU, cx, cz) < 0.8 || rumpun.some(([a, b]) => Math.hypot(a - cx, b - cz) < 1.75)) continue;
    const jenis = cz < t.z - 0.6 && rumpun.length % 2 === 0 ? 5 : [11, 6, 11, 6, 2][rumpun.length % 5]; rumpun.push([cx, cz]);
    for (let k = 0, n = hemat(9, 13); k < n; k++) { const a = rd() * 6.283, r = Math.sqrt(rd()) * luas, g = R(0.88, 1.08); K.helai(W(cx + Math.cos(a) * r * 1.25), cz + Math.sin(a) * r, jenis === 5 ? R(0.72, 0.98) : R(0.46, 0.68), rd() < 0.8 ? jenis : 1, [g, g, g * 0.95]); }
  }
  for (const [x, z, r, j] of [[12.8, -13.6, 0.62, "pink"], [13.4, -15.6, 0.7, "putih"], [3.4, -17.6, 0.6, "putih"], [10.6, -19.0, 0.8, "daun"]] as const) K.semak(W(x), z, r, RONA.muda, j);
}
/** rumput dan bunga kecil yang merayap ke tepi jalan, supaya batas jalannya tidak berupa garis. */
function tepiJalan(K: Kebun) { const { R, rd } = K; for (let i = 0, n = 0; i < 14000 && n < hemat(300, 460); i++) { const x = R(-12, 7), z = R(-20, 18), d = L.dekatJalan(x, z); if (d < -0.3 || d > 0.42 || L.diJembatan(x, z) || L.sawah(x, z)) continue; n++; const g = R(0.76, 1.0); K.helai(W(x), z, d < 0 ? R(0.16, 0.26) : R(0.26, 0.42), n % 11 === 0 ? 6 : n % 17 === 0 ? 11 : Math.floor(rd() * 4), [g, g, g * 0.82]); } }
/** batu pijak lebih bersih dan lebih terang dari batu liar karena sering diinjak. */
const bahanPijak = () => alam(new THREE.MeshStandardMaterial({ map: texBatu().map, roughness: 0.9, vertexColors: true }), 0.2, true);

export interface IsiLembah { grup: THREE.Group; air: Air; langit: { uAtas: { value: THREE.Color }; uBawah: { value: THREE.Color }; /** 0..1 kering tiap undakan. */ uKering: { value: number[] } }; /** bahan semua rumpun padi. */ padi: THREE.MeshLambertMaterial; pintu: PintuAir }
export async function bangunLembah(rintang: Halangan, lod: Lod, kamera: THREE.PerspectiveCamera, jeda: () => Promise<void>): Promise<IsiLembah> {
  L.TIMUR.aktif = false;
  const grup = new THREE.Group(), rumputGrup = new THREE.Group(), K = kebun(rintang, 7741, (z, x) => L.gelapDepan(x - L.HX, z)), { R, rd } = K, T = RONA, hias: Rgb[] = [T.hijau, T.muda, T.zaitun, T.teduh, T.kuning, T.hijau, T.muda], pohonDi: { x: number; z: number; r: number }[] = [];
  const jauhDari = (x: number, z: number, r: number) => pohonDi.every((p) => Math.hypot(p.x - x, p.z - z) > r + p.r * 0.45), bibirU = (x: number, z: number) => jarakGaris(L.bibirU, x, z), bibirS = (x: number, z: number) => jarakGaris(L.bibirS, x, z);
  const tebing = buatTebing(); grup.add(...tebing.map((t) => t.mesh)); await jeda();
  const landai = (x: number, z: number, m = 0.28) => { const y = L.dasar(x, z); return [[0.22, 0], [-0.22, 0], [0, 0.22], [0, -0.22]].every(([a, b]) => Math.abs(L.dasar(x + a, z + b) - y) < m); };

  /* ---- pohon dataran utara: membuka di sekitar jalan dan taman bunga ---- */
  for (let i = 0, n = 0; i < 700 && n < 17; i++) { const x = R(-21, 21), z = R(-21, -5), k = Math.abs(x - 0.3); if (!L.diUtara(x, z) || bibirU(x, z) < 1.3 || L.taman(x, z) > 0 || k < 2.6 || (k < 6 && z > -14.5)) continue; const h = R(5.4, 7.6), r = h * R(0.29, 0.35); if (!jauhDari(x, z, r * 0.8 + 0.6)) continue; n++; pohonDi.push({ x, z, r }); K.pohon(W(x), z, h, r, i % 9 === 0 ? T.jingga : hias[n % 7], 92); }
  await jeda();
  for (let i = 0, n = 0; i < 500 && n < 19; i++) { const x = R(-30, 34), z = R(-31, -19.5); if (!L.diUtara(x, z) || L.taman(x, z) > 0.1 || Math.abs(x - 0.5) < 1.9) continue; const h = R(7, 10), r = h * R(0.25, 0.31); if (!jauhDari(x, z, r * 0.6 + 0.5)) continue; n++; pohonDi.push({ x, z, r }); if (n % 3 === 0) K.cemara(W(x), z, h * 1.05, hias[n % 7], 62); else K.pohon(W(x), z, h, r, hias[(n + 2) % 7], 74, false); if (n % 9 === 0) await jeda(); }
  for (let i = 0; i < 22; i++) tajuk(K, W(-40 + i * 3.9 + R(-0.8, 0.8)), -35 - (i % 3) * 3 + R(-1, 1), R(9, 13), hias[i % 5]);
  // barat dan timur: rimba menutup cakrawala, tidak pernah berdiri di antara kamera dan jalan
  for (let i = 0; i < 13; i++) tajuk(K, W(-26 - (i % 3) * 4 + R(-1, 1)), -1 + i * 1.7, R(6.5, 9), hias[(i + 1) % 5]); for (let i = 0; i < 9; i++) tajuk(K, W(-27 - (i % 3) * 4), -13 - i * 1.9, R(8, 11), hias[(i + 2) % 5]); for (let i = 0; i < 12; i++) tajuk(K, W(25 + (i % 3) * 4 + R(-1, 1)), -4.5 - i * 2, R(7, 10), hias[(i + 3) % 5]);
  for (const [x, z, h, w] of [[-18.6, 1.2, 5.6, T.muda], [-20.4, 5.6, 6.2, T.hijau], [-19.6, 11.4, 5.4, T.zaitun], [-9.4, -0.4, 4.6, T.kuning], [-15.2, 17.6, 4.8, T.hijau], [-10.4, 16.2, 5.0, T.jingga], [-7.9, 18.6, 3.8, T.muda]] as const) { if (L.tepiAir(x, z) < 1) continue; const r = h * 0.36; pohonDi.push({ x, z, r }); K.pohon(W(x), z, h, r, w, 105); }
  await jeda();

  /* ---- semak: bibir tebing, tepi sungai, dasar lembah, dan bingkai depan yang rendah ---- */
  const semak = ["daun", "runcing", "pink", "daun", "putih", "runcing"] as const;
  for (let i = 0, n = 0; i < 900 && n < 20; i++) { const x = R(-21, 21), z = R(-13.5, 0.5), utara = L.diUtara(x, z), j = utara ? bibirU(x, z) : bibirS(x, z); if (!(utara || L.diSelatan(x, z)) || j > 1.1 || j < 0.3 || Math.abs(x) < 2 || L.sawah(x, z) || L.dekatJalan(x, z) < 0.6 || L.dasar(x, z) < 1) continue; n++; K.semak(W(x), z, R(0.3, 0.6), hias[n % 7], semak[n % 6], false); }
  for (let i = 0, n = 0; i < 900 && n < 19; i++) { const x = R(-19, 21), z = R(-2, 20); if (L.diJembatan(x, z) || L.dasar(x, z) > 0.4 || L.tepiAir(x, z) < 0.7 || L.dekatJalan(x, z) < 0.7 || L.pasir(x, z) > 0.1 || Math.hypot(x - L.SAUNG.x, z - L.SAUNG.z) < 2.6 || !jauhDari(x, z, 0.5) || L.sawah(x, z)) continue; n++; K.semak(W(x), z, R(0.34, 0.7), hias[n % 7], semak[(n * 5) % 6]); }
  for (let i = 0, n = 0; i < 500 && n < 17; i++) { const x = R(-20, 34), z = R(4, 34), d = (x + z) * 0.7071; if (!(z > 20 || x > 17.5) || d < 11 || d > 34 || L.tepiAir(x, z) < 0.6) continue; n++; K.semak(W(L.dekatJalan(x, z) < 1.1 ? x - 3.4 : x), z, R(0.6, 1.1), hias[n % 7], n % 4 === 0 ? "pink" : "daun", false); }
  hiasTebing(K, tebing, hias);
  await jeda();

  /* ---- rumput: padat di rumput dan pematang, menggantung di bibir undakan ---- */
  for (let i = 0, n = 0; i < 30000 && n < hemat(2800, 3500); i++) { const x = R(-26, 28), z = R(-21, 26); if (L.diJembatan(x, z) || L.pasir(x, z) > 0.4 || L.tepiAir(x, z) < 0.3 || L.sawah(x, z) || !landai(x, z)) continue; const r = rd(), jenis = r < 0.8 ? Math.floor(rd() * 4) : r < 0.92 ? 7 : r < 0.95 ? 6 : r < 0.965 ? 11 : 4, pt = 0.5 + 0.5 * Math.sin(x * 0.9 + Math.sin(z * 0.7) * 1.6) * Math.cos(z * 0.8 + x * 0.23), g = R(0.68, 0.95) * (0.78 + pt * 0.4); n++; K.helai(W(x), z, R(0.3, 0.54) * (0.8 + pt * 0.35), jenis, [g * 0.96, g, g * 0.86]); if (i % 3000 === 0) await jeda(); }
  for (let i = 0, n = 0; i < 26000 && n < hemat(1300, 1600); i++) { const x = R(-24, 7), z = R(-1, 17), p = L.petak(x, z); if (!p.k || p.f > 0.25 || !L.diSelatan(x, z) || L.diTurunan(x, z).d < L.LEBAR + 0.25 || bibirS(x, z) < 0.2) continue; n++; const g = R(0.72, 1.0); K.helai(W(x), z, R(0.24, 0.42), n % 23 === 0 ? 6 : Math.floor(rd() * 4), [g, g * 1.02, g * 0.8]); }
  tamanBunga(K); tepiJalan(K);
  for (let i = 0, n = 0; i < 4000 && n < 150; i++) { const x = R(-16, 17), z = R(-10, 21), a = L.tepiAir(x, z); if (L.diJembatan(x, z) || a < -0.45 || a > 0.5 || Math.sin(x * 1.3 + z * 0.7) < -0.1 || L.dasar(x, z) > 0.9 || L.dekatJalan(x, z) < 0.2) continue; n++; const jenis = a < 0 ? 8 : [9, 7, 9, 4][n % 4]; K.helai(W(x), z, jenis === 8 ? R(0.8, 1.2) : R(0.65, 1.0), jenis, [0.86, 0.9, 0.82]); }
  await jeda();

  /* ---- padi: berbaris mengikuti undakannya ---- */
  const padi = new Kartu(), cek = rng(1207), rumpun = (x: number, z: number, y: number, s: number, sel: number, g: number) => { const a = (cek() - 0.5) * 0.7 - ARAH, w = s * 1.0; padi.tambah(new V(W(x), y - 0.03, z), new V(Math.cos(a) * w, 0, Math.sin(a) * w), new V(-DEPAN.x * s * 0.22, s, -DEPAN.z * s * 0.22), new V(-0.15, 0.95, 0.35).normalize(), [g, g, g * 0.94], [sel, 0], 0.7); };
  for (let z = -1.4; z < 17; z += 0.36) { for (let x = -29; x < 8; x += 0.36) { const q = L.sawah(x, z); if (!q || q.tepi < 0.14) continue; if (q.jenis === "semai") { if (Math.round(z / 0.36) % 2 || q.tepi < 0.24) continue; rumpun(x + (cek() - 0.5) * 0.07, z + (cek() - 0.5) * 0.07, q.muka, 0.66 * (0.85 + cek() * 0.3), 0, 1.15 + cek() * 0.2); } else { const g = (0.84 + cek() * 0.24) * (0.94 + 0.08 * Math.sin(x * 1.2 + z)); rumpun(x + (cek() - 0.5) * 0.2, z + (cek() - 0.5) * 0.2, q.muka - 0.06, (q.jenis === "hijau" ? 0.66 : 0.72) * (0.86 + cek() * 0.28), q.jenis === "hijau" ? 1 : 2 + Math.floor(cek() * 2), g); } } }
  /* ---- ilalang di kedua ujung jembatan timur ---- */
  { const liar = new Kartu(), acak = rng(918); for (const q of L.SEMAK) for (let i = 0; i < q.r * q.s * hemat(34, 52); i++) { const x = q.x + (acak() * 2 - 1) * q.r * 1.15, z = q.z + (acak() * 2 - 1) * q.s * 1.15; if (!rintang.bulat.some((b) => !b.hidup && Math.hypot(b.x - W(x), b.z - z) < b.r + 0.1)) ilalang(liar, acak, x, z, L); } liar.warnai([0.74, 0.84, 0.76]); rumputGrup.add(liar.jala(kartuMaterial(texIlalang(), 4, 1, true), true, true, lod)); }
  const bahanPadi = kartuMaterial(texPadi(), 4, 1, true); rumputGrup.add(padi.jala(bahanPadi, true, true, lod)); await jeda();

  /* ---- batu: dasar jurang, tepi sungai, kaki tebing ---- */
  const letak: [number, number, number][] = [[-1.45, -11.5, 0.42], [1.5, -11.6, 0.36], [-1.5, -1.95, 0.4], [1.55, -1.9, 0.44], [1.95, -1.3, 0.24], [-6.2, -4.4, 0.8], [9.4, 1.6, 0.8], [9.0, 5.2, 0.6]], o = new THREE.Object3D(), mB = bahanBatu();
  // bongkah runtuhan menumpuk di kaki tebing
  for (const t of tebing) for (let i = 4; i < t.bibir.length; i += Math.round(R(4, 9))) { const b = t.bibir[i], q = b.h > 1.6 ? R(1.7, 2.7) : R(0.7, 1.4), x = b.x + b.nx * q, z = b.z + b.nz * q; if (L.tepiAir(x, z) < -0.7 || L.dekatJalan(x, z) < 0.4 || L.dasar(x, z) > 0.8) continue; letak.push([x, z, R(0.3, 0.45) + rd() ** 2 * 0.65]); }
  for (let i = 0, n = 0; i < 2600 && n < 104; i++) { const x = R(-20, 17), z = R(-10, 21), a = L.tepiAir(x, z); if (a < -0.55 || a > 0.5 || L.dekatJalan(x, z) < 0.2 || L.dasar(x, z) > 0.8) continue; n++; letak.push([x, z, 0.14 + rd() ** 2 * 0.58]); }
  for (let i = 0, n = 0; i < 900 && n < 46; i++) { const x = R(-20, 20), z = R(-19, 19); if (L.tepiAir(x, z) < 0.5 || L.dekatJalan(x, z) < 0.12 || L.sawah(x, z) || !landai(x, z, 0.5) || L.pasir(x, z) > 0.3) continue; n++; letak.push([x, z, 0.08 + rd() ** 3 * 0.34]); }
  ([[11, 0.72], [12, 0.58], [13, 0.86], [14, 0.66]] as const).forEach(([seed, gepeng], k) => grup.add(lod.sebar([3, 1, 0].map((q) => bongkah(seed, gepeng, q)), mB, letak.filter((_, i) => i % 4 === k).map(([a, b, s]) => { o.position.set(W(a), L.dasar(a, b) + s * 0.14, b); o.rotation.set(R(-0.16, 0.16), rd() * 6.3, R(-0.16, 0.16)); o.scale.set(s * R(1.35, 1.7), s * R(1.2, 1.5), s * R(1.25, 1.5)); if ((L.diTimur(a, b) < 0.75 + s && a > 11.8) || (a > 5.6 && a < 13 && Math.abs(b - L.TITIAN.z) < 0.75 + s * 0.8 && L.dasar(a, b) + s > -0.1)) o.scale.setScalar(1e-3); o.updateMatrix(); const c = R(0.95, 1.3); return { m: o.matrix.clone(), c: new THREE.Color(c, c, c * R(0.94, 1.02)) }; }))));

  /* ---- tiang jembatan, undakan kayu, pagar, dan saung ---- */
  const kayu = Bak.dari(texKayu()), kali = Bak.dari(texKali()), jerami = Bak.dari(texJerami()), J = L.JEMBATAN, tali = new THREE.MeshLambertMaterial({ color: "#c4a878" });
  const batang = (a: V3, b: V3, r: number, m: THREE.Material, bayang = true) => { const p = new V(...a), q = new V(...b), d = q.clone().sub(p), t = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, d.length(), 6), m); t.position.copy(p).lerp(q, 0.5); t.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize()); t.castShadow = bayang; grup.add(t); };
  const gelondong = (a: V3, b: V3, r0: number, r1: number, tint: number) => { const p = new V(...a), q = new V(...b), d = q.clone().sub(p), h = d.length(); kayu.bentuk(new THREE.CylinderGeometry(r1, r0, h, 9, 1), new THREE.Matrix4().compose(p.lerp(q, 0.5), new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.normalize()), new V(1, 1, 1)), tint, [1, h / 2]); };
  // gerbang jembatan: dua gelondong yang condong keluar, palang di atasnya, lilitan tali, dan sulur berbunga
  for (const [z, y, s] of [[J.z0 - 0.02, L.UTARA, -1], [J.z1 + 0.02, L.SELATAN, 1]] as const) {
    gelondong([W(-1.12), y + 0.0, z + s * 0.1], [W(1.12), y - 0.02, z + s * 0.1], 0.13, 0.12, 0.95); gelondong([W(-1.42), y + 2.16, z], [W(1.42), y + 2.1, z], 0.085, 0.075, 1.12);
    for (const k of [-1, 1]) {
      const x = W(k * 1.02), atas: V3 = [W(k * 1.1), y + 2.34, z]; gelondong([x, y - 0.5, z], atas, 0.15, 0.115, 1.05); rintang.tambahBulat(x, z, 0.15);
      for (const [h, n] of [[1.36, 5], [2.02, 4]] as const) for (let i = 0; i < n; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.024, 5, 12).rotateX(Math.PI / 2), tali); t.position.set(W(k * (1.02 + 0.035 * h)), y + h + i * 0.043, z); t.rotation.z = (i % 2 - 0.5) * 0.12; grup.add(t); }
      // tali jangkar ke patok, sedikit kendur
      const xe = W(k * 1.55), ze = z + s * 1.75, ye = L.dasar(k * 1.55, ze), titik = [0, 0.25, 0.5, 0.75, 1].map((t): V3 => [W(k * 1.08) + (xe - W(k * 1.08)) * t, y + 1.5 + (ye + 0.16 - y - 1.5) * t - 0.16 * 4 * t * (1 - t) * 0.6, z + (ze - z) * t]); for (let i = 1; i < 5; i++) batang(titik[i - 1], titik[i], 0.027, tali); gelondong([xe, ye - 0.15, ze + s * 0.06], [xe + k * 0.03, ye + 0.3, ze - s * 0.03], 0.06, 0.05, 0.9);
      // sulur memanjat tiang dan merambat di palang
      const w = k * s > 0 ? T.hijau : T.muda; for (let i = 0; i < 34; i++) { const h = (i / 34) * (k * s > 0 ? 2.3 : 1.2), a = h * 5.2 + k; K.kartu(new V(W(k * (1.02 + 0.035 * h)) + Math.cos(a) * 0.17, y + h, z + Math.sin(a) * 0.17), R(0.2, 0.34), new V(Math.cos(a), 0.5, Math.sin(a)).normalize(), [w[0] * R(0.85, 1.1), w[1] * R(0.85, 1.1), w[2]], i % 6 === 5 ? [s > 0 ? 3 : 2, 0] : K.lebar(), 0.25); }
      for (let i = 0; i < 9; i++) K.helai(x + R(-0.34, 0.34), z + s * R(-0.05, 0.4), R(0.3, 0.46), i % 4 === 0 ? 6 : i % 3, [0.9, 0.95, 0.8]);
    }
    for (let i = 0; i < 40; i++) { const t = R(-1.35, 1.35), g = R(0.8, 1.12); K.kartu(new V(W(t), y + 2.13 - (i % 3 === 0 ? R(0, 0.34) : 0) + R(-0.05, 0.1), z + R(-0.1, 0.12)), R(0.2, 0.36), new V(0, 0.8, 0.5).normalize(), [T.muda[0] * g, T.muda[1] * g, T.muda[2] * g], i % 5 === 4 ? [s > 0 ? 3 : 2, 0] : K.lebar(), 0.4); }
  }
  // batu pijak: lempeng tak beraturan yang tertanam rata di jalan tanah, jaraknya selangkah dan selang-seling kiri-kanan
  { const pijak: { m: THREE.Matrix4; c: THREE.Color }[][] = [[], []], naik = new V(0, 1, 0), n = new V(), q0 = new THREE.Quaternion(); let sisa = 0.5, ke = 0;
    for (let i = 1; i < L.TURUN.length; i++) { const [a, b] = L.TURUN[i - 1], [c, d] = L.TURUN[i], P = Math.hypot(c - a, d - b), ux = (c - a) / P, uz = (d - b) / P; let q = sisa;
      for (; q < P; q += R(0.5, 0.68)) { ke++; for (const [g, u] of [[(ke % 2 ? 1 : -1) * R(0.14, 0.34), R(0.5, 0.68)], [(ke % 2 ? -1 : 1) * R(0.5, 0.7), ke % 3 ? 0 : R(0.22, 0.34)]] as const) { if (!u) continue; const x = a + ux * q - uz * g, z = b + uz * q + ux * g, e = 0.2, y = L.dasar(x, z); n.set(L.dasar(x - e, z) - L.dasar(x + e, z), 2 * e, L.dasar(x, z - e) - L.dasar(x, z + e)).normalize(); o.position.set(W(x), y - u * 0.05, z); o.quaternion.setFromUnitVectors(naik, n).multiply(q0.setFromAxisAngle(naik, rd() * 6.3)); o.scale.set(u * R(1.1, 1.45), u * 0.3, u * R(0.9, 1.1)); o.updateMatrix(); const w = R(1.3, 1.65); pijak[ke % 2].push({ m: o.matrix.clone(), c: new THREE.Color(w, w * 0.91, w * 0.76) }); } }
      sisa = q - P; }
    o.rotation.set(0, 0, 0); const mP = bahanPijak(); pijak.forEach((p, k) => grup.add(lod.sebar([2, 1, 0].map((r) => bongkah(21 + k * 3, 0.55, r)), mP, p))); }
  // pagar bambu di tikungan yang menghadap lereng
  const bambu = new THREE.MeshLambertMaterial({ color: "#c2a552" }), pagar = (P: [number, number][]) => { const q: V3[] = P.map(([x, z]) => [W(x), L.dasar(x, z), z]); q.forEach((a, i) => { batang([a[0], a[1] - 0.1, a[2]], [a[0], a[1] + 0.72, a[2]], 0.045, bambu); if (i) for (const h of [0.34, 0.6]) batang([q[i - 1][0], q[i - 1][1] + h, q[i - 1][2]], [a[0], a[1] + h, a[2]], 0.03, bambu); }); };
  pagar([[-9.6, 4.5], [-10.15, 5.3], [-10.2, 6.2], [-9.8, 7.1], [-9.0, 8.1]]);
  // papan nama di tepi jalan yang turun ke Desa Bambu
  rambu(W(-1.35), 17.3, true, kayu, grup); rintang.tambahBulat(W(-1.35), 17.3, 0.12);
  rambu(W(-1.75), -14.3, true, kayu, grup); rintang.tambahBulat(W(-1.75), -14.3, 0.12);
  { // saung: panggung kayu beratap jerami, tempat petani berteduh
    const { x, z } = L.SAUNG, y = L.dasar(x, z), X = W(x); kayu.balok([X, y + 0.46, z], [2.5, 0.1, 1.9], 1.1); for (const a of [-1, 1]) { for (const b of [-1, 1]) { kayu.balok([X + a * 1.12, y + 1.05, z + b * 0.82], [0.13, 2.3, 0.13], 0.95); kali.balok([X + a * 1.12, y + 0.02, z + b * 0.82], [0.32, 0.24, 0.32], 1); } kayu.balok([X + a * 1.12, y + 2.18, z], [0.12, 0.12, 2.1], 0.9); kayu.balok([X, y + 2.18, z + a * 0.82], [2.6, 0.12, 0.12], 0.9); }
    kayu.balok([X, y + 0.8, z - 0.84], [2.2, 0.09, 0.07], 1.1).balok([X, y + 1.02, z - 0.84], [2.2, 0.09, 0.07], 1.1).balok([X - 1.13, y + 0.92, z], [0.07, 0.09, 1.6], 1.1).balok([X + 0.3, y + 0.2, z + 1.12], [0.9, 0.12, 0.34], 1);
    for (const [r, h, d] of [[1.98, 1.16, 2.12], [1.52, 0.94, 2.42]] as const) { const g = new THREE.CylinderGeometry(0.18, r, h, 4, 3, true).toNonIndexed().rotateY(Math.PI / 4).scale(1.02, 1, 0.84); g.computeVertexNormals(); const uv = g.attributes.uv, P = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, (P.getY(i) * 32 * 1.5) / 64); jerami.bentuk(g, new THREE.Matrix4().makeTranslation(X, y + d + h / 2 - 0.12, z), 1.12); }
    jerami.balok([X, y + 3.28, z], [0.62, 0.2, 0.34], 1.1); rintang.tambahKotak(X, z, 2.6, 2.0);
    // tampah berisi padi dan kendi
    const tampah = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.27, 0.09, 12), new THREE.MeshLambertMaterial({ color: "#d9b46a" })), isi = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 5).scale(1, 0.36, 1), new THREE.MeshLambertMaterial({ color: "#f2cf62", flatShading: true })), kendi = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.11, 0], [0.17, 0.12], [0.13, 0.24], [0.05, 0.3], [0.07, 0.38], [0, 0.38]].map(([a, c]) => new THREE.Vector2(a, c)), 10), new THREE.MeshLambertMaterial({ color: "#b0623c" })); tampah.position.set(X - 0.35, y + 0.56, z + 0.15); isi.position.set(X - 0.35, y + 0.61, z + 0.15); kendi.position.set(X + 0.55, y + 0.51, z - 0.35); for (const m of [tampah, isi, kendi]) { m.castShadow = true; grup.add(m); }
  }
  // orang-orangan sawah menjaga petak yang menguning
  { let di: [number, number] | undefined; for (let z = 5; z < 12 && !di; z += 0.4) for (let x = -5; x > -15; x -= 0.4) { const q = L.sawah(x, z); if (q?.jenis === "kuning" && q.tepi > 0.6) { di = [x, z]; break; } }
    if (di) { const [x, z] = di, y = L.dasar(x, z), X = W(x), g = new THREE.Group(), lam = (c: string) => new THREE.MeshLambertMaterial({ color: c, flatShading: true }), tambah = (q: THREE.BufferGeometry, c: string, p: V3, rz = 0) => { const m = new THREE.Mesh(q, lam(c)); m.position.set(...p); m.rotation.z = rz; m.castShadow = true; g.add(m); }; tambah(new THREE.CylinderGeometry(0.035, 0.04, 1.7, 5), "#8a6238", [0, 0.75, 0]); tambah(new THREE.CylinderGeometry(0.03, 0.03, 1.15, 5), "#8a6238", [0, 1.12, 0], Math.PI / 2); tambah(new THREE.BoxGeometry(0.42, 0.5, 0.2), "#b8483a", [0, 1.02, 0]); for (const s of [-1, 1]) tambah(new THREE.BoxGeometry(0.34, 0.17, 0.17), "#c25a44", [s * 0.36, 1.13, 0]); tambah(new THREE.SphereGeometry(0.16, 8, 6), "#e8cf98", [0, 1.44, 0]); tambah(new THREE.ConeGeometry(0.36, 0.24, 10), "#d9b25c", [0, 1.63, 0]); g.position.set(X, y, z); g.rotation.y = ARAH * 0.7; grup.add(g); } }
  const pintu = new PintuAir(kayu, bahan(texKayu()));
  grup.add(kayu.jala(tembus(alam(bahan(texKayu()), 0.24))), kali.jala(alam(bahan(texKali()), 0.5)), jerami.jala(tembus(bahan(texJerami(), { side: THREE.DoubleSide })))); await jeda();

  // jalan timur dibuka sesudah semuanya tertanam: yang tumbuh di atasnya disingkirkan
  const timur = (X: number, z: number, r: number) => L.diTimur(X - L.HX, z) < r && X - L.HX > 11.4; K.daun.buang((x, y, z) => y < 2.2 && timur(x, z, 1.35)); K.rumput.buang((x, _, z) => timur(x, z, 0.72) || (x > W(5.6) && x < W(13) && Math.abs(z - L.TITIAN.z) < 1.0)); rintang.bulat = rintang.bulat.filter((b) => b.hidup || !timur(b.x, b.z, 1.2 + b.r)); L.TIMUR.aktif = true;
  K.selesai(grup, rumputGrup, lod); rumputGrup.traverse((q) => q.layers.set(1)); await jeda();
  satukan(grup, [tali, bambu]); const batang_ = grup.children.find((o): o is THREE.Mesh => !!(o as THREE.Mesh).geometry?.attributes.aAkar && !(o as THREE.Mesh).geometry.attributes.iPos); if (batang_) { grup.remove(batang_); grup.add(tanpaPantul(petakkan(batang_, 20), (b) => b.max.z < -11)); }
  const cat = await catHutan(rintang, pohonDi, jeda, LAHAN), lantai = new THREE.Mesh(await medan(jeda), bahanMedan(cat.map, cat.normal)); lantai.receiveShadow = lantai.castShadow = true; // dataran utara rata dan jauh di atas sungai: tidak membayangi apa pun dan tidak pernah terpantul; begitu juga sawah di balik punggung bukit
  const petak = petakkan(lantai, 20); for (const o of petak.children as THREE.Mesh[]) { o.geometry.computeBoundingBox(); if (o.geometry.boundingBox!.max.z < -19) o.castShadow = false; } grup.add(tanpaPantul(petak, (b) => b.max.z < -19 || (b.max.x < W(-19) && b.min.z > -1)), rumputGrup);
  const air = buatAir(kamera, { nama: "AirLembah", lx: W(-24), lz: -14, lw: 48, lh: 40, dasar: (x, z) => L.dasarAir(x - L.HX, z), darat: () => false, juram: [W(60), -90], arus: "vec2(0.34, 0.26)", terjun: false, bidang: [84, 66, W(0), 14] }); grup.add(air.grup);
  const s = airSawah(air.uSurya, air.uGel); s.m.layers.set(1); grup.add(s.m);
  grup.add(pintu.grup); return { grup, air, langit: s.u, padi: bahanPadi.m, pintu };
}

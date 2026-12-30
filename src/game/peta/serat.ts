/** SERAT: tekstur dagangan pasar. Delapan jenis permukaan dalam satu tekstur berlapis; tiap segitiga memilih lapisannya sendiri, jadi seluruh dagangan tetap satu bahan dan satu perintah gambar.
 *  Satu titik menyimpan semuanya: R = terang gelap, GB = lekuk permukaan, A = kilap. Warnanya tetap dari benda. */
import * as THREE from "three";
import { fbm, h2, mod } from "../textures";

export const SERAT = { kain: 0, anyam: 1, gerabah: 2, buah: 3, daun: 4, ikan: 5, jerami: 6, arang: 7 } as const;
/** lebar satu petak tekstur di dunia: 32 piksel per setengah satuan, dua kali lebih halus daripada tembok. */
export const PETAK = 0.5;
const N = 32, KUAT = 1.5;
type Titik = [terang: number, tinggi: number, kilap: number];
const RUPA: ((x: number, y: number) => Titik)[] = [
  // kain: tenunan silang, garis lurik, dan sebaris ceplok di antara dua pelipit
  (x, y) => { const atas = (x + y) & 1, lurik = x % 16 === 3 || x % 16 === 4 ? 0.8 : x % 16 === 11 ? 0.88 : 1, d = Math.abs((x % 8) - 3.5) + Math.abs(y - 25), motif = y === 20 || y === 30 ? 0.78 : y > 20 && y < 30 ? (d < 1.6 ? 0.8 : d < 3.2 ? 1.24 : 0.96) : lurik; return [(0.93 + atas * 0.11 + (h2(x >> 2, y, 5) - 0.5) * 0.08) * motif, atas * 0.5, 0.05]; },
  // anyaman: bilah tegak dan datar saling tindih
  (x, y) => { const datar = ((x >> 2) + (y >> 2)) & 1, q = (datar ? y : x) & 3, e = (datar ? x : y) & 3, id = h2(datar ? y >> 2 : 40 + (x >> 2), datar ? 1 : 2, 9); return [[0.62, 1.12, 1.22, 0.9][q] * (e === 0 || e === 3 ? 0.84 : 1) * (0.9 + id * 0.2) + (h2(x, y, 3) - 0.5) * 0.08, [0, 0.9, 1, 0.5][q] - (e === 0 || e === 3 ? 0.25 : 0), 0.22]; },
  // gerabah: alur putaran tangan, sebaris gurat miring, dan bintik pasir
  (x, y) => { const alur = Math.sin((y / N) * Math.PI * 12 + fbm(x / 8, y / 8, 4, 3) * 2.2), b = h2(x, y, 21), g = Math.abs(((x + (y > 21 ? 24 - y : y - 18)) % 6) - 2) < 0.6 && y > 17 && y < 25; return [(1 + alur * 0.07 + (fbm(x / 6, y / 6, 5, 12) - 0.5) * 0.42) * (y === 16 || y === 26 ? 0.7 : g ? 0.74 : 1) * (b > 0.965 ? 1.24 : b < 0.035 ? 0.76 : 1), 0.5 + alur * 0.18 - (y === 16 || y === 26 || g ? 0.5 : 0), 0.34]; },
  // kulit buah: rona belang halus dan pori
  (x, y) => { const p = h2(x, y, 31); return [0.94 + (fbm(x / 9, y / 9, 3, 6) - 0.5) * 0.5 + (p > 0.9 ? -0.12 : p < 0.05 ? 0.12 : 0), p > 0.9 ? 0.2 : 0.6, 0.85]; },
  // daun: tulang tengah dan cabangnya
  (x, y) => { const d = Math.abs(x - 15.5), c = mod(y + d * 0.8, 6); return [d < 1 ? 1.3 : c < 1 ? 1.16 : 0.92 + (fbm(x / 5, y / 5, 6, 8) - 0.5) * 0.3, d < 1 || c < 1 ? 0.2 : 0.7, 0.28]; },
  // sisik ikan: lengkung bertumpuk
  (x, y) => { const r = y >> 2, u = mod(x + (r & 1) * 3, 6) - 2.5, q = Math.hypot(u / 3, (y & 3) / 4); return [q > 0.92 ? 0.68 : 0.9 + (1 - q) * 0.42, 1 - q, 0.95]; },
  // jerami: helai memanjang dengan jahitan melintang
  (x, y) => { const h = y >> 1, s = h2(h, 0, 14), putus = h2((x + h * 5) >> 3, h, 15); return [(y & 1 ? 0.78 : 1.1) * (0.84 + s * 0.3 + (putus - 0.5) * 0.2) * (x % 16 < 1 ? 0.66 : 1), (y & 1 ? 0 : 0.8) - (x % 16 < 1 ? 0.4 : 0), 0.12]; },
  // arang dan abu
  (x, y) => { const f = fbm(x / 4, y / 4, 8, 17); return [0.6 + f * 0.8, f * 2, 0]; },
];
/** semua lapisan jadi satu tekstur; normalnya dihitung dari tinggi tiap titik. */
function texSerat() {
  const d = new Uint8Array(N * N * 4 * RUPA.length), b = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  RUPA.forEach((f, k) => { const T = Array.from({ length: N * N }, (_, i) => f(i % N, (i / N) | 0)), h = (x: number, y: number) => T[mod(y, N) * N + mod(x, N)][1];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const t = T[y * N + x], dx = (h(x - 1, y) - h(x + 1, y)) * 0.8, dy = (h(x, y - 1) - h(x, y + 1)) * 0.8, l = Math.hypot(dx, dy, 1); d.set([b(t[0] / KUAT), b(0.5 + (dx / l) * 0.5), b(0.5 + (dy / l) * 0.5), b(t[2])], (k * N * N + y * N + x) * 4); } });
  const t = new THREE.DataArrayTexture(d, N, N, RUPA.length); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
/** ulangan UV supaya besar pikselnya sama di semua benda, dihitung dari ukuran benda yang sebenarnya. Putaran penuh dibulatkan supaya sambungannya tidak terlihat. */
export function skalaSerat(p: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, uv: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): [number, number] {
  let L = 0, su = 0, sv = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i + 2 < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); const u1 = uv.getX(i + 1) - uv.getX(i), v1 = uv.getY(i + 1) - uv.getY(i), u2 = uv.getX(i + 2) - uv.getX(i), v2 = uv.getY(i + 2) - uv.getY(i), D = u1 * v2 - u2 * v1, l = Math.abs(D); if (l < 1e-7) continue;
    su += Math.hypot(b.x * v2 - c.x * v1, b.y * v2 - c.y * v1, b.z * v2 - c.z * v1); sv += Math.hypot(c.x * u1 - b.x * u2, c.y * u1 - b.y * u2, c.z * u1 - b.z * u2); L += l;
  }
  if (!L) return [1, 1]; const f = (s: number) => { const t = s / L / PETAK; return t > 1 ? Math.round(t) : t; }; return [f(su), f(sv)];
}
/** bahan dagangan: butuh atribut `aSerat` (nomor lapisan) selain uv dan warna. */
export function bahanSerat() {
  const uSerat = { value: texSerat() }, m = new THREE.MeshStandardMaterial({ roughness: 0.9, vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uSerat = uSerat;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aSerat; varying vec3 vSerat;").replace("#include <begin_vertex>", "#include <begin_vertex>\n vSerat = vec3(uv, aSerat);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform mediump sampler2DArray uSerat; varying vec3 vSerat; vec4 sr_;")
      // sisi yang gelap condong dingin, yang terang condong hangat, supaya tidak seperti dikalikan abu-abu
      .replace("#include <color_fragment>", `#include <color_fragment>\n sr_ = texture(uSerat, vec3(vSerat.xy, floor(vSerat.z + 0.5))); { float k_ = sr_.r * ${KUAT.toFixed(1)}; diffuseColor.rgb *= k_ * mix(vec3(0.90, 0.97, 1.10), vec3(1.05, 1.01, 0.93), smoothstep(0.6, 1.2, k_)); }`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(0.94, 0.34, sr_.a);")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { vec3 a_ = dFdx(-vViewPosition), b_ = dFdy(-vViewPosition); vec2 s_ = dFdx(vSerat.xy), t_ = dFdy(vSerat.xy); vec3 p_ = cross(b_, normal), q_ = cross(normal, a_), T_ = p_ * s_.x + q_ * t_.x, B_ = p_ * s_.y + q_ * t_.y; float l_ = max(dot(T_, T_), dot(B_, B_)); vec2 n_ = (sr_.gb - 0.5) * 2.0; if (l_ > 1e-12) normal = normalize(normal + (T_ * n_.x + B_ * n_.y) * inversesqrt(l_) * 0.85); }`);
  };
  m.customProgramCacheKey = () => "serat"; return m;
}

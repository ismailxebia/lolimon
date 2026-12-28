/**
 * LAYAR KACA, GAYA PIKSEL. Gambar terakhir map dicetak di selembar kaca, lalu kacanya dihantam.
 *  retak  : jaring retakan merambat dari titik hantam (jari-jari kaca lurus ke luar + cincin), tiap keping miring sedikit sehingga gambarnya patah.
 *  ledak  : keping lancip beterbangan, sebagian ke arah kamera, sebagian jatuh ke dalam arena.
 * Dua lintasan supaya sebahasa dengan tokohnya:
 *  1. keping digambar ke kisi kecil (satu sel = satu piksel tokoh); yang disimpan bukan warna, melainkan letak gambarnya, tingkat cahaya, dan nomor keping.
 *  2. kisi itu diwarnai di layar penuh: gambar map tetap tajam, tetapi bentuk, tingkat cahaya, kilap, garis tepi, dan bayangannya bertangga.
 * Geraknya dihitung di shader dari satu angka waktu (`t`), jadi bisa diperlambat sesuka hati dan selalu sama di semua laju gambar.
 * Satuan: tinggi layar = 1, titik nol di tengah layar, kaca di z = 0, kamera di z = JAUH.
 */
import * as THREE from "three";
import { Pass } from "postprocessing";

type T2 = [number, number];
const JAUH = 1.15, LEBIH = 0.07, TEBAL = 0.006, BARIS = 270, acak = (a: number, b: number) => a + Math.random() * (b - a);
const luas = (p: T2[]) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const tengah = (p: T2[]): T2 => { const L = luas(p); let x = 0, y = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], c = a[0] * b[1] - b[0] * a[1]; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; } return [x / (6 * L), y / (6 * L)]; };
/** potong poligon cembung dengan satu garis batas. */
const iris = (p: T2[], s: 0 | 1, b: number, arah: number) => { const o: T2[] = []; for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length], da = (a[s] - b) * arah, dc = (c[s] - b) * arah; if (da <= 0) o.push(a); if (da < 0 !== dc < 0 && da !== dc) { const k = da / (da - dc); o.push([a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k]); } } return o; };

/** jaring retakan: jari-jari + cincin di sekitar titik hantam, lalu keping besarnya dibelah acak. */
function retakkan(asp: number, T: T2): T2[][] {
  const n = 16, R = [0, 0.026, 0.065, 0.13, 0.25, 0.46, 0.86, 2.6], putar = acak(0, 6.28), sudut = Array.from({ length: n }, (_, i) => putar + ((i + acak(-0.34, 0.34)) / n) * Math.PI * 2);
  const simpul = R.map((r, j) => sudut.map((a): T2 => { const s = a + acak(-0.11, 0.11) / (1 + j * 0.35), q = r * acak(0.82, 1.2); return [T[0] + Math.cos(s) * q, T[1] + Math.sin(s) * q]; })), hasil: T2[][] = [], X = asp / 2 + LEBIH, Y = 0.5 + LEBIH;
  const belah = (p: T2[], d: number) => {
    const L = Math.abs(luas(p)); if (L < 2e-6) return; const c = tengah(p), jauh = Math.hypot(c[0] - T[0], c[1] - T[1]);
    if (d < 5 && L > (0.0011 + 0.042 * jauh ** 1.3) * acak(0.35, 2.4)) {
      let e = 0, pj = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (q > pj) { pj = q; e = i; } }
      // lebih sering dibelah memanjang (dari sisi pendek ke sisi pendek): hasilnya keping lancip panjang seperti kaca sungguhan
      const m = p.length; if (m > 3 && Math.random() < 0.62) e = (e + 1) % m; const lancip = Math.random() < 0.45, f = (e + Math.floor(m / 2)) % m, titik = (i: number, k: number): T2 => { const a = p[i], b = p[(i + 1) % m]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }, u = titik(e, acak(0.28, 0.72)), w = titik(f, lancip ? (Math.random() < 0.5 ? 0.03 : 0.97) : acak(0.2, 0.8)), A: T2[] = [u], B: T2[] = [w];
      for (let i = (e + 1) % m; ; i = (i + 1) % m) { A.push(p[i]); if (i === f) break; } A.push(w); for (let i = (f + 1) % m; ; i = (i + 1) % m) { B.push(p[i]); if (i === e) break; } B.push(u); belah(A, d + 1); belah(B, d + 1); return;
    }
    hasil.push(luas(p) < 0 ? p.slice().reverse() : p);
  };
  for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n; let p: T2[] = j ? [simpul[j][i], simpul[j + 1][i], simpul[j + 1][k], simpul[j][k]] : [T, simpul[1][i], simpul[1][k]]; for (const [s, b, a] of [[0, X, 1], [0, -X, -1], [1, Y, 1], [1, -Y, -1]] as const) p = p.length > 2 ? iris(p, s, b, a) : p; if (p.length > 2) belah(p, 0); }
  return hasil;
}

const vert = /* glsl */ `
attribute vec4 aC, aV, aW; attribute vec2 aE; uniform float uT, uRetak, uTegang, uDenyut; uniform vec2 uTitik; varying vec3 vN, vP; varying vec2 vU; varying vec4 vI; varying float vMuka;
vec3 putar(vec3 p, vec3 a, float s){ float c = cos(s), n = sin(s); return p * c + cross(a, p) * n + a * dot(a, p) * (1.0 - c); }
void main(){
  float serbuk = aE.y, r = smoothstep(0.0, 0.09, uRetak - aC.w), t = max(0.0, uT - aV.w), lepas = smoothstep(0.0, 0.05, t); vec3 p = position, n = normal; vec2 luar = normalize(aC.xy - uTitik + 1e-4);
  p.z *= r; vU = aC.xy + position.xy; vMuka = step(0.9, abs(normal.z));
  // retak tapi belum lepas: tiap keping miring sedikit dan bergetar makin kencang
  float gemetar = sin(uDenyut * (70.0 + aC.z * 50.0) + aC.z * 40.0) * uTegang, sudut = (0.02 + 0.05 * fract(aC.z * 7.31)) * r * (1.0 + gemetar * 0.55 + uTegang * 0.9) + aW.w * (1.0 - exp(-t * 0.55)) / 0.55;
  p = putar(p, aW.xyz, sudut); n = putar(n, aW.xyz, sudut);
  vec3 c = vec3(aC.xy, 0.0); c.xy += luar * r * (0.0016 + 0.003 * uTegang) * (1.0 - lepas); c.z += r * (fract(aC.z * 3.7) - 0.35) * 0.014 * (1.0 + uTegang);
  c += aV.xyz * (1.0 - exp(-t * 0.8)) / 0.8; c.y -= 0.62 * t * t;
  p *= mix(1.0, lepas, serbuk); vP = c + p; vN = n; vI = vec4(aE, aC.z, t); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`;
/** lintasan 1: isi sel = (letak gambar x, y, tingkat cahaya 0..4 [+8 kalau kena garis kilap], nomor keping * 4 + jenis). */
const frag = /* glsl */ `
precision highp float; uniform vec2 uTitik; uniform float uRetak, uHabis, uJauh; varying vec3 vN, vP; varying vec2 vU; varying vec4 vI; varying float vMuka;
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.0), f.x), f.y); }
float b2(vec2 a){ a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer(vec2 a){ return b2(a * 0.5) * 0.25 + b2(a); }
void main(){
  vec2 dT = vU - uTitik; float d = length(dT), a = atan(dT.y, dT.x), t = vI.w, by = bayer(gl_FragCoord.xy); if (by < uHabis) discard;
  bool retak = uRetak - d + (n2(vec2(a * 9.0, 3.0)) - 0.5) * 0.16 * min(1.0, d * 6.0) > 0.0 || t > 0.0; if (!retak) { gl_FragColor = vec4(vU, 2.0, 1.0); return; }
  vec3 V = normalize(vec3(0.0, 0.0, uJauh) - vP), N = normalize(vN), L = normalize(vec3(-0.5, 0.68, 0.54)); if (dot(N, V) < 0.0) N = -N;
  float l = 2.0 + (dot(N, L) - L.z) * 3.1, k = clamp(floor(l + (by - 0.375) * 0.5 + 0.5), 0.0, 3.0); if (dot(N, normalize(L + V)) > 0.978) k = 4.0;
  // garis kilap miring khas gambar kaca: satu tebal, satu tipis; bergeser saat kepingnya berputar
  float g = fract(dot(vU, vec2(0.8, 0.6)) * 2.6 + vI.z * 3.0 + N.x * 1.2), kilap = step(0.42, fract(vI.z * 5.7)) * (step(g, 0.1) + step(0.15, g) * step(g, 0.185));
  // titik hantam remuk: sel putih yang makin jarang ke luar
  if (d + (n2(vU * 34.0) - 0.5) * 0.09 < 0.085 * (1.0 - by)) k = 4.0;
  float jenis = vI.y > 0.5 ? 3.0 : vMuka > 0.5 ? 1.0 : 2.0; gl_FragColor = vec4(vU - N.xy * 0.03, k + 8.0 * step(0.5, kilap), vI.x * 4.0 + jenis);
}`;
/** lintasan 2: warnai sel di layar penuh. */
const warnai = /* glsl */ `
precision highp float; precision highp int; uniform highp sampler2D uData; uniform sampler2D uLama, uBelakang; uniform vec2 uKisi; uniform vec2 uTitik; uniform float uSel, uAsp, uGelap, uT; uniform vec3 uTerang, uToska, uGaris; varying vec2 v;
vec4 sel(ivec2 s){ return texelFetch(uData, clamp(s, ivec2(0), ivec2(uKisi) - 1), 0); }
vec2 uvL(vec2 p){ vec2 u = p / vec2(uAsp, 1.0) + 0.5; return 1.0 - abs(1.0 - abs(u)); }
float nomor(vec4 d){ return floor(d.a / 4.0); }
vec2 turun(ivec2 s, ivec2 e, vec4 d){ vec4 a = sel(s + e), b = sel(s - e); return abs(a.a - d.a) < 0.5 ? a.xy - d.xy : abs(b.a - d.a) < 0.5 ? d.xy - b.xy : vec2(0.0); }
void main(){
  vec2 g = gl_FragCoord.xy / uSel, f = fract(g) - 0.5; ivec2 s = ivec2(g); vec4 D = sel(s); vec3 c;
  if (D.a < 0.5) {
    c = texture2D(uBelakang, v).rgb * (1.0 - uGelap); vec4 b = sel(s + ivec2(-3, 4)); if (uT > 0.0 && b.a > 0.5 && mod(b.a, 4.0) < 2.5) c *= 0.6; gl_FragColor = vec4(c, 1.0); return;
  }
  float jenis = mod(D.a, 4.0), id = nomor(D), k = mod(D.b, 8.0), acak = fract(id * 0.61803);
  vec3 gb = texture2D(uLama, uvL(D.xy + turun(s, ivec2(1, 0), D) * f.x + turun(s, ivec2(0, 1), D) * f.y)).rgb;
  if (id < 0.5) { gl_FragColor = vec4(gb, 1.0); return; }
  if (jenis > 2.5) { gl_FragColor = vec4(k > 2.5 ? uTerang * 1.15 : k > 1.5 ? mix(uToska, uTerang, 0.45) : uToska * 0.7, 1.0); return; }
  c = k < 0.5 ? gb * 0.4 + uToska * 0.03 : k < 1.5 ? gb * 0.68 + uToska * 0.03 : k < 2.5 ? gb : k < 3.5 ? gb * 1.12 + uTerang * 0.1 : mix(gb, uTerang * 1.1, 0.58);
  if (D.b > 7.5 && k < 3.5) c = mix(c, uT > 0.0 ? uTerang : mix(uToska, uTerang, 0.5), uT > 0.0 ? 0.24 : 0.1);
  if (jenis > 1.5) c = k > 2.5 ? mix(uToska, uTerang, 0.7) : k > 1.5 ? uToska * 0.72 : uToska * 0.3;
  // garis tepi satu sel: krem di sisi yang menghadap matahari, gelap di sisi sebaliknya. Arah tepinya diraba dari lingkungan dua sel supaya garis miring tidak belang
  bool lega = uT > 0.0, tepi = false; vec2 dalam = vec2(0.0);
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { if (x == 0 && y == 0) continue; float n = nomor(sel(s + ivec2(x, y))); bool beda = abs(n - id) > 0.5; if (!beda) dalam += vec2(float(x), float(y)); else if (abs(x) + abs(y) == 1 && (lega || n > 0.5)) tepi = true; }
  if (tepi) {
    // sebelum meledak garisnya paling terang di dekat titik hantam lalu meredup, dan sebagian cuma celah gelap
    float dekat = lega ? 1.0 : 1.0 - 0.82 * smoothstep(0.06, 0.62, length(D.xy - uTitik));
    if (dot(dalam, vec2(-0.6, 0.8)) < 0.0) c = lega || acak > 0.34 ? mix(c, mix(uToska, uTerang, step(0.4, acak)) * (0.8 + 0.32 * step(0.7, acak)), dekat) : c * 0.6;
    else c = uGaris + c * (lega ? 0.16 : 0.26);
  }
  gl_FragColor = vec4(c, 1.0);
}`;

export class KacaPass extends Pass {
  /** jari-jari retakan (0 = utuh), ketegangan sebelum pecah, waktu sejak meledak, penyusutan akhir, gelapnya latar. */
  retak = 0; tegang = 0; t = 0; habis = 0; gelap = 0; tendang = 0; hidup = false;
  private kam = new THREE.PerspectiveCamera(50, 1, 0.03, 12); private adegan = new THREE.Scene(); private layar = new THREE.Scene(); private lat: THREE.ShaderMaterial; private mat: THREE.ShaderMaterial; private jala: THREE.Mesh; private asp = 1; private denyut = 0;
  /** kisi piksel. Float penuh: letak gambar harus tepat supaya kaca yang utuh sama persis dengan gambar aslinya. */
  private kisi = new THREE.WebGLRenderTarget(4, 4, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
  constructor(private lama: () => THREE.Texture) {
    super("KacaPass"); this.enabled = false; this.kam.position.z = JAUH; this.kam.fov = (Math.atan(0.5 / JAUH) * 360) / Math.PI;
    this.lat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: "varying vec2 v; void main(){ v = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: warnai, uniforms: { uData: { value: this.kisi.texture }, uLama: { value: null }, uBelakang: { value: null }, uKisi: { value: new THREE.Vector2(4, 4) }, uSel: { value: 1 }, uTitik: { value: new THREE.Vector2() }, uAsp: { value: 1 }, uGelap: { value: 0 }, uT: { value: 0 }, uTerang: { value: new THREE.Color("#ffedc4") }, uToska: { value: new THREE.Color("#6fc4b0") }, uGaris: { value: new THREE.Color("#0f1a1b") } } });
    this.mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: vert, fragmentShader: frag, uniforms: { uT: { value: 0 }, uRetak: { value: 0 }, uTegang: { value: 0 }, uHabis: { value: 0 }, uDenyut: { value: 0 }, uTitik: { value: new THREE.Vector2() }, uJauh: { value: JAUH } } });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.lat); this.jala = new THREE.Mesh(new THREE.BufferGeometry(), this.mat); q.frustumCulled = this.jala.frustumCulled = false; this.layar.add(q); this.adegan.add(this.jala);
  }
  setSize(w: number, h: number) {
    // sel selalu kelipatan bulat piksel layar supaya besarnya rata; kisinya boleh lewat sedikit dari tepi atas dan kanan
    const c = Math.max(1, Math.round(h / BARIS)), gw = Math.max(1, Math.ceil(w / c)), gh = Math.max(1, Math.ceil(h / c)), U = this.lat.uniforms; this.kisi.setSize(gw, gh); U.uKisi.value.set(gw, gh); U.uSel.value = c; this.asp = w / Math.max(1, h); this.kam.aspect = this.asp; this.kam.setViewOffset(w / c, h / c, 0, h / c - gh, gw, gh);
  }
  /** pasang kaca baru; (x, y) = titik hantam di layar, 0..1 dari kiri bawah. */
  pasang(x: number, y: number) {
    const T: T2 = [(x - 0.5) * this.asp, y - 0.5], P: number[] = [], N: number[] = [], C: number[] = [], V: number[] = [], W: number[] = [], E: number[] = [], keping = retakkan(this.asp, T); let isi: { c: number[]; v: number[]; w: number[]; j: number };
    const titik = (p: T2, z: number, n: number[], e: number) => { P.push(p[0], p[1], z); N.push(n[0], n[1], n[2]); C.push(...isi.c); V.push(...isi.v); W.push(...isi.w); E.push(e, isi.j); }; let no = 0;
    const poros = () => { const a = acak(0, 6.28), z = acak(-0.45, 0.45), k = Math.sqrt(1 - z * z); return [Math.cos(a) * k, Math.sin(a) * k, z]; };
    for (const p of keping) {
      no++;
      const c = tengah(p), L = luas(p), dx = c[0] - T[0], dy = c[1] - T[1], d = Math.hypot(dx, dy), ringan = Math.min(1, 0.09 / Math.sqrt(L + 1e-5) / 1.6), s = acak(0.35, 0.95) * (0.5 + 0.5 * ringan) * (1.25 - Math.min(0.75, d)), ke = Math.random() < 0.3 ? acak(-1.5, -0.4) : acak(0.12, 0.95) * (0.45 + 0.75 * ringan);
      isi = { c: [c[0], c[1], Math.random(), d], v: [(dx / (d + 1e-4)) * s + acak(-0.12, 0.12), (dy / (d + 1e-4)) * s + acak(-0.02, 0.4), ke, d * 0.12 + acak(0, 0.035)], w: [...poros(), acak(0.9, 2.6) * (0.55 + 2 * ringan) * (Math.random() < 0.5 ? -1 : 1)], j: 0 };
      const q = p.map((a): T2 => [a[0] - c[0], a[1] - c[1]]), m = q.length;
      for (const z of [1, -1]) for (let i = 1; i + 1 < m; i++) for (const k of z > 0 ? [0, i, i + 1] : [0, i + 1, i]) titik(q[k], z * TEBAL, [0, 0, z], no);
      for (let i = 0; i < m; i++) { const a = q[i], b = q[(i + 1) % m], l = Math.hypot(b[0] - a[0], b[1] - a[1]) + 1e-6, n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0]; for (const [o, z] of [[a, 1], [a, -1], [b, 1], [b, 1], [a, -1], [b, -1]] as [T2, number][]) titik(o, z * TEBAL, n, no); }
    }
    // serbuk: serpih mungil yang muncul dari garis retakan saat kacanya meledak
    for (let i = 0; i < 620; i++) {
      const p = keping[Math.floor(Math.random() ** 1.5 * keping.length)], a = p[0], b = p[1], k = Math.random(), x0 = a[0] + (b[0] - a[0]) * k, y0 = a[1] + (b[1] - a[1]) * k, dx = x0 - T[0], dy = y0 - T[1], d = Math.hypot(dx, dy) + 1e-4, s = acak(0.3, 1.7), h = acak(0.0028, 0.0085);
      isi = { c: [x0, y0, Math.random(), d], v: [(dx / d) * s + acak(-0.35, 0.35), (dy / d) * s + acak(-0.2, 0.75), acak(-0.9, 1.15), d * 0.1 + acak(0, 0.09)], w: [...poros(), acak(5, 16)], j: 1 }; const o = acak(0, 6.28), pj = h * acak(1, 3.4), lb = h * acak(0.3, 0.7), x = Math.cos(o), y = Math.sin(o);
      for (const [l, m] of [[pj, 0], [-pj * 0.4, lb], [-pj * 0.6, -lb]]) titik([x * l - y * m, y * l + x * m], 0, [0, 0, 1], 5000 + i);
    }
    const G = new THREE.BufferGeometry(), taruh = (n: string, a: number[], k: number) => G.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); taruh("position", P, 3); taruh("normal", N, 3); taruh("aC", C, 4); taruh("aV", V, 4); taruh("aW", W, 4); taruh("aE", E, 2);
    this.jala.geometry.dispose(); this.jala.geometry = G; const U = this.mat.uniforms; U.uTitik.value.set(...T); this.lat.uniforms.uTitik.value.set(...T); this.lat.uniforms.uAsp.value = this.asp; this.retak = this.tegang = this.t = this.habis = this.gelap = this.tendang = 0; this.hidup = true;
  }
  lepas() { this.hidup = false; this.jala.geometry.dispose(); }
  /** siapkan shader-nya lebih dulu supaya pukulan pertama tidak tersendat. */
  siapkan(r: THREE.WebGLRenderer, rt: THREE.WebGLRenderTarget) { const l = r.getRenderTarget(); r.setRenderTarget(this.kisi); r.compile(this.adegan, this.kam); r.setRenderTarget(rt); r.compile(this.layar, this.kam); r.setRenderTarget(l); }
  render(r: THREE.WebGLRenderer, masuk: THREE.WebGLRenderTarget, keluar: THREE.WebGLRenderTarget, dt = 0) {
    const U = this.mat.uniforms, W = this.lat.uniforms; this.denyut = (this.denyut + dt) % 60; U.uT.value = W.uT.value = this.t; U.uRetak.value = this.retak; U.uTegang.value = this.tegang; U.uHabis.value = this.habis; U.uDenyut.value = this.denyut; W.uLama.value = this.lama(); W.uBelakang.value = masuk.texture; W.uGelap.value = this.gelap;
    // tiap pukulan mendorong seluruh kaca: kamera tersentak lalu kembali
    const k = this.tendang; this.kam.position.set(Math.sin(this.denyut * 91) * 0.012 * k, Math.cos(this.denyut * 77) * 0.012 * k, JAUH - 0.035 * k); this.kam.rotation.z = Math.sin(this.denyut * 63) * 0.012 * k; this.kam.updateMatrixWorld();
    const w = new THREE.Color(), a = r.getClearAlpha(); r.getClearColor(w); r.setRenderTarget(this.kisi); r.setClearColor(0x000000, 0); r.clear(true, true, false); r.render(this.adegan, this.kam); r.setClearColor(w, a);
    r.setRenderTarget(this.renderToScreen ? null : keluar); r.render(this.layar, this.kam);
  }
}

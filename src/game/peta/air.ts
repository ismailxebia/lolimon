/** AIR: kolam dan kanal. Dasar berkerikil terlihat lewat air (dibiaskan gelombang, warnanya diserap makin dalam), pantulan sungguhan menurut sudut pandang,
 *  gelombang yang hanyut mengikuti arus dari air terjun ke kanal, petak tenang dan petak berangin, jala cahaya, kilau matahari, serta buih berenda di tepi. */
import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { finish, rng } from "../textures";
import { texDasar } from "./cat";
import { AIR, dalam, L2, LUAR, tinggi0, WILAYAH1, WILAYAH2, X0, X1 } from "./denah";
import { angin } from "./angin";
import { HP, hemat } from "../mutu";

const LX = X0 - LUAR, LW = X1 - X0 + LUAR * 2, LZ = -13, LH = 18.5, JURAM: [number, number] = [-10.4, -9.35];
/** bentuk perairan satu tempat: kotak peta tepi, dasar, bagian yang tertutup daratan, arah arus, dan bidang permukaannya. */
export interface Kali { nama: string; lx: number; lz: number; lw: number; lh: number; dasar: (x: number, z: number) => number; darat: (x: number, z: number) => boolean; juram: [number, number]; arus: string; terjun: boolean; bidang: [number, number, number, number]; /** dua kolam yang bercermin di x ini: `juram` jadi [jarak dari tengah, z], dan airnya jatuh selebar tirai. */ kembar?: number; /** angin menyapu permukaan sebagai petak riak yang melintas */ semilir?: boolean }
const KAMPUNG: Kali = { nama: "AirKampung", lx: LX, lz: LZ, lw: LW, lh: LH, dasar: tinggi0, darat: (x, z) => dalam(WILAYAH1, x, z) || dalam(WILAYAH2, x, z), juram: JURAM, arus: "vec2(0.6, 0.0)", terjun: true, bidang: [X1 - X0 + LUAR * 2, 17.5, (X0 + X1) / 2, -4.0] };

/** gelombang siap pakai yang bisa disambung: RG = kemiringan, B = tinggi, A = renda (garis batas sel, untuk buih dan jala cahaya). */
function texGelombang() {
  const N = 256, r = rng(77), h = new Float32Array(N * N), sx = new Float32Array(N * N), sy = new Float32Array(N * N), C = new Float32Array(N), S = new Float32Array(N), d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N; i++) { C[i] = Math.cos((i / N) * 2 * Math.PI); S[i] = Math.sin((i / N) * 2 * Math.PI); }
  for (let w = 0; w < 46; w++) {
    const k = 2 * Math.pow(13, w / 45), a = Math.PI / 2 + (r() - 0.5) * 2.5, kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k) || 1, K = Math.hypot(kx, ky), amp = Math.pow(K, -1.3), f = r() * 6.28, cf = Math.cos(f), sf = Math.sin(f);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const j = (kx * x + ky * y + N * 64) & 255, c = C[j] * cf - S[j] * sf, s = S[j] * cf + C[j] * sf, i = y * N + x; h[i] += c * amp; sx[i] -= s * amp * kx; sy[i] -= s * amp * ky; }
  }
  const M = 11, titik = Array.from({ length: M * M }, () => [r(), r()]); let mh = 0, ms = 0; for (let i = 0; i < N * N; i++) { mh = Math.max(mh, Math.abs(h[i])); ms = Math.max(ms, Math.abs(sx[i]), Math.abs(sy[i])); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, u = (x / N) * M + h[i] * 0.16, v = (y / N) * M + sx[i] * 0.02, cu = Math.floor(u), cv = Math.floor(v); let a = 9, b = 9;
    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const t = titik[((((cv + q) % M) + M) % M) * M + ((((cu + p) % M) + M) % M)], e = Math.hypot(cu + p + t[0] - u, cv + q + t[1] - v); if (e < a) { b = a; a = e; } else if (e < b) b = e; }
    d.set([127.5 + (sx[i] / ms) * 127, 127.5 + (sy[i] / ms) * 127, 127.5 + (h[i] / mh) * 127, 255 * Math.pow(1 - Math.min(1, (b - a) * 1.25), 1.6)], i * 4);
  }
  const t = finish(N, N, d, false, true); t.magFilter = THREE.LinearFilter; return t;
}
/** R = jarak ke tepi (0..3 satuan), G = kedalaman (0..1,3). Tepi dihitung dari bentuk tanah dan tembok yang sebenarnya. */
function petaAir({ lx: LX, lz: LZ, lw: LW, lh: LH, dasar: tinggi0, darat: tertutup }: Kali) {
  const S = 9, w = Math.round(LW * S), h = Math.round(LH * S), J = new Float32Array(w * h), D = new Float32Array(w * h), d = new Uint8Array(w * h * 4), V = Math.SQRT2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const px = LX + (x + 0.5) / S, pz = LZ + (y + 0.5) / S, t = AIR - tinggi0(px, pz), darat = tertutup(px, pz); D[y * w + x] = Math.max(0, t); J[y * w + x] = darat || t <= 0 ? 0 : t < 0.08 ? Math.max(0.2, t * 8) : 1e4; }
  const lw = (i: number, x: number, y: number, k: number) => { if (x >= 0 && x < w && y >= 0 && y < h) J[i] = Math.min(J[i], J[y * w + x] + k); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; lw(i, x - 1, y, 1); lw(i, x, y - 1, 1); lw(i, x - 1, y - 1, V); lw(i, x + 1, y - 1, V); }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; lw(i, x + 1, y, 1); lw(i, x, y + 1, 1); lw(i, x + 1, y + 1, V); lw(i, x - 1, y + 1, V); }
  for (let i = 0; i < w * h; i++) d.set([Math.min(255, (J[i] / S / 3) * 255), Math.min(255, (D[i] / 1.3) * 255), 0, 255], i * 4);
  const t = finish(w, h, d, false, false); t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t;
}

/** pantulan memakai kartu daun lebih sedikit. Di HP digambar ulang tiap dua frame: cerminnya menempel di dunia (bukan di layar) dan digoyang riak, jadi selisihnya tidak terlihat. */
export function cermin(R: Reflector, lod: { pantul: (nyala: boolean) => void }) {
  const asli = R.onBeforeRender; let n = 0;
  R.onBeforeRender = (...a) => { if (HP && n++ % 2) return; lod.pantul(true); asli.apply(R, a); lod.pantul(false); };
}
export interface Air {
  grup: THREE.Group;
  uSurya: { value: THREE.Color };
  uDalam: { value: THREE.Color };
  uDangkal: { value: THREE.Color };
  uGel: { value: THREE.Texture };
  /** riak melingkar: ikan meloncat, pelampung, getaran. */
  riak: (x: number, z: number, kuat?: number) => void;
  update: (dt: number) => void;
  reflektor: Reflector;
  /** titik-titik di permukaan air, untuk memeriksa apakah ada air di layar. */
  titik: THREE.Vector3[];
}
const f1 = (n: number) => n.toFixed(3);
/** tirai air yang jatuh dari ketinggian `atas` ke permukaan sungai; bibirnya di z = 0, airnya datang dari belakang. */
export function airTerjun({ uSurya, uDalam, uGel }: Pick<Air, "uSurya" | "uDalam" | "uGel">, atas: number) {
  // air terjun: bibir melengkung lalu jatuh, makin ke bawah makin cepat dan makin putih
  const N = 14, H = atas - AIR, terjun = new THREE.PlaneGeometry(2.3, 1, 8, N), p = terjun.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i), x = p.getX(i), L = 2.4 / (H + 2.4); if (t < L) p.setXYZ(i, x * 0.86, atas + 0.05 - (t / L) ** 6 * 0.18, -2.4 + (t / L) * 2.4); else { const k = (t - L) / (1 - L); p.setXYZ(i, x * (0.86 + k * 0.24), atas - 0.13 - k * (H - 0.1), Math.sqrt(k) * 0.42 + Math.cos(x * 3.0) * 0.1 * k); } }
  const mt = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: angin.uT, uSurya, uDalam, uGel },
    vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 u; uniform float uT; uniform vec3 uSurya, uDalam; uniform sampler2D uGel; void main(){ float st = dot(uSurya, vec3(0.3, 0.5, 0.2)); vec2 p = (floor(vec2(u.x * 74.0, u.y * 176.0)) + 0.5) / vec2(74.0, 176.0); float t = 1.0 - p.y, jatuh = smoothstep(0.33, 0.42, t), y = t < 0.36 ? t * 0.55 : 0.198 + pow((t - 0.36) / 0.64, 0.62) * 0.42;
      // tiga tirai: lembaran tebal pelan, helai panjang, percik cepat
      float a = texture2D(uGel, vec2(p.x * 0.42 + 0.1, y * 0.5 - uT * 0.30)).b, b = texture2D(uGel, vec2(p.x * 1.25 + a * 0.05, y * 0.62 - uT * 0.52)).b, r = texture2D(uGel, vec2(p.x * 1.0 - a * 0.06, y * 0.8 - uT * 0.44)).a, tepi = min(p.x, 1.0 - p.x) + (b - 0.5) * 0.12 - 0.02 * jatuh; if (tepi < 0.035) discard;
      float k = a * 0.42 + b * 0.62 + r * 0.16 + smoothstep(0.5, 1.0, t) * 0.12 + smoothstep(0.14, 0.03, tepi) * 0.14; vec3 c = mix(uDalam * 0.55 + vec3(0.0, 0.03, 0.03), vec3(0.30, 0.66, 0.80) * st, smoothstep(0.36, 0.56, k)); c = mix(c, vec3(0.90, 1.02, 1.08) * st, smoothstep(0.56, 0.7, k));
      c *= mix(0.62, 1.0, jatuh); c += uSurya * smoothstep(0.74, 0.86, k) * 0.5; c = mix(c, vec3(0.97, 1.05, 1.08) * st, smoothstep(0.88, 0.98, t + (r - 0.4) * 0.12 + (b - 0.5) * 0.1)); gl_FragColor = vec4(c, 1.0); }` });
  return new THREE.Mesh(terjun, mt);
}
export function buatAir(kamera: THREE.PerspectiveCamera, tempat = KAMPUNG): Air {
  const { lx: LX, lz: LZ, lw: LW, lh: LH, dasar: tinggi0, darat: tertutup, juram: JURAM } = tempat;
  const cincin = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 99, 0)), uSurya = { value: new THREE.Color("#ffd48a") }, uDalam = { value: new THREE.Color("#2c7fa6") }, uDangkal = { value: new THREE.Color("#9ccfb6") }, uGel = { value: texGelombang() };
  const [w, d, bx, bz] = tempat.bidang, g = new THREE.PlaneGeometry(w, d), r = new Reflector(g, {
    textureWidth: hemat(512, 768), textureHeight: hemat(288, 432), clipBias: 0.02, multisample: 0,
    shader: {
      name: tempat.nama,
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uT: angin.uT, uKuat: angin.uKuat, uPutar: angin.uPutar, uPeta: { value: petaAir(tempat) }, uGel, uDasar: { value: texDasar().map }, uCincin: { value: cincin }, uSurya, uDalam, uDangkal },
      vertexShader: "uniform mat4 textureMatrix; varying vec4 vR; varying vec3 vW; void main(){ vR = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform sampler2D tDiffuse, uPeta, uGel, uDasar; uniform vec2 uPutar; uniform float uT, uKuat; uniform vec4 uCincin[6]; uniform vec3 uSurya, uDalam, uDangkal; varying vec4 vR; varying vec3 vW;
        vec2 oa, ob; float lebur;
        // dua contoh yang bergantian hanyut mengikuti arus: polanya mengalir tanpa pernah melar
        vec4 alir(vec2 p, float s, vec2 geser){ return mix(texture2D(uGel, (p - oa) * s + geser), texture2D(uGel, (p - ob) * s + geser + 0.37), lebur); }
        void main(){
          vec2 p = (floor(vW.xz * 32.0) + 0.5) / 32.0; vec4 m = texture2D(uPeta, (p - vec2(${f1(LX)}, ${f1(LZ)})) / vec2(${f1(LW)}, ${f1(LH)})); float tepi = m.r * 3.0, dal = m.g * 1.3;
          ${tempat.kembar === undefined ? `vec2 wf = p - vec2(${f1(JURAM[0])}, ${f1(JURAM[1])}); float jw = length(wf * vec2(0.8, 1.0))` : `float kx = p.x - ${f1(tempat.kembar)}, ku = abs(kx) - ${f1(JURAM[0])}; vec2 wf = vec2(sign(kx) * sign(ku) * max(abs(ku) - 0.95, 0.0), p.y - ${f1(JURAM[1])}); float jw = length(wf) * 1.9`}, kanal = ${tempat.terjun ? "smoothstep(-7.5, -3.5, p.x)" : "1.0"}, pelan = texture2D(uGel, p * 0.021 + uT * 0.004).b;
          vec2 arus = mix(wf / (jw + 0.5) * (0.75 * exp(-jw * 0.3) + 0.08) + vec2(0.07, 0.05), ${tempat.arus}, kanal) * (0.3 + 0.7 * smoothstep(0.0, 0.7, tepi));
          float f = uT * 0.28 + pelan * 2.0, a = fract(f), b = fract(f + 0.5); lebur = abs(a * 2.0 - 1.0); oa = arus * (a - 0.5) / 0.28; ob = arus * (b - 0.5) / 0.28;
          // gelombang: besar pelan, kecil cepat; petak berangin dan petak tenang bergantian
          float hembus = smoothstep(0.3, 0.72, texture2D(uGel, p * vec2(0.03, 0.05) + uT * vec2(0.012, 0.004)).b), deras = exp(-jw * 0.42);
          vec4 g1 = alir(p, 0.105, uT * vec2(0.004, 0.010)), g2 = alir(p, 0.31, uT * vec2(-0.014, 0.019)), g3 = alir(p, 0.74, uT * vec2(0.031, -0.022));
          vec2 s = ((g1.xy - 0.5) * 0.62 + (g2.xy - 0.5) * (0.30 + 0.34 * hembus) + (g3.xy - 0.5) * (0.10 + 0.34 * hembus + 0.2 * kanal)) * (0.8 + 0.2 * uKuat) * (0.35 + 0.65 * smoothstep(0.0, 0.5, dal));
          s += wf / (jw + 0.1) * sin(jw * 7.5 - uT * 6.0 + g1.b * 5.0) * deras * 0.34 + (g3.xy - 0.5) * deras * 1.1;
          ${tempat.semilir ? `// semilir: sapuan angin melintas sebagai petak riak rapat, di atas alun panjang yang hampir tidak terlihat
          float sapu = smoothstep(0.50, 0.74, texture2D(uGel, p * vec2(0.021, 0.055) + uT * vec2(-0.017, 0.006)).b) * smoothstep(0.1, 0.6, dal), a1 = dot(p, vec2(1.9, 0.9)) - uT * 0.85 + g1.b * 5.0, a2 = dot(p, vec2(-0.8, 2.3)) - uT * 1.05 + g2.b * 3.0;
          s += (vec2(0.9, 0.43) * cos(a1) * 0.030 + vec2(-0.33, 0.94) * cos(a2) * 0.026) * smoothstep(0.0, 0.5, dal) + (g3.xy - 0.5) * sapu * 0.42 + vec2(0.5, 0.86) * cos(dot(p, vec2(6.2, 10.6)) - uT * 3.4 + g3.b * 6.0 + g2.b * 5.0) * sapu * 0.055;` : ""}
          float riak = 0.0; for (int i = 0; i < 6; i++) { vec4 c = uCincin[i]; if (c.z > 3.0) continue; vec2 q = p - c.xy; float l = length(q), x = l - c.z * 1.1, k = exp(-x * x * 34.0) * c.w * (1.0 - c.z / 3.0) * smoothstep(0.0, 0.2, c.z); s += q / (l + 1e-3) * cos(x * 21.0) * k * 0.75; riak += k; }
          vec3 N = normalize(vec3(-s.x, 1.0, -s.y)), V = normalize(cameraPosition - vW);
          // dasar: terlihat miring karena pembiasan, bergoyang bersama gelombang
          vec2 q = p - V.xz / max(V.y, 0.3) * dal * 0.5 + s * dal * 0.62; vec3 dasar = texture2D(uDasar, (floor(q * 32.0) + 0.5) / 128.0).rgb;
          float j1 = texture2D(uGel, q * 0.17 + s * 0.02 + uT * vec2(0.013, 0.009)).a, j2 = texture2D(uGel, q * 0.143 - s * 0.02 - uT * vec2(0.010, 0.013) + 0.4).a, jala = smoothstep(0.34, 0.95, min(j1, j2) * 1.2 + max(j1, j2) * 0.38);
          dasar *= uSurya * (0.92 + jala * 1.7 * smoothstep(0.02, 0.2, dal) * exp(-dal * 1.1)) + 0.05;
          vec3 serap = exp(-dal * vec3(3.3, 0.95, 0.8)); vec3 c = dasar * mix(vec3(1.0), uDangkal * 1.35, smoothstep(0.0, 0.22, dal)) * serap + mix(uDangkal * 0.5, uDalam * vec3(1.0, 0.98, 0.8), smoothstep(0.15, 1.0, dal)) * (1.0 - exp(-dal * 1.7));
          c *= 1.0 + (g1.b - 0.5) * 0.5 * smoothstep(0.1, 0.6, dal);
          // pantulan: sedikit saat memandang ke bawah, kuat di punggung gelombang yang miring
          vec2 u = vR.xy / vR.w + s * vec2(0.022, 0.05); float kabur = 0.006 + 0.012 * hembus; vec3 pantul = texture2D(tDiffuse, u).rgb * 0.5 + texture2D(tDiffuse, u + vec2(0.001, kabur)).rgb * 0.25 + texture2D(tDiffuse, u - vec2(0.001, kabur)).rgb * 0.25;
          float F = clamp(0.10 + 1.2 * pow(1.0 - max(dot(N, V), 0.0), 3.6), 0.0, 0.8) * smoothstep(0.0, 0.14, dal); c = mix(c, pantul * vec3(0.94, 0.99, 1.0), F);
          // tembok: air di kakinya teduh
          float tembok = smoothstep(0.2, 0.5, dal) * (1.0 - smoothstep(0.0, 0.7, tepi)); c *= 1.0 - tembok * 0.42;
          // kilau matahari pecah di gelombang kecil
          vec3 H = normalize(V + normalize(vec3(-0.17 * uPutar.x - 0.75 * uPutar.y, 0.62, -0.75 * uPutar.x + 0.17 * uPutar.y))), Nk = normalize(vec3(-s.x * 1.5 - (g3.x - 0.5) * 0.5, 1.0, -s.y * 1.5 - (g3.y - 0.5) * 0.5)); float kilau = pow(max(dot(Nk, H), 0.0), 260.0); c += uSurya * smoothstep(0.42 + 0.22 * kanal, 0.85, kilau) * (0.5 + 1.5 * hembus) * smoothstep(0.1, 0.4, dal) * (1.0 - tembok);
          // buih tepi: menjilat naik turun, lalu menipis menjadi renda
          vec4 rb = alir(p, 0.52, vec2(0.0)); float renda = rb.a * 0.75 + texture2D(uGel, p * 1.1 + uT * 0.01).a * 0.4, napas = 0.035 + 0.04 * sin(uT * 0.85 + pelan * 14.0), t = tepi - napas;
          float buih = (1.0 - smoothstep(0.0, 0.05, t + (g3.b - 0.5) * 0.14)) * 0.85 + (1.0 - smoothstep(0.02, 0.46, t)) * smoothstep(0.5, 0.78, renda) * 0.75;
          float ph = fract(uT * 0.1 + pelan * 3.0); buih += smoothstep(0.045, 0.0, abs(tepi - mix(0.85, 0.1, ph) + (g2.b - 0.5) * 0.3)) * sin(ph * 3.1416) * 0.34 * smoothstep(0.25, 0.5, renda + 0.2); buih *= 1.0 - tembok * 0.6;
          // busa air terjun: mendidih di kaki, lalu hanyut dan pecah
          float padat = 0.78 * exp(-jw * 0.5) + 0.14 * exp(-jw * 0.12), pola = renda * 0.82 + (g2.b - 0.5) * 0.55 + (g3.b - 0.5) * 0.25; buih = max(buih, smoothstep(0.98 - padat, 1.14 - padat, pola) * (0.55 + 0.45 * exp(-jw * 0.3))); buih = max(buih, smoothstep(1.25, 0.55, jw + (g3.b - 0.5) * 1.2 + (g2.b - 0.5) * 0.8));
          float st = dot(uSurya, vec3(0.3, 0.5, 0.2)); c = mix(c, mix(vec3(st), uSurya, 0.25) * vec3(0.97, 1.05, 1.1) * (0.78 + 0.5 * g3.b), clamp(buih, 0.0, 0.92)); c += uSurya * riak * max(0.0, N.x + N.z) * 0.5;
          gl_FragColor = vec4(c, 1.0);
        }`,
    },
  });
  // Reflector menyalin semua nilai saat dibuat: sambungkan lagi ke nilai bersama, kalau tidak airnya membeku dan tidak ikut senja
  Object.assign((r.material as THREE.ShaderMaterial).uniforms, { uT: angin.uT, uKuat: angin.uKuat, uPutar: angin.uPutar, uCincin: { value: cincin }, uSurya, uDalam, uDangkal });
  r.rotation.x = -Math.PI / 2; r.position.set(bx, AIR, bz); r.renderOrder = -1;
  const pk = r.getReflectionCamera(kamera); pk.layers.set(0);
  const grup = new THREE.Group(); grup.add(r);

  const mj = airTerjun({ uSurya, uDalam, uGel }, L2); mj.position.set(JURAM[0], 0, -9.9); if (tempat.terjun) grup.add(mj);
  const titik: THREE.Vector3[] = []; for (let x = LX + 1; x < LX + LW; x += 2) for (let z = LZ + 0.5; z < LZ + LH; z += 1.6) if (tinggi0(x, z) < AIR && !tertutup(x, z)) titik.push(new THREE.Vector3(x, AIR, z));
  let ke = 0;
  return { grup, titik, uSurya, uDalam, uDangkal, uGel, reflektor: r, riak: (x, z, kuat = 1) => { cincin[ke].set(x, z, 0, kuat); ke = (ke + 1) % 6; }, update: (dt) => { for (const c of cincin) c.z += dt; } };
}

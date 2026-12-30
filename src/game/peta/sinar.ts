/**
 * SINAR: bayangan awan yang berulang mulus, dan beberapa sorot matahari yang menancap di titik tetap di map.
 * Satu lembar cahaya digambar di koordinat tanah lalu diproyeksikan matahari ke semua benda. Kanal warnanya menerangi tanah, atap, dan tokoh; kanal alfanya bentuk
 * sorot yang sama persis, dibaca lagi di udara. Jadi petak terang di tanah dan tiang cahayanya selalu satu benda, letaknya tidak bergantung pada kamera,
 * dan keduanya terpotong pohon atau atap lewat peta bayangan matahari.
 */
import * as THREE from "three";
import { Pass } from "postprocessing";
import { hemat } from "../mutu";
import { angin } from "./angin";
import { AIR, tinggi } from "./denah";

const LAYAR = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
/** satu putaran awan (detik) dan lebar polanya (satuan dunia): sesudahnya persis kembali ke awal. */
const PUTARAN = 120, LEBAR = 84;
/** titik jatuh sorot matahari di map: [x, z, jari-jari]. Sengaja sedikit; jalur ke arah mataharinya harus terbuka. */
const SOROT: [number, number, number][] = [[-9.3, 9.9, 1.2], [-14.6, 1.2, 1.3], [-10.2, -3.2, 1.2], [-2.4, -1.5, 1.25], [5.3, -9.9, 1.15], [14, 7.4, 1.35]];
const dasar = (x: number, z: number) => Math.max(AIR, tinggi(x, z));

/** lembar cahaya matahari: awan besar yang lewat, dan bocoran cahaya di sela daun. */
export class Awan {
  rt = new THREE.WebGLRenderTarget(hemat(576, 896), hemat(576, 896), { depthBuffer: false });
  u = { uT: angin.uT, uBalik: { value: new THREE.Matrix4() }, uKelam: { value: 0.1 }, /** tempat yang tidak pernah tertutup awan: x, z, jari-jari, kuat. */ uTerang: { value: new THREE.Vector4(0, 0, 1, 0) }, uSorot: { value: SOROT.map(([x, z, r]) => new THREE.Vector3(x, z, r)) }, /** petak terang kecil milik satu map (ruang matahari); kosong = tidak ada. */ tPetak: { value: null as THREE.Texture | null }, uPetak: { value: 0 } };
  private scene = new THREE.Scene(); private t = 9;
  constructor() {
    const m = new THREE.Mesh(LAYAR, new THREE.ShaderMaterial({
      uniforms: this.u, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: "varying vec2 p; void main(){ p = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `varying vec2 p; uniform float uT, uKelam, uPetak; uniform sampler2D tPetak; uniform vec4 uTerang; uniform mat4 uBalik; uniform vec3 uSorot[${SOROT.length}];
        float h(vec2 p){ p = fract(p * vec2(0.1031, 0.1030) + 0.137); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
        // derau berulang: petak ke-n sama dengan petak ke-0, jadi bisa digeser tanpa akhir
        float n(vec2 p, float n0){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); vec4 q = mod(vec4(i, i + 1.0), n0); return mix(mix(h(q.xy), h(q.zy), f.x), mix(h(q.xw), h(q.zw), f.x), f.y); }
        // awan besar berarak ke kanan layar; lapisan yang lebih kecil bergerak dengan arah lain, jadi bentuknya berubah sambil lewat
        float langit(vec2 w, float k){
          vec2 q = w / ${(LEBAR / 12).toFixed(1)}, lekuk = vec2(n(q * 2.0 + vec2(24.0, 0.0) * k, 24.0), n(q * 2.0 + vec2(5.0, 9.0) - vec2(0.0, 24.0) * k, 24.0)) - 0.5, r = q + lekuk * 0.55 - vec2(12.0, -12.0) * k;
          return n(r, 12.0) * 0.56 + n(r * 2.0 + 3.0, 24.0) * 0.25 + n(q * 4.0 - vec2(48.0, 0.0) * k, 48.0) * 0.13 + n(q * 8.0 - vec2(96.0, -96.0) * k, 96.0) * 0.06; }
        void main(){
          // titik di tanah yang disinari piksel ini
          vec4 a = uBalik * vec4(p, 0.1, 1.0), b = uBalik * vec4(p, 0.9, 1.0); a /= a.w; b /= b.w; vec2 w = mix(a.xyz, b.xyz, (1.5 - a.y) / (b.y - a.y)).xz;
          float k = fract(uT / ${PUTARAN.toFixed(1)}), awan = smoothstep(0.455, 0.575, langit(w, k));
          // tajuk pohon di luar layar: cahaya jatuh sebagai bercak yang bergoyang
          vec2 g = vec2(sin(uT * 0.7 + w.y * 0.17), cos(uT * 0.9 + w.x * 0.15)) * 0.11; float rimbun = smoothstep(0.50, 0.68, n(w / 6.0 + 3.7, 16.0)), daun = smoothstep(0.40, 0.62, n((w + g) * 1.02, 98.0) * 0.55 + n((w + g * 1.7) * 0.52 + 5.0, 50.0) * 0.45);
          float t = mix(uKelam, 0.86, awan) * mix(1.0, mix(0.42, 1.12, daun), rimbun * 0.9), sorot = 0.0;
          // sorot: celah di tajuk dan awan. Paling terang saat sekelilingnya teduh, dan hampir larut saat awannya lewat dan semuanya terang.
          for (int i = 0; i < ${SOROT.length}; i++) {
            vec3 o = uSorot[i]; float f = float(i), r = length(w - o.xy) / o.z; if (r > 1.25) continue;
            r += (n((w + g) * 1.1 + f * 7.0, 98.0) - 0.5) * 0.5; float isi = smoothstep(1.0, 0.55, r), sela = smoothstep(0.30, 0.62, n((w + g * 1.3) * 1.55 + f * 11.0, 98.0));
            float napas = (0.88 + 0.12 * sin(6.2832 * (k * (3.0 + mod(f, 3.0)) + f * 0.37))) * mix(1.0, 0.68, smoothstep(0.42, 0.62, langit(o.xy, k)));
            t = max(t, isi * mix(0.62, 1.05, sela) * mix(0.75, 1.0, napas)); sorot = max(sorot, isi * mix(0.22, 1.0, sela) * napas);
          }
          if (uPetak > 0.0) t = max(t, texture2D(tPetak, p + g * 0.0012).r * mix(0.72, 1.05, daun) * uPetak);
          t = max(t, 0.94 * uTerang.w * smoothstep(uTerang.z, uTerang.z * 0.62, length(w - uTerang.xy)));
          // teduhnya kebiruan, tepi awan hangat
          vec3 c = vec3(t) * mix(vec3(0.76, 0.92, 1.14), vec3(1.0), smoothstep(uKelam, 0.95, t)); c += vec3(0.10, 0.045, -0.02) * awan * (1.0 - awan) * 4.0;
          gl_FragColor = vec4(min(c, 1.0), sorot);
        }` }));
    m.frustumCulled = false; this.scene.add(m);
  }
  /** pasang di lampu matahari; letaknya tetap, jadi proyeksinya cukup dihitung sekali. */
  pasang(s: THREE.SpotLight, titik = SOROT) { s.updateMatrixWorld(); s.target.updateMatrixWorld(); s.shadow.updateMatrices(s); this.u.uBalik.value.copy(s.shadow.matrix).invert(); s.map = this.rt.texture;
    // lembarnya digambar di ketinggian 1,5; titik jatuh yang lebih tinggi atau rendah digeser sepanjang arah sinarnya
    titik.forEach(([x, z, r], i) => { const L = s.position, a = new THREE.Vector3(x, dasar(x, z), z), k = (1.5 - L.y) / (a.y - L.y); this.u.uSorot.value[i].set(L.x + (a.x - L.x) * k, L.z + (a.z - L.z) * k, r); });
  }
  /** digambar ulang 30 kali sedetik; awannya bergerak kurang dari sepiksel di antaranya. */
  update(real: number, r: THREE.WebGLRenderer, kamera: THREE.Camera) {
    if ((this.t += real) < hemat(1 / 20, 1 / 30)) return; this.t = 0; const rt = r.getRenderTarget(), sm = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); r.render(this.scene, kamera); r.setRenderTarget(rt); r.shadowMap.autoUpdate = sm;
  }
}

const VERT = "varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 1.0, 1.0); }";
/** lintasan pasca-gambar: udara di antara kamera dan benda diisi cahaya, dihitung di layar kecil lalu dihaluskan tanpa melewati tepi benda. */
export class Sinar extends Pass {
  u = {
    tDalam: { value: null as THREE.Texture | null }, uAwan: { value: null as THREE.Texture | null }, uBayang: { value: null as THREE.Texture | null }, uBalik: { value: new THREE.Matrix4() }, uMatahari: { value: new THREE.Matrix4() },
    uKam: { value: new THREE.Vector3() }, uLampu: { value: new THREE.Vector3() }, uAlas: { value: SOROT.map(([x, z, r]) => new THREE.Vector4(x, dasar(x, z), z, r)) }, uT: angin.uT, uTebal: { value: 1 }, uDekat: { value: SOROT.map(() => 0) }, uPemain: angin.uPemain, uBuka: { value: 0 }, uPintu: { value: new THREE.Vector3() },
  };
  private c = { tGambar: { value: null as THREE.Texture | null }, tSinar: { value: null as THREE.Texture | null }, tDalam: this.u.tDalam, uTexel: { value: new THREE.Vector2() }, uWarna: { value: new THREE.Color() }, uToska: { value: new THREE.Color("#35f5d6") }, uDekat: { value: new THREE.Vector2(0.1, 200) } };
  private a = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }); private b = this.a.clone();
  private jalan: THREE.ShaderMaterial; private halus: THREE.ShaderMaterial; private satu: THREE.ShaderMaterial; private hal = { tSinar: { value: null as THREE.Texture | null }, uTexel: { value: new THREE.Vector2() } };
  constructor(private lampu: THREE.SpotLight, private kam: THREE.PerspectiveCamera, awan: THREE.Texture) {
    super("Sinar"); this.needsDepthTexture = true; this.needsSwap = true; this.u.uAwan.value = awan;
    const bahan = (uniforms: Record<string, THREE.IUniform>, fragmentShader: string) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false });
    this.jalan = bahan(this.u, `varying vec2 vUv; uniform highp sampler2D tDalam; uniform sampler2D uAwan; uniform highp sampler2DShadow uBayang; uniform mat4 uBalik, uMatahari; uniform vec3 uKam, uLampu, uPintu, uPemain; uniform vec4 uAlas[${SOROT.length}]; uniform float uDekat[${SOROT.length}]; uniform float uT, uTebal, uBuka;
      const int N = ${hemat(15, 26)}, M = ${hemat(7, 12)}; const float ATAP = 14.0;
      float h(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      /** bentuk sorot di titik ini, terpotong benda yang menghalangi matahari */
      float kena(vec3 P){ vec4 q = uMatahari * vec4(P, 1.0); q.xyz /= q.w; if (any(greaterThan(abs(q.xy - 0.5), vec2(0.5)))) return 0.0; return texture2D(uAwan, q.xy).a * texture(uBayang, vec3(q.xy, q.z - 0.0006)); }
      void main(){
        float d = texture2D(tDalam, vUv).r; vec4 w = uBalik * vec4(vec3(vUv, d) * 2.0 - 1.0, 1.0); vec3 S = w.xyz / w.w, arah = S - uKam; float T = min(length(arah), 90.0); arah = normalize(arah); S = uKam + arah * T;
        float t0 = arah.y < -1e-3 ? max(0.0, (ATAP - uKam.y) / arah.y) : 0.0, j = fract(52.9829189 * fract(dot(mod(floor(gl_FragCoord.xy), 64.0), vec2(0.06711056, 0.00583715)))), s = 0.0, g = 0.0;
        // (udara persis di sekitar pemain lebih jernih, supaya tokohnya tidak pucat saat berdiri di dalam sorot)
        // tiap sorot adalah tiang miring dari matahari ke titik jatuhnya; hanya bagian garis pandang di dalam tiang itu yang dilalui
        for (int i = 0; i < ${SOROT.length}; i++) {
          if (uDekat[i] < 0.01) continue; vec3 A = uAlas[i].xyz, k = normalize(uLampu - A), o = uKam - A, u = arah - k * dot(arah, k), m = o - k * dot(o, k); float R = uAlas[i].w * 1.3, a = dot(u, u), b = dot(u, m), D = b * b - a * (dot(m, m) - R * R); if (D <= 0.0) continue;
          D = sqrt(D); float q0 = max(t0, (-b - D) / a), l = (min(T, (-b + D) / a) - q0) / float(M); if (l <= 0.0) continue;
          for (int e = 0; e < M; e++) { vec3 P = uKam + arah * (q0 + (float(e) + j) * l); float h = P.y - A.y; s += uDekat[i] * l * kena(P) * mix(0.3, 1.0, smoothstep(0.5, 2.0, length(P - uPemain - vec3(0.0, 0.9, 0.0)))) * smoothstep(ATAP - A.y, 5.0, h) * (0.62 + 0.38 * smoothstep(0.0, 4.0, h)) * (0.75 + 0.5 * n(P.xz * 0.5 + vec2(uT * 0.07, h * 0.6 - uT * 0.06))); }
        }
        // gerbang: cahaya dari titik di balik pintu, dibentuk oleh lubang pintunya
        if (uBuka > 0.004) { float l = max(0.0, T - t0) / float(N); for (int i = 0; i < N; i++) { vec3 P = uKam + arah * (t0 + (float(i) + j) * l); if (P.z <= uPintu.z) continue;
          vec3 o = uPintu + vec3(0.0, 0.1, -3.4), v = P - o; vec2 m = o.xy + v.xy * (3.4 / v.z) - uPintu.xy; float lubang = smoothstep(1.26 * uBuka + 0.05, 1.26 * uBuka - 0.12, abs(m.x)) * smoothstep(1.42, 1.2, abs(m.y)), jari = 0.14 + 0.96 * smoothstep(0.30, 0.72, n(vec2(atan(m.x, m.y + 2.6) * 13.0 + 20.0, uT * 0.4))), r = length(P - uPintu); g += l * lubang * jari * 2.6 / (1.0 + r * r * 0.055); } }
        gl_FragColor = vec4(1.0 - exp(-s * 0.52 * uTebal), 0.0, 1.0 - exp(-g * 0.12), T);
      }`);
    this.halus = bahan(this.hal, `varying vec2 vUv; uniform sampler2D tSinar; uniform vec2 uTexel;
      void main(){ vec4 a = texture2D(tSinar, vUv); vec3 s = vec3(0.0); float w = 0.0; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec4 b = texture2D(tSinar, vUv + vec2(float(x), float(y)) * uTexel); float k = exp(-abs(b.a - a.a) * 0.9) + 1e-4; s += b.rgb * k; w += k; } gl_FragColor = vec4(s / w, a.a); }`);
    this.satu = bahan(this.c, `varying vec2 vUv; uniform sampler2D tGambar, tSinar; uniform highp sampler2D tDalam; uniform vec2 uTexel, uDekat; uniform vec3 uWarna, uToska;
      float jauh(float d){ return uDekat.x * uDekat.y / (uDekat.y - d * (uDekat.y - uDekat.x)); }
      void main(){
        vec4 c = texture2D(tGambar, vUv); float z = min(90.0, jauh(texture2D(tDalam, vUv).r)); vec2 q = vUv / uTexel - 0.5, i = floor(q), f = q - i; vec3 s = vec3(0.0); float w = 0.0;
        for (int k = 0; k < 4; k++) { vec2 o = vec2(float(k & 1), float(k >> 1)); vec4 b = texture2D(tSinar, (i + o + 0.5) * uTexel); vec2 e = mix(1.0 - f, f, o); float g = e.x * e.y * exp(-abs(b.a - z) * 0.7) + 1e-5; s += b.rgb * g; w += g; } s /= w;
        // cahaya hanya menambah, tidak pernah mengeruhkan; yang sudah terang nyaris tidak berubah supaya tidak lewat 1 dan berbalik gelap di bloom
        vec3 x = c.rgb + uWarna * s.r * (1.0 - min(c.rgb, 1.0)) + uToska * s.b * (0.75 + 0.5 * s.b);
        gl_FragColor = vec4(x, c.a);
      }`);
  }
  setDepthTexture(t: THREE.Texture) { this.u.tDalam.value = t; }
  /** pindah tempat: enam titik jatuh yang lain (kosong = milik kampung). */
  pindah(titik = SOROT) { titik.forEach(([x, z, r], i) => this.u.uAlas.value[i].set(x, dasar(x, z), z, r)); }
  /** hanya sorot yang titik jatuhnya dekat pemain yang bertiang; diukur di map, jadi tidak berubah saat kamera berganti arah. */
  dekat(p: THREE.Vector3) { this.u.uAlas.value.forEach((a, i) => { this.u.uDekat.value[i] = 1 - THREE.MathUtils.smoothstep(Math.hypot(a.x - p.x, a.z - p.z), 9.5, 14); }); }
  /** warna dan tebalnya diatur suasana map tiap frame. */
  atur(warna: THREE.Color, tebal: number, buka: number) { this.c.uWarna.value.copy(warna); this.u.uTebal.value = tebal; this.u.uBuka.value = buka; }
  /** di hutan tiangnya lebih tipis: banyak daun yang harus tetap terbaca. */
  redup(k: number) { this.c.uWarna.value.multiplyScalar(k); }
  setSize(w: number, h: number) { const k = Math.min(hemat(0.38, 0.5), 560 / h), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)); this.a.setSize(W, H); this.b.setSize(W, H); this.hal.uTexel.value.set(1 / W, 1 / H); this.c.uTexel.value.set(1 / W, 1 / H); }
  render(r: THREE.WebGLRenderer, masuk: THREE.WebGLRenderTarget, keluar: THREE.WebGLRenderTarget) {
    const u = this.u, k = this.kam, L = this.lampu; k.getWorldPosition(u.uKam.value); u.uBalik.value.multiplyMatrices(k.matrixWorld, k.projectionMatrixInverse); u.uMatahari.value.copy(L.shadow.matrix); u.uBayang.value = L.shadow.map?.depthTexture ?? null;
    u.uLampu.value.copy(L.position); this.c.uDekat.value.set(k.near, k.far);
    const lukis = (m: THREE.ShaderMaterial, ke: THREE.WebGLRenderTarget | null) => { this.fullscreenMaterial = m; r.setRenderTarget(ke); r.render(this.scene, this.camera); };
    lukis(this.jalan, this.a); this.hal.tSinar.value = this.a.texture; lukis(this.halus, this.b);
    this.c.tGambar.value = masuk.texture; this.c.tSinar.value = this.b.texture; lukis(this.satu, this.renderToScreen ? null : keluar);
  }
  /** titik acak di dalam sorot yang dekat dengan `f`, untuk debu yang berkilau; kosong kalau tidak ada. */
  debu(f: THREE.Vector3): THREE.Vector3 | undefined {
    const D = this.u.uAlas.value.filter((a) => Math.hypot(a.x - f.x, a.z - f.z) < 13); if (!D.length) return; const a = D[Math.floor(Math.random() * D.length)], p = new THREE.Vector3(a.x, a.y, a.z), r = a.w * 0.8 * Math.sqrt(Math.random()), s = Math.random() * 6.283;
    return p.addScaledVector(this.lampu.position.clone().sub(p).normalize(), 0.3 + Math.random() * 6).add(new THREE.Vector3(Math.cos(s) * r, 0, Math.sin(s) * r));
  }
  dispose() { this.a.dispose(); this.b.dispose(); for (const m of [this.jalan, this.halus, this.satu]) m.dispose(); super.dispose(); }
}

/** SHADER PIKSEL 3D, khusus Kartu Suci. Tekniknya mengikuti "3D Pixel Art Rendering" (David Holland, davidhol.land), disesuaikan untuk satu benda saja:
 *  1. Kartunya dirender dulu ke kisi kasar yang sejajar layar, bukan ditempeli gambar berkotak. Jadi pikselnya tetap tegak dan rapi walau kartunya miring atau berputar.
 *  2. Kisinya dikunci ke pusat kartu, dan jumlah pikselnya mengikuti tinggi kartu. Kartu yang melayang atau membesar tidak membuat pikselnya merayap.
 *  3. Cahayanya bertingkat (toon), dihitung di kartuSuci.ts.
 *  4. Garis tepi satu piksel: gelap di siluet dan di kaki ukiran, terang di rusuk cembung yang menghadap lampu. Hanya empat tetangga yang diperiksa, jadi garisnya tidak pernah menebal.
 *  Hanya isi `badan` kartu yang lewat sini. Benda lain di layar tidak tersentuh. */
import * as THREE from "three";

/** lapisan kamera khusus: benda di lapisan ini hanya dilihat kamera piksel. */
export const LAPIS_PIKSEL = 5;
/** jenis permukaan yang ditulis ke tekstur data. */
export const JENIS = { batu: 1, logam: 2, cahaya: 3, sisi: 4 };
const LEBAR = 1024, TINGGI = 640;
/** jumlah piksel setinggi kartu yang boleh dipakai: bertingkat, supaya kisinya tidak berubah-ubah saat kamera bergeser sedikit. */
const TAHAP = [42, 63, 84, 105, 126, 147, 168, 196, 224, 252, 294, 336, 378];

const layarV = "varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
let alat: { lukis: THREE.WebGLRenderTarget; jadi: THREE.WebGLRenderTarget; kam: THREE.PerspectiveCamera; tepi: THREE.Mesh; panggung: THREE.Scene; datar: THREE.Camera; u: Record<string, THREE.IUniform> } | undefined;
function siapkan() {
  if (alat) return alat;
  const o = { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false } as const, dalam = new THREE.DepthTexture(LEBAR, TINGGI, THREE.FloatType); dalam.minFilter = dalam.magFilter = THREE.NearestFilter;
  const lukis = new THREE.WebGLRenderTarget(LEBAR, TINGGI, { ...o, count: 2, depthTexture: dalam }), jadi = new THREE.WebGLRenderTarget(LEBAR, TINGGI, { ...o, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  const kam = new THREE.PerspectiveCamera(); kam.matrixAutoUpdate = kam.matrixWorldAutoUpdate = false; kam.layers.set(LAPIS_PIKSEL);
  const u = { warna: { value: lukis.textures[0] }, data: { value: lukis.textures[1] }, dalam: { value: dalam }, uKisi: { value: new THREE.Vector2() }, uDekat: { value: new THREE.Vector2() }, uSatuan: { value: 1 }, uRapat: { value: 1 } };
  const tepi = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: layarV, fragmentShader: `varying vec2 u; uniform sampler2D warna, data; uniform highp sampler2D dalam; uniform vec2 uKisi, uDekat; uniform float uSatuan, uRapat;
    float jauh(ivec2 p){ float z = texelFetch(dalam, p, 0).r * 2.0 - 1.0; return 2.0 * uDekat.x * uDekat.y / (uDekat.y + uDekat.x - z * (uDekat.y - uDekat.x)); }
    void main(){ ivec2 p = ivec2(gl_FragCoord.xy), K = ivec2(uKisi); vec4 c = texelFetch(warna, p, 0), d = texelFetch(data, p, 0); if (c.a < 0.5) { gl_FragColor = vec4(0.0); return; }
      vec3 w = c.rgb; float z = jauh(p), siluet = 0.0, kaki = 0.0, rusuk = 0.0; vec3 n = vec3(d.xy, sqrt(max(0.0, 1.0 - dot(d.xy, d.xy))));
      for (int i = 0; i < 4; i++) { ivec2 g = i == 0 ? ivec2(0, 1) : i == 1 ? ivec2(-1, 0) : i == 2 ? ivec2(1, 0) : ivec2(0, -1), q = p + g; bool ada = q.x >= 0 && q.y >= 0 && q.x < K.x && q.y < K.y; vec4 a = ada ? texelFetch(warna, q, 0) : vec4(0.0), e = ada ? texelFetch(data, q, 0) : vec4(0.0); float terang = i < 2 ? 1.0 : 0.0; // atas dan kiri = arah lampu
        if (a.a < 0.5) { siluet = 1.0; continue; } float dz = (z - jauh(q)) / uSatuan;
        if (dz > 2.6) siluet = 1.0; // ada bagian lain yang melintas di depannya
        // ukiran: \`e.z\` = tinggi pahatan dalam satuan kartu. Yang lebih rendah mendapat garis gelap di kakinya, yang lebih tinggi mendapat garis terang di rusuknya
        float beda = e.z - d.z; if (abs(dz) < 2.6) { if (beda > 1.15) kaki = max(kaki, mix(0.62, 1.0, terang)); if (-beda > 0.75) rusuk = max(rusuk, terang * smoothstep(0.75, 1.6, -beda)); }
        vec3 m = vec3(e.xy, sqrt(max(0.0, 1.0 - dot(e.xy, e.xy)))); float cembung = dot(m - n, vec3(vec2(g), 0.0)); if (terang > 0.5 && abs(dz) < 1.2 && cembung > 0.42 && n.z > m.z - 0.02) rusuk = max(rusuk, smoothstep(0.42, 0.8, cembung) * 0.8); }
      if (d.w > ${JENIS.cahaya - 0.5} && d.w < ${JENIS.cahaya + 0.5}) { gl_FragColor = c; return; }
      float l = dot(w, vec3(0.3, 0.59, 0.11)); vec3 gelap = w * vec3(0.24, 0.27, 0.36) + vec3(0.002, 0.004, 0.007), sorot = w * (d.w > 1.5 && d.w < 2.5 ? vec3(2.0, 1.75, 1.45) : vec3(1.6, 1.56, 1.42)) + vec3(0.012, 0.011, 0.008);
      w = mix(w, sorot, rusuk * smoothstep(0.02, 0.12, l)); w = mix(w, gelap, max(siluet * 0.92, kaki * 0.8)); gl_FragColor = vec4(w, 1.0); }` })); tepi.frustumCulled = false;
  const panggung = new THREE.Scene(); panggung.add(tepi); panggung.matrixWorldAutoUpdate = false; return (alat = { lukis, jadi, kam, tepi, panggung, datar: new THREE.Camera(), u });
}

const A = new THREE.Vector3(), B = new THREE.Vector4(), UK = new THREE.Vector2(), WARNA = new THREE.Color(), VP = new THREE.Vector4(), GT = new THREE.Vector4();
/** bidang tempat hasilnya ditampilkan. Ditaruh sejajar `badan` di grup kartu; ukurannya di layar dihitung sendiri tiap bingkai. */
export class LayarPiksel {
  m: THREE.Mesh; private n = 0; private u = { peta: { value: null as THREE.Texture | null }, dalam: { value: null as THREE.Texture | null }, uKotak: { value: new THREE.Vector4() }, uKisi: { value: new THREE.Vector2(1, 1) }, uUkuran: { value: new THREE.Vector2(LEBAR, TINGGI) }, uPx: { value: 1 } };
  /** `setengah` = setengah ukuran kotak pembungkus kartu; `hambur()` = benar bila isinya bisa berhamburan keluar kotak itu. */
  constructor(private badan: THREE.Object3D, private tinggi: number, private setengah: THREE.Vector3, private hambur: () => boolean) {
    const mat = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, premultipliedAlpha: true, vertexShader: "uniform vec4 uKotak; varying vec2 u; void main(){ u = uv; gl_Position = vec4(mix(uKotak.xy, uKotak.zw, uv), 0.0, 1.0); }",
      fragmentShader: `varying vec2 u; uniform sampler2D peta; uniform highp sampler2D dalam; uniform vec2 uKisi, uUkuran; uniform float uPx;
        void main(){ vec2 t = u * uKisi; ivec2 p = ivec2(clamp(floor(t), vec2(0.0), uKisi - 1.0)); if (texelFetch(peta, p, 0).a < 0.5) discard;
          // tepi tiap piksel dihaluskan selebar satu titik layar, jadi semua piksel tampak sama besar saat kartunya bergerak pelan
          vec2 s = floor(t + 0.5), q = s + clamp((t - s) * uPx, -0.5, 0.5); q = clamp(q, vec2(0.5), uKisi - 0.5); gl_FragColor = texture2D(peta, q / uUkuran); gl_FragDepth = texelFetch(dalam, p, 0).r; }` });
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); this.m.frustumCulled = false; this.m.onBeforeRender = (r, _s, k) => this.gambar(r, k as THREE.PerspectiveCamera);
  }
  private gambar(r: THREE.WebGLRenderer, cam: THREE.PerspectiveCamera) {
    const T = siapkan(), { kam, u } = T, sasaran = r.getRenderTarget(), badan = this.badan, E = badan.matrixWorld.elements, skala = Math.hypot(E[4], E[5], E[6]); if (sasaran) UK.set(sasaran.width, sasaran.height); else r.getDrawingBufferSize(UK); const W = UK.x, H = UK.y;
    this.u.uKotak.value.set(2, 2, 2, 2); this.u.peta.value = T.jadi.texture; this.u.dalam.value = T.lukis.depthTexture; if (skala < 1e-4) return;
    const proyeksi = (x: number, y: number, z: number) => { A.set(x, y, z).applyMatrix4(badan.matrixWorld).applyMatrix4(cam.matrixWorldInverse); B.set(A.x, A.y, A.z, 1).applyMatrix4(cam.projectionMatrix); return B; };
    proyeksi(0, 0, 0); const lebar = this.hambur(); if (B.w <= cam.near) { if (!lebar) return; B.set(0, 0, 0, 1); } const cx = (B.x / B.w * 0.5 + 0.5) * W, cy = (B.y / B.w * 0.5 + 0.5) * H, tp = (this.tinggi * skala * cam.projectionMatrix.elements[5] * 0.5 * H) / B.w;
    // satu piksel kira-kira 1/360 tinggi layar; kartu yang jauh memakai piksel lebih halus supaya ukirannya tetap terbaca
    const px0 = Math.max(H / 720, Math.min(H / 360, tp / 96)), ingin = tp / px0; if (!this.n || (!lebar && (ingin > this.n * 1.16 || ingin < this.n * 0.84))) this.n = TAHAP.reduce((a, b) => (Math.abs(b - ingin) < Math.abs(a - ingin) ? b : a));
    let px = lebar ? H / 360 : tp / this.n, ex = 0, ey = 0, penuh = lebar; const S = this.setengah; for (let i = 0; i < 8 && !penuh; i++) { proyeksi(i & 1 ? S.x : -S.x, i & 2 ? S.y : -S.y, i & 4 ? S.z : -S.z); if (B.w <= cam.near) penuh = true; else { ex = Math.max(ex, Math.abs((B.x / B.w * 0.5 + 0.5) * W - cx)); ey = Math.max(ey, Math.abs((B.y / B.w * 0.5 + 0.5) * H - cy)); } } if (penuh) { ex = W + Math.abs(cx); ey = H + Math.abs(cy); }
    px = Math.max(px, Math.min(W, 2 * ex) / (LEBAR - 4), Math.min(H, 2 * ey) / (TINGGI - 4)); const i0 = Math.max(Math.floor(-ex / px) - 1, Math.floor(-cx / px)), i1 = Math.min(Math.ceil(ex / px) + 1, Math.ceil((W - cx) / px)), j0 = Math.max(Math.floor(-ey / px) - 1, Math.floor(-cy / px)), j1 = Math.min(Math.ceil(ey / px) + 1, Math.ceil((H - cy) / px)), nx = Math.min(LEBAR, i1 - i0), ny = Math.min(TINGGI, j1 - j0); if (nx < 1 || ny < 1) return;
    const x0 = cx + i0 * px, y0 = cy + j0 * px, x1 = x0 + nx * px, y1 = y0 + ny * px, sx = W / (x1 - x0), sy = H / (y1 - y0), tx = -((x0 + x1) / W - 1) * sx, ty = -((y0 + y1) / H - 1) * sy;
    kam.matrixWorld.copy(cam.matrixWorld); kam.matrixWorldInverse.copy(cam.matrixWorldInverse); kam.projectionMatrix.set(sx, 0, 0, tx, 0, sy, 0, ty, 0, 0, 1, 0, 0, 0, 0, 1).multiply(cam.projectionMatrix); kam.projectionMatrixInverse.copy(kam.projectionMatrix).invert(); kam.near = cam.near; kam.far = cam.far;
    // gambar terpisah di tengah gambar utama: keadaannya disimpan lalu dikembalikan persis
    const otomatis = r.autoClear, bayang = r.shadowMap.autoUpdate, xr = r.xr.enabled, al = r.getClearAlpha(); r.getClearColor(WARNA); r.getViewport(VP); r.getScissor(GT); const gunting = r.getScissorTest(); r.xr.enabled = r.shadowMap.autoUpdate = r.autoClear = false; r.setClearColor(0x000000, 0);
    for (const t of [T.lukis, T.jadi]) { t.viewport.set(0, 0, nx, ny); t.scissor.set(0, 0, nx, ny); t.scissorTest = true; }
    r.setRenderTarget(T.lukis); r.clear(true, true, false); r.render(badan, kam);
    u.uKisi.value.set(nx, ny); u.uDekat.value.set(cam.near, cam.far); u.uSatuan.value = (this.tinggi * skala) / 84; r.setRenderTarget(T.jadi); r.render(T.panggung, T.datar);
    r.setRenderTarget(sasaran); r.setClearColor(WARNA, al); r.autoClear = otomatis; r.shadowMap.autoUpdate = bayang; r.xr.enabled = xr; if (!sasaran) { r.setViewport(VP); r.setScissor(GT); r.setScissorTest(gunting); }
    this.u.uKotak.value.set((x0 / W) * 2 - 1, (y0 / H) * 2 - 1, (x1 / W) * 2 - 1, (y1 / H) * 2 - 1); this.u.uKisi.value.set(nx, ny); this.u.uPx.value = px;
  }
}

import * as THREE from "three";
import { BlendFunction, BloomEffect, DepthOfFieldEffect, Effect, EffectAttribute, EffectComposer, EffectPass, RenderPass, CopyPass, type Pass } from "postprocessing";
import { KacaPass } from "./kaca";

const lens = /* glsl */ `
uniform float uBlur, uCA; uniform vec2 uCenter; uniform vec4 uShock; uniform float uAspect; uniform sampler2D uWarp; uniform float uWarpOn;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 q = uv;
  if (uShock.w > 0.0) {
    vec2 d = (uv - uShock.xy) * vec2(uAspect, 1.0); float r = length(d);
    float w = smoothstep(0.14, 0.0, abs(r - uShock.z));
    q -= normalize(d + 1e-5) / vec2(uAspect, 1.0) * w * uShock.w;
  }
  if (uWarpOn > 0.5) q -= texture2D(uWarp, uv).rg / vec2(uAspect, 1.0);
  vec2 dir = q - uCenter;
  vec3 c = vec3(0.0);
  if (uBlur > 0.002) {
    float j = fract(sin(dot(uv, vec2(12.9898, 78.233))) * 43758.5453);
    for (int i = 0; i < 12; i++) {
      float k = 1.0 - uBlur * (float(i) + j) / 12.0;
      vec2 p = uCenter + dir * k;
      c.r += texture2D(inputBuffer, p + dir * uCA).r; c.g += texture2D(inputBuffer, p).g; c.b += texture2D(inputBuffer, p - dir * uCA).b;
    }
    c /= 12.0;
  } else c = vec3(texture2D(inputBuffer, q + dir * uCA).r, texture2D(inputBuffer, q).g, texture2D(inputBuffer, q - dir * uCA).b);
  outputColor = vec4(c, inputColor.a);
}`;
class LensEffect extends Effect {
  constructor() {
    super("LensEffect", lens, {
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map<string, THREE.Uniform>([["uBlur", new THREE.Uniform(0)], ["uCA", new THREE.Uniform(0.0012)], ["uCenter", new THREE.Uniform(new THREE.Vector2(0.5, 0.5))], ["uShock", new THREE.Uniform(new THREE.Vector4(0.5, 0.5, 0, 0))], ["uAspect", new THREE.Uniform(1)], ["uWarp", new THREE.Uniform(null)], ["uWarpOn", new THREE.Uniform(0)]]),
    });
  }
}

/** tilt-shift: pita tajam mendatar mengikuti pemain, atas dan bawahnya mengabur bertahap. Dua lintasan (mendatar, tegak) supaya halus. */
const miring = /* glsl */ `
uniform float uKuat, uPusat, uTajam, uLuas; uniform vec2 uArah;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  float d = uv.y - uPusat, k = smoothstep(uTajam, uTajam + uLuas, abs(d)) * uKuat * (d < 0.0 ? 1.12 : 1.0);
  if (k < 0.01) { outputColor = inputColor; return; }
  vec3 s = vec3(0.0); float w = 0.0;
  for (int i = -8; i <= 8; i++) { float x = float(i) / 8.0, g = exp(-x * x * 2.2); vec3 c = min(texture2D(inputBuffer, uv + uArah * x * k).rgb, vec3(7.0)); g *= 1.0 + dot(c, vec3(0.12)); s += c * g; w += g; }
  outputColor = vec4(s / w, inputColor.a);
}`;
class MiringEffect extends Effect {
  constructor() {
    super("MiringEffect", miring, { attributes: EffectAttribute.CONVOLUTION, uniforms: new Map<string, THREE.Uniform>([["uKuat", new THREE.Uniform(0)], ["uPusat", new THREE.Uniform(0.5)], ["uTajam", new THREE.Uniform(0.13)], ["uLuas", new THREE.Uniform(0.34)], ["uArah", new THREE.Uniform(new THREE.Vector2())]]) });
  }
}

const grade = /* glsl */ `
uniform vec4 uFlash; uniform float uImpact, uSat, uVig, uLines, uT, uAsp; uniform vec3 uShadow, uHigh; uniform vec2 uLc; uniform vec4 uSinar; uniform float uKontras;
// kompresi per kanal: palet sprite utuh di bawah 0.6, api bergeser ke kuning (bukan pink)
vec3 curve(vec3 c){ const float a = 0.6; vec3 x = max(c - a, 0.0); return min(c, vec3(a)) + (1.0 - a) * (1.0 - exp(-x / 0.95)); }
vec3 film(vec3 c){ float m = max(max(c.r, c.g), max(c.b, 1e-4)); vec3 hue = c * (curve(vec3(m)).r / m); return mix(hue, curve(c), 0.24 + 0.5 * smoothstep(1.6, 7.0, m)); }
float h1(float p){ return fract(sin(p * 127.1) * 43758.5453); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 q = inputColor.rgb;
  // cahaya sore merembes dari sudut kiri atas
  if (uSinar.a > 0.0) { vec2 s = (uv - vec2(-0.08, 1.12)) * vec2(0.82, 1.0); float a = atan(s.y, s.x); q += uSinar.rgb * uSinar.a * pow(max(0.0, 1.0 - length(s) * 0.86), 1.7) * (0.8 + 0.2 * sin(a * 23.0 + uT * 0.21) * sin(a * 11.0 - uT * 0.16)); }
  vec3 c = film(q);
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, uSat);
  c += uShadow * (1.0 - smoothstep(0.0, 0.45, l)) + uHigh * smoothstep(0.35, 1.0, l);
  c = mix(c, c * c * (3.0 - 2.0 * c), uKontras);
  vec2 v = (uv - 0.5) * vec2(1.0, 0.92);
  c *= 1.0 - smoothstep(0.32, 0.86, length(v)) * uVig;
  if (uLines > 0.001) {
    vec2 d = (uv - uLc) * vec2(uAsp, 1.0); float a = atan(d.y, d.x) / 6.2831853, r = length(d);
    float seg = floor(a * 130.0), t = floor(uT * 24.0);
    float s = h1(seg + t * 17.0), len = 0.34 + h1(seg * 3.1 + t * 5.0) * 0.5;
    float ln = step(0.72, s) * smoothstep(len, len + 0.25, r) * smoothstep(0.5, 0.1, abs(fract(a * 130.0) - 0.5));
    c = mix(c, vec3(1.0, 0.97, 0.9), ln * uLines);
  }
  if (uImpact > 0.5) {
    float b = step(0.36, l);
    c = uImpact < 1.5 ? vec3(b) : mix(vec3(1.0, 0.95, 0.85), vec3(0.09, 0.02, 0.05), b);
  }
  c = mix(c, uFlash.rgb, uFlash.a);
  c += (fract(sin(dot(uv + fract(uT), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.008;
  outputColor = vec4(c, inputColor.a);
}`;
class GradeEffect extends Effect {
  constructor() {
    super("GradeEffect", grade, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform>([
        ["uFlash", new THREE.Uniform(new THREE.Vector4(1, 1, 1, 0))], ["uImpact", new THREE.Uniform(0)], ["uSat", new THREE.Uniform(1.1)], ["uVig", new THREE.Uniform(0.62)],
        ["uLines", new THREE.Uniform(0)], ["uT", new THREE.Uniform(0)], ["uAsp", new THREE.Uniform(1)], ["uLc", new THREE.Uniform(new THREE.Vector2(0.5, 0.5))],
        ["uKontras", new THREE.Uniform(0.35)], ["uSinar", new THREE.Uniform(new THREE.Vector4(1, 0.8, 0.5, 0))], ["uShadow", new THREE.Uniform(new THREE.Color(0.012, 0.008, 0.035))], ["uHigh", new THREE.Uniform(new THREE.Color(0.03, 0.014, -0.015))],
      ]),
    });
  }
}

export class Post {
  composer: EffectComposer;
  dof: DepthOfFieldEffect;
  bloom: BloomEffect;
  private lens = new LensEffect();
  private grade = new GradeEffect();
  /** nilai yang diubah oleh adegan. */
  blur = 0; ca = 0; lines = 0; impact = 0; sat = 1.1; vig = 0.62;
  center = new THREE.Vector2(0.5, 0.5);
  flash = new THREE.Vector4(1, 1, 1, 0);
  shock = { x: 0.5, y: 0.5, r: 0, k: 0 };
  /** adegan berisi bidang distorsi; dirender ke tekstur kecil hanya saat ada isinya. */
  warp?: { scene: THREE.Scene; on: () => boolean };
  /** tilt-shift; kuat 0 = lintasannya dilewati sama sekali (duel). */
  tilt = { kuat: 0, pusat: 0.5, tajam: 0.13, luas: 0.34, jari: 0.021 };
  /** rona map: bayangan, sorotan, dan cahaya sudut. Kosong = rona duel. */
  rona?: { gelap: THREE.Color; terang: THREE.Color; sinar: THREE.Vector4; bloom: number; kontras: number };
  private miring = [new MiringEffect(), new MiringEffect()]; private lintasMiring: EffectPass[] = []; private simpan = new CopyPass();
  /** transisi map ke duel: gambar terakhir map jadi kaca yang dihantam sampai pecah. */
  kaca = new KacaPass(() => this.simpan.texture); private asp = 1;
  private bawaan = { gelap: new THREE.Color(0.012, 0.008, 0.035), terang: new THREE.Color(0.03, 0.014, -0.015), sinar: new THREE.Vector4(1, 0.8, 0.5, 0), bloom: 0.7, kontras: 0.35 };
  private rt = new THREE.WebGLRenderTarget(64, 36, { type: THREE.HalfFloatType, depthBuffer: false });

  constructor(private renderer: THREE.WebGLRenderer, scene: THREE.Scene, private camera: THREE.PerspectiveCamera) {
    this.composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 4 });
    this.composer.addPass(new RenderPass(scene, camera));
    this.dof = new DepthOfFieldEffect(camera, { focusDistance: 15, focusRange: 9, bokehScale: 3.2, resolutionScale: 0.6 });
    this.composer.addPass(new EffectPass(camera, this.dof));
    this.bloom = new BloomEffect({ intensity: 0.7, luminanceThreshold: 1.0, luminanceSmoothing: 0.3, mipmapBlur: true, radius: 0.72 });
    // satu titik rusak (NaN atau tak hingga) tidak boleh menyebar lewat bloom dan menghitamkan layar: dibuang sebelum dikaburkan
    const terang = this.bloom.luminancePass.fullscreenMaterial as THREE.ShaderMaterial, asal = "vec4 texel=texture2D(inputBuffer,vUv);"; if (terang.fragmentShader.includes(asal)) { terang.fragmentShader = terang.fragmentShader.replace(asal, `${asal}if(any(equal(floatBitsToUint(texel)&uvec4(0x7f800000u),uvec4(0x7f800000u))))texel=vec4(0.0);`); terang.needsUpdate = true; }
    for (const m of this.miring) { const p = new EffectPass(camera, m); p.enabled = false; this.lintasMiring.push(p); this.composer.addPass(p); }
    this.simpan.enabled = false; this.composer.addPass(this.simpan);
    this.composer.addPass(new EffectPass(camera, this.lens)); this.composer.addPass(this.kaca);
    this.composer.addPass(new EffectPass(camera, this.bloom, this.grade));
  }
  /** pindah panggung: duel atau map. */
  panggung(s: THREE.Scene) { this.composer.setMainScene(s); }
  /** lintasan khusus map (godray): disisipkan tepat setelah gambar utama, mati selama duel. */
  private khusus?: Pass;
  sisip(p: Pass) { this.khusus = p; p.enabled = false; this.composer.addPass(p, 1); }
  /** simpan gambar frame berikutnya sebagai kaca yang akan pecah. */
  potret() { this.simpan.enabled = true; }
  /** susun shader kaca sejak masuk map supaya pukulan pertamanya tidak tersendat. */
  private hangat = false;
  hangatkan() { if (this.hangat) return; this.hangat = true; this.kaca.siapkan(this.renderer, this.rt); }
  size(w: number, h: number) {
    // Biarkan CSS mengikuti layar saat diputar. Ukuran tetap membuat posisi bidikan meleset.
    this.composer.setSize(w, h, false);
    this.rt.setSize(Math.round(w / 3), Math.round(h / 3));
    this.lens.uniforms.get("uWarp")!.value = this.rt.texture;
    this.lens.uniforms.get("uAspect")!.value = this.grade.uniforms.get("uAsp")!.value = this.asp = w / h;
  }
  render(t: number, dt: number, focus: number, range: number, bokeh: number) {
    const L = this.lens.uniforms, G = this.grade.uniforms;
    const coc = this.dof.cocMaterial;
    coc.focusDistance = focus;
    coc.focusRange = range;
    this.dof.bokehScale = bokeh;
    L.get("uBlur")!.value = this.blur;
    L.get("uCA")!.value = 0.0012 + this.ca;
    L.get("uCenter")!.value.copy(this.center);
    L.get("uShock")!.value.set(this.shock.x, this.shock.y, this.shock.r, this.shock.k);
    const T = this.tilt, on2 = T.kuat > 0.01;
    this.lintasMiring.forEach((p, i) => {
      p.enabled = on2; if (!on2) return;
      const U = this.miring[i].uniforms; U.get("uKuat")!.value = T.kuat; U.get("uPusat")!.value = T.pusat; U.get("uTajam")!.value = T.tajam; U.get("uLuas")!.value = T.luas;
      U.get("uArah")!.value.set(i ? 0 : T.jari / this.asp, i ? T.jari : 0);
    });
    this.kaca.enabled = this.kaca.hidup;
    if (this.khusus) this.khusus.enabled = !!this.rona && on2;
    const N = this.rona ?? this.bawaan; G.get("uShadow")!.value.copy(N.gelap); G.get("uHigh")!.value.copy(N.terang); G.get("uSinar")!.value.copy(N.sinar); this.bloom.intensity = N.bloom; G.get("uKontras")!.value = N.kontras;
    G.get("uFlash")!.value.copy(this.flash);
    G.get("uImpact")!.value = this.impact;
    G.get("uSat")!.value = this.sat;
    G.get("uVig")!.value = this.vig;
    G.get("uLines")!.value = this.lines;
    G.get("uLc")!.value.copy(this.center);
    G.get("uT")!.value = t % 100;
    const on = !!this.warp?.on();
    L.get("uWarpOn")!.value = on ? 1 : 0;
    if (on) {
      const r = this.renderer, c = new THREE.Color();
      const a = r.getClearAlpha();
      r.getClearColor(c);
      r.setRenderTarget(this.rt); r.setClearColor(0x000000, 0); r.clear();
      r.render(this.warp!.scene, this.camera);
      r.setRenderTarget(null); r.setClearColor(c, a);
    }
    this.composer.render(dt);
    this.simpan.enabled = false;
  }
}

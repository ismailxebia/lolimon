/** MALAM BULAN: lampu panggung padam, langit berbintang terbuka, dan satu-satunya cahaya datang dari bulan. Cahayanya sungguhan: lampu utama arena dipindahkan
 *  ke tempat bulan, jadi bayangan tokoh dan pilarnya jatuh menjauhinya dan ikut bergeser saat ia terbit. Dipakai Mahkota Upas. */
import * as THREE from "three";
import { bahan, lari, PX } from "./embun";
import type { Game } from "./game";
import { gambarDulu } from "./hangat";

const V = THREE.Vector3; type V3 = THREE.Vector3;
const jepit = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), campur = (a: number, b: number, k: number) => a + (b - a) * k, mulus = (a: number, b: number, x: number) => { const t = jepit((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const C = (h: string) => new THREE.Color(h);

/** awan tipis di depan bulan: cahayanya jatuh berbercak lembut, bukan rata seperti lampu sorot. */
let awanTex: THREE.CanvasTexture | undefined;
function teksturAwan() {
  if (awanTex) return awanTex; const S = 512, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, S, S); g.filter = "blur(22px)"; let r = 7; const rd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(70,84,120,${0.25 + rd() * 0.35})`; g.beginPath(); g.ellipse(rd() * S, rd() * S, 50 + rd() * 90, 14 + rd() * 22, -0.35 + rd() * 0.3, 0, 6.3); g.fill(); }
  awanTex = new THREE.CanvasTexture(c); awanTex.colorSpace = THREE.SRGBColorSpace; awanTex.generateMipmaps = false; awanTex.minFilter = THREE.LinearFilter; return awanTex;
}

interface Asal { pos: V3; ke: V3; warna: THREE.Color; map: THREE.Texture | null; decay: number; jarak: number; sudut: number; dekat: number; jauh: number; fill: THREE.Color; isi: V3; arah: V3; kabut: THREE.Color; tebal: number; vig: number }
export class Rembulan {
  /** 0 = siang, 1 = malam penuh. */ malam = 0;
  /** terang cahaya bulan di panggung; baru terasa setelah siangnya padam. */ terang = 0;
  /** letak bulan sekarang. */ letak = new V(0, 6, 9);
  private asal?: Asal; private pindah = false;
  constructor(private g: Game) {}
  /** nyala obor ke-`i`: padam satu per satu ditiup angin, lalu menyala lagi saat malamnya lewat. */
  obor(i: number) { return this.malam <= 0 ? 1 : 1 - mulus(0.12 + i * 0.17, 0.34 + i * 0.17, this.malam); }
  /** dipanggil setelah lampu panggung diatur, sebelum tokoh digambar. */
  update() {
    const { g } = this, n = this.malam; if (n <= 0.001) { if (this.asal) this.padam(); return; }
    const { key, hemi, fill, gate, braziers, arahBayang } = g.arena, luar = !!g.gelanggang?.hidup, kabut = g.scene.fog as THREE.FogExp2;
    const o = (this.asal ??= { pos: key.position.clone(), ke: key.target.position.clone(), warna: key.color.clone(), map: key.map, decay: key.decay, jarak: key.distance, sudut: key.angle, dekat: key.shadow.camera.near, jauh: key.shadow.camera.far, fill: fill.color.clone(), isi: fill.position.clone(), arah: arahBayang.clone(), kabut: kabut.color.clone(), tebal: kabut.density, vig: g.post.vig });
    // siang padam dulu, baru lampu utamanya pindah ke bulan
    const surya = 1 - mulus(0, 0.62, n);
    if (n < 0.62) { if (this.pindah) this.kembali(); key.intensity *= surya; }
    else {
      const ke = new V(0, 0, -0.4 * Math.sign(this.letak.z || 1)), d = this.letak.clone().sub(ke); d.y = Math.max(d.y, 2.6); d.normalize();
      if (!this.pindah) { this.pindah = true; key.map = teksturAwan(); key.color.set(luar ? "#6f98ff" : "#a9c8ff"); key.decay = 0; key.distance = 0; key.angle = luar ? 0.44 : 0.62; key.shadow.camera.near = luar ? 8 : 1.5; key.shadow.camera.far = luar ? 70 : 34; key.shadow.camera.updateProjectionMatrix(); key.target.position.copy(ke); key.target.updateMatrixWorld(); }
      key.position.copy(ke).addScaledVector(d, luar ? 38 : 15); arahBayang.copy(d).negate(); key.intensity = (luar ? 4.4 : 6.4) * this.terang * mulus(0.62, 1, n);
    }
    hemi.intensity = campur(hemi.intensity, luar ? 0.4 : 0.52, n); hemi.color.lerp(C("#39599f"), n); hemi.groundColor.lerp(C("#0d1530"), n); fill.intensity = campur(fill.intensity, 0.5 + 0.35 * this.terang, n); fill.color.copy(o.fill).lerp(C("#6f97ee"), n); // pengisi redup dari seberang bulan: muka tokoh yang membelakanginya tetap terbaca
    fill.position.copy(o.isi).lerp(new V(-this.letak.x * 0.6 + 2, 5, -9 * Math.sign(this.letak.z || 1)), n);
    if (!luar) { gate.intensity *= 1 - 0.7 * n; braziers.forEach((b, i) => { b.light.intensity *= this.obor(i); }); kabut.color.copy(o.kabut); }
    kabut.color.lerp(C("#060c1f"), n); kabut.density = campur(o.tebal, luar ? 0.02 : 0.016, n);
    // rona film malam: bayangan nila, sorotan perak
    const R = g.post.rona ?? { gelap: new THREE.Color(0.012, 0.008, 0.035), terang: new THREE.Color(0.03, 0.014, -0.015), sinar: new THREE.Vector4(1, 0.8, 0.5, 0), bloom: 0.7, kontras: 0.35 }, G = new THREE.Color(), T = new THREE.Color(); G.r = campur(luar ? R.gelap.r : 0.012, -0.004, n); G.g = campur(luar ? R.gelap.g : 0.008, 0.004, n); G.b = campur(luar ? R.gelap.b : 0.035, 0.03, n); T.r = campur(luar ? R.terang.r : 0.03, -0.014, n); T.g = campur(luar ? R.terang.g : 0.014, 0.004, n); T.b = campur(luar ? R.terang.b : -0.015, 0.03, n);
    g.post.rona = { gelap: G, terang: T, sinar: new THREE.Vector4(0, 0, 0, 0), bloom: campur(0.72, 0.62, n), kontras: campur(luar ? 0.42 : 0.35, 0.5, n) }; g.post.vig = campur(o.vig, 0.86, n);
  }
  private kembali() { const o = this.asal!, { key, arahBayang } = this.g.arena; this.pindah = false; key.position.copy(o.pos); key.target.position.copy(o.ke); key.target.updateMatrixWorld(); key.color.copy(o.warna); key.map = o.map; key.decay = o.decay; key.distance = o.jarak; key.angle = o.sudut; key.shadow.camera.near = o.dekat; key.shadow.camera.far = o.jauh; key.shadow.camera.updateProjectionMatrix(); arahBayang.copy(o.arah); }
  /** semuanya kembali seperti semula, juga kalau adegannya ditinggalkan di tengah. */
  padam() { this.malam = this.terang = 0; const o = this.asal; if (!o) return; if (this.pindah) this.kembali(); this.asal = undefined; const { g } = this, kabut = g.scene.fog as THREE.FogExp2; g.arena.fill.color.copy(o.fill); g.arena.fill.position.copy(o.isi); kabut.color.copy(o.kabut); kabut.density = o.tebal; g.post.vig = o.vig; g.post.rona = undefined; }
}

/** langit malam yang membuka di balik panggung: bintang berkelip, jalur bima sakti, dan pendar di sekitar bulan. Di candi dinding atas dan langit-langitnya luruh jadi langit. */
export function langitMalam(g: Game, dur: number, ada: () => number) {
  const luar = !!g.gelanggang?.hidup, m = bahan({ side: THREE.BackSide, fog: false, u: { a: { value: 0 }, uB: { value: new V() }, uL: { value: luar ? 1 : 0 }, uS: { value: 0 } }, vs: "varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }", fs: /* glsl */ `varying vec3 vP; uniform vec3 uB; uniform float a, uL, uS;
    void main(){ vec3 d = normalize(vP - vec3(0.0, 1.2, 0.0)); float el = clamp(d.y, 0.0, 1.0), dekat = max(dot(d, normalize(uB - vec3(0.0, 1.2, 0.0))), 0.0);
      vec3 c = mix(vec3(0.020, 0.046, 0.115), vec3(0.004, 0.008, 0.034), smoothstep(0.02, 0.75, el)); c += vec3(0.05, 0.115, 0.23) * (pow(dekat, 7.0) * 0.75 + pow(dekat, 2.0) * 0.16) * uS;
      float jalur = dot(d, normalize(vec3(0.55, 0.62, -0.3))), kabut = n3(d * 4.0 + 3.0) * 0.6 + n3(d * 11.0) * 0.4, bima = exp(-jalur * jalur * 16.0) * smoothstep(0.3, 0.8, kabut); c += mix(vec3(0.03, 0.055, 0.14), vec3(0.085, 0.06, 0.15), n3(d * 2.6)) * bima * 0.8;
      for (int i = 0; i < 2; i++) { float s = i == 0 ? 46.0 : 88.0; vec3 p = d * s, id = floor(p); float h = h3(id + float(i) * 17.0); if (h > (i == 0 ? 0.985 : 0.978 - bima * 0.03)) { vec3 o = fract(p) - 0.5 - (vec3(h3(id + 3.1), h3(id + 5.7), h3(id + 9.2)) - 0.5) * 0.5; float r = length(o), kelip = 0.62 + 0.38 * sin(uT * (1.2 + h3(id + 2.0) * 3.0) + h * 900.0), b = step(r, i == 0 ? 0.15 : 0.17); c += mix(vec3(0.6, 0.78, 1.0), vec3(1.0, 0.93, 0.82), step(0.75, h3(id + 8.0))) * b * kelip * (i == 0 ? 1.25 : 0.5) * smoothstep(0.02, 0.2, el); } }
      float al = a * (uL > 0.5 ? smoothstep(-0.02, 0.14, d.y) : smoothstep(1.4, 5.0, vP.y + (n3(d * 7.0 + vec3(0.0, uT * 0.1, 0.0)) - 0.5) * 2.6)); if (al < 0.004) discard; gl_FragColor = vec4(c, al); }` });
  const q = new THREE.Mesh(luar ? new THREE.SphereGeometry(23.5, 40, 24) : new THREE.BoxGeometry(23.1, 9.5, 26.1), m); q.position.y = luar ? 0 : 4.8; q.frustumCulled = false; q.renderOrder = -4;
  return lari(g, dur, () => { m.uniforms.a.value = ada(); m.uniforms.uT.value = g.time; m.uniforms.uB.value.copy(g.rembulan.letak); m.uniforms.uS.value = g.rembulan.terang; }, q, () => { q.geometry.dispose(); m.dispose(); });
}

/** bulan purnama berjari-jari `R`: laut gelap dan kawahnya terlihat, tepinya berpendar, awan tipis lewat di depannya. `beku()` menumbuhkan pakis es dari tepinya, `denyut()` menguatkan pendarnya. */
export function bulan(g: Game, R: number, dur: number, o: { ada: () => number; beku?: () => number; denyut?: () => number }) {
  const L = 4.4, m = bahan({ blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, u: { uJ: { value: R }, a: { value: 0 }, k: { value: 0 }, d: { value: 0 } }, vs: `varying vec2 vU; void main(){ vU = position.xy * ${(L * 2).toFixed(1)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`, fs: /* glsl */ `varying vec2 vU; uniform float uJ, a, k, d;
    float fbm(vec2 p){ return n2(p) * 0.5 + n2(p * 2.1 + 5.3) * 0.28 + n2(p * 4.3 + 1.7) * 0.15 + n2(p * 8.9) * 0.07; }
    vec2 kawah(vec2 p, vec2 c, float r){ vec2 e = (p - c) / r; float l = length(e), sisi = dot(e, vec2(-0.66, 0.6)) / max(l, 0.01); return vec2(l < 0.82 ? -0.10 - 0.10 * sisi : l < 1.12 ? 0.16 * sisi + 0.05 : 0.0, l > 1.0 ? smoothstep(4.6, 1.0, l) : 0.0); }
    void main(){ float G = uJ * ${PX}.0; vec2 q = (floor(vU * G) + 0.5) / G; float r = length(q), w = atan(q.y, q.x);
      // awan: lapisan mendatar yang terus hanyut; saat bulan terbit ia menyibak
      vec2 aw = vec2(q.x * 0.42 + uT * 0.05, q.y * 1.7 + 2.0); float awan = fbm(aw) * 0.7 + fbm(aw * 2.3 + vec2(uT * 0.04, 4.0)) * 0.3, tutup = smoothstep(0.5 + 0.12 * a, 0.72 + 0.1 * a, awan + (1.0 - a) * 0.34 - q.y * 0.045); tutup = floor(tutup * 6.0 + 0.5) / 6.0;
      // pendar: turun lembut dari tepi, dengan berkas halus yang memancar dan bernapas
      float jauh = max(r - 1.0, 0.0), berkas = n2(vec2(cos(w), sin(w)) * 5.0 + uT * 0.03) * 0.6 + n2(vec2(cos(w), sin(w)) * 13.0 - uT * 0.05) * 0.4, pendar = 0.62 * exp(-jauh * 5.0) + (0.26 + 0.12 * d) * exp(-jauh * 1.45) * (0.7 + 0.6 * berkas) ; pendar *= smoothstep(${(L - 0.1).toFixed(1)}, 1.6, r) * (1.0 + 0.7 * d);
      vec3 cahaya = mix(vec3(0.20, 0.42, 0.95), vec3(0.62, 0.82, 1.0), exp(-jauh * 3.0)) * pendar * a; vec3 c = vec3(0.0); float al = 0.0;
      if (r < 1.0) { float z = sqrt(1.0 - r * r); vec2 s = q / (0.62 + 0.38 * z); // permukaan bola: polanya memadat ke tepi
        float laut = smoothstep(0.44, 0.60, fbm(s * 1.55 + vec2(2.6, 7.1)) + 0.10 * smoothstep(0.75, 0.1, length(s - vec2(-0.32, 0.26))) - 0.12 * smoothstep(0.3, 1.0, -s.y)), t = 0.93 - 0.36 * laut + (fbm(s * 5.5) - 0.5) * 0.22;
        vec2 b = kawah(s, vec2(0.10, -0.62), 0.085) * vec2(1.3, 1.0), e = s - vec2(0.10, -0.62); float sinar = smoothstep(0.62, 0.9, n2(vec2(atan(e.y, e.x) * 5.0, 3.0))) * smoothstep(1.15, 0.1, length(e)); t += b.x + sinar * 0.16;
        t += kawah(s, vec2(-0.55, -0.1), 0.10).x + kawah(s, vec2(0.46, 0.36), 0.12).x + kawah(s, vec2(-0.28, -0.42), 0.13).x + kawah(s, vec2(0.60, -0.20), 0.075).x + kawah(s, vec2(-0.12, 0.70), 0.08).x + kawah(s, vec2(0.30, -0.28), 0.06).x + kawah(s, vec2(-0.72, 0.30), 0.06).x + kawah(s, vec2(0.18, 0.10), 0.05).x + kawah(s, vec2(-0.05, -0.22), 0.045).x;
        float n = dot(vec3(q, z), normalize(vec3(-0.42, 0.46, 0.78))); t *= 0.42 + 0.62 * smoothstep(-0.12, 0.72, n); t = floor(clamp(t, 0.0, 1.1) * 13.0 + 0.5) / 13.0;
        c = mix(vec3(0.10, 0.17, 0.38), mix(vec3(0.46, 0.62, 0.92), vec3(1.0, 0.99, 0.95), smoothstep(0.45, 0.95, t)), smoothstep(0.08, 0.6, t)) * (0.52 + 0.54 * t) * (1.0 + 0.16 * d); c += vec3(0.30, 0.55, 1.0) * pow(r, 9.0) * 0.42;
        // pakis es: batang merambat ke tengah, rantingnya miring dan memendek ke ujung
        if (k > 0.01) { float N = 17.0, id = floor((w / 6.28318 + 0.5) * N), x = fract((w / 6.28318 + 0.5) * N) - 0.5, hd = h1(id + 3.0), dalam = k * (0.30 + 0.34 * hd), y = 1.0 - r, ls = abs(x + (n2(vec2(y * 9.0, id)) - 0.5) * 0.12) * r * 6.28318 / N, sisa = 1.0 - y / dalam; if (sisa > 0.0) { float tebal = 0.55 / G + 0.012 * sisa, ranting = fract((y - ls * 0.75) * (15.0 + 5.0 * hd)); if (ls < tebal) c = vec3(0.92, 1.06, 1.16); else if (ranting < 0.26 && ls < 0.15 * sisa * (0.6 + 0.4 * hd)) c = mix(c, vec3(0.62, 0.84, 1.04), 0.8); } }
        al = smoothstep(0.28, 0.7, a); c *= al; }
      // awan menutup sebagian muka bulan, pinggirnya menyala tertembus cahaya
      float perak = tutup * (1.0 - tutup) * 4.0; vec3 ca = vec3(0.035, 0.07, 0.17) + vec3(0.42, 0.62, 0.95) * exp(-jauh * 1.6) * (0.16 + 0.75 * perak); float al2 = tutup * (r < 1.0 ? 0.86 : 0.55 * exp(-jauh * 0.95)) * smoothstep(${(L - 0.2).toFixed(1)}, 2.0, r) * min(1.0, a * 1.6);
      c = c * (1.0 - al2) + ca * al2; al = al + (1.0 - al) * al2 * 0.75; c += cahaya * (1.0 - 0.55 * tutup) * (r < 1.0 ? mix(1.0, 0.16 + 0.3 * pow(r, 6.0), smoothstep(0.28, 0.7, a)) : 1.0); if (max(al, c.b) < 0.003) discard; gl_FragColor = vec4(c, al); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); q.scale.setScalar(R * L * 2); q.frustumCulled = false; q.renderOrder = -1;
  return lari(g, dur, () => { q.position.copy(g.rembulan.letak); q.quaternion.copy(g.camera.quaternion); const u = m.uniforms; u.uT.value = g.time; u.a.value = o.ada(); u.k.value = o.beku?.() ?? 0; u.d.value = o.denyut?.() ?? 0; }, q, () => { q.geometry.dispose(); m.dispose(); });
}

/** satu kipas berkas cahaya dari bulan ke panggung. Tipis: tokohnya tetap terbaca. */
export function sinarBulan(g: Game, ke: V3, lebar: [number, number], dur: number, kuat: () => number) {
  const m = bahan({ blending: THREE.AdditiveBlending, u: { a: { value: 0 }, uA: { value: new V() }, uZ: { value: new V() }, uS: { value: new V() }, uW: { value: new THREE.Vector2(...lebar) } }, vs: "uniform vec3 uA, uZ, uS; uniform vec2 uW; varying vec2 vU; void main(){ float t = position.y + 0.5; vU = vec2(position.x * 2.0, t); gl_Position = projectionMatrix * viewMatrix * vec4(mix(uA, uZ, t) + uS * position.x * mix(uW.x, uW.y, t), 1.0); }", fs: /* glsl */ `varying vec2 vU; uniform float a;
    void main(){ float b = n2(vec2(vU.x * 4.5 + 3.0, uT * 0.10)) * 0.55 + n2(vec2(vU.x * 12.0 - 7.0, uT * 0.16 + 4.0)) * 0.45, debu = 0.72 + 0.56 * n2(vec2(vU.x * 6.0 + uT * 0.05, vU.y * 7.0 - uT * 0.22)); b = smoothstep(0.34, 0.82, b); float t = b * debu * smoothstep(1.0, 0.35, abs(vU.x)) * smoothstep(0.10, 0.36, vU.y) * pow(clamp(1.0 - vU.y, 0.0, 1.0), 0.75) * a; if (t < 0.003) discard; gl_FragColor = vec4(vec3(0.42, 0.66, 1.0) * t, 1.0); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 12, 8), m), sumbu = new V(), mata = new V(), arah = new V(); q.frustumCulled = false; q.renderOrder = 5;
  return lari(g, dur, () => { const u = m.uniforms, L = g.rembulan.letak; g.camera.getWorldPosition(mata); sumbu.copy(ke).sub(L).normalize(); arah.copy(L).lerp(ke, 0.4).sub(mata).normalize(); const sejajar = Math.abs(sumbu.dot(arah)); u.uA.value.copy(L); u.uZ.value.copy(ke); u.uS.value.crossVectors(sumbu, arah).normalize(); u.uT.value = g.time; u.a.value = kuat() * (1 - sejajar ** 4); }, q, () => { q.geometry.dispose(); m.dispose(); });
}

/** merakit shader malam di balik layar muat. */
export function panaskanBulan(g: Game) {
  gambarDulu(g.renderer, g.scene, g.camera, g.post.composer.inputBuffer, () => { const T = 0.02, satu = () => 1, k = g.arena.key, peta = k.map; k.map = teksturAwan(); langitMalam(g, T, satu); bulan(g, 0.3, T, { ada: satu, beku: satu }); sinarBulan(g, new V(0, 0, 0), [1, 2], T, satu); g.fx.update(0.001); return () => { k.map = peta; for (let i = 0; i < 3; i++) g.fx.update(T); }; });
}

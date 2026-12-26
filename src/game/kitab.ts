/** Benda-benda pamungkas Merakara: ekor raksasa dari lembar lontar yang lentur, lingkar cahaya, cermin tinta, dan kitab yang tersusun lembar demi lembar. */
import * as THREE from "three";
import type { Game } from "./game";
import { DERAU, acak, gambar, lontar, sampul, simpan } from "./tinta";

const V = THREE.Vector3;
type V3 = THREE.Vector3;
const TAU = Math.PI * 2;
const PANJANG = 1.38;

/* ---------- lembar lentur ---------- */
/** seperti Kawanan, tapi tiap lembar melengkung, bergetar, dan matanya punya kelopak. */
export class LembarHidup {
  mesh: THREE.InstancedMesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private buka: THREE.InstancedBufferAttribute;
  private gerak: THREE.InstancedBufferAttribute;
  private m = new THREE.Matrix4(); private x = new V(); private y = new V(); private z = new V();
  constructor(private g: Game, public n: number) {
    const geo = new THREE.PlaneGeometry(0.3, PANJANG, 2, 12);
    this.buka = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    this.gerak = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    geo.setAttribute("aBuka", this.buka); geo.setAttribute("aGerak", this.gerak);
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { map: { value: lontar() }, t: { value: 0 }, nyala: { value: 1.5 }, lihat: { value: new THREE.Vector2() }, fokus: { value: 0 }, siang: { value: 0 } },
      vertexShader: `attribute float aBuka; attribute vec4 aGerak; uniform float t; varying vec2 u; varying float b, rd; varying vec3 n;
        void main(){ u = uv; b = aBuka; rd = aGerak.w; float h = uv.y, w = h * 3.4 - t * 6.5 + aGerak.y, G = aGerak.x;
          vec3 p = position; p.z += (aGerak.z * h * h + G * sin(w) * (0.25 + h)) * ${PANJANG.toFixed(2)} + position.x * G * 5.0 * sin(w * 0.7 + 1.0);
          float dz = 2.0 * aGerak.z * h + G * (3.4 * cos(w) * (0.25 + h) + sin(w));
          mat4 W = modelMatrix * instanceMatrix; n = mat3(W) * vec3(-G * 5.0 * sin(w * 0.7 + 1.0), -dz, 1.0); gl_Position = projectionMatrix * viewMatrix * W * vec4(p, 1.0); }`,
      fragmentShader: `uniform sampler2D map; uniform float nyala, fokus, siang; uniform vec2 lihat; varying vec2 u; varying float b, rd; varying vec3 n;
        void main(){ vec2 q = floor(u * vec2(13.0, 60.0)); vec4 c = texture2D(map, vec2(u.x * 0.5, u.y)); if (c.a < 0.5) discard;
          if (fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453) < rd) discard;
          float L = 0.42 + 0.58 * abs(dot(normalize(n), normalize(vec3(-0.45, 0.6, -0.66))));
          // lembar yang matanya masih tertutup tenggelam di gelap ungu, yang terbuka ikut menyala
          vec3 o = c.rgb * L * mix(mix(vec3(0.34, 0.24, 0.62), vec3(0.8, 0.68, 0.6), siang), vec3(0.95, 0.86, 0.9), b);
          if (q.y > 44.5) { vec2 e = vec2((q.x + 0.5) / 13.0 * 2.0 - 1.0, (q.y - 44.5) / 15.0 * 2.0 - 1.0) * 1.04; float r = length(e), lid = b * 0.78, y = e.y + 0.16 * (1.0 - e.x * e.x) * (1.0 - b);
            if (r < 0.7) {
              if (abs(y) < lid) { float ri = length(e - lihat * 0.2), pu = mix(0.24, 0.14, fokus);
                o = length(e - vec2(-0.28, 0.28)) < 0.17 ? vec3(1.6, 1.4, 1.9) : ri < pu ? vec3(0.006, 0.002, 0.012) : (ri < 0.48 ? vec3(0.44, 0.13, 1.0) : vec3(0.2, 0.03, 0.8)) * nyala; }
              else o = abs(abs(y) - lid) < 0.14 ? vec3(0.006, 0.002, 0.012) : vec3(0.03, 0.12, 0.5) * L * (0.55 + b);
            } else if (r < 0.9) o = vec3(0.95, 0.52, 0.06) * (0.3 + 0.8 * b); }
          gl_FragColor = vec4(o, 1.0); }`,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, n);
    this.mesh.frustumCulled = false;
    for (let i = 0; i < n; i++) this.sembunyi(i);
    g.scene.add(this.mesh);
  }
  get u() { return this.mesh.material.uniforms; }
  /** `p` = letak matanya (ujung lembar), `arah` = dari pangkal ke mata, `hadap` = arah mukanya. */
  taruh(i: number, p: V3, arah: V3, hadap: V3, s: number) {
    const { x, y, z } = this;
    y.copy(arah).normalize(); z.copy(hadap).addScaledVector(y, -hadap.dot(y)).normalize(); x.crossVectors(y, z);
    this.m.makeBasis(x.multiplyScalar(s), y.multiplyScalar(s), z.multiplyScalar(s)).setPosition(p.x - y.x * 0.52, p.y - y.y * 0.52, p.z - y.z * 0.52);
    this.mesh.setMatrixAt(i, this.m);
  }
  /** getar = besar ayunan, fase, lentur = lengkung tetap, urai 0..1. */
  sifat(i: number, getar: number, fase: number, lentur: number, urai = 0) { this.gerak.setXYZW(i, getar, fase, lentur, urai); }
  sembunyi(i: number) { this.mesh.setMatrixAt(i, this.m.makeScale(0, 0, 0)); }
  mata(i: number, k: number) { this.buka.setX(i, k); }
  kirim(t: number) { this.u.t.value = t; this.mesh.instanceMatrix.needsUpdate = this.buka.needsUpdate = this.gerak.needsUpdate = true; }
  buang() { this.g.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.dispose(); }
}

/** lima lingkar ekor raksasa: jumlah lembar, jari-jari mata, ukuran. */
export const CINCIN = [{ n: 13, r: 2.1, s: 1.3 }, { n: 18, r: 3.15, s: 1.55 }, { n: 21, r: 4.3, s: 1.8 }, { n: 26, r: 5.5, s: 2.1 }, { n: 29, r: 6.75, s: 2.4 }] as const;
export const SEBAR = 1.84; // setengah bukaan kipas (radian)

/* ---------- lingkar cahaya di belakang ekor ---------- */
export function prabha(g: Game, pos: V3, dur: number, k: () => number, terang: () => number) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, t: { value: 0 }, n: { value: 0 } },
    vertexShader: "varying vec2 u; void main(){ u = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `${DERAU} varying vec2 u; uniform float k, t, n;
      float pita(float r, float at, float w){ return step(abs(r - at), w); }
      void main(){ vec2 p = (floor(u * 150.0) + 0.5) / 150.0; float r = length(p), a = atan(p.x, p.y), R = k * 0.86, d = mod(floor(u.x * 150.0) + floor(u.y * 150.0), 2.0);
        float s = n2(vec2(a * 7.0 + 40.0, t * 0.45)) * 0.6 + n2(vec2(a * 19.0 + 90.0, 7.0 - t * 0.7)) * 0.4;
        float ray = smoothstep(0.42, 0.78, s) * smoothstep(1.0, 0.25, r) * smoothstep(R + 0.2, R - 0.25, r) + 0.5 * smoothstep(R + 0.06, 0.0, r) * k;
        float lv = floor(ray * 5.0 + d * 0.5) / 5.0; vec3 c = mix(vec3(0.2, 0.05, 0.75), vec3(0.75, 0.42, 1.0), lv) * lv * 0.55;
        float g1 = fract(a / 6.2831853 * 64.0 + t * 0.35), g2 = fract(a / 6.2831853 * 36.0 - t * 0.2);
        vec3 emas = vec3(1.0, 0.55, 0.12), ungu = vec3(0.55, 0.22, 1.2);
        c += emas * (pita(r, R + 0.035, 0.0055) + pita(r, R + 0.085, 0.004)) * 0.9 + emas * pita(r, R + 0.06, 0.012) * step(0.45, g1) * 0.65;
        c += ungu * (pita(r, R * 0.5, 0.005) + pita(r, R * 0.5 + 0.04, 0.014) * step(0.6, g2)) * 0.8;
        c *= n * smoothstep(0.0, 0.1, k); if (c.r + c.b < 0.012) discard; gl_FragColor = vec4(c, 1.0); }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(17, 17), mat);
  m.position.copy(pos); m.renderOrder = 0;
  return g.fx.run(dur, (_k, _d, t) => { mat.uniforms.k.value = k(); mat.uniforms.n.value = terang(); mat.uniforms.t.value = t; }, m, () => { m.geometry.dispose(); mat.dispose(); });
}

/* ---------- cermin tinta ---------- */
/** genangan hitam mengilap yang memantulkan ekor raksasa atau kitab terbuka. */
export class Cermin {
  mat: THREE.ShaderMaterial; mesh: THREE.Mesh;
  constructor(private g: Game, pos: V3, public R: number) {
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { R: { value: 0 }, t: { value: 0 }, pudar: { value: 0 }, pusat: { value: new V() }, cin: { value: CINCIN.map(() => new THREE.Vector4()) }, buku: { value: 0 }, bukuZ: { value: -5 }, riak: { value: new THREE.Vector4(0, 0, 0, 0) } },
      vertexShader: "varying vec3 w; varying vec2 p; void main(){ p = position.xy; vec4 q = modelMatrix * vec4(position, 1.0); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }",
      fragmentShader: `${DERAU} varying vec3 w; varying vec2 p; uniform float R, t, pudar, buku, bukuZ; uniform vec3 pusat; uniform vec4 cin[5], riak;
        void main(){ vec2 q = (floor(p * 20.0) + 0.5) / 20.0; float r = length(q), a = atan(q.y, q.x);
          float e = R * (0.84 + 0.22 * n2(vec2(cos(a), sin(a)) * 2.6 + 3.0)) + (n2(q * 2.4) - 0.5) * min(R, 1.6) * 0.5;
          if (r > e || n2(q * 1.9 + 11.0) < pudar) discard;
          // riak: gelombang halus dan satu cincin yang merambat dari Merakara
          float wr = length(w.xz - riak.xy), gl = riak.w * smoothstep(0.9, 0.0, abs(wr - riak.z)) * sin((wr - riak.z) * 9.0);
          vec2 N = (vec2(n2(w.xz * vec2(1.3, 3.4) + t * 0.5), n2(w.xz * vec2(1.5, 3.0) - t * 0.42 + 20.0)) - 0.5) * 0.045 + normalize(w.xz - riak.xy + 1e-3) * gl * 0.16;
          vec3 D = normalize(w - cameraPosition); float miring = 1.0 - abs(D.y); D = reflect(D, normalize(vec3(N.x, 1.0, N.y))); D.y = abs(D.y);
          vec3 o = mix(vec3(0.006, 0.003, 0.02), vec3(0.05, 0.018, 0.15), pow(1.0 - min(1.0, D.y), 3.0));
          if (D.z > 0.02) { float s = (pusat.z - w.z) / D.z; if (s > 0.0) { vec2 h = (floor((w + D * s).xy * 12.0) + 0.5) / 12.0 - pusat.xy; float b = atan(h.x, h.y), hr = length(h); float dekat = exp(-hr * 0.32) * cin[0].w; o += vec3(0.16, 0.05, 0.5) * dekat;
            for (int j = 0; j < 5; j++) { vec4 c = cin[j]; if (c.x < 0.3) continue; float st = 2.0 * c.y / (c.z - 1.0), th = -c.y + clamp(floor((b + c.y) / st + 0.5), 0.0, c.z - 1.0) * st; vec2 ax = vec2(sin(th), cos(th)); float al = dot(h, ax), pe = abs(dot(h, vec2(ax.y, -ax.x))), uk = 0.12 + 0.035 * c.x, dd = length(vec2(pe, al - c.x));
              if (dd < uk) { o = dd > uk * 0.72 ? vec3(0.8, 0.42, 0.06) * (0.2 + 0.7 * c.w) : c.w > 0.4 ? (dd < uk * 0.25 ? vec3(0.02) : vec3(0.42, 0.13, 1.25) * c.w) : vec3(0.01, 0.04, 0.16); break; }
              if (pe < uk * 0.55 && al < c.x && al > c.x - 1.3 - 0.16 * c.x) { o = vec3(0.42, 0.29, 0.16) * (0.22 + 0.5 * c.w); break; } } } }
          else if (D.z < -0.02 && buku > 0.0) { float s = (bukuZ - w.z) / D.z; if (s > 0.0) { vec3 h = w + D * s; float x = abs(h.x), y = h.y - 0.05; if (x < 3.7 && y > 0.0 && y < 4.9) {
            vec3 c = x < 0.1 || x > 3.5 ? vec3(0.1, 0.01, 0.04) : fract(y * 3.03) < 0.16 ? vec3(0.14, 0.06, 0.03) : vec3(0.42, 0.28, 0.13);
            float m = length(vec2(x - 1.85, (y - 3.2) * 1.7)); if (m < 1.1) c = m < 0.2 ? vec3(0.01) : m < 0.55 ? vec3(0.45, 0.14, 1.3) : m < 0.95 ? vec3(0.08, 0.02, 0.18) : vec3(0.5, 0.26, 0.04);
            o = mix(o, c * vec3(0.62, 0.55, 0.85), buku * exp(-y * 0.3)); } } }
          float tepi = smoothstep(0.16, 0.0, e - r);
          o = o * (0.12 + 0.88 * pow(miring, 1.7)) + vec3(0.4, 0.15, 1.1) * step(0.5, tepi) * (1.0 - pudar) + vec3(0.3, 0.1, 0.9) * max(0.0, gl) * 0.5;
          gl_FragColor = vec4(o, 0.97); }`,
    });
    const m = this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(R * 2.5, R * 2.5), this.mat);
    m.rotation.x = -Math.PI / 2; m.position.set(pos.x, 0.036, pos.z); m.renderOrder = 0.5;
    g.scene.add(m);
  }
  get u() { return this.mat.uniforms; }
  /** gelombang cincin dari titik `p`. */
  riak(p: V3, k = 1) { const q = this.u.riak.value as THREE.Vector4; void this.g.tween(1.1, (s) => q.set(p.x, p.z, 0.4 + s * 9, k * (1 - s))); }
  buang() { this.g.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mat.dispose(); }
}

/* ---------- kitab yang tersusun ---------- */
const TW = 3.7, TH = 4.9, IW = 3.42, IH = 4.62;
export const LIDI = 14; // lembar per halaman
/** isi halaman: lembar-lembar lontar bertulis, dengan tempat kosong untuk matanya. */
const halaman = simpan(() => [0, 1].map((s) => gambar(74, 98, (x, y) => {
  const X = s ? 73 - x : x, baris = y % 7, lembar = Math.floor(y / 7), cx = (x - 36.5) / 30, cy = (y - 33) / 20, r = Math.hypot(cx, cy);
  if (baris === 6) return "#5c3616";
  if (X < 1 || X > 72) return "#b98a4a";
  const sinar = (Math.atan2(cy, cx) / TAU + 0.5) * 30;
  if (r < 1.02) return baris === 0 ? "#fbeec4" : "#f0d8a0";
  if (r < 1.32 && r > 1.08 && Math.floor(sinar) % 2) return "#c4762a";
  if (r > 1.4 && baris > 1 && baris < 5 && X > 6 && X < 68 && acak(Math.floor(X / 2) + lembar * 57 + s * 900 + (baris > 2 ? 7 : 0)) > 0.4) return "#3a2036";
  return baris === 0 ? "#fbeec4" : acak(x + y * 74 + s) > 0.9 ? "#dcbc7c" : "#eed6a0";
})));
const mataHalaman = (sisi: number) => new THREE.ShaderMaterial({
  transparent: true, uniforms: { k: { value: 0 }, lihat: { value: new THREE.Vector2() }, fokus: { value: 0 }, nyala: { value: 1 }, t: { value: 0 }, sisi: { value: sisi } },
  vertexShader: "varying vec2 u; void main(){ u = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `${DERAU} varying vec2 u; uniform float k, fokus, nyala, t, sisi; uniform vec2 lihat;
    void main(){ vec2 g = floor(u * vec2(34.0, 22.0)); vec2 p = (g + 0.5) / vec2(34.0, 22.0) * vec2(1.0, 0.647); float x = p.x, y = p.y, B = (1.0 - x * x) * 0.6, s = B - abs(y), di = mod(g.x + g.y, 2.0);
      if (s < -0.035) discard; vec3 o;
      if (s < 0.03) o = vec3(0.05, 0.008, 0.02);
      else if (s < 0.09) o = vec3(0.95, 0.5, 0.07);
      else { float lid = B * k, yy = y + 0.3 * (1.0 - x * x) * (1.0 - k), dl = min(lid - abs(yy), 0.27 + 0.24 * x * sisi - y);
        if (dl > 0.0) { vec2 c = p - lihat * vec2(0.3, 0.16); float r = length(c), se = n2(vec2(atan(c.y, c.x) * 8.0, r * 9.0)), pu = mix(0.16, 0.085, fokus);
          o = r < pu ? vec3(0.004, 0.0, 0.01) : r < 0.4 ? mix(vec3(1.1, 0.55, 1.9), vec3(0.26, 0.04, 1.0), smoothstep(pu, 0.36, r + (se - 0.5) * 0.16 + di * 0.02)) * nyala : r < 0.44 ? vec3(0.03, 0.004, 0.08) : mix(vec3(0.3, 0.1, 0.5), vec3(0.07, 0.012, 0.15), smoothstep(0.3, 0.8, r + di * 0.05));
          if (length(c - vec2(-0.13, 0.15)) < 0.055) o = vec3(2.4); o *= 0.45 + 0.55 * smoothstep(0.0, 0.1, dl); }
        else o = dl > -0.05 ? vec3(0.03, 0.004, 0.02) : mix(vec3(0.5, 0.3, 0.12), vec3(0.8, 0.58, 0.28), smoothstep(0.0, 0.5, y + 0.25 + di * 0.03)); }
      gl_FragColor = vec4(o, 1.0); }`,
});
/** kitab berdiri. Sampulnya naik dari tinta, halamannya terisi satu per satu, lalu mengatup. */
export class KitabLontar {
  o = new THREE.Group();
  private paruh: { h: THREE.Group; lidi: THREE.Mesh[]; tali: THREE.Mesh[]; mata: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> }[];
  private punggung: THREE.Mesh; private pita: THREE.Mesh[]; private celah: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private sinar: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private buangan: { dispose(): void }[] = []; private k = 0;
  constructor(private g: Game, public pos: V3) {
    const pakai = <T extends { dispose(): void }>(q: T) => { this.buangan.push(q); return q; };
    const bahan = (map?: THREE.Texture, color = "#ffffff", e = 0.24) => pakai(new THREE.MeshLambertMaterial(map ? { map, color, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: e } : { color }));
    const hal = halaman(), sam = bahan(sampul(), "#ffffff", 0.16), tepi = bahan(undefined, "#5a1228"), ujung = bahan(undefined, "#e0c48c"), merah = bahan(undefined, "#c02234");
    merah.emissive.set("#5a0812");
    const papan = pakai(new THREE.BoxGeometry(TW, TH, 0.16)), tali = pakai(new THREE.BoxGeometry(0.075, IH + 0.06, 0.05));
    this.paruh = [1, -1].map((sd, i) => {
      const h = new THREE.Group(), kulit = new THREE.Mesh(papan, [tepi, tepi, tepi, tepi, tepi, sam]), muka = bahan(hal[i]), T = IH / LIDI;
      kulit.position.set((sd * TW) / 2, 0, -0.08); kulit.castShadow = true; h.add(kulit);
      const lidi = Array.from({ length: LIDI }, (_, j) => {
        const q = pakai(new THREE.BoxGeometry(IW, T - 0.012, 0.3)), uv = q.attributes.uv;
        for (let n = 16; n < 20; n++) uv.setY(n, 1 - (j + 1 - uv.getY(n)) / LIDI);
        const m = new THREE.Mesh(q, [ujung, ujung, ujung, ujung, muka, ujung]);
        m.position.set(sd * (TW / 2 - 0.06), IH / 2 - (j + 0.5) * T, 0.16 + (acak(j * 3 + i) - 0.5) * 0.05); m.rotation.z = (acak(j * 7 + i * 5) - 0.5) * 0.012; m.visible = false; m.castShadow = true; h.add(m);
        return m;
      });
      const talinya = [-1, 1].map((s) => { const m = new THREE.Mesh(tali, merah); m.position.set(sd * (TW / 2 - 0.06) + s * 1.5, 0, 0.34); m.visible = false; h.add(m); return m; });
      const mata = new THREE.Mesh(pakai(new THREE.PlaneGeometry(2.7, 1.75)), pakai(mataHalaman(sd)));
      mata.position.set(sd * (TW / 2 - 0.06), IH / 2 - (33 / 98) * IH, 0.36); mata.visible = false; h.add(mata);
      h.position.y = -6; h.visible = false; this.o.add(h);
      return { h, lidi, tali: talinya, mata };
    });
    this.punggung = new THREE.Mesh(pakai(new THREE.BoxGeometry(1.1, TH, 0.18)), bahan(undefined, "#4a0e22")); this.punggung.position.z = -0.12; this.punggung.visible = false; this.o.add(this.punggung);
    // pita merah yang mengikat setelah tertutup: sisi sampul lalu sisi depan
    const pS = pakai(new THREE.BoxGeometry(0.07, 0.24, TW + 0.2).translate(0, 0, (TW + 0.2) / 2)), pD = pakai(new THREE.BoxGeometry(1.7, 0.24, 0.07).translate(-0.85, 0, 0));
    this.pita = [1.5, -1.5].flatMap((y) => [[pS, 0.76, -0.1], [pD, 0.8, TW + 0.13]].map(([q, x, z]) => { const m = new THREE.Mesh(q as THREE.BoxGeometry, merah); m.position.set(x as number, y, z as number); m.visible = false; this.o.add(m); return m; }));
    const garis = (f: string) => pakai(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, t: { value: 0 } }, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: `${DERAU} varying vec2 u; uniform float k, t; void main(){ ${f} }` }));
    // cahaya bocor dari sela halaman
    this.celah = new THREE.Mesh(pakai(new THREE.PlaneGeometry(0.95, IH)), garis("vec2 q = floor(u * vec2(16.0, 80.0)); float s = n2(vec2(q.x * 0.7, q.y * 0.5 + t * 6.0)); if (s > k * 1.15) discard; gl_FragColor = vec4(vec3(1.6, 0.8, 2.6) * (0.5 + k), 1.0);"));
    this.celah.position.set(0, 0, TW + 0.04); this.celah.visible = false; this.o.add(this.celah);
    this.sinar = new THREE.Mesh(pakai(new THREE.PlaneGeometry(9, 9).rotateY(-Math.PI / 2).translate(0, 0, 4.5)), garis("vec2 q = (floor(u * 110.0) + 0.5) / 110.0; float x = q.x, y = (q.y - 0.5) / (0.25 + x * 0.75) * 0.5; if (abs(y) > 0.25) discard; float s = n2(vec2(y * 46.0, t * 1.6)) * 0.65 + n2(vec2(y * 120.0, 9.0 + t * 2.4)) * 0.35; float v = smoothstep(0.5, 0.8, s) * pow(1.0 - x, 1.6) * k; if (v < 0.03) discard; gl_FragColor = vec4(mix(vec3(0.35, 0.1, 1.1), vec3(1.3, 0.9, 1.7), v) * floor(v * 6.0 + 1.0) / 6.0, 1.0);"));
    this.sinar.position.z = TW; this.sinar.visible = false; this.sinar.renderOrder = 8; this.o.add(this.sinar);
    this.o.position.copy(pos); g.scene.add(this.o);
  }
  /** sampul kanan; punggung gambarnya menghadap keluar. */
  get sampul() { return this.paruh[0].h; }
  get sudut() { return this.k; }
  /** 0 = terbuka rata, 1 = tertutup. */
  set sudut(k: number) {
    this.k = k;
    this.paruh.forEach((p, i) => { const sd = i ? -1 : 1; p.h.rotation.y = (-sd * k * Math.PI) / 2; p.h.position.x = sd * (0.03 + k * 0.53); });
    this.punggung.scale.x = 0.15 + k * 0.95;
  }
  /** satu sampul naik dari genangan. */
  async papan(i: number, dur: number) { const h = this.paruh[i].h; h.visible = true; await this.g.tween(dur, (k) => { h.position.y = -5.6 * (1 - k) ** 3 + Math.sin(Math.min(1, k * 1.0) * Math.PI) * 0.34; h.rotation.z = (i ? 1 : -1) * 0.12 * (1 - k); }); h.position.y = h.rotation.z = 0; this.punggung.visible = this.paruh.every((p) => p.h.visible); }
  /** selembar lontar masuk ke halaman. */
  lidi(i: number, j: number) { const m = this.paruh[i].lidi[j], z = m.position.z; m.visible = true; void this.g.tween(0.12, (k) => { m.position.z = z + (1 - k) * 0.5; m.scale.setScalar(1 + (1 - k) * 0.08); }); if (j === LIDI - 1) this.paruh[i].tali.forEach((q) => { q.visible = true; void this.g.tween(0.22, (k) => q.scale.setY(k)); }); }
  tempat(i: number, j: number) { const m = this.paruh[i].lidi[j]; return new V(this.pos.x + m.position.x, this.pos.y + m.position.y, this.pos.z + 0.4); }
  mata(k: number, x = 0, y = 0, fokus = 0, nyala = 1) { this.paruh.forEach((p, i) => { const u = p.mata.material.uniforms; p.mata.visible = true; u.k.value = k; u.fokus.value = fokus; u.nyala.value = nyala; (u.lihat.value as THREE.Vector2).set((i ? 1 : -1) * x, y); }); }
  waktu(t: number) { this.paruh.forEach((p) => (p.mata.material.uniforms.t.value = t)); this.celah.material.uniforms.t.value = this.sinar.material.uniforms.t.value = t; }
  ikat(dur: number) { this.pita.forEach((m, i) => { const sisi = i % 2 === 0; void this.g.wait(sisi ? 0 : dur * 0.6).then(() => { m.visible = true; return this.g.tween(dur * (sisi ? 0.6 : 0.4), (k) => (sisi ? m.scale.setZ(Math.max(0.01, k)) : m.scale.setX(Math.max(0.01, k)))); }); }); }
  bocor(k: number) { this.celah.visible = this.sinar.visible = k > 0.01; this.celah.material.uniforms.k.value = k; this.sinar.material.uniforms.k.value = k; }
  buang() { this.g.scene.remove(this.o); this.buangan.forEach((q) => q.dispose()); }
}

/** kompilasi shader di muka supaya pamungkas pertama tidak tersendat. */
export function panaskanKitab(g: Game) {
  const p = new V(0, -40, 0), e = new LembarHidup(g, 1), c = new Cermin(g, p, 0.1), b = new KitabLontar(g, p);
  c.mesh.position.y = -40; e.taruh(0, p, new V(0, 1, 0), new V(0, 0, 1), 0.1); e.kirim(0); b.mata(1); b.bocor(1); b.lidi(0, 0);
  for (const i of [0, 1]) void b.papan(i, 0.01);
  b.o.traverse((q) => { q.frustumCulled = false; }); c.mesh.frustumCulled = false;
  prabha(g, p, 0.05, () => 1, () => 1);
  void g.wait(0.08).then(() => { e.buang(); c.buang(); b.buang(); });
}

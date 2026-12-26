/** Efek: partikel piksel, puing berfisika, cincin kejut, retakan, sayatan, dsb. */
import * as THREE from "three";
import { crackTex, rng, sigilTex } from "./textures";

const V = THREE.Vector3;
type V3 = THREE.Vector3;
export type Kind = "square" | "puff" | "spark" | "glow" | "flame" | "leaf";
const KIND: Record<Kind, number> = { square: 0, puff: 1, spark: 2, glow: 3, flame: 4, leaf: 5 };
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export interface Emit {
  n: number;
  pos: V3;
  spread?: number | [number, number, number];
  dir?: V3;
  cone?: number; // 0 lurus .. 1 segala arah
  speed?: [number, number];
  life?: [number, number];
  size?: [number, number]; // awal, akhir
  colors: THREE.ColorRepresentation[];
  gain?: number;
  gravity?: number;
  drag?: number;
  kind?: Kind;
  add?: boolean;
  alpha?: number;
  stretch?: number;
  attract?: V3;
  pull?: number;
  swirl?: number;
  floor?: number;
}

interface P { p: V3; v: V3; t: number; life: number; s0: number; s1: number; c: THREE.Color[]; g: number; drag: number; kind: number; a: number; rot: number; vr: number; stretch: number; seed: number; at?: V3; pull: number; swirl: number; floor?: number }

class Pool {
  mesh: THREE.Mesh;
  list: P[] = [];
  private pos: THREE.InstancedBufferAttribute;
  private data: THREE.InstancedBufferAttribute;
  private col: THREE.InstancedBufferAttribute;
  private vel: THREE.InstancedBufferAttribute;
  private geo: THREE.InstancedBufferGeometry;
  constructor(scene: THREE.Scene, private max: number, add: boolean) {
    const g = (this.geo = new THREE.InstancedBufferGeometry());
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const mk = (n: string, k: number) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(max * k), k);
      a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(n, a);
      return a;
    };
    this.pos = mk("iPos", 4); this.data = mk("iData", 4); this.col = mk("iCol", 4); this.vel = mk("iVel", 4);
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `attribute vec4 iPos, iData, iCol, iVel; varying vec2 vU; varying vec4 vC; varying vec3 vK;
        void main(){
          vU = position.xy; vC = iCol; vK = vec3(iData.x, iData.z, iData.w);
          vec4 mv = modelViewMatrix * vec4(iPos.xyz, 1.0);
          // yang melayang dekat lensa mengecil, supaya tidak jadi kotak besar di depan tokoh
          float s = iPos.w * smoothstep(1.0, 5.0, -mv.z), r = iData.y;
          vec2 q = position.xy;
          if (iVel.w > 0.0) {
            vec3 vv = (modelViewMatrix * vec4(iVel.xyz, 0.0)).xyz;
            float l = length(vv.xy); vec2 d = l > 1e-4 ? vv.xy / l : vec2(0.0, 1.0);
            mv.xy += (d * q.y * (1.0 + l * iVel.w) + vec2(-d.y, d.x) * q.x) * s;
          } else mv.xy += (mat2(cos(r), sin(r), -sin(r), cos(r)) * q) * s;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `varying vec2 vU; varying vec4 vC; varying vec3 vK;
        float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){
          float k = vK.x, t = vK.y, sd = vK.z; float a = 1.0; vec3 c = vC.rgb;
          if (k < 0.5) {}
          else if (k < 1.5) {
            vec2 u = (floor(vU * 10.0) + 0.5) / 10.0; float r = length(u) * 2.0;
            float e = n(u * 5.0 + sd * 31.0) * 0.55;
            if (r + e * (0.5 + t) > 1.02 - t * 0.25) discard;
            c *= 0.72 + 0.42 * smoothstep(-0.4, 0.4, u.y - u.x * 0.6 + (e - 0.27) * 0.6);
          }
          else if (k < 2.5) { a = smoothstep(0.5, 0.1, abs(vU.x)) * smoothstep(0.5, 0.2, abs(vU.y)); }
          else if (k < 3.5) { float r = length(vU) * 2.0; a = pow(max(0.0, 1.0 - r), 2.2); }
          else if (k < 4.5) {
            vec2 u = (floor(vU * 9.0) + 0.5) / 9.0; float r = length(u * vec2(1.15, 1.0)) * 2.0;
            float e = n(u * 4.5 + vec2(sd * 17.0, -t * 5.0 + sd * 9.0));
            float v = 1.0 - r - e * (0.25 + t * 0.9);
            if (v < 0.0) discard;
            c = mix(c * vec3(0.95, 0.55, 0.42), c * vec3(1.25, 1.2, 1.1), step(0.24, v));
          }
          else { vec2 u = floor(vU * 7.0) / 7.0; if (abs(u.x) * 1.9 + abs(u.y) > 0.48) discard; c *= u.x > 0.0 ? 0.75 : 1.1; }
          gl_FragColor = vec4(c, a * vC.a);
        }`,
    });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = add ? 8 : 7;
    scene.add(this.mesh);
  }
  update(dt: number) {
    let n = 0;
    const L = this.list, d = new V(), c = new THREE.Color();
    for (let i = 0; i < L.length; i++) {
      const p = L[i];
      p.t += dt;
      if (p.t >= p.life) continue;
      L[n] = p;
      p.v.y -= p.g * dt;
      if (p.at) {
        d.subVectors(p.at, p.p);
        const l = d.length() || 1;
        d.multiplyScalar(1 / l);
        p.v.addScaledVector(d, p.pull * dt);
        if (p.swirl) p.v.x += -d.z * p.swirl * dt, p.v.z += d.x * p.swirl * dt;
        if (l < 0.25) p.t = p.life;
      }
      p.v.multiplyScalar(Math.exp(-p.drag * dt));
      p.p.addScaledVector(p.v, dt);
      if (p.floor !== undefined && p.p.y < p.floor) { p.p.y = p.floor; p.v.y *= -0.42; p.v.x *= 0.7; p.v.z *= 0.7; }
      p.rot += p.vr * dt;
      const t = p.t / p.life;
      const seg = t * (p.c.length - 1), k = Math.min(p.c.length - 2, Math.floor(seg));
      if (p.c.length > 1) c.copy(p.c[k]).lerp(p.c[k + 1], seg - k); else c.copy(p.c[0]);
      this.pos.setXYZW(n, p.p.x, p.p.y, p.p.z, p.s0 + (p.s1 - p.s0) * t);
      this.data.setXYZW(n, p.kind, p.rot, t, p.seed);
      this.col.setXYZW(n, c.r, c.g, c.b, p.a * (t > 0.7 ? (1 - t) / 0.3 : Math.min(1, t * 14 + 0.25)));
      this.vel.setXYZW(n, p.v.x, p.v.y, p.v.z, p.stretch);
      n++;
    }
    L.length = n;
    this.geo.instanceCount = n;
    this.mesh.visible = n > 0;
    for (const a of [this.pos, this.data, this.col, this.vel]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
  push(p: P) { if (this.list.length < this.max) this.list.push(p); }
}

interface Live { o?: THREE.Object3D; t: number; dur: number; fn: (k: number, dt: number, t: number) => void; end?: () => void }
interface Chunk { p: V3; v: V3; r: THREE.Euler; w: V3; s: number; t: number; life: number; on: boolean; floor: number }

export class Fx {
  add: Pool;
  norm: Pool;
  private live: Live[] = [];
  private lights: { l: THREE.PointLight; t: number; dur: number; k: number; fn?: () => V3; hold: boolean }[] = [];
  private chunks: Chunk[] = [];
  private chunkMesh: THREE.InstancedMesh;
  private cracks = [crackTex(1), crackTex(2), crackTex(3)];
  private sigilMap = sigilTex();
  private o = new THREE.Object3D();
  onDust?: (p: V3) => void;

  constructor(private scene: THREE.Scene, private rock: THREE.Material, lampu = 5) {
    this.add = new Pool(scene, 5000, true);
    this.norm = new Pool(scene, 2500, false);
    const g = new THREE.IcosahedronGeometry(0.5, 0);
    const pp = g.attributes.position;
    for (let i = 0; i < pp.count; i++) pp.setXYZ(i, pp.getX(i) * 1.1, pp.getY(i) * 0.8, pp.getZ(i));
    g.computeVertexNormals();
    this.chunkMesh = new THREE.InstancedMesh(g, rock, 160);
    this.chunkMesh.castShadow = this.chunkMesh.receiveShadow = true;
    this.chunkMesh.frustumCulled = false;
    this.chunkMesh.count = 0;
    scene.add(this.chunkMesh);
    for (let i = 0; i < lampu; i++) {
      const l = new THREE.PointLight("#fff", 0, 14, 1.8);
      scene.add(l);
      this.lights.push({ l, t: 1, dur: 1, k: 0, hold: false });
    }
  }

  emit(e: Emit) {
    const pool = e.add === false ? this.norm : this.add;
    const cs = e.colors.map((c) => new THREE.Color(c).multiplyScalar(e.gain ?? 1));
    const sp = typeof e.spread === "number" ? [e.spread, e.spread, e.spread] : e.spread ?? [0, 0, 0];
    const dir = e.dir ? e.dir.clone().normalize() : new V(0, 1, 0), cone = e.cone ?? 1;
    for (let i = 0; i < e.n; i++) {
      const rnd = new V(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize();
      const v = dir.clone().multiplyScalar(1 - cone).addScaledVector(rnd, cone).normalize().multiplyScalar(rand(...(e.speed ?? [0, 0])));
      const k = rand(0.65, 1.3);
      pool.push({
        p: new V(e.pos.x + rand(-1, 1) * sp[0], e.pos.y + rand(-1, 1) * sp[1], e.pos.z + rand(-1, 1) * sp[2]),
        v, t: 0, life: rand(...(e.life ?? [0.5, 1])), s0: (e.size?.[0] ?? 0.1) * k, s1: (e.size?.[1] ?? 0) * k, c: cs, g: e.gravity ?? 0, drag: e.drag ?? 0,
        kind: KIND[e.kind ?? "square"], a: e.alpha ?? 1, rot: e.kind === "flame" ? rand(-0.4, 0.4) : rand(0, 6.28), vr: e.kind === "square" ? 0 : rand(-1.5, 1.5), stretch: e.stretch ?? 0,
        seed: Math.random(), at: e.attract, pull: e.pull ?? 12, swirl: e.swirl ?? 0, floor: e.floor,
      });
    }
  }

  run(dur: number, fn: Live["fn"], o?: THREE.Object3D, end?: () => void) {
    if (o) this.scene.add(o);
    const l: Live = { o, t: 0, dur, fn, end };
    this.live.push(l);
    fn(0, 0, 0);
    return l;
  }
  stop(l?: Live) { if (l) l.t = l.dur; }

  light(at: V3 | (() => V3), color: THREE.ColorRepresentation, intensity: number, dur: number, opts: { dist?: number; hold?: boolean } = {}) {
    const s = this.lights.reduce((a, b) => (b.t / b.dur > a.t / a.dur ? b : a));
    s.l.color.set(color);
    s.l.distance = opts.dist ?? 14;
    s.k = intensity; s.dur = dur; s.t = 0; s.hold = !!opts.hold;
    s.fn = typeof at === "function" ? at : undefined;
    s.l.position.copy(typeof at === "function" ? at() : at);
    return s;
  }

  update(dt: number) {
    this.add.update(dt);
    this.norm.update(dt);
    for (let i = this.live.length - 1; i >= 0; i--) {
      const l = this.live[i];
      l.t += dt;
      l.fn(Math.min(1, l.t / l.dur), dt, l.t);
      if (l.t >= l.dur) {
        this.live.splice(i, 1);
        if (l.o) { this.scene.remove(l.o); l.o.traverse((q) => { const m = q as THREE.Mesh; if (m.userData.own) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); }
        l.end?.();
      }
    }
    for (const s of this.lights) {
      s.t += dt;
      const k = Math.min(1, s.t / s.dur);
      s.l.intensity = k >= 1 ? 0 : s.k * (s.hold ? Math.min(1, (1 - k) * 5) * (0.88 + 0.12 * Math.sin(s.t * 37)) : (1 - k) ** 2);
      if (s.fn && k < 1) s.l.position.copy(s.fn());
    }
    let n = 0;
    for (let i = 0; i < this.chunks.length; i++) {
      const c = this.chunks[i];
      c.t += dt;
      if (c.t > c.life) continue;
      this.chunks[n] = c;
      c.v.y -= 19 * dt;
      c.p.addScaledVector(c.v, dt);
      if (c.p.y < c.floor + c.s * 0.35) {
        const hit = -c.v.y;
        c.p.y = c.floor + c.s * 0.35;
        c.v.y = hit > 1.2 ? hit * 0.34 : 0;
        c.v.x *= 0.62; c.v.z *= 0.62; c.w.multiplyScalar(0.55);
        if (hit > 4 && c.s > 0.22) this.dust(c.p, 3, 0.35);
      }
      c.r.x += c.w.x * dt; c.r.y += c.w.y * dt; c.r.z += c.w.z * dt;
      const out = Math.min(1, (c.life - c.t) / 0.5);
      this.o.position.copy(c.p); this.o.rotation.copy(c.r); this.o.scale.setScalar(c.s * out);
      this.o.updateMatrix();
      this.chunkMesh.setMatrixAt(n, this.o.matrix);
      n++;
    }
    this.chunks.length = n;
    this.chunkMesh.count = n;
    this.chunkMesh.instanceMatrix.needsUpdate = true;
  }

  /* ---------- resep siap pakai ---------- */
  debris(pos: V3, n: number, speed = 6, size: [number, number] = [0.08, 0.42], up = 1, lantai?: number) {
    for (let i = 0; i < n && this.chunks.length < 160; i++) {
      const a = rand(0, 6.28), s = speed * rand(0.35, 1);
      const on = Math.abs(pos.x) < 5.5 && Math.abs(pos.z) < 6.5;
      this.chunks.push({ p: pos.clone().add(new V(rand(-0.4, 0.4), rand(0, 0.3), rand(-0.4, 0.4))), v: new V(Math.cos(a) * s * 0.6, rand(0.5, 1.15) * speed * up, Math.sin(a) * s * 0.6), r: new THREE.Euler(rand(0, 6), rand(0, 6), 0), w: new V(rand(-9, 9), rand(-9, 9), rand(-9, 9)), s: size[0] + (size[1] - size[0]) * Math.pow(Math.random(), 2.2), t: 0, life: rand(1.8, 3.4), on, floor: lantai ?? (on ? 0 : -0.95) });
    }
  }
  dust(pos: V3, n = 14, s = 1, col: THREE.ColorRepresentation[] = ["#b89d7c", "#8d765e", "#5c4c42"]) {
    this.emit({ n, pos: pos.clone().setY(pos.y + 0.1), spread: [0.35 * s, 0.08, 0.35 * s], dir: new V(0, 0.5, 0), cone: 0.85, speed: [0.6 * s, 3 * s], drag: 3.2, gravity: -0.35, life: [0.5, 1.4], size: [0.3 * s, 0.95 * s], colors: col, kind: "puff", add: false, alpha: 0.72 });
  }
  dustRing(pos: V3, r: number, n = 40, col?: THREE.ColorRepresentation[]) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283, d = new V(Math.cos(a), 0.12, Math.sin(a));
      this.emit({ n: 1, pos: pos.clone().addScaledVector(d, 0.4).setY(pos.y + 0.15), spread: 0.12, dir: d, cone: 0.12, speed: [r * 2.2, r * 3.6], drag: 3.4, gravity: -0.4, life: [0.55, 1.25], size: [0.4, 1.15], colors: col ?? ["#c9ae8a", "#967d63", "#574840"], kind: "puff", add: false, alpha: 0.75 });
    }
  }
  sparks(pos: V3, n: number, speed = 9, colors: THREE.ColorRepresentation[] = ["#fff6c8", "#ffb340", "#ff4a1c"], dir?: V3, cone = 1) {
    this.emit({ n, pos, spread: 0.12, dir, cone, speed: [speed * 0.25, speed], drag: 1.6, gravity: 9, life: [0.25, 0.85], size: [0.075, 0.03], colors, gain: 3.2, kind: "spark", stretch: 0.55, floor: 0.03 });
  }
  fire(pos: V3, n: number, s = 1, speed = 2.2, dir?: V3, cone = 0.45) {
    this.emit({ n, pos, spread: 0.18 * s, dir: dir ?? new V(0, 1, 0), cone, speed: [speed * 0.4, speed], drag: 1.5, gravity: -1.6, life: [0.3, 0.75], size: [0.6 * s, 0.14 * s], colors: ["#fff2b0", "#ffb52e", "#ff6418", "#8c1c1a"], gain: 1.25, kind: "flame" });
  }
  smoke(pos: V3, n: number, s = 1) {
    this.emit({ n, pos, spread: 0.3 * s, dir: new V(0, 1, 0), cone: 0.4, speed: [0.5, 1.8], drag: 1.1, gravity: -0.7, life: [0.9, 2.2], size: [0.4 * s, 1.5 * s], colors: ["#4a3a3c", "#352c36", "#1f1b26"], kind: "puff", add: false, alpha: 0.6 });
  }
  gather(at: V3, n: number, r: number, colors: THREE.ColorRepresentation[], size = 0.1) {
    for (let i = 0; i < n; i++) {
      const d = new V(rand(-1, 1), rand(-0.5, 1), rand(-1, 1)).normalize().multiplyScalar(r * rand(0.6, 1.1));
      this.emit({ n: 1, pos: at.clone().add(d), colors, gain: 2.6, life: [0.5, 1], size: [size, size * 0.4], attract: at, pull: 26, swirl: 14, drag: 1.4, kind: "spark", stretch: 0.3 });
    }
  }
  glow(pos: V3 | (() => V3), color: THREE.ColorRepresentation, size: number, dur: number, gain = 2, grow = 0.4) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      uniforms: { c: { value: new THREE.Color(color).multiplyScalar(gain) }, k: { value: 0 } },
      vertexShader: "varying vec2 u; void main(){ u = uv * 2. - 1.; vec4 m = modelViewMatrix * vec4(0.,0.,0.,1.); float s = length(modelMatrix[0].xyz); m.xy += position.xy * s; gl_Position = projectionMatrix * m; }",
      fragmentShader: `varying vec2 u; uniform vec3 c; uniform float k; void main(){ float r = length(u); float a = pow(max(0., 1. - r), 3.);
        float x = max(0., 1. - abs(u.y) * (14. + k * 40.)) * pow(max(0., 1. - abs(u.x)), 2.); float y = max(0., 1. - abs(u.x) * (18. + k * 40.)) * pow(max(0., 1. - abs(u.y) * 1.5), 2.);
        gl_FragColor = vec4(c, (a + x * .9 + y * .5) * (1. - k)); }`,
    }));
    m.userData.own = true;
    m.renderOrder = 12;
    m.frustumCulled = false;
    this.run(dur, (k) => {
      m.position.copy(typeof pos === "function" ? pos() : pos);
      m.scale.setScalar(size * (1 - grow + grow * (1 - (1 - k) ** 3)));
      (m.material as THREE.ShaderMaterial).uniforms.k.value = k;
    }, m);
  }
  ring(pos: V3, color: THREE.ColorRepresentation, r: number, dur = 0.6, gain = 2.2, y = 0.06) {
    const mt = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { c: { value: new THREE.Color(color).multiplyScalar(gain) }, k: { value: 0 } },
      vertexShader: "varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `varying vec2 u; uniform vec3 c; uniform float k; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9,78.2))) * 43758.5); }
        void main(){ vec2 q = (floor(u * 56.) + .5) / 56.; float r = length(q); float e = 1. - (1. - k) * (1. - k) * (1. - k);
        float w = .34 * (1. - k) + .03; float a = smoothstep(e - w, e, r) * step(r, e); a *= .75 + .5 * h(floor(vec2(atan(q.y, q.x) * 14., 1.)));
        gl_FragColor = vec4(c, a * (1. - k) * step(r, 1.)); }`,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mt);
    m.userData.own = true;
    m.position.copy(pos).setY(pos.y + y);
    m.scale.setScalar(r);
    m.renderOrder = 4;
    this.run(dur, (k) => void (mt.uniforms.k.value = k), m);
  }
  sigil(pos: V3, color: THREE.ColorRepresentation, size: number, dur: number, gain = 1.8) {
    const mt = new THREE.MeshBasicMaterial({ map: this.sigilMap, color: new THREE.Color(color).multiplyScalar(gain), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mt);
    m.userData.own = true;
    m.position.copy(pos).setY(pos.y + 0.07);
    m.renderOrder = 4;
    this.run(dur, (k, _d, t) => {
      const i = Math.min(1, t / 0.45), o = Math.min(1, (1 - k) * dur / 0.4);
      m.scale.setScalar(size * (0.35 + 0.65 * (1 - (1 - i) ** 4)));
      m.rotation.y = t * 0.9 + (1 - i) * 2.5;
      mt.opacity = i * o * (0.8 + 0.2 * Math.sin(t * 16));
    }, m);
  }
  crack(pos: V3, size: number, hot: THREE.ColorRepresentation, dur = 7, burn = 0.7, lantai = 0) {
    const mt = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      uniforms: { m: { value: this.cracks[Math.floor(Math.random() * 3)] }, c: { value: new THREE.Color(hot) }, k: { value: 0 }, b: { value: burn } },
      vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `varying vec2 u; uniform sampler2D m; uniform vec3 c; uniform float k, b; void main(){ vec4 t = texture2D(m, u);
        float r = length(u - .5) * 2.; float open = smoothstep(r - .1, r + .02, min(1., k * 26.)); float heat = pow(max(0., 1. - k * 1.7), 1.6);
        float a = max(t.r * .92, t.b * b) * open * min(1., (1. - k) * 5.); vec3 col = vec3(.05, .035, .05) + c * t.g * heat * 5. * open;
        gl_FragColor = vec4(col, a); }`,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mt);
    m.userData.own = true;
    m.position.copy(pos).setY(lantai + 0.035 + Math.random() * 0.01);
    m.rotation.y = Math.random() * 6;
    m.scale.setScalar(size);
    m.renderOrder = 2;
    this.run(dur, (k) => void (mt.uniforms.k.value = k), m);
  }
  /** pilar cahaya vertikal. */
  pillar(pos: V3, color: THREE.ColorRepresentation, w: number, h: number, dur: number, gain = 2) {
    const mt = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { c: { value: new THREE.Color(color).multiplyScalar(gain) }, k: { value: 0 }, t: { value: 0 } },
      vertexShader: "varying vec2 u; varying float e; void main(){ u = uv; vec4 m = modelViewMatrix * vec4(position, 1.); e = abs(dot(normalize(normalMatrix * normal), normalize(-m.xyz))); gl_Position = projectionMatrix * m; }",
      // e dipagari max(): di tepi segitiga MSAA nilainya bisa sedikit negatif, dan pow() negatif = NaN = layar hitam
      fragmentShader: `varying vec2 u; varying float e; uniform vec3 c; uniform float k, t; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); float w = 24.; return mix(mix(h(vec2(mod(i.x, w), i.y)), h(vec2(mod(i.x + 1., w), i.y)), f.x), mix(h(vec2(mod(i.x, w), i.y + 1.)), h(vec2(mod(i.x + 1., w), i.y + 1.)), f.x), f.y); }
        void main(){ vec2 q = (floor(u * vec2(120., 64.)) + .5) / vec2(120., 64.); float y = max(0., 1. - q.y);
        float f = n(vec2(q.x * 24., q.y * 5. - t * 7.)) * .62 + n(vec2(q.x * 48., q.y * 13. - t * 15.)) * .38;
        float io = smoothstep(0., .12, k) * (1. - smoothstep(.55, 1., k)); float v = f * (.55 + y * .75) - q.y * .28 - (1. - io) * .6;
        if (v < .26) discard; float a = v > .62 ? 1.5 : v > .44 ? .75 : .3; gl_FragColor = vec4(c, a * io * pow(max(0., e), 1.3) * .8); }`,
    });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 30, 1, true).translate(0, 0.5, 0), mt);
    m.userData.own = true;
    m.position.copy(pos);
    m.renderOrder = 6;
    this.run(dur, (k, _d, t) => {
      mt.uniforms.k.value = k; mt.uniforms.t.value = t;
      m.scale.set(w * (1 - k * 0.55), h, w * (1 - k * 0.55));
    }, m);
  }
  /** matahari kecil: bola api berpiksel. */
  sun(size: () => number, pos: () => V3, dur: number) {
    const mt = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 } },
      vertexShader: "varying vec3 n, p; void main(){ p = position; n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `varying vec3 n, p; uniform float t; float h(vec3 p){ return fract(sin(dot(p, vec3(12.9,78.2,37.7))) * 43758.5); }
        float ns(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
        void main(){ vec3 q = floor(p * 26.) / 26.; float v = ns(q * 5. + vec3(0., -t * 2.2, t)) * .6 + ns(q * 11. - vec3(t * 1.6, 0., 0.)) * .4; float r = 1. - max(0., n.z);
        v = floor((v + r * .35) * 6.) / 6.; vec3 c = v < .4 ? vec3(5.5, 4.6, 2.4) : v < .56 ? vec3(5., 2.6, .6) : v < .72 ? vec3(3.6, 1.1, .16) : vec3(1.5, .2, .06); gl_FragColor = vec4(c, 1.); }`,
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 20), mt);
    m.userData.own = true;
    m.frustumCulled = false;
    return this.run(dur, (_k, _d, t) => {
      m.position.copy(pos());
      m.scale.setScalar(Math.max(0.001, size() * (1 + Math.sin(t * 31) * 0.02)));
      m.rotation.y = t * 1.4;
      mt.uniforms.t.value = t;
    }, m);
  }
  /** duri batu muncul dari tanah. */
  spike(pos: V3, h: number, w: number, lean: V3, hold: number, seed: number, glow = 0) {
    const r = rng(seed);
    const g = new THREE.ConeGeometry(0.5, 1, 5, 3);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.45) p.setXYZ(i, p.getX(i) * (0.8 + r() * 0.45), p.getY(i), p.getZ(i) * (0.8 + r() * 0.45));
    g.translate(0, 0.5, 0);
    const gg = g.toNonIndexed();
    gg.computeVertexNormals();
    const m = new THREE.Mesh(gg, this.rock);
    m.castShadow = m.receiveShadow = true;
    const o = new THREE.Group();
    o.add(m);
    o.position.copy(pos);
    o.quaternion.setFromUnitVectors(new V(0, 1, 0), lean.clone().normalize());
    o.rotateY(r() * 6);
    const dur = hold + 0.55;
    if (glow) this.light(pos.clone().setY(0.7), "#2ff0cf", 40 * glow, 0.5, { dist: 6 });
    this.run(dur, (_k, _d, t) => {
      const i = Math.min(1, t / 0.13);
      const over = i < 1 ? i * 1.18 : 1 + 0.18 * Math.max(0, 1 - (t - 0.13) / 0.12);
      const out = Math.max(0, (t - hold) / 0.55);
      m.scale.set(w, h * over * (1 - out * out), w);
      m.position.y = -out * 0.4;
    }, o, () => { gg.dispose(); this.debris(pos, 3, 2.4, [0.08, 0.24]); this.dust(pos, 5, 0.7); });
  }
}

/** MAP sebelum duel: kampung di kaki gerbang candi. Kamera, langkah pemain, warga, cahaya, dan hentakan Ki Arga yang membuka duel. */
import * as THREE from "three";
import type { Game } from "../game";
import { ease } from "../panggung";
import { TRAINERS } from "../data";
import { Fx } from "../fx";
import { finish, hx } from "../textures";
import { Actor, type Sheet } from "../sprite";
import { buatAir, type Air } from "./air";
import { bangun, bidangTanah, type Bangunan } from "./bangun";
import { catTanah } from "./cat";
import { alas, AIR, type Bulat, Halangan, L2, tepiAir, tinggi, X0, X1, type Alas, type P2 } from "./denah";
import { Satwa } from "./satwa";
import { angin } from "./angin";
import { tanam } from "./tanaman";
import { KI_ARGA, WARGA, type Hasil, type Warga } from "./warga";

const V = THREE.Vector3, v = (x: number, y: number, z: number) => new V(x, y, z), rnd = (a: number, b: number) => a + Math.random() * (b - a);
const MATAHARI = v(-0.66, 0.6, 0.46).normalize();
/** laju (satuan per detik) dan panjang satu putaran klip (satuan) tokoh 3D dan lembar sprite. */
const LAJU = { jalan: 2.3, lari: 4.2 }, PUTARAN = { jelajah: 56 / 46, lari: 100 / 46 };
/** tinggi dunia yang terlihat setinggi layar. */
const LUAS = 12.6, FOV = 24;
interface Orang { a: Actor; d: Warga; ke: number; diam: number; sibuk: boolean; badan: Bulat }
interface Arahan { f: () => THREE.Vector3; h: number; el?: number; az?: number; cepat?: number }

export class Peta {
  scene = new THREE.Scene();
  fx!: Fx;
  pemain!: Actor;
  arga!: Actor;
  /** tokoh di map sedikit lebih terang daripada di arena supaya menonjol dari tanah yang tersorot matahari. */
  private terang(a: Actor) { a.mat.u.uKey.value = 1.02; a.mat.u.uTint.value.setScalar(1.12); }
  /** elemen balon bicara; letaknya diatur tiap frame. */
  balonEl: HTMLElement | null = null;
  private orang: Orang[] = [];
  private bangunan!: Bangunan; private air!: Air; private satwa!: Satwa; private rintang = new Halangan();
  private surya = new THREE.SpotLight("#ffd592", 1, 0, 0.53, 0.35, 0); private langit = new THREE.HemisphereLight("#93a9cc", "#6b4a26", 1.5); private balik = new THREE.DirectionalLight("#9fc0ff", 0.5);
  private unggun = new THREE.PointLight("#ff8a3a", 0, 7, 1.8); private lampu = [new THREE.PointLight("#ffb055", 0, 5, 1.8), new THREE.PointLight("#ffb055", 0, 5, 1.8)]; private gaib = new THREE.PointLight("#38ffd8", 0, 13, 1.6);
  private gobo!: { rt: THREE.WebGLRenderTarget; scene: THREE.Scene; u: Record<string, THREE.IUniform>; t: number };
  private kv = v(0, 0, 0); private jalur: P2[] = []; private tekan = new Set<string>(); private pegang?: { x: number; y: number; t: number; x0: number; y0: number; geser: number }; private macet = 0; private ulang = 0; private dituju?: Orang | "arga";
  private kunci = true; private fase0 = 0; private lajuHal = 0;
  private kam = { f: v(-8, 1, 8), h: LUAS, el: 27, az: 0, roll: 0 }; private arahan?: Arahan; private cepatKam = 4;
  /** fokus menempel di badan tokoh; `geser` dan `dalam` hanya sisa peralihan saat subjeknya berganti (bicara, adegan). */
  private bidik = { siapa: "", geser: 0, dalam: 0, y: 0, d: 0, naik: 0, y0: 0 };
  private jejak!: { im: THREE.InstancedMesh; a: THREE.InstancedBufferAttribute; t: number[]; ke: number };
  private seru!: THREE.Mesh;
  private balonId = 0; private jawabFn?: (i: number) => void; private pembicara?: Actor;
  private T = { daun: 0, debu: 0, api: 0, kabut: 0, kunang: 0 };
  hasil: Hasil = "awal"; private sudahTantang = false; private kenal = false;
  /** 0 = sore keemasan, 1 = petang. */ waktu = 0;
  /** 0..1 suasana mencekam saat gerbang terbangun. */ suram = 0;
  private pintu = 0; private badai = 0;

  constructor(private g: Game, private sheets: Record<string, Sheet>) {}

  async bangun(jeda: () => Promise<void>) {
    const { scene, g } = this;
    scene.background = new THREE.Color("#26291a"); scene.fog = new THREE.FogExp2("#7d7c4c", 0.0065);
    this.bangunan = bangun(this.sheets, this.rintang); await jeda();
    const t = tanam(this.rintang, this.bangunan.sulur); await jeda();
    const tanah = await catTanah(this.rintang, jeda);
    for (const q of [tanah.map, tanah.normal]) q.wrapS = q.wrapT = THREE.MirroredRepeatWrapping;
    const mt = new THREE.MeshStandardMaterial({ map: tanah.map, normalMap: tanah.normal, normalScale: new THREE.Vector2(0.75, 0.75), roughness: 0.95 });
    for (const geo of bidangTanah()) { const m = new THREE.Mesh(geo, mt); m.receiveShadow = true; scene.add(m); }
    scene.add(this.bangunan.grup, t.grup, t.rumput); t.rumput.traverse((o) => o.layers.set(1)); // rumput tidak perlu ikut dipantulkan air
    this.air = buatAir(g.camera); scene.add(this.air.grup);
    this.fx = new Fx(scene, g.arena.rockMat, 1);
    this.fx.add.mesh.layers.set(1);
    this.satwa = new Satwa(this.rintang, {
      bunyi: (n, p) => g.sound.play(n, p), bulu: (p) => this.fx.emit({ n: 5, pos: p.clone().add(v(0, 0.25, 0)), cone: 1, speed: [0.6, 1.6], drag: 2.6, gravity: 0.8, life: [0.6, 1.3], size: [0.09, 0.07], colors: ["#fff4d8", "#e0c090"], kind: "leaf", add: false }),
      ikan: (p) => { this.air.riak(p.x, p.z, 1); this.fx.emit({ n: 9, pos: p, dir: v(0, 1, 0), cone: 0.4, speed: [0.8, 2.2], gravity: 7, life: [0.3, 0.6], size: [0.06, 0.04], colors: ["#e8fff8", "#a8e0e0"], gain: 1.2 }); if (Math.abs(p.x - this.kam.f.x) < 9) g.sound.play("cipratan", 0.4); },
    });
    scene.add(this.satwa.grup);
    this.pasangCahaya(); this.pasangGobo(); this.pasangJejak(); this.pasangSeru();
    const dir = MATAHARI.clone().negate();
    this.pemain = new Actor(g.store.state.trainer, this.sheets[g.store.state.trainer], scene, dir, { near: 0.3, blob: 1.15, height: 1.72 }).place(-9.2, 0, 9.0, 0.6);
    this.arga = new Actor("kiarga", this.sheets.kiarga, scene, dir, { near: 0.3, blob: 1.3, height: 1.82 }).place(7.6, L2, -10.55, 0);
    this.arga.lantai = L2; this.rintang.tambahBulat(7.6, -10.55, 0.24, true);
    for (const d of WARGA) { const a = new Actor(d.id, this.sheets[d.id], scene, dir, { near: 0.3, blob: 1.15, height: 1.72 }); const y = tinggi(d.x, d.z); a.place(d.x, y, d.z, d.hadap); a.lantai = y; a.hemat = 5; a.play(d.gerak && a.punya(d.gerak) ? d.gerak : "idle"); this.orang.push({ a, d, ke: 0, diam: d.rute?.[0][2] ?? 0, sibuk: false, badan: this.rintang.tambahBulat(d.x, d.z, 0.2, true) }); }
    for (const a of [this.pemain, this.arga, ...this.orang.map((o) => o.a)]) this.terang(a);
    this.pancing();
  }
  /** joran Banyu: bambu, benang, dan pelampung. */
  private pancing() {
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: "#a87c42", roughness: 0.8 }), j = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.026, 2.3, 5), m), b = new THREE.Mesh(new THREE.BoxGeometry(0.012, 1.55, 0.012), new THREE.MeshBasicMaterial({ color: "#e8e2cc" })), p = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: "#e8402c", roughness: 0.5 }));
    j.position.set(9.95, 1.35, 2.75); j.rotation.x = -0.95; j.castShadow = true; b.position.set(9.95, 1.2, 1.82); p.position.set(9.95, 0.42 + AIR, 1.82); p.name = "pelampung"; b.name = "benang"; g.add(j, b, p); g.name = "pancing"; this.scene.add(g);
  }

  /* ---------- cahaya ---------- */
  private pasangCahaya() {
    const s = this.surya; s.position.copy(MATAHARI).multiplyScalar(46).add(v(0, 1, -1)); s.target.position.set(0, 1, -1); s.castShadow = true;
    s.shadow.mapSize.set(2048, 2048); s.shadow.camera.near = 14; s.shadow.camera.far = 82; s.shadow.bias = -0.0005; s.shadow.normalBias = 0.035; s.shadow.radius = 2;
    this.balik.position.set(9, 8, -12); this.unggun.position.copy(this.bangunan.api).add(v(0, 0.75, 0.1)); this.gaib.position.set(7.6, L2 + 1.6, -11.2);
    this.scene.add(s, s.target, this.langit, this.balik, this.unggun, ...this.lampu, this.gaib);
  }
  /** bayangan awan dan dedaunan yang bergerak, diproyeksikan matahari ke semua benda. */
  private pasangGobo() {
    const rt = new THREE.WebGLRenderTarget(384, 384, { depthBuffer: false }), scene = new THREE.Scene(), u = { uT: angin.uT, uK: { value: 1 } };
    scene.add(new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, vertexShader: "varying vec2 p; void main(){ p = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `varying vec2 p; uniform float uT, uK; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){ vec2 g = vec2(sin(uT * 0.7 + p.y * 9.0), cos(uT * 0.9 + p.x * 8.0)) * 0.0035 * uK; float awan = n(p * 3.2 + vec2(uT * 0.018, uT * 0.006)) * 0.65 + n(p * 7.0 + vec2(uT * 0.03, 0.0)) * 0.35; awan = smoothstep(0.30, 0.52, awan);
          float rimbun = smoothstep(0.50, 0.66, n(p * 5.0 + 3.7)), daun = smoothstep(0.42, 0.60, n((p + g) * 62.0) * 0.6 + n((p + g * 1.6) * 34.0 + 5.0) * 0.4); float k = mix(0.58, 1.0, awan) * mix(1.0, mix(0.30, 1.08, daun), rimbun * 0.85); gl_FragColor = vec4(vec3(k) * mix(vec3(0.86, 0.92, 1.0), vec3(1.0), k), 1.0); }` })));
    (scene.children[0] as THREE.Mesh).frustumCulled = false; this.gobo = { rt, scene, u, t: 9 }; this.surya.map = rt.texture;
  }
  private suasana() {
    const w = this.waktu, s = this.suram, L = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), k), kedip = 0.86 + 0.1 * Math.sin(this.g.time * 11) + 0.07 * Math.sin(this.g.time * 23.7);
    this.surya.color.copy(L("#ffdfa6", "#ff9460", w)); this.surya.intensity = 10 * (1 - w * 0.66) * (1 - s * 0.82);
    this.langit.color.copy(L("#a4b4c8", "#5f6fb0", w)).lerp(new THREE.Color("#3f7f86"), s * 0.8); this.langit.groundColor.copy(L("#6e5230", "#4a3550", w)); this.langit.intensity = 1.55 * (1 - w * 0.1) * (1 - s * 0.45);
    this.balik.color.copy(L("#ffe0a0", "#7f8cff", w)); this.balik.intensity = 0.75 * (1 - s * 0.4);
    (this.scene.fog as THREE.FogExp2).color.copy(L("#86804a", "#343a60", w)).lerp(new THREE.Color("#10282c"), s); (this.scene.fog as THREE.FogExp2).density = 0.0062 + s * 0.006;
    this.air.uSurya.value.copy(L("#ffd48a", "#ff9a6a", w)).multiplyScalar(1 - s * 0.7); this.air.uDalam.value.copy(L("#0d4048", "#0f2448", w));
    this.unggun.intensity = (9 + w * 14) * kedip; this.gaib.intensity = 34 * s * this.pintu * (0.85 + 0.15 * Math.sin(this.g.time * 9)); this.bangunan.nyala(Math.max(w, s * 0.4));
    // dua lampu terdekat dari pusat kamera menyala sungguhan, sisanya hanya bersinar lewat bloom
    const f = this.kam.f, dekat = [...this.bangunan.lampu, ...this.bangunan.obor].sort((a, b) => a.distanceToSquared(f) - b.distanceToSquared(f)); this.lampu.forEach((l, i) => { l.position.lerp(dekat[i], l.position.distanceTo(dekat[i]) > 0.05 && l.intensity < 0.15 ? 1 : 0); const tuju = l.position.distanceTo(dekat[i]) < 0.05 ? (1.6 + w * 7) * kedip : 0; l.intensity += (tuju - l.intensity) * 0.12; });
    const P = this.g.post; P.rona = { gelap: L("#050300", "#05040f", w).lerp(new THREE.Color("#000a0c"), s), terang: new THREE.Color(0.04 * (1 - s), 0.018 * (1 - s), -0.03 * (1 - s) + 0.02 * s), sinar: new THREE.Vector4(1.0, 0.72 - w * 0.2, 0.34, 0.5 * (1 - w * 0.55) * (1 - s)), bloom: 1.05 + w * 0.25, kontras: 0.62 };
    P.sat = 1.04 - s * 0.2; P.vig = 0.96;
  }

  /* ---------- jejak kaki & tanda seru ---------- */
  private pasangJejak() {
    const N = 48, g = new THREE.PlaneGeometry(0.13, 0.2).rotateX(-Math.PI / 2), a = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); g.setAttribute("aA", a);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: "attribute float aA; varying vec2 u; varying float k; void main(){ u = uv; k = aA; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec2 u; varying float k; void main(){ vec2 p = floor(u * vec2(4.0, 6.0)); if ((p.x < 0.5 || p.x > 2.5) && (p.y < 0.5 || p.y > 4.5)) discard; if (p.y == 2.0) discard; gl_FragColor = vec4(0.13, 0.08, 0.03, k * 0.42); }" });
    const im = new THREE.InstancedMesh(g, m, N); im.frustumCulled = false; im.renderOrder = 1; for (let i = 0; i < N; i++) im.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); im.layers.set(1); this.scene.add(im); this.jejak = { im, a, t: Array(N).fill(99), ke: 0 };
  }
  private tapak(kanan: boolean, lari: boolean) {
    const p = this.pemain, s = kanan ? -1 : 1, k = p.at(lari ? 0.12 : 0.16, 0, s * 0.09), jenis: Alas = alas(k.x, k.z), y = tinggi(k.x, k.z);
    this.g.sound.play("langkah-" + jenis, lari ? 1.25 : 0.8);
    if (jenis === "tanah" || jenis === "rumput") {
      const J = this.jejak, i = J.ke; J.ke = (i + 1) % J.t.length; J.t[i] = jenis === "tanah" ? 0 : 3.4; J.im.setMatrixAt(i, new THREE.Matrix4().compose(k.clone().setY(y + 0.012), new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), p.facing), v(1, 1, 1))); J.im.instanceMatrix.needsUpdate = true;
      this.fx.emit({ n: lari ? 5 : 2, pos: k.clone().setY(y + 0.06), spread: [0.07, 0.02, 0.07], dir: v(-this.kv.x * 0.25, 0.7, -this.kv.z * 0.25), cone: 0.5, speed: [0.25, lari ? 1.3 : 0.7], drag: 3.2, gravity: -0.25, life: [0.35, 0.85], size: [0.1, lari ? 0.42 : 0.26], colors: jenis === "tanah" ? ["#e6cb8c", "#b8955a", "#8a6a3c"] : ["#a8a05a", "#7c7a3c"], kind: "puff", add: false, alpha: lari ? 0.72 : 0.5 });
      if (jenis === "rumput" && lari) this.fx.emit({ n: 2, pos: k.clone().setY(y + 0.1), cone: 0.8, dir: v(0, 1, 0), speed: [0.6, 1.7], drag: 1.5, gravity: 3.5, life: [0.4, 0.8], size: [0.07, 0.05], colors: ["#a8b04a", "#6c7a2c"], kind: "leaf", add: false });
    } else if (lari && jenis === "batu") this.fx.emit({ n: 2, pos: k.clone().setY(y + 0.05), spread: 0.05, dir: v(0, 1, 0), cone: 0.7, speed: [0.2, 0.7], drag: 3, life: [0.3, 0.6], size: [0.08, 0.24], colors: ["#cfc0a0", "#9a8a70"], kind: "puff", add: false, alpha: 0.4 });
  }
  private pasangSeru() {
    const G = ["...kkkkkkkk...", "..kwwwwwwwwk..", ".kwwwwrrwwwwk.", ".kwwwwrrwwwwk.", ".kwwwwrrwwwwk.", ".kwwwwrrwwwwk.", ".kwwwwrrwwwwk.", ".kwwwwwwwwwwk.", ".kwwwwrrwwwwk.", "..kwwwrrwwwk..", "...kkkwwkkk...", "......kk......"], w = 14, h = 12, d = new Uint8Array(w * h * 4), P: Record<string, string> = { k: "#2a1812", w: "#fbf3df", r: "#d8301f" };
    G.forEach((s, y) => [...s].forEach((c, x) => { if (P[c]) d.set([...hx(P[c]), 255], ((h - 1 - y) * w + x) * 4); }));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.53).translate(0, 0.27, 0), new THREE.MeshBasicMaterial({ map: finish(w, h, d, true, false), transparent: true, alphaTest: 0.5, depthTest: false })); m.renderOrder = 20; m.visible = false; m.rotation.x = -0.45; this.scene.add(m); this.seru = m;
  }
  private async kaget(a: Actor) {
    const m = this.seru; m.visible = true; m.position.copy(a.at(0, a.height + 0.28)); this.g.sound.play("seru");
    await this.g.tween(0.26, (k) => { m.scale.set(1, k < 0.6 ? k * 2 : 1.2 - (k - 0.6) * 0.5, 1); m.position.y = a.pos.y + a.height + 0.28 + Math.sin(Math.min(1, k * 1.2) * Math.PI) * 0.16; });
    await this.g.wait(0.55); m.visible = false;
  }

  /* ---------- masuk & keluar ---------- */
  /** `hasil` diisi kalau baru pulang dari duel. */
  async masuk(hasil: Hasil = "awal") {
    const { g } = this, S = g.store, id = S.state.trainer; this.hasil = hasil; this.batal();
    if (this.pemain.name !== id) { this.pemain.swap(id, this.sheets[id]); this.terang(this.pemain); }
    for (const o of this.orang) { o.a.visible = o.d.id !== id; o.sibuk = false; o.ke = 0; o.diam = 1; const y = tinggi(o.d.x, o.d.z); o.a.pos.set(o.d.x, y, o.d.z); o.a.facing = o.d.hadap; o.a.play(o.d.gerak && o.a.punya(o.d.gerak) ? (o.d.gerak === "lose" && hasil === "win" ? "win" : o.d.gerak) : "idle"); }
    this.arga.play("idle"); this.arga.facing = 0; this.suram = 0; this.badai = 0; this.waktu = hasil === "awal" ? 0 : 0.85; this.pintu = hasil === "win" ? 1 : 0; this.kunci = true; this.kv.set(0, 0, 0); this.jalur = []; this.kenal = hasil !== "awal"; this.sudahTantang = hasil !== "awal";
    this.pemain.play("idle"); this.pemain.mat.u.uDissolve.value = 0;
    if (hasil === "awal") { this.pemain.pos.set(-9.2, tinggi(-9.2, 9.0), 9.0); this.pemain.facing = 0.5; } else { this.pemain.pos.set(6.55, L2, -8.5); this.pemain.facing = 2.7; }
    angin.uJejak.value.copy(this.pemain.pos); this.pemain.lantai = this.pemain.pos.y;
    S.set({ phase: "peta", hud: false, bars: false, line: null, card: null, prompt: null, balon: null, ajak: null, tempat: null, popups: [] });
    g.sound.peta(true); g.flash("#0a0805", 1, 1.1);
    if (hasil === "awal") {
      // pembuka: melayang dari gerbang turun ke perkemahan
      const a = v(6.2, L2 + 1.2, -8.5), b = v(-7.4, 1, 7.4); let k = 0; this.kam.f.copy(a); this.kam.h = 16.5; this.kam.el = 31;
      this.arahan = { f: () => a.clone().lerp(b, ease.io(k)).add(v(0, Math.sin(ease.io(k) * Math.PI) * 0.8, 0)), h: 15.5, el: 29, cepat: 9 }; S.set({ bars: true });
      await g.tween(4.2, (q) => { k = q; if (this.arahan) this.arahan.h = 16.5 - 3.9 * ease.io(q); });
      S.set({ bars: false, tempat: { nama: "Kampung Lereng Arga", sub: "Kaki gerbang candi, sore hari" } }); this.lepas(); void g.wait(3.6).then(() => S.set({ tempat: null }));
      S.set({ tugas: "Temui Ki Arga di gerbang candi" });
    } else {
      this.kam.f.copy(this.pemain.pos).add(v(0, 1, -0.6)); this.kam.h = 12.5; this.arahan = { f: () => this.pemain.pos.clone().lerp(this.arga.pos, 0.5).add(v(0.2, 1.1, 0)), h: 10, el: 24, az: 13, cepat: 2 };
      await g.wait(1.1); this.arga.play("talk");
      for (const t of KI_ARGA[hasil].slice(0, 1)) await this.bicara(this.arga, t);
      this.arga.play("idle"); this.lepas(); S.set({ tugas: hasil === "win" ? "Gerbang sudah terbuka. Kampung menunggu ceritamu" : "Tantang Ki Arga lagi kapan pun kamu siap" });
    }
  }
  /** kendali kembali ke pemain, fokusnya juga: lawan bicara tidak lagi jadi subjek. */
  private lepas() { this.arahan = undefined; this.pembicara = undefined; this.kunci = false; this.cepatKam = 2.2; }
  /** hentikan semua percakapan yang sedang jalan (ganti trainer, mulai ulang). */
  batal() { this.jawabFn = undefined; this.pembicara = undefined; this.arahan = undefined; this.pegang = undefined; this.tekan.clear(); this.dituju = undefined; this.seru.visible = false; this.g.store.set({ balon: null, ajak: null, tempat: null, tugas: null }); }

  /* ---------- percakapan ---------- */
  bicara(a: Actor, teks: string, pilihan?: string[]) {
    this.pembicara = a; const id = ++this.balonId, nama = TRAINERS[a.name]?.name ?? ""; this.g.store.set({ balon: { id, nama, teks, pilihan }, ajak: null });
    return new Promise<number>((ok) => { this.jawabFn = (i) => { this.jawabFn = undefined; this.g.store.set({ balon: null }); ok(i); }; });
  }
  /** dipanggil balon saat pemain menekan lanjut. */
  jawab(i = 0) { this.g.sound.play("select"); this.jawabFn?.(i); }
  private hadapkan(a: Actor, ke: THREE.Vector3, dur = 0.28) { const d0 = a.facing, d = Math.atan2(Math.sin(Math.atan2(ke.x - a.pos.x, ke.z - a.pos.z) - d0), Math.cos(Math.atan2(ke.x - a.pos.x, ke.z - a.pos.z) - d0)); return this.g.tween(dur, (k) => (a.facing = d0 + d * k), ease.out); }
  /** putar kamera sedikit kalau pemain dan lawan bicara berdiri segaris dengan pandangan, supaya tidak saling menutupi. */
  private sudut(p: THREE.Vector3, q: THREE.Vector3) { const x = p.x - q.x, z = p.z - q.z; return Math.abs(x) > 0.85 ? 0 : -(Math.sign(x) || -1) * Math.sign(z) * 17; }
  private async obrol(o: Orang) {
    this.kunci = true; o.sibuk = true; this.jalur = []; this.kv.set(0, 0, 0); this.pemain.play("idle"); const p = this.pemain, semula = o.d.hadap;
    this.arahan = { f: () => p.pos.clone().lerp(o.a.pos, 0.55).add(v(0, 1.35, 0)), h: 9.6, el: 25, az: this.sudut(p.pos, o.a.pos), cepat: 2.6 };
    void this.hadapkan(p, o.a.pos); await this.hadapkan(o.a, p.pos);
    for (const t of o.d.kata[this.hasil]) { o.a.play("talk"); const j = this.bicara(o.a, t); void this.g.wait(Math.min(2.6, t.length * 0.03 + 0.2)).then(() => { if (o.a.playing === "talk") o.a.play("idle"); }); await j; }
    o.a.play("idle"); this.lepas();
    await this.g.wait(0.9); if (!o.d.rute) { const q = o.a.pos.clone().add(v(Math.sin(semula), 0, Math.cos(semula))); await this.hadapkan(o.a, q, 0.4); if (o.d.gerak && o.a.punya(o.d.gerak)) o.a.play(o.d.gerak); } o.sibuk = false;
  }
  private async temuiArga() {
    const { g, arga, pemain: p } = this, S = g.store; this.kunci = true; this.jalur = []; this.kv.set(0, 0, 0); p.play("idle"); S.set({ ajak: null });
    if (!this.kenal) { // pertama kali: Ki Arga yang menyadari duluan
      void this.kaget(arga); await g.wait(0.35); S.set({ bars: true });
      const dari = p.pos.clone(), ke = v(6.55, L2, -8.5), L = dari.distanceTo(ke); this.arahan = { f: () => p.pos.clone().lerp(arga.pos, 0.6).add(v(0.2, 1.15, 0)), h: 10, el: 24, az: 13, cepat: 1.9 };
      if (L > 0.15) { void this.hadapkan(p, ke, 0.2); const n = p.punya("jelajah") ? "jelajah" : "walk"; p.play(n); p.speed = this.tempo(n, 1.9); await g.tween(L / 1.9, (k) => { p.pos.lerpVectors(dari, ke, k); p.pos.y = p.lantai = tinggi(p.pos.x, p.pos.z); }); p.play("idle"); }
      void this.hadapkan(p, arga.pos); await this.hadapkan(arga, p.pos); arga.play("talk"); for (const t of KI_ARGA.buka) await this.bicara(arga, t); this.kenal = true;
    } else { this.arahan = { f: () => p.pos.clone().lerp(arga.pos, 0.55).add(v(0.2, 1.15, 0)), h: 10, el: 24, az: this.sudut(p.pos, arga.pos), cepat: 2.2 }; void this.hadapkan(p, arga.pos); await this.hadapkan(arga, p.pos); arga.play("talk"); if (this.hasil !== "awal") await this.bicara(arga, KI_ARGA[this.hasil][1]); }
    const j = await this.bicara(arga, KI_ARGA.tanya, ["Siap", "Nanti dulu"]);
    if (j === 1) { await this.bicara(arga, KI_ARGA.nanti); arga.play("idle"); S.set({ bars: false, tugas: "Tantang Ki Arga kapan pun kamu siap" }); this.lepas(); return; }
    await this.bangkit();
  }
  /** REAKSI: tongkat menghentak, gerbang terbangun, seluruh kampung ikut kaget, lalu gambar pecah ke arena. */
  private async bangkit() {
    const { g, arga, pemain: p } = this, S = g.store, F = this.fx, pintu = v(7.6, L2 + 1.5, -12.2); S.set({ bars: true, tugas: null });
    g.sound.petaRedam(); arga.play("talk"); await this.bicara(arga, KI_ARGA.siap);
    arga.play("command", { restart: true }); g.sound.play("charge", 0.42); F.gather(arga.at(0.4, 0.2), 26, 2, ["#eafffa", "#2ff0cf"], 0.09); await g.wait(0.42);
    // hentakan
    const c = arga.at(0.35, 0); g.sound.play("boom"); g.sound.play("heavy"); g.shake(1); g.hitstop(0.07); g.flash("#d8fff4", 0.34, 0.22); g.shockwave(c, 0.06, 0.8); g.punch(0.09, 0.012, 0.5);
    F.ring(c, "#c8fff0", 5, 0.8, 1.3); F.ring(c, "#2ff0cf", 7.5, 1.15, 0.9); F.crack(c, 4.6, "#2ff0cf", 9, 0.35, L2); F.dustRing(c, 2.2, 44, ["#e0cc9c", "#a89068", "#6c5a42"]); F.debris(c, 26, 5.5, [0.06, 0.24], 1, L2); F.light(c.clone().setY(L2 + 1), "#7affea", 42, 0.8, { dist: 13 }); F.sigil(c, "#2ff0cf", 5, 3.2, 1.7);
    this.satwa.kaget(c, 60); this.guncangDaun(60); this.badai = 1;
    // para penonton di dekat gerbang ikut bersiaga
    for (const o of this.orang) if (o.a.visible && o.a.pos.y > 3) { o.a.face(arga.pos); o.a.play("brace"); }
    p.play("brace"); void g.tween(1.1, (k) => { this.suram = k; }, ease.out); await g.wait(0.75);
    // pintu terbuka, cahaya tumpah
    g.sound.play("derit", 1.3); g.sound.play("rumble", 1.8); g.rumble(1.1); this.arahan = { f: () => p.pos.clone().lerp(pintu, 0.62).add(v(0, 0.55, 0)), h: 10.8, el: 21, az: 7, cepat: 1.7 };
    void g.tween(1.5, (k) => (this.pintu = k), ease.io); for (let i = 0; i < 14; i++) { F.gather(pintu, 5, 4.4, ["#ffffff", "#2ff0cf", "#7affea"], 0.1); this.guncangDaun(5, pintu); if (i === 7) { g.sound.play("roarRhino"); F.pillar(v(7.6, L2, -12), "#2ff0cf", 2.2, 9, 1.4, 1.6); } await g.wait(0.12); }
    // tersedot ke dalam gerbang, lalu pecah
    g.sound.play("charge", 0.7); this.arahan = { f: () => pintu.clone().add(v(0, 0.2, 0)), h: 7.8, el: 19, az: 0, cepat: 4.5 }; g.post.center.set(0.5, 0.5);
    await g.tween(0.78, (k) => { this.kam.roll = -k * k * 16; g.post.blur = k * k * 0.34; g.post.ca = k * k * 0.02; g.post.lines = k * 0.32; }, ease.lin); g.rumble(0);
    g.post.potret(); await g.wait(0.034, true); this.kam.roll = 0; this.badai = 0; g.keDuel();
  }
  private guncangDaun(n: number, ke?: THREE.Vector3) { const f = this.kam.f; for (let i = 0; i < n; i++) this.fx.emit({ n: 1, pos: f.clone().add(v(rnd(-8, 8), rnd(1, 5), rnd(-5, 4))), dir: v(0.6, 0.4, -0.4), cone: 0.6, speed: [1, 4], drag: ke ? 1.2 : 0.8, gravity: ke ? 0 : 0.7, life: [1.2, 2.6], size: [0.15, 0.12], colors: ["#c8b44a", "#8a9a3a", "#d8843a"], kind: "leaf", add: false, attract: ke, pull: 11, swirl: 9 }); }

  /* ---------- masukan ---------- */
  private get bebas() { return !this.kunci && this.g.store.state.phase === "peta" && !this.g.store.state.balon; }
  tombol(e: KeyboardEvent, turun: boolean) {
    const k = { KeyW: "u", ArrowUp: "u", KeyS: "d", ArrowDown: "d", KeyA: "l", ArrowLeft: "l", KeyD: "r", ArrowRight: "r", ShiftLeft: "lari", ShiftRight: "lari" }[e.code];
    if (k) { if (turun) { this.tekan.add(k); if (k !== "lari") { this.jalur = []; this.dituju = undefined; } } else this.tekan.delete(k); if (k !== "lari") e.preventDefault(); return; }
    if (turun && !e.repeat && (e.key === "Enter" || e.key === " " || e.code === "KeyE") && this.bebas) { e.preventDefault(); this.sapa(); }
  }
  lepasSemua() { this.tekan.clear(); this.pegang = undefined; }
  /** ajak bicara yang terdekat (tombol Enter, spasi, E, atau tombol di layar). */
  sapa() { if (!this.bebas) return; const d = this.terdekat(); if (d === "arga") void this.temuiArga(); else if (d) void this.obrol(d); }
  private terdekat(): Orang | "arga" | undefined {
    const p = this.pemain.pos; let m = 1.55, h: Orang | "arga" | undefined; for (const o of this.orang) if (o.a.visible && !o.sibuk) { const d = o.a.pos.distanceTo(p); if (d < m) { m = d; h = o; } } if (this.arga.pos.distanceTo(p) < Math.max(m, 2.6)) h = "arga"; return h;
  }
  turun(e: PointerEvent) { if (this.bebas) this.pegang = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: 0, geser: 0 }; }
  geser(e: PointerEvent) { const q = this.pegang; if (q) { q.geser = Math.max(q.geser, Math.hypot(e.clientX - q.x0, e.clientY - q.y0)); q.x = e.clientX; q.y = e.clientY; } else this.g.kursor(this.bebas && this.kena(e.clientX, e.clientY) ? "pointer" : ""); }
  naik() {
    const q = this.pegang; this.pegang = undefined; if (!q || !this.bebas || q.t > 0.28) return;
    const o = this.kena(q.x, q.y); if (o) { this.dituju = o; const a = o === "arga" ? this.arga : o.a; const d = this.pemain.pos.clone().sub(a.pos).setY(0); if (d.length() < 1.5) { this.dituju = undefined; if (o === "arga") void this.temuiArga(); else void this.obrol(o); return; } this.ke(a.pos.x + (d.x / d.length()) * 1.0, a.pos.z + (d.z / d.length()) * 1.0); return; }
    this.dituju = undefined; const t = this.tanahDi(q.x, q.y); if (t) { this.ke(t.x, t.z); const h = this.jalur.at(-1); if (h) this.fx.ring(v(h[0], tinggi(h[0], h[1]), h[1]), "#ffe6a0", 0.42, 0.5, 1.5); }
  }
  private ke(x: number, z: number) { this.jalur = this.rintang.jalur(this.pemain.pos.x, this.pemain.pos.z, x, z); this.macet = this.ulang = 0; }
  private kena(x: number, y: number): Orang | "arga" | undefined {
    const uji = (a: Actor) => { const lo = this.g.project(a.at(0, 0)), hi = this.g.project(a.at(0, a.height)), W = window.innerWidth, H = window.innerHeight, h = (hi.y - lo.y) * H; return Math.abs(x - lo.x * W) < h * 0.36 && y < (1 - lo.y) * H + h * 0.1 && y > (1 - hi.y) * H - h * 0.08; };
    if (uji(this.arga)) return "arga"; return this.orang.find((o) => o.a.visible && !o.sibuk && uji(o.a));
  }
  /** titik tanah di bawah kursor: sinar kamera berjalan sampai menyentuh medan. */
  private tanahDi(x: number, y: number) {
    const c = this.g.camera, o = c.position, d = v((x / window.innerWidth) * 2 - 1, 1 - (y / window.innerHeight) * 2, 0.5).unproject(c).sub(o).normalize(); if (d.y > -0.01) return;
    for (let t = (o.y - 5) / -d.y; t < 70; t += 0.12) { const p = o.clone().addScaledVector(d, t); if (p.y <= tinggi(p.x, p.z) + 0.02 || p.y < -0.5) return p; }
  }

  /* ---------- tiap frame ---------- */
  /** pengali klip supaya telapak mengikuti laju; lembar sprite punya langkah sendiri. */
  private tempo(n: string, s: number) { return n === "jelajah" ? s / PUTARAN.jelajah : n === "lari" ? s / PUTARAN.lari : Math.min(1.75, 0.45 + s * 0.4); }
  private melangkah(dt: number) {
    const p = this.pemain, T = this.tekan; let x = 0, z = 0, lari = T.has("lari");
    if (this.bebas) {
      x = (T.has("r") ? 1 : 0) - (T.has("l") ? 1 : 0); z = (T.has("d") ? 1 : 0) - (T.has("u") ? 1 : 0);
      const q = this.pegang; if (q) { q.t += dt; if (q.t > 0.28 || q.geser > 14) { q.t = Math.max(q.t, 0.29); this.jalur = []; this.dituju = undefined; const s = this.g.project(p.at(0, 0.6)), dx = q.x - s.x * window.innerWidth, dy = (q.y - (1 - s.y) * window.innerHeight) * 1.7, L = Math.hypot(dx, dy); if (L > 26) { x = dx / L; z = dy / L; lari = L > window.innerHeight * 0.3; } } }
      if (!x && !z && this.jalur.length) { const [a, b] = this.jalur[0], dx = a - p.pos.x, dz = b - p.pos.z, L = Math.hypot(dx, dz); let sisa = L; for (let i = 1; i < this.jalur.length; i++) sisa += Math.hypot(this.jalur[i][0] - this.jalur[i - 1][0], this.jalur[i][1] - this.jalur[i - 1][1]); if (L < 0.14) { this.jalur.shift(); if (!this.jalur.length && this.dituju) { const o = this.dituju; this.dituju = undefined; this.kv.set(0, 0, 0); p.play("idle"); if (o === "arga") void this.temuiArga(); else if (o.a.pos.distanceTo(p.pos) < 2.2) void this.obrol(o); } } else { x = dx / L; z = dz / L; lari = lari || sisa > 4.5 || (this.lajuHal > 3 && sisa > 1.2); } }
    }
    const L = Math.hypot(x, z), s = L ? (lari ? LAJU.lari : LAJU.jalan) : 0, tx = L ? (x / L) * s : 0, tz = L ? (z / L) * s : 0, q = 1 - Math.exp(-dt * (L ? 11 : 15)); this.kv.x += (tx - this.kv.x) * q; this.kv.z += (tz - this.kv.z) * q;
    const dari = p.pos.clone(); let dx = this.kv.x * dt, dz = this.kv.z * dt; const y = tinggi(p.pos.x, p.pos.z), jepit = !this.rintang.bisa(p.pos.x, p.pos.z, y), arah = Math.hypot(dx, dz) || 1;
    // kalau berdiri terlalu mepet penghalang, langkah menjauh tetap boleh supaya tidak pernah terkunci
    const ok = (a: number, b: number) => this.rintang.bisa(p.pos.x + a, p.pos.z + b, y) || (jepit && this.rintang.bisa(p.pos.x + (a / arah) * 0.4, p.pos.z + (b / arah) * 0.4, y));
    if (Math.hypot(dx, dz) > 1e-5) {
      if (!ok(dx, dz)) { // meluncur di sepanjang penghalang
        let lolos = false; for (const a of [0.45, -0.45, 0.9, -0.9, 1.3, -1.3]) { const c = Math.cos(a), w = Math.sin(a), k = Math.max(0.35, c), ex = (dx * c - dz * w) * k, ez = (dx * w + dz * c) * k; if (ok(ex, ez)) { dx = ex; dz = ez; lolos = true; break; } } if (!lolos) dx = dz = 0;
      }
      p.pos.x += dx; p.pos.z += dz;
    }
    const nyata = Math.hypot(p.pos.x - dari.x, p.pos.z - dari.z) / Math.max(dt, 1e-4); this.lajuHal += (nyata - this.lajuHal) * Math.min(1, dt * 12);
    if (this.jalur.length) { this.macet = nyata < 0.3 ? this.macet + dt : 0; if (this.macet > 0.35) { const [a, b] = this.jalur[this.jalur.length - 1], ulang = this.ulang++ < 2; this.jalur = []; if (ulang) { const d = this.dituju; this.jalur = this.rintang.jalur(p.pos.x, p.pos.z, a, b); this.dituju = d; this.macet = 0; } else this.dituju = undefined; } }
    if (L && this.bebas) { const a = Math.atan2(nyata > 0.4 ? dx : tx, nyata > 0.4 ? dz : tz), d = Math.atan2(Math.sin(a - p.facing), Math.cos(a - p.facing)); p.facing += d * (1 - Math.exp(-dt * 13)); }
    if (this.bebas) {
      if (this.lajuHal > 0.35 && (L || this.lajuHal > 0.9)) { const l = this.lajuHal > 3.2, n = p.punya("jelajah") ? (l ? "lari" : "jelajah") : "walk"; if (p.playing !== n) p.play(n, { fase: ["jelajah", "lari", "walk"].includes(p.playing) ? p.fase : 0 }); p.speed = this.tempo(n, this.lajuHal); } else if (p.playing !== "idle") p.play("idle");
    }
    // telapak menyentuh tanah
    if (["jelajah", "lari", "walk"].includes(p.playing)) { const f = p.fase, f0 = this.fase0; if (f < f0) this.tapak(true, this.lajuHal > 3.2); else if (f0 < 0.5 && f >= 0.5) this.tapak(false, this.lajuHal > 3.2); this.fase0 = f; } else this.fase0 = 0;
    const h = tinggi(p.pos.x, p.pos.z); p.lantai = h; p.pos.y += (h - p.pos.y) * (1 - Math.exp(-dt * 20));
  }
  private hidupkan(dt: number) {
    const p = this.pemain.pos;
    for (const o of this.orang) {
      const { a, d } = o; if (!a.visible) continue; const j = a.pos.distanceTo(p);
      if (d.rute && !o.sibuk) {
        if (o.diam > 0) { o.diam -= dt; if (a.playing !== "idle" && a.playing !== "brace") a.play("idle"); } else {
          const [x, z, t] = d.rute[(o.ke + 1) % d.rute.length], dx = x - a.pos.x, dz = z - a.pos.z, L = Math.hypot(dx, dz), n = a.punya("jelajah") ? "jelajah" : "walk";
          if (L < 0.06) { o.ke = (o.ke + 1) % d.rute.length; o.diam = t * rnd(0.8, 1.3); a.play("idle"); } else if (j < 0.8 && (p.x - a.pos.x) * dx + (p.z - a.pos.z) * dz > 0) a.play("idle"); // pemain menghalangi: menunggu
          else { const s = 1.15; a.play(n); a.speed = this.tempo(n, s); a.pos.x += (dx / L) * s * dt; a.pos.z += (dz / L) * s * dt; const w = Math.atan2(dx, dz), e = Math.atan2(Math.sin(w - a.facing), Math.cos(w - a.facing)); a.facing += e * (1 - Math.exp(-dt * 8)); }
        }
      }
      a.lantai = a.pos.y = tinggi(a.pos.x, a.pos.z) + (d.id === "banyu" ? 0.06 : 0);
    }
  }
  private kamera(dt: number, real: number) {
    const g = this.g, c = g.camera, k = this.kam, asp = c.aspect, tegak = Math.min(1.62, Math.max(1, Math.pow(1.7 / asp, 0.38))), A = this.arahan, p = this.pemain.pos; this.cepatKam += (4.6 - this.cepatKam) * Math.min(1, real * 1.5);
    // laju naik turun ikut didahului, jadi di tangga kamera tidak tertinggal
    const B = this.bidik, vy = real > 0 ? Math.max(-4, Math.min(4, (p.y - B.y0) / real)) : 0; B.y0 = p.y; B.naik += (vy - B.naik) * Math.min(1, real * 12); const dulu = 1 / this.cepatKam;
    const tuju = A ? A.f() : v(p.x + this.kv.x * 0.32, p.y + 0.95 + B.naik * dulu, p.z + this.kv.z * dulu), h = (A?.h ?? LUAS) * tegak, s = 1 - Math.exp(-real * (A?.cepat ?? this.cepatKam));
    const lb = (h * asp) / 2, tepi = Math.min(0, lb * 0.84 - (X1 - X0) / 2); tuju.x = Math.max(tepi, Math.min(-tepi, tuju.x)); tuju.z = Math.max(-10.2, Math.min(8.4 - Math.max(0, h - LUAS) * 0.85, tuju.z));
    k.f.lerp(tuju, s); k.h += (h - k.h) * s; k.el += ((A?.el ?? 27) - k.el) * s; k.az += ((A?.az ?? 0) - k.az) * s;
    const e = (k.el * Math.PI) / 180, a = (k.az * Math.PI) / 180, D = k.h / (2 * Math.tan((FOV * Math.PI) / 360));
    c.fov = FOV; c.position.set(k.f.x + Math.sin(a) * Math.cos(e) * D, k.f.y + Math.sin(e) * D, k.f.z + Math.cos(a) * Math.cos(e) * D); c.up.set(0, 1, 0); c.lookAt(k.f); g.goyang(real, D * 0.02, k.roll);
    c.updateProjectionMatrix(); c.updateMatrixWorld();
    // pita tajam dan jarak fokus dihitung dari badan tokoh di frame ini juga: tidak ada jeda, setinggi apa pun pijakannya
    const t = g.post.tilt, a0 = this.pembicara ?? this.pemain, lepas = !!A && !this.pembicara, siapa = a0.name + (lepas ? "*" : ""), badan = a0.at(0, 0.85), y = Math.max(lepas ? 0.3 : 0.1, Math.min(lepas ? 0.66 : 0.9, g.project(badan).y)), dalam = lepas ? D : -badan.applyMatrix4(c.matrixWorldInverse).z;
    if (siapa !== B.siapa) { if (B.siapa) { B.geser = B.y - y; B.dalam = B.d - dalam; } B.siapa = siapa; }
    const sisa = Math.exp(-real * 5); B.geser *= sisa; B.dalam *= sisa; B.y = y + B.geser; B.d = dalam + B.dalam;
    t.kuat = 1; t.pusat = B.y; t.tajam = 0.14; t.luas = 0.36; t.jari = 0.017;
    // pemain dalam ruang kamera: daun di depannya menipis
    angin.uLayar.value.copy(this.pemain.at(0, 0.85)).applyMatrix4(c.matrixWorldInverse); angin.uLayar.value.z *= -1; void dt;
    return B.d;
  }
  private suasanaPartikel(dt: number) {
    const F = this.fx, f = this.kam.f, T = this.T, w = this.waktu;
    T.debu += dt; while (T.debu > 0.05) { T.debu -= 0.05; F.emit({ n: 1, pos: f.clone().add(v(rnd(-11, 11), rnd(-0.5, 5), rnd(-6, 7))), dir: v(0.5, 0.05, 0.1), cone: 0.8, speed: [0.06, 0.34], life: [3, 7], size: [0.036, 0.026], colors: ["#fff0c8", "#ffd99a"], gain: 1.5 * (1 - w * 0.6), alpha: 0.75 }); }
    T.daun += dt * (1 + this.badai * 9); while (T.daun > 0.5) { T.daun -= 0.5; F.emit({ n: 1, pos: f.clone().add(v(rnd(-12, 8), rnd(3, 6), rnd(-6, 5))), dir: v(0.7 + this.badai * 2, -0.6, 0.15), cone: 0.35, speed: [0.5, 1.1 + this.badai * 4], life: [4, 7], size: [0.13, 0.13], colors: Math.random() < 0.5 ? ["#d8b04a", "#b8843a"] : ["#a8b04a", "#7c8a3a"], kind: "leaf", add: false }); }
    T.api += dt; while (T.api > 0.05) {
      T.api -= 0.05; const a = this.bangunan.api; if (a.distanceTo(f) < 14) { F.emit({ n: 1, pos: a.clone().add(v(0, 0.18, 0)), spread: [0.17, 0.04, 0.12], dir: v(0.1, 1, 0), cone: 0.14, speed: [0.9, 1.7], drag: 0.9, life: [0.35, 0.75], size: [0.46, 0.09], colors: ["#fff0a8", "#ffae2e", "#ff5a18", "#7a1a18"], gain: 1.25, kind: "flame" }); if (Math.random() < 0.14) F.emit({ n: 1, pos: a.clone().add(v(0, 0.5, 0)), spread: 0.15, dir: v(0.2, 1, 0), cone: 0.3, speed: [0.7, 1.5], drag: 0.3, life: [1, 2.2], size: [0.045, 0.02], colors: ["#ffd070", "#ff6a20"], gain: 2.6 }); }
      for (const o of this.bangunan.obor) if (o.distanceTo(f) < 13) F.emit({ n: 1, pos: o, spread: [0.09, 0.03, 0.09], dir: v(0.12 + this.badai * 0.8, 1, 0), cone: 0.12, speed: [0.8, 1.5], drag: 0.9, life: [0.3, 0.6], size: [0.36, 0.08], colors: this.suram > 0.5 ? ["#eafffa", "#4affdc", "#128a7a"] : ["#fff0a8", "#ffae2e", "#ff5a18", "#7a1a18"], gain: 1.25, kind: "flame" });
      if (Math.random() < 0.3) for (const s of this.bangunan.asap) if (Math.abs(s.x - f.x) < 12) F.emit({ n: 1, pos: s, spread: 0.08, dir: v(0.35, 1, -0.1), cone: 0.12, speed: [0.35, 0.7], drag: 0.12, life: [2.2, 4], size: [0.22, 1.25], colors: ["#cfc4a4", "#a89c84", "#7a7468"], kind: "puff", add: false, alpha: 0.24 });
    }
    T.kabut += dt; while (T.kabut > 0.07) { T.kabut -= 0.07; if (Math.abs(f.x + 10.4) < 15) { F.emit({ n: 1, pos: v(-10.4 + rnd(-1.1, 1.1), AIR + 0.1, -9.3 + rnd(-0.2, 0.3)), dir: v(0.1, 1, 0.5), cone: 0.4, speed: [0.4, 1.3], drag: 1.2, gravity: 0.2, life: [0.8, 1.9], size: [0.3, 1.2], colors: ["#f4fff8", "#c4e0dc"], kind: "puff", add: false, alpha: 0.32 }); if (Math.random() < 0.12) this.air.riak(-10.4 + rnd(-1, 1), -8.4 + rnd(-0.4, 0.8), 0.5); } }
    if (w > 0.4) { T.kunang += dt; while (T.kunang > 0.16) { T.kunang -= 0.16; const x = f.x + rnd(-10, 10), z = f.z + rnd(-6, 6); F.emit({ n: 1, pos: v(x, Math.max(0, tinggi(x, z)) + rnd(0.3, 1.7), z), cone: 1, speed: [0.1, 0.5], swirl: 1, life: [1.6, 3.6], size: [0.075, 0.03], colors: ["#e8ff8a", "#b8f04a", "#5a8a20"], gain: 3.2 }); } }
  }
  private balonLetak() {
    const el = this.balonEl, a = this.pembicara; if (!el || !a) return;
    const s = this.g.project(a.at(0, a.height + 0.2)), W = window.innerWidth, H = window.innerHeight, x = s.x * W, y = (1 - s.y) * H, w = el.offsetWidth, h = el.offsetHeight, kiri = Math.max(12, Math.min(W - w - 12, x - w * 0.5)), atas = Math.max(H * 0.06, Math.min(H * 0.5, y - h - 46));
    el.style.transform = `translate(${Math.round(kiri)}px, ${Math.round(atas)}px)`; el.style.setProperty("--ekor", `${Math.max(34, Math.min(w - 34, x - kiri))}px`); el.style.setProperty("--panjang", `${Math.max(12, y - atas - h - 2)}px`); el.style.visibility = "visible";
  }
  update(dt: number, real: number) {
    const g = this.g, T = g.time; angin.uT.value = T; angin.uKuat.value += (1 + this.badai * 3.2 - angin.uKuat.value) * Math.min(1, dt * 4);
    this.melangkah(dt); this.hidupkan(dt); const p = this.pemain.pos; angin.uPemain.value.copy(p); angin.uJejak.value.lerp(p, 1 - Math.exp(-dt * 2.6));
    const D = this.kamera(dt, real);
    if (this.bebas) { const d = this.terdekat(), n = d === "arga" ? "Ki Arga" : d ? TRAINERS[d.d.id].name : null; if ((g.store.state.ajak ?? null) !== n) g.store.set({ ajak: n }); if (!this.sudahTantang && p.y > 3.6 && p.distanceTo(this.arga.pos) < 3.7) { this.sudahTantang = true; void this.temuiArga(); } } else if (g.store.state.ajak) g.store.set({ ajak: null });
    this.suasana(); this.suasanaPartikel(dt); this.satwa.update(dt, T, p, this.lajuHal); this.air.update(dt);
    for (const u of this.bangunan.kain) u.value = T * (1 + this.badai * 0.6);
    for (const a of this.bangunan.gantung) { a.g.rotation.z = (Math.sin(T * 1.5 + a.s) * 0.1 + 0.04) * a.k * angin.uKuat.value; a.g.rotation.x = Math.sin(T * 1.13 + a.s * 2) * 0.06 * a.k * angin.uKuat.value; }
    this.bangunan.daun[0].rotation.y = this.pintu * 1.75; this.bangunan.daun[1].rotation.y = -this.pintu * 1.75; this.bangunan.celah.uniforms.k.value = Math.max(this.pintu * (this.hasil === "win" ? 0.55 : 0), this.suram * this.pintu); this.bangunan.celah.uniforms.t.value = T; this.bangunan.kala.u.uGlow.value = 0.5 + this.suram * 3.2;
    const pc = this.scene.getObjectByName("pancing"), pl = pc?.getObjectByName("pelampung"); if (pc && pl) { pc.visible = this.orang.find((o) => o.d.id === "banyu")!.a.visible; pl.position.y = AIR + 0.02 + Math.sin(T * 1.9) * 0.025; if (Math.random() < dt * 0.3) this.air.riak(pl.position.x, pl.position.z, 0.45); }
    const J = this.jejak; for (let i = 0; i < J.t.length; i++) { J.t[i] += dt; J.a.setX(i, Math.max(0, 1 - J.t[i] / 6)); } J.a.needsUpdate = true;
    if (this.seru.visible) this.seru.position.x = this.arga.pos.x;
    for (const o of this.orang) { o.badan.x = o.a.pos.x; o.badan.z = o.a.pos.z; o.badan.r = o.a.visible ? 0.2 : -9; if (!o.a.visible) { o.a.group.visible = false; continue; } o.a.luput = Math.abs(o.a.pos.x - this.kam.f.x) > this.kam.h * g.camera.aspect * 0.5 + 2.5 || Math.abs(o.a.pos.z - this.kam.f.z) > 17; if (!o.a.luput) o.a.update(dt, g.camera); else o.a.group.visible = false; }
    this.arga.update(dt, g.camera); this.pemain.update(dt, g.camera); this.fx.update(dt);
    // bayangan awan digambar ulang seperlunya
    this.gobo.t += real; if (this.gobo.t > 1 / 24) { this.gobo.t = 0; const r = g.renderer, rt = r.getRenderTarget(), sm = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.gobo.rt); r.render(this.gobo.scene, g.camera); r.setRenderTarget(rt); r.shadowMap.autoUpdate = sm; }
    // jarak ke air dan api menentukan keras suaranya
    g.sound.jarak(Math.max(0, 1 - Math.hypot(p.x + 10.4, p.z + 9) / 16), Math.max(0, 1 - Math.max(0, tepiAir(p.x, p.z)) / 7) * (p.y > 1 ? 0.5 : 1), Math.max(0, 1 - p.distanceTo(this.bangunan.api) / 6));
    this.balonLetak(); return { fokus: D, rentang: 15, bokeh: 4.2 };
  }
  /** susun shader di muka supaya masuk map tidak tersendat. */
  panaskan() { const g = this.g; this.scene.add(new THREE.Object3D()); g.camera.layers.enable(1); this.kamera(0, 0); g.post.tilt.kuat = 0; g.renderer.compile(this.scene, g.camera); this.rintang.siapkan(); }
}

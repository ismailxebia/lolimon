import * as THREE from "three";
import { LAWAN, LIAR_SAJA, MONSTERS, TRAINERS } from "./data";
import { bisaPadat, buatPadat, type Padat } from "./lembarPadat";
import { HP } from "./mutu";
import { KARAKTER } from "./tokoh/karakter";

export interface AnimMeta { start: number; count: number; fps: number; loop: boolean; lebar?: { x: number; w: number; asal: [number, number][] } }
export interface SheetMeta { w: number; h: number; ox: number; oy: number; cols: number; dirs: number; rows?: number; ppu: number; anims: Record<string, AnimMeta> }
/** badan 3D yang dirender ke tekstur tiap frame: tokoh (tokoh/piksel.ts) atau monster imut (tokoh/makhluk.ts). */
export interface Hidup { readonly bayangan: THREE.Texture; pose(klip: string, t: number, dt: number, kedip?: boolean, pos?: THREE.Vector3, hadap?: number): void; render(yaw: number, pitch: number, cahaya?: number): void }
export interface Sheet { meta: SheetMeta; color: THREE.Texture; aux: THREE.Texture; /** pengganti lembar gambar. */ live?: Hidup; /** lembar versi HP: `color` berisi nomor, warnanya di tabel. */ padat?: Padat; /** lembarnya baru dimuat saat dipanggil; tanpa ini lembarnya sudah lengkap. */ siap?: () => Promise<void> }

const loader = new THREE.TextureLoader();
function aturLembar(color: THREE.Texture, aux: THREE.Texture) {
  color.colorSpace = THREE.SRGBColorSpace; color.magFilter = color.minFilter = THREE.LinearFilter; color.wrapS = color.wrapT = THREE.ClampToEdgeWrapping;
  aux.colorSpace = THREE.NoColorSpace; aux.magFilter = aux.minFilter = THREE.NearestFilter; color.generateMipmaps = aux.generateMipmaps = false;
}
/** lembar yang isinya menyusul; begitu tiba langsung dinaikkan ke kartu grafis supaya kemunculan pertamanya tidak tersendat. */
function menyusul(meta: SheetMeta, n: string, r?: THREE.WebGLRenderer): Sheet {
  const color = new THREE.Texture(), aux = new THREE.Texture(); aturLembar(color, aux); let janji: Promise<void> | undefined;
  const isi = (t: THREE.Texture, url: string) => new Promise<void>((ok, gagal) => { const i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; r?.initTexture(t); ok(); }; i.onerror = () => gagal(new Error(`${url} gagal dimuat`)); i.src = url; });
  return { meta, color, aux, siap: () => (janji ??= Promise.all([isi(color, `/sprites/${n}.png`), isi(aux, `/sprites/${n}.aux.png`)]).then(() => {}).catch((e) => { janji = undefined; console.warn(e); })) };
}
export async function loadSheets(onProgress: (p: number) => void, studio?: string, r?: THREE.WebGLRenderer, awal: string[] = []): Promise<Record<string, Sheet>> {
  const meta: Record<string, SheetMeta> = await (await fetch("/sprites/meta.json")).json();
  // Lembar monster uji berukuran besar. Muat hanya petarung yang bisa tampil.
  const pemain = studio ? [studio] : Object.values(TRAINERS).map(t => t.monster ?? "singabara");
  const names = Object.keys(meta).filter(n => !(!studio && n in KARAKTER) && !(n in MONSTERS) || n === LAWAN || LIAR_SAJA.includes(n) || pemain.includes(n));
  let done = 0;
  const tick = <T,>(v: T) => { onProgress(++done / (names.length * 2)); return v; };
  const out: Record<string, Sheet> = {}, faces: Promise<void>[] = [], padat = HP && !!r && bisaPadat();
  // potret dipakai CSS; dimuat di sini supaya dialog pertama tidak kosong. Bukan decode(): itu bisa menggantung di tab latar belakang
  for (const n of Object.keys(TRAINERS)) faces.push(new Promise<void>((ok) => { const i = new Image(); i.onload = i.onerror = () => ok(); i.src = `/sprites/${n}.potret.png`; }));
  await Promise.all(names.map(async (n) => {
    // HP: tokoh 3D tidak butuh lembarnya, dan monster yang belum tampil dimuat nanti saat dipanggil
    if (padat && n in KARAKTER) return void tick(tick(0));
    if (padat && n !== "arca" && n !== "kala") { const m = meta[n], p = buatPadat(r, n, m.w * m.cols, m.h * (m.rows ?? m.dirs)); out[n] = { meta: m, color: p.nomor, aux: p.aux, padat: p, siap: p.siap }; if (!(n in MONSTERS) || n === LAWAN || awal.includes(n)) await p.siap(); return void tick(tick(0)); }
    // komputer: monster yang tidak tampil di layar judul (lembarnya sampai 24 MB) diunduh belakangan
    if (!studio && n in MONSTERS && n !== LAWAN && !awal.includes(n)) { out[n] = menyusul(meta[n], n, r); return void tick(tick(0)); }
    const [color, aux] = await Promise.all([loader.loadAsync(`/sprites/${n}.png`).then(tick), loader.loadAsync(`/sprites/${n}.aux.png`).then(tick)]);
    aturLembar(color, aux);
    out[n] = { meta: meta[n], color, aux };
  }));
  await Promise.all(faces);
  return out;
}

/**
 * Lambert dengan normal per piksel dari sheet aux: cahaya arena, api, dan
 * ledakan menerpa sprite seolah punya volume.
 */
export function spriteMaterial(sheet: Sheet) {
  const { meta } = sheet;
  const u = {
    uAux: { value: sheet.aux },
    uCell: { value: new THREE.Vector4(0, 0, 1 / meta.cols, 1 / (meta.rows ?? meta.dirs)) },
    uSheet: { value: new THREE.Vector2(meta.w * meta.cols, meta.h * (meta.rows ?? meta.dirs)) },
    uNear: { value: 0.7 },
    uFlash: { value: new THREE.Vector4(1, 1, 1, 0) },
    uRim: { value: new THREE.Vector4(1, 0.8, 0.5, 0) },
    uGlow: { value: 1.6 },
    uKey: { value: 0.7 },
    uDissolve: { value: 0 },
    uDissolveCol: { value: new THREE.Color(1, 0.6, 0.2) },
    uTint: { value: new THREE.Color(1, 1, 1) },
    uHover: { value: 0 },
    ...(HP ? uPadat(sheet) : {}),
  };
  const m = new THREE.MeshLambertMaterial({ map: sheet.color, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uNear; varying vec2 vCell;")
      .replace("#include <project_vertex>", `#include <project_vertex>
        vCell = uv;
        // geser kedalaman mendekati kamera supaya kaki tidak tenggelam di lantai
        vec4 nearer = projectionMatrix * (mvPosition + vec4(0.0, 0.0, uNear, 0.0));
        gl_Position.z = nearer.z / nearer.w * gl_Position.w;`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform sampler2D uAux; uniform vec4 uCell, uFlash, uRim; uniform vec2 uSheet; uniform float uGlow, uDissolve, uKey, uHover; uniform vec3 uDissolveCol, uTint;${HP ? GLSL_PADAT : ""}
        varying vec2 vCell;
        float hashS(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hashS(i), hashS(i + vec2(1, 0)), f.x), mix(hashS(i + vec2(0, 1)), hashS(i + vec2(1, 1)), f.x), f.y); }`)
      .replace("#include <map_fragment>", `
        vec2 px = (uCell.xy + vCell * uCell.zw) * uSheet;
        vec2 texel = floor(px) + 0.5;
        // piksel tajam tanpa bergerigi di skala pecahan
        vec2 fw = max(fwidth(vCell * uCell.zw * uSheet), 1e-4);
        vec2 seam = floor(px + 0.5);
        vec2 q = seam + clamp((px - seam) / fw, -0.5, 0.5);
        ${HP ? "vec4 col = warnaPadat(map, q, uSheet), aux = auxPadat(map, uAux, texel / uSheet);" : `vec4 col = texture2D(map, q / uSheet);
        vec4 aux = texture2D(uAux, texel / uSheet);`}
        if (col.a < 0.5) discard;
        diffuseColor.rgb *= col.rgb / col.a * uTint;`)
      .replace("#include <normal_fragment_maps>", `
        vec2 nn = aux.rg * 2.0 - 1.0;
        vec3 pn = vec3(nn, sqrt(max(0.0, 1.0 - dot(nn, nn))));
        normal = normalize(pn + vec3(0.0, 0.12, 0.35));`)
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * aux.b * uGlow;")
      .replace("#include <lights_lambert_pars_fragment>", THREE.ShaderChunk.lights_lambert_pars_fragment.replace(
        "float dotNL = saturate( dot( geometryNormal, directLight.direction ) );",
        "float dotNL = pow( saturate( dot( geometryNormal, directLight.direction ) * 0.6 + 0.4 ), 1.5 ) * uKey;",
      ).replace("reflectedLight.indirectDiffuse += irradiance", "reflectedLight.indirectDiffuse += 1.4 * irradiance"))
      .replace("#include <aomap_fragment>", `
        // piksel menyala tidak ikut diterangi; cahaya kuat dilunakkan supaya palet tidak hangus
        float mute = 1.0 - aux.b;
        vec3 lit = reflectedLight.directDiffuse;
        reflectedLight.directDiffuse = lit / (1.0 + max(lit.r, max(lit.g, lit.b)) * 0.7) * mute;
        reflectedLight.indirectDiffuse *= mix(0.25, 1.0, mute);`)
      .replace("#include <opaque_fragment>", `
        float rim = pow(1.0 - pn.z, 2.0) * uRim.a;
        outgoingLight += uRim.rgb * rim + vec3(1.0, 0.92, 0.7) * uHover * (0.07 + 0.55 * pow(1.0 - pn.z, 1.6));
        outgoingLight = mix(outgoingLight, uFlash.rgb, uFlash.a);
        if (uDissolve > 0.0) {
          vec2 c2 = floor(texel * 0.5); float n = (vns(c2 * 0.16) * 0.55 + vns(c2 * 0.37 + 9.0) * 0.3 + hashS(c2) * 0.15) * 0.62 + (1.0 - vCell.y) * 0.38;
          float e = n - uDissolve;
          if (e < 0.0) discard;
          // tepi terbakar tiga tahap: putih panas, warna, arang
          outgoingLight = e < 0.025 ? vec3(4.0) : e < 0.075 ? uDissolveCol * 4.0 : e < 0.14 ? uDissolveCol * 0.9 : e < 0.2 ? outgoingLight * 0.35 : outgoingLight;
        }
        #include <opaque_fragment>`);
  };
  return Object.assign(m, { u });
}

/** HP: membaca lembar padat. Titik campurnya dihitung sendiri dari empat piksel, sama seperti penyaring kartu grafis pada lembar biasa. */
export const GLSL_PADAT = `
        uniform float uPadat; uniform sampler2D uTabel;
        ivec2 nomorPadat(vec4 s){ int i = int(s.r * 255.0 + 0.5) + int(s.g * 255.0 + 0.5) * 256; return ivec2(i & 127, i >> 7); }
        vec4 titikPadat(sampler2D m, vec2 p, vec2 L){ return texelFetch(uTabel, nomorPadat(texelFetch(m, ivec2(clamp(p, vec2(0.0), L - 1.0)), 0)), 0); }
        vec4 warnaPadat(sampler2D m, vec2 p, vec2 L){
          if (uPadat < 0.5) return texture2D(m, p / L); vec2 q = p - 0.5, i = floor(q), f = q - i;
          vec4 a = titikPadat(m, i, L), b = titikPadat(m, i + vec2(1, 0), L), c = titikPadat(m, i + vec2(0, 1), L), d = titikPadat(m, i + vec2(1, 1), L); return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
        vec4 auxPadat(sampler2D m, sampler2D x, vec2 u){ return uPadat < 0.5 ? texture2D(x, u) : texelFetch(x, nomorPadat(texture2D(m, u)), 0); }
        float isiPadat(vec4 s){ return uPadat < 0.5 ? s.a : step(0.001, s.r + s.g); }`;
export const uPadat = (s: Sheet) => ({ uPadat: { value: s.padat ? 1 : 0 }, uTabel: { value: s.padat?.warna ?? s.color } });
const pakaiPadat = (u: object, s: Sheet) => { const U = u as ReturnType<typeof uPadat>; if (!U.uPadat) return; U.uPadat.value = s.padat ? 1 : 0; U.uTabel.value = s.padat?.warna ?? s.color; void s.padat?.siap(); };
/** siluet untuk bayangan: lembar padat tidak punya alfa, yang bernomor nol kosong. */
function dalamPadat(m: THREE.MeshDepthMaterial, s: Sheet) {
  if (!HP) return m; const u = uPadat(s); m.userData.u = u;
  m.onBeforeCompile = (q) => { Object.assign(q.uniforms, u); q.fragmentShader = q.fragmentShader.replace("#include <common>", `#include <common>\n${GLSL_PADAT}`).replace("#include <map_fragment>", "diffuseColor.a *= isiPadat(texture2D(map, vMapUv));"); };
  return m;
}

/** aura: lidah energi yang naik dari siluet sprite, dihitung dari alpha lembar yang sama. */
function auraMaterial(sheet: Sheet, cell: THREE.IUniform, size: THREE.IUniform) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { map: { value: sheet.color }, uCell: cell, uSheet: size, c: { value: new THREE.Color(1, 0.6, 0.2) }, k: { value: 0 }, t: { value: 0 }, ...(HP ? uPadat(sheet) : {}) },
    vertexShader: "varying vec2 u; void main(){ u = uv; vec4 m = modelViewMatrix * vec4(position, 1.0); m.z -= 0.05; gl_Position = projectionMatrix * m; }",
    fragmentShader: `varying vec2 u; uniform sampler2D map; uniform vec4 uCell; uniform vec2 uSheet; uniform vec3 c; uniform float k, t;${HP ? GLSL_PADAT : ""}
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        vec2 C = uCell.zw * uSheet, p = floor(u * C) + 0.5, o = uCell.xy * uSheet; float s = 0.0;
        float sway = (n(vec2(p.x * 0.09, p.y * 0.07 - t * 3.0)) - 0.5) * 9.0;
        for (int i = 0; i < 11; i++) {
          float f = float(i) * 1.7; vec2 q = p - vec2(sway * f / 18.0, f);
          for (int j = -1; j < 2; j++) { vec2 w = q + vec2(float(j) * 2.0, 1.0); if (w.x > 0.5 && w.y > 0.5 && w.x < C.x - 0.5 && w.y < C.y - 0.5) s = max(s, ${HP ? "isiPadat(texture2D(map, (o + w) / uSheet))" : "texture2D(map, (o + w) / uSheet).a"} * (1.0 - f / 19.0)); }
        }
        if (${HP ? "isiPadat(texture2D(map, (o + p) / uSheet))" : "texture2D(map, (o + p) / uSheet).a"} > 0.5) discard;
        float v = s * (0.5 + k * 0.42) - n(p * 0.15 - vec2(0.0, t * 6.0)) * 0.72 - n(p * 0.41 - vec2(3.0, t * 11.0)) * 0.24;
        if (v < 0.05) discard;
        gl_FragColor = vec4((v > 0.5 ? c * 1.5 + 0.35 : v > 0.24 ? c * 1.25 : c * 0.5) * min(1.0, k * 1.4), 1.0);
      }`,
  });
}

const TAU = Math.PI * 2;
const tmp = new THREE.Vector3();

/** bidang gambar dengan titik pijak di (0,0). */
function plane({ w, h, ox, oy, ppu }: SheetMeta) {
  const g = new THREE.PlaneGeometry(w / ppu, h / ppu);
  return g.translate((w / 2 - ox) / ppu, (oy - h / 2) / ppu, 0);
}
function shadowTexture(s: Sheet) {
  if (s.live) return s.live.bayangan;
  const m = s.color.clone();
  m.repeat.set(1 / s.meta.cols, 1 / (s.meta.rows ?? s.meta.dirs)); m.needsUpdate = true;
  return m;
}

export class Actor {
  group = new THREE.Group();
  mesh: THREE.Mesh;
  mat: ReturnType<typeof spriteMaterial>;
  pos = new THREE.Vector3();
  home = new THREE.Vector3();
  /** arah hadap di dunia (radian, 0 = +Z). */
  facing = 0;
  scale = 1;
  squash = 0; // + gepeng, - melar
  sudutTerbang = 0; // arah hidung terhadap garis datar (radian)
  shakeX = 0;
  visible = true;
  /** diatur kamera: tokoh yang memang di belakang sudut ambil aslinya tidak ikut masuk bingkai saat kamera mundur. */
  luput = false;
  /** tetap bergerak dan difoto, tetapi badannya sendiri tidak digambar (hanya pantulannya yang dipakai adegan). */
  gaib = false;
  speed = 1;
  /** tinggi tanah di bawah kaki; 0 di arena, mengikuti medan di map. */
  lantai = 0;
  /** tokoh 3D di latar: bayangannya cukup digambar ulang tiap beberapa frame. */
  hemat = 1; private hitung = 0;
  /** LOD: gambar tokoh 3D diperbarui tiap sekian frame; geraknya tetap dihitung penuh. */
  jarang = 1; private giliran = 0;
  /** putaran badan di bidang layar (radian, + = searah jarum jam): terlempar, tergeletak. Bagian terbawahnya tetap di `pos.y`. `tebal` = tebal badan terhadap tingginya. */
  guling = 0; tebal = 0.13;
  height: number;
  /** 0..1 saat disorot penunjuk. */
  hover = 0;
  /** kekuatan aura sekarang & tujuannya. */
  auraK = 0; auraTo = 0;
  private aura: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private blinkT = 1 + Math.random() * 3;
  private anim = "idle";
  private t = 0;
  private holdLast = false;
  private then?: string;
  private dir = 0;
  private shadow: THREE.Mesh;
  private shadowMap: THREE.Texture;
  private blob: THREE.Mesh;
  private blobMat: THREE.MeshBasicMaterial;

  constructor(public name: string, private sheet: Sheet, scene: THREE.Scene, private lightDir: THREE.Vector3, opts: { near?: number; blob?: number; height: number; glow?: number }) {
    this.height = opts.height;
    const g = plane(sheet.meta);
    this.mat = spriteMaterial(sheet);
    this.mat.u.uNear.value = opts.near ?? 0.7;
    this.mat.u.uGlow.value = opts.glow ?? 1.6;
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;

    this.shadowMap = shadowTexture(sheet);
    // three menyalin map dan alphaTest dari material utama ke material bayangan, jadi siluetnya harus dipasang di sini juga; kalau tidak, bayangannya kotak
    this.shadow = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: this.shadowMap, alphaTest: 0.5, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
    this.shadow.castShadow = true;
    this.shadow.frustumCulled = false;
    this.shadow.customDepthMaterial = dalamPadat(new THREE.MeshDepthMaterial({ map: this.shadowMap, alphaTest: 0.5, side: THREE.DoubleSide }), sheet);

    this.blobMat = new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, color: 0x000000, opacity: 0.55 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.blobMat);
    this.blob.scale.setScalar(opts.blob ?? 2);
    this.blob.renderOrder = 1;
    this.aura = new THREE.Mesh(g, auraMaterial(sheet, this.mat.u.uCell, this.mat.u.uSheet));
    this.aura.frustumCulled = false;
    this.aura.renderOrder = 3;
    this.mesh.add(this.aura);
    this.group.add(this.mesh, this.shadow, this.blob);
    scene.add(this.group);
  }

  /** ganti karakter tanpa membuat ulang aktor; ukuran lembar boleh berbeda. */
  swap(name: string, sheet: Sheet, tubuh?: { near: number; blob: number; height: number; glow?: number }) {
    const old = this.sheet, { cols, dirs, rows = dirs, w, h } = sheet.meta;
    this.name = name; this.sheet = sheet; this.dir = 0; void sheet.siap?.();
    if (tubuh) { this.height = tubuh.height; this.mat.u.uNear.value = tubuh.near; this.mat.u.uGlow.value = tubuh.glow ?? 1.6; this.blob.scale.setScalar(tubuh.blob); }
    this.mat.map = sheet.color; this.mat.u.uAux.value = sheet.aux;
    this.mat.u.uSheet.value.set(w * cols, h * rows); this.mat.u.uCell.value.set(0, 0, 1 / cols, 1 / rows);
    this.aura.material.uniforms.map.value = sheet.color;
    if (HP) for (const u of [this.mat.u, this.aura.material.uniforms, this.shadow.customDepthMaterial!.userData.u]) pakaiPadat(u, sheet);
    this.mesh.geometry.dispose();
    this.mesh.geometry = this.shadow.geometry = this.aura.geometry = plane(sheet.meta);
    if (!old.live) this.shadowMap.dispose();
    (this.shadow.customDepthMaterial as THREE.MeshDepthMaterial).map = (this.shadow.material as THREE.MeshBasicMaterial).map = this.shadowMap = shadowTexture(sheet);
  }
  setAura(color: THREE.ColorRepresentation, k: number) { (this.aura.material.uniforms.c.value as THREE.Color).set(color); this.auraTo = k; }
  place(x: number, y: number, z: number, facing: number) {
    this.home.set(x, y, z);
    this.pos.copy(this.home);
    this.facing = facing;
    return this;
  }
  /** `fase` = mulai dari bagian mana klipnya (0..1), supaya jalan ke lari tidak mengulang langkah. */
  play(name: string, opts: { then?: string; restart?: boolean; speed?: number; fase?: number } = {}) {
    if (name !== "leap") this.sudutTerbang = 0;
    if (this.anim === name && !opts.restart && this.sheet.meta.anims[name].loop) return this;
    this.anim = name;
    this.t = (opts.fase ?? 0) * this.sheet.meta.anims[name].count;
    this.speed = opts.speed ?? 1;
    this.then = opts.then;
    this.holdLast = !opts.then;
    return this;
  }
  get playing() { return this.anim; }
  /** posisi 0..1 di dalam klip berulang; kaki kanan menapak di 0, kiri di 0,5. */
  get fase() { return (this.t / this.sheet.meta.anims[this.anim].count) % 1; }
  punya(name: string) { return name in this.sheet.meta.anims; }
  get live() { return !!this.sheet.live; }
  get lembar() { return this.sheet; }
  face(p: THREE.Vector3) { this.facing = Math.atan2(p.x - this.pos.x, p.z - this.pos.z); }
  /** titik pada tubuh: maju, atas, kanan relatif arah hadap. */
  at(fwd: number, up: number, side = 0, out = new THREE.Vector3()) {
    const s = Math.sin(this.facing), c = Math.cos(this.facing);
    return out.set(this.pos.x + s * fwd + c * side, this.pos.y + up, this.pos.z + c * fwd - s * side);
  }
  get center() { return this.at(0, this.height * 0.5); }
  flash(r: number, g: number, b: number, a: number) { this.mat.u.uFlash.value.set(r, g, b, a); }
  rim(r: number, g: number, b: number, a: number) { this.mat.u.uRim.value.set(r, g, b, a); }

  update(dt: number, cam: THREE.Camera): void {
    this.group.visible = this.visible && !this.luput && !this.gaib;
    if (!this.visible) return;
    const { meta, live } = this.sheet, { anims, cols, dirs, rows = dirs } = meta;
    const a = anims[this.anim];
    this.t += dt * a.fps * this.speed;
    let f = Math.floor(this.t);
    if (a.loop) f %= a.count;
    else if (f >= a.count) {
      f = a.count - 1;
      if (this.then && !this.holdLast) {
        const n = this.then;
        this.then = undefined;
        this.play(n);
        return this.update(0, cam);
      }
    }
    let col = a.start + f, wink = false;
    // kedip: kolom yang sama dari klip "blink"
    if (live || (this.anim === "idle" && anims.blink)) {
      this.blinkT -= dt;
      wink = this.blinkT < 0;
      if (wink && !live) col = anims.blink.start + f;
      if (this.blinkT < -0.13) this.blinkT = Math.random() < 0.2 ? 0.16 : 1.8 + Math.random() * 3.4;
    }
    this.mat.u.uHover.value = this.hover;
    this.auraK += (this.auraTo - this.auraK) * Math.min(1, dt * 5);
    this.aura.visible = this.auraK > 0.03 && this.mat.u.uDissolve.value < 0.3;
    this.aura.material.uniforms.k.value = this.auraK;
    this.aura.material.uniforms.t.value += dt;

    this.group.position.copy(this.pos);
    cam.getWorldPosition(tmp).sub(this.pos);
    const az = Math.atan2(tmp.x, tmp.z) - this.facing;
    const pick = (ang: number, prev: number) => {
      const v = (((ang / TAU) * dirs) % dirs + dirs) % dirs;
      const near = Math.min(Math.abs(v - prev), dirs - Math.abs(v - prev));
      return near < 0.58 ? prev : Math.round(v) % dirs;
    };
    // billboard penuh menghadap kamera, tetap tegak
    const flat = Math.hypot(tmp.x, tmp.z);
    const pitch = Math.max(-0.12, Math.min(0.62, Math.atan2(tmp.y - this.height * 0.5, flat)));
    const la = Math.atan2(-this.lightDir.x, -this.lightDir.z);
    const lebar = a.lebar, rasio = lebar ? lebar.w / meta.w : 1;
    const baris = lebar ? dirs : 0, du = rasio / cols;
    const u = col * du + (lebar ? lebar.x / (cols * meta.w) : 0);
    if (live) {
      // waktu kontinu, bukan nomor frame: gerakannya sehalus layar
      live.pose(this.anim, a.loop ? (this.t / a.count) % 1 : Math.min(1, this.t / a.count), dt, wink, this.pos, this.facing);
      if (this.giliran++ % this.jarang === 0) live.render(-az, 0.07 + pitch * 0.45, this.hitung++ % this.hemat ? undefined : this.facing - la);
    } else {
      this.dir = pick(az, this.dir);
      this.mat.u.uCell.value.set(u, 1 - (baris + this.dir + 1) / rows, du, 1 / rows);
    }
    this.mesh.rotation.set(-pitch, Math.atan2(tmp.x, tmp.z), 0, "YXZ");
    const sx = this.scale * (1 + this.squash * 0.5), sy = this.scale * (1 - this.squash);
    this.mesh.scale.set(sx * rasio, sy, this.scale);
    this.mesh.position.set(Math.cos(this.mesh.rotation.y) * this.shakeX, 0, -Math.sin(this.mesh.rotation.y) * this.shakeX);

    // bayangan memakai siluet dari sudut pandang cahaya
    const ld = Math.round(((((la - this.facing) / TAU) * dirs) % dirs + dirs) % dirs) % dirs;
    if (!live) {
      this.shadowMap.repeat.set(du, 1 / rows);
      this.shadowMap.offset.set(u, 1 - (baris + ld + 1) / rows);
    }
    this.shadow.rotation.y = la;
    this.shadow.scale.set(sx * rasio, sy, 1);
    // Putar di pusat tubuh. Dari depan kemiringan tidak terlihat, dari samping terlihat penuh.
    const belok = -this.sudutTerbang * Math.sin(az);
    const bayang = -this.sudutTerbang * Math.sin(la - this.facing);
    this.shadow.rotation.z = bayang;
    this.shadow.position.setScalar(0);
    if (this.sudutTerbang) {
      const r = this.height * sy * 0.5;
      this.mesh.translateY(r);
      this.mesh.rotation.z = belok;
      this.mesh.translateY(-r);
      this.shadow.position.y = r;
      this.shadow.translateY(-r);
    }
    if (this.guling) {
      const r = this.height * sy * 0.5, turun = r * (1 - Math.abs(Math.cos(this.guling))) - this.height * this.tebal * Math.abs(Math.sin(this.guling));
      this.mesh.position.y -= turun; this.mesh.translateY(r); this.mesh.rotateZ(-this.guling); this.mesh.translateY(-r);
      this.shadow.position.y = r - turun; this.shadow.rotation.z = -this.guling; this.shadow.translateY(-r);
    }
    if (lebar) {
      // Kunci titik pijak saat ukuran sel berubah, termasuk dari arah cahaya.
      const pasang = (bidang: THREE.Mesh, arah: number) => {
        const [ox, oy] = lebar.asal[arah];
        bidang.translateX((meta.ox * rasio - ox) * sx / meta.ppu);
        bidang.translateY((oy - meta.oy) * sy / meta.ppu);
      };
      pasang(this.mesh, this.dir);
      pasang(this.shadow, ld);
    }
    this.shadow.visible = this.mat.u.uDissolve.value < 0.5;
    const alt = Math.max(0, this.pos.y - this.lantai);
    this.blob.position.y = -alt + 0.025;
    this.blobMat.opacity = 0.6 / (1 + alt * 0.9) * (1 - this.mat.u.uDissolve.value);
  }
}

let blobT: THREE.DataTexture;
export function blobTexture() {
  if (blobT) return blobT;
  const S = 48, d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const r = Math.hypot(x + 0.5 - S / 2, y + 0.5 - S / 2) / (S / 2);
    const v = Math.max(0, 1 - r);
    d.set([255, 255, 255, Math.min(1, v * v * 1.8) * 255], (y * S + x) * 4);
  }
  blobT = new THREE.DataTexture(d, S, S);
  blobT.magFilter = blobT.minFilter = THREE.LinearFilter;
  blobT.needsUpdate = true;
  return blobT;
}

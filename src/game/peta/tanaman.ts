/** TANAMAN: semua daun, rumput, dan bunga adalah kartu piksel ter-instance yang ikut angin, menyibak saat dilewati, dan menipis kalau menutupi pemain. */
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { rng, type Tex } from "../textures";
import { alam, angin, GLSL_BAMBU, MENIPIS, tembus } from "./angin";
import { bahan } from "./bangun";
import { texBatang, texDaun, texBatu, texPelepah, texRumput, texTeratai } from "./cat";
import { AIR, alas, ARAH, DEPAN, dekatJalan, gelapDepan as gelapKampung, KANAN, lorong, pasir, tepiAir, tinggi, type Halangan } from "./denah";
import { GLSL_BUKA, GLSL_LOD, HEMAT_BAYANG, lod, menyingkir, type Lod } from "./lod";

const V = THREE.Vector3;

const KEPALA = `${GLSL_LOD} ${GLSL_BUKA} uniform vec2 uPutar; vec3 putar(vec3 q){ return vec3(q.x * uPutar.x + q.z * uPutar.y, q.y, q.z * uPutar.x - q.x * uPutar.y); } attribute float iU; attribute vec3 iPos, iX, iY, iN, iC, iA; attribute vec3 iS; uniform float uT, uKuat; uniform vec3 uPemain, uJejak, uPet; uniform vec4 uGoyang; varying vec3 vC; varying vec3 vL; varying vec3 vG;`;
/** letak kartu + angin. iS = [sel x, sel y, lentur]. Rumput (AKAR) berayun dari ujung; daun pohon berayun seluruhnya, makin tinggi makin jauh. */
const LETAK = `
  #ifdef BAYANG
    float besar_ = ukuranLod(iPos.xz, iU, ${HEMAT_BAYANG.toFixed(2)}); vec3 kx_ = iX, ky_ = iY;
  #else
    // kartu ikut menoleh saat kamera diputar; bayangannya diam
    float besar_ = ukuranLod(iPos.xz, iU, 1.0) * bukaanPohon(iA); vec3 kx_ = putar(iX), ky_ = putar(iY);
  #endif
  #ifdef BAMBU
    // ranting tergantung di bukunya (kiri atas kartu): ikut batangnya, lalu mengangguk dan bergetar sendiri
    vec4 ayun_ = ayunBambu(iA.xy, iS.z, uT); vec2 p_ = vec2(position.x + 0.5, position.y - 0.25) * besar_;
    float sudut_ = (sin(uT * 1.9 + iPos.x * 1.7 + iPos.y * 0.9 + iU * 6.3) * 0.075 + sin(uT * 4.3 + iPos.z * 3.0 + iU * 20.0) * 0.028) * (0.45 + 0.9 * ayun_.w) * uKuat; p_ += vec2(-p_.y, p_.x) * sudut_;
    vec3 transformed = iPos + kx_ * p_.x + ky_ * p_.y + ayun_.xyz * uKuat;
  #elif defined(AKAR)
    vec3 transformed = iPos + kx_ * position.x * besar_ + ky_ * position.y * min(besar_, 1.25);
  #else
    vec3 transformed = iPos + (kx_ * position.x + ky_ * position.y) * besar_;
  #endif
  { float a = uT * 1.1 + iPos.x * 0.35 + iPos.z * 0.22;
    // hembusan berjalan melintasi padang sebagai ombak, tidak bergoyang serentak
    float ombak = sin(dot(iPos.xz, vec2(0.52, 0.31)) - uT * 1.25 + sin(iPos.z * 0.42 + uT * 0.17) * 1.5) * 0.6 + sin(dot(iPos.xz, vec2(1.15, -0.6)) - uT * 1.9) * 0.4, hembus = 0.55 + 0.45 * ombak;
    float g = sin(a) * 0.6 + sin(a * 2.3 + iPos.z) * 0.28 + sin(uT * 5.2 + iPos.x * 3.1 + iPos.y * 2.0) * 0.12 * hembus;
  #ifdef AKAR
    float k = position.y; k *= k;
    transformed.x += (g * 0.09 + 0.05) * iS.z * uKuat * hembus * k; transformed.x += max(0.0, ombak) * 0.11 * iS.z * uKuat * k; transformed.z += cos(a * 1.3) * 0.03 * iS.z * uKuat * k;
    vec2 d = iPos.xz - uPemain.xz, e = iPos.xz - uJejak.xz; float q = (1.0 - smoothstep(0.1, 0.72, length(d))) * step(abs(iPos.y - uPemain.y), 0.8), r = (1.0 - smoothstep(0.1, 0.6, length(e))) * 0.6 * step(abs(iPos.y - uPemain.y), 0.8);
    vec2 h = iPos.xz - uPet.xz; float w = (1.0 - smoothstep(0.08, 0.5, length(h))) * 0.8 * step(abs(iPos.y - uPet.y), 0.8);
    transformed.xz += (normalize(d + 1e-3) * q + normalize(e + 1e-3) * r + normalize(h + 1e-3) * w) * 0.34 * position.y; transformed.y -= (q + r + w) * 0.16 * position.y;
    float gy = uGoyang.w * (1.0 - smoothstep(uGoyang.z * 0.35, uGoyang.z, length(iPos.xz - uGoyang.xy))) * position.y; transformed.x += sin(uT * 34.0 + iPos.x * 7.0) * 0.16 * gy; transformed.z += cos(uT * 29.0 + iPos.z * 8.0) * 0.12 * gy;
  #else
  #ifndef BAMBU
    float dekat = 1.0 - smoothstep(0.5, 1.5, length(iPos.xz - uPemain.xz)); dekat *= step(abs(iPos.y - uPemain.y - 0.5), 1.2);
    transformed.x += (g * 0.055 * hembus + 0.02) * iS.z * uKuat + sin(uT * 19.0 + iPos.y * 7.0) * 0.035 * dekat; transformed.y += sin(a * 1.7 + iPos.x * 2.0) * 0.022 * iS.z * uKuat; transformed.z += cos(uT * 17.0 + iPos.x * 9.0) * 0.03 * dekat;
  #endif
  #endif
  #ifndef BAYANG
    float petak_ = sin(iPos.x * 0.83 + sin(iPos.z * 0.61) * 1.7) * cos(iPos.z * 0.74 - iPos.x * 0.29), butir_ = fract(sin(dot(iPos.xyz, vec3(12.98, 78.23, 37.71))) * 43758.5);
    vG = vec3(uv.y, petak_ * 0.5 + (butir_ - 0.5) * 0.9, max(0.0, ombak));
  #endif
  }`;
const uvSel = (nx: number, ny: number) => `vMapUv = (uv + iS.xy) * vec2(${(1 / nx).toFixed(5)}, ${(1 / ny).toFixed(5)});`;
export function kartuMaterial(map: THREE.Texture, nx: number, ny: number, akar: boolean, bambu = false) {
  const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide });
  const pasang = (s: { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }, bayang: boolean) => {
    Object.assign(s.uniforms, angin, lod);
    s.vertexShader = (akar ? "#define AKAR\n" : bambu ? "#define BAMBU\n" : "") + (bayang ? "#define BAYANG\n" : "") + s.vertexShader.replace("#include <common>", "#include <common>\n" + KEPALA + (bambu ? GLSL_BAMBU : "")).replace("#include <uv_vertex>", "#include <uv_vertex>\n" + uvSel(nx, ny)).replace("#include <begin_vertex>", LETAK);
    if (bayang) return;
    s.vertexShader = s.vertexShader.replace("#include <defaultnormal_vertex>", "vec3 transformedNormal = normalMatrix * iN; vC = iC * warnaLod(iPos.xz);").replace("#include <project_vertex>", "#include <project_vertex>\nvL = mvPosition.xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vC, vL, vG; uniform vec3 uLayar;`)
      .replace("#include <map_fragment>", `#include <map_fragment>
        ${akar ? "" : `// menutupi pemain: menipis bertitik-titik
        ${MENIPIS("vL", bambu)}`}
        diffuseColor.rgb *= vC;
        // rona tidak seragam: rumpun hangat dan rumpun sejuk berselang; pangkal teduh, ujung menangkap cahaya
        diffuseColor.rgb *= mix(vec3(0.86, 0.96, 1.06), vec3(1.13, 1.05, 0.80), clamp(vG.y * 0.5 + 0.5, 0.0, 1.0));
        ${akar ? "diffuseColor.rgb *= mix(vec3(0.62, 0.72, 0.74), vec3(1.10, 1.08, 1.0), smoothstep(0.0, 0.62, vG.x)) * (1.0 + 0.20 * vG.z * smoothstep(0.35, 1.0, vG.x));" : ""}`)
      .replace("#include <normal_fragment_begin>", "float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;")
      // daun tembus cahaya: sisi teduh tetap hangat
      .replace("#include <lights_lambert_pars_fragment>", THREE.ShaderChunk.lights_lambert_pars_fragment.replace("float dotNL = saturate( dot( geometryNormal, directLight.direction ) );", "float dotNL = pow(saturate( dot( geometryNormal, directLight.direction ) * 0.62 + 0.38 ), 1.35);")
        .replace("reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );", "reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor ); { float tembus_ = pow(saturate(dot(geometryNormal, -directLight.direction) * 0.5 + 0.5), 2.0) * pow(saturate(dot(geometryViewDir, -directLight.direction) * 0.5 + 0.62), 2.0); reflectedLight.directDiffuse += directLight.color * tembus_ * 0.30 * vec3(0.95, 1.0, 0.36) * BRDF_Lambert(material.diffuseColor); }"));
  };
  m.onBeforeCompile = (s) => pasang(s, false);
  const d = new THREE.MeshDepthMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide }); d.onBeforeCompile = (s) => pasang(s, true);
  m.customProgramCacheKey = () => `kartu${akar}${nx}${bambu}`; d.customProgramCacheKey = () => `kartuB${akar}${nx}${bambu}`;
  return { m, d };
}
const RENDAH: [number, number, number] = [0, 0, -99];
export class Kartu {
  private a: Record<"iPos" | "iX" | "iY" | "iN" | "iC" | "iS" | "iA", number[]> = { iPos: [], iX: [], iY: [], iN: [], iC: [], iS: [], iA: [] };
  /** pangkal tanaman yang sedang disusun: [x, z, tinggi pucuk]; bawaannya tidak pernah menyingkir. */
  akar: [number, number, number] = RENDAH;
  get n() { return this.a.iPos.length / 3; }
  /** kalikan rona semua kartunya. */
  warnai(c: [number, number, number]) { const C = this.a.iC; for (let i = 0; i < C.length; i++) C[i] *= c[i % 3]; }
  /** buang kartu yang letaknya memenuhi `f` (koordinat dunia). */
  buang(f: (x: number, y: number, z: number) => boolean) { const P = this.a.iPos, ada: number[] = []; for (let i = 0; i < P.length / 3; i++) if (!f(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])) ada.push(i); for (const k of Object.keys(this.a) as (keyof typeof this.a)[]) { const q = this.a[k]; this.a[k] = ada.flatMap((i) => [q[i * 3], q[i * 3 + 1], q[i * 3 + 2]]); } }
  tambah(p: THREE.Vector3, x: THREE.Vector3, y: THREE.Vector3, n: THREE.Vector3, c: [number, number, number], sel: [number, number], lentur: number) {
    const a = this.a; a.iPos.push(p.x, p.y, p.z); a.iX.push(x.x, x.y, x.z); a.iY.push(y.x, y.y, y.z); a.iN.push(n.x, n.y, n.z); a.iC.push(...c); a.iS.push(sel[0], sel[1], lentur); a.iA.push(...this.akar);
  }
  jala(mat: ReturnType<typeof kartuMaterial>, akar: boolean, bayang: boolean, L: Lod) {
    const g = new THREE.BufferGeometry(), y0 = akar ? 0 : -0.5, y1 = akar ? 1 : 0.5;
    g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, y0, 0, 0.5, y0, 0, 0.5, y1, 0, -0.5, y1, 0], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    return L.kartu(this.a, g, mat, bayang);
  }
}

export type Rgb = [number, number, number];
/** rona pohon: dikalikan ke daun hijau di lembar. */
export const RONA: Record<string, Rgb> = { hijau: [0.76, 0.96, 0.9], kuning: [1.14, 1.02, 0.7], zaitun: [0.94, 0.96, 0.72], teduh: [0.52, 0.76, 0.8], jingga: [1.9, 0.86, 0.5], merah: [1.7, 0.5, 0.44], muda: [1.04, 1.06, 0.76] };

export function bongkah(seed: number, gepeng: number, rinci: number) {
  const r = rng(seed), bid = Array.from({ length: 11 }, () => { const n = new V(r() - 0.5, (r() - 0.42) * 0.9, r() - 0.5).normalize(); return { n, d: 0.36 + r() * 0.16 }; }), g0 = new THREE.IcosahedronGeometry(1, rinci); g0.deleteAttribute("uv"); g0.deleteAttribute("normal"); const g = mergeVertices(g0, 1e-3), p = g.attributes.position, q = new V(), w = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i).normalize(); let e = Math.exp(-16 * 0.56); for (const b of bid) { const c = q.dot(b.n); if (c > 0.12) e += Math.exp((-16 * b.d) / c); } const R = -Math.log(e) / 16 + 0.018 * Math.sin(q.x * 9 + seed) * Math.sin(q.y * 8 + 1) + 0.012 * Math.sin(q.z * 17 + q.x * 11 + seed); p.setXYZ(i, q.x * R, q.y * R * gepeng, q.z * R); const t = 0.5 + 0.55 * Math.min(1, Math.max(0, (q.y * gepeng + 0.45) / 0.9)); w.set([t, t, t * 1.02], i * 3); }
  g.computeVertexNormals(); g.setAttribute("color", new THREE.BufferAttribute(w, 3)); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(p.count * 2), 2)); return g;
}
export const bahanBatu = () => alam(new THREE.MeshStandardMaterial({ map: texBatu().map, roughness: 0.88, vertexColors: true }), 0.52, true);

/** ALAT KEBUN: penyusun pohon, semak, dan rumput yang dipakai kampung, hutan, dan panggung duel hutan. Satu benih, satu urutan acak. */
export function kebun(rintang: Halangan, benih: number, gelapDepan: (z: number, x: number) => number = gelapKampung) {
  const rd = rng(benih), R = (a: number, b: number) => a + rd() * (b - a);
  const daun = new Kartu(), rumput = new Kartu(), batang: THREE.BufferGeometry[] = [];
  const x = new V(), y = new V(), z = new V(), n = new V(), up = new V(0, 1, 0);
  /** satu kartu daun menghadap kamera isometrik dengan putaran acak. */
  const kartu = (p: THREE.Vector3, s: number, nn: THREE.Vector3, c: Rgb, sel: [number, number], lentur = 1, miring = 0.9) => {
    const a = ARAH + R(-miring, miring), b = R(-0.9, 0.15), r = R(0, 6.28); z.set(Math.sin(a) * Math.cos(b), -Math.sin(b), Math.cos(a) * Math.cos(b)); x.crossVectors(up, z).normalize(); y.crossVectors(z, x);
    const c0 = Math.cos(r), s0 = Math.sin(r), X = x.clone().multiplyScalar(c0 * s).addScaledVector(y, s0 * s), Y = y.clone().multiplyScalar(c0 * s).addScaledVector(x, -s0 * s); daun.tambah(p, X, Y, nn, c, sel, lentur);
  };
  /** gumpalan daun: normal keluar dari pusat supaya bulatnya terbaca oleh cahaya. */
  const gumpal = (c: THREE.Vector3, r: number, gepeng: number, jml: number, rona: Rgb, sel: () => [number, number], s = 1, lentur = 1) => {
    for (let i = 0; i < jml; i++) {
      n.set(R(-1, 1), R(-0.55, 1), R(-0.7, 1)).normalize(); { const a = n.x, b = n.z; n.x = KANAN.x * a + DEPAN.x * b; n.z = KANAN.z * a + DEPAN.z * b; } const k = 0.55 + 0.45 * Math.cbrt(rd()), p = new V(c.x + n.x * r * k, c.y + n.y * r * gepeng * k, c.z + n.z * r * k), g = (0.52 + 0.48 * Math.max(0, Math.min(1, (n.y + 0.55) / 1.3))) * (0.55 + 0.45 * k) * R(0.88, 1.14);
      kartu(p, s * R(0.82, 1.12), n.clone().add(new V(DEPAN.x * 0.2, 0.35, DEPAN.z * 0.2)).normalize(), [rona[0] * g, rona[1] * g, rona[2] * g], sel(), lentur);
    }
  };
  const berakar = (g: THREE.BufferGeometry) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(daun.akar, i * 3); g.setAttribute("aAkar", new THREE.BufferAttribute(a, 3)); };
  /** semua yang disusun di dalam `isi` menyingkir bersama sebagai satu tanaman. */
  const setanaman = (px: number, pz: number, h: number, isi: () => void) => { daun.akar = [px, pz, tinggi(px, pz) + h]; isi(); daun.akar = RENDAH; };
  const tabung = (t: THREE.Vector3[], r0: number, r1: number, seg = 8) => {
    const c = new THREE.CatmullRomCurve3(t), g = new THREE.TubeGeometry(c, 10, 1, seg), p = g.attributes.position, uv = g.attributes.uv, L = c.getLength(), o = new V();
    for (let i = 0; i < p.count; i++) { const u = uv.getX(i), r = r0 + (r1 - r0) * Math.pow(u, 0.75) + (u < 0.12 ? (0.12 - u) * r0 * 4.2 * (0.7 + 0.5 * Math.sin(uv.getY(i) * 6.283 * 4)) : 0); c.getPointAt(Math.min(1, u), o); p.setXYZ(i, o.x + (p.getX(i) - o.x) * r, o.y + (p.getY(i) - o.y) * r, o.z + (p.getZ(i) - o.z) * r); uv.setXY(i, uv.getY(i) * Math.max(1, Math.round(r0 * 4)), (u * L) / 2); }
    g.computeVertexNormals(); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1.25), 3)); { const q = g.toNonIndexed(); berakar(q); batang.push(q); }
  };
  const lebar = (): [number, number] => [Math.floor(rd() * 4), 1], runcing = (): [number, number] => [Math.floor(rd() * 2), 0];
  const pohon = (px: number, pz: number, h: number, r: number, rona: Rgb, jml: number, tubruk = true) => setanaman(px, pz, h, () => {
    const py = tinggi(px, pz), miring = R(-0.5, 0.5), top = new V(px + miring, py + h * 0.62, pz + R(-0.3, 0.3)); tabung([new V(px, py - 0.15, pz), new V(px + miring * 0.2 + R(-0.15, 0.15), py + h * 0.25, pz), top], 0.1 + h * 0.042, 0.1, 9);
    const g = 4 + Math.floor(rd() * 2);
    for (let i = 0; i < g; i++) { const a = (i / g) * 6.28 + rd(), d = r * R(0.35, 0.62), c = new V(top.x + Math.cos(a) * d, py + h * R(0.6, 0.86), top.z + Math.sin(a) * d * 0.8); tabung([new V(px + miring * 0.6, py + h * 0.42, pz), top.clone().lerp(c, 0.5), c], 0.07 + h * 0.012, 0.03, 5); gumpal(c, r * R(0.5, 0.66), 0.8, Math.round(jml / (g + 1)), rona, lebar, 1.05); }
    gumpal(new V(top.x, py + h * 0.9, top.z), r * 0.62, 0.8, Math.round(jml / (g + 1)), [rona[0] * 1.1, rona[1] * 1.1, rona[2]], lebar, 1.05);
    if (tubruk) rintang.tambahBulat(px, pz, 0.16 + h * 0.045);
  });
  /** cemara tinggi untuk hutan jauh. */
  const cemara = (px: number, pz: number, h: number, rona: Rgb, jml: number) => setanaman(px, pz, h, () => { const py = tinggi(px, pz); tabung([new V(px, py, pz), new V(px, py + h, pz)], 0.24, 0.05, 6); for (let i = 0; i < jml; i++) { const t = Math.pow(rd(), 0.8), a = rd() * 6.28, q = (1 - t) * h * 0.24 + 0.2, c = new V(px + Math.cos(a) * q * R(0.5, 1), py + h * (0.16 + t * 0.86) - q * 0.25, pz + Math.sin(a) * q * R(0.5, 1)); n.set(Math.cos(a), 0.6, Math.sin(a)).normalize(); const g = R(0.6, 1.1) * (0.6 + t * 0.5); kartu(c, R(1.1, 1.6), n.clone(), [rona[0] * g, rona[1] * g, rona[2] * g], runcing()); } });
  /** latar depan sedikit lebih teduh supaya mata jatuh ke tengah bingkai. */
  const redup = (w: Rgb, pz: number, px: number): Rgb => { const g = gelapDepan(pz, px); return [w[0] * g, w[1] * g, w[2] * g]; };
  const semak = (px: number, pz: number, r: number, rona: Rgb, jenis: "daun" | "pink" | "putih" | "runcing" = "daun", padat = true) => { const py = tinggi(px, pz); gumpal(new V(px, py + r * 0.55, pz), r, 0.78, Math.round(16 + r * 26), redup(rona, pz, px), () => (jenis === "daun" ? lebar() : jenis === "runcing" ? runcing() : rd() < 0.42 ? [jenis === "pink" ? 2 : 3, 0] : lebar()), 0.74, 0.8); if (padat) rintang.tambahBulat(px, pz, r * 0.62); };
  const daunRumput = (p: THREE.Vector3, X: THREE.Vector3, s: number, jenis: number, c: Rgb) => rumput.tambah(p, X.clone(), new V(-DEPAN.x * s * 0.34, s * 0.94, -DEPAN.z * s * 0.34), new V(-0.15, 0.95, 0.35).normalize(), c, [jenis, 0], 1);
  const helai = (px: number, pz: number, s: number, jenis: number, w: Rgb) => { const g = gelapDepan(pz, px), c: Rgb = [w[0] * g, w[1] * g, w[2] * g], py = tinggi(px, pz), a = R(-0.5, 0.5) - ARAH; if (lorong(px, pz) > 0.35 || (s > 0.6 && px > -15.5 && px < -10.6 && pz > 6 && pz < 10)) return; // gapura hutan tidak tertutup bunga
    x.set(Math.cos(a) * s, 0, Math.sin(a) * s); daunRumput(new V(px, py - 0.02, pz), x, s, jenis, c); };
  /** jadikan jala: daun (membayangi) dan batang masuk `grup`, rumput masuk `rumputGrup`. */
  const selesai = (grup: THREE.Object3D, rumputGrup: THREE.Object3D, L: Lod) => {
    grup.add(daun.jala(kartuMaterial(texDaun(), 4, 2, false), false, true, L)); if (rumput.n) rumputGrup.add(rumput.jala(kartuMaterial(texRumput(), 12, 1, true), true, false, L));
    if (!batang.length) return; const bt = new THREE.Mesh(mergeGeometries(batang), menyingkir(tembus(alam(bahan(texBatang()), 0.4)))); bt.castShadow = bt.receiveShadow = true; grup.add(bt);
  };
  return { rd, R, x, n, daun, rumput, batang, kartu, gumpal, berakar, setanaman, tabung, lebar, runcing, pohon, cemara, semak, daunRumput, helai, selesai };
}

export function tanam(rintang: Halangan, sulur: [number, number, number, number][], L: Lod) {
  const grup = new THREE.Group(), rumputGrup = new THREE.Group(), K = kebun(rintang, 91), { rd, R, x, n, daun, rumput, kartu, berakar, setanaman, tabung, lebar, pohon, cemara, semak, daunRumput, helai } = K;
  /* ---- pelepah: kelapa & pisang ---- */
  const strip = (o: THREE.Vector3, a: number, naik: number, L: number, w: number, jatuh: number, tint: number, out: THREE.BufferGeometry[]) => {
    const N = 7, p: number[] = [], uv: number[] = [], c: number[] = [], id: number[] = [], dx = Math.cos(a), dz = Math.sin(a), g = new THREE.BufferGeometry();
    for (let i = 0; i <= N; i++) { const t = i / N, d = L * t * (1 - t * 0.14), yy = o.y + Math.sin(naik) * L * t - jatuh * t * t * L; for (const s of [-1, 1]) { const lip = -Math.abs(s) * w * 0.18; p.push(o.x + dx * d * Math.cos(naik * 0.6) - dz * s * w * 0.5, yy + lip, o.z + dz * d * Math.cos(naik * 0.6) + dx * s * w * 0.5); uv.push(t, s * 0.5 + 0.5); c.push(tint, tint, tint * 0.9); } if (i < N) { const q = i * 2; id.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id); g.computeVertexNormals(); berakar(g); out.push(g);
  };
  const nyiur: THREE.BufferGeometry[] = [], pisangG: THREE.BufferGeometry[] = [];
  const kelapa = (px: number, pz: number, h: number, cond: number) => setanaman(px, pz, h + 1, () => { const py = tinggi(px, pz), t = new V(px + cond, py + h, pz + 0.2); tabung([new V(px, py - 0.1, pz), new V(px + cond * 0.25, py + h * 0.4, pz), new V(px + cond * 0.7, py + h * 0.8, pz + 0.1), t], 0.17, 0.1, 8); for (let i = 0; i < 13; i++) strip(t, (i / 13) * 6.28 + R(-0.2, 0.2), R(0.05, 1.0), R(1.7, 2.3), 0.62, R(0.7, 1.05), R(0.9, 1.3), nyiur); rintang.tambahBulat(px, pz, 0.24); });
  const pisang = (px: number, pz: number, h: number) => { const py = tinggi(px, pz), t = new V(px, py + h * 0.55, pz); tabung([new V(px, py, pz), t], 0.13, 0.08, 7); for (let i = 0; i < 7; i++) strip(t, (i / 7) * 6.28 + R(-0.3, 0.3), R(0.55, 1.25), R(1.2, 1.7), 0.5, R(0.55, 0.95), R(0.95, 1.35), pisangG); rintang.tambahBulat(px, pz, 0.2); };

  /* ---- susunan ---- */
  const T = RONA;
  // bingkai: sisi yang dekat kamera (kanan bawah layar) hanya semak rendah, pohon tinggi di kiri dan di belakang
  pohon(-15.6, 10.4, 7.4, 3.0, T.zaitun, 150); semak(-12.6, 12.6, 1.15, T.teduh); semak(-7.8, 13.6, 1.0, T.zaitun); semak(-2.2, 13.2, 0.85, T.teduh); semak(2.6, 13.4, 0.9, T.kuning); semak(8, 13.2, 0.9, T.teduh); semak(12.4, 12.7, 0.8, T.zaitun); semak(-0.2, 15.2, 1.0, T.kuning, "pink"); semak(-5, 15.8, 1.1, T.teduh); semak(5.4, 15.6, 1.0, T.zaitun);
  for (const [a, b, r, w, j] of [[17.6, 9.4, 0.8, T.muda, "pink"], [19.6, 6.4, 0.9, T.hijau, "daun"], [20.8, 10.4, 1.0, T.teduh, "daun"], [16.4, 13.2, 0.9, T.hijau, "putih"], [19.2, 14.6, 1.1, T.zaitun, "daun"], [11, 16.4, 1.0, T.teduh, "daun"], [14.6, 18, 1.1, T.kuning, "daun"], [3.4, 18.4, 1.1, T.hijau, "pink"], [-3.6, 19.2, 1.2, T.teduh, "daun"], [-9.8, 17.4, 1.2, T.hijau, "daun"], [23.6, 8, 1.1, T.zaitun, "daun"], [22.8, 4.2, 0.8, T.muda, "putih"], [26, 5.6, 1.1, T.teduh, "daun"], [8.2, 20.4, 1.2, T.zaitun, "daun"], [-14.4, 15.8, 1.2, T.zaitun, "pink"]] as const) semak(a, b, r, w, j, false);
  // penutup sisi kiri
  pohon(-20.4, 6.4, 6.6, 2.8, T.teduh, 110, false); pohon(-22, 1.2, 7.2, 3.0, T.hijau, 100, false); pohon(-20.2, 12.4, 6.8, 2.8, T.teduh, 90, false); pohon(21.8, 4.6, 4.6, 1.9, T.zaitun, 80, false); semak(-17.8, 4.4, 1.0, T.hijau, "daun", false); semak(-18.4, 9.2, 1.2, T.zaitun, "daun", false); semak(19.2, 7.9, 0.8, T.hijau, "daun", false); pohon(21.4, -3.2, 5.6, 2.3, T.kuning, 90, false); semak(19.4, -4.6, 0.9, T.hijau, "pink", false);
  // sekitar perkemahan
  pohon(-13.6, 4.6, 5.2, 2.1, T.kuning, 130); semak(-12.8, 6.0, 0.7, T.muda); semak(-11.8, 9.9, 0.75, T.zaitun, "pink"); semak(0.4, 8.9, 0.6, T.hijau, "pink"); semak(-15.6, 11.4, 0.8, T.teduh); semak(-3.1, 4.05, 0.48, T.muda, "putih"); semak(-6.6, 3.65, 0.42, T.hijau, "runcing");
  // padang kanan
  pohon(16.2, 3.9, 5.0, 2.0, T.muda, 140); semak(7.6, 9.6, 0.8, T.hijau, "putih"); semak(9.4, 10.4, 0.66, T.kuning, "pink"); semak(13.6, 4.4, 0.6, T.hijau, "pink"); semak(17.4, 6.2, 0.8, T.teduh); semak(6.9, 4.3, 0.42, T.muda, "runcing"); semak(12.2, 4.0, 0.46, T.zaitun, "runcing"); semak(10.9, 8.9, 0.6, T.muda);
  // teras kampung
  kelapa(3.05, -6.0, 4.4, 0.5); kelapa(17.7, -0.9, 5.0, -0.9); kelapa(-5.35, -6.1, 4.8, -0.8); pisang(9.95, -5.6, 2.6); pisang(10.8, -6.15, 2.3); pisang(4.35, -6.3, 1.7); semak(-4.95, -2.9, 0.36, T.hijau, "pink"); semak(0.4, -3.45, 0.36, T.hijau, "pink"); semak(-3.95, -3.55, 0.3, T.muda, "pink"); semak(8.9, -3.9, 0.45, T.hijau, "putih"); semak(5.7, -4.4, 0.4, T.muda, "pink"); semak(16.9, -1.7, 0.5, T.zaitun, "pink"); semak(9.4, -4.9, 0.5, T.teduh, "runcing");
  // pelataran gerbang
  pohon(1.6, -10.6, 5.6, 2.3, T.jingga, 150); pohon(14.6, -9.0, 4.8, 1.9, T.kuning, 110); semak(3.4, -8.3, 0.5, T.hijau, "pink"); semak(4.1, -10.8, 0.6, T.zaitun); semak(11.0, -10.6, 0.6, T.hijau, "putih"); semak(12.6, -11.0, 0.8, T.teduh); semak(5.0, -7.8, 0.34, T.muda, "pink");
  // tepi kolam dan hutan di belakang
  pohon(-16.8, -3.2, 6.0, 2.4, T.hijau, 120, false); pohon(-17.2, 1.6, 5.4, 2.2, T.zaitun, 110, false); semak(-15.6, 2.4, 0.9, T.muda, "daun", false); semak(-16.2, -1, 1.0, T.teduh, "daun", false);
  const hutan: [number, number, number, Rgb][] = [[-18, -9.5, 7.5, T.teduh], [-15.4, -12.4, 8.2, T.hijau], [-12.6, -13.4, 8.8, T.teduh], [-9.2, -13.2, 7.6, T.zaitun], [-6.4, -12.2, 8.4, T.teduh], [-3.8, -12.6, 7.2, T.hijau], [-1.4, -13.2, 8.6, T.teduh], [-14, -16, 10, T.teduh], [-10.6, -16.6, 10.5, T.hijau], [-7.4, -16, 9.6, T.teduh], [-4.6, -16.4, 10.4, T.zaitun], [-17.6, -14, 9.4, T.teduh], [-2, -17, 10, T.teduh], [17.6, -13.4, 7.6, T.zaitun]];
  hutan.forEach(([a, b, h, w], i) => (i % 3 === 1 ? pohon(a, b, h * 0.8, h * 0.3, w, 95, false) : cemara(a, b, h, w, 85)));
  // rimba di kejauhan: tajuk dari sedikit kartu besar, hanya untuk menutup cakrawala
  { const r3 = rng(613), Q = (a: number, b: number) => a + r3() * (b - a), W = [T.teduh, T.hijau, T.zaitun, T.teduh, T.kuning], rimba = (px: number, pz: number, h: number) => setanaman(px, pz, h, () => {
      const py = tinggi(px, pz), w = W[Math.floor(r3() * 5)]; tabung([new V(px, py - 0.2, pz), new V(px, py + h * 0.55, pz)], 0.3, 0.14, 5);
      for (const [t, k, m] of [[0.42, 0.34, 11], [0.64, 0.3, 11], [0.86, 0.22, 8]] as const) for (let i = 0; i < m; i++) { n.set(Q(-1, 1), Q(-0.4, 1), Q(-1, 1)).normalize(); const g = Q(0.6, 0.95) * (0.66 + 0.4 * Math.max(0, n.y)); kartu(new V(px + n.x * h * k, py + h * t + n.y * h * k * 0.7, pz + n.z * h * k), Q(2.1, 3.0), n.clone(), [w[0] * g, w[1] * g, w[2] * g], lebar(), 0.8); } });
    for (let i = 0; i < 17; i++) rimba(-24.5 - Q(0, 3) - (i % 3) * 3.6, -5 + i * 1.75 + Q(-0.6, 0.6), Q(8, 11));
    for (let i = 0; i < 13; i++) rimba(-31 + i * 2.5 + Q(-0.8, 0.8), -20.5 - (i % 2) * 4 + Q(-1, 1), Q(10, 13)); for (let i = 0; i < 12; i++) rimba(2 + i * 3 + Q(-0.8, 0.8), -30.5 - (i % 2) * 3.5, Q(11, 14)); for (let i = 0; i < 9; i++) rimba(23.5 + (i % 3) * 3.6 + Q(-0.6, 0.6), -8.6 - i * 1.7, Q(7, 9.5));
    for (const [a, b, h] of [[-21.5, -8.2, 8.5], [-25.5, -9.5, 10], [-21, -12, 9.5], [23.5, -2.6, 5.5], [27, -3.6, 6.5], [30, -1.2, 6.5]] as const) rimba(a, b, h); }
  semak(-8.0, -10.9, 0.7, T.muda, "daun", false); semak(-13.0, -11.4, 0.8, T.zaitun, "daun", false); semak(-5.6, -10.6, 0.7, T.hijau, "daun", false); semak(-2.6, -10.2, 0.6, T.muda, "daun", false); semak(-0.4, -9.9, 0.5, T.kuning, "daun", false);

  // sulur menjuntai di tembok dan tebing
  for (const [px, py, pz, ry] of sulur) { const jml = 2 + Math.floor(rd() * 3); for (let k = 0; k < jml; k++) { const ox = R(-0.42, 0.42), L = R(0.5, 1.7), nx = Math.sin(ry), nz = Math.cos(ry); for (let d = 0; d < L; d += 0.15) { const p = new V(px + nz * (ox + Math.sin(d * 4 + k) * 0.05) + nx * 0.1, py - d, pz - nx * ox + nz * 0.1), g = R(0.85, 1.25) * (1 - (d / L) * 0.3); kartu(p, R(0.24, 0.4) * (1 - (d / L) * 0.35), new V(nx - 0.3, 0.5, nz).normalize(), [T.muda[0] * g, T.muda[1] * g, T.muda[2] * g], lebar(), 0.4 + d * 0.5, 0.5); } } }

  /* ---- rumput: rapat di rumput, jarang di pasir, tidak di jalan ---- */
  let nR = 0;
  for (let i = 0; i < 26000 && nR < 7600; i++) {
    const px = R(-28, 30), pz = R(-16, 25), yy = tinggi(px, pz), s = pasir(px, pz), j = dekatJalan(px, pz), air = yy < 1 ? tepiAir(px, pz) : 9; if (yy < -0.15 || air < 0.3 || j < 0.12 || alas(px, pz) === "kayu") continue;
    if (rintang.kotak.some((k) => px > k.x0 - 0.05 && px < k.x1 + 0.05 && pz > k.z0 - 0.05 && pz < k.z1 + 0.02)) continue;
    if (Math.abs(yy - tinggi(px + 0.2, pz)) > 0.3 || Math.abs(yy - tinggi(px - 0.2, pz)) > 0.3 || Math.abs(yy - tinggi(px, pz + 0.25)) > 0.3) continue;
    if (rd() < s * 0.96) continue;
    const r = rd(), jenis = r < 0.8 ? Math.floor(rd() * 4) : r < 0.85 ? 4 : r < 0.9 ? 5 : r < 0.965 ? 6 : 7, petakan = 0.5 + 0.5 * Math.sin(px * 0.9 + Math.sin(pz * 0.7) * 1.6) * Math.cos(pz * 0.8 + px * 0.23), g = R(0.66, 0.9) * (0.76 + petakan * 0.42); nR++; helai(px, pz, R(0.32, 0.58) * (0.8 + petakan * 0.35) * (jenis === 4 ? 1.3 : 1), jenis, [g, g, g * 0.9]);
  }
  // alang-alang di tepi air dan rumput di kaki tembok serta bangunan
  for (let i = 0; i < 1400; i++) { const px = R(-17, 18.6), pz = R(-9, 4.6); if (tinggi(px, pz) > 1) continue; const a = tepiAir(px, pz); if (a < -0.08 || a > 0.42 || rd() < 0.35 || (px > 1.7 && px < 5.1) || (px > 8.6 && px < 10.6)) continue; helai(px, pz, R(0.6, 1.05), rd() < 0.55 ? 4 : Math.floor(rd() * 4), [0.84, 0.88, 0.74]); }
  for (const k of rintang.kotak) for (let i = 0; i < (k.x1 - k.x0 + k.z1 - k.z0) * 1.8; i++) { const depan = rd() < 0.6, px = depan ? R(k.x0, k.x1) : rd() < 0.5 ? k.x0 - 0.06 : k.x1 + 0.06, pz = depan ? k.z1 + R(0.02, 0.14) : R(k.z0, k.z1); if (dekatJalan(px, pz) < 0.05 || tinggi(px, pz) < -0.1 || alas(px, pz) === "kayu" || alas(px, pz) === "batu") continue; const g = R(0.62, 0.84); helai(px, pz, R(0.28, 0.48), Math.floor(rd() * 4), [g * 0.96, g, g * 0.92]); }

  // petak bunga matahari dan kosmos: [x, z, setengah lebar, setengah dalam, jumlah, 5 = matahari | 6 = kosmos]
  for (const [a, b, lx, lz, n, k] of [[-11.2, 7.9, 0.9, 0.7, 9, 6], [-9.6, 10.6, 1.4, 0.4, 9, 5], [-1.0, 9.6, 1.5, 0.5, 11, 6], [6.0, 8.2, 1.3, 0.6, 10, 5], [11.4, 6.3, 1.2, 0.6, 10, 6], [15.2, 6.6, 1.0, 0.7, 8, 5], [-4.2, -4.3, 0.7, 0.25, 6, 6], [0.9, -4.6, 0.5, 0.5, 6, 5], [15.4, -2.9, 0.8, 0.7, 8, 5], [17.2, -3.4, 0.6, 0.7, 7, 6], [3.6, -9.4, 0.5, 0.7, 7, 6], [12.0, -9.6, 1.2, 0.4, 8, 5], [10.6, -7.5, 0.6, 0.3, 6, 6]] as const)
    for (let i = 0; i < n; i++) { const px = a + R(-lx, lx), pz = b + R(-lz, lz); if (dekatJalan(px, pz) < 0.1 || tinggi(px, pz) < -0.1 || rintang.kotak.some((q) => px > q.x0 && px < q.x1 && pz > q.z0 && pz < q.z1)) continue; helai(px, pz, k === 5 ? R(1.05, 1.35) : R(0.72, 0.95), k, [0.86, 0.84, 0.8]); }

  /* ---- tepi air: mendong, talas, pakis, bunga ungu ---- */
  { const r2 = rng(407), Q = (a: number, b: number) => a + r2() * (b - a), taruh = (px: number, pz: number, s: number, jenis: number, g: number) => { const a = Q(-0.45, 0.45) - ARAH; x.set(Math.cos(a) * s, 0, Math.sin(a) * s); daunRumput(new V(px, tinggi(px, pz) - 0.03, pz), x, s, jenis, [g, g, g * 0.95]); }, bolehkah = (px: number, pz: number) => tinggi(px, pz) < 1 && dekatJalan(px, pz) > 0.15 && !(px > 1.6 && px < 5.2) && !(px > 8.5 && px < 10.8);
    for (let i = 0, n = 0; i < 700 && n < 15; i++) { const px = Q(-16, 18.6), pz = Q(-8, 4.4), a = tepiAir(px, pz); if (!bolehkah(px, pz) || a < -0.62 || a > 0.05 || Math.sin(px * 1.3 + 0.6) < 0.15) continue; n++; for (let k = 0; k < 4; k++) taruh(px + Q(-0.42, 0.42), pz + Q(-0.14, 0.14), Q(0.78, 1.2), k < 2 ? 8 : k === 2 ? 4 : 1, Q(0.68, 0.86)); }
    for (let i = 0, n = 0; i < 700 && n < 24; i++) { const px = Q(-16, 18.6), pz = Q(-8, 4.6), a = tepiAir(px, pz); if (!bolehkah(px, pz) || a < -0.2 || a > 0.5 || Math.sin(px * 0.9 + 2.4) < 0.1) continue; n++; for (let k = 0; k < 2; k++) taruh(px + Q(-0.2, 0.2), pz + Q(-0.1, 0.1), Q(0.7, 1.05), 9, Q(0.82, 1.02)); }
    for (let i = 0, n = 0; i < 900 && n < 46; i++) { const px = Q(-16, 18.6), pz = Q(-8, 6), a = tepiAir(px, pz); if (!bolehkah(px, pz) || a < 0 || a > 1.4) continue; n++; taruh(px, pz, Q(0.6, 0.95), 7, Q(0.85, 1.05)); }
    for (const [a, b, n] of [[-12.6, 7.4, 7], [-2.0, 4.5, 5], [7.4, 5.4, 7], [13.6, 4.6, 6], [5.4, 10.2, 7], [-6.6, 11.0, 6]] as const) for (let i = 0; i < n; i++) { const px = a + Q(-0.7, 0.7), pz = b + Q(-0.35, 0.35); if (dekatJalan(px, pz) > 0.1 && tepiAir(px, pz) > 0.1) taruh(px, pz, Q(0.7, 1.05), 11, Q(0.88, 1.04)); }
  }

  /* ---- batu ---- */
  // bongkah alami: bola dipotong beberapa bidang acak, sudutnya aus, lalu diberi lekuk halus
  const letakBatu: [number, number, number][] = []; for (let i = 0; i < 900 && letakBatu.length < 70; i++) { const px = R(-16.5, 18.6), pz = R(-9, 4.8); if (tinggi(px, pz) > 1) continue; const a = tepiAir(px, pz); if (a < -0.5 || a > 0.3 || (px > 1.8 && px < 5) || (px > 8.7 && px < 10.5) || pz < 0.95 && px > -5.6) continue; letakBatu.push([px, pz, 0.16 + Math.pow(rd(), 2) * 0.62]); }
  for (let i = 0; i < 60; i++) { const px = R(-16, 18), pz = R(-11, 13); if (tepiAir(px, pz) < 0.5 && tinggi(px, pz) < 1 || dekatJalan(px, pz) < 0.1) continue; letakBatu.push([px, pz, 0.07 + Math.pow(rd(), 3) * 0.3]); }
  for (const [a, b, s] of [[-3.4, -2.5, 0.5], [-5.2, -1.6, 0.62], [-4.9, -1.1, 0.34], [6.2, -0.2, 0.3], [-11.4, 4.2, 0.9], [-12.2, 4.6, 0.55], [17.4, 2.0, 0.8], [6.6, 6.9, 0.5], [2.9, 9.8, 0.62], [3.5, 10.2, 0.36]] as const) { letakBatu.push([a, b, s]); if (s > 0.45) rintang.tambahBulat(a, b, s * 0.42); }
  // kerikil dan batu kecil bergerombol di garis air dan di kaki batu besar
  { const r2 = rng(811), Q = (a: number, b: number) => a + r2() * (b - a), besar = letakBatu.filter((b) => b[2] > 0.34); for (const [a, b, s] of besar) for (let i = 0; i < 4; i++) { const w = Q(-0.6, 3.7), px = a + Math.cos(w) * s * Q(0.62, 0.95), pz = b + Math.sin(w) * s * Q(0.55, 0.85); if (dekatJalan(px, pz) > 0.05 && tinggi(px, pz) < 1) letakBatu.push([px, pz, s * Q(0.16, 0.42)]); }
    for (let i = 0, n = 0; i < 900 && n < 90; i++) { const px = Q(-16, 18.6), pz = Q(-9, 4.6), a = tepiAir(px, pz); if (tinggi(px, pz) > 1 || a < -0.5 || a > 0.12 || (px > 1.8 && px < 5) || (px > 8.7 && px < 10.5) || (pz < 0.95 && px > -5.6)) continue; n++; letakBatu.push([px, pz, Q(0.08, 0.24)]); } }
  const mBatu = bahanBatu();
  ([[1, 0.72], [2, 0.58], [3, 0.86], [4, 0.66]] as const).forEach(([seed, gepeng], k) => { const o = new THREE.Object3D(); grup.add(L.sebar([3, 1, 0].map((q) => bongkah(seed, gepeng, q)), mBatu, letakBatu.filter((_, i) => i % 4 === k).map(([a, b, s]) => { o.position.set(a, tinggi(a, b) + s * 0.16, b); o.rotation.set(R(-0.16, 0.16), rd() * 6.3, R(-0.16, 0.16)); o.scale.set(s * R(1.35, 1.7), s * R(1.2, 1.5), s * R(1.25, 1.5)); o.updateMatrix(); const c = R(1.0, 1.4); return { m: o.matrix.clone(), c: new THREE.Color(c, c * R(0.96, 1.0), c * R(0.9, 1.0)) }; }))); });

  /* ---- teratai ---- */
  const tr: [number, number, number][] = []; for (let i = 0; i < 600 && tr.length < 40; i++) { const g = [[-9.4, 1.4], [-13.4, -2.8], [-7.2, 0.6]][i % 3], a = g[0] + R(-1.3, 1.3), b = g[1] + R(-1.0, 1.0), s = R(0.26, 0.74); if (tepiAir(a, b) > -0.45 || tr.some(([c, d, e]) => Math.hypot(a - c, b - d) < (s + e) * 0.49)) continue; tr.push([a, b, s]); }
  const ayun = (s: { uniforms: Record<string, THREE.IUniform>; vertexShader: string }) => { s.uniforms.uT = angin.uT; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", "#include <begin_vertex>\n{ vec2 o_ = instanceMatrix[3].xz; float f_ = o_.x * 2.1 + o_.y * 3.3; transformed.y += (sin(uT * 1.1 + f_) * 0.016 + (position.x * sin(uT * 0.8 + f_) + position.z * cos(uT * 0.9 + f_)) * 0.05 + dot(position.xz, position.xz) * 0.09) / max(0.3, length(instanceMatrix[0].xyz)); }"); };
  const ter = new THREE.PlaneGeometry(1, 1, 4, 4).rotateX(-Math.PI / 2), tT = texTeratai(), mTer = new THREE.MeshLambertMaterial({ map: tT, alphaTest: 0.5, side: THREE.DoubleSide }), mBy = new THREE.MeshBasicMaterial({ map: tT, alphaTest: 0.5, color: "#06222c", transparent: true, opacity: 0.42, depthWrite: false }); mTer.onBeforeCompile = ayun;
  const it = new THREE.InstancedMesh(ter, mTer, tr.length), ib = new THREE.InstancedMesh(ter, mBy, tr.length), o = new THREE.Object3D(); tr.forEach(([a, b, s], i) => { o.position.set(a, AIR + 0.03, b); o.rotation.set(0, rd() * 6.3, 0); o.scale.setScalar(s); o.updateMatrix(); it.setMatrixAt(i, o.matrix); it.setColorAt(i, new THREE.Color().setHSL(0.2 + rd() * 0.1, 0.3, 0.72 + rd() * 0.24)); o.position.set(a + 0.05, AIR + 0.006, b + 0.045); o.updateMatrix(); ib.setMatrixAt(i, o.matrix); if (i % 5 === 0 && s > 0.36) { x.set(KANAN.x * 0.5, 0, KANAN.z * 0.5); rumput.tambah(new V(a + 0.02, AIR - 0.04, b + 0.02), x.clone(), new V(-DEPAN.x * 0.16, 0.48, -DEPAN.z * 0.16), new V(0, 0.95, 0.3), [1.05, 1.02, 1.0], [10, 0], 0.12); } }); it.receiveShadow = true; ib.renderOrder = 0; grup.add(ib, it);

  K.selesai(grup, rumputGrup, L);
  const mPel = (t: THREE.Texture) => { const m = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true }), g = (s: { uniforms: Record<string, THREE.IUniform>; vertexShader: string }) => { Object.assign(s.uniforms, { uT: angin.uT, uKuat: angin.uKuat }); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT, uKuat;").replace("#include <begin_vertex>", "#include <begin_vertex>\n{ float k = uv.x * uv.x; transformed.y += sin(uT * 1.6 + position.x * 0.9 + position.z * 1.3) * 0.13 * k * uKuat; transformed.x += (sin(uT * 1.1 + position.z) * 0.1 + 0.06) * k * uKuat; }"); }; m.onBeforeCompile = g; menyingkir(tembus(m)); const d = new THREE.MeshDepthMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide }); d.onBeforeCompile = g; return { m, d }; };
  for (const [g, t] of [[nyiur, texPelepah()], [pisangG, texPelepah(true)]] as const) { const q = mPel(t), m = new THREE.Mesh(mergeGeometries(g), q.m); m.customDepthMaterial = q.d; m.castShadow = m.receiveShadow = true; grup.add(m); }
  return { grup, rumput: rumputGrup, jumlah: { daun: daun.n, rumput: rumput.n } };
}

/** TANAMAN: semua daun, rumput, dan bunga adalah kartu piksel ter-instance yang ikut angin, menyibak saat dilewati, dan menipis kalau menutupi pemain. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rng, type Tex } from "../textures";
import { angin, MENIPIS, tembus } from "./angin";
import { bahan } from "./bangun";
import { PPU, texBatang, texDaun, texPelepah, texRumput, texTebing } from "./cat";
import { alas, dekatJalan, gelapDepan, pasir, tepiAir, tinggi, type Halangan } from "./denah";

const V = THREE.Vector3;

const KEPALA = `attribute vec3 iPos, iX, iY, iN, iC; attribute vec3 iS; uniform float uT, uKuat; uniform vec3 uPemain, uJejak; varying vec3 vC; varying vec3 vL;`;
/** letak kartu + angin. iS = [sel x, sel y, lentur]. Rumput (AKAR) berayun dari ujung; daun pohon berayun seluruhnya, makin tinggi makin jauh. */
const LETAK = `
  vec3 transformed = iPos + iX * position.x + iY * position.y;
  { float a = uT * 1.1 + iPos.x * 0.35 + iPos.z * 0.22, hembus = 0.55 + 0.45 * sin(uT * 0.43 + iPos.x * 0.13 - iPos.z * 0.09);
    float g = sin(a) * 0.6 + sin(a * 2.3 + iPos.z) * 0.28 + sin(uT * 5.2 + iPos.x * 3.1 + iPos.y * 2.0) * 0.12 * hembus;
  #ifdef AKAR
    float k = position.y; k *= k;
    transformed.x += (g * 0.09 + 0.05) * iS.z * uKuat * hembus * k; transformed.z += cos(a * 1.3) * 0.03 * iS.z * uKuat * k;
    vec2 d = iPos.xz - uPemain.xz, e = iPos.xz - uJejak.xz; float q = (1.0 - smoothstep(0.1, 0.72, length(d))) * step(abs(iPos.y - uPemain.y), 0.8), r = (1.0 - smoothstep(0.1, 0.6, length(e))) * 0.6 * step(abs(iPos.y - uPemain.y), 0.8);
    transformed.xz += (normalize(d + 1e-3) * q + normalize(e + 1e-3) * r) * 0.34 * position.y; transformed.y -= (q + r) * 0.16 * position.y;
  #else
    float dekat = 1.0 - smoothstep(0.5, 1.5, length(iPos.xz - uPemain.xz)); dekat *= step(abs(iPos.y - uPemain.y - 0.5), 1.2);
    transformed.x += (g * 0.055 * hembus + 0.02) * iS.z * uKuat + sin(uT * 19.0 + iPos.y * 7.0) * 0.035 * dekat; transformed.y += sin(a * 1.7 + iPos.x * 2.0) * 0.022 * iS.z * uKuat; transformed.z += cos(uT * 17.0 + iPos.x * 9.0) * 0.03 * dekat;
  #endif
  }`;
const uvSel = (nx: number, ny: number) => `vMapUv = (uv + iS.xy) * vec2(${(1 / nx).toFixed(5)}, ${(1 / ny).toFixed(5)});`;
function kartuMaterial(map: THREE.Texture, nx: number, ny: number, akar: boolean) {
  const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide });
  const pasang = (s: { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }, bayang: boolean) => {
    Object.assign(s.uniforms, angin);
    s.vertexShader = (akar ? "#define AKAR\n" : "") + s.vertexShader.replace("#include <common>", "#include <common>\n" + KEPALA).replace("#include <uv_vertex>", "#include <uv_vertex>\n" + uvSel(nx, ny)).replace("#include <begin_vertex>", LETAK);
    if (bayang) return;
    s.vertexShader = s.vertexShader.replace("#include <defaultnormal_vertex>", "vec3 transformedNormal = normalMatrix * iN; vC = iC;").replace("#include <project_vertex>", "#include <project_vertex>\nvL = mvPosition.xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vC, vL; uniform vec3 uLayar;`)
      .replace("#include <map_fragment>", `#include <map_fragment>
        ${akar ? "" : `// menutupi pemain: menipis bertitik-titik
        ${MENIPIS("vL")}`}
        diffuseColor.rgb *= vC;`)
      .replace("#include <normal_fragment_begin>", "float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;")
      // daun tembus cahaya: sisi teduh tetap hangat
      .replace("#include <lights_lambert_pars_fragment>", THREE.ShaderChunk.lights_lambert_pars_fragment.replace("float dotNL = saturate( dot( geometryNormal, directLight.direction ) );", "float dotNL = pow(saturate( dot( geometryNormal, directLight.direction ) * 0.62 + 0.38 ), 1.35);"));
  };
  m.onBeforeCompile = (s) => pasang(s, false);
  const d = new THREE.MeshDepthMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide }); d.onBeforeCompile = (s) => pasang(s, true);
  m.customProgramCacheKey = () => `kartu${akar}${nx}`; d.customProgramCacheKey = () => `kartuB${akar}${nx}`;
  return { m, d };
}
class Kartu {
  private a: Record<"iPos" | "iX" | "iY" | "iN" | "iC" | "iS", number[]> = { iPos: [], iX: [], iY: [], iN: [], iC: [], iS: [] };
  get n() { return this.a.iPos.length / 3; }
  tambah(p: THREE.Vector3, x: THREE.Vector3, y: THREE.Vector3, n: THREE.Vector3, c: [number, number, number], sel: [number, number], lentur: number) {
    const a = this.a; a.iPos.push(p.x, p.y, p.z); a.iX.push(x.x, x.y, x.z); a.iY.push(y.x, y.y, y.z); a.iN.push(n.x, n.y, n.z); a.iC.push(...c); a.iS.push(sel[0], sel[1], lentur);
  }
  jala(mat: ReturnType<typeof kartuMaterial>, akar: boolean, bayang: boolean) {
    const g = new THREE.InstancedBufferGeometry(), y0 = akar ? 0 : -0.5, y1 = akar ? 1 : 0.5;
    g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, y0, 0, 0.5, y0, 0, 0.5, y1, 0, -0.5, y1, 0], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const [k, v] of Object.entries(this.a)) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(v), 3));
    g.instanceCount = this.n;
    const m = new THREE.Mesh(g, mat.m); m.customDepthMaterial = mat.d; m.castShadow = bayang; m.receiveShadow = true; m.frustumCulled = false; return m;
  }
}

export type Rgb = [number, number, number];
/** rona pohon: dikalikan ke daun hijau kekuningan di lembar. */
export const RONA: Record<string, Rgb> = { hijau: [0.58, 0.74, 0.62], kuning: [1.02, 0.86, 0.5], zaitun: [0.76, 0.74, 0.58], teduh: [0.32, 0.5, 0.5], jingga: [1.32, 0.68, 0.34], merah: [1.2, 0.42, 0.3], muda: [0.86, 0.88, 0.56] };

export function tanam(rintang: Halangan, sulur: [number, number, number, number][]) {
  const rd = rng(91), R = (a: number, b: number) => a + rd() * (b - a), grup = new THREE.Group(), rumputGrup = new THREE.Group();
  const daun = new Kartu(), rumput = new Kartu(), batang: THREE.BufferGeometry[] = [];
  const x = new V(), y = new V(), z = new V(), n = new V(), up = new V(0, 1, 0);
  /** satu kartu daun menghadap kamera dengan putaran acak. */
  const kartu = (p: THREE.Vector3, s: number, nn: THREE.Vector3, c: Rgb, sel: [number, number], lentur = 1, miring = 0.9) => {
    const a = R(-miring, miring), b = R(-0.9, 0.15), r = R(0, 6.28); z.set(Math.sin(a) * Math.cos(b), -Math.sin(b), Math.cos(a) * Math.cos(b)); x.crossVectors(up, z).normalize(); y.crossVectors(z, x);
    const c0 = Math.cos(r), s0 = Math.sin(r), X = x.clone().multiplyScalar(c0 * s).addScaledVector(y, s0 * s), Y = y.clone().multiplyScalar(c0 * s).addScaledVector(x, -s0 * s); daun.tambah(p, X, Y, nn, c, sel, lentur);
  };
  /** gumpalan daun: normal keluar dari pusat supaya bulatnya terbaca oleh cahaya. */
  const gumpal = (c: THREE.Vector3, r: number, gepeng: number, jml: number, rona: Rgb, sel: () => [number, number], s = 1, lentur = 1) => {
    for (let i = 0; i < jml; i++) {
      n.set(R(-1, 1), R(-0.55, 1), R(-0.7, 1)).normalize(); const k = 0.55 + 0.45 * Math.cbrt(rd()), p = new V(c.x + n.x * r * k, c.y + n.y * r * gepeng * k, c.z + n.z * r * k), g = (0.52 + 0.48 * Math.max(0, Math.min(1, (n.y + 0.55) / 1.3))) * (0.55 + 0.45 * k) * R(0.88, 1.14);
      kartu(p, s * R(0.82, 1.12), n.clone().add(new V(0, 0.35, 0.2)).normalize(), [rona[0] * g, rona[1] * g, rona[2] * g], sel(), lentur);
    }
  };
  const tabung = (t: THREE.Vector3[], r0: number, r1: number, seg = 8) => {
    const c = new THREE.CatmullRomCurve3(t), g = new THREE.TubeGeometry(c, 10, 1, seg), p = g.attributes.position, uv = g.attributes.uv, L = c.getLength(), o = new V();
    for (let i = 0; i < p.count; i++) { const u = uv.getX(i), r = r0 + (r1 - r0) * Math.pow(u, 0.75) + (u < 0.12 ? (0.12 - u) * r0 * 4.2 * (0.7 + 0.5 * Math.sin(uv.getY(i) * 6.283 * 4)) : 0); c.getPointAt(Math.min(1, u), o); p.setXYZ(i, o.x + (p.getX(i) - o.x) * r, o.y + (p.getY(i) - o.y) * r, o.z + (p.getZ(i) - o.z) * r); uv.setXY(i, uv.getY(i) * Math.max(1, Math.round(r0 * 4)), (u * L) / 2); }
    g.computeVertexNormals(); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1.25), 3)); batang.push(g.toNonIndexed());
  };
  const lebar = (): [number, number] => [Math.floor(rd() * 4), 1], runcing = (): [number, number] => [Math.floor(rd() * 2), 0];
  const pohon = (px: number, pz: number, h: number, r: number, rona: Rgb, jml: number, tubruk = true) => {
    const py = tinggi(px, pz), miring = R(-0.5, 0.5), top = new V(px + miring, py + h * 0.62, pz + R(-0.3, 0.3)); tabung([new V(px, py - 0.15, pz), new V(px + miring * 0.2 + R(-0.15, 0.15), py + h * 0.25, pz), top], 0.1 + h * 0.042, 0.1, 9);
    const g = 4 + Math.floor(rd() * 2);
    for (let i = 0; i < g; i++) { const a = (i / g) * 6.28 + rd(), d = r * R(0.35, 0.62), c = new V(top.x + Math.cos(a) * d, py + h * R(0.6, 0.86), top.z + Math.sin(a) * d * 0.8); tabung([new V(px + miring * 0.6, py + h * 0.42, pz), top.clone().lerp(c, 0.5), c], 0.07 + h * 0.012, 0.03, 5); gumpal(c, r * R(0.5, 0.66), 0.8, Math.round(jml / (g + 1)), rona, lebar, 1.05); }
    gumpal(new V(top.x, py + h * 0.9, top.z), r * 0.62, 0.8, Math.round(jml / (g + 1)), [rona[0] * 1.1, rona[1] * 1.1, rona[2]], lebar, 1.05);
    if (tubruk) rintang.tambahBulat(px, pz, 0.16 + h * 0.045);
  };
  /** cemara tinggi untuk hutan jauh. */
  const cemara = (px: number, pz: number, h: number, rona: Rgb, jml: number) => { const py = tinggi(px, pz); tabung([new V(px, py, pz), new V(px, py + h, pz)], 0.24, 0.05, 6); for (let i = 0; i < jml; i++) { const t = Math.pow(rd(), 0.8), a = rd() * 6.28, q = (1 - t) * h * 0.24 + 0.2, c = new V(px + Math.cos(a) * q * R(0.5, 1), py + h * (0.16 + t * 0.86) - q * 0.25, pz + Math.sin(a) * q * R(0.5, 1)); n.set(Math.cos(a), 0.6, Math.sin(a)).normalize(); const g = R(0.6, 1.1) * (0.6 + t * 0.5); kartu(c, R(1.1, 1.6), n.clone(), [rona[0] * g, rona[1] * g, rona[2] * g], runcing()); } };
  /** latar depan sengaja gelap supaya mata jatuh ke tengah bingkai. */
  const redup = (w: Rgb, pz: number): Rgb => { const g = gelapDepan(pz); return [w[0] * g, w[1] * g, w[2] * g]; };
  const semak = (px: number, pz: number, r: number, rona: Rgb, jenis: "daun" | "merah" | "putih" | "runcing" = "daun", padat = true) => { const py = tinggi(px, pz); gumpal(new V(px, py + r * 0.55, pz), r, 0.78, Math.round(16 + r * 26), redup(rona, pz), () => (jenis === "daun" ? lebar() : jenis === "runcing" ? runcing() : rd() < 0.42 ? [jenis === "merah" ? 2 : 3, 0] : lebar()), 0.74, 0.8); if (padat) rintang.tambahBulat(px, pz, r * 0.62); };

  /* ---- pelepah: kelapa & pisang ---- */
  const strip = (o: THREE.Vector3, a: number, naik: number, L: number, w: number, jatuh: number, tint: number, out: THREE.BufferGeometry[]) => {
    const N = 7, p: number[] = [], uv: number[] = [], c: number[] = [], id: number[] = [], dx = Math.cos(a), dz = Math.sin(a), g = new THREE.BufferGeometry();
    for (let i = 0; i <= N; i++) { const t = i / N, d = L * t * (1 - t * 0.14), yy = o.y + Math.sin(naik) * L * t - jatuh * t * t * L; for (const s of [-1, 1]) { const lip = -Math.abs(s) * w * 0.18; p.push(o.x + dx * d * Math.cos(naik * 0.6) - dz * s * w * 0.5, yy + lip, o.z + dz * d * Math.cos(naik * 0.6) + dx * s * w * 0.5); uv.push(t, s * 0.5 + 0.5); c.push(tint, tint, tint * 0.9); } if (i < N) { const q = i * 2; id.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id); g.computeVertexNormals(); out.push(g);
  };
  const nyiur: THREE.BufferGeometry[] = [], pisangG: THREE.BufferGeometry[] = [];
  const kelapa = (px: number, pz: number, h: number, cond: number) => { const py = tinggi(px, pz), t = new V(px + cond, py + h, pz + 0.2); tabung([new V(px, py - 0.1, pz), new V(px + cond * 0.25, py + h * 0.4, pz), new V(px + cond * 0.7, py + h * 0.8, pz + 0.1), t], 0.17, 0.1, 8); for (let i = 0; i < 13; i++) strip(t, (i / 13) * 6.28 + R(-0.2, 0.2), R(0.05, 1.0), R(1.7, 2.3), 0.62, R(0.7, 1.05), R(0.9, 1.3), nyiur); rintang.tambahBulat(px, pz, 0.24); };
  const pisang = (px: number, pz: number, h: number) => { const py = tinggi(px, pz), t = new V(px, py + h * 0.55, pz); tabung([new V(px, py, pz), t], 0.13, 0.08, 7); for (let i = 0; i < 7; i++) strip(t, (i / 7) * 6.28 + R(-0.3, 0.3), R(0.55, 1.25), R(1.2, 1.7), 0.5, R(0.55, 0.95), R(0.95, 1.35), pisangG); rintang.tambahBulat(px, pz, 0.2); };

  /* ---- susunan ---- */
  const T = RONA;
  // bingkai depan: gelap, besar, dan kabur oleh tilt blur
  pohon(-15.6, 10.4, 7.4, 3.0, T.zaitun, 150); pohon(16.6, 9.6, 6.8, 2.8, T.kuning, 150); semak(-12.6, 12.6, 1.15, T.teduh); semak(-7.8, 13.6, 1.0, T.zaitun); semak(-2.2, 13.2, 0.85, T.teduh); semak(2.6, 13.4, 1.1, T.kuning); semak(8, 13.2, 1.1, T.teduh); semak(12.4, 12.7, 0.95, T.zaitun); semak(-0.2, 14.8, 1.2, T.kuning); semak(-5, 15.2, 1.4, T.teduh); semak(5.4, 15.3, 1.3, T.zaitun);
  // penutup sisi kiri dan kanan
  pohon(-20.4, 6.4, 6.6, 2.8, T.teduh, 110, false); pohon(-22, 1.2, 7.2, 3.0, T.hijau, 100, false); pohon(-20.2, 12.4, 6.8, 2.8, T.teduh, 90, false); pohon(21.2, 5.2, 6.4, 2.7, T.zaitun, 110, false); pohon(21.8, 11.6, 7, 3, T.teduh, 90, false); semak(-17.8, 4.4, 1.0, T.hijau, "daun", false); semak(-18.4, 9.2, 1.2, T.zaitun, "daun", false); semak(19.2, 7.6, 1.1, T.hijau, "daun", false); pohon(21.4, -3.2, 5.6, 2.3, T.kuning, 90, false); semak(19.4, -4.6, 0.9, T.hijau, "merah", false);
  // sekitar perkemahan
  pohon(-13.6, 4.6, 5.2, 2.1, T.kuning, 130); semak(-12.8, 6.0, 0.7, T.muda); semak(-11.8, 9.9, 0.75, T.zaitun, "merah"); semak(0.4, 8.9, 0.6, T.hijau, "merah"); semak(-13.8, 8.6, 0.8, T.teduh); semak(-3.1, 4.05, 0.48, T.muda, "putih"); semak(-6.6, 3.65, 0.42, T.hijau, "runcing");
  // padang kanan
  pohon(12.6, 7.6, 5.6, 2.3, T.muda, 150); semak(7.6, 9.6, 0.8, T.hijau, "putih"); semak(9.4, 10.4, 0.66, T.kuning, "merah"); semak(14.6, 4.6, 0.7, T.hijau, "merah"); semak(16.2, 5.6, 0.9, T.teduh); semak(6.9, 4.3, 0.42, T.muda, "runcing"); semak(12.2, 4.0, 0.46, T.zaitun, "runcing"); semak(10.9, 8.9, 0.6, T.muda);
  // teras kampung
  kelapa(3.05, -6.0, 4.4, 0.5); kelapa(17.7, -0.9, 5.0, -0.9); kelapa(-5.35, -6.1, 4.8, -0.8); pisang(9.95, -5.6, 2.6); pisang(10.8, -6.15, 2.3); pisang(4.35, -6.3, 1.7); semak(-4.95, -2.9, 0.36, T.hijau, "merah"); semak(0.4, -3.45, 0.36, T.hijau, "merah"); semak(-3.95, -3.55, 0.3, T.muda, "merah"); semak(8.9, -3.9, 0.45, T.hijau, "putih"); semak(5.7, -4.4, 0.4, T.muda, "merah"); semak(16.9, -1.7, 0.5, T.zaitun, "merah"); semak(9.4, -4.9, 0.5, T.teduh, "runcing");
  // pelataran gerbang
  pohon(1.6, -10.6, 5.6, 2.3, T.jingga, 150); pohon(14.6, -9.0, 4.8, 1.9, T.kuning, 110); semak(3.4, -8.3, 0.5, T.hijau, "merah"); semak(4.1, -10.8, 0.6, T.zaitun); semak(11.0, -10.6, 0.6, T.hijau, "putih"); semak(12.6, -11.0, 0.8, T.teduh); semak(5.0, -7.8, 0.34, T.muda, "merah");
  // tepi kolam dan hutan di belakang
  pohon(-16.8, -3.2, 6.0, 2.4, T.hijau, 120, false); pohon(-17.2, 1.6, 5.4, 2.2, T.zaitun, 110, false); semak(-15.6, 2.4, 0.9, T.muda, "daun", false); semak(-16.2, -1, 1.0, T.teduh, "daun", false);
  const hutan: [number, number, number, Rgb][] = [[-18, -9.5, 7.5, T.teduh], [-15.4, -12.4, 8.2, T.hijau], [-12.6, -13.4, 8.8, T.teduh], [-9.2, -13.2, 7.6, T.zaitun], [-6.4, -12.2, 8.4, T.teduh], [-3.8, -12.6, 7.2, T.hijau], [-1.4, -13.2, 8.6, T.teduh], [-14, -16, 10, T.teduh], [-10.6, -16.6, 10.5, T.hijau], [-7.4, -16, 9.6, T.teduh], [-4.6, -16.4, 10.4, T.zaitun], [-17.6, -14, 9.4, T.teduh], [-2, -17, 10, T.teduh], [17.6, -13.4, 7.6, T.zaitun]];
  hutan.forEach(([a, b, h, w], i) => (i % 3 === 1 ? pohon(a, b, h * 0.8, h * 0.3, w, 95, false) : cemara(a, b, h, w, 85)));
  semak(-8.0, -10.9, 0.7, T.muda, "daun", false); semak(-13.0, -11.4, 0.8, T.zaitun, "daun", false); semak(-5.6, -10.6, 0.7, T.hijau, "daun", false); semak(-2.6, -10.2, 0.6, T.muda, "daun", false); semak(-0.4, -9.9, 0.5, T.kuning, "daun", false);

  // sulur menjuntai di tembok dan tebing
  for (const [px, py, pz, ry] of sulur) { const jml = 2 + Math.floor(rd() * 3); for (let k = 0; k < jml; k++) { const ox = R(-0.42, 0.42), L = R(0.5, 1.7), nx = Math.sin(ry), nz = Math.cos(ry); for (let d = 0; d < L; d += 0.15) { const p = new V(px + nz * (ox + Math.sin(d * 4 + k) * 0.05) + nx * 0.1, py - d, pz - nx * ox + nz * 0.1), g = R(0.85, 1.25) * (1 - (d / L) * 0.3); kartu(p, R(0.24, 0.4) * (1 - (d / L) * 0.35), new V(nx - 0.3, 0.5, nz).normalize(), [T.muda[0] * g, T.muda[1] * g, T.muda[2] * g], lebar(), 0.4 + d * 0.5, 0.5); } } }

  /* ---- rumput: rapat di rumput, jarang di pasir, tidak di jalan ---- */
  const helai = (px: number, pz: number, s: number, jenis: number, w: Rgb) => { const g = gelapDepan(pz), c: Rgb = [w[0] * g, w[1] * g, w[2] * g], py = tinggi(px, pz), a = R(-0.5, 0.5); x.set(Math.cos(a) * s, 0, Math.sin(a) * s); daunRumput(new V(px, py - 0.02, pz), x, s, jenis, c); };
  const daunRumput = (p: THREE.Vector3, X: THREE.Vector3, s: number, jenis: number, c: Rgb) => rumput.tambah(p, X.clone(), new V(0, s * 0.94, -s * 0.34), new V(-0.15, 0.95, 0.35).normalize(), c, [jenis, 0], 1);
  for (let i = 0; i < 12500 && rumput.n < 4300; i++) {
    const px = R(-24, 24), pz = R(-16, 16.5), yy = tinggi(px, pz), s = pasir(px, pz), j = dekatJalan(px, pz), air = yy < 1 ? tepiAir(px, pz) : 9; if (yy < -0.15 || air < 0.3 || j < 0.12 || alas(px, pz) === "kayu") continue;
    if (rintang.kotak.some((k) => px > k.x0 - 0.05 && px < k.x1 + 0.05 && pz > k.z0 - 0.05 && pz < k.z1 + 0.02)) continue;
    if (Math.abs(yy - tinggi(px + 0.2, pz)) > 0.3 || Math.abs(yy - tinggi(px - 0.2, pz)) > 0.3 || Math.abs(yy - tinggi(px, pz + 0.25)) > 0.3) continue;
    if (rd() < s * 0.96) continue;
    const r = rd(), jenis = r < 0.8 ? Math.floor(rd() * 4) : r < 0.88 ? 4 : r < 0.93 ? 5 : r < 0.965 ? 6 : 7, petakan = 0.5 + 0.5 * Math.sin(px * 0.9 + Math.sin(pz * 0.7) * 1.6) * Math.cos(pz * 0.8 + px * 0.23), g = R(0.52, 0.78) * (0.72 + petakan * 0.5); helai(px, pz, R(0.32, 0.58) * (0.8 + petakan * 0.35) * (jenis === 4 ? 1.3 : 1), jenis, [g * 1.04, g * 0.94, g * 0.74]);
  }
  // alang-alang di tepi air dan rumput di kaki tembok serta bangunan
  for (let i = 0; i < 1400; i++) { const px = R(-17, 18.6), pz = R(-9, 4.6); if (tinggi(px, pz) > 1) continue; const a = tepiAir(px, pz); if (a < -0.08 || a > 0.42 || rd() < 0.35 || (px > 1.7 && px < 5.1) || (px > 8.6 && px < 10.6)) continue; helai(px, pz, R(0.6, 1.05), rd() < 0.55 ? 4 : Math.floor(rd() * 4), [0.7, 0.7, 0.56]); }
  for (const k of rintang.kotak) for (let i = 0; i < (k.x1 - k.x0 + k.z1 - k.z0) * 1.8; i++) { const depan = rd() < 0.6, px = depan ? R(k.x0, k.x1) : rd() < 0.5 ? k.x0 - 0.06 : k.x1 + 0.06, pz = depan ? k.z1 + R(0.02, 0.14) : R(k.z0, k.z1); if (dekatJalan(px, pz) < 0.05 || tinggi(px, pz) < -0.1 || alas(px, pz) === "kayu" || alas(px, pz) === "batu") continue; const g = R(0.5, 0.72); helai(px, pz, R(0.28, 0.48), Math.floor(rd() * 4), [g, g, g * 0.85]); }

  /* ---- batu ---- */
  const tb = texTebing(), batu = (seed: number) => { const g = new THREE.IcosahedronGeometry(0.5, 1), r = rng(seed), p = g.attributes.position, m = new Map<string, number>(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join(); if (!m.has(k)) m.set(k, 0.74 + r() * 0.46); const s = m.get(k)!; p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.78, p.getZ(i) * s); } g.computeVertexNormals(); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + p.getY(i) * 0.5) * 0.16, (p.getZ(i) + p.getY(i)) * 0.16); return g; };
  const letakBatu: [number, number, number][] = []; for (let i = 0; i < 900 && letakBatu.length < 70; i++) { const px = R(-16.5, 18.6), pz = R(-9, 4.8); if (tinggi(px, pz) > 1) continue; const a = tepiAir(px, pz); if (a < -0.5 || a > 0.3 || (px > 1.8 && px < 5) || (px > 8.7 && px < 10.5) || pz < 0.95 && px > -5.6) continue; letakBatu.push([px, pz, 0.16 + Math.pow(rd(), 2) * 0.62]); }
  for (let i = 0; i < 60; i++) { const px = R(-16, 18), pz = R(-11, 13); if (tepiAir(px, pz) < 0.5 && tinggi(px, pz) < 1 || dekatJalan(px, pz) < 0.1) continue; letakBatu.push([px, pz, 0.07 + Math.pow(rd(), 3) * 0.3]); }
  for (const [a, b, s] of [[-3.4, -2.5, 0.5], [-5.2, -1.6, 0.62], [-4.9, -1.1, 0.34], [6.2, -0.2, 0.3], [-11.4, 4.2, 0.9], [-12.2, 4.6, 0.55], [17.4, 2.0, 0.8], [6.6, 6.9, 0.5], [2.9, 9.8, 0.62], [3.5, 10.2, 0.36]] as const) { letakBatu.push([a, b, s]); if (s > 0.45) rintang.tambahBulat(a, b, s * 0.42); }
  const mBatu = new THREE.MeshStandardMaterial({ map: tb.map, normalMap: tb.normal, flatShading: true, roughness: 0.9 });
  [batu(1), batu(2), batu(3)].forEach((g, k) => { const q = letakBatu.filter((_, i) => i % 3 === k), im = new THREE.InstancedMesh(g, mBatu, q.length), o = new THREE.Object3D(); q.forEach(([a, b, s], i) => { o.position.set(a, tinggi(a, b) + s * 0.2, b); o.rotation.set(R(-0.3, 0.3), rd() * 6.3, R(-0.3, 0.3)); o.scale.setScalar(s * 1.35); o.updateMatrix(); im.setMatrixAt(i, o.matrix); const c = R(0.95, 1.4); im.setColorAt(i, new THREE.Color(c, c * 0.97, c * 0.92)); }); im.castShadow = im.receiveShadow = true; grup.add(im); });

  /* ---- teratai ---- */
  const ter = new THREE.CircleGeometry(0.5, 9, 0.35, 5.6).rotateX(-Math.PI / 2), mTer = new THREE.MeshLambertMaterial({ color: "#7f9a3c", side: THREE.DoubleSide }), tr: [number, number, number][] = []; for (let i = 0; i < 400 && tr.length < 34; i++) { const g = [[-9.4, 1.4], [-13.4, -2.8], [-7.2, 0.6]][i % 3], a = g[0] + R(-1.2, 1.2), b = g[1] + R(-0.9, 0.9), s = R(0.34, 0.66); if (tepiAir(a, b) > -0.45 || tr.some(([c, d, e]) => Math.hypot(a - c, b - d) < (s + e) * 0.52)) continue; tr.push([a, b, s]); }
  const it = new THREE.InstancedMesh(ter, mTer, tr.length), o = new THREE.Object3D(); tr.forEach(([a, b, s], i) => { o.position.set(a, -0.485, b); o.rotation.set(0, rd() * 6.3, 0); o.scale.setScalar(s); o.updateMatrix(); it.setMatrixAt(i, o.matrix); it.setColorAt(i, new THREE.Color().setHSL(0.2 + rd() * 0.06, 0.5, 0.42 + rd() * 0.2)); if (i % 5 === 0) kartu(new V(a, -0.3, b + 0.05), 0.42, up, [1.3, 0.95, 1.05], [3, 0], 0.1, 0.1); }); it.receiveShadow = true; grup.add(it);

  const td = texDaun(), tr2 = texRumput();
  const mDaun = kartuMaterial(td, 4, 2, false), mRumput = kartuMaterial(tr2, 8, 1, true);
  grup.add(daun.jala(mDaun, false, true)); rumputGrup.add(rumput.jala(mRumput, true, false));
  const kulit: Tex = texBatang(), bt = new THREE.Mesh(mergeGeometries(batang), tembus(bahan(kulit))); bt.castShadow = bt.receiveShadow = true; grup.add(bt);
  const mPel = (t: THREE.Texture) => { const m = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true }), g = (s: { uniforms: Record<string, THREE.IUniform>; vertexShader: string }) => { Object.assign(s.uniforms, { uT: angin.uT, uKuat: angin.uKuat }); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT, uKuat;").replace("#include <begin_vertex>", "#include <begin_vertex>\n{ float k = uv.x * uv.x; transformed.y += sin(uT * 1.6 + position.x * 0.9 + position.z * 1.3) * 0.13 * k * uKuat; transformed.x += (sin(uT * 1.1 + position.z) * 0.1 + 0.06) * k * uKuat; }"); }; m.onBeforeCompile = g; tembus(m); const d = new THREE.MeshDepthMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide }); d.onBeforeCompile = g; return { m, d }; };
  for (const [g, t] of [[nyiur, texPelepah()], [pisangG, texPelepah(true)]] as const) { const q = mPel(t), m = new THREE.Mesh(mergeGeometries(g), q.m); m.customDepthMaterial = q.d; m.castShadow = m.receiveShadow = true; grup.add(m); }
  void PPU;
  return { grup, rumput: rumputGrup, jumlah: { daun: daun.n, rumput: rumput.n } };
}

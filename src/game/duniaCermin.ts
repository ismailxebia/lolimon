/** DUNIA CERMIN milik Walangkaca: ruang hitam tanpa tepi, lantai yang memantulkan, dan cermin-cermin relung candi yang bangkit mengepung lawan.
 *  Isi cerminnya dihitung sungguhan: sinar dari kamera dipantulkan untuk mencari bayangan lawan, atau diteruskan ke Walangkaca yang bersembunyi di baliknya. */
import * as THREE from "three";
import { cuplikan, panaskanCuplikan } from "./cuplikan";
import { lari, PX, sapuEmbun } from "./embun";
import { gambarDulu } from "./hangat";
import { darah } from "./cairan";
import { garisLaju, garisTebas, kilat, sabitTebas } from "./kilat";
import type { Game } from "./game";
import { HP } from "./mutu";
import { medan, pecahan } from "./pecahan";
import { GLSL_PADAT, uPadat, type Actor } from "./sprite";

type V3 = THREE.Vector3;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PP = PX + 6;
const LEBAR = 2.05, TINGGI = 4.1, ALAS = 0.34;
/** garis relung: tegak di bawah, melengkung lalu meruncing di puncak. */
function relung(w: number, h: number, dy = 0): [number, number][] { const K: [number, number][] = [[1, 0], [1, 0.3], [1, 0.62], [0.985, 0.7], [0.9, 0.775], [0.74, 0.835], [0.55, 0.875], [0.36, 0.905], [0.2, 0.94], [0.08, 0.975], [0, 1.02]]; const R = K.map(([x, y]): [number, number] => [x * w * 0.5, y * h + dy]); return [...R, ...R.slice(0, -1).reverse().map(([x, y]): [number, number] => [-x, y])]; }
function geoKaca() { const P = relung(LEBAR, TINGGI, ALAS), g = new THREE.BufferGeometry(), p: number[] = [], c: [number, number] = [0, ALAS + TINGGI * 0.4]; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; p.push(...c, 0, ...a, 0, ...b, 0); } g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); return g; }
function geoBingkai() {
  const p: number[] = [], n: number[] = [], A = v(0, 0, 0), B = v(0, 0, 0), C = v(0, 0, 0), tri = (a: V3, b: V3, c: V3) => { A.subVectors(b, a); B.subVectors(c, a); C.crossVectors(A, B).normalize(); for (const q of [a, b, c]) { p.push(q.x, q.y, q.z); n.push(C.x, C.y, C.z); } }, kotak = (a: V3, b: V3, c: V3, d: V3) => { tri(a, b, c); tri(a, c, d); };
  const cincin = [relung(LEBAR, TINGGI, ALAS), relung(LEBAR + 0.1, TINGGI + 0.05, ALAS - 0.02), relung(LEBAR + 0.3, TINGGI + 0.2, ALAS - 0.04), relung(LEBAR + 0.38, TINGGI + 0.3, ALAS - 0.06), relung(LEBAR + 0.38, TINGGI + 0.3, ALAS - 0.06)], z = [0.02, 0.14, 0.14, 0.05, -0.14], N = cincin[0].length;
  for (let k = 0; k < 4; k++) for (let i = 0; i < N - 1; i++) { const q = (r: number, j: number) => v(cincin[r][j][0], cincin[r][j][1], z[r]); kotak(q(k, i), q(k + 1, i), q(k + 1, i + 1), q(k, i + 1)); }
  { const q = (j: number) => v(cincin[4][j][0], cincin[4][j][1], -0.14), c = v(0, ALAS + TINGGI * 0.4, -0.14); for (let i = 0; i < N; i++) tri(c, q((i + 1) % N), q(i)); } // punggung
  const balok = (x: number, y: number, w: number, h: number, d: number, s = 1) => { const a = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([i, j]) => v(x + i, y + j, d)), b = a.map((q) => v(x + (q.x - x) * s, y + (q.y - y) * s, d + 0.05)), c = a.map((q) => v(q.x, q.y, -d)); kotak(b[0], b[1], b[2], b[3]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; kotak(a[i], a[j], b[j], b[i]); kotak(c[i], c[j], a[j], a[i]); } };
  balok(0, 0.1, 1.42, 0.1, 0.36, 0.97); balok(0, 0.27, 1.24, 0.08, 0.27, 0.97); for (const d of [-1, 1]) { balok(d * (LEBAR * 0.5 + 0.11), ALAS + TINGGI * 0.64, 0.2, 0.09, 0.2, 0.9); balok(d * (LEBAR * 0.5 + 0.11), ALAS + 0.12, 0.2, 0.1, 0.2, 0.9); }
  // tajuk: kuncup teratai di puncak dan dua sayap runcing di bahunya
  const paku = (x: number, y: number, w: number, h: number, dx = 0) => { const a = [v(x - w, y, 0), v(x, y - w * 0.5, 0.12), v(x + w, y, 0), v(x, y - w * 0.5, -0.12)], t = v(x + dx, y + h, 0); for (let i = 0; i < 4; i++) tri(a[i], a[(i + 1) % 4], t); }; paku(0, ALAS + TINGGI * 1.05, 0.17, 0.62); for (const d of [-1, 1]) { paku(d * 0.26, ALAS + TINGGI * 0.985, 0.1, 0.34, d * 0.1); paku(d * (LEBAR * 0.5 + 0.12), ALAS + TINGGI * 0.72, 0.13, 0.62, d * 0.16); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); return g;
}
const ACAK = /* glsl */ `float h1(float x){ return fract(sin(x * 127.1) * 43758.5453); } vec2 h2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }`;
const kacaV = /* glsl */ `attribute vec4 aS; attribute vec2 aT; varying vec2 vP; varying vec3 vC, vD; varying vec4 vS; varying vec2 vT; varying float vY; uniform vec3 uD;
void main(){ mat4 I = inverse(instanceMatrix); vP = position.xy; vC = (I * vec4(cameraPosition, 1.0)).xyz; vD = (I * vec4(uD.x, uD.y * aT.y, uD.z, 1.0)).xyz; vS = aS; vT = aT; vec4 w = instanceMatrix * vec4(position, 1.0); vY = w.y * aT.y; gl_Position = projectionMatrix * viewMatrix * w; }`;
const kacaF = /* glsl */ `varying vec2 vP; varying vec3 vC, vD; varying vec4 vS; varying vec2 vT; varying float vY; uniform sampler2D uW, map; uniform vec4 uWk, uCell; uniform vec2 uWp, sheet; uniform vec4 uLk; uniform float uT, uAlir; ${ACAK} ${HP ? GLSL_PADAT : ""}
vec4 lawan(vec2 u){ vec2 p = floor((uCell.xy + u * uCell.zw) * sheet) + 0.5; return ${HP ? "warnaPadat(map, p, sheet)" : "texture2D(map, p / sheet)"}; }
float relung(vec2 p){ float w = 1.0 - smoothstep(0.62, 1.0, p.y) * (0.55 + 0.45 * smoothstep(0.8, 1.0, p.y)); return max(abs(p.x) - w, max(p.y - 1.0, -p.y)); }
void main(){ if (vY < 0.0) discard;
  vec2 q = (floor(vP * ${PP}.0) + 0.5) / ${PP}.0; if (vC.z < 0.0) { gl_FragColor = vec4(0.01, 0.014, 0.03, 1.0); return; }
  float retak = vS.x, garis = 0.0; vec2 pusat = vec2((h1(vT.x) - 0.5) * 0.7, 2.1 + (h1(vT.x + 3.0) - 0.5) * 1.2), geser = vec2(0.0);
  if (retak > 0.0) { // retakannya memusat di titik yang ditembus, tiap keping membiaskan isinya sedikit berbeda
    vec2 d = q - pusat; float r = length(d), a = atan(d.y, d.x); vec2 g = vec2(a * 2.2, log(r + 0.05) * 2.4) + vT.x * 7.0, c = floor(g); float d1 = 9.0, d2 = 9.0; vec2 id = c; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 z = c + vec2(float(x), float(y)); float e = length(z + 0.15 + 0.7 * h2(z) - g); if (e < d1) { d2 = d1; d1 = e; id = z; } else d2 = min(d2, e); }
    float ada = step(r, retak * 3.4); vec2 k = h2(id + 5.0); geser = (k - 0.5) * 0.5 * ada * min(1.0, retak); garis = ada * step(d2 - d1, 0.075); if (retak > 1.0 && k.x < (retak - 1.0) * 1.05) discard; }
  vec2 x = q + geser; vec3 o = mix(vec3(0.012, 0.03, 0.06), vec3(0.05, 0.13, 0.2), smoothstep(0.2, 3.6, q.y));
  for (int i = 1; i <= 3; i++) { float D = float(i) * 2.6; vec2 h = vC.xy + (x - vC.xy) * (vC.z + D) / vC.z; float e = relung(vec2(h.x / 1.02, (h.y - ${ALAS.toFixed(2)}) / ${TINGGI.toFixed(1)})); o += vec3(0.1, 0.32, 0.36) * step(abs(e), 0.028) * (1.0 - float(i) * 0.26); } // cermin di dalam cermin
  if (vD.z > 0.1) { vec2 h = vC.xy + (x - vC.xy) * (vC.z + vD.z) / vC.z, u = vec2(-(h.x - vD.x) / uLk.x + uLk.z, (h.y - vD.y) / uLk.y + uLk.w); if (u.x > 0.0 && u.x < 1.0 && u.y > 0.0 && u.y < 1.0) { vec4 m = lawan(u); if (m.a > 0.5) o = m.rgb * vec3(0.42, 0.62, 0.75) + vec3(0.0, 0.012, 0.03); } }
  if (vS.z > 0.0) { float D = 1.15; vec2 h = vC.xy + (x - vC.xy) * (vC.z + D) / vC.z, u = vec2(h.x * vS.w / uWk.x + uWk.z, (h.y - 0.25) / uWk.y + uWk.w), px = floor(u * uWp); if (u.x > 0.0 && u.x < 1.0 && u.y > 0.0 && u.y < 1.0) { vec4 m = texture2D(uW, (px + 0.5) / uWp); if (m.a > 0.5 && h1(dot(px, vec2(1.0, 57.0))) < vS.z * 1.4) o = m.rgb * 1.12 + 0.02; } }
  float E = relung(vec2(q.x / 1.025, (q.y - ${ALAS.toFixed(2)}) / ${TINGGI.toFixed(1)})); o += vec3(0.25, 0.8, 0.72) * smoothstep(-0.12, 0.0, E) * (0.35 + vS.y);
  float sapu = fract(q.x * 0.22 + q.y * 0.16 - uT * 0.22 + vT.x * 0.37); if (sapu < 0.03) o += 0.4; else if (sapu > 0.045 && sapu < 0.055) o += 0.22;
  o += vec3(0.75, 1.0, 0.95) * vS.y * vS.y * 0.7; if (garis > 0.5) o = vec3(1.3, 1.5, 1.45); gl_FragColor = vec4(o, 1.0);
}`;
const rangkaV = "attribute vec4 aS; attribute vec2 aT; varying float vY; varying vec3 vN, vW; varying float vL; void main(){ vN = mat3(instanceMatrix) * normal; vec4 w = instanceMatrix * vec4(position, 1.0); vW = w.xyz; vL = aS.y; vY = w.y * aT.y; gl_Position = projectionMatrix * viewMatrix * w; }";
const rangkaF = /* glsl */ `varying vec3 vN, vW; varying float vL, vY; void main(){ if (vY < 0.0) discard; vec3 q = (floor(vW * ${PP}.0) + 0.5) / ${PP}.0, N = normalize(vN), E = normalize(cameraPosition - q); if (dot(N, E) < 0.0) N = -N; float t = dot(N, normalize(vec3(-0.4, 0.8, 0.5))) * 1.5 + 1.0 + pow(1.0 - max(dot(N, E), 0.0), 3.0) * 1.5 + vL * 1.2 + (fract(sin(dot(floor(q * 9.0), vec3(12.9, 78.2, 37.7))) * 43758.5) - 0.5) * 0.7; int i = int(clamp(floor(t + 0.5), 0.0, 4.0)); vec3 c = i == 0 ? vec3(0.008, 0.012, 0.03) : i == 1 ? vec3(0.02, 0.035, 0.07) : i == 2 ? vec3(0.045, 0.08, 0.13) : i == 3 ? vec3(0.12, 0.24, 0.29) : vec3(0.42, 0.8, 0.76); gl_FragColor = vec4(c + vec3(0.1, 0.4, 0.36) * vL * 0.4, 1.0); }`;
const kubahF = /* glsl */ `varying vec3 vA; uniform float uT, uMerah; ${ACAK} void main(){ vec3 d = normalize(vA); float az = atan(d.z, d.x), el = asin(d.y); vec2 q = floor(vec2(az, el) * 150.0) / 150.0; vec3 o = mix(vec3(0.006, 0.011, 0.028), vec3(0.018, 0.045, 0.085), smoothstep(0.75, 0.0, abs(q.y))); o += vec3(0.05, 0.17, 0.2) * exp(-abs(q.y) * 15.0);
  // tirai kaca di kejauhan dan bintang yang pelan
  float k = floor(q.x * 9.0), s = h1(k + 3.0); o += vec3(0.02, 0.06, 0.08) * step(0.72, s) * smoothstep(0.9, 0.0, q.y) * (0.6 + 0.4 * sin(uT * 0.6 + k)); vec2 c = floor(vec2(az, el) * 22.0), f = fract(vec2(az, el) * 22.0) - 0.5; vec2 r = h2(c); if (r.x > 0.86 && abs(f.x - (r.y - 0.5) * 0.7) + abs(f.y) < 0.05 + 0.05 * r.y) o += vec3(0.4, 0.8, 0.85) * (0.4 + 0.6 * sin(uT * 1.4 + r.y * 40.0)); gl_FragColor = vec4(mix(o, vec3(o.g * 2.2 + 0.02, o.r * 0.4, o.r * 0.9), uMerah), 1.0); }`;
const lantaiF = /* glsl */ `varying vec3 vA; uniform float uT, uMerah; uniform vec4 uR[8]; void main(){ vec2 q = (floor(vA.xz * ${PP}.0) + 0.5) / ${PP}.0; float r = length(q), al = mix(0.62, 0.97, smoothstep(3.0, 15.0, r)); vec3 o = vec3(0.008, 0.016, 0.035) + vec3(0.02, 0.055, 0.075) * exp(-r * 0.22); float g = 0.0;
  for (int i = 0; i < 8; i++) { float u = uT - uR[i].z; if (u < 0.0 || u > 2.2) continue; float R = u * 3.4 * uR[i].w, d = length(q - uR[i].xy); g += smoothstep(0.09, 0.0, abs(d - R)) * (1.0 - u / 2.2) + 0.5 * smoothstep(0.06, 0.0, abs(d - R * 0.62)) * (1.0 - u / 2.2); }
  float garis = smoothstep(0.03, 0.0, abs(r - 3.6)) + smoothstep(0.02, 0.0, abs(r - 3.78)) * 0.6; o += mix(vec3(0.2, 0.62, 0.6), vec3(0.9, 0.12, 0.2), uMerah) * (g * 0.9 + garis * 0.2); al = min(1.0, al + g * 0.3); float jauh = smoothstep(11.0, 26.0, length(vA - cameraPosition)); o = mix(o, mix(vec3(0.045, 0.14, 0.17), vec3(0.2, 0.01, 0.03), uMerah), jauh * 0.55); gl_FragColor = vec4(o, al); }`;

/** DUNIA TINTA: arena dilepas, tinggal dua petarung di ruang hitam; layarnya hitam putih kecuali darah. */
export function duniaTinta(g: Game, lama: number) {
  const pindah = g.candi.filter((o) => o.parent === g.scene), warga = [g.raka, g.arga].map((o) => [o, o.visible] as const), latar = g.scene.background, gelap = g.arena.gloom; g.scene.remove(...pindah); for (const [o] of warga) o.visible = false; g.dunia = true; g.post.tinta = 1; g.scene.background = new THREE.Color(0); g.arena.gloom = 0;
  const l = lari(g, lama, () => {}, undefined, () => { g.scene.add(...pindah); for (const [o, x] of warga) o.visible = x; g.dunia = false; g.post.tinta = 0; g.scene.background = latar; g.arena.gloom = gelap; }); return () => g.fx.stop(l);
}
export interface Cermin { sudut: number; r: number; y: number; besar: number; /** condong ke bawah. */ rebah: number; naik: number; retak: number; nyala: number; isi: number; balik: number; tenggelam: number }
export class DuniaCermin {
  C: Cermin[] = []; merah = 0; private live: ReturnType<typeof lari>; private riakI = 0; private U; private M: THREE.InstancedMesh[] = []; private aS: THREE.InstancedBufferAttribute; private klon: THREE.Mesh[] = []; readonly N: number;
  constructor(private g: Game, a: Actor, d: Actor, lama: number) {
    const bawah = 12, atas = 9, N = (this.N = bawah + atas), grup = new THREE.Group(), pindah = g.candi.filter((o) => o.parent === g.scene), warga = [g.raka, g.arga].map((o) => [o, o.visible] as const);
    for (let i = 0; i < bawah; i++) this.C.push({ sudut: (i / bawah) * 6.2832 + 0.26, r: 5.3, y: 0, besar: 1, rebah: 0, naik: 0, retak: 0, nyala: 0, isi: 0, balik: i % 2 ? -1 : 1, tenggelam: 0 });
    for (let i = 0; i < atas; i++) this.C.push({ sudut: (i / atas) * 6.2832 + 0.6, r: 6.9 + (i % 3) * 0.5, y: 3.6 + (i % 2) * 1.5, besar: 0.72 + (i % 3) * 0.12, rebah: 0.32, naik: 0, retak: 0, nyala: 0, isi: 0, balik: i % 2 ? 1 : -1, tenggelam: 0 });
    g.scene.remove(...pindah); for (const [o] of warga) o.visible = false; g.dunia = true; medan.rata = true;
    const sL = d.lembar, m1 = a.lembar.meta, m2 = sL.meta, uk = 1.12, ub = d.mat.u; this.U = { uT: { value: 0 }, uMerah: { value: 0 }, uAlir: { value: 0 }, uD: { value: v(0, 0, 0) }, uW: { value: a.mat.map }, uWp: { value: new THREE.Vector2(m1.w, m1.h) }, uWk: { value: new THREE.Vector4((m1.w / m1.ppu) * uk, (m1.h / m1.ppu) * uk, m1.ox / m1.w, 1 - m1.oy / m1.h) }, map: { value: d.mat.map }, uCell: ub.uCell, sheet: { value: ub.uSheet.value }, uLk: { value: new THREE.Vector4(m2.w / m2.ppu, m2.h / m2.ppu, m2.ox / m2.w, 1 - m2.oy / m2.h) }, uR: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 1)) }, ...(HP ? uPadat(sL) : {}) };
    const luarV = "varying vec3 vA; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vA = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }", mk = (o: THREE.ShaderMaterialParameters) => new THREE.ShaderMaterial({ uniforms: this.U, ...o });
    const kubah = new THREE.Mesh(new THREE.SphereGeometry(60, 40, 24), mk({ side: THREE.BackSide, depthWrite: false, vertexShader: "varying vec3 vA; void main(){ vA = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); }", fragmentShader: kubahF })); kubah.renderOrder = -5; kubah.frustumCulled = false;
    const lantai = new THREE.Mesh(new THREE.CircleGeometry(58, 48).rotateX(-Math.PI / 2), mk({ transparent: true, depthWrite: true, vertexShader: luarV, fragmentShader: lantaiF })); lantai.renderOrder = -1; lantai.position.y = -0.004; grup.add(kubah, lantai);
    this.aS = new THREE.InstancedBufferAttribute(new Float32Array(N * 8), 4); const aT = new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: N * 2 }, (_, i) => [((i % N) * 0.618) % 1, i < N ? 1 : -1]).flat()), 2), gK = geoKaca(), gB = geoBingkai(); for (const q of [gK, gB]) { q.setAttribute("aS", this.aS); q.setAttribute("aT", aT); }
    this.M = [new THREE.InstancedMesh(gK, mk({ side: THREE.DoubleSide, vertexShader: kacaV, fragmentShader: kacaF }), N * 2), new THREE.InstancedMesh(gB, mk({ side: THREE.DoubleSide, vertexShader: rangkaV, fragmentShader: rangkaF }), N * 2)]; for (const q of this.M) { q.frustumCulled = false; grup.add(q); }
    // bayangan kedua petarung di lantai
    const balikY = new THREE.Matrix4().makeScale(1, -1, 1), bayang = [a, d].map((o) => { const u = o.mat.u, q = new THREE.Mesh(o.mesh.geometry, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: o.mat.map }, cell: u.uCell, sheet: { value: u.uSheet.value }, ...(HP ? uPadat(o.lembar) : {}) }, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: `varying vec2 u; uniform sampler2D map; uniform vec4 cell; uniform vec2 sheet;${HP ? GLSL_PADAT : ""} void main(){ vec2 p = floor((cell.xy + u * cell.zw) * sheet) + 0.5; vec4 q = ${HP ? "warnaPadat(map, p, sheet)" : "texture2D(map, p / sheet)"}; if (q.a < 0.5) discard; gl_FragColor = vec4(q.rgb * vec3(0.55, 0.75, 0.85), 1.0); }` })); q.matrixAutoUpdate = false; q.frustumCulled = false; grup.add(q); return [o, q] as const; });
    // kembaran yang menerjang keluar dari cermin
    const mKlon = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: this.U, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec2 u; uniform sampler2D uW; uniform vec2 uWp; void main(){ vec4 q = texture2D(uW, (floor(u * uWp) + 0.5) / uWp); if (q.a < 0.5) discard; float l = dot(q.rgb, vec3(0.3, 0.6, 0.1)); gl_FragColor = vec4(mix(q.rgb, vec3(0.7, 1.0, 0.95), 0.35) * (0.8 + l), 1.0); }" }); for (let i = 0; i < N; i++) { const q = new THREE.Mesh(a.mesh.geometry, mKlon); q.visible = false; q.frustumCulled = false; this.klon.push(q); grup.add(q); }
    const dulu = v(1e3, 0, 0), m4 = new THREE.Matrix4(), e = new THREE.Euler(), p = v(0, 0, 0), s = v(1, 1, 1), Q = new THREE.Quaternion();
    this.live = lari(g, lama, (_k, dt, t) => {
      const U = this.U; U.uT.value = g.time; U.uMerah.value = this.merah; U.uD.value.copy(d.pos); const cam = g.camera.position, ca = Math.atan2(cam.x, cam.z), cr = Math.hypot(cam.x, cam.z), S = this.aS.array as Float32Array, pindahBidikan = dulu.distanceTo(cam) > 1.6; dulu.copy(cam);
      this.C.forEach((c, i) => { const beda = Math.abs(Math.atan2(Math.sin(c.sudut - ca), Math.cos(c.sudut - ca))), depan = cr > c.r - 1.2 && beda < (c.y ? 0.95 : 0.72); c.tenggelam += ((depan ? 1 : 0) - c.tenggelam) * (pindahBidikan ? 1 : 1 - Math.exp(-dt * 6)); this.matriks(i, m4, p, Q, e, s, t); for (const q of this.M) { q.setMatrixAt(i, m4); q.setMatrixAt(i + N, m4.clone().premultiply(balikY)); } for (const j of [i, i + N]) { S[j * 4] = c.retak; S[j * 4 + 1] = c.nyala; S[j * 4 + 2] = c.isi; S[j * 4 + 3] = c.balik; } c.nyala *= Math.exp(-dt * 3.2); });
      for (const q of this.M) q.instanceMatrix.needsUpdate = true; this.aS.needsUpdate = true; for (const [o, q] of bayang) { q.visible = o.visible && !o.gaib && !o.luput; o.mesh.updateWorldMatrix(true, false); q.matrix.copy(o.mesh.matrixWorld).premultiply(balikY); q.matrixWorldNeedsUpdate = true; }
    }, grup, () => { g.scene.add(...pindah); for (const [o, x] of warga) o.visible = x; g.dunia = false; medan.rata = false; a.gaib = false; grup.traverse((o) => { const q = o as THREE.Mesh; if (!q.isMesh) return; if (q.geometry !== a.mesh.geometry && q.geometry !== d.mesh.geometry) q.geometry.dispose(); (q.material as THREE.Material).dispose(); }); for (const q of this.M) q.dispose(); });
  }
  private matriks(i: number, m: THREE.Matrix4, p: V3, q: THREE.Quaternion, e: THREE.Euler, s: V3, t: number) { const c = this.C[i], k = c.naik, apung = c.y ? 0.12 * Math.sin(t * 0.9 + i * 1.7) : 0, turun = c.y ? (1 - k) * 7 + c.tenggelam * 5 : -(1 - k) * 5.6 - c.tenggelam * 5.6; p.set(Math.sin(c.sudut) * c.r, c.y + apung + turun, Math.cos(c.sudut) * c.r); e.set(c.rebah, c.sudut + Math.PI + (1 - k) * 1.2 + (c.y ? 0.1 * Math.sin(t * 0.5 + i) : 0), 0, "YXZ"); q.setFromEuler(e); s.setScalar(c.besar); return m.compose(p, q, s); }
  /** tengah kaca ke-i di dunia; `maju` = jarak di depan kacanya. */
  titik(i: number, maju = 0.1, tinggi = 1.75) { const c = this.C[i], r = c.r - maju; return v(Math.sin(c.sudut) * r, c.y + tinggi * c.besar, Math.cos(c.sudut) * r); }
  /** lingkaran riak di lantai. */
  riak(p: V3, cepat = 1) { (this.U.uR.value as THREE.Vector4[])[this.riakI++ % 8].set(p.x, p.z, this.g.time, cepat); }
  /** kembaran ke-i ditaruh di `p` menghadap kamera; null = sembunyi. */
  kembar(i: number, p: V3 | null, besar = 1) { const q = this.klon[i]; q.visible = !!p && this.C[i].tenggelam < 0.4; if (!p) return; q.position.copy(p); const c = this.g.camera.position; q.rotation.set(0, Math.atan2(c.x - p.x, c.z - p.z), 0); q.scale.set(besar * this.C[i].balik, besar, 1); }
  /** cermin yang sedang berdiri dan tidak di muka kamera. */
  get tampak() { return this.C.map((_, i) => i).filter((i) => this.C[i].naik > 0.8 && this.C[i].tenggelam < 0.4); }
  tutup() { this.g.fx.stop(this.live); }
}
/** semua bahan kilat, darah, bidikan dekat, dan dunia cermin digambar sekali di balik layar muat, supaya puncak adegannya tidak tersendat. */
export function panaskanKilat(g: Game) {
  const a = g.lion, d = g.rhino, p = v(0, 1, 0), x = v(1, 0, 0), T = 5; panaskanCuplikan(g, a);
  const benda = () => { darah(g, p, x, { untai: 2, butir: 4 }); kilat(g, () => [[p, x]], { dur: T }); garisTebas(g, p, x, 2, T); sabitTebas(g, p, x, p, 1, T); garisLaju(g, p, x, 3, T); cuplikan(g, a, d, T, () => ({ yaw: 0, pitch: 0, tulang: 0, titik: [0, 1, 0], rapat: 1 })); };
  gambarDulu(g.renderer, g.scene, g.camera, g.post.composer.inputBuffer, () => { benda(); g.fx.update(0.016); return () => sapuEmbun(g); });
  // yang digambar di luar adegan utama: riak pembias, potret layar, dan kaca layar yang pecah
  pecahan(g, p, 2, {}); for (const w of ["kaca", "api"] as const) { g.vfx.star(p, 0.1, w, 0.05); g.vfx.blast(p, 0.1, w, 0.05); } g.vfx.ripple(p, 0.1, 0.01, 0.05); g.vfx.dome(p, 0.1, "kaca", 0.05); g.fx.update(0.016); g.post.potret(); g.post.render(0, 0.016, 9, 9, 1); g.post.hangatkan(); g.post.kaca.pasang(0.5, 0.5); g.post.kaca.retak = 0.5; g.post.render(0, 0.016, 9, 9, 1); g.post.kaca.hidup = false; for (let i = 0; i < 3; i++) g.fx.update(0.06); sapuEmbun(g);
  gambarDulu(g.renderer, g.scene, g.camera, g.post.composer.inputBuffer, () => { const W = new DuniaCermin(g, a, d, T); for (const c of W.C) c.naik = 1; g.fx.update(0.016); return () => { sapuEmbun(g); a.gaib = false; }; });
}

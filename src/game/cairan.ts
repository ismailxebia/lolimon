/** DARAH CAIR: butirnya disimulasikan satu per satu, lalu dibungkus jadi satu permukaan cairan 3D yang menyatu, meregang, putus, dan menggenang.
 *  Permukaannya dihitung ulang tiap frame dari medan butir (surface nets), jadi dua semburan yang bertemu benar-benar melebur. */
import * as THREE from "three";
import { lari } from "./embun";
import type { Game } from "./game";
import { Kapsul } from "./kilat";
import { HP } from "./mutu";
import { lantaiDi } from "./pecahan";

type V3 = THREE.Vector3;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), rnd = (a: number, b: number) => a + Math.random() * (b - a), batas = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const SEL = HP ? 0.13 : 0.088, MAKS = HP ? 190 : 420, NX = HP ? 62 : 104, NY = HP ? 40 : 58, NZ = HP ? 62 : 104, AMBANG = 0.5, HALUS = SEL * 0.62;
interface Butir { p: V3; v: V3; r: number; /** 1 = bulat, mendekati 0 = genangan pipih. */ pipih: number; lebar: number; umur: number; lama: number; lantai: number; kawan?: Butir; g: number }
interface Pancar { asal: V3; garis?: V3; arah: V3; goyang: number; fase: number; laju: number; r: number; sisa: number; jumlah: number; lagi: number; jeda: number; akhir?: Butir; lama: number; g: number }
const vert = "varying vec3 vN, vW; void main(){ vN = normal; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }";
const frag = /* glsl */ `varying vec3 vN, vW; uniform vec3 W[6]; void main(){
  vec3 N = normalize(vN), E = normalize(cameraPosition - vW), L = normalize(vec3(-0.45, 0.8, 0.4)); if (dot(N, E) < 0.0) N = -N; float ne = dot(N, E), kisi = mod(floor(gl_FragCoord.x * 0.5) + floor(gl_FragCoord.y * 0.5), 2.0) - 0.5;
  // tebal cairannya terasa dari sudut pandang: tengahnya merah tua dan dalam, dekat tepi yang tipis cahaya menembus dan menyala, garis luarnya hampir hitam
  float t = 1.0 + max(0.0, dot(N, L)) * 1.5 + max(0.0, dot(N, normalize(vec3(0.75, -0.35, 0.3)))) * 0.85 + smoothstep(0.85, 0.4, ne) * 0.7; t = mix(0.15, t, smoothstep(0.16, 0.36, ne)); t = clamp(floor(t * 3.0 + 0.5 + kisi * 0.7) / 3.0, 0.0, 3.6); int i = int(floor(t)); vec3 a = i == 0 ? W[0] : i == 1 ? W[1] : i == 2 ? W[2] : W[3], b = i == 0 ? W[1] : i == 1 ? W[2] : i == 2 ? W[3] : W[4], o = mix(a, b, fract(t));
  // pantulan basah: satu kilau tajam dari jendela, satu pita lembut dari langit-langit; di genangan yang rata kilaunya hanya di tepi cembungnya
  float datar = smoothstep(0.86, 0.98, N.y), k = pow(max(0.0, dot(N, normalize(L + E))), 70.0), r = dot(reflect(-E, N), normalize(vec3(0.5, 0.78, -0.3))); if (k * (1.0 - datar) > 0.42) o = W[5]; else if (r > 0.9 && datar < 0.5) o = mix(o, W[4], 0.55); if (datar > 0.5) o = mix(o, W[1], 0.35);
  gl_FragColor = vec4(o, 1.0); }`;
const WARNA = ["#1c0206", "#5a0612", "#9a0c1e", "#d8182c", "#ff5a4e", "#fff0ea"];
const kolam = new WeakMap<Game, Cairan>();
const UJUNG = [0, 1, 0, 2, 0, 4, 1, 3, 1, 5, 2, 3, 2, 6, 3, 7, 4, 5, 4, 6, 5, 7, 6, 7]; // rusuk satu sel

class Cairan {
  private B: Butir[] = []; private P: Pancar[] = []; private medan = new Float32Array(NX * NY * NZ); private nomor = new Int32Array(NX * NY * NZ); private maksV = HP ? 9000 : 26000;
  private pos = new Float32Array(this.maksV * 3); private nor = new Float32Array(this.maksV * 3); private idx = new Uint32Array(this.maksV * 6); private geo = new THREE.BufferGeometry(); private mat: THREE.ShaderMaterial; private K = new Kapsul(MAKS, "darah", 0.012); private grup = new THREE.Group(); hidup = true;
  constructor(private g: Game) {
    const at = (a: Float32Array) => new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute("position", at(this.pos)); this.geo.setAttribute("normal", at(this.nor)); this.geo.setIndex(new THREE.BufferAttribute(this.idx, 1).setUsage(THREE.DynamicDrawUsage)); this.geo.setDrawRange(0, 0);
    this.mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: vert, fragmentShader: frag, uniforms: { W: { value: WARNA.map((h) => { const c = new THREE.Color(h); return v(c.r, c.g, c.b); }) } } }); const m = new THREE.Mesh(this.geo, this.mat); m.frustumCulled = false; m.renderOrder = 7; this.grup.add(m, this.K.grup); let kosong = 0;
    const l = lari(g, 90, (_k, dt) => { this.langkah(dt); this.bungkus(); kosong = this.B.length || this.P.length ? 0 : kosong + dt; if (kosong > 0.3) g.fx.stop(l); }, this.grup, () => { this.hidup = false; kolam.delete(g); this.geo.dispose(); this.mat.dispose(); this.K.buang(); });
  }
  pancar(p: Pancar) { this.P.push(p); }
  private butir(p: V3, u: V3, r: number, lama: number, g: number, kawan?: Butir) { if (this.B.length >= MAKS) { const i = this.B.findIndex((b) => b.lantai > 0); if (i < 0) return; this.B.splice(i, 1); } const b: Butir = { p, v: u, r, pipih: 1, lebar: 1, umur: 0, lama, lantai: 0, kawan, g }; this.B.push(b); return b; }
  private langkah(dt: number) {
    if (dt <= 0) return; const n = Math.max(1, Math.ceil(dt * 90)), h = dt / n, t = v(0, 0, 0);
    for (let z = 0; z < n; z++) {
      for (const P of this.P) { P.lagi -= h; while (P.lagi <= 0 && P.sisa > 0) { // tekanannya turun: yang keluar belakangan lebih pelan dan lebih kecil
        const u = 1 - P.sisa / P.jumlah; P.sisa--; P.lagi += P.jeda; const f = P.fase + u * 5, arah = P.arah.clone().add(v(Math.sin(f) * P.goyang, Math.sin(f * 1.3 + 1) * P.goyang, Math.cos(f * 0.8) * P.goyang)).normalize(), asal = P.asal.clone(); if (P.garis) asal.add(P.garis);
        P.akhir = this.butir(asal.addScaledVector(arah, 0.1), arah.multiplyScalar(P.laju * (1 - 0.62 * u) * rnd(0.93, 1.07)), P.r * (u < 0.1 ? 1.35 : (0.95 - 0.5 * u) * (0.78 + 0.34 * Math.sin(f * 2.7))) * rnd(0.85, 1.15), P.lama, P.g, P.akhir?.lantai ? undefined : P.akhir); } }
      for (const b of this.B) { b.umur += h;
        if (b.lantai) { b.lantai += h; b.v.multiplyScalar(Math.exp(-7 * h)); b.p.addScaledVector(b.v, h); b.lebar += (1.85 - b.lebar) * (1 - Math.exp(-9 * h)); b.pipih += (0.3 - b.pipih) * (1 - Math.exp(-11 * h)); continue; }
        const q = b.kawan; if (q && !q.lantai) { t.subVectors(q.p, b.p); const l = t.length(), diam = (q.r + b.r) * 0.75; if (l > 0.75) b.kawan = undefined; else if (l > diam) { t.multiplyScalar(((l - diam) / l) * 20 * h); b.v.add(t); q.v.sub(t); } }
        b.v.y -= b.g * h; b.v.multiplyScalar(Math.exp(-(0.35 + 0.012 / b.r) * h)); b.p.addScaledVector(b.v, h); const L = lantaiDi(b.p.x, b.p.z);
        if (b.p.y < L + b.r * 0.4) { const jatuh = -b.v.y; b.p.y = L + 0.012; b.lantai = 1e-4; b.kawan = undefined; if (jatuh > 3.4 && b.r > 0.06 && Math.random() < 0.55) for (let i = 0; i < 2; i++) this.butir(b.p.clone().setY(L + 0.08), v(b.v.x * 0.3 + rnd(-1.6, 1.6), jatuh * rnd(0.22, 0.42), b.v.z * 0.3 + rnd(-1.6, 1.6)), b.r * rnd(0.28, 0.44), b.lama, b.g); b.v.set(b.v.x * 0.3, 0, b.v.z * 0.3); }
      }
    }
    this.P = this.P.filter((p) => p.sisa > 0); this.B = this.B.filter((b) => b.umur < b.lama);
  }
  /** jari-jari saat ini; menyusut pelan di akhir umurnya. */
  private jari(b: Butir) { return b.r * batas((b.lama - b.umur) / 0.5) ** 0.6 * batas(b.umur / 0.04 + 0.45); }
  private bungkus() {
    const { medan: M, B, K } = this, t = v(0, 0, 0); K.n = 0; const besar: Butir[] = []; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (const b of B) { const r = this.jari(b) * b.lebar; if (r < HALUS && !b.lantai) { t.copy(b.p).addScaledVector(b.v, -Math.min(0.05, 0.2 / (b.v.length() + 0.1))); K.isi(t, r * 0.35, b.p, r); continue; } if (r < SEL * 0.4) continue; besar.push(b); const R = r * 2; x0 = Math.min(x0, b.p.x - R); x1 = Math.max(x1, b.p.x + R); y0 = Math.min(y0, b.p.y - R); y1 = Math.max(y1, b.p.y + R); z0 = Math.min(z0, b.p.z - R); z1 = Math.max(z1, b.p.z + R); } K.kirim();
    if (!besar.length) { this.geo.setDrawRange(0, 0); return; }
    // kisinya mengikuti kerumunan butir, dikunci ke kelipatan sel supaya permukaannya tidak berkedip
    const kunci = (a: number, b: number, n: number) => { const l = (n - 3) * SEL; return Math.floor((b - a > l ? (a + b - l) / 2 : a) / SEL - 1) * SEL; }; x0 = kunci(x0, x1, NX); y0 = kunci(y0, y1, NY); z0 = kunci(z0, z1, NZ);
    const nx = Math.min(NX, Math.ceil((x1 - x0) / SEL) + 2), ny = Math.min(NY, Math.ceil((y1 - y0) / SEL) + 2), nz = Math.min(NZ, Math.ceil((z1 - z0) / SEL) + 2), sy = nx, sz = nx * ny; M.fill(0, 0, sz * nz);
    for (const b of besar) { const r = this.jari(b), R = Math.max(r * b.lebar * 2, SEL * 1.25), Ry = Math.max(r * b.pipih * 2, SEL * 0.95), a = (b.p.x - x0) / SEL, c = (b.p.y - y0) / SEL, e = (b.p.z - z0) / SEL, k = SEL / R, ky = SEL / Ry, i0 = Math.max(1, Math.ceil(a - 1 / k)), i1 = Math.min(nx - 2, a + 1 / k), j0 = Math.max(1, Math.ceil(c - 1 / ky)), j1 = Math.min(ny - 2, c + 1 / ky), l0 = Math.max(1, Math.ceil(e - 1 / k)), l1 = Math.min(nz - 2, e + 1 / k);
      for (let l = l0; l <= l1; l++) { const dz = ((l - e) * k) ** 2; for (let j = j0; j <= j1; j++) { const dy = dz + ((j - c) * ky) ** 2; if (dy >= 1) continue; const o = l * sz + j * sy; for (let i = i0; i <= i1; i++) { const q = 1 - dy - ((i - a) * k) ** 2; if (q > 0) M[o + i] += q * q; } } } }
    const N = this.nomor, p = this.pos, w = this.nor, I = this.idx; let nV = 0, nI = 0; const f = [0, 0, 0, 0, 0, 0, 0, 0];
    for (let l = 0; l < nz - 1; l++) for (let j = 0; j < ny - 1; j++) { let o = l * sz + j * sy; for (let i = 0; i < nx - 1; i++, o++) {
      f[0] = M[o]; f[1] = M[o + 1]; f[2] = M[o + sy]; f[3] = M[o + sy + 1]; f[4] = M[o + sz]; f[5] = M[o + sz + 1]; f[6] = M[o + sz + sy]; f[7] = M[o + sz + sy + 1]; let m = 0; for (let e = 0; e < 8; e++) if (f[e] > AMBANG) m |= 1 << e; if (m === 0 || m === 255 || nV >= this.maksV) { N[o] = -1; continue; }
      let ax = 0, ay = 0, az = 0, n = 0; for (let e = 0; e < 24; e += 2) { const a = UJUNG[e], b = UJUNG[e + 1]; if (((m >> a) & 1) === ((m >> b) & 1)) continue; const u = (AMBANG - f[a]) / (f[b] - f[a]); ax += (a & 1) + ((b & 1) - (a & 1)) * u; ay += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * u; az += (a >> 2) + ((b >> 2) - (a >> 2)) * u; n++; }
      const q = nV * 3; p[q] = x0 + (i + ax / n) * SEL; p[q + 1] = y0 + (j + ay / n) * SEL; p[q + 2] = z0 + (l + az / n) * SEL; const gx = f[0] + f[2] + f[4] + f[6] - f[1] - f[3] - f[5] - f[7], gy = f[0] + f[1] + f[4] + f[5] - f[2] - f[3] - f[6] - f[7], gz = f[0] + f[1] + f[2] + f[3] - f[4] - f[5] - f[6] - f[7], g = Math.hypot(gx, gy, gz) || 1; w[q] = gx / g; w[q + 1] = gy / g; w[q + 2] = gz / g; N[o] = nV++;
      // satu segi empat untuk tiap rusuk yang menembus permukaan di sudut pertama sel ini
      const s0 = m & 1; for (let e = 0; e < 3; e++) { if (((m >> (1 << e)) & 1) === s0) continue; const u = e === 0 ? sy : e === 1 ? sz : 1, t2 = e === 0 ? sz : e === 1 ? 1 : sy; if (e === 0 ? !j || !l : e === 1 ? !l || !i : !i || !j) continue; const a = N[o], b = N[o - u], c = N[o - u - t2], d = N[o - t2]; if (a < 0 || b < 0 || c < 0 || d < 0 || nI + 6 > I.length) continue; if (s0) { I[nI++] = a; I[nI++] = b; I[nI++] = c; I[nI++] = a; I[nI++] = c; I[nI++] = d; } else { I[nI++] = a; I[nI++] = c; I[nI++] = b; I[nI++] = a; I[nI++] = d; I[nI++] = c; } }
    } }
    const kirim = (at: THREE.BufferAttribute, n: number) => { at.clearUpdateRanges(); at.addUpdateRange(0, n); at.needsUpdate = true; }; kirim(this.geo.attributes.position as THREE.BufferAttribute, nV * 3); kirim(this.geo.attributes.normal as THREE.BufferAttribute, nV * 3); kirim(this.geo.index!, nI); this.geo.setDrawRange(0, nI);
  }
}
export interface AturDarah { untai?: number; butir?: number; laju?: [number, number]; sebar?: number; r?: [number, number]; /** umur tiap butir. */ dur?: number; gravitasi?: number; /** lamanya luka memancar. */ pancar?: number; /** titik asal sepanjang garis ini, bukan dari satu titik. */ garis?: V3 }
/** semburan darah dari `pos` ke `arah`; semua semburan di layar berbagi satu cairan. */
export function darah(g: Game, pos: V3, arah: V3, o: AturDarah = {}) {
  let C = kolam.get(g); if (!C?.hidup) kolam.set(g, (C = new Cairan(g))); const { untai = 8, butir = 8, laju = [3, 9], sebar = 0.4, r = [0.05, 0.11], dur = 2.6, gravitasi = 12, pancar = 0.2 } = o, d = arah.clone().normalize();
  for (let i = 0; i < untai; i++) { const s = d.clone().add(v(rnd(-1, 1), rnd(-0.7, 1), rnd(-1, 1)).multiplyScalar(sebar)).normalize(); C.pancar({ asal: pos.clone(), garis: o.garis?.clone().multiplyScalar(untai > 1 ? i / (untai - 1) - 0.5 : 0), arah: s, goyang: 0.12, fase: rnd(0, 6), laju: rnd(laju[0], laju[1]), r: rnd(r[0], r[1]), sisa: butir, jumlah: butir, lagi: rnd(0, pancar * 0.15), jeda: pancar / butir, lama: dur * rnd(0.8, 1.05), g: gravitasi }); }
  // percik halus yang mendahului untaiannya
  for (let i = 0; i < Math.round(untai * (HP ? 2 : 4)); i++) { const s = d.clone().add(v(rnd(-1, 1), rnd(-0.7, 1.1), rnd(-1, 1)).multiplyScalar(sebar * 1.7)).normalize(); C.pancar({ asal: pos.clone(), garis: o.garis?.clone().multiplyScalar(rnd(-0.5, 0.5)), arah: s, goyang: 0, fase: 0, laju: rnd(laju[0] * 0.8, laju[1] * 1.45), r: rnd(0.012, 0.04), sisa: 1, jumlah: 1, lagi: rnd(0, pancar * 0.6), jeda: 1, lama: dur * rnd(0.5, 0.9), g: gravitasi }); }
}

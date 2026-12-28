/** SITUS GUNUNG ARGA: candi runtuh yang sedang digali, lubang berlapis tanah, dan perkemahan arkeolog. Candinya disusun dari potongan lepas (keping.ts) supaya bisa kembali utuh saat waktu berputar mundur. */
import * as THREE from "three";
import { rng } from "../textures";
import { hemat } from "../mutu";
import { alam } from "./angin";
import { bahan, Bak } from "./bangun";
import { Batu, mtx, putaran, type BahanBatu } from "./candiBangun";
import { texKayu } from "./cat";
import { tinggi, type Halangan } from "./denah";
import * as S from "./denahSitus";
import { bidang, HIAS, tajuk } from "./hutanBangun";
import { catHutan } from "./hutanCat";
import { CahayaGali } from "./cahayaGali";
import { alatDunia } from "../tokoh/alatSitus";
import { Susunan, type Pose } from "./keping";
import type { Lod } from "./lod";
import { texDenah, texLapis, texTerpal } from "./situsCat";
import { bahanBatu, bongkah, kebun, RONA } from "./tanaman";

const V = THREE.Vector3, W = (x: number) => x + S.HX, SATU = new THREE.Quaternion();
type V3 = [number, number, number];
/** enam titik jatuh cahaya bulan. */
export const SOROT_SITUS = ([[-0.4, 0.9, 1.3], [-5.2, -1.2, 1.1], [4.8, -3.4, 1.1], [-7.6, 6.2, 1.3], [10.4, -3.4, 1.2], [1.2, 6.6, 1.15]] as const).map(([x, z, r]): [number, number, number] => [W(x), z, r]);
/** dua lampu kerja: kaki, tinggi kepala, dan titik yang disinarinya. */
export const LAMPU = [{ x: -3.7, z: 0.6, h: 1.85, ke: [-0.6, 1.9, -3.6] as V3 }, { x: 4.5, z: -0.6, h: 1.7, ke: [0.8, 1.6, -3.8] as V3 }];

/** kerucut cahaya lampu kerja: lembut, memudar ke ujung dan ke tepi. */
function kerucut(a: THREE.Vector3, b: THREE.Vector3, r: number) {
  const L = a.distanceTo(b), g = new THREE.CylinderGeometry(r, 0.12, L, 20, 1, true).translate(0, L / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), b.clone().sub(a).normalize())).translate(a.x, a.y, a.z);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 } },
    vertexShader: "varying float y, e; void main(){ y = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.0); e = abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }",
    fragmentShader: "varying float y, e; uniform float k; void main(){ gl_FragColor = vec4(vec3(1.0, 0.72, 0.36), k * 0.17 * pow(max(0.0, 1.0 - y), 1.4) * pow(max(0.0, e), 1.5)); }" });
  const q = new THREE.Mesh(g, m); q.renderOrder = 7; q.layers.set(1); return q;
}

export interface IsiSitus {
  grup: THREE.Group; susunan: Susunan; /** kaca lampu kerja kiri, kanan, dan lentera. */ kaca: THREE.MeshBasicMaterial[]; terpal: THREE.MeshStandardMaterial; sorot: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[];
  /** permukaan tanah di kotak galian, dan bagian tengahnya yang ikut hilang saat peripihnya terbuka. */ tanah: THREE.Group; sumbat: THREE.Mesh; cahaya: CahayaGali; sekop: THREE.Mesh; cangkir: THREE.Mesh; peti: THREE.Group; tutup: THREE.Group; ruang: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; api: THREE.Vector3; lentera: THREE.Vector3[];
}

/** daftar potong candi: digambar utuh, lalu yang di atas garis runtuh dijatuhkan ke tumpukan atau dijajarkan rapi oleh tim penggali. */
function candi(Z: Susunan, B: Batu, rintang: Halangan) {
  const rd = rng(1406), R = (a: number, b: number) => a + rd() * (b - a), { x: cx, z: cz } = S.CANDI, kotak = new THREE.Box3(), uk = new V();
  /** setinggi mana dindingnya masih berdiri di sudut ini: paling tinggi di kiri belakang, habis di kanan depan. */
  const sisa = (x: number, z: number) => 1.45 + 1.95 * Math.max(0, (-(x - cx) - (z - cz)) / 3.4) + 0.35 * Math.sin(x * 2.1 + z * 1.3);
  const tumpuk = [[3.9, -2.0, 1.25], [-4.0, -2.3, 1.05], [4.5, -5.6, 1.15], [-4.7, -5.8, 0.9], [3.5, -8.4, 0.9], [-5.3, 0.9, 0.55]] as const, jajar: V3[] = [];
  for (let i = 0; i < 9; i++) for (const k of [0, 1]) jajar.push([5.35 + k * 0.62 - (i % 2) * 0.03, 0, 2.7 - i * 0.62 - 1.1]);
  let nj = 0, nt = 0;
  const potong = (kunci: string, bk: Bak, paksa?: "utuh" | "jatuh") => {
    let g = bk.geos.pop()!; if (g.index) g = g.toNonIndexed(); g.computeBoundingBox(); kotak.copy(g.boundingBox!); const c = kotak.getCenter(new V()), u = kotak.getSize(uk).clone(), x = c.x - S.HX, jeda = Math.min(1, 0.12 + Math.max(0, c.y) * 0.1 + rd() * 0.14);
    if (paksa === "utuh" || (paksa !== "jatuh" && c.y < sisa(x, c.z))) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(R(-0.02, 0.02), R(-0.03, 0.03), R(-0.02, 0.02))); Z.taruh(kunci, g, { kini: c.clone().add(new V(R(-0.03, 0.03), R(-0.02, 0.01), R(-0.03, 0.03))), dulu: c, q, jeda, sKini: 1, sDulu: 1 }); return; }
    const besar = Math.max(u.x, u.y, u.z);
    if (kunci === "andesit" && nj < jajar.length && rd() < 0.34) { const [a, , b] = jajar[nj++]; Z.taruh(kunci, g, { kini: new V(W(a), u.y / 2, b), dulu: c, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (u.z > u.x ? Math.PI / 2 : 0) + R(-0.06, 0.06), 0)), jeda, sKini: Math.min(1, 0.56 / besar), sDulu: 1 }); return; }
    const t = tumpuk[(nt * 7 + (nt >> 2)) % tumpuk.length], r = t[2] * Math.pow(rd(), 0.6), a = rd() * 6.283, lapis = r < t[2] * 0.62 && rd() < 0.62 ? (r < t[2] * 0.36 && rd() < 0.5 ? 2 : 1) : 0; nt++;
    Z.taruh(kunci, g, { kini: new V(W(t[0] + Math.cos(a) * r), 0.06 + Math.min(u.x, u.y, u.z) * 0.42 + lapis * 0.27, t[1] + Math.sin(a) * r), dulu: c, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(R(-0.45, 0.45), rd() * 6.283, R(-0.45, 0.45) + (u.y > u.x * 1.3 ? Math.PI / 2 : 0))), jeda, sKini: 1, sDulu: 1 });
  };
  /** satu lapis keliling: balok berselang di empat sisi. `pintu` = lebar bukaan di muka depan. */
  const lapis = (y: number, h: number, a: number, tebal: number, n: number, halus: boolean, geser = false, pintu = 0) => {
    const bk = halus ? B.halus : B.andesit, k = halus ? "halus" : "andesit", t = halus ? 1.1 : 1;
    for (const s of [0, 1, 2, 3]) { // depan, belakang, kanan, kiri; sudutnya milik depan-belakang atau kanan-kiri bergantian
      const melintang = s < 2, penuh = melintang !== geser, L = penuh ? a * 2 : (a - tebal) * 2, w = L / n, sisi = s % 2 ? -1 : 1;
      for (let i = 0; i < n; i++) {
        let p0 = -L / 2 + i * w, p1 = p0 + w; if (s === 0 && pintu) { if (p0 > -pintu && p1 < pintu) continue; if (p0 < pintu && p1 > pintu) p0 = pintu; if (p0 < -pintu && p1 > -pintu) p1 = -pintu; if (p1 - p0 < 0.05) continue; }
        const p = (p0 + p1) / 2, e = sisi * (a - tebal / 2), l = p1 - p0 - 0.012; bk.balok(melintang ? [W(cx + p), y + h / 2, cz + e] : [W(cx + e), y + h / 2, cz + p], melintang ? [l, h - 0.012, tebal] : [tebal, h - 0.012, l], t * R(0.9, 1.08)); potong(k, bk);
      }
    }
  };
  const lantai = (y: number, h: number, a: number, n: number, paksa?: "utuh") => { const w = (a * 2) / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { B.andesit.balok([W(cx - a + (i + 0.5) * w), y + h / 2, cz - a + (j + 0.5) * w], [w - 0.012, h, w - 0.012], R(0.92, 1.06)); potong("andesit", B.andesit, paksa); } };

  /* ---- batur dan tangga ---- */
  lapis(0, 0.24, 2.78, 0.6, 5, true); lapis(0.24, 0.4, 2.56, 0.55, 5, false); lapis(0.64, 0.14, 2.64, 0.55, 5, true); lapis(0.78, 0.22, 2.8, 0.75, 5, true); lantai(0.8, 0.17, 2.1, 3, "utuh");
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const h = 0.25 * (4 - i); B.halus.balok([W(cx + s * 0.36), h / 2, cz + 2.78 + 0.15 + i * 0.3], [0.71, h, 0.3], 1.1 - i * 0.03); potong("halus", B.halus, i === 0 && s > 0 ? "jatuh" : "utuh"); }
  for (const s of [-1, 1]) { B.halus.balok([W(cx + s * 0.88), 0.42, cz + 3.18], [0.3, 0.84, 0.86], 1.06); potong("halus", B.halus, "utuh"); B.halus.balok([W(cx + s * 0.88), 0.2, cz + 3.84], [0.36, 0.4, 0.46], 1.12); potong("halus", B.halus, "utuh"); }
  /* ---- tubuh ---- */
  const y0 = 1.0; lapis(y0, 0.2, 1.95, 0.6, 4, true, false, 0.55); lapis(y0 + 0.2, 0.12, 1.86, 0.55, 4, true, true, 0.55);
  for (let i = 0; i < 8; i++) lapis(y0 + 0.32 + i * 0.29, 0.29, 1.74, 0.52, i % 2 ? 5 : 4, false, i % 2 > 0, i < 6 ? 0.55 : 0);
  lapis(y0 + 2.64, 0.16, 1.9, 0.6, 4, true); lapis(y0 + 2.8, 0.2, 2.06, 0.7, 5, true, true); lapis(y0 + 3.0, 0.14, 2.2, 0.8, 5, true);
  // penampil pintu: dua tiang, ambang, dan kepala Kala di atasnya
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { B.halus.balok([W(cx + s * 0.72), y0 + 0.32 + i * 0.6 + 0.3, cz + 1.9], [0.32, 0.59, 0.42], 1.12); potong("halus", B.halus, i < (s < 0 ? 2 : 1) ? "utuh" : "jatuh"); }
  B.halus.balok([W(cx), y0 + 2.26, cz + 1.94], [2.0, 0.26, 0.52], 1.12); potong("halus", B.halus, "jatuh"); B.halus.balok([W(cx), y0 + 2.5, cz + 1.9], [1.5, 0.24, 0.42], 1.08); potong("halus", B.halus, "jatuh"); B.kala([W(cx), y0 + 2.62, cz + 2.0], 1.5, 0, 1.12); potong("relief", B.relief, "jatuh");
  // panel sulur di kiri-kanan pintu dan di sisi samping
  for (const s of [-1, 1]) { B.panel([W(cx + s * 1.3), y0 + 1.48, cz + 1.765], 0.62, 2.2, 0, 1.1); potong("sulur", B.sulur, "jatuh"); for (const z of [-0.95, 0.95]) { B.panel([W(cx + s * 1.765), y0 + 1.48, cz + z], 0.62, 2.2, s > 0 ? 1 : 3, 1.08); potong("sulur", B.sulur, "jatuh"); } B.medali([W(cx + s * 1.8), y0 + 1.5, cz], 1.0, s > 0 ? 1 : 3); potong("relief", B.relief, "jatuh"); }
  /* ---- atap bertingkat ---- */
  const ratna = putaran([[0, 0], [0.2, 0], [0.2, 0.08], [0.13, 0.12], [0.2, 0.24], [0.17, 0.4], [0.06, 0.56], [0.03, 0.74], [0, 0.78]], 8); let y = y0 + 3.14;
  for (const [a, b, n] of [[1.62, 0.34, 4], [1.18, 0.3, 3], [0.78, 0.27, 2]] as const) {
    lapis(y, b, a, 0.5, n, false, false); lapis(y + b, b * 0.9, a * 0.96, 0.5, n, false, true); lapis(y + b * 1.9, 0.14, a * 1.08, 0.55, n, true); if (a < 1.6) lantai(y - 0.02, 0.12, a + 0.3, 2);
    for (const s of [0, 1, 2, 3]) { const t = (s * Math.PI) / 2; B.halus.bentuk(new THREE.CylinderGeometry(0.02, a * 0.3, a * 0.55, 4, 1).rotateY(Math.PI / 4), mtx([W(cx + Math.sin(t) * a * 1.02), y + b * 1.9 + 0.14 + a * 0.2, cz + Math.cos(t) * a * 1.02], [0, t, 0], [1, 1, 0.4]), 1.08, [1, 1]); potong("halus", B.halus, "jatuh"); }
    for (const u of [-1, 1]) for (const v of [-1, 1]) { B.halus.bentuk(ratna, mtx([W(cx + u * a * 0.94), y + b * 1.9 + 0.14, cz + v * a * 0.94], [0, 0, 0], 0.55 + a * 0.32), 1.12, [1, 1]); potong("halus", B.halus, "jatuh"); }
    y += b * 1.9 + 0.14;
  }
  lantai(y - 0.02, 0.14, 0.78, 2); B.halus.bentuk(ratna, mtx([W(cx), y + 0.1, cz], [0, 0, 0], [2.3, 1.9, 2.3]), 1.16, [2, 1]); potong("halus", B.halus, "jatuh");

  rintang.tambahKotak(W(cx), cz, 5.7, 5.7); rintang.tambahKotak(W(cx), cz + 3.35, 2.2, 1.4); for (const [a, b, r] of tumpuk) rintang.tambahBulat(W(a), b, r * 0.92); rintang.tambahKotak(W(5.65), -0.9, 1.35, 5.4);
  return jajar.slice(0, nj);
}

/** perabot situs. Semuanya hilang ke udara saat waktu berputar mundur: belum ada di masa itu. */
function perabot(Z: Susunan, rintang: Halangan, jajar: V3[]) {
  const rd = rng(77), kayu = Bak.dari(texKayu()), polos = new Bak(64, 64), kain = new Bak(64, 64), kertas = new Bak(32, 24), kaca = [0, 1, 2].map(() => new Bak(1, 1)), semua: [string, Bak][] = [["kayu", kayu], ["polos", polos], ["kain", kain], ["kertas", kertas], ...kaca.map((b, i): [string, Bak] => [`kaca${i}`, b])], lentera: THREE.Vector3[] = [];
  /** satu benda utuh: semua potongnya terbang dan lenyap bersama. */
  const benda = (x: number, z: number, isi: (y: number) => void) => {
    const y = tinggi(W(x), z), jeda = rd() * 0.2; isi(y); const kini = new V(W(x), y + 0.3, z), dulu = kini.clone().add(new V((rd() - 0.5) * 2, 3.4 + rd() * 1.6, (rd() - 0.5) * 2)), geser = dulu.clone().sub(kini), pose: Pose = { kini, dulu, q: SATU, jeda, sKini: 1, sDulu: 0 };
    for (const [k, b] of semua) for (const g of b.geos.splice(0)) Z.taruh(k, g.translate(geser.x, geser.y, geser.z), pose);
  };
  /** bentuk satu warna; muka atasnya lebih terang. */
  const cat = (g0: THREE.BufferGeometry, hex: string, m: THREE.Matrix4, bk = polos) => { const g = (g0.index ? g0.toNonIndexed() : g0.clone()).applyMatrix4(m), n = g.attributes.normal, c = new THREE.Color(hex), w = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) { const k = 0.8 + 0.24 * Math.max(0, n.getY(i)) + 0.06 * n.getX(i); w.set([c.r * k, c.g * k, c.b * k], i * 3); } g.setAttribute("color", new THREE.BufferAttribute(w, 3)); bk.geos.push(g); };
  const tiang = (a: V3, b: V3, r: number, hex: string) => { const p = new V(...a), d = new V(...b).sub(p), L = d.length(); cat(new THREE.CylinderGeometry(r, r, L, 6), hex, new THREE.Matrix4().compose(p.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.normalize()), new V(1, 1, 1))); };
  const kotak = (x: number, y: number, z: number, w: number, h: number, d: number, hex: string, r: V3 = [0, 0, 0]) => cat(new THREE.BoxGeometry(w, h, d), hex, mtx([W(x), y, z], r));
  const lampion = (x: number, y: number, z: number) => { cat(new THREE.CylinderGeometry(0.1, 0.11, 0.05, 8), "#4a3a34", mtx([W(x), y - 0.12, z])); cat(new THREE.CylinderGeometry(0.05, 0.12, 0.08, 8), "#4a3a34", mtx([W(x), y + 0.13, z])); cat(new THREE.CylinderGeometry(0.075, 0.085, 0.18, 8), "#ffffff", mtx([W(x), y, z]), kaca[2]); cat(new THREE.TorusGeometry(0.09, 0.012, 4, 10), "#4a3a34", mtx([W(x), y + 0.2, z])); lentera.push(new V(W(x), y, z)); };

  /* ---- tenda: atap terpal melengkung, muka terbuka ke api unggun ---- */
  benda(S.TENDA.x, S.TENDA.z, (y) => {
    const ry = -0.62, M = mtx([W(S.TENDA.x), y, S.TENDA.z], [0, ry, 0]), L = 3.1, w = 1.4, h = 1.85, n = 6, p: number[] = [], uv: number[] = [], c: number[] = [];
    const titik = (s: number, i: number, j: number) => { const a = i / n, b = j / n; return [s * w * a, h * (1 - a) - 0.13 * Math.sin(a * Math.PI) - 0.07 * Math.sin(b * Math.PI) * (1 - a) + 0.02, -L / 2 + L * b]; };
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]; if (s > 0) q.reverse(); for (const [a, b] of q) { p.push(...titik(s, a, b)); uv.push((b / n) * 1.55, (a / n) * 1.2); const k = 1.05 - (a / n) * 0.2; c.push(k, k, k); } }
    // dinding belakang dan dua daun pintu yang tersingkap
    const segi = (t: V3[], k: number) => { for (const q of t) { p.push(...q); uv.push(q[0] * 0.5, q[1] * 0.5); c.push(k, k, k); } }; segi([[-w, 0, -L / 2], [w, 0, -L / 2], [0, h, -L / 2]], 0.8); segi([[-w, 0, L / 2], [-w * 0.42, 0, L / 2 + 0.34], [0, h, L / 2]], 0.92); segi([[w * 0.5, 0, L / 2 + 0.3], [w, 0, L / 2], [0, h, L / 2]], 0.92);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); kain.geos.push(g.applyMatrix4(M));
    const T = (a: V3): V3 => new V(...a).applyMatrix4(M).toArray() as V3; tiang(T([0, 0, L / 2 + 0.02]), T([0, h + 0.16, L / 2 + 0.02]), 0.035, "#8a6440"); tiang(T([0, 0, -L / 2]), T([0, h + 0.1, -L / 2]), 0.035, "#8a6440"); tiang(T([0, h, -L / 2]), T([0, h, L / 2]), 0.025, "#8a6440");
    for (const s of [-1, 1]) for (const z of [-1, 1]) { tiang(T([s * w, 0.02, (z * L) / 2]), T([s * (w + 0.55), 0, z * (L / 2 + 0.3)]), 0.012, "#d8c79c"); tiang(T([s * (w + 0.55), -0.1, z * (L / 2 + 0.3)]), T([s * (w + 0.62), 0.16, z * (L / 2 + 0.32)]), 0.028, "#6a4a30"); }
    const [ax, ay, az] = T([0.1, 0.12, 0.2]); cat(new THREE.BoxGeometry(0.8, 0.2, 1.9), "#7a4a3a", mtx([ax, ay, az], [0, ry, 0])); cat(new THREE.BoxGeometry(0.6, 0.14, 0.4), "#e8dcc0", mtx([...T([0.1, 0.26, -0.5])] as V3, [0, ry, 0])); const [lx, ly, lz] = T([0, h - 0.42, L / 2 - 0.35]); lampion(lx - S.HX, ly, lz);
  });
  for (let i = -2; i <= 2; i++) rintang.tambahBulat(W(S.TENDA.x) - Math.sin(0.62) * i * 0.6, S.TENDA.z + Math.cos(0.62) * i * 0.6, 1.25);
  /* ---- api unggun dan batang kayu duduk ---- */
  benda(S.UNGGUN.x, S.UNGGUN.z, (y) => { const { x, z } = S.UNGGUN; for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; cat(new THREE.IcosahedronGeometry(0.15 + (i % 3) * 0.02, 0), ["#7d7a78", "#918c84", "#6b6868"][i % 3], mtx([W(x + Math.cos(a) * 0.5), y + 0.06, z + Math.sin(a) * 0.5], [i, i * 2, 0])); } for (let i = 0; i < 4; i++) { const a = i * 0.8 + 0.3; tiang([W(x - Math.cos(a) * 0.34), y + 0.06, z - Math.sin(a) * 0.34], [W(x + Math.cos(a) * 0.2), y + 0.26, z + Math.sin(a) * 0.2], 0.055, i % 2 ? "#3a2620" : "#54362a"); } });
  rintang.tambahBulat(W(S.UNGGUN.x), S.UNGGUN.z, 0.5);
  for (const [x, z, a, L] of [[S.DUDUK.x, S.DUDUK.z, S.DUDUK.a, S.DUDUK.L], [7.9, 7.95, 0.2, 1.7], [9.6, 6.5, 1.5, 1.4]] as const) { benda(x, z, (y) => { cat(new THREE.CylinderGeometry(0.21, 0.23, L, 9), "#c2834c", mtx([W(x), y + 0.19, z], [0, a, Math.PI / 2])); for (const s of [-1, 1]) cat(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 9), "#d0a468", mtx([W(x + Math.cos(a) * s * (L / 2 + 0.005)), y + 0.19, z - Math.sin(a) * s * (L / 2 + 0.005)], [0, a, Math.PI / 2])); }); for (const s of [-0.35, 0, 0.35]) rintang.tambahBulat(W(x + Math.cos(a) * s * L), z - Math.sin(a) * s * L, 0.26); }
  /* ---- ceret di atas api, lampu untai, kayu bakar, ransel, dan sepatu di depan tenda ---- */
  { const { x, z } = S.UNGGUN; benda(x, z, (y) => { for (let i = 0; i < 3; i++) { const q = i * 2.094 + 0.35; tiang([W(x + Math.cos(q) * 0.66), y, z + Math.sin(q) * 0.66], [W(x - Math.cos(q) * 0.05), y + 1.52, z - Math.sin(q) * 0.05], 0.026, "#4c3428"); } tiang([W(x), y + 1.46, z], [W(x), y + 1.14, z], 0.011, "#4a4650"); cat(new THREE.TorusGeometry(0.12, 0.013, 5, 12, Math.PI), "#4a4650", mtx([W(x), y + 1.02, z], [0, 0.6, 0])); cat(new THREE.SphereGeometry(0.165, 12, 8), "#3a4048", mtx([W(x), y + 0.94, z], [0, 0, 0], [1, 0.82, 1])); cat(new THREE.CylinderGeometry(0.08, 0.1, 0.05, 10), "#2c3038", mtx([W(x), y + 1.07, z])); cat(new THREE.SphereGeometry(0.026, 6, 5), "#d0a468", mtx([W(x), y + 1.11, z])); tiang([W(x - 0.13), y + 0.93, z + 0.03], [W(x - 0.26), y + 1.06, z + 0.06], 0.026, "#3a4048"); }); }
  { const T1 = [9.09, 2.98, 3.88], T2 = [5.35, 3.3, 5.0], T3 = [4.2, 2.62, 4.9], T4 = [4.05, 3.05, 7.05]; for (const [x, , z, h] of [[5.35, 0, 5.0, 2.34], [4.05, 0, 7.05, 2.1]]) { benda(x, z, (y) => tiang([W(x), y, z], [W(x), y + h, z], 0.036, "#8a6440")); rintang.tambahBulat(W(x), z, 0.1); }
    for (const [a, b, turun] of [[T1, T2, 0.5], [T2, T3, 0.14], [T2, T4, 0.3]] as [number[], number[], number][]) benda((a[0] + b[0]) / 2, Math.max(4.9, (a[2] + b[2]) / 2), () => { const n = Math.round(Math.hypot(a[0] - b[0], a[2] - b[2]) / 0.36), t = (k: number): V3 => [W(a[0] + (b[0] - a[0]) * k), a[1] + (b[1] - a[1]) * k - 4 * turun * k * (1 - k), a[2] + (b[2] - a[2]) * k]; for (let i = 0; i < n; i++) { tiang(t(i / n), t((i + 1) / n), 0.008, "#3a3238"); if (!i) continue; const [x, y, z] = t(i / n); cat(new THREE.CylinderGeometry(0.018, 0.022, 0.05, 6), "#3a3238", mtx([x, y - 0.03, z])); cat(new THREE.SphereGeometry(0.044, 7, 6), "#ffffff", mtx([x, y - 0.09, z], [0, 0, 0], [1, 1.2, 1]), kaca[2]); } }); }
  benda(9.45, 7.75, (y) => { let n = 0; for (const [b, k] of [[0, 4], [1, 3], [2, 2]]) for (let i = 0; i < k; i++) { const c = (i - (k - 1) / 2) * 0.17, m = [9.45 + c * 0.86, y + 0.085 + b * 0.148, 7.75 + c * 0.5] as V3; cat(new THREE.CylinderGeometry(0.082, 0.086, 0.62, 8), n % 2 ? "#a87a52" : "#b98a5e", mtx([W(m[0]), m[1], m[2]], [Math.PI / 2, 0, 0.526])); for (const s of [-1, 1]) cat(new THREE.CylinderGeometry(0.068, 0.068, 0.012, 8), n++ % 3 ? "#dcb478" : "#c99a60", mtx([W(m[0] - Math.sin(0.526) * s * 0.312), m[1], m[2] + Math.cos(0.526) * s * 0.312], [Math.PI / 2, 0, 0.526])); } }); rintang.tambahBulat(W(9.45), 7.75, 0.4);
  benda(6.2, 4.42, (y) => { const x = 6.2, z = 4.42, q = 0.95; kotak(x, y + 0.27, z, 0.42, 0.52, 0.26, "#4f8f96", [-0.14, q, 0]); kotak(x + Math.sin(q) * 0.15, y + 0.2, z + Math.cos(q) * 0.15, 0.3, 0.24, 0.1, "#69aaa8", [-0.14, q, 0]); kotak(x - 0.02, y + 0.55, z - 0.02, 0.44, 0.09, 0.3, "#3b6f7a", [-0.14, q, 0]); cat(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 9), "#d8a24a", mtx([W(x - 0.03), y + 0.67, z - 0.03], [0, q, Math.PI / 2])); for (const s of [-0.13, 0.13]) cat(new THREE.CylinderGeometry(0.094, 0.094, 0.035, 9), "#e8d6a6", mtx([W(x - 0.03 + Math.cos(q) * s), y + 0.67, z - 0.03 - Math.sin(q) * s], [0, q, Math.PI / 2])); }); rintang.tambahBulat(W(6.2), 4.42, 0.28);
  benda(8.55, 4.35, (y) => { for (const [dx, dz, a] of [[0, 0, -0.5], [0.24, 0.05, -0.75]]) { kotak(8.55 + dx, y + 0.05, 4.35 + dz, 0.1, 0.1, 0.25, "#6a4632", [0, a, 0]); kotak(8.55 + dx - Math.sin(a) * 0.07, y + 0.15, 4.35 + dz - Math.cos(a) * 0.07, 0.11, 0.16, 0.12, "#7d543a", [0, a, 0]); } });
  /* ---- meja kerja: peta, lentera, buku, cangkir ---- */
  benda(S.MEJA.x, S.MEJA.z, (y) => {
    const { x, z } = S.MEJA; kayu.balok([W(x), y + 0.72, z], [1.7, 0.07, 0.86], 1.1, [0, 0, 0], 0, 1, true); for (const a of [-1, 1]) { tiang([W(x + a * 0.72), y, z - 0.34], [W(x + a * 0.72), y + 0.7, z + 0.34], 0.03, "#6a4a30"); tiang([W(x + a * 0.72), y, z + 0.34], [W(x + a * 0.72), y + 0.7, z - 0.34], 0.03, "#6a4a30"); }
    { const g = new THREE.PlaneGeometry(0.84, 0.62); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(12).fill(1), 3)); kertas.geos.push(g.toNonIndexed().applyMatrix4(mtx([W(x + 0.12), y + 0.763, z + 0.04], [-Math.PI / 2, 0, 0.12]))); }
    lampion(x - 0.6, y + 0.9, z - 0.18); kotak(x + 0.68, y + 0.8, z - 0.2, 0.24, 0.07, 0.32, "#a83a2c", [0, 0.3, 0]); kotak(x + 0.67, y + 0.86, z - 0.2, 0.22, 0.05, 0.3, "#3f6f78", [0, 0.1, 0]); cat(new THREE.CylinderGeometry(0.05, 0.045, 0.1, 8), "#e8e0cc", mtx([W(x - 0.32), y + 0.8, z + 0.26])); kotak(x + 0.3, y + 0.78, z + 0.3, 0.2, 0.02, 0.05, "#c8c8c0", [0, 0.5, 0]);
  });
  rintang.tambahKotak(W(S.MEJA.x), S.MEJA.z, 1.6, 0.8); benda(S.MEJA.x - 0.1, S.MEJA.z + 0.86, (y) => { kotak(S.MEJA.x - 0.1, y + 0.4, S.MEJA.z + 0.86, 0.46, 0.05, 0.42, "#8a5a3a"); for (const a of [-1, 1]) for (const b of [-1, 1]) kotak(S.MEJA.x - 0.1 + a * 0.18, y + 0.2, S.MEJA.z + 0.86 + b * 0.16, 0.05, 0.4, 0.05, "#5c3c28"); }); rintang.tambahBulat(W(S.MEJA.x - 0.1), S.MEJA.z + 0.86, 0.26);
  /* ---- peti temuan, ember, sekop, gerobak dorong ---- */
  for (const [x, z, s, a, t] of [[11.6, 5.2, 0.62, 0.2, 0], [10.95, 5.6, 0.5, -0.3, 0], [11.55, 5.2, 0.46, 0.5, 0.62]] as const) { benda(x, z, (y0) => { const y = y0 + t; kayu.balok([W(x), y + s / 2, z], [s, s, s], 1.9, [0, a, 0], x, 1, s > 0.48); for (const k of [-1, 1]) kayu.balok([W(x), y + s / 2 + (k * (s - 0.08)) / 2, z], [s + 0.04, 0.08, s + 0.04], 1.5, [0, a, 0], 1, 1, true); }); if (!t) rintang.tambahBulat(W(x), z, s * 0.62); }
  for (const [x, z, w] of [[1.35, 0.15, "#7f9a9c"], [-2.6, -0.45, "#a8543a"], [4.6, 3.0, "#7f9a9c"]] as const) { benda(x, z, (y) => { cat(new THREE.CylinderGeometry(0.17, 0.125, 0.28, 10, 1, true), w, mtx([W(x), y + 0.14, z])); cat(new THREE.CylinderGeometry(0.155, 0.155, 0.02, 10), "#6b4a34", mtx([W(x), y + 0.23, z])); cat(new THREE.TorusGeometry(0.165, 0.01, 4, 12, Math.PI), "#d0ccc0", mtx([W(x), y + 0.27, z], [0.5, 0.4, 0])); }); rintang.tambahBulat(W(x), z, 0.18); }
  const gunduk = (x: number, z: number, r: number, s: number) => benda(x, z, (y) => { const n = 15, m = 7, g = new THREE.CircleGeometry(r * 1.25, n, 0, Math.PI * 2), P: number[] = [], C: number[] = [], id: number[] = []; g.dispose(); // satu gundukan bergelombang, lalu gumpal-gumpal kecil di atas dan kakinya
    const tinggiDi = (a: number, k: number) => r * 0.62 * Math.pow(Math.max(0, 1 - k), 0.85) * (0.86 + 0.16 * Math.sin(a * 2 + s) + 0.1 * Math.sin(a * 5 + k * 9 + s)) + 0.02 * Math.sin(a * 11 + k * 21); for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const a = ((i + (j % 2) * 0.5) / n) * 6.283, k = j / m, q = r * 1.28 * k * (1 + 0.12 * Math.sin(a * 3 + s)); P.push(W(x) + Math.cos(a) * q, y - 0.02 + tinggiDi(a, k), z + Math.sin(a) * q); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n), c = a + n, d = b + n; if (j % 2) id.push(a, b, d, a, d, c); else id.push(a, b, c, b, d, c); }
    const t = new THREE.BufferGeometry(); t.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); t.setAttribute("uv", new THREE.Float32BufferAttribute(new Array((P.length / 3) * 2).fill(0), 2)); t.setIndex(id); const u = t.toNonIndexed(); u.computeVertexNormals(); cat(u, "#8a6240", new THREE.Matrix4()); { const w = polos.geos[polos.geos.length - 1].attributes.color; for (let i = 0; i < w.count; i += 3) { const f = 0.86 + ((i * 37 + s * 13) % 29) / 90; for (let e = 0; e < 3; e++) w.setXYZ(i + e, w.getX(i + e) * f, w.getY(i + e) * f, w.getZ(i + e) * f); } } void C;
    for (let i = 0; i < 26; i++) { const a = i * 2.4 + s, k = 0.25 + 0.95 * Math.sqrt(((i * 7) % 26) / 26), q = r * 1.2 * k, e = r * (0.05 + ((i * 11) % 9) * 0.011); cat(bongkah(s + (i % 4), 0.75, 1), ["#9a6f4a", "#7c573b", "#6b4a34"][i % 3], mtx([W(x) + Math.cos(a) * q, y + tinggiDi(a, Math.min(1, k)) + e * 0.3, z + Math.sin(a) * q], [i, i * 2, 0], e * 1.6)); } }); gunduk(-1.35, -0.98, 0.62, 60); rintang.tambahBulat(W(-1.35), -0.98, 0.5); gunduk(-3.7, 2.75, 0.7, 20); gunduk(-5.1, 2.6, 0.6, 40); rintang.tambahBulat(W(-3.7), 2.75, 0.65); rintang.tambahBulat(W(-5.1), 2.6, 0.55);
  benda(3.1, 0.55, (y) => { const x = 3.1, z = 0.55; cat(new THREE.CylinderGeometry(0.46, 0.27, 0.36, 4, 1), "#4f7f78", mtx([W(x), y + 0.48, z], [0, Math.PI / 4 + 0.35, 0], [1.25, 1, 0.9])); cat(new THREE.ConeGeometry(0.42, 0.22, 6), "#7c573b", mtx([W(x), y + 0.72, z])); cat(new THREE.TorusGeometry(0.17, 0.05, 6, 12), "#2f2a2c", mtx([W(x - 0.62), y + 0.2, z + 0.22], [0, 0.35, 0])); for (const s of [-1, 1]) { tiang([W(x - 0.6), y + 0.22, z + 0.22 + s * 0.12], [W(x + 0.95), y + 0.52, z - 0.35 + s * 0.3], 0.026, "#8a6440"); tiang([W(x + 0.35), y + 0.4, z - 0.12 + s * 0.24], [W(x + 0.4), y, z - 0.14 + s * 0.26], 0.026, "#6a4a30"); } }); rintang.tambahBulat(W(3.1), 0.55, 0.6);
  /* ---- perancah bambu di sisi kiri candi ---- */
  benda(-3.6, -5.2, () => { const B = "#b8954e", x = [-4.15, -3.2], z = [-7.4, -5.6, -3.8]; for (const a of x) for (const b of z) tiang([W(a), 0, b], [W(a + 0.03), 3.7, b], 0.045, B); for (const y of [1.15, 2.5]) { for (const a of x) tiang([W(a), y, -7.7], [W(a), y, -3.5], 0.036, "#a5823f"); for (const b of z) tiang([W(-4.4), y - 0.06, b], [W(-2.95), y - 0.06, b], 0.036, "#a5823f"); for (let i = 0; i < 4; i++) kayu.balok([W(-4.02 + i * 0.23), y + 0.06, -5.6], [0.21, 0.05, 4.0], 0.98, [0, 0, 0], i, 1, false); } tiang([W(-4.15), 0.1, -7.4], [W(-4.15), 2.5, -3.8], 0.03, "#a5823f"); tiang([W(-4.35), 0, -3.4], [W(-3.9), 2.7, -3.75], 0.035, B); tiang([W(-3.95), 0, -3.4], [W(-3.5), 2.7, -3.75], 0.035, B); for (let i = 1; i < 8; i++) tiang([W(-4.35 + i * 0.056), i * 0.33, -3.4 - i * 0.044], [W(-3.95 + i * 0.056), i * 0.33, -3.4 - i * 0.044], 0.02, "#a5823f"); }); rintang.tambahKotak(W(-3.65), -5.5, 1.4, 4.4);
  /* ---- lampu kerja bertripod ---- */
  LAMPU.forEach((q, i) => { benda(q.x, q.z, (y) => { for (let k = 0; k < 3; k++) { const a = (k / 3) * 6.283 + 0.5; tiang([W(q.x + Math.cos(a) * 0.42), y, q.z + Math.sin(a) * 0.42], [W(q.x), y + q.h - 0.35, q.z], 0.024, "#3c3a40"); } tiang([W(q.x), y + q.h - 0.5, q.z], [W(q.x), y + q.h, q.z], 0.03, "#55525a"); const m = new THREE.Matrix4().lookAt(new V(W(q.ke[0]), q.ke[1], q.ke[2]), new V(W(q.x), y + q.h, q.z), new V(0, 1, 0)).setPosition(W(q.x), y + q.h, q.z), k = (g: THREE.BufferGeometry, hex: string, z: number, bk = polos) => cat(g, hex, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, z)), bk); k(new THREE.BoxGeometry(0.5, 0.38, 0.2), "#d09a34", 0); k(new THREE.BoxGeometry(0.42, 0.3, 0.03), "#ffffff", 0.1, kaca[i]); }); rintang.tambahBulat(W(q.x), q.z, 0.36); });
  /* ---- tiang lentera di mulut titian ---- */
  for (const [x, z] of [[4.25, 4.9]]) { benda(x, z, (y) => { tiang([W(x), y, z], [W(x), y + 1.62, z], 0.04, "#8a6440"); tiang([W(x), y + 1.52, z], [W(x + 0.3), y + 1.56, z + 0.04], 0.025, "#8a6440"); lampion(x + 0.28, y + 1.3, z + 0.04); }); rintang.tambahBulat(W(x), z, 0.1); }
  /* ---- patok dan benang ukur di sekeliling kotak galian ---- */
  benda(S.GALI.x, S.GALI.z, () => { const { x, z, a, b } = S.GALI, X = [x - a - 0.72, x + a + 0.3], Z0 = [z - b - 0.26, z + b + 0.26]; for (const p of X) for (const q of Z0) { tiang([W(p), -0.05, q], [W(p), 0.34, q], 0.026, "#c08a52"); kotak(p, 0.35, q, 0.07, 0.05, 0.07, "#d8402c"); } for (const q of Z0) tiang([W(X[0] - 0.1), 0.26, q], [W(X[1] + 0.1), 0.26, q], 0.009, "#f6ecd0"); for (const p of X) tiang([W(p), 0.26, Z0[0] - 0.1], [W(p), 0.26, Z0[1] + 0.1], 0.009, "#f6ecd0"); });
  /* ---- papan nomor di batu yang sudah dijajarkan ---- */
  jajar.forEach(([x, , z], i) => { if (i % 2) return; benda(x, z, () => { kotak(x + 0.04, 0.4, z + 0.12, 0.17, 0.12, 0.02, "#f6ecd0", [-0.5, 0.5, 0]); kotak(x + 0.045, 0.402, z + 0.133, 0.03, 0.07, 0.012, "#a8361c", [-0.5, 0.5, 0]); }); });
  return lentera;
}

export async function bangunSitus(rintang: Halangan, L: Lod, batu: BahanBatu, jeda: () => Promise<void>): Promise<IsiSitus> {
  const grup = new THREE.Group(), rumputGrup = new THREE.Group(), K = kebun(rintang, 5281, (z, x) => S.gelapDepan(x - S.HX, z)), { R, rd } = K, T = RONA, Z = new Susunan(W(S.CANDI.x), S.CANDI.z), B = new Batu(batu.pahat), pohonDi: { x: number; z: number; r: number }[] = [];
  const baru = (m: THREE.Material) => { const q = m as THREE.MeshStandardMaterial; return new THREE.MeshStandardMaterial({ map: q.map, normalMap: q.normalMap, roughness: 0.92, vertexColors: true }); };
  Z.bahan("andesit", baru(batu.andesit)); Z.bahan("halus", baru(batu.halus)); Z.bahan("relief", baru(batu.relief)); Z.bahan("sulur", bahan(B.tex.sulur));
  Z.bahan("kayu", bahan(texKayu())); Z.bahan("polos", new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 })); Z.bahan("kertas", bahan(texDenah())); const tk = texTerpal(), terpal = Z.bahan("kain", bahan(tk, { side: THREE.DoubleSide, emissive: new THREE.Color("#ff9a46"), emissiveMap: tk.map, emissiveIntensity: 0.3 })), kaca = [0, 1, 2].map((i) => Z.bahan(`kaca${i}`, new THREE.MeshBasicMaterial({ color: "#ffd99a" }), false));
  const jajar = candi(Z, B, rintang); await jeda(); const lentera = perabot(Z, rintang, jajar); Z.selesai(grup); await jeda();

  /* ---- hutan di sekeliling: rapat di belakang dan di kiri, rendah di sisi kamera ---- */
  const pohon = (x: number, z: number, h: number, r: number, w: (typeof T)[string], n: number, tubruk = true) => { pohonDi.push({ x, z, r }); K.pohon(W(x), z, h, r, w, n, tubruk); };
  for (const [x, z, h, r, w] of [[-10.6, -3.6, 7.6, 2.9, T.teduh], [-10.2, 3.2, 6.6, 2.5, T.hijau], [-11.8, 8.4, 6.2, 2.4, T.teduh], [-7.8, -12.4, 8.6, 3.1, T.teduh], [-1.6, -13.0, 7.8, 2.9, T.hijau], [4.8, -12.6, 8.4, 3.0, T.teduh], [11.2, -10.4, 7.2, 2.7, T.zaitun], [13.4, -4.4, 6.4, 2.5, T.teduh], [14.6, 2.0, 5.8, 2.2, T.hijau]] as const) pohon(x, z, h, r, w, 110);
  for (const [x, z, h] of [[-12.6, -8.6, 10], [-10.4, -11.2, 11], [-4.8, -14.6, 11], [1.8, -15.2, 11.5], [8.0, -14.4, 10.5], [-14.2, -0.6, 9.6], [-14.6, 5.6, 9], [15.4, -9.0, 9.4]] as const) K.cemara(W(x), z, h, T.teduh, 84);
  for (let i = 0; i < 20; i++) tajuk(K, W(-29 + i * 3.1 + R(-0.8, 0.8)), -19 - (i % 3) * 4 + R(-1, 1), R(10, 14), HIAS[i % 5]); for (let i = 0; i < 13; i++) tajuk(K, W(-19.5 - (i % 3) * 4 + R(-1, 1)), -15 + i * 2.5, R(9, 13), HIAS[(i + 1) % 5]); for (let i = 0; i < 9; i++) tajuk(K, W(19 + (i % 3) * 3.8 + R(-0.6, 0.6)), 3 - i * 2.2, R(8, 11), HIAS[(i + 3) % 5]);
  await jeda();
  const diTenda = (x: number, z: number) => { const a = x - S.TENDA.x, b = z - S.TENDA.z, c = Math.cos(0.62), s = Math.sin(0.62); return Math.abs(a * c + b * s) < 2.1 && Math.abs(b * c - a * s) < 2.4; };
  /** tanah di antara galian dan kamera: hanya rumput pendek, supaya yang terjadi di dalam galian tidak tertutup. */
  const panggung = (x: number, z: number) => x > -8.5 && x < 6.5 && z > 3 && z < 11.5 && z - x < 15;
  const kosong = (x: number, z: number) => S.pasir(x, z) < 0.12 && !diTenda(x, z) && !panggung(x, z) && pohonDi.every((p) => Math.hypot(p.x - x, p.z - z) > 1.1);
  for (let i = 0, n = 0; i < 700 && n < 34; i++) { const x = R(-11.5, 13.5), z = R(-11.6, 11); if (!kosong(x, z)) continue; n++; K.semak(W(x), z, R(0.34, 0.72), HIAS[n % 7], (["daun", "runcing", "daun", "putih", "runcing"] as const)[n % 5]); }
  for (let i = 0, n = 0; i < 700 && n < 20; i++) { const x = R(-15, 22), z = R(-4, 21), d = (x + z) * 0.7071; if (!(z > 10.2 || x > 13.6) || d < 4 || d > 24) continue; n++; K.semak(W(x), z, R(0.5, 0.8), HIAS[n % 7], n % 4 === 0 ? "runcing" : "daun", false); }
  for (let i = 0, n = 0; i < 9000 && n < hemat(2100, 3000); i++) { const x = R(-18, 19), z = R(-14, 17); if (S.pasir(x, z) > 0.42 || S.tepiLubang(x, z) < 1.2 || diTenda(x, z)) continue; const q = rd(), jenis = q < 0.8 ? Math.floor(rd() * 4) : q < 0.93 ? 7 : q < 0.97 ? 4 : 6, g = R(0.62, 0.9); n++; if (panggung(x, z) && jenis === 7) continue; K.helai(W(x), z, (jenis === 7 ? R(0.5, 0.9) : R(0.3, 0.56)) * (panggung(x, z) ? 0.62 : 1), jenis, [g * 0.92, g, g * 0.96]); }
  K.selesai(grup, rumputGrup, L); await jeda();
  { const letak: [number, number, number][] = []; for (let i = 0; i < 700 && letak.length < 74; i++) { const x = R(-13, 14), z = R(-12, 11), d = S.tepiLubang(x, z); if (d > -0.3 && d < 1.8) continue; if (Math.hypot(x - S.GALI.x, z - S.GALI.z) < 1.9 || (x > 2 && x < 4.2 && z > 1 && z < 5)) continue; letak.push([x, z, 0.06 + Math.pow(rd(), 3) * (d < 0 ? 0.16 : 0.42)]); }
    const mB = bahanBatu(), o = new THREE.Object3D(); ([[21, 0.72], [22, 0.6]] as const).forEach(([seed, gepeng], k) => grup.add(L.sebar([2, 1, 0].map((q) => bongkah(seed, gepeng, q)), mB, letak.filter((_, i) => i % 2 === k).map(([a, b, s]) => { o.position.set(W(a), tinggi(W(a), b) + s * 0.14, b); o.rotation.set(R(-0.16, 0.16), rd() * 6.3, R(-0.16, 0.16)); o.scale.setScalar(s * R(1.2, 1.6)); o.updateMatrix(); const c = R(0.95, 1.3); return { m: o.matrix.clone(), c: new THREE.Color(c, c, c) }; })))); }

  /* ---- tanah, dinding galian, titian ---- */
  const lukisan = await catHutan(rintang, pohonDi, jeda, { ...S, HX: S.HX }); for (const q of [lukisan.map, lukisan.normal]) q.wrapS = q.wrapT = THREE.MirroredRepeatWrapping;
  const mt = new THREE.MeshStandardMaterial({ map: lukisan.map, normalMap: lukisan.normal, normalScale: new THREE.Vector2(0.75, 0.75), roughness: 0.95 }), tn = new THREE.Mesh(bidang(S), mt); tn.receiveShadow = true; grup.add(tn, rumputGrup); rumputGrup.traverse((o) => o.layers.set(1));
  const uvTanah = (x: number, z: number) => [(x - S.X0) / (S.X1 - S.X0), 1 - (z - S.Z0) / (S.Z1 - S.Z0)], tp: number[] = [], tu: number[] = [], dp: number[] = [], du: number[] = [], dc: number[] = [], G = S.LUBANG;
  const datarT = (x0: number, z0: number, x1: number, z1: number, y: number) => { for (const [x, z] of [[x0, z0], [x0, z1], [x1, z1], [x0, z0], [x1, z1], [x1, z0]]) { tp.push(W(x), y, z); tu.push(...uvTanah(x, z)); } };
  /** bingkai mendatar di antara persegi dalam dan luar. */
  const bingkai = (cx: number, cz: number, a: number, b: number, t: number, y: number) => { datarT(cx - a - t, cz - b - t, cx + a + t, cz - b, y); datarT(cx - a - t, cz + b, cx + a + t, cz + b + t, y); datarT(cx - a - t, cz - b, cx - a, cz + b, y); datarT(cx + a, cz - b, cx + a + t, cz + b, y); };
  /** empat dinding menghadap ke dalam; bidangnya sedikit bergelombang bekas cangkul. */
  const dinding = (cx: number, cz: number, a: number, b: number, y0: number, y1: number) => { const s: [number, number][] = [[-a, -b], [a, -b], [a, b], [-a, b], [-a, -b]]; let u = 0; for (let i = 0; i < 4; i++) { const [p, q] = s[i], [r, t] = s[i + 1], L = Math.hypot(r - p, t - q), n = Math.max(2, Math.round(L / 0.45)), nx = (q - t) / L, nz = (r - p) / L, titik = (k: number, atas: boolean): V3 => { const f = k / n, w = k === 0 || k === n || atas ? 0 : 0.035 * Math.sin(k * 2.3 + i) + 0.02; return [W(cx + p + (r - p) * f + nx * w), atas ? y1 : y0, cz + q + (t - q) * f + nz * w]; };
      for (let k = 0; k < n; k++) { const e = [[k, false], [k + 1, true], [k + 1, false], [k, false], [k, true], [k + 1, true]] as [number, boolean][]; e.reverse(); for (const [m, at] of e) { dp.push(...titik(m, at)); du.push((u + (L * m) / n) / 2, ((at ? y1 : y0) + 1) / 2); const c = at ? 1.12 : 0.74; dc.push(c, c, c); } } u += L; } };
  dinding(G.x, G.z, G.a, G.b, 0, G.t1 + 0.012); bingkai(G.x, G.z, G.a, G.b, 0.76, G.t1 + 0.012); dinding(G.x, G.z, G.a + G.bangku, G.b + G.bangku, G.t1, G.t2 + 0.012); bingkai(G.x, G.z, G.a + G.bangku, G.b + G.bangku, 0.78, G.t2 + 0.012);
  dinding(S.GALI.x, S.GALI.z, S.GALI.a, S.GALI.b, -S.GALI.dalam, 0.014); bingkai(S.GALI.x, S.GALI.z, S.GALI.a, S.GALI.b, 0.38, 0.014);
  const buat = (p: number[], u: number[], c?: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2)); if (c) g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
  { const a = new THREE.Mesh(buat(tp, tu), mt), b = new THREE.Mesh(buat(dp, du, dc), bahan(texLapis(), { side: THREE.DoubleSide })); a.receiveShadow = b.receiveShadow = b.castShadow = true; grup.add(a, b); }
  { const q = S.TITIAN, bk = Bak.dari(texKayu()), n = 9, m = Math.atan2(G.t2, q.z1 - q.z0), cx = (q.x0 + q.x1) / 2; for (let i = 0; i < n; i++) { const f = (i + 0.5) / n; bk.balok([W(cx + ((i * 7) % 3 - 1) * 0.03), f * G.t2 + 0.0, q.z0 + f * (q.z1 - q.z0)], [q.x1 - q.x0 - 0.06, 0.07, (q.z1 - q.z0) / n - 0.03], 0.94 + ((i * 5) % 4) * 0.06, [-m, 0, 0], i, 1, false); } for (const s of [q.x0 + 0.06, q.x1 - 0.06]) bk.balok([W(s), G.t2 / 2 - 0.08, (q.z0 + q.z1) / 2], [0.1, 0.12, 3.25], 0.72, [-m, 0, 0]); grup.add(bk.jala(alam(bahan(texKayu()), 0.1))); }

  /* ---- isi kotak galian: tanah yang turun tiap kali digali, dan kotak peripih batu di dasarnya ---- */
  const tanah = (() => { const g = new THREE.PlaneGeometry(S.GALI.a * 2, S.GALI.b * 2, 22, 20).rotateX(-Math.PI / 2), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); { const tepi = Math.min(1, Math.min(S.GALI.a - Math.abs(x), S.GALI.b - Math.abs(z)) / 0.22); p.setY(i, tepi * (0.026 * Math.sin(x * 5 + 1) * Math.cos(z * 4.4) + 0.016 * Math.sin(x * 11 + z * 9) + 0.007 * Math.sin(x * 29 - z * 23))); } const [u, w] = uvTanah(S.GALI.x + x, S.GALI.z + z); uv.setXY(i, u, w); } g.computeVertexNormals(); const m = new THREE.Group(), ix = g.index!.array, luar: number[] = [], dalam: number[] = []; for (let i = 0; i < ix.length; i += 3) { let x = 0, z = 0; for (let k = 0; k < 3; k++) { x += p.getX(ix[i + k]) / 3; z += p.getZ(ix[i + k]) / 3; } (Math.abs(x) < 0.42 && Math.abs(z) < 0.31 ? dalam : luar).push(ix[i], ix[i + 1], ix[i + 2]); }
    const [a, b] = [luar, dalam].map((id) => { const q = g.clone(); q.setIndex(id); const o = new THREE.Mesh(q, mt); o.receiveShadow = true; o.frustumCulled = false; m.add(o); return o; }); m.position.set(W(S.GALI.x), -0.04, S.GALI.z); grup.add(m); return { grup: m, sumbat: b, tepi: a, utuh: g }; })();
  const cahaya = new CahayaGali(tanah.utuh, S.GALI.a, S.GALI.b, { w: 1.0, d: 0.8, putar: 0.12 }); cahaya.grup.position.set(W(S.GALI.x), 0, S.GALI.z); grup.add(cahaya.grup);
  // alat yang menunggu di perkemahan: sekop tertancap di samping batang kayu, dan cangkir yang nanti ditaruh di atasnya
  const sekop = alatDunia("sekop"), cangkir = alatDunia("cangkir"); for (const o of [sekop, cangkir]) { o.frustumCulled = false; grup.add(o); }
  const batuan = (isi: (h: Bak) => void) => { const h = new Bak(64, 64), q = new THREE.Group(); isi(h); q.add(h.jala(batu.halus)); grup.add(q); return q; };
  const peti = batuan((h) => { for (const s of [-1, 1]) h.balok([s * 0.38, 0.22, 0], [0.12, 0.44, 0.66], 1.05).balok([0, 0.22, s * 0.27], [0.64, 0.44, 0.12], 1.05); h.balok([0, 0.04, 0], [0.7, 0.08, 0.5], 0.5); }), tutup = batuan((h) => { h.balok([0, 0.05, 0], [1.0, 0.1, 0.8], 1.12).balok([0, 0.13, 0], [0.76, 0.07, 0.56], 1.16).balok([0, 0.19, 0], [0.3, 0.06, 0.24], 1.2); });
  peti.position.set(W(S.GALI.x), -0.74, S.GALI.z); tutup.position.set(W(S.GALI.x), -0.3, S.GALI.z); peti.rotation.y = tutup.rotation.y = 0.12;
  // ruang dalam candi: gelap di balik pintu, baru terlihat setelah candinya utuh
  const ruang = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.1), new THREE.MeshBasicMaterial({ color: "#04080c" })); ruang.position.set(W(S.PINTU.x), 2.05, S.CANDI.z + 1.3); ruang.visible = false; grup.add(ruang);
  const sorot = LAMPU.map((q) => kerucut(new V(W(q.x), tinggi(W(q.x), q.z) + q.h, q.z), new V(W(q.ke[0]), q.ke[1], q.ke[2]), 1.25)); grup.add(...sorot);
  return { grup, susunan: Z, kaca, terpal, sorot, tanah: tanah.grup, sumbat: tanah.sumbat, cahaya, sekop, cangkir, peti, tutup, ruang, api: new V(W(S.UNGGUN.x), tinggi(W(S.UNGGUN.x), S.UNGGUN.z) + 0.2, S.UNGGUN.z), lentera };
}

/** Isi Pasar Telaga: pohon-pohon raksasa yang menaungi pasar, ketapang di tepi air, telaga dengan teratai dan mendong, teras Kepuh Ageng, dan akar yang menutup jalan timur. Lapaknya ada di lapakTelaga.ts. */
import * as THREE from "three";
import { hemat, HP } from "../mutu";
import { rng } from "../textures";
import { buatAir } from "./air";
import { angin } from "./angin";
import { Bak } from "./bangun";
import { bahanLereng } from "./bambuBangun";
import { texBatu, texTeratai } from "./cat";
import { AIR, ARAH, DEPAN, KANAN, type Halangan } from "./denah";
import * as T from "./denahTelaga";
import { tajuk } from "./hutanBangun";
import { catHutan } from "./hutanCat";
import { bakul, bangunLapak, buatBahan, Laci, M, NADA } from "./lapakTelaga";
import { texTali } from "./lembahCat";
import type { Lod } from "./lod";
import { kisiHemat, petakkan, tanpaPantul } from "./ringan";
import { bahanBatu, bongkah, kebun, RONA, type Rgb } from "./tanaman";

const V = THREE.Vector3, W = (x: number) => x + T.HX;
type Jeda = () => Promise<void>;
type Kebun = ReturnType<typeof kebun>;
/** hijau pasar ini: lebih sejuk daripada kampung, dengan pucuk yang kena matahari. */
const SEJUK: Rgb = [0.62, 0.9, 0.8], TEDUH: Rgb = [0.46, 0.72, 0.72], PUCUK: Rgb = [0.98, 1.08, 0.74], SEDANG: Rgb = [0.78, 0.98, 0.78];

/* ---------- tanah ---------- */
async function tanah(grup: THREE.Group, rintang: Halangan, pohon: { x: number; z: number; r: number }[], jeda: Jeda) {
  const cat = await catHutan(rintang, pohon, jeda, T), w = T.X1 - T.X0, d = T.Z1 - T.Z0, n = hemat(4, 5), luar = 24, nx = w * n + luar * 2, nz = d * n + luar * 2;
  const g = new THREE.PlaneGeometry(1, 1, nx, nz), { position: p, uv } = g.attributes, jarak = (i: number, L: number) => (i < 0 ? i * 1.6 : i > L * n ? L + (i - L * n) * 1.6 : i / n), lipat = (s: number, k = 3) => k - Math.abs((s % (2 * k)) - k), catDi = (s: number, L: number, k = 3) => (s < 0 ? lipat(-s) : s > L ? L - lipat(s - L, k) : s) / L;
  for (let j = 0; j <= nz; j++) { if (j % 30 === 0) await jeda(); const v = jarak(j - luar, d), z = T.Z0 + v; for (let i = 0; i <= nx; i++) { const u = jarak(i - luar, w), x = T.X0 + u, a = j * (nx + 1) + i; p.setXYZ(a, W(x), T.dasar(x, z), z); uv.setXY(a, catDi(u, w), 1 - catDi(v, d)); } }
  g.computeVertexNormals(); kisiHemat(g, nx + 1, nz + 1, hemat(0.04, 0.024)); const mat = bahanLereng(cat.map, cat.normal); mat.color.set("#e9f4e4"); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true;
  grup.add(tanpaPantul(petakkan(m, hemat(10, 16)), (b) => b.max.z < -7 || b.min.z > 4)); await jeda();
}

/* ---------- pohon ---------- */
/** Pohon raksasa: banir (akar papan) selebar rumah di kakinya, batang lurus yang bersih, lalu tajuk bertingkat jauh di atas atap lapak. Beberapa juntai daun dan sulur turun sampai terlihat dari jalan. */
function raksasa(K: Kebun, x: number, z: number, h: number, r: number, b: number, ke: number) {
  const { R } = K, X = W(x), y = T.dasar(x, z), v = (a: number, c: number, e: number) => new V(X + a, y + c, z + e), cx = R(-0.5, 0.5), cz = R(-0.2, 0.5); K.setanaman(X, z, h, () => {
    K.tabung([v(0, -0.4, 0), v(cx * 0.15, h * 0.16, cz * 0.1), v(cx * 0.5, h * 0.38, cz * 0.4), v(cx, h * 0.68, cz)], b, b * 0.42, 14);
    const n = b > 1 ? 9 : 7; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + ke * 0.7 + R(-0.2, 0.2), c = Math.cos(a), s = Math.sin(a), L = b * R(1.9, 2.8), Y = (q: number) => T.dasar(x + c * q, z + s * q) - y, k = R(0.85, 1.15); if (T.dekatJalan(x + c * L, z + s * L) < -0.1) continue; K.tabung([v(c * b * 0.45, b * 2.6 * k, s * b * 0.45), v(c * b * 0.85, b * 1.35 * k, s * b * 0.85), v(c * L * 0.62, Y(L * 0.62) + b * 0.32, s * L * 0.62), v(c * L, Y(L) - 0.14, s * L)], b * 0.2, b * 0.24, 7); }
    // dahan besar dan gumpalan daun bertingkat: yang bawah teduh, yang atas kena matahari
    const cabang = 8; for (let i = 0; i < cabang; i++) { const a = (i / cabang) * 6.283 + ke, t = i % 3, d = r * R(0.55, 0.85) * (t === 2 ? 0.7 : 1), H = h * (0.56 + t * 0.12) + R(-0.4, 0.4), c = Math.cos(a) * d, s = Math.sin(a) * d * 0.86, q = r * R(0.42, 0.54), w = t === 0 ? (i % 2 ? TEDUH : SEJUK) : t === 1 ? SEJUK : SEDANG; K.tabung([v(cx * 0.7, h * (0.4 + t * 0.07), cz * 0.6), v(c * 0.45 + cx * 0.5, H - h * 0.07, s * 0.45), v(c, H, s)], b * 0.3, 0.07, 6); K.gumpal(v(c, H + q * 0.3, s), q, 0.6, hemat(20, 28), w, K.lebar, 1.42); K.gumpal(v(c * 1.05, H + q * 0.85, s), q * 0.72, 0.5, hemat(7, 10), PUCUK, K.lebar, 1.3); }
    K.gumpal(v(cx, h * 0.93, cz), r * 0.62, 0.55, hemat(24, 34), SEDANG, K.lebar, 1.5); K.gumpal(v(cx, h, cz), r * 0.42, 0.5, hemat(10, 14), PUCUK, K.lebar, 1.4);
    // juntai daun rendah di sisi yang terlihat, dan sulur tipis
    for (let i = 0; i < 5; i++) { const a = 0.4 + i * 0.62 + R(-0.2, 0.2), d = r * R(0.45, 0.85), c = Math.cos(a) * d, s = Math.sin(a) * d * 0.7, H = h * R(0.42, 0.5), L = R(1.2, 2.8); K.tabung([v(c, H + 1.6, s), v(c + 0.08, H + 1.6 - L * 0.5, s), v(c - 0.04, H + 1.6 - L, s + 0.04)], 0.03, 0.014, 4); for (let k = 0; k < 5; k++) K.kartu(v(c + R(-0.12, 0.12), H + 1.5 - (L * k) / 4.4, s), R(0.42, 0.62) * (1 - k * 0.07), new V(0, 0.5, 0.8).normalize(), [SEDANG[0] * R(0.85, 1.1), SEDANG[1], SEDANG[2]], K.lebar(), 1.3, 0.5); }
    // pakis yang menumpang di batang
    for (let i = 0; i < 3; i++) { const a = R(-0.4, 1.8), H = h * R(0.14, 0.34), q = b * 0.86; K.gumpal(v(Math.cos(a) * q, H, Math.sin(a) * q), 0.3, 0.7, 7, PUCUK, K.runcing, 0.6, 0.8); }
  });
}
/** ketapang: dahannya mendatar bersusun seperti payung, condong ke air. */
function ketapang(K: Kebun, [x, z, h, r, dx, dz]: (typeof T.KETAPANG)[number]) {
  const { R } = K, X = W(x), y = T.dasar(x, z), v = (t: number, a = 0, b = 0) => new V(X + dx * t + a, y + h * t, z + dz * t + b); K.setanaman(X, z, h, () => {
    K.tabung([v(-0.03), v(0.25, -dx * 0.1), v(0.55, dx * 0.05), v(0.95)], 0.16 + h * 0.034, 0.07, 10); for (let i = 0; i < 5; i++) { const a = i * 1.26 + x, c = Math.cos(a), s = Math.sin(a); K.tabung([v(0.09, c * 0.2, s * 0.2), v(0.02, c * 0.62, s * 0.62), v(-0.02, c * 1.1, s * 1.1)], 0.13, 0.07, 5); }
    for (let t = 0; t < 3; t++) { const k = [0.52, 0.73, 0.94][t], R0 = r * [1, 0.78, 0.5][t], n = [6, 5, 4][t]; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + t * 0.6 + x, c = Math.cos(a) * R0 * 0.66, s = Math.sin(a) * R0 * 0.6, p = v(k, c, s); K.tabung([v(k - 0.09), v(k - 0.02, c * 0.5, s * 0.5), p], 0.085, 0.03, 5); K.gumpal(p.clone().setY(p.y + 0.14), R0 * 0.46, 0.3, hemat(12, 16), i % 4 === 1 ? [1.22, 0.92, 0.56] : t === 2 ? PUCUK : t ? SEDANG : SEJUK, K.lebar, 0.98); } K.gumpal(v(k + 0.03), R0 * 0.4, 0.3, 9, t === 2 ? PUCUK : SEDANG, K.lebar, 0.95); }
  });
}

/* ---------- teratai ---------- */
const KOLONI: [number, number, number, number, number][] = [[-11.0, 8.6, 2.6, 1.7, 26], [-3.6, 5.5, 2.2, 1.2, 20], [6.9, 5.8, 2.6, 1.5, 24], [12.2, 7.9, 2.4, 1.8, 24], [-6.0, 13.0, 2.2, 1.8, 18], [6.4, 13.2, 3.2, 1.9, 24], [0.2, 16.4, 3.4, 1.6, 20], [-12.4, 14.6, 1.7, 2.2, 14], [14.6, 14.4, 2.2, 2.2, 16]];
function teratai(grup: THREE.Group, K: Kebun) {
  const rd = rng(5151), R = (a: number, b: number) => a + rd() * (b - a), tr: [number, number, number][] = []; for (const [a, b, r, s, n] of KOLONI) for (let i = 0, k = 0; i < 500 && k < n; i++) { const u = rd() * 6.283, q = Math.sqrt(rd()), x = a + Math.cos(u) * q * r, z = b + Math.sin(u) * q * s, e = R(0.34, 0.92); if (T.tepiAir(x, z) > -0.5 || T.diDermaga(x, z, -0.5) || tr.some(([c, d, f]) => Math.hypot(x - c, z - d) < (e + f) * 0.47)) continue; k++; tr.push([x, z, e]); }
  const ter = new THREE.PlaneGeometry(1, 1, 4, 4).rotateX(-Math.PI / 2), map = texTeratai(), m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide }), by = new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, color: "#0a2c30", transparent: true, opacity: 0.36, depthWrite: false });
  m.onBeforeCompile = (s) => { s.uniforms.uT = angin.uT; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", "#include <begin_vertex>\n{ vec2 o_ = instanceMatrix[3].xz; float f_ = o_.x * 2.1 + o_.y * 3.3; transformed.y += (sin(uT * 0.9 + f_) * 0.012 + (position.x * sin(uT * 0.7 + f_) + position.z * cos(uT * 0.8 + f_)) * 0.035 + dot(position.xz, position.xz) * 0.09) / max(0.3, length(instanceMatrix[0].xyz)); }"); };
  const it = new THREE.InstancedMesh(ter, m, tr.length), ib = new THREE.InstancedMesh(ter, by, tr.length), o = new THREE.Object3D(); tr.forEach(([x, z, s], i) => {
    o.rotation.set(0, rd() * 6.3, 0); o.scale.setScalar(s); o.position.set(W(x), AIR + 0.03, z); o.updateMatrix(); it.setMatrixAt(i, o.matrix); it.setColorAt(i, new THREE.Color().setHSL(0.24 + rd() * 0.12, 0.26, 0.72 + rd() * 0.22)); o.position.set(W(x) + 0.05, AIR + 0.006, z + 0.05); o.updateMatrix(); ib.setMatrixAt(i, o.matrix);
    if (i % 4 === 0 && s > 0.45) { const q = R(0.5, 0.66); K.rumput.tambah(new V(W(x) + 0.02, AIR - 0.04, z + 0.02), new V(KANAN.x * q, 0, KANAN.z * q), new V(-DEPAN.x * 0.17, q, -DEPAN.z * 0.17), new V(0, 0.95, 0.3), [1.04, 1.0, 1.0], [10, 0], 0.12); } });
  it.receiveShadow = true; it.frustumCulled = ib.frustumCulled = false; it.layers.set(1); ib.layers.set(1); grup.add(ib, it);
}

/* ---------- semuanya ---------- */
export async function bangunTelaga(rintang: Halangan, lod: Lod, kamera: THREE.PerspectiveCamera, jeda: Jeda) {
  const grup = new THREE.Group(), rumput = new THREE.Group(), pohon: { x: number; z: number; r: number }[] = [], bh = buatBahan(), lapak = bangunLapak(grup, rintang, bh); await jeda();
  const K = kebun(rintang, 6043, (z, x) => T.gelapDepan(x - T.HX, z)), { R } = K;
  T.RAKSASA.forEach(([x, z, h, r, b], i) => { raksasa(K, x, z, h, r, b, i); pohon.push({ x, z, r: r * 0.9 }); rintang.tambahBulat(W(x), z, b * 1.18); }); await jeda();
  for (const q of T.KETAPANG) { ketapang(K, q); pohon.push({ x: q[0], z: q[1], r: q[3] * 0.8 }); rintang.tambahBulat(W(q[0]), q[1], 0.5); }

  /* ---- akar beringin: menutup jalan ke timur ---- */
  { const { x, z } = T.AKAR, v = (a: number, b: number, c: number) => new V(W(x + a), T.dasar(x + a, z + c) + b, z + c); /* -99: tidak pernah memudar */ K.setanaman(W(x), z, -99, () => {
      for (const [P, r0, r1] of [[[[1.9, -0.2, -3.4], [0.9, 1.5, -1.8], [0.3, 1.0, -0.2], [0.1, 0.4, 1.4], [-0.4, -0.2, 2.6]], 0.46, 0.2], [[[2.7, -0.3, 2.7], [1.5, 1.6, 1.3], [0.6, 1.35, -0.4], [0.5, 0.5, -1.9], [0.0, -0.2, -3.0]], 0.4, 0.2], [[[3.6, -0.3, -1.6], [1.9, 2.0, -0.5], [0.9, 0.9, 0.5], [0.0, 0.2, 0.7], [-0.9, -0.2, 0.4]], 0.34, 0.16], [[[2.6, -0.2, -0.4], [1.2, 0.7, -1.2], [0.2, 0.25, -1.5], [-0.8, -0.2, -1.2]], 0.26, 0.12], [[[2.4, -0.3, -2.8], [1.3, 2.3, -0.8], [0.8, 1.9, 0.8], [0.9, 0.3, 1.9]], 0.2, 0.12]] as [number[][], number, number][]) K.tabung(P.map(([a, b, c]) => v(a, b, c)), r0, r1, 9);
      for (let i = 0; i < 9; i++) { const a = R(0.2, 2.0), c = R(-2, 1.6), L = R(0.6, 1.4); K.tabung([v(a, 2.0, c), v(a + 0.05, 2.0 - L * 0.5, c), v(a, 2.0 - L, c + 0.04)], 0.022, 0.012, 4); } for (const [a, b, c] of [[0.9, 1.7, -1.6], [0.8, 1.6, 0.6], [1.6, 2.4, -0.4], [0.2, 0.5, 1.7]]) K.gumpal(v(a, b, c), 0.42, 0.6, 9, SEJUK, K.lebar, 0.66, 0.8); });
    for (let c = -2.6; c <= 2.4; c += 0.5) rintang.tambahBulat(W(x + 0.4), z + c, 0.44); }

  /* ---- teras Kepuh Ageng: batu duduk melingkar, selendang di batang, dan sesaji ---- */
  { const { x, z } = T.TERAS, bt = Bak.dari(texBatu()), y = T.TERAS.y, [px, pz, , , b] = T.RAKSASA[0]; for (const [a, q, s] of [[-2.7, 0.8, 1], [-1.7, 2.1, 0.86], [1.4, 2.4, 1.05], [2.6, 1.3, 0.9]] as const) { bt.bentuk(bongkah(41 + Math.round(a * 3), 0.6, 1), M([W(x + a), y + 0.17, z + q], [0, a * 2, 0], [0.74 * s, 0.42, 0.56 * s]), 1.15, [1.4, 0.8]); rintang.tambahBulat(W(x + a), z + q, 0.5 * s); }
    bt.bentuk(new THREE.CylinderGeometry(0.62, 0.7, 0.34, 9), M([W(px - 0.3), y + 0.12, pz + b + 1.0]), 1.1, [3, 0.3]); grup.add(bt.jala(bahanBatu())); rintang.tambahBulat(W(px - 0.3), pz + b + 1.0, 0.66);
    const L = new Laci(), m = M([W(px - 0.3), y + 0.3, pz + b + 1.0]); bakul(L, m, [0, 0, 0], 0.26, 0.12, ["#f0c4cc", "#f0dc8c", "#fdf0ea"]); L.isi(m, new THREE.BoxGeometry(0.8, 0.015, 0.6), [0, -0.005, 0], NADA.pupus, 1, [0, 0.3, 0]); const q = L.rona.geos, kain = new Bak(1, 1); kain.geos = q; grup.add(kain.jala(bh.rona)); }
  await jeda();

  /* ---- hutan di belakang dan di samping: menutup cakrawala ---- */
  const rona = [SEJUK, SEDANG, TEDUH, RONA.zaitun, SEJUK]; for (let i = 0; i < 34; i++) { const b = Math.floor(i / 17), x = -52 + (i % 17) * 6.4 + b * 3 + R(-1.6, 1.6), z = -19.5 - b * 6.5 + R(-1.6, 1.6); if (T.RAKSASA.some((q) => Math.hypot(q[0] - x, q[1] - z) < 3.4)) continue; tajuk(K, W(x), z, R(10, 14) + b * 2, rona[(i * 3) % 5]); if (i % 10 === 0) await jeda(); }
  for (let i = 0; i < 10; i++) for (const s of [-1, 1]) { const z = -14 + i * 3.7 + R(-0.6, 0.6), x = s * (29 + (i % 3) * 4.4); if (T.dekatJalan(x, z) < 2.6 || (s > 0 && z > 5)) continue; tajuk(K, W(x), z, R(8, 11.5) * (z > 6 ? 0.7 : 1), rona[(i + 2) % 5]); }
  await jeda();

  /* ---- semak, pakis, rumput ---- */
  const kosong = (x: number, z: number, r: number) => T.dekatJalan(x, z) > r && !rintang.bulat.some((b) => Math.hypot(b.x - W(x), b.z - z) < b.r + r * 0.8) && !rintang.kotak.some((b) => W(x) > b.x0 - r && W(x) < b.x1 + r && z > b.z0 - r && z < b.z1 + r);
  for (let i = 0, n = 0; i < 5200 && n < hemat(70, 92); i++) { const x = R(-24, 24), z = R(-16, 5), r = R(0.3, 0.7); if (!kosong(x, z, r + 0.22) || T.tepiAir(x, z) < 1.0 + r || (z > -2.4 && r > 0.46)) continue; n++; K.semak(W(x), z, r, rona[n % 5], n % 11 === 0 ? "putih" : n % 2 ? "runcing" : "daun", false); }
  for (let i = 0, n = 0; i < 1400 && n < hemat(34, 46); i++) { const x = R(-28, 30), z = R(6, 31), a = T.tepiAir(x, z); if (a < 1.4 || a > 9 || T.dekatJalan(x, z) < 1.6 || Math.hypot(x - T.PULAU.x, z - T.PULAU.z) < 3) continue; n++; K.semak(W(x), z, R(0.5, 1.05), rona[n % 5], n % 9 === 0 ? "putih" : "daun", false); }
  await jeda();
  const hijau = (x: number, z: number): Rgb => { const k = 0.5 + 0.5 * Math.sin(x * 0.6 + Math.sin(z * 0.5) * 1.6) * Math.cos(z * 0.5 + 0.4), g = R(0.68, 0.9) * (0.84 + 0.26 * k); return [g * 0.88, g, g * 0.88]; };
  for (let i = 0, n = 0; i < 42000 && n < hemat(3700, 5600); i++) { if (i % 1600 === 0) await jeda(); const x = R(-28, 28), z = R(-18, 27), d = T.dekatJalan(x, z), a = T.tepiAir(x, z); if (a < 0.25 || (d < 0 && (T.pasir(x, z) > 0.42 || i % 3)) || (d >= 0 && !kosong(x, z, 0.03)) || T.curam(x, z) > 1.1) continue; n++; const jauh = Math.min(1, Math.max(0, d / 2)), pakis = d > 0.5 && z < -4 && i % 6 === 0; K.helai(W(x), z, pakis ? R(0.55, 0.95) : R(0.22, 0.4) + jauh * R(0.05, 0.22), pakis ? 7 : n % 4, hijau(x, z)); }
  // mendong, talas, dan alang-alang di garis air; bergerombol, terbuka di depan jalan setapak dan dermaga
  const buka = (x: number, z: number) => (z < 6 && Math.abs(x - 0.9) < 1.9) || Math.hypot(x - 15.4, z - 6.6) < 1.7 || Math.hypot(x + 9.4, z - 6.0) < 1.5;
  for (let i = 0, n = 0; i < 9000 && n < hemat(300, 420); i++) { const x = R(-19, 23), z = R(1.5, 26), a = T.tepiAir(x, z); if (a < -0.75 || a > 0.35 || buka(x, z) || Math.sin(x * 0.9 + 0.7) + Math.sin(z * 1.1 + x * 0.4) < 0.1) continue; n++; const dalam = a < -0.05, depan = z > 6 ? 1 : 0.74; K.helai(W(x), z, (dalam ? R(0.8, 1.25) : R(0.6, 1.0)) * depan, dalam ? (n % 4 ? 8 : 4) : [9, 7, 9, 4][n % 4], [0.8, 0.9, 0.82]); }
  // bunga liar: beberapa rumpun kecil saja
  for (const [cx, cz, j] of [[-15.6, 3.2, 6], [-2.0, 1.9, 11], [7.0, -1.9, 6], [11.4, 0.2, 11], [3.4, -7.4, 6], [-6.8, -6.4, 11]] as const) for (let i = 0; i < hemat(7, 10); i++) { const a = K.rd() * 6.28, r = Math.sqrt(K.rd()) * 0.7, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r * 0.8; if (kosong(x, z, 0.05) && T.tepiAir(x, z) > 0.3) K.helai(W(x), z, R(0.42, 0.6), j, [0.98, 1, 0.98]); }
  for (const b of [...rintang.bulat, ...T.RAKSASA.map(([x, z, , , r]) => ({ x: W(x), z, r: r * 2 }))]) for (let i = 0; i < 6; i++) { const a = K.rd() * 6.28, X = b.x + Math.cos(a) * (b.r + 0.08), z = b.z + Math.sin(a) * (b.r + 0.08); if (T.diJalan(X - T.HX, z).d > 0 && T.tepiAir(X - T.HX, z) > 0.2) K.helai(X, z, R(0.26, 0.5), i % 5 === 4 ? 7 : i % 4, hijau(X - T.HX, z)); }
  teratai(grup, K); await jeda();

  /* ---- janur di antara tiang bambu, melintang di atas lapak ---- */
  { const L = new Laci(), I = new THREE.Matrix4(), P = [[-11.9, -1.6], [-6.6, -2.25], [-1.0, -2.7], [3.2, -2.2]].map(([x, z]) => { const y = T.dasar(x, z); L.buluh(I, [W(x), y - 0.4, z], [W(x) + 0.1, y + 4.1, z], 0.06); rintang.tambahBulat(W(x), z, 0.14); return new V(W(x) + 0.1, y + 3.95, z); }), tali = new THREE.MeshLambertMaterial({ map: texTali() }); K.daun.akar = [0, 0, -99];
    for (let i = 1; i < P.length; i++) { const c = new THREE.QuadraticBezierCurve3(P[i - 1], P[i - 1].clone().lerp(P[i], 0.5).add(new V(0, -0.85, 0)), P[i]), o = new THREE.Mesh(new THREE.TubeGeometry(c, 14, 0.022, 5), tali); o.castShadow = true; grup.add(o); for (let k = 1; k < 13; k++) { const p = c.getPoint(k / 13), h = 0.32; if (k % 3 === 2) { L.isi(I, new THREE.PlaneGeometry(0.3, 0.42), [p.x, p.y - 0.23, p.z + 0.02], [NADA.krem, NADA.nila, NADA.bata, NADA.pupus][(k + i) % 4], 1, [0.05, ARAH * 0.5, 0]); continue; } K.daun.tambah(p.clone().setY(p.y - 0.15), new V(Math.cos(ARAH) * h * 0.7, 0, -Math.sin(ARAH) * h * 0.7), new V(0, h, 0), new V(DEPAN.x, 0.4, DEPAN.z).normalize(), [1.36, 1.3, 0.72], [k % 2, 0], 1.5); } }
    const r = new Bak(1, 1); r.geos = L.rona.geos; grup.add(L.bambu.jala(bh.bambu), r.jala(bh.rona)); }

  const hidup = new THREE.Group(); K.selesai(hidup, rumput, lod); if (HP) for (const q of [...hidup.children]) { if (!(q instanceof THREE.Mesh) || !q.geometry.hasAttribute("aAkar")) continue; hidup.remove(q); hidup.add(tanpaPantul(petakkan(q, 12), (b) => b.max.z < -13)); }
  rumput.traverse((q) => q.layers.set(1)); grup.add(hidup, rumput); await jeda();

  /* ---- batu: di garis air, kaki bukit, dan batu datar pemancing ---- */
  { const rd = rng(8807), Q = (a: number, b: number) => a + rd() * (b - a), o = new THREE.Object3D(), isi: { m: THREE.Matrix4; c: THREE.Color }[][] = [[], []], taruh = (x: number, z: number, s: number, gepeng = 1) => { o.position.set(W(x), T.dasar(x, z) + s * 0.12, z); o.rotation.set(Q(-0.16, 0.16), rd() * 6.3, Q(-0.16, 0.16)); o.scale.set(s * Q(1.3, 1.7), s * Q(1.0, 1.4) * gepeng, s * Q(1.2, 1.5)); o.updateMatrix(); const c = Q(0.9, 1.28); isi[isi[0].length > isi[1].length ? 1 : 0].push({ m: o.matrix.clone(), c: new THREE.Color(c * 0.97, c, c) }); };
    for (let i = 0, n = 0; i < 5000 && n < 120; i++) { const x = Q(-19, 23), z = Q(1.5, 25), a = T.tepiAir(x, z); if (a < -0.45 || a > 0.3 || Math.sin(x * 0.9 + 0.7) + Math.sin(z * 1.1 + x * 0.4) > 0.5 || (Math.abs(x - 0.9) < 1.3 && z < 5)) continue; n++; taruh(x, z, 0.12 + rd() ** 2.2 * 0.5); }
    for (let i = 0, n = 0; i < 2600 && n < 60; i++) { const x = Q(-22, 22), z = Q(-14, 3), s = 0.09 + rd() ** 3 * 0.55; if (!kosong(x, z, s + 0.12) || T.tepiAir(x, z) < 1) continue; n++; taruh(x, z, s); if (s > 0.34) rintang.tambahBulat(W(x), z, s * 0.66); }
    isi.forEach((q, k) => grup.add(lod.sebar([2, 1, 0].map((g) => bongkah(61 + k * 5, 0.7, g)), bahanBatu(), q))); }
  await tanah(grup, rintang, pohon, jeda);
  const air = buatAir(kamera, { nama: "AirTelaga", semilir: true, lx: W(-19.5), lz: 1.2, lw: 44, lh: 25.5, dasar: (x, z) => T.dasar(x - T.HX, z), darat: () => false, juram: [W(60), -90], arus: "vec2(0.05, 0.03)", terjun: false, bidang: [43, 25, W(2.2), 13.8] }); grup.add(air.grup);
  return { grup, air, ...lapak };
}
export type IsiTelaga = Awaited<ReturnType<typeof bangunTelaga>>;

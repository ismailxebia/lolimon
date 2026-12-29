/** Isi hutan Alas Wingit: tanah, sungai, pohon, rumput tinggi, pohon sesepuh berkain poleng, altar kartu, jembatan, dan reruntuhan. */
import * as THREE from "three";
import { rng } from "../textures";
import { buatAir, type Air } from "./air";
import { alam, tembus } from "./angin";
import { Bak, bahan } from "./bangun";
import { texBatang, texKayu, texTunggul } from "./cat";
import { ARAH, DEPAN, tinggi, type Halangan } from "./denah";
import * as H from "./denahHutan";
import type { Lahan } from "./denahHutan";
import { catHutan, texIlalang, texPapan, texPoleng } from "./hutanCat";
import type { Lod } from "./lod";
import { bahanBatu, bongkah, Kartu, kartuMaterial, kebun, RONA, type Rgb } from "./tanaman";

export const HIAS: Rgb[] = [RONA.hijau, RONA.teduh, RONA.zaitun, RONA.muda, RONA.kuning, RONA.hijau, RONA.teduh];
const V = THREE.Vector3, W = (x: number) => x + H.HX;
const HUTAN_: Lahan = H;
type Kebun = ReturnType<typeof kebun>;

/** gapura dari dua pohon muda yang saling merangkul: pintu antara kampung dan hutan. Jalannya searah x. */
export function gapura(K: Kebun, rintang: Halangan, grup: THREE.Object3D, x: number, z: number, kiri: boolean) {
  const y = tinggi(x, z), S = 1.12; K.daun.akar = [0, 0, -99];
  for (const s of [-1, 1]) {
    const dz = s * S; K.tabung([new V(x, y - 0.15, z + dz), new V(x + 0.12 * s, y + 1.2, z + dz * 1.08), new V(x - 0.06, y + 2.45, z + dz * 0.62), new V(x + 0.05 * s, y + 2.95, z - dz * 0.35), new V(x + 0.1, y + 2.8, z - dz * 0.95)], 0.2, 0.06, 7);
    K.gumpal(new V(x, y + 2.9, z + dz * 0.75), 0.72, 0.7, 20, s > 0 ? RONA.muda : RONA.hijau, K.lebar, 0.62, 0.8); K.gumpal(new V(x, y + 0.25, z + dz * 1.25), 0.42, 0.7, 11, RONA.zaitun, () => [K.rd() < 0.35 ? 3 : 1, K.rd() < 0.5 ? 0 : 1], 0.5, 0.8);
    rintang.tambahBulat(x, z + dz, 0.2);
  }
  K.gumpal(new V(x, y + 3.05, z), 0.6, 0.55, 14, RONA.kuning, K.lebar, 0.6, 0.8);
  // janur kuning menjuntai di tengah
  for (let i = -3; i <= 3; i++) for (let d = 0; d < 3 - Math.abs(i) * 0.6; d++) K.kartu(new V(x + 0.06, y + 2.62 - d * 0.2 - Math.abs(i) * 0.04, z + i * 0.2), 0.26, new V(0.4, 0.6, 0.6).normalize(), [1.5, 1.3, 0.62], [d % 2, 0], 1.6, 0.4);
  // papan nama di tepi jalan
  const bk = Bak.dari(texKayu()), px = x + (kiri ? 0.9 : -0.9), pz = z + S + 0.34, py = tinggi(px, pz); bk.balok([px, py + 0.45, pz], [0.09, 0.95, 0.09], 0.9); const tiang = bk.jala(bahan(texKayu())); grup.add(tiang);
  const papan = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.5, 0.05), [0, 1, 2, 3, 4, 5].map((i) => (i === 4 ? new THREE.MeshLambertMaterial({ map: texPapan(kiri), alphaTest: 0.5 }) : new THREE.MeshLambertMaterial({ color: "#5a3c2c", visible: i < 4 })))); papan.position.set(px + 0.03, py + 0.95, pz + 0.07); papan.rotation.set(-0.06, ARAH * 0.7, 0.03); papan.castShadow = true; grup.add(papan); rintang.tambahBulat(px, pz, 0.14);
}

/** bidang tanah: satu kisi, rapat di dalam map dan makin renggang di luar. Lukisannya mengulang tiga satuan terluar. */
export function bidang(H: Lahan = HUTAN_) {
  const W = (x: number) => x + H.HX, nx = Math.round((H.X1 - H.X0) * 2.85), nz = Math.round((H.Z1 - H.Z0) * 2.85);
  const garis = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / n), lipat = (t: number) => { const q = ((t % 6) + 6) % 6; return q < 3 ? q : 6 - q; };
  const gx = [...garis(H.X0 - 24, H.X0, 9), ...garis(H.X0, H.X1, nx), ...garis(H.X1, H.X1 + 24, 9), H.X1 + 24], gz = [...garis(H.Z0 - 24, H.Z0, 9), ...garis(H.Z0, H.Z1, nz), ...garis(H.Z1, H.Z1 + 24, 9), H.Z1 + 24], p: number[] = [], uv: number[] = [], id: number[] = [], n = gx.length;
  for (const z of gz) for (const x of gx) { p.push(W(x), H.dasar(x, z), z); const u = x < H.X0 ? H.X0 + lipat(H.X0 - x) : x > H.X1 ? H.X1 - lipat(x - H.X1) : x, w = z < H.Z0 ? H.Z0 + lipat(H.Z0 - z) : z > H.Z1 ? H.Z1 - lipat(z - H.Z1) : z; uv.push((u - H.X0) / (H.X1 - H.X0), 1 - (w - H.Z0) / (H.Z1 - H.Z0)); }
  for (let j = 0; j < gz.length - 1; j++) for (let i = 0; i < n - 1; i++) { const q = j * n + i; id.push(q, q + n, q + 1, q + 1, q + n, q + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); return g;
}

/** satu rumpun rumput tinggi, kalau di titik itu memang petaknya. */
export function ilalang(K: Kartu, cek: () => number, x: number, z: number, D: Lahan) {
  const k = D.rimbun(x, z); if (k <= 0.02) return; const X = x + D.HX;
  const h = (0.72 + Math.min(1, k * 3) * 0.42) * (0.86 + cek() * 0.3), w = 0.98 * (0.85 + cek() * 0.3), a = (cek() - 0.5) * 0.9 - ARAH, g = (0.78 + cek() * 0.2) * (0.86 + 0.16 * Math.sin(x * 1.1 + z * 0.8)) * D.gelapDepan(x, z);
  K.tambah(new V(X, tinggi(X, z) - 0.04, z), new V(Math.cos(a) * w, 0, Math.sin(a) * w), new V(-DEPAN.x * h * 0.2, h, -DEPAN.z * h * 0.2), new V(-0.15, 0.95, 0.35).normalize(), [g, g, g * 0.92], [Math.floor(cek() * 4), 0], 0.8);
}
/** tajuk jauh dari sedikit kartu besar, hanya menutup cakrawala. */
export function tajuk(K: Kebun, X: number, z: number, h: number, w: Rgb) { const y = tinggi(X, z); K.setanaman(X, z, h, () => { K.tabung([new V(X, y - 0.2, z), new V(X + 0.1, y + h * 0.3, z), new V(X, y + h * 0.55, z)], 0.32, 0.14, 5); K.gumpal(new V(X, y + h * 0.5, z), h * 0.32, 0.8, 12, [w[0] * 0.8, w[1] * 0.8, w[2] * 0.86], K.lebar, 2.5, 0.8); K.gumpal(new V(X, y + h * 0.78, z), h * 0.26, 0.8, 11, w, K.lebar, 2.4, 0.8); }); }

export interface IsiHutan { grup: THREE.Group; air: Air; kartuAltar: THREE.Vector3; jamur: THREE.Vector3[] }
export async function bangunHutan(rintang: Halangan, L: Lod, kamera: THREE.PerspectiveCamera, jeda: () => Promise<void>): Promise<IsiHutan> {
  const grup = new THREE.Group(), rumputGrup = new THREE.Group(), K = kebun(rintang, 4177, (z, x) => H.gelapDepan(x - H.HX, z)), { R, rd } = K, T = RONA, pohonDi: { x: number; z: number; r: number }[] = [];
  // jalan selatan dibuka belakangan: selama menanam ia dianggap tidak ada, supaya susunan hutan yang lama tidak bergeser
  H.SELATAN.aktif = false; const lorong = (X: number, z: number, r: number) => H.diSelatan(X - H.HX, z) < r;
  const kosong = (x: number, z: number, j: number, a: number, m = 0.5) => H.dekatJalan(x, z) > j && H.tepiAir(x, z) > a && [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]].every(([p, q]) => H.rimbun(x + p, z + q) <= 0) && H.pasir(x, z) < 0.1;
  const jauhDari = (x: number, z: number, r: number) => pohonDi.every((p) => Math.hypot(p.x - x, p.z - z) > r + p.r * 0.45);

  /* ---- pohon sesepuh: beringin tua berkain poleng ---- */
  { const { x: sx, z: sz } = H.SESEPUH, X = W(sx), y = tinggi(X, sz), v = (a: number, b: number, c: number) => new V(X + a, y + b, sz + c); pohonDi.push({ x: sx, z: sz, r: 5.4 });
    K.setanaman(X, sz, 11, () => {
      K.tabung([v(0, -0.3, 0), v(0.12, 1.8, 0.05), v(-0.1, 3.6, 0), v(0.1, 5.6, 0)], 1.02, 0.52, 14);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.3, r = R(2.0, 2.9), c = Math.cos(a), s = Math.sin(a), dy = tinggi(X + c * r, sz + s * r) - y; K.tabung([v(c * 0.5, 2.3 + R(-0.3, 0.5), s * 0.5), v(c * 1.0, 0.95, s * 1.0), v(c * r * 0.72, dy * 0.7 + 0.2, s * r * 0.72), v(c * r, dy - 0.12, s * r)], 0.2, 0.3, 6); }
      for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283 + 0.2, c = Math.cos(a), s = Math.sin(a), d = R(2.6, 3.5), h = R(6.2, 7.6); K.tabung([v(0, 4.2, 0), v(c * d * 0.45, h - 1.3, s * d * 0.45), v(c * d, h, s * d)], 0.34, 0.1, 6); K.gumpal(v(c * d, h + 0.5, s * d), R(1.9, 2.4), 0.72, 46, i % 2 ? T.hijau : T.zaitun, K.lebar, 1.25);
        for (let k = 0; k < 2; k++) { const e = d * R(0.45, 1.05), b = a + R(-0.35, 0.35), P = [Math.cos(b) * e, Math.sin(b) * e], L = R(1.4, 4.2); K.tabung([v(P[0], h - 0.2, P[1]), v(P[0] + 0.06, h - L * 0.5, P[1]), v(P[0] - 0.05, h - L, P[1] + 0.05)], 0.035, 0.018, 4); } }
      K.gumpal(v(0, 8.7, 0), 2.9, 0.62, 74, [T.muda[0], T.muda[1], T.muda[2]], K.lebar, 1.3); K.gumpal(v(0, 7.0, 0), 2.6, 0.6, 34, T.teduh, K.lebar, 1.25);
    });
    rintang.tambahBulat(X, sz, 1.45);
    const t = texPoleng(); t.repeat.set(5, 1); const kain = new THREE.Mesh(new THREE.CylinderGeometry(1.13, 1.24, 0.92, 26, 1, true), new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide })); kain.position.copy(v(0.08, 1.32, 0.04)); kain.castShadow = kain.receiveShadow = true;
    const sabuk = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.07, 6, 28).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: "#e8b23c" })); sabuk.position.copy(v(0.08, 1.42, 0.04)); sabuk.castShadow = true; grup.add(kain, sabuk); }

  /* ---- pohon di dalam dan di pinggir hutan ---- */
  const hias: Rgb[] = [T.hijau, T.teduh, T.zaitun, T.muda, T.kuning, T.hijau, T.teduh]; let ke = 0;
  for (let i = 0; i < 900 && ke < 27; i++) {
    const x = R(-20.5, 21), z = R(-12.4, 11.6), dalam = (x + z) * 0.7071; if (!kosong(x, z, 1.05, 1.2, 0.7) || Math.hypot(x - H.PINTU.x, z - H.PINTU.z) < 3.4 || Math.hypot(x - H.ALTAR.x, z - H.ALTAR.z) < 4 || Math.hypot(x - 10, z + 9) < 2.6 || dalam > 13) continue;
    const h = dalam > 6 ? R(4.4, 5.6) : R(5.6, 8.2), r = h * R(0.3, 0.36); if (!jauhDari(x, z, r * 0.75 + 0.7)) continue; ke++; pohonDi.push({ x, z, r }); K.pohon(W(x), z, h, r, i % 11 === 0 ? T.jingga : hias[ke % 7], 78 + Math.round(h * 6)); if (ke % 8 === 0) await jeda();
  }
  // dinding hutan di belakang dan di kiri: rapat, tinggi, sebagian cemara
  for (let i = 0; i < 700 && pohonDi.length < 76; i++) { const x = R(-29, 27), z = R(-19, 13); if (!(z < -12.6 || x < -21.6 || (x > 22.4 && z < -2.5)) || (x > 19 && Math.abs(z - 2) < 3) || H.tepiAir(x, z) < 1 || (x + z) * 0.7071 > 15) continue; const h = R(7.4, 10.5), r = h * R(0.25, 0.31); if (!jauhDari(x, z, r * 0.6 + 0.5)) continue; pohonDi.push({ x, z, r }); if (i % 3 === 0) K.cemara(W(x), z, h * 1.05, hias[i % 7], 62); else K.pohon(W(x), z, h, r, hias[(i + 2) % 7], 74, false); if (i % 12 === 0) await jeda(); }
  // rimba jauh: tajuk dari sedikit kartu besar, hanya menutup cakrawala
  for (let i = 0; i < 26; i++) tajuk(K, W(-40 + i * 2.9 + R(-0.8, 0.8)), -22.5 - (i % 3) * 4 + R(-1, 1), R(10, 14), hias[i % 5]);
  for (let i = 0; i < 18; i++) tajuk(K, W(-31.5 - (i % 3) * 4 + R(-1, 1)), -19 + i * 2.1, R(9, 13), hias[(i + 1) % 5]);
  for (let i = 0; i < 9; i++) tajuk(K, W(29 + (i % 3) * 3.6 + R(-0.6, 0.6)), -4.5 - i * 1.9, R(8, 11), hias[(i + 3) % 5]);
  await jeda();

  /* ---- semak: tepi jalan, tepi air, dan bingkai depan yang rendah ---- */
  for (let i = 0, n = 0; i < 900 && n < 46; i++) { const x = R(-20.5, 21), z = R(-12.2, 12.4); if (!kosong(x, z, 0.55, 0.5, 0.45) || !jauhDari(x, z, 0.4) || Math.hypot(x - H.PINTU.x, z - H.PINTU.z) < 2.2 || Math.hypot(x - H.ALTAR.x, z - H.ALTAR.z) < 2.4) continue; n++; K.semak(W(x), z, R(0.34, 0.66), hias[n % 7], (["daun", "runcing", "putih", "daun", "pink", "runcing"] as const)[n % 6]); }
  for (let i = 0, n = 0; i < 700 && n < 34; i++) { const x = R(-24, 31), z = R(-3, 25), d = (x + z) * 0.7071; if (!(z > 12.7 || x > 22.4) || d < 5 || d > 32 || (x > 20 && Math.abs(z - 2.2) < 1.7)) continue; n++; K.semak(W(x), z, R(0.7, 1.2), hias[n % 7], n % 5 === 0 ? "pink" : n % 4 === 0 ? "runcing" : "daun", false); }
  gapura(K, rintang, grup, W(20.0), 2.2, false);

  /* ---- rumput pendek, pakis, talas, dan bunga ---- */
  for (let i = 0, n = 0; i < 22000 && n < 6200; i++) { const x = R(-28, 30), z = R(-17, 22); if (H.pasir(x, z) > 0.4 || H.tepiAir(x, z) < 0.3 || (H.rimbun(x, z) > 0.12 && rd() < 0.75)) continue; const r = rd(), jenis = r < 0.78 ? Math.floor(rd() * 4) : r < 0.9 ? 7 : r < 0.94 ? 4 : r < 0.975 ? 6 : 11, pt = 0.5 + 0.5 * Math.sin(x * 0.9 + Math.sin(z * 0.7) * 1.6) * Math.cos(z * 0.8 + x * 0.23), g = R(0.62, 0.88) * (0.74 + pt * 0.42); n++; K.helai(W(x), z, jenis === 7 ? R(0.55, 0.95) : R(0.3, 0.55) * (0.8 + pt * 0.35), jenis, [g * 0.94, g, g * 0.92]); }
  for (let i = 0, n = 0; i < 3000 && n < 150; i++) { const x = R(-8, 4), z = R(-16, 8.4), a = H.tepiAir(x, z); if (a < -0.45 || a > 0.45 || H.dekatJalan(x, z) < 0.3 || Math.sin(x * 1.3 + z * 0.7) < -0.2) continue; n++; const jenis = a < 0 ? 8 : [9, 7, 9, 4][n % 4]; K.helai(W(x), z, jenis === 8 ? R(0.8, 1.2) : R(0.65, 1.05), jenis, [0.86, 0.9, 0.82]); }
  await jeda();

  /* ---- rumput tinggi ---- */
  const tinggiK = new Kartu(), cek = rng(991);
  for (const q of H.SEMAK) for (let i = 0; i < q.r * q.s * 58; i++) { const x = q.x + (cek() * 2 - 1) * q.r * 1.15, z = q.z + (cek() * 2 - 1) * q.s * 1.15; if (H.SEMAK.find((s) => Math.hypot((x - s.x) / s.r, (z - s.z) / s.s) < 1.15) !== q) continue; ilalang(tinggiK, cek, x, z, H); }
  tinggiK.buang((x, _, z) => lorong(x, z, 0.95)); rumputGrup.add(tinggiK.jala(kartuMaterial(texIlalang(), 4, 1, true), true, true, L));

  /* ---- batu ---- */
  const letak: [number, number, number][] = [[7.9, 5.6, 0.95], [8.7, 6.2, 0.5], [-12.6, -7.6, 1.1], [-11.6, -8.0, 0.6], [2.9, 6.6, 0.7], [-6.4, 7.9, 0.62], [12.7, -5.0, 0.9], [13.6, -5.5, 0.5], [-19.4, -3.6, 0.9]]; for (const [a, b, s] of letak) rintang.tambahBulat(W(a), b, s * 0.55);
  for (let i = 0, n = 0; i < 1600 && n < 74; i++) { const x = R(-8, 4), z = R(-17, 8.4), a = H.tepiAir(x, z); if (a < -0.5 || a > 0.28 || H.dekatJalan(x, z) < 0.35) continue; n++; letak.push([x, z, 0.14 + Math.pow(rd(), 2) * 0.6]); }
  for (let i = 0, n = 0; i < 600 && n < 60; i++) { const x = R(-21, 21), z = R(-12, 13); if (H.tepiAir(x, z) < 0.5 || H.dekatJalan(x, z) < 0.05) continue; n++; letak.push([x, z, 0.07 + Math.pow(rd(), 3) * 0.32]); }
  const mB = bahanBatu(), o = new THREE.Object3D(); ([[11, 0.72], [12, 0.58], [13, 0.86], [14, 0.66]] as const).forEach(([seed, gepeng], k) => grup.add(L.sebar([3, 1, 0].map((q) => bongkah(seed, gepeng, q)), mB, letak.filter((_, i) => i % 4 === k).map(([a, b, s]) => { o.position.set(W(a), tinggi(W(a), b) + s * 0.14, b); o.rotation.set(R(-0.16, 0.16), rd() * 6.3, R(-0.16, 0.16)); o.scale.set(s * R(1.35, 1.7), s * R(1.2, 1.5), s * R(1.25, 1.5)); if (lorong(W(a), b, 0.75 + s)) o.scale.setScalar(1e-3); o.updateMatrix(); const c = R(0.95, 1.35); return { m: o.matrix.clone(), c: new THREE.Color(c, c, c * R(0.92, 1.0)) }; }))));
  await jeda();

  /* ---- reruntuhan candi kecil dan altar kartu ---- */
  { const bk = new Bak(64, 64), b = (x: number, z: number, y: number, w: number, h: number, d: number, ry = 0, rz = 0, t = 1.05) => bk.balok([W(x), tinggi(W(x), z) + y, z], [w, h, d], t, [0, ry, rz]);
    const [rx, rz] = [10.3, -9.5]; b(rx, rz, 0.18, 3.0, 0.42, 1.5); b(rx - 0.1, rz - 0.1, 0.55, 2.4, 0.36, 1.1); b(rx - 0.95, rz - 0.1, 1.35, 0.52, 1.3, 0.6); b(rx + 0.8, rz - 0.1, 1.05, 0.52, 0.72, 0.6); b(rx + 0.95, rz - 0.05, 1.6, 0.5, 0.36, 0.56, 0.2, 0.06); b(rx - 0.95, rz - 0.1, 2.12, 0.74, 0.24, 0.8, 0.04); b(rx + 2.1, rz + 0.8, 0.16, 0.7, 0.5, 0.56, 0.6, 0.3); b(rx - 2.0, rz + 0.9, 0.14, 0.62, 0.44, 0.5, -0.5, -0.2); b(rx + 1.4, rz + 1.5, 0.1, 0.42, 0.3, 0.4, 1.1, 0.12); rintang.tambahKotak(W(rx), rz, 3.1, 1.6); rintang.tambahBulat(W(rx + 2.1), rz + 0.8, 0.4); rintang.tambahBulat(W(rx - 2), rz + 0.9, 0.36);
    const { x: ax, z: az } = H.ALTAR; b(ax, az, 0.12, 1.5, 0.3, 1.3); b(ax, az, 0.38, 1.12, 0.26, 0.95); b(ax, az, 0.72, 0.62, 0.46, 0.55); b(ax, az, 1.0, 0.9, 0.14, 0.76); rintang.tambahBulat(W(ax), az, 0.72);
    const jl = bk.jala(mB); grup.add(jl);
    // sesaji: piring daun dan bunga
    const sj = new THREE.Group(); for (const [q, c] of [[-0.42, "#e8567a"], [-0.2, "#f6c64a"], [0.24, "#fff2d8"], [0.44, "#e8567a"]] as const) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshLambertMaterial({ color: c, flatShading: true })); m.position.set(W(ax) + q, tinggi(W(ax), az) + 0.57, az + 0.42); sj.add(m); } grup.add(sj); }

  /* ---- jembatan papan, batang rebah, tunggul ---- */
  { const q = H.JEMBATAN, bk = Bak.dari(texKayu()), n = 10, cz = (q.z0 + q.z1) / 2; for (let i = 0; i < n; i++) { const x = q.x0 + ((i + 0.5) / n) * (q.x1 - q.x0), y = H.tinggi(x, cz), k = 0.6 * Math.cos((Math.PI * (i + 0.5)) / n) * 0.24; bk.balok([W(x), y - 0.05, cz + ((i * 7) % 3 - 1) * 0.03], [(q.x1 - q.x0) / n - 0.03, 0.09, q.z1 - q.z0 + 0.1], 0.92 + ((i * 5) % 4) * 0.06, [0, ((i * 3) % 3 - 1) * 0.02, k], undefined, 1, true); }
    for (const s of [q.z0 + 0.02, q.z1 - 0.02]) for (const t of [0.04, 0.5, 0.96]) { const x = q.x0 + t * (q.x1 - q.x0); bk.balok([W(x), H.tinggi(x, cz) + 0.18, s], [0.11, 0.86, 0.11], 0.84); }
    grup.add(bk.jala(alam(bahan(texKayu()), 0.34)));
    const rel: THREE.BufferGeometry[] = []; for (const s of [q.z0 + 0.02, q.z1 - 0.02]) rel.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0.04, 0.27, 0.5, 0.73, 0.96].map((t, i) => { const x = q.x0 + t * (q.x1 - q.x0); return new V(W(x), H.tinggi(x, cz) + 0.52 - (i % 2) * 0.07, s); })), 14, 0.03, 5)); const mt = new THREE.MeshLambertMaterial({ color: "#c9a468" }); for (const g of rel) { const m = new THREE.Mesh(g, mt); m.castShadow = true; grup.add(m); }
    const kulit = tembus(alam(bahan(texBatang()), 0.74)), ujung = new THREE.MeshLambertMaterial({ map: texTunggul(), alphaTest: 0.5 });
    const rebah = (x: number, z: number, r: number, L: number, a: number) => { const g = new THREE.CylinderGeometry(r * 0.86, r, L, 12, 6, true), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * L * 0.5); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1.2), 3)); const m = new THREE.Mesh(g, kulit), q = new THREE.Group(); m.castShadow = m.receiveShadow = true; q.add(m); for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CircleGeometry(s > 0 ? r * 0.86 : r, 12), ujung); c.position.y = (s * L) / 2; c.rotation.x = -s * Math.PI / 2; q.add(c); } q.rotation.set(0, a, Math.PI / 2, "YXZ"); q.position.set(W(x), tinggi(W(x), z) + r * 0.72, z); grup.add(q); for (let i = -2; i <= 2; i++) rintang.tambahBulat(W(x) + Math.cos(a) * i * L * 0.2, z - Math.sin(a) * i * L * 0.2, r * 0.95); };
    rebah(3.7, 4.7, 0.36, 3.0, 1.35); rebah(-12.4, 1.6, 0.42, 3.2, -0.25); rebah(17.2, 4.6, 0.3, 2.2, 0.4);
    for (const [x, z, r, h] of [[7.4, 7.6, 0.42, 0.55], [-6.0, -1.5, 0.36, 0.48], [13.4, 1.4, 0.4, 0.42], [-17.0, 8.8, 0.46, 0.6]] as const) { const g = new THREE.CylinderGeometry(r, r * 1.35, h, 12, 2, true); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1.15), 3)); const m = new THREE.Mesh(g, kulit), c = new THREE.Mesh(new THREE.CircleGeometry(r, 14).rotateX(-Math.PI / 2), ujung), y = tinggi(W(x), z); m.position.set(W(x), y + h / 2 - 0.05, z); c.position.set(W(x), y + h - 0.045, z); m.castShadow = m.receiveShadow = c.receiveShadow = true; grup.add(m, c); rintang.tambahBulat(W(x), z, r * 1.1); } }

  /* ---- jamur ---- */
  const jamur: THREE.Vector3[] = [];
  { const geo = (tudung: string, bintik: string, batang: string, rinci: number) => { const t = new THREE.SphereGeometry(0.5, rinci, Math.max(3, rinci >> 1), 0, 6.2832, 0, 1.62).scale(1, 0.72, 1).translate(0, 0.62, 0), b = new THREE.CylinderGeometry(0.13, 0.19, 0.66, Math.max(5, rinci >> 1), 1, true).translate(0, 0.33, 0), p: number[] = [], c: number[] = [], n: number[] = []; for (const [g, w] of [[t, tudung], [b, batang]] as const) { const q = g.toNonIndexed(), P = q.attributes.position, N = q.attributes.normal, w0 = new THREE.Color(w), w1 = new THREE.Color(bintik); for (let i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); const f = Math.floor(i / 3), z = g === t && (f * 7) % 11 < 2 ? w1 : w0, k = g === t ? 0.72 + 0.4 * Math.max(0, P.getY(i) - 0.5) * 1.8 : 0.8; c.push(z.r * k, z.g * k, z.b * k); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); return g; };
    const rumpun = (tudung: string, bintik: string, batang: string, pusat: [number, number][], n: number, s: number, pijar = 0) => { const isi: { m: THREE.Matrix4; c: THREE.Color }[] = []; for (const [a, b] of pusat) for (let i = 0; i < n; i++) { const x = a + R(-0.6, 0.6), z = b + R(-0.5, 0.5); if (H.dekatJalan(x, z) < 0.05 || H.tepiAir(x, z) < 0.3) continue; const q = s * R(0.55, 1.25); o.position.set(W(x), tinggi(W(x), z) - 0.02, z); o.rotation.set(R(-0.15, 0.15), rd() * 6, R(-0.15, 0.15)); o.scale.setScalar(q); o.updateMatrix(); isi.push({ m: o.matrix.clone(), c: new THREE.Color().setScalar(R(0.9, 1.15)) }); if (pijar) jamur.push(o.position.clone().setY(o.position.y + q * 0.7)); }
      grup.add(L.sebar([geo(tudung, bintik, batang, 10), geo(tudung, bintik, batang, 6)], new THREE.MeshLambertMaterial({ vertexColors: true, emissive: pijar ? new THREE.Color("#2fb89a") : undefined, emissiveIntensity: pijar }), isi)); };
    const dekatPohon = pohonDi.filter((p) => p.x > -20 && p.x < 20 && p.z > -12 && p.z < 12 && p.r < 5).map((p): [number, number] => [p.x + 0.7, p.z + 0.6]);
    rumpun("#d8472e", "#fff0d0", "#f4e6c4", dekatPohon.filter((_, i) => i % 4 === 0), 4, 0.3); rumpun("#b9834c", "#e8c48a", "#efe0bc", [...dekatPohon.filter((_, i) => i % 4 === 2), [3.2, 5.6], [-11.6, 2.3], [-13.4, 1.2]], 5, 0.24);
    rumpun("#7fe0c4", "#e8fff4", "#d8f0dc", [[-18.4, -5.0], [-14.2, -7.6], [-18.8, -7.6], [-16.8, -4.8], [8.4, -10.2], [12.6, -9.2]], 6, 0.26, 0.55); }

  K.daun.buang((x, y, z) => y < 1.9 && lorong(x, z, 1.25)); K.rumput.buang((x, _, z) => lorong(x, z, 0.8)); rintang.bulat = rintang.bulat.filter((b) => !lorong(b.x, b.z, b.r + 0.85)); H.SELATAN.aktif = true;
  K.selesai(grup, rumputGrup, L); rumputGrup.traverse((q) => q.layers.set(1)); await jeda();
  const tanah = await catHutan(rintang, pohonDi, jeda), mt = new THREE.MeshStandardMaterial({ map: tanah.map, normalMap: tanah.normal, normalScale: new THREE.Vector2(0.75, 0.75), roughness: 0.95 }), lantai = new THREE.Mesh(bidang(), mt); lantai.receiveShadow = true; grup.add(lantai, rumputGrup);
  const air = buatAir(kamera, { nama: "AirHutan", lx: W(-10), lz: -23, lw: 14, lh: 32, dasar: (x, z) => H.dasar(x - H.HX, z), darat: () => false, juram: [W(-7), -24], arus: "vec2(0.04, 0.5)", terjun: false, bidang: [13, 31, W(-3), -7.5] }); grup.add(air.grup);
  return { grup, air, kartuAltar: new V(W(H.ALTAR.x), tinggi(W(H.ALTAR.x), H.ALTAR.z) + 1.62, H.ALTAR.z), jamur };
}


/** Rumah panggung, warung, penggilingan, titian, gerbang, pagar, dan jemuran. Per bahan hanya satu jala untuk seluruh desa.
 * Kincir punya poros sendiri supaya putarannya tetap hidup. Rumah TIDAK pernah disembunyikan utuh: kalau menutupi pemain, yang menipis
 * hanya lubang kecil bertitik di depan pemain (`tembus(..., true)`). Letaknya di denah sudah dijaga supaya itu jarang terjadi. */
import * as THREE from "three";
import { rng, type Tex } from "../textures";
import { alam, tembus } from "./angin";
import { bahan, Bak } from "./bangun";
import { PPU, texBatik, texJendela, texKali, texKayu, texPintu } from "./cat";
import { texBambu, texGedek, texKertas, texRumbia } from "./bambuCat";
import type { Halangan } from "./denah";
import { dasar, GERBANG, HX, KINCIR, lantai, RUMAH, TITIAN } from "./denahBambu";

type P = [number, number, number];
const V = THREE.Vector3, atas = new V(0, 1, 0);
const letak = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);

/** Dari pangkal ke ujung. Ruas sepanjang 3/4 satuan, termasuk pada batang miring. */
export function buluh(bak: Bak, p: P, q: P, r: number, warna = 1, ujung = r) {
  const a = new V(...p), b = new V(...q), arah = b.clone().sub(a), h = arah.length();
  const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(atas, arah.normalize())).setPosition(a.lerp(b, 0.5));
  bak.bentuk(new THREE.CylinderGeometry(ujung, r, h, 7), m, warna, [1, h / 0.75]);
}

/** Empat bidang limasan yang melandai mendekati cucuran. UV serat tetap
 * tegak menuju bubungan, termasuk di kedua segitiga ujung. */
function limasan(bak: Bak, x: number, y: number, z: number, w: number, d: number, h: number, warna: number) {
  const ujung = w * 0.29;
  for (const s of [-1, 1]) for (const muka of [true, false]) {
    const p: number[] = [], uv: number[] = [], c: number[] = [];
    const titik = (i: number, j: number) => {
      const u = i / 4 - 1, t = j / 5;
      const a = muka ? (w / 2 + (ujung - w / 2) * t) * u : s * (w / 2 + (ujung - w / 2) * t);
      const b = (muka ? s : u) * d / 2 * (1 - t);
      const angkat = 0.19 * (muka ? u ** 4 : t + (1 - t) * u ** 4);
      p.push(x + a, y + h * (0.46 * t + 0.54 * t * t) + angkat, z + b);
      uv.push((muka ? a : b) * PPU / 96, t * Math.hypot(d / 2, h) * PPU / 64);
      const k = warna * (0.7 + 0.35 * t + 0.09 * Math.cos(i * 3.5 + s));
      c.push(k, k, k);
    };
    for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) {
      const maju = (muka ? s : -s) === 1, u = maju ? i : 8 - i, v = maju ? i + 1 : 7 - i;
      titik(u, j); titik(v, j); titik(v, j + 1);
      if (muka || j < 4) { titik(u, j); titik(v, j + 1); titik(u, j + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
    g.computeVertexNormals(); bak.tambah(g);
  }
  for (const s of [-1, 1]) {
    bak.balok([x, y - 0.06, z + s * (d / 2 - 0.08)], [w - 0.32, 0.24, 0.22], warna * 0.7);
    bak.balok([x + s * (w / 2 - 0.08), y - 0.06, z], [0.22, 0.24, d], warna * 0.7);
  }
}

export function bangunRumah(grup: THREE.Group, rintang: Halangan) {
  const rd = rng(6301), lampu: THREE.Vector3[] = [];
  const kayu = texKayu(41, 6), batu = texKali(), atap = texRumbia(), gedek = texGedek(), bambu = texBambu(false);
  const K = Bak.dari(kayu), B = Bak.dari(bambu), A = Bak.dari(atap), D = Bak.dari(gedek), S = Bak.dari(batu);
  const J = new Bak(31, 31), Pintu = new Bak(40, 62), L = new Bak(16, 16), kain = new Bak(40, 30), buah = new Bak(1, 1), Gentong = new Bak(1, 1);
  const panel = (bak: Bak, p: P, w: number, h: number, sudut = 0) =>
    bak.bentuk(new THREE.PlaneGeometry(w, h).rotateY(sudut), letak(...p));
  function lampion(x: number, y: number, z: number) {
    lampu.push(new V(x, y, z));
    L.bentuk(new THREE.CylinderGeometry(0.15, 0.145, 0.39, 8), letak(x, y, z));
    for (const s of [-1, 1]) K.balok([x, y + s * 0.212, z], [0.31, 0.052, 0.31], 0.64);
    B.balok([x, y + 0.35, z], [0.034, 0.3, 0.034], 0.65).balok([x, y - 0.32, z], [0.055, 0.17, 0.055]);
  }
  /** Bakul dengan bibir rotan dan tumpukan jeruk atau manggis. */
  function bakul(x: number, y: number, z: number, r: number, warna: string) {
    D.bentuk(new THREE.CylinderGeometry(r, r * 0.73, r, 10), letak(x, y + r / 2, z), 1.02, [r * 3, r * 0.5]);
    K.bentuk(new THREE.CylinderGeometry(r * 1.03, r * 1.02, 0.055, 10), letak(x, y + r, z), 0.88);
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4, l = r * 0.22 * Math.sqrt(i);
      const g = new THREE.IcosahedronGeometry(r * 0.28), c = new THREE.Color(warna).multiplyScalar(0.75 + rd() * 0.5);
      const v = new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3);
      for (let k = 0; k < v.count; k++) v.setXYZ(k, c.r, c.g, c.b);
      g.setAttribute("color", v); buah.tambah(g.translate(x + l * Math.cos(a), y + r * 1.48 - l * 0.52, z + l * Math.sin(a)));
    }
  }

  const semua = [K, B, A, D, S, J, Pintu, L, kain, buah];
  for (const rumah of RUMAH) {
    const { w, d, z, jenis, y } = rumah, x = HX + rumah.x, mulai = semua.map((b) => b.geos.length), lampu0 = lampu.length;
    const balai = jenis === "balai", warung = jenis === "warung";
    const kaki = y + (balai ? 0.61 : 0.43), bawah = kaki + (warung ? 1.98 : balai ? 2.75 : 2.35);
    const depan = z + d / 2, muka = depan - (balai ? 1.2 : 0.81), tinggi = balai ? 1.95 : warung ? 1.06 : 1.75;
    // balai bisa dimasuki: tangga dan tengah serambinya kosong, sisanya tetap padat
    if (balai) { rintang.tambahKotak(x, (z - d / 2 + muka) / 2, w, muka - z + d / 2); for (const s of [-1, 1]) rintang.tambahKotak(x + s * (w / 4 + 0.5), (muka + depan) / 2, w / 2 - 1, depan - muka); } else rintang.tambahKotak(x, z, w, d);
    K.balok([x, kaki - 0.12, z], [w, 0.24, d], 0.84);
    B.balok([x, kaki - 0.055, depan], [w, 0.12, 0.1], 0.93, [0, 0, 0], 0, 1, true);
    for (const s of [-1, 1]) {
      const X = x + s * (w / 2 - 0.19);
      for (const Z of [depan - 0.15, muka, z - d / 2 + 0.18]) {
        S.balok([X, y + 0.055, Z], [0.42, 0.52, 0.42], 0.89);
        buluh(B, [X, y + 0.21, Z], [X, bawah + 0.2, Z], 0.106, 0.9);
        for (const Y of [kaki + 0.12, bawah - 0.28]) K.bentuk(new THREE.CylinderGeometry(0.124, 0.124, 0.16, 8), letak(X, Y, Z), 0.6);
      }
      K.balok([X, bawah - 0.11, z], [0.17, 0.19, d + 0.88], 0.8);
      K.balok([x, bawah - 0.09, z + s * (d / 2 - 0.15)], [w + 0.8, 0.18, 0.18], 0.75);
      buluh(B, [X, bawah - 0.77, depan - 0.16], [X - s * 0.72, bawah - 0.1, depan - 0.16], 0.068);
      lampion(X - s * 0.47, bawah - 0.59, depan + 0.03);
    }
    if (warung) {
      D.balok([x, kaki + 0.41, depan - 0.36], [w - 0.5, 0.82, 0.57]);
      K.balok([x, kaki + 0.82, depan - 0.36], [w - 0.27, 0.1, 0.76]);
      for (let i = -2; i <= 2; i++) {
        bakul(x + i * 0.72, kaki + 0.87, depan - 0.27, 0.28, ["#8cb245", "#f79b23", "#b53b25", "#864370", "#ffbb2b"][i + 2]);
        panel(kain, [x + i * 0.66, bawah - 0.32, depan + 0.08], 0.64, 0.55);
      }
      for (let i = -1; i <= 1; i++) D.bentuk(new THREE.CylinderGeometry(0.39, 0.3, 0.84, 10), letak(x + i, kaki + 0.42, z - 0.87));
    } else {
      const dalam = muka - z + d / 2 - 0.18, tengah = muka - dalam / 2;
      D.balok([x, (kaki + bawah) / 2, tengah], [w - 0.36, bawah - kaki, dalam], jenis === "giling" ? 0.84 : 1);
      for (const Y of [kaki + 0.14, kaki + 0.68, bawah - 0.16]) {
        K.balok([x, Y, tengah], [w - 0.24, 0.1, dalam + 0.08], 0.76);
      }
      for (const s of [-1, 1]) {
        const X = x + s * (w / 4 + 0.14);
        panel(J, [X, kaki + 1.26, muka + 0.02], 0.92, 0.95);
        panel(J, [x + s * (w / 2 - 0.16), kaki + 1.26, tengah], 0.95, 0.95, s * Math.PI / 2);
        K.balok([x + s * 0.65, kaki + 1.02, muka + 0.05], [0.15, 2.1, 0.16], 0.84);
        for (let i = 0; i < 2; i++) buluh(B, [x + s * 1.05, kaki + 0.32 + i * 0.29, depan - 0.14], [x + s * (w / 2 - 0.15), kaki + 0.32 + i * 0.29, depan - 0.14], 0.051);
        K.balok([x + s * 1.05, kaki + 0.35, depan - 0.14], [0.115, 0.7, 0.115]);
      }
      panel(Pintu, [x, kaki + 0.98, muka + 0.04], 1.23, 1.96);
      K.balok([x, kaki + 2, muka + 0.07], [1.58, 0.16, 0.18], 0.72);
      if (balai) for (const s of [-1, 1]) panel(kain, [x + s * 1.74, bawah - 0.42, depan + 0.03], 1.13, 0.78);
      const n = balai ? 3 : 2;
      for (let i = 0; i < n; i++) K.balok([x, kaki - 0.24 - i * 0.18, depan + 0.16 + i * 0.31], [1.76, 0.16, 0.33], 1.25 - i * 0.14);
      if (!balai) rintang.tambahKotak(x, depan + n * 0.15, 1.8, n * 0.31);
    }
    const lebar = w + 1.48;
    limasan(A, x, bawah, z, lebar, d + 1.42, tinggi, warung ? 1.22 : balai ? 0.86 : 1);
    if (balai) limasan(A, x, bawah + 0.86, z, lebar * 0.83, d * 0.85, tinggi - 0.6, 1.12);
    const Y = bawah + tinggi + (balai ? 0.44 : 0.08), u = lebar * (balai ? 0.245 : 0.29);
    K.balok([x, Y, z], [u * 2, 0.21, 0.33], 0.7);
    buluh(B, [x - u, Y + 0.13, z], [x + u, Y + 0.13, z], 0.084, 0.96);
    for (const s of [-1, 1]) {
      const X = x + s * u;
      for (const dir of [-1, 1]) buluh(K, [X - s * 0.29, Y - 0.19, z + dir * 0.18], [X + s * 0.25, Y + 0.59, z - dir * 0.23], 0.082, 0.82, 0.044);
      buluh(B, [X - s * 0.19, Y + 0.06, z], [X + s * 0.41, Y + 0.37, z], 0.083);
    }
    // batu tapak dari tangga ke jalan, gentong air di sudut serambi
    if (!warung) { for (let i = 0; i < 3; i++) S.balok([x + Math.sin(i * 2.4) * 0.16, y + 0.02, depan + (balai ? 1.25 : 0.95) + i * 0.46], [0.62 - i * 0.05, 0.1, 0.36], 1.25, [0, i * 0.7, 0]);
      const gx = x + w / 2 + 0.36, gz = depan - 0.5; Gentong.bentuk(new THREE.LatheGeometry([[0, 0], [0.2, 0], [0.33, 0.22], [0.34, 0.42], [0.2, 0.6], [0.25, 0.68], [0.19, 0.68], [0.16, 0.56], [0, 0.55]].map(([a, b]) => new THREE.Vector2(a, b)), 11), letak(gx, y, gz)); rintang.tambahBulat(gx, gz, 0.3); }
    // seluruh rumah diserongkan sedikit mengelilingi tengahnya
    const serong = letak(x, 0, z).multiply(new THREE.Matrix4().makeRotationY(rumah.putar)).multiply(letak(-x, 0, -z));
    semua.forEach((b, i) => { for (let k = mulai[i]; k < b.geos.length; k++) b.geos[k].applyMatrix4(serong); }); for (let k = lampu0; k < lampu.length; k++) lampu[k].applyMatrix4(serong);
  }

  // Titian cembung searah z, palang diikat pada tiap pasangan tiang.
  const t = TITIAN, panjang = t.z1 - t.z0;
  for (let i = 0; i < 24; i++) {
    const z = t.z0 + (i + 0.5) * panjang / 24, a = Math.atan((lantai(z + 0.1) - lantai(z - 0.1)) * 5);
    K.balok([HX + t.x, lantai(z) - 0.069, z], [t.lebar + rd() * 0.09, 0.14, panjang / 24 / Math.cos(a) - 0.008], 1.08 + rd() * 0.36, [-a, 0, 0], rd() * 9, 0.84);
  }
  for (const s of [-1, 1]) for (let i = 0; i <= 5; i++) {
    const z = t.z0 + panjang * i / 5, x = HX + t.x + s * (t.lebar / 2 - 0.06), y = lantai(z), z1 = z + panjang / 5;
    buluh(B, [x, i % 2 ? y - 0.34 : -1.55, z], [x, y + 0.96, z], 0.084);
    for (const h of [0.39, 0.77]) {
      K.bentuk(new THREE.CylinderGeometry(0.11, 0.11, 0.13, 7), letak(x, y + h, z), 0.5);
      if (i < 5) buluh(B, [x, y + h, z], [x, lantai(z1) + h, z1], h * 0.045 + 0.029, 1.16);
    }
    if (i < 5) buluh(K, [x, y - 0.21, z], [x, lantai(z1) - 0.21, z1], 0.145, 0.8);
    if (!i || i === 5) {
      S.balok([x, dasar(x - HX, z) + 0.05, z], [0.43, 0.61, 0.43]);
      if (s < 0) { buluh(B, [x, y, z], [x, y + 1.98, z], 0.098); K.balok([x, y + 1.93, z], [0.78, 0.1, 0.16]); lampion(x - 0.31, y + 1.45, z); }
    }
  }
  // Gerbang utara: dua pasang tiang bambu dan palang ganda, dilewati dari atas ke bawah.
  const G = GERBANG, yg = dasar(G.x, G.z);
  for (const s of [-1, 1]) {
    const x = HX + G.x + s * G.w, z = G.z, y0 = Math.min(yg, dasar(G.x + s * G.w, z));
    S.balok([x, y0 + 0.14, z], [0.64, 0.6, 0.63]); rintang.tambahBulat(x, z, 0.38);
    for (const d of [-1, 1]) buluh(B, [x, y0 + 0.2, z + d * 0.21], [x + s * 0.22, yg + 3.5, z + d * 0.06], 0.119);
    for (const h of [0.6, 2.76, 3.14]) K.balok([x + s * h * 0.065, yg + h, z], [0.29, 0.14, 0.56 - 0.05 * h], 0.64);
    lampion(x - s * 0.28, yg + 2.37, z);
  }
  for (const h of [2.86, 3.27]) buluh(B, [HX + G.x - G.w - 0.72, yg + h, G.z], [HX + G.x + G.w + 0.72, yg + h, G.z], 0.113);
  // Pagar bambu rendah di bibir teras dan sisi jalan yang menghadap turunan.
  const pagar = (P: [number, number][]) => P.forEach(([u, z], i) => {
    const x = HX + u, y = dasar(u, z); buluh(B, [x, y - 0.2, z], [x, y + 0.66, z], 0.058, 0.9 + rd() * 0.3);
    if (i) { const [a, b] = P[i - 1], q = dasar(a, b); for (const h of [0.28, 0.54]) buluh(B, [HX + a, q + h, b], [x, y + h + rd() * 0.03, z], 0.036, 1.1); }
  });
  /** titik-titik di sepanjang garis, tiap `s` satuan. */
  const baris = (P: [number, number][], s: number) => { const o: [number, number][] = [P[0]]; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / s)); for (let k = 1; k <= n; k++) o.push([a + (c - a) * k / n, b + (d - b) * k / n]); } return o; };
  pagar(baris([[2.6, -9.25], [-1.6, -9.15], [-5.4, -9.25], [-7.5, -9.0]], 0.95)); pagar(baris([[10.3, -6.2], [10.6, -4.2], [9.7, -2.0]], 0.8));
  pagar(baris([[4.2, 1.7], [0.6, 1.75], [-3.6, 1.8], [-7.1, 1.75]], 0.95)); pagar(baris([[10.8, 3.6], [10.6, 6.0], [9.2, 7.9]], 0.85));
  pagar(baris([[4.6, 17.5], [2, 17.75], [-0.6, 17.8], [-3.4, 17.45]], 0.95));
  // Rak pengering bambu di tepi jalan.
  for (const [u, z] of [[-12.6, -11.9], [7.4, -14.9], [-6.2, 6.9], [3.4, -3.0]]) {
    const x = HX + u, y = dasar(u, z);
    for (const d of [-1, 1]) K.balok([x + d * 0.73, y + 0.18, z], [0.16, 0.49, 0.88]);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) {
      const Z = z + (i - 1.5 + j / 2) * 0.21, Y = y + 0.48 + j * 0.18;
      buluh(B, [x - 0.9 - rd() * 0.12, Y, Z], [x + 0.92 + rd() * 0.12, Y, Z], 0.104, 0.7 + rd() * 0.48);
    }
    rintang.tambahKotak(x, z, 2.0, 0.86);
  }
  // Jemuran kain di antara dua tiang.
  for (const [u, z, l] of [[-5.1, -12.2, 2.5], [-10.35, -1.5, 1.7]]) {
    const x = HX + u, y = dasar(u, z);
    for (const s of [-1, 1]) { buluh(B, [x + s * l / 2, y - 0.1, z], [x + s * l / 2, y + 1.72, z], 0.06); rintang.tambahBulat(x + s * l / 2, z, 0.12); }
    buluh(B, [x - l / 2 - 0.15, y + 1.62, z], [x + l / 2 + 0.15, y + 1.58, z], 0.034, 1.1);
    for (let i = 0; i < Math.round(l / 0.8); i++) panel(kain, [x - l / 2 + 0.5 + i * 0.78, y + 1.18, z + 0.02], 0.66, 0.86);
  }
  // Balai-balai untuk duduk memandang lembah.
  { const x = HX - 2.2, z = 16.6, y = dasar(-2.2, z); K.balok([x, y + 0.42, z], [1.7, 0.09, 0.72], 1.15); for (const a of [-1, 1]) for (const b of [-1, 1]) buluh(B, [x + a * 0.72, y - 0.1, z + b * 0.27], [x + a * 0.72, y + 0.4, z + b * 0.27], 0.06); rintang.tambahKotak(x, z, 1.7, 0.7); }

  const k = KINCIR, poros = new V(HX + k.x, k.y, k.z);
  buluh(K, [poros.x - 1.5, k.y, k.z], [poros.x + 0.6, k.y, k.z], 0.16);
  const roda = new Bak(64, 64);
  for (const s of [-1, 1]) {
    const x = s * 0.36;
    for (const r of [k.r - 0.14, k.r - 0.36]) roda.bentuk(new THREE.TorusGeometry(r, 0.073, 6, 28).rotateY(Math.PI / 2), letak(x, 0, 0), 2.22, [4, 0.24]);
    for (let i = 0; i < 14; i++) {
      const a = Math.PI * i / 7;
      roda.balok([x, 0.67 * Math.cos(a), 0.67 * Math.sin(a)], [0.095, 1.34, 0.095], 1.24, [a, 0, 0]);
      if (s > 0) roda.balok([0, (k.r - 0.1) * Math.cos(a), (k.r - 0.1) * Math.sin(a)], [0.9, 0.23, 0.11], 1.16, [a, 0, 0]);
    }
  }
  // Kepala pasak pada kedua sisi sumbu dan gelang pengikatnya.
  for (const s of [-1, 1]) {
    buluh(roda, [s * 0.29, 0, 0], [s * 0.5, 0, 0], 0.255, 1.65);
    buluh(roda, [s * 0.47, 0, 0], [s * 0.55, 0, 0], 0.196, 2.4);
  }
  const kincir = roda.jala(alam(bahan(kayu, { color: new THREE.Color(1.55, 1.32, 1.09) }), 0.2)); kincir.position.copy(poros); grup.add(kincir);
  const pasang = (bak: Bak, t: Tex, lumut: number, dua = false) =>
    grup.add(bak.jala(tembus(alam(bahan(t, { side: dua ? THREE.DoubleSide : THREE.FrontSide }), lumut), true)));
  pasang(K, kayu, 0.17); pasang(B, bambu, 0.075); pasang(A, atap, 0.11, true); pasang(D, gedek, 0.05);
  grup.add(S.jala(alam(bahan(batu), 0.34)), buah.jala(new THREE.MeshStandardMaterial({ vertexColors: true })), Gentong.jala(alam(new THREE.MeshStandardMaterial({ color: "#a8603c", roughness: 0.8, vertexColors: true }), 0.12)));
  const j = texJendela(), jendela = tembus(new THREE.MeshStandardMaterial({ map: j.map, emissiveMap: j.nyala, emissive: 0xffffff }), true);
  const kertas = texKertas(), nyala = tembus(new THREE.MeshStandardMaterial({ map: kertas, emissiveMap: kertas, emissive: "#fff3c8" }), true);
  grup.add(J.jala(jendela, false), L.jala(nyala, false), Pintu.jala(tembus(new THREE.MeshStandardMaterial({ map: texPintu() }), true), false),
    kain.jala(tembus(new THREE.MeshStandardMaterial({ map: texBatik(0), side: THREE.DoubleSide, alphaTest: 0.48 }), true)));
  return { kincir, lampu, jendela, nyala };
}

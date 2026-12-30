/** KEDIPA, cheetah petir. Untuk sekarang hanya siluet cahayanya: badan dari cahaya listrik, dua taring yang keluar dari mulut, dan ekor berbentuk petir. Tutul dan warna aslinya sengaja belum ada karena di cerita belum ada yang pernah melihatnya jelas.
 *  +Z ke depan, +X sisi kiri badannya, Y = 0 di telapak. Kaki dihitung mundur dari letak telapaknya, jadi pijakannya selalu tepat. */
import * as THREE from "three";
import { acak, antara, jepit, Jaring, Lembaran, Satwa, satuan, silang, type Bahan, type Info, type V3 } from "./satwa";

const RAD = Math.PI / 180, sisi = [1, -1] as const;
const BAHAN: Record<string, Bahan> = {
  bayang: { w: ["#d97a10", "#f09a1c", "#ffb82c", "#ffcd44", "#ffdd66", "#ffea90", "#fff4bc", "#fffbe4"], tepi: "#ff9d14", nyala: 1 },
  petir: { w: ["#f09a1c", "#ffb82c", "#ffcd44", "#ffe070", "#fff0a8", "#fffad8", "#ffffff", "#ffffff"], tepi: "#ff9d14", nyala: 1 },
  taring: { w: ["#e8b850", "#f6d684", "#ffe9b0", "#fff4d2", "#fffae8", "#ffffff", "#ffffff", "#ffffff"], tepi: "#e87808", nyala: 1 },
};
const B = Object.fromEntries(Object.keys(BAHAN).map((n, i) => [n, i])) as Record<keyof typeof BAHAN, number>;
const POLA = { badan: 0, petir: 1, cabang: 2, terang: 3 };
const CAT = /* glsl */ `
if (pola == ${POLA.badan}) { // cahaya paling panas di tengah badan, keemasan di pinggirnya; arusnya merambat dari pundak ke pinggul
  float arus = ns(vec2(gl_FragCoord.x * 0.035 - uT * 9.0, gl_FragCoord.y * 0.06 + floor(uT * 14.0) * 3.1)); t = 1.0 + n.z * n.z * 3.4 + (arus - 0.45) * 3.0 * (0.5 + uA.x * 0.5) - vI.z * 2.4; garis = 0.0; }
else if (pola == ${POLA.petir}) { float a = abs(u); t = a < 0.3 ? 7.0 : a < 0.66 ? 4.4 : 2.6; t += uA.x * 0.6;  garis = 0.0; }
else if (pola == ${POLA.cabang}) { t = abs(u) < 0.5 ? 6.0 : 4.0; if (hs(floor(uT * 17.0) + vI.y * 3.7) > 0.45 + uA.x * 0.45) discard; }
else { t = 5.4 + c; garis = vI.z; }
`;

/* ---------- sikap ---------- */
/** d* dada, p* pinggul, h* kepala terhadap dada; f* telapak depan, b* telapak belakang (y, z); tu* kemiringan tumit; ea/el arah pangkal dan lengkung ekor; rp condong seluruh badan. Sudut dalam derajat. */
const TEGAK = { dy: 0.69, dz: 0.33, dp: 4, py: 0.7, pz: -0.4, pp: 2, hy: 0.2, hz: 0.37, hp: 6, hw: 0, hr: 0, rg: 0.2, f1y: 0.03, f1z: 0.17, f2y: 0.03, f2z: 0.33, b1y: 0.03, b1z: -0.4, b2y: 0.03, b2z: -0.2, tu1: 20, tu2: 30, tp: 0, ea: 8, el: 100, rp: 0, isi: 0.2 };
type Sikap = typeof TEGAK;
const SIKAP: Record<string, { laju: number; s: Partial<Sikap> }> = {
  idle: { laju: 12, s: {} },
  // merunduk mengumpulkan listrik: dada turun, pinggul tertahan tinggi, ekor berdiri
  jongkok: { laju: 24, s: { dy: 0.4, dz: 0.34, dp: -8, py: 0.56, pz: -0.4, pp: 16, hy: 0.06, hz: 0.42, hp: 0, rg: 0.5, f1z: 0.2, f2z: 0.46, b1z: -0.34, b2z: -0.12, tu1: 44, tu2: 48, ea: 48, el: 62, isi: 1 } },
  // terentang penuh di udara: khas cheetah, keempat kaki jauh dari badan
  lontar: { laju: 60, s: { dy: 0.86, dz: 0.4, dp: 4, py: 0.8, pz: -0.52, pp: 12, hy: 0.15, hz: 0.4, hp: 4, rg: 1, f1y: 0.92, f1z: 1.2, f2y: 0.62, f2z: 1.12, b1y: 0.5, b1z: -1.36, b2y: 0.74, b2z: -1.32, tu1: -68, tu2: -80, tp: 1, ea: 4, el: 34, isi: 1 } },
  // punggung melengkung, kaki belakang menyusul ke depan
  lipat: { laju: 22, s: { dy: 0.7, dz: 0.27, dp: 26, py: 0.78, pz: -0.32, pp: -34, hy: 0.08, hz: 0.4, hp: 14, rg: 0.6, f1y: 0.16, f1z: 0.62, f2y: 0.06, f2z: 0.5, b1y: 0.3, b1z: 0.2, b2y: 0.22, b2z: 0.02, tu1: 36, tu2: 40, tp: 0.45, ea: 34, el: 60, isi: 0.8 } },
  // berdiri di puncak batu dan menoleh
  tatap: { laju: 9, s: { hy: 0.24, hz: 0.36, hp: 10, rg: 0.85, ea: 10, el: 112, isi: 1 } },
};
const NS = Object.keys(TEGAK) as (keyof Sikap)[];

/* ---------- badan ---------- */
const enum Tl { model, dada, pinggul, perut, leher, kepala, rahang, L0 }
/** tiap kaki tiga ruas dan satu telapak (ruas ke-3); urutannya depan kiri, depan kanan, belakang kiri, belakang kanan. */
const DEPAN = [0.34, 0.4], BLK = [0.36, 0.36, 0.2], tl = (kaki: number, ruas: number) => Tl.L0 + kaki * 4 + ruas, N_TULANG = Tl.L0 + 16;
/** tabung lonjong lewat titik-titik di sumbu -Y; R = [samping, muka-belakang]. */
function pipa(j: Jaring, P: [y: number, rx: number, rz: number, z?: number][], i: Info, tulang: number, segi = 12) {
  const o = j.banyak; for (const [y, rx, rz, z = 0] of P) for (let k = 0; k <= segi; k++) { const a = (k / segi) * Math.PI * 2, n = satuan([Math.sin(a) / rx, 0, Math.cos(a) / rz]); j.titik([Math.sin(a) * rx, y, z + Math.cos(a) * rz], n, 0, 0, i, tulang); }
  for (let q = 0; q < P.length - 1; q++) for (let k = 0; k < segi; k++) { const a = o + q * (segi + 1) + k, b = a + segi + 1; j.idx.push(a, b, a + 1, a + 1, b, b + 1); }
}
function badan() {
  const j = new Jaring(), I = (bagian: number, geser = 0): Info => ({ bahan: B.bayang, bagian, geser, pola: POLA.badan }), nyala = (bahan: number, bagian: number, garis: number): Info => ({ bahan, bagian, geser: garis, pola: POLA.terang });
  // dada dalam, pinggang ramping, pinggul berotot
  j.elips([0, -0.02, 0], [0.15, 0.2, 0.28], I(1), Tl.dada); j.elips([0, 0.1, -0.05], [0.11, 0.13, 0.18], I(1), Tl.dada); j.elips([0, 0.01, 0], [0.14, 0.165, 0.23], I(1), Tl.pinggul); pipa(j, [[0, 0.13, 0.175], [-0.3, 0.118, 0.155], [-0.64, 0.1, 0.118], [-1, 0.12, 0.145]], I(1), Tl.perut, 14);
  pipa(j, [[0, 0.11, 0.145], [-0.5, 0.09, 0.115], [-1, 0.08, 0.092]], I(1), Tl.leher);
  // kepala cheetah: kecil, bulat, moncong pendek, telinga kecil membulat
  j.elips([0, 0, 0], [0.112, 0.108, 0.12], I(2), Tl.kepala); j.elips([0, -0.028, 0.105], [0.07, 0.056, 0.07], I(2, 0.5), Tl.kepala); j.elips([0, 0.0, 0.168], [0.028, 0.022, 0.018], I(2, 1), Tl.kepala); j.elips([0, -0.07, 0.085], [0.045, 0.024, 0.075], I(2, 0.3), Tl.rahang);
  for (const d of sisi) {
    j.elips([0.084 * d, 0.092, -0.03], [0.042, 0.044, 0.024], I(2, 0.6), Tl.kepala, 12, 8);
    j.elips([0.07 * d, 0.022, 0.082], [0.026, 0.017, 0.032], nyala(B.taring, 9, 0), Tl.kepala, 10, 6);
    // taring atas panjang, keluar melewati rahang bawah
    j.kristal([[0.036 * d, -0.045, 0.145], [0.041 * d, -0.115, 0.158], [0.04 * d, -0.19, 0.142], [0.037 * d, -0.255, 0.108]], [0.02, 0.019, 0.013, 0.001], nyala(B.taring, 10, 0), Tl.kepala, 5);
    j.kristal([[0.03 * d, -0.06, 0.135], [0.031 * d, -0.02, 0.145]], [0.01, 0.001], nyala(B.taring, 10, 0), Tl.rahang, 4);
  }
  // surai tengkuk berdiri kena listrik, makin ke pinggul makin pendek
  for (let i = 0; i < 5; i++) { const u = i / 4; j.kristal([[0, 0.03, -0.05 - u * 0.05], [0, 0.03 + 0.02, -0.15 - u * 0.1]].map(([x, y, z]): V3 => [x, -0.1 - u * 0.75, z]) as V3[], [0.032, 0.001], I(3, 0.8), Tl.leher, 4); }
  for (let i = 0; i < 4; i++) { const z = 0.12 - i * 0.11; j.kristal([[0, 0.17 - i * 0.008, z], [0, 0.29 - i * 0.022, z - 0.13]], [0.034, 0.001], I(3, 0.8), Tl.dada, 4); }
  for (let k = 0; k < 4; k++) {
    const jauh = k % 2 ? 0.5 : 0, b = 4 + k, i = I(b, jauh), depan = k < 2, kaki = (r: number) => { j.elips([0, 0.012, 0.035], [0.054, 0.04, 0.085], i, tl(k, r), 14, 8); for (const x of [-0.03, 0, 0.03]) j.elips([x, 0.002, 0.102], [0.018, 0.022, 0.026], i, tl(k, r), 8, 6); };
    if (depan) { j.elips([0, -0.02, -0.01], [0.07, 0.15, 0.12], i, tl(k, 0)); pipa(j, [[0.02, 0.062, 0.108], [-0.18, 0.056, 0.08], [-DEPAN[0], 0.045, 0.056]], i, tl(k, 0)); j.elips([0, 0, 0], [0.045, 0.054, 0.056], i, tl(k, 1), 12, 8); pipa(j, [[0, 0.045, 0.055], [-0.13, 0.042, 0.05], [-0.31, 0.034, 0.037], [-DEPAN[1], 0.036, 0.038]], i, tl(k, 1)); kaki(3); }
    else { j.elips([0, -0.06, 0.01], [0.085, 0.19, 0.155], i, tl(k, 0)); pipa(j, [[0, 0.08, 0.145], [-0.2, 0.07, 0.108], [-BLK[0], 0.05, 0.064]], i, tl(k, 0)); j.elips([0, 0, 0], [0.05, 0.06, 0.064], i, tl(k, 1), 12, 8); pipa(j, [[0, 0.05, 0.064], [-0.12, 0.047, 0.058], [-BLK[1], 0.032, 0.035]], i, tl(k, 1)); j.elips([0, 0, -0.008], [0.035, 0.042, 0.042], i, tl(k, 2), 12, 8); pipa(j, [[0, 0.033, 0.036], [-BLK[2], 0.034, 0.036]], i, tl(k, 2)); kaki(3); }
  }
  return j.geometri();
}

/* ---------- ekor petir ---------- */
/** ruas berpatah: lebar di pangkal, menyempit di patahan, seperti gambar petir. */
const RUAS: [panjang: number, sudut: number, lebar: number][] = [[0.4, 30, 0.052], [0.27, -86, 0.05], [0.46, 34, 0.05], [0.29, -90, 0.046], [0.44, 32, 0.042], [0.25, -88, 0.036], [0.42, 26, 0.032]], CABANG = 5;
function ekor() { const L = new Lembaran(), i = (bagian: number, pola: number): Info => ({ bahan: B.petir, bagian, pola }), pangkal = L.pita({ bahan: B.bayang, bagian: 1, pola: POLA.badan }, 5), ruas = RUAS.map((_, k) => L.pita(i(20 + (k % 2), POLA.petir), 4)), cabang = Array.from({ length: CABANG }, (_, k) => L.pita(i(30 + k, POLA.cabang), 4)); return { L, pangkal, ruas, cabang, geo: L.jadi() }; }

export class Kedipa extends Satwa {
  private e: ReturnType<typeof ekor>; private kini: Sikap = { ...TEGAK }; /** arah kepala terhadap badan (derajat), diatur adegan. */ toleh = 0; private th = 0;
  constructor(r: THREE.WebGLRenderer) { const e = ekor(); super(r, { w: 340, h: 270, ox: 170, oy: 190, ppu: 64, besar: 1 }, Object.values(BAHAN), N_TULANG, CAT, [badan(), e.geo], Object.fromEntries(Object.keys(SIKAP).map((n) => [n, { count: 8, fps: 8, loop: true }]))); this.e = e; }
  /** langsung ke sikapnya tanpa peralihan: dipakai saat ia muncul dari kilat. */
  sentak(nama: string, rp = 0) { this.kini = { ...TEGAK, ...SIKAP[nama].s, rp }; this.condong = rp; }
  condong = 0;
  pose(nama: string, _t: number, dt: number) {
    this.T += dt; const S = SIKAP[nama] ?? SIKAP.idle, k = 1 - Math.exp(-dt * S.laju), q = { ...TEGAK, ...S.s, rp: this.condong }, o = this.kini; for (const n of NS) o[n] += (q[n] - o[n]) * k; this.th += (this.toleh - this.th) * (1 - Math.exp(-dt * 11)); this.bangun();
  }
  private bangun() {
    const p = this.kini, T = this.T, { tulang: M, angka } = this.R, q = new THREE.Matrix4(), e = new THREE.Euler(), R0 = new THREE.Matrix4(), gemetar = p.isi * 0.006 * Math.sin(T * 71);
    M[0].identity(); R0.makeTranslation(0, 0.6, 0).multiply(q.makeRotationX(-p.rp * RAD)).multiply(q.makeTranslation(0, -0.6, 0));
    const sendi = (o: THREE.Matrix4, x: number, y: number, z: number, rx: number, ry = 0, rz = 0, sy = 1) => o.copy(R0).multiply(q.makeTranslation(x, y, z)).multiply(q.makeRotationFromEuler(e.set(rx, ry, rz, "YXZ"))).multiply(q.makeScale(1, sy, 1));
    /** batang yang arah -Y-nya menuju titik tujuan. */
    const ke = (o: THREE.Matrix4, x: number, a: [number, number], b: [number, number], panjang?: number) => sendi(o, x, a[0], a[1], Math.atan2(a[1] - b[1], a[0] - b[0]), 0, 0, panjang ?? 1), putar = (c: [number, number], y: number, z: number, d: number): [number, number] => { const s = Math.sin(d * RAD), k = Math.cos(d * RAD); return [c[0] + y * k + z * s, c[1] + z * k - y * s]; };
    const napas = Math.sin(T * 5) * 0.006, D: [number, number] = [p.dy + napas + gemetar, p.dz], P: [number, number] = [p.py + napas * 0.5 - gemetar, p.pz];
    sendi(M[Tl.dada], 0, D[0], D[1], -p.dp * RAD); sendi(M[Tl.pinggul], 0, P[0], P[1], -p.pp * RAD); ke(M[Tl.perut], 0, D, P, Math.hypot(D[0] - P[0], D[1] - P[1]));
    const tengkuk = putar(D, 0.09, 0.12, p.dp), H: [number, number] = [D[0] + p.hy, D[1] + p.hz]; ke(M[Tl.leher], 0, tengkuk, H, Math.hypot(H[0] - tengkuk[0], H[1] - tengkuk[1]));
    sendi(M[Tl.kepala], 0, H[0] + 0.02, H[1] + 0.03, p.hp * RAD, (p.hw + this.th) * RAD, p.hr * RAD); M[Tl.rahang].copy(M[Tl.kepala]).multiply(q.makeTranslation(0, -0.04, 0.02)).multiply(q.makeRotationX(p.rg * 26 * RAD)).multiply(q.makeTranslation(0, 0.04, -0.02));
    // dua ruas atas dihitung mundur dari telapak; lutut belakang menekuk ke depan, siku depan ke belakang
    const tekuk = (a: [number, number], b: [number, number], l1: number, l2: number, arah: number): [[number, number], [number, number]] => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = jepit(L, Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.004), uy = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, m = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - m * m)) * arah; return [[a[0] + uy * m + uz * h, a[1] + uz * m - uy * h], [a[0] + uy * d, a[1] + uz * d]]; };
    /** telapak rata di pijakan; di udara jarinya terjulai searah kakinya. */
    const alas = (o: THREE.Matrix4, x: number, t: [number, number], s: [number, number]) => sendi(o, x, t[0], t[1], p.tp * jepit(Math.atan2(s[0] - t[0], t[1] - s[1]), -0.9, 2.5));
    for (let k = 0; k < 4; k++) {
      const d = sisi[k % 2], depan = k < 2;
      if (depan) { const a = putar(D, -0.02, 0.07, p.dp), [s, t] = tekuk(a, k ? [p.f2y, p.f2z] : [p.f1y, p.f1z], DEPAN[0], DEPAN[1], -1); ke(M[tl(k, 0)], 0.105 * d, a, s); ke(M[tl(k, 1)], 0.1 * d, s, t); alas(M[tl(k, 3)], 0.1 * d, t, s); }
      else { const a = putar(P, 0, -0.03, p.pp), f: [number, number] = k === 3 ? [p.b2y, p.b2z] : [p.b1y, p.b1z], tu = (k === 3 ? p.tu2 : p.tu1) * RAD, m: [number, number] = [f[0] + Math.cos(tu) * BLK[2], f[1] - Math.sin(tu) * BLK[2]], [s, t] = tekuk(a, m, BLK[0], BLK[1], 1); ke(M[tl(k, 0)], 0.1 * d, a, s); ke(M[tl(k, 1)], 0.096 * d, s, t); const j: [number, number] = [t[0] - Math.cos(tu) * BLK[2], t[1] + Math.sin(tu) * BLK[2]]; ke(M[tl(k, 2)], 0.092 * d, t, j); alas(M[tl(k, 3)], 0.092 * d, j, t); }
    }
    angka.set(p.isi, 0, 0, 0);
    // ekor: patahannya tetap, tetapi tiap sepersekian detik bergeser sedikit seperti busur listrik
    const { L, pangkal, ruas, cabang } = this.e, m = R0.elements, W = (a: V3): V3 => [m[0] * a[0] + m[4] * a[1] + m[8] * a[2] + m[12], m[1] * a[0] + m[5] * a[1] + m[9] * a[2] + m[13], m[2] * a[0] + m[6] * a[1] + m[10] * a[2] + m[14]], f = Math.floor(T * 15), g = (i: number, k: number) => (acak(f * 1.31 + i * 7.7) - 0.5) * k * (0.5 + p.isi);
    const pg = putar(P, 0.07, -0.16, p.pp), arah = (u: number) => (p.ea + p.el * u + Math.sin(T * 2.6 - u * 2) * 7) * RAD, A: V3 = [0, pg[0], pg[1]], a0 = arah(0), ujung: V3 = [0, A[1] + Math.sin(a0) * 0.24, A[2] - Math.cos(a0) * 0.24]; L.aturPita(pangkal, Array.from({ length: 5 }, (_, i) => W([0, antara(A[1], ujung[1], i / 4), antara(A[2], ujung[2], i / 4)])), (u) => 0.05 - 0.012 * u);
    const titik: V3[] = [ujung]; let c = ujung; RUAS.forEach(([l, s], i) => { const a = arah((i + 1) / RUAS.length) + (s + g(i, 26)) * RAD, lp = l * (1 + g(i + 20, 0.24)); c = [c[0] + (i % 2 ? -1 : 1) * 0.06 * l + g(i + 40, 0.04), c[1] + Math.sin(a) * lp, c[2] - Math.cos(a) * lp]; titik.push(c); });
    ruas.forEach((id, i) => { const a = titik[i], b = titik[i + 1], w = RUAS[i][2] * (1 + p.isi * 0.14), n = satuan([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), x = (t: number): V3 => W([a[0] + (b[0] - a[0]) * t + n[0] * (t - 0.5) * 0.045, a[1] + (b[1] - a[1]) * t + n[1] * (t - 0.5) * 0.045, a[2] + (b[2] - a[2]) * t + n[2] * (t - 0.5) * 0.045]); L.aturPita(id, [x(0), x(0.33), x(0.66), x(1)], (t) => (i === RUAS.length - 1 ? w * (1 - t) + 0.002 : i % 2 ? w * (0.82 + 0.3 * Math.sin(t * Math.PI)) : w * (1 - 0.42 * t))); });
    cabang.forEach((id, i) => { const a = titik[1 + ((i * 2 + f) % (RUAS.length - 1))], s = acak(f + i * 13.1) * 6.283, l = 0.16 + 0.2 * acak(f * 0.7 + i), n: V3 = [0.2 * (acak(f + i) - 0.5), Math.sin(s), Math.cos(s)], y = silang(n, [1, 0, 0]), P: V3[] = [0, 1, 2, 3].map((k) => { const z = k === 1 ? 0.05 : k === 2 ? -0.05 : 0; return W([a[0] + n[0] * l * (k / 3), a[1] + n[1] * l * (k / 3) + y[1] * z, a[2] + n[2] * l * (k / 3) + y[2] * z]); }); L.aturPita(id, P, (t) => 0.017 * (1 - t) + 0.003); });
    L.selesai();
  }
}

/**
 * Badannya di layar: bukan benda, tetapi garis-garis cahaya. Bagian depan paling utuh, ke belakang makin terurai menjadi seretan searah lajunya.
 * `uArah` = lajunya di layar (piksel badan), `uUtuh` 0..1 = seberapa banyak bentuknya terbaca, `uK` = terangnya. Ditempel di mesh Actor-nya; badan aslinya disembunyikan lewat uDissolve.
 */
export function cahayaKedipa(k: Kedipa) {
  const { w, h, ox, oy, ppu } = k.meta, u = { map: { value: k.color }, uArah: { value: new THREE.Vector2(1, 0) }, uK: { value: 1 }, uT: { value: 0 }, uUtuh: { value: 0.4 } }, pinggir = 200, W = w + pinggir * 2, H = h + pinggir * 2;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W / ppu, H / ppu).translate((w / 2 - ox) / ppu, (oy - h / 2) / ppu, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u,
    vertexShader: `varying vec2 q; void main(){ q = uv * vec2(${W}.0, ${H}.0) - ${pinggir}.0; vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; vec4 d = projectionMatrix * (m + vec4(0.0, 0.0, 0.25, 0.0)); gl_Position.z = d.z / d.w * gl_Position.w; }`,
    fragmentShader: `varying vec2 q; uniform sampler2D map; uniform vec2 uArah; uniform float uK, uT, uUtuh; const vec2 Z = vec2(${w}.0, ${h}.0);
      vec4 S(vec2 p){ return p.x < 0.0 || p.y < 0.0 || p.x > Z.x || p.y > Z.y ? vec4(0.0) : texture2D(map, (floor(p) + 0.5) / Z); } float A(vec2 p){ return step(0.5, S(p).a); }
      float h2(vec2 x){ return fract(sin(dot(x, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        vec2 p = floor(q) + 0.5; float L = length(uArah), cepat = smoothstep(6.0, 60.0, L); vec2 d = L > 1.0 ? uArah / L : vec2(1.0, 0.0), n = vec2(-d.y, d.x), a = vec2(dot(p, d), dot(p, n));
        // plasma: mengalir ke belakang searah laju, memanjang saat cepat, menggeliat saat diam
        vec2 alir = vec2(a.x * mix(0.07, 0.022, cepat) + uT * mix(1.5, 9.0, cepat), a.y * mix(0.07, 0.13, cepat)); float w1 = n2(alir), w2 = n2(alir * 2.3 + vec2(uT * 3.0, 7.0)), awan = w1 * 0.65 + w2 * 0.35, depan = clamp(dot(p - vec2(${ox}.0, ${h - oy + 36}.0), d) / 80.0, -1.0, 1.0);
        float urat = max(1.0 - abs(w1 - 0.5) * 16.0, 1.0 - abs(w2 - 0.5) * 11.0);
        vec3 c = vec3(0.0); vec4 b = S(p); float ada = step(0.5, b.a), utuh = mix(uUtuh, 1.0, smoothstep(-0.2, 1.0, depan) * 0.6), tampak = smoothstep(-0.1, 0.12, utuh - awan * 0.95);
        // bentuknya kabur: rata-rata badan di sepanjang arah laju, jadi tidak ada garis tepi; yang tajam hanya urat listriknya
        float rapat = 0.0, jauh = mix(4.0, 13.0, cepat); for (int i = -4; i <= 4; i++) { float f = float(i) / 4.0; rapat += A(p + d * f * jauh + n * sin(f * 9.0 + uT * 31.0) * 3.5); } rapat /= 9.0;
        // helai cahaya searah laju: terang di helainya, bening di sela-selanya
        float helai = n2(vec2(a.x * 0.012 + uT * 8.0, a.y * 0.42)) * 0.6 + n2(vec2(a.x * 0.02 + uT * 13.0, a.y * 0.95 + 5.0)) * 0.4; helai = mix(0.45 + 0.4 * awan, smoothstep(0.3, 0.68, helai), 0.35 + 0.65 * cepat);
        float maju = mix(1.0, 0.45 + 0.75 * smoothstep(-0.9, 0.9, depan), cepat);
        // seretan: ujungnya seperti lidah api
        float s = 0.0, l = 0.25 + 1.8 * n2(vec2(a.y * 0.16, uT * 7.0)) * n2(vec2(a.y * 0.4 + 9.0, uT * 11.0)); if (L > 6.0) for (int i = 1; i < 22; i++) { float f = float(i) / 21.0; s = max(s, A(p + uArah * f * l) * pow(1.0 - f, 1.6)); }
        float kuat = (rapat * sqrt(rapat) * (0.42 + 0.58 * tampak) * (0.3 + 0.85 * helai) + s * cepat * (1.0 - rapat) * helai * 0.75) * maju;
        // makin padat makin panas: jingga bening, emas, lalu putih
        c = vec3(1.0, 0.36, 0.04) * kuat * 0.5 + vec3(1.0, 0.68, 0.2) * smoothstep(0.25, 0.75, kuat) * 0.8 + vec3(1.0, 0.92, 0.66) * smoothstep(0.6, 1.0, kuat) * 1.3;
        c += vec3(1.8, 1.5, 0.9) * smoothstep(0.6, 1.0, urat) * smoothstep(0.35, 0.9, rapat) * (0.15 + 0.85 * tampak) * maju * 0.8;
        if (ada < 0.5) { float g = 0.0; for (int i = 0; i < 8; i++) { float o = float(i) * 0.7854; vec2 e = vec2(cos(o), sin(o)); g += A(p + e * 7.0) * 0.03 + A(p + e * 15.0) * 0.016; } c += vec3(1.0, 0.5, 0.1) * g * 0.6; }
        vec2 tepi = min(q + 200.0, Z + 200.0 - q); c *= smoothstep(0.0, 50.0, min(tepi.x, tepi.y));
        c *= uK * (0.82 + 0.3 * n2(vec2(uT * 23.0, 3.0))); if (c.r < 0.012) discard; gl_FragColor = vec4(c, 1.0);
      }` })); m.frustumCulled = false; m.renderOrder = 6;
  // salinan yang hanya mencatat kedalaman, supaya cahayanya tajam dan tidak ikut diburamkan bersama latar
  const asal = m.material, dalam = new THREE.Mesh(m.geometry, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, colorWrite: false, depthWrite: true, uniforms: u, vertexShader: asal.vertexShader, fragmentShader: asal.fragmentShader.replace("c.r < 0.012", "c.r < 0.4") })); dalam.frustumCulled = false; dalam.renderOrder = 7; m.add(dalam);
  return { m, u };
}

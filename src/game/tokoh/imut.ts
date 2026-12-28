/** MONSTER IMUT: anakan monster pemain dan Beluhima, teman keliling kampung. Kepala sebesar badan, kaki pendek, mata besar.
 *  Satuan badan: 23 piksel. +Z ke depan, +X sisi kiri hewan, Y = 0 di telapak. */
import { bidang, euler, Pahat, satuan, type Cap, type Gaya, type Jenis, type Klip, type V3 } from "./makhluk";

const TAU = Math.PI * 2, RAD = Math.PI / 180, sisi = [-1, 1] as const, lerp = (a: number, b: number, k: number) => a + (b - a) * k, campur = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
type Kaki = [number, number]; // angkat, maju
export interface Pose {
  /** badan: naik, maju, angguk, miring, lengkung punggung. */
  y: number; z: number; pitch: number; roll: number; lengkung: number;
  /** kepala: tunduk, toleh, miring, geser naik, geser maju. */
  hp: number; hy: number; hr: number; hu: number; hz: number;
  /** depan kiri, depan kanan, belakang kiri, belakang kanan. */
  k: [Kaki, Kaki, Kaki, Kaki];
  ekor: number; tegak: number; telinga: number; sayap: number; kipas: number;
  /** 0 terbuka, 1 kedip, 2 senang, 3 tidur. */
  mata: number; mulut: number; duduk: number; tidur: number;
}
const N0: Kaki = [0, 0];
const dasar: Pose = { y: 0, z: 0, pitch: 0, roll: 0, lengkung: 0, hp: 0, hy: 0, hr: 0, hu: 0, hz: 0, k: [N0, N0, N0, N0], ekor: 0, tegak: 0, telinga: 0, sayap: 0, kipas: 0.42, mata: 0, mulut: 0, duduk: 0, tidur: 0 };

/** badan berkaki empat yang menyatu halus dengan kakinya. Mengembalikan pangkal ekor dan letak kepala. */
function empat(s: Pahat, p: Pose, g: Gaya, r: V3, catBadan: string, catKaki: string, catTelapak: string) {
  const D = p.duduk, T = p.tidur, y = lerp(lerp(0.5, 0.52, D), 0.32, T) + p.y, z = -0.1 + p.z, bungkuk = p.lengkung * (1 - D);
  s.mulai("badan", 0.16);
  s.masuk([0, y, z], euler(lerp(p.pitch, -46, D) * (1 - T), 0, p.roll + g.miring * 13));
  s.bola([0, bungkuk * 0.05, 0], [r[0], r[1], r[2] * lerp(1, 0.92, D)], "bulu", undefined, catBadan).bola([0, -0.01 - bungkuk * 0.05, -0.18], [r[0] * 1.05, r[1] * 1.03, r[2] * 0.66], "bulu", undefined, catBadan).bola([0, -0.02 - bungkuk * 0.03, 0.2], [r[0] * 0.9, r[1] * 0.94, r[2] * 0.6], "bulu", undefined, "if (n.z > 0.1 && l.y < 0.35 && l.z > 0.35 && abs(l.x) < 0.7) m = @perut;");
  const ekor = s.w([0, 0.1, -r[2] + 0.02]), bahu = sisi.map((d) => s.w([d * r[0] * 0.6, -0.08, 0.2])), pinggul = sisi.map((d) => s.w([d * r[0] * 0.64, -0.08, -0.22])); s.keluar();
  sisi.forEach((d, i) => {
    const [a, m] = p.k[i], [b, n] = p.k[i + 2], dasarY = p.y > 0.12 ? p.y - 0.12 : 0;
    const kd = campur([d * 0.2, 0.1 + a + dasarY, 0.15 + m + p.z], [d * 0.22, 0.1, 0.44], T), kb = campur(campur([d * 0.21, 0.1 + b + dasarY, -0.34 + n + p.z], [d * 0.34, 0.1, 0.0], D), [d * 0.33, 0.1, -0.14], T), la = Math.min(1, a * 4) * 34, lb = Math.min(1, b * 4) * 40;
    for (const [q, asal, tebal, l] of [[kd, bahu[i], 0.145, la], [kb, pinggul[i], 0.19, lb]] as const)
      s.batang(asal, [q[0], q[1] + 0.05, q[2] - 0.01], tebal, 0.12, "bulu", catKaki).bola([q[0], q[1], q[2] + 0.045], [0.138, 0.1, 0.17], "kaus", euler(l, d * 6, 0), catTelapak);
  });
  return { ekor, kepala: [0, lerp(lerp(1.0, 1.1, D), 0.5, T) + p.y * 0.92 + p.hu + g.naik * -0.05, lerp(lerp(0.24, 0.1, D), 0.42, T) + p.z + p.hz] as V3 };
}
const wajah = (s: Pahat, p: Pose, g: Gaya, k: V3) => s.masuk(k, euler(p.hp + g.tunduk, p.hy + g.toleh, p.hr + g.miring * 7));

/* ---------- cap wajah: K garis mata, W kilau, I iris, J iris terang, P pipi, N hidung, M mulut, L lidah ---------- */
const MATA: [Cap[], Cap[], Cap[], Cap[]] = [
  [[".KKK.", "KWWKK", "KWWKK", "KKKKK", "KIIKK", ".JIK."], [".KK.", "KWKK", "KWKK", "KKKK", "KIIK", ".JI."], [".K.", "KWK", "KWK", "KKK", "KIK", ".J."], ["K.", "KK", "KK", "KK", "KI"]],
  [["", "", "", "KKKKK", ".KKK."], ["", "", "", "KKKK", ".KK."], ["", "", "", "KKK"], ["", "", "", "KK"]],
  [["", ".KKK.", "KK.KK", "K...K"], ["", ".KK.", "KKKK", "K..K"], ["", ".K.", "KKK", "K.K"], ["", "K.", "KK"]],
  [["", "", "K...K", "KK.KK", ".KKK."], ["", "", "K..K", "KKKK", ".KK."], ["", "", "K.K", ".K."], ["", "", "KK"]],
];
const MULUT: [Cap[], Cap[]] = [[[".NNN.", "..N..", "M.M.M", ".M.M."], [".NNN", "..N.", "M.M.", ".M.."], ["NN", ".N", "M."]], [[".NNN.", "..N..", "MMMMM", ".MLM.", "..L.."], [".NNN", "..N.", "MMMM", ".LM."], ["NN", "MM", "LM"]]];
const PIPI: Cap[] = [["PPP", ".PP"], ["PP"]];

/* ---------- gerak ---------- */
const klip = (count: number, fps: number, f: (u: number, t: number) => Partial<Pose>): Klip<Pose> => ({ count, fps, loop: true, f: (u) => f(u, u * TAU) });
/** satu kaki: menapak mundur lurus, lalu terayun maju sambil terangkat. `tapak` = bagian putaran saat menginjak. */
const ayun = (u: number, geser: number, maju: number, angkat: number, tapak = 0.5): Kaki => { const q = (((u + geser) % 1) + 1) % 1; if (q < tapak) return [0, maju * (1 - (2 * q) / tapak)]; const k = (q - tapak) / (1 - tapak); return [angkat * Math.sin(Math.PI * k) * (1 - 0.25 * k), maju * (-1 + 2 * (k * k * (3 - 2 * k)))]; };
const diam = (u: number, t: number): Partial<Pose> => ({ y: 0.012 * Math.sin(t * 2), hu: 0.014 * Math.sin(t * 2 - 0.5), hr: 3 * Math.sin(t), hy: 4 * Math.sin(t + 1), ekor: 0.55 * Math.sin(t * 2), telinga: 16 * Math.max(0, Math.sin(t * 2 - 1.2)) ** 12, kipas: 0.42 + 0.05 * Math.sin(t) });
const gerak = (burung: boolean): Record<string, Klip<Pose>> => ({
  idle: klip(10, 3, diam),
  jalan: klip(10, 16, (u, t) => burung
    ? { k: [ayun(u, 0, 0.14, 0.12, 0.6), ayun(u, 0.5, 0.14, 0.12, 0.6), N0, N0], y: 0.03 * Math.cos(t * 2 + 0.6), roll: 7 * Math.sin(t), hz: 0.05 * Math.cos(2 * t), hr: -5 * Math.sin(t), ekor: Math.sin(t), sayap: 0.06, kipas: 0.3 }
    : { k: [ayun(u, 0, 0.13, 0.11, 0.62), ayun(u, 0.5, 0.13, 0.11, 0.62), ayun(u, 0.75, 0.13, 0.1, 0.62), ayun(u, 0.25, 0.13, 0.1, 0.62)], y: 0.016 * Math.cos(2 * t), hu: 0.018 * Math.cos(2 * t - 0.8), hp: 2 * Math.cos(2 * t), roll: 2.5 * Math.sin(t), hr: -3 * Math.sin(t), ekor: 0.7 * Math.sin(t), telinga: 5 }),
  // lari: burung bergegas sambil mengepak; yang berkaki empat melompat-lompat, punggungnya melengkung lalu merentang
  lari: klip(10, 22, (u, t) => burung
    ? { k: [ayun(u, 0, 0.27, 0.24, 0.42), ayun(u, 0.5, 0.27, 0.24, 0.42), N0, N0], y: 0.05 + 0.055 * Math.cos(t * 2 + 0.5), pitch: 13, roll: 7 * Math.sin(t), hz: 0.12 + 0.03 * Math.cos(2 * t), hr: -5 * Math.sin(t), hp: 2, sayap: 0.6 + 0.34 * Math.sin(2 * t), ekor: 0.5 * Math.sin(t), telinga: 22, mulut: 1, kipas: 0.06 }
    : { k: [ayun(u, 0.02, 0.27, 0.17, 0.4), ayun(u, -0.07, 0.27, 0.17, 0.4), ayun(u, 0.5, 0.29, 0.17, 0.4), ayun(u, 0.41, 0.29, 0.17, 0.4)], y: 0.07 + 0.075 * Math.sin(t + 3.5), pitch: 9 * Math.cos(t + 3.3), lengkung: Math.sin(t + 0.6), hu: 0.03 * Math.sin(t + 2.7), hp: -4 * Math.cos(t + 2.9), hz: 0.05 + 0.03 * Math.cos(t), tegak: 0.8, ekor: 0.25 * Math.sin(t), telinga: 24 + 9 * Math.sin(t), mulut: 1 }),
  duduk: klip(10, 2.6, (_, t) => ({ duduk: 1, hu: 0.014 * Math.sin(t * 2), hr: 7 * Math.sin(t), hy: 5 * Math.sin(t - 1), ekor: Math.sin(t * 2), telinga: 14 * Math.max(0, Math.sin(t * 2)) ** 10, hp: -5, kipas: 0.36 })),
  senang: klip(10, 15, (u, t) => { const l = Math.max(0, Math.sin(t)), q = Math.max(0, -Math.sin(t)); return { y: 0.36 * l - 0.05 * q, pitch: -9 * l, mata: 2, mulut: 1, sayap: 0.3 + 0.65 * Math.abs(Math.sin(t * 2)) * l, telinga: 14 * l - 5, tegak: 0.35, ekor: Math.sin(t * 2), k: [[0.09 * l, 0.08 * l], [0.09 * l, 0.08 * l], [0.03 * l, -0.1 * l], [0.03 * l, -0.1 * l]], hr: 8 * Math.sin(t), hu: -0.03 * q, kipas: 1 }; }),
  cium: klip(10, 5, (_, t) => ({ pitch: burung ? 32 : 12, hu: burung ? -0.42 : -0.38, hz: burung ? 0.3 : 0.2, hp: 22 + 6 * Math.sin(t * 5), hy: 15 * Math.sin(t), y: -0.03, ekor: Math.sin(t * 3), tegak: 0.15, telinga: 4 })),
  tidur: klip(10, 1.8, (_, t) => ({ tidur: 1, duduk: burung ? 1 : 0, mata: 3, y: 0.012 * Math.sin(t), hu: 0.018 * Math.sin(t - 0.5), hp: 12, hy: 14, hr: 9, telinga: 12, kipas: 0 })),
  takut: klip(4, 13, (u, t) => ({ y: -0.12, z: 0.014 * Math.sin(t * 2), pitch: -5, hu: -0.17, hz: -0.06, hp: 9, hr: 2 * Math.sin(t), telinga: 46, mata: 1, ekor: 0.1, tegak: 0.6, sayap: 0.12, kipas: 0 })),
  // mengibaskan badan
  goyang: klip(10, 13, (u, t) => ({ roll: 13 * Math.sin(t * 2), hr: -17 * Math.sin(t * 2 - 0.7), hy: 12 * Math.sin(t * 2), mata: 1, telinga: 18 * Math.sin(t * 2 - 1.2), ekor: 1.2 * Math.sin(t * 2 - 1.6), sayap: 0.35 + 0.2 * Math.sin(t * 4), y: -0.03, kipas: 0.5 })),
});

/* ---------- SINGABARA kecil ---------- */
/** jumbai api bersusun seperti genteng dari muka ke belakang: tiap jumbai runcing, ujungnya terangkat dan berkobar sendiri-sendiri. `f` = 0 di pangkal, 1 di ujung; `q` = jarak dari tengah jumbai. */
const JUMBAI = `float s = atan(l.x, l.y) * 1.7507, z = -l.z * 1.55 + 0.75, b = floor(z), f = 0.0, q = 1.0, i = 0.0; for (int k = 0; k < 2; k++) { float r = b - 1.0 + float(k), g = s + r * 0.5; i = floor(g + 0.5); q = abs(g - i) * 2.0; float ujung = r + 1.55 - 0.6 * q * q; i += r * 3.7; if (z < ujung) { f = (z - r) / (ujung - r); break; } } float kobar = sin(uT * 7.5 + i * 2.4) * 0.5 + 0.5;`;
const singa: Jenis<Pose> = {
  nama: "singabara", dasar, klip: gerak(false), mata: MATA, mulut: MULUT, pipi: PIPI, hati: 0.62,
  tinta: { K: "#33161f", W: "#fffdf2", I: "#e07a1e", J: "#ffc24a", P: "#ff9c86", N: "#a8283a", M: "#7c3034", L: "#ff7a78" },
  bahan: {
    bulu: { w: ["#c08d72", "#e8c69c", "#fdeccb", "#fff9ea"], tepi: "#7a4238" }, perut: { w: ["#c79a80", "#f0d8b4", "#fff6e0", "#fffdf4"], tepi: "#7a4238" },
    kaus: { w: ["#8a2230", "#b8342e", "#e4553a", "#ff8a58"], tepi: "#4c1222" }, tanda: { w: ["#a82c30", "#cc4032", "#ea5c3c", "#ff8a5c"], tepi: "#6b1c28" }, emas: { w: ["#a86420", "#dc9a26", "#ffcf48", "#fff0a0"], tepi: "#6b3a18" },
    permata: { w: ["#12909a", "#22bdb8", "#5cecdc", "#d4fff4"], tepi: "#0c5a68", nyala: 0.45 }, api: { w: ["#ea5420", "#fb8426", "#ffb23a", "#ffdf70"], tepi: "#a8341c", nyala: 0.34 },
  },
  bangun(p, g, T) {
    const s = new Pahat(), telapak = "if (l.z > 0.62 && l.y < 0.35) m = @bulu;";
    const { ekor, kepala } = empat(s, p, g, [0.31, 0.3, 0.42], "if (l.y > 0.3 && sin(l.z * 8.0 + abs(l.x) * 2.5) > 0.78 && l.z < 0.35) m = @tanda;", "if (l.x > 0.62) m = l.x < 0.8 ? @emas : @kaus;", telapak);
    // ekor pendek berujung bara
    const D = p.tidur, a = campur([p.ekor * 0.14 - g.seret * 0.12, ekor[1] + 0.03, ekor[2] - 0.24], [0.4, 0.14, -0.36], D), b = campur([p.ekor * 0.32 - g.seret * 0.3, ekor[1] + 0.3 + p.tegak * 0.26 - g.angin * 0.1, ekor[2] - 0.34 - g.angin * 0.1], [0.5, 0.17, 0.02], D);
    s.mulai("ekor", 0.07).batang(ekor, a, 0.085, 0.07, "bulu").batang(a, b, 0.07, 0.06, "bulu");
    const kobar = (i: number) => Math.sin(T * 9 + i * 2.1), CAT = "float q = l.x + 0.16 * n.y; t = q > 0.78 ? 0.0 : q > 0.48 ? 1.0 : q > 0.22 ? 2.0 : 3.0;";
    s.mulai("bara", 0.09).batang(b, [b[0] + kobar(0) * 0.035 - g.seret * 0.08, b[1] + 0.34 + kobar(1) * 0.035, b[2] - 0.05 - g.angin * 0.14], 0.135, 0.02, "api", CAT).batang([b[0] - 0.05, b[1], b[2] + 0.02], [b[0] - 0.13 + kobar(2) * 0.02, b[1] + 0.2 + kobar(3) * 0.04, b[2] - g.angin * 0.1], 0.09, 0.015, "api", CAT).batang([b[0] + 0.05, b[1], b[2]], [b[0] + 0.13 + kobar(4) * 0.02, b[1] + 0.17 + kobar(5) * 0.04, b[2] - g.angin * 0.1], 0.085, 0.015, "api", CAT);

    wajah(s, p, g, kepala);
    s.mulai("surai", 0.05, 2).bola([0, 0.0, -0.15 - g.angin * 0.03], [0.5, 0.49, 0.38], "api", undefined, `${JUMBAI} f += (kobar - 0.5) * 0.22; t = f > 0.93 ? 0.0 : f > 0.68 ? 1.0 : f > 0.34 ? 2.0 : 3.0; if (t_ < 1.0) t = max(0.0, t - 1.0);`, `${JUMBAI} d -= (0.04 + 0.17 * f * f * (1.0 - q * q) * (0.65 + 0.35 * kobar) * (0.85 + 0.3 * l.y)) * smoothstep(0.3, 0.8, length(l.xy));`);
    // jumbai api di ubun-ubun
    s.batang([0, 0.44, -0.06], [0.03 + kobar(6) * 0.02 - g.seret * 0.1, 0.7 + kobar(7) * 0.025, -0.16 - g.angin * 0.16], 0.13, 0.015, "api", CAT).batang([0.11, 0.41, -0.08], [0.2 + kobar(8) * 0.02 - g.seret * 0.1, 0.59, -0.2 - g.angin * 0.14], 0.1, 0.015, "api", CAT);
    s.mulai("kepala", 0.09, 2).bola([0, -0.02, 0.11], [0.42, 0.385, 0.38], "bulu", undefined, "if (l.z > 0.0 && l.y > 0.5 + abs(l.x) * 0.55 - (abs(l.x) < 0.16 ? 0.17 : 0.0)) m = @tanda;").bola([0, -0.16, 0.4], [0.15, 0.1, 0.1], "perut").bola([0, -0.26, 0.24], [0.2, 0.12, 0.18], "perut");
    s.mulai("permata", 0, 2).bola([0, 0.25, 0.44], [0.055, 0.066, 0.04], "permata", euler(-26));
    for (const d of sisi) s.mulai("telinga", 0.03).bola([d * 0.33, 0.4, 0.1], [0.145, 0.155, 0.08], "bulu", euler(-4 - p.telinga * 0.3, d * -16, d * -28 - d * p.telinga * 0.8), "if (l.z > 0.15 && length(l.xy) < 0.66) m = @tanda;");
    s.tandai("muka", [0, -0.02, 0.4], [0, 0, 1]).tandai("mulut", [0, -0.17, 0.5], [0, 0, 1]); for (const [d, n] of [[-1, "R"], [1, "L"]] as const) s.tandai("mata" + n, [d * 0.215, 0.015, 0.41], [d * 0.55, 0, 0.83]).tandai("pipi" + n, [d * 0.325, -0.165, 0.335], [d * 0.72, 0, 0.69]);
    return s.keluar();
  },
};

/* ---------- LAYANGGA kecil ---------- */
const tupai: Jenis<Pose> = {
  nama: "layangga", dasar, klip: gerak(false), mata: MATA, mulut: MULUT, pipi: PIPI,
  tinta: { K: "#2e1624", W: "#fffdf2", I: "#16a07e", J: "#7cf0b4", P: "#ff8a6a", N: "#4a1c28", M: "#8a3c30", L: "#ff7a78" },
  bahan: {
    bulu: { w: ["#b84a2a", "#dc6c30", "#ff9a48", "#ffc07a"], tepi: "#6b2624" }, perut: { w: ["#d49a72", "#f4cf9c", "#fff0d2", "#fffaf0"], tepi: "#8a4a34" }, kaus: { w: ["#5a2632", "#7a3434", "#a04c38", "#c06a48"], tepi: "#381624" },
    kain: { w: ["#0c5e60", "#128678", "#28b892", "#74e8b8"], tepi: "#083c44" }, emas: { w: ["#a86420", "#dc9a26", "#ffcf48", "#fff0a0"], tepi: "#6b3a18" }, dalam: { w: ["#c8604c", "#e4806a", "#ffa88c", "#ffc4ac"], tepi: "#6b2624" },
  },
  bangun(p, g, T) {
    const s = new Pahat(), D = p.tidur; const { ekor, kepala } = empat(s, p, g, [0.29, 0.28, 0.4], "", "if (l.x > 0.6) m = @kaus;", "");
    // ekor gembung: melengkung ke atas saat santai, menjulur dan bergelombang saat lari
    const u = 1 - p.tegak, A: V3[] = [[0, 0, 0], [0, 0.06, -0.24], [0, 0.28, -0.42], [0, 0.58, -0.42], [0, 0.8, -0.27], [0, 0.82, -0.1]], B: V3[] = [[0, 0, 0], [0, 0.07, -0.24], [0, 0.17, -0.46], [0, 0.24, -0.68], [0, 0.26, -0.88], [0, 0.23, -1.0]], C: V3[] = [[0, 0, 0], [0.24, -0.06, -0.14], [0.46, -0.1, 0.04], [0.56, -0.1, 0.3], [0.5, -0.08, 0.52], [0.36, -0.06, 0.64]], tebal = [0.1, 0.155, 0.22, 0.245, 0.2, 0.1];
    const q = A.map((a, i): V3 => { const v = campur(campur(B[i], a, u), C[i], D), w = Math.sin(T * (2.2 + g.angin * 9) - i * 0.75) * i * (0.012 + g.angin * 0.018); return [ekor[0] + v[0] + (p.ekor * 0.045 * i - g.seret * 0.05 * i * i * 0.6) * (1 - D), Math.max(0.1 + tebal[i] * 0.4, ekor[1] + v[1] + w - g.naik * 0.03 * i), ekor[2] + v[2]]; });
    s.mulai("ekor", 0.12); for (let i = 0; i < 5; i++) s.batang(q[i], q[i + 1], tebal[i], tebal[i + 1], "bulu", i === 3 ? "if (l.x + n.y * 0.3 > 0.72) m = @perut;" : i === 4 ? "m = @perut;" : i === 0 ? "if (l.x < 0.5) m = @kaus;" : "");
    // syal dan lonceng
    s.masuk([0, kepala[1] - lerp(0.37, 0.25, D), kepala[2] - 0.1], euler(p.pitch * 0.3 + 6, 0, p.roll)); const o = Math.sin(T * (3 + g.angin * 8)) * (0.02 + g.angin * 0.03);
    s.mulai("syal", 0.04).bola([0, 0, 0], [0.33, 0.1, 0.31], "kain").batang([-0.12, 0, -0.24], [-0.2 + o - g.seret * 0.1, -0.1 + g.angin * 0.16, -0.4], 0.075, 0.09, "kain").batang([-0.2 + o - g.seret * 0.1, -0.1 + g.angin * 0.16, -0.4], [-0.23 - o * 2 - g.seret * 0.2, -0.24 + g.angin * 0.32 + o, -0.52 - g.angin * 0.08], 0.085, 0.06, "kain", "if (l.x > 0.7) m = @emas;");
    s.mulai("lonceng", 0).bola([0, -0.075 + o * 0.4, 0.31], [0.07, 0.07, 0.06], "emas").keluar();

    wajah(s, p, g, kepala);
    s.mulai("kepala", 0.11, 2).bola([0, 0, 0], [0.47, 0.42, 0.42], "bulu", undefined, "if (l.y < -0.12 + 0.35 * abs(l.x) - (l.z < 0.0 ? 0.35 : 0.0)) m = @perut; else if (l.z > 0.0 && l.y > 0.22 && abs(l.x) < 0.16 * (1.35 - l.y)) m = @perut;");
    for (const d of sisi) s.bola([d * 0.29, -0.16, 0.17], [0.19, 0.15, 0.19], "perut"); s.bola([0, -0.12, 0.37], [0.13, 0.085, 0.1], "perut");
    s.batang([-0.03, 0.36, 0.08], [0.02, 0.5, 0.0 - g.angin * 0.04], 0.09, 0.05, "perut").batang([0.02, 0.5, 0.0 - g.angin * 0.04], [0.12 - g.seret * 0.05, 0.5, -0.1 - g.angin * 0.08], 0.05, 0.012, "perut");
    for (const d of sisi) { const t = p.telinga + g.angin * 6 + g.naik * 9; s.masuk([d * 0.3, 0.29, -0.05], euler(-6 - t, d * 12, -d * (24 + t * 0.5))); s.mulai("telinga", 0.06).bola([0, 0.1, 0], [0.155, 0.23, 0.1], "bulu", undefined, "if (l.y > 0.45) m = @kaus; else if (l.z > 0.35 && abs(l.x) < 0.55) m = @dalam;").batang([0, 0.22, 0], [-d * 0.02, 0.42, -0.06], 0.085, 0.012, "kaus").keluar(); }
    s.tandai("muka", [0, 0, 0.4], [0, 0, 1]).tandai("mulut", [0, -0.14, 0.47], [0, 0, 1]); for (const [d, n] of [[-1, "R"], [1, "L"]] as const) s.tandai("mata" + n, [d * 0.235, 0.045, 0.37], [d * 0.56, 0, 0.83]).tandai("pipi" + n, [d * 0.345, -0.13, 0.3], [d * 0.74, 0, 0.67]);
    return s.keluar();
  },
};

/* ---------- MERAKARA kecil ---------- */
const PARUH: [Cap[], Cap[]] = [[["EEE", ".F."], ["EE", "F."], []], [["EEE", "FLF", ".F."], ["EEE", "LF."], []]];
const merak: Jenis<Pose> = {
  nama: "merakara", dasar, klip: gerak(true), mata: MATA, mulut: PARUH, pipi: PIPI,
  tinta: { K: "#1c1440", W: "#fffdf6", I: "#7c3cf0", J: "#d09cff", P: "#ff9ca4", E: "#ffcf48", F: "#dc9a26", L: "#e8506a" },
  bahan: {
    biru: { w: ["#2450b0", "#3a7ce0", "#62b0fa", "#b4e2ff"], tepi: "#182c78" }, badan: { w: ["#3c2c92", "#5444bc", "#7c6ce4", "#b0a4ff"], tepi: "#241a5e" }, muka: { w: ["#c8aab4", "#ecdcd4", "#fff8ec", "#ffffff"], tepi: "#6a5a8a" },
    lontar: { w: ["#a8763c", "#d4a858", "#f4da98", "#fff2c8"], tepi: "#6b4424" }, tulis: { w: ["#5e3c2c", "#7c4e2c", "#a06c3c", "#b8844c"], tepi: "#4a2a20" }, emas: { w: ["#a86420", "#dc9a26", "#ffcf48", "#fff0a0"], tepi: "#6b3a18" }, tali: { w: ["#86182e", "#b42a3a", "#e24a48", "#ff8a74"], tepi: "#4c1026" },
    kaki: { w: ["#a05a2a", "#cc7c3c", "#f4a854", "#ffd08c"], tepi: "#6b3420" }, mata: { w: ["#6a2ae0", "#8c48f4", "#b47cff", "#e4c8ff"], tepi: "#3c1a90", nyala: 0.4 },
  },
  bangun(p, g, T) {
    const s = new Pahat(), D = Math.max(p.duduk, p.tidur), y = lerp(0.56, 0.36, D) + p.y;
    s.mulai("kaki", 0.03);
    sisi.forEach((d, i) => { const [a, m] = p.k[i], n = p.y > 0.12 ? p.y - 0.1 : 0, f: V3 = [d * 0.17, 0.05 + (a + n) * (1 - D), 0.02 + m * (1 - D) + D * 0.16 + p.z], l = Math.min(1, a * 4) * 0.09; s.batang([d * 0.16, y - 0.2, -0.02 + p.z], [f[0], f[1] + 0.03, f[2] - 0.02], 0.06, 0.045, "kaki"); for (const c of [-0.09, 0, 0.09]) s.batang(f, [f[0] + c, f[1] - 0.012 - l, f[2] + 0.17 - Math.abs(c) * 0.5], 0.045, 0.034, "kaki"); });
    s.masuk([0, y, -0.06 + p.z], euler(p.pitch, 0, p.roll + g.miring * 12));
    s.mulai("badan", 0.12).bola([0, 0, 0], [0.38, 0.38, 0.43], "badan", undefined, "if (l.z > 0.15 && l.y < 0.5 && abs(l.x) < 0.74) m = @biru;").bola([0, 0.08, -0.28], [0.22, 0.2, 0.24], "badan");
    for (const d of sisi) s.masuk([d * 0.31, 0.1, 0.02], euler(0, 0, d * (8 + p.sayap * 78 + g.naik * 8))).mulai("sayap", 0.05).bola([d * 0.05, -0.17, -0.06], [0.085, 0.25, 0.27], "badan", euler(16), "float q = l.y + l.z * 0.25; if (q < -0.62) m = @lontar; else if (q < -0.28) m = @biru;").keluar();
    // ekor: tujuh lembar lontar berujung mata; terlipat saat lari, mekar saat senang
    s.mulai("ekor", 0, 1);
    for (let i = -3; i <= 3; i++) {
      const K = p.kipas, w = (i * (8.5 + K * 19) + p.ekor * 6 - g.seret * 16) * RAD, e = (16 + K * 58 - g.angin * 8 - g.naik * 9 + Math.sin(T * 2.4 + i) * 2) * RAD, q = lerp(0.62, 0.84, K) * (1 - Math.abs(i) * 0.045);
      const h = satuan([Math.sin(w), Math.sin(e) * Math.cos(w), -Math.cos(e) * Math.cos(w) - 0.08]), m = bidang(h, [0, Math.cos(e), Math.sin(e)]), at = (v: number): V3 => [i * 0.035 + h[0] * v, 0.06 + h[1] * v, -0.24 + h[2] * v - Math.abs(i) * 0.014];
      s.papan(at(q * 0.6), [0.08, q * 0.4, 0.036], 0.03, "lontar", m, "if (abs(l.x) < 0.035 && l.y < 0.12 && fract(l.y * 9.0) < 0.42) m = @tulis;").bola(at(q), [0.115, 0.135, 0.055], "biru", m, "if (length(l.xy) < 0.56) m = @mata;");
    }
    s.keluar();

    wajah(s, p, g, [0, lerp(1.1, 0.86, D) - p.tidur * 0.06 + p.y + p.hu - g.naik * 0.05, 0.1 + p.z + p.hz + p.tidur * 0.06]);
    s.mulai("syal", 0.02).bola([0, -0.33, 0.02], [0.32, 0.075, 0.32], "tali"); s.mulai("lonceng", 0).bola([0, -0.38, 0.33], [0.065, 0.065, 0.05], "emas");
    for (const i of [-1, 0, 1]) { const u: V3 = [i * 0.18 + Math.sin(T * 2.6 + i * 1.3) * 0.025 - g.seret * 0.13, 0.66 - Math.abs(i) * 0.07 - p.telinga * 0.003 + g.naik * -0.05, -0.08 - p.telinga * 0.006 - g.angin * 0.1]; s.mulai("jambul", 0).batang([i * 0.04, 0.36, -0.02], u, 0.026, 0.026, "emas").bola(u, [0.075, 0.09, 0.075], "badan", undefined, "if (n.z > 0.4 && length(n.xy) < 0.62) m = @mata;"); }
    s.mulai("kepala", 0.1, 2).bola([0, 0, 0], [0.44, 0.41, 0.41], "biru", undefined, "if (l.z > 0.1) { float h = length(vec2((abs(l.x) - 0.38) * 1.15, l.y + 0.04)); if (h < 0.55 || (abs(l.x) < 0.42 && l.y < 0.02 && l.y > -0.72)) m = @muka; }").bola([0, -0.26, 0], [0.3, 0.18, 0.3], "biru");
    s.mulai("paruh", 0, 2).batang([0, -0.09, 0.37], [0, -0.125 + p.mulut * 0.02, 0.51], 0.066, 0.02, "emas");
    s.tandai("muka", [0, 0, 0.4], [0, 0, 1]); for (const [d, n] of [[-1, "R"], [1, "L"]] as const) s.tandai("mata" + n, [d * 0.225, 0.03, 0.36], [d * 0.54, 0, 0.84]).tandai("pipi" + n, [d * 0.315, -0.15, 0.3], [d * 0.72, 0, 0.69]);
    return s.keluar();
  },
};
/* ---------- BELUHIMA kecil ---------- */
/** mata roh: bundar, menyala dari dalam, tanpa pupil. */
const MATA_ROH: [Cap[], Cap[], Cap[], Cap[]] = [[[".KKK.", "KIIIK", "KIJWK", "KIWWK", "KIJIK", ".KKK."], [".KK.", "KIIK", "KJWK", "KWWK", "KIIK", ".KK."], [".K.", "KIK", "KWK", "KJK", "KIK", ".K."], ["K.", "KI", "KW", "KI", "K."]], MATA[1], MATA[2], MATA[3]];
const PARUH_ROH: [Cap[], Cap[]] = [[[".E.", "EFE", ".F."], ["EE", "EF", ".F"], []], [[".E.", "EFE", "FLF", ".F."], ["EE", "LF", ".F"], []]];
const beluk: Jenis<Pose> = {
  nama: "beluhima", dasar, klip: gerak(true), mata: MATA_ROH, mulut: PARUH_ROH, pipi: PIPI, hati: 0.8,
  tinta: { K: "#1d3f72", W: "#ffffff", I: "#35cdec", J: "#a4f3ff", P: "#c9b4e6", E: "#535170", F: "#312f4b", L: "#e0708c" },
  bahan: {
    bulu: { w: ["#4b4a86", "#6466a3", "#828abf", "#a9b8dc"], tepi: "#262352" }, kerah: { w: ["#46508a", "#6474a8", "#8ba0c8", "#bcd2e8"], tepi: "#262352" }, gelap: { w: ["#363063", "#4d467f", "#6a659e", "#8f8cc0"], tepi: "#1d1a3e" }, muka: { w: ["#b4aed0", "#d8d4e8", "#f0eff8", "#ffffff"], tepi: "#565289" },
    es: { w: ["#5fa6c9", "#8ad3e8", "#bdeef8", "#ffffff"], tepi: "#3f6f98", nyala: 0.36 }, roh: { w: ["#8f9fc8", "#b4c8e4", "#d7e4f4", "#f8fcff"], tepi: "#8e9ac4", nyala: 0.16 },
  },
  bangun(p, g, T) {
    const s = new Pahat(), D = Math.max(p.duduk * 0.6, p.tidur), y = lerp(0.68, 0.5, D) + p.y + 0.025 * Math.sin(T * 2.2) * (1 - D);
    s.masuk([0, y, -0.04 + p.z], euler(p.pitch, 0, p.roll + g.miring * 12));
    // ekor asap: dua gumpal yang menipis dan tertinggal
    const o = (i: number) => Math.sin(T * 2.6 - i * 0.9) * 0.035 * i, S = (i: number): V3 => [o(i) - g.seret * 0.05 * i * i + p.ekor * 0.02 * i, Math.max(-0.2 - i * 0.125 + g.angin * 0.03 * i * i, 0.05 - y + 0.02 * i), -0.04 - (0.05 + g.angin * 0.09) * i];
    s.mulai("asap", 0.08).batang(S(0), S(1.1), 0.23, 0.18, "bulu").batang(S(1.1), S(1.9), 0.18, 0.14, "es", "t = min(t, 1.0);").batang(S(1.9), S(3), 0.14, 0.09, "roh").batang(S(3), [S(4)[0] + 0.12, S(4)[1] + 0.05, S(4)[2]], 0.09, 0.03, "roh");
    s.mulai("badan", 0.1).bola([0, 0, 0], [0.32, 0.34, 0.31], "bulu", undefined, "if (l.z > 0.3 && l.y > -0.62 + abs(l.x) * 0.9 && abs(l.x) < 0.62) m = @muka;");
    for (const d of sisi) s.masuk([d * 0.27, 0.13, 0], euler(0, 0, d * (16 + p.sayap * 82 + g.naik * 8))).mulai("sayap", 0.04).bola([d * 0.05, -0.16, -0.03], [0.085, 0.29, 0.24], "gelap", euler(8), "if (l.y > 0.34) m = @kerah; else if (l.y < -0.42) { m = @es; } float q = length(vec2(l.y + 0.3, l.z) * vec2(1.0, 0.8)); if (q < 0.2) { m = @es; t = 3.0; }").batang([d * 0.05, -0.36, -0.06], [d * 0.07, -0.6, -0.14], 0.09, 0.015, "es").batang([d * 0.05, -0.34, 0.05], [d * 0.05, -0.54, 0.05], 0.08, 0.015, "es").keluar();
    s.keluar();
    wajah(s, p, g, [0, lerp(1.18, 0.94, D) - p.tidur * 0.05 + p.y + p.hu - g.naik * 0.05 + 0.025 * Math.sin(T * 2.2 - 0.4) * (1 - D), 0.06 + p.z + p.hz * 0.8 + p.tidur * 0.05]);
    s.mulai("kerah", 0.03).bola([0, -0.33, 0], [0.37, 0.13, 0.35], "kerah", undefined, "", "float w = atan(l.x, l.z) * 4.5; d -= 0.055 * abs(sin(w)) * smoothstep(0.35, 0.9, length(l.xz));");
    s.mulai("kepala", 0.1, 2).bola([0, 0, 0], [0.46, 0.42, 0.42], "bulu", undefined, "if (l.z > 0.0) { float a = abs(l.x); float h = length(vec2((a - 0.42) / 0.5, (l.y + 0.04) / 0.56)); if ((h < 1.0 || (a < 0.5 && l.y < 0.0 && l.y > -0.8 + a * 0.5)) && l.y < 0.12 + a * 1.2) m = @muka; }");
    // tanduk es: batang melengkung dengan dua cabang
    for (const d of sisi) { const q = (a: number, b: number, c: number): V3 => [d * a, b, c - g.angin * 0.02]; s.mulai("tanduk", 0.02).batang(q(0.05, 0.12, 0.42), q(0.2, 0.37, 0.24), 0.036, 0.066, "es").batang(q(0.2, 0.37, 0.24), q(0.36, 0.53, 0.1), 0.066, 0.064, "es").batang(q(0.36, 0.53, 0.1), q(0.33, 0.82, 0.04), 0.064, 0.02, "es").batang(q(0.35, 0.53, 0.1), q(0.57, 0.66, 0.05), 0.056, 0.02, "es").batang(q(0.24, 0.41, 0.2), q(0.19, 0.6, 0.17), 0.05, 0.02, "es"); }
    s.tandai("muka", [0, 0, 0.4], [0, 0, 1]).tandai("mulut", [0, -0.13, 0.42], [0, 0, 1]); for (const [d, n] of [[-1, "R"], [1, "L"]] as const) s.tandai("mata" + n, [d * 0.21, 0.02, 0.37], [d * 0.52, 0, 0.85]).tandai("pipi" + n, [d * 0.32, -0.16, 0.3], [d * 0.72, 0, 0.69]);
    return s.keluar();
  },
};
export const IMUT: Record<string, Jenis<Pose>> = { singabara: singa, merakara: merak, layangga: tupai, beluhima: beluk };
/** tinggi untuk balon, klik, dan letak hati. */
export const TINGGI_IMUT = 0.86;

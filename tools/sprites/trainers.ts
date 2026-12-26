/** Daftar trainer. Semua dibangun di atas template (trainer.ts); di sini hanya warna & kostum. */
import { Sculpt, euler, type Paint, type V3 } from "./sdf";
import { scalpBase, backfall, temples, tail, locks as hair } from "./hair";
import { dye, SKIN, GOLD, strand, ribbon, trainer, type Look, type Pose } from "./trainer";

const TAU = Math.PI * 2;
const sides = [-1, 1] as const;

/* ---- motif kain ---- */
const kawung: Paint = (_l, q) => {
  const a = Math.atan2(q[0], q[2]) * 5.2, v = Math.sin(a * 1.0 + q[1] * 26) * Math.sin(a * 1.0 - q[1] * 26);
  return { bias: v > 0.3 ? 0.3 : 0 };
};
const poleng: Paint = (_l, q) => {
  const a = Math.floor((Math.atan2(q[0], q[2]) * 4.1) + 40), b = Math.floor(q[1] * 11 + 40);
  return { mat: (a + b) % 2 ? "putih" : "hitam" };
};
const lurik: Paint = (_l, q) => ({ bias: Math.sin(Math.atan2(q[0], q[2] + 0.01) * 21) > 0.45 ? 0.24 : -0.03 });

/* ---------------- RAKA: penjinak muda bersyal merah ---------------- */
export const raka: Look = {
  name: "raka",
  mats: {
    skin: SKIN.sawo, hair: dye("#4a4f8c"), jaket: dye("#1f9a8c"), krem: dye("#efe0c2", { step: 0.8 }), celana: dye("#333d6e"),
    bot: dye("#8a5230"), sol: dye("#4a2b20"), syal: dye("#d8343a"), lis: dye("#177a70"),
  },
  legs: { kind: "celana", mat: "celana" },
  shoe: { mat: "bot", sole: "sol", boot: true },
  top: { mat: "jaket", inner: "krem", open: 0.062, hem: "lis" },
  sleeve: { mat: "jaket", len: 2 },
  iris: "#1f8a8c",
  body(s, p) {
    // syal: satu lilitan, simpul & ujung di depan, satu ujung panjang tertiup di belakang (sama dengan potret)
    s.begin(0.04).ell([0, 1.075, 0.004], [0.158, 0.058, 0.148], "syal");
    s.begin(0).cap([-0.03, 1.03, 0.135], [-0.035, 0.86, 0.15], 0.042, 0.038, "syal", () => ({ bias: -0.05 }));
    s.begin(0).ell([-0.03, 1.045, 0.15], [0.05, 0.044, 0.034], "syal", undefined, () => ({ bias: 0.12 }));
    s.begin(0.02); ribbon(s, [0.07, 1.075, -0.125], [0.5, 0, -0.8], 0.56, 0.075, "syal", p);
  },
  head(s, p) {
    // rambut pendek berlapis, disisir ke kanan karakter; dahi terbuka di atas mata kiri (sama dengan potret)
    scalpBase(s, 0.014);
    backfall(s, { to: 122, lift: 0.05 });
    temples(s);
    hair(s, [
      { a: -96, from: 22, to: 94, sweep: -8, w: 0.09, lift: 0.09 },
      { a: 94, from: 22, to: 92, sweep: 8, w: 0.09, lift: 0.09 },
      { a: 40, from: 26, to: 101, sweep: 14, w: 0.078, lift: 0.03, thick: 0.034 },
      { a: 12, from: 30, to: 101, sweep: -74, w: 0.085, lift: 0.055, thick: 0.03 },
      { a: 12, from: 30, to: 106, sweep: -54, w: 0.08, lift: 0.035, thick: 0.034 },
      { a: 14, from: 28, to: 106, sweep: -34, w: 0.08, lift: 0.03, thick: 0.038 },
      { a: 18, from: 26, to: 99, sweep: -20, w: 0.075, lift: 0.025, thick: 0.042 },
      { a: 150, from: 6, to: 52, sweep: 0, w: 0.085, lift: 0.12, thick: 0.02 },
      { a: 215, from: 6, to: 50, sweep: 0, w: 0.085, lift: 0.12, thick: 0.02 },
      { a: 70, from: 4, to: 44, sweep: 10, w: 0.075, lift: 0.1, thick: 0.02 },
    ]);
    void p;
  },
};

/* ---------------- KI ARGA: tetua penjaga gunung ---------------- */
export const kiarga: Look = {
  name: "kiarga",
  bulk: 1.12,
  mats: {
    skin: SKIN.sawo, hair: dye("#dfe3ea", { step: 0.95 }), jubah: dye("#3f7d4d"), dalam: dye("#8a3f4c"), sabuk: dye("#e2a53a"),
    batu: dye("#9aa3ab"), kayu: dye("#8a5a34"), kristal: { ramp: [[15, 174, 158], [47, 240, 207], [120, 250, 226], [200, 255, 244]], emissive: 1, bias: 0.25, outline: [8, 70, 74] }, tali: dye("#5c3826"),
  },
  legs: { kind: "rok", mat: "jubah", paint: lurik, shin: "dalam" },
  shoe: { mat: "tali", sole: "tali", sandal: true },
  top: { mat: "jubah", inner: "dalam", open: 0.042, paint: lurik },
  sleeve: { mat: "jubah", len: 2, cuff: "batu", paint: lurik },
  brow: "#eef0f4", iris: "#2d6b52",
  body(s, p) {
    s.begin(0).box([0, 0.572, 0], [0.214, 0.034, 0.16], 0.03, "sabuk");
    s.begin(0.02); strand(s, [0.06, 0.555, 0.15], [0.05, -0.6, 0.2], 0.26, 0.045, "sabuk", p, { sway: 0.05, seg: 4 });
    // pelindung bahu batu dengan kristal
    s.begin(0).rock([0.225, 1.045, 0], [0.135, 0.09, 0.135], 71, "batu", 14);
    s.begin(0).rock([0.265, 0.97, 0], [0.115, 0.07, 0.12], 72, "batu", 12);
    s.begin(0).ell([0.245, 1.085, 0.105], [0.038, 0.038, 0.033], "kristal");
  },
  head(s, p) {
    scalpBase(s, 0.004);
    // tergerai di punggung
    s.begin(0.04); for (const x of [-0.13, -0.045, 0.045, 0.13]) strand(s, [x, -0.05, -0.2], [x * 0.5, -0.9, -0.25], 0.42, 0.075, "hair", p, { phase: x * 6, sway: 0.05, seg: 4, paint: tail });
    // disisir ke belakang: jambak berawal di garis rambut dan bertemu di sanggul
    hair(s, [-58, -34, -11, 11, 34, 58].map((a) => ({ a, from: 80, to: 14, w: 0.07, lift: 0.01, thick: 0.03 })));
    temples(s, 122, 0.055);
    s.begin(0.02).ell([0, 0.345, -0.1], [0.115, 0.1, 0.115], "hair", undefined, tail);
    s.begin(0).ell([0, 0.288, -0.09], [0.108, 0.03, 0.108], "sabuk", euler(-12, 0, 0));
    // kumis & janggut
    s.begin(0.035);
    for (const d of sides) s.tongue([d * 0.02, -0.128, 0.215], [d * 0.11, -0.12, 0.225], [d * 0.18, -0.225, 0.17], 0.04, "hair", 3, 0.02);
    s.begin(0.05);
    for (const d of sides) s.tongue([d * 0.165, -0.12, 0.1], [d * 0.15, -0.25, 0.15], [d * 0.06, -0.35, 0.16], 0.062, "hair", 3, 0.03);
    s.tongue([0, -0.2, 0.15], [0, -0.34, 0.24], [Math.sin(p.ph * TAU) * 0.02, -0.5, 0.18 + p.wind * 0.05], 0.1, "hair", 4, 0.028);
  },
  hand(s, _hl, hr, p) {
    const n = Math.hypot(...p.grip), u: V3 = [p.grip[0] / n, p.grip[1] / n, p.grip[2] / n];
    const at = (d: number): V3 => [hr[0] + u[0] * d, hr[1] + u[1] * d, hr[2] + u[2] * d];
    s.begin(0.02).cap(at(-0.72), at(0.66), 0.032, 0.04, "kayu");
    const side: V3 = Math.abs(u[1]) > 0.7 ? [1, 0, 0] : [0, 1, 0];
    s.begin(0.03);
    for (const q of sides) {
      const b = at(0.62), m = at(0.78), t = at(1.0);
      s.tongue(b, [m[0] + side[0] * q * 0.23, m[1] + side[1] * q * 0.23, m[2]], [t[0] + side[0] * q * 0.05, t[1] + side[1] * q * 0.05, t[2]], 0.042, "kayu", 4, 0.022);
    }
    s.begin(0).rock(at(0.82), [0.085, 0.13, 0.085], 77, "kristal", 10);
  },
  tweak(clip, p, i) {
    // tangan kanan selalu menggenggam tongkat
    if (clip === "idle" || clip === "talk") return { hr: [-0.2, -0.23, 0.17] };
    if (clip === "walk") return { hr: [-0.19, -0.22, 0.17 + p.hr[2] * 0.25] };
    if (clip === "lose") return { hr: [-0.12, -0.17, 0.29], grip: [0, 1, 0.1] };
    if (clip === "win") return { jump: 0, y: Math.max(-1, p.y), fl: [0.12, 0, 0.02], tl: 0, tr: 0, hr: [-0.19, [0, -0.05, 0.16, 0.26, 0.28, 0.26, 0.2, 0.12][i], 0.15] };
    return {};
  },
};

/* ---------------- SEKAR: peramu tanaman ---------------- */
export const sekar: Look = {
  name: "sekar",
  mats: {
    skin: SKIN.terang, hair: dye("#6b3a34"), kebaya: dye("#e8788a"), krem: dye("#fbf0dc", { step: 0.75 }), batik: dye("#3b4f8f"), legging: dye("#4a3a5c"),
    selop: dye("#a8583c"), gold: GOLD, melati: dye("#fffaf0", { step: 0.6 }), daun: dye("#5da348"), anyam: dye("#c9964c"),
  },
  legs: { kind: "rok", mat: "batik", paint: kawung, shin: "legging" },
  shoe: { mat: "selop" },
  top: { mat: "kebaya", inner: "krem", open: 0.045 },
  sleeve: { mat: "kebaya", len: 2, cuff: "krem" },
  iris: "#7a4a2a",
  body(s) {
    s.begin(0).box([0, 0.56, 0], [0.19, 0.022, 0.143], 0.02, "gold");
    // bakul rotan bertali
    s.begin(0.02).cap([0, 0.68, -0.2], [0, 0.88, -0.21], 0.11, 0.128, "anyam", (_l, q) => ({ bias: Math.sin(q[1] * 55) * Math.sin(q[0] * 48) > 0 ? 0.16 : -0.08 }));
    s.begin(0.03); for (const [x, y, z] of [[-0.08, 1.02, -0.225], [0.065, 1.035, -0.2], [0, 1.0, -0.29]] as V3[]) s.ell([x, y, z], [0.075, 0.06, 0.075], "daun", undefined, (_l, q) => ({ bias: Math.sin(q[0] * 60) * Math.sin(q[1] * 60 + q[2] * 50) > 0.2 ? 0.2 : 0 }));
    for (const d of sides) s.begin(0).cap([d * 0.115, 1.055, 0.0], [d * 0.12, 0.98, 0.1], 0.022, 0.022, "anyam").cap([d * 0.12, 0.98, 0.1], [d * 0.13, 0.74, 0.135], 0.022, 0.02, "anyam");
  },
  head(s, p) {
    scalpBase(s, 0.008, 0);
    s.begin(0.05).ell([0, -0.03, -0.1], [0.215, 0.15, 0.15], "hair", undefined, tail);
    // ekor kuda samping, panjang
    s.begin(0.04).ell([0.1, 0.2, -0.24], [0.085, 0.085, 0.085], "hair", undefined, tail);
    s.begin(0.03); strand(s, [0.13, 0.2, -0.29], [0.35, -0.5, -0.45], 0.7, 0.092, "hair", p, { sway: 0.1, paint: tail });
    s.begin(0).ell([0.095, 0.19, -0.235], [0.074, 0.074, 0.045], "gold", euler(20, 20, 0));
    // poni belah samping
    hair(s, [
      { a: 26, from: 24, to: 106, sweep: -84, w: 0.09, lift: 0.02, thick: 0.03 },
      { a: 28, from: 26, to: 101, sweep: -58, w: 0.09, lift: 0.024, thick: 0.036 },
      { a: 30, from: 26, to: 92, sweep: -36, w: 0.085, lift: 0.02, thick: 0.042 },
      { a: 34, from: 26, to: 100, sweep: 14, w: 0.08, lift: 0.02, thick: 0.034 },
    ]);
    for (const d of sides) hair(s, [{ a: d * 62, from: 38, to: 146, sweep: d * 2, w: 0.075, lift: 0.0, thick: 0.03 }]);
    // melati di telinga
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; s.begin(0).ell([0.278, 0.12 + Math.cos(a) * 0.05, 0.05 + Math.sin(a) * 0.05], [0.028, 0.034, 0.034], "melati"); }
    s.begin(0).ell([0.3, 0.12, 0.05], [0.025, 0.026, 0.026], "gold");
  },
};

/* ---------------- BANYU: anak nelayan bercaping ---------------- */
export const banyu: Look = {
  name: "banyu",
  mats: {
    skin: SKIN.gelap, hair: dye("#2b2a3f"), rompi: dye("#3a86c8"), kaus: dye("#f4ead8", { step: 0.8 }), celana: dye("#c9b184"), selop: dye("#4a5a72"),
    caping: dye("#e6c36c"), pita: dye("#d9503f"), tali: dye("#8a5a34"), jala: dye("#6fb7b0"),
  },
  legs: { kind: "pendek", mat: "celana" },
  shoe: { mat: "selop", sole: "tali", sandal: true },
  top: { mat: "rompi", inner: "kaus", open: 0.085 },
  sleeve: { mat: "kaus", len: 1 },
  iris: "#2f6fb0",
  body(s) {
    s.begin(0).box([0, 0.563, 0], [0.19, 0.028, 0.144], 0.026, "pita");
    // jala tergulung di pinggang belakang
    s.begin(0.02).ell([0.02, 0.73, -0.165], [0.14, 0.11, 0.07], "jala", undefined, (_l, q) => ({ bias: Math.abs(Math.sin(q[0] * 38 + q[1] * 38)) < 0.35 || Math.abs(Math.sin(q[0] * 38 - q[1] * 38)) < 0.35 ? 0.22 : -0.14 }));
    s.begin(0).cap([-0.13, 1.03, 0.07], [0.15, 0.68, 0.13], 0.024, 0.024, "tali");
  },
  head(s, p) {
    scalpBase(s, -0.012);
    backfall(s, { to: 120, lift: 0.04 });
    temples(s, 116, 0.06);
    hair(s, [
      { a: 0, from: 52, to: 103, sweep: -46, w: 0.075, lift: 0.03 },
      { a: 4, from: 52, to: 107, sweep: -24, w: 0.075, lift: 0.03, thick: 0.034 },
      { a: 8, from: 52, to: 102, sweep: 4, w: 0.075, lift: 0.03, thick: 0.034 },
      { a: 14, from: 52, to: 104, sweep: 24, w: 0.075, lift: 0.03 },
    ]);
    // caping
    const anyam: Paint = (_l, q, n) => { const r = Math.hypot(q[0], q[2]); void n; return { bias: Math.sin(r * 70) > 0.35 ? -0.16 : 0.02 }; };
    s.push([0, 0.19, -0.02], euler(-9, 0, 4));
    s.begin(0.02).cap([0, 0.0, 0], [0, 0.235, 0], 0.0, 0.0, "caping");
    s.prims.pop();
    for (let i = 0; i < 7; i++) { const t = i / 6; s.ell([0, t * 0.22, 0], [0.43 * (1 - t) + 0.035, 0.032, 0.43 * (1 - t) + 0.035], "caping", undefined, anyam); }
    s.begin(0).ell([0, 0.072, 0], [0.335, 0.034, 0.335], "pita");
    s.pop();
    s.begin(0); strand(s, [0.255, 0.12, 0.02], [0.03, -1, 0.02], 0.3, 0.02, "tali", p, { sway: 0.05, seg: 4 });
  },
};

/* ---------------- NYI KENANGA: penari topeng ---------------- */
export const kenanga: Look = {
  name: "kenanga",
  mats: {
    skin: SKIN.terang, hair: dye("#2a2440"), kain: dye("#7a3f9c"), kemben: dye("#b8408c"), selendang: dye("#f2c04a"), legging: dye("#3a2a55"),
    selop: dye("#5b2f73"), gold: GOLD, bunga: dye("#f08a3c"), topeng: dye("#fbf3e6", { step: 0.7 }), merah: dye("#d8343a"),
  },
  legs: { kind: "rok", mat: "kain", paint: kawung, shin: "legging" },
  shoe: { mat: "selop", sole: "gold" },
  top: { mat: "kemben", bare: true },
  sleeve: { mat: "kemben", len: 0 },
  wrist: "gold",
  iris: "#8a3fb0",
  body(s, p) {
    s.begin(0).box([0, 0.905, 0], [0.18, 0.02, 0.136], 0.02, "gold");
    s.begin(0).box([0, 0.56, 0], [0.192, 0.026, 0.144], 0.024, "gold");
    // selendang dua ujung
    s.begin(0.03).ell([0, 1.015, -0.05], [0.215, 0.042, 0.115], "selendang");
    for (const d of sides) { s.begin(0.02); ribbon(s, [d * 0.185, 1.01, -0.09], [d * 0.5, -0.25, -0.55], 0.7, 0.072, "selendang", p, { phase: d }); }
  },
  head(s, p) {
    scalpBase(s, 0.008);
    // rambut lurus panjang sampai pinggang
    s.begin(0.05); for (const x of [-0.17, -0.085, 0, 0.085, 0.17]) strand(s, [x, 0.02, -0.17], [x * 0.35, -0.9, -0.2], 0.72, 0.083, "hair", p, { phase: x * 4, sway: 0.05, seg: 5, paint: tail });
    // poni rata
    hair(s, [-32, -11, 11, 32].map((a, i) => ({ a, from: 24, to: 98 + (i % 2), sweep: 0, w: 0.09, lift: 0.012, thick: 0.034 })));
    for (const d of sides) hair(s, [{ a: d * 60, from: 34, to: 152, sweep: d * 3, w: 0.09, lift: 0.0, thick: 0.03 }]);
    // jamang emas + kenanga
    s.begin(0).ell([0, 0.17, -0.02], [0.292, 0.032, 0.28], "gold", euler(-10, 0, 0));
    for (const [x, h] of [[-0.11, 0.07], [0, 0.11], [0.11, 0.07]]) s.begin(0).tongue([x, 0.21, 0.23 - Math.abs(x) * 0.3], [x, 0.25 + h * 0.4, 0.24 - Math.abs(x) * 0.3], [x, 0.25 + h, 0.2 - Math.abs(x) * 0.3], 0.038, "gold", 3, 0.018);
    s.begin(0.02); for (let i = 0; i < 4; i++) s.ell([-0.27 + i * 0.012, 0.17 - i * 0.055, -0.08 - (i % 2) * 0.05], [0.042, 0.042, 0.042], "bunga");
    // topeng digantung di samping kepala
    s.begin(0.02).ell([0.29, 0.1, -0.07], [0.035, 0.115, 0.09], "topeng");
    s.begin(0).ell([0.315, 0.14, -0.03], [0.02, 0.018, 0.026], "merah");
    s.begin(0).ell([0.315, 0.045, -0.06], [0.02, 0.016, 0.034], "merah");
  },
};

/* ---------------- BIMA: jawara bertubuh kekar ---------------- */
export const bima: Look = {
  name: "bima",
  bulk: 1.32,
  mats: {
    skin: SKIN.gelap, hair: dye("#2a2230"), rompi: dye("#4a3040"), celana: dye("#3a3346"), putih: dye("#ece8e0", { step: 0.8 }), hitam: dye("#38323f", { step: 0.6 }),
    merah: dye("#c8322e"), gold: GOLD, bot: dye("#6e4630"), sol: dye("#38241e"),
  },
  legs: { kind: "celana", mat: "celana" },
  shoe: { mat: "bot", sole: "sol", boot: true },
  top: { mat: "rompi", inner: "skin", open: 0.1 },
  sleeve: { mat: "rompi", len: 0 },
  wrist: "gold",
  iris: "#7a3a1e",
  body(s, p) {
    // sarung poleng + sabuk merah
    s.begin(0.02).box([0, 0.455, 0], [0.262, 0.1, 0.185], 0.07, "putih", undefined, poleng);
    s.begin(0).box([0, 0.572, 0], [0.254, 0.034, 0.188], 0.03, "merah");
    s.begin(0.02); strand(s, [-0.15, 0.555, 0.18], [-0.15, -0.7, 0.15], 0.25, 0.042, "merah", p, { sway: 0.05, seg: 4 });
    s.begin(0).ell([0, 0.572, 0.19], [0.046, 0.04, 0.024], "gold");
    // kalung tali
    s.begin(0).cap([-0.11, 1.05, 0.08], [0, 0.94, 0.165], 0.02, 0.02, "merah").cap([0.11, 1.05, 0.08], [0, 0.94, 0.165], 0.02, 0.02, "merah");
    s.begin(0).ell([0, 0.92, 0.17], [0.034, 0.042, 0.024], "gold");
  },
  head(s) {
    // disisir ke gelung kecil + ikat kepala
    scalpBase(s, -0.004);
    hair(s, [-150, -100, -50, -17, 17, 50, 100, 150].map((a) => ({ a, from: Math.abs(a) > 90 ? 70 : 84, to: 12, w: 0.075, lift: 0.006, thick: 0.022 })));
    s.begin(0.02).ell([0, 0.31, -0.1], [0.088, 0.08, 0.088], "hair", undefined, tail);
    s.begin(0).ell([0, 0.262, -0.09], [0.084, 0.028, 0.084], "gold", euler(-12, 0, 0));
    s.begin(0).ell([0, 0.125, -0.012], [0.28, 0.05, 0.268], "merah", euler(-8, 0, 0));
    s.begin(0.02).tongue([-0.02, 0.15, -0.27], [-0.1, 0.08, -0.36], [-0.12, -0.06, -0.38], 0.045, "merah", 3, 0.02).tongue([0.03, 0.15, -0.27], [0.1, 0.1, -0.36], [0.16, -0.02, -0.37], 0.045, "merah", 3, 0.02);
    // kumis tebal & jambang
    s.begin(0.03);
    for (const d of sides) s.tongue([d * 0.01, -0.132, 0.216], [d * 0.09, -0.122, 0.232], [d * 0.165, -0.1, 0.18], 0.034, "hair", 3, 0.022);
    s.begin(0.04); for (const d of sides) s.tongue([d * 0.238, 0.05, 0.05], [d * 0.245, -0.08, 0.07], [d * 0.18, -0.19, 0.09], 0.046, "hair", 3, 0.03);
  },
};

export const LOOKS: Look[] = [raka, sekar, banyu, kenanga, bima, kiarga];
export const TRAINERS = Object.fromEntries(LOOKS.map((l) => [l.name, trainer(l)]));
export type { Pose };

/** badan polos: acuan anatomi, dipakai untuk memeriksa rangka sebelum diberi kostum. */
export const polos: Look = {
  name: "polos",
  mats: { skin: SKIN.sawo, hair: dye("#6b4a3a"), celana: dye("#7d8494") },
  legs: { kind: "pendek", mat: "celana" }, shoe: { mat: "skin" }, top: { mat: "skin" }, sleeve: { mat: "skin", len: 0 },
  head() {},
};

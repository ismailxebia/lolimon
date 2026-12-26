/** Layangga, tupai angin milik Jingga. +Z ke depan, Y=0 di telapak kaki. */
import { Sculpt, euler, ramp, mix3, lerp, type Mat, type V3 } from "./sdf";
import type { Model } from "./models";

const mats: Record<string, Mat> = {
  bulu: { ramp: ramp("#762336", "#b63820", "#eb6220", "#ff9832", "#ffc459") },
  madu: { ramp: ramp("#c04423", "#ee7421", "#ffae39", "#ffda73") },
  susu: { ramp: ramp("#a9573a", "#e29558", "#ffda93", "#fff2ca", "#fffdf0"), bias: 0.08 },
  kayu: { ramp: ramp("#311630", "#552234", "#813531", "#a94727") },
  kain: { ramp: ramp("#0c2437", "#095158", "#098477", "#25c597", "#7ff8b5") },
  emas: { ramp: ramp("#98321d", "#ef831c", "#ffd34f", "#fff9b0"), spec: 0.45 },
  tinta: { ramp: ramp("#120f23", "#29142b") },
  iris: { ramp: ramp("#116366", "#14b591", "#83efaf"), emissive: 0.3 },
  kilau: { ramp: ramp("#fffdf5", "#fffdf5"), emissive: 0.36 },
};
const dasar = {
  fase: 0, naik: 0, maju: 0, condong: 8, miring: 0, tunduk: -5, toleh: -16, telinga: 0,
  rentang: 0, luncur: 0, langkah: 0, angkat: 0, pukul: 0, ekor: 0, jatuh: 0,
  tutup: false, buka: false,
};
type Pose = typeof dasar;
const TAU = Math.PI * 2;
const sisi = [-1, 1];

// Bulu mengembang di tengah lengkung dan menipis di ujung. Gerak merambat dari pinggul.
function ekor(s: Sculpt, p: Pose, pangkal: V3) {
  const rel: V3[] = [
    pangkal, [0, 0.43, -0.64], [0.03, 0.48, -1.03], [0.09, 0.69, -1.34],
    [0.19, 0.99, -1.48], [0.28, 1.31, -1.43], [0.36, 1.55, -1.26],
    [0.4, 1.64, -1.02], [0.42, 1.56, -0.82], [0.43, 1.39, -0.72],
  ];
  const tebal = [0.17, 0.19, 0.27, 0.36, 0.43, 0.44, 0.37, 0.26, 0.15, 0.025];
  const titik = rel.map(([x, y, z], i): V3 => {
    if (!i) return pangkal;
    const u = i / (rel.length - 1), t = p.fase * TAU - 2.1 * u;
    const ayun = Math.sin(t) * u, k = p.luncur;
    const diam: V3 = [
      x + 0.14 * ayun,
      lerp(y + 0.11 * ayun + p.ekor * u + p.naik * 0.45, 0.43, p.jatuh),
      z + 0.085 * u * Math.cos(t) - p.jatuh * 0.36 * u,
    ];
    const terbang: V3 = [
      0.14 * ayun - 0.012 * u * p.miring,
      pangkal[1] + 0.14 * u + 0.14 * Math.sin(4 * u) + 0.23 * ayun + p.ekor * u,
      lerp(pangkal[2], -2.13, u),
    ];
    return mix3(diam, terbang, k);
  });
  const r = (i: number) => tebal[i] * (1 - p.luncur * 0.32);
  s.begin(0.11);
  for (let i = 0; i < titik.length - 1; i++) {
    s.cap(titik[i], titik[i + 1], r(i), r(i + 1), "bulu", ([u], _, n) => {
      const a = i + u + 0.48 * n[2] + 0.19 * Math.cos(n[0] * 8);
      if (a > 5.58) return { mat: "susu" };
      if (a < 1.6) return { mat: "kayu" };
      if (n[2] > 0.62 && a > 2.4) return { mat: "madu" };
    });
  }
}

function kepala(s: Sculpt, p: Pose) {
  s.push([0, 0.785, 0.18], euler(p.tunduk - p.condong * 0.92, p.toleh, -p.miring * 0.56));
  s.begin(0.12).ell([0, 0, 0], [0.608, 0.535, 0.52], "bulu", undefined, ([x, y, z]) => {
    if (y < -0.13 + 0.11 * x * x) return { mat: "susu" };
    if (z > 0 && Math.abs(x) < 0.23 * (1 - y) && y > 0.18) return { mat: "madu" };
  });
  for (const d of sisi) {
    // Ujung telinga meruncing mengikuti arah angin.
    s.push([d * 0.38, 0.32, -0.045], euler(-13 - p.telinga, 15 * d, -d * (30 + p.telinga * 0.42)));
    s.begin(0.06).ell([0, 0.146, 0], [0.21, 0.32, 0.145], "kayu", undefined, ([x, y, z]) => {
      if (z > 0.6 && Math.abs(x) < 0.59 && y < 0.68) return { mat: "susu" };
      if (y < 0.18) return { mat: "bulu" };
    });
    s.tongue([0, 0.29, 0], [0, 0.47, -0.04], [-d * 0.02, 0.59, -0.14], 0.125, "kayu", 3);
    s.pop();

    s.begin(0.1).ell([d * 0.342, -0.173, 0.20], [0.265, 0.196, 0.248], "susu");
    s.tongue([d * 0.455, -0.15, 0.154], [d * 0.67, -0.12, 0.05], [d * 0.704, -0.021, -0.035], 0.115, "susu", 3);
    // Lesung pipi krem dan alis pendek membingkai mata.
    s.begin(0).ell([d * 0.332, 0.237, 0.358], [0.103, 0.041, 0.042], "susu", euler(0, d * 35, d * 18));
    const mata = euler(0, d * 37, -d * 9);
    if (p.tutup) {
      s.begin(0).ell([d * 0.33, 0.042, 0.431], [0.15, 0.031, 0.057], "tinta", mata);
    } else {
      s.begin(0).ell([d * 0.33, 0.042, 0.421], [0.142, 0.177, 0.084], "tinta", mata, ([x, y]) => {
        if (Math.hypot(x + 0.22, y - 0.33) < 0.33) return { mat: "kilau" };
        if (y < -0.17 && Math.hypot(x, y) < 0.87 && Math.hypot(x + d * 0.12, y - 0.14) > 0.58) return { mat: "iris" };
      });
    }
  }
  s.begin(0.08);
  for (const d of sisi) s.ell([d * 0.091, -0.12, 0.47], [0.145, 0.112, 0.141], "susu");
  s.begin(0).ell([0, -0.055, 0.596], [0.085, 0.057, 0.05], "tinta");
  if (p.buka) s.begin(0).ell([0, -0.212, 0.495], [0.103, 0.092, 0.058], "tinta", undefined, ([, y]) => y < -0.2 ? { mat: "bulu" } : undefined);
  s.begin(0.07).tongue([-0.08, 0.397, 0.14], [-0.05, 0.655, 0.02], [0.16, 0.63, -0.156], 0.144, "madu");
  s.pop();
}

function bentuk(p: Pose) {
  const s = new Sculpt(), t = p.fase * TAU;
  const { rentang, luncur, jatuh } = p;
  const badan = () => s.push([0, 0.805 + p.naik - jatuh * 0.4, p.maju], euler(p.condong, 0, p.miring));
  badan();
  const pinggul = s.w([0, -0.24, -0.2]);
  s.pop();
  ekor(s, p, pinggul);
  badan();
  s.begin(0.16).ell([0, -0.055, 0], [0.438, 0.59, 0.39], "bulu");
  s.ell([0, -0.042, 0.198], [0.342, 0.477, 0.277], "susu");
  for (const d of sisi) {
    const langkah = p.langkah * d;
    const pangkal = s.w([0.306 * d, -0.2, -0.09]);
    const kaki: V3 = [d * (0.356 + jatuh * 0.19), 0.128 + Math.max(0, p.angkat * d), 0.04 + langkah + 0.07 * d];
    const lipat = Math.max(0, (luncur - 0.54) / 0.46);
    const tapak = mix3(kaki, s.w([d * 0.77, -0.79, -0.095]), lipat);
    s.pop();
    const lutut = mix3(pangkal, tapak, 0.48);
    lutut[2] += 0.18 * (1 - luncur);
    s.begin(0.11).cap(pangkal, lutut, 0.285, 0.244, "bulu");
    s.cap(lutut, tapak, 0.17, 0.118, "kayu");
    s.push(tapak, euler(lipat * 55, d * 14));
    s.begin(0.05).ell([0, 0, 0.095], [0.201, 0.128, 0.279], "kayu", undefined, ([,, z]) => z > 0.46 ? { mat: "susu" } : undefined);
    s.pop();
    badan();

    // Selaput hanya terlihat saat lengan membuka.
    const tangan = mix3([0.30 * d, 0.016 - langkah * 0.22, 0.49 - langkah * 0.64], [1.42 * d, 0.39 + 0.11 * Math.sin(t), 0.105], rentang);
    const siku = mix3([d * 0.473, 0, 0.15], [d * 0.88, 0.315, 0], rentang);
    // Angkat siku bersama bahu yang menukik supaya tinju mengarah ke depan.
    const dorong = p.pukul * (d < 0 ? 1 : 0.48);
    tangan[1] += dorong * 0.98;
    tangan[2] += dorong * 0.59;
    siku[1] += dorong * 0.51;
    siku[2] += dorong * 0.33;
    const r = Math.max(0, rentang - 0.13) / 0.87;
    if (r > 0) {
      s.begin(0.02).ell([d * (0.305 + 0.42 * r), -0.085, -0.087], [0.12 + r * 0.71, 0.43 + 0.16 * r, 0.08], "kain", euler(0, 0, d * 32 * r), ([x, y]) =>
        Math.hypot(x, y) > 0.84 ? { mat: "susu" } : undefined);
    }
    s.begin(0.08).cap([d * 0.302, 0.226, 0.064], siku, 0.181, 0.137, "bulu");
    s.cap(siku, tangan, 0.148, 0.13, "bulu", ([u]) => u > 0.56 ? { mat: "kayu" } : undefined);
    s.ell(tangan, [0.153, 0.156, 0.158], "kayu");
  }

  // Syal hijau, lonceng di dada dan peniti amplop di tengkuk.
  s.begin(0.04).ell([0, 0.343, 0.075], [0.518, 0.166, 0.495], "kain", euler(4, 0, -7));
  s.ell([0, 0.297, 0.091], [0.505, 0.122, 0.471], "kain", euler(8, 0, 11));
  s.begin(0).ell([0, 0.178, 0.556], [0.116, 0.114, 0.092], "emas");
  s.push([-0.15, 0.292, -0.383], euler(13, 21, -14));
  s.begin(0).box([0, 0, 0], [0.191, 0.121, 0.042], 0.024, "susu", undefined, ([x, y]) =>
    Math.abs(y - Math.abs(x) * 0.62 + 0.039) < 0.026 ? { mat: "kayu" } : undefined);
  s.pop();
  kepala(s, p);
  s.pop();
  return s;
}

const klip = (name: string, fps: number, n: number, pose: (u: number, t: number) => Partial<Pose>, loop = true) => ({
  name, fps, loop, frames: Array.from({ length: n }, (_, i) => {
    const fase = i / (loop ? n : n - 1);
    return { ...dasar, fase, ...pose(fase, fase * TAU) };
  }),
});
const halus = (k: number) => k * k * (3 - 2 * k);
const diam = (_: number, t: number) => ({
  naik: 0.037 * Math.sin(t), condong: 9 + 2.2 * Math.cos(t),
  toleh: -20 - 6 * Math.sin(t - 0.35), tunduk: -6 + 2.6 * Math.cos(t - 0.4),
  telinga: 14 * Math.max(0, Math.sin(t - 1)) ** 8,
});
const siap = (k: number) => ({
  naik: -0.19 * k, condong: 10 + 23 * k, toleh: -14 * (1 - k),
  telinga: 26 * k, ekor: 0.18 * k, rentang: 0.2 * k, tunduk: 3 * k - 4,
});
const anims = [
  klip("idle", 7, 13, diam),
  klip("blink", 7, 13, (u, t) => ({ ...diam(u, t), tutup: true })),
  // Kaki tumpu mundur dengan laju yang sama dengan gerak maju di arena.
  klip("run", 20, 8, (u, t) => ({
    condong: 32 - 4 * Math.cos(2 * t), naik: -0.06 + 0.08 * Math.cos(2 * t),
    langkah: 0.44 * (1 - 4 * Math.min(u, 1 - u)), angkat: -0.26 * Math.sin(t),
    luncur: 0.54, telinga: 32, toleh: 0, miring: 6 * Math.sin(t),
  })),
  klip("windup", 14, 5, u => siap(halus(u)), false),
  klip("strike", 24, 5, u => ({
    condong: 40 + 12 * Math.sin(u * Math.PI), pukul: Math.sin(u * Math.PI),
    rentang: 0.63 - 0.39 * u, toleh: 0, telinga: 35, miring: 9, luncur: 0.76,
    buka: true, maju: 0.25 * Math.sin(u * Math.PI),
  }), false),
  klip("roar", 10, 8, (u, t) => {
    const k = Math.sin(Math.PI * u) ** 2;
    return { condong: 8 - 17 * k, rentang: 0.96 * k, naik: 0.069 * k,
      toleh: -16 * (1 - k), buka: k > 0.4, tunduk: -5 - 12 * k, ekor: -0.09 * Math.sin(t) };
  }),
  klip("leap", 14, 8, (_, t) => ({
    condong: 61 + 4 * Math.sin(t), rentang: 0.99, naik: 0.01, luncur: 1,
    telinga: 38, toleh: 0, miring: 6 * Math.sin(t), tunduk: 1,
  })),
  klip("land", 19, 6, u => {
    const k = halus(Math.min(1, u / 0.4)), j = 1 - halus(Math.max(0, (u - 0.4) / 0.6));
    return { ...siap(j), condong: 10 + 22 * j + 29 * (1 - k), naik: -0.19 * k * j,
      rentang: 0.99 - 0.79 * k - 0.2 * (1 - j), luncur: (1 - k) * 0.48 + j * 0.52 };
  }, false),
  klip("hurt", 16, 5, u => ({
    ...siap(Math.sin(u * Math.PI) * 0.7), condong: lerp(-20, 10, halus(u)),
    miring: -12 * (1 - u), tutup: u < 0.78, buka: u < 0.5, rentang: 0.55 * (1 - u),
  }), false),
  klip("faint", 12, 6, u => ({
    jatuh: halus(u), condong: 10 + 55 * halus(u), tunduk: 12 * u,
    miring: 9 * u, tutup: true, telinga: 45 * u, rentang: 0.45 * u,
  }), false),
];

export const layangga: Model = {
  name: "layangga", w: 104, h: 90, ox: 52, oy: 68, ppu: 40, besar: 0.55, dirs: 16,
  pitch: 15, edge: 0.15, mats, anims, build: bentuk,
};

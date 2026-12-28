/** Susunan lembar ukiran Candi Wening (public/candi/relief.png), dipakai pembuatnya (tools/candi/relief.ts) dan pemahat dindingnya (candiBangun.ts). */
export const SEL = { w: 72, h: 100 }, LEMBAR = { w: 216, h: 158 }, KALA = { x: 0, y: 100, w: 64, h: 58 };
export const PANEL = ["kalpataru", "kerawang", "teratai"] as const;
export type Panel = (typeof PANEL)[number];
/** cat pudar arca naga, pengali warna batunya: sisik, kulit kepala, mata, biji mata, gigi, emas, rongga mulut, ruas perut, batu polos. */
export const CAT: [number, number, number][] = [[1.42, 1.86, 1.66], [1.85, 2.02, 1.74], [3.3, 2.8, 1.9], [0.24, 0.16, 0.17], [3.1, 2.9, 2.5], [2.85, 1.98, 0.92], [0.95, 0.34, 0.3], [2.25, 2.05, 1.6], [1.95, 1.84, 1.62]];

import { kurva, type Sikap } from "../gerak";
import type { V3 } from "../cetak";

export const DETIK_ALIH = 4.8;
export const HENTAK = .325;
const TALI: V3 = [-3.5, 2.9, 6.9];
const PIJAK: V3 = [14.6, 0, 11.8];
const AKAR: V3 = [-12.7, 5.9, 2.65];
const TUMBUH = .19;
const RESI = { condong: 4, angguk: -2, hr: TALI, hl: PIJAK, pegang: 1, wr: 4, tr: 0, tl: 1 } as const;
const RIMBA = { condong: 10, angguk: -1, hr: AKAR, hl: [20.1,0,13.6] as V3, wr: 9, zr: 31, y: -2.6,
  fr: [-5.4,0,-1] as V3, fl: [5.4,0,2] as V3, tumbuh: TUMBUH, tl: 1 } as const;

// Dua badan memakai kurva yang sama persis selama perubahan. Pergelangan
// kanan melepas tali sebelum kayu menjalar dari telapak ke bahu.
const alih = kurva([
  { t: 0, ...RESI },
  { t: .075, ...RESI, angguk: 6, y: -1, condong: 7, mata: "tutup" },
  { t: .15, ...RESI, angguk: 12, y: -3, condong: 11, putar: 5, hr: [-2.2,5,7], mata: "tutup" },
  { t: .236, ...RESI, angguk: -11, condong: -4, putar: -10, miring: 4,
    hl: [17,12,13], zl: -9, wl: 8, hr: [-1,11,12], pegang: 0, mata: "tajam" },
  { t: .28, ...RESI, angguk: -10, condong: -5, putar: -9, miring: 5,
    hl: [20.6,14,14.8], zl: -3, wl: 3, hr: [-3,12,11], pegang: 0, mata: "tajam" },
  { t: HENTAK, hl: [23.6,0,16.18], hr: [-6,7,8], fr: [-2,0,-1], fl: [5.4,0,2],
    y: -6, angguk: 17, condong: 18, putar: -7, miring: -5, tr: 0, tl: 1, mata: "tutup" },
  { t: .38, ...RIMBA, tumbuh: 0, y: -5.6, angguk: 14, condong: 16, putar: -5,
    miring: -4, hr: [-8,6,6], cengkeram: .65, mata: "tutup" },
  { t: .5, ...RIMBA, tumbuh: .043, y: -5, condong: 13, angguk: 10, putar: -3, hr: [-9,5,7], cengkeram: .91, mata: "tutup" },
  { t: .64, ...RIMBA, tumbuh: .108, y: -3.5, condong: 8, angguk: 7, hr: [-12,9,10], wr: -9, zr: 17, cengkeram: .42, mata: "tutup" },
  { t: .74, ...RIMBA, tumbuh: .156, condong: 4, angguk: 6, hr: [-10,13,12], wr: -16, zr: 8, cengkeram: .86, mata: "tutup" },
  { t: .801, ...RIMBA, y: -1.95, condong: 1, angguk: -12, putar: 0, hr: [-15,13,6], wr: 14, zr: 13, cengkeram: -.81, mata: "tajam" },
  { t: .875, ...RIMBA, y: -3.3, condong: 13, angguk: -1, putar: -5, hr: [-12,4.8,4], wr: 18, zr: 27, cengkeram: -.39, mata: "tajam" },
  { t: .95, ...RIMBA, y: -2.1, condong: 8.5, angguk: -4, cengkeram:.32 },
  { t: 1, ...RIMBA },
], false);

export const adeganWana = {
  alih: { count:96, fps:96/DETIK_ALIH, loop:false, f:(t:number) => {
    const s=alih(t);
    s.p.pegang=Math.max(0,Math.min(1,s.p.pegang));
    s.p.tumbuh=Math.max(0,Math.min(TUMBUH,s.p.tumbuh));
    // Ujung bawah menyimpang 1.7 piksel dari sumbu gagang. Setelah
    // menghentak, pertahankan titik pijak sewaktu ruas kayu memanjang.
    if (t >= HENTAK) {
      const skala = (1+TUMBUH)/(1+s.p.tumbuh);
      s.p.hl = [1.7+(RIMBA.hl[0]-1.7)*skala, 0, RIMBA.hl[2]*skala];
      s.p.zl = s.p.wl = 0;
    }
    return s;
  } },
};

export const sikapWana = (rimba: boolean) => ({ p, r }: Sikap, klip: string, t: number): Sikap => {
  const diam = klip === "idle" || klip === "idleKhas" || klip === "talk" || klip === "wibawa";
  const jalan = klip === "walk" || klip === "jelajah" || klip === "lari";
  const lari = klip === "lari", perintah = klip === "command", jaga = klip === "brace";
  const dasar = rimba ? RIMBA : RESI;
  const langkah = Math.cos(2 * Math.PI * t);
  const hl: V3 = [...dasar.hl];
  let wl = 0, zl = 0;
  if (jalan) {
    // Tongkat maju bersama kaki kanan, menapak selama setengah langkah.
    const naik = Math.max(0, -Math.sin(2*Math.PI*t));
    hl[1] = lari ? 4 + 2*naik : naik*naik*3.5;
    hl[2] += langkah * (lari ? 2.5 : 3.8);
    wl = (lari ? (rimba ? 10 : 19) : 4*naik) - 5*langkah;
    zl = lari ? -4 : -3*naik;
  } else if (perintah || jaga) {
    const angkat = jaga ? .44 : Math.sin(Math.PI*Math.min(t/.74,1))**2;
    hl[1] = (rimba ? 3.5 : 10)*angkat; hl[2] += 3*angkat; wl = (rimba ? 8 : 21)*angkat; zl = (rimba ? -4 : -9)*angkat;
  } else if (klip === "lose") hl[0] -= 2;
  const tahan = diam || jalan;
  const hr: V3 = tahan ? [...dasar.hr] : [...p.hr];
  if (rimba && jalan) { hr[0] -= 1; hr[1] += p.hr[1]*.54; hr[2] += p.hr[2]*.65; }
  if (rimba && perintah) { hr[0] -= 3; hr[1] -= 2; }
  if (jaga) { hr[0] -= 2; hr[2] += 3; }
  // Gerak susulan dari siku ke pergelangan. Jari membuka saat telapak
  // didorong ke depan, lalu kembali melengkung sewaktu lengan turun.
  let wr = tahan ? dasar.wr : p.wr, zr = p.zr, cengkeram = 0;
  if (rimba) {
    const ayun = Math.sin((klip === "idleKhas" ? 8 : 2)*Math.PI*t);
    if (tahan) {
      const gerak = jalan ? langkah : ayun;
      wr += (jalan ? 10 : 4)*gerak;
      zr = RIMBA.zr + (jalan ? 5 : 3)*ayun;
      hr[1] += (jalan ? .8 : .36)*ayun;
      hr[2] += (jalan ? 1 : .53)*gerak;
      cengkeram = (jalan ? .43 : .27)*ayun;
    } else if (perintah) {
      cengkeram = .78 - 1.62*Math.max(0, Math.min(1,(t-.2)/.24)) + .4*Math.max(0,t-.55);
    } else cengkeram = jaga ? .68+.22*ayun : .35;
  }
  const lebar = rimba && !jalan ? 1 : 0;
  return {
    p: { ...p, hl, wl, zl, hr, wr, zr, cengkeram, lipat: 0, pegang: !rimba && tahan ? 1 : 0,
      condong: p.condong + (jalan || diam ? dasar.condong : 2), angguk: p.angguk - 2,
      tumbuh: rimba ? TUMBUH : 0, y: p.y + lebar*RIMBA.y,
      fr: lebar ? [...RIMBA.fr] : p.fr, fl: lebar ? [...RIMBA.fl] : p.fl },
    r: { ...r, tl: 1, tr: rimba || tahan ? 0 : r.tr },
  };
};

/**
 * TEMPLAT KARAKTER: semua yang membedakan satu tokoh dari tokoh lain ada di sini, sisanya mesin.
 *   karakter/<nama>.ts  data satu tokoh (gambar huruf, warna, tebal, sisi yang tidak terlihat)
 *   cetak.ts            data -> badan 3D     gerak.ts  rangka dan gerakan     piksel.ts  shader
 * Semua tokoh berbagi satu rangka, jadi sendi harus jatuh di baris yang sama:
 *   dagu 23 | bahu 28 | siku 39-40 | gelang 48 | ujung jari 54 | pangkal paha 50 | lutut 62-63 | mata kaki 75 | sol 81
 *
 * ATURAN GAMBAR (dari lembar konsep, 1 huruf = 1 piksel)
 *  1. Tinggi 79 piksel: rambut+kepala 22, leher 4, badan sampai ujung jaket 22, kaki 32. Kira-kira 3,6 kepala.
 *  2. Garis tepi 1 piksel dan mengikuti bahan: kulit marun, celana cokelat tua, baju & rambut nyaris hitam, sol abu-ungu.
 *  3. Tiap bahan hanya 3 tahap: dasar, teduh, garis. Terang ekstra cuma untuk rambut dan ritsleting.
 *  4. Cahaya dari kiri atas. Teduh jatuh di sisi jauh, di bawah dagu, di bawah ujung baju, dan dari lutut ke bawah.
 *  5. Garis lengan mulai dari ketiak, bukan dari bahu; bahu menyambung mulus ke badan.
 *  6. Mata 4 piksel tinggi: bulu mata tebal, putih di satu sisi, iris 1 piksel. Mulut 2 piksel tanpa garis.
 *  7. Lipatan kain hanya di siku, ketiak, selangkangan, lutut, dan pergelangan. Selebihnya bidang polos.
 */
/**
 * satu lapis gambar: [baris, kolom awal, huruf...]. Titik = kosong. Kisi 34 kolom x 84 baris.
 * Garis bawah (`_`) = lubang: bagian itu tetap mengelilingi badan, tetapi di titik ini terbuka (depan mantel, celah di antara helai rambut).
 */
export type Art = [number, number, string][];
/** kotak di gambar kepala: [baris awal, baris akhir, kolom awal, kolom akhir]. */
export type Kotak = readonly [number, number, number, number];
export const KOL = 34, BAR = 84;
/** baris dagu dan pangkal kaki. Gambar kepala yang melewati dagu = rambut panjang; gambar badan yang melewati pangkal kaki = mantel, rok, atau jubah. */
export const DAGU = 23, PINGGUL = 56;

/** huruf = PERAN, bukan warna. Mesin memilih teduh, terang, dan garis tepi dari peran; warnanya milik tiap karakter. */
export const HURUF = [
  "k", "h", "j", //                rambut: garis (juga garis baju), dasar, kilau
  "N", "n", "m", "z", //           baju luar: dasar, teduh, gelap, ritsleting
  "w", "x", "v", "u", //           baju dalam: dasar, teduh 1, teduh 2, garis
  "s", "S", "r", "g", "R", //      kulit: dasar, teduh, gelap, pekat, garis
  "T", "t", "d", "e", "D", //      celana: dasar, teduh, gelap, pekat, garis
  "b", "q", "P", //                sepatu: dasar, tali & sol, garis sol
  "i", "o", //                     iris, dalam mulut
] as const;
export type Huruf = (typeof HURUF)[number];
/** huruf tambahan untuk bahan yang tidak ada di daftar (syal, tali tas). `garis` = huruf ini sendiri garis tepi. */
export interface Tambahan { warna: string; tepi: string; teduh?: string; terang?: string; garis?: boolean }

/** kelompok bagian yang boleh punya warna sendiri: kepala | badan + lengan | pinggul + kaki + sepatu. Urutannya dipakai shader. */
export const GRUP = ["kepala", "badan", "kaki"] as const;
export type GrupWarna = (typeof GRUP)[number];

/** cat untuk sisi yang tidak terlihat di konsep. `x` = piksel dari garis tengah belakang ke samping, sama kiri dan kanan. */
export interface Belakang {
  dasar: string;
  /** kain yang dililitkan (jarik, sarung): mulai baris ini `pita` tidak berhenti di punggung, tetapi terus ke samping menurut jarak nyata keliling badan sampai bertemu bagian gambar yang terlihat jelas. Hanya untuk `punggung`. */
  lilit?: number;
  /** baris -> corak yang diulang mulai dari garis tengah. */
  pita?: Record<number, string>;
  /** tempelan: [baris awal, baris akhir, x awal, x akhir, huruf]. Menang atas pita. */
  tempel?: [number, number, number, number, string][];
}
/** rambut di samping dan belakang kepala. `x` = piksel dari tengah belakang (+ = kiri tokoh); `konsep(r, c)` membaca rambut di gambar. */
export type CatRambut = (r: number, x: number, konsep: (r: number, c: number) => string) => string;

export type Mata = "buka" | "tutup" | "tajam" | "senang" | "sedih";
/** [getaran per detik, redaman (1 = tanpa ayunan), jarak terjauh dalam piksel]. */
export type Ayunan = [number, number, number];

/** satu titik permukaan badan 3D. `t` = derajat dari depan (0) ke belakang (180); `luar` = sisi lengan/kaki yang menjauhi badan. */
export interface Titik { bagian: "kepala" | "badan" | "lengan" | "pinggul" | "kaki"; r: number; t: number; luar: boolean }
/** badan di balik rambut dan baju, dipasang di rangka dan wajah tokoh yang sama (karakter/polos.ts). */
export interface Kulit {
  ukuran: Record<"kepala" | "badan" | "pinggul", [number, number, number, number][]> & Record<"lengan" | "kaki", [number, number, number][]>;
  /** tebal sepatu yang dilepas, piksel. */
  telapak: number;
  /** huruf di satu titik. */
  cat: (b: Titik) => string;
}

/** tulang tempat benda menempel. R = kanan tokoh. */
export const TULANG = { panggul: 0, dada: 1, kepala: 2, atasR: 3, bawahR: 4, tanganR: 5, atasL: 6, bawahL: 7, tanganL: 8, pahaR: 9, betisR: 10, telapakR: 11, pahaL: 12, betisL: 13, telapakL: 14, alat: 15 } as const;
/**
 * Potongan 3D yang menempel di rangka: gumpal rambut, kacamata, tas, sabuk. Teduhnya dihitung dari arah cahaya, jadi tidak perlu dicat.
 * Letak: x = piksel dari garis tengah (+ = kiri tokoh), baris = baris gambar yang sama, z = piksel ke depan dari sumbu badan.
 */
export interface Tempelan {
  tulang: keyof typeof TULANG;
  /** bahan. Teduh, terang, dan garis tepinya mengikuti huruf itu. */
  huruf: string;
  /** lintasan [x, baris, z, jari-jari]. Satu titik = bola, dua atau lebih = batang meruncing, titik akhir = titik awal: gelang. */
  ruas: [number, number, number, number][];
  /** pengali jari-jari ke arah x, y, z: untuk bentuk pipih. */
  skala?: [number, number, number];
  /** Pertahankan orientasi penampang pada lintasan melengkung seperti tali dan sulur. */
  alir?: boolean;
  /** Sendi berantai dari pangkal jari. Setiap sudut memutar ruas berikutnya. */
  tekuk?: { sumbu: [number, number, number]; sudut: number[]; tunda: number };
  /** 1 = bulat, makin kecil makin kotak. */
  siku?: number;
  /** bagian dari rambut: menyatu dengan kepala, antargumpal hanya garis teduh. */
  rambut?: boolean;
  /** buat juga di sisi seberang. */
  kembar?: boolean;
  /** seberapa jauh ikut berayun (0 = kaku). */
  ayun?: number;
  /** false = tanpa garis tepi terhadap badan (tali tipis). */
  garis?: boolean;
  /** Bagian keris yang ikut ditarik sepanjang sumbu genggam.cabut. */
  cabut?: "gagang" | "bilah";
  /** diputar sekian derajat pada sumbu tegak di titik pertamanya (0 = tetap, + = ke kiri tokoh). */
  putar?: number;
  /**
   * ikut kain badan, bukan satu tulang: menekuk dan berayun persis seperti baju di baris yang sama, jadi tidak pernah lepas.
   * `jarak` = titik yang ada di dalam badan ditarik ke permukaan baju lalu dinaikkan sejauh ini (tali). Tanda z memilih sisi (+ dada, - punggung); titik yang sudah di luar badan dibiarkan.
   * `baris` = seluruh potongan ikut kain di satu baris itu (tas yang digantung).
   */
  lekat?: { jarak?: number; baris?: number };
}

/** Satu selendang. Panjang seluruh kain dalam piksel, satu huruf per lipatan. */
export interface Sampiran {
  panjang: number;
  lebar: number;
  warna: string;
  kelim: string;
}

export interface Karakter {
  nama: string;
  warna: Record<Huruf, string>;
  /** warna huruf yang berbeda di satu bagian saja. Contoh: `h` di sepatu bukan rambut, jadi mengganti warna rambut tidak ikut mengubah sepatu. */
  warnaBagian?: Partial<Record<GrupWarna, Partial<Record<Huruf, string>>>>;
  tambahan?: Record<string, Tambahan>;
  /** Tambahkan satu tingkat teduh pada sisi yang membelakangi cahaya dan di bawah benda. */
  bayangLipatan?: boolean;
  /** arah badan dan kepala terhadap kamera di gambar konsep (derajat). */
  sudut: { badan: number; kepala: number };
  /** pose serong dari lembar konsep, SATU-SATUNYA acuan bentuk. Dekat/jauh = kiri/kanan gambar. */
  gambar: Record<"kepala" | "badan" | "lenganDekat" | "lenganJauh" | "kaki", Art>;
  /** isi yang di gambar tertutup bagian lain (leher di balik dagu, celana di balik jaket). Tidak ikut siluet. */
  tertutup?: { badan?: Art; kaki?: Art };
  /** kolom pertama kaki jauh, dan berapa piksel kaki itu digambar lebih tinggi. */
  belahKaki: number; kakiJauhNaik: number;
  wajah: {
    mataDekat: Kotak; alisDekat: Kotak; mataJauh: Kotak; alisJauh: Kotak; mulut: Kotak;
    /** letak mata di kepala 3D: dari garis tengah, dan dari sumbu kepala ke depan. */
    jarakMata: number; depanMata: number;
    /** tempelan ekspresi di atas gambar kepala, kolomnya sama dengan gambar. Mulut: tutup, kecil, lebar. */
    rautMata: Record<Mata, Art>; rautMulut: [Art, Art, Art];
    /** pola mata jauh saat menoleh (kolom sama dengan gambar): sama dengan mata dekat, tinggal kolom luarnya yang tertutup. Bila diisi, kedua mata digeser mendatar sebagai sepasang dan polanya tetap di semua sudut. */
    mataSepasang?: Art;
    /** mulut terbuka lebar dari samping: tanpa bingkai, supaya tidak menyatu dengan garis dagu. Kosong = sama dengan `rautMulut`. */
    mulutSamping?: Art;
    /** mata jauh saat hampir menyamping: satu-dua kolom, dihitung dari 0. */
    sempit: Record<Mata, Art>;
  };
  /** cap telinga, kolom dari 0. Kosongkan bila tertutup rambut atau topi. */
  telinga?: { serong: Art; samping: Art };
  /** baris pertama dahi (di atasnya rambut). */
  dahi: number;
  /** letak telinga di pose serong, derajat dari tengah wajah (biasanya 60). */
  sudutTelinga?: number;
  /** telinga di pose serong digambar lebih ke depan daripada di pose samping sejauh ini (derajat). */
  geserTelinga: number;
  /** sisi kepala dibentangkan: kolom 0 = tengah wajah, tiap kolom satu piksel (5,73 derajat) ke belakang; titik = `rambut`. */
  sisi: Record<number, string>;
  rambut: CatRambut;
  /** [baris, depan, belakang] dalam piksel dari sumbu badan. */
  tebal: Record<"kepala" | "badan" | "pinggul", [number, number, number][]>;
  /** lekuk kepala per baris: [garis tengah wajah, pipi, belakang kepala]. */
  profil: Record<number, [number, number, number]>;
  /** baris hidung [awal, akhir] yang dikunci menonjol tepat 1 piksel dari garis muka selama mata jauh tidak terlihat. */
  hidung?: readonly [number, number];
  /** profil muka dari samping untuk baris 10 sampai 22, dalam piksel terhadap baris mata: 1 = menonjol, 0 = rata, negatif = mundur. Kosong = hanya dua baris hidung yang dikunci. */
  garisMuka?: Partial<Record<number, number>>;
  punggung: Belakang; celana: Belakang;
  /** enam baris sepatu (76-81): panjang dan tebal tiap baris, dan bukaan ujung kaki (derajat). */
  sepatu: Belakang & { panjang: number[]; lebar: number[]; buka: number };
  /** baris terakhir kain lengan; di bawahnya kulit. */
  ujungLengan: number;
  /**
   * tangan kanan mengepal dan terkunci di badan saat diam (klip `idle`), untuk memegang benda di pinggang. `geser` = geseran pergelangan [x, y, z] dari posisi menggantung.
   * `pola` = kepalan digambar piksel demi piksel, 5 baris x 10 kolom: 2 kolom sisi luar, 6 kolom yang terlihat di pose konsep, 2 kolom sisi jari.
   */
  genggam?: { geser: [number, number, number]; pola: string[]; cabut?: [number, number, number] };
  /** Tempat telapak kanan beristirahat di tutup tas [x, baris, z]. */
  sandaran?: [number, number, number];
  /** Titik genggam alat di sabuk, dalam [x, baris, z] seperti ruas tempelan. */
  pangkalAlat?: [number, number, number];
  /** Tongkat tegak pada tulang alat. Jarak pangkal ke pusat kepalan kiri. */
  tongkat?: number;
  /** Klip tambahan dengan durasi dan pose sendiri. */
  adegan?: Record<string, import("./gerak").Klip>;
  /** Sesuaikan pose dasar sebelum gerakan khas ditambahkan. */
  sikap?: (s: import("./gerak").Sikap, klip: string, t: number) => import("./gerak").Sikap;
  /** klip yang diganti khusus tokoh ini: nama klip biasa -> nama klip di `gerak.ts`. Contoh `{ win: "wibawa" }`: menang dengan tenang, tidak melompat. */
  gerak?: Partial<Record<string, string>>;
  /** Gerakan singkat di sela empat napas (10 detik) pada tab Idle Studio. */
  idleKhas?: import("./gerak").KunciIdle[];
  /** ayunan kain dan rambut bila berbeda dari biasanya. */
  ayun?: Partial<Record<"baju" | "rambut" | "celana", Ayunan>>;
  /** Tambahan ruang transparan di tiap sisi untuk pose yang menjangkau keluar. */
  ruangSamping?: number;
  /** Ruang ayun pergelangan ke belakang di dekat sabuk, dalam piksel. */
  batasAyun?: { kanan: number; kiri: number };
  /** potongan 3D: gumpal rambut dan aksesoris. */
  tempel?: Tempelan[];
  /** Selendang tersampir di kedua lengan bawah, masuk ke kedua telapak. */
  sampur?: Sampiran;
  /** Jarik tertutup yang mengikuti kedua lutut hingga mata kaki. */
  jarik?: boolean;
  /**
   * rambut sebagai lapisan 3D sendiri di luar kepala: kepala tokoh ini dicetak tanpa kulitnya, lalu dipasang sebagai selubung.
   * Muka tetap milik `gambar.kepala` di atas, jadi bentuknya tidak bergantung pada rambut.
   */
  selubung?: Karakter;
  /** cat muka (baris 14 sampai dagu) disalin utuh dari tokoh ini, bukan dicetak lagi dari gambar. Dipakai bersama `selubung`. */
  muka?: Karakter;
  /** baju dan celana satu kain (baju montir): tidak ada ujung baju yang bergaris atau berayun. */
  terusan?: boolean;
  /** ada isinya = mode polos: rambut dan baju dilepas. */
  kulit?: Kulit;
}

/* ---------- huruf jadi angka dan warna ---------- */
const TEPI: Partial<Record<Huruf, Huruf>> = { s: "R", S: "R", r: "R", g: "R", R: "R", o: "R", T: "D", t: "D", d: "D", e: "D", D: "D", w: "u", x: "u", v: "u", u: "u", P: "P", q: "P" };
const TEDUH: Partial<Record<Huruf, Huruf>> = { N: "n", n: "m", T: "t", t: "d", d: "e", s: "S", S: "r", w: "v", x: "v", z: "n" }, TERANG: Partial<Record<Huruf, Huruf>> = { n: "N", t: "T", d: "t", S: "s", v: "w" };
const GARIS: Huruf[] = ["k", "R", "D", "P", "u"];
/** ukuran tabel huruf di shader; huruf 0 = kosong. */
export const TABEL = 40;
/** nomor huruf baku, sama untuk semua karakter (dipakai langsung di shader). */
export const kode = (c: string) => (HURUF as readonly string[]).indexOf(c) + 1;
/** `warna` berisi satu tabel per GRUP, disambung. */
export interface Tinta { kode: (c: string) => number; garis: Set<string>; warna: [number, number, number][]; tepi: number[]; teduh: number[]; terang: number[] }
export function tinta(k: Karakter): Tinta {
  const tb = k.tambahan ?? {}, semua: string[] = [...HURUF, ...Object.keys(tb)], no = (c: string) => semua.indexOf(c) + 1;
  const tabel = (baku: Partial<Record<string, string>>, milik: "tepi" | "teduh" | "terang", lain: (h: string) => string) => Array.from({ length: TABEL }, (_, i) => { const h = semua[i - 1]; return h ? no(tb[h]?.[milik] ?? baku[h] ?? lain(h)) : 0; });
  const rgb = (s: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) as [number, number, number];
  return {
    kode: no, garis: new Set([...GARIS, ...Object.keys(tb).filter((h) => tb[h].garis)]),
    warna: GRUP.flatMap((b) => Array.from({ length: TABEL }, (_, i): [number, number, number] => { const h = semua[i - 1] as Huruf; return h ? rgb(tb[h]?.warna ?? k.warnaBagian?.[b]?.[h] ?? k.warna[h]) : [0, 0, 0]; })),
    tepi: tabel(TEPI, "tepi", () => "k"), teduh: tabel(TEDUH, "teduh", (h) => h), terang: tabel(TERANG, "terang", (h) => h),
  };
}

/** kesalahan yang mudah terjadi saat menggambar karakter baru, semuanya sekaligus. Kosong = siap dicetak. */
export function periksa(k: Karakter): string[] {
  const salah: string[] = [], tb = k.tambahan ?? {}, kenal = new Set<string>([...HURUF, ...Object.keys(tb), ".", "_"]);
  const huruf = (di: string, s: string) => { const x = [...new Set(s)].filter((c) => !kenal.has(c)); if (x.length) salah.push(`${di}: huruf ${x.map((c) => `"${c}"`).join(", ")} tidak dikenal`); };
  const hex = (di: string, s: string | undefined) => { if (!/^#[0-9a-f]{6}$/i.test(s ?? "")) salah.push(`${di}: warna "${s}" harus seperti #1b1928`); };
  const isi = (a: Art, r: number, ok = (_: number) => true) => a.some(([b, c, s]) => b === r && [...s].some((h, i) => h !== "." && ok(c + i)));
  for (const h of HURUF) hex(`warna ${h}`, k.warna[h]);
  for (const [b, w] of Object.entries(k.warnaBagian ?? {})) for (const [h, x] of Object.entries(w)) { huruf(`warnaBagian ${b}`, h); hex(`warnaBagian ${b} ${h}`, x); }
  for (const [h, t] of Object.entries(tb)) {
    hex(`tambahan ${h}`, t.warna); huruf(`tambahan ${h}`, t.tepi + (t.teduh ?? "") + (t.terang ?? ""));
    if (h.length !== 1 || h === "." || h === "*" || h === "_" || (HURUF as readonly string[]).includes(h)) salah.push(`tambahan "${h}": harus satu huruf yang belum dipakai`);
  }
  if (HURUF.length + Object.keys(tb).length >= TABEL) salah.push(`huruf tambahan paling banyak ${TABEL - 1 - HURUF.length}`);
  const lapis: [string, Art, number, number][] = [["kepala", k.gambar.kepala, 0, 44], ["badan", k.gambar.badan, 23, 74], ["lenganDekat", k.gambar.lenganDekat, 28, 54], ["lenganJauh", k.gambar.lenganJauh, 28, 54], ["kaki", k.gambar.kaki, 47, 81], ["tertutup.badan", k.tertutup?.badan ?? [], 23, 74], ["tertutup.kaki", k.tertutup?.kaki ?? [], 47, 81]];
  for (const [n, a, r0, r1] of lapis) for (const [r, c, s] of a) {
    huruf(`${n} baris ${r}`, s);
    if (r < r0 || r > r1) salah.push(`${n} baris ${r}: harus di antara ${r0} dan ${r1}`);
    if (c < 0 || c + s.length > KOL) salah.push(`${n} baris ${r}: keluar dari ${KOL} kolom`);
  }
  // baris yang wajib ada, supaya tidak ada irisan badan yang bolong
  const wajib = (n: string, a: Art, r0: number, r1: number, ok?: (c: number) => boolean) => { const x = []; for (let r = r0; r <= r1; r++) if (!isi(a, r, ok)) x.push(r); if (x.length) salah.push(`${n}: baris ${x.join(", ")} kosong`); };
  const awal = (a: Art) => Math.min(...a.map((b) => b[0])), akhir = (a: Art) => Math.max(...a.map((b) => b[0]));
  wajib("kepala", k.gambar.kepala, awal(k.gambar.kepala), Math.max(DAGU, akhir(k.gambar.kepala))); wajib("badan", k.gambar.badan, 23, Math.max(48, akhir(k.gambar.badan)));
  wajib("lenganDekat", k.gambar.lenganDekat, 28, 54); wajib("lenganJauh", k.gambar.lenganJauh, 28, 54);
  wajib("kaki dekat", k.gambar.kaki, 50, 81, (c) => c < k.belahKaki); wajib("kaki jauh", k.gambar.kaki, 55, 80, (c) => c >= k.belahKaki);
  for (const [r, s] of Object.entries(k.sisi)) { huruf(`sisi baris ${r}`, s); if (s.length !== 32) salah.push(`sisi baris ${r}: ${s.length} kolom, harus 32`); }
  for (const [n, b] of [["punggung", k.punggung], ["celana", k.celana], ["sepatu", k.sepatu]] as const) huruf(n, b.dasar + Object.values(b.pita ?? {}).join("") + (b.tempel ?? []).map((t) => t[4]).join(""));
  for (const [n, a] of [...Object.entries(k.wajah.rautMata), ...Object.entries(k.wajah.sempit), ...k.wajah.rautMulut.map((a, i) => [`mulut ${i}`, a] as const), ["mata sepasang", k.wajah.mataSepasang ?? []] as const, ["mulut samping", k.wajah.mulutSamping ?? []] as const, ...Object.entries(k.telinga ?? {})]) for (const b of a) huruf(`raut ${n}`, b[2]);
  (k.tempel ?? []).forEach((t, i) => { huruf(`tempel ${i}`, t.huruf); if (!t.ruas.length || t.ruas.some((q) => q.some((v) => !Number.isFinite(v)) || q[3] <= 0)) salah.push(`tempel ${i}: ruas butuh minimal satu titik [x, baris, z, jari-jari] dengan jari-jari di atas 0`); });
  for (const [i,t] of (k.tempel ?? []).entries()) {
    if (!t.tekuk) continue;
    const { sumbu, sudut, tunda } = t.tekuk;
    if (!sudut.length || sudut.length>=t.ruas.length || !sudut.every(Number.isFinite)
      || !(Math.hypot(...sumbu)>0) || !(tunda>=0 && tunda<1))
      salah.push(`tempel ${i}: periksa sumbu, jumlah sudut, dan waktu tunda sendi`);
  }
  if (k.sampur) {
    const { panjang, lebar, warna, kelim } = k.sampur;
    if (!(panjang > 0 && lebar > 0 && Number.isFinite(panjang + lebar))) salah.push("sampur: ukuran harus positif");
    huruf("sampur", warna + kelim);
    if (warna.length !== 13 || kelim.length !== 13) salah.push("sampur: isi 13 bidang lipatan pada kain dan kelim");
  }
  if (k.genggam) { huruf("genggam", k.genggam.pola.join("")); if (k.genggam.pola.length !== 5 || k.genggam.pola.some((b) => b.length !== 10)) salah.push("genggam: pola harus 5 baris x 10 huruf"); }
  if (k.sepatu.panjang.length !== 6 || k.sepatu.lebar.length !== 6) salah.push("sepatu: panjang dan lebar harus 6 angka");
  for (const [n, t] of Object.entries(k.tebal)) if (t.length < 2 || t.some((b, i) => i > 0 && b[0] <= t[i - 1][0])) salah.push(`tebal ${n}: butuh minimal dua baris, urut dari atas`);
  return salah;
}

/** MAP sebelum duel: kampung di kaki gerbang candi. Kamera, langkah pemain, warga, dan cahaya. Adegannya ada di pembuka.ts dan amuk.ts. */
import * as THREE from "three";
import type { Game } from "../game";
import { ease } from "../panggung";
import { SUDUT, TRAINERS } from "../data";
import { Fx } from "../fx";
import { finish, hx } from "../textures";
import { HP, hemat } from "../mutu";
import { Actor, type Sheet } from "../sprite";
import { buatAir, cermin, type Air } from "./air";
import { bangun, bidangTanah, type Bangunan } from "./bangun";
import { catTanah } from "./cat";
import { alas, AIR, ARAH, arahkan, type Bulat, GAPURA, Halangan, kini, L2, layarKini, PUTAR, tepiAir, tinggi, type Alas, type P2 } from "./denah";
import { Satwa } from "./satwa";
import { angin } from "./angin";
import { bangkit, bersihkan, debu, pulangMenang } from "./amuk";
import { JATUH, Lod, lod } from "./lod";
import { JalaBanyak, Penggabung } from "./gabung";
import { Antrean } from "./antrean";
import { batuBersama, type BahanBatu } from "./candiBangun";
import { tandaHutan } from "./lembahBangun";
import { Candi, MATAHARI_CANDI, SOROT_CANDI } from "./candi";
import { HX as HX_CANDI } from "./denahCandi";
import { HX as HX_SITUS } from "./denahSitus";
import { BULAN_SITUS, Situs } from "./situs";
import { SOROT_SITUS } from "./situsBangun";
import { prolog } from "./prolog";
import { NAMA_TEMPAT, tulisSimpanan, type Simpanan } from "../simpan";
import { Hutan, SOROT_HUTAN } from "./hutan";
import { HX } from "./denahHutan";
import { HX as HX_LEMBAH } from "./denahLembah";
import { DesaBambu, SOROT_BAMBU } from "./bambu";
import { HX as HX_BAMBU } from "./denahBambu";
import { HX as HX_WATU } from "./denahWatu";
import { MATAHARI_WATU, PadangWatu, SOROT_WATU } from "./watu";
import { HX as HX_TELAGA } from "./denahTelaga";
import { MATAHARI_TELAGA, PasarTelaga, SOROT_TELAGA } from "./telaga";
import { Balai, MATAHARI_BALAI, SOROT_BALAI } from "./balai";
import { HX as HX_BALAI } from "./denahBalai";
import { Lembah, SOROT_LEMBAH } from "./lembah";
import { GX, GZ, Kabut, Kala, Rantai, Retak } from "./murka";
import { Puing } from "./puing";
import { AKHIR, akhiri, pembuka } from "./pembuka";
import { Portal } from "./portal";
import { buatLangit } from "./langit";
import { Pengikut } from "./pengikut";
import { Awan, Sinar } from "./sinar";
import { tanam } from "./tanaman";
import { Misi } from "./misiAir";
import { tugasCerita } from "./tahapAir";
import { KI_ARGA, PETUNJUK, PETUNJUK_BATU, SESUDAH_BATU, WARGA, type Hasil, type Warga } from "./warga";

const V = THREE.Vector3, v = (x: number, y: number, z: number) => new V(x, y, z), rnd = (a: number, b: number) => a + Math.random() * (b - a);
/** cahaya sudut layar milik duel; di map cahayanya nyata di dunia, jadi dimatikan. */
const TANPA_SINAR = new THREE.Vector4(0, 0, 0, 0);
const MATAHARI = v(-0.34, 0.8, 0.49).normalize();
/** tempat yang bisa didatangi: tengahnya di dunia, dan seberapa jauh pusat pandangan boleh ke tiap sisi. */
export type Lokasi = "kampung" | "hutan" | "candi" | "situs" | "lembah" | "bambu" | "balai" | "watu" | "telaga";
const LOKASI: Record<Lokasi, { x: number; kanan: number; kiri: number; belakang: number; depan: number; matahari: THREE.Vector3; sorot?: [number, number, number][]; jatuh: [number, number] }> = {
  kampung: { x: 0, kanan: 24, kiri: 20, belakang: 14.2, depan: 14.6, matahari: MATAHARI, jatuh: [1.1, -0.77] },
  hutan: { x: HX, kanan: 26, kiri: 25, belakang: 15.2, depan: 14.6, matahari: MATAHARI, sorot: SOROT_HUTAN, jatuh: [1.1, -0.77] },
  candi: { x: HX_CANDI, kanan: 21, kiri: 21, belakang: 17.5, depan: 15.5, matahari: MATAHARI_CANDI, sorot: SOROT_CANDI, jatuh: [1.3, -0.63] },
  telaga: { x: HX_TELAGA, kanan: 28, kiri: 28, belakang: 21, depan: 21, matahari: MATAHARI_TELAGA, sorot: SOROT_TELAGA, jatuh: [0.77, 0.26] },
  watu: { x: HX_WATU, kanan: 27, kiri: 27, belakang: 24, depan: 21, matahari: MATAHARI_WATU, sorot: SOROT_WATU, jatuh: [1.2, -0.6] },
  bambu: { x: HX_BAMBU, kanan: 24, kiri: 35, belakang: 24, depan: 21, matahari: MATAHARI, sorot: SOROT_BAMBU, jatuh: [1.1, -0.77] },
  balai: { x: HX_BALAI, kanan: 4, kiri: 4, belakang: 3, depan: 3, matahari: MATAHARI_BALAI, sorot: SOROT_BALAI, jatuh: [1.45, -0.25] },
  lembah: { x: HX_LEMBAH, kanan: 25, kiri: 24, belakang: 21, depan: 21, matahari: MATAHARI, sorot: SOROT_LEMBAH, jatuh: [1.1, -0.77] },
  situs: { x: HX_SITUS, kanan: 60, kiri: 60, belakang: 60, depan: 60, matahari: BULAN_SITUS, sorot: SOROT_SITUS, jatuh: [1.09, -0.18] },
};
/** pemain selalu berlari (satuan per detik); panjang satu putaran klip (satuan) tokoh 3D. */
const LAJU = 4.2, PUTARAN = { jelajah: 56 / 46, lari: 100 / 46 };
/** tinggi dunia yang terlihat setinggi layar. Lensanya panjang supaya garis-garisnya nyaris sejajar, seperti gambar isometrik. */
/** tinggi pandangan saat menjelajah (satuan dunia); di HP 10% lebih dekat ke pemain. Adegan memakai jaraknya sendiri. */
const LUAS = hemat(12, 13.2), FOV = 20;
/** tempat setelan sudut kamera pemain disimpan di browser. */
const SIMPAN = "lolimon.kamera", SIMPAN_ARAH = "lolimon.arah";
export interface Orang { a: Actor; d: Warga; ke: number; diam: number; sibuk: boolean; badan: Bulat }
/** `az` dihitung dari arah isometrik awal, atau dari arah pilihan pemain kalau `ikut`; `el` paling tinggi setinggi setelan pemain kecuali `tetap`. */
export interface Arahan { f: () => THREE.Vector3; h: number; el?: number; az?: number; ikut?: boolean; cepat?: number; tetap?: boolean; /** pita tajam melebar: yang penting bukan cuma tokohnya. */ tajam?: boolean }

export class Peta {
  scene = new THREE.Scene();
  fx!: Fx;
  pemain!: Actor;
  arga!: Actor;
  /** monster imut yang mengekor pemain. */
  pet!: Pengikut;
  /** tokoh di map sedikit lebih terang daripada di arena supaya menonjol dari tanah yang tersorot matahari. */
  private terang(a: Actor) { a.mat.u.uKey.value = 1.02; a.mat.u.uTint.value.setScalar(1.12); }
  /** elemen balon bicara; letaknya diatur tiap frame. */
  balonEl: HTMLElement | null = null;
  orang: Orang[] = [];
  bangunan!: Bangunan; air!: Air; satwa!: Satwa; rintang = new Halangan();
  surya = new THREE.SpotLight("#fff0cf", 1, 0, 0.44, 0.2, 0); langit = new THREE.HemisphereLight("#a9d2ff", "#9db07a", 2.2); balik = new THREE.DirectionalLight("#d6ecff", 0.5);
  unggun = new THREE.PointLight("#ff8a3a", 0, 7, 1.8); lampu = [new THREE.PointLight("#ffb055", 0, 5, 1.8), new THREE.PointLight("#ffb055", 0, 5, 1.8)]; gaib = new THREE.PointLight("#38ffd8", 0, 13, 1.6);
  atap = buatLangit();
  awan = new Awan(); sinar!: Sinar;
  /** semua benda kampung; disembunyikan selama pemain di tempat lain. */
  kampung = new THREE.Group(); hutan = new Hutan(this); candi = new Candi(this); situs = new Situs(this); lembah = new Lembah(this); bambu = new DesaBambu(this); watu = new PadangWatu(this); telaga = new PasarTelaga(this); balai = new Balai(this); misi = new Misi(this); di: Lokasi = "kampung"; get diHutan() { return this.di === "hutan"; } get diCandi() { return this.di === "candi"; } get diSitus() { return this.di === "situs"; } get diLembah() { return this.di === "lembah"; }
  /** arah sinar yang dibaca semua tokoh; isinya diganti saat pindah tempat. */
  private arahSinar = MATAHARI.clone().negate(); private rintangKampung = this.rintang;
  private kv = v(0, 0, 0); private jalur: P2[] = []; private tekan = new Set<string>(); private pegang?: { x: number; y: number; t: number; x0: number; y0: number; geser: number }; private stik = { x: 0, y: 0 }; private macet = 0; private ulang = 0; private dituju?: Orang | "arga";
  /** rincian menurut jarak: daun, rumput, batu, genteng, tokoh, pantulan. */
  lod = new Lod(); gabung = new Penggabung();
  /** sudut turun kamera pilihan pemain (derajat). */
  private turunKam = SUDUT.awal; private miringKam = 0; private jauhKam = 40; get jarakKam() { return this.jauhKam; }
  /** arah kamera pilihan pemain: isometrik (PUTAR) atau lurus (0). `naikKam` = kamera terangkat karena teras menutupi pemain. */
  private putarKam = PUTAR; private naikKam = 0;
  /** pandangan melebar sebanyak ini (0 = biasa); diatur tempatnya. */ lapang = 0;
  private tajam = 0; kunci = true; private fase0 = 0; lajuHal = 0;
  kam = { f: v(-8, 1, 8), h: LUAS, el: SUDUT.awal, az: PUTAR, roll: 0 }; arahan?: Arahan; private cepatKam = 4;
  /** fokus menempel di badan tokoh; `geser` dan `dalam` hanya sisa peralihan saat subjeknya berganti (bicara, adegan). */
  private bidik = { siapa: "", geser: 0, dalam: 0, y: 0, d: 0, naik: 0, y0: 0 };
  private jejak!: { im: THREE.InstancedMesh; a: THREE.InstancedBufferAttribute; t: number[]; ke: number };
  private seru!: THREE.Mesh; private seruDi?: Actor;
  private balonId = 0; private jawabFn?: (i: number) => void; pembicara?: Actor;
  private T = { daun: 0, debu: 0, api: 0, kabut: 0, kunang: 0 };
  hasil: Hasil = "awal"; private sudahTantang = false; private kenal = false;
  /** 0 = siang cerah, 1 = petang. */ waktu = 0;
  /** 0..1 suasana mencekam saat gerbang terbangun. */ suram = 0;
  pintu = 0; badai = 0;
  /** benda adegan gerbang: puing berfisika, wajah Kala, rantai segel, retakan, dan kabut. */
  puing!: Puing; kala!: Kala; rantai = new Rantai(); retak = new Retak(); kabut = new Kabut();
  /** sambaran petir 0..1 (padam sendiri), rona emas 0..1, dan guncangan daun pintu (radian). */
  kilat = 0; emas = 0; getarPintu = 0;
  private badanArga!: Bulat; private hantamT = 0; private hantamN = 0;

  constructor(public g: Game, private sheets: Record<string, Sheet>) { this.antrean = new Antrean(g); }

  /** bahan batu candi, dipakai situs, ambang hutan, dan Candi Wening. */
  batu!: BahanBatu; antrean!: Antrean;
  async bangun(jeda: () => Promise<void>, lapor: (teks: string, ke: number) => Promise<void>) {
    await lapor("Menata rumah dan pohon kampung", 0.6);
    const { scene, g } = this;
    try { const d = parseInt(localStorage.getItem(SIMPAN) ?? "", 10); if (d) this.aturKamera(d); this.aturArah(localStorage.getItem(SIMPAN_ARAH) === "lurus"); } catch { /* tanpa penyimpanan: pakai bawaan */ }
    scene.add(this.atap.mesh, this.kampung); scene.fog = new THREE.Fog("#a8d0d8", 50, 110);
    this.bangunan = bangun(this.sheets, this.rintang, this.lod); await jeda();
    const t = tanam(this.rintang, this.bangunan.sulur, this.lod); this.hutan.gerbang(this.rintang); await jeda();
    await lapor("Melukis tanah kampung", 0.74); const tanah = await catTanah(this.rintang, jeda);
    for (const q of [tanah.map, tanah.normal]) q.wrapS = q.wrapT = THREE.MirroredRepeatWrapping;
    const mt = new THREE.MeshStandardMaterial({ map: tanah.map, normalMap: tanah.normal, normalScale: new THREE.Vector2(0.75, 0.75), roughness: 0.95 });
    for (const geo of bidangTanah()) { const m = new THREE.Mesh(geo, mt); m.receiveShadow = true; this.kampung.add(m); }
    this.kampung.add(this.bangunan.grup, t.grup, t.rumput); t.rumput.traverse((o) => o.layers.set(1)); // rumput tidak perlu ikut dipantulkan air
    this.air = buatAir(g.camera); this.kampung.add(this.air.grup, this.portal.mesh);
    cermin(this.air.reflektor, this.lod);
    this.fx = new Fx(scene, g.arena.rockMat, 1);
    this.fx.add.mesh.layers.set(1);
    this.satwa = new Satwa(this.rintang, {
      bunyi: (n, p) => g.sound.play(n, p), bulu: (p) => this.fx.emit({ n: 5, pos: p.clone().add(v(0, 0.25, 0)), cone: 1, speed: [0.6, 1.6], drag: 2.6, gravity: 0.8, life: [0.6, 1.3], size: [0.09, 0.07], colors: ["#fff4d8", "#e0c090"], kind: "leaf", add: false }),
      ikan: (p) => { this.air.riak(p.x, p.z, 1); this.fx.emit({ n: 9, pos: p, dir: v(0, 1, 0), cone: 0.4, speed: [0.8, 2.2], gravity: 7, life: [0.3, 0.6], size: [0.06, 0.04], colors: ["#e8fff8", "#a8e0e0"], gain: 1.2 }); if (Math.hypot(p.x - this.kam.f.x, p.z - this.kam.f.z) < 10) g.sound.play("cipratan", 0.4); },
    });
    this.kampung.add(this.satwa.grup);
    this.pasangPuing();
    this.pasangCahaya(); this.awan.pasang(this.surya); this.sinar = new Sinar(this.surya, g.camera, this.awan.rt.texture); this.sinar.u.uPintu.value.set(7.6, L2 + 1.45, -12.3); g.post.sisip(this.sinar); this.pasangJejak(); this.pasangSeru();
    const dir = this.arahSinar;
    this.pemain = new Actor(g.store.state.trainer, this.sheets[g.store.state.trainer], scene, dir, { near: 0.3, blob: 1.15, height: 1.72 }).place(-9.2, 0, 9.0, 0.6);
    this.arga = new Actor("kiarga", this.sheets.kiarga, scene, dir, { near: 0.3, blob: 1.3, height: 1.82 }).place(7.6, L2, -10.55, 0);
    this.arga.lantai = L2; this.badanArga = this.rintang.tambahBulat(7.6, -10.55, 0.24, true);
    for (const d of WARGA) { const a = new Actor(d.id, this.sheets[d.id], scene, dir, { near: 0.3, blob: 1.15, height: 1.72 }); const y = tinggi(d.x, d.z); a.place(d.x, y, d.z, d.hadap); a.lantai = y; a.hemat = 5; a.play(d.gerak && a.punya(d.gerak) ? d.gerak : "idle"); this.orang.push({ a, d, ke: 0, diam: d.rute?.[0][2] ?? 0, sibuk: false, badan: this.rintang.tambahBulat(d.x, d.z, 0.2, true) }); }
    this.pet = new Pengikut(g.imut(), this.sheets, scene, dir, this.rintang, {
      bunyi: (n, p) => g.sound.play(n, p), tapak: (p, h, k) => this.tapakKecil(p, h, k),
      debu: (p, k) => this.fx.emit({ n: Math.round(5 * k), pos: p.clone().setY(tinggi(p.x, p.z) + 0.05), spread: [0.1 * k, 0.02, 0.08 * k], dir: v(0, 0.5, 0), cone: 0.9, speed: [0.3, 0.9 * k], drag: 3.4, gravity: -0.2, life: [0.25, 0.6], size: [0.07, 0.24 * k], colors: ["#f4e4c0", "#d8bf94", "#b49a72"], kind: "puff", add: false, alpha: 0.55 }),
    });
    for (const a of [this.pemain, this.arga, this.pet.a, ...this.orang.map((o) => o.a)]) this.terang(a);
    this.pancing(); await lapor("Menggali situs di Gunung Arga", 0.9); this.batu = await batuBersama(); await this.situs.bangun(jeda);
  }
  /** map yang menyusul: dibangun, diringankan, dan shadernya dirakit lewat antrean. */
  daftarkan(id: "hutan" | "candi" | "lembah" | "bambu" | "watu" | "telaga", dulu?: () => Promise<void>) {
    const dir = this.arahSinar, tutup = async (akar: THREE.Object3D) => { this.ringankan(akar); akar.updateMatrixWorld(true); this.gabung.tambah(akar); await this.g.rakitShader(akar, this.scene); };
    if (id === "hutan") this.antrean.tambah(id, "Menumbuhkan Alas Wingit", 34, async (jeda) => { await dulu?.(); await this.hutan.bangun(jeda, dir); this.terang(this.hutan.wana.a); this.candi.pasangAmbang(); tandaHutan(this.hutan.isi.grup, this.hutan.rintang); await jeda(); this.hutan.rintang.siapkan(); this.hutan.pulih(); await jeda(); await tutup(this.hutan.isi.grup); });
    else if (id === "candi") this.antrean.tambah(id, "Mengairi Candi Wening", 26, async (jeda) => { await this.candi.bangun(jeda, dir); await jeda(); await tutup(this.candi.isi.grup); });
    else if (id === "lembah") this.antrean.tambah(id, "Menanam padi di Lembah Banyu Undak", 52, async (jeda) => { await this.lembah.bangun(jeda, dir); for (const o of this.lembah.orang) this.terang(o.a); await tutup(this.lembah.isi.grup); });
    else if (id === "telaga") this.antrean.tambah(id, "Menggelar lapak di Pasar Telaga", 46, async (jeda) => { await this.telaga.bangun(jeda, dir); for (const o of this.telaga.orang) this.terang(o.a); await tutup(this.telaga.isi.grup); });
    else if (id === "watu") this.antrean.tambah(id, "Menegakkan batu di Padang Watu Tegak", 40, async (jeda) => { await this.watu.bangun(jeda, dir); for (const o of this.watu.orang) this.terang(o.a); await tutup(this.watu.isi.grup); });
    else this.antrean.tambah(id, "Menganyam dinding Desa Bambu", 60, async (jeda) => {
      await this.bambu.bangun(jeda, dir);
      for (const o of this.bambu.orang) this.terang(o.a);
      await tutup(this.bambu.isi.grup);
      await this.balai.bangun(jeda); await tutup(this.balai.isi.grup);
    });
  }
  /** batu berfisika: menumbuk tiang, sayap tembok, arca, dan obor gerbang; benturannya berdebu dan berbunyi. */
  private pasangPuing() {
    this.puing = new Puing({
      hantam: (b, k) => {
        const kuat = Math.min(1, (k * b.im) / 9), T = this.g.time; if (b.r > 0.13 && this.hantamN++ < 5) this.fx.dust(b.p.clone().setY(b.p.y - b.r * 0.6), b.r > 0.3 ? 4 : 2, 0.35 + b.r * kuat * 1.5, debu(this));
        if (b.r > 0.32 && kuat > 0.3) this.g.shake(0.05 + kuat * b.r * 0.16); if (T - this.hantamT > 0.05 && b.r > 0.07) { this.hantamT = T; this.g.sound.play("batu", Math.min(1, b.r * 1.7) * (0.35 + kuat * 0.65)); }
      },
      cebur: (p, r) => { this.air.riak(p.x, p.z, 1); this.fx.emit({ n: 8 + Math.round(r * 40), pos: p.clone().setY(AIR), dir: v(0, 1, 0), cone: 0.35, speed: [1, 3 + r * 6], gravity: 8, life: [0.3, 0.7], size: [0.08, 0.04], colors: ["#e8fff8", "#a8e0e0"], gain: 1.1 }); this.g.sound.play("cipratan", 0.6); },
      kunci: (b) => { if (b.r < 0.2 && Math.random() < 0.6) return; this.g.sound.play("batu", 0.5 + b.r * 0.6); this.g.shake(0.05); this.fx.emit({ n: 4, pos: b.p, spread: b.r * 0.6, cone: 1, speed: [0.6, 2.6], drag: 2.4, life: [0.2, 0.5], size: [0.08, 0.03], colors: ["#ffffff", "#2ff0cf"], gain: 2 }); this.fx.dust(b.p, 2, 0.4, debu(this)); },
    });
    const D = this.puing.dinding, kotak = (x: number, w: number, y1: number, z: number, d: number, y0 = 0) => D.push({ x0: x - w / 2, x1: x + w / 2, y0: L2 + y0, y1: L2 + y1, z0: z - d / 2, z1: z + d / 2 });
    for (const s of [-1, 1]) { kotak(GX + s * 1.95, 1.5, 4.4, GZ, 1.35); for (let i = 0; i < 3; i++) kotak(GX + s * (3.35 + i * 1.28), 1.3, 2.4 - i * 0.42, GZ, 0.9); kotak(GX + s * 3.5, 1.3, 1.5, GZ + 1.7, 1.0); kotak(GX + s * 2, 0.5, 0.8, GZ + 3, 0.5); }
    kotak(GX, 2.8, 6.6, GZ, 1.2, 2.7); this.kala = new Kala(this.puing); this.puing.siapkan(); this.kampung.add(this.puing.grup, this.kala.grup, this.rantai.grup, this.retak.grup, this.kabut.mesh);
  }
  /** joran Banyu: bambu, benang, dan pelampung. */
  private pancing() {
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: "#a87c42", roughness: 0.8 }), j = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.026, 2.3, 5), m), b = new THREE.Mesh(new THREE.BoxGeometry(0.012, 1.55, 0.012), new THREE.MeshBasicMaterial({ color: "#e8e2cc" })), p = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: "#e8402c", roughness: 0.5 }));
    j.position.set(9.95, 1.35, 2.75); j.rotation.x = -0.95; j.castShadow = true; b.position.set(9.95, 1.2, 1.82); p.position.set(9.95, 0.42 + AIR, 1.82); p.name = "pelampung"; b.name = "benang"; g.add(j, b, p); g.name = "pancing"; this.kampung.add(g);
  }

  /* ---------- cahaya ---------- */
  private pasangCahaya() {
    const s = this.surya; s.position.copy(MATAHARI).multiplyScalar(92).add(v(0, 1, -1)); s.target.position.set(0, 1, -1); s.castShadow = true;
    s.shadow.mapSize.set(hemat(2048, 3072), hemat(2048, 3072)); s.shadow.camera.near = 46; s.shadow.camera.far = 140; s.shadow.bias = -0.0005; s.shadow.normalBias = 0.035; s.shadow.radius = hemat(1.5, 2);
    this.balik.position.set(9, 8, -12); this.unggun.position.copy(this.bangunan.api).add(v(0, 0.75, 0.1)); this.gaib.position.set(7.6, L2 + 1.6, -11.2);
    this.scene.add(s, s.target, this.langit, this.balik, this.unggun, ...this.lampu, this.gaib);
  }
  suasana() {
    const w = this.waktu, s = this.suram, L = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), k), kedip = 0.86 + 0.1 * Math.sin(this.g.time * 11) + 0.07 * Math.sin(this.g.time * 23.7);
    this.surya.color.copy(L("#ffe9bf", "#ff9a66", w)); this.surya.intensity = 8.6 * (1 - w * 0.66) * (1 - s * 0.82);
    this.langit.color.copy(L("#9ccaff", "#6f7fc4", w)).lerp(new THREE.Color("#3f7f86"), s * 0.8); this.langit.groundColor.copy(L("#a89a6a", "#5a4260", w)); this.langit.intensity = 1.55 * (1 - w * 0.25) * (1 - s * 0.6);
    this.balik.color.copy(L("#e2f2ff", "#8f98ff", w)); this.balik.intensity = 0.8 * (1 - s * 0.4);
    // petir: seluruh kampung memutih sekejap; emas: cahaya kembali lebih hangat dari biasanya
    const kl = this.kilat, em = this.emas; if (kl > 0.01) { this.langit.color.lerp(new THREE.Color("#d8f4ff"), kl * 0.8); this.langit.intensity += kl * 2.6; this.balik.color.lerp(new THREE.Color("#e8fbff"), kl); this.balik.intensity += kl * 3.4; } if (em > 0.01) this.langit.color.lerp(new THREE.Color("#ffd9a0"), em * 0.45);
    const kabut = this.scene.fog as THREE.Fog; kabut.color.copy(L("#a8d0d8", "#4a4f80", w)).lerp(new THREE.Color("#10282c"), s); kabut.near = this.jauhKam + 5 - s * 14; kabut.far = this.jauhKam + 74 - w * 14 - s * 26;
    this.air.uSurya.value.copy(L("#fff2d0", "#ff9a6a", w)).multiplyScalar(1 - s * 0.7); this.air.uDalam.value.copy(L("#1c86bd", "#1b3566", w)).multiplyScalar(1 - s * 0.7); this.air.uDangkal.value.copy(L("#8fd0c0", "#5a6a8c", w)).multiplyScalar(1 - s * 0.7);
    const A = this.atap.u, g = 1 - s * 0.85; A.uAtas.value.copy(L("#2f7fd6", "#3a3f86", w)).multiplyScalar(g); A.uBawah.value.copy(L("#a6dbf2", "#f09a7a", w)).multiplyScalar(g); A.uAwan.value.copy(L("#fffaf0", "#ffc3a0", w)).multiplyScalar(g); A.uTeduh.value.copy(L("#b4cfe8", "#8a6a9c", w)).multiplyScalar(g); A.uGunung.value.copy(L("#3f7f78", "#43406e", w)).multiplyScalar(g); if (kl > 0.01) { A.uAwan.value.lerp(new THREE.Color("#a8d8e8"), kl * 0.7); A.uTeduh.value.lerp(new THREE.Color("#4a7a8a"), kl * 0.7); A.uBawah.value.lerp(new THREE.Color("#5a94a0"), kl * 0.6); }
    this.unggun.intensity = (1.6 + w * 21.4) * kedip; { const q = this.sinarPortal, kedap = 0.85 + 0.15 * Math.sin(this.g.time * 9); if (q > 0.01) { this.gaib.position.copy(this.portal.mesh.position).add(v(-0.5, -0.2, 1.1)); this.gaib.intensity = 26 * q * kedap * (1 + this.portal.kilat); } else { const m = this.kala.asap; this.gaib.position.set(7.6, L2 + 1.6 - m * 0.2, -11.2 + m * 2.2); this.gaib.intensity = (34 * s * this.pintu * (1 - m * 0.35) + m * (10 + this.kala.buka * 16)) * kedap; this.gaib.color.set("#38ffd8").lerp(new THREE.Color("#ffb848"), em); } } this.bangunan.nyala(Math.max(w, s * 0.4));
    // dua lampu terdekat dari pusat kamera menyala sungguhan, sisanya hanya bersinar lewat bloom
    const f = this.kam.f, dekat = (this.di === "bambu" ? this.bambu.isi.lampu : [...this.bangunan.lampu, ...this.bangunan.obor]).sort((a, b) => a.distanceToSquared(f) - b.distanceToSquared(f)); this.lampu.forEach((l, i) => { l.position.lerp(dekat[i], l.position.distanceTo(dekat[i]) > 0.05 && l.intensity < 0.15 ? 1 : 0); const tuju = l.position.distanceTo(dekat[i]) < 0.05 ? (1.6 + w * 7) * kedip : 0; l.intensity += (tuju - l.intensity) * 0.12; });
    // di tengah gelap tokoh utama tetap terbaca: badannya sedikit lebih terang dan bertepi cahaya gerbang
    for (const a of [this.pemain, this.arga, this.pet.a]) { a.mat.u.uTint.value.setScalar(1.12 + s * 0.75); a.rim(0.2 + em * 0.8, 1 - em * 0.25, 0.85 - em * 0.5, s * 0.55); }
    const P = this.g.post; // bayangan diangkat dan kebiruan, sorotan krem: kontras lembut seperti lukisan latar
    const cahaya = L("#ffe2a4", "#ff9a52", w).lerp(new THREE.Color("#2a8f86"), s * 0.8); this.sinar.dekat(this.kam.f); this.sinar.atur(cahaya.multiplyScalar(0.86 * (1 - s * 0.55) * (1 - w * 0.16)), 1 - s * 0.6, Math.max(this.pintu * (this.hasil === "win" ? 0.13 : 0) * (1 - s) ** 2, Math.min(0.34, this.pintu * 1.15) * s * (1 - this.kala.asap * 0.86) * (1 - em)));
    P.rona = { gelap: new THREE.Color().setRGB(0.001, 0.004, 0.011).lerp(new THREE.Color("#05040f"), w).lerp(new THREE.Color("#000a0c"), s), terang: new THREE.Color().setRGB(0.022 * (1 - s), 0.012 * (1 - s), -0.012 * (1 - s) + 0.02 * s), sinar: TANPA_SINAR, bloom: 0.8 + w * 0.5, kontras: 0.42 + Math.max(w * 0.1, s * 0.2) };
    P.sat = 1.12 - s * 0.28; P.vig = 0.5 + Math.max(w * 0.2, s * 0.46);
  }

  /* ---------- jejak kaki & tanda seru ---------- */
  private pasangJejak() {
    const N = 128, g = new THREE.PlaneGeometry(0.13, 0.2).rotateX(-Math.PI / 2), a = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); g.setAttribute("aA", a);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: "attribute float aA; varying vec2 u; varying float k; void main(){ u = uv; k = aA; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec2 u; varying float k; void main(){ vec2 p = floor(u * vec2(4.0, 6.0)); if ((p.x < 0.5 || p.x > 2.5) && (p.y < 0.5 || p.y > 4.5)) discard; if (p.y == 2.0) discard; gl_FragColor = vec4(0.13, 0.08, 0.03, k * 0.42); }" });
    const im = new THREE.InstancedMesh(g, m, N); im.frustumCulled = false; im.renderOrder = 1; for (let i = 0; i < N; i++) im.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); im.layers.set(1); this.scene.add(im); this.jejak = { im, a, t: Array(N).fill(99), ke: 0 };
  }
  /** bekas telapak di tanah atau rumput; memudar sendiri. */
  private cetakJejak(k: THREE.Vector3, hadap: number, besar: number, jenis: Alas) {
    const J = this.jejak, i = J.ke; J.ke = (i + 1) % J.t.length; J.t[i] = jenis === "tanah" ? 0 : 3.4; J.im.setMatrixAt(i, new THREE.Matrix4().compose(k.clone().setY(tinggi(k.x, k.z) + 0.012), new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), hadap), v(besar, besar, besar))); J.im.instanceMatrix.needsUpdate = true;
  }
  /** telapak monster imut: bekas kecil, debu tipis, dan suara yang nyaris tidak terdengar. */
  private tapakKecil(k: THREE.Vector3, hadap: number, kuat: number) {
    const jenis: Alas = alas(k.x, k.z), y = tinggi(k.x, k.z); this.g.sound.play("langkah-" + jenis, 0.24 * kuat);
    if (jenis === "tanah" || jenis === "rumput") { const c = Math.cos(hadap) * 0.055, s = Math.sin(hadap) * 0.055; for (const q of [-1, 1]) this.cetakJejak(k.clone().add(v(c * q, 0, -s * q)), hadap, 0.46, jenis); }
    if (kuat > 0.5) this.fx.emit({ n: 2, pos: k.clone().setY(y + 0.04), spread: [0.05, 0.01, 0.05], dir: v(-Math.sin(hadap) * 0.6, 0.6, -Math.cos(hadap) * 0.6), cone: 0.4, speed: [0.2, 0.7], drag: 3.4, gravity: -0.2, life: [0.25, 0.55], size: [0.06, 0.2], colors: jenis === "rumput" ? ["#c4dc8c", "#7fae5a"] : ["#f4e4c0", "#d8bf94"], kind: "puff", add: false, alpha: jenis === "batu" || jenis === "kayu" ? 0.25 : 0.5 });
  }
  private tapak(kanan: boolean, lari: boolean) {
    const p = this.pemain, s = kanan ? -1 : 1, k = p.at(lari ? 0.12 : 0.16, 0, s * 0.09), jenis: Alas = alas(k.x, k.z), y = tinggi(k.x, k.z);
    this.g.sound.play("langkah-" + jenis, lari ? 1.25 : 0.8);
    if (jenis === "tanah" || jenis === "rumput") {
      this.cetakJejak(k, p.facing, 1, jenis);
      this.fx.emit({ n: lari ? 5 : 2, pos: k.clone().setY(y + 0.06), spread: [0.07, 0.02, 0.07], dir: v(-this.kv.x * 0.25, 0.7, -this.kv.z * 0.25), cone: 0.5, speed: [0.25, lari ? 1.3 : 0.7], drag: 3.2, gravity: -0.25, life: [0.35, 0.85], size: [0.1, lari ? 0.42 : 0.26], colors: jenis === "tanah" ? ["#f4e4c0", "#d8bf94", "#a48862"] : ["#c4dc8c", "#7fae5a"], kind: "puff", add: false, alpha: lari ? 0.72 : 0.5 });
      if (jenis === "rumput" && lari) this.fx.emit({ n: 2, pos: k.clone().setY(y + 0.1), cone: 0.8, dir: v(0, 1, 0), speed: [0.6, 1.7], drag: 1.5, gravity: 3.5, life: [0.4, 0.8], size: [0.07, 0.05], colors: ["#a8cc60", "#5a9648"], kind: "leaf", add: false });
    } else if (lari && jenis === "batu") this.fx.emit({ n: 2, pos: k.clone().setY(y + 0.05), spread: 0.05, dir: v(0, 1, 0), cone: 0.7, speed: [0.2, 0.7], drag: 3, life: [0.3, 0.6], size: [0.08, 0.24], colors: ["#cfc0a0", "#9a8a70"], kind: "puff", add: false, alpha: 0.4 });
  }
  private pasangSeru() {
    const G = ["...kkkkkkkk...", "..kwwwwwwwwk..", ".kwwwwrrwwwwk.", ".kwwwwrrwwwwk.", ".kwwwwrrwwwwk.", ".kwwwwrrwwwwk.", ".kwwwwrrwwwwk.", ".kwwwwwwwwwwk.", ".kwwwwrrwwwwk.", "..kwwwrrwwwk..", "...kkkwwkkk...", "......kk......"], w = 14, h = 12, d = new Uint8Array(w * h * 4), P: Record<string, string> = { k: "#2a1812", w: "#fbf3df", r: "#d8301f" };
    G.forEach((s, y) => [...s].forEach((c, x) => { if (P[c]) d.set([...hx(P[c]), 255], ((h - 1 - y) * w + x) * 4); }));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.53).translate(0, 0.27, 0), new THREE.MeshBasicMaterial({ map: finish(w, h, d, true, false), transparent: true, alphaTest: 0.5, depthTest: false })); m.renderOrder = 20; m.visible = false; m.rotation.set(-0.35, ARAH, 0, "YXZ"); this.scene.add(m); this.seru = m;
  }
  async kaget(a: Actor) {
    const m = this.seru; this.seruDi = a; m.visible = true; m.position.copy(a.at(0, a.height + 0.28)); this.g.sound.play("seru");
    await this.g.tween(0.26, (k) => { m.scale.set(1, k < 0.6 ? k * 2 : 1.2 - (k - 0.6) * 0.5, 1); m.position.y = a.pos.y + a.height + 0.28 + Math.sin(Math.min(1, k * 1.2) * Math.PI) * 0.16; });
    await this.g.wait(0.55); m.visible = false;
  }

  /* ---------- masuk & keluar ---------- */
  /** sejauh mana kamera melihat. Candi berdiri di atas lembah, jadi pandangannya lebih jauh daripada tempat lain. */
  private lensa(jauh: number) { const c = this.g.camera; if (c.far === jauh) return; c.far = jauh; c.updateProjectionMatrix(); this.g.post.dof.cocMaterial.adoptCameraSettings(c); }
  /** berpindah tempat: benda, penghalang, dan mataharinya ikut pindah. Letak pemain diatur pemanggil. */
  pindah(ke: Lokasi) {
    this.lensa(ke === "candi" || ke === "situs" || ke === "lembah" || ke === "bambu" || ke === "watu" || ke === "telaga" ? 140 : 80); if (this.di === ke) return; this.di = ke; this.lapang = 0; const kampung = ke === "kampung"; this.kampung.visible = kampung; for (const [nama, m] of [["hutan", this.hutan], ["candi", this.candi], ["situs", this.situs], ["lembah", this.lembah], ["bambu", this.bambu], ["watu", this.watu], ["telaga", this.telaga], ["balai", this.balai]] as const) if (m.isi) m.isi.grup.visible = ke === nama; this.lampu.forEach((l) => { l.distance = 5; l.intensity = 0; l.color.set("#ffb055"); }); this.unggun.distance = 7; this.unggun.position.copy(this.bangunan.api).add(v(0, 0.75, 0.1)); this.rintang = this.pet.rintang = ke === "kampung" ? this.rintangKampung : this[ke].rintang;
    const s = this.surya, { x, matahari, sorot, jatuh } = LOKASI[ke]; this.arahSinar.copy(matahari).negate(); JATUH.set(jatuh[0], 0, jatuh[1]); this.awan.u.uKelam.value = ke === "watu" ? 0.3 : ke === "telaga" ? 0.26 : 0.1; this.awan.u.uPetak.value = 0; this.awan.u.uTerang.value.set(HX_WATU + 2.6, -0.2, 11, ke === "watu" ? 1 : 0); this.atap.u.uTurun.value = this.atap.u.uBulan.value = this.atap.u.uMalam.value = 0; s.position.copy(matahari).multiplyScalar(92).add(v(x, 1, -1)); s.target.position.set(x, 1, -1); this.awan.pasang(s, sorot); this.sinar.pindah(sorot); this.balik.position.set(x + 9, 8, -12); this.balik.target.position.set(x, 0, 0); this.balik.target.updateMatrixWorld();
    for (const a of [this.arga, ...this.orang.map((o) => o.a)]) a.group.visible = kampung && a.visible; this.candi.tampil(ke === "candi"); this.hutan.tampil(ke === "hutan"); this.lembah.tampil(ke === "lembah"); this.bambu.tampil(ke === "bambu"); this.watu.tampil(ke === "watu"); this.telaga.tampil(ke === "telaga"); this.balai.tampil(ke === "balai"); this.jejak.t.fill(99); angin.uGoyang.value.w = 0;
  }
  /** pemain berhenti di tempat dan tidak menerima perintah. */
  berhenti() { this.kunci = true; this.jalur = []; this.dituju = undefined; this.pegang = undefined; this.kv.set(0, 0, 0); this.pemain.play("idle"); }
  /** balon yang teksnya diatur sendiri (bukan lewat `bicara`): `fn` dipanggil saat pemain menekan lanjut. */
  tungguJawab(fn: (i: number) => void) { this.jawabFn = (i) => { this.jawabFn = undefined; this.g.store.set({ balon: null }); fn(i); }; }
  /** adegan pembuka yang sedang jalan; dinaikkan = semua yang tersisa darinya berhenti. */
  adegan = 0;
  portal = new Portal(); sinarPortal = 0;
  /** pemain sedang diterbangkan adegan: tanah tidak menariknya. */
  melayang = false;
  /** langsung ke keadaan akhir adegan yang sedang jalan. */
  penutup?: () => void;
  lewati() { const S = this.g.store; if (!S.state.lewati) return; this.adegan++; this.jawabFn = undefined; this.pembicara = undefined; this.seru.visible = false; S.set({ balon: null, lewati: false }); this.penutup?.(); }
  /** warga di sekitar gerbang kembali ke kebiasaannya. */
  warga() { for (const o of this.orang) if (o.a.visible && !o.sibuk && !o.d.rute) { o.a.facing = o.d.hadap; o.a.play(o.d.gerak && o.a.punya(o.d.gerak) ? (o.d.gerak === "lose" && this.hasil === "win" ? "win" : o.d.gerak) : "idle"); } }
  /** kamera langsung di pemain, tanpa melayang ke sana. */
  lompatKamera() { this.kam.f.copy(this.pemain.pos).add(v(0, 0.95, 0)); this.kam.h = LUAS; this.kam.el = this.turunKam; this.kam.az = this.putarKam; this.bidik.siapa = ""; }
  /** kampung ditata ulang menurut hasil duel terakhir, pemain di tempat awalnya. `segar` = permainan baru. */
  private tata(hasil: Hasil, segar: boolean) {
    const { g } = this, S = g.store, id = S.state.trainer; this.hasil = hasil; this.pindah("kampung"); this.batal();
    if (this.pemain.name !== id) { this.pemain.swap(id, this.sheets[id]); this.terang(this.pemain); }
    if (segar) { this.lembah.pernah = this.bambu.pernah = this.candi.pernah = this.watu.pernah = this.telaga.pernah = false; g.aturCerita(true); this.hutan.pulih(); } else if (S.state.cerita.kosong && hasil !== "awal") g.aturCerita(false);
    for (const o of this.orang) { o.a.visible = o.d.id !== id; o.sibuk = false; o.ke = 0; o.diam = 1; const y = tinggi(o.d.x, o.d.z); o.a.pos.set(o.d.x, y, o.d.z); o.a.facing = o.d.hadap; o.a.play(o.d.gerak && o.a.punya(o.d.gerak) ? (o.d.gerak === "lose" && hasil === "win" ? "win" : o.d.gerak) : "idle"); }
    this.arga.pos.set(7.6, L2, -10.55); this.arga.play("idle"); this.arga.facing = 0; if (hasil === "win") this.rantai.putus(true); else this.rantai.pasang(); this.suram = 0; this.badai = 0; this.waktu = hasil === "awal" ? 0 : 0.85; this.pintu = hasil === "win" ? 1 : 0; this.kunci = true; this.kv.set(0, 0, 0); this.jalur = []; this.kenal = hasil !== "awal"; this.sudahTantang = hasil !== "awal";
    this.pemain.play("idle"); this.pemain.mat.u.uDissolve.value = 0;
    if (hasil === "awal") this.pemain.pos.set(AKHIR[0], tinggi(...AKHIR), AKHIR[1]); else { this.pemain.pos.set(6.55, L2, -8.5); this.pemain.facing = 2.7; }
    angin.uJejak.value.copy(this.pemain.pos); this.pemain.lantai = this.pemain.pos.y; this.pet.pakai(g.imut(id)); this.terang(this.pet.a); this.pet.taruh(this.pemain.pos, hasil === "awal" ? 0.95 : -0.9, 0.2);
    S.set({ phase: "peta", hud: false, bars: false, line: null, card: null, prompt: null, balon: null, ajak: null, tempat: null, popups: [] });
    g.sound.peta(true); g.flash("#0a0805", 1, 1.1);
  }
  /** `hasil` diisi kalau baru pulang dari duel. */
  async masuk(hasil: Hasil = "awal") {
    const { g } = this, S = g.store; if (hasil === "awal") this.rekam = true; this.tata(hasil, hasil === "awal");
    if (hasil === "awal") { if (!(await prolog(this))) return; this.penutup = () => akhiri(this, true); await pembuka(this); }
    else if (hasil === "win") await pulangMenang(this);
    else {
      this.kam.f.copy(this.pemain.pos).add(v(0, 1, -0.6)); this.kam.h = 13; this.kam.az = PUTAR; this.kam.el = this.turunKam; this.arahan = { f: () => this.pemain.pos.clone().lerp(this.arga.pos, 0.5).add(v(0.2, 1.1, 0)), h: 10.6, el: 24, az: -6, cepat: 2 };
      await g.wait(1.1); this.arga.play("talk");
      for (const t of KI_ARGA[hasil].slice(0, 1)) await this.bicara(this.arga, t);
      this.arga.play("idle"); this.lepas(); S.set({ tugas: "Tantang Ki Arga lagi kapan pun kamu siap" });
    }
  }

  /* ---------- simpanan ---------- */
  /** sedang menjalani cerita (bukan duel lepas dari layar judul), jadi progresnya dicatat. */ rekam = false; private simpanT = 0; private simpanKunci = "";
  /** dicatat tiap beberapa detik, dan langsung begitu cerita atau tempatnya berubah. */
  private catatProgres(dt: number, segera = false) {
    if (!this.rekam || !this.bebas || this.diSitus) return; const c = this.g.store.state.cerita, kunci = `${this.di}|${this.hasil}|${c.awal}|${c.batu.length}|${c.langkah.length}`; if ((this.simpanT += dt) < 3 && kunci === this.simpanKunci && !segera) return; this.simpanT = 0; this.simpanKunci = kunci;
    const p = this.pemain, b = (n: number) => Math.round(n * 100) / 100, W = this.watu; tulisSimpanan({ v: 1, trainer: p.name, cerita: c, di: this.di as Simpanan["di"], x: b(p.pos.x), z: b(p.pos.z), hadap: b(p.facing), hasil: this.hasil, pernah: this.berkenalan.filter(([, m]) => m.pernah).map(([n]) => n), batu: [...W.henti], kenal: W.kenal });
  }
  /** halaman disembunyikan atau ditutup. */
  simpanSegera = () => this.catatProgres(0, true);
  private get berkenalan() { return [["candi", this.candi], ["lembah", this.lembah], ["bambu", this.bambu], ["watu", this.watu], ["telaga", this.telaga]] as const; }
  /** melanjutkan dari simpanan: berdiri lagi di tempat terakhir. Map yang belum selesai dibangun ditunggu di balik tirai. */
  async lanjut(s: Simpanan) {
    const { g } = this, S = g.store, aktif = S.state.kantong.aktif, tirai = g.post.flash; S.set({ trainer: s.trainer }); g.aturCerita(s.cerita.kosong, s.cerita.awal); S.set({ cerita: s.cerita }); if (!s.cerita.kosong && aktif >= 0) g.pilihMonster(aktif);
    for (const [n, m] of this.berkenalan) m.pernah = s.pernah.includes(n); this.watu.henti = s.batu.length ? [...s.batu] : this.watu.henti; this.watu.kenal = s.kenal;
    this.tata(s.hasil, false); this.hutan.pulih(); this.kenal = this.sudahTantang = s.hasil !== "awal"; this.pet.ada = !s.cerita.kosong; this.rekam = true; const id = this.adegan; tirai.set(0.02, 0.02, 0.025, 1);
    if (s.di !== "kampung") await this.antrean.perlu(s.di === "balai" ? "bambu" : s.di === "hutan" ? "duel" : s.di); if (id !== this.adegan) return;
    this.pindah(s.di); const y = tinggi(s.x, s.z), boleh = this.rintang.bisa(s.x, s.z, y, 0.2); if (!boleh) this.pindah("kampung"); const di = boleh ? s.di : "kampung"; this.hutan.taruh(boleh ? s.x : AKHIR[0], boleh ? s.z : AKHIR[1], s.hadap);
    this.lepas(); this.hutan.sebut(NAMA_TEMPAT[di], "Melanjutkan perjalanan", s.cerita.kosong ? (di === "hutan" ? "Ikuti jalan setapak ke pohon terbesar dan temui Ki Wana" : "Cari Ki Wana di hutan, lewat gapura di barat") : this.tujuan(s.hasil === "win" ? "Gerbang sudah terbuka. Lihat apa yang ada di baliknya" : "Tantang Ki Arga di gerbang candi"));
    void g.tween(0.9, (k) => tirai.set(0.02, 0.02, 0.025, (1 - k) ** 1.4), ease.lin, true);
  }
  /** kendali kembali ke pemain, fokusnya juga: lawan bicara tidak lagi jadi subjek. */
  lepas() { this.arahan = undefined; this.pembicara = undefined; this.kunci = false; this.cepatKam = 2.2; }
  /** hentikan semua percakapan yang sedang jalan (ganti trainer, mulai ulang). */
  batal() { this.adegan++; this.lensa(80); bersihkan(this); this.situs.pulih(); this.hutan.pulih(); this.candi.pulih(); this.lembah.pulih(); this.watu.pulih(); this.telaga.pulih(); this.misi.pulih(); this.portal.tutup(); this.sinarPortal = 0; this.melayang = this.pet.diatur = false; for (const a of [this.pemain, this.pet.a]) { a.guling = 0; a.scale = a.speed = 1; a.visible = true; } this.g.rumble(0); this.jawabFn = undefined; this.pembicara = undefined; this.arahan = undefined; this.pegang = undefined; this.tekan.clear(); this.dituju = undefined; this.seru.visible = false; this.g.store.set({ balon: null, ajak: null, ajakan: null, papan: false, tempat: null, tugas: null, narasi: null, lewati: false, prolog: false, trio: null }); }

  /* ---------- percakapan ---------- */
  /** `otomatis` = balonnya tidak menerima masukan; ditutup adegannya sendiri lewat `selesaiBicara`. */
  bicara(a: Actor, teks: string, pilihan?: string[], otomatis?: boolean) {
    this.pembicara = a; const id = ++this.balonId, nama = [...this.candi.orang, ...this.lembah.orang, ...this.bambu.orang, ...this.watu.orang, ...this.telaga.orang].find((o) => o.a === a)?.d.nama ?? TRAINERS[a.name]?.name ?? ""; this.g.store.set({ balon: { id, nama, teks, pilihan, otomatis }, ajak: null });
    return new Promise<number>((ok) => { this.jawabFn = (i) => { this.jawabFn = undefined; this.g.store.set({ balon: null }); ok(i); }; });
  }
  selesaiBicara() { this.jawabFn?.(0); }
  /** dipanggil balon saat pemain menekan lanjut. */
  jawab(i = 0) { this.g.sound.play("select"); this.jawabFn?.(i); }
  hadapkan(a: Actor, ke: THREE.Vector3, dur = 0.28) { const d0 = a.facing, d = Math.atan2(Math.sin(Math.atan2(ke.x - a.pos.x, ke.z - a.pos.z) - d0), Math.cos(Math.atan2(ke.x - a.pos.x, ke.z - a.pos.z) - d0)); return this.g.tween(dur, (k) => (a.facing = d0 + d * k), ease.out); }
  /** putar kamera sedikit kalau pemain dan lawan bicara berdiri segaris dengan pandangan, supaya tidak saling menutupi. */
  private sudut(p: THREE.Vector3, q: THREE.Vector3) { const a = p.x - q.x, b = p.z - q.z, x = a * kini.kanan.x + b * kini.kanan.z, z = a * kini.depan.x + b * kini.depan.z; return Math.abs(x) > 0.85 ? 0 : -(Math.sign(x) || -1) * Math.sign(z) * 17; }
  /** yang dikatakan seseorang sekarang: petunjuk cerita kalau ada, kalau tidak obrolan biasanya. */
  private kata(o: Orang) { const c = this.g.store.state.cerita, id = o.d.id; return (c.kosong ? PETUNJUK[id] : this.misi.kata(id) ? this.misi.kata(id) : !c.awal ? undefined : c.batu.length ? SESUDAH_BATU[id] : PETUNJUK_BATU[id]) ?? o.d.kata[this.hasil]; }
  /** tugas yang tampil: mencari batu pertama lebih dulu, baru `biasa`. */
  tujuan(biasa: string) { return tugasCerita(this.g.store.state.cerita, this.di) ?? biasa; }
  async obrol(o: Orang) {
    if (this.misi.ambilAlih(o)) return; this.kunci = true; o.sibuk = true; this.jalur = []; this.kv.set(0, 0, 0); this.pemain.play("idle"); const p = this.pemain, semula = o.d.hadap;
    this.arahan = { f: () => p.pos.clone().lerp(o.a.pos, 0.55).add(v(0, 1.35, 0)), h: 10.2, el: 25, az: this.sudut(p.pos, o.a.pos), ikut: true, cepat: 2.6 };
    void this.hadapkan(p, o.a.pos); await this.hadapkan(o.a, p.pos);
    for (const t of this.kata(o)) { o.a.play("talk"); const j = this.bicara(o.a, t); void this.g.wait(Math.min(2.6, t.length * 0.03 + 0.2)).then(() => { if (o.a.playing === "talk") o.a.play("idle"); }); await j; }
    o.a.play("idle"); this.lepas(); this.misi.sesudah(o.d.id);
    await this.g.wait(0.9); if (!o.d.rute) { const q = o.a.pos.clone().add(v(Math.sin(semula), 0, Math.cos(semula))); await this.hadapkan(o.a, q, 0.4); if (o.d.gerak && o.a.punya(o.d.gerak)) o.a.play(o.d.gerak); } o.sibuk = false;
  }
  private async temuiArga() {
    const { g, arga, pemain: p } = this, S = g.store; this.kunci = true; this.jalur = []; this.kv.set(0, 0, 0); p.play("idle"); S.set({ ajak: null });
    if (S.state.cerita.kosong) { // belum punya monster: Ki Arga menolak dan menunjuk ke hutan
      this.arahan = { f: () => p.pos.clone().lerp(arga.pos, 0.55).add(v(0.2, 1.15, 0)), h: 10.6, el: 24, az: this.sudut(p.pos, arga.pos), ikut: true, cepat: 2.2 }; void this.hadapkan(p, arga.pos); await this.hadapkan(arga, p.pos); arga.play("talk");
      for (const t of KI_ARGA.kosong) await this.bicara(arga, t); arga.play("idle"); this.lepas(); return;
    }
    if (!this.kenal) { // pertama kali: Ki Arga yang menyadari duluan
      void this.kaget(arga); await g.wait(0.35); S.set({ bars: true });
      const dari = p.pos.clone(), ke = v(6.55, L2, -8.5), L = dari.distanceTo(ke); this.arahan = { f: () => p.pos.clone().lerp(arga.pos, 0.6).add(v(0.2, 1.15, 0)), h: 10.6, el: 24, az: -6, cepat: 1.9 };
      if (L > 0.15) { void this.hadapkan(p, ke, 0.2); const n = p.punya("lari") ? "lari" : "walk"; p.play(n); p.speed = this.tempo(n, 3.6); await g.tween(L / 3.6, (k) => { p.pos.lerpVectors(dari, ke, k); p.pos.y = p.lantai = tinggi(p.pos.x, p.pos.z); }); p.play("idle"); }
      void this.hadapkan(p, arga.pos); await this.hadapkan(arga, p.pos); arga.play("talk"); for (const t of KI_ARGA.buka) await this.bicara(arga, t); this.kenal = true;
    } else { this.arahan = { f: () => p.pos.clone().lerp(arga.pos, 0.55).add(v(0.2, 1.15, 0)), h: 10.6, el: 24, az: this.sudut(p.pos, arga.pos), ikut: true, cepat: 2.2 }; void this.hadapkan(p, arga.pos); await this.hadapkan(arga, p.pos); arga.play("talk"); if (this.hasil !== "awal") await this.bicara(arga, KI_ARGA[this.hasil][1]); }
    const j = await this.bicara(arga, KI_ARGA.tanya, ["Siap", "Nanti dulu"]);
    if (j === 1) { await this.bicara(arga, KI_ARGA.nanti); arga.play("idle"); S.set({ bars: false, tugas: "Tantang Ki Arga kapan pun kamu siap" }); this.lepas(); return; }
    await bangkit(this);
  }
  /** titik di sekitar pusat kamera menurut arah layar: kanan, atas, mendekat. */
  private sekitar(kanan: number, atas: number, depan: number) { const [x, z] = layarKini(kanan, depan), f = this.kam.f; return v(f.x + x, f.y + atas, f.z + z); }
  guncangDaun(n: number, ke?: THREE.Vector3) { for (let i = 0; i < n; i++) this.fx.emit({ n: 1, pos: this.sekitar(rnd(-9, 9), rnd(1, 5), rnd(-6, 6)), dir: v(0.6, 0.4, -0.4), cone: 0.6, speed: [1, 4], drag: ke ? 1.2 : 0.8, gravity: ke ? 0 : 0.7, life: [1.2, 2.6], size: [0.15, 0.12], colors: ["#abce6a", "#53934b", "#ffc6d8"], kind: "leaf", add: false, attract: ke, pull: 11, swirl: 9 }); }

  /* ---------- masukan ---------- */
  get bebas() { return !this.kunci && this.g.store.state.phase === "peta" && !this.g.store.state.balon && !this.g.store.state.papan; }
  /** setelan pemain: sudut turun kamera, 15 (nyaris sejajar tanah) sampai 45 derajat (dari atas). */
  aturKamera(derajat: number) { const d = Math.max(SUDUT.min, Math.min(SUDUT.max, derajat)), S = this.g.store; this.turunKam = d; const bulat = Math.round(d); if (S.state.kamera !== bulat) { S.set({ kamera: bulat }); try { localStorage.setItem(SIMPAN, String(bulat)); } catch { /* penyimpanan dimatikan: setelannya berlaku sampai ditutup */ } } }
  /** arah kamera: isometrik menyerong 45 derajat, atau lurus menghadap kampung. */
  aturArah(lurus: boolean) { this.putarKam = lurus ? 0 : PUTAR; if (this.g.store.state.lurus !== lurus) { this.g.store.set({ lurus }); try { localStorage.setItem(SIMPAN_ARAH, lurus ? "lurus" : "isometrik"); } catch { /* penyimpanan dimatikan */ } } }
  tombol(e: KeyboardEvent, turun: boolean) {
    if (e.target instanceof HTMLInputElement) return;
    if (e.code === "Escape" && turun) { this.lewati(); return; }
    if (e.code === "KeyR" || e.code === "KeyF") { this.miringKam = turun ? (e.code === "KeyR" ? 1 : -1) : 0; return; }
    if (e.code === "KeyQ") { if (turun && !e.repeat) this.aturArah(!this.g.store.state.lurus); return; }
    if (e.code === "KeyL" && turun && !e.repeat) { lod.uWarnaLod.value = lod.uWarnaLod.value ? 0 : 1; this.g.store.set({ lod: lod.uWarnaLod.value ? this.angkaLod() : null }); return; }
    const k = { KeyW: "u", ArrowUp: "u", KeyS: "d", ArrowDown: "d", KeyA: "l", ArrowLeft: "l", KeyD: "r", ArrowRight: "r" }[e.code];
    if (k) { if (turun) { this.tekan.add(k); this.jalur = []; this.dituju = undefined; } else this.tekan.delete(k); e.preventDefault(); return; }
    if (turun && !e.repeat && (e.key === "Enter" || e.key === " " || e.code === "KeyE") && this.bebas) { e.preventDefault(); this.sapa(); }
  }
  lepasSemua() { this.tekan.clear(); this.pegang = undefined; this.miringKam = 0; this.setir(0, 0); }
  /** analog di layar sentuh: kanan dan bawah menurut layar; (0, 0) = dilepas. */
  setir(kanan: number, bawah: number) { this.stik.x = kanan; this.stik.y = bawah; }
  /** ajak bicara yang terdekat (tombol Enter, spasi, E, atau tombol di layar). */
  sapa() { if (!this.bebas || this.misi.sapa()) return; if (this.diHutan) { const o = this.terdekat(); if (o && o !== "arga") void this.obrol(o); else if (this.hutan.diAltar && !this.g.store.state.cerita.kosong) void this.hutan.doa(); return; } if (this.diCandi) { this.candi.sapa(); return; } if (this.di === "bambu") { this.bambu.sapa(); return; } if (this.diSitus) return; const d = this.terdekat(); if (d === "arga") void this.temuiArga(); else if (d) void this.obrol(d); }
  terdekat(): Orang | "arga" | undefined {
    if (this.diSitus) return;
    const p = this.pemain.pos; let m = 1.55, h: Orang | "arga" | undefined; for (const o of this.wargaDiSini) if (o.a.visible && !o.sibuk) { const d = o.a.pos.distanceTo(p); if (d < m) { m = d; h = o; } } if (this.di === "kampung" && this.arga.pos.distanceTo(p) < Math.max(m, 2.6)) h = "arga"; return h;
  }
  turun(e: PointerEvent) { if (this.g.store.state.trio) { this.hutan.sentuh(e.clientX, e.clientY); return; } if (this.bebas) this.pegang = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: 0, geser: 0 }; }
  geser(e: PointerEvent) { const q = this.pegang; if (q) { q.geser = Math.max(q.geser, Math.hypot(e.clientX - q.x0, e.clientY - q.y0)); q.x = e.clientX; q.y = e.clientY; } else this.g.kursor(this.bebas && (this.kena(e.clientX, e.clientY) || this.kenaPet(e.clientX, e.clientY)) ? "pointer" : ""); }
  naik() {
    const q = this.pegang; this.pegang = undefined; if (!q || !this.bebas || q.t > 0.28) return;
    const o = this.kena(q.x, q.y); if (o) { this.dituju = o; const a = o === "arga" ? this.arga : o.a; const d = this.pemain.pos.clone().sub(a.pos).setY(0); if (d.length() < 1.5) { this.dituju = undefined; if (o === "arga") void this.temuiArga(); else void this.obrol(o); return; } this.ke(a.pos.x + (d.x / d.length()) * 1.0, a.pos.z + (d.z / d.length()) * 1.0); return; }
    if (this.kenaPet(q.x, q.y)) { this.pet.elus(); return; }
    this.dituju = undefined; const t = this.tanahDi(q.x, q.y); if (t) { this.ke(t.x, t.z); const h = this.jalur.at(-1); if (h) this.fx.ring(v(h[0], tinggi(h[0], h[1]), h[1]), "#ffe6a0", 0.42, 0.5, 1.5); }
  }
  private ke(x: number, z: number) { this.jalur = this.rintang.jalur(this.pemain.pos.x, this.pemain.pos.z, x, z); this.macet = this.ulang = 0; }
  private get wargaDiSini() { return this.diCandi ? this.candi.orang : this.diHutan ? this.hutan.orang : this.diLembah ? this.lembah.orang : this.di === "bambu" ? this.bambu.orang : this.di === "watu" ? this.watu.orang : this.di === "telaga" ? this.telaga.orang : this.di === "balai" ? [] : this.orang; }
  private kena(x: number, y: number): Orang | "arga" | undefined {
    if (this.diSitus) return;
    const uji = (a: Actor) => { const lo = this.g.project(a.at(0, 0)), hi = this.g.project(a.at(0, a.height)), W = window.innerWidth, H = window.innerHeight, h = (hi.y - lo.y) * H; return Math.abs(x - lo.x * W) < h * 0.36 && y < (1 - lo.y) * H + h * 0.1 && y > (1 - hi.y) * H - h * 0.08; };
    if (this.di !== "kampung") return this.wargaDiSini.find((o) => o.a.visible && !o.sibuk && uji(o.a)); if (uji(this.arga)) return "arga"; return this.orang.find((o) => o.a.visible && !o.sibuk && uji(o.a));
  }
  private kenaPet(x: number, y: number) { const a = this.pet.a; if (this.lajuHal > 0.5 || !a.visible) return false; const s = this.g.project(a.at(0, a.height * 0.5)), H = window.innerHeight, h = (this.g.project(a.at(0, a.height)).y - this.g.project(a.at(0, 0)).y) * H; return Math.hypot(x - s.x * window.innerWidth, y - (1 - s.y) * H) < h * 0.55; }
  /** titik tanah di bawah kursor: sinar kamera berjalan sampai menyentuh medan. */
  private tanahDi(x: number, y: number) {
    const c = this.g.camera, o = c.position, d = v((x / window.innerWidth) * 2 - 1, 1 - (y / window.innerHeight) * 2, 0.5).unproject(c).sub(o).normalize(); if (d.y > -0.01) return;
    for (let t = Math.max(0, (o.y - (this.diLembah ? 7.5 : 5)) / -d.y); t < 110; t += 0.1) { const p = o.clone().addScaledVector(d, t); if (p.y <= tinggi(p.x, p.z) + 0.02 || p.y < -0.5) return p; }
  }

  /* ---------- tiap frame ---------- */
  /** pengali klip supaya telapak mengikuti laju; lembar sprite punya langkah sendiri. */
  tempo(n: string, s: number) { return n === "jelajah" ? s / PUTARAN.jelajah : n === "lari" ? Math.max(0.7, s / PUTARAN.lari) : Math.min(2.2, 0.45 + s * 0.4); }
  private melangkah(dt: number) {
    if (this.melayang) return;
    const p = this.pemain, T = this.tekan; let x = 0, z = 0;
    if (this.bebas) {
      // tombol dan geseran jari menurut layar, lalu diputar ke arah dunia
      const putar = (kanan: number, bawah: number) => { const a = (this.kam.az * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); x = c * kanan + s * bawah; z = -s * kanan + c * bawah; };
      putar((T.has("r") ? 1 : 0) - (T.has("l") ? 1 : 0), (T.has("d") ? 1 : 0) - (T.has("u") ? 1 : 0));
      const q = this.pegang; if (q) { q.t += dt; if (q.t > 0.28 || q.geser > 14) { q.t = Math.max(q.t, 0.29); this.jalur = []; this.dituju = undefined; const s = this.g.project(p.at(0, 0.6)), dx = q.x - s.x * window.innerWidth, dy = (q.y - (1 - s.y) * window.innerHeight) / Math.max(0.42, Math.sin((this.kam.el * Math.PI) / 180)), L = Math.hypot(dx, dy); if (L > 26) putar(dx / L, dy / L); } }
      if (this.stik.x || this.stik.y) { this.jalur = []; this.dituju = undefined; putar(this.stik.x, this.stik.y); }
      if (!x && !z && this.jalur.length) { const [a, b] = this.jalur[0], dx = a - p.pos.x, dz = b - p.pos.z, L = Math.hypot(dx, dz); if (L < (this.jalur.length > 1 ? 0.16 : 0.3)) { this.jalur.shift(); if (!this.jalur.length && this.dituju) { const o = this.dituju; this.dituju = undefined; this.kv.set(0, 0, 0); p.play("idle"); if (o === "arga") void this.temuiArga(); else if (o.a.pos.distanceTo(p.pos) < 2.2) void this.obrol(o); } } else { x = dx / L; z = dz / L; } }
    }
    const L = Math.hypot(x, z), s = L ? LAJU : 0, tx = L ? (x / L) * s : 0, tz = L ? (z / L) * s : 0, q = 1 - Math.exp(-dt * (L ? 11 : 15)); this.kv.x += (tx - this.kv.x) * q; this.kv.z += (tz - this.kv.z) * q;
    const dari = p.pos.clone(); let dx = this.kv.x * dt, dz = this.kv.z * dt; const y = tinggi(p.pos.x, p.pos.z), jepit = !this.rintang.bisa(p.pos.x, p.pos.z, y), arah = Math.hypot(dx, dz) || 1;
    // kalau berdiri terlalu mepet penghalang, langkah menjauh tetap boleh supaya tidak pernah terkunci
    const ok = (a: number, b: number) => this.rintang.bisa(p.pos.x + a, p.pos.z + b, y) || (jepit && this.rintang.bisa(p.pos.x + (a / arah) * 0.4, p.pos.z + (b / arah) * 0.4, y));
    if (Math.hypot(dx, dz) > 1e-5) {
      if (!ok(dx, dz)) { // meluncur di sepanjang penghalang
        let lolos = false; for (const a of [0.45, -0.45, 0.9, -0.9, 1.3, -1.3]) { const c = Math.cos(a), w = Math.sin(a), k = Math.max(0.35, c), ex = (dx * c - dz * w) * k, ez = (dx * w + dz * c) * k; if (ok(ex, ez)) { dx = ex; dz = ez; lolos = true; break; } } if (!lolos) dx = dz = 0;
      }
      p.pos.x += dx; p.pos.z += dz;
    }
    const nyata = Math.hypot(p.pos.x - dari.x, p.pos.z - dari.z) / Math.max(dt, 1e-4); this.lajuHal += (nyata - this.lajuHal) * Math.min(1, dt * 12);
    if (this.jalur.length) { this.macet = nyata < 0.3 ? this.macet + dt : 0; if (this.macet > 0.35) { const [a, b] = this.jalur[this.jalur.length - 1], ulang = this.ulang++ < 2; this.jalur = []; if (ulang) { const d = this.dituju; this.jalur = this.rintang.jalur(p.pos.x, p.pos.z, a, b); this.dituju = d; this.macet = 0; } else this.dituju = undefined; } }
    if (L && this.bebas) { const a = Math.atan2(nyata > 0.4 ? dx : tx, nyata > 0.4 ? dz : tz), d = Math.atan2(Math.sin(a - p.facing), Math.cos(a - p.facing)); p.facing += d * (1 - Math.exp(-dt * 13)); }
    if (this.bebas) {
      if (this.lajuHal > 0.35 && (L || this.lajuHal > 0.9)) { const n = p.punya("lari") ? "lari" : "walk"; if (p.playing !== n) p.play(n, { fase: ["jelajah", "lari", "walk"].includes(p.playing) ? p.fase : 0 }); p.speed = this.tempo(n, this.lajuHal); } else if (p.playing !== "idle") p.play("idle");
    }
    // telapak menyentuh tanah
    if (["jelajah", "lari", "walk"].includes(p.playing)) { const f = p.fase, f0 = this.fase0; if (f < f0) this.tapak(true, this.lajuHal > 2); else if (f0 < 0.5 && f >= 0.5) this.tapak(false, this.lajuHal > 2); this.fase0 = f; } else this.fase0 = 0;
    const h = tinggi(p.pos.x, p.pos.z); p.lantai = h; p.pos.y += (h - p.pos.y) * (1 - Math.exp(-dt * 20));
  }
  private hidupkan(dt: number) {
    const p = this.pemain.pos;
    for (const o of this.wargaDiSini) {
      const { a, d } = o; if (!a.visible) continue; const j = a.pos.distanceTo(p);
      if (d.rute && !o.sibuk) {
        if (o.diam > 0) { o.diam -= dt; if (a.playing !== "idle" && a.playing !== "brace") a.play("idle"); } else {
          const [x, z, t] = d.rute[(o.ke + 1) % d.rute.length], dx = x - a.pos.x, dz = z - a.pos.z, L = Math.hypot(dx, dz), n = a.punya("jelajah") ? "jelajah" : "walk";
          if (L < 0.06) { o.ke = (o.ke + 1) % d.rute.length; o.diam = t * rnd(0.8, 1.3); a.play("idle"); } else if (j < 0.8 && (p.x - a.pos.x) * dx + (p.z - a.pos.z) * dz > 0) a.play("idle"); // pemain menghalangi: menunggu
          else { const s = 1.15; a.play(n); a.speed = this.tempo(n, s); a.pos.x += (dx / L) * s * dt; a.pos.z += (dz / L) * s * dt; const w = Math.atan2(dx, dz), e = Math.atan2(Math.sin(w - a.facing), Math.cos(w - a.facing)); a.facing += e * (1 - Math.exp(-dt * 8)); }
        }
      }
      a.lantai = a.pos.y = tinggi(a.pos.x, a.pos.z) + (d.id === "banyu" ? 0.06 : 0);
    }
  }
  /** sudut turun terendah (derajat) supaya tanah tinggi di antara kamera dan pemain tidak menutupinya. */
  private tertutup(p: THREE.Vector3) { let m = 0; for (let s = 0.7; s < 15; s += 0.45) { const [x, z] = layarKini(0, s); m = Math.max(m, (tinggi(p.x + x, p.z + z) - p.y - 0.55) / s); } return Math.min(SUDUT.max + 3, (Math.atan(m) * 180) / Math.PI); }
  /** layar tegak: pandangannya dilebarkan sebanyak ini. */
  get tegak() { return Math.min(1.62, Math.max(1, Math.pow(1.7 / this.g.camera.aspect, 0.38))); }
  private kamera(dt: number, real: number) {
    const g = this.g, c = g.camera, k = this.kam, asp = c.aspect, tegak = this.tegak, A = this.arahan, p = this.pemain.pos; this.cepatKam += (4.6 - this.cepatKam) * Math.min(1, real * 1.5);
    // laju naik turun ikut didahului, jadi di tangga kamera tidak tertinggal
    const B = this.bidik, vy = real > 0 ? Math.max(-4, Math.min(4, (p.y - B.y0) / real)) : 0; B.y0 = p.y; B.naik += (vy - B.naik) * Math.min(1, real * 12); const dulu = 1 / this.cepatKam;
    const h = (A?.h ?? LUAS * (1 + this.lapang)) * tegak, s = 1 - Math.exp(-real * (A?.cepat ?? this.cepatKam)), lb = (h * asp) / 2;
    // ke samping layar kamera sedikit mendahului; ke dalam layar hanya menutup jedanya sendiri
    const K = kini.kanan, M = kini.depan, vk = this.kv.x * K.x + this.kv.z * K.z, vd = this.kv.x * M.x + this.kv.z * M.z, [ax, az] = layarKini(vk * 0.32, vd * dulu), tuju = A ? A.f() : v(p.x + ax, p.y + 0.95 + B.naik * dulu, p.z + az);
    // pusat pandangan tidak keluar dari tempatnya, dilihat dari arah mana pun; pemain tetap di tengah
    { const H = LOKASI[this.di], cx = H.x; tuju.x -= cx; const tepi = (x: number, z: number) => (x > 0 ? x * H.kanan : -x * H.kiri) + (z > 0 ? z * H.depan : -z * H.belakang), jaga = (n: number, a: number, b: number, longgar: number) => Math.max(n - longgar, Math.min(n + longgar, Math.max(-Math.max(0, a), Math.min(Math.max(0, b), n))));
      const r = jaga(tuju.x * K.x + tuju.z * K.z, tepi(-K.x, -K.z) - lb, tepi(K.x, K.z) - lb, lb * 0.42), d = jaga(tuju.x * M.x + tuju.z * M.z, tepi(-M.x, -M.z) - 16.2, tepi(M.x, M.z) - 15.8, 3); [tuju.x, tuju.z] = layarKini(r, d); tuju.x += cx; }
    // R/F ditahan: kamera naik atau turun pelan-pelan
    if (this.miringKam && this.bebas) this.aturKamera(this.turunKam + this.miringKam * real * 22);
    // teras yang lebih tinggi di antara kamera dan pemain: kamera naik secukupnya supaya pemain tetap terlihat
    { const n = this.tertutup(p); this.naikKam += (n - this.naikKam) * (1 - Math.exp(-real * (n > this.naikKam ? 5 : 2))); }
    const el = Math.max(A?.tetap ? -30 : this.naikKam, A?.el === undefined ? this.turunKam : A.tetap ? A.el : Math.min(A.el, this.turunKam));
    k.f.lerp(tuju, s); k.h += (h - k.h) * s; k.el += (el - k.el) * (A ? s : Math.min(1, real * 7)); { const n = (A && !A.ikut ? PUTAR : this.putarKam) + (A?.az ?? 0) - k.az; k.az += (n - 360 * Math.round(n / 360)) * s; }
    const e = (k.el * Math.PI) / 180, a = (k.az * Math.PI) / 180, D = (this.jauhKam = k.h / (2 * Math.tan((FOV * Math.PI) / 360)));
    arahkan(a); angin.uPutar.value.set(Math.cos(a - ARAH), Math.sin(a - ARAH)); lod.uPandang.value.set(Math.sin(a), Math.cos(a), Math.sin(e), Math.cos(e));
    c.fov = FOV; c.position.set(k.f.x + Math.sin(a) * Math.cos(e) * D, k.f.y + Math.sin(e) * D, k.f.z + Math.cos(a) * Math.cos(e) * D); c.up.set(0, 1, 0); c.lookAt(k.f); g.goyang(real, D * 0.02, k.roll);
    c.updateProjectionMatrix(); c.updateMatrixWorld(); this.lod.update(k.f, c); if (this.di === "kampung") this.bangunan.toleh(a, real);
    // pita tajam dan jarak fokus dihitung dari badan tokoh di frame ini juga: tidak ada jeda, setinggi apa pun pijakannya
    const t = g.post.tilt, a0 = this.pembicara ?? this.pemain, lepas = !!A && !this.pembicara, siapa = a0.name + (lepas ? "*" : ""), badan = a0.at(0, 0.85), y = Math.max(lepas ? 0.3 : 0.1, Math.min(lepas ? 0.66 : 0.9, g.project(badan).y)), dalam = lepas ? D : -badan.applyMatrix4(c.matrixWorldInverse).z;
    if (siapa !== B.siapa) { if (B.siapa) { B.geser = B.y - y; B.dalam = B.d - dalam; } B.siapa = siapa; }
    const sisa = Math.exp(-real * 5); B.geser *= sisa; B.dalam *= sisa; B.y = y + B.geser; B.d = dalam + B.dalam;
    this.tajam += ((this.penutup && A?.tajam ? 1 : 0) - this.tajam) * Math.min(1, real * 1.6); const lebar = this.tajam; t.kuat = 1; t.pusat = B.y + (0.52 - B.y) * lebar; t.tajam = 0.2 + lebar * 0.24; t.luas = 0.42; t.jari = 0.015;
    // pemain dalam ruang kamera: daun di depannya menipis
    angin.uLayar.value.copy(this.pemain.at(0, 0.85)).applyMatrix4(c.matrixWorldInverse); angin.uLayar.value.z *= -1; void dt;
    return B.d;
  }
  private suasanaPartikel(dt: number) {
    const F = this.fx, f = this.kam.f, T = this.T, candi = this.diCandi, w = candi ? 0 : this.waktu;
    // debu paling banyak terlihat di dalam sorot matahari, sisanya jarang
    T.debu += dt; while (T.debu > 0.07) { T.debu -= 0.07; const q = Math.random() < 0.72 ? this.sinar.debu(f) : undefined; if (!q && Math.random() < 0.6) continue; F.emit({ n: 1, pos: q ?? this.sekitar(rnd(-11, 11), rnd(-0.5, 5), rnd(-9, 8)), dir: v(0.5, 0.05, 0.1), cone: 0.8, speed: [0.04, q ? 0.16 : 0.34], life: [3, 7], size: [0.032, 0.022], colors: ["#fffaf0", "#fff0cf"], gain: 1.4 * (1 - w * 0.6), alpha: q ? 0.8 : 0.5 }); }
    T.daun += dt * (1 + this.badai * 9); while (T.daun > 0.5) { T.daun -= 0.5; F.emit({ n: 1, pos: this.sekitar(rnd(-12, 9), rnd(3, 6), rnd(-9, 7)), dir: v(0.7 + this.badai * 2, -0.6, 0.15), cone: 0.35, speed: [0.5, 1.1 + this.badai * 4], life: [4, 7], size: [0.13, 0.13], colors: candi ? ["#f0b45a", "#c8742e"] : Math.random() < 0.4 ? ["#ffd4e2", "#ee94b8"] : ["#abce6a", "#5a9648"], kind: "leaf", add: false }); }
    T.api += dt; while (T.api > 0.05) {
      T.api -= 0.05; const a = this.bangunan.api; if (a.distanceTo(f) < 17) { F.emit({ n: 1, pos: a.clone().add(v(0, 0.18, 0)), spread: [0.17, 0.04, 0.12], dir: v(0.1, 1, 0), cone: 0.14, speed: [0.9, 1.7], drag: 0.9, life: [0.35, 0.75], size: [0.46, 0.09], colors: ["#fff0a8", "#ffae2e", "#ff5a18", "#7a1a18"], gain: 1.25, kind: "flame" }); if (Math.random() < 0.14) F.emit({ n: 1, pos: a.clone().add(v(0, 0.5, 0)), spread: 0.15, dir: v(0.2, 1, 0), cone: 0.3, speed: [0.7, 1.5], drag: 0.3, life: [1, 2.2], size: [0.045, 0.02], colors: ["#ffd070", "#ff6a20"], gain: 2.6 }); }
      for (const o of this.bangunan.obor) if (o.distanceTo(f) < 16) F.emit({ n: 1, pos: o, spread: [0.09, 0.03, 0.09], dir: v(0.12 + this.badai * 0.8, 1, 0), cone: 0.12, speed: [0.8, 1.5], drag: 0.9, life: [0.3, 0.6], size: [0.36, 0.08], colors: this.suram > 0.5 ? ["#eafffa", "#4affdc", "#128a7a"] : ["#fff0a8", "#ffae2e", "#ff5a18", "#7a1a18"], gain: 1.25, kind: "flame" });
      if (Math.random() < 0.3) for (const s of this.bangunan.asap) if (Math.hypot(s.x - f.x, s.z - f.z) < 17) F.emit({ n: 1, pos: s, spread: 0.08, dir: v(0.35, 1, -0.1), cone: 0.12, speed: [0.35, 0.7], drag: 0.12, life: [2.2, 4], size: [0.22, 1.25], colors: ["#cfc4a4", "#a89c84", "#7a7468"], kind: "puff", add: false, alpha: 0.24 });
    }
    T.kabut += dt; while (T.kabut > 0.07) { T.kabut -= 0.07; if (Math.hypot(f.x + 10.4, f.z + 9.3) < 24) { F.emit({ n: 1, pos: v(-10.4 + rnd(-1.1, 1.1), AIR + 0.1, -9.3 + rnd(-0.2, 0.3)), dir: v(0.1, 1, 0.5), cone: 0.4, speed: [0.4, 1.3], drag: 1.2, gravity: 0.2, life: [0.8, 1.9], size: [0.3, 1.2], colors: ["#f4fff8", "#c4e0dc"], kind: "puff", add: false, alpha: 0.32 }); if (Math.random() < 0.12) this.air.riak(-10.4 + rnd(-1, 1), -8.4 + rnd(-0.4, 0.8), 0.5); } }
    if (w > 0.4) { T.kunang += dt; while (T.kunang > 0.16) { T.kunang -= 0.16; const { x, z } = this.sekitar(rnd(-11, 11), 0, rnd(-9, 8)); F.emit({ n: 1, pos: v(x, Math.max(0, tinggi(x, z)) + rnd(0.3, 1.7), z), cone: 1, speed: [0.1, 0.5], swirl: 1, life: [1.6, 3.6], size: [0.075, 0.03], colors: ["#e8ff8a", "#b8f04a", "#5a8a20"], gain: 3.2 }); } }
  }
  private balonLetak() {
    const el = this.balonEl, a = this.pembicara; if (!el || !a) return;
    const s = this.g.project(a.at(0, a.height + 0.2)), W = window.innerWidth, H = window.innerHeight, x = s.x * W, y = (1 - s.y) * H, w = el.offsetWidth, h = el.offsetHeight, kiri = Math.max(12, Math.min(W - w - 12, x - w * 0.5)), jeda = Math.max(44, Math.min(88, H * 0.09)), atas = Math.max(H * 0.06, Math.min(H * 0.5, y - h - jeda));
    el.style.transform = `translate(${Math.round(kiri)}px, ${Math.round(atas)}px)`; el.style.setProperty("--ekor", `${Math.round(Math.max(56, Math.min(w - 56, x - kiri)))}px`); el.style.setProperty("--panjang", `${Math.round(Math.max(12, y - atas - h - 2))}px`); el.style.visibility = "visible";
  }
  private lodT = 0;
  /** angka untuk papan LOD (tombol L). */
  private angkaLod() { return { ...this.lod.angka, ...this.g.beban }; }
  update(dt: number, real: number) {
    const g = this.g, T = g.time; angin.uT.value = T; angin.uKuat.value += (1 + this.badai * 3.2 - angin.uKuat.value) * Math.min(1, dt * 4);
    this.melangkah(dt); if (this.di === "kampung" || this.di === "bambu") this.hidupkan(dt); const p = this.pemain.pos; angin.uPemain.value.copy(p); angin.uJejak.value.lerp(p, 1 - Math.exp(-dt * 2.6));
    const D = this.kamera(dt, real);
    if (this.bebas) { const d = this.terdekat(), n = d === "arga" ? "Ki Arga" : d ? d.d.nama ?? TRAINERS[d.d.id].name : null; if ((g.store.state.ajak ?? null) !== n) g.store.set({ ajak: n }); if (!this.sudahTantang && !g.store.state.cerita.kosong && p.y > 3.6 && p.distanceTo(this.arga.pos) < 3.7) { this.sudahTantang = true; void this.temuiArga(); } } else if (g.store.state.ajak) g.store.set({ ajak: null });
    if (this.diHutan) { this.hutan.suasana(); this.suasanaPartikel(dt); this.hutan.update(dt); this.candi.diHutan(dt); this.lembah.diHutan(); return this.akhiri(dt, real, D, this.rawat(this.hutan.orang, dt)); }
    if (this.diCandi) { this.candi.suasana(); this.suasanaPartikel(dt); this.candi.update(dt); return this.akhiri(dt, real, D, this.rawat(this.candi.orang, dt)); }
    if (this.di === "bambu") { this.bambu.suasana(); this.suasanaPartikel(dt); this.bambu.update(dt); return this.akhiri(dt, real, D, this.rawat(this.bambu.orang, dt)); }
    if (this.di === "watu") { this.watu.suasana(); this.suasanaPartikel(dt); this.watu.update(dt); this.telaga.diPadang(); return this.akhiri(dt, real, D, this.rawat(this.watu.orang, dt)); }
    if (this.di === "telaga") { this.telaga.suasana(); this.suasanaPartikel(dt); this.telaga.update(dt); return this.akhiri(dt, real, D, this.rawat(this.telaga.orang, dt)); }
    if (this.di === "balai") { this.balai.suasana(); this.balai.update(dt); return this.akhiri(dt, real, D, [0, 0, 0, 0]); }
    if (this.diLembah) { this.lembah.suasana(); this.suasanaPartikel(dt); this.lembah.update(dt); this.bambu.diLembah(); this.watu.diLembah(); return this.akhiri(dt, real, D, this.rawat(this.lembah.orang, dt)); }
    if (this.diSitus) { this.situs.suasana(); this.situs.update(dt); return this.akhiri(dt, real, D, [0, 0, 0, 0]); }
    this.candi.diKampung();
    if (this.bebas && p.x < GAPURA.x - 0.12 && Math.abs(p.z - GAPURA.z) < 1.1) void this.hutan.masuk();
    this.suasana(); this.suasanaPartikel(dt); this.satwa.update(dt, T, p, this.lajuHal, this.pet); this.air.update(dt);
    for (const u of this.bangunan.kain) u.value = T * (1 + this.badai * 0.6);
    for (const a of this.bangunan.gantung) { a.g.rotation.z = (Math.sin(T * 1.5 + a.s) * 0.1 + 0.04) * a.k * angin.uKuat.value; a.g.rotation.x = Math.sin(T * 1.13 + a.s * 2) * 0.06 * a.k * angin.uKuat.value; }
    this.bangunan.daun[0].rotation.y = this.pintu * 1.75 + this.getarPintu; this.bangunan.daun[1].rotation.y = -this.pintu * 1.75 - this.getarPintu * 0.8; this.bangunan.celah.uniforms.k.value = Math.max(this.pintu * (this.hasil === "win" ? 0.55 : 0), this.suram * this.pintu); this.bangunan.celah.uniforms.t.value = T; this.bangunan.kala.u.uGlow.value = 0.5 + this.suram * 3.2;
    this.kilat *= Math.exp(-dt * 8); this.hantamN = 0; this.kala.update(T); this.puing.update(dt); this.rantai.update(dt, T, this.badai); this.retak.u.uT.value = T; { const K = this.kabut; K.u.uT.value = T; K.mesh.visible = K.u.uK.value > 0.02; } this.badanArga.x = this.arga.pos.x; this.badanArga.z = this.arga.pos.z;
    const pc = this.scene.getObjectByName("pancing"), pl = pc?.getObjectByName("pelampung"); if (pc && pl) { pc.visible = this.orang.find((o) => o.d.id === "banyu")!.a.visible; pl.position.y = AIR + 0.02 + Math.sin(T * 1.9) * 0.025; if (Math.random() < dt * 0.3) this.air.riak(pl.position.x, pl.position.z, 0.45); }
    const hidup = this.rawat(this.orang, dt);
    this.arga.update(dt, g.camera);
    // jarak ke air dan api menentukan keras suaranya
    g.sound.jarak(Math.max(0, 1 - Math.hypot(p.x + 10.4, p.z + 9) / 16), Math.max(0, 1 - Math.max(0, tepiAir(p.x, p.z)) / 7) * (p.y > 1 ? 0.5 : 1), Math.max(0, 1 - p.distanceTo(this.bangunan.api) / 6));
    // LOD air: tidak ada air di layar = tidak ada pantulan yang digambar
    const R = this.air.reflektor; R.visible = this.lod.tampak(this.air.titik, 1.6); this.lod.angka.pantul = R.visible;
    return this.akhiri(dt, real, D, hidup);
  }
  /** LOD tokoh di tempat ini: yang jauh digambar lebih jarang, yang di luar layar tidak sama sekali. */
  private rawat(orang: Orang[], dt: number) {
    const hidup = [0, 0, 0, 0]; for (const o of orang) { o.badan.x = o.a.pos.x; o.badan.z = o.a.pos.z; o.badan.r = o.a.visible ? 0.2 : -9; if (!o.a.visible) { o.a.group.visible = false; continue; } const ox = o.a.pos.x - this.kam.f.x, oz = o.a.pos.z - this.kam.f.z, jauh = Math.hypot(ox, oz);
      o.a.luput = Math.abs(ox * kini.kanan.x + oz * kini.kanan.z) > this.kam.h * this.g.camera.aspect * 0.5 + 6 || jauh > 26; o.a.jarang = HP ? (jauh < 5.5 || o.sibuk ? 1 : jauh < 11 ? 2 : 3) : jauh < 10 || o.sibuk ? 1 : jauh < 16 ? 2 : 3; hidup[o.a.luput ? 3 : o.a.jarang - 1]++; if (!o.a.luput) o.a.update(dt, this.g.camera); else o.a.group.visible = false; }
    return hidup;
  }
  /** bagian tiap frame yang sama di kampung dan di hutan: jejak, tanda seru, pemain, pet, partikel, awan, balon. */
  private akhiri(dt: number, real: number, D: number, hidup: number[]) {
    const g = this.g, T = g.time; this.lod.angka.tokoh = hidup;
    const J = this.jejak; for (let i = 0; i < J.t.length; i++) { J.t[i] += dt; J.a.setX(i, Math.max(0, 1 - J.t[i] / 6)); } J.a.needsUpdate = true;
    if (this.seru.visible && this.seruDi) { this.seru.rotation.y = kini.az; this.seru.position.x = this.seruDi.pos.x; this.seru.position.z = this.seruDi.pos.z; }
    this.pemain.update(dt, g.camera);
    const bicara = this.pembicara && this.pembicara !== this.pemain ? this.pembicara.pos : undefined; this.pet.update(dt, T, this.pemain, { bicara, kupu: this.satwa.kupuDekat(this.pet.pos, 2.6) }, g.camera); angin.uPet.value.copy(this.pet.pos); this.misi.update(dt); this.fx.update(dt);
    this.awan.update(real, g.renderer, g.camera); this.catatProgres(real);
    if (lod.uWarnaLod.value && (this.lodT += real) > 0.25) { this.lodT = 0; g.store.set({ lod: this.angkaLod() }); }
    this.portal.update(T); this.balonLetak(); return { fokus: D, rentang: 15, bokeh: 4.2 };
  }
  /** HP: perabot kecil tidak ikut digambar di pantulan air (tidak terbaca di sela riak), dan letak benda dihitung sekali per frame, bukan sekali per lintasan. */
  private ringankan(akar: THREE.Object3D) {
    if (!HP) return; const K = new THREE.Vector3(); akar.updateMatrixWorld(true);
    akar.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m instanceof JalaBanyak || m.layers.mask !== 1 || (m as THREE.InstancedMesh).isInstancedMesh || !m.geometry.attributes.position || (m.geometry as THREE.InstancedBufferGeometry).isInstancedBufferGeometry) return; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); m.getWorldScale(K); if (m.geometry.boundingSphere!.radius * Math.max(K.x, K.y, K.z) < 0.75) m.layers.set(1); });
  }
  /** susun shader di muka supaya masuk map tidak tersendat. */
  async panaskan() {
    this.ringankan(this.scene); if (HP) { this.pemain.hemat = this.pet.a.hemat = this.arga.hemat = 2; this.scene.matrixWorldAutoUpdate = false; for (const akar of [this.kampung, this.situs.isi.grup]) this.gabung.tambah(akar); }
    const g = this.g; g.camera.layers.enable(1); this.kamera(0, 0); g.post.tilt.kuat = 0; this.rintang.siapkan(); await g.rakitShader(this.scene, this.scene);
  }
}

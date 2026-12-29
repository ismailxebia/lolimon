/** DESA BAMBU saat dikunjungi: di tengah lereng gunung, di hilir Lembah Banyu Undak. Datang dari gerbang atas, pulang lewat gerbang yang sama. */
import * as THREE from "three";
import { Actor } from "../sprite";
import { Tokoh } from "../tokoh/piksel";
import { laras2 } from "../tokoh/karakter/laras2";
import { wiji } from "../tokoh/karakter/wiji";
import type { Karakter } from "../tokoh/templat";
import { cermin } from "./air";
import type { IsiBambu } from "./bambuBangun";
import { Halangan } from "./denah";
import * as B from "./denahBambu";
import * as L from "./denahLembah";
import type { Orang, Peta } from "./peta";
import type { Warga } from "./warga";

const V = THREE.Vector3, rnd = (a: number, b: number) => a + Math.random() * (b - a), TIRAI = [0.036, 0.055, 0.034] as const;
/** enam titik jatuh cahaya, dari gerbang di atas sampai seberang kali; yang kedua jatuh di depan goa. */
export const SOROT_BAMBU = ([[4.6, -14.2, 1.1], [-21.6, 6.7, 2.0], [8.9, -4.4, 1.0], [-3.2, 0.6, 1.25], [-5.6, 9.0, 1.0], [1.4, 15.6, 1.05]] as const)
  .map(([x, z, r]): [number, number, number] => [B.HX + x, z, r]);
const PENGGILING: Warga = { id: "saka", nama: "Pak Saka", x: 9.6, z: -13.2, hadap: 0.5, gerak: "idleKhas", kata: {
  awal: ["Dengar bunyi kincir itu? Dulu anakku baru mau tidur kalau sudah dengar bunyinya.", "Ini padi titipan Wiji. Nanti kalau sudah jadi beras, separuhnya kubawa ke warung di bawah sana."],
  win: ["Pas sekali. Nasi untuk syukuran baru saja matang. Sini, taruh dulu bawaanmu."],
  lose: ["Berat, ya? Duduk dulu di tepi air. Biar kincirnya yang kerja sebentar."],
} };
/** Jalan pergi pulang antara warung, halaman rumah bawah, dan pangkal titian. */
const PENJUAL: Warga = { id: "ranti", nama: "Ranti", x: -3.4, z: 8.5, hadap: 0.3,
  rute: [[-3.4, 8.5, 5], [-6.2, 9.1, 0], [-11.6, 8.7, 3], [-6.2, 9.1, 0], [-0.6, 9.2, 0], [1.4, 9.5, 4], [-0.6, 9.2, 0]],
  kata: {
    awal: ["Kalau lewat warung, ambil jeruk satu, ya. Yang kulitnya masih hijau juga manis.", "Mau pulang ke sawah? Naik saja terus sampai gerbang bambu di atas. Dari sana jalannya langsung ke lembah.", "Menyeberanglah sebentar lewat titian. Dari sana lereng gunungnya kelihatan semua."],
    win: ["Tadi orang-orang berkumpul di balai, menunggu kabarmu. Jeruk sekeranjang habis duluan!"],
    lose: ["Coba wedang jahenya. Gula arennya masih mengendap di dasar, aduk dulu, ya."],
  } };
const madu = new THREE.Color("#ffdb99"), pucuk = new THREE.Color("#c1d695"), kabut = new THREE.Color("#e4e6c1");
const dalam = new THREE.Color("#267467"), dangkal = new THREE.Color("#a1d3a4");

export class DesaBambu {
  isi!: IsiBambu;
  rintang = new Halangan(B.WILAYAH, (x, z) => B.tertutup(x - B.HX, z));
  orang: Orang[] = [];
  private penduduk: Tokoh[] = [];
  private pernah = false;
  private uap = 0;
  private debu = 0;
  /** goanya baru bernama setelah pertama kali didekati. */
  private temu = false;
  private batu = { name: "batu", height: 1.9, pos: new V(), at: (_: number, y: number) => this.batu.pos.clone().setY(this.batu.pos.y + y) } as unknown as Actor;
  constructor(private p: Peta) {}

  async bangun(jeda: () => Promise<void>, dir: THREE.Vector3) {
    const p = this.p, { bangunBambu } = await import("./bambuBangun");
    await jeda();
    this.isi = await bangunBambu(this.rintang, p.lod, p.g.camera, jeda);
    cermin(this.isi.air.reflektor, p.lod);
    this.isi.grup.visible = false; p.scene.add(this.isi.grup); await jeda();
    // Saka menimbang ikatan padi dalam pelukannya, lalu menoleh ke kincir.
    this.huni(PENGGILING, { ...wiji, idleKhas: [
      { t: 2.6 }, { t: 3.4, angguk: 10, condong: 3, hr: [-1.4, 1.2, 0.4], wr: -5 },
      { t: 4.1, angguk: 14, condong: 4, hr: [-2, 2.1, 0.6], wr: -7, mata: "senang" },
      { t: 5.2, toleh: 16, putar: 5, angguk: -3 }, { t: 6.3, toleh: 14, putar: 4 }, { t: 7.1 },
    ] }, { N: "#4d8576", n: "#385e59", m: "#2b4647", z: "#90b598", w: "#efa253", x: "#c1763f", v: "#904b32" }, dir);
    await jeda();
    this.huni(PENJUAL, laras2, { N: "#c9694c", n: "#a04439", m: "#702e30", z: "#ec9166", h: "#573a33", j: "#90543d" }, dir);
    await jeda(); this.rintang.siapkan(); await jeda();
  }
  private huni(warga: Warga, badan: Karakter, warna: Partial<Karakter["warna"]>, dir: THREE.Vector3) {
    const p = this.p, d: Warga = { ...warga, x: B.HX + warga.x, rute: warga.rute?.map(([x, z, t]) => [x + B.HX, z, t]) };
    const t = new Tokoh(p.g.renderer, { ...badan, nama: d.nama!, warna: { ...badan.warna, ...warna } });
    this.penduduk.push(t);
    const y = B.tinggi(warga.x, d.z);
    const a = new Actor(d.id, { meta: t.meta, color: t.color, aux: t.aux, live: t }, p.scene, dir,
      { near: 0.3, blob: 1.2, height: 1.8 }).place(d.x, y, d.z, d.hadap);
    a.lantai = y; a.hemat = 5; a.group.visible = false;
    this.orang.push({ a, d, ke: 0, diam: 3, sibuk: false, badan: this.rintang.tambahBulat(d.x, d.z, 0.2, true) });
  }
  buang() { for (const t of this.penduduk) t.buang(); }
  tampil(ya: boolean) {
    for (const o of this.orang) {
      const { a, d } = o; o.sibuk = false; a.group.visible = ya;
      if (ya) { a.facing = d.hadap; a.play(d.gerak ?? "idle"); }
    }
  }

  /** ujung selatan jalan di Lembah. */
  diLembah() {
    const p = this.p, a = p.pemain.pos, q = L.HILIR; if (!p.bebas || a.z < q.z || Math.abs(a.x - L.HX - q.x) > 1.5) return;
    void p.hutan.tirai(() => {
      p.pindah("bambu"); p.hutan.taruh(B.HX + B.TIBA.x, B.TIBA.z, 0); p.hutan.sebut("Desa Bambu", "Di lereng gunung, di hilir lembah", this.tujuan("Turuni desa sampai ke titian di tepi kali"));
      if (this.pernah) { p.lepas(); return; }
      // kunjungan pertama: kamera naik dari balai, menyusuri lereng, ke pemain di gerbang
      this.pernah = true; const id = p.adegan; p.kam.f.set(B.HX - 1, 3.4, 3.5); p.kam.h = 20; p.arahan = { f: () => new V(B.HX + 2.4, 7.6, -9), h: 18.5, ikut: true, cepat: 0.85, tajam: true };
      void p.g.wait(2.6).then(() => { if (id === p.adegan) p.lepas(); });
    }, TIRAI, "bambu");
  }
  private tujuan(teks: string) {
    return this.p.g.store.state.cerita.kosong ? "Cari Ki Wana di hutan, di bawah pohon terbesar" : this.p.tujuan(teks);
  }
  private kembali() {
    const p = this.p;
    void p.hutan.tirai(() => {
      const q = L.HILIR.tiba;
      p.pindah("lembah"); p.hutan.taruh(L.HX + q.x, q.z, Math.PI); p.lepas();
      p.hutan.sebut("Lembah Banyu Undak", "Di kaki sawah berundak", this.tujuan("Naiki pematang menuju jembatan gantung"));
    }, TIRAI, "lembah");
  }

  /* ---------- goa keramat ---------- */
  private get diGoa() { const a = this.p.pemain.pos, { s, t } = B.depanGoa(a.x - B.HX, a.z); return s > 0.6 && s < 4.2 && Math.abs(t) < 2.3 && Math.hypot(a.x - B.HX - B.GOA.batu.x, a.z - B.GOA.batu.z) < 2.7; }
  /** batu penutupnya bisa diperiksa. */
  sapa() { const p = this.p, o = p.terdekat(); if (o && o !== "arga") void p.obrol(o); else if (this.diGoa) void this.periksa(); }
  private async periksa() {
    const p = this.p, { g } = p, S = g.store, id = ++p.adegan, titik = new V(B.HX + B.GOA.batu.x, B.GOA.y + 0.9, B.GOA.batu.z); p.berhenti(); p.kunci = true; this.batu.pos.copy(titik).y -= 0.4;
    p.arahan = { f: () => p.pemain.pos.clone().lerp(this.isi.goa.pandang, 0.55).add(new V(0, 0.5, 0)), h: 12.4, ikut: true, cepat: 1.7 }; void p.hadapkan(p.pemain, titik); g.sound.play("batu", 0.35);
    for (const teks of p.misi.goa() ?? ["Taringnya menggigit batu ini, seperti sengaja disuruh menutup. Di ikat kepalanya ada enam teratai. Yang ketujuh dipahat di sini.", "Tidak bergeser sedikit pun. Tapi dari celahnya ada angin keluar. Ruang di baliknya pasti dalam."]) {
      p.pembicara = this.batu; S.set({ balon: { id: Date.now() + Math.random(), nama: "Batu penutup goa", teks }, ajak: null, ajakan: null }); await new Promise<void>((ok) => p.tungguJawab(() => ok())); if (id !== p.adegan) return;
    }
    if (p.misi.ada("surut")) p.misi.catat("goa"); p.lepas();
  }
  /** makin dekat ke mulut goa makin hening: cahaya di dalamnya bernapas, debu terang turun, dan angin tipis keluar dari celah batu. */
  private goa(dt: number) {
    const p = this.p, G = this.isi.goa, a = p.pemain.pos, S = p.g.store, jauh = Math.hypot(a.x - B.HX - B.GOA.x, a.z - B.GOA.z), T = p.g.time;
    // goanya jauh di luar layar: bayangannya tidak perlu dihitung
    { const k = p.lod.tampak([G.pandang], 11); for (const m of G.bayang) m.castShadow = k; }
    if (p.bebas) {
      const n = this.diGoa && !p.terdekat() ? "Periksa batu" : p.misi.ajakan(); if (S.state.ajakan !== n) S.set({ ajakan: n });
      if (!this.temu && jauh < 5.2) { this.temu = true; p.g.sound.play("charge", 0.3); p.hutan.sebut("Goa Teratai", "Tersembunyi di balik rumpun bambu", S.state.tugas ?? ""); }
    } else if (S.state.ajakan) S.set({ ajakan: null });
    G.u.uNyala.value = (0.72 + 0.28 * THREE.MathUtils.smoothstep(9 - jauh, 0, 5)) * (0.9 + 0.1 * Math.sin(T * 0.9));
    if (G.pandang.distanceTo(p.kam.f) > 13) return; this.debu += dt;
    while (this.debu > 0.13) {
      this.debu -= 0.13; const u = Math.random();
      p.fx.emit({ n: 1, pos: new V(G.pandang.x + rnd(-2.4, 3.2), B.GOA.y + rnd(0.4, 5), G.pandang.z + rnd(0, 2.6)), dir: new V(0.3, -0.12, 0.1), cone: 0.8, speed: [0.04, 0.2], life: [3, 6], size: [0.04, 0.02], colors: ["#fff4cf", "#ffdf9a"], gain: 1.8, alpha: 0.75 });
      if (u < 0.3) p.fx.emit({ n: 1, pos: G.celah[Math.floor(Math.random() * 3)], spread: 0.18, dir: new V(0.6, 0.25, 0.8), cone: 0.3, speed: [0.25, 0.6], drag: 0.7, life: [1.6, 2.8], size: [0.16, 0.44], colors: ["#dfeedd"], kind: "puff", add: false, alpha: 0.13 });
      if (u > 0.93) p.fx.emit({ n: 1, pos: G.kuntum[Math.floor(Math.random() * G.kuntum.length)], spread: 0.3, dir: new V(0.5, -0.5, 0.2), cone: 0.4, speed: [0.3, 0.7], swirl: 1.2, life: [3.5, 6], size: [0.13, 0.12], colors: ["#fffaf0", "#ffe6b0"], kind: "leaf", add: false });
    }
  }

  suasana() {
    const p = this.p, { air, nyala, jendela } = this.isi, siang = 1 - p.waktu * 0.72;
    p.suasana();
    p.surya.color.lerp(madu, 0.46 * siang); p.surya.intensity *= 0.94;
    p.langit.groundColor.lerp(pucuk, 0.41 * siang); p.langit.intensity *= 1.17;
    const f = p.scene.fog as THREE.Fog; f.color.lerp(kabut, 0.48 * siang); f.far -= 10;
    p.unggun.intensity = 0; p.sinar.redup(0.64);
    p.gaib.position.copy(this.isi.goa.cahaya); p.gaib.color.set("#ffe2b0"); p.gaib.intensity = 15 * this.isi.goa.u.uNyala.value;
    air.uSurya.value.copy(p.air.uSurya.value);
    air.uDalam.value.copy(p.air.uDalam.value).lerp(dalam, 0.87 * siang);
    air.uDangkal.value.copy(p.air.uDangkal.value).lerp(dangkal, 0.74 * siang);
    nyala.emissiveIntensity = 2.5 + 2.4 * p.waktu + Math.sin(p.g.time * 4.32) * 0.065;
    jendela.emissiveIntensity = 0.46 + p.waktu * 2.1;
  }

  update(dt: number) {
    const p = this.p, a = p.pemain.pos, x = a.x - B.HX, { air, kincir } = this.isi;
    if (p.bebas && a.z < B.PINTU.z && Math.abs(x - B.PINTU.x) < 1.4) this.kembali();
    p.balai.diDesa(); this.goa(dt);
    kincir.rotation.x -= dt * 0.42;
    air.update(dt); air.reflektor.visible = p.lod.tampak(air.titik, 1.6); p.lod.angka.pantul = air.reflektor.visible;
    p.g.sound.jarak(0, Math.max(0, 1 - Math.max(0, B.tepiAir(x, a.z)) / 6.5), 0);
    this.uap += dt;
    if (this.uap > 0.24) {
      this.uap -= 0.24;
      if (p.kam.f.distanceTo(kincir.position) < 13) p.fx.emit({ n: 2, pos: new V(kincir.position.x, kincir.position.y - B.KINCIR.r + 0.34, kincir.position.z + 0.4),
        spread: [0.26, 0.08, 0.14], dir: new V(0, 0.8, 0.7), speed: [0.44, 0.95], life: [0.27, 0.64], size: [0.045, 0.085], colors: ["#e8fff5"], kind: "puff", add: false, alpha: 0.46 });
      if (Math.hypot(x + 2.4, a.z - 6) < 15) p.fx.emit({ n: 1, pos: new V(B.HX - 3.0, 3.7, 5.8),
        dir: new V(0.38, 1, -0.18), speed: [0.54, 0.88], life: [2.1, 3.7], size: [0.3, 0.58], colors: ["#ffefcf"], kind: "puff", add: false, alpha: 0.16 });
    }
  }
}

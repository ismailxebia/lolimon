/** SITUS GUNUNG ARGA saat dimainkan: malam berbulan, lampu kerja, api unggun, kunang-kunang, kotak galian, dan Kartu Sandikala. Alur ceritanya ada di prolog.ts. */
import * as THREE from "three";
import { arahKartu, Kartu3, siapkanRelief } from "../kartuSuci";
import type { Sheet } from "../sprite";
import { Arkeolog } from "../tokoh/alatSitus";
import { angin } from "./angin";
import { Halangan, tinggi } from "./denah";
import * as S from "./denahSitus";
import type { Peta } from "./peta";
import { Portal } from "./portal";
import { bangunSitus, LAMPU, type IsiSitus } from "./situsBangun";

const V = THREE.Vector3, v = (x: number, y: number, z: number) => new V(x, y, z), rnd = (a: number, b: number) => a + Math.random() * (b - a), W = (x: number) => x + S.HX;
export const BULAN_SITUS = v(-0.72, 0.66, 0.12).normalize();
const warna = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), k);
/** permukaan tanah di kotak galian: utuh, sesudah galian pertama, sesudah galian kedua, dan sesudah disapu. */
export const LAPIS = [0.013, -0.045, -0.085, -0.29], Y_TUTUP = -0.3;

export class Situs {
  rintang = new Halangan(S.WILAYAH); isi!: IsiSitus; portal = new Portal(); kartu = new Kartu3(1.5);
  /** 0 = malam, 1 = siang keemasan; naik turun saat waktu berputar mundur. */ hari = 0;
  /** nyala lampu kerja kiri, kanan, serta lentera dan api unggun. */ nyala = [1, 1, 1];
  /** cahaya toska dari kotak galian atau kartunya, dan letaknya. */ pijar = 0; pusat = v(0, 0, 0);
  /** pemain berbaju kerja dengan alat di tangannya; dipasang selama prolog. */ arkeolog?: Arkeolog; private lembar?: Sheet; private asli?: Sheet;
  /** dipanggil tiap frame selama adegannya butuh. */ tiap?: (dt: number) => void;
  private T = { api: 0, kunang: 0, debu: 0, lampu: 0, uap: 0 };
  constructor(private p: Peta) {}
  async bangun(jeda: () => Promise<void>) {
    this.isi = await bangunSitus(this.rintang, this.p.lod, this.p.candi.isi.batu, jeda); const g = this.isi.grup; this.kartu.lapisan(1); this.kartu.isi("beluhima", "#5fd2f2", "#dffaff"); this.portal.mesh.position.set(W(S.PINTU.x), 2.35, S.PINTU.z + 1.5); this.portal.mesh.rotation.y = 0.35;
    g.add(this.kartu.grup, this.portal.mesh); g.visible = false; this.p.scene.add(g); await jeda();
    const t = (this.arkeolog = new Arkeolog(this.p.g.renderer)); this.lembar = { meta: t.meta, color: t.color, aux: t.aux, live: t }; this.pulih();
  }
  /** pemain memakai badan yang membawa alat, atau kembali ke badannya yang biasa. Hanya Damar yang punya. */
  dandani(ya: boolean) {
    const a = this.p.pemain; if (!this.lembar) return;
    if (ya && a.name === "damar" && !this.asli) { this.asli = a["sheet"]; a.swap(a.name, this.lembar); } else if (!ya && this.asli) { if (a["sheet"] === this.lembar) { a.swap(a.name, this.asli); a.play("idle"); } this.asli = undefined; }
  }
  /** semuanya kembali seperti sebelum digali. */
  pulih() {
    if (!this.isi) return; const I = this.isi, u = I.susunan.u; u.uK.value = u.uGetar.value = 0; this.hari = this.pijar = 0; this.nyala = [1, 1, 1]; this.tiap = undefined; this.dandani(false); if (this.arkeolog) { this.arkeolog.pakai = ""; this.arkeolog.muatan = 0; } this.portal.tutup(); this.kartu.grup.visible = false; this.kartu.grup.scale.setScalar(1);
    I.tanah.position.y = LAPIS[0]; I.tanah.visible = I.sumbat.visible = true; I.tutup.position.set(W(S.GALI.x), Y_TUTUP, S.GALI.z); I.tutup.rotation.set(0, 0.12, 0); I.tutup.visible = I.peti.visible = false; I.ruang.visible = false; I.cahaya.mati(); this.pusat.set(W(S.GALI.x), 0.2, S.GALI.z); const A = this.p.atap.u; A.uPutar.value = A.uSeret.value = 0;
    I.cangkir.visible = false; I.sekop.visible = true; I.sekop.position.set(W(S.SEKOP.x), tinggi(W(S.SEKOP.x), S.SEKOP.z) + 0.924, S.SEKOP.z); I.sekop.rotation.set(0.05, 0.9, 0.08);
  }
  siapkan() { siapkanRelief("beluhima", this.p.g.renderer); }

  /* ---------- tiap frame ---------- */
  suasana() {
    const p = this.p, G = p.g, T = G.time, h = this.hari, c = (x: string) => new THREE.Color(x), I = this.isi; p.suasana();
    const goyah = 0.9 + 0.07 * Math.sin(T * 11) + 0.05 * Math.sin(T * 23.7), [l0, l1, l2] = this.nyala;
    p.surya.color.copy(warna("#9dbcff", "#ffdca6", h)); p.surya.intensity = 3.9 + h * 5.6; p.langit.color.copy(warna("#4c70b8", "#9ccaff", h)); p.langit.groundColor.copy(warna("#39405e", "#a89a7a", h)); p.langit.intensity = 1.12 + h * 0.4; p.balik.color.copy(warna("#aebfee", "#d6ecff", h)); p.balik.intensity = 2.3 - h * 1.3; p.balik.position.set(W(9), 9, 15);
    const f = p.scene.fog as THREE.Fog; f.color.copy(warna("#1a2b52", "#dcc3a4", h)); f.near = p.jarakKam + 3; f.far = p.jarakKam + 44;
    const A = p.atap.u; A.uMalam.value = 1 - Math.min(1, h * 1.4); A.uAtas.value.copy(warna("#0b1638", "#5f93d0", h)); A.uBawah.value.copy(warna("#2c4a80", "#f2cfa2", h)); A.uAwan.value.copy(warna("#44639c", "#fff0d6", h)); A.uTeduh.value.copy(warna("#1a2a56", "#c0a3b4", h)); A.uGunung.value.copy(warna("#16264c", "#a07f92", h));
    // dua lampu kerja menyorot muka candi, api unggun menghangatkan perkemahan, dan toska dari kotak galian
    p.lampu.forEach((l, i) => { const q = LAMPU[i]; l.distance = 7.5; l.color.set("#ffb866"); l.position.set(W(q.x + (q.ke[0] - q.x) * 0.46), 1.9, q.z + (q.ke[2] - q.z) * 0.46 + 0.5); l.intensity = 15 * this.nyala[i] * (i ? 0.99 + 0.01 * Math.sin(T * 40) : 1); });
    p.unggun.distance = 9; p.unggun.position.copy(I.api).add(v(0.2, 0.42, 0.2)); p.unggun.intensity = 26 * l2 * goyah;
    p.gaib.position.copy(this.pusat); p.gaib.color.set("#54e2f4"); p.gaib.intensity = this.pijar * (0.93 + 0.07 * Math.sin(T * 7));
    [l0, l1, l2 * goyah].forEach((k, i) => I.kaca[i].color.setRGB(0.12 + 2.6 * k, 0.11 + 1.75 * k, 0.12 + 0.86 * k)); I.sorot.forEach((s, i) => { s.material.uniforms.k.value = this.nyala[i]; s.visible = this.nyala[i] > 0.01; }); I.terpal.emissiveIntensity = 0.42 * l2 * goyah;
    p.sinar.atur(warna("#7fa6f0", "#ffc674", h).multiplyScalar(0.3 + h * 0.3), 0.5, 0); p.awan.u.uKelam.value = 0.3;
    const P = G.post; P.rona = { ...P.rona!, gelap: new THREE.Color().setRGB(0.004, 0.01, 0.026).lerp(c("#050302"), h), terang: new THREE.Color().setRGB(0.012, 0.006, 0.006), bloom: 1.0, kontras: 0.46 }; P.sat = 1.12; P.vig = 0.66 - h * 0.12;
    p.pemain.mat.u.uTint.value.setRGB(1.5 - h * 0.33, 1.44 - h * 0.23, 1.42 - h * 0.15); p.pemain.rim(0.62 + h * 0.3, 0.82, 1 - h * 0.4, 0.42 + Math.min(0.4, this.pijar * 0.015));
  }
  update(dt: number) {
    const p = this.p, { g, fx: F } = p, f = p.kam.f, T = this.T, I = this.isi, st = g.store, l2 = this.nyala[2]; I.susunan.u.uWkt.value = g.time;
    this.tiap?.(dt); if (I.sekop.visible || I.cangkir.visible) { const ada = I.susunan.u.uK.value < 0.02; I.sekop.visible &&= ada; I.cangkir.visible &&= ada; }
    // uap ceret
    T.uap += dt; while (T.uap > 0.3) { T.uap -= 0.3; if (l2 > 0.3) F.emit({ n: 1, pos: I.api.clone().add(v(-0.27, 0.9, 0.06)), dir: v(-0.35, 1, 0.1), cone: 0.2, speed: [0.3, 0.6], drag: 0.6, life: [0.9, 1.8], size: [0.07, 0.34], colors: ["#e8eef8", "#aab6d0"], kind: "puff", add: false, alpha: 0.26 }); }
    T.api += dt; while (T.api > 0.05) { T.api -= 0.05; if (l2 < 0.3) continue; F.emit({ n: 1, pos: I.api, spread: [0.16, 0.04, 0.16], dir: v(0.1, 1, 0), cone: 0.14, speed: [0.9, 1.7], drag: 0.9, life: [0.35, 0.75], size: [0.46, 0.09], colors: ["#fff0a8", "#ffae2e", "#ff5a18", "#7a1a18"], gain: 1.25, kind: "flame" }); if (Math.random() < 0.16) F.emit({ n: 1, pos: I.api.clone().add(v(0, 0.4, 0)), spread: 0.15, dir: v(0.2, 1, 0), cone: 0.3, speed: [0.7, 1.6], drag: 0.3, life: [1, 2.4], size: [0.045, 0.02], colors: ["#ffd070", "#ff6a20"], gain: 2.6 }); if (Math.random() < 0.12) F.emit({ n: 1, pos: I.api.clone().add(v(0, 0.7, 0)), spread: 0.1, dir: v(0.3, 1, 0), cone: 0.15, speed: [0.4, 0.8], drag: 0.1, life: [2, 3.6], size: [0.2, 1.0], colors: ["#7a7f9c", "#4a5274"], kind: "puff", add: false, alpha: 0.2 }); }
    // kunang-kunang di pinggir hutan, laron di depan lampu kerja, dan debu halus di dalam cahayanya
    T.kunang += dt; while (T.kunang > 0.13) { T.kunang -= 0.13; const x = f.x + rnd(-13, 13), z = f.z + rnd(-10, 10); if (this.hari > 0.5 || S.tepiLubang(x - S.HX, z) < 0.4) continue; F.emit({ n: 1, pos: v(x, tinggi(x, z) + rnd(0.3, 1.9), z), cone: 1, speed: [0.1, 0.5], swirl: 1, life: [1.8, 3.8], size: [0.075, 0.03], colors: ["#e8ff8a", "#b8f04a", "#5a8a20"], gain: 3 }); }
    T.lampu += dt; while (T.lampu > 0.14) { T.lampu -= 0.14; const i = Math.random() < 0.5 ? 0 : 1, q = LAMPU[i], k = Math.random(); if (this.nyala[i] < 0.5) continue; F.emit({ n: 1, pos: v(W(q.x + (q.ke[0] - q.x) * k) + rnd(-0.5, 0.5) * k, q.h + (q.ke[1] - q.h) * k + rnd(-0.6, 0.6) * k, q.z + (q.ke[2] - q.z) * k), dir: v(0.1, 0.05, 0), cone: 1, speed: [0.05, 0.3], swirl: k < 0.2 ? 5 : 0.6, life: [0.9, 2.4], size: [0.04, 0.02], colors: ["#fff2cc", "#ffc878"], gain: 1.9, alpha: 0.8 }); }
    // serbuk cahaya: halus, naik dari seluruh mulut galian; sesudah kartunya keluar, berputar pelan mengelilingi kartu itu
    if (this.pijar > 0.5) { const K = this.kartu.grup, kartu = K.visible; T.debu += dt * Math.min(2.6, this.pijar * 0.12); while (T.debu > 0.05) { T.debu -= 0.05; const a = rnd(0, 6.283), r = rnd(0.62, 1.05) * K.scale.x;
      if (kartu) F.emit({ n: 1, pos: K.position.clone().add(v(Math.cos(a) * r, rnd(-0.85, 0.7) * K.scale.x, Math.sin(a) * r * 0.7)), dir: v(-Math.sin(a), 0.5, Math.cos(a) * 0.7), cone: 0.12, speed: [0.25, 0.6], swirl: 0.8, drag: 0.35, life: [0.9, 2.1], size: [0.034, 0.012], colors: ["#d8fff8", "#7affea", "#4fc4dc"], gain: 2.1 });
      else F.emit({ n: 1, pos: v(this.pusat.x + rnd(-0.85, 0.85), Math.max(0.05, this.pusat.y - 0.15), this.pusat.z + rnd(-0.75, 0.75)), dir: v(0, 1, 0), cone: 0.16, speed: [0.25, 0.9], swirl: 0.6, drag: 0.4, life: [0.9, 2.2], size: [0.034, 0.012], colors: ["#d8fff8", "#7affea", "#4fc4dc"], gain: 2.1 }); } }
    I.cahaya.update(g.time, I.tanah.position.y, Y_TUTUP); this.portal.update(g.time); if (this.kartu.grup.visible) this.kartu.update(dt);
    const a = p.pemain.pos; g.sound.jarak(0, 0, Math.max(0, 1 - a.distanceTo(I.api) / 5) * l2); angin.uGoyang.value.w = 0;
  }
  /** arah kartu supaya mukanya menghadap kamera. */
  muka(angguk = 0.5) { const k = this.p.kam; return arahKartu((k.az * Math.PI) / 180, (-k.el * Math.PI * angguk) / 180); }
}

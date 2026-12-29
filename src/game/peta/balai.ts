/** RUANG DALAM BALAI saat dikunjungi: masuk dari serambinya di Desa Bambu, keluar lewat pintu yang sama. */
import * as THREE from "three";
import { angin } from "./angin";
import type { IsiBalai } from "./balaiBangun";
import { Halangan } from "./denah";
import * as D from "./denahBalai";
import * as B from "./denahBambu";
import type { Peta } from "./peta";

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), rnd = (a: number, b: number) => a + Math.random() * (b - a), c = (h: string) => new THREE.Color(h);
const TIRAI = [0.05, 0.03, 0.014] as const, GELAP = new THREE.Color("#0c0708");
/** matahari sore awal, rendah di barat supaya sorot jendelanya sampai ke tikar. */
export const MATAHARI_BALAI = v(-0.8, 0.55, 0.14).normalize();
/** bercak matahari di lantai; enam titik karena lembar cahayanya selalu berisi enam. */
export const SOROT_BALAI = ([[-2.2, -1.5, 1.7], [-2.2, 0.8, 1.7], [-1.4, -1.6, 1.5], [-1.4, 0.7, 1.5], [-3, -1.4, 1.5], [-3, 1, 1.5]] as const).map(([x, z, r]): [number, number, number] => [D.HX + x, z, r]);

export class Balai {
  isi!: IsiBalai;
  rintang = new Halangan(D.WILAYAH, (x, z) => D.tertutup(x - D.HX, z));
  private T = { api: 0, uap: 0, debu: 0 };
  constructor(private p: Peta) {}

  async bangun(jeda: () => Promise<void>) {
    const { bangunBalai } = await import("./balaiBangun"); this.isi = await bangunBalai(this.rintang, jeda);
    this.isi.grup.visible = false; this.p.scene.add(this.isi.grup); this.rintang.siapkan();
  }
  /** di luar ruang tidak ada apa-apa: langitnya padam, tinggal gelap yang hangat. */
  tampil(ya: boolean) { this.p.atap.mesh.visible = !ya; this.p.scene.background = ya ? GELAP : null; }

  /** pemain menaiki tangga balai dan sampai di depan pintunya. */
  diDesa() {
    const p = this.p, a = p.pemain.pos, q = B.PINTU_BALAI; if (!p.bebas || a.z > q.z || a.z < q.z - 1 || Math.abs(a.x - B.HX - q.x) > 0.95) return;
    p.g.sound.play("derit", 0.5);
    void p.hutan.tirai(() => { p.pindah("balai"); p.hutan.taruh(D.HX + D.TIBA.x, D.TIBA.z, Math.PI); p.lepas(); p.hutan.sebut("Balai Desa", "Tempat warga berkumpul", p.g.store.state.tugas ?? ""); }, TIRAI, "bambu");
  }
  private keluar() {
    const p = this.p, q = B.PINTU_BALAI.keluar; p.g.sound.play("derit", 0.5);
    void p.hutan.tirai(() => { p.pindah("bambu"); p.hutan.taruh(B.HX + q.x, q.z, 0); p.lepas(); p.hutan.sebut("Desa Bambu", "Di lereng gunung, di hilir lembah", p.g.store.state.tugas ?? ""); }, TIRAI, "bambu");
  }

  suasana() {
    const p = this.p, I = this.isi, T = p.g.time, w = p.waktu, siang = 1 - w * 0.7, goyah = 0.92 + 0.05 * Math.sin(T * 9.3) + 0.04 * Math.sin(T * 21.7); p.suasana();
    p.surya.color.set("#ffd596"); p.surya.intensity = 15 * siang; p.langit.color.set("#ffeedb"); p.langit.groundColor.set("#94765c"); p.langit.intensity = 1.35;
    p.balik.color.set("#fff0de"); p.balik.intensity = 0.85; p.balik.position.set(D.HX + 5, 7, 9);
    const f = p.scene.fog as THREE.Fog; f.color.copy(GELAP); f.near = p.jarakKam + 30; f.far = p.jarakKam + 90;
    p.lampu.forEach((l, i) => { l.color.set("#ffc07a"); l.distance = i ? 6.5 : 6; if (i) l.position.set(D.HX - 1.6, 1.75, -1.75); else l.position.set(I.pelita.x, 1.25, I.pelita.z + 0.35); l.intensity = (i ? 5 : 4) * goyah * (1 + w); });
    p.unggun.distance = 6; p.unggun.position.copy(I.api).add(v(0, 0.35, 0.35)); p.unggun.intensity = 4.2 * goyah * (1 + w * 0.6); p.gaib.intensity = 0;
    I.nyala.emissiveIntensity = 1.9 + w * 1.6 + 0.08 * Math.sin(T * 4.3); I.bara.color.setRGB(2.6 * goyah, 0.95 * goyah, 0.2);
    // tiang godray map tidak dipakai di sini; sorot jendelanya punya bentuk sendiri
    p.sinar.atur(c("#000000"), 0, 0); p.awan.u.uKelam.value = 0.5;
    const G = p.g.post; G.rona = { ...G.rona!, gelap: new THREE.Color().setRGB(0.012, 0.005, 0.003), terang: new THREE.Color().setRGB(0.02, 0.01, -0.008), bloom: 0.9, kontras: 0.44 }; G.sat = 1.04; G.vig = 0.62; G.tilt.tajam = 0.36; G.tilt.jari = 0.01;
    for (const a of [p.pemain, p.pet.a]) { a.mat.u.uTint.value.setRGB(1.2, 1.1, 0.98); a.rim(1, 0.72, 0.4, 0.3); }
  }

  update(dt: number) {
    const p = this.p, { fx: F } = p, a = p.pemain.pos, I = this.isi, T = this.T; angin.uGoyang.value.w = 0;
    if (p.bebas && a.z > D.PINTU.z && Math.abs(a.x - D.HX - D.PINTU.x) < 1) this.keluar();
    // dinding timur hanya berdiri saat kamera lurus; dari arah isometrik ia akan menutupi seisi ruang
    { const k = Math.max(0, 1 - Math.abs(p.kam.az) / 38), s = k * k * (3 - 2 * k); I.timur.visible = s > 0.02; I.timur.scale.y = Math.max(0.02, s); }
    p.g.sound.jarak(0, 0, Math.max(0, 1 - a.distanceTo(I.api) / 5) * 0.8);
    T.api += dt; while (T.api > 0.06) { T.api -= 0.06;
      F.emit({ n: 1, pos: I.api.clone().add(v(-0.1, -0.06, -0.2)), spread: [0.14, 0.02, 0.06], dir: v(0, 1, 0.12), cone: 0.14, speed: [0.35, 0.75], drag: 0.9, life: [0.25, 0.5], size: [0.2, 0.05], colors: ["#fff0a8", "#ffae2e", "#ff5a18", "#7a1a18"], gain: 1.2, kind: "flame" });
      if (Math.random() < 0.5) F.emit({ n: 1, pos: I.pelita.clone().add(v(0, -0.05, 0)), spread: 0.008, dir: v(0, 1, 0), cone: 0.05, speed: [0.12, 0.24], life: [0.2, 0.36], size: [0.075, 0.02], colors: ["#fff4c0", "#ffc04a", "#ff7a20"], gain: 1.5, kind: "flame" });
      if (Math.random() < 0.05) F.emit({ n: 1, pos: I.api, spread: 0.1, dir: v(0, 1, 0.2), cone: 0.3, speed: [0.4, 0.9], drag: 0.4, life: [0.6, 1.4], size: [0.035, 0.015], colors: ["#ffd070", "#ff6a20"], gain: 2.4 }); }
    T.uap += dt; while (T.uap > 0.3) { T.uap -= 0.3; I.uap.forEach((q, i) => F.emit({ n: 1, pos: q, dir: v(0.12, 1, 0), cone: 0.16, speed: [0.2, 0.4], drag: 0.5, life: [0.9, 1.9], size: i ? [0.04, 0.16] : [0.07, 0.32], colors: ["#fff4e0", "#d8c8b0"], kind: "puff", add: false, alpha: i ? 0.2 : 0.26 })); }
    // debu hanya terlihat di dalam sorot jendela
    T.debu += dt; while (T.debu > 0.09) { T.debu -= 0.09; const s = I.sorot[Math.random() < 0.5 ? 0 : 1], y = rnd(-0.45, 0.45) * s.y, t = rnd(0.1, 0.95) * ((s.a.y + y) / MATAHARI_BALAI.y); F.emit({ n: 1, pos: s.a.clone().add(v(0, y, rnd(-0.45, 0.45) * s.z)).addScaledVector(MATAHARI_BALAI, -t), cone: 1, speed: [0.02, 0.09], swirl: 0.4, life: [2, 4.5], size: [0.024, 0.016], colors: ["#fff4d8", "#ffd890"], gain: 1.6, alpha: 0.75 }); }
  }
}

/** LEMBAH BANYU UNDAK saat dikunjungi: pindah dari hutan, jembatan yang bergoyang, cahaya siang di atas sawah berundak, uap air terjun, dan unggasnya. */
import * as THREE from "three";
import { Halangan, tepiAir } from "./denah";
import * as H from "./denahHutan";
import * as L from "./denahLembah";
import { cermin } from "./air";
import { JembatanGantung } from "./jembatanGantung";
import { bangunLembah, tandaHutan, type IsiLembah } from "./lembahBangun";
import type { Peta } from "./peta";
import { Unggas } from "./unggas";

const V = THREE.Vector3, v = (x: number, y: number, z: number) => new V(x, y, z), rnd = (a: number, b: number) => a + Math.random() * (b - a);
/** enam titik jatuh cahaya: dua di dataran utara, tiga di sepanjang jalan turun, satu di dasar lembah. */
export const SOROT_LEMBAH = ([[-3.6, -14.0, 1.15], [3.4, -12.6, 1.0], [-1.2, 1.4, 1.05], [-8.4, 6.8, 1.15], [-12.6, 9.6, 1.2], [2.2, 16.6, 1.25]] as const).map(([x, z, r]): [number, number, number] => [x + L.HX, z, r]);
const TIRAI = [0.03, 0.05, 0.05] as const;
export class Lembah {
  rintang = new Halangan(L.WILAYAH, (x, z) => L.tertutup(x - L.HX, z)); isi!: IsiLembah; jembatan!: JembatanGantung; unggas!: Unggas; private pernah = false; private T = { uap: 0, kabut: 0, lampu: 0 };
  constructor(private p: Peta) {}
  async bangun(jeda: () => Promise<void>) {
    const p = this.p; this.isi = await bangunLembah(this.rintang, p.lod, p.g.camera, jeda); cermin(this.isi.air.reflektor, p.lod);
    this.jembatan = new JembatanGantung(); this.unggas = new Unggas({ bunyi: (n, q) => p.g.sound.play(n, q), riak: (x, z, k) => this.isi.air.riak(x, z, k) }); this.isi.grup.add(this.jembatan.grup, this.unggas.grup);
    tandaHutan(p.hutan.isi.grup, p.hutan.rintang); p.scene.add(this.isi.grup); this.isi.grup.visible = false; await jeda(); this.rintang.siapkan(); await jeda();
  }

  /* ---------- keluar dan masuk ---------- */
  async masuk() {
    const p = this.p;
    await p.hutan.tirai(() => {
      p.pindah("lembah"); this.unggas.pulih(); p.hutan.taruh(L.HX + L.TIBA.x, L.TIBA.z, 0); p.hutan.sebut("Lembah Banyu Undak", "Di seberang jembatan gantung", p.g.store.state.cerita.kosong ? "Cari Ki Wana di hutan, di bawah pohon terbesar" : p.tujuan("Seberangi jembatan gantung dan turuni lembah"));
      if (this.pernah) { p.lepas(); return; }
      // kunjungan pertama: kamera naik dari sawah ke jembatan, lalu ke pemain
      this.pernah = true; const id = p.adegan; p.kam.f.set(L.HX - 2, 2.6, 5.4); p.kam.h = 19.5; p.arahan = { f: () => v(L.HX + 1.5, 4.4, -5.2), h: 18.5, ikut: true, cepat: 0.85, tajam: true };
      void p.g.wait(2.6).then(() => { if (id === p.adegan) p.lepas(); });
    }, TIRAI);
  }
  private async keHutan() { const p = this.p; await p.hutan.tirai(() => { const q = H.PINTU_SELATAN.tiba; p.pindah("hutan"); p.hutan.taruh(H.HX + q.x, q.z, Math.PI); p.lepas(); p.hutan.sebut("Alas Wingit", "Hutan di barat kampung", p.g.store.state.cerita.kosong ? "Ikuti jalan setapak ke pohon terbesar dan temui Ki Wana" : p.tujuan("Cari monster liar di rumput tinggi")); }, TIRAI); }

  /* ---------- tiap frame ---------- */
  suasana() {
    const p = this.p, c = (h: string) => new THREE.Color(h); p.suasana();
    // siang yang lapang sesudah hutan teduh: langit luas, kabut biru muda di kejauhan
    p.surya.intensity *= 1.03; p.langit.color.lerp(c("#a8dcff"), 0.4); p.langit.groundColor.lerp(c("#a8b070"), 0.5); p.langit.intensity *= 1.05;
    const f = p.scene.fog as THREE.Fog; f.color.lerp(c("#b4dcdc"), 0.6); f.near += 1; const A = this.isi.air; A.uSurya.value.copy(p.air.uSurya.value); A.uDalam.value.copy(p.air.uDalam.value).lerp(c("#1a7f8c"), 0.7); A.uDangkal.value.copy(p.air.uDangkal.value).lerp(c("#8fd0b4"), 0.5);
    const S = this.isi.langit; S.uAtas.value.copy(p.atap.u.uAtas.value).lerp(c("#2f9ad8"), 0.35 * (1 - p.waktu * 0.6)); S.uBawah.value.copy(p.atap.u.uBawah.value).lerp(c("#8fd0e6"), 0.45); p.unggun.intensity = 0; p.gaib.intensity = 0; p.sinar.redup(0.8);
  }
  update(dt: number) {
    const p = this.p, { g, fx: F } = p, T = g.time, a = p.pemain.pos, f = p.kam.f, x = a.x - L.HX, q = this.T, di = L.diJembatan(x, a.z);
    this.jembatan.update(dt, T, di ? L.letakJembatan(a.z) : -1, p.lajuHal); this.unggas.update(dt, T, a);
    // di atas jembatan pandangannya melebar supaya jurang dan air terjunnya ikut terlihat
    p.lapang = Math.max(0, 1 - Math.max(0, Math.abs(a.z - (L.JEMBATAN.z0 + L.JEMBATAN.z1) / 2) - 3.2) / 3.2) * 0.2;
    if (p.bebas && a.z < L.PINTU.z && Math.abs(x - L.PINTU.x) < 1.6) void this.keHutan();
    const X = L.HX + L.TERJUN.x, Z = L.TERJUN.z + 0.7, jauh = Math.hypot(X - f.x, Z - f.z);
    q.uap += dt; while (q.uap > 0.06) { q.uap -= 0.06; if (jauh > 21) continue; F.emit({ n: 1, pos: v(X + rnd(-1.2, 1.2), -0.35, Z + rnd(-0.2, 0.4)), dir: v(0.15, 1, 0.5), cone: 0.45, speed: [0.5, 1.6], drag: 1.1, gravity: 0.2, life: [0.9, 2.2], size: [0.35, 1.5], colors: ["#f6fffb", "#cfe8e6"], kind: "puff", add: false, alpha: 0.34 }); if (Math.random() < 0.5) F.emit({ n: 1, pos: v(X + rnd(-1.1, 1.1), -0.3, Z), dir: v(0, 1, 0.5), cone: 0.5, speed: [1, 2.8], gravity: 7, life: [0.3, 0.6], size: [0.06, 0.03], colors: ["#ffffff", "#cfeef0"], gain: 1.2 }); if (Math.random() < 0.12) this.isi.air.riak(X + rnd(-1.4, 1.4), Z + rnd(0.4, 1.6), 0.5); }
    // kabut tipis hanyut di dasar jurang
    q.kabut += dt; while (q.kabut > 0.3) { q.kabut -= 0.3; const kx = f.x - L.HX + rnd(-11, 11); if (Math.abs(f.z + 6) < 15) F.emit({ n: 1, pos: v(L.HX + kx, rnd(0.2, 1.3), -6.6 + rnd(-1.4, 1.4)), dir: v(1, 0.12, 0), cone: 0.2, speed: [0.25, 0.6], life: [4, 7], size: [0.8, 2.4], colors: ["#eafaf6", "#c8e2e0"], kind: "puff", add: false, alpha: 0.13 }); }
    const A = this.isi.air; A.update(dt); A.reflektor.visible = p.lod.tampak(A.titik, 1.6);
    g.sound.jarak(Math.max(0, 1 - Math.hypot(a.x - X, a.z - Z) / 15), Math.max(0, 1 - Math.max(0, tepiAir(a.x, a.z)) / 7) * (a.y > 2 ? 0.5 : 1), 0);
  }
  /** ujung jalan selatan di hutan. */
  diHutan() { const p = this.p, a = p.pemain.pos; if (p.bebas && a.z > H.PINTU_SELATAN.z && Math.abs(a.x - H.HX - H.PINTU_SELATAN.x) < 1.4) void this.masuk(); }
}

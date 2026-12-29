/** NAGA MEMINTA TIGA AIR: pertemuan pertama dengan Nyi Kenanga di Candi Wening. Ia membaca syaratnya, menunjukkan dasar sendang, lalu menitipkan kendinya. Bisa dilewati. */
import * as THREE from "three";
import { rnd, v } from "../panggung";
import { AIR, tinggi } from "./denah";
import * as C from "./denahCandi";
import { babak, jaga } from "./kiWana";
import { TETES } from "./misiAir";
import { KENDI as T } from "./naskahAir";
import { berjalan } from "./pembuka";
import type { Peta } from "./peta";

const W = (x: number) => x + C.HX, tanah = (x: number, z: number) => v(W(x), tinggi(W(x), z), z), lembut = (k: number) => k * k * (3 - 2 * k);
const SENDANG = v(W(C.KOLAM.x), AIR, 3.3), NAGA = v(W(C.KOLAM.x), 2.4, -1.9), BIRU = ["#ffffff", "#c8ecff", "#3fa9f5"], TERANG = ["#fff6d8", "#ffd98a", "#ffb84a"];

/** dipanggil Candi begitu pemain mendekati Nyi Kenanga untuk pertama kali. */
export function mintaAir(P: Peta) {
  P.berhenti(); P.g.store.set({ bars: true, lewati: true, ajak: null, ajakan: null, tempat: null, tugas: null, papan: false });
  P.candi.orang[0].sibuk = true; const A = babak(P); P.penutup = () => selesai(P, true); return jaga(adegan(P, A));
}
function selesai(P: Peta, lompat: boolean) {
  const { g, pemain: p, candi: Z } = P, S = g.store, o = Z.orang[0]; P.adegan++; P.penutup = undefined; P.selesaiBicara(); P.misi.kendi.visible = false; P.misi.kendi.rotation.set(0, 0, 0); p.speed = 1; p.play("idle"); g.rumble(0);
  if (lompat) { Z.pulih(); Z.tampil(true); }
  else { const n = Z.nyala, s = Z.sorotan, b = Z.baca, id = P.adegan; void g.tween(1.6, (k) => { if (P.penutup) return; Z.nyala = n * (1 - k); Z.sorotan = s * (1 - lembut(k)); Z.baca = b * (1 - k); });
    const sah = () => P.diCandi && o.sibuk && id <= P.adegan; void berjalan(P, o, [W(o.d.x), o.d.z], 1.5, "jelajah", sah).then(() => P.hadapkan(o.a, o.a.pos.clone().add(v(Math.sin(o.d.hadap), 0, Math.cos(o.d.hadap))), 0.4)).then(() => { if (sah()) { o.a.play(o.d.gerak!); o.sibuk = false; } }).catch((e) => { if (sah()) throw e; }); }
  S.set({ bars: false, lewati: false, tempat: null, narasi: null }); P.lepas(); P.misi.catat("kendi");
}
async function adegan(P: Peta, A: ReturnType<typeof babak>) {
  const { g, S, F, p, diam, tunggu, gerak, ucap } = A, Z = P.candi, n = Z.orang[0].a, K = P.misi.kendi, kisah = (t: string | null) => S.set({ narasi: t }), batu = v(W(C.PRASASTI.x), C.TERAS.t, C.PRASASTI.z);
  /* --- 1. membaca syaratnya --- */
  void A.kamera(null, { f: () => p.pos.clone().lerp(n.pos, 0.55).add(v(0.1, 1.5, -0.2)), h: 8.2, el: 16, az: 12 }, 2.0);
  { const q = tanah(0.72, -6.35); await A.jalan([...P.rintang.jalur(p.pos.x, p.pos.z, q.x, q.z), [q.x, q.z]], 1.7); } void P.hadapkan(p, n.pos, 0.35);
  await ucap(n, T.buka); await tunggu(P.hadapkan(n, p.pos, 0.5)); await ucap(p, T.tanya); for (const t of T.ada) await ucap(n, t); await tunggu(P.hadapkan(n, batu, 0.4)); void P.hadapkan(p, batu, 0.4);
  n.play(n.punya("idleKhas") ? "idleKhas" : "idle"); void A.kamera(null, { f: batu.clone().add(v(0.05, 1.4, 0.6)), h: 7.4, el: 14, az: 6 }, 2.2); g.sound.play("charge", 1.4); void gerak(2, (k) => (Z.baca = k), lembut); void gerak(2.6, (k) => (Z.sorotan = 0.55 * k), lembut);
  kisah(T.baris); for (let i = 0; i < 9; i++) { if (i % 3 === 0) g.sound.play("aksara", i / 3); F.gather(batu.clone().add(v(0, 1.55, 0.45)), 5, 1.6, TERANG, 0.08); await diam(0.36); }
  /* --- 2. naga dan sendangnya: ada yang berkedip di dasar --- */
  kisah(null); void P.hadapkan(p, SENDANG, 0.5); void P.hadapkan(n, SENDANG, 0.6); void A.kamera(null, { f: NAGA.clone().add(v(0, -0.2, 0.6)), h: 8.4, el: 17, az: 40 }, 2.4); await diam(1.5); g.sound.play("gumam", 1); await diam(0.9);
  void A.kamera(null, { f: SENDANG.clone().add(v(0, 0.6, -0.3)), h: 7.8, el: 26, az: 42 }, 2.2); await diam(1.2); g.sound.play("detak"); void gerak(1.7, (k) => (Z.nyala = 0.75 * Math.sin(k * Math.PI)), lembut);
  for (let i = 0; i < 4; i++) { Z.isi.air.riak(SENDANG.x + rnd(-0.4, 0.4), SENDANG.z + rnd(-0.4, 0.4), 0.6); F.emit({ n: 3, pos: SENDANG.clone().setY(AIR + 0.05), spread: 0.3, dir: v(0, 1, 0), cone: 0.4, speed: [0.3, 0.8], life: [0.7, 1.4], size: [0.08, 0.03], colors: BIRU, gain: 2 }); await diam(0.42); }
  void A.kamera(null, { f: () => p.pos.clone().lerp(n.pos, 0.5).add(v(0.1, 1.35, 0)), h: 8, el: 16, az: 14 }, 1.6); void P.hadapkan(p, n.pos, 0.4); await tunggu(P.hadapkan(n, p.pos, 0.4)); await ucap(p, T.bantah); await ucap(n, T.jawab[0]);
  /* --- 3. kendinya berpindah tangan --- */
  const a = n.at(0.3, 0.98), b = p.at(0.3, 1.02); K.position.copy(a); K.scale.setScalar(0.001); K.visible = true; g.sound.play("cap"); await tunggu(gerak(0.4, (k) => K.scale.setScalar(Math.max(0.001, k)))); void A.kamera(null, { f: a.clone().lerp(b, 0.5).add(v(0, 0.35, 0)), h: 6.9, el: 15, az: 14 }, 1.4); await ucap(n, T.jawab[1]);
  g.sound.play("whoosh", 0.4); await tunggu(gerak(0.95, (k) => { K.position.lerpVectors(a, b, k); K.position.y += Math.sin(k * Math.PI) * 0.42; K.rotation.y = k * 6.283; }, lembut)); g.sound.play("buff"); F.sparks(b, 14, 2.2, TETES);
  S.set({ tempat: { nama: "Kendi Nyi Kenanga", sub: "Isi dengan tiga air dari satu gunung" } }); await diam(2.4); S.set({ tempat: null }); for (const t of T.pesan) await ucap(n, t);
  await tunggu(gerak(0.35, (k) => K.scale.setScalar(Math.max(0.001, 1 - k)))); K.visible = false; await ucap(p, T.pamit); selesai(P, false);
}

/**
 * PEMBUKA MAP: gerbang tua terbangun, cahayanya melesat ke perkemahan, portal terbuka, lalu pemain terlempar keluar dan jatuh, sendirian.
 * Tuan rumah (Damar, atau Gani kalau pemainnya Damar) berlari menolong dan menjelaskan jalan pulang: kalahkan Ki Arga dengan monster, kumpulkan tujuh Batu Sapta,
 * dan mulai dari Ki Wana di hutan. Bisa dilewati kapan saja.
 */
import * as THREE from "three";
import { ease, v } from "../panggung";
import type { Actor } from "../sprite";
import { GAPURA, L2, layar, tinggi, type P2 } from "./denah";
import type { Peta } from "./peta";
import { PEMBUKA } from "./warga";

/** tempat pemain akhirnya berhenti, dan titik-titik jatuhnya: [kanan, mendekat] dari situ menurut layar. */
export const AKHIR: P2 = [-7.75, 8.55];
const JATUH: P2 = [2.3, 0.55], PANTUL: P2 = [1.0, 0.3], TOSKA = ["#ffffff", "#7affea", "#2ff0cf"];
const dari = (q: P2): P2 => { const [x, z] = layar(q[0], q[1]); return [AKHIR[0] + x, AKHIR[1] + z]; };
const tanah = ([x, z]: P2) => v(x, tinggi(x, z), z);
const LANGIT = (() => { const [x, z] = dari([7.6, -3.2]); return v(x, 4.1, z); })();
const BATAL = Symbol("adegan dihentikan");
/** main klip kalau ada; trainer lembar gambar memakai cadangannya. */
const main = (a: Actor, n: string, ganti: string, opts?: { restart?: boolean }) => a.play(a.punya(n) ? n : ganti, opts);

const tuanRumah = (P: Peta) => { const id = P.pemain.name === "damar" ? "gani" : "damar", o = P.orang.find((q) => q.d.id === id)!, sisi = id === "damar" ? -1 : 1; return { id, o, sisi }; };
const SAPTA = ["#ff7a4a", "#f6c24e", "#9ae06a", "#6fc4b0", "#62b8ff", "#b48cff", "#ff9ac4"];

/** keadaan akhir adegan: dipakai saat selesai wajar dan saat dilewati. */
export function akhiri(P: Peta, lompat: boolean) {
  const { g, pemain: p, portal } = P, S = g.store, { o } = tuanRumah(P), t = tanah(AKHIR);
  portal.tutup(); P.sinarPortal = 0; P.suram = P.pintu = P.badai = 0; P.melayang = false; g.rumble(0); g.post.blur = g.post.ca = g.post.lines = 0;
  p.visible = true; p.guling = 0; p.scale = p.speed = 1; p.pos.copy(t); p.lantai = t.y;
  if (lompat) {
    g.flash("#0a0805", 1, 0.7); g.sound.play("select"); p.play("idle"); p.facing = 0.4;
    o.a.pos.set(o.d.x, tinggi(o.d.x, o.d.z), o.d.z); o.a.facing = o.d.hadap; o.a.play("idle"); o.a.speed = 1; o.sibuk = false; P.lompatKamera();
  }
  S.set({ bars: false, narasi: null, lewati: false, tempat: { nama: "Kampung Lereng Arga", sub: "Kaki gerbang candi, siang yang cerah" }, tugas: "Cari Ki Wana di hutan, lewat gapura di barat" });
  void g.wait(3.6).then(() => S.set({ tempat: null })); P.lepas();
}

export async function pembuka(P: Peta) {
  const n = P.adegan, sah = () => n === P.adegan;
  try { await adegan(P, sah); if (sah()) { const { o } = tuanRumah(P); akhiri(P, false); await pulang(P, o, sah); } } catch (e) { if (e !== BATAL) throw e; }
}
type Orang = Peta["orang"][number];
/** berlari atau berjalan menyusuri jalur yang bebas halangan. */
async function berjalan(P: Peta, o: Orang, ke: P2, laju: number, klip: string, sah: () => boolean) {
  const a = o.a, titik: P2[] = [[a.pos.x, a.pos.z], ...P.rintang.jalur(a.pos.x, a.pos.z, ke[0], ke[1]), ke], nama = a.punya(klip) ? klip : "walk"; a.play(nama); a.speed = P.tempo(nama, laju);
  for (let i = 1; i < titik.length; i++) {
    const [x0, z0] = titik[i - 1], [x1, z1] = titik[i], L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.03) continue; const w = Math.atan2(x1 - x0, z1 - z0);
    await P.g.tween(L / laju, (k) => { if (!sah()) return; a.pos.x = x0 + (x1 - x0) * k; a.pos.z = z0 + (z1 - z0) * k; a.facing += Math.atan2(Math.sin(w - a.facing), Math.cos(w - a.facing)) * 0.18; }); if (!sah()) throw BATAL;
  }
  a.play("idle"); a.speed = 1;
}
/** tuan rumah kembali ke tempatnya begitu pemain sudah pergi. */
async function pulang(P: Peta, o: Orang, sah: () => boolean) {
  await P.g.wait(2.4); if (!sah()) return;
  await berjalan(P, o, [o.d.x, o.d.z], 1.5, "jelajah", sah); await P.hadapkan(o.a, o.a.pos.clone().add(v(Math.sin(o.d.hadap), 0, Math.cos(o.d.hadap))), 0.4); if (sah()) o.sibuk = false;
}

async function adegan(P: Peta, sah: () => boolean) {
  const { g, fx: F, pemain: p, portal } = P, S = g.store, { id: idTuan, o: tuan, sisi } = tuanRumah(P);
  const tunggu = async <T,>(x: Promise<T>) => { const r = await x; if (!sah()) throw BATAL; return r; }, diam = (s: number) => tunggu(g.wait(s));
  const gerak = (dur: number, fn: (k: number) => void, e = ease.lin) => g.tween(dur, (k) => { if (sah()) fn(k); }, e);
  const kisah = (t: string | null) => S.set({ narasi: t });
  const gerbang = v(7.6, L2 + 2.0, -12);

  /* --- 1. gerbang terbangun --- */
  p.visible = false; P.melayang = true; p.pos.copy(tanah(AKHIR)); P.suram = 0.55; tuan.sibuk = true;
  const f0 = gerbang.clone().add(v(-0.4, -0.3, 1.2)); P.kam.f.copy(f0).add(v(-0.6, 0.5, 0.8)); P.kam.h = 15.5; P.kam.el = 21; P.kam.az = 33; P.arahan = { f: () => f0, h: 11.6, el: 21, az: -12, cepat: 0.55 };
  S.set({ bars: true, lewati: true }); await diam(0.7); kisah(PEMBUKA.narasi[0]); await diam(3.0);
  kisah(PEMBUKA.narasi[1]); g.sound.play("derit", 1.2); g.sound.play("rumble", 1.6); g.rumble(0.55); P.badai = 0.55; void gerak(1.5, (k) => { P.suram = 0.55 + 0.45 * k; P.pintu = 0.2 * k; }, ease.io);
  for (let i = 0; i < 11; i++) { F.gather(gerbang, 5, 3.6, TOSKA, 0.1); if (i === 5) { g.sound.play("charge", 1.1); F.pillar(v(7.6, L2, -12), "#2ff0cf", 1.6, 7, 1.2, 1.3); } await diam(0.19); }

  /* --- 2. cahayanya melesat ke perkemahan --- */
  const bola = gerbang.clone(), jarak = { k: 0 }; g.sound.play("dash"); g.shake(0.45); g.shockwave(gerbang, 0.04, 0.7); g.rumble(0.12); g.punch(0.05, 0.006, 0.4);
  F.glow(() => bola, "#5affe0", 3.4, 1.75, 1.7, 0.1); F.light(() => bola, "#5affe0", 16, 1.7, { dist: 9 });
  P.arahan = { f: () => bola.clone().lerp(LANGIT, 0.25).add(v(0, -0.9 * jarak.k, 0)), h: 14, el: 23, cepat: 3.2 };
  await tunggu(gerak(1.6, (k) => {
    jarak.k = k; bola.lerpVectors(gerbang, LANGIT, k); bola.y += Math.sin(k * Math.PI) * 2.4; P.suram = 1 - 0.55 * k; P.pintu = 0.2 * (1 - k);
    F.emit({ n: 3, pos: bola, spread: 0.16, cone: 1, speed: [0.2, 1.1], drag: 1.5, life: [0.5, 1.2], size: [0.16, 0.03], colors: TOSKA, gain: 2.6 });
  }, ease.io));

  /* --- 3. portal terbuka --- */
  kisah(null); portal.mesh.position.copy(LANGIT); portal.mesh.rotation.y = 0.34; P.sinarPortal = 0.35; g.sound.play("portal"); g.flash("#d8fff4", 0.22, 0.18); F.sparks(LANGIT, 26, 6, TOSKA);
  P.arahan = { f: () => LANGIT.clone().lerp(tanah(dari(JATUH)), 0.42).add(v(0, 0.2, 0)), h: 13, el: 23, cepat: 2.6 }; void gerak(0.3, (k) => (portal.buka = k), ease.out5); P.satwa.kaget(LANGIT, 40);
  if (tuan.a.visible) { void P.kaget(tuan.a); void P.hadapkan(tuan.a, LANGIT, 0.25); if (tuan.a.punya("brace")) tuan.a.play("brace"); } await diam(0.5);
  P.badai = 1; g.sound.play("rumble", 1.5); g.rumble(0.5); g.shockwave(LANGIT, 0.055, 0.9); P.guncangDaun(36); void gerak(0.6, (k) => { portal.lebar = k; P.sinarPortal = 0.35 + 0.65 * Math.min(1, k); }, ease.back); await diam(0.45);
  kisah(PEMBUKA.narasi[2]); for (let i = 0; i < 8; i++) { F.gather(LANGIT, 5, 3.4, TOSKA, 0.09); if (i === 3) g.sound.play("charge", 0.8); await diam(0.15); }

  /* --- 4. terlempar --- */
  const awal = LANGIT.clone().setY(LANGIT.y - p.height * 0.5), j1 = tanah(dari(JATUH)), j2 = tanah(dari(PANTUL)), akhir = tanah(AKHIR), putar = -Math.PI * 2.5;
  void gerak(0.7, (k) => (portal.kilat = 1 - k)); g.sound.play("boom"); g.sound.play("fall"); g.rumble(0); g.shake(0.75); g.flash("#eafffa", 0.4, 0.2); g.punch(0.06, 0.01, 0.4); g.slow(0.4, 0.42); F.ring(LANGIT.clone().setY(LANGIT.y - 0.1), "#7affea", 3.4, 0.6, 1.6); F.sparks(LANGIT, 40, 9, TOSKA, v(-0.5, 0.1, 0.8), 0.5);
  p.visible = true; p.facing = 2.2; p.pos.copy(awal); p.lantai = j1.y; main(p, "lempar", "lose", { restart: true }); P.arahan = { f: () => p.pos.clone().lerp(LANGIT, 0.3).add(v(0, 0.7, 0)), h: 12.6, el: 23, cepat: 5 };
  await tunggu(gerak(0.92, (k) => { p.pos.lerpVectors(awal, j1, k); p.pos.y += Math.sin(k * Math.PI) * 1.05; p.scale = Math.min(1, 0.35 + k * 5); p.guling = putar * k; p.lantai = Math.max(-0.4, tinggi(p.pos.x, p.pos.z)); F.emit({ n: 2, pos: p.at(0, p.height * 0.5), spread: 0.3, cone: 1, speed: [0.1, 0.6], life: [0.35, 0.8], size: [0.12, 0.03], colors: TOSKA, gain: 2.4 }); }));
  const hantam = (c: THREE.Vector3, k: number) => { g.sound.play("land"); if (k > 0.6) { g.sound.play("heavy"); g.hitstop(0.075); } g.shake(0.95 * k); F.dustRing(c, 1.5 * k, Math.round(30 * k), ["#e0cc9c", "#b89c6c", "#7c6a48"]); F.debris(c, Math.round(12 * k), 3.6 * k, [0.04, 0.12], 1, c.y); F.emit({ n: Math.round(34 * k), pos: c.clone().setY(c.y + 0.1), spread: 0.4, dir: v(0, 1, 0), cone: 0.5, speed: [1.5, 5 * k], drag: 1.3, gravity: 5, life: [0.7, 1.6], size: [0.14, 0.12], colors: ["#abce6a", "#53934b", "#ffd3e0"], kind: "leaf", add: false, floor: c.y + 0.02 }); };
  kisah(null); hantam(j1, 1); p.guling = putar; main(p, "terkapar", "lose"); p.squash = 0.2; P.arahan = { f: () => p.pos.clone().add(v(0, 1.1, 0)), h: 11.4, el: 23, cepat: 3 };
  await tunggu(gerak(0.4, (k) => { p.pos.lerpVectors(j1, j2, k); p.pos.y += Math.sin(k * Math.PI) * 0.62; p.squash = 0.2 * (1 - k); p.guling = putar + 0.42 * Math.sin(k * Math.PI); }));
  hantam(j2, 0.5); let debu = 0;
  await tunggu(gerak(0.62, (k) => { p.pos.lerpVectors(j2, akhir, k); p.pos.y = p.lantai = tinggi(p.pos.x, p.pos.z); if (k < 0.8 && k - debu > 0.07) { debu = k; F.dust(p.pos.clone(), 3, 0.7, ["#e0cc9c", "#b89c6c", "#8a7450"]); } }, ease.out));

  /* --- 5. portal runtuh, siang kembali --- */
  g.sound.play("whoosh"); void gerak(0.42, (k) => { portal.lebar = 1 - k; portal.buka = 1 - 0.45 * k; P.sinarPortal = 1 - k; }, ease.in2).then(() => { if (!sah()) return; portal.tutup(); g.sound.play("tap", 1.6); F.sparks(LANGIT, 30, 7, TOSKA); F.glow(LANGIT.clone(), "#7affea", 3, 0.5, 1.6); });
  const s0 = P.suram; void gerak(1.7, (k) => { P.suram = s0 * (1 - k); P.badai = 1 - k; }, ease.out); if (tuan.a.visible) void P.kaget(tuan.a); await diam(0.9);
  const lari = berjalan(P, tuan, dari([sisi * 1.35, 0.1]), 3.7, "lari", sah).then(() => P.hadapkan(tuan.a, p.pos), (e) => { if (e !== BATAL) throw e; });
  // duduk, bintang berputar di atas kepala
  main(p, "duduk", "lose"); await tunggu(gerak(0.5, (k) => (p.guling = -Math.PI * 0.5 * (1 - k)), ease.io)); p.guling = 0; void P.hadapkan(p, p.pos.clone().add(v(0.9, 0, 1)), 0.6);
  for (let i = 0; i < 26; i++) { const a = i * 0.62, [x, z] = layar(Math.cos(a) * 0.34, Math.sin(a) * 0.34); F.emit({ n: 1, pos: v(p.pos.x + x, p.pos.y + p.height * (p.punya("duduk") ? 0.82 : 1.05), p.pos.z + z), cone: 1, speed: [0, 0.05], life: [0.3, 0.45], size: [0.1, 0.05], colors: ["#fff6c8", "#ffd34a"], gain: 1.6 }); if (i === 4) g.sound.play("miss"); await diam(0.055); }
  main(p, "bangun", "idle", { restart: true }); await diam(p.punya("bangun") ? 1.7 : 0.3); p.play("idle");

  /* --- 6. cerita --- */
  P.arahan = { f: () => p.pos.clone().lerp(tuan.a.pos, 0.35).add(v(0, 1.25, 0)), h: 10.8, el: 23, cepat: 2.2 };
  const ucap = async (a: Actor, t: string) => { a.play("talk"); const j = P.bicara(a, t); void g.wait(Math.min(2.6, t.length * 0.03 + 0.2)).then(() => { if (sah() && a.playing === "talk") a.play("idle"); }); await tunggu(j); a.play("idle"); };
  await ucap(p, PEMBUKA.aduh[p.name] ?? PEMBUKA.aduh.damar); await tunggu(lari); void P.hadapkan(p, tuan.a.pos);
  const T = PEMBUKA.tuan[idTuan]; await ucap(tuan.a, T[0]); await ucap(p, PEMBUKA.panggil); await ucap(tuan.a, T[1]); await ucap(tuan.a, T[2]);
  // kamera menengok jalan pulangnya
  const semula = P.arahan, lirik = async (f: THREE.Vector3, h: number, az: number, isi: () => Promise<void>) => { P.pembicara = undefined; P.arahan = { f: () => f, h, el: 22, az, cepat: 1.9 }; void P.hadapkan(p, f, 0.5); void P.hadapkan(tuan.a, f, 0.5); await isi(); kisah(null); P.arahan = { ...semula!, cepat: 2.6 }; await diam(1.0); void P.hadapkan(p, tuan.a.pos); void P.hadapkan(tuan.a, p.pos); };
  await lirik(f0, 13, -8, async () => { await diam(0.9); kisah("Gerbang Candi Arga"); await diam(1.9); });
  await ucap(tuan.a, T[3]); await ucap(p, PEMBUKA.punya); await ucap(tuan.a, T[4]); await ucap(tuan.a, T[5]);
  await lirik(f0.clone().add(v(0, 0.7, 0)), 14, -8, sapta); await ucap(tuan.a, T[6]);
  await lirik(v(GAPURA.x, 1.5, GAPURA.z), 11.5, 0, async () => { await diam(0.8); kisah("Gapura Alas Wingit"); P.guncangDaun(10); await diam(1.7); }); await ucap(tuan.a, T[7]);

  /** bayangan masa lalu di atas gerbang: tujuh batu menyala satu per satu, lalu melesat ke tujuh arah. */
  async function sapta() {
    const geo = new THREE.DodecahedronGeometry(0.27, 0), grup = new THREE.Group(), pusat = v(7.6, L2 + 2.7, -10.9);
    const isi = SAPTA.map((c, i) => { const a = ((i - 3) / 3) * 1.32, m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.75, flatShading: true, roughness: 0.5 })), q = pusat.clone().add(v(Math.sin(a) * 2.7, Math.cos(a) * 2.1 - 0.5, 0)); m.position.copy(q); m.scale.setScalar(0); m.layers.set(1); grup.add(m); return { m, q, c, a, k: 0, lepas: 0 }; });
    P.scene.add(grup); let hidup = true;
    void g.tween(30, () => { if (!hidup || !sah()) return; const t = g.time; for (const [i, b] of isi.entries()) { b.m.scale.setScalar(Math.max(1e-3, b.k)); b.m.rotation.set(t * 0.9 + i, t * 1.3 + i * 2, 0); if (!b.lepas) b.m.position.copy(b.q).setY(b.q.y + Math.sin(t * 2 + i) * 0.08); } });
    try {
      await diam(0.8); kisah(PEMBUKA.sapta);
      for (const [i, b] of isi.entries()) { void gerak(0.4, (k) => (b.k = k), ease.back); g.sound.play("aksara", i % 4); F.glow(b.q.clone(), b.c, 0.95, 0.7, 1.1); F.sparks(b.q, 7, 2, ["#ffffff", b.c]); await diam(0.17); }
      await diam(0.95); F.gather(pusat, 22, 2.6, SAPTA, 0.09); await diam(0.35); g.sound.play("dash"); g.sound.play("whoosh"); g.shake(0.25); g.shockwave(pusat, 0.03, 0.7);
      for (const b of isi) { b.lepas = 1; const q0 = b.m.position.clone(), ke = pusat.clone().add(v(Math.sin(b.a) * 17, 5 + Math.cos(b.a) * 7, Math.cos(b.a * 2.3) * 6)); void gerak(1.15 + Math.abs(b.a) * 0.12, (k) => { b.m.position.lerpVectors(q0, ke, k); b.m.position.y += Math.sin(k * Math.PI) * 1.3; b.k = 1 - k * 0.45; F.emit({ n: 2, pos: b.m.position, spread: 0.06, cone: 1, speed: [0.05, 0.4], drag: 1.5, life: [0.35, 0.8], size: [0.12, 0.03], colors: ["#ffffff", b.c], gain: 2 }); }, ease.in2); }
      await diam(1.7);
    } finally { hidup = false; P.scene.remove(grup); geo.dispose(); for (const b of isi) b.m.material.dispose(); }
  }
}

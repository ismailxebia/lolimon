/** ADEGAN MENANGKAP. Satu gagasan: kartunya terbuka jadi gerbang, tangan-tangan bayangan merayap keluar, menyeret monster ke dalam, lalu pintunya menutup dan gerbangnya menyusut jadi kartu yang melayang.
 *  Babaknya: bangkit, lempar, bentur, MERAYAP (jari di bibir gerbang), sergap, satu rontaan besar, TANGAN RAKSASA, seret, tersedot sambil memudar, pintu menutup, susut, melayang sementara mantra di segelnya terbakar dan berganti, lalu monsternya membatu di ambang pintu.
 *  Kalau gagal, jalannya berbalik: kartunya retak, terbanting jadi gerbang lagi, dan monsternya mendobrak keluar membawa tangan-tangan yang masih mencengkeramnya. Pecahannya jatuh ke tanah, tergeletak beberapa detik, lalu hangus.
 *  Lemparan dan hantamannya disukai apa adanya: jangan diubah. Kilat hitam-putih hanya boleh di hantaman itu, tidak di babak mana pun sesudahnya. */
import * as THREE from "three";
import { debu, Goresan, kilau, riak, serbuk } from "./cahaya";
import type { Game } from "./game";
import { gambarDulu } from "./hangat";
import { arahKartu, LENTUK, siapkanRelief } from "./kartuSuci";
import { ease, rnd, shot, v } from "./panggung";
import { AlatSegel, Segel } from "./segel";
import { type Lengan, type Letak, SIKAP } from "./tanganBayangan";

const EMAS = "#f0c257", KREM = "#ffedc4", TOSKA = "#6fc4b0", HELAI = ["#cfe070", "#9cc852", "#66a448", "#e0b050"], BUNGA = ["#ffd4e2", "#ee94b8", "#f6e07a", "#cfe070"];
let bekas: AlatSegel | undefined;
/** benda adegan harus hilang kalau duelnya ditinggalkan di tengah jalan. */
export function bersihkanSegel(g?: Game) { bekas?.buang(); bekas = undefined; if (g) pulihkan(g); }
function pulihkan(g: Game) { g.post.lines = g.post.blur = 0; g.post.center.set(0.5, 0.5); pudar(g.rhino, 1); g.raka.rim(0, 0, 0, 0); g.raka.visible = g.lion.visible = true; if (g.gelanggang) g.gelanggang.malam = g.gelanggang.badai = 0; }
/** monster memudar menyatu dengan cahaya portal: 1 = utuh, 0 = lenyap. */
function pudar(d: Game["rhino"], a: number) { const t = a < 0.999; if (d.mat.transparent !== t) { d.mat.transparent = t; d.mat.needsUpdate = true; } d.mat.opacity = a; }
/** semua benda dan efek adegan ini digambar sekali di balik layar muat, supaya lemparan pertama tidak tersendat. */
export function panaskanTangkap(g: Game) {
  const G = g.gelanggang; if (!G) return; const p = v(0, 1.2, 0), diam = (): Letak => ({ p: p.clone(), jari: v(0, 0, 1), telapak: v(0, -1, 0) }); G.nyala(true);
  gambarDulu(g.renderer, g.scene, g.camera, g.post.composer.inputBuffer, () => {
    const A = new AlatSegel(g, "#6fc4b0"); for (const s of [1, -1] as const) A.tangan.tambah(1, s).taruh(diam); A.kartu.retak(0.5); A.tambahSegel(new Segel(1, KREM, EMAS)); kilau(g, p, 1, EMAS, KREM, 0.02); riak(g, p, 1, KREM, 0.02); serbuk(g, p, 6, [KREM], 0.1); debu(g, p, 1); daun(g, p, 1, 0.1); g.fx.update(1 / 60); return () => A.buang();
  });
  if (g.liar) siapkanRelief(g.liar.id, g.renderer); { const d = g.rhino, ada = d.visible; d.visible = true; pudar(d, 0.5); gambarDulu(g.renderer, g.scene, g.camera, g.post.composer.inputBuffer, () => () => {}); pudar(d, 1); d.visible = ada; } G.nyala(false);
}

const daun = (g: Game, p: THREE.Vector3, n: number, kuat: number, warna = HELAI) => g.fx.emit({ n, pos: p, spread: [1.2, 0.3, 1.2], dir: v(0, 1, 0), cone: 0.9, speed: [1.5, 3.4 * kuat], drag: 1.3, gravity: 2.6, swirl: 3, life: [0.9, 2.2], size: [0.1, 0.07], colors: warna, kind: "leaf", add: false, floor: 0.04 });
const kotak = (g: Game, p: THREE.Vector3, n: number, warna: string[], cepat = 4, naik = 0, besar = 0.13) => g.fx.emit({ n, pos: p, spread: 0.15, cone: 1, speed: [cepat * 0.25, cepat], drag: 2.2, gravity: -naik, life: [0.4, 1.2], size: [besar, 0.04], colors: warna, gain: 2, kind: "square" });
/** jalur mulus lewat beberapa titik [waktu, nilai]: tidak pernah melompat dan tidak pernah kebablasan di luar titik-titiknya, jadi lajunya selalu bersambung. */
function alur(T: [number, number][]) {
  const n = T.length, m = T.slice(1).map((q, i) => (q[1] - T[i][1]) / (q[0] - T[i][0])), s = T.map((_, i) => { if (i === 0 || i === n - 1) return 0; const a = m[i - 1], b = m[i]; return a * b <= 0 ? 0 : (2 * a * b) / (a + b); });
  return (x: number) => { let i = 0; while (i < n - 2 && x > T[i + 1][0]) i++; const d = T[i + 1][0] - T[i][0], k = Math.max(0, Math.min(1, (x - T[i][0]) / d)), k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * T[i][1] + (k3 - 2 * k2 + k) * d * s[i] + (3 * k2 - 2 * k3) * T[i + 1][1] + (k3 - k2) * d * s[i + 1]; };
}
/** sergapan: menarik diri dulu, melesat, lalu mendarat empuk. `RAYAP` = terulur pelan. */
const SERGAP = alur([[0, 0], [0.34, -0.13], [0.76, 1], [0.88, 1.025], [1, 1]]), RAYAP = (k: number) => k * k * k * (k * (k * 6 - 15) + 10), CENGKERAM = alur([[0, 0], [0.32, -0.09], [0.86, 1], [1, 1]]);
/** cekalan pada badan monster: titik tengah telapak [kanan (× setengah lebar), tinggi (× tinggi), ke kamera], arah jari, arah telapak; semuanya menurut kamera. */
type Cekal = [number, number, number, [number, number, number], [number, number, number]];

/** satu titik lintasan kamera: waktu, letak, yang dilihat, sudut lensa, miring. */
type Titik = [number, THREE.Vector3, THREE.Vector3, number, number];
/** kamera di atas rel: melewati semua titik dengan laju yang bersambung (Hermite), lalu hanyut pelan setelah titik terakhir. */
function rel(T: Titik[], lain: Parameters<typeof shot>[3] = {}) {
  const N = T.map((q) => [...q[1].toArray(), ...q[2].toArray(), q[3], q[4]]), t = T.map((q) => q[0]), n = T.length, singgung = (i: number, c: number) => { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); return ((N[b][c] - N[a][c]) / Math.max(1e-3, t[b] - t[a])) * (i === n - 1 ? 0.35 : 1); };
  return (x: number) => {
    let i = 0; while (i < n - 2 && x > t[i + 1]) i++; const d = t[i + 1] - t[i], k = Math.max(0, Math.min(1, (x - t[i]) / d)), sisa = Math.max(0, x - t[n - 1]), a = 2 * k ** 3 - 3 * k * k + 1, b = k ** 3 - 2 * k * k + k, c = -2 * k ** 3 + 3 * k * k, e = k ** 3 - k * k;
    const q = N[0].map((_, j) => a * N[i][j] + b * d * singgung(i, j) + c * N[i + 1][j] + e * d * singgung(i + 1, j) + singgung(n - 1, j) * (1 - Math.exp(-sisa * 1.2)) * 0.8); return shot(v(q[0], q[1], q[2]), v(q[3], q[4], q[5]), q[6], { ...lain, roll: q[7] });
  };
}

/** `hitung(tepat)` = peluang 0..1 menurut ketepatan lemparan. `singkat` = lemparan berikutnya di duel yang sama: bagian melawan dilewati. */
export async function tangkapLiar(g: Game, hitung: (tepat: number) => number, singkat = false): Promise<boolean> {
  bersihkanSegel(g); if (g.liar) siapkanRelief(g.liar.id, g.renderer); const { raka, rhino: d, lion, liar } = g, S = g.store, w = g.gaya("enemy"), G = g.gelanggang!, A = (bekas = new AlatSegel(g, w.inti, w.panas)), K = A.kartu, X = A.tangan, pk = K.grup.position, D = d.home.clone(), tg = Math.max(1.5, Math.min(2.7, d.height)), besar = Math.max(1.5, d.height * 1.08);
  const redup = (to: number, dur: number) => { const a = G.malam; return g.tween(dur, (k) => (G.malam = a + (to - a) * k), ease.io); }, angin = (to: number, dur: number) => { const a = G.badai; return g.tween(dur, (k) => (G.badai = a + (to - a) * k)); }, api = (to: number, dur: number) => { const a = K.api.uApi.value; return g.tween(dur, (k) => (K.api.uApi.value = a + (to - a) * k), ease.out); };
  const yaw = raka.facing, f = v(Math.sin(yaw), 0, Math.cos(yaw)), kiri = v(f.z, 0, -f.x), dari = (maju: number, samping: number, y: number) => raka.pos.clone().addScaledVector(f, maju).addScaledVector(kiri, samping).setY(y), tangan = () => raka.at(0.3, 2.42);
  const ujung = v(0, 0, 0), lengkung = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, k: number) => a.clone().multiplyScalar((1 - k) ** 2).addScaledVector(b, 2 * k * (1 - k)).addScaledVector(c, k * k);
  S.set({ phase: "scene", hud: false, bars: true, card: null, line: null, narasi: null }); g.sound.music(false); lion.visible = false; raka.rim(1.5, 1.05, 0.42, 0.85);

  /* 1. BANGKIT: kartu melompat dari tangan, segel besar terbit di belakang pemain */
  g.cam.cut(rel([[0, dari(6.6, 3.2, 0.5), raka.at(0, 1.45), 36, -6], [0.9, dari(5.7, 1.9, 0.75), raka.at(0, 1.62), 34, -1], [1.7, dari(5.0, 0.7, 1.05), raka.at(0, 1.75), 33, 2]], { range: 5, bokeh: 3.2, focus: raka.at(0, 1.4) }));
  raka.play("brace"); void redup(0.84, 0.4); void angin(0.5, 0.6); g.sound.play("gumam", 2); g.shake(0.15); pk.copy(raka.at(0.5, 1.0)); K.badan.quaternion.copy(arahKartu(yaw, -0.9)); K.grup.scale.setScalar(0.001);
  K.pegaskan(() => tangan().add(v(0, Math.sin(A.T * 2.4) * 0.05, 0)), () => arahKartu(yaw + 0.12 + Math.sin(A.T * 1.5) * 0.3, Math.sin(A.T * 2.1) * 0.15, Math.sin(A.T * 1.3 + 0.6) * 0.13), { kaku: 60, redam: 6, kakuPutar: 46, redamPutar: 4.4 }); K.w.set(3, 34, 2); K.v.set(0, 5, 0); raka.play("talk"); g.sound.play("kertas", 1); g.sound.play("portal", 0.7);
  g.fx.light(() => pk, EMAS, 34, 3, { hold: true, dist: 9 }); void g.tween(0.3, (k) => { K.grup.scale.setScalar(1.35 * ease.back(k)); K.u.uPijar.value = 1.2 * (1 - k) + 0.1; }); void api(0.55, 0.5);
  const latar = A.tambahSegel(new Segel(4.3, "#ffe08a", "#c8741e", 176)); latar.hadap(raka.pos.clone().addScaledVector(f, -0.8).setY(1.75), raka.pos.clone().addScaledVector(f, 9).setY(1.75)); latar.laju = 0.45; latar.u.uPijar.value = 0.6; void g.tween(0.6, (k) => (latar.u.uK.value = k), ease.out); daun(g, raka.pos.clone().setY(0.2), 22, 1.5);
  await g.wait(singkat ? 0.25 : 0.45); g.sound.play("aksara", 0); S.set({ narasi: "Lempar saat cincin menutup" }); void g.tween(0.9, (k) => { K.u.uPijar.value = 0.1 + k * 0.35; K.api.uApi.value = 0.55 + 0.5 * k; latar.laju = 0.45 + 1.6 * k; latar.u.uPijar.value = 0.6 + 0.3 * k; g.rumble(0.1 * k); }); const h = await g.ring("serang", 0.9); g.rumble(0); S.set({ narasi: null });
  const c = Math.cbrt(Math.min(0.99, hitung(h === "perfect" ? 1.35 : h === "good" ? 1.12 : 0.82)));

  /* 2. LEMPAR: kartu ditarik ke belakang bahu, lalu lepas. Lambat, cepat, lambat lagi persis sebelum kena */
  const bahu = raka.at(-0.7, 2.0, -0.45); K.pegaskan(() => bahu, () => arahKartu(yaw - 0.5, -0.95, -0.7), { kaku: 420, redam: 22, kakuPutar: 260, redamPutar: 17 }); K.pukul(-0.5); raka.play("command", { restart: true }); g.sound.play("sedot", 0.2);
  await g.tween(0.17, (k) => (latar.u.uHilang.value = k)); K.cara = "ikut"; A.pita.aktif = true;
  const p0 = pk.clone(), p1 = v(D.x, tg * 0.62, D.z + 0.55), arah = p1.clone().sub(p0).setY(0).normalize(), samping = v(arah.z, 0, -arah.x), pt = p0.clone().lerp(p1, 0.45).addScaledVector(samping, 1.7).add(v(0, 0.95, 0)), ekor = p0.clone(); let putar = 0;
  g.sound.play("whoosh"); g.sound.play("dash"); kotak(g, pk, 22, [KREM, EMAS, "#ffffff"], 6); void angin(1, 0.3); g.cam.cut((t) => { const e = Math.min(1, t / 0.5); return shot(ekor.clone().addScaledVector(arah, -2.5 - e * 0.5).addScaledVector(samping, -0.75 + e * 0.5).add(v(0, 0.35, 0)), ekor.clone().addScaledVector(arah, 2.4).lerp(d.center, 0.35 + 0.4 * e), 62 - e * 16, { range: 8, bokeh: 2, roll: -10 + e * 15 }); });
  await g.tween(0.42, (k) => {
    const e = k < 0.2 ? k * k * 2 : 0.08 + (k - 0.2) * 1.15, q = Math.min(1, e); pk.copy(lengkung(p0, pt, p1, q)); putar += 0.2 + 0.75 * k; K.badan.quaternion.copy(arahKartu(yaw + 0.3 * Math.cos(putar * 0.5), -1.2, 0.35 * (1 - k))).multiply(new THREE.Quaternion().setFromAxisAngle(v(0, 0, 1), putar)); ekor.lerp(pk, 0.32); g.post.lines = 0.85; g.post.blur = 0.06 + 0.09 * k;
    if (k > 0.8 && g.post.lines) g.slow(0.22, 0.05); g.fx.emit({ n: 2, pos: pk, spread: 0.1, cone: 1, speed: [0.1, 0.7], drag: 2, life: [0.25, 0.7], size: [0.14, 0.04], colors: [KREM, EMAS, TOSKA], gain: 2, kind: "square" });
    g.fx.emit({ n: 2, pos: pk.clone().setY(0.1), spread: [0.35, 0.05, 0.2], dir: v(0, 1, 0), cone: 0.7, speed: [1, 3], gravity: 5, life: [0.3, 0.8], size: [0.13, 0.05], colors: HELAI, add: false, kind: "leaf" });
  }); pk.copy(p1); g.post.lines = g.post.blur = 0; A.pita.aktif = false;

  /* 3. BENTUR: kartu memantul ke belakang monster, membesar, dan terbuka jadi gerbang */
  const pintu = v(D.x + 0.1, 2.35, D.z - 1.9), GB = 6.5; raka.visible = false; g.sound.play("heavy"); g.sound.play("petir", 1); void g.impact(3).then(() => g.flash(KREM, 0.5, 0.16)); g.hitstop(0.13); g.shake(0.9); g.vfx.star(pk.clone(), 6, "emas", 0.26); g.vfx.ripple(pk.clone(), 8, 0.08); g.shockwave(pk, 0.08, 0.7); g.punch(0.2, 0.016, 0.5); g.fx.ring(D, KREM, 6, 0.7); g.fx.dustRing(D, 1.6, 36); daun(g, D.clone().setY(0.4), 40, 2); g.fx.sparks(pk.clone(), 46, 12, ["#ffffff", KREM, EMAS]);
  d.play("hurt", { restart: true }); void g.tween(0.25, (k) => d.flash(2.4, 1.7, 0.8, 0.9 * (1 - k))); g.fx.light(() => pintu.clone().add(v(0, 0, 1.0)), w.inti, 60, 18, { hold: true, dist: 12 }); g.fx.light(() => D.clone().add(v(1.4, 1.6, 2.4)), EMAS, 26, 16, { hold: true, dist: 8 });
  const U = 0.55, CK = 0.78; g.cam.cut(rel([[0, v(D.x + 3.4, 0.8, D.z + 4.0), v(D.x, 1.2, D.z), 46, 9], [U, v(D.x + 2.2, 1.0, D.z + 5.6), v(D.x, 2.0, D.z - 0.6), 45, 4], [U + CK, v(D.x + 0.6, 1.0, D.z + 5.7), v(D.x, 2.05, D.z - 0.7), 44, 0], [U + 4.2, v(D.x - 0.3, 1.05, D.z + 4.9), v(D.x, 2.1, D.z - 0.8), 41, -1]], { range: 9, bokeh: 2.2 }));
  const tanah = A.tambahSegel(new Segel(7.6, "#ffe08a", "#c8741e", 190)); tanah.lantai(D.clone().setY(0.09)); tanah.u.uPijar.value = 0.85; tanah.laju = 0.8; void g.tween(0.6, (k) => (tanah.u.uK.value = k), ease.out);
  K.pegaskan(() => pintu.clone().add(v(0, Math.sin(A.T * 2) * 0.05, 0)), () => arahKartu(0.1 + Math.sin(A.T * 1.4) * 0.05, Math.sin(A.T * 1.8) * 0.03, Math.sin(A.T * 1.1) * 0.03), { kaku: 95, redam: 11, kakuPutar: 85, redamPutar: 8 }); K.v.set(3, 11, -3); K.w.set(8, 30, 5); K.pukul(1); void redup(0.93, 0.5); void api(1, 0.4);
  K.lentuk = 0.1; void g.tween(0.46, (k) => { K.grup.scale.setScalar(1.35 + (GB - 1.35) * ease.back(k)); K.u.uPijar.value = 0.6 * (1 - k); });
  // monsternya massa berpegas: tiap cengkeraman memberinya dorongan, jadi ia terhuyung dan bukan berpindah. `condong` = badannya miring melawan atau terseret
  const geser = v(0, 0, 0), laju = v(0, 0, 0), tahan = v(0, 0, 0), KAKU = { k: 70, c: 8 }, H: Lengan[] = [], bebas = new Set<number>(), gores = new Goresan(w.panas); let gemetar = 0.25, tekan = 0, vTekan = 0, naik = 0, lepasFisika = false, condong = 0, miring = 0, kencang = 0, gentar = 0.1, menggores = false; A.grup.add(gores.m);
  const hentak = (x: number, y: number, z: number, t = 0) => { laju.add(v(x, y, z)); vTekan += t; }, seru = () => d.play("hurt", { restart: true });
  void g.tween(0.95, (k) => (naik = 0.34 * Math.sin(Math.PI * k)));
  A.tiap = (dt, T) => {
    if (!lepasFisika) { const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { laju.addScaledVector(tahan.clone().sub(geser), KAKU.k * h).multiplyScalar(Math.exp(-KAKU.c * h)); geser.addScaledVector(laju, h); vTekan += (-tekan * 260 - vTekan * 15) * h; tekan += vTekan * h; } geser.y = Math.max(0, geser.y); d.squash = tekan; miring += (condong - miring) * (1 - Math.exp(-7 * dt)); }
    const e = 1 - Math.exp(-9 * dt); H.forEach((h, i) => { const t = bebas.has(i) ? 0 : i === 5 ? kencang * 0.6 : kencang; h.tegang += (t - h.tegang) * e; h.gemetar += ((bebas.has(i) ? 0.05 : gentar) - h.gemetar) * e; });
    d.sudutTerbang = miring; d.pos.set(D.x + geser.x, naik + geser.y, D.z + geser.z); d.shakeX = (Math.sin(T * 61) + Math.sin(T * 47 + 1)) * 0.03 * gemetar; if (menggores) gores.sampai(d.pos, dt);
    const nm = v(0, 0, 1).applyQuaternion(K.badan.quaternion); X.b.uPusat.value.copy(d.pos); X.b.uCahaya.value.copy(pintu).add(v(0, 0.2, 0.1)); X.b.uPintu.value.set(nm.x, nm.y, nm.z, -nm.dot(pk));
    if (Math.random() < dt * 40) { const a = rnd(0, 6.28), r = rnd(2.4, 4.6); g.fx.emit({ n: 1, pos: v(D.x + Math.cos(a) * r, rnd(0.1, 0.6), D.z + Math.sin(a) * r * 0.7), dir: v(0, 1, 0), cone: 0.3, speed: [0.6, 2], drag: 0.5, attract: pintu, pull: 6, swirl: 5, life: [0.8, 1.4], size: [0.12, 0.05], colors: HELAI, kind: "leaf", add: false }); }
  };
  const fisika = A.tiap;
  await g.wait(0.24); g.sound.play("portal", 1); void g.tween(0.34, (k) => (K.d.uBuka.value = k), ease.out); g.punch(0.08, 0.008, 0.4); await g.wait(U - 0.24);

  // hantamannya selesai. Api dan bingkai pikselnya mereda jadi wujud halus sebelum tangan pertama keluar
  void g.tween(0.9, (k) => (K.d.uHalus.value = k), ease.io); void api(0.85, 0.9); await g.wait(singkat ? 0.25 : 0.32);

  /* 4. MERAYAP: singkat saja. Jari-jari muncul satu per satu di bibir gerbang, dan monsternya merasakan ada yang datang */
  const b = besar / 2.1, rx = besar * 0.42, depan = v(0, 0, 1), kanan = v(1, 0, 0), ke3 = (x: number, y: number, z: number) => kanan.clone().multiplyScalar(x).addScaledVector(depan, z).add(v(0, y, 0)), m = (x: number, y: number, z: number) => d.pos.clone().add(ke3(x, y, z).multiplyScalar(d.scale));
  // lima tangan ditambah satu raksasa (nomor 5)
  ([[0.9, -1], [0.88, 1], [0.72, -1], [0.76, -1], [0.92, 1], [0, 1]] as [number, 1 | -1][]).forEach(([k, sisi], i) => H.push(X.tambah(i === 5 ? tg * 1.2 : k * b, sisi)));
  const pangkal = [v(0.62, 0.05, 0), v(-0.62, 0.4, 0), v(-0.1, -0.95, 0), v(0.7, 0.7, 0), v(0.2, 0.95, 0), v(0, -0.3, 0)], sembunyi = (i: number) => (): Letak => ({ p: pintu.clone().add(pangkal[i]).add(v(0, 0, -0.15 - H[i].besar)), jari: v(pangkal[i].x * 0.25, pangkal[i].y * 0.12, 1), telapak: v(0, -1, 0) });
  // dilihat dari samping: gerbangnya di kiri, monsternya menghadap kanan, dan semua lengan terentang di antaranya
  const SISI: Cekal[] = [[-0.42, 0.52, 0.2, [0.95, -0.14, 0.08], [0.05, 0, -1]], [-0.3, 0.86, 0.0, [0.85, -0.2, 0.3], [0.1, -1, -0.2]], [-0.55, 0.2, 0.22, [0.92, -0.16, 0.08], [0, 0, -1]], [0.1, 0.74, 0.22, [0.9, -0.26, 0.08], [0.05, -0.1, -1]], [0.42, 0.98, 0.04, [0.8, -0.25, 0.4], [0.1, -1, -0.3]], [-0.1, 0.46, -0.4, [0.92, 0.2, 0.1], [0.1, 0, 1]]], DEPAN = [1, 0, 1, 1, 1, 0];
  // dilihat dari depan: tiap tangan mencekal tepi badannya, jarinya melingkar ke depan
  const MUKA: Cekal[] = [[0.92, 0.52, 0.1, [-0.34, 0.02, 0.92], [-1, 0, -0.2]], [-0.92, 0.66, 0.1, [0.34, -0.06, 0.92], [1, 0, -0.2]], [-0.72, 0.18, 0.16, [0.4, 0.02, 0.9], [1, 0.1, -0.3]], [0.78, 0.82, 0.1, [-0.36, -0.2, 0.9], [-0.9, -0.4, -0.2]], [0.2, 1.0, 0.1, [-0.08, -0.26, 0.95], [0, -1, -0.2]], [0, 0.74, -0.42, [0, 1, 0.1], [0, -0.1, 1]]];
  let pose = MUKA; const pegang = H.map((h, i) => (): Letak => { const q = pose[i], j = ke3(...q[3]).normalize(); return { p: m(q[0] * rx, q[1] * tg, q[2]).addScaledVector(j, -0.43 * h.besar * d.scale), jari: j, telapak: ke3(...q[4]) }; });
  /** sudut pandang baru: cekalannya ikut menghadap kamera itu, dan lengannya langsung mapan. */
  const bidik = (a: number, P: Cekal[]) => { depan.set(Math.sin(a), 0, Math.cos(a)); kanan.set(Math.cos(a), 0, -Math.sin(a)); pose = P; H.forEach((h, i) => { h.u.uDepan.value = P === SISI ? DEPAN[i] : 0; h.mapan(); }); };
  H.forEach((h, i) => { h.bahu.copy(pintu).add(v(pangkal[i].x * 0.85, pangkal[i].y * 0.85, -1.15 - 1.55 * h.besar)); h.arahBahu.set(pangkal[i].x * 0.1, pangkal[i].y * 0.08, 1).normalize(); h.sikap = SIKAP.kepal; h.taruh(sembunyi(i)); h.hidup = false; }); H[5].kaku = 60; H[5].liuk = 0.7;
  const muncul = (i: number, ke: () => Letak, dur: number, e = RAYAP, busur = v(0, 0, 0)) => { H[i].hidup = true; return H[i].ke(ke, dur, e, busur); }, bibir = (s: 1 | -1, y: number) => (): Letak => ({ p: pk.clone().add(v(s * 0.72, y, 0.12)), jari: v(s, 0.08, 0.16), telapak: v(0, -0.1, -1) });
  if (!singkat) {
    void muncul(0, bibir(1, 0.45), 0.36); H[0].ganti(SIKAP.cakar, 0.02, 240); await g.wait(0.2); H[0].ganti(SIKAP.bibir, 0.05, 340); for (let i = 0; i < 4; i++) void g.wait(0.05 + i * 0.05).then(() => { g.sound.play("batu", 0.22); H[0].ujung(3 - i, ujung); serbuk(g, ujung, 7, [w.panas, KREM], 1.6, { umur: [0.3, 0.8] }); });
    await g.wait(0.05); gemetar = 0.5; g.sound.play("growl", 0.5); void muncul(1, bibir(-1, 0.15), 0.34, SERGAP); H[1].ganti(SIKAP.cakar, 0.01, 260); await g.wait(0.2); H[1].ganti(SIKAP.bibir, 0.015, 420); g.sound.play("batu", 0.6); g.shake(0.24); K.w.add(v(0.3, -0.5, 0.2)); H[1].punggung(ujung); serbuk(g, ujung, 18, [w.panas, w.inti], 3); await g.wait(0.06);
    // yang di atas terulur di belakang kepalanya dan membuka jari
    void muncul(4, () => ({ p: m(rx * 0.5, tg * 1.12 + 0.9 * b, -0.4), jari: v(-0.2, -0.35, 0.9), telapak: v(-0.05, -1, -0.3) }), 0.4, RAYAP, v(0.35, 0.3, 0)); H[4].ganti(SIKAP.cakar, 0.03, 200); g.rumble(0.12); await g.wait(0.26);
  } else { for (const i of [0, 1, 4]) { H[i].ganti(SIKAP.cakar, 0.02, 160); void muncul(i, () => ({ p: pintu.clone().add(pangkal[i].clone().multiplyScalar(1.3)).add(v(0, 0, 0.5)), jari: v(pangkal[i].x * 0.6, pangkal[i].y * 0.3, 1), telapak: v(0, -1, 0) }), 0.42); } await g.wait(0.36); }

  /* 5. SERGAP, diambil dari samping: kepala dulu, lalu punggung, pinggul, dan leher. Tiap tangan menarik diri, melesat, lalu mengunci jarinya satu per satu */
  const sergap = async (i: number, dur: number, dorong: number, kuat: number, busur: THREE.Vector3) => {
    const h = H[i]; h.hidup = true; h.ganti(SIKAP.cakar, 0.008, 260); void h.ke(pegang[i], dur, SERGAP, busur); g.sound.play("whoosh", 0.6); await g.wait(dur * 0.68); h.ganti(SIKAP.pegang, 0.02, 420); await g.wait(dur * 0.07); g.sound.play("hit"); g.sound.play("batu", 0.45); g.hitstop(0.03 + kuat * 0.015); g.shake(0.24 * kuat); hentak(rnd(-0.3, 0.3), 0, dorong, 1.3 * kuat); seru(); h.punggung(ujung); kilau(g, ujung.clone(), 0.85 * kuat, w.inti, w.panas, 0.4, { garis: 0.25, ombak: 0.4, pusat: 0.35 }); serbuk(g, ujung, 22, [w.panas, w.inti, KREM], 4.2); debu(g, d.pos.clone(), 4, 0.8, 0.8);
    await g.wait(0.08); h.ganti(SIKAP.remas, 0.04, 240);
  };
  g.rumble(0); gemetar = 0.3; bidik(-0.88, SISI); g.cam.cut(rel([[0, v(D.x - 3.7, 1.15, D.z + 3.9), v(D.x - 0.1, 1.7, D.z - 0.6), 47, -4], [2.2, v(D.x - 4.1, 0.95, D.z + 3.5), v(D.x, 1.6, D.z - 0.5), 46, -1.5], [5.4, v(D.x - 4.6, 0.9, D.z + 3.0), v(D.x + 0.1, 1.55, D.z - 0.2), 48, 1.5]], { range: 8, bokeh: 2.2 }));
  void sergap(4, 0.38, -1.4, 1.2, ke3(-0.1, 0.35, 0.3)); await g.wait(0.2); void sergap(0, 0.38, -1.6, 1, ke3(-0.2, 0.25, 0.7)); await g.wait(0.13); void sergap(1, 0.38, -1.5, 1, ke3(-0.2, 0.5, 0.2)); await g.wait(0.12); void sergap(2, 0.38, -1.4, 0.85, ke3(-0.1, -0.1, 0.6)); await g.wait(0.1); await sergap(3, 0.38, -1.5, 0.95, ke3(-0.1, 0.35, 0.6)); await g.wait(0.08);

  /* 6. MERONTA: satu rontaan besar ke depan. Lengannya menegang lurus, satu tangan terlepas, dan monsternya nyaris bebas */
  const kecil = [0, 1, 2, 3, 4];
  if (!singkat) {
    g.sound.play("growl", 1); g.sound.play(w.suara); d.play("roar", { restart: true }); gemetar = 0.9; KAKU.k = 26; KAKU.c = 6; tahan.set(0, 0, 1.15); condong = -0.22; kencang = 1; gentar = 0.95; g.rumble(0.46); for (let i = 0; i < 4; i++) void g.wait(0.06 + i * 0.09).then(() => { serbuk(g, d.pos.clone().add(v(rnd(-0.4, 0.4), 0.08, rnd(-0.3, 0.1))), 8, [EMAS, KREM], 3, { arah: v(0, 0.5, -1), kerucut: 0.45 }); debu(g, d.pos.clone(), 1, 0.7); }); await g.wait(0.42);
    bebas.add(1); H[1].ganti(SIKAP.cakar, 0.02, 320); void H[1].ke(() => ({ p: m(-rx * 1.15, tg * 1.02, 0.15), jari: ke3(-0.15, 0.95, 0.3), telapak: ke3(0.9, 0.15, -0.3) }), 0.45, ease.out5, ke3(-0.2, 0.2, 0.2)); g.sound.play("hit"); g.shake(0.36); hentak(0, 0, 1.3, 0.9); H[1].punggung(ujung); serbuk(g, ujung, 30, [w.panas, w.inti, "#ffffff"], 5, { gores: 0.6 }); await g.wait(0.22); g.rumble(0);
  }

  /* 7. TANGAN RAKSASA: semuanya membeku. Lima jari sebesar pohon bangkit pelan di belakang monsternya, menggantung, lalu mengatup */
  d.play("idle"); const E = H[5], lama = singkat ? 0.46 : 0.52; g.sound.play("gumam", 2); g.sound.play("portal", 0.6); void redup(0.97, 0.6); tahan.set(0, 0, singkat ? 0.1 : 0.5); condong = 0; gemetar = 0.5; kencang = 0.55; gentar = 0.3; bidik(0.16, MUKA); if (!singkat) { H[1].ke(() => ({ p: m(-rx - 0.95 * b, tg * 1.0, -0.1), jari: ke3(0.2, 0.85, 0.4), telapak: ke3(0.9, 0.1, -0.4) }), 0.01, ease.lin); }
  g.cam.cut(rel([[0, v(D.x + 1.3, 0.5, D.z + 5.2), v(D.x, 1.7, D.z - 0.3), 50, 4], [lama, v(D.x + 0.8, 0.42, D.z + 5.6), v(D.x, 2.25, D.z - 0.5), 50, 1.5], [lama + 1.2, v(D.x + 0.6, 0.5, D.z + 5.9), v(D.x, 2.0, D.z - 0.5), 47, 0]], { range: 10, bokeh: 2 })); g.rumble(0.16);
  E.ganti(SIKAP.cakar, lama * 0.1, 34); void muncul(5, () => ({ p: m(0, tg * 0.52, -1.0), jari: v(0, 1, 0.04), telapak: v(0, -0.05, 1) }), lama, RAYAP, v(0, -0.25, 0.2)); void api(1.25, lama); await g.wait(lama + 0.02); g.rumble(0);
  g.sound.play("whoosh"); void E.ke(pegang[5], 0.42, CENGKERAM); await g.wait(0.13); E.ganti(SIKAP.kurung, 0.022, 230); if (!singkat) { bebas.delete(1); H[1].ganti(SIKAP.pegang, 0.02, 380); void H[1].ke(pegang[1], 0.42, SERGAP, ke3(-0.2, 0.1, 0.4)); } await g.wait(0.22);
  g.sound.play("heavy"); g.sound.play("banting", 0.9); g.hitstop(0.1); g.shake(0.85); g.punch(0.12, 0.009, 0.4); g.shockwave(d.center, 0.03, 0.6); kilau(g, d.center.clone(), 3.4, w.inti, w.panas, 0.85, { pusat: 0.45 }); riak(g, d.pos.clone(), 6, w.inti, 1, 1.4); debu(g, d.pos.clone(), 26, 1.5, 1.5); serbuk(g, d.center, 90, [w.panas, w.inti, KREM], 7, { gores: 0.55 }); daun(g, d.pos.clone().setY(0.2), 20, 1.6); seru(); tahan.z -= 0.2; KAKU.k = 90; KAKU.c = 9; hentak(0, 0, -1, 2.8); gemetar = 0.35; for (const i of kecil) H[i].ganti(SIKAP.remas, 0.03, 300); kencang = 0.5; gentar = 0.2; await g.wait(0.2);

  /* 8a. SERET, kembali dari samping: keenam tangan menghela bersama. Mengendur sekejap, lalu satu sentakan panjang sampai ke mulut gerbang */
  // KECEPATAN: rasa yang sama dengan saat kartunya dilempar, yaitu layar kabur memusat, garis melesat dari tepi, serpihan kotak, dan ekor cahaya. Semuanya memusat ke gerbang
  const cepat = { v: 0, ke: 0, naik: 22, turun: 5 }, pusatL = v(0, 0, 0); A.jejak = () => d.at(0, tg * 0.5 * d.scale); A.pita.lebar = 0.24; A.pita.umur = 0.36;
  A.tiap = (dt, T) => {
    fisika(dt, T); cepat.v += (cepat.ke - cepat.v) * (1 - Math.exp(-(cepat.ke > cepat.v ? cepat.naik : cepat.turun) * dt)); if (cepat.v < 0.004) cepat.v = 0; const c = cepat.v; g.post.lines = 0.88 * c; g.post.blur = 0.1 * c; A.pita.aktif = c > 0.4;
    pusatL.copy(pintu).lerp(d.at(0, tg * 0.5 * d.scale), 0.4).project(g.camera); g.post.center.set(Math.max(0.2, Math.min(0.8, pusatL.x * 0.5 + 0.5)), Math.max(0.25, Math.min(0.75, pusatL.y * 0.5 + 0.5)));
    if (Math.random() < c * dt * 75) g.fx.emit({ n: 2, pos: d.at(0, tg * 0.5 * d.scale), spread: [0.7 * d.scale, 0.8 * d.scale, 0.3], cone: 1, speed: [0.4, 2.4], drag: 1.2, attract: pintu, pull: 13, life: [0.3, 0.8], size: [0.14, 0.04], colors: [KREM, EMAS, "#ffffff"], gain: 2, kind: "square" });
  };
  bidik(-0.95, SISI); g.sound.play("sedot", 0.7); g.cam.cut(rel([[0, v(D.x - 4.3, 0.95, D.z + 3.1), v(D.x, 1.6, D.z - 0.45), 47, -2], [3.2, v(D.x - 4.1, 0.95, D.z + 2.95), v(D.x, 1.65, D.z - 0.55), 45, 1.5]], { range: 8, bokeh: 2.2 })); menggores = true; gores.mulai(d.pos.clone().setY(0)); void g.tween(0.6, (k) => { X.b.uAlir.value = k; tanah.laju = -(0.5 + 3.5 * k); }); E.ganti(SIKAP.pegang, 0.03, 160); KAKU.k = 40; KAKU.c = 7; tahan.z = geser.z + 0.16; condong = -0.17; kencang = 0.35; gentar = 0.35; await g.wait(0.16);
  kencang = 1; gentar = 0.9; for (const i of kecil) H[i].ganti(SIKAP.remas, 0.01, 360); g.sound.play("whoosh", 0.8); await g.wait(0.05); KAKU.k = 112; KAKU.c = 10.5; tahan.set(-0.05, 0, -1.05); cepat.ke = 1; kotak(g, d.center.clone(), 20, [KREM, EMAS, "#ffffff"], 6); g.sound.play("dash"); condong = 0.26; vTekan -= 1.3; g.sound.play("batu", 0.7); seru(); g.shake(0.42); g.rumble(0.32); void g.tween(0.5, (k) => (K.u.uPijar.value = 0.26 * Math.sin(Math.PI * k)));
  for (let q = 0; q < 10; q++) void g.wait(q * 0.032).then(() => { serbuk(g, d.pos.clone().add(v(rnd(-0.5, 0.5), 0.06, 0.25)), 6, [EMAS, KREM, w.panas], 3, { arah: v(0, 0.55, 1), kerucut: 0.4, umur: [0.3, 0.9], gores: 0.7 }); debu(g, d.pos.clone().add(v(0, 0, 0.3)), 1, 0.6, 1); }); await g.wait(0.34);

  /* 8b. TERSEDOT: terangkat dari tanah, tersangkut di ambang dan melawan sekali lagi, lalu hanyut berpilin ke ujung portal. Makin jauh ia makin kecil dan makin memudar,
     sampai yang tersisa hanya cahaya. Semuanya satu jalur bersambung, tidak ada lompatan */
  const lamaT = singkat ? 1.55 : 1.75, x0 = geser.x, z0 = geser.z, n0 = naik, s0m = miring, zT = alur([[0, z0], [0.22, -1.38], [0.32, -1.28], [0.48, -1.58], [1, -1.7]]), yT = alur([[0, 0], [0.22, 0.5], [0.32, 0.43], [0.52, 1], [1, 1]]), sT = alur([[0, 1], [0.2, 0.84], [0.29, 0.88], [0.44, 0.66], [0.62, 0.44], [0.8, 0.26], [1, 0.08]]), pT = alur([[0, 0], [0.22, 0.1], [0.32, 0.04], [0.5, 0.42], [0.75, 1.35], [1, 2.6]]), hanyut = alur([[0, 1], [0.46, 1], [0.62, 0.88], [0.8, 0.5], [0.94, 0.1], [1, 0]]), CI = new THREE.Color(w.inti).lerp(new THREE.Color(w.panas), 0.35);
  bidik(-0.42, MUKA); lepasFisika = true; laju.set(0, 0, 0); void g.tween(0.2, (k) => (d.squash = tekan * (1 - k))); kencang = 1; gentar = 0.6; menggores = false; void g.tween(1.2, (k) => (gores.u.uA.value = 1 - k)); d.play("hurt", { restart: true }); g.sound.play("sedot", 0.95); let lawan = false, jatuh = false;
  g.cam.cut(rel([[0, v(D.x - 2.5, 1.35, D.z + 3.7), v(pintu.x - 0.1, 1.85, D.z - 1.1), 45, -3], [lamaT * 0.36, v(D.x - 1.9, 1.75, D.z + 3.5), v(pintu.x, 2.1, D.z - 1.3), 43, 0], [lamaT, v(D.x - 0.8, 2.15, D.z + 3.3), pintu.clone(), 41, 2], [lamaT + 1.1, v(D.x - 0.45, 2.2, D.z + 3.15), pintu.clone(), 40, 2.5]], { range: 9, bokeh: 2 }));
  await g.tween(lamaT, (k) => {
    const sk = sT(k), y = yT(k), q = Math.max(0, Math.min(1, (k - 0.36) / 0.64)), jari = 0.42 * Math.sin(Math.PI * Math.min(1, q * 1.08)) * (1 - 0.55 * q), sd = pT(k) * 1.9, u = K.pusatPortal(g.camera.position), a = hanyut(k); u.lerp(g.camera.position, 0.05);
    d.scale = sk; geser.set(x0 + (u.x - D.x - x0) * y + Math.cos(sd) * jari, 0, zT(k)); naik = n0 + (u.y - tg * 0.5 * sk - n0) * y + Math.sin(sd) * jari * 0.7; miring = s0m * (1 - Math.min(1, k * 5)) + pT(k) / 0.41; tekan = 0; d.squash = -0.2 * Math.sin(Math.PI * Math.min(1, k * 0.9)); pudar(d, a); const t = Math.min(0.88, 0.95 * q ** 2.4 + 0.08 * q); d.flash(CI.r * 0.85, CI.g * 0.85, CI.b * 0.85, t); H.forEach((h) => (h.skala = sk)); X.b.uSirna.value = Math.max(0, (k - 0.5) / 0.42);
    K.u.uPijar.value = 0.1 * (1 - q); K.api.uApi.value = 1.25 - 0.35 * q; g.rumble(0.12 + 0.2 * Math.sin(Math.PI * k)); if (Math.random() < 0.85 * (1 - q * 0.6)) serbuk(g, d.at(0, tg * 0.5 * sk), 3, [w.panas, w.inti, KREM], 2.2, { ke: u, tarik: 12, pusar: 8, umur: [0.5, 1.2], sebar: [0.9 * sk, sk, 0.2], gores: 0.6, seret: 0.6, besar: 0.5 + 0.5 * sk });
    cepat.ke = k < 0.23 ? 0.6 : k < 0.36 ? 0.2 : k < 0.66 ? 1 : 0; if (k > 0.66) cepat.turun = 4.2;
    if (!lawan && k > 0.23) { lawan = true; g.sound.play("growl", 1); g.sound.play(w.suara); d.play("roar", { restart: true }); g.slow(0.5, 0.2); g.shake(0.3); for (const i of kecil) H[i].ganti(SIKAP.remas, 0.04, 260); } if (!jatuh && k > 0.36) { jatuh = true; g.sound.play("whoosh"); g.sound.play("dash"); kotak(g, d.center.clone(), 22, [KREM, EMAS, "#ffffff"], 6); g.sound.play("portal", 0.8); d.play("hurt", { restart: true }); g.shake(0.35); }
  });
  d.visible = false; pudar(d, 1); miring = d.sudutTerbang = d.shakeX = d.squash = 0; d.scale = 1; d.flash(1, 1, 1, 0); d.pos.copy(D); A.tiap = undefined; g.post.lines = g.post.blur = 0; g.post.center.set(0.5, 0.5); A.pita.aktif = false; A.jejak = undefined; H.forEach((h) => (h.hidup = false)); X.b.uSirna.value = 0; g.rumble(0);
  // sisa cahayanya runtuh ke tengah lalu padam pelan, tanpa ledakan. Baru sesudah gelap kedua daun pintunya terbanting menutup
  g.sound.play("sedot", 0.35); void api(0.55, 0.9); void g.tween(0.95, (k) => (K.d.uTelan.value = k), ease.io).then(() => (K.d.uTelan.value = 0)); void g.tween(0.8, (k) => (K.d.uRedup.value = k), ease.io); K.mantra.nyala = 0; await g.wait(0.5);
  g.sound.play("rantai", 0.5); await g.tween(0.34, (k) => (K.d.uBuka.value = 1 - k), ease.in); K.d.uBuka.value = 0; g.sound.play("banting", 0.9); g.sound.play("batu", 0.9); g.sound.play("heavy"); g.shake(0.5); g.punch(0.05, 0.004, 0.35); K.pukul(0.5); K.v.add(v(0, 0, 0.9)); K.w.add(v(-0.5, 0, 0.15));
  for (const [x, y] of [[-0.95, -1.4], [0.95, -1.4], [-0.95, 0.4], [0.95, 0.4], [0, 1.2]]) debu(g, pk.clone().add(v(x, y, 0.2)), 2, 0.3, 0.7); serbuk(g, pk.clone().add(v(0, 0, 0.15)), 26, [KREM, EMAS, w.panas], 2.4, { sebar: [0.06, 1.2, 0.05], arah: v(0, 0.1, 1), kerucut: 0.9, umur: [0.4, 1.1], gores: 0.5 }); await g.wait(0.2);

  /* 9. SUSUT: gerbangnya mengecil sambil berputar pelan, semua cahaya dan daun terhisap ke dalamnya, dan ia tetap di udara */
  const apung = v(D.x + 0.05, 2.05, D.z + 0.35), hadap = 0.28, mata = v(Math.sin(hadap), 0, Math.cos(hadap)), KC = 2.6, balikKartu = () => pk.clone().addScaledVector(mata, -0.9);
  g.cam.cut(rel([[0, v(D.x - 0.3, 1.9, D.z + 5.2), pintu.clone(), 42, 0], [0.75, v(D.x + 1.0, 1.75, D.z + 5.0), pintu.clone().lerp(apung, 0.6), 41, -2], [1.6, apung.clone().addScaledVector(mata, 4.7).add(v(0.4, -0.35, 0)), apung.clone(), 39, 0], [5.2, apung.clone().addScaledVector(mata, 4.0).add(v(-0.6, -0.1, 0)), apung.clone(), 36, 1.5]], { range: 5, bokeh: 3, focus: apung }));
  g.sound.play("sedot", 0.6); g.sound.play("portal", 0.8); K.cara = "ikut"; const q0 = K.badan.quaternion.clone(), b0 = pk.clone(); void angin(0.8, 0.3); void redup(1, 0.9); void g.tween(0.85, (k) => { tanah.m.scale.setScalar(1 - 0.82 * k); tanah.u.uPijar.value = 0.7 + 0.8 * k; tanah.laju = -5 - 9 * k; tanah.u.uHilang.value = Math.max(0, k - 0.6) / 0.4; }, ease.in2);
  await g.tween(1.15, (k) => {
    const e = RAYAP(k), t = 1 - (1 - k) ** 2.4; K.grup.scale.setScalar(GB * (KC / GB) ** e); pk.lerpVectors(b0, apung, e).add(v(Math.sin(k * Math.PI * 2) * 0.28 * (1 - k), Math.sin(k * Math.PI) * 0.22, 0)); K.badan.quaternion.slerpQuaternions(q0, arahKartu(hadap), e).premultiply(new THREE.Quaternion().setFromAxisAngle(v(0.12, 1, 0.05).normalize(), t * Math.PI * 4)); K.lentuk = 0.08 + (LENTUK - 0.08) * k; K.api.uApi.value = 0.55 - 0.2 * k; K.u.uPijar.value = 0.25 * Math.sin(k * Math.PI);
    for (let i = 0; i < 3; i++) { const a = rnd(0, 6.28), r = rnd(2.4, 4.4) * (1 - 0.45 * k); serbuk(g, pk.clone().add(v(Math.cos(a) * r, rnd(-1.7, 1.6), Math.sin(a) * r * 0.6)), 2, [w.panas, w.inti, KREM, EMAS], 1.4, { ke: pk, tarik: 13, pusar: 9, umur: [0.5, 1.1], gores: 0.65, seret: 0.7 }); }
  });
  void angin(0.12, 0.5); g.sound.play("aksara", 0); g.sound.play("fire", 0.5); K.mantra.laju = 1.15; void g.tween(0.5, (k) => (K.mantra.nyala = 1.15 * k), ease.out); kilau(g, balikKartu, 2.6, w.inti, KREM, 0.95, { jarum: 0.6, ombak: 0, maju: 0 }); g.shake(0.18); K.pukul(0.8);
  K.pegaskan(() => apung.clone().add(v(Math.sin(A.T * 0.9) * 0.05, Math.sin(A.T * 1.45) * 0.075, 0)), () => arahKartu(hadap + Math.sin(A.T * 0.8) * 0.26, Math.sin(A.T * 1.1) * 0.12, Math.sin(A.T * 0.7 + 1) * 0.07), { kaku: 34, redam: 5, kakuPutar: 26, redamPutar: 3.6 }); K.w.set(0, 3.4, 0);

  /* 10. MELAYANG: mantra di segel pintunya terbakar dan berganti-ganti. Tiap detak isinya mendesak dari dalam; bila mantranya menang, satu aksara berhenti berganti dan menyala tetap */
  const lampu = g.fx.light(() => pk.clone().addScaledVector(mata, 1.3), "#ffb56a", 18, 30, { hold: true, dist: 6 }); const sinar = A.fajar, nyalaKe = (to: number, dur: number) => { const a = K.mantra.nyala; return g.tween(dur, (k) => (K.mantra.nyala = a + (to - a) * k), ease.out); }, BARA = ["#ffd08a", "#ff9a3c", "#e0531d", w.panas]; sinar.m.position.copy(apung).addScaledVector(mata, -1.4);
  // bara yang lepas dari segel: keluar dari muka kartu, lalu naik terbawa panas
  const letik = (n: number, laju: number) => { const o = v(0, -0.07, 0.03).multiplyScalar(K.grup.scale.x * 0.62).applyQuaternion(K.badan.quaternion).add(pk); serbuk(g, o, n, BARA, laju, { sebar: [0.2, 0.34, 0.03], arah: v(mata.x * 0.5, 1, mata.z * 0.5), kerucut: 0.45, naik: 1.1, umur: [0.7, 1.7], gores: 0.25, seret: 1 }); };
  A.tiap = (dt) => { sinar.m.position.copy(pk).addScaledVector(mata, -1.4); if (Math.random() < dt * 26) letik(1, 0.7); if (Math.random() < dt * 9) serbuk(g, pk.clone().add(v(rnd(-1.6, 1.6), rnd(-1.5, -0.6), rnd(-0.8, 0.5))), 1, [w.panas, KREM, w.inti], 0.5, { arah: v(0, 1, 0), kerucut: 0.3, naik: 0.5, umur: [1.4, 2.8], gores: 0 }); };
  await g.wait(singkat ? 0.55 : 1.0); let lolos = true;
  for (let i = 0; i < 3; i++) {
    g.sound.play("detak"); g.sound.play("growl", 0.5 + i * 0.12); K.sulut(); K.mantra.laju = 1.7 + i * 0.25; letik(16, 2.2); g.fx.light(() => pk, w.inti, 50 + i * 22, 0.6, { dist: 9 }); const s = i % 2 ? -1 : 1; K.pukul(0.75 + i * 0.12); K.w.add(v(rnd(-1.5, 1.5), 3 * s, 3.8 * s)); K.v.add(v(s * 0.6, 0.8, 0.4)); g.shake(0.2 + i * 0.08); g.punch(0.04 + i * 0.015, 0.004, 0.3); kilau(g, balikKartu, 1.7 + i * 0.35, w.inti, w.panas, 0.7, { garis: 0.3, jarum: 0.7, pusat: 0.2, ombak: 0, maju: 0 }); serbuk(g, pk, 22, [w.panas, w.inti], 3.4); void api(0.75 + i * 0.12, 0.1).then(() => api(0.3, 0.45));
    void g.tween(0.5, (k) => { sinar.u.uA.value = 0.34 * Math.sin(Math.min(1, k * 1.6) * Math.PI) * (1 - k * 0.3); K.u.uPijar.value = 0.35 * (1 - k) ** 2; K.grup.scale.setScalar(KC * (1 + 0.1 * Math.exp(-k * 5) * Math.cos(k * 15))); }); await g.wait(0.2); K.pukul(-0.45); K.w.add(v(0, -2 * s, -3 * s)); await g.wait(0.34 - i * 0.04); if (Math.random() > c) { lolos = false; break; }
    K.kunci([0, 2, 1][i]); g.sound.play("fire", 0.4); g.sound.play("aksara", i + 1); g.sound.play("batu", 0.25); letik(26, 2.6); K.pukul(0.5); g.shake(0.16); void nyalaKe(1.15 + i * 0.12, 0.2); await g.wait(0.42 - i * 0.03);
  }

  if (lolos) {
    /* 11. TERBUKA: ketiga aksaranya sudah menyala tetap, lalu berkobar bersama. Hening. Kartunya berbalik pelan, dan fajar terbit di belakangnya */
    if (liar) K.isi(liar.id, w.inti, w.panas); const puncak = apung.clone().add(v(0, 0.12, 0));
    void nyalaKe(1.9, 0.6); await g.wait(0.22); g.sound.play("sedot", 0.5); K.cara = "ikut"; const q1 = K.badan.quaternion.clone(), b1 = pk.clone(), balik = arahKartu(hadap + Math.PI * 0.98, 0.05); void api(0.12, 0.4);
    g.cam.cut(rel([[0, puncak.clone().addScaledVector(mata, 4.3).add(v(-0.7, -0.15, 0)), puncak.clone(), 38, 1.5], [0.9, puncak.clone().addScaledVector(mata, 4.7).add(v(-0.1, -0.5, 0)), puncak.clone(), 39, 0], [1.6, puncak.clone().addScaledVector(mata, 5.2).add(v(0.3, -0.3, 0)), puncak.clone(), 39, -1], [4, puncak.clone().addScaledVector(mata, 4.6).add(v(0.75, 0, 0)), puncak.clone(), 37, -2]], { range: 4, bokeh: 3.4, focus: puncak }));
    await g.tween(0.72, (k) => { const e = RAYAP(k); pk.lerpVectors(b1, puncak, e); K.badan.quaternion.slerpQuaternions(q1, balik, e); K.grup.scale.setScalar(KC * (1 - 0.1 * Math.sin(k * Math.PI * 0.5))); K.u.uPijar.value = 0.5 * k * k; });
    g.sound.play("aksara", 3); await g.tween(0.26, (k) => { K.u.uPijar.value = 0.5 + 0.5 * k; g.rumble(0.12 * k); }); g.rumble(0);
    g.sound.play("perfect"); g.sound.play("win"); g.sound.play("boom"); g.sound.play(w.suara); g.flash("#fff1cf", 0.32, 0.55); g.hitstop(0.05); g.shake(0.55); g.punch(0.1, 0.006, 0.6); kilau(g, balikKartu, 5.6, w.inti, "#fff4d8", 1.4, { pusat: 0.8, ombak: 0, maju: 0 }); serbuk(g, puncak, 170, [KREM, EMAS, w.inti, w.panas], 8, { gores: 0.5, umur: [0.8, 2.6], seret: 1.7 }); debu(g, D.clone().setZ(puncak.z), 14, 1.6, 1.2);
    const besarAkhir = 3.35; void g.tween(0.95, (k) => { K.badan.quaternion.copy(arahKartu(hadap + Math.PI * 0.98 + (Math.PI * 1.02) * (1 - (1 - k) ** 3), 0.05 * (1 - k))); K.grup.scale.setScalar(KC * 0.9 + (besarAkhir - KC * 0.9) * (1 - (1 - k) ** 4)); K.u.uPijar.value = 1.0 * (1 - k) ** 2.5; }).then(() => { K.pegaskan(() => puncak.clone().add(v(Math.sin(A.T * 0.9) * 0.04, Math.sin(A.T * 1.4) * 0.05, 0)), () => arahKartu(hadap + Math.sin(A.T * 1.0) * 0.2, Math.sin(A.T * 1.3) * 0.09, Math.sin(A.T * 0.8) * 0.04), { kaku: 40, redam: 6, kakuPutar: 26, redamPutar: 4 }); K.v.set(0, 0, 0); K.w.set(0, 1.2, 0); });
    K.pukul(1.1); K.d.uAda.value = 1; K.d.uBatu.value = 0;
    // monsternya masih berwarna saat kartunya berbalik, lalu membatu dari kaki ke kepala; serpihannya berguguran dari garis yang sedang mengeras
    void g.wait(0.8).then(async () => { g.sound.play("batu", 0.9); g.sound.play("gumam", 1); let l = 0; await g.tween(1.25, (k) => { K.d.uBatu.value = k; if (k > l) { l += 0.055; const y = -0.32 + 0.62 * k, o = v(rnd(-0.17, 0.17), y, 0.05).multiplyScalar(K.grup.scale.x * 0.62).applyQuaternion(K.badan.quaternion).add(pk); serbuk(g, o, 5, ["#ffd08a", w.panas, "#c9c4ae"], 1.3, { arah: v(mata.x, 0.3, mata.z), kerucut: 0.7, naik: -1.6, umur: [0.5, 1.2], gores: 0.25 }); debu(g, o, 1, 0.12, 0.25); if (Math.random() < 0.35) g.sound.play("batu", 0.35); } }, ease.io); g.sound.play("banting", 0.5); g.shake(0.28); K.pukul(0.35); }); void g.tween(0.9, (k) => (sinar.u.uA.value = 1.15 * k), ease.out).then(() => g.tween(1.2, (k) => (sinar.u.uA.value = 1.15 - 0.35 * k))); void api(0.85, 0.5).then(() => api(0.5, 0.8)); void g.wait(2.15).then(() => g.tween(0.8, (k) => (K.d.uKilat.value = k * 1.6)));
    for (let i = 0; i < 12; i++) void g.wait(0.15 + i * 0.17).then(() => serbuk(g, v(puncak.x, 0.1, puncak.z), 11, [w.panas, w.inti, EMAS, KREM], 2.2, { sebar: [2.8, 0.1, 1.4], arah: v(0, 1, 0), kerucut: 0.2, naik: 0.7, umur: [1.4, 2.8], seret: 0.3, gores: 0.2 }));
    await g.wait(2.0); void redup(0, 0.8); await g.wait(0.75); void g.tween(0.3, (k) => (sinar.u.uA.value = 0.8 * (1 - k)));
    // pulang ke tangan dalam satu busur. Siangnya sudah kembali selagi kartu bersinar, jadi potongan ini tidak pernah gelap
    A.tiap = undefined; raka.visible = true; const s0 = pk.clone(), s1 = raka.at(0.2, 2.74), sb = raka.at(1.2, 4.2, -1.6), jalan = { k: 0 }; raka.play("idle"); g.sound.play("whoosh"); void api(0, 0.4); A.pita.aktif = true;
    g.cam.cut(rel([[0, dari(6.4, 3.1, 0.6), raka.at(0, 1.9), 40, -5], [0.9, dari(6.0, 2.5, 0.7), raka.at(0, 1.8), 37, -2], [2.4, dari(5.8, 2.2, 0.75), raka.at(0, 1.8), 36.5, -1]], { range: 5, bokeh: 3 }));
    K.pegaskan(() => lengkung(s0, sb, s1, jalan.k).add(v(Math.sin(A.T * 1.5) * 0.03, Math.sin(A.T * 2.3) * 0.05, 0).multiplyScalar(jalan.k)), () => arahKartu(yaw + 0.25 + Math.sin(A.T * 1.1) * 0.24, Math.sin(A.T * 1.6) * 0.1, Math.sin(A.T * 0.9) * 0.06), { kaku: 170, redam: 13, kakuPutar: 32, redamPutar: 4 }); K.w.set(1, 11, 1);
    await g.tween(0.72, (k) => { jalan.k = RAYAP(k) * 0.6 + k * 0.4; K.grup.scale.setScalar(besarAkhir - k * (besarAkhir - 2.2)); serbuk(g, pk, 4, [KREM, EMAS, w.inti], 0.9, { umur: [0.5, 1.3] }); }); jalan.k = 1; A.pita.aktif = false; K.pukul(0.5);
    raka.play("win"); g.sound.play("buff"); kilau(g, () => pk.clone().addScaledVector(f, -0.7), 1.9, EMAS, KREM, 0.8, { ombak: 0 }); serbuk(g, pk, 46, [KREM, EMAS, TOSKA], 3.4); daun(g, raka.pos.clone().setY(0.3), 26, 1.6, BUNGA); A.tiap = (_dt, T) => { K.d.uKilat.value = (T * 0.75) % 3.4; }; lion.visible = true; await g.wait(0.55); return true;
  }
  /* 11b. LEPAS. a) Dua hantaman dari dalam: mantranya lepas kendali, retakan merambat keluar dari segel, dan cahayanya bocor */
  [0, 1, 2].forEach((i) => K.kunci(i, false)); K.mantra.laju = 4.5; void nyalaKe(1.9, 0.5); void api(0.8, 0.5); g.rumble(0.12);
  g.cam.cut(rel([[0, apung.clone().addScaledVector(mata, 4.4).add(v(0.65, -0.35, 0)), apung.clone(), 40, 2.5], [0.62, apung.clone().addScaledVector(mata, 4.0).add(v(0.2, -0.2, 0)), apung.clone(), 38, -1.5]], { range: 6, bokeh: 2.6 }));
  for (let i = 0; i < 2; i++) {
    const a = i * 0.52, s = i ? -1 : 1; void g.tween(0.22, (k) => K.retak(a + (i ? 0.48 : 0.52) * k), ease.out); g.sound.play("kacaRetak", 0.8 + i * 0.2); g.sound.play("batu", 0.7); g.sound.play("growl", 0.8 + i * 0.2); K.sulut(); K.pukul(1.1 + i * 0.3); K.v.add(v(mata.x, 0.3, mata.z).multiplyScalar(1.5 + i)); K.w.add(v(-2.5, 3 * s, 4.5 * s)); g.shake(0.3 + i * 0.16);
    kilau(g, balikKartu, 1.5 + i * 0.5, w.inti, w.panas, 0.5, { garis: 0.35, jarum: 0.6, pusat: 0.15, ombak: 0, maju: 0 }); letik(12 + i * 8, 3); await g.wait(0.3);
  }

  /* b) TERBANTING TERBUKA: kartunya melesat balik ke tempat gerbang dan terkuak. Monsternya tampak jauh di dalam, tangan-tangan itu masih mencengkeramnya */
  const PEGANG = [0, 1, 4, 2, 3], GL = GB * 0.94, q2 = K.badan.quaternion.clone(), b2 = pk.clone(), tegak = arahKartu(0.06), dalam = 0.02; K.cara = "ikut"; lampu.hold = false; lampu.dur = 0.5; lampu.t = 0;
  lepasFisika = true; condong = tekan = vTekan = miring = 0; laju.set(0, 0, 0); tahan.set(0, 0, 0); geser.set(pintu.x - D.x, 0, -1.72); naik = pintu.y - tg * 0.5 * dalam; d.scale = dalam; d.squash = 0; pudar(d, 0); K.d.uRedup.value = K.d.uTelan.value = 0; d.flash(CI.r * 0.85, CI.g * 0.85, CI.b * 0.85, 0.9); d.play("roar", { restart: true }); d.visible = true; gemetar = 0; kencang = 1; gentar = 0.95; bebas.clear(); A.tiap = fisika; fisika?.(0, A.T);
  bidik(-0.8, SISI); for (const i of PEGANG) { H[i].skala = dalam; H[i].sikap = SIKAP.remas; H[i].taruh(pegang[i]); }
  g.cam.cut(rel([[0, v(D.x - 4.1, 0.95, D.z + 3.6), v(pintu.x, 2.05, D.z - 1.1), 47, -4], [0.75, v(D.x - 4.4, 0.85, D.z + 4.3), v(D.x, 2.2, D.z - 0.7), 49, -2], [1.5, v(D.x - 2.6, 0.85, D.z + 5.7), v(D.x, 1.8, D.z - 0.1), 48, 1], [3.1, v(D.x + 2.0, 0.95, D.z + 6.1), v(D.x, 1.5, D.z), 45, 2]], { range: 9, bokeh: 2.2 }));
  g.sound.play("portal", 1); g.sound.play("dash"); void api(1.25, 0.25); void angin(1, 0.3); K.lentuk = 0.12; void g.tween(0.2, (k) => (sinar.u.uA.value *= 1 - k)); void g.tween(0.24, (k) => (K.d.uBuka.value = k), ease.out);
  void g.tween(0.3, (k) => { pk.lerpVectors(b2, pintu, ease.out(k)); K.badan.quaternion.slerpQuaternions(q2, tegak, ease.out(k)); K.grup.scale.setScalar(KC + (GL - KC) * ease.back(k)); K.u.uPijar.value = 0.5 * (1 - k); }); await g.wait(0.14);

  /* c) MENDOBRAK: ia menerjang dari kedalaman dan menghantam ambangnya, ditarik mundur, lalu mengumpulkan tenaga dan menembus gerbangnya sampai hancur */
  const LEDAK = 0.4, ka = 0.63, puncak = pintu.y + 0.7, sK = alur([[0, dalam], [0.16, 0.62], [0.31, 0.5], [LEDAK, 0.76], [0.56, 0.97], [0.66, 1], [1, 1]]), zK = alur([[0, -1.72], [0.16, -0.72], [0.31, -1.15], [LEDAK, -0.82], [0.72, -0.2], [1, 0]]), yK = alur([[0, pintu.y], [0.16, pintu.y - 0.28], [0.31, pintu.y - 0.1], [LEDAK, pintu.y - 0.3], [ka, puncak]]), mK = alur([[0, 0], [0.15, -0.2], [0.3, 0.24], [LEDAK, -0.12], [0.54, 0.36], [0.72, 0.1], [0.9, -0.2], [1, -0.08]]); let tahap = 0;
  g.sound.play(w.suara); g.rumble(0.4);
  await g.tween(1.7, (k) => {
    const sk = sK(k), jatuh = Math.max(0, (k - ka) / (1 - ka)), y = k < ka ? yK(k) : puncak + (tg * 0.5 - puncak) * jatuh * jatuh, u = Math.max(0, Math.min(1, (k - LEDAK) / (1 - LEDAK))); d.scale = sk; geser.set((pintu.x - D.x) * (1 - Math.min(1, k * 1.4)), 0, zK(k)); naik = Math.max(0, y - tg * 0.5 * sk); miring = mK(k); d.squash = k < LEDAK ? 0.16 * Math.sin(Math.PI * Math.max(0, Math.min(1, (k - 0.26) / (LEDAK - 0.24)))) : -0.2 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1 - u * 0.5); pudar(d, Math.min(1, k / 0.1)); d.flash(CI.r * 0.85, CI.g * 0.85, CI.b * 0.85, 0.9 * Math.max(0, 1 - k / 0.24)); for (const i of PEGANG) if (!bebas.has(i)) H[i].skala = Math.min(1, sk * 1.3);
    if (tahap === 0 && k > 0.145) { tahap = 1; g.sound.play("growl", 1); g.sound.play("banting", 0.8); g.sound.play("kacaRetak", 1); g.sound.play("rantai", 0.6); g.hitstop(0.05); g.shake(0.55); gemetar = 0.8; K.pukul(1.2); K.u.uPijar.value = 0.5; serbuk(g, d.center, 34, [w.panas, w.inti, KREM], 5, { gores: 0.5, arah: v(0, 0.2, 1), kerucut: 0.7 }); debu(g, pintu.clone().setY(0.1), 10, 1.2, 1); }
    if (tahap === 1 && k > 0.3) { tahap = 2; gemetar = 1.3; g.sound.play("charge", 0.7); g.rumble(0.6); void g.tween(0.17, (q) => (K.u.uPijar.value = 0.2 + 0.9 * q)); }
    if (tahap === 2 && k > LEDAK) {
      tahap = 3; gemetar = 0; d.play(d.punya("leap") ? "leap" : "run", { restart: true }); void g.tween(0.22, (q) => (K.u.uPijar.value = 0.3 * (1 - q))); K.pecah(d.center.clone().add(v(0, -0.2, -0.7)));
      g.cam.cut(rel([[0, v(D.x + 1.5, 0.6, D.z + 5.6), v(D.x, 2.25, D.z - 1.0), 50, 5], [0.55, v(D.x + 1.3, 0.55, D.z + 6.1), v(D.x, 2.3, D.z - 0.5), 51, 2.5], [1.05, v(D.x + 1.2, 0.7, D.z + 6.4), v(D.x, 1.55, D.z), 48, 0], [3, v(D.x + 0.9, 0.95, D.z + 6.6), v(D.x, 1.5, D.z), 45, -1]], { range: 9, bokeh: 2 }));
      g.hitstop(0.11); void g.wait(0.05).then(() => g.slow(0.3, 0.36)); g.rumble(0); g.shake(1.1); for (const n of ["kacaPecah", "mega", "boom", "dash"]) g.sound.play(n); g.shockwave(pintu, 0.06, 0.7); void api(0, 0.12); void redup(0, 1.0); void angin(0, 0.9);
      const pusat = pintu.clone().project(g.camera); g.post.center.set(Math.max(0.3, Math.min(0.7, pusat.x * 0.5 + 0.5)), 0.55); void g.tween(0.55, (q) => { const c = (1 - q) ** 1.5; g.post.lines = 0.9 * c; g.post.blur = 0.11 * c; }).then(() => { g.post.lines = g.post.blur = 0; g.post.center.set(0.5, 0.5); });
      kilau(g, pintu.clone(), 4.6, w.inti, w.panas, 0.9, { ombak: 0, pusat: 0.5, garis: 0.5 }); kotak(g, pintu.clone(), 40, [KREM, EMAS, "#ffffff", w.inti], 10); serbuk(g, pintu.clone().add(v(0, 0, 0.3)), 130, [w.panas, w.inti, KREM, EMAS], 9, { sebar: [1.1, 1.6, 0.1], arah: v(0, 0.25, 1), kerucut: 0.75, gores: 0.55, umur: [0.6, 1.8], seret: 1.8 }); debu(g, pintu.clone().setY(0.1), 24, 1.8, 1.6); daun(g, D.clone().setY(0.5), 30, 2);
      // tangan-tangannya ikut terlempar dan buyar
      PEGANG.forEach((i, n) => void g.wait(n * 0.022).then(() => { bebas.add(i); H[i].ganti(SIKAP.cakar, 0.006, 420); void H[i].ke(() => ({ p: pintu.clone().add(v(pangkal[i].x * 1.5, pangkal[i].y * 1.35, 0.35)), jari: v(pangkal[i].x * 0.7, pangkal[i].y * 0.4 + 0.3, 1).normalize(), telapak: v(0, -1, 0.1) }), 0.42, ease.out, v(0, 0.35, 0)); })); void g.tween(0.45, (q) => (X.b.uSirna.value = q), ease.in2).then(() => H.forEach((h) => (h.hidup = false)));
      // batunya berjatuhan susul-menyusul di sekitarnya
      for (let i = 0; i < 9; i++) void g.wait(0.55 + i * 0.075).then(() => { const a = rnd(0, 6.28), r = rnd(1.3, 3.2); debu(g, v(D.x + Math.cos(a) * r, 0.05, D.z - 0.8 + Math.sin(a) * r * 0.7), 2, 0.3, 0.6); g.sound.play("batu", rnd(0.25, 0.6)); });
    }
  });
  lepasFisika = false; geser.set(0, 0, 0); laju.set(0, 0, 0); naik = 0; d.scale = 1; d.squash = tekan = 0.06; vTekan = 8; condong = 0; KAKU.k = 70; KAKU.c = 9; d.flash(1, 1, 1, 0); d.play(d.punya("land") ? "land" : "windup", { restart: true }); g.sound.play("land"); g.sound.play("banting", 0.9); g.sound.play("heavy"); g.hitstop(0.07); g.shake(0.95); g.punch(0.08, 0.006, 0.35); g.fx.dustRing(D, 1.6, 30); debu(g, D, 30, 1.5, 1.7); daun(g, D.clone().setY(0.15), 34, 1.8); serbuk(g, D.clone().setY(0.1), 40, [EMAS, KREM, w.panas], 4.5, { sebar: [1.1, 0.05, 0.7], arah: v(0, 0.6, 0), kerucut: 0.8, gores: 0.5, naik: -2 }); await g.wait(0.34);

  /* d) Mengaum bebas di tengah puing kartunya. Puing itu tetap tergeletak setelah adegan selesai, lalu hangus sendiri */
  d.play("roar", { restart: true }); g.sound.play(w.suara); gemetar = 0.35; hentak(0, 0, 0.5, -1.6); g.rumble(0.22); g.shake(0.35); g.shockwave(d.center, 0.035, 0.7); riak(g, D.clone(), 6, w.inti, 0.8, 1.1); daun(g, D.clone().add(v(0, 0.6, 0.8)), 24, 2.6); g.popup(d.at(0, d.height + 0.3), "LEPAS", "miss"); await g.wait(0.45); g.rumble(0); gemetar = 0; await g.wait(0.42); d.shakeX = 0; lion.visible = raka.visible = true; g.sound.music(true);
  A.sisakanKartu(); pulihkan(g); g.fx.run(9, () => { if (bekas === A && !K.grup.visible) { A.buang(); bekas = undefined; } }); return false;
}

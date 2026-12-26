/** Pamungkas Merakara, Kitab Seribu Mata. Ekornya tumbuh setinggi candi selama pemain menahan, lalu lembarnya menjilid diri mengurung lawan. */
import * as THREE from "three";
import { ease, F, P, flinch, gloom, knock, rnd, runes, shot, v, type Adegan } from "./panggung";
import { percik, segel, serpih } from "./tinta";
import { CINCIN, Cermin, KitabLontar, LIDI, LembarHidup, SEBAR, prabha } from "./kitab";

const UNGU = "#a55cff", MUDA = "#e6c8ff";
const CAHAYA = ["#ffffff", MUDA, UNGU];
const jepit = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const halus = (x: number) => { const k = jepit(x); return k * k * (3 - 2 * k); };
/** isi tahanan saat lingkar ke-j mulai mekar, dan saat matanya terbuka. */
const MEKAR = [0, 0, 0.16, 0.38, 0.6], MELEK = [0.05, 0.2, 0.36, 0.56, 0.77];

export const kitabSeribuMata: Adegan = async (g, a, d, hit) => {
  const depan = F(d), awalKamera = g.post.vig;
  // cahaya buff lawan dipadamkan: di adegan gelap warnanya menelan seluruh badannya
  d.setAura("#2fe0c4", 0); void g.tween(0.3, (k) => d.rim(0.24, 0.12, 0.5, 0.5 * k));

  /* ---------- 1. gelap: tinta merembes, tetesnya naik ---------- */
  void gloom(g, 1, 0.7, "#3b2a86");
  g.post.vig = 0.8;
  g.sound.play("rumble", 2.4); g.sound.play("tinta"); g.sound.play("charge", 1.1); g.rumble(0.35);
  const cermin = new Cermin(g, v(0, 0, 0), 12.5), pusat = cermin.u.pusat.value as THREE.Vector3;
  void g.tween(1.7, (k) => (cermin.u.R.value = 12.5 * k), ease.out);
  let naik = 1;
  const tetes = g.fx.run(60, (_k, _dt, t) => {
    cermin.u.t.value = t;
    const tx = rnd(-6, 6), tz = rnd(-6, 6);
    if (naik > 0 && Math.random() < 0.75 * naik && Math.hypot(tx - g.camera.position.x, tz - g.camera.position.z) > 3) g.fx.emit({ n: 2, pos: v(tx, 0.05, tz), dir: v(0, 1, 0), cone: 0.12, speed: [0.5, 1.8], drag: 0.2, gravity: -0.7, life: [1.1, 2.4], size: [0.09, 0.02], colors: Math.random() < 0.3 ? CAHAYA : ["#5a34b8", "#2c1766"], gain: 1.8 });
  });
  a.play("windup"); a.setAura(UNGU, 0.5);
  g.fx.light(P(a, 2.4, 1.2, 2.2), "#cdb6ff", 24, 1.1, { hold: true, dist: 8 });
  g.cam.cut((t) => shot(P(a, 3.3 - t * 0.55, 1.35 - t * 0.2, 0.7 + t * 0.25), a.at(0.15, 1.55 + t * 0.22), 38, { range: 4, bokeh: 4, roll: -7 + t * 5 }));
  await g.wait(0.72);
  g.vfx.star(a.at(0.55, 2.35), 1.6, "tinta", 0.22); g.sound.play("aksara", 3);
  await g.wait(0.24);

  /* ---------- 2. ekor raksasa ---------- */
  const N = CINCIN.reduce((s, c) => s + c.n, 0), L = new LembarHidup(g, N), Z = a.home.z + 1.35;
  const daun = CINCIN.flatMap((c, j) => Array.from({ length: c.n }, (_, i) => ({ j, w: ((i / (c.n - 1)) * 2 - 1) * SEBAR, s: c.s, f: Math.sin(i * 12.9 + j * 4.1) * 3.14 })));
  const mulai = CINCIN.map(() => -1), melek = CINCIN.map(() => -1);
  let jam = 0, isi = 0, layu = 0, mode: "ekor" | "alir" | "sebar" = "ekor", tAlir = 0, tSebar = 0, riuh = 0;
  const cahaya = { v: 0 }; let tepi = 0, halo: ReturnType<typeof prabha> | undefined;
  // alir: tiap lembar punya tujuan di halaman
  const kitabZ = d.home.z - depan * 1.95;
  let kit: KitabLontar | undefined;
  const tiba = (s: number) => 0.52 + 0.98 * Math.pow(s / (LIDI * 2), 0.72); // makin lama makin rapat
  const dari = daun.map(() => v(0, 0, 0)), p = v(0, 0, 0), q = v(0, 0, 0), arah = v(0, 0, 0), hadap = v(0, 0, 0), tujuan = daun.map((_, i) => i % (LIDI * 2));
  const terbang = daun.map((_, i) => ({ w: i * 2.39996, r: 2.2 + ((i * 7) % 11) * 0.62, y: 1.4 + ((i * 5) % 9) * 0.55, jt: 0.55 + ((i * 3) % 7) * 0.09 }));
  const ekor = g.fx.run(60, (_k, dt, t) => {
    jam = t; cahaya.v += ((melek.filter((m) => m >= 0).length / 5) * (1 - layu) - cahaya.v) * Math.min(1, dt * 6);
    pusat.set(a.pos.x, a.pos.y + 1.05, Z);
    const luar = mulai.reduce((n, m, j) => (m >= 0 ? j : n), -1);
    tepi += ((luar < 0 ? 0 : (CINCIN[luar].r + 0.45) / 8.5 - 0.035) / 0.86 - tepi) * Math.min(1, dt * 9);
    if (halo?.o && mode === "ekor") halo.o.position.set(pusat.x, pusat.y, Z + 0.15 + Math.max(0, luar) * 0.2);
    daun.forEach((l, i) => {
      const c = CINCIN[l.j];
      if (mode === "ekor") {
        if (mulai[l.j] < 0) { L.sembunyi(i); return; }
        const u = Math.abs(l.w) / SEBAR, tk = (t - mulai[l.j] - u * 0.16) / 0.62, b = tk <= 0 ? 0 : tk >= 1 ? 1 : ease.back(tk), m = halus((t - (melek[l.j] < 0 ? 1e9 : melek[l.j]) - u * 0.3 - (Math.sin(l.f * 9) + 1) * 0.04) / 0.16);
        // napas pelan, plus getar ekor merak yang merambat dari tengah ke tepi
        const napas = Math.sin(t * 1.5 - l.j * 0.7 + l.w) * 0.05, getar = Math.sin(t * 34 - l.j * 1.9 + i * 0.8) * 0.007 * riuh;
        const w = l.w * (0.12 + 0.88 * b) + getar + Math.sin(t * 0.9 + l.j) * 0.012, r = (c.r + napas) * (0.3 + 0.7 * b) * (1 - layu * 0.5);
        arah.set(Math.sin(w), Math.cos(w), 0); p.copy(pusat).addScaledVector(arah, r); p.z += l.j * 0.2 - Math.sin(u * 1.5) * 0.12 * l.j;
        hadap.set(-Math.sin(w) * 0.32, -Math.cos(w) * 0.2 - 0.05, -1);
        L.taruh(i, p, arah, hadap, l.s * jepit(b * 1.3)); L.sifat(i, 0.012 + 0.02 * riuh, l.f, -0.1 - 0.05 * l.j * (1 - b), layu); L.mata(i, m);
        dari[i].copy(p);
        return;
      }
      if (mode === "alir") { // meluncur dalam arus melengkung lalu masuk ke halaman
        const s = tujuan[i], T = tiba(s) - ((Math.floor(i / (LIDI * 2)) * 0.05) % 0.2), D = 0.62, k = (t - tAlir - (T - D)) / D;
        if (k >= 1 || !kit) { L.sembunyi(i); return; }
        const e = halus(k) * 0.35 + jepit(k) ** 2 * 0.65, sd = s % 2 ? -1 : 1, A = dari[i], B = kit.tempat(s % 2, Math.floor(s / 2)); B.x -= sd * 0.95;
        // menyapu ke samping, berbelok, lalu menyorong mendatar dari sisi luar halaman seperti laci
        const cx = sd * (4.6 + (i % 4) * 0.35), cy = 1.2 + (i % 7) * 0.7, cz = 1.4, bx = B.x + sd * 6.2, by = B.y + ((i % 3) - 1) * 0.35, bz = B.z + 1.5;
        const di = (x: number, o: THREE.Vector3) => { const n = 1 - x, a1 = n * n * n, a2 = 3 * n * n * x, a3 = 3 * n * x * x, a4 = x * x * x; return o.set(a1 * A.x + a2 * cx + a3 * bx + a4 * B.x, a1 * A.y + a2 * cy + a3 * by + a4 * B.y, a1 * A.z + a2 * cz + a3 * bz + a4 * B.z); };
        di(Math.min(e, 0.97), p); di(Math.min(1, e + 0.03), q); arah.subVectors(q, p); di(e, p);
        const masuk = halus((k - 0.6) / 0.34);
        arah.normalize(); hadap.set(Math.sin(k * 7 + i) * (1 - masuk), Math.cos(k * 7 + i) * (1 - masuk) + 0.12, 0.25 + masuk * 1.5);
        L.taruh(i, p, arah, hadap, (l.s + (1.7 - l.s) * jepit(k)) * jepit((p.distanceTo(g.camera.position) - 2.2) * 0.45) ); L.sifat(i, 0.07 * (1 - masuk), l.f, -0.1); L.mata(i, 1);
        return;
      }
      // sebar: terlempar keluar, lalu jatuh melayang seperti daun
      const h = terbang[i], sisa = i % 5 < 2, e = 1 - Math.exp(-tSebar * 3.2), jatuh = Math.max(0, tSebar - 0.3), ayun = jatuh * (2.3 + (i % 3) * 0.35) + i;
      const y = Math.max(0.06, 1.8 + h.y * e - jatuh * (1.75 + (i % 4) * 0.3) - Math.abs(Math.sin(ayun)) * 0.35), lantai = y <= 0.07, miring = lantai ? 0 : Math.cos(ayun);
      p.set(Math.cos(h.w) * (0.6 + h.r * e) + (lantai ? 0 : Math.sin(ayun) * 0.55), y, d.home.z + Math.sin(h.w) * (0.6 + h.r * e));
      arah.set(Math.cos(h.w + tSebar * 0.6), miring * 0.35, Math.sin(h.w + tSebar * 0.6)); hadap.set(miring * 1.1, lantai ? 1 : 0.55, lantai ? 0 : 0.5 + Math.sin(ayun * 0.7) * 0.5);
      L.taruh(i, p, arah, hadap, 1.05); L.sifat(i, lantai ? 0.004 : 0.05, l.f, lantai ? 0.03 : -0.26 * miring, sisa ? jepit((tSebar - 2.8 - (i % 7) * 0.09) / 0.8) : jepit((tSebar - 0.35 - (i % 7) * 0.05) / 0.55)); L.mata(i, jepit(1 - tSebar * 1.4));
    });
    L.kirim(t);
    const cin = cermin.u.cin.value as THREE.Vector4[];
    CINCIN.forEach((c, j) => { const b = mode !== "ekor" || mulai[j] < 0 ? 0 : ease.back(jepit((t - mulai[j] - 0.06) / 0.62)); cin[j].set(c.r * (0.3 + 0.7 * b) * (b > 0 ? 1 : 0), SEBAR * (0.12 + 0.88 * b), c.n, melek[j] < 0 ? 0 : halus((t - melek[j]) / 0.3) * (1 - layu)); });
  }, undefined, () => { L.buang(); cermin.buang(); });
  const buka = (j: number) => { if (mulai[j] < 0) { mulai[j] = jam; g.sound.play("whoosh"); } };
  const pandang = (j: number) => { if (melek[j] >= 0) return; buka(j); melek[j] = jam; g.sound.play("cincin", j); g.shake(0.16 + j * 0.05); g.punch(0.05 + j * 0.018, 0.005 + j * 0.002, 0.3); cermin.riak(a.pos, 0.5 + j * 0.12); g.vfx.ripple(pusat.clone(), 5 + j * 2.4, 0.03 + j * 0.008, 0.6); riuh = 1; };

  a.play("mekar"); g.sound.play("merak"); g.sound.play("kertas", 1); g.sound.play("dash");
  g.flash(MUDA, 0.5, 0.3); g.shake(0.5); a.setAura(UNGU, 0.35); g.rumble(0.15);
  g.store.set({ card: null });
  serpih(g, a.at(-0.4, 1.4), 26, 6); cermin.riak(a.pos, 1);
  halo = prabha(g, v(a.home.x, 2.4, Z + 1.3), 60, () => tepi, () => (0.25 + 0.95 * cahaya.v) * (1 - layu));
  g.fx.light(() => pusat.clone().add(v(1.6, 1.2, -4.6)), "#d9c8ff", 26, 9, { hold: true, dist: 14 });
  buka(0); void g.wait(0.12).then(() => buka(1));
  const y0 = a.pos.y; let angkat = 0, mundur = 0; void g.tween(1.1, (k) => (angkat = k), ease.io);
  const melayang = g.fx.run(60, (_k, _dt, t) => { a.pos.y = y0 + angkat * (1.15 + 0.55 * mundur + Math.sin(t * 2) * 0.07); });
  // kamera mundur seiring isi tahanan: makin ditahan, makin besar yang terlihat
  const lebar = g.fx.run(60, (_k, dt) => { mundur += (halus(isi * 1.08) - mundur) * (1 - Math.exp(-dt * 5)); });
  g.cam.cut((t) => { const m = mundur, k = Math.min(1, t * 0.25); return shot(v(0.55 - m * 0.2, 1.05 - m * 0.5, a.home.z - 4.4 + k * 0.3 - m * 1.1), v(a.home.x, 2.3 + m * 0.75, a.home.z), 50 + m * 16, { range: 14, bokeh: 1.2, roll: 3 - m * 3 }); });
  await g.wait(0.55);
  a.play("tulis"); d.play("guard");

  const { isi: tahan, hasil } = g.tangkas.tahan(4.2);
  const baca = g.fx.run(60, (_k, dt) => {
    isi += (Math.min(1, tahan.k * 1.12) - isi) * Math.min(1, dt * 10); riuh += ((tahan.pegang ? 0.45 + isi * 0.55 : 0.15) - riuh) * Math.min(1, dt * 3);
    for (let j = 0; j < 5; j++) { if (tahan.k > MEKAR[j] && tahan.pegang) buka(j); if (tahan.k > MELEK[j]) pandang(j); }
    g.rumble(0.12 + isi * 0.75);
    if (tahan.pegang && Math.random() < 0.6) g.fx.gather(pusat, 2, 5.5 + isi * 3, CAHAYA, 0.1);
  });
  const isian = await hasil, kuat = isian === "perfect" ? 1.15 : isian === "good" ? 1 : 0.85;
  g.fx.stop(baca);

  /* ---------- 3. seribu mata menatap ---------- */
  // dari belakang lawan: baru di sini kelihatan sebesar apa ekornya
  g.cam.cut((t) => shot(v(2.5 - t * 0.25, 4.9, d.home.z - depan * (9.1 - t * 0.7)), v(0.1, 4.85, a.home.z), 43, { range: 16, bokeh: 0.8, roll: -1.5 + t }));
  for (let j = 0; j < 5; j++) if (melek[j] < 0) { pandang(j); isi = Math.max(isi, (j + 1) / 5); await g.wait(0.07); }
  isi = 1; g.rumble(0); g.sound.redam(3.2); g.sound.play("tatap"); riuh = 0;
  void g.tween(0.22, (k) => { (L.u.lihat.value as THREE.Vector2).set(0, -k); L.u.fokus.value = k; L.u.nyala.value = 1.5 + k * 1.1; }, ease.out);
  g.flash(isian === "perfect" ? "#fff0d0" : MUDA, 0.4, 0.16); g.hitstop(0.06); void g.tween(0.3, (k) => (g.post.sat = 1.1 - 0.35 * k));
  await g.wait(0.62);
  // lawan disorot ribuan mata: mundur selangkah
  g.cam.cut((t) => shot(P(d, 4.3 - t * 0.7, 1.0 - t * 0.15, 0.85), d.at(0.1, 1.85), 41, { range: 3.6, bokeh: 4, roll: -4 + t * 3 }));
  // kameranya berdiri di tempat ekor raksasa, jadi ekornya tidak ikut difoto
  L.mesh.visible = false; if (halo.o) halo.o.visible = false;
  d.play("windup"); d.rim(0.42, 0.2, 0.9, 0.9); g.sound.play("growl"); g.rumble(0.25);
  g.fx.light(P(d, 3.2, 0, 2.6), "#b58cff", 34, 0.9, { hold: true, dist: 10 });
  void g.tween(0.5, (k) => { d.pos.z = d.home.z - depan * 0.35 * k; }, ease.out);
  await g.wait(0.52);

  /* ---------- 4. kitab tersusun mengurungnya ---------- */
  g.post.sat = 1.1; g.fx.stop(melayang); g.fx.stop(lebar);
  kit = new KitabLontar(g, v(0, 2.5, kitabZ));
  const K = kit; K.sudut = 0.05;
  const pandu = g.fx.run(60, (_k, _dt, t) => K.waktu(t));
  // Merakara pindah ke atas kitab, menggerakkan sayapnya seperti dalang
  a.pos.set(0, 4.55, kitabZ - depan * 0.75); a.facing = depan > 0 ? 0 : Math.PI; a.play("tulis"); a.setAura(UNGU, 0.45);
  const dalang = g.fx.run(60, (_k, _dt, t) => { a.pos.y = 4.55 + Math.sin(t * 2.4) * 0.08; });
  let maju = 0;
  g.cam.cut((t) => shot(v(1.9 - t * 0.35 - maju * 0.9, 1.0 + maju * 0.25, d.home.z + depan * (8.6 - t * 0.25 - maju * 2.7)), v(0, 3.15 - maju * 0.45, d.home.z), 50 + maju * 13, { range: 11, bokeh: 1.5, roll: -4 + t * 1.6 }));
  g.rumble(0.3); cermin.u.bukuZ.value = kitabZ;
  L.mesh.visible = true; if (halo.o) halo.o.visible = true;
  mode = "alir"; tAlir = jam; g.sound.play("dash");
  for (const i of [0, 1]) { const sd = i ? -1 : 1, kaki = v(sd * 1.9, 0, kitabZ); void K.papan(i, 0.26).then(() => { g.sound.play("papan"); g.shake(0.5); g.hitstop(0.04); }); g.sound.play("tinta"); percik(g, kaki, 26, 9); g.fx.dustRing(kaki, 1.5, 16, ["#3a2a70", "#241a48", "#151028"]); cermin.riak(kaki, 0.8); await g.wait(0.2); }
  d.play("guard"); d.pos.copy(d.home);
  void g.tween(0.3, (k) => (cermin.u.buku.value = k));
  const total = LIDI * 2;
  for (let s = 0; s < total;) {
    while (s < total && jam - tAlir >= tiba(s)) { K.lidi(s % 2, Math.floor(s / 2)); g.sound.play("lidi", s / total); if (s % 3 === 0) g.fx.sparks(K.tempat(s % 2, Math.floor(s / 2)), 3, 3, ["#fff3cf", "#f0d79a", UNGU]); s++; }
    await g.wait(0.012);
  }
  g.fx.stop(halo); g.sound.play("papan"); g.shake(0.35);
  // dua matanya membuka lalu turun menatap badak
  g.sound.play("cincin", 4); g.fx.light(v(0, 3.2, kitabZ + depan * 2.4), "#ffd9a8", 34, 2.6, { hold: true, dist: 10 });
  void g.tween(0.26, (k) => K.mata(k, 0, 0, 0, 1 + k * 0.5), ease.back).then(() => g.tween(0.18, (k) => K.mata(1, 0.75 * k, -0.9 * k, k, 1.5 + k * 0.5), ease.out));
  await g.wait(0.36);

  /* ---------- 5. mengatup ---------- */
  const LAMA = 1.35, tutup = g.ring("serang", LAMA);
  g.sound.play("derit", LAMA); g.sound.play("growl");
  const jepitan = g.fx.run(LAMA, (k) => {
    // tertahan di tengah jalan: badaknya melawan, halamannya bergetar
    maju = halus(k); K.sudut = 0.05 + 0.3 * halus(k * 1.35) + (k > 0.55 ? Math.sin(k * 70) * 0.006 * (k - 0.55) * 4 : 0) + 0.09 * halus((k - 0.7) / 0.3);
    d.shakeX = Math.sin(k * 90) * 0.05 * k; g.rumble(0.3 + k * 0.9); g.post.vig = 0.8 + k * 0.25;
    if (Math.random() < 0.3 + k * 0.5) g.fx.gather(d.at(0.2, 1.4), 2, 4.5, ["#fff3cf", UNGU, MUDA], 0.09);
  });
  const hasilTutup = await tutup, mul = kuat * (hasilTutup === "perfect" ? 1.2 : hasilTutup === "good" ? 1.05 : 0.95), c = d.at(0.2, 1.3);
  g.fx.stop(jepitan); d.shakeX = 0; g.post.lines = 0;
  // bantingan dilihat dari samping, supaya dua sampulnya terlihat bertemu
  let pukul = 0;
  g.cam.cut((t) => shot(v(6.9 - pukul * 0.6, 1.25, d.home.z + depan * (5.4 - pukul * 0.7)), v(0.2, 2.35, kitabZ + depan * 1.9), 47, { range: 12, bokeh: 1.2, roll: 5 - t * 2 }));
  const s0 = K.sudut; g.rumble(0); g.sound.play("whoosh");
  await g.tween(0.15, (k) => (K.sudut = s0 + (1 - s0) * k * k * k));
  K.sudut = 1; d.visible = false;
  g.sound.redam(1.5); g.sound.play("banting");
  g.shake(1.15); g.hitstop(0.13); g.punch(0.22, 0.026, 0.5); g.shockwave(v(0.6, 2.4, kitabZ + depan * 3), 0.016, 0.6);
  void g.impact(2);
  void g.tween(0.35, (k) => (pukul = k), ease.out);
  const sela = v(0, 2.4, kitabZ + depan * 4);
  for (let i = 0; i < 7; i++) percik(g, v(0, 0.3 + i * 0.72, sela.z), 16, 15, v(rnd(-0.22, 0.22), rnd(-0.05, 0.35), depan)); // tinta menyembur dari sela halaman
  for (const sd of [-1, 1]) g.fx.dustRing(v(sd * 1.6, 0, kitabZ + depan * 2), 1.7, 34, ["#6a5a94", "#43366c", "#251c40"]);
  g.vfx.star(sela, 6, "tinta", 0.09); g.vfx.dome(sela, 5.5, "tinta", 0.4);
  serpih(g, sela, 26, 9); g.fx.ring(v(0, 0, kitabZ + depan * 2), UNGU, 9, 0.7, 1.1); cermin.riak(v(0, 0, kitabZ + depan * 2), 1.6); g.fx.debris(d.pos, 16, 7, [0.06, 0.3]);
  hit(0.5, false, mul);
  g.slow(0.35, 0.45);
  cermin.u.buku.value = 0;
  await g.wait(0.5);

  /* ---------- 6. hening, lalu disegel ---------- */
  g.fx.stop(dalang); a.play("leap");
  g.cam.cut((t) => shot(v(6.2 - t * 0.4, 0.55, d.home.z + depan * (5.6 - t * 0.3)), v(0.1, 3.75 + t * 0.08, kitabZ + depan * 1.8), 57, { range: 12, bokeh: 1.4, roll: -5 + t * 3 }));
  const atas = v(0, 4.95, kitabZ + depan * 1.75), mula = atas.clone().add(v(0, 3.4, -depan * 0.8));
  a.facing = depan > 0 ? 0.9 : Math.PI + 0.9;
  await g.tween(0.34, (k) => a.pos.lerpVectors(mula, atas, k), ease.in2);
  a.play("idle"); a.squash = 0.28; void g.tween(0.25, (k) => (a.squash = 0.28 * (1 - k)), ease.out);
  segel(g, K.sampul, 2.3, 6); K.ikat(0.26);
  g.sound.play("papan"); g.sound.play("guard"); g.shake(0.65); g.hitstop(0.09); g.punch(0.16, 0.012, 0.3);
  g.vfx.star(v(1.1, 2.5, kitabZ + depan * 1.85), 3.6, "emas", 0.24); g.fx.sparks(v(1.1, 2.5, kitabZ + depan * 1.85), 40, 8, ["#fff3c0", "#ff8a6a", "#c62a34"]);
  hit(0.12, false, mul);
  await g.wait(0.42);
  // cahaya mendesak keluar dari sela halaman, ekornya mekar di puncak kitab
  a.play("mekar"); g.sound.play("merak"); g.sound.play("charge", 0.62);
  g.fx.light(v(0, 2.6, kitabZ + depan * 4.6), "#b88aff", 120, 0.8, { hold: true, dist: 13 });
  await g.tween(0.66, (k) => { K.bocor(k); K.o.position.x = Math.sin(k * 90) * 0.035 * k; K.o.scale.set(1 + k * k * 0.05, 1, 1); g.rumble(k * 1.3); a.pos.y = atas.y + Math.sin(k * 60) * 0.03 * k; });

  /* ---------- 7. meledak ---------- */
  g.sound.play("tatap"); g.hitstop(0.12); g.flash("#f4e8ff", 1, 0.26);
  g.fx.stop(pandu); K.buang(); kit = undefined; d.visible = true; d.pos.copy(d.home);
  mode = "sebar"; tSebar = 0; L.u.siang.value = 1; void g.tween(4.6, (k) => (tSebar = k * 4.6));
  naik = 0; g.rumble(0);
  g.sound.redam(1.1); g.sound.play("banting"); g.sound.play("kertas", 1);
  let dorong = 0; void g.tween(0.6, (k) => (dorong = k), ease.out);
  g.cam.cut((t) => g.orbit(v(0.2, 2.1 - dorong * 0.4, d.home.z * 0.62), 42 + t * 5, 8 + t * 1.6, 10.6 + dorong * 2.2 + t * 0.25, 44, { range: 13, bokeh: 1.8, roll: (1 - dorong) * 6 }));
  g.vfx.boom(c, 4.4, "hitam"); g.vfx.star(c, 8, "tinta", 0.32); g.vfx.dome(c, 10, "tinta", 0.9); g.vfx.after(0.12, () => g.vfx.blast(d.at(0.4, 2.8), 4.4, "hitam", 1.1)); g.vfx.after(0.22, () => g.vfx.blast(d.at(-0.3, 1.2), 3.6, "tinta", 0.9));
  g.fx.pillar(d.pos, UNGU, 3.0, 11, 1.5, 2.4); g.fx.light(c, UNGU, 520, 1.3, { dist: 26 }); g.fx.crack(d.pos, 6.5, UNGU, 9, 0.6);
  percik(g, c, 100, 16); serpih(g, c, 70, 10); g.fx.debris(d.pos, 34, 10, [0.08, 0.45]); g.fx.dustRing(d.pos, 3, 54, ["#6a5a94", "#43366c", "#251c40"]);
  g.shake(1.15); g.punch(0.4, 0.03, 0.9); g.shockwave(c, 0.11, 0.9); cermin.riak(d.pos, 1.8);
  void g.tween(1.7, (k) => (cermin.u.pudar.value = k * 1.05));
  hit(0.38, true, mul); flinch(g, d, 2.6); void knock(g, d, 1.2, 1.3);
  // Merakara melayang turun ke tempatnya di antara lembar yang berjatuhan
  a.play("leap"); a.facing = depan > 0 ? 0 : Math.PI;
  const dariAtas = v(-1.6, 5.4, d.home.z + depan * 1.2); a.pos.copy(dariAtas);
  void g.tween(1.75, (k) => { const e = ease.io(k); a.pos.lerpVectors(dariAtas, a.home, e); a.pos.x -= Math.sin(e * Math.PI) * 1.5; a.pos.y += Math.sin(e * Math.PI) * 0.5; if (k > 0.72) a.facing = F(a) > 0 ? 0 : Math.PI; }).then(() => { a.play("idle"); a.pos.copy(a.home); g.fx.dust(a.pos, 8, 0.8); g.sound.play("land"); });
  g.slow(0.3, 0.75);
  await g.wait(1.0);
  void gloom(g, 0, 1.5, "#3b2a86"); void runes(g, 0, 0.5);
  void g.tween(1.1, (k) => (g.post.vig = 1.05 + (Math.min(awalKamera, 0.62) - 1.05) * k));
  d.rim(0, 0, 0, 0);
  await g.wait(1.35);
  g.fx.stop(tetes);
  void g.wait(2.1).then(() => g.fx.stop(ekor));
};

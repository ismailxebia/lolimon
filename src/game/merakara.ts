/** Empat jurus Merakara. Tiap adegan menunggu permainan kecilnya sendiri, dan hasil tangan pemain ikut membentuk gambarnya. */
import * as THREE from "three";
import type { Game } from "./game";
import { ease, ATK, F, P, arc, flinch, gloom, knock, mixv, rnd, runes, shot, v, type Adegan } from "./panggung";
import { POLA } from "./aksara";
import { kitabSeribuMata } from "./pamungkas";
import { Kawanan, aksara, garis, kolam, percik, serpih } from "./tinta";
import { kotak, type Arah } from "./tangkas";

const V = THREE.Vector3;
const TAU = Math.PI * 2;
const UNGU = "#a55cff", MUDA = "#e6c8ff", TUA = "#5a2ad0";
const CAHAYA = ["#ffffff", MUDA, UNGU];

/** titik layar (piksel) ke dunia, di bidang tegak z tertentu. */
const keDunia = (g: Game, x: number, y: number, z: number) => {
  const c = g.camera, p = new V((x / window.innerWidth) * 2 - 1, 1 - (y / window.innerHeight) * 2, 0.5).unproject(c).sub(c.position);
  return c.position.clone().addScaledVector(p, (z - c.position.z) / p.z);
};
/** kembali ke tempat semula dengan satu kepakan. */
const pulang = async (g: Game, a: Actor) => {
  a.facing = F(a) > 0 ? 0 : Math.PI;
  a.play("leap"); g.sound.play("whoosh"); g.vfx.trail(a, 0.45, TUA, 0.07);
  await arc(g, a, a.home.clone(), 1.2, 0.55);
  a.play("idle"); g.fx.dust(a.pos, 8, 0.8); g.sound.play("land");
};
type Actor = Parameters<Adegan>[1];

export const MERAKARA: Record<string, Adegan> = {
  /* ============ GORESAN AKSARA: garis yang ditarik pemain menjadi sabetan ============ */
  async goresan(g, a, d, hit) {
    // 1. tinta berkumpul di ujung jambul
    g.cam.cut((t) => shot(P(a, 3.5 - t * 0.5, 1.5, 1.9), a.at(0.42, 2.12), 31, { range: 2.6, bokeh: 5, roll: -4 }));
    a.play("windup"); a.setAura(UNGU, 1);
    g.sound.play("charge", 0.6); g.sound.play("tinta");
    g.fx.gather(a.at(0.1, 2.9), 46, 2.2, CAHAYA, 0.1);
    g.fx.light(() => a.at(0.4, 2.7), UNGU, 26, 0.8, { hold: true, dist: 7 });
    void gloom(g, 0.72, 0.7, "#4a3a9a");
    await g.wait(0.55);
    // 2. melesat jadi goresan panjang
    g.sound.play("dash"); g.shake(0.3);
    kolam(g, a.pos, 1.5, 3.4, 0.25); percik(g, a.at(0, 0.4), 18, 6);
    a.play("run", { speed: 1.5 });
    g.vfx.trail(a, 0.5, UNGU, 0.035); g.post.lines = 0.6;
    g.cam.cut(() => shot(v(a.pos.x + 5.6, 1.3, a.pos.z - F(a) * 1.4), a.pos.clone().add(v(0, 1.35, F(a) * 0.9)), 36, { range: 5, roll: F(a) * 5 }));
    const p0 = a.pos.clone(), kiri = P(d, 0.4, -3.0, 0.35);
    await g.tween(0.36, (k) => { a.pos.lerpVectors(p0, kiri, k); percik(g, a.at(-0.7, 0.5), 1, 3); }, ease.in2);
    g.post.lines = 0;
    // 3. panggung menulis: badak di tengah, Merakara menunggu di tepi
    const pola = POLA[Math.floor(Math.random() * POLA.length)], zb = d.home.z + F(d) * 1.25;
    g.cam.cut((t) => shot(P(d, 7.2 - Math.min(1, t) * 0.4, 0, 1.75), v(d.home.x, 1.5, d.home.z), 35, { range: 5, bokeh: 3 }));
    a.play("leap");
    let tuju = kiri.clone(), sisi = -1;
    const jaga = g.fx.run(9, (_k, dt) => { a.pos.lerp(tuju, 1 - Math.exp(-dt * 26)); a.facing = Math.atan2(d.pos.x - a.pos.x, d.pos.z - a.pos.z); });
    const titik = (i: number) => { const b = kotak(window.innerWidth, window.innerHeight); return keDunia(g, b.x + pola[i].x * b.s, b.y + pola[i].y * b.s, zb); };
    const tulisan: ReturnType<typeof garis>[] = [];
    const r = await g.tangkas.tulis(pola, 3.6, (i) => {
      const p = titik(i);
      g.vfx.star(p, 1.5, "tinta", 0.2); percik(g, p, 5, 4);
      if (!i) return;
      const q = titik(i - 1), c = mixv(p, q, 0.5);
      tulisan.push(garis(g, q, p, 0.1, 9));
      sisi = p.x > q.x ? 1 : -1;
      g.vfx.ghost(a, UNGU, 0.35); g.vfx.trail(a, 0.2, UNGU, 0.03);
      tuju = P(d, 0.4, sisi * 2.9, Math.max(0.1, p.y - 1.1));
      g.vfx.slash(c, 3.9, Math.atan2(p.y - q.y, p.x - q.x), "hitam", 0.5, i % 2 ? 1 : -1);
      g.sound.play("slash"); g.sound.play("hit");
      flinch(g, d, 0.8); hit(0.13, false); g.shake(0.3); g.hitstop(0.05); g.punch(0.06, 0.006, 0.2);
      percik(g, c, 12, 7, p.clone().sub(q).normalize());
    });
    // 4. mendarat membelakangi lawan; aksaranya menyala di badan badak
    g.fx.stop(jaga);
    const q = r.q, top = q === "perfect", penuh = r.n === pola.length;
    a.pos.copy(P(d, 2.3, 2.15, 0)); a.facing = F(d) > 0 ? 0.35 : Math.PI + 0.35;
    a.play("idle"); g.sound.play("land"); g.fx.dust(a.pos, 8, 0.8); kolam(g, a.pos, 1.1, 2.4, 0.2);
    g.cam.cut((t) => shot(P(d, 8.4 - t * 0.35, 0.2, 0.8), P(d, 1.2, 0.95, 1.6), 38, { range: 7, bokeh: 2.2, roll: -3 }));
    g.sound.play("charge", 0.7);
    void g.tween(0.62, (k) => tulisan.forEach((s) => s.mat.color.set("#b98cff").multiplyScalar(1.4 + k * k * 5)));
    g.fx.gather(d.at(0.6, 1.3), 40, 3, CAHAYA, 0.1);
    await g.wait(0.62);
    // 5. ekor mekar bersamaan dengan ledakan
    a.play("mekar"); g.sound.play("kertas", 1); g.sound.play("merak");
    tulisan.forEach((s) => s.stop());
    const c = d.at(0.5, 1.25), pw = top ? 1.25 : penuh ? 1 : 0.7;
    void g.impact(penuh ? 3 : 1);
    g.sound.play(penuh ? "boom" : "heavy"); g.sound.play("tinta");
    g.vfx.boom(c, 2.3 * pw, "hitam"); g.vfx.star(c, 4.4 * pw, "tinta", 0.28);
    for (let i = 1; i < r.n; i++) { const m = mixv(titik(i - 1), titik(i), 0.5); g.vfx.after(i * 0.05, () => g.vfx.blast(m, 1.8 * pw, i % 2 ? "tinta" : "hitam", 0.6)); }
    percik(g, c, 60, 12); serpih(g, c, 20, 5); kolam(g, d.pos, 2.8 * pw, 5, 0.3);
    g.fx.light(c, UNGU, 170 * pw, 0.6, { dist: 16 }); g.fx.ring(d.pos, MUDA, 5.5 * pw, 0.6, 2.2);
    g.shake(0.9 * pw); g.hitstop(0.12); g.punch(0.24, 0.016, 0.55); g.shockwave(c, 0.06, 0.6);
    flinch(g, d, 1.7 * pw); hit(0.48, true, ATK[q]);
    g.slow(0.35, 0.5); void knock(g, d, 0.8 * pw);
    await g.wait(0.75);
    void gloom(g, 0, 0.9, "#4a3a9a");
    g.cam.cut((t) => g.orbit(v(0.2, 1, 0), 52 - t * 5, 17, 13, 32, { range: 8, bokeh: 3.5 }));
    await pulang(g, a);
    await g.wait(0.4);
  },

  /* ============ HUJAN LONTAR: lembar ekor lepas, lalu menancap di titik yang dibidik ============ */
  async hujan(g, a, d, hit) {
    void gloom(g, 0.6, 0.6, "#5a4aa8");
    // 1. ekor mekar
    g.cam.cut((t) => shot(P(a, 5.4 - t * 0.5, 1.7, 0.6), a.at(0, 1.75), 38, { range: 4, roll: -3 }));
    a.play("mekar"); a.setAura(UNGU, 0.8);
    g.sound.play("kertas", 1); g.sound.play("charge", 0.8);
    g.fx.sigil(a.pos, UNGU, 5.4, 2.4);
    await g.wait(0.7);
    // 2. naik; lembar-lembarnya lepas dan berbaris di udara
    const N = 21, k = new Kawanan(g, N, 1.05), depan = v(0, 0, F(a));
    const siap = (i: number) => { const u = (i / (N - 1)) * 2 - 1, w = u * 1.35, R = 2.6 + (i % 2) * 0.55; return a.home.clone().add(v(Math.sin(w) * R * 1.25, 2.1 + Math.cos(w) * R * 0.78, F(a) * -0.5)); };
    const awal = (i: number) => { const u = ((i / (N - 1)) * 2 - 1) * 1.45; return a.at(-0.5, 1.4).add(v(Math.sin(u) * 1.5, Math.cos(u) * 1.5, 0)); };
    const lembar = Array.from({ length: N }, (_, i) => ({ dari: awal(i), ke: siap(i), t0: 0, dur: 0, lepas: -1, tancap: false, dir: depan.clone(), pos: v(0, 0, 0), mata: 0 }));
    let jam = 0, usai = false;
    const hidup = g.fx.run(30, (_k, _dt, t) => {
      jam = t;
      if (usai) return;
      lembar.forEach((l, i) => {
        if (l.tancap) { k.taruh(i, l.pos, l.dir, v(0, 1, 0.3)); k.mata(i, l.mata); return; }
        if (l.lepas < 0) {
          const q = ease.io(Math.min(1, Math.max(0, t - i * 0.018) / 0.6)), u = ((i / (N - 1)) * 2 - 1) * 1.45, s = v(Math.sin(u), Math.cos(u), 0);
          l.pos.lerpVectors(l.dari, l.ke, q); l.pos.y += Math.sin(t * 2.4 + i) * 0.06 * q;
          k.taruh(i, l.pos, s.lerp(depan, Math.max(0, q * 1.6 - 0.6)), v(0, 1 - q, 0.4 - q)); k.mata(i, q);
          return;
        }
        const q = Math.min(1, (t - l.lepas) / l.dur);
        l.pos.lerpVectors(l.dari, l.ke, q * q); k.taruh(i, l.pos, l.dir, v(0, 1, 0.3)); k.mata(i, 1);
        if (Math.random() < 0.6) g.fx.emit({ n: 1, pos: l.pos, spread: 0.05, speed: [0, 0.4], life: [0.2, 0.45], size: [0.12, 0.03], colors: CAHAYA, gain: 2.4 });
        if (q >= 1) l.tancap = true;
      });
      k.kirim();
    }, undefined, () => k.buang());
    const tembak = async (i: number, ke: THREE.Vector3, dur: number) => {
      const l = lembar[i]; l.dari = l.pos.clone(); l.dir = ke.clone().sub(l.dari).normalize(); l.ke = ke.clone().addScaledVector(l.dir, -0.35); l.lepas = jam; l.dur = dur;
      g.sound.play("whoosh"); await g.wait(dur);
    };
    a.play("leap"); g.sound.play("merak"); g.fx.ring(a.pos, MUDA, 4.6, 0.6, 2); serpih(g, a.at(-0.4, 1.8), 26, 4.5);
    const p0 = a.pos.clone(), atas = P(a, 0.2, 0, 1.15);
    void g.tween(0.7, (q) => a.pos.lerpVectors(p0, atas, q), ease.out);
    const naik = g.fx.run(30, (_k, _dt, t) => { if (t > 0.7) a.pos.y = atas.y + Math.sin(t * 2.6) * 0.07; });
    g.cam.cut((t) => shot(P(a, -5.6 + t * 0.3, 3.6, 2.2), P(a, 2.6, -0.5, 2.1), 50, { range: 11, bokeh: 1.8, roll: 2 }));
    await g.wait(0.95);
    // 3. membidik: badak dari depan, retakan batunya menyala bergantian
    d.play("guard"); g.sound.play("growl");
    g.cam.cut((t) => shot(P(d, 5.7 - t * 0.1, 1.7 - t * 0.22, 1.7), d.at(0.2, 1.35), 36, { range: 4.5, bokeh: 3 }));
    const lemah: [number, number, number][] = [[1.0, 2.0, 0.6], [1.35, 0.95, -0.55], [0.5, 2.3, -0.35], [1.2, 0.75, 0.75], [1.45, 1.6, -0.1]];
    const tepat: number[] = [];
    const r = await g.tangkas.bidik(lemah.map((l) => () => d.at(...([l[0], l[1], l[2]] as const))), 0.5, 1.05, (i, ok) => {
      const n = 4 + i * 3, p = d.at(...lemah[i]);
      if (!ok) { void tembak(n, p.clone().add(v(i % 2 ? 1.9 : -1.9, -p.y + 0.1, -F(d) * 1.4)), 0.24).then(() => { g.sound.play("spike", 0.3); g.fx.dust(lembar[n].pos, 5, 0.7); }); return; }
      void tembak(n, p, 0.13).then(() => {
        tepat.push(n);
        g.sound.play("hit"); g.vfx.star(p, 2.4, "tinta", 0.22); g.vfx.blast(p, 1.3, "hitam", 0.5); percik(g, p, 14, 7);
        g.fx.debris(p, 5, 4, [0.06, 0.2], 0.6); flinch(g, d, 0.9); hit(0.11, false, 1.1); g.shake(0.32); g.hitstop(0.05);
      });
    });
    await g.wait(0.2);
    // 4. sisanya turun serentak
    a.play("strike", { restart: true }); g.sound.play("kertas", 1);
    g.cam.cut((t) => shot(v(6.3 - t * 0.3, 2.5, d.home.z + F(d) * 4.4), v(0, 1.35, d.home.z + F(d) * 0.4), 42, { range: 7, roll: 5 }));
    g.post.lines = 0.35; g.rumble(1.2);
    const sisa = lembar.map((_, i) => i).filter((i) => lembar[i].lepas < 0), tiap = Math.floor(sisa.length / 4);
    for (let j = 0; j < sisa.length; j++) {
      const w = rnd(0, TAU), R = rnd(0.2, 1.5), ke = v(Math.cos(w) * R, rnd(0.1, 1.7) * (R < 0.8 ? 1 : 0.2), d.home.z + Math.sin(w) * R);
      void tembak(sisa[j], ke, 0.2).then(() => {
        g.sound.play("spike", 0.4 + Math.random() * 0.4); g.fx.sparks(ke, 6, 6, CAHAYA); g.vfx.star(ke, 1.2, "tinta", 0.16); g.shake(0.14);
        if (j % tiap === tiap - 1) { flinch(g, d, 0.8); hit(0.05); }
      });
      await g.wait(0.05);
    }
    await g.wait(0.36);
    g.post.lines = 0; g.rumble(0);
    // 5. mata di tiap lembar terbuka, lalu meledak berantai
    g.cam.cut((t) => shot(P(d, 4.9 - t * 0.5, -1.7, 0.8), d.at(0.2, 1.3), 38, { range: 4, roll: -4 }));
    d.play("hurt"); lembar.forEach((l) => (l.mata = 0));
    for (let i = 0; i < N; i++) { lembar[i].mata = 1; if (i % 4 === 0) g.sound.play("aksara", (i / 4) % 4); await g.wait(0.022); }
    g.sound.play("charge", 0.35); await g.wait(0.24);
    const q = r.q, c = d.at(0.3, 1.2), pw = 0.8 + r.n * 0.09;
    for (const i of tepat) { const p = lembar[i].pos.clone(); g.vfx.blast(p, 2, "tinta", 0.6); g.vfx.star(p, 2.6, "tinta", 0.22); g.sound.play("hit"); g.shake(0.3); await g.wait(0.06); }
    usai = true; g.fx.stop(hidup);
    g.cam.cut((t) => shot(v(5.6 + t * 0.2, 2.0, d.home.z + F(d) * 5.6), v(0, 1.35, d.home.z + F(d) * 0.5), 42, { range: 8, bokeh: 2, roll: 4 }));
    void g.impact(2); g.sound.play("boom"); g.sound.play("tinta");
    g.vfx.boom(c, 2.7 * pw, "hitam"); g.vfx.star(c, 5 * pw, "tinta", 0.28);
    lembar.forEach((l, i) => { if (i % 3 === 0) g.vfx.after(rnd(0, 0.25), () => g.vfx.blast(l.pos, rnd(1.1, 1.9), i % 2 ? "tinta" : "hitam", 0.6)); });
    serpih(g, c, 46, 8); percik(g, c, 50, 12); kolam(g, d.pos, 3.2, 5, 0.3);
    g.fx.light(c, UNGU, 220, 0.7, { dist: 18 }); g.fx.ring(d.pos, MUDA, 6, 0.7, 2.2); g.fx.dustRing(d.pos, 1.6, 30, ["#5a4a78", "#3a3058", "#241c36"]);
    g.shake(0.95); g.hitstop(0.12); g.punch(0.3, 0.02, 0.6); g.shockwave(c, 0.07, 0.7);
    flinch(g, d, 1.8); hit(0.25, true, ATK[q]);
    g.slow(0.35, 0.5); void knock(g, d, 0.8);
    await g.wait(0.75);
    g.fx.stop(naik); void gloom(g, 0, 1, "#5a4aa8");
    g.cam.cut((t) => g.orbit(v(0.1, 1.1, 0), 50 - t * 4, 16, 13, 32, { range: 8 }));
    await pulang(g, a);
    await g.wait(0.35);
  },

  /* ============ BACA POLA: urutan aksara di atas lawan, dihafal lalu diulang ============ */
  async pola(g, a, d) {
    void gloom(g, 0.8, 0.6, "#4a3aa0"); void runes(g, 1.5, 0.7, UNGU);
    g.cam.cut((t) => shot(P(a, 5.2 - t * 0.45, -1.4, 0.55), a.at(0, 1.8), 38, { range: 3.6, roll: 3 }));
    a.play("mekar"); a.setAura(UNGU, 0.8);
    g.sound.play("kertas", 1); g.sound.play("charge", 0.7);
    g.fx.sigil(a.pos, UNGU, 5.6, 2.8); kolam(g, a.pos, 2.2, 7, 0.7);
    g.fx.gather(a.at(-0.3, 1.8), 40, 3, CAHAYA, 0.1);
    await g.wait(0.8);
    a.play("tulis"); g.store.set({ card: null });
    // dari balik ekor yang mekar: badak di antara aksara yang melayang
    g.cam.cut((t) => shot(P(a, -4.6 + t * 0.08, 2.5, 2.9), v(-0.15, 0.62, d.home.z * 0.72), 45, { range: 12, bokeh: 1.5 }));
    const di = (p: Arah) => d.at(0.4, 1.6).add([v(0, 1.75, 0), v(2.3, 0.2, 0), v(0, -0.3, 1.3), v(-2.3, 0.2, 0)][p]);
    g.fx.sigil(d.pos, TUA, 5.5, 6.2, 1.5);
    const r = await g.tangkas.ingat(4, (_i, p) => {
      aksara(g, p, di(p), 1.25, 0.6, "#c08cff", 2.6); g.fx.sparks(di(p), 8, 3, CAHAYA); g.vfx.ripple(di(p), 2.4, 0.03, 0.4);
    }, (_i, p, ok) => {
      const p0 = di(p);
      if (!ok) { g.fx.sparks(p0, 16, 6, ["#ff8a8a", "#a8203a"]); aksara(g, p, p0, 1.2, 0.4, "#ff4a5a", 2); g.shake(0.3); return; }
      // aksara yang benar terbang masuk ke ekornya
      let k = 0;
      g.vfx.star(p0, 1.8, "tinta", 0.2);
      void g.tween(0.5, (q) => (k = q), ease.in2).then(() => { g.vfx.star(a.at(-0.4, 2.3), 2.6, "tinta", 0.24); g.fx.sparks(a.at(-0.4, 2.3), 14, 5, CAHAYA); a.rim(...g.gaya("player").rim, 1.2); });
      aksara(g, p, () => mixv(p0, a.at(-0.4, 2.3), k).add(v(0, Math.sin(k * Math.PI) * 1.1, 0)), 1.1, 0.52, "#e0c0ff", 3);
    });
    const q = r.q;
    await g.wait(0.42);
    // Laras mencatat
    a.play("idle"); a.setAura(UNGU, 0.3);
    const man = g.raka, f = v(Math.sin(man.facing), 0, Math.cos(man.facing)), s = v(f.z, 0, -f.x);
    g.cam.cut((t) => shot(man.pos.clone().addScaledVector(f, 3.0 - t * 0.12).addScaledVector(s, -0.75).setY(1.05), man.pos.clone().addScaledVector(s, 0.42).setY(1.18), 32, { range: 3.2, bokeh: 5, focus: man.pos.clone().setY(1.2) }));
    g.fx.light(() => man.at(0.9, 1.7), "#ffe0b4", 22, 2, { hold: true, dist: 6 });
    g.say("player", q === "perfect" ? "Tercatat. Kaki kirinya selalu maju duluan." : q === "good" ? "Separuhnya sudah kucatat. Lumayan." : "Tulisannya... aduh, buyar semua.", q === "perfect" ? "senang" : q === "good" ? "biasa" : "sedih");
    man.play("talk");
    await g.wait(2.0);
    man.play("idle"); g.store.set({ line: null });
    // naskahnya jadi perisai & taji
    g.cam.cut((t) => shot(P(a, 5.0 - t * 0.4, 1.5, 0.5), a.at(0, 1.75), 39, { range: 4, roll: -3 }));
    a.play("roar"); g.sound.play("merak"); g.sound.play("buff");
    g.flash(MUDA, 0.4, 0.3); g.shake(0.4); a.rim(...g.gaya("player").rim, 1.5); a.setAura(UNGU, 1);
    if (q !== "miss") g.vfx.shield(() => a.at(0.8, 1.5), 5.2, "tinta", 1.1);
    for (let i = 0; i < (q === "perfect" ? 4 : q === "good" ? 3 : 1); i++) { const w = (i / 4) * TAU; aksara(g, i, () => a.at(Math.cos(w + g.time * 2.4) * 2.1, 0.55, Math.sin(w + g.time * 2.4) * 2.1), 0.7, 1.05, "#c08cff", 2.4); }
    g.fx.pillar(a.pos, UNGU, 2.1, 7, 1.2, 1.5); g.fx.ring(a.pos, MUDA, 4.8, 0.6); g.vfx.ripple(a.center, 7, 0.045);
    g.fx.light(() => a.at(0, 1.8), UNGU, 80, 1, { hold: true });
    if (q !== "miss") g.gain("player", q === "perfect" ? 25 : 10);
    await g.wait(0.06); // kamera harus sudah pindah sebelum tulisan ditempatkan
    g.popup(a.at(0, 2.2), q === "perfect" ? "POLA TERBACA, TENAGA +25" : q === "good" ? "SEBAGIAN TERBACA" : "SERANGAN NAIK SEDIKIT", "buff");
    await g.wait(1.0);
    a.play("idle"); void gloom(g, 0, 0.8, "#4a3aa0"); void runes(g, 0, 1);
    void g.cam.to((t) => g.orbit(v(0, 1.1, 1.2), 40 + t * 3, 14, 11, 32, { range: 7 }), 0.7);
    await g.wait(0.8);
    return q;
  },

  /* ============ KITAB SERIBU MATA: lihat pamungkas.ts ============ */
  kitab: kitabSeribuMata,
};

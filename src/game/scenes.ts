/** Koreografi: perintah pelatih, tiap jurus, pembuka, dan penutup. */
import * as THREE from "three";
import type { Game } from "./game";
import type { Gaya, Move, Side } from "./data";
import type { Actor } from "./sprite";
import { DETIK_ALIH, HENTAK } from "./tokoh/karakter/gerakWana";
import { SARPANA } from "./sarpana";
import { BELUHIMA } from "./jurusBeluhima";
import { WALANGKACA } from "./jurusWalangkaca";
import { LAYANGGA } from "./layangga";
import { MERAKARA } from "./merakara";
import { pusaran } from "./tinta";
import { ease, ATK, DEF, F, P, arc, flinch, gloom, knock, mixv, parry, rnd, runes, shot, v, type Adegan, type Hit } from "./panggung";
import type { Grade } from "./data";

/* ------------------------------------------------------------------ */
export async function trainerCall(g: Game, side: Side, m: Move) {
  const { man } = g.actors(side);
  const big = m.tag === "Pamungkas", hot = side === "player", w = g.gaya(side);
  const api = w.pal === "api", nyala = api ? "#ff9a2a" : side === "enemy" ? "#2fe0c4" : w.inti;
  const f = v(Math.sin(man.facing), 0, Math.cos(man.facing)), s = v(f.z, 0, -f.x);
  const sd = hot ? 1 : -1;
  if (big && man.punya("alih")) {
    const lama = DETIK_ALIH/1.4;
    g.cam.cut(t => {
      const u = Math.min(1,t/lama), naik = ease.io(Math.min(1,u/HENTAK));
      const jarak = 4.6 + .85*naik - 1.15*ease.io(Math.max(0,(u-.76)/.24));
      const arah = -.62 + .47*u;
      return shot(man.at(jarak*Math.cos(arah),1.23-.65*naik,jarak*Math.sin(arah)),
        man.at(0,1.02+.23*u), 31, { range:4.1, bokeh:4, focus:man.at(0,1.1) });
    });
    man.play("alih", { restart:true, speed:1.4 });
    g.sound.play("charge");
    await g.wait(lama*HENTAK);
    g.sound.play("heavy"); g.shake(.38);
    g.vfx.ripple(man.at(.28,.04,.42),3.4,.09);
    g.fx.light(() => man.at(0,.68), "#84ffd7", 13, 1.35, {dist:4});
    await g.wait(lama*(1-HENTAK));
  }
  // potret mengisi satu sisi layar, jadi tubuhnya ditaruh di sisi lain
  g.cam.cut((t) => {
    const d = 3.5 - Math.min(1, t / 1.3) * 0.7 - (t > 0.42 ? Math.min(0.45, (t - 0.42) * 4) : 0);
    return shot(man.pos.clone().addScaledVector(f, d).addScaledVector(s, -0.75 * sd).setY(1.0), man.pos.clone().addScaledVector(s, 0.42 * sd).setY(1.16), 32, { range: 3.2, bokeh: 5, roll: sd * -3, focus: man.pos.clone().setY(1.2) });
  });
  g.say(side, m.shout, "teriak");
  if (!(big && man.punya("alih"))) man.play("talk");
  await g.wait(0.36);
  man.play("command", { restart: true });
  g.sound.play("whoosh");
  g.shake(0.28);
  g.punch(0.1, 0.006, 0.4);
  g.post.lines = 0.55;
  void g.tween(0.55, (k) => (g.post.lines = 0.55 * (1 - k)));
  g.fx.emit({ n: 14, pos: man.pos.clone().setY(0.1), spread: 0.4, speed: [0.6, 2], drag: 3, life: [0.4, 0.9], size: [0.18, 0.4], colors: ["#b89d7c", "#6d5a4a"], kind: "puff", add: false, alpha: 0.5 });
  if (big) {
    man.setAura(nyala, 1);
    g.flash(api ? "#ffb347" : w.inti, 0.8, 0.5);
    g.sound.play("charge", 1.2);
    g.vfx.ripple(man.at(0.2, 1.1), 4.5, 0.05);
    g.vfx.haze(() => man.at(0, 1.2), 3.6, 1.2, 0.02);
    g.fx.gather(man.at(0.5, 1.3), 50, 2.4, side === "enemy" ? ["#d8fff6", "#2ff0cf"] : [w.panas, w.inti]);
    g.fx.light(() => man.at(0.7, 1.4), api ? "#ff9a3a" : w.inti, 26, 1.1, { dist: 7, hold: true });
    await g.wait(0.62);
    // potongan wajah selebar layar
    g.store.set({ line: null, cutin: { face: g.face(side), side } });
    g.sound.play("heavy"); g.shake(0.5);
    await g.wait(1.05);
    g.store.set({ cutin: null });
    man.setAura("#fff", 0);
  } else await g.wait(0.78);
  g.store.set({ line: null, card: { name: m.name, el: m.el, big } });
}

export async function playMove(g: Game, side: Side, m: Move, hit: Hit) {
  const a = g.actors(side).mon, d = g.actors(side === "player" ? "enemy" : "player").mon;
  g.actors(side === "player" ? "enemy" : "player").man.play(m.power ? "brace" : "idle");
  return SCENES[m.id](g, a, d, hit);
}

const SCENES: Record<string, Adegan> = {
  ...MERAKARA,
  ...LAYANGGA,
  ...SARPANA,
  ...BELUHIMA,
  ...WALANGKACA,
  /* ============ CAKAR BARA: tiga terkaman dari tiga arah, masing-masing ditentukan tekanan pemain ============ */
  async cakar(g, a, d, hit) {
    g.cam.cut((t) => shot(P(a, 4.1 - t * 0.5, 1.9, 0.5), a.at(0.5, 0.98), 36, { range: 3.5, roll: -4, focus: a.at(0.6, 1) }));
    a.play("windup");
    a.setAura("#ff6a1c", 1);
    g.sound.play("growl");
    g.fx.gather(a.at(0.9, 0.5), 34, 1.9, ["#fff2b0", "#ff7a1c"], 0.09);
    g.fx.light(() => a.at(0.8, 0.8), "#ff7a1c", 16, 0.7, { hold: true, dist: 6 });
    g.vfx.haze(() => a.at(0.6, 0.9), 3, 0.7, 0.014);
    void g.tween(0.6, (k) => { a.squash = k * 0.12; });
    await g.wait(0.36);

    const cut = (q: Grade, ang: number, flip: number, frac: number, last: boolean) => {
      const top = q === "perfect", pw = top ? 1.2 : q === "good" ? 1 : 0.8;
      const c = mixv(d.center, a.center, 0.4).setY(1.3 + rnd(-0.12, 0.2));
      g.sound.play("slash"); g.sound.play(last ? "heavy" : "hit");
      g.vfx.slash(c, (last ? 5.4 : 4) * pw, ang, top ? "surya" : "api", last ? 0.62 : 0.46, flip);
      if (last) g.vfx.slash(c, 4.6 * pw, ang + 1.5, top ? "surya" : "api", 0.5, -flip);
      g.vfx.star(c, (last ? 4.4 : 2.6) * pw, top ? "surya" : "api", last ? 0.32 : 0.22);
      if (last || top) g.vfx.blast(c, (last ? 3.4 : 1.9) * pw, "api", last ? 0.85 : 0.55);
      if (last) { g.vfx.dome(c, 3, "api", 0.5); g.vfx.ripple(c, 8, 0.07); }
      g.fx.sparks(c, last ? 60 : 24, last ? 13 : 9);
      g.fx.light(c, "#ff8a2a", last ? 90 : 45, 0.35);
      g.fx.debris(c, last ? 14 : 4, last ? 6 : 4, [0.06, last ? 0.3 : 0.18], 0.7);
      flinch(g, d, last ? 1.6 : 0.9);
      hit(frac, last, ATK[q]);
      g.shake(last ? 0.85 : top ? 0.5 : 0.36);
      g.hitstop(last ? 0.14 : top ? 0.09 : 0.055);
      g.punch(last ? 0.22 : 0.08, last ? 0.014 : 0.006, last ? 0.5 : 0.22);
    };
    /** pindah ke titik serang berikutnya; cakar mendarat tepat saat cincin menutup. */
    const pounce = async (to: THREE.Vector3, h: number, lead: number) => {
      const r = g.ring("serang", lead);
      g.vfx.trail(a, lead, "#ff7a2c");
      void arc(g, a, to, h, lead - 0.09, ease.lin).then(() => { a.squash = 0; a.play("strike", { restart: true }); });
      const q = await r;
      return q;
    };

    // 1. lurus dari depan
    const first = g.ring("serang", 0.86);
    await g.wait(0.26);
    a.squash = -0.08;
    a.play("run", { speed: 1.6 });
    g.sound.play("dash");
    g.shake(0.35);
    g.fx.dust(a.pos, 16, 1.2);
    g.fx.ring(a.pos, "#ff9a3c", 2.4, 0.4, 1.6);
    g.vfx.trail(a, 0.55, "#ff7a2c");
    g.vfx.blast(a.at(-0.8, 0.5), 1.8, "api", 0.5);
    const to = P(d, 1.6, 0.05, 0), from = a.pos.clone(), side = 5.2;
    g.cam.cut(() => shot(v(a.pos.x + side, 1.1, a.pos.z - F(a) * 1.0), v(a.pos.x, 1.05, a.pos.z + F(a) * 1.1), 34, { range: 4.5, roll: F(a) * 4 }));
    g.post.lines = 0.75;
    void g.tween(0.52, (k) => {
      a.pos.lerpVectors(from, to, k);
      g.fx.fire(a.at(-0.5, 0.35), 3, 0.8, 1.4, v(0, 1, -F(a)), 0.4);
      g.fx.emit({ n: 2, pos: a.at(-0.7, 0.15), spread: 0.25, dir: v(0, 0.5, -F(a)), cone: 0.3, speed: [1, 4], drag: 3, life: [0.3, 0.7], size: [0.25, 0.7], colors: ["#b89d7c", "#6d5a4a"], kind: "puff", add: false, alpha: 0.55 });
    }, ease.in2).then(() => { g.post.lines = 0; a.play("strike", { restart: true }); });
    await g.wait(0.42);
    g.cam.cut((t) => shot(P(d, 3.5 + t * 0.2, 3.5, 1.25), mixv(d.center, a.center, 0.32).setY(1.35), 36, { range: 3.8, roll: 3 }));
    cut(await first, -0.7, 1, 0.26, false);
    await g.wait(0.16);
    // 2. menembus ke belakang, berbalik
    g.sound.play("dash");
    g.cam.cut((t) => shot(P(d, -0.2 + t * 0.7, -5, 0.7), d.at(0, 1.25), 42, { range: 5, roll: 5 }));
    void g.tween(0.44, (k) => { if (k > 0.55) a.face(d.pos); });
    cut(await pounce(P(d, -1.65, 0.35, 0), 1.7, 0.56), 0.85, -1, 0.26, false);
    await g.wait(0.16);
    // 3. dari udara
    g.sound.play("whoosh");
    g.fx.dust(a.pos, 12, 1.1);
    g.cam.cut((t) => shot(P(d, 4.1, -2.7, 0.45), v(0, 1.7 + Math.sin(Math.min(1, t / 0.85) * Math.PI) * 1.5, d.home.z), 46, { range: 6, roll: 5 }));
    void g.tween(0.5, () => { if (a.pos.y > 1.6) a.facing = F(a) > 0 ? 0 : Math.PI; });
    void g.wait(0.34).then(() => { g.slow(0.4, 0.32); a.squash = -0.1; g.fx.fire(a.center, 10, 1.2, 3, undefined, 1); });
    const q = await pounce(P(d, 1.35, 0.05, 0), 3.7, 0.9);
    void g.impact(2);
    cut(q, -0.25, 1, 0.48, true);
    g.fx.crack(P(d, 0.9, 0, 0), 4.4, "#ff6a1c", 6, 0.8);
    g.slow(0.3, 0.42);
    void knock(g, d, 0.9);
    g.fx.dust(d.pos, 18, 1.4);
    await g.wait(0.36);
    // mundur
    g.cam.cut((t) => g.orbit(v(0.2, 0.9, 0), 58 - t * 5, 17, 13, 32, { range: 8, bokeh: 3.5 }));
    a.play("leap");
    g.sound.play("whoosh");
    g.vfx.trail(a, 0.4, "#ff7a2c", 0.07);
    await arc(g, a, a.home.clone(), 1.5, 0.5);
    a.play("idle"); a.squash = 0.12;
    void g.tween(0.25, (k) => (a.squash = 0.12 * (1 - k)), ease.out);
    g.fx.dust(a.pos, 12, 1);
    g.sound.play("land");
    g.fx.smoke(d.at(0.5, 1), 5, 0.8);
    await g.wait(0.6);
  },

  /* ============ NAPAS NAGA API ============ */
  async napas(g, a, d, hit) {
    void gloom(g, 0.62, 0.6, "#7a3a3a");
    a.setAura("#ff6a1c", 1);
    g.vfx.haze(() => a.at(1.3, 1.1), 3.4, 1, 0.022);
    g.cam.cut((t) => shot(P(a, 4.3 - t * 0.6, 1.5, 0.6), a.at(0.5, 0.98), 36, { range: 3, bokeh: 5, focus: a.at(0.9, 1.2) }));
    a.play("windup");
    g.sound.play("charge", 0.9);
    g.fx.light(() => a.at(1.5, 1.2), "#ff8a2a", 34, 1.05, { hold: true, dist: 9 });
    void g.tween(0.95, (k) => {
      if (Math.random() < 0.75) g.fx.gather(a.at(1.45, 1.05), 3, 2.6, ["#fff6c8", "#ff8a2a", "#ff3a10"], 0.11);
      a.shakeX = Math.sin(k * 90) * 0.025 * k;
      a.squash = k * 0.09;
    });
    await g.wait(0.95);
    a.shakeX = 0; a.squash = 0;
    // semburan dari balik bahu
    g.cam.cut((t) => shot(P(a, -1.5 - t * 0.3, 5.0 - t * 0.2, 1.5), P(a, 3.2, 0, 1.15), 42, { range: 6.5, bokeh: 3, roll: -2, focus: P(a, 4, 0, 1) }));
    a.play("breath");
    g.sound.play("fire", 1.9);
    g.rumble(1.5);
    g.punch(0.16, 0.01, 0.5);
    g.flash("#ffb04a", 0.55, 0.25);
    const mouth = () => a.at(1.45, 1.12);
    const L1 = g.fx.light(() => mixv(mouth(), d.center, 0.25), "#ff7a20", 95, 1.75, { hold: true, dist: 13 });
    const L2 = g.fx.light(() => mixv(mouth(), d.center, 0.85), "#ff6a18", 120, 1.75, { hold: true, dist: 13 });
    void L1; void L2;
    // sungai api: makin sering ditekan makin besar
    const m = g.mash(1.75), aim = () => d.at(0.35, 1.1);
    const beam = g.vfx.beam(mouth, aim, [0.4, 1.9], "api", 4);
    g.vfx.haze(() => mixv(mouth(), d.center, 0.5), 7, 1.9, 0.02);
    g.vfx.star(mouth(), 2.6, "surya", 0.25);
    let scorch = 0, puff = 0, last = 0;
    const jet = g.tween(1.75, (k) => {
      const dt = (k - last) * 1.75, t = k * 1.75; last = k;
      beam.power = 0.65 + m.k * 0.95;
      a.shakeX = Math.sin(k * 160) * (0.02 + m.k * 0.03);
      g.rumble(1.1 + m.k * 1.2);
      const dir = d.center.sub(mouth()).normalize();
      if (Math.random() < 0.7) g.fx.emit({ n: 1 + Math.round(m.k * 2), pos: mouth(), spread: 0.15, dir, cone: 0.1, speed: [9, 16], life: [0.35, 0.7], size: [0.08, 0.03], colors: ["#fff3b0", "#ff7a1c"], gain: 3.4, kind: "spark", stretch: 0.25, gravity: 2 });
      puff += dt;
      if (t > 0.32 && puff > 0.1 - m.k * 0.03) { puff = 0; g.vfx.blast(d.at(rnd(0.5, 1), rnd(0.5, 1.9), rnd(-0.8, 0.8)), rnd(1.3, 2.1) * (0.8 + m.k * 0.6), "api", rnd(0.4, 0.65), { rise: 1.3 }); }
      scorch += dt;
      if (scorch > 0.24 && t > 0.12) { scorch = 0; g.fx.crack(P(a, 2 + Math.random() * 3.6, rnd(-0.5, 0.5), 0), rnd(1.1, 2), "#ff5a18", 6, 0.85); }
    }).then(() => beam.stop());
    await g.wait(0.46);
    for (let i = 0; i < 2; i++) { flinch(g, d, 0.9); hit(0.13, false, 0.85 + m.k * 0.5); g.sound.play("hit"); g.shake(0.3); await g.wait(0.2); }
    // potong ke sasaran
    g.cam.cut((t) => shot(P(d, 3.0, 4.2 - t * 0.5, 0.9 + t * 0.15), d.center.setY(1.45), 34, { range: 4, roll: 4 }));
    for (let i = 0; i < 3; i++) { flinch(g, d, 1.1); hit(0.13, false, 0.85 + m.k * 0.5); g.sound.play("hit"); g.shake(0.34); await g.wait(0.24); }
    await jet;
    a.shakeX = 0;
    a.play("idle");
    g.rumble(0);
    // ledakan penutup
    const c = d.center;
    void g.impact(2);
    g.sound.play("boom");
    g.vfx.boom(c, 2.6 + m.k * 1.2, "api");
    g.fx.glow(c, "#ffc060", 8, 0.3, 2);
    g.fx.light(c, "#ff9a3a", 260, 0.7, { dist: 18 });
    g.fx.fire(c, 24, 1.6, 7, undefined, 1);
    g.fx.sparks(c, 90, 14);
    g.fx.ring(d.pos, "#ff8a2a", 5.5, 0.7, 2.4);
    g.fx.dustRing(d.pos, 1.6, 30, ["#7a5a48", "#4a3a38", "#241c26"]);
    g.fx.crack(d.pos, 5, "#ff6a1c", 8, 0.95);
    g.shake(0.95); g.hitstop(0.1); g.punch(0.3, 0.02, 0.7); g.shockwave(c, 0.06, 0.7);
    flinch(g, d, 1.8); hit(0.35, true, 0.85 + m.k * 0.5);
    g.slow(0.35, 0.5);
    void knock(g, d, 0.7);
    await g.wait(0.1);
    g.cam.cut((t) => g.orbit(v(0.1, 1, -F(a) * -0.6), 50 - t * 4, 15, 12.5, 32, { range: 8 }));
    void gloom(g, 0, 1.2, "#7a3a3a");
    for (let i = 0; i < 9; i++) { g.fx.smoke(d.at(rnd(-0.5, 0.8), rnd(0.4, 1.8), rnd(-0.8, 0.8)), 2, 1.1); g.fx.fire(P(a, rnd(2, 6), rnd(-0.6, 0.6), 0.05), 2, 0.8, 1.2); await g.wait(0.11); }
  },

  /* ============ AUMAN SURYA ============ */
  async auman(g, a) {
    void gloom(g, 0.45, 0.4, "#c07a3a");
    void runes(g, 1.4, 0.5, "#ffa53c");
    g.cam.cut((t) => shot(P(a, 4.6 - t * 0.4, 1.5, 0.35), a.at(0.3, 1.2), 38, { range: 3.4, roll: -3 }));
    a.play("windup");
    g.fx.sigil(a.pos, "#ffae4a", 5.4, 2.6);
    g.sound.play("charge", 0.6);
    g.fx.gather(a.at(0.5, 1.2), 40, 2.8, ["#fff0a0", "#ffb340"]);
    a.setAura("#ffc23a", 1);
    const q = await g.ring("serang", 0.85);
    if (q !== "miss") g.gain("player", q === "perfect" ? 25 : 10);
    a.play("roar");
    g.sound.play("roarLion");
    g.flash("#ffd88a", 0.6, 0.3);
    g.shake(0.7); g.rumble(1.3);
    a.rim(1, 0.6, 0.2, 1.6);
    g.fx.pillar(a.pos, "#ffa53c", 1.9, 7, 1.5, 1.7);
    g.fx.light(() => a.at(0, 1.8), "#ffae4a", 80, 1.5, { hold: true });
    for (let i = 0; i < 4; i++) {
      g.fx.ring(a.pos, "#ffc05a", 4 + i * 1.6, 0.75, 1.9);
      g.shockwave(a.at(1, 1.4), 0.035, 0.45);
      g.vfx.dome(a.at(0.4, 1), 2.6 + i * 1.3, "surya", 0.6);
      g.vfx.ripple(a.at(0.9, 1.3), 6 + i * 2, 0.045, 0.5);
      g.punch(0.12, 0.012, 0.3);
      g.fx.emit({ n: 26, pos: a.pos.clone().setY(0.1), spread: [1.4, 0.1, 1.4], dir: v(0, 1, 0), cone: 0.1, speed: [2, 6], drag: 0.6, life: [0.6, 1.3], size: [0.1, 0.03], colors: ["#fff6c8", "#ffb340", "#ff6a1c"], gain: 3, kind: "spark", stretch: 0.3 });
      await g.wait(0.3);
    }
    g.rumble(0);
    g.popup(a.at(0, 2.5), q === "perfect" ? "SERANGAN NAIK, TENAGA +25" : "SERANGAN NAIK", "buff");
    g.sound.play("buff");
    a.play("idle");
    void gloom(g, 0, 0.8, "#c07a3a");
    void runes(g, 0, 1);
    void g.cam.to((t) => g.orbit(v(0, 1.1, 1.2), 40 + t * 3, 14, 11, 32, { range: 7 }), 0.7);
    await g.wait(0.95);
  },

  /* ============ SURYA RUNTUH ============ */
  async surya(g, a, d, hit) {
    // 1. arena menggelap, lantai menyala
    void gloom(g, 1, 0.9, "#6a2a3a");
    void runes(g, 2.6, 1.1, "#ff7a24");
    g.post.vig = 0.85;
    g.cam.cut((t) => g.orbit(a.at(0, 1.2 + t * 0.15), 150 - t * 40, 7 + t * 5, 5.6 - t * 0.3, 36, { range: 4 }));
    a.play("windup");
    g.fx.sigil(a.pos, "#ff8a2a", 6.6, 3.4, 2.4);
    g.sound.play("rumble", 3);
    g.sound.play("charge", 1.4);
    g.rumble(0.9);
    const embers = g.tween(3.2, () => {
      g.fx.emit({ n: 3, pos: v(0, 0.05, 0), spread: [5.2, 0.02, 6.2], dir: v(0, 1, 0), cone: 0.12, speed: [0.8, 3.4], life: [0.9, 2], size: [0.085, 0.03], colors: ["#fff0a0", "#ffa032", "#ff4a18"], gain: 3 });
    });
    void embers;
    await g.wait(0.75);
    a.play("roar");
    g.sound.play("roarLion");
    g.shake(0.55); g.flash("#ff9a3a", 0.45, 0.35);
    g.fx.pillar(a.pos, "#ff8a2a", 1.8, 9, 1.2, 2);
    g.fx.light(() => a.at(0, 1.5), "#ff8a2a", 90, 1.1, { hold: true });
    a.rim(1, 0.5, 0.1, 2);
    await g.wait(0.85);
    // 2. melompat, matahari terbentuk
    const top = v(0, 4.4, a.home.z - 0.6 * F(a) * -1);
    const sunAt = v(0, 6.9, a.home.z + F(a) * 0.4);
    let sz = 0.01;
    g.cam.cut((t) => shot(P(a, 6.2, 3.4 - t * 0.5, 0.55), v(0, 1.3 + Math.min(1, t / 0.55) * 3.6, a.home.z), 46, { range: 8, roll: -5 }));
    a.play("leap");
    a.squash = -0.1;
    g.sound.play("dash");
    g.fx.ring(a.pos, "#ffae4a", 4, 0.5);
    g.fx.dustRing(a.pos, 1.2, 26);
    g.fx.crack(a.pos, 2.6, "#ff7a24", 6);
    g.shake(0.5);
    const p0 = a.pos.clone();
    await g.tween(0.5, (k) => { a.pos.lerpVectors(p0, top, k); g.fx.fire(a.at(-0.2, 0.2), 2, 1, 2, v(0, -1, 0)); }, ease.out);
    a.squash = 0;
    void g.tween(9, () => { if (a.playing === "leap") a.pos.y = top.y + Math.sin(g.time * 3) * 0.08; });
    const sunPos = sunAt.clone();
    const sun = g.fx.sun(() => sz, () => sunPos, 30);
    const sunL = g.fx.light(() => sunPos, "#ff9a3a", 330, 30, { hold: true, dist: 34 });
    g.sound.play("charge", 1.5);
    const m = g.mash(1.35);
    const halo = g.vfx.corona(() => sunPos, () => sz, 30);
    const grow = g.tween(1.35, (k) => {
      sz = 0.1 + k * (2.9 + m.k * 1.3);
      g.fx.gather(sunPos, 4, 4.6, ["#fff6c8", "#ffb340", "#ff4a18"], 0.15);
      const r = v(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize();
      g.fx.emit({ n: 3, pos: sunPos.clone().addScaledVector(r, sz * 0.5), spread: 0.15, dir: r, cone: 0.3, speed: [0.5, 2], life: [0.3, 0.7], size: [0.6, 0.1], colors: ["#fff0a0", "#ff9a2a", "#e0361a"], gain: 1.4, kind: "flame" });
    }, ease.io);
    await g.wait(0.75);
    // 3. dari balik lawan: kecil di bawah matahari
    d.play("guard");
    g.cam.cut((t) => shot(P(d, -3.5, 1.7 - t * 0.35, 0.5), v(0, 3.6 + t * 0.25, a.home.z * 0.5), 58, { range: 14, bokeh: 2, roll: 3 }));
    await grow;
    g.store.set({ card: { name: "SURYA RUNTUH", el: "Surya", big: true } });
    await g.wait(0.35);
    // 4. siluet di depan matahari
    const drop = g.ring("serang", 1.12);
    g.cam.cut((t) => shot(v(1.3 - t * 0.3, 4.4, a.home.z + F(a) * 5.4), v(0, 5.55, a.home.z), 42, { range: 7, bokeh: 3 }));
    a.play("roar");
    g.sound.play("roarLion");
    g.shake(0.5); g.punch(0.18, 0.012, 0.6);
    g.slow(0.45, 0.6);
    await g.wait(0.5);
    // 5. jatuh
    a.play("strike", { restart: true });
    g.sound.play("fall");
    g.cam.cut((t) => shot(v(6.0, 2.1 - t * 0.4, d.home.z + F(d) * 6.3), sunPos.clone().lerp(d.center, 0.45), 48, { range: 12, bokeh: 2, roll: 7 }));
    g.post.lines = 0.7;
    const s0 = sunPos.clone(), s1 = d.at(0.1, 0.9);
    await g.tween(0.62, (k) => {
      sunPos.lerpVectors(s0, s1, k);
      g.fx.emit({ n: 7, pos: sunPos, spread: sz * 0.3, dir: s0.clone().sub(s1), cone: 0.3, speed: [1, 5], life: [0.35, 0.9], size: [1.3, 0.2], colors: ["#fff6c8", "#ffb340", "#ff5a18", "#6a1418"], gain: 1.4, kind: "flame" });
    }, ease.in);
    // 6. tumbukan
    g.post.lines = 0;
    const q = await drop, mul = (0.85 + m.k * 0.3) * (q === "perfect" ? 1.2 : q === "good" ? 1.05 : 0.95);
    g.fx.stop(sun); halo.stop(); sunL.t = sunL.dur;
    const c = d.at(0, 1.1);
    g.sound.play("mega");
    g.hitstop(0.2);
    d.flash(1, 1, 1, 1);
    await g.impact(4);
    g.flash("#fff4dc", 1, 0.75);
    g.cam.cut((t) => g.orbit(v(0, 1.4, d.home.z * 0.55), 50 + t * 4, 20 + t * 2, 12.6 + t * 0.5, 41, { range: 11, bokeh: 2.5 }));
    g.slow(0.28, 0.9);
    g.shake(1.15); g.rumble(2.4); g.punch(0.42, 0.035, 1.3); g.shockwave(c, 0.11, 0.9);
    g.fx.light(c, "#ffb04a", 900, 1.6, { dist: 34 });
    g.vfx.boom(c, 5.4, "surya");
    g.vfx.after(0.18, () => g.vfx.dome(c, 11, "surya", 0.9));
    for (let i = 0; i < 7; i++) g.vfx.after(0.12 + i * 0.09, () => g.vfx.blast(v(rnd(-3.4, 3.4), rnd(0.4, 1.6), d.home.z + rnd(-1.6, 3)), rnd(2, 3.8), "surya", rnd(0.7, 1.1), { rise: 1.4 }));
    g.fx.glow(c, "#ffd08a", 13, 0.6, 2.4);
    g.fx.pillar(d.pos, "#ff9a3a", 3.1, 11, 1.5, 2.6);
    g.fx.pillar(d.pos, "#fff0c0", 1.5, 11, 1.2, 3);
    for (let i = 0; i < 3; i++) g.fx.ring(d.pos, ["#fff0c0", "#ffae4a", "#ff6a1c"][i], 7 + i * 2.5, 0.9 + i * 0.25, 2.8);
    g.fx.crack(d.pos, 9.5, "#ff6a1c", 11, 1);
    g.fx.debris(d.pos, 60, 12, [0.1, 0.62], 1.1);
    g.fx.dustRing(d.pos, 3.4, 60, ["#c08a5a", "#7a5648", "#352a30"]);
    g.fx.fire(c, 50, 2.2, 11, undefined, 1);
    g.fx.sparks(c, 180, 20);
    hit(0.4, false, mul);
    flinch(g, d, 2.4);
    void knock(g, d, 1.1, 1.4);
    await g.wait(0.36);
    hit(0.6, true, mul);
    flinch(g, d, 2);
    g.sound.play("boom");
    g.shake(0.8);
    // 7. sisa
    for (let i = 0; i < 12; i++) {
      const q = v(rnd(-3.6, 3.6), 0.05, d.home.z + rnd(-2.6, 3.4));
      g.fx.fire(q, 5, 1.2, 1.8); g.fx.smoke(q, 2, 1.3);
      g.fx.emit({ n: 10, pos: v(0, 5, 0), spread: [6, 2, 7], dir: v(0.2, -1, 0), cone: 0.4, speed: [0.3, 1.4], life: [1.6, 3], size: [0.08, 0.03], colors: ["#ffd98a", "#ff7a24", "#5a1a18"], gain: 2.6 });
      if (i === 3) { g.rumble(0.4); a.play("leap"); void g.tween(0.45, (k) => { a.pos.lerpVectors(top, a.home, k); }, ease.in2).then(() => { a.play("idle"); g.fx.dust(a.pos, 14, 1.1); g.sound.play("land"); g.shake(0.3); }); }
      await g.wait(0.12);
    }
    g.rumble(0);
    void gloom(g, 0, 1.4, "#6a2a3a");
    void runes(g, 0, 1.4);
    void g.tween(1, (k) => (g.post.vig = 0.85 - 0.23 * k));
    await g.wait(0.7);
  },

  /* ============ HANTAMAN CANDI ============ */
  async hantam(g, a, d, hit) {
    g.cam.cut((t) => shot(P(a, 4.6 - t * 0.4, 1.7, 0.4), a.at(0, 1.85), 38, { range: 4.5, roll: 4 }));
    a.play("windup");
    g.sound.play("roarRhino");
    g.shake(0.4);
    await g.wait(0.6);
    g.fx.crack(a.pos, 3.2, "#2ff0cf", 5, 0.2);
    g.fx.dustRing(a.pos, 1.5, 26);
    g.fx.debris(a.pos, 12, 5);
    g.sound.play("boom");
    g.shake(0.6);
    const from = a.pos.clone(), to = P(d, 1.55, 0, 0);
    // dari belakang mangsa, melihat ke atas
    g.cam.cut((t) => shot(P(d, -3.6, 1.5, 0.62), v(0, 1.3 + Math.sin(Math.min(1, t / 1.02) * Math.PI) * 2.7, d.home.z + F(d) * 2), 48, { range: 9, bokeh: 2.5, roll: -3 }));
    a.squash = -0.1;
    g.vfx.trail(a, 1, "#2fb8a8", 0.07);
    void g.tween(1.02, (k) => { a.pos.lerpVectors(from, to, k); a.pos.y = Math.sin(k * Math.PI) * 4.4; });
    const guard = g.ring("tangkis", 1.05);
    await g.wait(0.74);
    d.play("windup");
    a.play("strike", { restart: true });
    const q = await guard;
    parry(g, d, q);
    a.squash = 0.14;
    void g.tween(0.3, (k) => (a.squash = 0.14 * (1 - k)), ease.out);
    const c = d.at(0.6, 0.5);
    void g.impact(3);
    g.sound.play("mega");
    g.hitstop(0.13);
    g.fx.crack(P(d, 0.7, 0, 0), 6.2, "#2ff0cf", 8, 0.35);
    g.vfx.star(c, 5, "batu", 0.28); g.vfx.dome(c, 4, "batu", 0.55); g.vfx.ripple(c, 11, 0.08); g.vfx.blast(c, 3, "batu", 0.7);
    g.fx.ring(c.clone().setY(0), "#d8c8a0", 6.5, 0.65, 1.8);
    g.fx.ring(c.clone().setY(0), "#2ff0cf", 4.5, 0.5, 2);
    g.fx.debris(c, 34, 8.5, [0.08, 0.5]);
    g.fx.dustRing(c.clone().setY(0), 2.2, 46);
    g.fx.light(c, "#7affea", 130, 0.5);
    g.fx.glow(c, "#d8fff4", 7, 0.3, 2);
    g.shake(1.05); g.punch(0.3, 0.018, 0.6); g.shockwave(c, 0.07, 0.6);
    flinch(g, d, q === "perfect" ? 0.7 : 2); hit(0.7, false, DEF[q]);
    d.squash = 0.25;
    void g.tween(0.35, (k) => (d.squash = 0.25 * (1 - k)), ease.out);
    g.cam.cut((t) => shot(v(6.2, 1.3 + t * 0.3, d.home.z + F(d) * 0.9), v(0, 1.1, d.home.z + F(d) * 0.7), 36, { range: 5, roll: 3 }));
    g.slow(0.35, 0.45);
    await g.wait(0.3);
    hit(0.3, true, DEF[q]); flinch(g, d, q === "perfect" ? 0.5 : 1.2); g.sound.play("hit"); g.shake(0.4);
    void knock(g, d, q === "perfect" ? 0.25 : 0.7);
    await g.wait(0.5);
    a.play("run");
    g.cam.cut((t) => g.orbit(v(0.2, 1, 0), 48 - t * 5, 16, 13, 32, { range: 8 }));
    g.sound.play("whoosh");
    await arc(g, a, a.home.clone(), 2.2, 0.55);
    a.play("idle");
    g.shake(0.4); g.fx.dust(a.pos, 18, 1.4); g.sound.play("land");
    await g.wait(0.5);
  },

  /* ============ DURI BUMI ============ */
  async duri(g, a, d, hit) {
    g.cam.cut((t) => shot(P(a, 4.2 - t * 0.5, -1.6, 0.8), a.at(0.4, 1.5), 38, { range: 4 }));
    a.play("windup");
    g.sound.play("roarRhino");
    void runes(g, 1.2, 0.5, "#2ff0cf");
    g.fx.gather(a.at(0.9, 0.4), 40, 2.6, ["#d8fff6", "#2ff0cf"]);
    await g.wait(0.62);
    a.play("strike", { restart: true });
    await g.wait(0.08);
    g.sound.play("boom"); g.shake(0.75); g.hitstop(0.07);
    g.fx.crack(a.at(1.2, 0), 3.4, "#2ff0cf", 6, 0.2);
    g.fx.ring(a.at(1.2, 0), "#2ff0cf", 3.6, 0.5);
    g.fx.debris(a.at(1.2, 0.1), 14, 5);
    await g.wait(0.24);
    // kamera menyusur tanah mengikuti barisan duri
    const z0 = a.home.z + F(a) * 1.7, z1 = d.home.z + F(d) * 0.6;
    g.cam.cut((t) => { const k = Math.min(1, t / 0.72), z = z0 + (z1 - z0) * k; return shot(v(2.9 - k * 0.3, 0.75 + k * 0.3, z - F(a) * 1.9), v(0, 0.95, z + F(a) * 1.5), 44, { range: 5, roll: F(a) * 5 }); });
    g.post.lines = 0.4; g.rumble(1.6);
    let guard: Promise<Grade> = Promise.resolve("miss");
    for (let i = 0; i < 9; i++) {
      const k = i / 8, z = z0 + (z1 - z0) * k;
      for (const s of [-1, 1]) {
        const p = v(s * (0.42 + rnd(-0.1, 0.25)), 0, z + rnd(-0.15, 0.15));
        g.fx.spike(p, 1.0 + k * 0.7 + rnd(-0.1, 0.4), 0.62 + k * 0.25, v(s * rnd(0.12, 0.4), 1, F(a) * 0.45), 1.35 - k * 0.6, i * 7 + s, s > 0 ? 0.7 : 0);
      }
      g.fx.dust(v(0, 0, z), 5, 0.9);
      g.fx.debris(v(0, 0.1, z), 3, 5, [0.06, 0.24]);
      g.sound.play("spike", 0.5 + k * 0.5);
      g.shake(0.16);
      if (i === 2) guard = g.ring("tangkis", 0.95);
      if (i === 5) d.play("windup");
      await g.wait(0.075);
    }
    g.post.lines = 0;
    // duri raksasa
    const q = await guard, soft = q === "perfect";
    parry(g, d, q);
    g.vfx.dome(d.at(0, 0.4), 3.6, "batu", 0.55); g.vfx.star(d.at(0, 0.7), 4.6, "batu", 0.28); g.vfx.ripple(d.center, 9, 0.07); g.vfx.blast(d.at(0, 0.5), 2.8, "batu", 0.7);
    g.cam.cut((t) => shot(P(d, 3.4, 4.3, 0.55), v(0, 1.5 + Math.sin(Math.min(1, t / 0.7) * Math.PI) * 0.8, d.home.z), 42, { range: 5, roll: -4 }));
    for (let i = 0; i < 7; i++) { const an = (i / 7) * 6.283; g.fx.spike(v(Math.cos(an) * 0.95, 0, d.home.z + Math.sin(an) * 0.95), rnd(1.9, 2.9), 0.95, v(-Math.cos(an) * 0.32, 1, -Math.sin(an) * 0.32), 1.05, 90 + i, i % 3 ? 0 : 1); }
    g.sound.play("mega"); void g.impact(2);
    g.shake(1); g.hitstop(0.12); g.punch(0.25, 0.016, 0.5);
    g.fx.glow(d.center, "#8affea", 6, 0.3); g.fx.light(d.center, "#2ff0cf", 120, 0.6);
    g.fx.ring(d.pos, "#2ff0cf", 5, 0.6); g.fx.dustRing(d.pos, 1.7, 34);
    g.fx.crack(d.pos, 5, "#2ff0cf", 7, 0.3); g.fx.debris(d.pos, 22, 8);
    flinch(g, d, 1.6); hit(0.75, false, DEF[q]);
    g.slow(0.4, 0.45);
    d.play("hurt");
    await g.tween(0.72, (k) => { d.pos.copy(d.home); d.pos.y = Math.sin(k * Math.PI) * (soft ? 0.7 : 2.1); });
    d.pos.copy(d.home);
    hit(0.25, true, DEF[q]); flinch(g, d, 1.1);
    g.sound.play("land"); g.shake(0.5); g.fx.dust(d.pos, 18, 1.3); d.squash = 0.18;
    void g.tween(0.3, (k) => (d.squash = 0.18 * (1 - k)), ease.out);
    g.rumble(0);
    void runes(g, 0, 0.8);
    g.cam.cut((t) => g.orbit(v(0.1, 1, 0.3), 44 - t * 4, 17, 13, 32, { range: 8 }));
    a.play("idle");
    await g.wait(0.85);
  },

  /* ============ KULIT ANDESIT ============ */
  async kulit(g, a) {
    void gloom(g, 0.4, 0.4, "#3a7a80");
    void runes(g, 1.2, 0.5, "#2ff0cf");
    g.cam.cut((t) => g.orbit(a.at(0, 1.5), 6 - t * 15, 6, 6.6 - t * 0.3, 38, { range: 4 }));
    a.play("charge");
    g.sound.play("rumble", 1.8);
    g.fx.sigil(a.pos, "#2ff0cf", 6, 2.5);
    const o = new THREE.Group();
    const rocks = Array.from({ length: 13 }, (_, i) => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(rnd(0.16, 0.36), 0), g.arena.rockMat); m.castShadow = true; o.add(m); return { m, a: (i / 13) * 6.283, h: rnd(0.4, 2.6), r: rnd(2, 2.7) }; });
    g.fx.run(1.75, (k, _d, t) => rocks.forEach((r) => {
      const rise = ease.out(Math.min(1, t / 0.55)), close = ease.in(Math.max(0, (t - 1.2) / 0.55));
      const R = r.r * (1 - close * 0.72), an = r.a + t * (1.6 + close * 5);
      r.m.position.set(a.home.x + Math.cos(an) * R, -0.4 + (r.h + 0.4) * rise, a.home.z + Math.sin(an) * R);
      r.m.rotation.set(t * 2 + r.a, t * 3, 0);
      r.m.scale.setScalar(1 - close * 0.35 + k * 0);
    }), o, () => rocks.forEach((r) => r.m.geometry.dispose()));
    g.fx.debris(a.pos, 8, 4);
    await g.wait(1.72);
    a.play("guard");
    g.sound.play("heavy"); g.sound.play("buff");
    g.flash("#8affea", 0.5, 0.3); g.shake(0.6); g.hitstop(0.07);
    a.rim(0.2, 1, 0.85, 2.4);
    g.fx.ring(a.pos, "#2ff0cf", 4.8, 0.6); g.fx.glow(a.center, "#8affea", 5, 0.4);
    g.vfx.shield(() => a.at(0.6, 1.5), 5.4, "batu", 1.1); g.vfx.dome(a.at(0, 1), 3.4, "batu", 0.7); g.vfx.ripple(a.center, 8, 0.05); a.setAura("#2fe0c4", 1);
    g.fx.pillar(a.pos, "#2ff0cf", 2.3, 6, 1.0, 1.5);
    g.fx.light(() => a.at(0, 1.6), "#2ff0cf", 80, 0.9, { hold: true });
    g.fx.sparks(a.center, 40, 8, ["#eafffa", "#5affe0", "#1a8a80"]);
    g.popup(a.at(0, 3.1), "PERTAHANAN NAIK", "buff");
    await g.wait(0.9);
    void gloom(g, 0, 0.6, "#3a7a80"); void runes(g, 0, 0.8);
    a.play("idle");
    await g.wait(0.4);
  },

  /* ============ MURKA GUNUNG ============ */
  async murka(g, a, d, hit) {
    void gloom(g, 1, 0.8, "#1f5a66");
    void runes(g, 2.4, 1, "#2ff0cf");
    g.post.vig = 0.85;
    g.cam.cut((t) => shot(P(a, 4.7 - t * 0.35, 1.4, 0.45), a.at(0.5, 1.5), 40, { range: 4, roll: 5 }));
    a.play("charge");
    a.setAura("#2fe0c4", 1);
    g.sound.play("rumble", 4.5);
    g.rumble(1);
    g.fx.sigil(a.pos, "#2ff0cf", 7, 4.4, 2.2);
    await g.wait(0.8);
    a.play("roar");
    a.rim(0.2, 1, 0.85, 2.2);
    g.sound.play("roarRhino");
    g.flash("#5affe0", 0.4, 0.3); g.shake(0.7); g.punch(0.15, 0.014, 0.5);
    g.fx.pillar(a.pos, "#2ff0cf", 2.4, 10, 1.6, 2);
    g.fx.light(() => a.at(0, 2), "#2ff0cf", 110, 2.6, { hold: true });
    await g.wait(0.7);
    // bongkah terangkat
    const N = 9;
    const grp = new THREE.Group();
    // batu bermantra: retakan toska menyala dari dalam
    const mat = g.arena.rockMat.clone();
    mat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vO;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvO = position;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vO;").replace("#include <emissivemap_fragment>", `
        vec3 q = floor(vO * 18.0) / 18.0; float w = sin(q.x * 6.0 + sin(q.y * 7.0) * 1.7) + sin(q.z * 6.5 + sin(q.x * 5.0 + q.y * 3.0) * 1.6);
        totalEmissiveRadiance += vec3(0.16, 2.2, 1.8) * step(abs(w), 0.13) + vec3(0.02, 0.16, 0.15);`);
    };
    const rocks = Array.from({ length: N }, (_, i) => {
      const big = i === N - 1, geo = new THREE.IcosahedronGeometry(big ? 1.5 : rnd(0.5, 0.85), 1), p = geo.attributes.position;
      for (let q = 0; q < p.count; q++) { const s = 0.8 + 0.32 * Math.abs(Math.sin(p.getX(q) * 5 + i) * Math.cos(p.getY(q) * 4 + p.getZ(q) * 3)); p.setXYZ(q, p.getX(q) * s, p.getY(q) * s, p.getZ(q) * s); }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = true;
      grp.add(m);
      const an = (i / (N - 1)) * 6.283;
      const st = big ? v(0, -2.5, a.home.z + F(a) * 2) : v(Math.cos(an) * rnd(3, 4.6), -1.2, Math.sin(an) * rnd(2.5, 5));
      const up = big ? v(0, 7.4, a.home.z * 0.35) : v(Math.cos(an) * 2.8, 5.2 + (i % 3) * 0.7, d.home.z + F(d) * 1.4 + Math.sin(an) * 2);
      g.fx.crack(st.clone().setY(0), big ? 5 : 2.2, "#2ff0cf", 7, 0.2);
      return { m, st, up, go: -1, from: v(0, 0, 0), to: v(0, 0, 0), big, dead: false };
    });
    let clock = 0;
    const live = g.fx.run(30, (_k, dt, t) => {
      clock = t;
      rocks.forEach((r, i) => {
        if (r.dead) return void (r.m.visible = false);
        if (r.go < 0) { const k = ease.io(Math.min(1, Math.max(0, t - i * 0.05) / 1.1)); r.m.position.lerpVectors(r.st, r.up, k); r.m.position.y += Math.sin(t * 2 + i) * 0.12; r.m.rotation.x += dt * 0.7; r.m.rotation.y += dt * 0.9; }
        else { const k = Math.min(1, (t - r.go) / (r.big ? 0.85 : 0.26)); r.m.position.lerpVectors(r.from, r.to, k * k); r.m.rotation.x += dt * 7; }
      });
    }, grp, () => { rocks.forEach((r) => r.m.geometry.dispose()); mat.dispose(); });
    const sky = g.fx.light(v(0, 3.9, d.home.z * 0.45), "#46e8d0", 120, 30, { hold: true, dist: 13 });
    g.sound.play("charge", 1.4);
    g.cam.cut((t) => g.orbit(v(0, 2.4 + t * 0.3, 0.4), 70 - t * 16, 9 + t * 2, 13, 46, { range: 13, bokeh: 2 }));
    void g.tween(1.3, () => g.fx.emit({ n: 3, pos: v(0, 0, 0), spread: [5, 0.1, 6], dir: v(0, 1, 0), cone: 0.1, speed: [1, 4], life: [0.7, 1.6], size: [0.1, 0.04], colors: ["#eafffa", "#2ff0cf"], gain: 2.6 }));
    g.fx.debris(v(0, 0, 0), 20, 5);
    await g.wait(1.35);
    d.play("windup");
    g.cam.cut((t) => shot(P(d, -3.3, 1.6 - t * 0.3, 0.55), v(0, 4.2, d.home.z + F(d) * 2.4), 60, { range: 12, bokeh: 2, roll: -4 }));
    await g.wait(0.6);
    // hujan batu
    const drop = async (i: number, to: THREE.Vector3) => { const r = rocks[i]; r.go = clock; r.from = r.m.position.clone(); r.to = to; await g.wait(r.big ? 0.85 : 0.26); r.dead = true; };
    g.cam.cut((t) => shot(v(5.6 - t * 0.3, 2.3, d.home.z + F(d) * 4.6), v(0, 1.3, d.home.z), 42, { range: 7, roll: 4 }));
    for (let i = 0; i < N - 1; i++) {
      const to = v(rnd(-1.1, 1.1), 0.3, d.home.z + rnd(-0.9, 1));
      void drop(i, to).then(() => {
        g.sound.play("heavy"); g.shake(0.45);
        g.fx.debris(to, 8, 6, [0.08, 0.36]); g.fx.dust(to, 9, 1.2); g.fx.crack(to, 2.2, "#2ff0cf", 6, 0.2); g.fx.ring(to.clone().setY(0), "#8affea", 2.2, 0.35); g.vfx.star(to, 2, "batu", 0.2); g.vfx.blast(to, 1.6, "batu", 0.5);
        if (i % 2) { flinch(g, d, 1); hit(0.09); }
      });
      await g.wait(0.13);
    }
    await g.wait(0.3);
    a.play("windup");
    g.cam.cut((t) => shot(v(1.6, 0.5, d.home.z - F(d) * 3.4), v(0, 4.4 - t * 2.4, d.home.z), 56, { range: 10, bokeh: 2 }));
    g.sound.play("fall");
    a.play("strike", { restart: true });
    g.post.lines = 0.6;
    const guard = g.ring("tangkis", 0.85);
    await drop(N - 1, d.at(0.2, 0.9));
    const q = await guard;
    parry(g, d, q);
    g.post.lines = 0;
    g.fx.stop(live); sky.t = sky.dur;
    g.sound.play("mega");
    g.hitstop(0.2);
    await g.impact(4);
    const c = d.at(0.2, 0.8);
    g.flash("#e8fffa", 1, 0.6);
    g.cam.cut((t) => g.orbit(v(0, 1.2, d.home.z * 0.5), 40 - t * 5, 18, 12.5, 40, { range: 10, bokeh: 2.5 }));
    g.slow(0.3, 0.8);
    g.shake(1.15); g.rumble(1.8); g.punch(0.4, 0.03, 1.1); g.shockwave(c, 0.1, 0.9);
    g.fx.light(c, "#8affea", 500, 1.2, { dist: 26 });
    g.vfx.boom(c, 4.4, "batu"); g.vfx.after(0.2, () => g.vfx.dome(c, 9, "batu", 0.8));
    g.fx.glow(c, "#c8fff4", 10, 0.5, 2.2);
    g.fx.ring(d.pos, "#eafffa", 8, 0.9, 2.6); g.fx.ring(d.pos, "#2ff0cf", 10.5, 1.2, 2.2);
    g.fx.crack(d.pos, 8.5, "#2ff0cf", 10, 0.5);
    g.fx.debris(d.pos, 62, 11, [0.1, 0.7]); g.fx.dustRing(d.pos, 3, 60); g.fx.sparks(c, 90, 15, ["#ffffff", "#7affea", "#1a8a80"]);
    flinch(g, d, 2.4); hit(0.64, true, DEF[q]);
    void knock(g, d, 1, 1);
    await g.wait(0.9);
    g.rumble(0);
    a.play("idle");
    for (let i = 0; i < 6; i++) { g.fx.dust(v(rnd(-3, 3), 0, d.home.z + rnd(-2, 2)), 4, 1.5); await g.wait(0.12); }
    void gloom(g, 0, 1.2, "#1f5a66"); void runes(g, 0, 1.2);
    void g.tween(1, (k) => (g.post.vig = 0.85 - 0.23 * k));
    await g.wait(0.6);
  },
};

/* ------------------------------------------------------------------ */
export async function summon(g: Game, a: Actor, w: Gaya) {
  const col = w.inti, hot = w.panas;
  g.fx.sigil(a.pos, col, 6, 2.6, 2.4);
  g.sound.play("charge", 0.9);
  g.fx.light(() => a.at(0, 1.2), col, 70, 1.9, { hold: true });
  void g.tween(0.95, () => g.fx.gather(a.at(0, 1.1), 4, 3.2, [hot, col], 0.12));
  if (w.kertas) { g.sound.play("kertas", 1); pusaran(g, a.pos, 1.5); }
  await g.wait(0.95);
  a.mat.u.uDissolveCol.value.set(col);
  a.mat.u.uDissolve.value = 1;
  a.visible = true;
  a.play("roar");
  g.sound.play(w.suara);
  g.fx.pillar(a.pos, col, 2.4, 9, 1.4, 2.2);
  g.fx.ring(a.pos, hot, 5.5, 0.7); g.fx.crack(a.pos, 4, col, 6, 0.3);
  g.fx.dustRing(a.pos, 1.7, 32);
  g.vfx.boom(a.at(0, 0.9), 2.3, w.pal);
  if (w.pal === "batu") g.fx.debris(a.pos, 24, 7);
  a.setAura(col, 1);
  void g.wait(1.5).then(() => a.setAura(col, 0));
  g.flash(col, 0.5, 0.35); g.shake(0.85); g.punch(0.2, 0.016, 0.5); g.shockwave(a.center, 0.06, 0.6);
  await g.tween(0.65, (k) => (a.mat.u.uDissolve.value = 1 - k), ease.out);
  a.mat.u.uDissolve.value = 0;
}

/** trainer berjalan masuk ke tempatnya. */
const walkIn = (g: Game, m: Actor, dist: number, dur: number) => {
  const f = v(Math.sin(m.facing), 0, Math.cos(m.facing)), from = m.home.clone().addScaledVector(f, -dist);
  m.play("walk", { speed: 1 });
  return g.tween(dur, (k) => m.pos.lerpVectors(from, m.home, k)).then(() => m.play("idle"));
};

export async function intro(g: Game) {
  const me = g.info("player"), foe = g.info("enemy");
  g.lion.visible = false; g.rhino.visible = false;
  g.sound.play("intro");
  // cahaya jendela turun ke mandala, Ki Arga melangkah masuk
  g.flash("#000000", 1, 0.9);
  g.arga.pos.copy(g.arga.home).add(v(0, 0, -2.2));
  g.cam.cut((t) => { const k = ease.io(Math.min(1, t / 2.3)); return shot(v(5.5 - k * 1.2, 3.8 - k * 0.9, 4.6 + k * 1.6), v(-9 + k * 8.2, 5.6 - k * 5, -1.5), 44, { range: 12, bokeh: 3 }); });
  await g.wait(1.5);
  void walkIn(g, g.arga, 2.2, 1.7);
  await g.wait(0.8);
  // dari samping kanan: Ki Arga tepat di bawah wajah Kala, sisi kanan layar kosong untuk potretnya
  g.cam.cut((t) => shot(v(5.0 - t * 0.1, 0.75 + t * 0.06, 0.7 - t * 0.14), v(2.5, 2.5 - t * 0.05, -8), 44, { range: 6, focus: g.arga.center, bokeh: 3 }));
  await g.wait(0.9);
  g.say("enemy", foe.open, "serius");
  g.arga.play("talk");
  await g.wait(3);
  g.say("enemy", g.monster("enemy").panggil, "teriak");
  g.arga.play("command", { restart: true });
  g.cam.cut((t) => shot(v(-2.6 + t * 0.25, 0.7, 1.7 - t * 0.2), v(0.3, 1.6, -3.4), 42, { range: 6, roll: 3 }));
  await summon(g, g.rhino, g.gaya("enemy"));
  await g.wait(0.6);
  g.rhino.play("idle");
  g.store.set({ line: null });
  // penantang: langkah kaki dulu, baru wajah
  const m = g.raka, f = v(Math.sin(m.facing), 0, Math.cos(m.facing));
  void walkIn(g, m, 2.4, 2.1);
  g.cam.cut((t) => { const k = ease.io(Math.min(1, t / 2)); return shot(m.pos.clone().addScaledVector(f, 3.3).add(v(-0.75, 0.3 + k * 0.72, 0)), m.pos.clone().add(v(0.42, 0.3 + k * 0.86, 0)), 32, { range: 3.2, bokeh: 5, focus: m.pos.clone().setY(1) }); });
  await g.wait(2.2);
  g.say("player", me.open, "bicara");
  m.play("talk");
  await g.wait(2.7);
  g.say("player", g.monster("player").panggil, "teriak");
  m.play("command", { restart: true });
  g.sound.play("whoosh");
  await g.wait(0.45);
  const w = g.gaya("player");
  // monster berekor mekar butuh bingkai lebih lebar, di sebelah kanan potret pemanggilnya
  g.cam.cut((t) => (w.kertas ? shot(v(3.0 - t * 0.2, 0.6, -2.2 + t * 0.15), v(0.95, 1.75, 3.3), 46, { range: 6, roll: -3 }) : shot(v(2.9 - t * 0.2, 0.55, -0.6 + t * 0.15), v(-0.1, 1.45, 3.3), 42, { range: 6, roll: -3 })));
  await summon(g, g.lion, w);
  if (w.kertas) {
    await g.wait(0.35);
    g.store.set({ line: null });
    g.sound.play("whoosh");
    g.cam.cut((t) => shot(P(g.lion, 6.4 - t * 0.5, 0.9 - t * 0.3, 0.55), g.lion.at(0, 1.72), 40, { range: 5, bokeh: 4, roll: 3 - t * 2 }));
    await g.wait(1.15);
  } else await g.wait(0.55);
  g.lion.play("idle");
  g.store.set({ line: null });
  g.raka.play("idle"); g.arga.play("idle");
  // tatap muka
  // layar tegak: diambil serong supaya keduanya muat
  g.cam.cut((t) => (g.camera.aspect < 1 ? g.orbit(v(0.1, 1.3, 0), 30 - t * 5, 9, 13, 36, { range: 10, bokeh: 2 }) : shot(v(8.6 - t * 0.5, 1.2, 0.1), v(0, 1.35, 0), 40, { range: 10, bokeh: 2 })));
  g.store.set({ card: { name: "MULAI!", el: "Surya", big: true } });
  g.sound.play("heavy"); g.shake(0.4); g.post.lines = 0.5;
  void g.tween(0.8, (k) => (g.post.lines = 0.5 * (1 - k)));
  await g.wait(1.15);
  g.store.set({ card: null });
}

/** tanggapan saat karakter diklik di sela giliran. */
export async function react(g: Game, a: Actor) {
  const menu = () => g.store.state.phase === "menu";
  if (a === g.lion || a === g.rhino) {
    const warm = a === g.lion, w = g.gaya(warm ? "player" : "enemy"), col = w.inti;
    a.play("roar", { restart: true });
    g.sound.play(w.suara);
    g.shake(warm ? 0.22 : 0.35);
    g.fx.ring(a.pos, col, 3, 0.5, 1.4);
    g.vfx.ripple(a.at(0.8, 1.3), 5, 0.03, 0.5);
    g.fx.dust(a.pos, 8, 1);
    await g.wait(0.9);
    if (menu()) a.play("idle");
    return;
  }
  const side: Side = a === g.raka ? "player" : "enemy", lines = g.info(side).poke;
  g.say(side, lines[Math.floor(Math.random() * lines.length)], side === "player" ? "bicara" : "serius");
  const mine = g.store.state.line;
  a.play("talk");
  await g.wait(1.9);
  if (g.store.state.line === mine) g.store.set({ line: null });
  if (menu()) a.play("idle");
}

/** Ki Arga menang: tangannya terangkat sekali dan monsternya berhenti mengamuk. Waktunya mengikuti klip `wibawa` di `tokoh/gerak.ts`. */
async function ditenangkan(g: Game, m: Game["rhino"]) {
  await g.wait(1.6);
  m.play("idle"); g.sound.play("land"); g.fx.dustRing(m.pos, 1.1, 16);
  await g.tween(0.2, (k) => (m.squash = 0.07 * k));
  await g.tween(0.8, (k) => (m.squash = 0.07 * (1 - k)), ease.out);
}

export async function finale(g: Game, r: "win" | "lose") {
  const loser = r === "win" ? g.rhino : g.lion, winner = r === "win" ? g.lion : g.rhino;
  const kalah = g.gaya(r === "win" ? "enemy" : "player"), menang = g.gaya(r === "win" ? "player" : "enemy");
  const wm = r === "win" ? g.raka : g.arga, lm = r === "win" ? g.arga : g.raka;
  g.store.set({ bars: true, hud: false });
  g.cam.cut((t) => shot(P(loser, 3.9 - t * 0.12, 2.0, 0.8), loser.at(0, 1.0), 36, { range: 4, roll: 3 }));
  loser.play("hurt");
  g.slow(0.35, 1);
  g.sound.play(kalah.suara);
  await g.wait(0.45);
  loser.play("faint");
  await g.wait(0.45);
  g.sound.play("land"); g.shake(0.6); g.fx.dustRing(loser.pos, 1.5, 34);
  await g.wait(1);
  loser.mat.u.uDissolveCol.value.set(kalah.inti);
  g.vfx.haze(() => loser.at(0, 1), 5, 1.6, 0.014);
  void g.tween(1.5, (k) => {
    loser.mat.u.uDissolve.value = k;
    g.fx.emit({ n: 3, pos: loser.at(0, 1), spread: [1.2, 0.9, 0.9], dir: v(0, 1, 0), cone: 0.25, speed: [0.8, 2.6], life: [0.9, 2], size: [0.12, 0.03], colors: [kalah.panas, kalah.inti], gain: 2.6 });
  });
  await g.wait(1.3);
  loser.visible = false;
  // yang kalah menunduk dulu, baru kamera pindah ke pemenang
  lm.play("lose");
  const lf = v(Math.sin(lm.facing), 0, Math.cos(lm.facing)), ls = r === "win" ? "enemy" : "player";
  g.cam.cut((t) => shot(lm.pos.clone().addScaledVector(lf, 3.4 - t * 0.12).add(v(r === "win" ? 0.6 : -0.6, 0.95, 0)), lm.pos.clone().add(v(r === "win" ? -0.4 : 0.4, 1.05, 0)), 32, { range: 3, bokeh: 5 }));
  g.say(ls, g.info(ls).lose, "sedih");
  await g.wait(2.2);
  g.store.set({ line: null });
  wm.play("win");
  winner.play("roar");
  if (r === "lose") void ditenangkan(g, winner);
  g.sound.play(r);
  g.sound.play(menang.suara);
  g.fx.sparks(winner.center, 40, 8, menang.pal === "tinta" || menang.pal === "angin" ? ["#ffffff", menang.panas, menang.inti] : undefined);
  const mid = mixv(winner.home, wm.home, 0.5);
  const s = r === "win" ? 1 : -1;
  let low = 0; // sesudah dialog, pandangan turun supaya wajah ada di atas tulisan Menang/Kalah
  g.cam.cut((t) => shot(v(mid.x + 1.4 + t * 0.1, 1.0 + Math.min(t, 8) * 0.08, mid.z - s * (6.4 - Math.min(t, 8) * 0.12 + low * (r === "win" ? 0.9 : 2.6))), v(mid.x, 1.45 - low * (r === "win" ? 1.05 : 0.95), mid.z), 38, { range: 5 }));
  void g.tween(6, () => { if (r === "win" && Math.random() < 0.5) g.fx.emit({ n: 2, pos: v(0, 5, 2), spread: [4, 1, 4], dir: v(0, -1, 0), cone: 0.5, speed: [0.4, 1.4], life: [2, 4], size: [0.11, 0.08], colors: [["#ffd24a", "#f0a030"], ["#e8483a", "#c0262c"], ["#fff3c0", "#f0dcb8"]][Math.floor(Math.random() * 3)], kind: "leaf", gain: 1.4 }); });
  g.say(r === "win" ? "player" : "enemy", g.info(r === "win" ? "player" : "enemy").win, r === "win" ? "senang" : "serius");
  await g.wait(r === "win" ? 2.8 : 3.4); // lawan: tunggu tangannya turun ke belakang punggung
  g.store.set({ line: null });
  void g.tween(1.1, (k) => (low = k * k * (3 - 2 * k)));
}

/** ADEGAN MONSTER LIAR: muncul dari rumput sesudah kaca pecah, jurus umum untuk monster mana pun, dan penangkapan dengan kartu suci. */
import * as THREE from "three";
import type { Gaya, Grade, Move, Side } from "./data";
import type { Game } from "./game";
import type { Liar } from "./kantong";
import { arc, ATK, DEF, ease, flinch, gloom, knock, mixv, P, parry, rnd, shot, v, type Hit } from "./panggung";
import { summon } from "./scenes";
import { patukan } from "./sarpana";
import { rahangKaldera } from "./kaldera";
import type { Actor } from "./sprite";


const HELAI = ["#cfe070", "#9cc852", "#66a448", "#e0b050"];

const daun = (g: Game, p: THREE.Vector3, n: number, k = 1) => g.fx.emit({ n, pos: p, spread: [0.7 * k, 0.4, 0.5 * k], dir: v(0, 1, 0), cone: 0.9, speed: [1.2, 4.5 * k], drag: 1.6, gravity: 3.4, swirl: 2, life: [0.7, 1.7], size: [0.13, 0.08], colors: HELAI, kind: "leaf", add: false, floor: 0.04 });
const butir = (g: Game, p: THREE.Vector3, n: number, warna: string[], cepat = 4, naik = 0) => g.fx.emit({ n, pos: p, spread: 0.15, dir: v(0, 1, 0), cone: 1, speed: [cepat * 0.3, cepat], drag: 2.2, gravity: -naik, life: [0.45, 1.2], size: [0.15, 0.05], colors: warna, gain: 2.6, kind: "square" });

/* ---------- muncul ---------- */
/** kaca masih berjatuhan: hutan terlihat, rumput di seberang bergoyang, lalu monsternya melompat keluar. */
export async function munculLiar(g: Game, liar: Liar, nama: string) {
  const { lion: s, rhino: d, raka } = g, w = g.gaya("enemy"), semak = v(0.5, 0, -8.6), S = g.store; s.visible = d.visible = false; raka.play("brace");
  g.cam.cut((t) => g.orbit(v(0, 1.1, -2.4), 34 + t * 3.2, 13 + t * 0.7, 15.4 - Math.min(1.6, t * 0.5), 32, { range: 9, bokeh: 3 }));
  await g.wait(0.85); for (let i = 0; i < 3; i++) { daun(g, semak.clone().setY(0.9), 9, 0.7 + i * 0.25); g.sound.play("langkah-rumput", 1 + i * 0.4); g.shake(0.06 + i * 0.05); await g.wait(0.24); }
  // melompat keluar sebagai siluet, warnanya baru kembali saat mendarat
  d.pos.copy(semak); d.facing = 0; d.visible = true; d.play(d.punya("leap") ? "leap" : "run"); d.flash(0.04, 0.12, 0.12, 0.92); daun(g, semak.clone().setY(1), 46, 1.6); g.sound.play("whoosh"); g.vfx.trail(d, 0.62, w.inti, 0.05);
  await arc(g, d, d.home.clone(), 2.5, 0.62, ease.lin);
  g.sound.play("land"); g.sound.play(w.suara); g.shake(0.75); g.hitstop(0.07); g.fx.dustRing(d.pos, 1.5, 34); daun(g, d.at(0, 0.3), 22, 1.3); g.fx.ring(d.pos, w.inti, 4.6, 0.7); g.punch(0.16, 0.012, 0.5); g.shockwave(d.center, 0.05, 0.6); d.play("roar", { restart: true });
  void g.tween(0.35, (k) => d.flash(0.04, 0.12, 0.12, 0.92 * (1 - k)));
  g.cam.cut((t) => shot(v(3.1 - t * 0.25, 1.5, 3.0 - t * 0.2), d.at(0, 1.25), 38, { range: 5, bokeh: 4, roll: -2 })); S.set({ narasi: `${nama} liar muncul` }); await g.wait(1.45);
  // pemain memanggil monsternya
  g.cam.cut((t) => shot(v(3.4 - t * 0.2, 1.7, -2.6), v(-0.6, 1.1, 3.5), 40, { range: 6, bokeh: 3.4, roll: 2 })); S.set({ narasi: `Maju, ${g.monster("player").name}` }); raka.play("command", { restart: true }); g.sound.play("whoosh"); await g.wait(0.2); await summon(g, s, g.gaya("player")); await g.wait(0.45); S.set({ narasi: null });
}

/* ---------- jurus umum ---------- */
/** dipakai monster liar, dan monster tangkapan yang jurus aslinya hanya dibuat untuk sisi lawan. */
export async function jurusLiar(g: Game, side: Side, m: Move, hit: Hit): Promise<Grade | void> {
  const a = side === "player" ? g.lion : g.rhino, d = side === "player" ? g.rhino : g.lion, w = g.gaya(side), M = g.monster(side).moves, i = M.indexOf(m); g.store.set({ card: null });
  if (a.name === "sarpana" && m.id === "kaldera") return rahangKaldera(g, a, d, hit);
  if (a.name === "sarpana" && m.id === "patuk") return patukan(g, a, d, hit, [1]);
  if (!m.power) return bangga(g, a, w); if (m.tag === "Pamungkas") return amukan(g, side, a, d, w, hit); return i % 2 === 0 ? terkam(g, side, a, d, w, hit) : semburan(g, side, a, d, w, hit);
}
const tekan = (g: Game, side: Side, lead: number) => g.ring(side === "player" ? "serang" : "tangkis", lead);
const kali = (side: Side, q: Grade) => (side === "player" ? ATK[q] : DEF[q]);
function hantam(g: Game, side: Side, a: Actor, d: Actor, w: Gaya, q: Grade, hit: Hit, frac: number, last: boolean, sudut: number) {
  const c = mixv(d.center, a.center, 0.32), k = last ? 1 : 0.7; if (side === "enemy") parry(g, d, q); g.sound.play(last ? "heavy" : "hit"); g.vfx.slash(c, 4.4 * k, sudut, w.pal, 0.46, sudut > 1 ? -1 : 1); g.vfx.star(c, 3.4 * k, w.pal, 0.26); g.vfx.blast(c, 2.6 * k, w.pal, 0.6);
  g.fx.sparks(c, last ? 42 : 20, 10, ["#ffffff", w.panas, w.inti]); g.fx.light(c, w.inti, 60 * k, 0.3); daun(g, d.at(0, 0.3), last ? 16 : 7); flinch(g, d, last ? 1.4 : 0.8); hit(frac, last, kali(side, q)); g.shake(last ? 0.7 : 0.35); g.hitstop(last ? 0.11 : 0.05); g.punch(0.12 * k, 0.01 * k, 0.35);
}
async function terkam(g: Game, side: Side, a: Actor, d: Actor, w: Gaya, hit: Hit) {
  const x = side === "player" ? 1 : -1; g.cam.cut((t) => shot(P(a, 4.6 - t * 0.5, 2.9 * x, 1.35), a.at(0.6, 0.95), 38, { range: 4.5, roll: -3 * x })); a.play("windup"); g.sound.play("growl"); g.fx.gather(a.at(0.4, 0.8), 26, 1.8, [w.panas, w.inti], 0.1); void g.tween(0.5, (k) => (a.squash = k * 0.12)); await g.wait(0.5);
  g.cam.cut((t) => shot(P(d, 4.4 - t * 0.6, -4.4 * x, 1.7), mixv(a.center, d.center, 0.62), 42, { range: 7, roll: 3 * x })); const q = tekan(g, side, 0.74); a.squash = 0; a.play(a.punya("run") ? "run" : "leap"); a.speed = 1.5; g.vfx.trail(a, 0.7, w.inti); g.sound.play("dash"); g.post.lines = 0.5; void g.tween(0.7, (k) => (g.post.lines = 0.5 * (1 - k)));
  await g.wait(0.18); void arc(g, a, P(d, 1.5, 0.1 * x, 0), 1.2, 0.56, ease.in2).then(() => a.play("strike", { restart: true })); const h = await q; a.speed = 1; hantam(g, side, a, d, w, h, hit, 1, true, 0.5 * x); void knock(g, d, h === "miss" ? 1.0 : 0.6); g.fx.dustRing(d.pos, 1.1, 22);
  await g.wait(0.55); a.play("idle"); await arc(g, a, a.home.clone(), 0.9, 0.42); g.fx.dust(a.pos, 8, 0.7); await g.wait(0.2); return h;
}
async function semburan(g: Game, side: Side, a: Actor, d: Actor, w: Gaya, hit: Hit) {
  const x = side === "player" ? 1 : -1; g.cam.cut((t) => shot(P(a, 4.9 - t * 0.4, -2.7 * x, 1.2), a.at(0.5, 1.15), 38, { range: 4.5, roll: 3 * x })); a.play("windup"); void gloom(g, 0.32, 0.5, w.inti); const mulut = () => a.at(1.05, a.height * 0.62); void g.tween(0.75, () => g.fx.gather(mulut(), 3, 1.7, [w.panas, w.inti], 0.11)); g.fx.glow(mulut, w.inti, 1.5, 0.95, 2.4, 1); g.sound.play("charge"); await g.wait(0.75);
  g.cam.cut((t) => shot(P(d, 5.6 - t * 0.3, 3.9 * x, 1.9), mixv(a.center, d.center, 0.5), 44, { range: 8, roll: -2 * x })); const q = tekan(g, side, 0.8); a.play(a.punya("breath") ? "breath" : "roar", { restart: true }); g.sound.play("boom", 0.7); g.shake(0.3); const dari = mulut(), bola = dari.clone(); let maju = 0;
  g.fx.light(() => bola, w.inti, 50, 0.8, { hold: true }); void g.tween(0.8, (k) => { maju = ease.in2(k); bola.lerpVectors(dari, d.center, maju); bola.x += Math.sin(k * 9) * 0.22 * (1 - k); bola.y += Math.sin(k * Math.PI) * 0.35; g.fx.emit({ n: 6, pos: bola, spread: 0.2, cone: 1, speed: [0.2, 1.4], drag: 2, life: [0.2, 0.55], size: [0.34, 0.08], colors: ["#ffffff", w.panas, w.inti], gain: 2.4, kind: "square" }); if (Math.random() < 0.35) g.vfx.star(bola.clone(), 1.1, w.pal, 0.14); });
  const h = await q; g.vfx.boom(d.center, 2.4, w.pal); g.vfx.dome(d.center, 2.3, w.pal, 0.5); hantam(g, side, a, d, w, h, hit, 1, true, 1.6); void knock(g, d, 0.7); g.fx.crack(d.pos, 3, w.inti, 4, 0.4); void gloom(g, 0, 0.7); a.play("idle"); await g.wait(1.0); return h;
}
async function bangga(g: Game, a: Actor, w: Gaya) {
  g.cam.cut((t) => shot(P(a, 5.2 - t * 0.4, 2.4, 1.3), a.at(0, 1.1), 36, { range: 5 })); a.play("windup"); await g.wait(0.3); a.play("roar", { restart: true }); g.sound.play(w.suara); g.sound.play("buff"); a.setAura(w.inti, 1); g.fx.ring(a.pos, w.inti, 4.2, 0.8); g.fx.pillar(a.pos, w.inti, 2, 7, 1.1, 0.8); daun(g, a.at(0, 0.4), 26, 1.4); g.shake(0.4); void g.tween(1.1, () => butir(g, a.at(0, 0.3).add(v(rnd(-0.9, 0.9), 0, rnd(-0.9, 0.9))), 1, [w.panas, w.inti], 1.4, 2.4)); await g.wait(1.35); a.play("idle");
}
async function amukan(g: Game, side: Side, a: Actor, d: Actor, w: Gaya, hit: Hit) {
  const x = side === "player" ? 1 : -1; g.cam.cut((t) => shot(P(a, 5 + a.height * 0.7 - t * 0.5, 2.2 * x, 0.85), a.at(0, a.height * 0.5), 40, { range: 5, roll: -5 * x })); a.play("roar"); g.sound.play(w.suara); a.setAura(w.inti, 1); void gloom(g, 0.78, 0.6, w.inti); g.fx.pillar(a.pos, w.inti, 2.8, 10, 1.4, 0.8); g.fx.sigil(a.pos, w.inti, 6, 2.2, 2.2); g.shake(0.6); g.shockwave(a.center, 0.05, 0.7); await g.wait(1.05);
  let akhir: Grade = "miss"; for (let i = 0; i < 3; i++) { const s = i % 2 ? -1 : 1, last = i === 2; g.cam.cut((t) => shot(P(d, 4.2 - t * 0.4, 3.6 * s * x, last ? 1.0 : 2.1), d.at(0.4, 1.1), 42, { range: 6, roll: 5 * s })); const q = tekan(g, side, last ? 0.86 : 0.6); a.play(last && a.punya("leap") ? "leap" : "run", { restart: true }); g.vfx.trail(a, 0.6, w.inti, 0.04); g.sound.play("dash"); void arc(g, a, P(d, last ? 1.4 : 1.6, 1.1 * s * (last ? 0 : 1), 0), last ? 2.8 : 0.7, last ? 0.82 : 0.56, last ? ease.in2 : ease.lin).then(() => a.play("strike", { restart: true })); const h = await q; hantam(g, side, a, d, w, h, hit, last ? 0.46 : 0.27, last, i * 0.9 + 0.3); if (last) { akhir = h; void g.impact(2); g.vfx.boom(d.center, 3.4, w.pal); g.vfx.dome(d.center, 3.2, w.pal, 0.6); g.fx.crack(d.pos, 5, w.inti, 6, 0.6); g.fx.debris(d.pos, 14, 6); void knock(g, d, 1.2); } await g.wait(last ? 0.7 : 0.16); }
  a.setAura(w.inti, 0); void gloom(g, 0, 0.8); a.play("idle"); await arc(g, a, a.home.clone(), 1.1, 0.5); await g.wait(0.3); return akhir;
}

/* ---------- akhir ---------- */
/** monster liar kalah: rebah lalu lari kembali ke dalam rumput sebagai butiran cahaya. */
export async function usaiLiar(g: Game, menang: boolean) {
  const kalah = menang ? g.rhino : g.lion, juara = menang ? g.lion : g.rhino, w = g.gaya(menang ? "enemy" : "player"); g.store.set({ bars: true, hud: false }); g.cam.cut((t) => shot(P(kalah, 4.8 - t * 0.12, 2.4, 1.0), kalah.at(0, 0.95), 38, { range: 5, roll: 3 })); kalah.play("hurt"); g.slow(0.4, 0.8); g.sound.play(w.suara, 0.8); await g.wait(0.4); kalah.play("faint"); await g.wait(0.45); g.sound.play("land"); g.shake(0.5); g.fx.dustRing(kalah.pos, 1.4, 28); daun(g, kalah.at(0, 0.2), 16); await g.wait(0.7);
  kalah.mat.u.uDissolveCol.value.set(w.inti); await g.tween(1.1, (k) => { kalah.mat.u.uDissolve.value = k; g.fx.emit({ n: 3, pos: kalah.at(0, 0.7), spread: [1, 0.6, 0.8], dir: v(0, 1, 0), cone: 0.3, speed: [0.6, 2.2], life: [0.8, 1.7], size: [0.13, 0.04], colors: [w.panas, w.inti], gain: 2.3, kind: "square" }); }); kalah.visible = false;
  g.cam.to(g.orbit(v(menang ? -0.8 : 0, 1.1, menang ? 2.6 : -2.2), menang ? 150 : 30, 12, 8.6, 34, { range: 6 }), 0.9); juara.play("roar", { restart: true }); g.raka.play(menang ? "win" : "lose"); g.sound.play(menang ? "win" : "lose"); await g.wait(1.2);
}
/** kabur: mundur dan tertutup daun. */
export async function kaburLiar(g: Game) { g.store.set({ phase: "scene", hud: false, bars: true }); g.cam.cut((t) => shot(v(-5.4 - t * 0.2, 2.1, 7.6 + t * 0.3), v(-0.9, 1.0, 2.6), 42, { range: 8, bokeh: 2.6 })); g.raka.play("command", { restart: true }); g.sound.play("dash"); for (let i = 0; i < 4; i++) { daun(g, g.raka.at(0.6, 0.6), 24, 1.8); daun(g, g.lion.at(0.6, 0.6), 24, 1.8); await g.wait(0.12); } g.lion.visible = g.raka.visible = false; await g.wait(0.45); }

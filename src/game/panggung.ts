/** Alat panggung yang dipakai semua adegan: titik relatif, kamera, benturan, suasana. */
import * as THREE from "three";
import type { Game, Shot } from "./game";
import type { Grade } from "./data";
import type { Actor } from "./sprite";

export const ease = {
  lin: (k: number) => k,
  out: (k: number) => 1 - (1 - k) ** 3,
  out5: (k: number) => 1 - (1 - k) ** 5,
  in: (k: number) => k * k * k,
  in2: (k: number) => k * k,
  io: (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2),
  back: (k: number) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2,
};

const V = THREE.Vector3;
export const v = (x: number, y: number, z: number) => new V(x, y, z);
export const mixv = (a: THREE.Vector3, b: THREE.Vector3, k: number) => a.clone().lerp(b, k);
export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export type Hit = (frac: number, last?: boolean, mul?: number) => void;
/** pengaruh ketepatan tekan pada kerusakan. */
export const ATK: Record<Grade, number> = { perfect: 1.3, good: 1.1, miss: 0.85 };
export const DEF: Record<Grade, number> = { perfect: 0.3, good: 0.55, miss: 1 };

/** titik relatif: maju sepanjang arah hadap awal, x dunia, tinggi. */
export const F = (a: Actor) => (a.home.z > 0 ? -1 : 1);
export const P = (a: Actor, fwd: number, x: number, y: number) => v(a.home.x + x, y, a.home.z + F(a) * fwd);
export const shot = (pos: THREE.Vector3, look: THREE.Vector3, fov = 32, extra: Partial<Shot> = {}): Shot => ({ pos, look, fov, ...extra });

/** gerak melompat berbusur. */
export const arc = (g: Game, a: Actor, to: THREE.Vector3, h: number, dur: number, e = ease.lin) => {
  const from = a.pos.clone();
  return g.tween(dur, (k) => { a.pos.lerpVectors(from, to, k); a.pos.y = from.y + (to.y - from.y) * k + Math.sin(k * Math.PI) * h; }, e);
};
export const knock = async (g: Game, d: Actor, dist: number, back = 0.55) => {
  const to = P(d, -dist, 0, 0), from = d.pos.clone();
  await g.tween(0.16, (k) => d.pos.lerpVectors(from, to, k), ease.out);
  void g.wait(back).then(() => g.tween(0.35, (k) => d.pos.lerpVectors(to, d.home, k), ease.io));
};
export const flinch = (g: Game, d: Actor, power = 1) => {
  d.play("hurt", { then: "idle", restart: true });
  d.flash(1, 1, 1, 0.75);
  void g.tween(0.11, (k) => d.flash(1, 1, 1, 0.75 * (1 - k)), ease.lin, true);
  void g.tween(0.4, (k) => (d.shakeX = Math.sin(k * 46) * 0.13 * power * (1 - k)), ease.lin, true);
};
/** tangkisan pemain: perisai menyala di titik benturan, tenaga bertambah kalau sempurna. */
export const parry = (g: Game, d: Actor, q: Grade) => {
  if (q === "miss") return;
  const top = q === "perfect", pal = g.gaya("player").pal;
  g.vfx.shield(() => d.at(1.0, 1.15), top ? 4.6 : 3.6, top ? "emas" : pal, top ? 1 : 0.7);
  g.vfx.star(d.at(1.1, 1.2), top ? 4 : 2.6, top ? "emas" : pal, 0.28);
  g.sound.play("guard");
  g.fx.sparks(d.at(1, 1.2), top ? 50 : 22, 11, pal === "api" ? ["#ffffff", "#ffe07a", "#ff9a2a"] : ["#ffffff", g.gaya("player").panas, g.gaya("player").inti]);
  g.popup(d.at(0, 2.9), top ? "TANGKIS SEMPURNA" : "TANGKIS", "buff");
  if (top) { g.gain("player", 14); g.flash("#fff3c0", 0.4, 0.25); }
};
export const gloom = (g: Game, to: number, dur: number, color = "#8d9cd6") => { g.arena.setMood(color); const f = g.arena.gloom; return g.tween(dur, (k) => (g.arena.gloom = f + (to - f) * k)); };
export const runes = (g: Game, to: number, dur: number, color?: string) => { if (color) g.arena.runeColor.value.set(color); const f = g.arena.runes.value; return g.tween(dur, (k) => (g.arena.runes.value = f + (to - f) * k)); };
export type Adegan = (g: Game, a: Actor, d: Actor, hit: Hit) => Promise<Grade | void>;

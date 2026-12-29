import assert from "node:assert/strict";
import { test } from "node:test";
import type { WebGLRenderer } from "three";
import { SAPTA } from "../../src/game/peta/sapta";
import { BESAR, BatuSapta, PPU, SEL } from "../../src/game/tokoh/sapta";
import { jaringSapta, PECAHAN } from "../../src/game/tokoh/saptaBentuk";
import { B, cat } from "../../src/game/tokoh/saptaCat";

const j = jaringSapta(SAPTA.map((b) => b.id)), milik = (t: number) => Array.from({ length: j.banyak }, (_, i) => i).filter((i) => j.tulang[i] === t);

test("setiap Batu Sapta punya bentuk utuh, arah permukaan, dan muat di petaknya dari semua putaran", () => {
  assert.ok([...j.p, ...j.n].every(Number.isFinite));
  for (let i = 0; i < j.banyak; i++) assert.ok(Math.hypot(...j.n.slice(i * 3, i * 3 + 3)) > 0.99, `arah titik ${i}`);
  const batas = SEL / PPU / BESAR / 2;
  SAPTA.forEach((b, t) => { const q = milik(t); assert.ok(q.length > 40, b.nama); for (const i of q) { const [x, y, z] = j.p.slice(i * 3, i * 3 + 3), r = Math.hypot(x, z); assert.ok(r < batas, `${b.nama} lebar ${r}`); assert.ok(Math.abs(y) * Math.cos(0.2) + r * Math.sin(0.2) < batas + 0.06, `${b.nama} tinggi ${y}`); } });
});

test("ketujuh batu berbeda siluet, warna, nama, dan ikon", () => {
  const siluet = SAPTA.map((_, t) => { const lebar = new Array(16).fill(0); for (const i of milik(t)) { const k = Math.max(0, Math.min(15, Math.floor((j.p[i * 3 + 1] + 1.2) / 0.15))); lebar[k] = Math.max(lebar[k], Math.abs(j.p[i * 3])); } return lebar; });
  for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) assert.ok(siluet[a].reduce((s, x, k) => s + Math.abs(x - siluet[b][k]), 0) > 1.2, `${SAPTA[a].nama} mirip ${SAPTA[b].nama}`);
  for (const k of ["nama", "warna", "wujud", "simpan"] as const) assert.equal(new Set(SAPTA.map((b) => b[k])).size, 7);
  assert.equal(new Set(SAPTA.map((b) => b.ikon.join())).size, 7);
  for (const b of SAPTA) { assert.equal(b.ikon.length, 9); assert.ok(b.ikon.every((r) => /^[.#+]{9}$/.test(r)), b.nama); }
  for (const w of Object.values(cat)) assert.equal(w.w.length, 8); assert.ok(Object.keys(B).length * 8 < 255);
});

test("tiap batu tetap di petaknya sendiri, dan pecahannya mengikuti Batu Wengi", () => {
  class Uji extends BatuSapta { get tulang() { return this.R.tulang; } }
  const m = new Uji({} as WebGLRenderer);
  for (const t of [0, 1.3, 9]) { m.pose("idle", t); const c = m.tulang.map((q) => [q.elements[12], q.elements[13]]); for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) assert.ok(Math.hypot(c[a][0] - c[b][0], c[a][1] - c[b][1]) * PPU * BESAR >= SEL - 1e-6); const w = SAPTA.findIndex((b) => b.id === "wengi"); assert.ok(Math.hypot(c[PECAHAN][0] - c[w][0], c[PECAHAN][1] - c[w][1]) < 0.4); }
});

/** Padang Watu Tegak: semua jalan sampai, pintunya tidak berbalik, jembatan di Lembah hanya bisa diseberangi sesudah jadi, dan teka-teki bayangannya bisa diselesaikan. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { alas, Halangan, tinggi, type P2 } from "../../src/game/peta/denah";
import * as L from "../../src/game/peta/denahLembah";
import * as T from "../../src/game/peta/denahWatu";
import { bangunLembah } from "../../src/game/peta/lembahBangun";
import { Lod } from "../../src/game/peta/lod";
import { bangunWatu } from "../../src/game/peta/watuBangun";
import { PerspectiveCamera } from "three";

const jeda = async () => {};
function sampai(r: Halangan, hx: number, [x, z]: P2, [u, v]: P2) { const p = r.jalur(hx + x, z, hx + u, v), q = p[p.length - 1]; return !!q && Math.hypot(q[0] - hx - u, q[1] - v) < 0.3; }

test("Lembah: tepi timur baru bisa dicapai sesudah jembatannya jadi", async () => {
  L.TITIAN.jadi = false; const r = new Halangan(L.WILAYAH, (x, z) => L.tertutup(x - L.HX, z)); await bangunLembah(r, new Lod(), new PerspectiveCamera(), jeda); r.siapkan();
  const barat: P2 = [5.2, 14.6], tiba: P2 = [L.TIMUR.tiba.x, L.TIMUR.tiba.z], pintu: P2 = [L.TIMUR.x + 0.2, L.TIMUR.z];
  assert.ok(!sampai(r, L.HX, barat, tiba), "sebelum dibangun kalinya memutus jalan");
  L.TITIAN.jadi = true; r.perbarui({ x0: L.HX + 5, x1: L.HX + 14, z0: 13, z1: 16.2 });
  assert.ok(sampai(r, L.HX, barat, tiba)); assert.ok(sampai(r, L.HX, barat, pintu)); assert.ok(sampai(r, L.HX, tiba, [L.TIBA.x, L.TIBA.z])); assert.ok(tiba[0] < L.TIMUR.x - 1, "tidak langsung memicu pintunya lagi");
  for (let x = L.TITIAN.x0 + 0.05; x < L.TITIAN.x1; x += 0.1) { const y = tinggi(L.HX + x, L.TITIAN.z); assert.ok(r.bisa(L.HX + x, L.TITIAN.z, y), `papan x=${x.toFixed(1)}`); assert.equal(alas(L.HX + x, L.TITIAN.z), "kayu"); }
  for (const x of [L.TITIAN.x0, L.TITIAN.x1]) assert.ok(Math.abs(L.lantaiTitian(x) - L.dasar(x, L.TITIAN.z)) < 0.2, "ujung jembatan rata dengan tanah"); L.TITIAN.jadi = false;
});
test("Padang: semua tempat terjangkau dan pulang lewat barat", async () => {
  const r = new Halangan(T.WILAYAH, (x, z) => T.tertutup(x - T.HX, z)); await bangunWatu(r, new Lod(), jeda); r.siapkan(); const tiba: P2 = [T.TIBA.x, T.TIBA.z]; assert.ok(T.TIBA.x > T.PINTU.x + 1);
  for (const q of [[T.PINTU.x - 0.2, T.PINTU.z], [-4.5, 5.5], [-12.4, -1.2], [3.6, -6.8], [3.6, -13.4], [13.4, -1.6], [12.4, 3.8], [T.PETA_BATU.x - 0.2, T.PETA_BATU.z + 1.5]] as P2[]) { assert.ok(sampai(r, T.HX, tiba, q), `ke ${q}`); assert.ok(sampai(r, T.HX, q, tiba), `dari ${q}`); }
  // tiap perhentian bisa didorong dari dua sisi
  for (let i = 0; i < 3; i++) for (let s = 0; s < T.HENTI; s++) for (const k of [-1, 1]) { const [x, z] = T.letakGeser(i, s), q: P2 = [x + T.ALUR[0] * 0.8 * k, z + T.ALUR[1] * 0.8 * k]; assert.ok(sampai(r, T.HX, tiba, q), `batu ${i} henti ${s} sisi ${k}`); }
});
test("Teka-teki: hanya satu susunan yang bayangannya bersambung", () => {
  const jauh = (a: P2, b: P2) => { const dx = b[0] - a[0], dz = b[1] - a[1]; return Math.abs(dx * T.ALUR[0] + dz * T.ALUR[1]); }; let n = 0;
  for (let a = 0; a < T.HENTI; a++) for (let b = 0; b < T.HENTI; b++) for (let c = 0; c < T.HENTI; c++) { const s = [a, b, c].map((q, i) => T.letakGeser(i, q)), peta: P2 = [T.PETA_BATU.x, T.PETA_BATU.z]; if (jauh(s[0], s[1]) < 0.3 && jauh(s[1], s[2]) < 0.3 && jauh(s[2], peta) < 0.3) { n++; assert.deepEqual([a, b, c], T.GESER.map((q) => q.benar)); } }
  assert.equal(n, 1); assert.ok(T.TINGGI_GESER * T.PANJANG > T.JARAK - 0.3, "bayangannya cukup panjang sampai ke batu berikutnya"); assert.ok(T.GESER.every((q) => q.awal !== q.benar));
});

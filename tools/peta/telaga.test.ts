/** Pasar Telaga: semua lapak, dermaga, teras, dan tiga bekas Kedipa terjangkau; pintunya tidak berbalik; jalan timur masih tertutup akar; pedati di padang baru membuka jalan sesudah beres. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { PerspectiveCamera } from "three";
import { alas, Halangan, tinggi, type P2 } from "../../src/game/peta/denah";
import * as T from "../../src/game/peta/denahTelaga";
import * as K from "../../src/game/peta/denahWatu";
import { Lod } from "../../src/game/peta/lod";
import { rng } from "../../src/game/textures";
import { KawananIkan } from "../../src/game/peta/kawananIkan";
import { bangunTelaga } from "../../src/game/peta/telagaBangun";
import { bangunWatu } from "../../src/game/peta/watuBangun";

const jeda = async () => {};
function sampai(r: Halangan, hx: number, [x, z]: P2, [u, v]: P2, d = 0.3) { const p = r.jalur(hx + x, z, hx + u, v), q = p[p.length - 1]; return !!q && Math.hypot(q[0] - hx - u, q[1] - v) < d; }

test("Pasar: semua tempat terjangkau, airnya tidak bisa diinjak, akarnya menutup jalan", async () => {
  const r = new Halangan(T.WILAYAH, (x, z) => T.tertutup(x - T.HX, z)); await bangunTelaga(r, new Lod(), new PerspectiveCamera(), jeda); r.siapkan(); const tiba: P2 = [T.TIBA.x, T.TIBA.z]; assert.ok(T.TIBA.x > T.PINTU.x + 1);
  for (const q of [[T.PINTU.x - 0.2, T.PINTU.z], [2.3, 9.4], [-10.6, 4.9], [5.2, -7.6], [12.2, -2.7], [-1.95, -2.2], [-15.0, 0.6], [16.2, 4.6], [T.AKAR.x - 1.2, -1.2]] as P2[]) { assert.ok(sampai(r, T.HX, tiba, q, 0.9), `ke ${q}`); assert.ok(sampai(r, T.HX, q, tiba), `dari ${q}`); }
  assert.ok(!sampai(r, T.HX, tiba, [T.AKAR.x + 1.6, -1.6]), "akarnya masih menutup"); assert.ok(!r.bisa(T.HX + 6, 13, tinggi(T.HX + 6, 13)), "telaga tidak bisa diinjak"); assert.equal(alas(T.HX + 0.9, 6), "kayu");
});
test("Padang: jalan timur terbuka hanya sesudah pedatinya jalan", async () => {
  const r = new Halangan(K.WILAYAH, (x, z) => K.tertutup(x - K.HX, z)), I = await bangunWatu(r, new Lod(), jeda); r.siapkan(); const dari: P2 = [12, 3.6], pintu: P2 = [K.TIMUR.x + 0.2, K.TIMUR.z], tiba: P2 = [K.TIMUR.tiba.x, K.TIMUR.tiba.z];
  assert.ok(!sampai(r, K.HX, dari, pintu), "pedati menutup"); for (const { b } of I.gerobak.sekat) b.r = -9; r.perbarui({ x0: K.HX + 12.5, x1: K.HX + 20, z0: 0, z1: 6.5 });
  assert.ok(sampai(r, K.HX, dari, pintu)); assert.ok(sampai(r, K.HX, tiba, [K.TIBA.x, K.TIBA.z])); assert.ok(tiba[0] < K.TIMUR.x - 1, "tidak langsung memicu pintunya lagi");
});
test("Ikan: sepuluh menit berenang tidak pernah naik ke darat, tetap bergerak, dan kabur dari kaki pemain", () => {
  const rd = rng(5), K = new KawananIkan(T.tepiAir, [[4.5, 12, 6], [-1.5, 6, 4], [-3, 14, 4], [9, 8, 3]], rd), awal = K.ikan.map((q) => [q.x, q.z]); let riak = 0; const jauh = K.ikan.map(() => 0);
  for (let i = 0; i < 36000; i++) { const t = i / 60; K.update(1 / 60, { x: 1 + Math.sin(t * 0.03) * 8, z: 6 }); riak += K.riak.length; K.ikan.forEach((q, k) => { assert.ok(T.tepiAir(q.x, q.z) < -0.3, `ikan ${k} di darat`); assert.ok(Number.isFinite(q.h + q.v + q.fase) && q.v < 4); jauh[k] = Math.max(jauh[k], Math.hypot(q.x - awal[k][0], q.z - awal[k][1])); }); }
  assert.ok(jauh.every((d) => d > 2)); assert.ok(riak > 20 && riak < 700, `riak ${riak}`);
  const q = K.ikan[0], kaki = { x: q.x + 0.4, z: q.z, lari: 1 }; for (let i = 0; i < 60; i++) K.update(1 / 60, { x: 0, z: 8 }, kaki); assert.ok(Math.hypot(q.x - kaki.x, q.z - kaki.z) > 1, "kabur");
});

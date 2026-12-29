import assert from "node:assert/strict";
import { test } from "node:test";
import { PerspectiveCamera } from "three";
import { bangunBalai } from "../../src/game/peta/balaiBangun";
import { bangunBambu } from "../../src/game/peta/bambuBangun";
import { alas, Halangan, tinggi, type P2 } from "../../src/game/peta/denah";
import * as R from "../../src/game/peta/denahBalai";
import * as B from "../../src/game/peta/denahBambu";
import { Lod } from "../../src/game/peta/lod";

const jeda = async () => {};
/** jalur() bisa berakhir di titik terdekat jika jalannya terhalang. Pastikan betul-betul sampai. */
function lewat(r: Halangan, hx: number, [x, z]: P2, [u, v]: P2) {
  const p = r.jalur(hx + x, z, hx + u, v), akhir = p[p.length - 1];
  assert.ok(akhir && Math.hypot(akhir[0] - hx - u, akhir[1] - v) < 0.23, `Dari ${x},${z} ke ${u},${v} terhenti di ${akhir}`);
}

test("Balai dari luar: tangga dan serambinya bisa dinaiki sampai ke pintu, sisi rumahnya tidak", async () => {
  const r = new Halangan(B.WILAYAH, (x, z) => B.tertutup(x - B.HX, z)), q = B.PINTU_BALAI; await bangunBambu(r, new Lod(), new PerspectiveCamera(), jeda);
  assert.ok(q.keluar.z > q.z + 1, "tempat keluar tidak boleh langsung memicu pintunya lagi");
  lewat(r, B.HX, [B.TIBA.x, B.TIBA.z], [q.keluar.x, q.keluar.z]); lewat(r, B.HX, [q.keluar.x, q.keluar.z], [q.x, q.z - 0.1]); lewat(r, B.HX, [q.x, q.z - 0.1], [q.keluar.x, q.keluar.z]);
  let y0 = B.tinggi(q.x, q.keluar.z); for (let z = q.keluar.z; z > q.z; z -= 0.05) { const y = tinggi(B.HX + q.x, z); assert.ok(y > y0 - 0.01 && y - y0 < 0.06, `tangga patah di z=${z}`); y0 = y; }
  assert.ok(y0 - B.tinggi(q.x, q.keluar.z) > 0.55); assert.equal(alas(B.HX + q.x, -2), "kayu");
  for (const x of [-4.2, 0.6]) assert.ok(!r.bisa(B.HX + x, -2.3, B.tinggi(x, -2.3)), "sisi serambi tidak bisa ditembus");
});

test("Balai dari dalam: semua sudut terjangkau, perabot padat, dan keluar lewat pintu", async () => {
  const r = new Halangan(R.WILAYAH, (x, z) => R.tertutup(x - R.HX, z)); await bangunBalai(r, jeda); r.siapkan();
  const tiba: P2 = [R.TIBA.x, R.TIBA.z], pintu: P2 = [R.PINTU.x, R.PINTU.z + 0.2];
  assert.ok(R.TIBA.z < R.PINTU.z - 0.8, "tempat tiba tidak boleh langsung memicu pintunya lagi"); assert.ok(r.bisa(R.HX + tiba[0], tiba[1], 0));
  for (const p of [[-2.3, 1.9], [-2.4, -1.5], [-0.5, -1.75], [1.3, -1.75], [2.4, -1.4], [2.2, 0.4], [2.3, 2.1]] as P2[]) { lewat(r, R.HX, tiba, p); lewat(r, R.HX, p, pintu); }
  for (const [x, z] of R.PERABOT) assert.ok(!r.bisa(R.HX + x, z, 0), `perabot di ${x},${z} bisa ditembus`); for (const [x, z] of R.BULAT) assert.ok(!r.bisa(R.HX + x, z, 0));
  for (const p of [[-2, 3], [2, 3], [-4.4, 0], [4.4, 0], [0, -3]] as P2[]) assert.ok(!r.bisa(R.HX + p[0], p[1], 0), `dinding di ${p} bisa ditembus`);
  assert.equal(tinggi(R.HX, 0), 0); assert.equal(alas(R.HX, 0), "kayu");
});

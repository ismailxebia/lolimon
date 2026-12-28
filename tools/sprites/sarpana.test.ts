// node --import tsx --test tools/sprites/sarpana.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { PATUK, SABET } from "../../src/game/gerakSarpana";
import { rangka, sarpana } from "./sarpana";
import { sub, type V3 } from "./sdf";

const klip = (nama: string) => sarpana.anims.find(a => a.name === nama)!.frames.map(rangka);
const jarak = (a: V3, b: V3) => Math.hypot(...sub(a, b));
const diam = klip("idle")[0], siap = klip("windup"), patuk = klip("strike"), sabet = klip("sabet");

test("panjang tiap ruas tetap saat mendekat, mematuk, dan kembali", () => {
  for (const pose of [...klip("run"), ...siap, ...patuk, ...sabet]) {
    for (let i = 1; i < diam.length; i++) {
      const panjang = jarak(diam[i], diam[i-1]);
      assert.ok(Math.abs(jarak(pose[i], pose[i-1]) - panjang) < 1e-8, "ruas " + i);
    }
  }
});

test("bagian depan terbuka, tumpuan tidak bergeser, taring mencapai titik benturan", () => {
  for (const pose of patuk) assert.deepEqual(pose.slice(3,15), diam.slice(3,15));
  const kena = patuk[PATUK.kena];
  assert.ok(kena[20][2] - diam[20][2] > 0.8);
  const z = patuk.map(p => p[25][2]);
  assert.ok(Math.max(...z) - z[PATUK.kena] < 0.02);
  assert.ok(Math.abs((kena[25][2] + 0.46) * sarpana.besar! - PATUK.jangkau) < 0.05);
  for (let i = 1; i < z.length; i++) {
    if (i <= PATUK.kena) assert.ok(z[i] >= z[i-1]);
    if (i > PATUK.kena+1) assert.ok(z[i] <= z[i-1]);
  }
});

test("patuk pembuka lebih rendah dan pendek, dengan tumpuan yang sama", () => {
  for (const pose of sabet) assert.deepEqual(pose.slice(3,15), diam.slice(3,15));
  const kena = sabet[SABET.kena];
  assert.ok(kena[25][1] < patuk[PATUK.kena][25][1]);
  assert.ok(kena[20][2] > diam[20][2] && kena[20][2] < patuk[PATUK.kena][20][2]);
  assert.ok(Math.abs((kena[25][2] + 0.46) * sarpana.besar! - SABET.jangkau) < 0.05);
});

test("sambungan gerak menyatu sampai lilitan rapat lagi", () => {
  assert.deepEqual(klip("run")[0], diam);
  assert.deepEqual(siap[0], diam);
  assert.deepEqual(siap[siap.length-1], sabet[0]);
  assert.deepEqual(sabet[sabet.length-1], diam);
  assert.deepEqual(siap[siap.length-1], patuk[0]);
  assert.deepEqual(patuk[patuk.length-1], diam);
});

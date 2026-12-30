/** Simpanan progres: yang utuh terbaca sama, yang rusak dianggap tidak ada, dan tidak pernah membuat pemain tanpa monster dianggap punya monster. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { bacaSimpanan, hapusSimpanan, rapikan, ringkas, tulisSimpanan, type Simpanan } from "../../src/game/simpan";

const isi = new Map<string, string>(); (globalThis as unknown as { localStorage: unknown }).localStorage = { getItem: (k: string) => isi.get(k) ?? null, setItem: (k: string, q: string) => void isi.set(k, q), removeItem: (k: string) => void isi.delete(k) };
const contoh: Simpanan = { v: 1, trainer: "damar", cerita: { kosong: false, awal: "layangga", batu: ["tirta"], langkah: ["kendi", "titian"] }, di: "watu", x: -830, z: 3.6, hadap: 1.5, hasil: "awal", pernah: ["lembah"], batu: [1, 4, 0], kenal: true };

test("tulis, baca, hapus", () => {
  assert.equal(bacaSimpanan(), null); tulisSimpanan(contoh); assert.deepEqual(bacaSimpanan(), contoh); assert.deepEqual(ringkas(bacaSimpanan()), { tempat: "Padang Watu Tegak", batu: 1 });
  hapusSimpanan(); assert.equal(bacaSimpanan(), null); tulisSimpanan(contoh); assert.deepEqual(bacaSimpanan(), contoh, "bisa ditulis lagi sesudah dihapus"); isi.set("lolimon.progres", "{rusak"); assert.equal(bacaSimpanan(), null);
});
test("isi yang tidak wajar", () => {
  for (const q of [null, 3, {}, { ...contoh, v: 2 }, { ...contoh, di: "situs" }, { ...contoh, x: "1" }, { ...contoh, cerita: null }]) assert.equal(rapikan(q), null);
  assert.equal(rapikan({ ...contoh, cerita: { kosong: false, awal: null, batu: [], langkah: [] } })!.cerita.kosong, true); assert.deepEqual(rapikan({ ...contoh, batu: [1, 9, 0] })!.batu, []);
});

/** Pengatur titik gambar HP: tidak terkunci buram gara-gara tersendat sesaat, tapi tetap turun kalau HP-nya memang berat. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ATAS, AWAL, BAWAH, Pengatur } from "../../src/game/mutu";

const jalan = (p: Pengatur, detik: number, laju: number | (() => number)) => { for (let t = 0; t < detik;) { const dt = 1 / (typeof laju === "number" ? laju : laju()); p.catat(dt); t += dt; } };

test("tersendat saat map disusun tidak menurunkan gambar", () => {
  const p = new Pengatur(); for (let i = 0; i < 400; i++) { p.tahan(); }
  assert.equal(p.titik, AWAL); jalan(p, 30, 60); assert.ok(p.titik > AWAL);
});
test("satu jendela berat saja diabaikan", () => { const p = new Pengatur(); jalan(p, 4, 60); jalan(p, 0.8, 15); jalan(p, 1.5, 60); assert.ok(p.titik >= AWAL); });
test("HP yang selalu berat turun sampai batas bawah, tidak lebih", () => {
  const p = new Pengatur(); jalan(p, 60, () => Math.min(60, 14 / p.titik)); assert.ok(p.titik >= BAWAH && p.titik < 0.7, `${p.titik}`);
});
test("sesudah berat sebentar gambarnya kembali tajam", () => {
  const p = new Pengatur(); jalan(p, 12, () => 14 / p.titik); const rendah = p.titik; assert.ok(rendah < AWAL); jalan(p, 240, 60); assert.ok(p.titik > ATAS - 0.05, `${rendah} lalu ${p.titik}`);
});
test("tidak bolak-balik terus di HP yang pas-pasan", () => {
  const p = new Pengatur(); let ganti = 0, t = 0; while (t < 300) { const dt = p.titik > 1.05 ? 1 / 28 : 1 / 60; if (p.catat(dt)) ganti++; t += dt; } assert.ok(ganti < 16, `${ganti} kali`);
});

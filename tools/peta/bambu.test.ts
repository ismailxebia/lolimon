import assert from "node:assert/strict";
import { test } from "node:test";
import { Box3, Mesh, PerspectiveCamera } from "three";
import { bangunBambu } from "../../src/game/peta/bambuBangun";
import { alas, Halangan, tinggi, type P2 } from "../../src/game/peta/denah";
import * as B from "../../src/game/peta/denahBambu";
import * as L from "../../src/game/peta/denahLembah";
import { bangunLembah } from "../../src/game/peta/lembahBangun";
import { Lod } from "../../src/game/peta/lod";

const jeda = async () => {};
/** jalur() bisa berakhir di titik terdekat jika jalannya terhalang. Pastikan betul-betul sampai. */
function lewat(r: Halangan, hx: number, [x, z]: P2, [u, v]: P2) {
  const p = r.jalur(hx + x, z, hx + u, v), akhir = p[p.length - 1];
  assert.ok(akhir && Math.hypot(akhir[0] - hx - u, akhir[1] - v) < 0.23, `Dari ${x},${z} ke ${u},${v} terhenti di ${akhir}`);
}

test("Lembah: dari hutan lurus ke ujung selatan, dan kembali", async () => {
  const r = new Halangan(L.WILAYAH, (x, z) => L.tertutup(x - L.HX, z));
  await bangunLembah(r, new Lod(), new PerspectiveCamera(), jeda);
  const q = L.HILIR, luar: P2 = [q.x, q.z + 0.25], tiba: P2 = [q.tiba.x, q.tiba.z];
  assert.ok(q.tiba.z < q.z - 1, "tempat tiba tidak boleh langsung memicu pintunya lagi");
  lewat(r, L.HX, [L.TIBA.x, L.TIBA.z], luar);
  assert.ok(r.bisa(L.HX + tiba[0], tiba[1], L.tinggi(...tiba)));
  lewat(r, L.HX, tiba, [L.TIBA.x, L.TIBA.z]);
  lewat(r, L.HX, tiba, [5.2, 14.6]);
});

test("Desa Bambu: semua teras terjangkau, titian bisa diinjak, dan pulang lewat gerbang", async () => {
  const r = new Halangan(B.WILAYAH, (x, z) => B.tertutup(x - B.HX, z));
  const m = await bangunBambu(r, new Lod(), new PerspectiveCamera(), jeda);
  const t = B.TITIAN, tiba: P2 = [B.TIBA.x, B.TIBA.z], pulang: P2 = [B.PINTU.x, B.PINTU.z - 0.2];
  assert.ok(tiba[1] > B.PINTU.z + 1, "tempat tiba tidak boleh langsung memicu pintunya lagi");
  assert.ok(r.bisa(B.HX + tiba[0], tiba[1], B.tinggi(...tiba)));
  for (let i = 0; i <= 64; i++) {
    const z = t.z0 + ((t.z1 - t.z0) * i) / 64, y = tinggi(B.HX + t.x, z);
    assert.ok(Math.abs(y - B.lantai(z)) < 1e-6); assert.equal(alas(B.HX + t.x, z), "kayu"); assert.ok(r.bisa(B.HX + t.x, z, y), `titian z=${z}`);
  }
  assert.ok(!r.bisa(B.HX + t.x + 2.2, 13, 0), "air tidak boleh diinjak");
  for (const p of [[8.4, -13], [11, -13.2], [-1.4, -10.4], [-8.6, -10.1], [-8.4, -5], [-3, 0.6], [-12.4, -0.6], [-8.7, 5], [-3.4, 8.7], [-12, 8.6], [2, 12.9], [0, 16.5]] as P2[]) { lewat(r, B.HX, tiba, p); lewat(r, B.HX, p, pulang); }
  for (const q of B.RUMAH) assert.ok(!r.bisa(B.HX + q.x, q.z, q.y));
  // desa di lereng: tiap teras jauh lebih tinggi dari teras di bawahnya
  assert.ok(B.dasar(-3, -11) - B.dasar(-3, 0.6) > 3.5 && B.dasar(-3, 0.6) - B.dasar(-3, 9) > 3);
  assert.ok(new Box3().setFromObject(m.grup).max.y > 15, "gunung di belakang desa");
});

test("Desa Bambu: rumah tidak menutupi jalan di sudut kamera terendah (15 derajat)", () => {
  // dari tiap titik jalan ditarik garis pandang ke kamera, lurus dan isometrik; dada pemain harus terlihat di hampir semua titik
  const el = (15 * Math.PI) / 180, puncak = { giling: 4.9, rumah: 4.9, balai: 6.1, warung: 3.9 }; let n = 0, tutup = 0;
  for (const az of [0, Math.PI / 4]) for (const [P] of B.JALAN) for (let i = 1; i < P.length; i++) for (let k = 0; k < 6; k++) {
    const t = k / 6, x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, z = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t, y = B.tinggi(x, z) + 1.0; if (z < -18) continue; n++;
    let kena = false; for (let s = 0.5; s < 24 && !kena; s += 0.25) { const X = x + Math.sin(az) * s, Z = z + Math.cos(az) * s, Y = y + Math.tan(el) * s; kena = B.RUMAH.some((r) => { const L = r.w / 2 + 0.7, u = Math.abs(X - r.x), w = Math.abs(Z - r.z) / (r.d / 2 + 0.7), naik = Math.min(1 - w, (L - u) / (L * 0.42)); return u < L && w < 1 && Y < r.y + 2.7 + (puncak[r.jenis] - 2.7) * Math.min(1, naik); /* atap limasan */ }); }
    if (kena) tutup++;
  }
  assert.ok(tutup / n < 0.06, `tertutup ${tutup} dari ${n} titik`);
});

test("Desa Bambu: anak kali mengalir tanpa putus sampai ke kali besar", () => {
  let y0 = 1e9; for (const [x, z] of B.ANAK) { const y = B.anak(x, z).y; assert.ok(y <= y0 + 1e-6, `air naik lagi di z=${z}`); assert.ok(B.dasar(x, z) < y - 0.2, `alurnya terbendung di ${x.toFixed(1)},${z.toFixed(1)}`); y0 = y; }
  const [x, z] = B.ANAK[B.ANAK.length - 1]; assert.ok(Math.abs(y0 + 0.5) < 0.02 && B.dasar(x, z) < -1, "ujungnya harus di dalam kali besar");
  // bibir di kiri dan kanan alur lebih tinggi dari airnya, kecuali di muara
  for (let i = 1; i < B.ANAK.length; i++) { const [a, b] = B.ANAK[i - 1], [c, d] = B.ANAK[i], L = Math.hypot(c - a, d - b); if (d < -20 || d > 8) continue; for (const e of [-1.12, 1.12]) { const u = c - ((d - b) / L) * e, v = d + ((c - a) / L) * e, q = B.anak(u, v); if (q.d > 1 && q.d < 1.3) assert.ok(B.dasar(u, v) > q.y, `air terapung di ${u.toFixed(1)},${v.toFixed(1)}`); } }
});

test("Desa Bambu: goa keramat bisa didatangi, tapi batunya menutup mulutnya", async () => {
  const r = new Halangan(B.WILAYAH, (x, z) => B.tertutup(x - B.HX, z)); await bangunBambu(r, new Lod(), new PerspectiveCamera(), jeda);
  const tiba: P2 = [B.TIBA.x, B.TIBA.z], depan: P2 = [-21.2, 6.9]; assert.ok(B.TENGAH - B.GOA.y > 2.5 && B.RUMAH.every((q) => Math.hypot(q.x - B.GOA.x, q.z - B.GOA.z) > 9), "goanya di bawah teras dan jauh dari rumah"); lewat(r, B.HX, tiba, depan); lewat(r, B.HX, depan, [B.PINTU.x, B.PINTU.z - 0.2]);
  // telusuri semua tempat yang bisa dicapai dari depan goa: tidak ada yang masuk ke mulutnya atau turun ke lereng barat
  const L = 0.2, kunci = (i: number, j: number) => `${i},${j}`, antre: P2[] = [[0, 0]], sudah = new Set([kunci(0, 0)]); let n = 0;
  while (antre.length) {
    const [i, j] = antre.pop()!, x = depan[0] + i * L, z = depan[1] + j * L; if (x > -13) continue; n++;
    const { s, t } = B.depanGoa(x, z); assert.ok(!(s < 0.7 && Math.abs(t) < 4), `tembus ke dinding goa di ${x.toFixed(1)},${z.toFixed(1)}`);
    assert.ok(x > -25.6 && z < 9.4 && (x > -19.6 || Math.abs(B.tinggi(x, z) - B.GOA.y) < 0.9) && B.tinggi(x, z) > 0.6, `keluar ke lereng di ${x.toFixed(1)},${z.toFixed(1)}`);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = kunci(i + a, j + b), X = x + a * L, Z = z + b * L; if (!sudah.has(k) && r.bisa(B.HX + X, Z, B.tinggi(x, z))) { sudah.add(k); antre.push([i + a, j + b]); } }
  }
  assert.ok(n > 60, `pelatarannya terlalu sempit: ${n}`);
});

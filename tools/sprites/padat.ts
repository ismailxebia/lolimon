/** npm run padat -> lembar sprite versi HP: public/sprites/hp/<nama>.bin
 *
 * Tiap piksel lembar hanya memakai puluhan warna dan 17 tingkat normal, jadi pasangan (warna, aux) cukup disimpan sebagai satu nomor 16 bit. Hasil di layar persis sama,
 * memori kartu grafisnya seperempat (2 bita per piksel, bukan 8). Isi berkas (gzip): lebar, tinggi, banyak pasangan (u32) | tabel warna RGBA | tabel aux RGBA | nomor, baris terbawah dulu.
 * Jalankan ulang kalau ada lembar yang diganti. */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";
import { PNG } from "pngjs";
import { SISI_TABEL } from "../../src/game/lembarPadat";
import { KARAKTER } from "../../src/game/tokoh/karakter";

const akar = fileURLToPath(new URL("../../public/sprites/", import.meta.url)), meta = JSON.parse(readFileSync(akar + "meta.json", "utf8")) as Record<string, unknown>;
mkdirSync(akar + "hp", { recursive: true });
const ada = new Set(readdirSync(akar));
for (const n of Object.keys(meta)) {
  if (n in KARAKTER || n === "arca" || n === "kala" || !ada.has(`${n}.png`)) continue; // tokoh 3D tidak memakai lembar; arca dan kala sudah kecil
  const c = PNG.sync.read(readFileSync(`${akar}${n}.png`)), a = PNG.sync.read(readFileSync(`${akar}${n}.aux.png`)), { width: w, height: h } = c;
  const C = new Uint32Array(c.data.buffer, c.data.byteOffset, w * h), A = new Uint32Array(a.data.buffer, a.data.byteOffset, w * h);
  const nomor = new Map<bigint, number>(), K = (i: number) => (c.data[i * 4 + 3] ? (BigInt(C[i]) << BigInt(32)) | BigInt(A[i]) : BigInt(0));
  // lintasan pertama mengumpulkan pasangan (piksel yang sama berderet panjang, jadi yang berulang dilewati)
  let lc = -1, la = -1; const lihat = new Set<bigint>([BigInt(0)]);
  for (let i = 0; i < w * h; i++) if (C[i] !== lc || A[i] !== la) { lc = C[i]; la = A[i]; lihat.add(K(i)); }
  const urut = [...lihat].sort((p, q) => (p < q ? -1 : p > q ? 1 : 0)); urut.forEach((k, i) => nomor.set(k, i));
  if (urut[0] !== BigInt(0) || urut.length > SISI_TABEL ** 2) throw new Error(`${n}: ${urut.length} pasangan tidak muat`);
  const N = urut.length, isi = Buffer.alloc(12 + N * 8 + w * h * 2); isi.writeUInt32LE(w, 0); isi.writeUInt32LE(h, 4); isi.writeUInt32LE(N, 8);
  urut.forEach((k, i) => { isi.writeUInt32LE(Number(k >> BigInt(32)), 12 + i * 4); isi.writeUInt32LE(Number(k & BigInt(0xffffffff)), 12 + N * 4 + i * 4); });
  let o = 12 + N * 8, no = 0; lc = la = -1;
  for (let y = h - 1; y >= 0; y--) for (let x = 0; x < w; x++, o += 2) { const i = y * w + x; if (C[i] !== lc || A[i] !== la) { lc = C[i]; la = A[i]; no = nomor.get(K(i))!; } isi[o] = no & 255; isi[o + 1] = no >> 8; }
  const z = gzipSync(isi, { level: 9 }); writeFileSync(`${akar}hp/${n}.bin`, z);
  // periksa: dibuka lagi harus sama persis dengan lembar aslinya
  const b = gunzipSync(z); let beda = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, p = 12 + N * 8 + ((h - 1 - y) * w + x) * 2, q = b[p] | (b[p + 1] << 8); if (c.data[i * 4 + 3] ? b.readUInt32LE(12 + q * 4) !== C[i] || b.readUInt32LE(12 + N * 4 + q * 4) !== A[i] : q !== 0) beda++; }
  if (beda) throw new Error(`${n}: ${beda} piksel berbeda`);
  console.log(n.padEnd(10), `${w}x${h}`, `${N} pasangan`, `${(z.length / 1048576).toFixed(2)} MB`, `memori ${Math.round((w * h * 2) / 1048576)} MB (asal ${Math.round((w * h * 8) / 1048576)} MB)`, "sama persis");
}

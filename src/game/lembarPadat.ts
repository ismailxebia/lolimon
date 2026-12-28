/** Lembar sprite versi HP: tiap piksel berisi nomor pasangan (warna, aux), isinya dibaca dari dua tabel kecil. Gambarnya persis sama dengan lembar biasa, memorinya seperempat.
 *  Berkasnya dibuat `npm run padat`. Dimuat saat dibutuhkan, dinaikkan ke kartu grafis sebaris demi sebaris, dan bisa dilepas lagi. */
import * as THREE from "three";

/** tabel warna dan tabel aux: SISI x SISI, jadi paling banyak SISI² pasangan. */
export const SISI_TABEL = 128;
const PITA = 192;
export interface Padat { /** nomor pasangan, RG8. */ nomor: THREE.DataTexture; warna: THREE.DataTexture; aux: THREE.DataTexture; siap: () => Promise<void>; lepas: () => void }

const kotak = (srgb: boolean) => { const t = new THREE.DataTexture(new Uint8Array(SISI_TABEL ** 2 * 4), SISI_TABEL, SISI_TABEL); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
/** browser ini bisa membuka lembar padat? (Safari sejak 16.4) */
export const bisaPadat = () => typeof DecompressionStream !== "undefined";

export function buatPadat(r: THREE.WebGLRenderer, nama: string, w: number, h: number): Padat {
  const nomor = new THREE.DataTexture(null, w, h, THREE.RGFormat, THREE.UnsignedByteType), warna = kotak(true), aux = kotak(false);
  nomor.magFilter = nomor.minFilter = THREE.NearestFilter; nomor.source.dataReady = false; nomor.needsUpdate = true; // tempatnya dipesan saat pertama dipakai; isinya menyusul
  let janji: Promise<void> | undefined, giliran = 0;
  const muat = async (ini: number) => {
    const q = await fetch(`/sprites/hp/${nama}.bin`); if (!q.ok || !q.body) throw new Error(`lembar ${nama} gagal dimuat (${q.status})`);
    const baca = q.body.pipeThrough(new DecompressionStream("gzip") as unknown as ReadableWritablePair<Uint8Array, Uint8Array>).getReader(), kepala = new Uint8Array(12); let potong: Uint8Array = new Uint8Array(0), di = 0;
    /** isi penuh `ke` dari aliran; false = alirannya habis. */
    const isi = async (ke: Uint8Array) => { for (let n = 0; n < ke.length;) { if (di >= potong.length) { const { done, value } = await baca.read(); if (done) return false; potong = value; di = 0; continue; } const m = Math.min(ke.length - n, potong.length - di); ke.set(potong.subarray(di, di + m), n); n += m; di += m; } return true; };
    await isi(kepala); const [W, H, N] = new Uint32Array(kepala.buffer); if (W !== w || H !== h) throw new Error(`lembar ${nama} tidak cocok dengan meta: ${W}x${H}, seharusnya ${w}x${h}`);
    for (const t of [warna, aux]) { const d = new Uint8Array(N * 4); await isi(d); (t.image.data as Uint8Array).set(d); t.needsUpdate = true; }
    for (let y = 0; y < h; y += PITA) {
      const n = Math.min(PITA, h - y), d = new Uint8Array(w * n * 2); if (!(await isi(d))) throw new Error(`lembar ${nama} terpotong`); if (ini !== giliran) return void baca.cancel();
      const t = new THREE.DataTexture(d, w, n, THREE.RGFormat, THREE.UnsignedByteType); r.copyTextureToTexture(t, nomor, null, new THREE.Vector2(0, y)); t.dispose();
    }
  };
  return {
    nomor, warna, aux,
    siap: () => (janji ??= muat(++giliran).catch((e) => { janji = undefined; console.warn(e); })),
    lepas: () => { if (!janji) return; janji = undefined; giliran++; nomor.dispose(); nomor.needsUpdate = true; },
  };
}

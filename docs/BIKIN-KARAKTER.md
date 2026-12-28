# Bikin karakter baru

Semua tokoh 3D lahir dari badan yang sama. Yang diganti hanya bentuk rambut dan baju, warna, dan raut. Rangka, sendi, gerakan, dan shader tidak disentuh.

- Lihat hasilnya: http://localhost:3000/studio
- Data tokoh: `src/game/tokoh/karakter/<nama>.ts`
- Arti huruf dan bentuk data: `src/game/tokoh/templat.ts`
- Acuan gambar: [lembar-konsep.png](lembar-konsep.png), ukuran asli, 1 piksel gambar = 1 piksel tokoh

## Aturan tetap

1. Mulai dari base 3D (Damar atau Polos). Jangan menggambar arah samping atau belakang sendiri lalu ditukar saat berputar.
2. Acuan baju dan rambut hanya pose serong di lembar konsep. Render lama tidak boleh jadi acuan.
3. Sendi harus di baris yang sama, karena semua gerakan memakainya:

   | Dagu | Bahu | Siku | Gelang tangan | Ujung jari | Pangkal paha | Lutut | Mata kaki | Sol |
   |---|---|---|---|---|---|---|---|---|
   | 23 | 28 | 39-40 | 48 | 54 | 50 | 62-63 | 75 | 81 |

4. Dari samping hidung selalu menonjol sedikit: ujungnya 1 baris, maju 1 piksel, lalu mundur bertahap ke bibir. Wajah tidak boleh rata, hidung juga tidak boleh mancung. Tokoh dari base Damar menulis `hidung: [18, 19]` dan `garisMuka` seperti contoh di bawah; Polos sudah punya sendiri.
5. Tokoh baru tidak boleh mengubah Damar dan Polos.
6. Kepala semua tokoh baru = kepala Damar, disalin utuh, bukan digambar ulang. Yang diganti rambutnya.
7. **Tokoh cewe: kepala Damar + mata Laras versi 1.** Wajib lewat `kepalaCewe()` di `karakter/cewe.ts`:
   - Bentuk kepala, dagu, hidung, mulut, dan warna kulit: milik Damar. Jangan diubah.
   - Mata, bulu mata, alis, dan kelima ekspresinya: milik Laras versi 1. Pola dan letaknya jangan diubah; yang boleh beda antartokoh hanya warnanya.
   - Rambut: lapisan sendiri di luar kepala. Jangan menggambar muka baru untuk menyesuaikan rambut.

   ![Mata tokoh cewe](mata-cewe.png)

   Tokoh cowo memakai mata Damar.

## Pilih base

| | Base Damar | Base Polos |
|---|---|---|
| Cocok untuk | jaket, sweter, celana panjang, rambut pendek berantakan | baju yang menempel di badan, kulit terlihat, kepala botak atau cepak |
| Bentuk dari | pose serong yang disalin huruf demi huruf (`gambar`) | tabel tebal badan (`kulit.ukuran`) |
| Warna dari | gambar yang sama, menempel di badan 3D | satu fungsi cat (`kulit.cat`) |
| Siluet rambut dan baju | bisa bergerigi, sama persis dengan konsep | halus, mengikuti badan |
| Kerja | lebih banyak, paling mirip konsep | lebih sedikit |

Kalau tokohnya ada di lembar konsep, pakai base Damar dan salin gambarnya. Base Polos yang hanya dicat tidak punya kerah, saku, atau lipatan, jadi terlihat setengah jadi.

Dua tokoh yang dibuat dengan cara ini, Jingga (nomor 7) dan Gani (nomor 8):

![Jingga dan Gani](jingga-gani.png)

## Dari base Damar

```ts
// karakter/nama.ts
import type { Karakter } from "../templat";
import { damar } from "./damar";

export const nama: Karakter = {
  ...damar,
  nama: "Nama",
  hidung: [18, 19],
  garisMuka: { 15: 0, 16: 0, 17: 0, 18: 1, 19: 0, 20: -1, 21: -1, 22: -2 },
  warna: { ...damar.warna, N: "#d09a38", n: "#b0762f", m: "#7c4a2a" }, // jaket kuning
  warnaBagian: { ...damar.warnaBagian, badan: { k: "#5c3626", h: "#b0762f" } }, // garis dan rajutan jaket
};
```

Kerjakan berurutan, cek di studio tiap selesai satu:

1. **Warna.** `N n m z` baju luar, `w x v u` baju dalam, `T t d e D` celana, `h k j` rambut, `s S r g R` kulit, `b q P` sepatu. Tiga tempat yang sering terlewat, semuanya di `warnaBagian`:
   - `kepala`: `m b t d` = campuran ujung poni, ganti bersama rambut.
   - `badan`: `k h` = garis dan rajutan jaket.
   - `kaki`: `k h j n m` = kulit sepatu, `w x v u i` = tali dan bagian terangnya. Kaus kaki dan sol memakai `q` di `warna`.
2. **Badan dan lengan.** Salin dari lembar ke `gambar.badan`, `lenganDekat`, `lenganJauh`. Badan digambar tanpa lengan, termasuk bagian di balik lengan. `ujungLengan` = baris terakhir kain; di bawahnya kulit.
3. **Kaki.** `gambar.kaki`, lalu `belahKaki` = kolom pertama kaki jauh.
4. **Kepala.** `gambar.kepala` baris 0 sampai 23, termasuk mata dan mulut. Rambut panjang boleh terus ke bawah.
5. **Sisi yang tidak terlihat di konsep.** `sisi` (samping kepala, 32 kolom), `rambut` (belakang kepala), `punggung`, `celana`, `sepatu`.
6. **Tebal.** `tebal` hanya kalau bajunya lebih tebal atau lebih tipis daripada jaket Damar.

Letak di lembar: baris data = baris lembar - 32. Kolom data = kolom lembar - geseran, supaya sumbu badan jatuh di kolom 16,5:

| Tokoh | 4 | 5 | 6 (Damar) | 7 (Jingga) | 8 (Gani) |
|---|---|---|---|---|---|
| Geseran | 96 | 127 | 158 | 189 | 219 |

Warna yang tidak punya huruf (bulu mata berwarna, manset, bahan tas) didaftarkan di `tambahan`, lengkap dengan huruf garis, teduh, dan terangnya. Baju terusan memakai `terusan: true` supaya tidak ada garis antara baju dan celana.

Contoh lengkap: `karakter/jingga.ts` (sweter, rambut acak, tas), `karakter/gani.ts` (baju terusan, rambut keriting, kacamata, sabuk), dan `karakter/laras.ts` (rambut panjang, mantel, rok).

## Rambut panjang, mantel, dan rok

![Laras: konsep dan badan 3D](laras.png)

**Cara yang dipakai sekarang: kepala dirakit, rambutnya lapisan sendiri** (contoh: `karakter/laras2.ts`):

```ts
import { kepalaCewe } from "./cewe";

const rambut: Karakter = { ...damar, ... };            // gambar kepala berikut rambut panjangnya
export const nama: Karakter = {
  ...rambut,                                           // baju dan badan
  ...kepalaCewe(rambut, { iris: "#4f7a5c", irisTerang: "#86b58c" }), // warna mata boleh dikosongkan = cokelat Laras
  nama: "Nama",
};
```

![Damar, Laras lama, dan Laras v2 di enam sudut](laras-v2-banding.png)

- Data rambut wajib punya huruf tambahan `H` (rambut teduh) dan `K` (celah rambut, juga warna alis).
- Mesin membuang kulit dari gambar rambut, mendorong rambutnya ke luar kepala, lalu membukanya tepat di batas muka Damar. Cambang dan telinganya tertutup.
- Mulut terbuka tidak punya bingkai bawah, supaya dagunya tidak hilang saat loncat.
- Buktinya: render Damar, Laras lama, dan tokoh baru di sudut yang sama. Mukanya harus sama dengan Damar, matanya sama dengan Laras lama. Yang boleh beda hanya yang tertutup rambut.

Sisanya di bawah ini berlaku untuk gambar rambut, mantel, dan roknya. Butir jidat dan dagu hanya untuk cara lama (Laras pertama), yang mukanya ikut dicetak bersama rambut.

Gambarnya cukup diteruskan ke bawah:

- **Rambut panjang**: `gambar.kepala` diteruskan melewati baris 23 (paling jauh 44). Bagian itu melayang di luar bahu, makin ke ujung makin ikut bahu dan makin tertinggal saat bergerak. Belakangnya memakai `rambutGelombang({ teduh, gelap, ujung })`, `ujung` = baris terakhir. `telinga` dikosongkan.
- **Mantel dan rok**: `gambar.badan` diteruskan melewati baris 56 (paling jauh 74). Ujungnya ikut terdorong paha saat melangkah. Rok digambar di lapis yang sama, di bukaan mantelnya.
- **Lubang**: huruf `_` = terbuka. Dipakai di leher di antara rambut, dan di bawah rok di antara kedua sisi mantel. Bagian dalamnya otomatis lebih gelap. Di baris 24 ke bawah, rambut di depan jangan lebih ke tengah dari kolom 9 dan 25; dari samping nanti terbaca seperti jenggot. Helai yang turun di dekat leher dibuat lewat `tempel`.
- **Kain panjang yang menutup kedua kaki** (jarik, sarung; contoh `karakter/kiarga.ts`): `gambar.badan` sampai baris 74 tanpa lubang. Tepinya tetap huruf garis (`D`); kalau diisi huruf motif, garis tepinya hilang. Belakangnya lewat `punggung.pita` per baris, dan `gambar.kaki` baris 47 sampai 74 dicat motif yang sama supaya betis yang menekan kain saat kuda-kuda tetap terbaca sebagai kain.
- **Motif kain di sisi samping**: isi `punggung.lilit` dengan baris awal kain (contoh Ki Arga: 53). Mulai baris itu `punggung.pita` dililitkan terus ke samping menurut jarak keliling badan, jadi motifnya tetap berpetak dan tidak melar menjadi garis mendatar. Tanpa `lilit`, sisi samping memakai cara lama.
- **Tangan kanan memegang benda di pinggang saat diam**: isi `genggam` (contoh Ki Arga memegang keris). `geser` memindahkan pergelangan dari posisi menggantung, `pola` menggambar kepalan piksel demi piksel, 5 baris x 10 huruf: 2 kolom sisi luar, 6 kolom yang terlihat di pose konsep, 2 kolom sisi jari. Berlaku di klip `idle`, `idleKhas`, dan `wibawa`.
- **Idle di Studio** muncul bila tokoh memiliki `idleKhas` seperti [Nyi Kenanga](../src/game/tokoh/karakter/kenanga.ts). Isi pose tambahan dengan `t` dalam detik, berurutan dalam siklus 10 detik. Awali dan akhiri dengan entri berisi `t` saja agar gerakan menyatu dengan **Diam**. Geseran tangan dihitung dari posisi istirahat termasuk `genggam`. Kaki tetap menapak.
  - Lihat [lima contoh gerakan khas](idle-tokoh.gif). Damar dan Wira meluruskan jari dengan `bentang` dari 0 ke 1. `zr` dan `zl` menekuk pergelangan ke samping dalam derajat. Laras menggunakannya untuk menopang dagu. Jingga memakai `sandang` untuk mengangkat tas dan ujung sweter bersamaan.
  - Untuk [kunci pas Gani](../src/game/tokoh/karakter/gani.ts), semua bagian alat memakai `tulang: "alat"`. Isi `pangkalAlat` dengan posisi gagang saat tersimpan dalam koordinat `[x, baris, z]`. Dekatkan telapak kanan, lalu naikkan `ambil` dari 0 ke 1 untuk merapatkan jari dan mengunci gagang melintang di telapak. Angkat tegak sampai rahang keluar dari kantong. `pilin` memutar lengan bawah dalam derajat di sepanjang sumbu siku–pergelangan. Turunkan `ambil` setelah gagang kembali ke sabuk.
  - Pada [Idle Kenanga](kenanga-idle.gif), naikkan `lentik` dari 0 ke 1 untuk memutar pergelangan dan membuka jari, lalu turunkan perlahan saat tangan kembali ke pinggang.
  - Pada [Idle Ki Arga](kiarga-idle.gif), tangan kanan meraih gagang sebelum `tarik` naik dari 0 ke 1. Vektor `genggam.cabut` menentukan arah dan jarak tarikan dalam piksel. Di `tempel`, tandai bagian yang bergerak dengan `cabut: "gagang"`. Susun ruas `cabut: "bilah"` dari mulut sarung ke gagang. Warangka tetap terikat ke sabuk.
- **Gerakan menang yang tenang**: isi `gerak: { win: "wibawa" }` (contoh Ki Arga). Tokohnya diam terpejam, mengangkat satu tangan, melipatnya ke belakang punggung, mengangguk, lalu menatap tegak. Cocok untuk tokoh tua atau berwibawa. Tanpa `gerak`, tokoh memakai selebrasi melompat bersama. `gerak` hanya menukar ke klip yang sudah ada di `gerak.ts`.
- **Blangkon, topi**: samping dan belakang kepala hanya memakai huruf `h j k`. Huruf lain bergaris tepi warna kulit.
- **Kaki terbuka**: isi baris 47 sampai 56 dengan huruf celana pendek gelap (`d`), kulit mulai di bawah ujung rok. `D` di `warna` disamakan dengan garis kulit, garis kaus kaki memakai `P`.
- `tebal.kepala` dan `tebal.badan` harus punya angka sampai baris terakhirnya, dan `profil` diberi 0 di angka ketiga supaya belakang kepalanya rata.
- **Jidat terbuka** (tanpa poni): `profil` baris 10 sampai 16 jangan menyalin Damar, tonjolan poninya jadi jidat menonjol. Tapi dari samping mukanya tetap tidak boleh rata: rambut belahan menaungi baris jidat teratas (`sisi` baris 10 huruf rambut, `tebal.kepala` baris 8 sampai 10 dinaikkan), dan `garisMuka` ditulis mulai baris 10: `{ 10: 1, 11: 0, 12: 0, 13: 0, 14: -1, 15: -1, 16: 0, 17: 0, 18: 1, 19: 0, 20: -1, 21: -1, 22: -1 }`. Urutannya: rambut, jidat, lekuk mata, hidung, bibir, dagu.
- **Dagu**: mesin merampingkan rahang sendiri saat serong 26 sampai 60 derajat, dan helai di sisi jauh dibuat teduh lalu tertahan di belakang leher. Setelah mata jauh hilang (kepala 42 derajat), tepi mukanya kulit semua, tanpa sisa rambut, dan mundur ke lebar muka aslinya. Lebar kepala di gambar sudah termasuk rambut: kalau kulitnya dicat di permukaan rambut, mukanya jadi maju dan rata. 
- **Mulut terbuka**: isi `mulutSamping` tanpa bingkai, kalau tidak bingkainya menyatu dengan garis dagu.
- **Helai** di `tempel` memakai huruf rambut teduh (`H`), tanpa `ayun`: lenturannya sudah ikut rambut di sebelahnya.

Sudut yang paling sering cacat adalah 44 sampai 60 derajat, kiri dan kanan. Bandingkan dengan Damar di sudut yang sama:

![Laras di 54 derajat: versi rata yang ditolak, versi sekarang, dan Damar](laras-54.png)

## Rambut dan aksesoris 3D

Potongan 3D ditulis di `tempel`. Tiap potongan menempel ke satu tulang, jadi ikut bergerak dan benar dari semua arah. Yang siap pakai ada di `aksesoris.ts` dan `rambut.ts`:

| Fungsi | Hasil | Dipakai |
|---|---|---|
| `helaian(huruf, [...])` | helai rambut runcing yang keluar dari siluet | Jingga |
| `keriting(huruf, [...])` | rambut keriting dari gumpalan bulat | Gani |
| `rambutGumpal`, `rambutCepak`, `rambutGelombang` | cat rambut belakang: bergumpal, samping makin tipis, atau panjang bergelombang | Jingga, Gani, Laras |
| `tasSelempang({...})` | tali yang menempel di baju dari tas, lewat bahu, ke punggung, dan tas di pinggul depan | Jingga |
| `kacamataKerja({...})` | kacamata di dahi dengan talinya | Gani |
| `sabukAlat({...})` | sabuk, gesper, kantong, gagang alat | Gani |
| `mansetCelana`, `emblem`, `gelang` | ujung celana digulung, emblem lengan, gelang atau bando | Gani |

Bikin aksesoris sendiri:

```ts
tempel: [
  // satu titik = bola, dua atau lebih = batang, titik akhir = titik awal: gelang
  { tulang: "dada", huruf: "G", ruas: [[4, 32, 7.4, 1.2]], garis: false }, // pin di dada: [x, baris, z, jari-jari]
],
```

Tali, sabuk serong, atau apa pun yang harus rapat di baju: pakai `lekat: { jarak: 0.45 }`. Titiknya ditarik ke permukaan baju (tanda z memilih dada atau punggung) dan ikut menekuk bersama kain. Benda yang digantung memakai `lekat: { baris }` di baris kain tempat ia menggantung. Jangan menebak jalurnya dengan oval, talinya akan putus di bahu dan lengan. `putar` memutar satu potongan pada sumbu tegak.

- `x` positif = kiri tokoh, `z` positif = depan. `baris` sama dengan baris gambar.
- Tali dan benda tipis memakai `garis: false`, kalau tidak garis tepinya lebih tebal daripada bendanya.
- Benda di badan jangan menutup mata saat gerakan Kalah (kepala menunduk paling dalam).

## Dari base Polos

```ts
// karakter/nama.ts
import type { Karakter, Titik } from "../templat";
import { damar } from "./damar";
import { polosDari } from "./polos";

const dasar = polosDari(damar, "Nama"), kulit = dasar.kulit!;
const cat = (b: Titik): string => {
  const { bagian, r, t } = b;
  if (bagian === "kepala" && (r <= 8 || (t > 80 && r <= 12) || (t > 112 && r <= 17))) return "h"; // rambut cepak
  if (bagian === "badan" && r >= 27) return r >= 45 ? "T" : "N"; // baju mulai di bawah leher, celana mulai di pinggang
  if (bagian === "pinggul") return "T";
  if (bagian === "lengan" && r <= 40) return r >= 39 ? "n" : "N"; // lengan baju sampai siku
  if (bagian === "kaki") return r >= 76 ? "b" : r >= 63 && t < 60 ? "t" : "T"; // sepatu, teduh di bawah lutut, celana
  return kulit.cat(b); // sisanya tetap kulit
};
export const nama: Karakter = {
  ...dasar,
  warna: { ...dasar.warna, h: "#4a2c30", N: "#3f7f88", n: "#2f6470", m: "#22404f", T: "#6b5a4c", t: "#57483f", D: "#33262a", b: "#4b4348" },
  kulit: { ...kulit, cat },
};
```

- `cat({ bagian, r, t, luar })` mengembalikan satu huruf untuk satu titik. `r` = baris, `t` = derajat dari depan (0) ke belakang (180), `luar` = sisi lengan atau kaki yang menjauhi badan.
- Kain terlihat lebih tebal daripada kulit kalau angka di `kulit.ukuran` dinaikkan 0,7 sampai 0,9 pada baris yang tertutup kain.
- Celana selalu mencakup dua bagian: `badan` baris 45 ke bawah dan `pinggul`. Kalau salah satunya terlewat, pinggulnya tampak tanpa celana.
- Leher ada di `badan` baris 23 sampai 26. Baju tanpa kerah mulai di baris 27.
- `k` = garis baju sekaligus bulu mata. Garis baju yang berwarna ditulis di `warnaBagian: { badan: { k: "..." } }`.

## Wajah

- `wajah.mataDekat`, `alisDekat`, `mataJauh`, `alisJauh`, `mulut` = kotak letaknya di `gambar.kepala`: [baris awal, baris akhir, kolom awal, kolom akhir].
- Ekspresi ada di `rautMata` (tutup, tajam, senang, sedih) dan `rautMulut` (tutup, kecil, lebar). Kolomnya sama dengan gambar.
- `profil` = lekuk wajah dari samping per baris: [garis tengah, pipi, belakang kepala].
- `garisMuka` = profil dari samping per baris, dalam piksel terhadap baris mata: 1 menonjol, 0 rata, negatif mundur. Mesin menguncinya di semua sudut samping. Beda antarbaris paling banyak 1; kalau 2, hidungnya terlihat lancip.
- Mata jauh saat hampir menyamping ada di `sempit`. Begitu mata itu hilang (46 derajat), hidung muncul menggantikannya.
- Mulut terbuka dari samping otomatis turun ke bawah baris hidung.

## Daftarkan

1. `karakter/index.ts`: tambahkan ke `KARAKTER`. Tab di studio muncul sendiri. Yang belum siap ikut duel taruh di `STUDIO` saja.
2. Kuncinya sudah ada di `TRAINERS` (raka, sekar, banyu, kenanga, bima)? Badan 3D langsung menggantikan sprite lamanya. Selesai.
3. Kunci baru: tambah dialognya di `TRAINERS` dan `PICK` (`src/game/data.ts`), potretnya dari gambar generate di `tools/potret/nama.png` ([prompt dan caranya](POTRET-GENERATE.md)), lalu:

   ```bash
   npm run sprites -- --only nama
   ```

   Selama gambarnya belum ada, `BUSTS` di `tools/sprites/portraits.ts` dipakai sebagai pengganti sementara. Jangan jadikan contoh gaya.
4. Layar pilih memuat 4 wajah per baris. Tokoh kesembilan membuka baris ketiga: cek lagi tinggi layarnya di HP.

## Cek sebelum dibilang jadi

- [ ] Studio tidak menampilkan daftar kesalahan data
- [ ] Pose serong dijejerkan dengan lembar konsep: kerah, saku, lipatan, dan sepatunya ada semua
- [ ] Rambut dan aksesoris tidak melayang atau tenggelam di badan dari semua arah
- [ ] Diputar penuh: tidak ada bagian yang loncat, bolong, atau berganti bentuk
- [ ] Hidung menonjol 1 piksel dari samping kiri dan kanan, tidak lancip di sudut 60 derajat
- [ ] Ketujuh gerakan dicoba, terutama Perintah dan Bertahan (lengan menyilang badan)
- [ ] Muka dijejerkan dengan Damar di depan, 26, 54, dan 90 derajat: bentuknya sama
- [ ] Damar dan Polos tidak berubah
- [ ] Satu duel sampai selesai

## Belum bisa

- Keris bisa ditarik sebagian sepanjang sumbu sarung. Klip Ki Arga masih menahan ujung bilah di sarung. Untuk benda yang lepas dari sabuk, lihat contoh ikatan kunci pas Gani.
- Motif di sisi samping tanpa `punggung.lilit`: gambar serong tidak melihat sisi itu, jadi kolom di dalam garis tepi melar selebar kira-kira 6 piksel. Beri kolom itu warna yang kontrasnya rendah, atau pakai `lilit`.
- Kuncir bisa dibuat lewat `tempel`, tapi belum pernah dicoba.

## Tokoh di lembar konsep

Urut dari kiri.

| No | Tokoh | Base | Status |
|---|---|---|---|
| 1 | Rambut bob pirang, overall biru | Damar | perlu mencoba rambut melewati dagu |
| 2 | Rambut hitam panjang, kardigan hijau, rok | Damar | menunggu rambut panjang dan rok |
| 3 | Rambut merah kuncir, jaket bata, jins | Damar | perlu mencoba kuncir |
| 4 | Rambut keriting, hoodie ungu, celana pendek | Damar | perlu mencoba rambut melewati dagu, `keriting` sudah ada |
| 5 | Rambut cokelat, rompi hijau, lengan pendek | Damar | bisa dikerjakan |
| 6 | Jaket navy (Damar) | - | jadi |
| 7 | Rambut oranye, sweter kuning, celana gelap | Damar | jadi, Jingga (ikut duel) |
| 8 | Rambut cepak, baju montir hijau-biru | Damar | jadi, Gani (ikut duel). Rambut keriting dan aksesorisnya tambahan |

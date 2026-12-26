# Lolimon

Duel monster bergaya HD-2D: tokoh sprite piksel di dunia 3D. Next.js 16 + three.js.

```bash
npm install
npm run dev
```

Buka http://localhost:3000.

## Cara main

| Tombol | Fungsi |
| --- | --- |
| Panah / 1–4 / Enter | pilih trainer dan jurus |
| Spasi / klik / ketuk | serang dan tangkis saat cincin mengecil pas |
| Tekan berulang | isi tenaga saat "Tekan terus!" |
| Bidik, tahan, lepas | pilih amplop dan isi bekal Layangga (monster Jingga) dengan ketukan atau panah dan spasi |
| Tarik garis, bidik, hafal, tahan | jurus Merakara (monster Laras). Semuanya juga bisa pakai panah atau WASD dan spasi |
| Geser arena, roda tetikus | putar kamera dan zoom (saat memilih jurus) |
| Klik tokoh | menyapa |
| WASD / panah, Shift | jalan dan lari di kampung |
| Klik atau ketuk tanah, tahan dan geser | jalan otomatis, mengarahkan langkah |
| Enter / Spasi / E | bicara dengan warga, menantang Ki Arga |

## Kampung sebelum duel

Tombol Mulai masuk ke Kampung Lereng Arga. Naik lewat jembatan dan dua tangga, temui Ki Arga di gerbang candi, lalu duel dimulai. "Langsung duel" melewati kampung.

Semua ada di `src/game/peta/`: `denah.ts` (tinggi tanah, tepi air, penghalang, pencari jalan), `bangun.ts` (rumah, tembok, tangga, gerbang), `tanaman.ts`, `air.ts`, `satwa.ts`, `cat.ts` (tekstur), `angin.ts` (goyangan daun), `warga.ts` (posisi dan dialog), `peta.ts` (cahaya, kamera, kendali, adegan tantangan). Tilt blur dan transisi pecah ada di `post.ts`, balon bicara di `src/components/Peta.tsx`.

## Isi folder

- `src/game/` mesin game: `game.ts` (alur, kamera, giliran), `scenes.ts` (semua adegan), `vfx.ts` dan `fx.ts` (shader dan partikel), `post.ts` (bloom, fokus, distorsi), `sprite.ts` (tokoh), `data.ts` (angka, jurus, dialog). Milik Merakara: `merakara.ts` (tiga jurusnya), `tangkas.ts` (permainan kecil di tiap jurus), `tinta.ts` (lontar, genangan, segel). Pamungkasnya dipisah: `pamungkas.ts` (adegan Kitab Seribu Mata) dan `kitab.ts` (ekor raksasa dari lembar lentur, cermin tinta, kitab yang tersusun lembar demi lembar).
- `src/game/tokoh/` tokoh 3D dengan shader piksel. `karakter/` berisi data tiap tokoh (`damar.ts`, `jingga.ts`, `gani.ts`, `laras.ts`) dan mode polosnya (`polos.ts`), `templat.ts` bentuk datanya. Mesinnya: `cetak.ts` (data menjadi badan 3D), `gerak.ts` (rangka dan gerakan), `piksel.ts` (shader), `rambut.ts` (gaya rambut belakang), `aksesoris.ts` (helai rambut, tas, kacamata, sabuk 3D).
- `src/components/` tampilan di atas arena.
- `tools/sprites/` pembuat sprite. Hasilnya masuk ke `public/sprites/`.

## Membuat ulang sprite

```bash
npm run sprites
```

Satu tokoh saja: `npm run sprites -- --only raka`.

Potret bisa diganti gambar hasil generate: lihat [docs/POTRET-GENERATE.md](docs/POTRET-GENERATE.md).

Semua trainer memakai satu rangka, ukuran, dan daftar gerakan yang sama. Trainer baru cukup menambah `Look` (badan) dan `BUSTS` (potret) di `tools/sprites/`, lalu `TRAINERS` dan `PICK` di `src/game/data.ts`.

## Monster per trainer

Jingga memakai Layangga, Laras memakai Merakara, dan trainer lain memakai Singabara.

### Layangga, tupai angin

![Pratinjau gerak Lari Kilat dari samping melawan Badawatu](docs/layangga.gif)

Layangga memakai syal hijau dengan peniti berbentuk amplop. Lembar spritenya punya 16 arah dan 40 piksel per satuan arena agar detailnya terbaca pada tubuh kecil. Klip `land` menyambungkan luncuran ke pose diam.

Layangga menyimpan sampai tiga cap pos per duel. Lari Kilat memberi satu cap, atau dua kalau kedua terjangannya sempurna. Bekal Desa memulihkan 15–45 HP dan memberi satu cap, atau dua kalau dilepas di zona emas. Surat Berantai dan Topan Seribu Surat menghabiskan semua cap. Setiap cap menambah 12 daya untuk Surat Berantai atau 14 daya untuk Topan Seribu Surat. Daya di menu sudah termasuk bonus.

Model dan gerak ada di `tools/sprites/layangga.ts`. Jalankan `npm run sprites -- --only layangga` setelah mengubahnya. Keempat adegan jurus dan efek surat ada di `src/game/layangga.ts`.

### Menambah monster

1. Bentuk dan gerakannya: contek `tools/sprites/merakara.ts`, daftarkan di `MODELS` (`tools/sprites/models.ts`). Nama gerakan yang wajib ada: `idle run windup strike roar leap hurt faint`. Lihat cepat dengan `npm run sprites -- --preview nama`, jadikan lembar dengan `npm run sprites -- --only nama`. Lebar lembar jangan lewat 8192 piksel.
2. Angka, warna, suara, dan empat jurusnya: `MONSTERS` di `src/game/data.ts`.
3. Adegan tiap jurus: satu fungsi per `id` jurus, digabung ke `SCENES` di `scenes.ts`. Alat bantu kamera dan gerak ada di `panggung.ts`.
4. Pasangkan ke trainer: `monster: "nama"` di `TRAINERS`.

## Batas zoom kamera

Pixel art harus dilihat dari jauh. Adegan boleh menulis bidikan sedekat apa pun, tapi `game.ts` otomatis memundurkan kameranya sampai piksel tokoh kira-kira sebesar di tampilan duel biasa: sekitar 3 piksel layar, paling besar sekitar 4,5 di layar 1280x720. Batasnya ada di `LUAS`; makin besar angkanya, makin jauh kameranya.

- Tampilan duel biasa dan layar judul tidak ikut dibatasi.
- Tokoh yang berdiri di belakang sudut ambil aslinya disembunyikan (`luput`). Pilar dan arca yang menghalangi juga menyingkir.
- Karena kamera bisa mundur beberapa meter, tonton adegan baru sampai selesai, di layar lebar dan layar tegak.

## Tokoh 3D bergaya piksel

Damar bukan lembar sprite. Badannya 3D, punya rangka, dan dirender ke 73x112 piksel tiap frame, jadi gerakan dan putarannya menyambung.

Bentuk dan warnanya diambil dari satu pose serong di lembar konsep. Tebal badannya dari lembar badan dasar. Setelah itu badannya kaku: memutar tokoh berarti memutar badan 3D, tidak ada gambar arah lain yang ditukar. Sisi yang tidak terlihat di konsep (samping dan punggung) dicat di data karakternya dengan aturan yang sama.

Buka http://localhost:3000/studio untuk memutar tokoh dan mencoba semua gerakan. Tiap tokoh punya tab sendiri; tab pertama adalah Polos.

Polos = badan 3D Damar yang sama dengan rambut dan baju dilepas. Rangka, sendi, dan gerakannya ikut Damar. Tebal badan tanpa kain dan bentuk tempurung kepala (`ukuran`), raut (`mata`, `wajah`), telinga, dan cat kulitnya (`cat`) ada di `karakter/polos.ts`; proporsi kepalanya diukur dari lembar badan dasar. `polosDari(tokoh)` membuat versi polos dari tokoh 3D lain. Polos hanya tampil di studio.

- Ubah Damar: semua datanya di `src/game/tokoh/karakter/damar.ts`. Warna di `warna`, bentuk di `gambar`, tebal badan di `tebal`, hidung dan dagu di `profil`, rambut dan rahang samping di `sisi`, punggung di `punggung`. Badan 3D ikut berubah.
- Ubah gerakan: `KLIP` di `src/game/tokoh/gerak.ts`. Tiap gerakan adalah fungsi waktu, tanpa nomor frame. `hidup()` menambah pindah berat badan dan lirikan saat diam, `pindah()` mengatur langkah kaki saat ganti gerakan.
- Ubah ayunan kain dan rambut: `AYUN` di `src/game/tokoh/piksel.ts` untuk semua tokoh, atau `ayun` di data karakter untuk satu tokoh. Lipatan siku, lutut, dan ketiak digambar di shader yang sama dari sudut sendi.
- Ubah potret: `BUSTS.damar` di `tools/sprites/portraits.ts`, lalu `npm run sprites -- --only damar`.

### Menambah tokoh 3D

Langkah lengkapnya ada di [docs/BIKIN-KARAKTER.md](docs/BIKIN-KARAKTER.md): memilih base (Damar atau Polos), menyalin dari lembar konsep, mendaftarkan ke duel, dan daftar cek.

Data yang salah (huruf tidak dikenal, baris kosong, jumlah kolom kurang) ditolak dengan daftar kesalahannya.

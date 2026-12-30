# Bikin map baru

Semua map memakai mesin yang sama: tanah, kamera, awan, godray, rumput, air, LOD, dan percakapan. Map baru hanya menambah **denah** (angka), **isi** (benda), dan **kelas** (kejadian). Mesinnya tidak disentuh.

Contoh terlengkap dan paling baru: Desa Bambu.

![Desa Bambu, sebagian besar di sudut kamera 15-20 derajat](map-bambu-15.jpg)

| Berkas | Isinya | Contoh |
|---|---|---|
| `src/game/peta/denahX.ts` | Bentuk tanah, jalan, air, pintu, batas. Hanya angka dan fungsi, tanpa three.js | `denahBambu.ts` |
| `src/game/peta/xBangun.ts` | Menyusun tanah, air, batu, tanaman | `bambuBangun.ts` |
| `src/game/peta/xRumah.ts` | Bangunan dan perabot (kalau ada) | `bambuRumah.ts` |
| `src/game/peta/xCat.ts` | Tekstur piksel khusus map itu (kalau ada) | `bambuCat.ts` |
| `src/game/peta/x.ts` | Kelas map: warga, pintu, suasana, yang bergerak | `bambu.ts` |
| `tools/peta/x.test.ts` | Tes: semua jalan sampai, pintu tidak berbalik sendiri | `bambu.test.ts` |

## Aturan tetap

1. **Jalan antar map harus searah.** Keluar lewat selatan berarti masuk dari utara, dan pemain tetap menghadap arah yang sama. Tidak boleh tiba-tiba belok.
2. **Ketinggian ikut nyambung.** Kalau jalan keluarnya menurun, map berikutnya dimulai di atas lalu turun.
3. **Rumah tidak boleh hilang** saat pemain lewat. Letaknya yang diatur, bukan rumahnya yang disembunyikan.
4. **Harus enak dilihat di 15 derajat**, bukan hanya di 30. Kamera hanya dua arah: isometrik 45 derajat dan lurus.
5. Bentuk alam tidak boleh berbaris: teras berkelok, rumah sedikit serong, jarak batu dan pohon tidak sama.
6. Warnanya siang cerah dan nyaman. Tebing bernada batu kelabu, bukan warna tanah.
7. Bunga cukup beberapa rumpun. Godray sedikit dan tetap di tempatnya.
8. Efek memakai gaya piksel yang senada dengan game, tidak realistis.
9. Tampilan komputer tidak boleh turun demi HP. Penghematan HP lewat `hemat(nilaiHP, nilaiKomputer)`.
10. Semua huruf memakai Geist Pixel. Tokoh warga dibuat lewat [BIKIN-KARAKTER.md](BIKIN-KARAKTER.md).

## Peta sambungan sekarang

| Dari | Keluar lewat | Masuk ke | Muncul di |
|---|---|---|---|
| Kampung | gapura barat | Alas Wingit (hutan) | sisi timur |
| Alas Wingit | jalan selatan | Lembah Banyu Undak | ujung utara |
| Lembah Banyu Undak | jalan selatan (`HILIR`) | Desa Bambu | gerbang utara (`TIBA`) |
| Lembah Banyu Undak | jembatan timur (`TITIAN`, sesudah dibangun lewat misi), pintu `TIMUR` | Padang Watu Tegak | ujung barat, menghadap timur |
| Padang Watu Tegak | jalan timur (`TIMUR`, sesudah roda pedati Pak Karta terpasang) | Pasar Telaga | ujung barat, menghadap timur |
| Desa Bambu | tangga dan pintu balai (`PINTU_BALAI`) | ruang dalam balai | dalam pintu selatan |
| Alas Wingit | tangga | Candi Wening | tangga barat |
| Candi Wening | gerbang | Kampung | depan gerbang candi |

Ujung yang masih kosong untuk map berikutnya: jalan timur Pasar Telaga (tertutup akar, untuk Beringin Seribu Akar) dan seberang titian Desa Bambu di selatan.

## Ukuran dan arah

- 1 satuan kira-kira 1 meter. Tokoh setinggi sekitar 1,8.
- `x` ke kanan = timur, `z` ke depan = selatan, `y` ke atas. Kamera berdiri di selatan (lurus) atau tenggara (isometrik) dan memandang ke utara.
- Hadap 0 = ke selatan (ke kamera), `Math.PI` = ke utara, `Math.PI / 2` = ke timur.
- Tiap map punya tempat sendiri di dunia, berjauhan di sumbu x:

  | Pasar Telaga | Padang Watu | Dalam balai | Desa Bambu | Lembah | Hutan | Kampung | Candi | Situs prolog |
  |---|---|---|---|---|---|---|---|---|
  | -960 | -820 | -680 | -540 | -400 | -140 | 0 | 140 | 280 |

  Map baru memakai -1100 ke kiri. `BATAS` = garis tengah kosong antara dua map (Desa Bambu: -470).
- Di denah dipakai koordinat **setempat** (tengah = 0,0). Tambahkan `HX` hanya saat benda dipasang ke dunia.

## Langkah 1: denah

Mulai dari jalannya, baru rumah, baru hiasan. Yang wajib diekspor `denahX.ts`:

| Nama | Arti |
|---|---|
| `HX`, `BATAS` | tempat di dunia |
| `WILAYAH` | `x0..z1` = luas kisi pencari jalan, `kiri/kanan/belakang/depan` = batas langkah pemain |
| `PINTU`, `TIBA` | garis pemicu pindah map dan tempat berdiri saat baru masuk |
| `tinggi(x, z)` | tinggi pijakan, termasuk lantai jembatan |
| `dasar(x, z)` | tinggi tanah saja, dipakai untuk menggambar tanah |
| `tepiAir(x, z)` | jarak ke tepi air, negatif di dalam air. Tanpa air: kembalikan angka besar |
| `dekatJalan(x, z)` | jarak ke tepi jalan, negatif di atas jalan. Rumput dan semak memakainya untuk menghindar |
| `pasir(x, z)` | 1 = tanah jalan, 0 = rumput |
| `alas(x, z)` | `"tanah"`, `"rumput"`, `"batu"`, atau `"kayu"`. Menentukan bunyi langkah |
| `tertutup(x, z)` | yang dilarang diinjak: air, dinding curam, pinggir jembatan |

Angka yang harus dijaga:

- `TIBA` minimal **1 satuan** di dalam `PINTU`. Kalau terlalu dekat, pemain langsung terlempar balik.
- Setengah lebar jalan utama 0,85 - 1,0, jalan kecil 0,68. Badan pemain berjari-jari 0,26.
- Beda tinggi di sekeliling kaki pemain paling besar **0,36**. Lebih dari itu dianggap dinding dan pemain berhenti. Jalan menanjak aman sampai kecuraman 0,67.
- Untuk lereng, tulis jalannya sebagai garis bertinggi `[x, z, y]`, lalu tanah mengikuti jalan (`diGaris`, `diJalan` di `denahBambu.ts`). Jadi jalannya selalu rata melintang dan tidak pernah patah.

Lalu daftarkan di `denah.ts`: satu baris `if (x < X.BATAS) return X.fungsi(x - X.HX, z)` di **lima** tempat, yaitu `tepiAir`, `tinggi`, `pasir`, `dekatJalan`, dan `alas`. Yang paling barat ditulis paling atas.

## Langkah 2: letak supaya enak di 15 derajat

Di 15 derajat kamera nyaris sejajar tanah, jadi benda di selatan dan tenggara pemain gampang menutupi.

- Rumah berdiri di **utara** jalan terasnya. Halaman, pagar rendah, dan air di selatannya.
- Untuk map bertingkat, atap teras bawah tidak lebih tinggi dari jalan teras atas. Beda 3,5 - 4 satuan cukup untuk rumah setinggi 4,9.
- Jangan taruh rumah di tenggara jalan yang dekat. Tesnya ada di bawah.
- Pohon dan bambu tinggi ditaruh di punggung utara dan pinggir. Di selatan jalan cukup semak dan rumput.
- Di 15 derajat bagian atas layar masih melihat jauh ke belakang. Isi dengan lereng yang naik, bukan ujung tanah.
- Di pinggir map, tanah digambar 15-25 satuan lebih luas dari batas langkah, supaya tepinya tidak pernah terlihat.

**Benda yang menutupi pemain** punya tiga aturan. Pilih menurut jenisnya:

| Aturan | Untuk | Yang terjadi |
|---|---|---|
| `tembus(bahan, true)` | **rumah, gerbang, perabot besar** | benda tetap utuh, hanya lubang kecil bertitik tepat di depan pemain |
| `tembus(bahan)` | tiang, tali, atap terbuka | menipis di sekitar pemain |
| `menyingkir(bahan)` + `setanaman` | pohon dan bambu | satu tanaman menyingkir utuh, pelan |

Jangan memakai `penyingkir`/`tandai` untuk rumah baru. Itu cara kampung yang lama, dan di 15 derajat satu rumah bisa hilang seluruhnya.

## Langkah 3: isi

Fungsi `bangunX(rintang, lod, kamera, jeda)` mengembalikan `{ grup, air, lampu, ... }`. Panggil `await jeda()` di sela pekerjaan berat supaya halaman tidak macet.

| Keperluan | Alat |
|---|---|
| Tanah | kisi `BufferGeometry` dari `dasar()`, lalu `kisiHemat` (yang rata jadi dua segitiga), lalu `petakkan` (dipotong supaya yang di luar layar tidak digambar) |
| Bangunan, pagar, perabot | `Bak` di `bangun.ts`: `balok`, `bentuk`, lalu `jala(bahan)`. Satu bahan = satu benda |
| Pohon, semak, rumput | `kebun(rintang, benih, gelapDepan)`: `pohon`, `semak`, dan kawan-kawannya |
| Daun buatan sendiri | `Kartu`, lalu `.jala(kartuMaterial(...), akar, bayang, lod)` |
| Batu tersebar | `lod.sebar([bentuk dekat, sedang, jauh], bahan, isi)` dengan `bongkah(benih, gepeng, rinci)` |
| Batu dan kayu berlumut | `alam(bahan, kadar)` |
| Kali atau kolam datar | `buatAir(kamera, tempat)`, lalu `cermin(air.reflektor, lod)` |
| Kali yang menurun | pita sendiri, lihat `anakKali` di `bambuBangun.ts`. Cermin hanya bisa untuk air datar |
| Benda yang tidak terlihat di pantulan air | `tanpaPantul(grup, syarat)` |

Setiap benda padat harus didaftarkan: `rintang.tambahKotak(x, z, lebar, dalam)` atau `rintang.tambahBulat(x, z, jari)`, memakai koordinat **dunia**. Lupa mendaftarkan = pemain menembus benda. Mendaftarkan yang tidak terlihat = pemain tersangkut di udara kosong.

## Langkah 4: kelas map

Salin `bambu.ts`, lalu ganti isinya. Yang wajib ada:

- `isi`, `rintang`, `orang`
- `bangun(jeda, dir)`: menyusun isi dan warga, diakhiri `this.rintang.siapkan()`
- `tampil(ya)`: menyalakan atau menyembunyikan warga
- `suasana()`: warna cahaya. Panggil `p.suasana()` dulu, baru digeser sedikit dengan `lerp`
- `update(dt)`: pintu, air, kincir, uap, bunyi
- `buang()`

**Pindah map** selalu lewat urutan ini:

```ts
void p.hutan.tirai(() => {                          // layar menutup
  p.pindah("bambu");                                // benda, rintangan, matahari ikut pindah
  p.hutan.taruh(B.HX + B.TIBA.x, B.TIBA.z, 0);      // letak pemain dan arah hadapnya
  p.hutan.sebut("Desa Bambu", "Di lereng gunung", tugas);
  p.lepas();                                        // pemain boleh jalan
}, TIRAI, "bambu");                                 // tunggu map ini selesai dibangun
```

Pemicunya wajib memeriksa `p.bebas`, supaya tidak terpicu dua kali atau di tengah adegan.

**Sinematik** memakai `p.arahan = { f, h, el, ikut, cepat }`: `f` = titik yang dipandang, `h` = tinggi dunia yang terlihat, `el` = sudut turun. Simpan `const id = p.adegan` di awal, dan sebelum tiap langkah berikutnya periksa `id === p.adegan`. Tanpa itu, adegan yang dilewati pemain tetap jalan dan menarik kameranya. Akhiri dengan `p.lepas()`. Paling dekat setengah badan, tidak ada close-up wajah.

**Warga**: isi `Warga` (nama, letak, hadap, gerak, `kata` untuk `awal`, `win`, `lose`). `rute` = `[x, z, detik berhenti]` bergantian. Rutenya harus di atas jalan karena warga tidak mencari jalan sendiri.

## Langkah 5: daftarkan ke mesin

Di `peta.ts`:

1. `Lokasi`: tambah namanya.
2. `LOKASI`: tengah map, batas pandangan kamera (biasanya 6-9 satuan lebih luas dari batas langkah), arah matahari, `sorot`, arah bayangan `jatuh`.
3. Buat kelasnya di sebelah `bambu = new DesaBambu(this)`.
4. `daftarkan(...)`: tambah id dan teks yang tampil di layar muat, lalu panggil dari tempat map lain didaftarkan.
5. `pindah(...)`: masukkan ke daftar `grup.visible`, dan panggil `tampil(ke === "x")`.
6. `bicara` dan `wargaDiSini`: masukkan `orang` map itu, supaya warganya bisa diajak bicara.
7. `update`: satu baris `if (this.di === "x") { suasana; suasanaPartikel; update; return akhiri(...) }`. Kalau warganya berjalan, tambahkan juga di syarat `hidupkan`.
8. Map tetangganya: panggil pemicu pintunya di baris `update` map itu, seperti `this.bambu.diLembah()` di baris Lembah.

Di `antrean.ts`: tambah namanya di `Bagian`. Map dibangun diam-diam saat pemain di layar judul, dan ditunggu di pintu kalau belum siap.

`jatuh` = perkiraan arah bayangan jatuh, dipakai supaya bayangan benda di luar layar tetap digambar. Pakai mataharinya kampung (`MATAHARI`) berarti pakai juga `[1.1, -0.77]`. Kalau mataharinya diganti, `jatuh` ikut dicari ulang sampai bayangan di pinggir layar tidak muncul dan hilang mendadak.

## Efek yang tersedia

| Efek | Cara | Batas |
|---|---|---|
| Godray | `sorot`: daftar `[x dunia, z, jari-jari]` | harus **tepat enam** titik. Taruh di jalan dan halaman, bukan di atap. Tebalnya `p.sinar.redup(0.64)` |
| Bayangan awan | otomatis | jangan ditambah |
| Kabut jauh | `fog.color`, `fog.far` di `suasana()` | jangan sampai menutup rumah terdekat |
| Asap, uap, percik, debu | `p.fx.emit({ ... kind: "puff" })` | beri jeda (Desa Bambu: tiap 0,24 detik) dan hanya kalau dekat kamera |
| Lampu | `lampu` = daftar letak. Lampu terdekat otomatis menyala | bahan kertas lampion berpijar sendiri lewat `emissiveIntensity` |
| Angin | otomatis untuk `Kartu`, atur lewat `lentur` | |
| Riak air | `air.riak(x, z, kuat)` | jangan dipicu tiap frame |
| Bunyi air, api | `p.g.sound.jarak(terjun, air, api)`, masing-masing 0-1 | |
| Kilat, retak, guncang | `p.g.flash`, `p.g.shake`, `p.g.shockwave` | hanya untuk kejadian cerita |

## Ruang dalam rumah

Contohnya balai Desa Bambu: `denahBalai.ts` (ukuran dan perabot), `balaiBangun.ts` (isi), `balaiCat.ts` (bahan), `balai.ts` (cahaya, kamera, pintu). Ruang dalam adalah `Lokasi` biasa, tetapi beberapa aturannya berbeda.

1. **Pintunya nyata.** Tangga dan serambi di luar harus bisa diinjak: tinggikan `tinggi()` di lorongnya, kosongkan `tertutup()` dan `rintang` di situ, `alas` jadi "kayu", dan jangan biarkan rumput tumbuh di atasnya. Arah masuk dan keluar sama dengan di luar.
2. **Ukuran.** Sedikit lebih lapang dari luarnya, cukup untuk mengitari meja. Balai 6 x 4,4 di luar menjadi 8,2 x 5,6 di dalam. Lebih dari satu setengah kali akan terasa bohong.
3. **Dinding.** Utara dan barat penuh; selatan dan timur dipotong rendah karena kamera berdiri di sana. Dinding timur hanya berdiri saat kamera lurus.
4. **Cahaya jendela.** Atap dan dinding yang tidak digambar tetap harus menahan matahari: pasang kotak dengan bahan `colorWrite: false, depthWrite: false` yang menjatuhkan bayangan. Matahari datang dari arah jendela dan rendah supaya jatuh sampai ke lantai. Sorotnya lembar tipis sejajar arah matahari, satu di tiap sela jeruji, dan debunya hanya di dalam sorot itu.
5. **Cahaya hangat.** Satu api (`unggun`), dua lampu (`lampu`), sisanya cukup bahan yang menyala. Kalau semua jingga, turunkan lampunya dan netralkan `langit`: warna kain dan perabot harus tetap terbaca.
6. **Kamera.** Jaraknya sama dengan di luar: `p.lapang` jangan diisi, jadi tokoh tidak tiba-tiba membesar saat masuk. Cukup lebarkan `G.tilt.tajam`, karena ruang kecil tidak perlu banyak kabur.
7. **Yang harus padam.** Langit (`atap.mesh`), tiang godray map (`p.sinar.atur(..., 0, 0)`), dan daun beterbangan. Nyalakan lagi di `tampil(false)`, lalu lihat map luarnya sesudah keluar.
8. **Serat kayu** mengikuti sisi terpanjang papan. Kalau melintang, lantai terlihat seperti bata.
9. Semua perabot padat masuk `PERABOT` atau `BULAT`, lalu tambahkan titik di sela-selanya ke `tools/peta/balai.test.ts`.

## Culling

Yang di luar layar dibuang dua kali: oleh three.js per benda, dan oleh `Lod` per petak 7 satuan untuk daun dan rumput.

- Benda besar yang memanjang harus dipotong dengan `petakkan`. Kalau tidak, satu ujung yang terlihat membuat seluruhnya digambar.
- Benda yang digerakkan shader (bergoyang, tersebar) butuh `boundingSphere` yang benar. Kalau bendanya hilang di pinggir layar, ini penyebabnya.
- `frustumCulled = false` hanya untuk benda yang memang selalu di layar.
- Bayangan dari benda di luar layar tetap dihitung lewat `JATUH`.

Cara menguji: gambar satu adegan, matikan semua culling, gambar lagi, lalu bandingkan pikselnya. Bedanya harus nol. Uji di 15 derajat, dua arah kamera, di pintu, di tengah, dan di pinggir map. Pastikan alat ujinya bekerja dengan menyembunyikan satu benda dulu, dan gambarnya harus berubah.

## Memeriksa hasil

```bash
npx tsx tools/peta/bambu.test.ts
```

```bash
npx tsc --noEmit
```

Tes map baru minimal memuat:

- [ ] Dari `TIBA` bisa sampai ke setiap teras, setiap warga, dan pulang ke `PINTU`. `jalur()` berakhir di titik terdekat kalau terhalang, jadi periksa titik akhirnya
- [ ] `TIBA` tidak menyentuh `PINTU`
- [ ] Jembatan bisa diinjak dari ujung ke ujung, air di sampingnya tidak
- [ ] Rumah tidak bisa ditembus
- [ ] Di 15 derajat, rumah menutupi kurang dari 6% titik jalan

Lalu lihat langsung di browser:

- [ ] 15, 30, dan 45 derajat, isometrik dan lurus
- [ ] Layar komputer, HP tegak, dan HP mendatar
- [ ] Pulang-pergi lewat pintu, arah hadapnya tidak berbalik
- [ ] Jalan melewati setiap rumah, rumahnya tetap ada
- [ ] Ajak bicara setiap warga

## Kesalahan yang pernah terjadi

| Yang terlihat | Penyebab | Perbaikan |
|---|---|---|
| Rumah hilang tinggal lantai saat didekati | memakai `penyingkir` | `tembus(bahan, true)` dan rumah dipindah ke utara jalan |
| Jalan antar map terasa patah | keluar ke barat, masuknya dari arah lain | pintu dibuat searah |
| Desa terlihat seperti papan datar | semua di satu ketinggian | tiga teras, lereng naik di belakang |
| Pemain sering tertutup daun | bambu tinggi di selatan jalan | diganti semak |
| Air menurun seperti tangga | tinggi genangannya sama semua | jarak genangan dibuat tidak sama |
| Kamera tertarik sendiri setelah adegan dilewati | tidak memeriksa `p.adegan` | simpan `id`, periksa sebelum tiap langkah |
- **Kali kecil berhenti sebelum sampai ke sungai.** Bentuk tepi sungai menimpa alur kalinya dan menjadi tanggul. Gali alur kali paling akhir di `dasar()`, lebarkan di muara, turunkan airnya sampai sama dengan `AIR`, lalu larutkan pitanya di atas permukaan sungai.
- **Air terapung di atas tanah.** Bibir alur harus selalu lebih tinggi dari airnya, dan tepi pita air memudar menurut kedalaman (`muka air - dasar`), bukan dipotong lurus.
- **Garis melintang seperti anyaman di air.** Skala pola arus berubah di sepanjang aliran. Jumlahkan dulu panjangnya menurut arus, lalu pakai satu skala.
- **Sorot matahari tidak kelihatan.** Titik jatuhnya tepat di balik benda besar. Taruh di tanah terbuka di depannya, dan pastikan tidak ada tajuk pohon di antara titik itu dan matahari.
- **Batu tampak melayang di tepi lereng.** Tanah di bawahnya sudah turun. Susun dari bawah: batu terbesar setengah terkubur, yang lebih kecil menumpang di atasnya.

## Goa atau bangunan yang dipahat di tebing

Contohnya Goa Teratai di Desa Bambu (`goaCat.ts` untuk pahatannya, `goaBangun.ts` untuk bentuknya, `GOA` di `denahBambu.ts` untuk letaknya).

- Tinggi pahatan dilukis dulu, lalu dipakai untuk bentuk 3D dan warnanya sekaligus. Relief, batu liar, dan lumutnya jadi satu bongkah.
- Mukanya diputar di antara kamera lurus dan isometrik (sekitar 35 derajat), supaya terbaca di keduanya.
- Lorongnya semu: bidang gelap di belakang mulut, tanpa melubangi tanah.
- Jangan dinding datar dengan panel kotak yang kembar. Beri satu bentuk besar yang jadi tokohnya (di sini wajah raksasa), tonjolan yang dalamnya berbeda, dan satu sisi yang rusak.
- Tempat rahasia harus jauh dari rumah, lebih rendah atau lebih tinggi, dan tertutup tanaman dari jalan utama. Rumpun di garis pandang kamera tersibak sendiri saat pemain sampai, asal jaraknya lebih dari 4,5 satuan di depan pemain; yang lebih dekat justru menutupi pemain.

## Bambu dan tanaman tinggi yang berayun

- Batang dan rantingnya harus memakai rumus angin yang sama: `GLSL_BAMBU` di `angin.ts`. Batang lewat `berayun()`, ranting lewat `kartuMaterial(..., bambu = true)`. Kalau rumusnya beda, daun terlihat lepas dari batang.
- Pangkal rumpun rapat, batangnya melengkung keluar, pucuknya merunduk. Sepertiga bawah bersih dari daun. Kalau batangnya tidak kelihatan, rumpunnya terbaca sebagai pohon biasa.
- Daun digambar menggantung dari ujung ranting. Ranting yang mendatar bertumpuk terlihat seperti cemara.

## Beban gambar: ukur dulu

Diukur di Desa Bambu pada 2026-12-29 (komputer, 2560x1440): seluruh isi map hanya sekitar 2 ms, sisanya efek layar penuh. Jadi sebelum memangkas tanaman, ukur dengan mematikan bagiannya satu per satu.

- Penghalus tepi 4x hanya untuk gambar 3D. Lintasan efek sesudahnya menulis ke penyangga biasa (`Penyusun` di `post.ts`); gambarnya sama dan waktunya turun sekitar separuh.
- Benda sebaran (`Lod.sebar`) di luar layar tidak digambar. Benda besar yang bayangannya tidak mengenai layar dimatikan `castShadow`-nya, contohnya goa di `bambu.ts`.
- Sudah dicoba dan tidak menghemat di komputer: tilt-shift setengah layar, dan resolusi kabur jarak yang lebih kecil.

## Ilalang bermonster dan simpanan progres

- Ilalang yang dihuni monster liar tidak hanya milik hutan. Denah map cukup mengekspor `HX`, `SEMAK`, `rimbun(x, z)`, dan `zonaDi(x, z)`, lalu `update()` map memanggil `p.hutan.rumput(dt, D)`. Isi zonanya ditambah di `PENGHUNI` (`kantong.ts`). Sesudah duel pemain pulang ke map asalnya sendiri.
- Tanaman baru di map lama memakai `rng` sendiri supaya sebaran yang sudah ada tidak bergeser.
- Map baru yang bisa dimasuki harus ditambah di `NAMA_TEMPAT` (`simpan.ts`), dan di `berkenalan` (`peta.ts`) kalau punya adegan kunjungan pertama. Yang disimpan hanya keadaan saat pemain bebas bergerak.

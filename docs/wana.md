# Ki Wana, penjaga rimba

[Studio](http://127.0.0.1:3000/studio#tokoh/wana) · [Perubahan wujud](wana-alih.gif) · [Kilau zamrud](wana-batu.gif) · [Gerak jari](wana-jari.gif) · [Tangan dan tas saat berjalan](wana-tas.gif)

![Ki Wana dalam wujud Resi dan Penjaga Rimba](wana-wujud.png)

## Dua wujud

Di Studio, pilih **Ki Wana** lalu **Berubah**. Adegan berlangsung 4,8 detik. Resi menunduk, melepaskan tangan dari tas, lalu mengangkat dan menghentakkan tongkat. Akar muncul dari telapak kaki dan tubuh membesar. Di akhir perubahan, jari kayu terbuka, mata menyala dan tangan kembali rileks. Pilih **Resi** atau **Penjaga Rimba** untuk memeriksa gerakan tiap wujud secara terpisah. Cuplikan di sini memperlihatkan piksel karakter. Studio juga menggerakkan kamera dan meredupkan latar saat perubahan.

[Resi](../src/game/tokoh/karakter/wana.ts) memakai proporsi wajah dasar Damar. [Penjaga Rimba](../src/game/tokoh/karakter/rimba.ts) punya kepala, wajah, lengan, tubuh dan kaki sendiri. Saat diam, tinggi sampai blangkon sekitar 88 piksel, dibandingkan dengan 79,5 piksel pada Damar. Ranting di atas blangkon menambah tinggi siluet. Sudut samping dan belakang ditafsirkan dari kedua gambar serong pengguna.

![Kedua wujud dari enam arah](wana-arah.png)

## Tangan dan tongkat

- [Selempang](../src/game/tokoh/karakter/hiasWana.ts) melewati bahu kiri. Telapak kanan Resi bersandar di tutup tas, dengan siku mengikuti posisi tangan selama langkah dan napas. Tangan kiri tetap melingkari tongkat.
- Jari kayu memiliki 15 sendi. Tekukan tiap ruas mengikuti induknya dengan waktu mulai yang sedikit berbeda. Pilih **Idle** untuk melihat telapak terangkat, mengepal dan membuka.
- [Gerakan](../src/game/tokoh/karakter/gerakWana.ts) mempertahankan titik pijak tongkat sejak hentakan di 32,5% durasi adegan. [Cahaya](../src/game/tokoh/alihWana.ts) mengikuti posisi pecahan zamrud. Kilau menyapu bidang patahan tiap 4,9 detik. Berkas dan pantulan mengikuti jarak, kedalaman dan arah permukaan. Saat berubah, puncak kilau mengikuti gerakan tongkat dan cakar.
- [Tes Ki Wana](../tools/sprites/wana.test.ts) memeriksa anatomi, persendian, tumpuan telapak, posisi tongkat dan irama cahaya. Jalankan `node --import tsx --test tools/sprites/wana.test.ts`.

## Potret dialog

Nama, latar cerita dan dialog Ki Wana dibuat untuk game. [Potret acuan](../tools/potret/acuan/wana.png) dan [lembar ekspresi](../tools/potret/wana.png) dibuat dengan ImageGen dari acuan Resi dan potret yang dihasilkan. Jalankan `npm run sprites -- --only wana` untuk memperbarui tujuh ekspresi dialog.

![Biasa, bicara, kedip, serius, teriak, senang, sedih](../public/sprites/wana.potret.png)

### Prompt potret

```text
Pixel art character portrait for an RPG dialogue box, semi-realistic style. Use the elderly traveler in the center of the attached image as the exact character reference. Keep his layered crossed warm cinnamon brown traditional Javanese batik blangkon with golden ochre diagonal pleats and two short tied cloth tails trailing behind on the left, medium warm tan skin, white side hair, bushy ivory white eyebrows, deep brown eyes, full white moustache and silky tapered white beard, long muted earth brown robe over a dark charcoal wrap tunic and tan diagonal shoulder bag strap. A glimpse of his crooked wooden walking staff at lower right. This is a gentle, wise Javanese forest elder, age 76, calm slightly tired eyes.
Redraw as a detailed portrait from the top of the headcloth to mid chest, body in 3/4 view facing right, head turned slightly toward the viewer, calm neutral expression, mouth closed. Realistic adult face proportions, clearly readable eyes with iris, eyelids and highlight, a defined nose bridge and tip, shaped lips, natural neck and shoulders.
High quality hand-placed pixel art on a grid of about 128 x 170 pixels, all pixels the same size, crisp edges, no blur. Rich shading with 5 to 6 tones per material, light from upper left, subtle dithering in shadows, warm skin highlights, individual hair strands grouped into clear locks, visible cloth folds. Dark outline tinted by the local color. Whole head inside frame with a small gap above the hair, shoulders reaching the bottom edge. Plain flat #00FF00 green background with nothing else in it. No text, no border, no extra people, no magic sparkles. Portrait format 3:4.
```

### Prompt ekspresi

```text
Using the attached portrait of Ki Wana exactly, make one landscape pixel art sheet with a precise grid of 4 columns and 2 rows, all cells the same size, flat pure #00FF00 green background, no space or lines or text between cells. Every cell shows exactly the same portrait: same pose, same size, same position, same hair, same headwrap, shoulder strap, staff, clothes and lighting. Only the eyes, eyebrows and mouth change. Preserve all pixels of the character in each frame from top of head wrap to chest, trim bottom of shoulders at the bottom edge of each cell. Entire head and beard must fit in every cell.
Row 1 left to right: neutral with mouth closed, talking with mouth slightly open, eyes closed, serious with lowered eyebrows.
Row 2 left to right: shouting with mouth wide open, happy smile, sad with raised inner eyebrows and downturned mouth, empty green cell.
Extremely crisp hand placed pixel art. Sheet aspect ratio 3:2.
```

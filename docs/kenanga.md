# Nyi Kenanga

[Studio](http://localhost:3000/studio#tokoh/kenanga) · [Animasi](kenanga-gerak.gif) · [Data model](../src/game/tokoh/karakter/kenanga.ts)

![Nyi Kenanga dari sembilan arah](kenanga-arah.png)

## Acuan

Busana, sanggul, dan perhiasan mengikuti gambar konsep serong 26° yang diberikan pengguna. Acuan hanya memperlihatkan satu sisi. Bagian belakang meneruskan motif ceplok dan susunan rambut. Wajah memakai `kepalaCewe()` dengan bentuk, warna kulit dan mulut Damar serta mata Laras versi pertama.

## Gerak

Kenanga memakai [gerakan bawaan](../src/game/tokoh/gerak.ts) di peta dan saat duel. Saat memberikan perintah, ia mengulurkan tangan kanan dan menunjuk.

Di Studio, **Diam** mempertahankan sikap istirahat dengan tangan kanan di depan sabuk. Pilih **Idle** untuk menampilkan [gerakan khas Kenanga](kenanga-idle.gif). Pada kecepatan 1×, Kenanga beristirahat selama 3,2 detik. Tangan kiri melengkung turun di depan pinggang. Tangan kanan naik perlahan ke dada, lalu ibu jari dan telunjuknya membentuk lingkaran kecil. Kenanga menunduk dan memejamkan mata selama 0,7 detik. Ia membuka mata, menurunkan tangan, lalu kembali ke sikap semula pada detik 7,2. Satu putaran berlangsung 10 detik.

## Kain

[Sampur](../src/game/tokoh/sampur.ts) berupa satu kain sepanjang 114 piksel. Bagian tengah melengkung di punggung. Di tiap sisi, kain melewati sisi luar lengan bawah dan melipat di atasnya, di antara siku dan gelang. Lipatan menyempit di balik gelang dan terselip di telapak masing-masing tangan. Kedua ujung menjuntai dari genggaman.

Kedua ujung bergerak dengan gravitasi, inersia dan hambatan udara. Di Studio, laju klip menentukan angin karena karakter berjalan di tempat. Di peta dan arena, simulasi mengikuti perpindahan serta perubahan arah karakter. Tumbukan memakai batas tubuh sederhana tanpa simulasi antarserat.

[Jarik](../src/game/tokoh/jarik.ts) melingkari kedua tungkai. Pinggang mengikuti panggul. Di setiap baris bawah, posisi lutut dan mata kaki menentukan bagian yang terdorong ke depan serta tertarik ke belakang. Ayunan baju bawaan memberi gerak susulan pada kelim.

Motif ceplok di sisi dan belakang dilukis mengikuti keliling jarik. Lima tingkat pencahayaan memberi bayangan di bawah sabuk dan sepanjang lekuk kain, dengan warna lebih terang di bagian yang menonjol. Pola dan bayangannya ikut bergerak bersama permukaan kain.

Jalankan `node --import tsx --test tools/sprites/kenanga.test.ts` untuk mengecek dasar wajah, gerak bawaan, letak genggaman dan lipatan lengan, panjang sampur, serta perubahan jarik.

## Potret

ImageGen bawaan menghasilkan [acuan wajah](../tools/potret/acuan/kenanga.png) dan [lembar ekspresi](../tools/potret/kenanga.png). Pengimpor proyek menyusun tujuh ekspresi berukuran 128 × 170 piksel per ekspresi dengan palet 72 warna.

![Biasa, bicara, kedip, serius, teriak, senang, sedih](../public/sprites/kenanga.potret.png)

### Prompt potret

```text
Use this image of the brown-clad dancer as the design reference. Make a SINGLE high-quality pixel art dialogue portrait for an original RPG, neutral mouth closed expression. Nyi Kenanga, adult Javanese court dancer in her early 30s. The new portrait must match the exact design of the central woman in the attached image. Bust, from top of bun to mid chest, three-quarter view facing RIGHT, head slightly turned toward viewer. Beautiful dignified calm face with realistic adult proportions, warm light brown skin, graceful jawline, dark brown almond eyes with long black upper lashes, shaped eyebrows, defined nose bridge and tip, softly colored rose lips. Deep espresso black hair swept back in curved bands, oval high bun visible at upper left wrapped with a single thin gold band, small low curl at nape. Traditional small golden jamang tiara with triangular center peak set with a single teal jade gem, tiny stepped gold side peaks. Small hanging gold drop earrings. Bare shoulders, fine golden V necklace with a cluster of gold diamond pendants. Dark chestnut brown traditional Javanese kemben bodice with gold batik diamond pattern and bronze trim along its top edge. Exactly the accessories from the reference. Elegant hand-placed pixel art on a grid of about 128 by 170 pixels with crisp square pixel edges, clustered stepped 5-6 tone shading per material, warm upper-left light, subtle dithering on shaded surfaces, highlights in locks of hair and gold. No blur, no outline in green, no vector. Whole head inside frame with small gap above hair, both shoulders reach bottom edge. Absolutely flat solid #00ff00 chroma green background. No frame, no scenery or text, no other people. Portrait format 3:4.
```

### Prompt ekspresi

```text
Create a landscape production sprite atlas on a 3:2 canvas by duplicating the uploaded portrait exactly in seven equally sized cells. FOUR equal columns and TWO equal rows. All cells have 3:4 proportions, eight cells total. The last cell is empty. No frames, lines, text or numbers. Every cell including the empty eighth cell has a completely solid #00FF00 green background. Copy this EXACT portrait seven times, with only eyes, eyebrows, mouth and facial expression changing. Keep her facing right and keep identical pose, realistic adult face and proportions, hair, top of bun to mid chest visible with small gap above bun, same crop, perfectly registered size and position in every cell. Preserve same gold tiara with jade jewel, swept dark hair and gold tied bun, drop earrings, diamond pendant necklace, brown gold batik kemben dress and crisp detailed pixel art with stepped light from top left. Row 1 left to right: neutral with closed mouth (reference), talking mouth slightly open, both eyes fully closed blinking with neutral mouth, serious focused eyes with lowered eyebrows. Row 2 left to right: shouting with mouth wide open showing teeth and tongue, happy warm smile, sad with raised inner eyebrows and downturned lips, blank green cell completely empty. No other changes.
```

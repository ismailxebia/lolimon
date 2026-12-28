# Raden Surya, putra mahkota

[Studio](http://localhost:3000/studio#tokoh/surya) · [Salam dari depan dan serong](surya-salam.gif) · [Langkah dan perintah dari tiga sudut](surya-langkah.gif) · [Putaran dan perintah](surya-putar.gif) · [Data karakter](../src/game/tokoh/karakter/surya.ts)

![Surya dari depan, serong 26°, 54°, samping, serong belakang, dan belakang](surya-arah.png)

## Model dan gerakan

Gambar acuan menampilkan satu pose serong sekitar 31 × 85 piksel. Proporsi badan, wajah mulai baris 14, dan posisi telapak kaki mengikuti Damar. Kuncup mahkota melampaui baris 0. Sayap di pelipis dan batu hijau mengikuti kepala. Anting punya sedikit ayunan. Kilau emas beralih dari `A` ke `G B C Q F` di bagian teduh. Batu hijau memakai `V J I`.

Dua rantai mengikuti permukaan dada sampai ke sabuk. Lebar pola jarik turun dari 19 piksel di panggul ke 17 di betis. Ketebalannya ikut berkurang dari lutut ke kelim. Kain luar berlipat serong dan sisipan tenunnya mengikuti langkah lewat sistem jarik. Bagian belakang yang tidak tampak di acuan melanjutkan motif kain. Pedang dalam sarung melintang di belakang pinggang dengan gagang di kiri pemakai. Dua tali mengikat sarung ke sabuk. Parameter `batasAyun` memperlambat pergelangan saat mendekati sarung dan `ruangSamping` memberi ruang empat piksel di setiap sisi untuk telunjuk saat memberi perintah.

Di Studio pilih **Idle**. Surya mengangkat tangan kanan ke dada, menunduk sambil memejamkan mata, lalu menatap ke depan sebelum menurunkan tangan. Saat memberi salam, siku kanan membuka dan telapak berputar dari pergelangan. Jempol berada di atas empat jari yang dirapatkan. [Tes gerakan](../tools/sprites/idle.test.ts) memeriksa posisi telapak terhadap dada dan perpindahan sendi selama tiga siklus. [Tes Surya](../tools/sprites/surya.test.ts) memeriksa bentuk wajah, potret, jarik, dan ruang gerak kedua tangan di dekat pedang.

Nama dan dialog merupakan tambahan untuk game. Surya meninggalkan keraton untuk menyelidiki mata air yang mengering. Ia berduel bersama Singabara.

## Potret dialog

ImageGen bawaan membuat [potret acuan](../tools/potret/acuan/surya.png) dari gambar pengguna, lalu [lembar ekspresi](../tools/potret/surya.png) dari potret itu. Jalankan `npm run sprites -- --only surya` untuk mengimpor [tujuh potret](../public/sprites/surya.potret.png) ukuran 128 × 170 piksel per ekspresi. [Pengaturan impor](../tools/potret/atur.json) membatasi pergantian ekspresi ke wajah dan mempertahankan batu hijau di mahkota.

![Biasa, bicara, kedip, serius, teriak, senang, sedih](../public/sprites/surya.potret.png)

### Prompt potret

```text
Use the attached small sprite as definitive character reference for a detailed dialogue portrait in a Javanese fantasy pixel art RPG. Single bust portrait from the top of the crown to mid chest. Raden Surya is a young adult Javanese prince, about 24, golden peach tan skin, very short black hair visible at the ears, clean shaven, quiet resolute dark brown eyes, straight dark eyebrows, calm thoughtful expression, mouth closed. Body in three-quarter view facing RIGHT, head turned slightly toward the viewer. Follow the sprite closely. Tall domed tapering hammered gold royal crown centered over skull, stepped gold bands, small finial at top, flared pointed wing leaves at temples, diagonal diamond lattice chased in the metal, a single small deep jade green lozenge in the center of the lower golden brow band. Matching dangling gold drop earrings. Broad layered gold collar, two slender jeweled gold sashes crossing over his bare chest, gold armlets. Keep his shoulders in frame. Realistic adult proportions, clear iris, eyelids and small glints in eyes, defined nose bridge, shaped lips and jawline. Crisp hand placed pixel clusters on a grid about 128 x 170 pixels, rich stepped shading with 5 to 6 tones per material, light from upper left, warm metallic highlights and dark local color outlines, like a highly polished 16-bit game. No blur, no gradients, no large chibi head. Whole head including the very top of crown inside frame with a small margin above, shoulders reaching the bottom edge. Solid flat bright #00FF00 green background including corners. No text or scenery, no frame, no other people. Vertical portrait 3:4.
```

### Prompt ekspresi

```text
Create a wide landscape game sprite sheet using the attached pixel art portrait as the exact source. Replicate the identical portrait and change only his expression. EXACTLY 4 columns, EXACTLY 2 rows, all 8 cells equal, 3:2 landscape canvas made of vertical 3:4 cells, no gutters or labels or borders or dividing lines. Solid flat #00FF00 green behind everything, cell eight completely green. Portrait of the same clean-shaven young adult Javanese prince with the same golden crown, little green jade gem, earrings, broad gold necklace and crossed golden sashes. Keep EVERY top of the crown with very small gap of green above it. Portrait includes bare shoulders and the upper chest at the bottom edge of each occupied cell. Preserve identical face, same size, same head and body angle facing right, same hair, same exact clothing, lighting and detailed crisp pixel art as the reference image. The seven portraits all have the same position within each cell. Eyes, eyebrows and mouth are the ONLY changes. Top row (left to right): 1 original calm neutral face and mouth closed, 2 talking with mouth slightly open, 3 eyes closed for a blink with mouth closed, 4 serious and focused with lowered eyebrows. Bottom row (left to right): 5 shouting with mouth wide open and angry eyes, 6 happy smiling with smiling eyes, 7 sad with raised inner eyebrows and corners of lips downturned, 8 empty bright green.
```

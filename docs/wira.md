# Wira, pengawal kafilah

[Studio Wira](http://localhost:3000/studio#tokoh/wira) · [Putaran dan aba-aba](wira-putar.gif) · [Data karakter](../src/game/tokoh/karakter/wira.ts)

![Wira dari depan, serong 26°, 54°, samping, serong belakang, dan belakang](wira-arah.png)

## Model

Gambar acuan menunjukkan pose serong selebar sekitar 29 piksel dan setinggi 78 piksel. Model memakai wajah dan rangka Damar. Dua pelat per bahu mengikuti tulang lengan atas. Simpul dan kedua ujung ikat kepala mengikuti kepala. Motif pinggang melingkari badan, dengan tiga bagian kain terpisah di depan paha.

Cahaya datang dari kiri atas. Ikat kepala dan tenunan memakai urutan `A W X Y` dari terang ke gelap. Paku keling memakai `G C B`. Warna `O N n m` memberi peralihan pada bidang perunggu. Kulit memakai `s S r g R` sampai ke garis terluar. Saat mengecek ulang, perhatikan pantulan pendek di bahu, bayangan bawah gelang, garis gesper, belahan kain, dan sol sandal.

## Potret dialog

Potret dibuat dengan ImageGen bawaan dari gambar konsep pengguna. [Potret acuan](../tools/potret/acuan/wira.png) dipakai untuk membuat [lembar ekspresi](../tools/potret/wira.png). Jalankan `npm run sprites -- --only wira` untuk menghasilkan [tujuh ekspresi game](../public/sprites/wira.potret.png) berukuran 128 × 170 piksel per ekspresi.

![Biasa, bicara, kedip, serius, teriak, senang, sedih](../public/sprites/wira.potret.png)

### Prompt potret

```text
Use the uploaded reference image as the definitive design reference for a single new portrait of Wira, an adult Indonesian warrior guarding the mountain trail. This is a production asset for the dialogue window of an original pixel-art RPG. Draw ONE portrait from the top of the hair to mid-chest. Body in 3/4 view facing RIGHT, head turned slightly toward the viewer, calm steady expression, mouth closed. Keep him recognizable as the reference. Mature man about 34, warm golden tan skin, defined jaw, broad cheekbones, dark brown eyes, strong dark eyebrows, a small neat brown mustache at the upper lip turning down a little at the corners, a tiny short pointed tuft of dark chin hair. Short dark espresso black hair swept back into a small folded topknot visible on upper left. Wide overlapping diagonal folds of sand and antique gold patterned cloth tied around the forehead, two short ends behind his ear at left. Layered weathered bronze shoulder plates and hammered bronze cuirass with soft pale brass highlights, charcoal piping, leather straps, studded overlapping edges and a small central rhombus clasp like the reference. Strong, disciplined, dignified, very distinctive face. Realistic adult face proportions and refined hand-placed pixel clusters on a grid of about 128 x 170 pixels. Crisp pixel art, sharp square pixels, no blur, no big chibi head, no vector, no gradients. Light from upper left, 5-6 tones per material, deep warm occlusion under cloth, bright metallic edge glints. Hair locks gathered, carefully defined iris, eyelid, nose bridge and tip, shaped lips. Local color dark outline. Hair including topknot entirely in frame with a small gap above it, both shoulders reaching the bottom edge. Flat solid bright #00FF00 chroma green background including corners. No scenery, no text, no frame, no panel lines, no extra people. Portrait format 3:4.
```

### Prompt ekspresi

```text
Create a wide landscape sprite atlas by duplicating the attached portrait exactly in seven cells with different expressions. EXACTLY four equal-width columns across and two equal-height rows, total eight cells. A 3:2 landscape image, each cell is portrait aspect 3:4. No borders, numbers, titles, dividers, shadows or text. Flat solid bright #00FF00 green behind everything and in the eighth cell. Every occupied cell shows the exact same right-facing bust of Wira from the reference, top of the topknot down to mid chest, identical size and registration. Keep a tiny margin above the hair in each cell. Same head angle, skin, thin mustache, small tuft of chin hair, dark brown iris, tan gold crossed headband with diamond pattern and cloth tails, topknot, bronze armor and shoulder plates with the gold diamond clasp. Preserve the original crisp high detail hand-placed pixel art, hard pixel edges, rich stepped shadows, upper left lighting. Copy the identical sprite exactly seven times except ONLY change eyes, eyebrows and mouth as follows, keeping even the chin and hair in the same position. Row 1 in reading order left to right: (1) exact reference neutral closed mouth, (2) talking with lips slightly open, (3) blink eyes fully shut with neutral mouth, (4) stern focused lowered brows closed lips. Row 2 left to right: (5) fierce shouting with mouth wide open showing teeth and tongue, (6) happy warm smile, (7) sad with raised inner eyebrows and downturned lips, (8) entirely empty solid green, nothing there. Consistent registration and crop of face in all seven cells is critical for game animation.
```

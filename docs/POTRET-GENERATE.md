# Potret karakter dari gambar generate

Gaya: pixel art semi realistis, muka jelas, mata, hidung, dan bibir terbaca. Potret lama yang digambar kode bukan contoh. Jangan dilampirkan.

## Alur

1. Lampirkan `tools/potret/acuan/<nama>.png`. Kiri gambar konsep (muka, rambut, warna), kanan badan 3D di game (baju dan aksesoris). Boleh ditambah satu atau dua gambar contoh gaya.
2. Pakai prompt **potret** di bawah. Ulangi sampai mukanya pas.
3. Lampirkan hasilnya, pakai prompt **ekspresi**. Hasilnya lembar 4 x 2.
4. Simpan di `tools/potret/<nama>.png` (jpg dan webp juga bisa), lalu:

   ```bash
   npm run sprites -- --only nama
   ```

Satu potret saja juga jalan, tapi semua ekspresinya sama dan matanya tidak berkedip. Hapus berkasnya dan jalankan lagi untuk kembali ke potret lama.

Latar hijau dilepas, ukuran jadi 128 x 170, warna dibatasi 72, dan badan disamakan antar ekspresi supaya tidak goyang saat bicara. Kalau letaknya kurang pas, setel di `tools/potret/atur.json`:

```json
{ "jingga": { "besar": 1.05, "x": -2, "y": 3 } }
```

Gambar yang menghadap kiri diberi `"hadapKiri": true`. Untuk ornamen hijau yang terkurung di dalam siluet, seperti permata Surya, gunakan `"simpanHijau": true` agar hanya latar yang terhubung ke tepi yang dihapus.

Potret Laras dan Ki Arga di game sekarang sementara: dirender dari badan 3D-nya (`public/sprites/laras.potret.png`, `kiarga.potret.png`). Begitu `tools/potret/<nama>.png` ada, perintah di atas menggantinya. Sebelum itu jangan jalankan `npm run sprites` untuk `kiarga`: hasilnya kembali ke potret kakek bertongkat yang lama.

## Prompt potret

```text
Pixel art character portrait for an RPG dialogue box, semi-realistic style. The attached image shows the character: on the left the original concept (keep the same person: hair shape, hair color, skin tone, eye color, clothing colors), on the right the in-game model (keep the same outfit and accessories).

Redraw this character as a detailed portrait from the top of the hair to mid chest, body in 3/4 view facing right, head turned slightly toward the viewer, calm neutral expression, mouth closed. Realistic adult face proportions, not chibi: clearly readable eyes with iris, eyelids and highlight, a defined nose bridge and tip, shaped lips, clean jawline, natural neck and shoulders.

Rendering: high quality hand-placed pixel art on a grid of about 128 x 170 pixels, all pixels the same size, crisp edges, no blur. Rich shading with 5 to 6 tones per material, light from the upper left, subtle dithering in the shadows, warm skin highlights, individual hair strands grouped into clear locks, visible cloth folds. Dark outline tinted by the local color.

Whole head inside the frame with a small gap above the hair, shoulders reaching the bottom edge. Plain flat #00FF00 green background with nothing else in it. No text, no border, no extra people. Portrait format 3:4.

Character: <isi dari tabel>
```

## Prompt ekspresi

```text
Using the attached portrait, make one sheet with a grid of 4 columns and 2 rows, all cells the same size, flat #00FF00 green background, no lines or text between cells. Every cell shows exactly the same portrait: same pose, same size, same position, same hair, clothes and lighting. Only the eyes, eyebrows and mouth change.

Row 1: neutral with mouth closed; talking with mouth slightly open; eyes closed; serious with lowered eyebrows.
Row 2: shouting with mouth wide open; happy smile; sad with raised inner eyebrows and downturned mouth; empty green cell.
```

## Karakter

| Nama | Isi `Character:` | Acuan |
|---|---|---|
| Damar | young man, tousled black hair with bangs, fair warm skin, dark brown eyes, navy bomber jacket with ribbed collar open over a white t-shirt | ada |
| Jingga | young man, messy orange ginger hair, light skin with a slight blush, dark brown eyes, mustard yellow knit sweater with ribbed crew neck, dark green messenger bag strap running from his left shoulder down across the chest | ada |
| Gani | young man, dark brown skin, short black curls with faded sides, brass goggles with pale blue lenses pushed up on the forehead, teal mechanic coverall with open collar and front zipper, small orange emblem on the sleeve | ada |
| Laras | young woman, long wavy light brown hair with an off-center part falling past both shoulders, fair warm skin, light brown eyes, open beige trench coat with wide lapels over a white blouse, brown plaid skirt with a dark waistband | ada |
| Ki Arga | Javanese man in his fifties, calm caretaker of a mountain temple, tan brown skin, a short brown-gray mustache that curves down at both ends, clean chin, black blangkon headcloth with gold batik lines and a small knot at the back, black high-collared beskap jacket with thin gold piping and a column of small gold buttons, wooden keris hilt tucked in a patterned brown sash | ada |
| [Wira](wira.md) | adult Indonesian caravan guard with warm tan skin, thin mustache, short chin tuft, small dark topknot, crossed sand-gold headband and layered bronze armor | [potret acuan](../tools/potret/acuan/wira.png) |
| [Raden Surya](surya.md) | young Javanese crown prince with a tall tiered gold crown, green jewel, gold earrings and crossed gold chains | [potret acuan](../tools/potret/acuan/surya.png) |
| [Nyi Kenanga](kenanga.md) | adult Javanese court dancer, dark hair in a high bun with a gold band, gold jamang with a jade center, drop earrings and diamond pendant, brown batik kemben with gold trim | [potret acuan](../tools/potret/acuan/kenanga.png) |

Raka, Sekar, Banyu, dan Bima belum punya gambar konsep. Tentukan dulu mukanya sebelum dibuat.

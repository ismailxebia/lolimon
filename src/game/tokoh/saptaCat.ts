/** WARNA BATU SAPTA: permata tembus cahaya. Delapan tahap per warna, dari bidang yang gelap pekat sampai rusuk yang nyaris putih. */
import type { Bahan } from "./satwa";

export const cat = {
  delima: { w: ["#3a0618", "#6a0a22", "#a3142a", "#d62a30", "#f4503c", "#ff8460", "#ffc0a0", "#fff4ea"], tepi: "#1c0410", nyala: 0.4 },
  topas: { w: ["#5a2408", "#8e430c", "#c46a10", "#ec961c", "#ffbe34", "#ffdc68", "#fff0a8", "#fffdee"], tepi: "#2a1006", nyala: 0.4 },
  zamrud: { w: ["#04282c", "#085038", "#148040", "#32ae3c", "#66d23c", "#a2ea58", "#d8fa9c", "#fafff0"], tepi: "#03161a", nyala: 0.4 },
  giok: { w: ["#052c3a", "#0a5058", "#167c78", "#2aaa98", "#54d0b4", "#90ead0", "#c8fae8", "#f6fffc"], tepi: "#041820", nyala: 0.4 },
  air: { w: ["#081a54", "#10358c", "#1a5cc4", "#2c88ee", "#54b2ff", "#8cd4ff", "#c6eeff", "#fafeff"], tepi: "#060e30", nyala: 0.45 },
  kecubung: { w: ["#180a40", "#301068", "#521c98", "#7c34c6", "#a857e8", "#d288fa", "#f0c0ff", "#fef4ff"], tepi: "#0c0626", nyala: 0.45 },
  inti: { w: ["#1c3cae", "#2260d4", "#2c8cf0", "#40b8fc", "#70dcff", "#a8f2ff", "#dcfcff", "#ffffff"], tepi: "#142a80", nyala: 1 },
  mawar: { w: ["#4a0a3a", "#7c1658", "#b42a7a", "#e24c9a", "#f87cb8", "#ffa8d0", "#ffd4e8", "#fff8fc"], tepi: "#24061e", nyala: 0.4 },
} satisfies Record<string, Bahan>;
export const B = Object.fromEntries(Object.keys(cat).map((k, i) => [k, i])) as Record<keyof typeof cat, number>;
export const P = { asah: 1, inti: 2 };

/** t = tahap warna 0..7. v = jarak ke rusuk, u = nomor acak bidang (lihat Asah.bidang). */
export const lukis = /* glsl */ `
float jalur = L.x * .8 + L.y + L.z * .5, kilat = abs(jalur - mod(uT * .9 + vI.y * .9, 7.) + 2.5);
// tiap bidang satu nada; yang membelakangi cahaya jauh lebih gelap, seperti permata asahan
t = 2.5 + dot(n, normalize(vec3(-.55, .68, .38))) * 3.4 + u * .7;
// pantulan serong di dalam bidang, lebarnya berselang
float g = fract(jalur * 1.7 + u * 3.); if (g < .2) t += 1.3; else if (g > .3 && g < .38) t += .9; else if (g > .66 && g < .84) t -= .8;
if (pola == ${P.inti}) { float r = length(L.xy * vec2(1.5, .8)), a = ns(L.xy * 5. + vec2(0., -uT * .5)); t = 6.2 - r * 6. + (a - .5) * 3.4 + .6 * sin(uT * 2.); }
if (kilat < .13) t += 1.6;
// rusuk terang satu piksel di pertemuan bidang
if (v < .03) t = max(t + 2.2, 5.2 + n.y * 1.3 - n.x * .8);
`;

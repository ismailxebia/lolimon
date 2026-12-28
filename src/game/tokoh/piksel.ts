/**
 * SHADER PIKSEL
 *  1. Tokoh 3D dirender 3x lebih rapat ke kisi yang DIKUNCI ke tubuhnya (46 piksel per unit), jadi piksel tidak berenang.
 *  2. Tiap piksel akhir memilih bagian badan dan huruf warna terbanyak dari 9 contoh: tidak ada warna campuran.
 *  3. Garis tepi 1 piksel digambar di sisi dalam siluet dengan warna sesuai bahan; garis lengan baru mulai di ketiak.
 *  Warnanya menempel di permukaan 3D, jadi memutar tokoh = memutar badan, bukan mengganti gambar.
 *     Kain: ujung jaket, poni, dan ujung celana mengikuti badan lewat pegas; siku, lutut, dan paha yang menekuk memunculkan
 *     garis lipatan; bidang kain yang berputar menjauhi cahaya turun satu tahap warna. Saat diam semuanya kembali ke gambar konsep.
 *  4. Mata, mulut, dan telinga dicap pada piksel utuh, jadi tetap tajam di sudut mana pun.
 */
import * as THREE from "three";
import { Jarik } from "./jarik";
import { Sampur } from "./sampur";
import { ALAS, cetak, CX, KEPALAN, kisi, L, PUTAR, T, type Cetakan, MUKA } from "./cetak";
import { HIDUP, hidup, KLIP, pindah, rangka, siapkan, siapkanSikap, tekukan, tekukJari, type Sendi, type Sikap } from "./gerak";
import { DAGU, GRUP, kode, TABEL, type Art, type Ayunan, type Karakter, type Kotak } from "./templat";
import type { SheetMeta } from "../sprite";

export const W = 73, H = 112, OX = 36.5, OY = 106;
const MATA_JAUH = 46; // derajat kepala saat mata jauh hilang di balik pangkal hidung
const TIRAI = 42; // rambut panjang: derajat kepala saat helai dan mata di sisi jauh hilang di balik muka
const LEBAR_MUKA = 8; // setengah lebar muka tanpa rambut, sama untuk semua tokoh
const S = 3, PPU = 46;
const lin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
/** nomor huruf baku di dalam shader. */
const K = (c: string) => `${kode(c)}.0`;

const layarV = /* glsl */ `void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const mBentuk = ({ atlas, tinta, jari, sendi, baris, ujungRambut, berongga, selubung }: Cetakan, polos: boolean, lebar: number) => new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3, side: THREE.DoubleSide,
  uniforms: {
    uB: { value: Array.from({ length: Object.keys(T).length + jari.length }, () => new THREE.Matrix4()) }, uYaw: { value: new THREE.Vector2(1, 0) }, uPitch: { value: 0 },
    uAtlas: { value: atlas }, uBaris: { value: new THREE.Vector4(...baris) }, uTangan: { value: new THREE.Vector2() }, uNaik: { value: new THREE.Vector2() }, uGeser: { value: 0 }, uSisi: { value: 0 },
    uKain: { value: new THREE.Vector3() }, uRambut: { value: new THREE.Vector3() }, uManset: { value: [new THREE.Vector3(), new THREE.Vector3()] },
    uSiku: { value: new THREE.Vector4() }, uLutut: { value: new THREE.Vector4() }, uTeduh: { value: tinta.teduh }, uTerang: { value: tinta.terang }, uPolos: { value: polos ? 1 : 0 }, uRona: { value: new THREE.Vector2() }, uMuka: { value: new Float32Array(13) }, uBatas: { value: new Float32Array(13).fill(99) },
    uToleh: { value: new THREE.Vector2() }, uPegang: { value: new THREE.Vector3() }, uPola: { value: new Float32Array(50) },
    uCabut: { value: new THREE.Vector3() }, uLentik: { value: 0 }, uBentang: { value: 0 }, uSalam: { value: 0 },
    uPilin: { value: new THREE.Vector4(0,0,0,0) }, uAmbil: { value: 0 },
    uGelang: { value: [new THREE.Vector3(...sendi.gelangR), new THREE.Vector3(...sendi.gelangL)] },
    uPanjang: { value: new THREE.Vector2(ujungRambut > DAGU ? ujungRambut : 0, berongga ? 1 : 0) }, uSelubung: { value: new THREE.Vector3(selubung ? 1 : 0, selubung?.dahi ?? 0, 0) },
  },
  vertexShader: /* glsl */ `
    in vec2 aUv, aInfo; in vec4 aKulit; in vec3 aBenda; flat out vec3 vBenda;
    uniform mat4 uB[${Object.keys(T).length + jari.length}]; uniform vec2 uYaw, uTangan, uNaik; uniform float uPitch, uPolos; uniform vec3 uKain, uRambut, uManset[2]; uniform vec2 uToleh; // [arah toleh kepala di layar (+ kanan), besarnya dalam derajat], hanya untuk rambut panjang
    uniform vec2 uPanjang; // [baris ujung rambut panjang atau 0, bagian dalam terlihat]
    uniform float uMuka[13]; // geseran garis muka di layar untuk baris 10 sampai 22
    uniform float uBatas[13]; // rambut panjang: batas depan muka per baris; permukaan rambut di sisi jauh tidak boleh melewatinya
    uniform vec4 uBaris; // baris [ubun-ubun, dahi, ujung baju, ujung lengan]
    uniform vec3 uSelubung; // rambut lapisan sendiri: [ada, baris dahi, geseran samping]
    uniform vec3 uPegang; out vec3 vKepal; // [tangan kanan memegang benda, arah gambar konsep]; letak di kepalan dari pusatnya
    uniform vec3 uCabut, uGelang[2]; uniform float uLentik, uBentang, uSalam;
    uniform vec4 uPilin; // [sumbu siku ke pergelangan, sudut di pergelangan]
    uniform float uAmbil;
    out float vCahaya;
    out vec2 vUv2; out vec3 vN; out float vD; flat out float vJauh; flat out float vL, vJenis;
    vec3 selisihPutar(vec3 v, vec3 sumbu, float sudut) {
      vec3 silang = cross(sumbu, v);
      return sin(sudut) * silang + (1.0 - cos(sudut)) * cross(sumbu, silang);
    }
    void main(){
      mat4 m = uB[int(aKulit.x)] * aKulit.z + uB[int(aKulit.y)] * (1.0 - aKulit.z);
      vec3 p = (m * vec4(position, 1.0)).xyz, n = normalize(mat3(m) * normal); int l = int(aInfo.x);
      if (uAmbil > 0.0 && l == ${L.lenganR} && aInfo.y == 0.0) {
        vec3 lokal = position - uGelang[0];
        // Sebar putaran di sepanjang lengan bawah. Hanya bagian kulit
        // milik lengan yang dipilin, bagian telapak sudah ikut tulangnya.
        if (aKulit.w > 41.5 && aKulit.w < 49.5) {
          float sudut = uPilin.w * smoothstep(41.5, 48.0, aKulit.w);
          float bobot = int(aKulit.x) == ${T.bawahR} ? aKulit.z : 1.0;
          mat3 bawah = mat3(uB[${T.bawahR}]) * bobot;
          p += bawah * selisihPutar(lokal, uPilin.xyz, sudut);
          n = normalize(mat3(m) * normal + bawah * selisihPutar(normal, uPilin.xyz, sudut));
        }
        // Jari merapat ke gagang tanpa menukar bentuk tangan di tengah gerak.
        if (aKulit.w > 49.0) {
          float genggam = uAmbil * smoothstep(49.0, 53.0, aKulit.w);
          p += mat3(m) * vec3(-.6, -.23 * (lokal.y + 3.0), -.16 * lokal.z) * genggam;
        }
      }
      bool jari = aInfo.y == 3.0 && (l == ${L.lenganR} || l == ${L.lenganL});
      // Pangkal jari mengikuti gelang sepanjang gerakan. Buku jari lama
      // masuk ke telapak saat jari yang melengkung mulai terbuka.
      bool telapak = l == ${L.lenganL} && aInfo.y == 0.0 && aKulit.w > 49.0;
      bool jariSalam = jari && aUv.y > 0.5;
      if (jariSalam || (uSalam > 0.0 && l == ${L.lenganR} && aInfo.y == 0.0 && aKulit.w > 48.0)) {
        // Jari berawal di dalam telapak. Ratakan telapak dari gelang
        // ke buku jari sambil meluruskan kelima jari ke arah dada.
        vec3 lokal = position - uGelang[0];
        float buka = smoothstep(0.0, 1.0, uSalam);
        if (jariSalam) {
          vec3 tekuk = vec3(lokal.x * .36, -3.35 + (lokal.y + 3.35) * .26, lokal.z * .28);
          p += mat3(m) * ((tekuk - lokal) * (1.0 - buka));
        } else {
          float ruas = smoothstep(48.0,51.0,aKulit.w);
          p += mat3(m) * (vec3(-.23 * lokal.x, -.28 * lokal.y, -.57 * lokal.z) * ruas * buka);
        }
      } else if (jari || (uLentik > 0.0 && (aInfo.y == 1.0 || telapak))) {
        vec3 pusat = uGelang[l - ${L.lenganR}] - vec3(0.0, 3.0, 0.0);
        vec3 lokal = position - pusat;
        float buka = smoothstep(0.0, 1.0, uLentik);
        vec3 skala = jari ? vec3(mix(0.32, 1.0, buka), mix(0.18, 1.0, uLentik), buka)
                         : mix(vec3(1.0), vec3(0.4, 0.3, 0.25), buka);
        if (telapak) skala = mix(vec3(1.0), skala, smoothstep(49.0, 51.5, aKulit.w));
        p += mat3(m) * (lokal * (skala - 1.0));
      }
      // Luruskan jari dari telapak asli supaya garis kulit dan pangkal
      // pergelangan tetap bersambung saat tangan dibuka lalu dilemaskan.
      if (uBentang > 0.0 && l == ${L.lenganR} && aInfo.y == 0.0 && aKulit.w > 49.0) {
        vec3 jariR = position - uGelang[0];
        float ruas = smoothstep(49.0, 52.0, aKulit.w);
        p += mat3(m) * vec3(-.08 * jariR.x * ruas, .48 * (jariR.y + 1.0), -.51 * jariR.z * ruas) * uBentang;
      }
      if (l == ${L.benda}) p += mat3(m) * (uCabut * aUv.y);
      vCahaya = dot(n - normal, vec3(-0.22, 0.9, 0.3)); // seberapa jauh bidang ini berputar ke arah cahaya dibanding pose konsep
      float baris = aKulit.w, sudut = abs(mod(aUv.x * ${(360 / PUTAR).toFixed(4)} + 180.0, 360.0) - 180.0); // 0 = depan, 180 = belakang
      bool luar = aInfo.y > 3.5, muka = uSelubung.x > 0.5 && l == ${L.kepala} && aInfo.y < 0.5, rambutP = uPanjang.x > 0.5 && l == ${L.kepala} && !muka; // muka = kepala di balik selubung: diam, tanpa aturan rambut
      bool helai = rambutP && aInfo.y > 2.5 && !luar;
      if (l == ${L.badan}) { float k = smoothstep(31.0, uBaris.z, baris); p += uKain * k * k * (1.0 + 0.5 * smoothstep(75.0, 20.0, sudut)); }
      else if (helai) p += uRambut * smoothstep(20.0, uPanjang.x, ${ALAS.toFixed(1)} - position.y) * 1.3; // helai tempelan melentur dari dagu ke bawah, sama dengan rambut di sebelahnya
      else if (rambutP) p += uRambut * smoothstep(14.0, uPanjang.x, baris) * (baris < ${DAGU}.5 ? smoothstep(60.0, 110.0, sudut) : 1.0) * 1.3; // rambut panjang: makin ke ujung makin tertinggal
      else if (l == ${L.kepala} && !muka) p += uRambut * (baris < uBaris.y + 1.5 ? smoothstep(uBaris.x, uBaris.y - 1.0, baris) : smoothstep(118.0, 150.0, sudut) * smoothstep(24.0, 19.0, baris)); // poni dan rambut belakang, wajah tetap
      else if (l > ${L.pinggul} && l < ${L.benda} && baris < 75.5) p += uManset[l - ${L.kakiR}] * smoothstep(63.0, 74.0, baris);
      if (uPolos > 0.5 && l == ${L.kepala} && baris > 13.5 && baris < 17.5 && abs(sudut - 90.0) < 24.0) { // daun telinga menonjol hanya dari depan dan belakang; dari serong menempel di dalam kepala
        vec3 o = mat3(m) * vec3(sign(position.x), 0.0, 0.0); float jauh = 9.5 * abs(-o.x * uYaw.y + o.z * uYaw.x);
        p += o * 1.4 * (1.0 - smoothstep(1.2, 3.2, jauh)) * smoothstep(24.0, 12.0, abs(sudut - 90.0));
      }
      if (l == ${L.kepala} && !luar && baris > 9.5 && baris < 22.5 && fract(baris) == 0.0) p += vec3(uYaw.x, 0.0, uYaw.y) * uMuka[int(baris) - 10] * smoothstep(75.0, 52.0, sudut);
      if (rambutP && !helai && baris > 9.5 && baris < 23.5) { float lewat = (p.x * uYaw.x + p.z * uYaw.y) * uToleh.x - uBatas[min(int(floor(baris)) - 10, 12)]; p -= vec3(uYaw.x, 0.0, uYaw.y) * uToleh.x * max(0.0, lewat); }
      // belahan rambut di sisi jauh punya tebal: tetap membingkai jidat sampai kepala hampir menyamping
      if (rambutP && (luar || aInfo.y < 0.5) && position.x * uToleh.x > 0.0) p += vec3(uYaw.x, 0.0, uYaw.y) * uToleh.x * 0.9 * smoothstep(26.0, 34.0, uToleh.y) * smoothstep(50.0, 38.0, uToleh.y) * smoothstep(16.0, 12.0, baris) * smoothstep(4.0, 8.0, baris) * smoothstep(26.0, 42.0, sudut) * smoothstep(115.0, 85.0, sudut);
      vJauh = 0.0; vKepal = vec3(0.0);
      if (uPegang.x > 0.0 && l == ${L.lenganR} && aInfo.y == 1.0) { vKepal = mat3(m) * (sign(normal) * pow(abs(normal), vec3(0.75)) * vec3(${KEPALAN.join(", ")})); p.y -= vKepal.y * 0.2 * uPegang.x * (1.0 - uLentik); vKepal.y *= 1.0 - 0.2 * uPegang.x; }
      if (rambutP && (helai || baris > ${DAGU}.5)) { // rambut di bawah dagu saat menoleh: garis dagu dan leher tetap bersih
        float sisi = position.x * uToleh.x, tolehan = smoothstep(28.0, 44.0, uToleh.y) * smoothstep(112.0, 88.0, uToleh.y), geser = 0.0;
        if (sisi > 0.0) { // sisi jauh teduh dan tertahan di belakang leher, tidak menjorok ke depan dagu
          vec3 o = p - (m * vec4(0.0, position.y, 0.0, 1.0)).xyz; geser = min(0.0, 1.0 - (o.x * uYaw.x + o.z * uYaw.y) * uToleh.x);
          if (helai) vJauh = step(16.0, uToleh.y);
        }
        else if (helai) geser = 1.2; // sisi dekat maju menutup samping leher
        p += vec3(uYaw.x, 0.0, uYaw.y) * uToleh.x * geser * tolehan;
      }
      vBenda = aBenda; if (aBenda.y > 0.0) p += (int(aKulit.x) == ${T.kepala} ? uRambut : uKain) * aBenda.y; // helai dan tali menyusul seperti rambut dan ujung baju
      vec2 s = vec2(p.x * uYaw.x + p.z * uYaw.y, p.y); float d = -p.x * uYaw.y + p.z * uYaw.x;
      s.y -= d * uPitch;
      if (l >= ${L.kakiR} && l < ${L.benda}) s.y += (l == ${L.kakiR} ? uNaik.x : uNaik.y) * smoothstep(55.0, 63.0, aKulit.w); // telapak yang lebih jauh sedikit lebih tinggi di layar
      if (l == ${L.benda}) { int b = int(aKulit.x); l = b == ${T.kepala} ? ${L.kepala} : b >= ${T.pahaR} && b <= ${T.telapakL} ? ${L.kakiR} : ${L.badan}; } // kedalaman mengikuti bagian tempatnya menempel
      d += muka ? 4.0 : luar ? mix(4.0, 1.0, smoothstep(${DAGU}.0, 28.0, baris)) : l == ${L.kepala} ? (uPanjang.x > 0.5 && int(aInfo.x) == ${L.kepala} ? mix(4.0, 1.0, max(smoothstep(${DAGU}.0, 28.0, baris), smoothstep(60.0, 90.0, sudut))) : 4.0) : l == ${L.pinggul} ? -1.6 : l > ${L.pinggul} ? -1.0 : 0.0;
      vUv2 = aUv; vL = aInfo.x; vJenis = aInfo.y; vD = d;
      vN = vec3(n.x * uYaw.x + n.z * uYaw.y, n.y, -n.x * uYaw.y + n.z * uYaw.x);
      gl_Position = vec4(vec2(s.x + ${lebar/2}, s.y + ${H - OY}.0) / vec2(${lebar}.0, ${H}.0) * 2.0 - 1.0, -d / 80.0, 1.0);
      float tg = int(aInfo.x) == ${L.lenganR} ? uTangan.x : uTangan.y;
      if (vJenis > 0.5 && vJenis < 2.5 && tg < vJenis - 0.5) gl_Position = vec4(3.0, 3.0, 3.0, 1.0);
      if (jari && (jariSalam ? uSalam : uLentik) <= 0.0) gl_Position = vec4(3.0, 3.0, 3.0, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    precision highp float;
    uniform sampler2D uAtlas; uniform vec2 uTangan; uniform vec2 uRona; uniform float uPolos, uGeser, uSisi, uPola[50], uTeduh[${TABEL}], uTerang[${TABEL}]; uniform vec4 uSiku, uLutut, uBaris; uniform vec2 uPanjang, uToleh; uniform vec3 uSelubung, uPegang; in float vCahaya; in vec3 vKepal;
    in vec2 vUv2; in vec3 vN; in float vD; flat in float vJauh; flat in float vL, vJenis; flat in vec3 vBenda;
    layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1;
    void main(){
      vec3 n = normalize(vN); float h, sambung = 0.0;
      bool luar = vJenis > 3.5, P = uPanjang.x > 0.5 && (luar || uSelubung.x < 0.5); float dahi = luar ? uSelubung.y : uBaris.y; // P = permukaan ini rambut panjang
      if (vJenis < 0.5 || luar) {
        if ((vL == ${L.lenganR}.0 && uTangan.x > 0.5 || vL == ${L.lenganL}.0 && uTangan.y > 0.5) && vUv2.y > 49.1) discard;
        float x = vUv2.x, mJauh = 999.0; bool lihatSisi = false;
        if (luar && vUv2.y >= ${MUKA}.0 && vUv2.y < ${DAGU + 1}.0) { // selubung terbuka tepat di kulit muka: dibaca dari cat dan geseran muka itu sendiri. Telinga dan leher di belakang rahang tertutup rambut
          float g = x * ${(360 / PUTAR).toFixed(4)}, m = min(g, 360.0 - g), telinga = 37.0 + uGeser + ((g > 180.0 ? -1.0 : 1.0) * uToleh.x < 0.0 ? 8.0 * smoothstep(4.0, 24.0, uToleh.y) : 0.0);
          if (m < (vUv2.y < 19.0 ? min(telinga, 82.0) : clamp(telinga, 75.0, 82.0 - 4.0 * max(0.0, floor(vUv2.y) - 20.0) * smoothstep(35.0, 58.0, uToleh.y)))) {
            float t = m < 12.0 ? m : m > 42.0 + uGeser ? m - uGeser : 12.0 + (m - 12.0) / (1.0 + uGeser / 30.0);
            vec4 c = texelFetch(uAtlas, ivec2(int(floor((g > 180.0 ? 360.0 - t : t) / ${(360 / PUTAR).toFixed(4)})) % ${PUTAR}, 8 * 84 + int(floor(vUv2.y))), 0);
            if ((uSisi >= 0.0 && m > mix(36.0, 6.0, uSisi) ? c.b : c.r) > 0.5) discard;
          }
        }
        if (vL == ${L.kepala}.0 && uPolos < 0.5) {
          // telinga & cambang bergeser mulus; yang meregang hanya kulit pipi (baris bawah) atau seluruh rambut secara rata (baris atas)
          float uGeser = vUv2.y < ${DAGU + 1}.0 ? (luar ? uSelubung.z : uGeser) : 0.0; // rambut di bawah dagu diam di dada, tidak ikut geseran telinga
          float g = x * ${(360 / PUTAR).toFixed(4)}, sd = g > 180.0 ? -1.0 : 1.0, m = sd < 0.0 ? 360.0 - g : g; bool jauh = P && sd * uToleh.x > 0.5 && uToleh.y > 14.0 && uToleh.y < 90.0; if (jauh) { uGeser = 0.0; mJauh = m; } // selama wajah terlihat, sisi jauh rambut panjang tidak bergeser: tepinya tetap di tempat gambarnya
          if (P && !luar && !jauh && vUv2.y > 20.0 && vUv2.y < ${DAGU + 1}.0) m += min(floor(vUv2.y) - 19.0, 3.0) * 6.5 * smoothstep(20.0, 32.0, uToleh.y) * smoothstep(80.0, 62.0, uToleh.y); // dari serong rahang menyempit ke dagu, tidak turun lurus
          float t1 = mix(130.0, 42.0, clamp((floor(vUv2.y) - dahi + 2.0) / 4.0, 0.0, 1.0));
          float t = m < 12.0 ? m : m > t1 + uGeser ? m - uGeser : 12.0 + (m - 12.0) / (1.0 + uGeser / (t1 - 12.0));
          lihatSisi = uSisi >= 0.0 && !jauh && vUv2.y < ${DAGU + 1}.0 && m > (P && vUv2.y >= ${DAGU}.0 ? 6.0 : mix(vUv2.y < dahi ? 62.0 : 36.0, 6.0, uSisi)); // makin menoleh, makin banyak cat sisi: kolom demi kolom, tidak sekaligus
          x = (sd < 0.0 ? 360.0 - t : t) / ${(360 / PUTAR).toFixed(4)};
        }
        vec4 c = texelFetch(uAtlas, ivec2(int(floor(x)) % ${PUTAR}, (luar ? 7 : int(vL)) * 84 + int(clamp(floor(vUv2.y), 0.0, 83.0))), 0);
        h = floor((lihatSisi ? c.b : c.r) * 255.0 + 0.5); sambung = lihatSisi ? c.a : c.g;
        bool tepiJauh = mJauh < 75.0 && uToleh.y > ${TIRAI}.0 && vUv2.y >= dahi + 1.0 && vUv2.y < ${DAGU}.0;
        if (luar && (tepiJauh || h < 0.5 && !(uToleh.y > ${TIRAI}.0 && uToleh.y < 118.0 && vUv2.y >= dahi && vUv2.y < dahi + 1.0))) discard; // lubang muka; helai di sisi jauh hilang di balik muka
        if (luar && h < 0.5) h = ${K("h")};
        if (h < 0.5 && !tepiJauh) discard;
        if (P && vL == ${L.kepala}.0 && uToleh.y < 9.0 && vUv2.y < 21.0 && h > ${kode("s") - 0.5} && h < ${kode("R") + 0.5} && abs(abs(vUv2.x * ${(360 / PUTAR).toFixed(4)} - 180.0) - 90.0) < 45.0) h = ${K("h")}; // dari depan ujung telinga tertutup rambut
        if (h < ${kode("s") - 0.5} || h > ${kode("R") + 0.5}) { // di sisi jauh, tepi muka yang tersisa kulit, bukan sisa helai rambut di baliknya
          if (tepiJauh) h = ${K("s")}; else if (mJauh < 75.0 && uToleh.y > 32.0 && vUv2.y >= 21.0 && vUv2.y < ${DAGU + 1}.0) discard;
        }
        if (P && vL == ${L.kepala}.0 && uToleh.y > ${TIRAI}.0 && uToleh.y < 118.0 && vUv2.y >= dahi && vUv2.y < dahi + 1.0 && h > ${kode("s") - 0.5} && h < ${kode("R") + 0.5}) { h = ${K("h")}; sambung = 0.0; } // dari samping rambut belahan menaungi baris jidat teratas
        if (mJauh < 180.0 && uToleh.y > 26.0 && vUv2.y >= 21.0 && (h < ${kode("s") - 0.5} || h > ${kode("R") + 0.5})) h = uTeduh[int(uTeduh[int(h)])]; // rambut sisi jauh di bawah pipi ada di belakang muka: teduh rata, tanpa bintik terang
        if (P && vL == ${L.kepala}.0 && uToleh.y > 38.0 && h > ${kode("s") - 0.5} && h < ${kode("R") + 0.5}) sambung = ${(kode("R") / 255).toFixed(6)}; // garis muka memakai garis kulit, bukan garis rambut yang tadinya membingkainya
        if (uSelubung.x > 0.5 && !luar && vL == ${L.kepala}.0 && vUv2.y < ${MUKA}.0) sambung = 1.0; // jidat di bawah rambut: bergaris hanya terhadap latar
        // kepala polos: sisi belakang kepala teduh selama wajahnya menghadap kamera; di baris telinga mulai dari belakang daun telinga
        if (vL == ${L.kepala}.0 && uRona.x != 0.0 && h == ${K("s")} && -n.x * sign(uRona.x) > (vUv2.y < 12.0 ? 0.7 : vUv2.y < 14.0 ? 0.6 : uRona.y) + 0.5 * (1.0 - abs(uRona.x))) h = ${K("S")};
        if (uPanjang.y > 0.5 && !gl_FrontFacing && (vL == ${L.kepala}.0 || vL == ${L.badan}.0)) h = uTeduh[int(uTeduh[int(h)])]; // sisi dalam kain dan rambut
        else if (vL != ${L.kepala}.0 && vUv2.y < 75.0) {
          float baris = floor(vUv2.y), u = vUv2.x * ${(360 / PUTAR).toFixed(4)}, depan = min(u, 360.0 - u), belakang = 180.0 - depan, lipat = 0.0;
          if (vL == ${L.lenganR}.0 || vL == ${L.lenganL}.0) {
            float b = vL == ${L.lenganR}.0 ? uSiku.x : uSiku.y, a = vL == ${L.lenganR}.0 ? uSiku.z : uSiku.w, m = baris + floor(depan / 38.0);
            if (baris < uBaris.w - 2.0) { // siku: kerutan di lekuk dalam, kencang di luar; ketiak ikut berkerut saat lengan naik
              if (abs(baris - 39.5) < 1.0 + 3.2 * b && depan < 30.0 + 55.0 * b && b > 0.16) lipat = mod(m, 2.0) < 0.5 ? 1.0 : 0.0;
              if (abs(baris - 39.5) < 3.5 * b && belakang < 60.0 && b > 0.3) lipat = -1.0;
              if (a > 0.3 && baris > 30.0 && baris < 31.0 + 4.0 * a && mod(m, 2.0) < 0.5) lipat = max(lipat, 1.0);
            }
          } else if (vL >= ${L.kakiR}.0) {
            float b = vL == ${L.kakiR}.0 ? uLutut.x : uLutut.y, a = vL == ${L.kakiR}.0 ? uLutut.z : uLutut.w, m = baris + floor(belakang / 40.0);
            if (abs(baris - 63.0) < 1.0 + 3.4 * b && belakang < 35.0 + 50.0 * b && b > 0.16) lipat = mod(m, 2.0) < 0.5 ? 1.0 : 0.0;
            if (abs(baris - 61.5) < 1.0 + 3.0 * b && depan < 55.0 && b > 0.22) lipat = -1.0; // lutut mengencang
            if (a > 0.25 && depan < 80.0 && baris > 50.0 && baris < 52.0 + 4.0 * a && mod(baris + floor(depan / 45.0), 2.0) < 0.5) lipat = 1.0; // pangkal paha
          } else if (vL == ${L.badan}.0 && baris > 30.0 && baris < uBaris.z - 3.0) {
            float a = u > 180.0 ? uSiku.z : uSiku.w, m = baris - 30.0 - (90.0 - abs(depan - 90.0)) / 16.0; // tarikan dari ketiak ke arah dada
            // kerutan di samping lengan milik pose menggantung: begitu lengan pergi, kainnya rata lagi, baris demi baris
            if (abs(depan - 80.0) < 34.0 && a > 0.03 + 0.025 * mod(baris * 3.0, 5.0)) h = h == ${K("k")} || h == ${K("m")} ? ${K("n")} : h == ${K("n")} ? ${K("N")} : h;
            if (a > 0.45 && abs(depan - 78.0) < 34.0 && baris < 38.0 && mod(floor(m), 3.0) < 0.5) lipat = 1.0;
          }
          if (h > ${kode("s") - 0.5} && h < ${kode("R") + 0.5}) lipat = 0.0; // kulit tidak berlipat seperti kain
          float ubah = lipat + (vCahaya < -0.5 ? 1.0 : 0.0) - (vCahaya > 0.55 && lipat < 0.5 ? 1.0 : 0.0);
          if (ubah > 0.5) h = uTeduh[int(h)]; if (ubah > 1.5) h = uTeduh[int(h)];
          if (ubah < -0.5) h = uTerang[int(h)];
        }
      } else if (vJenis > 2.5) {
        float t = dot(n, normalize(vec3(-0.5, 0.62, 0.6))); int b = int(vUv2.x + 0.5);
        h = float(b); if (t > 0.9) h = uTerang[b]; else if (t < -0.25) h = uTeduh[int(uTeduh[b])]; else if (t < 0.28) h = uTeduh[b];
        if (vJauh > 0.5) h = uTeduh[int(h)];
        // Garis kulit memisahkan jari yang terangkat dari leher dan dada.
        bool jari = vL == ${L.lenganR}.0 || vL == ${L.lenganL}.0;
        sambung = jari ? (vUv2.y > .5 ? ${K("R")} : ${K("g")}) / 255.0 : vBenda.z;
      } else {
        float t = dot(n, normalize(vec3(-0.5 , 0.62, 0.6)));
        h = t > 0.12 ? ${K("s")} : t > -0.35 ? ${K("S")} : ${K("r")};
        if (uPegang.x > 0.5 && vL == ${L.lenganR}.0) { // kepalan yang memegang benda: polanya digambar di data dan menempel di kepalan, termasuk garis tepinya
          float x = vKepal.x * uPegang.y + vKepal.z * uPegang.z, z = vKepal.z * uPegang.y - vKepal.x * uPegang.z;
          int kol = z > 1.0 ? 2 + int(clamp(floor(x + 3.0), 0.0, 5.0)) : x > 0.0 ? (z > -1.0 ? 8 : 9) : (z > -1.0 ? 1 : 0);
          h = uPola[int(clamp(floor(2.5 - vKepal.y), 0.0, 4.0)) * 10 + kol]; sambung = h / 255.0;
        }
      }
      o0 = vec4(h / 255.0, (vL + 1.0) / 255.0, sambung, 1.0);
      o1 = vec4(n.x, n.y, vD, 1.0 + vBenda.x);
    }`,
});
export const mPilih = () => new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { a: { value: null }, b: { value: null } }, vertexShader: layarV,
  fragmentShader: /* glsl */ `
    precision highp float; uniform sampler2D a, b; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1;
    void main(){
      ivec2 p = ivec2(gl_FragCoord.xy) * ${S}; vec4 c[9]; float w[9]; float isi = 0.0;
      for (int i = 0; i < 9; i++) { c[i] = texelFetch(a, p + ivec2(i % 3, i / 3), 0); w[i] = i == 4 ? 2.5 : (i % 2 == 1 ? 1.2 : 0.8); isi += c[i].a > 0.5 ? w[i] : 0.0; }
      o0 = o1 = vec4(0.0);
      if (isi < 5.2) return;
      // bagian terbanyak dulu, lalu huruf terbanyak di bagian itu
      float best = -1.0, bg = 0.0; for (int i = 0; i < 9; i++) { if (c[i].a < 0.5) continue; float s = 0.0; for (int j = 0; j < 9; j++) if (c[j].a > 0.5 && c[j].g == c[i].g) s += w[j]; if (s > best) { best = s; bg = c[i].g; } }
      best = -1.0; int k = 4; for (int i = 0; i < 9; i++) { if (c[i].a < 0.5 || c[i].g != bg) continue; float s = 0.0; for (int j = 0; j < 9; j++) if (c[j].a > 0.5 && c[j].g == bg && c[j].r == c[i].r) s += w[j]; if (s > best) { best = s; k = i; } }
      o0 = c[k]; o1 = texelFetch(b, p + ivec2(k % 3, k / 3), 0);
    }`,
});
const mTinta = ({ tinta, ujungRambut, selubung }: Cetakan, polos: boolean, terusan: boolean, bayangLipatan?: boolean) => new THREE.ShaderMaterial({
  defines: bayangLipatan ? { BAYANG_LIPATAN: 1 } : {},
  glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
  uniforms: { a: { value: null }, b: { value: null }, cap: { value: null }, pal: { value: tinta.warna.map((w) => new THREE.Vector3(...w.map(lin))) }, tepi: { value: tinta.tepi }, uTeduh: { value: tinta.teduh }, uPolos: { value: polos ? 1 : 0 }, uTerusan: { value: polos || terusan ? 1 : 0 }, uHelai: { value: ujungRambut > DAGU ? 1 : 0 }, uMukaUtuh: { value: selubung ? 1 : 0 }, uPegang: { value: 0 } }, vertexShader: layarV,
  fragmentShader: /* glsl */ `
    precision highp float; uniform sampler2D a, b, cap; uniform vec3 pal[${TABEL * GRUP.length}]; uniform float tepi[${TABEL}], uTeduh[${TABEL}], uPolos, uTerusan, uHelai, uMukaUtuh, uPegang;
    layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1;
    float id(vec4 c){ return floor(c.r * 255.0 + 0.5); } float bg(vec4 c){ return floor(c.g * 255.0 + 0.5) - 1.0; }
    // urutan bila kedalaman sama: lengan, kepala, badan, kaki
    // kepala polos harus mulus: piksel yang hanya menempel di satu sisi adalah sisa pembulatan, bukan bentuk
    bool sisa(ivec2 p){
      vec4 q = texelFetch(a, p, 0); float hq = id(q);
      if (bg(q) != ${L.kepala}.0 || uPolos < 0.5 && (uHelai < 0.5 || hq > ${kode("s") - 0.5} && hq < ${kode("R") + 0.5})) return false; // rambut panjang juga, kecuali kulit: ujung hidung memang satu piksel
      int n = 0; for (int i = 0; i < 4; i++) n += texelFetch(a, p + ivec2(i == 0 ? -1 : i == 1 ? 1 : 0, i == 2 ? -1 : i == 3 ? 1 : 0), 0).a > 0.5 ? 1 : 0;
      if (uHelai > 0.5 && n > 1 && texelFetch(a, p + ivec2(0, 1), 0).a < 0.5) { // ubun-ubun rata: tonjolan 1 sampai 4 piksel di puncak hanya muncul karena kepala miring
        int lari = 1; for (int s = -1; s < 2; s += 2) for (int k = 1; k < 5; k++) { if (texelFetch(a, p + ivec2(s * k, 0), 0).a < 0.5) break; lari++; }
        if (lari < 5) return true;
      }
      return n < 2;
    }
    float urut(float l){ return l == ${L.benda}.0 ? 5.0 : l == ${L.lenganR}.0 || l == ${L.lenganL}.0 ? 4.0 : l == ${L.kepala}.0 ? 3.0 : l == ${L.badan}.0 ? 2.0 : 1.0; }
    void main(){
      ivec2 p = ivec2(gl_FragCoord.xy), sz = textureSize(a, 0); vec4 A = texelFetch(a, p, 0), B = texelFetch(b, p, 0);
      o0 = vec4(0.0); o1 = vec4(0.5, 0.5, 0.0, 1.0);
      if (A.a < 0.5 || sisa(p)) return;
      float h = id(A), l = bg(A); bool garis = false, kosong = false, dalam = false, kaki = l >= ${L.kakiR}.0 && l < ${L.benda}.0;
      float c = floor(texelFetch(cap, ivec2(p.x, sz.y - 1 - p.y), 0).r * 255.0 + 0.5);
      // raut hanya menimpa kulit, jadi poni tetap di depan mata
      bool telinga = c > 63.5; if (telinga) c -= 64.0;
      if (B.w > 1.5) c = 0.0; // rambut 3D menutupi raut dan telinga
      if (c > 0.0 && l == ${L.kepala}.0 && (telinga || h == ${K("s")} || h == ${K("S")} || h == ${K("r")} || h == ${K("g")})) h = c;
      if (uHelai > 0.5 && l != ${L.kepala}.0) { // celah satu piksel di antara ikal: isi dengan bayangan rambut
        int n = 0; for (int i = 0; i < 4; i++) { vec4 N = texelFetch(a, p + ivec2(i == 0 ? -1 : i == 1 ? 1 : 0, i == 2 ? -1 : i == 3 ? 1 : 0), 0); float hn = id(N); if (N.a > 0.5 && bg(N) == ${L.kepala}.0 && (hn < ${kode("s") - 0.5} || hn > ${kode("R") + 0.5})) n++; }
        if (n > 2) { o0 = vec4(pal[int(${K("k")})], 1.0); o1 = vec4(B.xy * 0.22 + 0.5, 0.0, 1.0); return; }
      }
      for (int i = 0; i < 4; i++) {
        ivec2 q = p + ivec2(i == 0 ? -1 : i == 1 ? 1 : 0, i == 2 ? -1 : i == 3 ? 1 : 0);
        vec4 N = q.x < 0 || q.y < 0 || q.x >= sz.x || q.y >= sz.y ? vec4(0.0) : texelFetch(a, q, 0);
        if (N.a < 0.5 || sisa(q)) { garis = kosong = true; continue; }
        float m = bg(N); vec4 M = texelFetch(b, q, 0);
        if (uMukaUtuh > 0.5 && m == l && l == ${L.kepala}.0 && B.w < 1.5) { if (uMukaUtuh > 1.5 && M.w > 1.5 && B.z > M.z + 1.2 && A.b < 0.99) garis = true; continue; } // muka salinan: garis tepinya sama seperti tanpa rambut panjang, dan tidak diteduhkan rambut
        if (m == l) { if (abs(M.w - B.w) > 0.5 && B.z < M.z - 0.35 && c < 0.5) dalam = true; continue; } // antargumpal: garis teduh di potongan yang lebih dalam
        bool kakiP = l >= ${L.pinggul}.0 && l < ${L.benda}.0, kakiN = m >= ${L.pinggul}.0 && m < ${L.benda}.0;
        if (kakiP && kakiN && (l == ${L.pinggul}.0 || m == ${L.pinggul}.0)) continue;
        if (uTerusan > 0.5 && min(l, m) == ${L.badan}.0 && max(l, m) >= ${L.pinggul}.0 && max(l, m) < ${L.benda}.0) continue; // satu kulit atau satu kain dari badan ke pinggul
        float dz = B.z - M.z;
        bool atas = dz > 1.0 || (dz > -1.0 && urut(l) > urut(m));
        if (atas && A.b < 0.99) garis = true;
      }
      if (garis) {
        float d = A.b < 0.99 ? floor(A.b * 255.0 + 0.5) : 0.0; // warna garis yang memang digambar di titik ini
        h = d > 0.5 ? d : tepi[int(id(A))];
        if (uPegang > 0.5 && kosong && l == ${L.lenganR}.0 && h > ${kode("s") - 0.5} && h < ${kode("R") - 0.5}) h = ${K("R")}; // kepalan berpola tetap bergaris kulit terhadap latar
        if (d < 0.5 && h == ${K("u")} && (kaki || kosong)) h = kaki ? ${K("P")} : ${K("k")};
      }
      else if (dalam) h = uTeduh[int(h)];
      #ifdef BAYANG_LIPATAN
      // B.xy adalah normal dalam ruang pandang, B.z kedalaman sebelum
      // garis tepi. Warna tetap satu dari palet asli di setiap sudut.
      else if (c < .5 && h > 0.) {
        vec2 arah = vec2(-.72,.93);
        float terang = dot(B.xy,arah);
        ivec2 atas = min(p + ivec2(0,1),sz-1), kiri = max(p - ivec2(1,0),ivec2(0));
        vec4 A1 = texelFetch(b,atas,0), A2 = texelFetch(b,kiri,0);
        bool lindung = (A1.z > B.z + 1.6 && texelFetch(a,atas,0).a > .5) ||
                       (A2.z > B.z + 2.2 && texelFetch(a,kiri,0).a > .5);
        if (lindung || terang < -.22) h = uTeduh[int(h)];
        if (terang < -.55 || (lindung && terang < .02)) h = uTeduh[int(h)];
      }
      #endif
      o0 = vec4(pal[int(h) + (l == ${L.kepala}.0 ? 0 : l < ${L.pinggul}.0 ? ${TABEL} : ${2 * TABEL})], 1.0); // tiap kelompok bagian punya tabel warnanya sendiri
      o1 = vec4(B.xy * 0.22 + 0.5, 0.0, 1.0);
      #ifdef BAYANG_LIPATAN
      // Kedalaman sebelum efek cahaya lokal. Kanal biru tetap untuk emisi arena.
      o1.a = .5 + B.z / 128.;
      #endif
    }`,
});

const rad = Math.PI / 180, mulus = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** kepala sedikit melirik kamera, sejauh selisih badan dan kepala di lembar konsep. Nol di depan dan di samping. */
const lirik = (a: number, { badan, kepala }: Karakter["sudut"]) => { const b = Math.abs(a); return -Math.sign(a) * (badan - kepala) * (b < badan ? Math.sin((b / badan) * Math.PI / 2) : 1 - mulus(badan, 88, b)); };
/** cap wajah: [baris, kolom dari tepi kiri kotaknya, huruf]. */
type Cap = [number, number, string][];
const urai = (a: Art, c0 = 0, ok = (_: number) => true): Cap => a.flatMap(([r, c, t]) => [...t].flatMap((h, i): Cap => (h !== "." && ok(c + i) ? [[r, c + i - c0, h]] : [])));
const cermin = (a: Cap, lebar: number): Cap => a.map(([b, i, t]) => [b, lebar - 1 - i, t]);
/** cap satu karakter, dipetik dari gambar konsepnya. */
function siapkanCap({ gambar, wajah: w, telinga }: Karakter) {
  const asli = kisi(gambar.kepala), petik = (q: Kotak, c0: number): Cap => { const o: Cap = []; for (let r = q[0]; r <= q[1]; r++) for (let c = q[2]; c <= q[3]; c++) if (asli[r][c] && asli[r][c] !== "R") o.push([r, c - c0, asli[r][c]]); return o; };
  const d = w.mataDekat[2], j = w.mataJauh[2], tengah = (w.mataDekat[3] + j) / 2, kuping = (a: Art) => { const isi = urai(a), lebar = Math.max(...isi.map((x) => x[1])) + 1; return { isi, balik: cermin(isi, lebar), lebar }; };
  const mata = [...petik(w.alisDekat, d), ...petik(w.mataDekat, d)], mataJ = [...petik(w.alisJauh, j), ...(w.mataSepasang ? urai(w.mataSepasang, j) : petik(w.mataJauh, j))];
  return {
    dekat: (m: keyof typeof w.rautMata): Cap => [...mata, ...urai(w.rautMata[m], d, (c) => c < tengah)], jauh: (m: keyof typeof w.rautMata): Cap => [...mataJ, ...urai(w.rautMata[m], j, (c) => c >= tengah)],
    sempit: (m: keyof typeof w.sempit) => urai(w.sempit[m]), mulut: (n: 0 | 1 | 2, samping: boolean) => (n === 2 && samping && w.mulutSamping ? urai(w.mulutSamping, w.mulut[2]) : n ? urai(w.rautMulut[n], w.mulut[2]) : petik(w.mulut, w.mulut[2])),
    sepasang: !!w.mataSepasang, jarak: j - w.mataDekat[3] - 1, // kolom kulit di antara kedua mata di gambar konsep
    lebarMata: w.mataDekat[3] - d + 1, setengahMulut: (w.mulut[3] - w.mulut[2] + 1) / 2, barisMata: w.mataDekat[0] + 1, alisMaju: Math.max(0, w.alisDekat[3] - w.mataDekat[3]), barisMulut: w.mulut[0], tinggiMata: ALAS - (w.mataDekat[0] + w.mataDekat[1]) / 2,
    telinga: telinga && { serong: kuping(telinga.serong), samping: kuping(telinga.samping) },
  };
}
const BUKA_SISI = 22; // derajat kepala saat telinga beralih dari gambar konsep ke cap

/** ayunan biasa; karakter boleh menggantinya lewat `ayun`. */
const AYUN: Record<"baju" | "rambut" | "celana", Ayunan> = { baju: [3.1, 0.3, 2.4], rambut: [4.6, 0.32, 1.7], celana: [5.2, 0.38, 1.6] };
/** benda yang tertinggal di belakang titik ikatnya lalu berayun kembali. `f` getaran per detik, `c` redaman (1 = tanpa ayunan). */
class Pegas {
  private x = new THREE.Vector3(); private v = new THREE.Vector3(); readonly beda = new THREE.Vector3(); private siap = false;
  constructor(private f: number, private c: number, private batas: number) {}
  langkah(ikat: THREE.Vector3, dt: number) {
    if (!this.siap || dt >= 0.5) { this.x.copy(ikat); this.v.set(0, 0, 0); this.siap = true; this.beda.set(0, 0, 0); return; }
    const w = Math.PI * 2 * this.f, n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (let i = 0; i < n; i++) { this.v.addScaledVector(this.beda.subVectors(ikat, this.x), w * w * h).multiplyScalar(Math.max(0, 1 - 2 * this.c * w * h)); this.x.addScaledVector(this.v, h); }
    this.beda.subVectors(this.x, ikat).clampLength(0, this.batas);
  }
}

/** satu tokoh hidup. `color` dan `aux` dipakai Actor persis seperti lembar sprite berisi satu petak. */
export class Tokoh {
  readonly meta: SheetMeta;
  private g: THREE.WebGLRenderTarget; private p: THREE.WebGLRenderTarget; private out: THREE.WebGLRenderTarget; private bay: THREE.WebGLRenderTarget;
  private cetakan: Cetakan; private sendi: Sendi; private capWajah: ReturnType<typeof siapkanCap>;
  private bentuk: THREE.ShaderMaterial; private pilih = mPilih(); private tinta: THREE.ShaderMaterial;
  private adegan = new THREE.Scene(); private penuh = new THREE.Scene(); private bidang: THREE.Mesh;
  private kam = new THREE.Camera();
  private cap: Uint8Array; private capT: THREE.DataTexture;
  private lama?: Sikap; private kini?: Sikap; private klip = ""; private pudar = 1; private umur = 0; private bobot = 0;
  private jarik?: Jarik;
  private sampur?: Sampur;
  private sikap: ReturnType<typeof siapkanSikap>;
  private pegas: Record<"kain" | "rambut" | "mansetR" | "mansetL", Pegas>;
  constructor(private r: THREE.WebGLRenderer, private karakter: Karakter) {
    this.cetakan = cetak(karakter); this.sendi = siapkan(this.cetakan.sendi); this.capWajah = siapkanCap(karakter);
    // Ruang simetris untuk jari atau kelim, tanpa menggeser titik pijak.
    const lebar = W + 2 * Math.max(karakter.sampur ? 22 : 0, karakter.ruangSamping ?? 0);
    this.cap = new Uint8Array(lebar * H);
    this.bentuk = mBentuk(this.cetakan, !!karakter.kulit, lebar); this.tinta = mTinta(this.cetakan, !!karakter.kulit, !!karakter.terusan, karakter.bayangLipatan);
    if (this.sendi.alat) {
      const sumbu = this.sendi.gelangR.clone().sub(this.sendi.sikuR).normalize();
      this.bentuk.uniforms.uPilin.value.set(sumbu.x, sumbu.y, sumbu.z, 0);
      this.bentuk.uniforms.uGelang.value[0].copy(this.sendi.gelangR);
    }
    const ay = { ...AYUN, ...karakter.ayun };
    const g = karakter.genggam; if (g) { this.bentuk.uniforms.uPegang.value.set(0, Math.cos(karakter.sudut.badan * rad), Math.sin(karakter.sudut.badan * rad)); [...g.pola.join("")].forEach((h, i) => { this.bentuk.uniforms.uPola.value[i] = this.cetakan.tinta.kode(h); }); }
    this.pegas = { kain: new Pegas(...ay.baju), rambut: new Pegas(...ay.rambut), mansetR: new Pegas(...ay.celana), mansetL: new Pegas(...ay.celana) };
    const buat = (w: number, h: number, depth: boolean) => {
      const t = new THREE.WebGLRenderTarget(w, h, { count: 2, depthBuffer: depth, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, generateMipmaps: false });
      t.textures[1].type = THREE.HalfFloatType; return t;
    };
    this.g = buat(lebar * S, H * S, true); this.p = buat(lebar, H, false);
    const akhir = () => { const t = new THREE.WebGLRenderTarget(lebar, H, { count: 2, depthBuffer: false, generateMipmaps: false }); t.textures[0].colorSpace = THREE.SRGBColorSpace; t.textures[0].magFilter = t.textures[0].minFilter = THREE.LinearFilter; t.textures[1].magFilter = t.textures[1].minFilter = THREE.NearestFilter; return t; };
    this.out = akhir(); this.bay = akhir();
    this.sikap = siapkanSikap(karakter);
    if (karakter.jarik) this.jarik = new Jarik(this.cetakan.geo);
    const m = new THREE.Mesh(this.jarik?.geo ?? this.cetakan.geo, this.bentuk);
    m.frustumCulled = false; this.adegan.add(m);
    if (karakter.sampur) {
      this.sampur = new Sampur(karakter.sampur, this.cetakan.tinta);
      const kain = new THREE.Mesh(this.sampur.geo, this.bentuk);
      kain.frustumCulled = false; this.adegan.add(kain);
    }
    this.bidang = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), this.pilih);
    this.bidang.frustumCulled = false; this.penuh.add(this.bidang);
    this.capT = new THREE.DataTexture(this.cap, lebar, H, THREE.RedFormat); this.capT.magFilter = this.capT.minFilter = THREE.NearestFilter; this.capT.unpackAlignment = 1; this.capT.needsUpdate = true;
    this.pilih.uniforms.a.value = this.g.textures[0]; this.pilih.uniforms.b.value = this.g.textures[1];
    this.tinta.uniforms.a.value = this.p.textures[0]; this.tinta.uniforms.b.value = this.p.textures[1]; this.tinta.uniforms.cap.value = this.capT;
    this.meta = { w: lebar, h: H, ox: lebar/2, oy: OY, cols: 1, dirs: 1, ppu: PPU, anims: Object.fromEntries(Object.entries({ ...KLIP, ...karakter.adegan }).map(([n, asli]) => [n, KLIP[karakter.gerak?.[n] ?? ""] ?? asli] as const).map(([n, k]) => [n, { start: 0, count: k.count, fps: k.fps, loop: k.loop }])) };
  }
  get color() { return this.out.textures[0]; }
  get aux() { return this.out.textures[1]; }
  get bayangan() { return this.bay.textures[0]; }
  /** Titik di ruang model setelah pose terakhir, untuk pusat efek di benda yang dipegang. */
  titikTulang(tulang: keyof typeof T, titik: THREE.Vector3) {
    return titik.applyMatrix4(this.bentuk.uniforms.uB.value[T[tulang]]);
  }
  /** tentukan pose; ganti klip = dilebur 0,3 detik dengan kaki melangkah. `t` 0..1 di dalam klip. */
  pose(klip: string, t: number, dt: number, kedip = false, pos?: THREE.Vector3, hadap?: number) {
    klip = this.karakter.gerak?.[klip] ?? klip;
    if (klip !== this.klip) { this.lama = this.kini; this.klip = klip; this.pudar = this.lama ? 0 : 1; }
    const diam = dt >= 0.5; // lompatan waktu (uji, tab tertidur): tanpa ayunan sisa
    this.pudar = Math.min(1, this.pudar + dt / 0.3); this.umur = diam ? 0 : this.umur + dt;
    this.bobot += ((HIDUP[klip] ?? 0) - this.bobot) * Math.min(1, dt * 5);
    const s = this.sikap(klip, t, this.umur);
    const p = hidup(s.p, this.umur, this.bobot);
    this.kini = { p: this.lama && this.pudar < 1 ? pindah(this.lama.p, p, this.pudar) : p, r: kedip && s.r.mata === "buka" ? { ...s.r, mata: "tutup" } : s.r };
    this.kain(dt, pos, hadap);
  }
  /** kain, rambut, dan ujung celana menyusul rangka; dipanggil sekali per frame. */
  private kain(dt: number, pos?: THREE.Vector3, hadap?: number) {
    const B = rangka(this.kini!.p, this.sendi), [, dahi, ujung] = this.cetakan.baris, t = (b: number, x: number, r: number, z = 0) => new THREE.Vector3(x, ALAS - r, z).applyMatrix4(B[b]), u = this.bentuk.uniforms, P = this.pegas;
    this.jarik?.langkah(this.sendi, B);
    u.uSalam.value = this.kini!.p.salam;
    u.uBentang.value = this.kini!.p.bentang;
    u.uAmbil.value = this.kini!.p.ambil;
    u.uPilin.value.w = tekukan.pilin;
    u.uLentik.value = this.kini!.p.lentik;
    const cabut = this.karakter.genggam?.cabut;
    if (cabut) u.uCabut.value.fromArray(cabut).multiplyScalar(this.kini!.p.tarik);
    const angin = this.klip === "lari" ? 490 : this.klip === "jelajah" ? 270 : this.klip === "walk" ? 145 : 0;
    this.sampur?.langkah(dt, this.sendi, B, angin, pos, hadap);
    P.kain.langkah(t(T.dada, 0, ujung - 1), dt); P.rambut.langkah(t(T.kepala, 0, dahi), dt); P.mansetR.langkah(t(T.betisR, 0, 73), dt); P.mansetL.langkah(t(T.betisL, 0, 73), dt);
    // saat badan condong, ujung jaket tetap menggantung ke bawah
    const turun = new THREE.Vector3(0, -1, 0).transformDirection(B[T.dada]);
    u.uKain.value.copy(P.kain.beda).add(new THREE.Vector3(-turun.x, 0, -turun.z).multiplyScalar(this.karakter.kulit || this.karakter.terusan ? 0 : 4)).clampLength(0, 2.6);
    // Tas dan ujung sweter memakai bobot kain yang sama. Bagian tali di bahu tetap diam.
    u.uKain.value.y += this.kini!.p.sandang;
    u.uRambut.value.copy(P.rambut.beda); u.uManset.value[0].copy(P.mansetR.beda); u.uManset.value[1].copy(P.mansetL.beda);
    const k = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a))), { siku, lengan, lutut, paha } = tekukan;
    u.uPegang.value.x = this.tinta.uniforms.uPegang.value = this.kini!.p.pegang; u.uSiku.value.set(k(siku[0], 8, 95) * (1 - 0.72 * this.kini!.p.pegang), k(siku[1], 8, 95), k(lengan[0], 15, 110), k(lengan[1], 15, 110)); u.uLutut.value.set(k(lutut[0], 8, 90), k(lutut[1], 8, 90), k(paha[0], 12, 70), k(paha[1], 12, 70));
  }
  render(yaw: number, pitch: number, cahaya?: number) {
    if (!this.kini) return;
    const r = this.r, rt = r.getRenderTarget(), auto = r.autoClear, bay = r.shadowMap.autoUpdate, c = new THREE.Color(), al = r.getClearAlpha();
    r.getClearColor(c); r.setClearColor(0, 0); r.autoClear = true; r.shadowMap.autoUpdate = false;
    this.gambar(yaw, pitch, this.out);
    if (cahaya !== undefined) this.gambar(cahaya, 0, this.bay);
    r.setRenderTarget(rt); r.setClearColor(c, al); r.autoClear = auto; r.shadowMap.autoUpdate = bay;
  }
  private gambar(a: number, pitch: number, ke: THREE.WebGLRenderTarget) {
    const { p, r } = this.kini!, { sudut, geserTelinga } = this.karakter, u = this.bentuk.uniforms, c = Math.cos(a), s = Math.sin(a);
    const hadap = Math.atan2(Math.sin(a + p.putar * rad), Math.cos(a + p.putar * rad)) / rad, B = rangka({ ...p, toleh: p.toleh + lirik(hadap, sudut) * Math.max(0, 1 - Math.abs(p.toleh) / 20) }, this.sendi);
    const matriks = u.uB.value as THREE.Matrix4[];
    B.forEach((m,i) => matriks[i].copy(m));
    tekukJari(matriks, this.cetakan.jari, p.cengkeram);
    u.uYaw.value.set(c, s); u.uPitch.value = Math.sin(pitch); u.uTangan.value.set(r.tr, r.tl);
    const dalam = (t: number, x: number) => { const v = new THREE.Vector3(x, 7, -1).applyMatrix4(B[t]); return -v.x * s + v.z * c; }, beda = dalam(T.telapakR, -6) - dalam(T.telapakL, 6);
    u.uNaik.value.set(1.1 * Math.tanh(Math.max(0, -beda) / 3), 1.1 * Math.tanh(Math.max(0, beda) / 3));
    const f = new THREE.Vector3(0, 0, 1).transformDirection(B[T.kepala]), arah = Math.atan2(f.x * c + f.z * s, -f.x * s + f.z * c), hk = Math.abs(arah) / rad;
    u.uGeser.value = hk < sudut.kepala ? 6 * (1 - hk / sudut.kepala) : geserTelinga * Math.min(1, (hk - sudut.kepala) / (90 - sudut.kepala));
    u.uSisi.value = hk > BUKA_SISI ? mulus(28, 56, hk) : -1;
    if (this.karakter.kulit) u.uRona.value.set(Math.sign(arah) * mulus(10, 22, hk) * (1 - mulus(100, 118, hk)), Math.sin(((this.karakter.sudutTelinga ?? 60) + u.uGeser.value - hk) * rad) + 0.2);
    const lp = this.cetakan.selubung; if (lp) u.uSelubung.value.z = hk < lp.sudut ? 6 * (1 - hk / lp.sudut) : lp.geser * Math.min(1, (hk - lp.sudut) / (90 - lp.sudut));
    if (this.cetakan.ujungRambut > DAGU) u.uToleh.value.set(Math.sign(arah), hk);
    if (lp) this.tinta.uniforms.uMukaUtuh.value = hk > 18 ? 2 : 1; // dari depan rahang berbatasan dengan rambut, jadi tanpa garis kulit; mulai serong tepi jauhnya bergaris
    this.hidung(B[T.kepala], c, s, arah, hk);
    this.raut(B[T.kepala], a, pitch, r, u.uGeser.value);
    const R = this.r;
    R.setRenderTarget(this.g); R.render(this.adegan, this.kam);
    this.bidang.material = this.pilih; R.setRenderTarget(this.p); R.render(this.penuh, this.kam);
    this.bidang.material = this.tinta; R.setRenderTarget(ke); R.render(this.penuh, this.kam);
  }
  /** garis muka dari samping dikunci per baris di sudut mana pun: ujung hidung tepat 1 piksel di depan mata, baris lain mengikuti `garisMuka`. */
  private hidung(kepala: THREE.Matrix4, c: number, s: number, arah: number, hd: number) {
    const u = this.bentuk.uniforms.uMuka.value as Float32Array, { hidung: baris, garisMuka = baris ? { [baris[0]]: 1, [baris[1]]: 1 } : {} } = this.karakter, batas = this.bentuk.uniforms.uBatas.value as Float32Array; u.fill(0); batas.fill(99);
    if (this.cetakan.selubung && hd < 118) { // selubung tertahan di belakang garis muka: helai di sisi jauh menyusup sedikit demi sedikit, tidak meloncat
      const v = new THREE.Vector3(), sd = Math.sign(arah), k = 1 - mulus(26, TIRAI, hd), tepi = batas.map((_, i) => Math.max(...this.cetakan.irisKepala(i + 10).map((p) => { v.set(...p).applyMatrix4(kepala); return sd * (v.x * c + v.z * s); }))), pipi = Math.max(...tepi);
      tepi.forEach((x, i) => { batas[i] = x + (pipi - x) * k + (i ? -0.6 : 1) + 6 * k; }); // selagi wajah serong rambut jatuh lurus dari pipi, tidak ikut menyempit ke dagu
    }
    const awal = this.cetakan.ujungRambut > DAGU ? 26 : MATA_JAUH; // rambut panjang membuat rahang mudah tampak kotak: dagunya sudah dirampingkan sejak serong
    if (!baris || hd < awal || hd > 118) return;
    const v = new THREE.Vector3(), sd = Math.sign(arah), ujung = (r: number) => Math.max(...this.cetakan.irisKepala(r).map((p) => { v.set(...p).applyMatrix4(kepala); return sd * (v.x * c + v.z * s); }));
    // garis muka = baris mata yang paling maju, jadi tetap benar saat kepala menunduk atau miring
    const sumbu = (r: number) => { v.set(0, ALAS - r, 0).applyMatrix4(kepala); return sd * (v.x * c + v.z * s); }, panjang = this.cetakan.ujungRambut > DAGU && !this.cetakan.selubung, jauh = panjang ? TIRAI : MATA_JAUH;
    // rambut panjang: lebar kepala di gambar termasuk rambutnya, jadi muka diukur dari lebar mukanya sendiri, di belakang permukaan rambut
    const lebar = sumbu(baris[0] - 2) + Math.hypot(LEBAR_MUKA * Math.cos(arah), (this.cetakan.irisKepala(baris[0] - 2)[0][2]) * Math.sin(arah));
    const muka = Math.round(sd * OX + Math.min(panjang ? lebar : Infinity, Math.max(...[1, 2, 3].map((n) => ujung(baris[0] - n))))) - sd * OX;
    for (const [k, maju = 0] of Object.entries(garisMuka)) {
      const r = +k, ke = muka + maju + (maju > 0 ? 0 : sumbu(r) - sumbu(baris[0] - 1)); // selain hidung, garisnya ikut miring bersama kepala
      if (panjang) batas[r - 10] = ke + 3 * (1 - mulus(32, jauh, hd)); // rambut dan mata jauh menghilang sedikit demi sedikit di balik muka, tidak meloncat
      if (hd < jauh) { if (maju < 0) u[r - 10] = sd * maju * mulus(awal, 38, hd); continue; }
      u[r - 10] = sd * Math.min(2.4, Math.max(-1.2, ke - ujung(r)));
    }
  }
  /** cap mata, alis, dan mulut di tempatnya pada wajah 3D, dibulatkan ke piksel utuh. */
  private raut(kepala: THREE.Matrix4, a: number, pitch: number, r: Sikap["r"], geser: number) {
    this.cap.fill(0);
    const C = this.capWajah, { wajah: { jarakMata: X, depanMata }, sudutTelinga = 60, kulit, hidung } = this.karakter, { kode } = this.cetakan.tinta, { tepiKepala } = this.cetakan;
    const c = Math.cos(a), s = Math.sin(a), f = new THREE.Vector3(0, 0, 1).transformDirection(kepala), h0 = Math.atan2(f.x * c + f.z * s, -f.x * s + f.z * c), balik = h0 < 0, h = Math.abs(h0), hd = h / rad;
    {
      const o = new THREE.Vector3(0, C.tinggiMata - 0.5, 0).applyMatrix4(kepala), n = new THREE.Vector3(0, C.tinggiMata, 8.5).applyMatrix4(kepala), px = o.x * c + o.z * s, P = C.sepasang, dyMuka = -Math.round(n.y - (-n.x * s + n.z * c) * Math.sin(pitch) - C.tinggiMata), dyMata = P ? Math.floor(8.5 * Math.cos(h) * Math.sin(pitch) + 0.35) - Math.round(n.y - C.tinggiMata) : dyMuka; // sepasang: menoleh saja tidak menaikkan atau menurunkan mata
      // kolom kiri kotak bila wajah menghadap kanan; hadap kiri dicerminkan terhadap sumbu kepala
      const taruh = (x0: number, isi: Cap, ok = (_: number) => true, atas = 0, dy = dyMata) => { const k = Math.round(x0 + CX) - CX; for (const [b, i, t] of isi) { if (!ok(i)) continue; const x = balik ? -(k + i) - 1 : k + i, X = Math.round(x + Math.round(px) + CX) + 20 + (this.meta.w-W)/2, Y = 24 + b + dy; if (X >= 0 && Y >= 0 && X < this.meta.w && Y < H) this.cap[Y * this.meta.w + X] = kode(t) + atas; } };
      if (C.telinga && (kulit || hd > BUKA_SISI)) for (const sd of [-1, 1]) {
        const k = sd * (sudutTelinga + geser) * rad + h, q = Math.cos(k) > 0.6 && hd > 40 ? C.telinga.samping : C.telinga.serong;
        if (Math.cos(k) > (kulit && hd > 90 ? 0.64 : 0.12)) taruh(9.3 * Math.sin(k) - q.lebar / 2, sd < 0 ? q.isi : q.balik, undefined, 64);
      }
      if (hd < 118) {
        const Z = depanMata - 4.4 * Math.min(1, Math.max(0, (hd - 28) / 60)), kiri = -X * Math.cos(h) + Z * Math.sin(h) - 2, kanan = X * Math.cos(h) + Z * Math.sin(h) - 2;
        if (P) { // satu titik geser untuk kedua mata, dibulatkan sekali; jaraknya hanya berubah satu kali, setelah menoleh cukup jauh
          const arahX = balik ? -1 : 1, k = Math.round(kiri + arahX * px + CX) - CX - arahX * Math.round(px), muka = hd < 3, isi = C.dekat(r.mata), rapi = muka && C.alisMaju ? isi.map(([b, i, t]): Cap[number] => [b, b < C.barisMata - 1 ? i - C.alisMaju : i, t]) : isi;
          taruh(k, rapi, (i) => i >= (hd < 98 ? 0 : 2));
          if (muka) taruh(k + C.lebarMata + 3, cermin(rapi, C.lebarMata));
          else if (hd < (this.cetakan.selubung ? MATA_JAUH : TIRAI)) { // muka terbuka (selubung): mata jauh mentok di tepi muka lalu hilang di sudut yang sama dengan Damar, bukan di balik rambut
            const x = k + C.lebarMata + (hd < 18 ? C.jarak : C.jarak - 1); taruh(this.cetakan.selubung ? Math.min(x, tepiKepala(C.barisMata, h) - 2) : x, C.jauh(r.mata));
          }
        } else {
        const dekat = C.dekat(r.mata).filter((q) => !(kulit && hd > 60 && q[2] === "x")), mulai = hd < (kulit ? 98 : 60) ? 0 : hd < 98 ? 1 : 2, tepiMata = tepiKepala(C.barisMata, h) - 1;
        const depan = hd < 6 && C.alisMaju ? dekat.map(([b, i, t]): Cap[number] => [b, b < C.barisMata - 1 ? i - C.alisMaju : i, t]) : dekat; // alis yang menjorok ke tengah dirapikan supaya tidak bertemu
        taruh(kiri, depan, (i) => i >= mulai);
        if (hd < 6) taruh(kanan, cermin(depan, C.lebarMata)); // dari depan kedua mata sama lebar
        else if (hd < 34) taruh(kanan, C.jauh(r.mata), (i) => i <= (hd < 20 ? 9 : 2));
        else if (hd < (this.cetakan.ujungRambut > DAGU && !this.cetakan.selubung ? TIRAI - 2 : MATA_JAUH)) taruh(Math.min(kanan + 1, tepiMata - 1), C.sempit(r.mata), (i) => i < 1); // mata jauh tinggal ujungnya, tertutup pangkal hidung
        }
        const tengah = kulit || hd < 12 ? 10 * Math.sin(h) : hd < 35 ? 2.08 + ((hd - 12) / 23) * 2.5 : 4.58 + ((hd - 35) / 55) * 2.2;
        // muka salinan (selubung): mulut tertutup persis di tempat mulut Damar. Yang terbuka ikut mata; kalau kamera tinggi atau kepala menunduk memendekkan jarak mata ke dagu, tinggal satu baris supaya tidak menyatu dengan garis dagu
        const layar = (p: THREE.Vector3) => p.y - (-p.x * s + p.z * c) * Math.sin(pitch), salin = !!this.cetakan.selubung, tekan = salin && r.mulut > 0 && C.tinggiMata - (ALAS - DAGU) - layar(n) + layar(new THREE.Vector3(0, ALAS - DAGU, 5).applyMatrix4(kepala)) > 0.3;
        const penuh = C.mulut(r.mulut, hd >= TIRAI), atasMulut = Math.min(...penuh.map((q) => q[0]));
        const mulut = tekan ? penuh.filter((q) => q[0] === atasMulut).map(([, i, t]): Cap[number] => [20, i, t]) : penuh, turun = hidung && hd >= MATA_JAUH ? Math.max(0, hidung[1] + 1 - Math.min(...mulut.map((q) => q[0]))) : 0; // dari samping mulut selalu di bawah hidung
        if (hd < 100) taruh(Math.min(tengah, tepiKepala(C.barisMulut, h) - 2 - turun) - C.setengahMulut, mulut.map(([b, i, t]) => [b + turun, i, t]), undefined, 0, salin && !r.mulut ? dyMuka : dyMata);
      }
    }
    this.capT.needsUpdate = true;
  }
  /** hanya untuk uji: isi piksel hasil render (baris atas dulu). */
  baca() { const { w: W } = this.meta, d = new Uint8Array(W * H * 4); this.r.readRenderTargetPixels(this.out, 0, 0, W, H, d); const o = new Uint8Array(d.length); for (let y = 0; y < H; y++) o.set(d.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); return o; }
  buang() { this.jarik?.geo.dispose(); this.sampur?.geo.dispose(); for (const t of [this.g, this.p, this.out, this.bay]) t.dispose(); this.capT.dispose(); this.bentuk.dispose(); this.pilih.dispose(); this.tinta.dispose(); }
}

/** KARTU SUCI: lempeng batu candi. Mukanya gapura berkepala Kala dengan pintu perunggu bersegel tiga; pintu itulah portalnya. Punggungnya teratai.
 *  Pahatannya relief sungguhan: dipahat lebih dulu oleh tools/kartu/pahat.ts (`npm run kartu`), permukaannya menonjol di geometri, dan cahayanya dihitung di sini.
 *  Kartunya (dan hanya kartunya) digambar dengan shader piksel 3D: cahayanya bertingkat di sini, garis tepi dan kisinya di pikselKartu.ts.
 *  Badannya lentur: geraknya lewat pegas, dan pukulan melengkungkannya tipis saja.
 *  Di ketiga segelnya mantra menyala: tiap aksara terbakar masuk, berkobar, lalu habis dimakan api dan berganti (`mantra`, `kunci`).
 *  Setelah menangkap, `isi()` menaruh monsternya di ambang pintu: mula-mula masih hidup berwarna, lalu membatu dari kaki ke kepala (`uBatu`). */
import * as THREE from "three";
import { GLSL_BENTUK, H, JARAK, SEGEL, SUDUT, W, Z0, Z1 } from "./bentukKartu";
import { DERAU2, PW } from "./derau";
import { lukisMantra, N_MANTRA } from "./lukisanKartu";
import { JENIS, LAPIS_PIKSEL, LayarPiksel } from "./pikselKartu";
import { finish } from "./textures";

/* ---------- pahatan ---------- */
/** besar aksara di segel besar dan segel kecil. */
const BESAR = 21, KECIL = 6.6;
/** kelenturan biasa: cukup untuk terasa hidup, tidak sampai batunya tampak seperti karet. */
export const LENTUK = 0.55;
interface Muka { arah: THREE.Texture; bahan: THREE.Texture; warna?: THREE.Texture }
const muka = new Map<string, Muka>();
/** satu muka kartu. Mipmap dan anisotropinya menjaga ukirannya tetap mulus dari jauh dan dari samping. */
function ambil(nama: string, berwarna = false): Muka {
  const ada = muka.get(nama); if (ada) return ada; const buat = (akhiran: string, srgb = false) => { const t = new THREE.TextureLoader().load(`/kartu/${nama}${akhiran}.png`); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; return t; };
  const m = { arah: buat(""), bahan: buat(".bahan"), warna: berwarna ? buat(".warna", true) : undefined }; muka.set(nama, m); return m;
}
/** ketiga gambarnya sudah ada di tangan. */
const sampai = (m: Muka) => [m.arah, m.bahan, m.warna].every((t) => !t || (t.image as HTMLImageElement | undefined)?.naturalWidth);
/** relief monster dimuat sebelum diperlukan, lalu dikirim ke kartu grafis supaya kemunculannya tidak tersendat. */
export function siapkanRelief(id: string, renderer: THREE.WebGLRenderer) {
  const m = ambil(id, true); for (const t of [m.arah, m.bahan, m.warna!]) { let n = 0; const kirim = () => { const g = t.image as HTMLImageElement | undefined; if (g?.complete && g.naturalWidth) renderer.initTexture(t); else if (n++ < 200) setTimeout(kirim, 50); }; kirim(); }
}
let mantraPeta: THREE.Texture | undefined, hitam: THREE.Texture | undefined;
function gambarMantra() { if (mantraPeta) return mantraPeta; const m = lukisMantra(); mantraPeta = finish(m.w, m.h, m.data, false, false); mantraPeta.magFilter = THREE.LinearFilter; return mantraPeta; }

/** ujung portal tampak bergeser sejauh ini (satuan kartu) menurut arah pandang, jadi terasa jauh di dalam. */
const DALAM = 6.24;

/* ---------- shader ---------- */
/** tekukan: permukaannya digulung searah `uLentur` (panjangnya = kelengkungan, radian per tinggi kartu). Jaraknya di permukaan tetap,
 *  jadi selentur apa pun kartunya tidak pernah meregang atau melintir. Satu ujung menggulung lebih banyak dari ujung lainnya, dan `uKibas` = getar tipis di tepinya. */
const GLSL_LENTUR = `uniform vec2 uLentur; uniform float uKibas, uT;
  vec3 tekuk(vec2 p){ float K = length(uLentur), z0 = uKibas * sin(p.y * 7.0 + p.x * 2.5 - uT * 13.0) * (0.4 + abs(p.y)); if (K < 0.002) return vec3(p, z0);
    vec2 n = uLentur / K, t = vec2(-n.y, n.x); float s = dot(p, n), c = clamp(s, -0.62, 0.62), h = c / 6.0, a = 0.0, b = 0.0, th; for (int i = 0; i < 6; i++) { float q = (float(i) + 0.5) * h; th = K * q * (1.0 + 0.7 * q); a += cos(th) * h; b += sin(th) * h; }
    th = K * c * (1.0 + 0.7 * c); a += (s - c) * cos(th); b += (s - c) * sin(th); return vec3(n * a + t * dot(p, t), b - K * 0.07 + z0); }`;
/** `uTonjol` = seberapa jauh ukirannya benar-benar menonjol dari lempengnya. */
const VERT = `${GLSL_LENTUR} uniform float uSisi, uTinggi, uLapis, uTonjol; varying vec2 u; varying vec3 vN, vP, vT, vB;
  #ifdef DINDING
  attribute vec2 aLuar; attribute float aL;
  #else
  uniform sampler2D bahan, bahan2; uniform float uAda, uBuka;
  #endif
  #ifdef PECAH
  attribute vec2 aPusat; attribute vec4 aAcak; attribute float aTepi; attribute vec3 aDinding; uniform float uRetak, uPecah; uniform vec3 uLedak; varying float vE, vA, vD;
  vec3 putar(vec3 p, vec3 k, float a){ float c = cos(a); return p * c + cross(k, p) * sin(a) + k * dot(k, p) * (1.0 - c); }
  #endif
  void main(){ u = uv; vec2 q = vec2(position.x * uSisi, position.y) / uTinggi; float e = 0.01; vec3 r = tekuk(q), X = normalize(tekuk(q + vec2(e, 0.0)) - r), Y = normalize(tekuk(q + vec2(0.0, e)) - r), N = normalize(cross(X, Y)), sisi = vec3(uSisi, 1.0, uSisi); float lapis = uLapis;
    #ifdef DINDING
      lapis *= aL;
    #else
      vec3 b = uAda > 0.5 ? textureLod(bahan2, uv, 3.4).rgb : textureLod(bahan, uv, 3.4).rgb; lapis += mix(b.r * ${(Z1 - Z0).toFixed(1)} + ${Z0.toFixed(1)}, -2.0, b.g * uBuka * (1.0 - uAda)) / ${H}.0 * uTinggi * uTonjol * smoothstep(0.0, 0.035, min(min(uv.x, 1.0 - uv.x) * ${(W / H).toFixed(4)}, min(uv.y, 1.0 - uv.y)));
    #endif
    #ifdef PECAH
      vD = min(aDinding.z, 1.0); if (aDinding.z > 1.5) lapis = -uLapis;
    #endif
    vec3 p = r * sisi * uTinggi + N * vec3(1.0, uSisi, 1.0) * lapis;
    vec3 n = N * vec3(1.0, uSisi, 1.0), tx = X * vec3(1.0, uSisi, 1.0), ty = Y * sisi;
    #ifdef DINDING
      n = normalize(X * aLuar.x + Y * aLuar.y);
    #endif
    #ifdef PECAH
      // tiap keping benda sendiri: terlontar dari titik ledak, jatuh, memantul dua kali di tanah, lalu rebah dan diam. Dihitung di ruang dunia supaya jatuhnya selalu ke bawah
      mat3 M = mat3(modelMatrix); float t = uPecah, S = length(M[1]) * uTinggi; vE = aTepi; vA = aAcak.w; const float G = 11.0, HT = 0.2;
      vec3 W = (modelMatrix * vec4(p, 1.0)).xyz, O = (modelMatrix * vec4(tekuk(vec2(aPusat.x * uSisi, aPusat.y) / uTinggi) * sisi * uTinggi, 1.0)).xyz, nD = normalize(M * N * vec3(1.0, uSisi, 1.0)) * uSisi, r3 = O - uLedak; float jauh = length(r3) / S; r3 /= max(length(r3), 1e-3);
      vec3 v = (r3 * (1.8 + 3.6 * aAcak.x) * (1.5 - min(jauh, 1.0)) + nD * (1.4 + 5.0 * aAcak.y * aAcak.y)) * (0.45 + 0.14 * S); v.y = clamp(v.y * 0.55 + 1.2 + 2.4 * aAcak.z, -1.0, 6.0);
      float t1 = (v.y + sqrt(v.y * v.y + 2.0 * G * max(O.y - HT, 0.0))) / G, vb = min((G * t1 - v.y) * (0.2 + 0.16 * aAcak.x), 2.8), t2 = t1 + 2.0 * vb / G, vc = vb * 0.32, t3 = t2 + 2.0 * vc / G, s1 = max(t - t1, 0.0), rebah = smoothstep(0.0, 1.0, s1 / (t2 - t1 + 0.16)), ta = min(t, t1), geserT = (1.0 - exp(-1.1 * ta)) / 1.1 + exp(-1.1 * t1) * 0.5 * (1.0 - exp(-4.0 * s1)) / 4.0;
      float s2 = t - t2, tinggi = t < t1 ? v.y * t - 0.5 * G * t * t : max(HT - O.y, -99.0) * step(HT, O.y) + (t < t2 ? vb * s1 - 0.5 * G * s1 * s1 : t < t3 ? vc * s2 - 0.5 * G * s2 * s2 : 0.0) - (HT - 0.05 - 0.04 * aAcak.y) * rebah;
      vec3 geser = vec3(v.x * geserT, tinggi, v.z * geserT) * step(1e-5, t); geser += nD * S * 0.03 * uRetak * uRetak * (0.3 + aAcak.y) * exp(-jauh * jauh * 5.0) * (1.0 - rebah);
      vec3 k = normalize(aAcak.xyz - 0.5 + vec3(0.013)); float W0 = (2.5 + 6.5 * aAcak.w) * step(1e-5, t), a = W0 * ta + W0 * 0.35 * (1.0 - exp(-4.0 * s1)) / 4.0 + 0.05 * uRetak * uRetak * (aAcak.z - 0.5), aE = W0 * (t1 + 0.0875);
      // rebahnya: arah mukanya diputar sampai datar di tanah, sedikit miring supaya tidak seperti ubin
      vec3 nk = putar(nD, k, a), datar = normalize(vec3(aAcak.x - 0.5, 1.6, aAcak.z - 0.5)) * (putar(nD, k, aE).y < 0.0 ? -1.0 : 1.0), sb = cross(nk, datar); float ls = length(sb), b2 = atan(ls, dot(nk, datar)) * rebah; sb = ls > 1e-4 ? sb / ls : vec3(1.0, 0.0, 0.0);
      #define PUTAR(x) putar(putar(x, k, a), sb, b2)
      if (aDinding.z > 0.5) n = normalize(X * aDinding.x + Y * aDinding.y);
      W = O + geser + PUTAR(W - O); mat3 VM = mat3(viewMatrix); vN = normalize(VM * PUTAR(normalize(M * n))); vT = normalize(VM * PUTAR(normalize(M * tx))); vB = normalize(VM * PUTAR(normalize(M * ty)));
      #ifdef BAYANG
        vE = max(W.y, 0.0); W = vec3(W.x + W.y * 0.3, 0.04, W.z - W.y * 0.15);
      #endif
      vec4 m = viewMatrix * vec4(W, 1.0);
    #else
      vN = normalize(normalMatrix * n); vT = normalize(normalMatrix * tx); vB = normalize(normalMatrix * ty); vec4 m = modelViewMatrix * vec4(p, 1.0);
    #endif
    vP = m.xyz; gl_Position = projectionMatrix * m; }`;
/** derau tiga dimensi, batu andesit, dan cahayanya. Dipakai muka kartu dan dinding sisinya. */
const GLSL_BATU = `${PW} float h(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
  float v3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); vec2 a = i.xy + i.z * vec2(37.0, 17.0), b = a + vec2(37.0, 17.0); return mix(mix(mix(h(a), h(a + vec2(1.0, 0.0)), f.x), mix(h(a + vec2(0.0, 1.0)), h(a + vec2(1.0, 1.0)), f.x), f.y), mix(mix(h(b), h(b + vec2(1.0, 0.0)), f.x), mix(h(b + vec2(0.0, 1.0)), h(b + vec2(1.0, 1.0)), f.x), f.y), f.z); }
  // batu kelabu kehijauan dua rona, lumut kuning tumbuh di cekungan yang menghadap ke atas. Bidangnya sengaja rata: rinciannya datang dari cahaya dan garis tepi, bukan dari bintik
  vec3 batu(vec2 p, vec3 nt, float ao, float rusuk){ float a = v3(vec3(p * 0.09, 2.0)), b = v3(vec3(p * 0.3, 6.0)); vec3 w = mix(vec3(0.158, 0.186, 0.172), vec3(0.196, 0.222, 0.196), smoothstep(0.46, 0.54, a * 0.7 + b * 0.3)); w = mix(w, vec3(0.190, 0.215, 0.080), smoothstep(0.66, 0.70, b * 0.5 + a * 0.35 + (1.0 - ao) * 0.42 + nt.y * 0.24) * 0.75); return w * (1.0 + clamp((rusuk - 0.5) * 1.2, -0.4, 0.3)); }
  vec3 perunggu(vec2 p, float ao, float rusuk){ float a = v3(vec3(p * 0.13, 4.0)), b = v3(vec3(p * 0.45, 1.0)); vec3 w = mix(vec3(0.205, 0.068, 0.022), vec3(0.275, 0.100, 0.030), smoothstep(0.45, 0.55, a * 0.65 + b * 0.35)); w = mix(w, vec3(0.055, 0.17, 0.130), smoothstep(0.66, 0.72, (1.0 - ao) * 0.95 + b * 0.42 + a * 0.14) * 0.8); return w * (1.0 + clamp((rusuk - 0.5) * 1.4, -0.4, 0.45)); }
  // cahaya toon: lima tingkat dari satu lampu di kiri atas. Peralihannya sempit tetapi tidak nol, jadi bidang datar yang sedang berputar tidak berkedip saat berpindah tingkat
  float undak(float s, float t){ return smoothstep(t - 0.03, t + 0.03, s); }
  vec3 sinari(vec3 alb, vec3 n, vec3 V, float ao, float teduh, float logam){ const vec3 L = vec3(-0.435, 0.704, 0.562); float s = (0.13 + 0.15 * (n.y * 0.5 + 0.5)) * ao + max(dot(n, L), 0.0) * teduh * (0.25 + 0.75 * ao) * 0.86;
    vec3 c = vec3(0.10, 0.125, 0.19); c = mix(c, vec3(0.30, 0.345, 0.42), undak(s, 0.13)); c = mix(c, vec3(0.63, 0.645, 0.63), undak(s, 0.31)); c = mix(c, vec3(1.08, 1.0, 0.83), undak(s, 0.55)); c = mix(c, vec3(1.72, 1.52, 1.14), undak(s, 0.80));
    float k = pw(max(dot(n, normalize(L + V)), 0.0), mix(18.0, 30.0, logam)) * teduh * ao; return alb * (c + mix(vec3(0.5, 0.46, 0.36), vec3(3.4, 3.0, 2.4), logam) * undak(k, 0.55)); }
  // cahaya yang menyala sendiri ikut bertingkat
  vec3 tingkat(vec3 c, float n){ float l = max(c.r, max(c.g, c.b)), q = floor(sqrt(max(l, 0.0)) * n + 0.5) / n; return c * (q * q / max(l, 1e-4)); }`;
/** data untuk garis tepi: arah permukaan di layar, tinggi pahatan, jenis permukaan. */
const DATA = "layout(location = 1) out highp vec4 gData;";
const REBAH = "4.2";
const FRAG = `${DATA} uniform sampler2D arah, bahan, arah2, bahan2, warna2, mantra; uniform float uPijar, uHilang, uT, uAda, uBatu, uKilat, uBuka, uTelan, uRedup, uMantra, uNyala; uniform vec4 uAks[3]; uniform vec3 uWarna, uInti, uPanas; uniform float uSisi; varying vec2 u; varying vec3 vN, vP, vT, vB; ${GLSL_BATU} ${GLSL_BENTUK}
  const vec2 SEGEL = vec2(0.0, ${SEGEL.toFixed(1)}); const float JARAK = ${JARAK.toFixed(1)};
  vec2 kuv(vec2 p){ return p / vec2(${W}.0, ${H}.0) + 0.5; }
  vec3 urai(vec2 rg){ vec2 a = rg * 2.0 - 1.0; return vec3(a, sqrt(max(0.0, 1.0 - dot(a, a)))); }

  /* mantra */
  float aks(vec2 q, float i, float kabur){ vec2 a = abs(q); if (max(a.x, a.y) > 0.49) return 0.0; return texture2D(mantra, vec2((i + q.x + 0.5) / ${N_MANTRA}.0, q.y + 0.5), kabur).r; }
  vec3 bara(float t){ vec3 c = mix(vec3(0.0), vec3(0.42, 0.035, 0.006), smoothstep(0.0, 0.22, t)); c = mix(c, vec3(1.5, 0.36, 0.045), smoothstep(0.18, 0.48, t)); c = mix(c, vec3(2.5, 1.35, 0.32), smoothstep(0.42, 0.75, t)); return mix(c, vec3(3.0, 2.5, 1.55), smoothstep(0.72, 1.05, t)); }
  // satu aksara yang dibakar. a = (nomor, terbakar masuk 0..1, habis dimakan api 0..1, sentakan saat terkunci)
  vec3 bakar(vec2 q, vec4 a){ if (max(abs(q.x), abs(q.y)) > 0.78) return vec3(0.0); float t = uT, n = v3(vec3(q * vec2(5.0, 3.6) + vec2(0.0, -t * 1.5), t * 0.7)) * 0.62 + v3(vec3(q * vec2(12.0, 8.0) + vec2(3.0, -t * 3.0), t * 1.2)) * 0.38, getar = 0.022 + 0.09 * a.z;
    vec2 w = q + (vec2(v3(vec3(q * 6.0 + 4.0, t * 1.9)), v3(vec3(q * 6.0 + 17.0, t * 1.6))) - 0.5) * getar; float f = aks(w, a.x, 0.0), badan = smoothstep(0.4, 0.62, f), kabur = aks(w, a.x, 3.2), garis = q.y + 0.5 + (n - 0.5) * 0.85;
    float masuk = a.y * 1.75 - 0.3 - garis, sisa = garis - (a.z * 1.75 - 0.35), ada = smoothstep(0.0, 0.07, masuk) * smoothstep(0.0, 0.05, sisa), muka = (exp(-abs(masuk) * 11.0) * step(a.y, 0.999) + exp(-abs(sisa) * 10.0) * step(0.001, a.z));
    // lidah api: bentuk aksaranya sendiri yang terseret ke atas oleh angin panas
    float api = 0.0; for (int i = 1; i < 6; i++) { float k = float(i) / 5.0; vec2 o = vec2((v3(vec3(q.x * 5.0, q.y * 3.0 - t * 3.4, float(i) * 3.1)) - 0.5) * 0.24 * k, -0.27 * k); api += aks(q + o, a.x, 1.2 + k * 2.0) * (1.0 - k * 0.72); } api *= 0.42 * smoothstep(0.24, 0.72, n + 0.12) * smoothstep(-0.2, 0.25, masuk) * smoothstep(-0.45, 0.02, sisa);
    float panas = badan * ada * (0.62 + 0.36 * n) + badan * muka * 0.75 + api * (0.62 + 0.5 * a.z) + a.w * (badan * 0.7 + kabur * 0.5); vec3 c = bara(panas); c += mix(vec3(1.0, 0.3, 0.05), uInti * 1.2, 0.35) * kabur * (ada * 0.28 + a.w * 0.9);
    return c; }

  /* portal: pusaran kabut yang menjauh, dengan gapura demi gapura yang ikut tersedot ke satu cahaya di ujungnya. \`uTelan\` = gelombang yang runtuh ke tengah, \`uRedup\` = cahayanya padam pelan */
  vec3 portal(vec2 p, vec2 lv){ vec2 q0 = (p - SEGEL) / 26.0, q = q0 - lv * ${(DALAM / 26).toFixed(3)}; float r = length(q * vec2(1.12, 0.92)), l = log(r + 0.035), a = atan(q.y, q.x), jauh = exp(-r * 2.7);
    float p1 = a + l * 1.55 + uT * 0.42, p2 = a + l * 2.3 + uT * 0.62; vec2 d1 = vec2(cos(p1), sin(p1)), d2 = vec2(cos(p2), sin(p2));
    float n = v3(vec3(d1 * 1.7 + 9.0, l * 1.7 + uT * 0.75)), m = v3(vec3(d1 * 4.2 + 20.0, l * 3.6 + uT * 1.35 + n * 1.6)), o = v3(vec3(d2 * 10.0 + 40.0, l * 6.5 + uT * 2.3)), kabut = smoothstep(0.3, 0.82, n * 0.55 + m * 0.33 + o * 0.12), lengan = pw(0.5 + 0.5 * sin(p2 * 3.0 + n * 3.2), 3.0), serat = pw(v3(vec3(d2 * 26.0 + 60.0, l * 3.0 + uT * 2.6)), 7.0);
    vec3 c = uInti * (0.02 + kabut * (0.16 + 0.7 * jauh)) + mix(uInti, uPanas, 0.4) * kabut * lengan * (0.26 + 1.15 * jauh) + mix(uInti, uPanas, 0.75) * serat * smoothstep(0.03, 0.4, r) * (0.6 + 1.4 * jauh);
    for (int i = 0; i < 5; i++) { float k = (float(i) + fract(uT * 0.33)) / 5.0, s = exp(-k * 3.1), g = k * 0.35 + 0.05 * sin(uT * 0.4), cs = cos(g), sn = sin(g); vec2 e = mat2(cs, -sn, sn, cs) * (p - SEGEL - lv * ${DALAM.toFixed(2)} * (1.0 - s)) / s + SEGEL; float d = abs(ambang(e)) * s; c += mix(uInti, uPanas, 0.35 + 0.4 * k) * (smoothstep(0.5, 0.0, d) * 0.26 + exp(-d * 0.7) * 0.13) * smoothstep(0.0, 0.22, k) * smoothstep(1.0, 0.62, k); }
    float inti = exp(-r * r * 46.0) * 1.5 + exp(-r * 7.5) * 0.55; c += mix(uInti, uPanas, 0.7) * inti * (0.85 + 0.15 * sin(uT * 2.1));
    float w = exp(-abs(l - mix(0.5, -3.3, uTelan)) * 4.2) * step(0.001, uTelan) * (1.0 - uTelan * 0.35); c += mix(uInti, uPanas, 0.6) * w * (0.35 + 0.9 * kabut);
    return c * (1.0 - uRedup * 0.94); }

  vec4 lukis(){
    vec2 p = (u - 0.5) * vec2(${W}.0, ${H}.0); if (tepiKartu(p) < 0.0) discard; if (uHilang > 0.001) { float s = v3(vec3(p * 0.4, 3.0)) * 0.7 + v3(vec3(p * 1.7, 8.0)) * 0.3; if (s < uHilang * 1.1) discard; }
    vec3 N = normalize(vN), V = normalize(-vP), T = normalize(vT), B = normalize(vB); if (dot(N, V) < 0.0) N = -N; vec2 lv = vec2(dot(V, T), dot(V, B)) / max(0.3, dot(V, N)); bool ada = uAda > 0.5;
    vec4 A = ada ? texture2D(arah2, u) : texture2D(arah, u); vec3 b = ada ? texture2D(bahan2, u, -0.7).rgb : texture2D(bahan, u, -0.7).rgb, nt = urai(A.rg), alb, w; float tinggi = b.r * ${(Z1 - Z0).toFixed(1)}, jenis = ${JENIS.batu}.0, ao = pw(A.b, 1.35), pintu = ada ? 0.0 : b.g, dalam = pintu * smoothstep(0.0, 0.03, uBuka);
    // daun pintu yang terbuka: sinar mata dipotongkan dengan bidang daun yang berputar di engselnya
    vec2 pp = p; float bukaan = 0.0, sudut = uBuka * 1.42, sisi = 0.0, cahayaDalam = 0.0; vec3 lubang = vec3(0.0);
    if (dalam > 0.001) {
      float cs = cos(sudut), sn = sin(sudut), dekat = 1e3; bukaan = 1.0;
      for (int i = 0; i < 2; i++) { float s0 = i == 0 ? 1.0 : -1.0, k = cs - s0 * lv.x * sn, s = (20.0 - s0 * p.x) / k; if (k > 0.004 && s >= 0.0 && s <= 19.86) { float d = s * sn; vec2 e = vec2(s0 * (20.0 - s), p.y - lv.y * d); if (d < dekat && ambang(e) < -0.02) { dekat = d; pp = e; sisi = s0; bukaan = 0.0; } } }
      // tebal dindingnya: sinar yang keluar dari bentuk ambang sebelum sedalam 3,4 satuan mengenai kusen batu
      const float TEBAL = 3.4; float a1 = ambang(p - lv * TEBAL), a0 = ambang(p); if (a1 > 0.0 && TEBAL * -a0 / max(a1 - a0, 1e-3) < dekat) { float d = TEBAL * clamp(-a0 / max(a1 - a0, 1e-3), 0.0, 1.0); vec2 e = p - lv * d; vec2 g = vec2(ambang(e + vec2(0.2, 0.0)) - a1 * 0.0 - ambang(e - vec2(0.2, 0.0)), ambang(e + vec2(0.0, 0.2)) - ambang(e - vec2(0.0, 0.2))); vec3 nk = normalize(vec3(-g, 0.12)); lubang = sinari(batu(e.yx + d * 1.3, nk, 0.7, 0.5), normalize(T * nk.x + B * nk.y + N * nk.z), V, 0.75, 0.5, 0.0) * (1.0 - 0.6 * d / TEBAL) + mix(uInti, uPanas, 0.3) * 0.34 * (0.3 + d / TEBAL) * (1.0 - uRedup); bukaan = 1.0; tinggi = -d; }
      else if (bukaan > 0.5) { lubang = tingkat(portal(p, lv) * (0.42 + 0.58 * smoothstep(0.0, 7.0, -ambang(p - lv * TEBAL))), 7.0); tinggi = -TEBAL - 1.0; jenis = ${JENIS.cahaya}.0; }
      if (bukaan < 0.5) { vec2 q = kuv(pp); vec4 A3 = texture2D(arah, q); b = texture2D(bahan, q).rgb; nt = urai(A3.rg); ao = pw(A3.b, 1.35); float s = sisi * sudut; nt = vec3(nt.x * cos(s) - nt.z * sin(s), nt.y, nt.x * sin(s) + nt.z * cos(s)); cahayaDalam = smoothstep(20.0, 0.0, abs(pp.x)) * sin(sudut); tinggi = b.r * ${(Z1 - Z0).toFixed(1)} - dekat; }
    }
    vec3 n = normalize(T * nt.x + B * nt.y + N * nt.z); const vec3 L = vec3(-0.435, 0.704, 0.562); vec3 Lt = vec3(dot(L, T), dot(L, B), dot(L, N)); float teduh = 1.0;
    // bayangan jatuh antar ukiran: berjalan ke arah lampu, dan yang lebih tinggi dari garis cahayanya meneduhi
    if (sudut < 0.02 || pintu < 0.5) { float h0 = b.r * ${(Z1 - Z0).toFixed(1)}; vec2 g = Lt.xy / max(Lt.z, 0.35); const float goyah = 0.5; for (int i = 0; i < 9; i++) { float d = (float(i) + 0.35 + goyah) * 0.42; vec2 q = kuv(p + g * d); float hh = (ada ? textureLod(bahan2, q, 2.2).r : textureLod(bahan, q, 2.2).r) * ${(Z1 - Z0).toFixed(1)}; teduh = min(teduh, 1.0 - clamp((hh - h0 - d - 0.1) * 0.55, 0.0, 0.85)); } }
    vec3 aB = batu(p, nt, ao, b.b); float logam = pintu; if (logam > 0.001) aB = mix(aB, perunggu(pp, ao, b.b), logam);
    // piringan segel hangus tempat mantranya terbakar
    if (!ada && logam > 0.5 && uSisi > 0.0) { float s1 = length(pp - SEGEL), s2 = min(length(pp - SEGEL - vec2(0.0, JARAK)), length(pp - SEGEL + vec2(0.0, JARAK))); aB *= 1.0 - 0.86 * max(smoothstep(11.1, 9.6, s1), smoothstep(3.9, 3.0, s2)); logam *= 1.0 - 0.8 * max(smoothstep(11.1, 9.6, s1), smoothstep(3.9, 3.0, s2)); }
    if (ada) {
      vec3 M = texture2D(warna2, u).rgb; float ini = smoothstep(0.0012, 0.004, max(M.r, max(M.g, M.b))), dn = v3(vec3(p * 0.35, 5.0)) * 0.6 + v3(vec3(p * 1.4, 2.0)) * 0.4, muka = uBatu * 1.55 - 0.22 - (p.y + 27.0) / 50.0 - (dn - 0.5) * 0.3, keras = smoothstep(0.0, 0.035, muka);
      // relung di belakangnya masih berpendar warna monsternya
      float r = length((p - vec2(0.0, -4.0)) * vec2(1.0, 0.8)), relung = (1.0 - ini) * smoothstep(0.0, -1.5, ambang(p)) * step(-26.0, p.y);
      vec3 hidup = sinari(M * 0.95, n, V, 0.5 + 0.5 * ao, mix(1.0, teduh, 0.5), 0.0) + M * 0.3; w = sinari(aB * mix(1.0, 1.22, ini), n, V, ao, teduh, 0.0); w += uInti * relung * exp(-r * r * 0.0022) * (0.10 + 0.5 * (1.0 - uBatu)) * (0.6 + 0.4 * ao);
      w = mix(w, hidup, ini * (1.0 - keras)); float bibir = exp(-abs(muka) * 42.0) * step(0.001, uBatu) * step(uBatu, 0.999), sisa = exp(-max(muka, 0.0) * 7.0) * keras * (1.0 - smoothstep(0.85, 1.0, uBatu)) * (1.0 - ao); w += ini * (mix(vec3(2.6, 1.5, 0.6), uPanas * 2.0, 0.5) * bibir + vec3(1.6, 0.5, 0.1) * sisa * 1.4);
    } else {
      if (logam > 0.5) jenis = ${JENIS.logam}.0; w = sinari(aB, n, V, ao, teduh, logam); if (logam > 0.3 && dalam > 0.001) w *= 1.0 - 0.45 * sin(sudut); w += mix(uInti, uPanas, 0.45) * cahayaDalam * cahayaDalam * (0.05 + aB * 2.6) * (0.4 + 0.6 * ao) * (1.0 - uRedup);
      // cahaya portal tumpah ke ukiran di sekeliling ambang
      if (uBuka > 0.001 && pintu < 0.9) { vec2 k = SEGEL + vec2(0.0, 4.0) - p; float d = max(ambang(p), 0.0); w += (aB * 2.6 + 0.02) * mix(uInti, uPanas, 0.4) * (max(dot(nt, normalize(vec3(k, 5.0))), 0.0) * 0.9 + 0.12) * exp(-d * 0.16) * ao * uBuka * (1.0 - uRedup * 0.9) * 1.5; }
      if (uMantra > 0.001 && uBuka < 0.6) { vec2 q = pp - SEGEL; vec3 api = (bakar(q / ${BESAR}.0, uAks[1]) + bakar((q - vec2(0.0, JARAK)) / ${KECIL}, uAks[0]) + bakar((q + vec2(0.0, JARAK)) / ${KECIL}, uAks[2])) * uMantra * (1.0 - smoothstep(0.1, 0.55, uBuka)); api = tingkat(api, 6.0); if (pintu > 0.3 && api.r + api.g > 0.5) jenis = ${JENIS.cahaya}.0; vec2 k = SEGEL - p; w += (aB + 0.012) * mix(vec3(2.9, 1.15, 0.28), uPanas * 1.5, 0.2) * max(dot(nt, normalize(vec3(k, 8.0))), 0.0) * 70.0 / (70.0 + dot(k, k)) * uMantra * uNyala * 2.2 * (1.0 - uBuka); w += api * step(0.3, pintu); }
    }
    if (dalam > 0.001 && bukaan > 0.5) w = mix(w, lubang, smoothstep(0.35, 0.65, pintu));
    // sapuan cahaya halus, lalu pijar seluruh lempeng
    float sapu = u.x * 0.45 + u.y - uKilat; w += (w * 1.6 + 0.03) * vec3(1.5, 1.3, 0.95) * exp(-sapu * sapu * 90.0) * (0.35 + 0.65 * max(nt.x * -0.3 + nt.y * 0.4 + 0.6, 0.0)) * step(0.001, uKilat) * step(uKilat, 1.6);
    gData = vec4(n.xy, tinggi, jenis); return vec4(mix(w, uWarna * (0.25 + 0.75 * ao), clamp(uPijar * 0.16, 0.0, 0.7)) * (1.0 + uPijar * 0.75), 1.0); }
  #ifdef PECAH
  // retakan merambat keluar dari segel dan cahaya di dalamnya bocor; setelah pecah tiap kepingnya hangus dari tepinya
  varying float vE, vA, vD; uniform float uRetak, uPecah;
  void main(){ vec2 q = u * vec2(${W}.0, ${H}.0); float n = v3(vec3(q * 0.6, vA * 31.0)), l = v3(vec3(q * 0.2, vA * 17.0 + 3.0)), e = vE + (v3(vec3(q * 0.9, 5.0)) - 0.5) * 1.1, r = length(q - vec2(${W / 2}.0, ${(H / 2 + SEGEL).toFixed(1)})) / 54.0, buka = clamp((uRetak * 1.3 - r) * 3.2, 0.0, 1.0);
    float b = clamp((uPecah - ${REBAH} - 0.9 * vA) / (0.9 + 0.5 * vA), 0.0, 1.0) * 1.42, api = n * 0.5 + l * 0.5 + min(max(vE, 0.0), 9.0) * 0.042 - b; if (b > 0.0 && api < 0.0) discard;
    // sisi patahannya: batu polos yang lebih muda daripada mukanya
    if (vD > 0.5) { vec3 N2 = normalize(vN), V2 = normalize(-vP); gData = vec4(N2.xy, 3.0, ${JENIS.sisi}.0); vec3 c = sinari(batu(q * 1.7, vec3(0.0, 0.0, 1.0), 0.85, 0.7) * 1.15, N2, V2, 0.85, 0.9, 0.0) + mix(vec3(1.5, 0.52, 0.1), uPanas, 0.35) * exp(-uPecah * 3.0) * 0.8 * buka * step(1e-4, uPecah); if (b > 0.0) c = c * mix(0.12, 1.0, smoothstep(0.05, 0.3, api)) + vec3(2.6, 1.0, 0.2) * smoothstep(0.075, 0.0, api); gl_FragColor = vec4(max(c, 0.0), 1.0); return; }
    vec4 warna = lukis(); vec3 w = warna.rgb; float reda = exp(-uPecah * 2.6) * (1.0 - 0.3 * uBuka), tebal = buka * (0.1 + 1.0 * smoothstep(0.3, 0.75, v3(vec3(q * 0.13, 9.0)))), garis = smoothstep(tebal * 0.8 + 0.03, tebal * 0.15, e) * step(0.001, buka) * (0.55 + 0.45 * smoothstep(1.0, 0.2, r)), cahaya = exp(-max(e, 0.0) * 1.25) * (0.25 * buka + 0.75 * tebal) * (0.3 + 0.7 * smoothstep(1.05, 0.15, r));
    w = mix(w, vec3(3.0, 2.1, 1.05), garis * reda) + (mix(vec3(1.5, 0.52, 0.1), uPanas, 0.35) * cahaya * 0.6 + mix(vec3(0.5, 0.17, 0.03), uInti * 0.5, 0.4) * buka * exp(-r * 3.0) * 0.6) * reda * (0.85 + 0.15 * sin(uT * 31.0));
    if (b > 0.0) w = w * mix(0.12, 1.0, smoothstep(0.05, 0.3, api)) + (vec3(2.6, 1.0, 0.2) * smoothstep(0.075, 0.0, api) + mix(vec3(0.7, 0.2, 0.03), uPanas * 0.6, 0.3) * smoothstep(0.2, 0.0, api)); gl_FragColor = vec4(max(w, 0.0), warna.a); }
  #else
  void main(){ gl_FragColor = max(lukis(), 0.0); }
  #endif`;
const FRAG_DINDING = `${DATA} uniform float uHilang, uPijar; varying vec2 u; varying vec3 vN, vP, vT, vB; ${GLSL_BATU} void main(){ if (uHilang > 0.3) discard; vec3 N = normalize(vN), V = normalize(-vP); if (dot(N, V) < 0.0) N = -N; vec2 p = u * vec2(${W}.0, ${H}.0); gData = vec4(N.xy, 3.0, ${JENIS.sisi}.0); gl_FragColor = vec4(sinari(batu(p * 1.7, vec3(0.0, 0.0, 1.0), 0.8, 0.5), N, V, 0.8, 0.8, 0.0) * (1.0 + uPijar * 0.6), 1.0); }`;

/** puing yang rebah tetap di tanah sampai detik ini, lalu hangus satu per satu; sesudah `HABIS` tidak ada lagi yang tersisa. */
const HABIS = 6.8;
/** bayangan puing di tanah: makin tinggi kepingnya makin samar. */
const FRAG_BAYANG = `varying vec2 u; varying float vE, vA, vD; uniform float uPecah; void main(){ if (vD > 0.5 || uPecah <= 0.0) discard; float a = 0.36 * exp(-vE * 0.8) * min(uPecah * 4.0, 1.0) * (1.0 - smoothstep(${REBAH} + 0.9 * vA, ${REBAH} + 0.7 + 1.3 * vA, uPecah)); if (a < 0.01) discard; gl_FragColor = vec4(0.02, 0.03, 0.05, a); }`;

const JARAK_TEPI = `float jarakTepi(vec2 p){ vec2 e = abs(p) - vec2(${(W / H / 2 - SUDUT / H).toFixed(4)}, ${(0.5 - SUDUT / H).toFixed(4)}); return length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - ${(SUDUT / H).toFixed(4)}; }`;
/** nyala di tepi kartu: api tipis yang mengalir, gradasinya mulus dan ujungnya terurai jadi helai. Ukuran lidahnya tetap wajar walau kartunya sebesar gerbang. */
const KOBAR_HALUS = `varying vec2 p; uniform float uApi, uSinar, uT, uSkala; uniform vec3 uInti, uPanas; ${DERAU2} ${JARAK_TEPI}
  void main(){ float S = max(uSkala, 0.4), f = pw(S, 0.72), d = jarakTepi(p); if (d < -0.02) discard; vec2 q = p * f * 2.6; float t = uT; vec2 w = vec2(fb2(q * 1.1 + vec2(0.0, -t * 1.3)), fb2(q * 1.1 + vec2(5.2, -t * 1.7))) - 0.5;
    float n = fb2(q * vec2(2.3, 0.95) + w * 1.9 + vec2(0.0, -t * 2.7)), naik = smoothstep(-0.55, 0.62, p.y), tinggi = uApi * (0.025 + 0.05 * n + 0.42 * naik * n * n) * 2.1 / f, k = 1.0 - d / max(tinggi, 1e-3), a = smoothstep(0.0, 0.7, k), serat = pw(1.0 - abs(fb2(q * vec2(5.5, 1.3) + w * 3.0 + vec2(0.0, -t * 3.6)) * 2.0 - 1.0), 5.0);
    vec3 c = mix(uInti * 0.55, mix(uInti, vec3(1.25, 0.72, 0.24), 0.55), smoothstep(0.1, 0.55, k)); c = mix(c, mix(uPanas, vec3(1.5, 1.2, 0.7), 0.6) * 1.35, smoothstep(0.55, 1.0, k)); c *= a * (0.42 + 0.75 * serat) * (0.6 + 0.6 * n); c += mix(uInti, uPanas, 0.4) * exp(-max(d, 0.0) * 9.0 * f / 1.6) * 0.16 * uApi;
    // luruh sebelum tepi bidangnya, jadi pendarnya tidak pernah tampak terpotong
    c *= smoothstep(1.0, 0.7, max(abs(p.x) / 1.4, abs(p.y) / 1.3)); c += (butir() - 0.5) * 0.02 * a; if (c.r + c.g + c.b < 0.006) discard; gl_FragColor = vec4(max(c, 0.0), 1.0); }`;
/** nyala di tepi kartu saat dilempar dan menghantam: lidah api bertingkat, tepinya berbutir Bayer. Sinarnya berputar pelan di belakang. */
const KOBAR = `varying vec2 p; uniform float uApi, uSinar, uT; uniform vec3 uInti; ${JARAK_TEPI}
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
  float b2(vec2 a){ a = floor(a); return fract(a.x * 0.5 + a.y * a.y * 0.75); } float bayer(vec2 a){ return b2(a * 0.5) * 0.25 + b2(a) + 0.03; }
  void main(){ vec2 s = floor(p * 84.0), g = (s + 0.5) / 84.0; float by = bayer(s), d = jarakTepi(g); if (d <= -0.012) discard; d = max(d, 0.0);
    float n = vn(vec2(g.x * 7.0, g.y * 4.5 - uT * 3.6)) * 0.62 + vn(vec2(g.x * 15.0 + 4.0, g.y * 10.0 - uT * 6.5)) * 0.38, naik = smoothstep(-0.7, 0.9, g.y), k = 1.0 - d / max(0.001, uApi * (0.035 + n * n * (0.22 + 0.75 * naik)));
    if (k > by * 0.3) { gl_FragColor = vec4(k > 0.74 ? vec3(2.4, 2.0, 1.15) : k > 0.42 + by * 0.12 ? vec3(1.45, 0.82, 0.2) : mix(uInti, vec3(0.6, 0.2, 0.03), 0.45) * 0.9, 1.0); return; }
    float a = atan(g.y, g.x) / 6.2831853, r = length(g), w = abs(fract(a * 9.0 + uT * 0.05) - 0.5) * 2.0, w2 = abs(fract(a * 14.0 - uT * 0.035) - 0.5) * 2.0, q = (step(0.55, w) * 0.7 + step(0.72, w2) * 0.45) * uSinar * (1.0 - r / 1.25); if (q < by * 0.8 + 0.02) discard; gl_FragColor = vec4(mix(vec3(1.3, 0.85, 0.3), uInti * 1.4, smoothstep(0.5, 1.1, r)), 0.42); }`;

/* ---------- kepingan ---------- */
const geoKeping = new Map<string, THREE.BufferGeometry>();
/** kartu yang sama tetapi sudah terbelah (sel Voronoi, makin kecil makin dekat ke segel). `aTepi` = jarak ke retakan dalam satuan kartu; tepi kartunya sendiri bukan retakan. */
function kepingan(w: number, h: number, cermin: boolean) {
  const kunci = `${w}:${h}:${cermin}`, ada = geoKeping.get(kunci); if (ada) return ada; let b = 11; const acak = () => (b = (b * 16807) % 2147483647) / 2147483647, y0 = (SEGEL / H) * h, T: [number, number][] = [];
  [[1, 0], [5, 0.11], [9, 0.23], [12, 0.37], [15, 0.53], [15, 0.7]].forEach(([n, r], j) => { for (let i = 0; i < n; i++) { const a = ((i + 0.7 * acak() + j * 0.37) / n) * 6.2832, q = r * h * (0.84 + 0.32 * acak()), x = Math.cos(a) * q, y = y0 + Math.sin(a) * q; if (Math.abs(x) < w * 0.49 && Math.abs(y) < h * 0.49) T.push([x, y]); } });
  const pos: number[] = [], uv: number[] = [], pusat: number[] = [], benih: number[] = [], tepi: number[] = [], dd: number[] = [], c = cermin ? -1 : 1, sat = H / h;
  T.forEach((A, i) => {
    let P: [number, number][] = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
    T.forEach((B, j) => { if (i === j) return; const nx = B[0] - A[0], ny = B[1] - A[1], d = (nx * (A[0] + B[0]) + ny * (A[1] + B[1])) / 2, s = (p: [number, number]) => p[0] * nx + p[1] * ny - d, Q: [number, number][] = []; P.forEach((p, k) => { const q = P[(k + 1) % P.length], a = s(p), e = s(q); if (a <= 0) Q.push(p); if (a * e < 0) { const t = a / (a - e); Q.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); P = Q; });
    if (P.length < 3) return; const C = [0, 1].map((k) => P.reduce((n, p) => n + p[k], 0) / P.length) as [number, number], R = [acak(), acak(), acak(), acak()];
    P.forEach((p, k) => { const q = P[(k + 1) % P.length], luar = [0, 1].some((m) => Math.abs(p[m] - q[m]) < 1e-6 && Math.abs(Math.abs(p[m]) - (m ? h : w) / 2) < 1e-6), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, D = luar ? 99 : (Math.abs((q[0] - p[0]) * (C[1] - p[1]) - (q[1] - p[1]) * (C[0] - p[0])) / l) * sat;
      const S: [[number, number], number][] = [[C, D], [p, luar ? 99 : 0], [q, luar ? 99 : 0]]; if (cermin) S.reverse(); for (const [z, e] of S) { pos.push(z[0] * c, z[1], 0); uv.push((z[0] * c) / w + 0.5, z[1] / h + 0.5); pusat.push(C[0] * c, C[1]); benih.push(...R); tepi.push(e); dd.push(0, 0, 0); }
      if (!cermin) { const nx = (q[1] - p[1]) / l, ny = -(q[0] - p[0]) / l; for (const [z, s] of [[p, 1], [p, 2], [q, 2], [p, 1], [q, 2], [q, 1]] as [[number, number], number][]) { pos.push(z[0], z[1], 0); uv.push(z[0] / w + 0.5, z[1] / h + 0.5); pusat.push(C[0], C[1]); benih.push(...R); tepi.push(9); dd.push(nx, ny, s); } } });
  });
  const g = new THREE.BufferGeometry(); for (const [n, a, k] of [["position", pos, 3], ["uv", uv, 2], ["aPusat", pusat, 2], ["aAcak", benih, 4], ["aTepi", tepi, 1], ["aDinding", dd, 3]] as [string, number[], number][]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); geoKeping.set(kunci, g); return g;
}

/** dinding sisi lempeng: sabuk di sepanjang tepinya, ikut melengkung bersama kedua mukanya. */
function dinding(w: number, t: number) {
  const r = (SUDUT / H) * t, P: number[][] = [], tepi = (x0: number, y0: number, x1: number, y1: number, nx: number, ny: number, n: number) => { for (let i = 0; i <= n; i++) P.push([x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, nx, ny]); }, sudut = (cx: number, cy: number, a: number) => { for (let i = 1; i < 6; i++) { const b = a + (i / 6) * (Math.PI / 2); P.push([cx + Math.cos(b) * r, cy + Math.sin(b) * r, Math.cos(b), Math.sin(b)]); } }, a = w / 2, b = t / 2;
  tepi(a, -b + r, a, b - r, 1, 0, 14); sudut(a - r, b - r, 0); tepi(a - r, b, -a + r, b, 0, 1, 10); sudut(-a + r, b - r, Math.PI / 2); tepi(-a, b - r, -a, -b + r, -1, 0, 14); sudut(-a + r, -b + r, Math.PI); tepi(-a + r, -b, a - r, -b, 0, -1, 10); sudut(a - r, -b + r, Math.PI * 1.5);
  const pos: number[] = [], uv: number[] = [], luar: number[] = [], l: number[] = [], ix: number[] = [], n = P.length; P.forEach(([x, y, nx, ny], i) => { for (const s of [-1, 1]) { pos.push(x, y, 0); uv.push(x / w + 0.5 + s * 0.012, y / t + 0.5 + s * 0.008); luar.push(nx, ny); l.push(s); } const j = ((i + 1) % n) * 2; ix.push(i * 2, j, i * 2 + 1, i * 2 + 1, j, j + 1); });
  const g = new THREE.BufferGeometry(); for (const [k, v, e] of [["position", pos, 3], ["uv", uv, 2], ["aLuar", luar, 2], ["aL", l, 1]] as [string, number[], number][]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, e)); g.setIndex(ix); return g;
}

/* ---------- kartu ---------- */
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), LANGKAH = 1 / 120, jepit = (x: number, a: number) => Math.max(-a, Math.min(a, x));
export class Kartu3 {
  grup = new THREE.Group();
  /** bagian yang berputar; `grup` hanya letaknya. */
  badan = new THREE.Group();
  /** 0..: pijar melebihi putih supaya bloom menangkapnya; k = warna pijarnya. */
  u = { uPijar: { value: 0 }, uWarna: { value: new THREE.Color("#ffe6a0") }, uHilang: { value: 0 }, /** retakan 0..1, detik sejak pecah, dan titik ledaknya di dunia */ uRetak: { value: 0 }, uPecah: { value: 0 }, uLedak: { value: new THREE.Vector3() }, uLentur: { value: new THREE.Vector2(0, 0) }, uKibas: { value: 0 }, uT: { value: 0 }, uTinggi: { value: 1 }, uTonjol: { value: 0.62 } };
  /** muka depan. `uAda` 1 = monster berdiri di ambangnya, `uBatu` 0..1 = membatu dari kaki ke kepala, `uKilat` 0..1,6 = sapuan cahaya. */
  d = { arah2: { value: null as THREE.Texture | null }, bahan2: { value: null as THREE.Texture | null }, warna2: { value: null as THREE.Texture | null }, uAda: { value: 0 }, uBatu: { value: 0 }, uKilat: { value: 0 }, /** 0 = api piksel di sekelilingnya, 1 = api halus */ uHalus: { value: 0 }, mantra: { value: null as THREE.Texture | null }, uMantra: { value: 0.8 }, uNyala: { value: 1 }, uAks: { value: [new THREE.Vector4(0, 1, 0, 0), new THREE.Vector4(3, 1, 0, 0), new THREE.Vector4(6, 1, 0, 0)] }, /** 0..1: daun pintunya terbuka ke dalam. */ uBuka: { value: 0 }, /** 0..1: gelombang yang runtuh ke tengah portal */ uTelan: { value: 0 }, /** 0..1: cahaya portalnya padam */ uRedup: { value: 0 }, uInti: { value: new THREE.Color("#6fc4b0") }, uPanas: { value: new THREE.Color("#ffedc4") } };
  /** api piksel di sekeliling kartu (`uApi`) dan sinar di belakangnya (`uSinar`). */
  api = { uApi: { value: 0 }, uSinar: { value: 0 } }; private kobar: THREE.Mesh; private kobarHalus: THREE.Mesh; private apiPiksel = { value: 0 }; private apiHalus = { value: 0 }; private skala = { value: 1 };
  /** mantra di ketiga segel: `nyala` = terangnya, `laju` = berapa aksara per detik yang terbakar habis dan berganti. */
  mantra = { nyala: 0.8, laju: 0.5 }; private tungku = [0, 1, 2].map((i) => ({ t: (i * 0.37) % 1, kunci: false, kilat: 0, n: (i * 3) % N_MANTRA }));
  private utuh: THREE.Object3D[] = []; private keping: THREE.Mesh[] = [];

  /* fisika: `pegas` menarik kartu ke `tuju`/`arah`; `tancap` = berdiri di tanah dan bergoyang dari kakinya; `ikut` = digerakkan adegan, hanya lenturnya yang dihitung. */
  cara: "ikut" | "pegas" | "tancap" = "ikut"; tuju: () => THREE.Vector3 = () => this.grup.position; arah: () => THREE.Quaternion = () => this.badan.quaternion;
  kaku = 70; redam = 8; kakuPutar = 55; redamPutar = 5; v = new THREE.Vector3(); w = new THREE.Vector3(); kaki = new THREE.Vector3(); tegak = new THREE.Quaternion(); mantul?: (kuat: number) => void; private loncat = 0; private vLoncat = 0;
  private lalu = new THREE.Vector3(); private kenal = false; private qLalu = new THREE.Quaternion(); private kb = new THREE.Vector2(); private vb = new THREE.Vector2(); private fase = Math.random() * 20;
  /** 1 = selentur kertas, 0 = kaku (dipakai saat kartunya jadi gerbang). */
  lentuk = LENTUK;
  constructor(readonly tinggi = 0.9) {
    const polos = ambil("depan"), punggung = ambil("belakang"); hitam ??= finish(1, 1, new Uint8Array(4), false, false); this.u.uTinggi.value = tinggi; this.d.arah2.value = polos.arah; this.d.bahan2.value = polos.bahan; this.d.warna2.value = hitam; this.d.mantra.value = gambarMantra();
    const w = (tinggi * W) / H, g = new THREE.PlaneGeometry(w, tinggi, 60, 84), balik = { ...this.d, uAda: { value: 0 }, uBuka: { value: 0 }, uMantra: { value: 0 } };
    const buat = (m: Muka, d: typeof this.d, sisi: number, lapis: number, frag = FRAG, defines = {}) => new THREE.ShaderMaterial({ defines, uniforms: { arah: { value: m.arah }, bahan: { value: m.bahan }, uSisi: { value: sisi }, uLapis: { value: lapis }, ...this.u, ...d }, blending: THREE.NoBlending, side: THREE.FrontSide, vertexShader: VERT, fragmentShader: frag });
    const T = tinggi * 0.021, a = new THREE.Mesh(g, buat(polos, this.d, 1, T)), b = new THREE.Mesh(g, buat(punggung, balik, -1, T)); b.rotation.y = Math.PI; this.badan.add(a, b);
    // sisi lempengnya: batu utuh setebal papan, bukan hilang saat dilihat dari samping
    { const m = new THREE.Mesh(dinding(w, tinggi), buat(polos, this.d, 1, T, FRAG_DINDING, { DINDING: "" })); (m.material as THREE.Material).side = THREE.DoubleSide; this.badan.add(m); }
    this.badan.children.forEach((o) => o.layers.set(LAPIS_PIKSEL)); this.layar = new LayarPiksel(this.badan, tinggi, new THREE.Vector3(w * 0.54, tinggi * 0.54, tinggi * 0.13), () => this.u.uPecah.value > 0 || this.u.uRetak.value > 0.98);
    this.utuh = [...this.badan.children]; this.siapPecah = () => { if (this.keping.length) return; for (const s of [1, -1]) { const m = new THREE.Mesh(kepingan(w, tinggi, s < 0), buat(s > 0 ? polos : punggung, s > 0 ? this.d : balik, s, T, FRAG, { PECAH: "" })); if (s < 0) m.rotation.y = Math.PI; m.visible = m.frustumCulled = false; m.layers.set(LAPIS_PIKSEL); this.keping.push(m); this.badan.add(m); }
      const m = new THREE.Mesh(kepingan(w, tinggi, false), buat(polos, this.d, 1, T, FRAG_BAYANG, { PECAH: "", BAYANG: "" })), q = m.material as THREE.ShaderMaterial; q.blending = THREE.NormalBlending; q.transparent = true; q.depthWrite = false; q.side = THREE.DoubleSide; q.polygonOffset = true; q.polygonOffsetFactor = q.polygonOffsetUnits = -4; m.visible = m.frustumCulled = false; m.renderOrder = 1; this.keping.push(m); this.badan.add(m); };
    this.kobar = new THREE.Mesh(new THREE.PlaneGeometry(tinggi * 2.8, tinggi * 2.6, 24, 22), new THREE.ShaderMaterial({ uniforms: { uApi: this.apiPiksel, uSinar: this.api.uSinar, uT: this.u.uT, uInti: this.d.uInti, uLentur: this.u.uLentur, uKibas: this.u.uKibas, uTinggi: this.u.uTinggi }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `${GLSL_LENTUR} uniform float uTinggi; varying vec2 p; void main(){ p = (uv - 0.5) * vec2(2.8, 2.6); gl_Position = projectionMatrix * modelViewMatrix * vec4(tekuk(p) * uTinggi, 1.0); }`, fragmentShader: KOBAR })); this.kobar.position.z = -tinggi * 0.03; this.kobar.renderOrder = 3; this.kobar.visible = false; this.badan.add(this.kobar);
    this.kobarHalus = new THREE.Mesh(this.kobar.geometry, new THREE.ShaderMaterial({ uniforms: { uApi: this.apiHalus, uSinar: this.api.uSinar, uT: this.u.uT, uInti: this.d.uInti, uPanas: this.d.uPanas, uSkala: this.skala, uLentur: this.u.uLentur, uKibas: this.u.uKibas, uTinggi: this.u.uTinggi }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: (this.kobar.material as THREE.ShaderMaterial).vertexShader, fragmentShader: KOBAR_HALUS })); this.kobarHalus.position.copy(this.kobar.position); this.kobarHalus.renderOrder = 3; this.kobarHalus.visible = false; this.badan.add(this.kobarHalus);
    this.badan.children.forEach((o) => (o.frustumCulled = false)); this.grup.add(this.badan, this.layar.m);
  }
  /** kartunya tampil lewat bidang ini; bentuk aslinya hanya dilihat kamera piksel. */
  private layar: LayarPiksel;
  /** lapisan kamera untuk yang tampil di layar. */
  lapisan(n: number) { for (const o of [this.layar.m, this.kobar, this.kobarHalus]) o.layers.set(n); }
  /** menyiapkan kepingnya; hanya kartu yang mungkin pecah yang memerlukannya. */
  siapPecah: () => void;
  /** 0..1: retakan merambat keluar dari segel. */
  retak(k: number) { this.siapPecah(); this.u.uRetak.value = k; const r = k > 0; this.utuh.forEach((o) => (o.visible = !r)); this.keping.forEach((o) => (o.visible = r)); }
  /** kartunya pecah, terlontar menjauhi `dari`, lalu tiap kepingnya hangus. Kartunya tidak boleh dipindah lagi sesudah ini. */
  pecah(dari: THREE.Vector3) { this.retak(1); this.u.uLedak.value.copy(dari); this.u.uPecah.value = 1e-4; this.cara = "ikut"; }
  /** monster yang akan berdiri di ambang pintunya; tampil setelah `d.uAda` = 1, membatu menurut `d.uBatu`. */
  isi(id: string, inti: string, panas: string) { this.tunggu = ambil(id, true); this.pasangRelief(); this.d.uInti.value.set(inti); this.d.uPanas.value.set(panas); }
  /** selama gambarnya belum tiba kartunya tetap batu berpintu seperti biasa, jadi tidak pernah tampak hitam. */
  private tunggu?: Muka;
  private pasangRelief() { const m = this.tunggu, D = this.d; if (!m || !sampai(m)) return; D.arah2.value = m.arah; D.bahan2.value = m.bahan; D.warna2.value = m.warna!; this.tunggu = undefined; }
  /** hentakan: lempengnya tertekuk lalu bergetar kembali; `putar` = dorongan putaran di dunia. */
  pukul(kuat: number, putar?: THREE.Vector3) { this.vb.x += (Math.random() - 0.5) * kuat * 20; this.vb.y -= kuat * 19; if (putar) this.w.add(putar); }
  /** aksara ke-`i` (0 atas, 1 tengah, 2 bawah) berhenti berganti dan menyala tetap; `false` = lepas lagi. */
  kunci(i: number, ya = true) { const q = this.tungku[i]; q.kunci = ya; if (ya) { q.kilat = 1; q.t = Math.max(0.05, Math.min(q.t, 0.5)); if (q.t < 0.3) q.t = 0.3; } }
  /** aksara yang belum terkunci langsung habis terbakar, dan yang baru segera menyusul. */
  sulut() { for (const q of this.tungku) if (!q.kunci) q.t = Math.max(q.t, 0.6); }
  private bakar(dt: number) {
    let terang = 0; this.tungku.forEach((q, i) => { q.kilat *= Math.exp(-3.4 * dt); if (!q.kunci) { q.t += dt * this.mantra.laju * (i === 1 ? 1 : 1.23); if (q.t >= 1) { q.t -= 1; q.n = (q.n + 1 + Math.floor(Math.random() * (N_MANTRA - 2))) % N_MANTRA; } } else q.t += (0.42 - q.t) * (1 - Math.exp(-6 * dt)); const a = jepit(q.t / 0.3, 1), b = Math.max(0, (q.t - 0.56) / 0.44); this.d.uAks.value[i].set(q.n, a, b, q.kilat); terang += (i === 1 ? 0.7 : 0.15) * (a * (1 - b * b) + q.kilat * 1.5); });
    const T = this.u.uT.value; this.d.uMantra.value = this.mantra.nyala; this.d.uNyala.value = 0.18 + terang * (0.86 + 0.09 * Math.sin(T * 17.3) + 0.07 * Math.sin(T * 29.1 + 1));
  }
  loncatkan(v: number) { this.vLoncat = v; }
  tancapkan(kaki: THREE.Vector3, tegak: THREE.Quaternion) { this.cara = "tancap"; this.kaki.copy(kaki); this.tegak.copy(tegak); this.badan.quaternion.copy(tegak); this.w.set(0, 0, 0); this.v.set(0, 0, 0); this.loncat = this.vLoncat = 0; }
  pegaskan(tuju: () => THREE.Vector3, arah: () => THREE.Quaternion, o: { kaku?: number; redam?: number; kakuPutar?: number; redamPutar?: number } = {}) { this.cara = "pegas"; this.tuju = tuju; this.arah = arah; this.kaku = o.kaku ?? 70; this.redam = o.redam ?? 8; this.kakuPutar = o.kakuPutar ?? 55; this.redamPutar = o.redamPutar ?? 5; }
  /** letak cahaya di ujung portal seperti yang terlihat dari `mata`, di bidang kartu. */
  pusatPortal(mata: THREE.Vector3) { const q = this.badan.quaternion, p = this.grup.position, x = X.clone().applyQuaternion(q), y = Y.clone().applyQuaternion(q), n = new THREE.Vector3(0, 0, 1).applyQuaternion(q), l = mata.clone().sub(p), c = Math.max(0.3, l.dot(n)), s = (this.tinggi * this.grup.scale.x) / H; return p.clone().addScaledVector(x, (l.dot(x) / c) * DALAM * s).addScaledVector(y, (SEGEL + (l.dot(y) / c) * DALAM) * s); }
  private putar(h: number, ke: THREE.Quaternion, K: number, C: number) {
    const q = this.badan.quaternion, e = ke.clone().multiply(q.clone().invert()); if (e.w < 0) e.set(-e.x, -e.y, -e.z, -e.w); const s = Math.sqrt(Math.max(1e-9, 1 - e.w * e.w)), a = 2 * Math.acos(Math.min(1, e.w)); this.w.addScaledVector(new THREE.Vector3(e.x, e.y, e.z).divideScalar(s), a * K * h).multiplyScalar(Math.exp(-C * h));
    const l = this.w.length(); if (l > 1e-5) q.premultiply(new THREE.Quaternion().setFromAxisAngle(this.w.clone().divideScalar(l), l * h)).normalize();
  }
  update(dt: number) {
    if (this.tunggu) this.pasangRelief();
    this.u.uT.value = (this.u.uT.value + dt) % 1000; const p = this.grup.position, q = this.badan.quaternion; if (dt <= 0) return; if (this.u.uPecah.value > 0) { this.u.uPecah.value += dt; if (this.u.uPecah.value > HABIS) this.grup.visible = false; } this.bakar(dt); if (!this.kenal) { this.kenal = true; this.lalu.copy(p); this.qLalu.copy(q); }
    const n = Math.min(8, Math.ceil(dt / LANGKAH)), h = dt / n;
    if (this.cara === "pegas") { const T = this.tuju().clone(), A = this.arah().clone(); for (let i = 0; i < n; i++) { this.v.addScaledVector(T.clone().sub(p), this.kaku * h).multiplyScalar(Math.exp(-this.redam * h)); p.addScaledVector(this.v, h); this.putar(h, A, this.kakuPutar, this.redamPutar); } }
    else if (this.cara === "tancap") {
      for (let i = 0; i < n; i++) { this.putar(h, this.tegak, 190, 3.4); this.vLoncat -= 17 * h; this.loncat += this.vLoncat * h; if (this.loncat < 0) { this.loncat = 0; const k = -this.vLoncat; this.vLoncat = k > 0.9 ? k * 0.38 : 0; if (k > 0.9) { this.pukul(k * 0.05); this.mantul?.(k); } } }
      p.copy(this.kaki).addScaledVector(Y.clone().applyQuaternion(q), this.tinggi * 0.5 * this.grup.scale.y * 0.94); p.y += this.loncat;
    }
    // lentur: udara menekan muka kartu yang bergerak, putaran melempar tepinya, dan angin menggoyangnya terus. Semuanya lewat satu pegas yang kurang redam, jadi gerak kertasnya selalu terlambat sedikit
    const qi = q.clone().invert(), vl = p.clone().sub(this.lalu).divideScalar(Math.max(dt, 1 / 240)).clampLength(0, 14).applyQuaternion(qi), e = qi.clone().multiply(this.qLalu).invert(); if (e.w < 0) e.set(-e.x, -e.y, -e.z, -e.w); const pt = 2 / Math.max(dt, 1 / 240), wx = jepit(e.x * pt, 30), wy = jepit(e.y * pt, 30), T = this.u.uT.value + this.fase, B = this.kb;
    const tx = 0.34 * Math.sin(T * 1.25) + 0.16 * Math.sin(T * 2.9 + 1) + jepit(wy * 0.05, 1.1) + jepit(vl.x * 0.07, 0.6), ty = 0.4 * Math.sin(T * 1.75 + 2) + 0.18 * Math.sin(T * 3.7) - jepit(vl.z * 0.2, 1.5) + jepit(wx * 0.06, 0.8);
    for (let i = 0; i < n; i++) { this.vb.x += (tx - B.x) * 230 * h; this.vb.y += (ty - B.y) * 230 * h; this.vb.multiplyScalar(Math.exp(-6 * h)); B.addScaledVector(this.vb, h); }
    const besar = B.length(); this.u.uLentur.value.copy(B).multiplyScalar(besar > 1e-4 ? (0.95 * Math.tanh(besar / 0.95) * this.lentuk) / besar : 0); this.u.uKibas.value = (0.008 + Math.min(0.026, vl.length() * 0.0035)) * this.lentuk; this.qLalu.copy(q);
    this.lalu.copy(p); { const a = this.api.uApi.value, l = this.d.uHalus.value; this.skala.value = this.grup.scale.x; this.apiPiksel.value = a * (1 - l) ** 1.5; this.apiHalus.value = a * l; this.kobar.visible = l < 0.99 && (a > 0.01 || this.api.uSinar.value > 0.01); this.kobarHalus.visible = l > 0.01 && a > 0.01; }
  }
}
/** arah kartu: menghadap `yaw`, lalu miring ke depan dan ke samping. */
export const arahKartu = (yaw: number, angguk = 0, guling = 0) => new THREE.Quaternion().setFromAxisAngle(Y, yaw).multiply(new THREE.Quaternion().setFromAxisAngle(X, angguk)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), guling));

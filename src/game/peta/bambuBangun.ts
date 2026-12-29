/** Isi Desa Bambu: lereng berteras yang dinding curamnya batu berlumut, rumpun bambu, kali di bawah, anak kali yang turun bertingkat dari gunung,
 *  batu pijak, dan tanaman. Dimuat saat antrean map mencapai desa. Perbedaan mutu tidak mengubah denah penghalang. */
import * as THREE from "three";
import { hemat, HP } from "../mutu";
import { rng } from "../textures";
import { buatAir, type Air } from "./air";
import { alam, angin, berayun, tembus } from "./angin";
import { bahan } from "./bangun";
import { SEL_RANTING, texBambu, texRanting } from "./bambuCat";
import { bangunRumah } from "./bambuRumah";
import { texBatu, texTeratai } from "./cat";
import { AIR, type Halangan } from "./denah";
import * as B from "./denahBambu";
import { bangunGoa } from "./goaBangun";
import { tajuk } from "./hutanBangun";
import { catHutan } from "./hutanCat";
import { texCadas } from "./lembahCat";
import { menyingkir, type Lod } from "./lod";
import { kisiHemat, petakkan, tanpaPantul } from "./ringan";
import { bahanBatu, bongkah, Kartu, kartuMaterial, kebun, RONA } from "./tanaman";

const V = THREE.Vector3, W = (x: number) => x + B.HX;
type Tajuk = { x: number; z: number; r: number };
type Jeda = () => Promise<void>;
const jepit = (a: number, b: number, x: number) => Math.max(a, Math.min(b, x));

/* ---------- bambu ---------- */
/** [x, z, tinggi]. Yang tinggi berdiri di utara dan barat, di belakang desa dilihat kamera. Yang di kaki dinding teras pendek: pucuknya hanya mengintip dari bibir teras di atasnya. */
const RUMPUN: [number, number, number][] = [
  [-13.6, -14.6, 7.4], [-5.0, -16.6, 7.8], [1.6, -16.8, 7.2], [7.6, -18.6, 7.0], [-11.8, -17.0, 8.2], [11.0, -19.9, 7.0], [17.4, -17.6, 6.4], [17.6, -13.2, 4.8],
  [-15.8, -9.6, 7.2], [-16.4, -5.2, 7.6], [-15.6, -1.0, 6.4], [-17.6, 0.3, 6.6], [-18.9, 0.9, 6.2], [-20.6, -1.6, 6.6], [-24.0, -1.6, 6.8], [-29.4, 4.4, 6.6], [-29.8, 8.2, 6.2],
  // tirai goa: dari teras ia menutup muka goanya, dan tersibak sendiri saat pemain berdiri di depannya
  [-17.8, 9.9, 7.2], [-16.2, 8.6, 7.0],
  [3.2, -5.8, 4.3], [6.0, -4.9, 4.1], [-6.3, -6.6, 4.0], [-11.0, -6.8, 3.8], [2.6, 4.6, 3.8], [5.8, 5.0, 3.6], [-5.9, 4.1, 3.7],
];
/** ruang terbuka di depan muka goa: tidak ada bambu, pohon, atau semak tinggi yang berdiri di antara mulutnya dan kamera. */
const diMukaGoa = (x: number, z: number, jauh: number) => { const { s, t } = B.depanGoa(x, z); return s > -0.9 && s < jauh && Math.abs(t) < 4.6 + s * 0.1; };
/** Batang betung: tegak di pangkal, lalu melengkung keluar dan merunduk di pucuknya. Meruncing ke atas, ruasnya pendek di pangkal. */
class Batang {
  private p: number[] = []; private n: number[] = []; private uv: number[] = []; private c: number[] = []; private a: number[] = []; private k: number[] = []; private id: number[] = [];
  akar: [number, number, number] = [0, 0, 0];
  /** `jalur(t)` = letak sumbu batang; `ruas` potong memanjang dan `sisi` muka melintang. */
  tambah(jalur: (t: number) => THREE.Vector3, panjang: number, r: (t: number) => number, warna: (t: number) => [number, number, number], kode: (t: number) => number, ruas: number, sisi: number, geser: number) {
    const mula = this.p.length / 3, T = new V(), S = new V(), D = new V(), q = new V();
    for (let i = 0; i <= ruas; i++) {
      const t = i / ruas, o = jalur(t), R = r(t), w = warna(t); T.copy(jalur(Math.min(1, t + 0.02))).sub(jalur(Math.max(0, t - 0.02))).normalize(); S.set(1, 0, 0).addScaledVector(T, -T.x).normalize(); D.crossVectors(S, T);
      for (let j = 0; j <= sisi; j++) { const e = (j / sisi) * Math.PI * 2; q.copy(S).multiplyScalar(Math.cos(e)).addScaledVector(D, Math.sin(e)); this.p.push(o.x + q.x * R, o.y + q.y * R, o.z + q.z * R); this.n.push(q.x, q.y, q.z); this.uv.push(j / sisi, geser + (panjang / 0.7) * (t + 0.10 * t * (1 - t))); this.c.push(...w); this.a.push(...this.akar); this.k.push(kode(t)); }
      if (i) for (let j = 0; j < sisi; j++) { const u = mula + (i - 1) * (sisi + 1) + j, v = u + sisi + 1; this.id.push(u, v, u + 1, u + 1, v, v + 1); }
    }
  }
  jala(m: THREE.Material, bayang: THREE.Material) {
    const g = new THREE.BufferGeometry(); for (const [nama, isi, s] of [["position", this.p, 3], ["normal", this.n, 3], ["uv", this.uv, 2], ["color", this.c, 3], ["aAkar", this.a, 3], ["aKode", this.k, 1]] as const) g.setAttribute(nama, new THREE.Float32BufferAttribute(isi, s));
    g.setIndex(this.id); const q = new THREE.Mesh(g, m); q.customDepthMaterial = bayang; q.castShadow = q.receiveShadow = true; return q;
  }
}
/** Rumpun: batangnya rapat di tanah dan mengembang ke atas seperti air mancur. Umurnya bercampur (muda hijau segar, tua kekuningan, sesekali kering), sepertiga bawahnya bersih,
 *  dan rantingnya keluar berselang-seling dari buku batang lalu menggantung. */
async function rumpun(grup: THREE.Group, pohon: Tajuk[], rintang: Halangan, lod: Lod, jeda: Jeda) {
  const batang = new Batang(), daun = new Kartu(), tempat = [...RUMPUN], dekat = tempat.length, acak = rng(981), kanan = new V(0.707, 0, -0.707), belakang = new V(-0.707, 0, -0.707), atas = new V(0, 1, 0);
  for (let i = 0; i < 26; i++) tempat.push([-24 + (i % 13) * 3.6 + acak() * 1.4, -20.6 - Math.floor(i / 13) * 3.6 - acak() * 1.8, 7.2 + acak() * 2.6]);
  for (let i = 0; i < 9; i++) tempat.push([-19 - acak() * 2.4, -15 + i * 2.9, 6.6 + acak() * 2.4]);
  for (let i = 0; i < tempat.length; i++) {
    const [x, z, h] = tempat[i], rd = rng(540 + i), R = (a: number, b: number) => a + rd() * (b - a), X = W(x), akrab = i < dekat;
    if (B.tepiAir(x, z) < 0.8 || B.dekatJalan(x, z) < 1.1 || (!akrab && diMukaGoa(x, z, 7))) continue;
    pohon.push({ x, z, r: 2.1 }); if (akrab) rintang.tambahBulat(X, z, 0.62);
    // tinggi untuk aturan menyingkir dikurangi: rumpun baru menipis kalau benar-benar menutupi pemain
    const akar: [number, number, number] = [X, z, B.dasar(x, z) + h - 2.2]; daun.akar = batang.akar = akar;
    const n = akrab ? hemat(6, 9) : hemat(4, 6), condong = rd() * 6.28;
    for (let j = 0; j < n; j++) {
      const a = i + j * 2.4 + R(-0.4, 0.4), k = j / n, dx = Math.cos(a), dz = Math.sin(a), px = X + dx * k * 0.52, pz = z + dz * k * 0.52, py = B.dasar(px - B.HX, pz) - 0.2;
      const H = h * (1.04 - k * 0.3) * R(0.8, 1.06), r = (0.06 + 0.0062 * h) * R(0.8, 1.15) * (1 - k * 0.25), kering = rd() < 0.07, umur = rd(), miring = 0.015 + 0.07 * k * R(0.5, 1.3), lengkung = R(0.08, 0.15) + 0.16 * k * R(0.5, 1.2), runduk = R(0.05, 0.1) + lengkung * 0.5;
      const jalur = (t: number) => { const o = H * (miring * t + lengkung * t ** 2.7), l = H * 0.035 * t * t; return new V(px + dx * o + Math.cos(condong) * l, py + H * (t - runduk * t ** 4), pz + dz * o + Math.sin(condong) * l); };
      const rona = kering ? [1.5, 1.12, 0.72] : [0.8 + umur * 0.5, 1.02 + umur * 0.1, 0.86 - umur * 0.22], ayun = Math.min(0.96, H / 8.4), kode = (t: number) => j + ayun * t ** 1.8;
      batang.tambah(jalur, H, (t) => r * (1 - 0.8 * t ** 1.25), (t) => { const g = 0.66 + 0.5 * Math.min(1, t * 4); return [rona[0] * g, rona[1] * g, rona[2] * g]; }, kode, akrab ? hemat(6, 8) : 5, akrab ? hemat(5, 6) : 4, rd());
      if (kering) continue;
      const m = Math.round(H * hemat(0.46, 0.56) + 1.6), keluar = dx * 0.707 - dz * 0.707; let sisi = keluar + R(-0.5, 0.5) > 0 ? 1 : -1;
      for (let q = 0; q < m; q++) {
        const t = Math.min(0.985, 0.44 + 0.56 * ((q + R(0.15, 0.85)) / m) ** 0.82), o = jalur(t), dalam = R(-0.35, 0.35); sisi = -sisi; if (rd() < Math.abs(keluar) * 0.4) sisi = keluar > 0 ? 1 : -1;
        // ranting terpanjang di tengah tajuk; di pucuk memendek dan jatuh searah batangnya
        const s = (0.84 + 0.42 * Math.sin(Math.PI * Math.min(1, (t - 0.34) / 0.74))) * R(0.78, 1.2) * (0.66 + h * 0.05), sudut = R(-0.22, 0.26) + 0.2 * (1 - t) - Math.max(0, t - 0.72) * 2.1, c = Math.cos(sudut) * s, d = Math.sin(sudut) * s;
        const kx = kanan.clone().multiplyScalar(sisi * c).addScaledVector(atas, d), ky = kanan.clone().multiplyScalar(-sisi * d).addScaledVector(atas, c * 0.94).addScaledVector(belakang, s * 0.3);
        const nn = new V(dx * (0.35 + k * 0.5) + kanan.x * sisi * 0.45, 0.5 + t * 0.45, dz * (0.35 + k * 0.5) + kanan.z * sisi * 0.45).normalize(), g = (0.6 + 0.46 * t) * (dalam > 0 ? 0.82 : 1.04) * R(0.88, 1.12), muda = R(0.82, 1.18) + (umur - 0.4) * 0.16;
        daun.tambah(o.addScaledVector(belakang, dalam), kx, ky, nn, [g * muda, g, g * 0.84], [Math.floor(rd() * SEL_RANTING), 0], kode(t));
      }
    }
    // rebung di kaki rumpun
    if (akrab) for (let j = 0, m = Math.floor(rd() * 3); j < m; j++) { const a = rd() * 6.28, l = R(0.6, 0.9), px = X + Math.cos(a) * l, pz = z + Math.sin(a) * l, H = R(0.28, 0.85), py = B.dasar(px - B.HX, pz) - 0.06; batang.tambah((t) => new V(px, py + H * t, pz), H * 2.4, (t) => 0.1 * (1 - t ** 1.6) + 0.004, (t) => [1.25 - t * 0.3, 0.72 + t * 0.4, 0.5], () => 0, 3, 6, rd()); }
    if (i % 10 === 0) await jeda();
  }
  const bayang = berayun(new THREE.MeshDepthMaterial(), false), jala = petakkan(batang.jala(berayun(menyingkir(tembus(bahan(texBambu(true)), true)), true), bayang), 14);
  for (const o of jala.children as THREE.Mesh[]) { o.geometry.computeBoundingSphere(); o.geometry.boundingSphere!.radius += 0.7; } // ruang untuk ayunannya
  grup.add(tanpaPantul(jala, (b) => b.max.z < -8), daun.jala(kartuMaterial(texRanting(), SEL_RANTING, 1, false, true), false, true, lod));
}

/* ---------- tanah ---------- */
/** lukisan tanah hutan; yang curam jadi batu kelabu berlumut dengan rumput menjuntai dari bibirnya. */
export function bahanLereng(map: THREE.Texture, normal: THREE.Texture) {
  const m = new THREE.MeshStandardMaterial({ map, normalMap: normal, normalScale: new THREE.Vector2(0.68, 0.68), roughness: 0.94 }), uTebing = { value: texCadas().map };
  m.onBeforeCompile = (s) => {
    s.uniforms.uTebing = uTebing;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vMw, vMn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvMw = (modelMatrix * vec4(position, 1.0)).xyz; vMn = normal;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      uniform sampler2D uTebing; varying vec3 vMw, vMn;
      float hM(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
      float nM(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hM(i), hM(i + vec2(1, 0)), f.x), mix(hM(i + vec2(0, 1)), hM(i + vec2(1, 1)), f.x), f.y); }`)
      .replace("#include <map_fragment>", `#include <map_fragment>
      { vec3 n_ = normalize(vMn), P = (floor(vMw * 32.0) + 0.5) / 32.0; vec2 u_ = abs(n_.x) > abs(n_.z) ? vMw.zy : vMw.xy; float d1 = nM(P.xz * 2.1 + P.y * 1.7), d2 = nM(vec2((P.x - P.z) * 5.0, P.y * 7.0)), helai = nM(vec2((P.x - P.z) * 10.0, P.y * 2.2)), b = nM(P.xz * 0.45 + 7.0);
        float curam = smoothstep(0.84, 0.66, n_.y + (d2 - 0.5) * 0.14 + (b - 0.5) * 0.16);
        vec3 batu = texture2D(uTebing, u_ * 0.125).rgb * mix(vec3(0.86, 0.88, 0.94), vec3(1.34, 1.31, 1.24), smoothstep(-0.2, 0.6, n_.y + (d1 - 0.5) * 0.4));
        vec3 rumput = mix(vec3(0.060, 0.155, 0.040), vec3(0.27, 0.45, 0.090), floor(clamp(helai * 0.5 + d2 * 0.3 + n_.y * 0.35 - 0.1, 0.0, 1.0) * 5.0) / 5.0);
        batu = mix(batu, rumput, smoothstep(0.50, 0.60, d1 * 0.42 + helai * 0.36 + n_.y * 0.44 + (b - 0.5) * 0.4 - 0.06));
        diffuseColor.rgb = mix(diffuseColor.rgb, batu, curam); diffuseColor.rgb *= 1.0 - 0.45 * smoothstep(-0.46, -0.74, P.y); }`);
  };
  m.customProgramCacheKey = () => "lerengBambu"; return m;
}
/** satu kisi untuk seluruh lereng. Di luar lukisan tanahnya kisi merenggang dan gambarnya dilipat, jadi gunungnya tidak berujung di layar. */
async function tanah(grup: THREE.Group, rintang: Halangan, pohon: Tajuk[], jeda: Jeda) {
  const cat = await catHutan(rintang, pohon, jeda, B), w = B.X1 - B.X0, d = B.Z1 - B.Z0, n = hemat(4, 6), luar = 24, nx = w * n + luar * 2, nz = d * n + luar * 2;
  const g = new THREE.PlaneGeometry(1, 1, nx, nz), { position: p, uv } = g.attributes, jarak = (i: number, L: number) => (i < 0 ? i * 1.5 : i > L * n ? L + (i - L * n) * 1.5 : i / n);
  const lipat = (s: number, k = 3) => k - Math.abs((s % (2 * k)) - k), catDi = (s: number, L: number, k = 3) => (s < 0 ? lipat(-s) : s > L ? L - lipat(s - L, k) : s) / L;
  for (let j = 0; j <= nz; j++) { if (j % 30 === 0) await jeda(); const v = jarak(j - luar, d), z = B.Z0 + v; for (let i = 0; i <= nx; i++) { const u = jarak(i - luar, w), x = B.X0 + u, a = j * (nx + 1) + i; p.setXYZ(a, W(x), B.dasar(x, z), z); uv.setXY(a, catDi(u, w), 1 - catDi(v, d, 1.8)); } }
  g.computeVertexNormals(); kisiHemat(g, nx + 1, nz + 1, hemat(0.04, 0.024));
  const m = new THREE.Mesh(g, bahanLereng(cat.map, cat.normal)); m.castShadow = m.receiveShadow = true;
  grup.add(tanpaPantul(petakkan(m, hemat(10, 16)), (b) => b.max.z < -6)); await jeda();
}

/* ---------- anak kali ---------- */
/** pita air yang turun bertingkat: genangan pendek yang rata, lalu jatuh sambil berbuih. Tepinya mengikuti tanah yang sebenarnya dan berbuih seperti kali besar; di muara pitanya larut ke permukaan kali. */
function anakKali(A: Air) {
  const P = B.ANAK, p: number[] = [], sifat: number[] = [], dalam: number[] = [], id: number[] = [], N = 14, titik: [number, number, number, number, number, number][] = []; let l = 0;
  for (let i = 1; i < P.length; i++) { const [a, b, h] = P[i - 1], [c, d, k] = P[i], L = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(L / 0.14)); for (let q = 0; q < n; q++) { const t = q / n; titik.push([a + (c - a) * t, b + (d - b) * t, h + (k - h) * t, l + L * t, (c - a) / L, (d - b) / L]); } l += L; }
  let arus = 0, s0 = 0; // panjang menurut arus: di jatuhan airnya merenggang, jadi polanya melaju lebih cepat tanpa terlipat
  titik.forEach(([x, z, y, s], i) => {
    // arah dirata-ratakan supaya pitanya tidak patah di belokan
    let u = 0, w = 0; for (let q = -5; q <= 5; q++) { const o = titik[jepit(0, titik.length - 1, i + q)]; u += o[4]; w += o[5]; } const L = Math.hypot(u, w), m = B.muka(y), jatuh = jepit(0, 1, (B.muka(y + 0.05) - B.muka(y - 0.05)) * 7 - 0.3), sesudah = jepit(0, 1, (B.muka(y + 0.16) - m) * 2.2); arus += (s - s0) * (1 - 0.5 * jatuh); s0 = s;
    for (let q = 0; q <= N; q++) { const e = (q / N) * 2 - 1, r = 1.32 * (1 + 0.95 * B.muara(z)), X = x - (w / L) * e * r, Z = z + (u / L) * e * r; p.push(W(X), m + 0.014 + 0.012 * Math.sin(e * 9 + s * 3) * jatuh, Z); sifat.push(e * r, arus, jatuh, sesudah); dalam.push(m - B.dasar(X, Z), 1 - THREE.MathUtils.smoothstep(z, 9.7, 11.5)); }
    if (i) for (let q = 0; q < N; q++) { const a = (i - 1) * (N + 1) + q; id.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("aSifat", new THREE.Float32BufferAttribute(sifat, 4)); g.setAttribute("aDalam", new THREE.Float32BufferAttribute(dalam, 2)); g.setIndex(id);
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { uT: angin.uT, uGel: A.uGel, uSurya: A.uSurya, uDalam: A.uDalam, uDangkal: A.uDangkal },
    vertexShader: "attribute vec4 aSifat; attribute vec2 aDalam; varying vec4 s; varying vec2 vD; void main(){ s = aSifat; vD = aDalam; vec4 a = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * a; }",
    fragmentShader: `varying vec4 s; varying vec2 vD; uniform float uT; uniform sampler2D uGel; uniform vec3 uSurya, uDalam, uDangkal;
      void main(){ vec2 p = (floor(s.xy * 32.0) + 0.5) / 32.0; float j = s.z, st = dot(uSurya, vec3(0.3, 0.5, 0.2));
        float a = texture2D(uGel, vec2(p.x * 0.34 + 0.1, p.y * 0.24 - uT * 0.08)).b, b = texture2D(uGel, vec2(p.x * mix(0.7, 1.2, j) + a * 0.06, p.y * 0.46 - uT * 0.16)).b, r = texture2D(uGel, vec2(p.x * 0.9 - a * 0.08, p.y * 0.7 - uT * 0.19)).a;
        float k = a * 0.44 + b * 0.5 + r * 0.14 + j * 0.05 + s.w * (0.02 + 0.24 * b);
        vec3 c = mix(uDalam * 0.85 + vec3(0.02, 0.05, 0.05), mix(uDangkal, uDalam * 2.0, 0.35) * st * 0.9, smoothstep(0.40, 0.64, k)); c = mix(c, mix(vec3(st), uSurya, 0.3) * vec3(0.95, 1.03, 1.06), smoothstep(0.68, 0.84, k) * 0.9); c += uSurya * smoothstep(0.88, 0.98, k) * 0.3;
        // buih di tepi, menjilat naik turun; di garis tanah airnya menipis sampai hilang
        float tepi = vD.x + (b - 0.5) * 0.10 + 0.015 * sin(uT * 0.9 + s.y * 1.7), buih = (1.0 - smoothstep(0.035, 0.10, tepi)) * (0.55 + 0.45 * r); c = mix(c, mix(vec3(st), uSurya, 0.25) * vec3(0.97, 1.05, 1.1), buih * 0.85);
        gl_FragColor = vec4(c, clamp(0.7 + smoothstep(0.5, 0.8, k) * 0.28 + buih * 0.25, 0.0, 0.97) * smoothstep(-0.03, 0.02, vD.x) * vD.y); }` });
  const jala = new THREE.Mesh(g, m); jala.renderOrder = 1; jala.layers.set(1); return jala;
}

/* ---------- batu ---------- */
/** batu pijak di jalan yang menurun, batu kaki dinding teras, dan batu tepi air. Tiap butir memilih bentuknya menurut jarak. */
function batuan(grup: THREE.Group, lod: Lod) {
  const rd = rng(6501), R = (a: number, b: number) => a + rd() * (b - a), o = new THREE.Object3D(), batu: { m: THREE.Matrix4; c: THREE.Color }[][] = [[], []], pijak: { m: THREE.Matrix4; c: THREE.Color }[] = [], atas = new V(0, 1, 0), nn = new V(), q0 = new THREE.Quaternion();
  const taruh = (x: number, z: number, r: number, tanam = 0.12) => { o.position.set(W(x), B.dasar(x, z) + r * tanam, z); o.rotation.set(R(-0.18, 0.18), rd() * 6.3, R(-0.18, 0.18)); o.scale.set(r * R(1.2, 1.6), r * R(1.0, 1.35), r * R(1.1, 1.45)); o.updateMatrix(); const c = R(0.9, 1.35); batu[batu[0].length > batu[1].length ? 1 : 0].push({ m: o.matrix.clone(), c: new THREE.Color(c, c, c * R(0.94, 1.03)) }); };
  // tepi kali dan anak kali
  for (let i = 0, n = 0; i < 4200 && n < 210; i++) { const x = R(-20, 20), z = R(-20, 17), a = B.tepiAir(x, z); if (a < -0.5 || a > 0.42 || B.dekatJalan(x, z) < 0.15 || Math.hypot(x - B.KINCIR.x, z - B.KINCIR.z) < 1.7 || B.diTitian(x, z) || (z > 8.6 && B.tepiAnak(x, z) < -0.1)) continue; n++; taruh(x, z, 0.13 + rd() ** 2 * 0.52); }
  // ambang batu melintang di tiap jatuhan anak kali
  { let lalu = 1e9; for (let z = -20; z < 9; z += 0.05) { const i = B.ANAK.findIndex((q) => q[1] > z), [a, b] = B.ANAK[i - 1], [c, d] = B.ANAK[i], x = a + ((c - a) * (z - b)) / (d - b), y = B.anak(x, z).y; if (y < lalu - 0.02 && lalu < 1e8 && Math.abs(z - B.KINCIR.z) > 1.7) for (const e of [-1.0, -0.66, -0.2, 0.4, 0.7, 1.05]) if (rd() < 0.62) taruh(x + e + R(-0.1, 0.1), z + R(-0.12, 0.12), R(0.2, 0.36), 0.35); lalu = Math.min(lalu, y); if (y < lalu + 0.02) z += 0.12; } }
  // runtuhan di dinding teras dan kakinya
  for (let i = 0, n = 0; i < 11000 && n < 230; i++) { const x = R(-27, 17), z = R(-10, 8), c = B.curam(x, z); if (c < 0.75 || B.dekatJalan(x, z) < 0.3 || B.tepiAir(x, z) < 0.5 || diMukaGoa(x, z, 2)) continue; n++; taruh(x, z, 0.16 + rd() ** 2 * 0.62, -0.05); }
  for (let i = 0, n = 0; i < 1900 && n < 70; i++) { const x = R(-24, 18), z = R(-19, 18), a = B.dekatJalan(x, z); if (a < 0.1 || a > 1.6 || B.tepiAir(x, z) < 0.5) continue; n++; taruh(x, z, 0.08 + rd() ** 3 * 0.3); }
  batu.forEach((isi, k) => grup.add(lod.sebar([2, 1, 0].map((q) => bongkah(108 + k * 7, 0.72, q)), bahanBatu(), isi)));
  // lempeng pijak: rapat di jalan yang menurun, jarang di jalan yang rata
  let ke = 0; for (const [P, w] of B.JALAN) for (let i = 1; i < P.length; i++) {
    const [a, b, h] = P[i - 1], [c, d, k] = P[i], L = Math.hypot(c - a, d - b), ux = (c - a) / L, uz = (d - b) / L, turun = Math.abs(k - h) / L; if (b < -21) continue;
    for (let q = 0.2; q < L; q += turun > 0.12 ? R(0.46, 0.6) : R(0.9, 1.5)) { ke++; const g = (ke % 2 ? 1 : -1) * R(0.08, 0.36) * w, u = R(0.44, 0.64), x = a + ux * q - uz * g, z = b + uz * q + ux * g, e = 0.2, y = B.dasar(x, z); if (B.diTitian(x, z) || B.tepiAir(x, z) < 0.3) continue;
      nn.set(B.dasar(x - e, z) - B.dasar(x + e, z), 2 * e, B.dasar(x, z - e) - B.dasar(x, z + e)).normalize(); o.position.set(W(x), y + u * 0.02, z); o.quaternion.setFromUnitVectors(atas, nn).multiply(q0.setFromAxisAngle(atas, rd() * 6.3)); o.scale.set(u * R(1.1, 1.45), u * 0.28, u * R(0.85, 1.05)); o.updateMatrix(); const t = R(1.25, 1.6); pijak.push({ m: o.matrix.clone(), c: new THREE.Color(t, t * 0.92, t * 0.78) }); } }
  grup.add(lod.sebar([2, 1, 0].map((q) => bongkah(21, 0.55, q)), alam(new THREE.MeshStandardMaterial({ map: texBatu().map, roughness: 0.95, vertexColors: true }), 0.12, true), pijak));
  // teratai di dua teluk yang tenang
  const pad: THREE.Matrix4[] = []; for (let i = 0; i < 400 && pad.length < 34; i++) { const kiri = i % 2, x = (kiri ? -7 : 6.4) + R(-2.4, 2.4), z = (kiri ? 13.6 : 13.7) + R(-1.2, 1.2); if (B.tepiAir(x, z) > -0.3 || B.tepiAir(x, z) < -1.5) continue; o.position.set(W(x), AIR + 0.02 + pad.length * 0.0005, z); o.rotation.set(-Math.PI / 2, 0, rd() * 6.28); o.scale.setScalar(R(0.3, 0.7)); o.updateMatrix(); pad.push(o.matrix.clone()); }
  const teratai = new THREE.InstancedMesh(new THREE.PlaneGeometry(), new THREE.MeshLambertMaterial({ map: texTeratai(), alphaTest: 0.5 }), pad.length); pad.forEach((m, i) => teratai.setMatrixAt(i, m)); teratai.receiveShadow = true; teratai.layers.set(1); grup.add(teratai);
}

/* ---------- semuanya ---------- */
export async function bangunBambu(rintang: Halangan, lod: Lod, kamera: THREE.PerspectiveCamera, jeda: Jeda) {
  const grup = new THREE.Group(), rumput = new THREE.Group(), pohon: Tajuk[] = [], bangunan = bangunRumah(grup, rintang); await jeda();
  await rumpun(grup, pohon, rintang, lod, jeda);
  const K = kebun(rintang, 9901, (z, x) => B.gelapDepan(x - B.HX, z)), { R } = K, rona = [RONA.hijau, RONA.muda, RONA.zaitun, RONA.kuning, RONA.teduh];
  const kosong = (x: number, z: number, r: number) => !B.diSerambi(x, z) && !diMukaGoa(x, z, r > 0.2 ? 2.4 : 0.75) && !rintang.kotak.some((b) => W(x) > b.x0 - r && W(x) < b.x1 + r && z > b.z0 - r && z < b.z1 + r);
  // rimba di punggung gunung: makin tinggi makin jauh, menutup seluruh cakrawala
  for (let i = 0; i < 34; i++) { const x = -40 + (i % 17) * 5 + R(-1.4, 1.4), z = -27 - Math.floor(i / 17) * 7 + R(-1.6, 1.6); if (B.tepiAir(x, z) < 1.4 || B.dekatJalan(x, z) < 2) continue; tajuk(K, W(x), z, R(8, 12), rona[(i * 3) % 5]); if (i % 12 === 0) await jeda(); }
  // di barat goa tajuknya mundur: dari sana matahari masuk ke muka pahatannya
  for (let i = 0; i < 12; i++) tajuk(K, W(-25 - (i % 3) * 4 + R(-1, 1) - (i > 5 && i < 11 ? 6 : 0)), -18 + i * 2.7, R(7, 10), rona[(i + 1) % 5]);
  for (let i = 0; i < 7; i++) tajuk(K, W(24 + (i % 2) * 4 + R(-1, 1)), -20 + i * 3, R(6, 8.5), rona[(i + 2) % 5]);
  for (const [x, z, h, w] of [[-8.2, -17.9, 7.4, RONA.jingga], [-15.6, -12.4, 6.0, RONA.muda], [13.9, -21.6, 7.0, RONA.hijau], [18.4, -9.0, 4.6, RONA.zaitun], [-17.4, 11.6, 5.2, RONA.hijau], [18.2, -3.6, 3.8, RONA.kuning]] as const) { pohon.push({ x, z, r: h * 0.36 }); K.pohon(W(x), z, h, h * 0.36, w, hemat(80, 105)); }
  await jeda();
  // semak: di dinding teras dan sela-sela, pendek dan tidak pernah menindih jalan
  for (let i = 0, n = 0; i < 7400 && n < hemat(84, 106); i++) { const x = R(-28, 17), z = R(-17, 10.5), c = B.curam(x, z), r = c > 0.7 ? R(0.3, 0.62) : R(0.34, 0.78); if (!kosong(x, z, r * 0.7) || B.dekatJalan(x, z) < r + 0.32 || B.tepiAir(x, z) < r * 0.6 || (c < 0.5 && i % 4)) continue; n++; K.semak(W(x), z, r, rona[n % 5], n % 7 === 0 ? "pink" : n % 9 === 0 ? "putih" : n % 2 ? "runcing" : "daun", false); }
  for (let i = 0, n = 0; i < 1200 && n < hemat(66, 84); i++) { const x = R(-20, 24), z = R(14.4, 28); if (B.tepiAir(x, z) < 0.7 || B.dekatJalan(x, z) < 1.6 || (z < 18.6 && Math.abs(x - 1) < 6)) continue; n++; K.semak(W(x), z, R(0.55, 1.2), rona[n % 5], n % 6 === 0 ? "pink" : "daun", false); }
  // kebun kecil di pekarangan: baris sayur di tanah gembur
  for (const [cx, cz] of [[-12.4, -13.6], [4.4, -1.6], [-5.6, 5.6]]) for (let a = 0; a < 3; a++) for (let b = 0; b < 5; b++) K.helai(W(cx + b * 0.34 - 0.7), cz + a * 0.44, 0.34, b % 5 === 2 ? 7 : 3, [1.0, 1.08, 0.72]);
  await jeda();
  for (let i = 0, n = 0; i < 26000 && n < hemat(3300, 4700); i++) {
    if (i % 1600 === 0) await jeda(); const x = R(-28, 19), z = R(-19.5, 23), d = B.tepiAir(x, z), t = B.dekatJalan(x, z); if (t < 0.02 || d < -0.2 || !kosong(x, z, 0.05)) continue;
    const c = B.curam(x, z); if (c > 1.1 && i % 3) continue; if (B.tepiAnak(x, z) < 0.45 && (B.tepiAnak(x, z) < 0.05 || i % 3)) continue; n++; const pt = 0.5 + 0.5 * Math.sin(x * 0.9 + Math.sin(z * 0.7) * 1.6) * Math.cos(z * 0.8 + x * 0.23), bunga = t < 0.9 && Math.sin(x * 1.8 + z) > 0.4 && i % 6 === 0;
    K.helai(W(x), z, d < 0.4 ? R(0.6, 1.0) : R(0.3, 0.54) * (0.8 + pt * 0.4), d < 0.4 ? (i % 3 ? 8 : 9) : bunga ? (i % 4 ? 6 : 4) : i % 4, [0.84 + pt * 0.12, 0.9 + pt * 0.1, 0.78]);
  }
  const goa = bangunGoa(grup, K, rintang); await jeda();
  const hidup = new THREE.Group(); K.selesai(hidup, rumput, lod);
  if (HP) for (const o of [...hidup.children]) { if (!(o instanceof THREE.Mesh) || !o.geometry.hasAttribute("aAkar")) continue; hidup.remove(o); hidup.add(tanpaPantul(petakkan(o, 12), (b) => b.max.z < -8)); }
  rumput.traverse((o) => o.layers.set(1)); grup.add(hidup, rumput); batuan(grup, lod); await jeda();
  await tanah(grup, rintang, pohon, jeda);
  const air = buatAir(kamera, { nama: "AirBambu", lx: W(-32), lz: 8, lw: 64, lh: 11, dasar: (x, z) => B.dasar(x - B.HX, z), darat: () => false, juram: [W(60), -90], arus: "vec2(-0.40, 0.04)", terjun: false, bidang: [120, 7.6, W(0), 13] });
  grup.add(air.grup, anakKali(air)); return { ...bangunan, grup, air, goa };
}
export type IsiBambu = Awaited<ReturnType<typeof bangunBambu>>;

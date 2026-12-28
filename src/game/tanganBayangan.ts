/** TANGAN BAYANGAN: lengan, telapak, dan lima jari sebagai SATU permukaan utuh, bukan tabung yang ditempel.
 *  Bentuknya dipahat sebagai medan jarak (tulang telapak, buku jari, bantalan, urat, cakar) lalu diberi 28 tulang, sehingga kulitnya menekuk mulus di tiap sendi.
 *  Geraknya: pergelangan menempuh busur, lengan menyusul sebagai rantai pegas, dan tiap jari menutup sendiri-sendiri. */
import * as THREE from "three";
import { PW } from "./derau";

const V = THREE.Vector3; type V3 = THREE.Vector3;
const jepit = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), halus = (a: number, b: number, x: number) => { const t = jepit((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** ruang tangan: +Z arah jari, +Y punggung tangan, pergelangan di titik nol. Panjangnya kira-kira 1,1 dari pergelangan ke ujung jari tengah. */
const N_LENGAN = 12, RUAS_LENGAN = 0.05, N_TULANG = N_LENGAN + 1 + 15, HALUS = 0.0125;

/* ---------- rangka ---------- */
interface Jari { pangkal: V3; q: THREE.Quaternion; L: number[]; r: number[]; /** tekuk saat dipahat; setengah menekuk supaya kulitnya wajar ke dua arah */ diam: number[]; titik: V3[]; arah: V3[]; balik: THREE.Matrix4[] }
const SX = new V(1, 0, 0), bingkaiArah = (z: V3, y: V3) => { const Z = z.clone().normalize(), X = new V().crossVectors(y, Z).normalize(), Y = new V().crossVectors(Z, X); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); };
const putarX = (a: number) => new THREE.Quaternion().setFromAxisAngle(SX, a), putarY = (a: number) => new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), a);
function jari(p: [number, number, number], q: THREE.Quaternion, L: number[], r: number[], diam: number[]): Jari {
  const f: Jari = { pangkal: new V(...p), q, L, r, diam, titik: [], arah: [], balik: [] }; const x = f.pangkal.clone(), k = q.clone();
  for (let i = 0; i < 3; i++) { k.multiply(putarX(diam[i])); f.titik.push(x.clone()); f.arah.push(new V(0, 0, 1).applyQuaternion(k)); f.balik.push(new THREE.Matrix4().compose(x, k, new V(1, 1, 1)).invert()); x.addScaledVector(f.arah[i], L[i]); } f.titik.push(x); return f;
}
const D = [0.24, 0.4, 0.28], JARI: Jari[] = [
  jari([-0.132, 0.002, 0.405], putarY(-0.13), [0.285, 0.21, 0.15], [0.049, 0.039, 0.032, 0.02], D),
  jari([-0.044, 0.014, 0.432], putarY(-0.03), [0.32, 0.24, 0.16], [0.05, 0.04, 0.033, 0.021], D),
  jari([0.045, 0.008, 0.415], putarY(0.07), [0.295, 0.22, 0.155], [0.047, 0.038, 0.031, 0.02], D),
  jari([0.124, -0.012, 0.37], putarY(0.2), [0.235, 0.17, 0.135], [0.041, 0.033, 0.027, 0.017], D),
  jari([-0.078, -0.03, 0.085], bingkaiArah(new V(-0.74, -0.26, 0.64), new V(-0.35, 0.8, 0.1)), [0.21, 0.19, 0.14], [0.066, 0.047, 0.038, 0.022], [0, 0.2, 0.2]),
];

/* ---------- medan jarak ---------- */
const kapsul = (x: number, y: number, z: number, a: V3, b: V3, r1: number, r2: number) => { const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, px = x - a.x, py = y - a.y, pz = z - a.z, h = jepit((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (r1 + (r2 - r1) * h); };
const lebur = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const METAKARPAL = JARI.slice(0, 4).map((f, i) => [new V(f.pangkal.x * 0.42, 0.004, 0.03), f.pangkal.clone().add(new V(0, -0.004, -0.01)), 0.058 - i * 0.002, 0.047 - (i === 3 ? 0.006 : 0)] as const);
const CAKAR = JARI.map((f) => { const y = new V(0, 1, 0).applyMatrix4(new THREE.Matrix4().extractRotation(f.balik[2].clone().invert())), u = f.titik[3], a = f.arah[2]; return [u.clone().addScaledVector(a, -0.05).addScaledVector(y, 0.008), u.clone().addScaledVector(a, 0.055).addScaledVector(y, 0.004), u.clone().addScaledVector(a, 0.15).addScaledVector(y, -0.05)] as const; });
const BUKU = JARI.map((f, i) => { const y = new V(0, 1, 0).applyMatrix4(new THREE.Matrix4().extractRotation(f.balik[1].clone().invert())); return [f.pangkal.clone().add(new V(0, i === 4 ? 0 : 0.014, 0)), f.titik[1].clone().addScaledVector(y, 0.007), f.titik[2].clone().addScaledVector(y, 0.004)] as const; });
const bola = (x: number, y: number, z: number, c: V3, r: number) => Math.hypot(x - c.x, y - c.y, z - c.z) - r;
function jarakJari(i: number, x: number, y: number, z: number) {
  const f = JARI[i], t = f.titik, r = f.r, B = BUKU[i], C = CAKAR[i];
  // tiap ruas menggenting di tengah dan menebal di sendi: itulah yang membuatnya terbaca sebagai tulang di bawah kulit
  let d = kapsul(x, y, z, t[0], t[1], r[0] * 0.92, r[1] * 0.86); d = lebur(d, kapsul(x, y, z, t[1], t[2], r[1] * 0.88, r[2] * 0.86), 0.014); d = lebur(d, kapsul(x, y, z, t[2], t[3], r[2] * 0.92, r[3]), 0.012);
  d = lebur(d, bola(x, y, z, B[1], r[1] * 1.03), 0.026); d = lebur(d, bola(x, y, z, B[2], r[2] * 1.02), 0.02); return lebur(d, Math.min(kapsul(x, y, z, C[0], C[1], r[3] * 0.72, r[3] * 0.62), kapsul(x, y, z, C[1], C[2], r[3] * 0.62, 0.002)), 0.009);
}
const PB = [new V(-0.05, -0.03, 0.17), new V(0.07, -0.032, 0.21), new V(-0.045, -0.035, 0.05), new V(0.085, -0.024, 0.08), new V(0.112, -0.03, 0.29)];
function jarakTelapak(x: number, y: number, z: number) {
  let d = 9; for (const [a, b, p, q] of METAKARPAL) d = lebur(d, kapsul(x, y, z, a, b, p, q), 0.04);
  d = lebur(d, kapsul(x, y, z, PB[0], PB[1], 0.058, 0.055), 0.05); d = lebur(d, kapsul(x, y, z, PB[2], JARI[4].titik[1], 0.066, 0.044), 0.05); d = lebur(d, kapsul(x, y, z, PB[3], PB[4], 0.052, 0.045), 0.045); for (let i = 0; i < 4; i++) d = lebur(d, bola(x, y, z, BUKU[i][0], JARI[i].r[0] * 0.98), 0.03);
  // lengan: pergelangan pipih, otot lengan bawah menggembung, urat memanjang
  const u = Math.atan2(y, x), rl = 0.072 + 0.034 * halus(0.0, -0.12, z) + 0.092 * Math.exp(-(((z + 0.32) / 0.17) ** 2)) + 0.074 * halus(-0.34, -0.6, z) + (0.0065 * Math.sin(u * 5 + z * 7) + 0.005 * Math.sin(u * 3 - z * 11)) * halus(-0.02, -0.14, z), g = 1 + 0.2 * halus(-0.2, 0.03, z), dl = Math.max(Math.hypot(x / g, y * (1 + 0.1 * (g - 1) * 5)) - rl, z - 0.05, -0.615 - z); return lebur(d, dl, 0.07);
}
function jarak(x: number, y: number, z: number) { let j = 9; for (let i = 0; i < 5; i++) j = lebur(j, jarakJari(i, x, y, z), 0.012); return lebur(jarakTelapak(x, y, z), j, 0.034); }
const gradien = (p: V3, o: V3, e = 0.004) => o.set(jarak(p.x + e, p.y, p.z) - jarak(p.x - e, p.y, p.z), jarak(p.x, p.y + e, p.z) - jarak(p.x, p.y - e, p.z), jarak(p.x, p.y, p.z + e) - jarak(p.x, p.y, p.z - e)).normalize();

/* ---------- permukaan + bobot tulang ---------- */
const cetakan = new Map<number, THREE.BufferGeometry>();
/** dipahat sekali saja (kisi halus, kotak yang jauh dari permukaan dilewati), lalu dipakai bersama oleh semua tangan. */
export function geometriTangan(SEL = HALUS) {
  const ada = cetakan.get(SEL); if (ada) return ada; const x0 = -0.47, y0 = -0.62, z0 = -0.64, nx = Math.ceil(0.78 / SEL), ny = Math.ceil(0.9 / SEL), nz = Math.ceil(1.975 / SEL), G = new Float32Array(nx * ny * nz).fill(1), at = (i: number, j: number, k: number) => (k * ny + j) * nx + i, B = 4;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { const c = jarak(x0 + (i + 1.5) * SEL, y0 + (j + 1.5) * SEL, z0 + (k + 1.5) * SEL), jauh = Math.abs(c) > SEL * B * 1.35 + 0.02; for (let c2 = k; c2 < Math.min(nz, k + B); c2++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) G[at(a, b, c2)] = jauh ? c : jarak(x0 + a * SEL, y0 + b * SEL, z0 + c2 * SEL); }
  const nomor = new Int32Array(nx * ny * nz).fill(-1), P: number[] = [], ix: number[] = [], sudut = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], rusuk = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const g = sudut.map((s) => G[at(i + s[0], j + s[1], k + s[2])]); if (g.every((q) => q > 0) || g.every((q) => q <= 0)) continue; let X = 0, Y = 0, Z = 0, n = 0; for (const [a, b] of rusuk) if (g[a] > 0 !== g[b] > 0) { const t = g[a] / (g[a] - g[b]); X += sudut[a][0] + (sudut[b][0] - sudut[a][0]) * t; Y += sudut[a][1] + (sudut[b][1] - sudut[a][1]) * t; Z += sudut[a][2] + (sudut[b][2] - sudut[a][2]) * t; n++; } nomor[at(i, j, k)] = P.length / 3; P.push(x0 + (i + X / n) * SEL, y0 + (j + Y / n) * SEL, z0 + (k + Z / n) * SEL); }
  const muka = (a: number, b: number, c: number, d: number, balik: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (balik) ix.push(a, c, b, b, c, d); else ix.push(a, b, c, b, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = G[at(i, j, k)] > 0, n = (x: number, y: number, z: number) => nomor[at(i - x, j - y, k - z)]; if (a !== G[at(i + 1, j, k)] > 0) muka(n(0, 1, 1), n(0, 0, 1), n(0, 1, 0), n(0, 0, 0), a); if (a !== G[at(i, j + 1, k)] > 0) muka(n(1, 0, 1), n(0, 0, 1), n(1, 0, 0), n(0, 0, 0), !a); if (a !== G[at(i, j, k + 1)] > 0) muka(n(1, 1, 0), n(0, 1, 0), n(1, 0, 0), n(0, 0, 0), a); }
  const n = P.length / 3, Nn = new Float32Array(n * 3), S = new Float32Array(n * 4), I = new Float32Array(n * 4), W = new Float32Array(n * 4), p = new V(), g = new V(), q = new V(), bobot = new Float32Array(N_TULANG);
  for (let i = 0; i < n; i++) {
    p.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); for (let s = 0; s < 2; s++) { gradien(p, g); p.addScaledVector(g, -jarak(p.x, p.y, p.z) * 0.8); } gradien(p, g, 0.006); p.toArray(P, i * 3); g.toArray(Nn, i * 3);
    // celah: gelap di sela jari dan di lipatan telapak
    let ao = 0; for (const e of [0.02, 0.045, 0.09]) ao += jepit(jarak(p.x + g.x * e, p.y + g.y * e, p.z + g.z * e) / e); ao /= 3;
    bobot.fill(0); const dj = JARI.map((_, f) => jarakJari(f, p.x, p.y, p.z)), dekat = Math.min(...dj); let jumlah = 0, ikut = 0, ruas = -1, cakar = 0; const e = dj.map((d) => { const w = Math.exp(-(d - dekat) / 0.009); jumlah += w; return w; });
    JARI.forEach((f, k) => {
      const w = e[k] / jumlah; if (w < 0.02) return; const s = q.subVectors(p, f.titik[0]).dot(f.arah[0]), masuk = k === 4 ? halus(-0.05, 0.1, s) * halus(0.05, -0.01, dj[4]) : halus(-0.05, 0.045, s) * halus(0.05, 0.012, dj[k]); if (masuk <= 0) return;
      const lebar = k === 4 ? 0.042 : 0.036, a = halus(-lebar, lebar, q.subVectors(p, f.titik[1]).dot(g.copy(f.arah[0]).add(f.arah[1]).normalize())), b = halus(-lebar * 0.85, lebar * 0.85, q.subVectors(p, f.titik[2]).dot(g.copy(f.arah[1]).add(f.arah[2]).normalize())), t = w * masuk, m = N_LENGAN + 1 + k * 3; bobot[m] += t * (1 - a); bobot[m + 1] += t * a * (1 - b); bobot[m + 2] += t * a * b; ikut += t;
      if (w > 0.5) { ruas = s < f.L[0] && a < 0.5 ? s / f.L[0] : b < 0.5 ? 1 + q.subVectors(p, f.titik[1]).dot(f.arah[1]) / f.L[1] : 2 + q.subVectors(p, f.titik[2]).dot(f.arah[2]) / f.L[2]; cakar = halus(0.75, 1.05, q.subVectors(p, f.titik[2]).dot(f.arah[2]) / f.L[2]); }
    });
    const sisa = Math.max(0, 1 - ikut), pt = halus(-0.08, 0.05, p.z), t = jepit((p.z + N_LENGAN * RUAS_LENGAN) / RUAS_LENGAN, 0, N_LENGAN - 1), k = Math.min(N_LENGAN - 2, Math.floor(t)); bobot[N_LENGAN] += sisa * pt; bobot[k] += sisa * (1 - pt) * (1 - (t - k)); bobot[k + 1] += sisa * (1 - pt) * (t - k);
    const urut = [...bobot.keys()].sort((a, b) => bobot[b] - bobot[a]).slice(0, 4), tot = urut.reduce((a, b) => a + bobot[b], 0); urut.forEach((b, j) => { I[i * 4 + j] = b; W[i * 4 + j] = bobot[b] / tot; }); S.set([ao, ruas, cakar, ikut], i * 4);
  }
  const badan = new THREE.BufferGeometry(); cetakan.set(SEL, badan); badan.setAttribute("position", new THREE.BufferAttribute(new Float32Array(P), 3)); badan.setAttribute("normal", new THREE.BufferAttribute(Nn, 3)); badan.setAttribute("aS", new THREE.BufferAttribute(S, 4)); badan.setAttribute("aI", new THREE.BufferAttribute(I, 4)); badan.setAttribute("aW", new THREE.BufferAttribute(W, 4)); badan.setIndex(ix); return badan;
}

/* ---------- shader ---------- */
const DERAU = `${PW} float h3(vec3 p){ p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fb(vec3 p){ return n3(p) * 0.55 + n3(p * 2.1 + 3.7) * 0.28 + n3(p * 4.3 + 9.1) * 0.17; } float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }`;
const KULIT = `attribute vec4 aS, aI, aW; uniform mat4 uB[${N_TULANG}]; uniform vec3 uPusat; uniform float uT, uGeser, uSisi, uDepan; varying vec3 vR, vN, vP, vW; varying vec4 vS;
  mat4 tulang(){ return uB[int(aI.x)] * aW.x + uB[int(aI.y)] * aW.y + uB[int(aI.z)] * aW.z + uB[int(aI.w)] * aW.w; }`;
// gambar monster digeser 0,7 ke arah kamera (sprite.ts), jadi bagian tangan yang ada di depannya ikut digeser supaya benar-benar menutupi badannya
const TUTUP = `vec4 m = viewMatrix * vec4(w, 1.0); vP = m.xyz; vW = w; gl_Position = projectionMatrix * m; float dk = dot(w.xz - uPusat.xz, normalize(cameraPosition.xz - uPusat.xz)), g = mix(smoothstep(-0.1, 0.22, dk) * 1.05, 1.05 + max(0.0, -dk), uDepan) * uGeser; vec4 k = projectionMatrix * (m + vec4(0.0, 0.0, g, 0.0)); gl_Position.z = k.z / k.w * gl_Position.w;`;
const VS = `${KULIT} void main(){ vR = position; vS = aS; mat4 b = tulang(); vec3 w = (b * vec4(position, 1.0)).xyz, n = normalize(mat3(b) * normal); vN = n; ${TUTUP} }`;
const FS = `varying vec3 vR, vN, vP, vW; varying vec4 vS; uniform float uT, uA, uAlir, uNyala, uSirna; uniform vec3 uI, uP, uCahaya; uniform vec4 uPintu; ${DERAU}
  float kulit(vec3 r){ float lengan = smoothstep(0.02, -0.1, r.z), serat = n3(vec3(r.x * 34.0, r.y * 34.0, r.z * 5.5)) * 0.65 + n3(vec3(r.x * 70.0, r.y * 70.0, r.z * 9.0)) * 0.35, pori = fb(r * 46.0), kerut = 0.0;
    if (vS.y > -0.5) { float d = min(abs(vS.y - 1.0), abs(vS.y - 2.0)); kerut = (0.5 + 0.5 * sin(vS.y * 74.0 + pori * 3.0)) * smoothstep(0.2, 0.02, d) * 0.6; } return mix(pori * 0.45 + serat * 0.35, serat, lengan) - kerut * 0.55; }
  void main(){ float muka = dot(vW, uPintu.xyz) + uPintu.w; if (muka < 0.0) discard; muka -= uSirna * 4.6; if (muka < 0.42) { muka -= 0.42 * smoothstep(0.2, 0.85, fb(vW * vec3(5.0, 5.0, 2.6) + vec3(0.0, 0.0, uT * 0.9))) * (1.0 - muka / 0.42); if (muka < 0.0) discard; } vec3 R = vR; float butir = ign(gl_FragCoord.xy), pangkal = smoothstep(-0.6, -0.3, R.z + (fb(vec3(R.xy * 14.0, R.z * 9.0 + uT * 1.4)) - 0.5) * 0.3); if (uA * pangkal < butir * 0.98 + 0.01) discard;
    vec3 V = normalize(cameraPosition - vW), N = normalize(vN); if (dot(N, V) < 0.0) N = -N;
    float t = kulit(R) * 0.011; vec3 dx = dFdx(vW), dy = dFdy(vW), a = cross(dy, N), b = cross(N, dx); float det = dot(dx, a); vec3 lereng = sign(det) * (dFdx(t) * a + dFdy(t) * b); N = normalize(max(abs(det), 1e-9) * N - lereng * 1.5);
    float NV = max(dot(N, V), 0.0), ao = vS.x * vS.x; vec3 L = normalize(uCahaya - vW), S = normalize(vec3(0.35, 0.8, 0.5));
    // dasarnya hampir hitam; bentuknya dibaca dari cahaya gerbang di belakang, langit di atas, dan pantulan tanah
    vec3 c = mix(vec3(0.006, 0.005, 0.012), uI * 0.05, 0.6); float atas = max(dot(N, S), 0.0), balik = pw(max(dot(N, L) * 0.5 + 0.5, 0.0), 2.0); c += uI * 0.42 * pw(atas, 1.9) * ao + mix(uI, uP, 0.35) * 0.2 * balik * balik * ao + vec3(0.07, 0.04, 0.018) * pw(max(-N.y, 0.0), 1.5) * ao;
    // urat menyala tipis yang mengalir dari ujung jari ke dalam gerbang
    vec3 q = R * vec3(13.0, 13.0, 2.3); q += (vec3(n3(R * 11.0), n3(R * 11.0 + 5.0), n3(R * 11.0 + 9.0)) - 0.5) * 1.3; float u = abs(n3(q) - 0.5), putus = smoothstep(0.36, 0.62, n3(R * vec3(6.0, 6.0, 5.0) + 2.0)), garis = smoothstep(0.014 + fwidth(u) * 0.7, 0.0, u) * putus, denyut = pw(0.5 + 0.5 * sin(R.z * 8.0 + uT * (2.6 + 7.0 * uAlir)), 3.0), dalam = smoothstep(0.12, 0.0, u) * putus; c += (mix(uI, uP, 0.55) * garis * 1.5 + uI * dalam * 0.12) * (0.16 + denyut * (0.75 + uAlir * 1.2)) * (1.0 - vS.z) * (0.4 + 0.6 * ao);
    // tepi: bibir cahaya tipis, lebih kuat di sisi yang menghadap gerbang
    float f = pw(1.0 - NV, 2.6), arah = 0.4 + 0.6 * smoothstep(-0.5, 0.6, dot(N, L)); c += mix(uI * 1.7, uP * 1.7, f * 0.75) * f * arah * (0.75 + 0.25 * ao) * (1.0 + uNyala);
    // kilap basah di kulit, tajam di cakar
    vec3 H = normalize(S + V), H2 = normalize(L + V); float kk = pw(max(dot(N, H), 0.0), 26.0) * 0.10 + pw(max(dot(N, H2), 0.0), 40.0) * 0.16; c += mix(uI, vec3(1.0), 0.45) * kk * ao; c = mix(c, vec3(0.015, 0.012, 0.02) + mix(uI, uP, 0.6) * (pw(max(dot(N, H), 0.0), 14.0) * 0.8 + f * 1.1 + 0.05), vS.z * 0.9);
    c *= 0.35 + 0.65 * vS.x; c = mix(uI * 0.05, c, smoothstep(-0.58, -0.2, R.z)); c += mix(uI, uP, 0.6) * exp(-muka * 13.0) * 0.75; c += (butir - 0.5) * 0.012; gl_FragColor = vec4(c, 1.0); }`;
/** asap yang menguap dari kulitnya: selubung tipis yang hanyut ke arah gerbang, berbutir satu piksel. */
const VA = `${KULIT} uniform float uLapis; ${DERAU} void main(){ vR = position; vS = aS; mat4 b = tulang(); vec3 n = normalize(mat3(b) * normal), w = (b * vec4(position, 1.0)).xyz; float g0 = fb(vec3(position * 9.0) + vec3(0.0, 0.0, uT * 1.1)); w += (n * (0.012 + 0.05 * g0) + vec3(0.0, 0.055, 0.0) * g0 - normalize(mat3(b) * vec3(0.0, 0.0, 1.0)) * 0.05 * g0) * uLapis * uSisi; vN = n; ${TUTUP} }`;
const FA = `varying vec3 vR, vN, vP, vW; varying vec4 vS; uniform float uT, uA, uLapis, uSirna; uniform vec3 uI, uP; uniform vec4 uPintu; ${DERAU} void main(){ float muka = dot(vW, uPintu.xyz) + uPintu.w; if (muka < 0.0 || muka < uSirna * 4.6) discard; vec3 V = normalize(cameraPosition - vW); float f = 1.0 - abs(dot(normalize(vN), V)), k = fb(vec3(vR.xy * 17.0, vR.z * 11.0 + uT * 1.9) + uLapis * 4.0), a = smoothstep(0.42, 0.78, k + f * 0.22) * (0.34 - uLapis * 0.1) * uA * smoothstep(-0.6, -0.36, vR.z); a *= smoothstep(0.4, 0.92, f); if (a < 0.012) discard; gl_FragColor = vec4(mix(uI * 0.35, mix(uI, uP, 0.35) * 0.9, smoothstep(0.55, 0.85, k)), a); }`;

/* ---------- sikap ---------- */
/** sudut tekuk [pangkal, tengah, ujung] empat jari, lalu jempol, lalu lebar rentangnya. */
export interface Sikap { j: [number, number, number]; i: [number, number, number]; r: number }
export const SIKAP = {
  lemas: { j: [0.3, 0.5, 0.34], i: [0, 0.25, 0.25], r: 0.6 }, cakar: { j: [-0.32, 0.72, 0.6], i: [-0.38, 0.25, 0.42], r: 1.9 }, pegang: { j: [0.34, 0.52, 0.4], i: [0.18, 0.4, 0.4], r: 0.85 }, remas: { j: [0.52, 0.78, 0.56], i: [0.32, 0.6, 0.5], r: 0.5 },
  bibir: { j: [0.1, 0.42, 0.72], i: [-0.1, 0.3, 0.4], r: 1.1 }, kurung: { j: [1.0, 1.1, 0.75], i: [0.5, 0.65, 0.5], r: 0.9 }, kepal: { j: [1.25, 1.45, 0.85], i: [0.65, 0.8, 0.6], r: 0.1 },
} satisfies Record<string, Sikap>;

/** letak pergelangan di dunia, arah jari, dan arah yang dihadapi telapak. */
export interface Letak { p: V3; jari: V3; telapak: V3 }
const kerangka = (l: Letak, o: THREE.Quaternion) => { const z = l.jari.clone().normalize(), y = l.telapak.clone().negate(); y.addScaledVector(z, -y.dot(z)).normalize(); return o.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V().crossVectors(y, z), y, z)); };

/** laju putar pergelangan paling cepat, radian per detik */
const LAJU_PUTAR = 13;
export class Lengan {
  grup = new THREE.Group(); p = new V(); q = new THREE.Quaternion(); /** titik keluar dari gerbang */ bahu = new V(); arahBahu = new V(0, 0, 1); /** 0 lengkung bebas, 1 lurus menegang */ tegang = 0; gemetar = 0; liuk = 1; hidup = false; /** menyusut bersama mangsanya saat ditelan */ skala = 1; /** "lepas" = sedang tidak memegang apa-apa */ jari?: "lepas"; fase = Math.random() * 20; T = 0;
  sikap: Sikap = SIKAP.lemas; /** jeda antarjari saat berganti sikap, detik */ deret = 0.035; kaku = 260; private sejak = 9; private asal: Sikap = SIKAP.lemas; private tekuk = JARI.map((_, i) => (i === 4 ? [...SIKAP.lemas.i] : [...SIKAP.lemas.j])); private laju = JARI.map(() => [0, 0, 0]);
  private titik = Array.from({ length: N_LENGAN }, () => new V()); private garis = Array.from({ length: N_LENGAN }, () => new V()); private gerak = Array.from({ length: N_LENGAN }, () => new V()); private segar = true; private rentang = JARI.map(() => 0); private vRentang = JARI.map(() => 0); private B = Array.from({ length: N_TULANG }, () => new THREE.Matrix4()); u; private letak?: () => Letak; private jalan?: { p: V3; q: THREE.Quaternion; t: number; dur: number; e: (k: number) => number; busur: V3; ke: () => Letak; res: () => void };
  constructor(readonly besar: number, /** -1 = tangan kiri */ readonly sisi: 1 | -1, bersama: { uT: { value: number }; uPusat: { value: V3 }; uCahaya: { value: V3 }; uI: { value: THREE.Color }; uP: { value: THREE.Color }; uAlir: { value: number }; uPintu: { value: THREE.Vector4 }; uSirna: { value: number } }) {
    const g = geometriTangan(), u = (this.u = { ...bersama, uB: { value: this.B }, uA: { value: 1 }, uNyala: { value: 0 }, uGeser: { value: 1 }, /** 1 = seluruh lengannya di depan badan mangsa, 0 = hanya bagian yang memang di depan */ uDepan: { value: 0 }, uSisi: { value: besar } }), hadap = sisi < 0 ? THREE.BackSide : THREE.FrontSide;
    const a = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, side: hadap })); a.renderOrder = 5; this.grup.add(a);
    for (const l of [1, 2]) { const m = new THREE.Mesh(geometriTangan(0.021), new THREE.ShaderMaterial({ uniforms: { ...u, uLapis: { value: l } }, vertexShader: VA, fragmentShader: FA, transparent: true, depthWrite: false, side: hadap })); m.renderOrder = 6; this.grup.add(m); }
    this.grup.children.forEach((o) => (o.frustumCulled = false)); this.grup.visible = false;
  }
  /** muncul langsung di satu letak, lengannya sudah terulur. */
  taruh(ke: () => Letak) { const l = ke(); this.p.copy(l.p); kerangka(l, this.q); this.letak = ke; this.jalan = undefined; this.hidup = true; this.segar = true; }
  /** kameranya baru berpindah: lengan langsung mapan di lengkungnya, tanpa sisa ayunan dari gambar sebelumnya. */
  mapan() { if (this.letak && !this.jalan) { const l = this.letak(); this.p.copy(l.p); kerangka(l, this.q); } this.segar = true; }
  /** pergelangan menempuh busur ke tujuan yang boleh bergerak; `e` boleh melampaui 0..1 (ancang-ancang dan kebablasan). */
  ke(tuju: () => Letak, dur: number, e: (k: number) => number, busur = new V()) { return new Promise<void>((res) => { this.jalan?.res(); this.jalan = { p: this.p.clone(), q: this.q.clone(), t: 0, dur, e, busur, ke: tuju, res }; this.letak = tuju; this.hidup = true; }); }
  ganti(s: Sikap, deret = 0.035, kaku = 260) { this.asal = this.sikap; this.sikap = s; this.sejak = 0; this.deret = deret; this.kaku = kaku; }
  update(dt: number) {
    this.grup.visible = this.hidup && this.u.uA.value > 0.01; if (!this.grup.visible || dt <= 0) return; this.T += dt; this.sejak += dt; const T = this.T + this.fase, S = this.besar * this.skala;
    if (this.letak) { const l = this.letak(), q = kerangka(l, new THREE.Quaternion()), J = this.jalan; if (J) { J.t += dt; const k = Math.min(1, J.t / J.dur), e = J.e(k), b = Math.sin(jepit(e) * Math.PI); this.p.lerpVectors(J.p, l.p, e).addScaledVector(J.busur, b); this.q.rotateTowards(q.slerpQuaternions(J.q, q.clone(), halus(0.06, 0.9, k)), LAJU_PUTAR * dt); if (k >= 1) { this.jalan = undefined; J.res(); } } else { this.p.copy(l.p); this.q.rotateTowards(this.q.clone().slerp(q, 1 - Math.exp(-14 * dt)), LAJU_PUTAR * dt); } }
    const g = this.gemetar, W = this.p.clone().add(new V(Math.sin(T * 1.7) + 0.5 * Math.sin(T * 3.1 + 1), Math.sin(T * 2.1 + 2) + 0.5 * Math.sin(T * 3.7), Math.sin(T * 1.3)).multiplyScalar(0.018 * S * this.liuk)).add(new V(Math.sin(T * 47), Math.sin(T * 53 + 1), Math.sin(T * 41 + 2)).multiplyScalar(0.016 * S * g)), Q = this.q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(T * 1.9) * 0.06 * this.liuk + Math.sin(T * 44) * 0.03 * g, Math.sin(T * 1.4 + 1) * 0.05 * this.liuk, Math.sin(T * 1.6 + 2) * 0.06 * this.liuk)));
    const F = new V(0, 0, 1).applyQuaternion(Q), U = new V(0, 1, 0).applyQuaternion(Q), t = new V(), x = new V(), a = new V(), b = new V(), m = new THREE.Matrix4(), n = Math.max(1, Math.min(8, Math.ceil(dt * 120))), d = dt / n;
    // lengan: kurva yang keluar lurus dari gerbang dan masuk searah pergelangan, jadi pergelangannya tidak pernah patah
    const L = this.bahu.distanceTo(W), lurus = 1 - this.tegang * 0.75, c1 = this.bahu.clone().addScaledVector(this.arahBahu, L * 0.42 * lurus), akhir = W.clone().addScaledVector(F, -RUAS_LENGAN * S), c2 = akhir.clone().addScaledVector(F, -Math.max(0.3 * S, L * 0.4 * lurus)); if (this.tegang > 0) c2.lerp(akhir.clone().lerp(this.bahu, 0.3), this.tegang * 0.7);
    // ayunannya dihitung sebagai simpangan dari lengkung itu, lalu diratakan antarruas dan dinolkan di kedua ujung: lengannya boleh terlambat, tapi tidak pernah patah
    const O = this.titik, M = N_LENGAN - 1, batas = 0.3 * S + 0.1 * L; this.garis.forEach((p, i) => { const s = i / M, r = 1 - s; p.copy(this.bahu).multiplyScalar(r * r * r).addScaledVector(c1, 3 * r * r * s).addScaledVector(c2, 3 * r * s * s).addScaledVector(akhir, s * s * s); const w = Math.sin(s * Math.PI) * Math.min(0.07 * S, 0.04 * L) * this.liuk * lurus; p.x += Math.sin(s * 5 - T * 2.2) * w; p.y += Math.cos(s * 4 - T * 1.8) * w;
      if (this.segar || i === 0 || i >= M - 1) { O[i].copy(p); this.gerak[i].set(0, 0, 0); return; } const k = 240 + 700 * s * s + 900 * this.tegang, D2 = 2 * Math.sqrt(k) * 0.5; for (let z = 0; z < n; z++) { this.gerak[i].addScaledVector(x.subVectors(p, O[i]), k * d).multiplyScalar(Math.exp(-D2 * d)); O[i].addScaledVector(this.gerak[i], d); } }); this.segar = false;
    const P = this.garis, simpang = P.map((p, i) => O[i].clone().sub(p).clampLength(0, batas)); for (let z = 0; z < 3; z++) for (let i = 1; i < M - 1; i++) simpang[i].lerp(x.addVectors(simpang[i - 1], simpang[i + 1]).multiplyScalar(0.5), 0.6); simpang.forEach((o, i) => { const s = i / M; P[i].addScaledVector(o, halus(0, 0.3, s) * halus(1, 0.7, s)); });
    // bingkai tiap ruas dihitung mundur dari pergelangan, jadi pelintirannya menyebar rata di sepanjang lengan
    const naik = U.clone(); for (let i = N_LENGAN - 1; i >= 0; i--) { t.subVectors(i === N_LENGAN - 1 ? W : P[i + 1], i ? P[i - 1] : this.bahu); if (t.lengthSq() < 1e-8) t.copy(F); const jarakR = (i === N_LENGAN - 1 ? W : P[i + 1]).distanceTo(P[i]); t.normalize(); naik.addScaledVector(t, -naik.dot(t)).normalize(); a.crossVectors(naik, t); const kurus = S * jepit(Math.pow((RUAS_LENGAN * S) / Math.max(1e-3, jarakR), 0.1), 0.88, 1.06), pjg = i === N_LENGAN - 1 ? S : jarakR / RUAS_LENGAN, tebal = i > N_LENGAN - 3 ? S : kurus; this.B[i].makeBasis(a.clone().multiplyScalar(tebal * this.sisi), naik.clone().multiplyScalar(tebal), t.clone().multiplyScalar(pjg)).setPosition(P[i]).multiply(m.makeTranslation(0, 0, (N_LENGAN - i) * RUAS_LENGAN)); }
    const tangan = new THREE.Matrix4().compose(W, Q, new V(S * this.sisi, S, S)); this.B[N_LENGAN].copy(tangan);
    JARI.forEach((f, k) => {
      const ibu = k === 4, urut = ibu ? 4.4 : this.deret >= 0 ? 3 - k : k, mulai = this.sejak > urut * Math.abs(this.deret), s = mulai ? this.sikap : this.asal, mau = ibu ? s.i : s.j, y = this.tekuk[k], v = this.laju[k];
      for (let z = 0; z < n; z++) { this.vRentang[k] = (this.vRentang[k] + (((ibu ? 1 : s.r) - 1) * [-0.09, -0.025, 0.05, 0.13, 0][k] - this.rentang[k]) * 220 * d) * Math.exp(-20 * d); this.rentang[k] += this.vRentang[k] * d; }
      const q = f.q.clone(); if (!ibu) q.premultiply(putarY(this.rentang[k])); const p = f.pangkal.clone(); for (let r = 0; r < 3; r++) { const K = this.kaku * (1 - 0.2 * r), hidup = (0.05 * Math.sin(T * (1.3 + k * 0.23) + k * 1.9 + r) + 0.025 * Math.sin(T * 3.3 + k * 2.3)) * this.liuk + Math.sin(T * 39 + k * 2 + r) * 0.035 * g; for (let z = 0; z < n; z++) { v[r] += (mau[r] + hidup - y[r]) * K * d; v[r] *= Math.exp(-2 * Math.sqrt(K) * 0.56 * d); y[r] += v[r] * d; } q.multiply(putarX(jepit(y[r], -0.6, 1.7))); this.B[N_LENGAN + 1 + k * 3 + r].compose(p, q, new V(1, 1, 1)).multiply(f.balik[r]).premultiply(tangan); p.add(new V(0, 0, f.L[r]).applyQuaternion(q)); }
    });
  }
  /** ujung jari ke-i di dunia (untuk percikan dan goresan). */
  ujung(i: number, o = new V()) { return o.copy(JARI[i].titik[3]).applyMatrix4(this.B[N_LENGAN + 1 + i * 3 + 2]); }
  punggung(o = new V()) { return o.set(0, 0.03, 0.3).applyMatrix4(this.B[N_LENGAN]); }
}
/** sekumpulan tangan yang berbagi warna, waktu, dan mangsa. */
export class TanganBayangan {
  grup = new THREE.Group(); isi: Lengan[] = []; b = { uT: { value: 0 }, uPusat: { value: new V() }, uCahaya: { value: new V() }, uI: { value: new THREE.Color() }, uP: { value: new THREE.Color() }, uAlir: { value: 0 }, /** bidang muka gerbang: apa pun di baliknya tidak digambar */ uPintu: { value: new THREE.Vector4(0, 0, 0, 1) }, /** 0..1: lengannya terurai jadi asap, dari gerbang ke ujung jari */ uSirna: { value: 0 } };
  constructor(inti: THREE.ColorRepresentation, panas: THREE.ColorRepresentation) { this.b.uI.value.set(inti); this.b.uP.value.set(panas); }
  tambah(besar: number, sisi: 1 | -1) { const l = new Lengan(besar, sisi, this.b); this.isi.push(l); this.grup.add(l.grup); return l; }
  update(dt: number) { this.b.uT.value += dt; for (const l of this.isi) l.update(dt); }
}

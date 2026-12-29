/**
 * AIR YANG PERGI: babak pertama sesudah Batu Tirta. Berjalan sendiri saat pemain menemui Kang Wiji membawa batunya. Bisa dilewati; sawahnya tetap kering sesudahnya.
 *  1. kabar baik: Batu Tirta ditunjukkan.
 *  2. hening: air surut undakan demi undakan, dari petak paling atas, seirama denyut batunya.
 *  3. jejak basah menyala di jalan, dan Raden Surya datang mengikutinya.
 *  4. pasak yang tercabut: apa arti Batu Sapta sebenarnya.
 *  5. airnya terdengar turun ke bawah Desa Bambu.
 */
import * as THREE from "three";
import { ease, rnd, v } from "../panggung";
import type { Actor } from "../sprite";
import { finish } from "../textures";
import { BatuSapta } from "../tokoh/sapta";
import type { P2 } from "./denah";
import * as L from "./denahLembah";
import { babak, jaga } from "./kiWana";
import { PERGI as T } from "./naskahAir";
import type { Peta } from "./peta";
import { SAPTA } from "./sapta";

const Y = (x: number, z: number, naik = 0) => v(L.HX + x, L.tinggi(x, z) + naik, z), lembut = (k: number) => k * k * (3 - 2 * k);
const KE = SAPTA.findIndex((b) => b.id === "tirta"), TIRTA = SAPTA[KE], BIRU = ["#ffffff", "#c8ecff", TIRTA.warna];
/** tempat berdiri di tikungan: pemain, peliharaannya, dan Raden Surya di jalan sebelah atas. */
const PET: P2 = [-8.9, 5.5], RADEN: P2 = [-5.75, 3.62];
/** di sebelah kanan Kang Wiji pada layar, supaya tidak ada yang saling menutupi. */
export const TAMU: P2 = [-7.3, 4.35];
/** jalan yang dilalui Raden Surya, dari ujung jembatan. */
const DATANG: P2[] = [[-2.4, 1.85], [-4.0, 2.85], [-4.9, 3.3], RADEN];

/** dipanggil Lembah begitu pemain mendekati Kang Wiji. */
export function airPergi(P: Peta) {
  P.berhenti(); P.g.store.set({ bars: true, lewati: true, ajak: null, ajakan: null, tempat: null, tugas: null, papan: false });
  P.lembah.orang[0].sibuk = true; const A = babak(P); P.penutup = () => selesai(P, true); return jaga(adegan(P, A));
}
function selesai(P: Peta, lompat: boolean) {
  const { g, pemain: p, pet, lembah: Z } = P, S = g.store; P.adegan++; P.penutup = undefined; P.selesaiBicara(); g.rumble(0); p.speed = 1; p.play("idle"); g.sound.peta(true);
  if (lompat) { g.flash("#dfeaf0", 0.7, 0.6); const t = Y(...TAMU); p.pos.copy(t); p.lantai = t.y; p.facing = 0.8; const q = Y(...PET); pet.pasang(q.x, q.z, p.pos); P.lompatKamera(); }
  pet.diatur = false; Z.kembali(); S.set({ bars: false, lewati: false, tempat: null, narasi: null }); P.lepas(); P.misi.catat("surut"); if (lompat) Z.samakan();
}

/** telapak kaki basah: dua keping piksel (tapak dan tumit), menyala biru saat `uNyala` melewatinya. */
function jejakBasah(jalan: P2[]) {
  const w = 8, h = 16, d = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = (x - 3.5) / 3.1, tapak = X * X + ((y - 10.5) / 5) ** 2 < 1, tumit = (X * 1.25) ** 2 + ((y - 2.6) / 2.4) ** 2 < 1; d.set([255, 255, 255, tapak || tumit ? 255 : 0], (y * w + x) * 4); }
  const map = finish(w, h, d, false, false), titik: { p: THREE.Vector3; a: number }[] = []; let sisa = 0, kiri = 1;
  for (let i = 1; i < jalan.length; i++) { const [a, b] = jalan[i - 1], [c, e] = jalan[i], P = Math.hypot(c - a, e - b), ux = (c - a) / P, uz = (e - b) / P; let q = sisa; for (; q < P; q += 0.34) { kiri = -kiri; titik.push({ p: Y(a + ux * q - uz * 0.11 * kiri, b + uz * q + ux * 0.11 * kiri, 0.07), a: Math.atan2(ux, uz) }); } sisa = q - P; }
  const g = new THREE.PlaneGeometry(0.17, 0.32).rotateX(-Math.PI / 2).rotateY(Math.PI), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: map }, uNyala: { value: 0 }, uT: { value: 0 } },
    vertexShader: "attribute float aKe; varying vec2 u; varying float k; void main(){ u = uv; k = aKe; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec2 u; varying float k; uniform sampler2D map; uniform float uNyala, uT; void main(){ if (texture2D(map, u).a < 0.5) discard; float t = (uNyala * 1.25 - k) * 6.0, muncul = clamp(t, 0.0, 1.0); if (muncul <= 0.0) discard; float kilat = exp(-max(t - 1.0, 0.0) * 1.4); gl_FragColor = vec4(mix(vec3(0.20, 0.62, 1.05), vec3(1.6, 2.1, 2.4), kilat) * (0.85 + 0.15 * sin(uT * 3.0 + k * 20.0)), muncul * (0.62 + 0.3 * kilat)); }" });
  const o = new THREE.InstancedMesh(g, m, titik.length), O = new THREE.Object3D(), ke = new Float32Array(titik.length); titik.forEach((t, i) => { O.position.copy(t.p); O.rotation.set(0, t.a, 0); O.updateMatrix(); o.setMatrixAt(i, O.matrix); ke[i] = i / titik.length; }); g.setAttribute("aKe", new THREE.InstancedBufferAttribute(ke, 1)); o.frustumCulled = false;
  return { o, u: m.uniforms, buang: () => { g.dispose(); m.dispose(); map.dispose(); o.dispose(); } };
}

async function adegan(P: Peta, A: ReturnType<typeof babak>) {
  const { g, S, F, p, sah, diam, tunggu, gerak, ucap } = A, Z = P.lembah, pet = P.pet, n = Z.orang[0].a, r = Z.raden.a, kisah = (t: string | null) => S.set({ narasi: t });
  const rupa = new BatuSapta(g.renderer), batu = rupa.batu(KE), R = { naik: 0, denyut: 0, simpan: 0 }, jejak = jejakBasah([[0, -0.9], [-1.0, 1.0], ...DATANG, TAMU]); let ada = true;
  P.scene.add(batu, jejak.o); batu.visible = false; rupa.tampil(0);
  const susuri = async (a: Actor, titik: P2[], laju: number) => { const m = a.punya("jelajah") ? "jelajah" : "walk"; a.play(m); a.speed = P.tempo(m, laju); let lalu = a.fase; for (const [bx, bz] of titik) { const ax = a.pos.x, az = a.pos.z, X = L.HX + bx, J = Math.hypot(X - ax, bz - az), w = Math.atan2(X - ax, bz - az); if (J < 0.03) continue; await tunggu(gerak(J / laju, (k) => { a.pos.set(ax + (X - ax) * k, 0, az + (bz - az) * k); a.pos.y = a.lantai = L.tinggi(a.pos.x - L.HX, a.pos.z); a.facing += Math.atan2(Math.sin(w - a.facing), Math.cos(w - a.facing)) * 0.16; const f = a.fase; if (f < lalu || (lalu < 0.5 && f >= 0.5)) g.sound.play("langkah-tanah", 0.6); lalu = f; })); } a.speed = 1; a.play("idle"); };
  /** satu undakan mengering. */
  const surut = (k: number[], dur: number) => { const a = [...Z.kering]; return gerak(dur, (q) => { for (const i of k) Z.kering[i] = a[i] + (1 - a[i]) * q; }, lembut); };
  const denyut = (kuat = 1) => { g.sound.play("detak", kuat); void gerak(0.75, (k) => (R.denyut = Math.sin(k * Math.PI) * kuat)); F.glow(() => batu.position, TIRTA.warna, 1.1 * kuat, 0.8, 1.1, 0.6); };
  try {
    /* --- 1. kabar baik --- */
    const berdua = { f: () => p.pos.clone().lerp(n.pos, 0.5).add(v(0.1, 1.25, 0)), h: 8.6, el: 18, az: 45 };
    void P.hadapkan(n, p.pos, 0.4); void A.kamera(null, berdua, 2.0); { const [x, z] = Y(...TAMU).toArray().filter((_, i) => i !== 1); await A.jalan([...P.rintang.jalur(p.pos.x, p.pos.z, x, z), [x, z]], 2.4); }
    { const q = Y(...PET); pet.pasang(q.x, q.z, p.pos); } void P.hadapkan(n, p.pos, 0.3); await tunggu(P.hadapkan(p, n.pos, 0.3)); await ucap(n, T.sapa); await ucap(p, T.lapor);
    const tangan = p.at(0.3, 1.05), pamer = p.pos.clone().lerp(n.pos, 0.5).add(v(0.1, 1.95, 0.1)); batu.visible = true; g.sound.play("whoosh", 0.6);
    void g.tween(400, () => { if (!ada || !sah()) { batu.visible = jejak.o.visible = false; return; } const w = g.time; rupa.putar[KE] = (1 - R.naik) * 6 + R.simpan * 6; rupa.tampil(w); jejak.u.uT.value = w; batu.position.lerpVectors(tangan, pamer, R.naik * (1 - R.simpan)); batu.position.y += Math.sin(w * 1.8) * 0.05 * R.naik; batu.scale.setScalar(Math.max(1e-3, Math.min(1, R.naik * 3) * (0.86 + 0.22 * R.denyut) * (1 - R.simpan))); });
    void A.kamera(null, { f: pamer.clone().add(v(0, -0.55, 0)), h: 7.2, el: 15, az: 45 }, 1.4); await tunggu(gerak(0.9, (k) => (R.naik = k), ease.out)); g.sound.play("aksara", 1); F.sparks(pamer, 18, 2.6, BIRU); F.light(() => batu.position, TIRTA.warna, 6, 60, { dist: 5 }); await diam(0.5); for (const t of T.kagum) await ucap(n, t);

    /* --- 2. hening --- */
    g.sound.petaRedam(); void gerak(2.4, (k) => (Z.murung = 0.55 * k), lembut); await diam(1.1); await ucap(n, T.sepi); await ucap(p, T.dengar); void P.kaget(pet.a); void P.hadapkan(n, Y(-3.4, 0.5), 0.5); void P.hadapkan(p, Y(-3.4, 0.5), 0.5);
    void A.kamera(null, { f: Y(-4.6, 1.4, 0.7), h: 11, el: 26, az: 40 }, 2.4); await diam(1.5); denyut(); g.sound.play("sedot"); g.shake(0.12); await tunggu(surut([6, 7], 2.0)); await ucap(n, T.surut[0]);
    void A.kamera(null, { f: Y(-8.4, 3.2, 0.7), h: 11.5, el: 25, az: 45 }, 2.4); denyut(); g.sound.play("sedot"); await tunggu(surut([4, 5], 2.2)); await ucap(n, T.surut[1]);
    // yang bawah habis sekaligus: kamera menjauh sampai seluruh bukit terlihat
    void A.kamera(null, { f: Y(-5.6, 7.4, 0.6), h: 19, el: 29, az: 45 }, 4.4); denyut(1.2); g.sound.play("sedot"); g.sound.play("rumble", 1.6); void gerak(3.2, (k) => g.rumble(0.16 * Math.sin(k * Math.PI))); void surut([1, 2, 3], 3.0); void gerak(3.4, (k) => { Z.layu = 0.8 * k; Z.murung = 0.55 + 0.35 * k; }, lembut);
    for (let i = 0; i < 12; i++) { const x = rnd(-13, 3), z = rnd(0, 12), q = L.sawah(x, z); if (q) F.emit({ n: 5, pos: v(L.HX + x, q.muka + 0.1, z), spread: 0.4, dir: v(0.2, 1, 0), cone: 0.6, speed: [0.2, 0.6], life: [1.0, 1.8], size: [0.25, 0.7], colors: ["#d8c39a", "#b89a6c"], kind: "puff", add: false, alpha: 0.22 }); await diam(0.26); } g.rumble(0);
    await ucap(n, T.surut[2]); void A.kamera(null, { f: () => batu.position.clone().add(v(0, -0.55, 0)), h: 7.4, el: 16, az: 45 }, 1.8); void P.hadapkan(p, batu.position, 0.5); void P.hadapkan(n, p.pos, 0.6); await diam(0.7); denyut(); await diam(0.9); denyut(); await ucap(p, T.denyut);

    /* --- 3. jejak basah --- */
    const awal = Y(-1.2, 1.2); r.pos.copy(awal); r.lantai = awal.y; r.facing = -0.8; r.visible = true; r.play("idle"); g.sound.play("gumam", 1); void gerak(4.2, (k) => (jejak.u.uNyala.value = k));
    void A.kamera({ f: Y(-0.6, 0.2, 0.7), h: 9.6, el: 24, az: 45 }, { f: Y(-3.6, 2.9, 1.0), h: 9.8, el: 20, az: 45 }, 4.0); await diam(1.3); void P.hadapkan(p, Y(...RADEN), 0.4); void P.hadapkan(n, Y(...RADEN), 0.4); const tiba = susuri(r, DATANG.slice(0, 2), 1.5); await diam(0.9); kisah(T.larang); await tunggu(tiba); kisah(null);
    void A.kamera(null, { f: () => p.pos.clone().lerp(r.pos, 0.5).add(v(0, 1.25, 0)), h: 9.2, el: 18, az: 45 }, 2.4); await susuri(r, DATANG.slice(2), 1.4); await tunggu(P.hadapkan(r, p.pos, 0.3)); await ucap(r, T.jejak[0]); g.sound.play("tatap", 0.8); await ucap(r, T.jejak[1]);
    S.set({ tempat: { nama: "Raden Surya", sub: "Penjaga mata air lereng Arga" } }); if (r.punya("idleKhas")) r.play("idleKhas"); await diam(2.6); S.set({ tempat: null }); await ucap(r, T.kenal);

    /* --- 4. pasak --- */
    await tunggu(P.hadapkan(p, r.pos, 0.3)); await ucap(p, T.aku); void P.hadapkan(n, r.pos, 0.3); await ucap(n, T.bela); await ucap(r, T.bukan[0]); void A.kamera(null, { f: () => batu.position.clone().add(v(0, -0.45, 0)), h: 7.6, el: 14, az: 45 }, 1.8); denyut(); await ucap(r, T.bukan[1]); await ucap(p, T.kembali); await ucap(r, T.tidak[0]);

    /* --- 5. ke bawah --- */
    void A.kamera(null, { f: () => r.pos.clone().lerp(p.pos, 0.3).add(v(0, 1.0, 0)), h: 7.8, el: 18, az: 45 }, 1.6); await ucap(r, T.tidak[1]); g.sound.petaRedam(); r.play(r.punya("brace") ? "brace" : "idle"); await diam(0.8); for (let i = 0; i < 3; i++) { g.sound.play("cap"); g.sound.play("rumble", 0.5); g.shake(0.05); denyut(0.6); await diam(0.55); }
    { // gemericik di bawah tanah: cahaya biru menyusuri jalan sampai ke hilir
      const jalur = new THREE.CatmullRomCurve3([TAMU, [-8.6, 5.2], [-9.0, 6.2], [-8.2, 7.7], [-5.2, 8.9], [-1.8, 9.6], [0.6, 11.1], [1.0, 13.0], [0.2, 15.2], [L.HILIR.x, L.HILIR.z]].map(([x, z]) => Y(x, z, 0.14))), q = jalur.getPoint(0); let jalan = true; g.sound.play("sedot"); F.light(() => q, TIRTA.warna, 9, 5.4, { dist: 5 }); F.glow(() => q, TIRTA.warna, 0.9, 5.2, 1.2, 0.05);
      void g.tween(5.4, () => { if (jalan && sah()) F.emit({ n: 4, pos: q, spread: [0.2, 0.03, 0.2], dir: v(0, 1, 0), cone: 0.7, speed: [0.1, 0.7], life: [0.7, 1.7], size: [0.12, 0.03], colors: BIRU, gain: 2 }); }); void A.kamera(null, { f: () => q.clone().add(v(0, 0.7, 0)), h: 11.5, el: 24, az: 45 }, 1.4);
      await tunggu(gerak(4.6, (k) => { q.copy(jalur.getPoint(k)); q.y = L.tinggi(q.x - L.HX, q.z) + 0.14; }, ease.io)); jalan = false; g.sound.play("cipratan", 0.8); await diam(0.6); }
    kisah(T.turun); await diam(2.6); kisah(null); r.play("idle"); void A.kamera(null, { f: () => p.pos.clone().lerp(r.pos, 0.45).add(v(-0.1, 1.2, 0.1)), h: 9, el: 18, az: 45 }, 2.0); await diam(1.2); void gerak(2, (k) => (Z.murung = 0.9 - 0.55 * k), lembut);
    for (const t of T.wiji) await ucap(n, t); await tunggu(P.hadapkan(p, n.pos, 0.3)); await ucap(p, T.janji); g.sound.play("whoosh", 0.5); await tunggu(gerak(0.8, (k) => (R.simpan = k), ease.io)); batu.visible = false; g.sound.play("cap"); await tunggu(P.hadapkan(p, r.pos, 0.3)); for (const t of T.pamit) await ucap(r, t);
    void A.kamera(null, { f: Y(-5.6, 3.6, 1.1), h: 11, el: 20, az: 45 }, 2.6); g.sound.peta(true); await susuri(r, [...DATANG].reverse().slice(1), 1.7);
    S.set({ tempat: { nama: "Air yang Pergi", sub: "Jemput airnya sebelum padi menguning" } }); await diam(2.8); selesai(P, false);
  } finally { ada = false; P.scene.remove(batu, jejak.o); jejak.buang(); rupa.buang(); }
}

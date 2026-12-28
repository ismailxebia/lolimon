/** Jurus Beluhima, burung hantu embun upas. Semuanya bertumpu pada cara burung hantu berburu: gelap, sunyi, tatapan, lalu satu hantaman.
 *  Benda-benda esnya ada di embun.ts; berkas ini hanya urutan adegannya. */
import * as THREE from "three";
import { aurora, bekukan, bongkah, cakar, deretan, embunLantai, gema, jejak, kabut, Kristal, lingkaran, mataGelap, roh, rumpun, salju, SALJU, serpihan, siluet } from "./embun";
import type { Batang } from "./embun";
import { bulan, langitMalam, sinarBulan } from "./bulan";
import type { Game } from "./game";
import type { Actor } from "./sprite";
import type { Grade } from "./data";
import { ATK, DEF, ease, F, flinch, gloom, knock, mixv, P, parry, rnd, runes, v, type Adegan } from "./panggung";
import { gambar, simpan } from "./tinta";

type V3 = THREE.Vector3;
const BIRU = "#63c3ea", MALAM = "#5b74c4";
const PI = Math.PI, batas = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), halus = (k: number) => k * k * (3 - 2 * k);
const kena = (g: Game, a: Actor, q: Grade) => (a === g.rhino ? DEF : ATK)[q];
const tekan = (g: Game, a: Actor, lead: number) => g.ring(a === g.rhino ? "tangkis" : "serang", lead);
const sisiKamera = (a: Actor) => (a.home.z > 0 ? 0 : -180);
/** sudut samping depan. Di candi digeser supaya Ki Arga tidak berdiri tepat di depan lensa. */
const samping = (g: Game, x: number) => (g.arga.visible ? x - 45 : x);

/* ---------- alat adegan ---------- */
/** gelapkan panggung; di hutan mataharinya ikut padam. */
const malam = (g: Game, ke: number, dur: number) => { const G = g.gelanggang; if (G?.hidup) { const f = G.malam; void g.tween(dur, (k) => (G.malam = f + (ke * 0.82 - f) * k)); } return gloom(g, ke, dur, MALAM); };
/** kristal tidak boleh tumbuh menembus kedua pelatih. */
const aman = (g: Game, B: Batang[]) => B.filter((b) => [g.arga, g.raka].every((o) => !o.visible || Math.hypot(b.p.x - o.pos.x, b.p.z - o.pos.z) > 0.8 + b.tinggi * 0.25));
const lengkung = (a: V3, b: V3, c: V3, d: V3) => { const L = new THREE.CubicBezierCurve3(a, b, c, d); return (k: number) => L.getPoint(batas(k)); };
/** terbang menyusuri lintasan: hadapnya mengikuti arah, badannya miring ke dalam tikungan seperti burung. */
function lintas(g: Game, a: Actor, L: (k: number) => V3, dur: number, e = ease.io, hadap = true) {
  const maju = v(0, 0, 0), kanan = v(0, 0, 0), h = 0.03; let w = 0;
  return g.tween(dur, (k) => {
    const u = batas(k, h, 1 - h), A = L(u - h), B = L(u + h); a.pos.copy(L(k)); maju.copy(B).sub(A); if (hadap && Math.hypot(maju.x, maju.z) > 0.004) a.facing = Math.atan2(maju.x, maju.z);
    kanan.set(1, 0, 0).applyQuaternion(g.camera.quaternion); const c = L(u); w += (batas((A.add(B).addScaledVector(c, -2).dot(kanan) / (h * h)) * 0.035, -0.55, 0.55) - w) * 0.25; a.guling = w * Math.sin(Math.min(1, (1 - k) * 4) * PI * 0.5);
  }, e).then(() => { a.guling = 0; });
}
/** kedua matanya, dan kedua ujung sayapnya, meninggalkan pita cahaya. */
const jejakMata = (g: Game, a: Actor, dur: number, lebar = 0.07) => [-1, 1].map((s) => jejak(g, () => (a.visible ? a.at(0.42, 1.9, 0.15 * s) : undefined), dur, { lebar, umur: 0.5, terang: 1.9 }));
const jejakSayap = (g: Game, a: Actor, dur: number, lebar = 0.09) => [-1, 1].map((s) => jejak(g, () => (a.visible ? a.at(-0.15, 1.35, 1.15 * s) : undefined), dur, { lebar, umur: 0.34, terang: 1.1, dingin: true }));

const W: Record<string, string> = { o: "#2c2d5c", n: "#4b5a9c", m: "#7aaece", e: "#a9eaf6", p: "#ffffff", g: "#4a3f78", b: "#3f6f98" };
const bulu = simpan(() => { const B = ["...p...", "..bpb..", "..epb..", ".bepeb.", ".bepmb.", ".bgggb.", "bggeggb", "bgepegb", "bgeeegb", "bgggggb", ".bnmnb.", ".onmno.", ".onnno.", "..ono..", "..ono..", "...o..."]; return gambar(7, 16, (x, y) => W[B[y][x]]); });
/** bulu sayapnya lepas, terlempar, lalu melayang jatuh sambil berayun. */
function gugur(g: Game, pos: V3, n: number, dur = 3.2, laju = 3.2, arah?: V3) {
  const geo = new THREE.PlaneGeometry(0.26, 0.6), mat = new THREE.MeshBasicMaterial({ map: bulu(), side: THREE.DoubleSide, alphaTest: 0.5 }), mesh = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D(); mesh.frustumCulled = false;
  const B = Array.from({ length: n }, () => { const w = rnd(0, 6.28), d = v(Math.cos(w), rnd(0.1, 1.1), Math.sin(w)).multiplyScalar(laju * rnd(0.35, 1)); if (arah) d.addScaledVector(arah, laju * rnd(0.4, 1)); return { p: pos.clone().add(v(rnd(-0.4, 0.4), rnd(-0.4, 0.5), rnd(-0.4, 0.4))), v: d, f: rnd(1.6, 2.6), a: rnd(0, 6.28), y: rnd(0, 6.28), s: rnd(0.6, 1), l: rnd(0.62, 1) * dur }; });
  g.fx.run(dur, (_k, dt, t) => { B.forEach((b, i) => {
    b.v.multiplyScalar(Math.exp(-2.4 * dt)); b.v.y -= 1.9 * dt; const ayun = Math.sin(t * b.f * 2 + b.a), jatuh = batas(t * 1.4); b.p.addScaledVector(b.v, dt); b.p.x += Math.cos(b.y) * ayun * 0.9 * dt * jatuh; b.p.z += Math.sin(b.y) * ayun * 0.9 * dt * jatuh; if (b.p.y < 0.06) { b.p.y = 0.06; b.v.set(0, 0, 0); }
    const tanah = b.p.y <= 0.07; o.position.copy(b.p); o.rotation.set(tanah ? PI / 2 : 1.05 + ayun * 0.75, b.y + t * (tanah ? 0 : 0.6), tanah ? b.a : ayun * 0.6, "YXZ"); o.scale.setScalar(b.s * batas((b.l - t) / 0.5)); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
  }); mesh.instanceMatrix.needsUpdate = true; }, mesh, () => { mesh.dispose(); geo.dispose(); mat.dispose(); });
}
/** hantaman es: percikan, serpihan, kabut, cahaya, dan bunga es di lantai. `k` = besarnya. */
function hantam(g: Game, c: V3, lantai: V3, k: number) {
  g.sound.play("es", batas(k)); g.vfx.star(c, 1.0 + k * 0.7, "embun", 0.14 + k * 0.05); serpihan(g, c, Math.round(10 + k * 24), { laju: 4 + k * 4, besar: [0.06, 0.18 + 0.2 * k] }); g.fx.emit({ n: Math.round(12 + k * 22), pos: c, spread: 0.25, cone: 1, speed: [2, 6 + k * 4], drag: 2.6, gravity: 3, life: [0.3, 0.9], size: [0.07, 0.02], colors: SALJU, gain: 1.7, kind: "spark", stretch: 0.4 });
  embunLantai(g, lantai, 1.2 + k * 1.8, 2.6 + k, { tumbuh: 0.22 }); kabut(g, lantai, 1.8 + k * 2.4, 1.3 + k * 0.5, { n: Math.round(8 + k * 12) }); g.fx.light(c, BIRU, 24 + k * 50, 0.35 + k * 0.15); g.vfx.ripple(c, 2.6 + k * 3.4, 0.03 + k * 0.03, 0.4);
}
/** terbang pulang dengan busur lebar, mengerem, lalu melayang di tempatnya. */
async function pulang(g: Game, a: Actor, d: Actor, dur = 0.95) {
  const s = a.home.z > 0 ? 1 : -1, dari = a.pos.clone(); a.play("run", { restart: true }); g.sound.play("kepak"); await lintas(g, a, lengkung(dari, dari.clone().add(v(1.8 * s, 0.9, 0)), a.home.clone().add(v(2.0 * s, 1.5, -F(a) * -0.4)), a.home.clone()), dur, ease.io);
  a.play("idle"); const h0 = a.facing, h1 = Math.atan2(d.home.x - a.home.x, d.home.z - a.home.z), beda = Math.atan2(Math.sin(h1 - h0), Math.cos(h1 - h0)); void g.tween(0.35, (k) => (a.facing = h0 + beda * k), ease.out); kabut(g, a.pos, 1.8, 1, { n: 8, tebal: 0.7 });
}

export const BELUHIMA: Record<string, Adegan> = {
  /* ============ SAMBAR SENYAP: lampu padam, tinggal sepasang mata yang mengitari mangsanya. Dua sambaran, sunyi, lalu esnya baru pecah ============ */
  async sambar(g, a, d, hit) {
    const az = sisiKamera(a), s = a.home.z > 0 ? 1 : -1; let q: Grade = "miss", angin = 0.8;
    // 1. merunduk, lalu satu kepakan yang menerbangkannya ke luar bingkai
    g.cam.cut((t) => g.orbit(a.at(0, 1.5 + 0.25 * batas(t)), az + 150 + t * 11, 7, 8.4 - ease.out(batas(t / 0.7)) * 0.9, 34, { range: 5, roll: -3 }));
    a.play("windup"); g.sound.play("beluhima"); void malam(g, 0.6, 0.6); const S = salju(g, v(0, 2.8, 0), v(15, 7, 15), 200, 9, { laju: () => angin, arah: v(0.4, -1, 0.3) }); kabut(g, a.pos, 2.6, 0.8, { n: 14, dalam: true }); g.fx.light(() => a.at(0.5, 1.9), BIRU, 14, 0.8, { hold: true, dist: 5 });
    await g.wait(0.68);
    a.play("leap", { restart: true, speed: 1.7, fase: 0.45 }); g.sound.play("kepakBesar"); g.shake(0.32); kabut(g, a.pos, 4.6, 1.5, { n: 20, tebal: 1.2 }); embunLantai(g, a.pos, 2.1, 2.6, { tumbuh: 0.25 }); gugur(g, a.center, 11, 2.6, 3.4); angin = 7; jejakMata(g, a, 5.2); const sayap = jejakSayap(g, a, 0.7);
    const h = a.home; await lintas(g, a, lengkung(h.clone(), h.clone().add(v(0, 1.6, 0)), h.clone().add(v(1.4 * s, 3.6, 0)), h.clone().add(v(3.6 * s, 5.2, F(a) * 1.5))), 0.5, ease.in2);
    // 2. gelap. Badannya hilang, hanya dua matanya yang mengitari lawan
    siluet(a, 1); angin = 0.35; void malam(g, 0.97, 0.18); g.sound.redam(1.7); g.sound.play("detak"); sayap.forEach((x) => g.fx.stop(x)); g.cam.cut((t) => g.orbit(d.at(0, 1.55), az + 38 - t * 9, 9, 10.4 - t * 0.5, 36, { range: 8, roll: 2 }));
    const kitar = (w: number, r: number, y: number) => v(d.home.x + Math.sin(w) * r, y, d.home.z + Math.cos(w) * r); a.play("run", { restart: true, speed: 0.55 }); const w0 = az * (PI / 180) + 0.9 * s;
    await lintas(g, a, (k) => kitar(w0 + s * k * 3.5, 4.1 - k * 0.5, 2.7 - Math.sin(k * PI) * 1.0), 0.95, ease.lin);
    // 3. sambaran pertama: menembus lawan dari samping
    const w1 = w0 + s * 3.5, c1 = P(d, 0.62, 0.35 * s, 0.05), asal = kitar(w1, 3.6, 2.7), L1 = 0.92; let jawab = tekan(g, a, L1);
    g.cam.cut((t) => g.orbit(mixv(d.center, a.pos.clone().setY(1.4), 0.18), az + 84 - t * 16, 10, 9.4 - t * 0.5, 36, { range: 8, roll: -4 * s + t * 3 }));
    void g.wait(L1 - 0.34).then(() => { a.play("strike", { restart: true }); g.sound.play("dash"); jejakSayap(g, a, 0.75, 0.12); void g.tween(0.3, (k) => siluet(a, 1 - k)); void malam(g, 0.72, 0.25); });
    void lintas(g, a, lengkung(asal, kitar(w1 + s * 0.5, 3.4, 2.1), c1.clone().add(v(-1.6 * s, 0.5, F(d) * 0.9)), c1), L1, ease.in2);
    q = await jawab; const tembus = async (c: V3, akhir: boolean, bagian: number) => { if (a === g.rhino) parry(g, d, q); const top = q === "perfect" ? 1.12 : 1; g.sound.play("slash"); g.sound.play(akhir ? "heavy" : "hit"); cakar(g, c, (akhir ? 5 : 4.2) * top, s * (akhir ? -1.05 : 0.42), akhir ? 0.62 : 0.5, s); hantam(g, c, d.pos, akhir ? 1 : 0.45); flinch(g, d, akhir ? 1.4 : 0.9); hit(bagian, false, kena(g, a, q)); g.shake(akhir ? 0.7 : 0.35); g.hitstop(akhir ? 0.12 : 0.07); g.punch(akhir ? 0.12 : 0.06, 0.008, 0.3); };
    void tembus(d.at(0.2, 1.15), false, 0.4); bekukan(d, 0.4); g.slow(0.45, 0.22); const luar = c1.clone().add(v(2.6 * s, 0, -F(d) * 2.4)); const gurat = rumpun(g, aman(g, deretan(P(d, 0.5, 0.5 * s, 0), luar, 11, 1.15, 0.22)), 2.6);
    // 4. menanjak lurus ke kegelapan di atas lawan, lalu jatuh seperti batu
    await lintas(g, a, lengkung(c1.clone(), c1.clone().add(v(1.6 * s, 0.2, -F(d) * 0.8)), luar.clone().setY(2.4), v(d.home.x + 0.5 * s, 4.5, d.home.z + F(d) * 0.7)), 0.5, ease.out); siluet(a, 1); void malam(g, 0.96, 0.2); angin = 0.2;
    const L2 = 1.06, puncak = a.pos.clone(), c2 = P(d, 0.5, 0.1 * s, 0.25); a.face(d.home); a.play("idle"); g.sound.play("detak"); jawab = tekan(g, a, L2); g.cam.cut((t) => ({ pos: P(d, 4.6 - t * 0.5, 3.9 * s, 0.75 + t * 0.12), look: v(d.home.x, 3.05 - 1.35 * halus(batas((t - 0.62) / 0.42)), d.home.z), fov: 50 - t * 2, range: 9, roll: (5 - t * 4) * s }));
    void g.wait(L2 - 0.4).then(() => { a.play("strike", { restart: true, speed: 0.9 }); g.sound.play("fall"); jejakSayap(g, a, 0.8, 0.14); void g.tween(0.34, (k) => siluet(a, 1 - k)); void g.tween(0.4, (k) => { a.pos.lerpVectors(puncak, c2, k); g.post.lines = 0.4 * Math.sin(k * PI); }, ease.in); });
    q = await jawab; a.pos.copy(c2); void malam(g, 0.7, 0.15); await tembus(d.at(0.15, 1.0), true, 0.35); g.fx.dustRing(d.pos, 1.7, 26, ["#dff4fb", "#9dbfe0", "#5a6ca8"]); const duri = rumpun(g, aman(g, lingkaran(d.pos, 15, 1.35 + d.height * 0.12, 1.45, { condong: 0.62, sela: 0.12 })), 2.4); void g.tween(0.3, (k) => { d.squash = 0.2 * Math.sin(k * PI); });
    g.slow(0.5, 0.25); bekukan(d, 0.95); gugur(g, d.at(0, 1.6), 9, 3, 2.6);
    // 5. ia menarik diri. Sunyi sekejap, lalu semua es di badan lawan pecah bersamaan
    a.play("leap", { restart: true }); g.sound.play("kepakBesar", 0.7); const mundur = P(d, 3.1, 0.9 * s, 1.15); await lintas(g, a, lengkung(c2.clone(), c2.clone().add(v(0, 1.1, F(d) * 0.6)), mundur.clone().add(v(0, 0.7, 0)), mundur), 0.5, ease.out, false); a.face(d.home); a.play("idle");
    g.cam.cut((t) => g.orbit(mixv(d.center, a.pos.clone().setY(1.6), 0.34), az + samping(g, 104) + t * 5, 11, 9.8, 36, { range: 8 })); angin = 0.05; await g.wait(0.42);
    g.sound.play("kacaPecah"); bekukan(d, 0); d.speed = 1; gurat.pecahkan(5, 2); duri.pecahkan(7, 3); serpihan(g, d.center, 34, { laju: 7, besar: [0.08, 0.36] }); g.vfx.ripple(d.center, 5, 0.05, 0.5); g.fx.light(d.center, BIRU, 60, 0.4); flinch(g, d, 1.4); hit(0.25, true, kena(g, a, q)); g.shake(0.55); g.hitstop(0.08); angin = 3; void knock(g, d, 0.7, 0.35);
    await g.wait(0.4); void malam(g, 0, 0.9); g.cam.cut((t) => g.orbit(mixv(a.home, d.home, 0.42).setY(1.35), az + 56 - t * 9, 15, 11.6, 36, { range: 9 })); angin = 0.7; await pulang(g, a, d); g.fx.stop(S); await g.wait(0.35); return q;
  },

  /* ============ SENANDUNG BEKU: enam dekut. Tiap dekut menebalkan es di badan lawan, dan yang terakhir menutupnya jadi bongkah ============ */
  async senandung(g, a, d, hit) {
    const az = sisiKamera(a), s = a.home.z > 0 ? 1 : -1, irama = [0.95, 0.56, 0.56, 0.88, 0.52, 0.52], n = irama.length, KETUK = 8 / 12, mulut = () => a.at(0.62, 1.66); let tepat = 0, akhir: Grade = "miss", cahaya = 0, denyut = 0, angin = 0.7, dingin = 0, usai = false;
    const nadi = g.fx.run(30, (_k, dt) => { denyut *= Math.exp(-dt * 3.4); if (usai) g.fx.stop(nadi); });
    // 1. malam turun, tirai cahaya terbuka di langit, dan ia memberi contoh iramanya
    g.cam.cut((t) => g.orbit(a.at(0.1, 1.75), az + 204 - t * 9, 6, 8.6 - t * 0.35, 36, { range: 5, roll: 2 }));
    a.play("senandung", { fase: 0.5, speed: 0 }); void malam(g, 0.74, 0.7); void g.tween(1.1, (k) => (cahaya = k)); aurora(g, 14, () => cahaya, () => denyut); const S = salju(g, v(0, 2.8, 0), v(16, 7, 16), 200, 14, { laju: () => angin, arah: v(0, -1, F(a) * 0.4) }); kabut(g, a.pos, 3.2, 2.4, { n: 14, tebal: 0.8 }); await g.wait(0.55);
    for (const p of [0, 1]) { a.play("senandung", { restart: true, speed: 1.9 }); g.sound.play("dekut", p * 0.2); denyut = 0.6; g.vfx.ripple(mulut(), 1.8, 0.02, 0.3); embunLantai(g, a.pos, 1.5 + p * 0.7, 6, { tumbuh: 0.3 }); await g.wait(0.24); }
    // 2. enam dekut dalam dua bait; kameranya berpindah di antara bait, tidak pernah di tengah ketukan
    a.play("senandung", { restart: true, fase: 0.5, speed: 0 }); g.cam.cut((t) => g.orbit(mixv(a.center, d.center, 0.5).add(v(0, 0.55, 0)), az + samping(g, 104) - t * 5, 9, 11.8 - t * 0.5, 37, { range: 10 }));
    const esnya: ReturnType<typeof rumpun>[] = [], jalur = mixv(a.home, d.home, 0.5); let merayap = 0, sisa = 1; embunLantai(g, jalur, Math.abs(a.home.z - d.home.z) * 0.62, 9, { isi: () => merayap, sisa: () => sisa }); embunLantai(g, d.pos, 3.2, 10, { isi: () => dingin, sisa: () => sisa });
    for (let i = 0; i < n; i++) {
      if (i === 3) void g.wait(0.16).then(() => g.cam.cut((t) => ({ pos: g.arga.visible ? P(d, -3.4 + t * 0.25, 2.0 * s, 2.7 - t * 0.12) : P(d, -4.4 + t * 0.5, 2.5 * s, 2.5 - t * 0.12), look: mixv(d.center, a.center, 0.42).add(v(0, 0.35, 0)), fov: g.arga.visible ? 46 : 40, range: 11, roll: -3 * s + t * 1.5 })));
      const q = await tekan(g, a, irama[i]), last = i === n - 1, dari = mulut(), ke = d.center, top = q === "perfect"; if (top) tepat++; akhir = q; denyut = top ? 1.25 : 0.85; void g.tween(0.2, (k) => (merayap = (i + k) / n));
      a.play("senandung", { restart: true, speed: last ? 0.6 : KETUK / irama[i + 1] }); g.sound.play("dekut", 0.25 + i * 0.13); if (last) g.sound.play("dekut", 0.1); angin = 6; void g.tween(0.35, (k) => (angin = 6 - 5.3 * k), ease.out);
      g.vfx.star(dari, top ? 1.7 : 1.1, "embun", 0.16); g.fx.light(dari, BIRU, 18, 0.22); gema(g, dari, ke, last ? 5 : top ? 3.7 : 2.9, 0.34, last ? 4 : 3); g.fx.emit({ n: last ? 46 : 22, pos: dari, spread: 0.2, dir: ke.clone().sub(dari).normalize(), cone: 0.16, speed: [13, 24], drag: 0.6, life: [0.2, 0.42], size: [0.07, 0.03], colors: SALJU, gain: 1.5, kind: "spark", stretch: 0.9 }); g.shake(0.1);
      const sampai = g.wait(0.24).then(() => {
        if (a === g.rhino) parry(g, d, q); g.vfx.ripple(ke, last ? 5 : 3, last ? 0.05 : 0.03, 0.36); void g.tween(0.25, (k) => (dingin = (i + k) / n)); bekukan(d, (i + 1) / n);
        if (last) return; g.sound.play("hit"); g.sound.play("es", 0.35 + i * 0.1); serpihan(g, d.at(0.3, 0.8), 7 + i, { laju: 3.6, besar: [0.05, 0.16], hidup: 1.4 }); esnya.push(rumpun(g, aman(g, lingkaran(d.pos, 5 + i, 0.72 + d.height * 0.13 + (i % 2) * 0.16, 0.45 + i * 0.2 + d.height * 0.06, { condong: 0.34, sela: 0.08 })), 9)); flinch(g, d, 0.6); bekukan(d, (i + 1) / n); hit(0.13, false, kena(g, a, q)); g.shake(0.2);
      });
      if (last) await sampai;
    }
    // 3. es menutup dari kaki sampai kepala. Hening. Lalu satu retakan, dan semuanya meledak
    let naik = 0, retak = 0; const H = d.height * 1.16 + 0.25, B = bongkah(g, d, 0.62 + d.height * 0.26, H, 6, () => naik, () => retak); a.play("idle"); d.speed = 0; g.sound.play("es", 1); g.sound.play("kacaRetak", 0.35); kabut(g, d.pos, 3.4, 1.6, { n: 16 }); g.cam.cut((t) => g.orbit(mixv(d.center, a.center, 0.12).setY(1.4), az + samping(g, 112) - t * 7, 8, 9.8 - t * 0.8, 35, { range: 7, roll: 2 * s }));
    await g.tween(0.42, (k) => { naik = k; }, ease.out); angin = 0.04; g.sound.redam(0.9); await g.wait(0.36); g.sound.play("kacaRetak", 0.5); g.shake(0.12); await g.tween(0.16, (k) => (retak = 0.35 * k)); await g.wait(0.12); g.sound.play("kacaRetak", 1); g.shake(0.25); g.fx.light(d.center, "#c8f4ff", 40, 0.4, { hold: true, dist: 6 }); await g.tween(0.24, (k) => (retak = 0.35 + 0.65 * k), ease.in2);
    g.fx.stop(B); bekukan(d, 0); esnya.forEach((e) => e.pecahkan(6, 2)); const c = d.center; g.sound.play("kacaPecah"); g.sound.play("boom", 0.7); serpihan(g, c, 70, { laju: 8.5, naik: 0.8, sebar: v(0.8, H * 0.42, 0.8), besar: [0.1, 0.5], hidup: 2.8 }); hantam(g, c, d.pos, 0.9); g.shockwave(c, 0.05, 0.6); kabut(g, d.pos, 2.4, 1.4, { n: 20, tinggi: 2.4, tebal: 1.5 }); g.fx.emit({ n: 60, pos: c, spread: [0.6, 0.9, 0.6], dir: v(0, 1, 0), cone: 0.8, speed: [4, 13], drag: 2, gravity: 6, life: [0.6, 1.5], size: [0.09, 0.03], colors: SALJU, gain: 1.6, kind: "spark", stretch: 0.5 }); g.punch(0.14, 0.01, 0.4); g.shake(0.8); g.hitstop(0.1); g.slow(0.4, 0.4); angin = 9; denyut = 1.8;
    flinch(g, d, 1.5); hit(0.35, true, kena(g, a, akhir)); if (tepat === n) { g.popup(d.at(0, d.height + 0.5), "BEKU!", "buff"); } void knock(g, d, 0.9, 0.35); await g.wait(0.55);
    void g.tween(1, (k) => { cahaya = 1 - k; sisa = 1 - k; }); void malam(g, 0, 1); angin = 0.8; g.cam.cut((t) => g.orbit(mixv(a.home, d.home, 0.42).setY(1.45), az + 58 - t * 8, 15, 11.8, 36, { range: 9 })); await g.wait(0.75); usai = true; g.fx.stop(S);
    return tepat >= n - 1 ? "perfect" : tepat >= 2 ? "good" : akhir;
  },

  /* ============ TATAPAN UPAS: makin lama ditahan, makin banyak mata yang membuka di kegelapan di belakang lawan ============ */
  async tatap(g, a, d) {
    const az = sisiKamera(a), s = a.home.z > 0 ? 1 : -1, mata = () => a.at(0.42, 1.88); let lepas = 0, sisa = 1, silau = 0, tutup = -1, T0 = 0, angin = 0.5;
    g.cam.cut((t) => g.orbit(a.at(0, 1.6), az + 190 - t * 8, 7, 8.2 - t * 0.5, 34, { range: 5, roll: -2 })); g.sound.play("beluhima"); a.play("breath"); void malam(g, 0.95, 0.9); void g.tween(0.8, (k) => siluet(a, 0.82 * k)); g.fx.light(mata, BIRU, 9, 1.2, { hold: true, dist: 4 }); const S = salju(g, v(0, 2.4, 0), v(15, 6, 15), 150, 12, { laju: () => angin, arah: v(0.1, 1, 0) }); await g.wait(0.85);
    // tahan: mata demi mata membuka, embun merayap ke kaki lawan, dan jantungnya makin cepat
    g.store.set({ card: null }); const tahan = g.tangkas.tahan(3.85), isi = () => batas(tahan.isi.k), nM = 12;
    const M = Array.from({ length: nM }, (_, i) => { const besar = i === nM - 1, u = besar ? 0 : (((i + 1) * 0.618) % 1) * 2 - 1, jauh = 3.2 + ((i * 0.37) % 1) * 3.4, x = u * (3.8 + jauh * 0.7), y = 0.9 + (((i + 1) * 0.271) % 1) * 4.4; return { p: besar ? P(d, -3.2, 0.2, 4.1) : P(d, -jauh, x, Math.abs(x) < 4.2 && y > 2.2 ? 0.7 + (y % 1.5) : y), besar: besar ? 3.6 : 0.85 + (((i + 1) * 0.53) % 1) * 1.0 }; });
    const mata2 = mataGelap(g, M, 12, (i, t) => { T0 = t; const j = i, buka = halus(batas(isi() * 1.12 * nM - j)), kedip = Math.sin(t * (0.7 + (i % 5) * 0.23) + i * 2.1) > 0.985 && !lepas ? 0.05 : 1; return tutup >= 0 ? batas(1 - (t - tutup) * 6 + j * 0.16) * 1.12 : buka * kedip * (1 + 0.12 * lepas); }, () => silau);
    const rayap = embunLantai(g, mixv(a.home, d.home, 0.5), Math.abs(a.home.z - d.home.z) * 0.7, 9, { isi: () => 0.12 + 0.88 * Math.max(isi(), lepas), sisa: () => sisa }); let detak = 0; const jantung = g.fx.run(9, (_k, dt) => { detak -= dt; if (detak < 0 && !lepas) { g.sound.play("detak"); detak = 1.05 - isi() * 0.5; } d.shakeX = lepas ? 0 : Math.sin(g.time * 47) * 0.028 * isi(); angin = 0.5 + isi() * 2.4; siluet(a, 0.82 + 0.1 * isi()); });
    g.cam.cut((t) => ({ pos: P(a, -4.3 + t * 0.32, 2.3 * s, 2.75 - t * 0.05), look: mixv(a.center, d.center, 0.72).add(v(0, 0.75, 0)), fov: 40, range: 13, roll: 2.5 * s - t * 1.1 * s }));
    const q = await tahan.hasil; g.fx.stop(jantung); d.shakeX = 0; lepas = 1; g.gain(a === g.rhino ? "enemy" : "player", q === "perfect" ? 10 : 0);
    // lepas: semua mata membelalak bersamaan
    g.sound.redam(1.2); g.sound.play("tatap"); void g.tween(0.5, (k) => (silau = 1 - k * 0.6), ease.out); g.punch(0.16, 0.012, 0.45); g.shake(0.35); angin = 0.03; await g.wait(0.32);
    a.play("roar", { restart: true }); void g.tween(0.3, (k) => siluet(a, 0.9 - 0.9 * k)); g.sound.play("kepakBesar"); g.cam.cut((t) => g.orbit(a.at(0.1, 1.65), az + 176 + t * 6, 5, 8 - ease.out(batas(t / 0.4)) * 0.8, 34, { range: 5 })); for (const x of [-1, 1]) g.fx.glow(() => a.at(0.42, 1.9, 0.15 * x), BIRU, 1.9, 0.75, 1.5, 0.6); kabut(g, a.pos, 4.4, 1.2, { n: 16 }); g.vfx.ripple(a.center, 7, 0.05, 0.6); await g.wait(0.5);
    // tenaga lawan tertarik keluar dalam tiga pita, dan es mengunci kakinya
    g.cam.cut((t) => g.orbit(d.at(0, 1.45), az + 20 + t * 10, 9, 9.4 - t * 0.4, 36, { range: 7, roll: -2 * s })); const E = rumpun(g, aman(g, lingkaran(d.pos, 17, 0.85 + d.height * 0.2, 0.85 + d.height * 0.24, { condong: -0.18, sela: 0.3, gemuk: 0.17 })), 4); g.sound.play("es", 1); g.sound.play("kacaRetak", 0.4); void g.tween(0.4, (k) => bekukan(d, 0.9 * k)); hantam(g, d.at(0, 0.5), d.pos, 0.5); g.shake(0.3);
    g.sound.play("sedot", 1.1); for (let i = 0; i < 4; i++) { const L = lengkung(d.at(0.2, 0.8 + i * 0.35), d.at(0.4, 2.4 + i * 0.3, (i - 1.5) * 1.6), a.at(1.6, 3 - i * 0.4, (i - 1.5) * -1.2), mata()); let t0 = -1; jejak(g, () => { if (t0 < 0) t0 = g.time; const k = (g.time - t0 - i * 0.13) / 0.8; return k < 0 || k > 1 ? undefined : L(k * k * (3 - 2 * k)); }, 1.8, { lebar: 0.13, umur: 0.45, terang: 1.4 }); }
    g.fx.emit({ n: 46, pos: d.center, spread: [0.5, 0.9, 0.5], colors: SALJU, gain: 1.6, life: [0.7, 1.2], size: [0.1, 0.04], attract: mata(), pull: 17, swirl: 9, drag: 1.1, kind: "spark", stretch: 0.3 }); await g.wait(1.05);
    // mata-mata itu menutup satu demi satu
    tutup = T0; g.sound.play("buff"); a.play("idle"); E.pecahkan(3.4, 2); g.sound.play("es", 0.8); bekukan(d, 0); angin = 0.8; await g.wait(0.4); g.cam.cut((t) => g.orbit(mixv(a.home, d.home, 0.42).setY(1.4), az + 58 - t * 8, 14, 11.7, 36, { range: 9 })); void g.tween(0.65, (k) => (sisa = 1 - k)); await malam(g, 0, 0.7); g.fx.stop(rayap); g.fx.stop(mata2); siluet(a, 0); g.fx.stop(S); return q;
  },

  /* ============ MAHKOTA UPAS: bulan dimahkotai tombak es, langitnya runtuh, lalu roh burung hantu raksasa menukik bersamanya ============ */
  async badai(g, a, d, hit) {
    const az = sisiKamera(a), s = a.home.z > 0 ? 1 : -1, atap = !g.gelanggang?.hidup, besarnya = atap ? 0.74 : 1, pusatBulan = P(a, -5.6, 0, atap ? 6.35 : 7.5), puncak = P(a, -1.0, 0, 3.5), R = g.rembulan; let tampak = 0, laju = 1.2, ada = 0.35, penuh = 0, wujud = 0, denyut = 0, usai = false; R.letak.copy(pusatBulan).setY(atap ? 1.6 : 2.2);
    // 1. gertak: sayap terbuka penuh, angin bangun, embun melebar dari bawahnya
    g.cam.cut((t) => g.orbit(a.at(0, 1.7), az + 164 + t * 12, 6, 8.8 - t * 0.6, 36, { range: 5, roll: -4 + t * 2 })); a.play("roar"); g.sound.play("beluhima"); g.sound.play("anginEs", 4.5); g.sound.play("gumam", 1.6); void malam(g, 0.86, 0.9); void g.tween(1.15, (k) => (R.malam = k), ease.lin); langitMalam(g, 16, () => halus(batas((R.malam - 0.35) / 0.65))); void runes(g, 0.8, 0.9, BIRU); a.setAura(BIRU, 0.8); g.shake(0.35);
    const S = salju(g, v(0, 3.4, 0), v(17, 9, 17), 620, 22, { laju: () => laju, ada: () => ada, arah: v(1, -0.32, 0.35 * s) }); void g.tween(1.1, (k) => { laju = 1.2 + 7 * k; ada = 0.35 + 0.5 * k; }); embunLantai(g, a.pos, 4.2, 7, { tumbuh: 1 }); kabut(g, a.pos, 5, 2.2, { n: 22 }); await g.wait(1.05);
    // 2. naik berpusar ke depan bulan
    a.play("leap", { restart: true, speed: 1.25 }); g.sound.play("kepakBesar"); g.shake(0.4); kabut(g, a.pos, 5, 1.4, { n: 20, tebal: 1.2 }); gugur(g, a.center, 10, 3, 3.2); jejakSayap(g, a, 1.5, 0.12); jejakMata(g, a, 1.5); const crown = { k: 0 }; const purnama = () => tampak * (1 - 0.94 * wujud); bulan(g, 2.55 * besarnya, 14, { ada: purnama, beku: () => Math.max(penuh, crown.k * 0.75), denyut: () => denyut + 0.35 * crown.k });
    // bulannya terbit di belakang punggungnya: cahayanya baru datang bersamanya, dan semua bayangan memendek mengikuti naiknya
    sinarBulan(g, P(a, 2.6, 0, 0), [2.2 * besarnya, 9], 14, () => (0.24 + 0.12 * crown.k + 0.3 * denyut) * purnama()); const tepi = [a, g.raka, g.arga]; void g.tween(24, () => { if (usai) return; R.terang = Math.max(tampak * (0.8 + 0.3 * crown.k) * (1 - 0.5 * wujud) + 0.8 * denyut, 0); for (const o of tepi) if (o.visible) o.rim(0.5, 0.78, 1.25, 1.15 * Math.min(1, R.terang)); });
    const terbit = R.letak.y; void g.tween(1.35, (k) => (R.letak.y = terbit + (pusatBulan.y - terbit) * k), ease.out); void g.tween(0.95, (k) => (tampak = k)); g.cam.cut((t) => ({ pos: P(a, 5.0, 2.7 * s, 1.75 + t * 0.2), look: a.pos.clone().add(v(0, 1.5, 0)), fov: 40, range: 10, roll: 3 * s })); const h = a.home; await lintas(g, a, (k) => { const w = k * PI * 2, r = 1.25 * Math.sin(k * PI); return v(h.x + (puncak.x - h.x) * k + Math.sin(w) * r * s, h.y + (puncak.y - h.y) * ease.io(k), h.z + (puncak.z - h.z) * k + Math.cos(w) * r * 0.6 * Math.sin(k * PI)); }, 1.0, ease.lin); a.face(d.home);
    // 3. tekan berulang: tombak demi tombak tumbuh melingkari bulan
    const isi = g.mash(2.5), n = 26, L = Array.from({ length: n }, (_, i) => { const luar = i % 2, w = (i / n) * PI * 2, j = i / n, q = 0.55 + Math.abs(Math.sin(i * 2.7)) * (1.1 + d.height * 0.22), b = i * 2.399; return { w, luar, r: (luar ? 3.5 : 2.75) * besarnya, h: (luar ? 1.9 : 1.35) * (atap ? 0.86 : 1), lepas: -1, tiba: false, tuju: v(d.home.x + Math.sin(b) * q, -0.12, d.home.z + Math.cos(b) * q * 0.85), arah: v(0, 1, 0), j }; });
    let jam = 0, bidik = 0, tumbuh = 0; const depan = F(a) * 0.9, letak = (q: (typeof L)[number], t: number) => { const w = q.w + t * (q.luar ? 0.13 : -0.09); return pusatBulan.clone().add(v(Math.sin(w) * q.r, Math.cos(w) * q.r, depan)); }, tmp = v(0, 0, 0);
    const mahkota = new Kristal(g, n, "tombak", 16, (K, t) => { jam = t; crown.k = isi.k; const u = Math.floor((isi.k * 1.15 + 0.05) * n); if (u > tumbuh && u <= n && !penuh) { g.sound.play("es", 0.32); tumbuh = u; } L.forEach((q, i) => {
      const k = ease.back(batas((isi.k * 1.15 + 0.05 - q.j) * 7 + penuh * 1.2)), p = letak(q, q.lepas < 0 ? t : q.lepas); if (q.lepas < 0 || t < q.lepas) { const keluar = p.clone().sub(pusatBulan).setZ(0).normalize(), sasar = q.tuju.clone().sub(p).normalize(), b = halus(batas(bidik * 1.7 - (i % 5) * 0.16)); q.arah.copy(keluar.lerp(sasar, b).normalize()); K.taruh(i, tmp.copy(p).addScaledVector(q.arah, -q.h * 0.35 * k), q.arah, q.h * k * tampak, 0.17 * k, i, b > 0.2 && b < 0.95 ? 0.5 : 0); return; }
      const x = batas((t - q.lepas) / 0.3), arah = q.tuju.clone().sub(p).normalize(); tmp.lerpVectors(p, q.tuju, x * x); if (x >= 1 && !q.tiba) { q.tiba = true; serpihan(g, q.tuju.clone().setY(0.2), 4, { laju: 4.5, besar: [0.06, 0.2], hidup: 1.3 }); if (i % 3 === 0) kabut(g, q.tuju.clone().setY(0), 1.5, 0.9, { n: 5 }); g.shake(0.08); } K.taruh(i, tmp.addScaledVector(arah, -q.h * (x >= 1 ? 0.78 : 1)), arah, q.h, 0.17, i, 1 - x);
    }); });
    a.play("idle"); g.rumble(0.1); g.cam.cut((t) => ({ pos: P(d, 1.5 - t * 0.3, (1.5 - t * 0.35) * s, 1.3 + t * 0.12), look: pusatBulan.clone().add(v(0, -0.7, 0)), fov: 43, range: 16, roll: (3.5 - t * 1.6) * s })); void g.tween(2.5, () => { laju = 8 + isi.k * 9; ada = 0.6 + isi.k * 0.4; });
    await isi.done; const kuat = 0.86 + isi.k * 0.32;
    // 4. angin berhenti seketika. Mahkotanya genap, lalu semua tombak menoleh ke lawan
    g.sound.redam(1.3); g.rumble(0); laju = 0.05; void g.tween(0.75, (k) => (denyut = Math.sin(k * PI) * (1 - k * 0.4))); await g.tween(0.3, (k) => (penuh = k), ease.out); g.sound.play("detak"); a.play("breath"); await g.tween(0.55, (k) => (bidik = k), ease.lin); g.sound.play("tatap"); g.fx.light(() => a.center, BIRU, 50, 0.6); g.vfx.star(a.at(0.4, 1.9), 2.4, "embun", 0.25); await g.wait(0.2);
    // 5. langit runtuh
    laju = 13; a.play("roar", { restart: true }); g.cam.cut((t) => g.orbit(mixv(d.center, a.home, 0.24).setY(2.15 - 0.3 * batas(t)), az + samping(g, 114) + t * 15, 9, 12.4 - t * 0.9, 40, { range: 9, roll: -3 * s + t * 2 })); L.forEach((q, i) => { q.lepas = jam + 0.04 + (i / n) * 1.15; });
    for (let i = 0; i < 5; i++) { await g.wait(0.245); const c = d.at(rnd(-0.2, 0.4), rnd(0.7, 1.4), rnd(-0.3, 0.3)); g.sound.play("whoosh"); void g.wait(0.12).then(() => { g.sound.play("hit"); g.sound.play("spike", 0.6); hantam(g, c, v(c.x, 0, c.z), 0.3); flinch(g, d, 0.7); bekukan(d, 0.18 * (i + 1)); hit(0.07, false, kuat); g.shake(0.3); g.hitstop(0.035); }); }
    await g.wait(0.42); d.speed = 0.05; g.sound.play("es", 1);
    // 6. badai menggumpal jadi roh burung hantu di belakangnya; keduanya menukik bersama
    let buka = 0, sayap = 0, jatuh = 0, besar = 1; const asal = P(a, -3.4, 0, atap ? 4.9 : 5.9), rohnya = roh(g, () => mixv(asal, d.home.clone().add(v(0, 4.3, F(d) * 0.5)), jatuh), atap ? 9.8 : 13, 6, { ada: () => wujud, buka: () => buka, sayap: () => sayap + 0.07 * Math.sin(g.time * 3.1), besar: () => besar });
    a.play("breath", { restart: true }); a.face(d.home); laju = 16; ada = 1; g.sound.play("anginEs", 2.2); g.sound.play("raungKala", 0.45); g.rumble(0.16); void g.tween(0.8, (k) => (wujud = 0.86 * k), ease.out); sayap = -0.5; void g.tween(1.0, (k) => (sayap = -0.5 + 1.35 * k), ease.io); const turun = a.pos.clone(), rendah = P(a, -1.5, 0, 2.5); void g.tween(0.9, (k) => a.pos.lerpVectors(turun, rendah, k), ease.io);
    g.cam.cut((t) => ({ pos: P(d, -4.7 + t * 0.35, 1.9 * s, 2.2 - t * 0.1), look: mixv(d.center, asal, 0.5).add(v(0, 0.15 - 0.9 * halus(batas((t - 1.35) / 0.4)), 0)), fov: 50, range: 15, roll: -4 * s + t * 3 * s })); await g.wait(0.5); void g.tween(0.22, (k) => (buka = k), ease.out); g.sound.play("tatap"); g.punch(0.08, 0.008, 0.35);
    const lead = 1.2, sasar = P(d, 0.85, 0, 0.15), jawab = tekan(g, a, lead); g.sound.play("charge", 1.1); await g.wait(0.42); void g.tween(0.3, (k) => (sayap = 0.85 + 0.13 * k), ease.out); await g.wait(lead - 0.88); a.play("strike", { restart: true, speed: 0.8 }); g.rumble(0); g.sound.play("fall"); jejakSayap(g, a, 0.9, 0.2); jejakMata(g, a, 0.9, 0.12); const dari = a.pos.clone();
    void g.tween(0.46, (k) => { a.pos.lerpVectors(dari, sasar, k); jatuh = k; besar = 1 + 0.35 * k; sayap = 0.98 - 2.1 * k; g.post.lines = 0.45 * Math.sin(k * PI); }, ease.in);
    const q = await jawab, c = d.at(0.2, 1.1); if (a === g.rhino) parry(g, d, q); void g.impact(2); g.sound.play("mega"); g.sound.play("kacaPecah"); void g.tween(0.35, (k) => { wujud = 0.86 * (1 - k); besar = 1.35 + 0.8 * k; }, ease.out); void g.wait(0.36).then(() => g.fx.stop(rohnya.live));
    mahkota.selesai(); L.forEach((x, i) => { if (i % 3 === 0) serpihan(g, x.tuju.clone().setY(0.6), 5, { laju: 8, besar: [0.1, 0.34], arah: x.tuju.clone().sub(d.home).setY(0.4).normalize() }); }); serpihan(g, c, 64, { laju: 10, naik: 0.9, besar: [0.1, 0.5], hidup: 3.2 });
    const dalam = rumpun(g, aman(g, lingkaran(d.pos, 13, 1.35 + d.height * 0.14, 1.9, { condong: 0.55, sela: 0.08, gemuk: 0.17 })), 5), luar = rumpun(g, aman(g, lingkaran(d.pos, 20, 2.7 + d.height * 0.16, 2.9, { condong: 0.85, sela: 0.22, gemuk: 0.16 })), 5); embunLantai(g, d.pos, 6, 5.5, { tumbuh: 0.35 }); kabut(g, d.pos, 7.5, 2.4, { n: 28, tebal: 1.25, tinggi: 0.8 }); g.vfx.star(c, 1.9, "embun", 0.18); g.vfx.ripple(c, 9, 0.07, 0.7); kabut(g, d.pos, 3.4, 1.5, { n: 26, tinggi: 2.6, tebal: 1.7 }); g.fx.emit({ n: 90, pos: c, spread: 0.4, cone: 1, speed: [5, 17], drag: 2.2, gravity: 5, life: [0.6, 1.6], size: [0.1, 0.03], colors: SALJU, gain: 1.7, kind: "spark", stretch: 0.5 }); g.fx.crack(d.pos, 4.6, BIRU, 5, 0.6); g.fx.debris(d.pos, 10, 6); g.fx.light(c, "#bfefff", 110, 0.7); g.shockwave(c, 0.08, 0.8); g.punch(0.24, 0.016, 0.6);
    bekukan(d, 0.7); flinch(g, d, 1.8); bekukan(d, 0.7); hit(0.65, true, kena(g, a, q) * kuat); g.shake(1.1); g.hitstop(0.16); g.slow(0.28, 0.75); laju = 1.5; void g.tween(0.3, (k) => { d.squash = 0.24 * Math.sin(k * PI); });
    // 7. dari dekat ke lebar: mahkota es raksasa berdiri sebentar mengelilingi lawan, lalu runtuh jadi salju
    g.cam.cut((t) => g.orbit(d.at(0, 1.5 + 0.2 * t), az + 58 + t * 12, 15, 11.4 + t * 1.1, 38, { range: 10, roll: 2 * s })); await g.wait(1.0); a.play("leap", { restart: true }); void lintas(g, a, lengkung(a.pos.clone(), a.pos.clone().add(v(0, 1.4, 0)), P(d, 2.6, 1.4 * s, 2.4), P(d, 3.6, 1.0 * s, 1.4)), 0.75, ease.io, false); await g.wait(0.3); g.sound.play("kacaPecah"); luar.pecahkan(5, 3); dalam.pecahkan(6, 3); bekukan(d, 0); g.shake(0.4); g.vfx.ripple(d.center, 7, 0.04, 0.6); gugur(g, d.at(0, 3), 14, 4, 2.4); void knock(g, d, 1.1, 0.5); laju = 0.8; ada = 0.6;
    await g.wait(0.55); void g.tween(0.9, (k) => (tampak = 1 - k)); void runes(g, 0, 0.9); void malam(g, 0, 1.2); const gelap = R.malam; void g.tween(1.5, (k) => (R.malam = gelap * (1 - k)), ease.lin); a.setAura(BIRU, 0); g.cam.cut((t) => g.orbit(mixv(a.home, d.home, 0.44).setY(1.5), az + 60 - t * 9, 15, 12, 37, { range: 9 })); await pulang(g, a, d, 1.05); void g.tween(0.5, (k) => (ada = 0.6 * (1 - k))); await g.wait(0.5); g.fx.stop(S); usai = true; R.padam(); for (const o of tepi) o.rim(0, 0, 0, 0); return q;
  },
};

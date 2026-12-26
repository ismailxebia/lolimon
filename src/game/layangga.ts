/** Layangga dan Jingga. Cap pos tersimpan sampai dipakai untuk satu kiriman. */
import * as THREE from "three";
import { MAKS_CAP } from "./data";
import type { Game } from "./game";
import type { Actor } from "./sprite";
import { ease, ATK, P, flinch, gloom, knock, mixv, runes, shot, v, type Adegan } from "./panggung";
import { acak, gambar, simpan } from "./tinta";

const HIJAU = "#43e69b", EMAS = "#ffbe46", TERANG = "#faffcf", WARNA = [TERANG, "#acff95", HIJAU];
const TAU = 2 * Math.PI;

// Kertas gading, lipatan, tepi bergaris dan cap lilin merah bermotif wajik.
const amplop = simpan(() => gambar(36, 24, (x, y) => {
  const u = Math.abs(x - 17.5), r = Math.hypot(u, y - 13);
  if (u >= 17 || y === 0 || y === 23) return "#402338";
  if (y <= 2 || y >= 21 || u > 15) return (x + y) % 8 < 4 ? "#de4a31" : "#ffe9ae";
  if (r < 4.6) {
    if (u + Math.abs(y - 13) < 2.5) return "#ffd961";
    return r > 3.7 ? "#7f1c31" : y < 13 ? "#ff5d36" : "#cf2126";
  }
  const lipat = y + u * 0.72 - 14;
  if (Math.abs(lipat) < 0.8) return "#93533a";
  if (lipat < 0) return "#fff6d8";
  return y < 10 + u * 0.64 ? "#d6a369" : "#ffdf9d";
}));

/** Cap besar berbentuk sayap yang sama dengan selaput Layangga. */
const lambang = simpan(() => gambar(128, 72, (x, y) => {
  const u = Math.abs(x - 63.5), h = y - 35.5, r = Math.hypot(u, h);
  if (r < 32) {
    if (r > 29) return "#fff6b5";
    if (r > 25) return "#d24724";
    if (r > 23 || Math.abs(u + Math.abs(h) * 0.72 - 13) < 2.1) return "#ffce61";
    if (u + Math.abs(h) * 0.72 < 7) return "#fffac2";
    return h < 0 ? "#ff5b32" : "#c52230";
  }
  if (u < 30) return;
  const j = h + (u - 29) * 0.39 + 10;
  if (j < 0 || j > 31 || u + Math.floor(j / 11) * 8 + j % 11 > 64 || j % 11 > 8) return;
  return j % 11 < 2 ? TERANG : j % 11 < 6 ? HIJAU : "#137961";
}));

/** Satu draw call untuk seluruh kawanan, geometri dan instance dibuang bersama efek. */
function kiriman(g: Game, n: number, dur: number, taruh: (o: THREE.Object3D, i: number, k: number, t: number) => void, cap = false) {
  const badan = new THREE.PlaneGeometry(1, cap ? 72 / 128 : 24 / 36);
  const mat = new THREE.MeshBasicMaterial({ map: cap ? lambang() : amplop(), side: THREE.DoubleSide, alphaTest: 0.5 });
  const kumpulan = new THREE.InstancedMesh(badan, mat, n), o = new THREE.Object3D();
  kumpulan.frustumCulled = false;
  kumpulan.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return g.fx.run(dur, (k, _, t) => {
    for (let i = 0; i < n; i++) {
      o.quaternion.copy(g.camera.quaternion);
      o.scale.setScalar(1);
      taruh(o, i, k, t);
      o.updateMatrix();
      kumpulan.setMatrixAt(i, o.matrix);
    }
    kumpulan.instanceMatrix.needsUpdate = true;
  }, kumpulan, () => { kumpulan.dispose(); badan.dispose(); mat.dispose(); });
}

function stempel(g: Game, pos: THREE.Vector3, besar: number) {
  g.sound.play("cap", besar / 2);
  kiriman(g, 1, 0.82, (o, _, k) => {
    o.position.copy(pos);
    o.rotateZ(0.13 - k * 0.2);
    o.scale.setScalar(besar * (1 + Math.max(0, 1 - k * 5) ** 2) * Math.min(1, (1 - k) * 5));
  }, true);
  g.fx.sparks(pos, 16, 4, WARNA);
}

function simpanCap(g: Game, n: number, pulih = 0) {
  const f = g.store.state.player, lama = f.cap ?? 0, cap = Math.min(MAKS_CAP, lama + n);
  const hp = Math.min(f.max, f.hp + pulih);
  g.store.set({ player: { ...f, cap, hp }, hud: true });
  const pesan = cap === lama ? "CAP PENUH" : `+${cap - lama} CAP`;
  g.popup(g.lion.at(0, g.lion.height + 0.39), hp > f.hp ? `+${hp - f.hp} HP  ${pesan}` : pesan, "buff");
}

// Pusaran berbentuk corong. Surat naik mengelilingi sasaran, lalu berlipat masuk ke pusat.
function topan(g: Game, pusat: THREE.Vector3, dur: number, kuat: () => number) {
  const n = 42;
  kiriman(g, n, dur, (o, i, k, t) => {
    const naik = (acak(i + 14) + t * 0.36) % 1;
    const masuk = ease.in2(Math.max(0, (k - 0.78) / 0.22));
    const r = (1.28 + naik * naik * 2.55 + acak(i) * 0.49) * (1 - masuk) * (0.85 + kuat() * 0.24);
    const sudut = TAU * (i / n + t * (0.59 + acak(i + 33) * 0.23) + naik * 0.35);
    o.position.copy(pusat).add(v(Math.sin(sudut) * r, (naik * 5.9 - 1) * (1 - masuk), Math.cos(sudut) * r));
    o.rotation.set(0.38 * Math.sin(i + t * 6), sudut, 0.23 + 0.27 * Math.sin(t * 9 + i));
    o.scale.setScalar((0.26 + acak(i) * 0.46) * Math.min(1, k * 6, (1 - k) * 12, naik * 9, (1 - naik) * 9));
  });
  // Tiga pita angin melilit di sela-sela surat.
  for (let j = 0; j < 3; j++) {
    const lengkung = new THREE.TorusGeometry(1, 0.018, 4, 48, Math.PI * 1.38);
    const mat = new THREE.MeshBasicMaterial({ color: j === 1 ? EMAS : HIJAU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const pita = new THREE.Mesh(lengkung, mat);
    pita.userData.own = true;
    g.fx.run(dur, (k, _, t) => {
      const u = (j / 3 + t * 0.46) % 1;
      pita.position.copy(pusat); pita.position.y += u * 4.5 - 0.7;
      pita.rotation.set(Math.PI * 0.45, 0.23, t * 8 + j * 2);
      pita.scale.setScalar((1.77 + u * u * 2) * (0.85 + kuat() * 0.24) * Math.min(1, (1 - k) * 6));
      mat.opacity = Math.sin(u * Math.PI) * Math.min(1, k * 4);
    }, pita);
  }
}

// Dua garis tipis di ujung selaput. Sampel lintasan memakai waktu agar panjang
// jejak tidak tergantung fps. Ujung belakang menyusul saat Layangga berhenti.
function jejak(g: Game, a: Actor, dur: number, warna = HIJAU) {
  const umur = 0.21, n = 12;
  for (const sisi of [-1, 1]) {
    const geo = new THREE.PlaneGeometry(1, 1, 1, n);
    const mat = new THREE.MeshBasicMaterial({ color: warna, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const pita = new THREE.Mesh(geo, mat);
    pita.frustumCulled = false;
    pita.userData.own = true;
    const titik = geo.getAttribute("position");
    const ujung = () => a.at(-0.12, 0.49, sisi * 0.4);
    const riwayat = [{ t: 0, p: ujung() }];
    const vektor = new THREE.Vector3();
    g.fx.run(dur + umur, (_, dt, t) => {
      if (dt > 0 && t <= dur) riwayat.push({ t, p: ujung() });
      while (riwayat.length > 1 && riwayat[1].t < t - umur) riwayat.shift();
      let j = 0;
      for (let i = 0; i <= n; i++) {
        const u = i / n, waktu = Math.max(0, t - (1 - u) * umur);
        while (j + 1 < riwayat.length && riwayat[j + 1].t < waktu) j++;
        const awal = riwayat[j], akhir = riwayat[j + 1] ?? awal;
        vektor.lerpVectors(awal.p, akhir.p, (waktu - awal.t) / (akhir.t - awal.t || 1));
        const lebar = 0.034 * Math.sin(u * Math.PI);
        titik.setXYZ(i * 2, vektor.x, vektor.y + lebar, vektor.z);
        titik.setXYZ(i * 2 + 1, vektor.x, vektor.y - lebar, vektor.z);
      }
      titik.needsUpdate = true;
      mat.opacity = 0.66 * THREE.MathUtils.clamp((dur + umur - t) / umur, 0, 1);
    }, pita);
  }
}

// Menolak dari bahu lawan, mengerem dengan selaput, lalu melipat kaki saat menyentuh lantai.
async function kembali(g: Game, a: Actor, dur: number, tinggi: number) {
  const awal = a.pos.clone();
  a.play("leap");
  jejak(g, a, dur - 0.12, EMAS);
  await g.tween(dur, k => {
    const u = k * (1.4 - 0.4 * k);
    a.pos.lerpVectors(awal, a.home, u);
    a.pos.y += tinggi * 4 * k * (1 - k);
    a.pos.x += 0.72 * Math.sin(Math.PI * k);
    if (a.playing === "leap") a.sudutTerbang = -0.28 * Math.cos(Math.PI * k);
    if (k >= 0.88 && a.playing === "leap") a.play("land", { then: "idle" });
  });
  g.fx.dust(a.pos, 8, 0.7);
  g.sound.play("land");
}

export const LAYANGGA: Record<string, Adegan> = {
  /** Berlari di lantai, menerkam lalu memantul untuk satu sabetan dari atas. */
  async kilat(g, a, d, hit) {
    g.cam.cut(t => shot(P(a, 4.3, -2.1 + t * 0.65, 0.78), a.center, 38));
    a.play("windup");
    g.fx.gather(a.center, 14, 1.3, WARNA); g.sound.play("layangga");
    await g.wait(0.36);
    g.store.set({ card: null });
    // Pertahankan arah gerak kiri ke kanan sepanjang kedua benturan.
    g.cam.cut(() => shot(v(9.1, 2.55, 3.48), mixv(a.center, d.center, 0.52), 43, { range: 11 }));
    const nilai = [];
    for (const awal of [true, false]) {
      const lead = awal ? 1.05 : 0.92;
      const tekan = g.ring("serang", lead);
      const lari = awal ? 0.52 : 0;
      const asal = awal ? P(a, 1.95, 0, 0) : a.pos.clone();
      const depan = P(d, 1.4, awal ? 0.14 : 0.49, awal ? 0.53 : 0.83);
      if (awal) {
        a.play("run", { speed: 1.54 });
        g.sound.play("dash"); g.fx.dust(a.pos, 8, 0.7);
      }
      // Satu jam dengan cincin serang, termasuk pada kecepatan 2x.
      let lepas = false;
      await g.tween(lead, u => {
        const t = u * lead;
        if (t < lari) {
          a.pos.lerpVectors(a.home, asal, t / lari);
          return;
        }
        if (!lepas) {
          lepas = true;
          a.pos.copy(asal);
          if (awal) g.fx.dust(asal, 6, 0.55);
          a.play("leap"); g.sound.play("whoosh");
          jejak(g, a, lead - lari);
        }
        const k = (t - lari) / (lead - lari);
        // Satu parabola utuh untuk pantulan. Momentum menjauh habis di puncak.
        const parabola = 4 * k * (1 - k);
        a.pos.lerpVectors(asal, depan, k);
        a.pos.y += (awal ? 0.47 : 1.54) * parabola;
        if (!awal) {
          a.pos.z += 2.18 * parabola;
          a.pos.x += 0.7 * parabola;
        }
        if (a.playing === "leap") a.sudutTerbang = (awal ? 0.25 : 0.44) * (1 - 2 * k);
        if (t >= lead - 0.084 && a.playing === "leap") a.play("strike");
      });
      const q = await tekan;
      nilai.push(q);
      const c = d.at(0.86, depan.y + 0.48, depan.x);
      g.vfx.slash(c, awal ? 2.7 : 3.3, awal ? -0.82 : 0.9, "angin", 0.32, awal ? -1 : 1);
      g.vfx.star(c, 1.9, "emas"); g.fx.sparks(c, 14, 7, WARNA);
      flinch(g, d); hit(awal ? 0.45 : 0.55, !awal, ATK[q]);
      g.sound.play(awal ? "hit" : "heavy"); g.hitstop(awal ? 0.055 : 0.085); g.shake(awal ? 0.23 : 0.38);
      await g.wait(0.075);
    }
    void knock(g, d, 0.48);
    await kembali(g, a, 0.76, 1.08);
    stempel(g, a.at(1.2, 1.2, -0.26), 1.14);
    simpanCap(g, nilai.every(q => q === "perfect") ? 2 : 1);
    await g.wait(0.76);
  },

  /** Pilih amplop yang menyala. Kiriman yang terkena bidikan mendapat pengali penuh. */
  async surat(g, a, d, hit) {
    const cap = g.store.state.player.cap ?? 0;
    a.play("roar", { then: "idle" }); g.sound.play("kertas");
    // Arahkan deretan surat sejajar kamera agar Jingga terlihat di sisi kanan.
    const kamera = P(a, 5.55, -3.25, 1.6);
    g.cam.cut(shot(kamera, a.at(0, 1.3), 44, { range: 6 }));
    const kanan = v(-5.55, 0, 3.25).normalize();
    const pos = [-1, 0, 1].map(x => a.at(0.34, x ? 1.13 : 2.72, 0.2).addScaledVector(kanan, x * 1.86));
    const hasil: boolean[] = [];
    const baris = kiriman(g, 3, 10, (o, i, k, t) => {
      o.position.lerpVectors(a.center, pos[i], ease.out(Math.min(1, k * 20)));
      o.rotateZ(0.14 * Math.sin(t * 2 + i));
      o.scale.setScalar((hasil[i] === false ? 0.85 : 1.48) * Math.min(1, t * 4));
    });
    await g.wait(0.68);
    g.store.set({ card: null });
    await g.tangkas.bidik(pos.map(p => () => p), 0.78, 1.06, (i, ok) => {
      hasil[i] = ok;
      if (ok) { g.vfx.star(pos[i], 2.4, "emas"); g.fx.sparks(pos[i], 12, 4, WARNA); }
    });
    await g.wait(0.42);
    g.fx.stop(baris);
    g.cam.cut((t) => shot(v(9.1, 2.7 - t * 0.4, 3.48), v(0, 1.4, 0), 43, { range: 12 }));
    g.sound.play("topan", 1.1);
    const tujuan = d.at(0.8, 1.36);
    for (let i = 0; i < pos.length; i++) {
      const mul = hasil[i] ? 1.22 : 0.76;
      a.play("roar", { then: "idle", speed: 1.86, restart: true });
      g.sound.play("whoosh");
      kiriman(g, 1 + cap, 0.44, (o, j, k) => {
        const arah = j % 2 ? 1 : -1;
        o.position.lerpVectors(pos[i], tujuan, k * k);
        o.position.z -= Math.sin(k * Math.PI) * 1.05;
        o.position.x += Math.sin(k * Math.PI) * (i - 1 + arah * j * 0.38);
        o.position.y += Math.sin(k * Math.PI) * (0.62 + j * 0.45);
        o.rotateZ(arah * Math.sin(k * Math.PI) * 0.66);
        o.scale.setScalar((j ? 0.36 : 0.82) * Math.min(1, k * 3.8));
      });
      await g.wait(0.44);
      const akhir = i === pos.length - 1;
      g.vfx.blast(tujuan, 2.4 + cap * 0.39, "angin", 0.47);
      g.fx.sparks(tujuan, 26, 7, WARNA); g.shake(0.32); g.sound.play("hit");
      flinch(g, d); hit(1 / 3, akhir, mul);
      if (akhir) { stempel(g, d.at(1.18, 1.85), 3); void knock(g, d, 0.6); }
    }
    a.play("idle"); await g.wait(1.2);
  },

  /** Jingga melempar bekal. Pemain menahan tombol sampai tepat di zona emas. */
  async bekal(g, a) {
    const man = g.raka, beri = man.at(0.42, 1.28), terima = a.at(0.34, 0.68);
    g.cam.cut((t) => shot(v(0.65 - t * 0.18, 1.38, -3.2), mixv(man.center, a.center, 0.55), 40, { range: 7 }));
    man.play("command", { restart: true }); a.play("windup");
    g.sound.play("whoosh");
    kiriman(g, 1, 0.78, (o, _, k) => {
      o.position.lerpVectors(beri, terima, k);
      o.position.y += 1.3 * Math.sin(k * Math.PI);
      o.rotateZ(0.46 * Math.sin(TAU * k)); o.scale.setScalar(0.54);
    });
    await g.wait(0.53);
    a.play("roar", { then: "idle" });
    await g.wait(0.25);
    man.play("idle"); g.store.set({ card: null });
    g.fx.gather(terima, 22, 1.6, WARNA); g.sound.play("cap");
    const tahan = g.tangkas.tahan(4.2);
    const tanda = kiriman(g, 1, 10, (o, _, _k, t) => {
      o.position.copy(terima); o.position.y += 1.26 + 0.09 * Math.sin(t * 3);
      o.scale.setScalar(0.68 + tahan.isi.k * 0.92);
    }, true);
    const q = await tahan.hasil;
    g.fx.stop(tanda);
    await g.wait(0.42);
    const penuh = q === "perfect", pulih = penuh ? 45 : q === "good" ? 30 : 15;
    a.play("roar", { then: "idle" }); g.sound.play("buff"); g.fx.ring(a.pos, HIJAU, 2.2);
    g.fx.light(terima, HIJAU, 24, 1.3); g.fx.sigil(a.pos, HIJAU, 4.6, 1.2);
    g.fx.emit({ n: 26, pos: a.pos, spread: [1, 0.2, 1], dir: v(0, 1, 0), cone: 0.16, speed: [1.7, 3.2], life: [0.6, 1.2], colors: WARNA, gain: 2.4, kind: "leaf", size: [0.18, 0.03] });
    simpanCap(g, penuh ? 2 : 1, pulih);
    await g.wait(1.18);
  },

  /** Pamungkas: kumpulkan angin, lingkari target, lalu terjun dari puncak pusaran. */
  async topan(g, a, d, hit) {
    const cap = g.store.state.player.cap ?? 0, pusat = d.at(0, 1.2);
    void gloom(g, 0.82, 0.92, "#145c58"); void runes(g, 1.75, 0.92, HIJAU);
    g.cam.cut((t) => shot(P(a, 5.8 - t * 0.55, -1.7 + t, 0.51), a.at(0, 0.87), 38, { roll: -4 + t * 3 }));
    a.play("windup"); a.setAura(HIJAU, 0.52);
    g.fx.sigil(a.pos, EMAS, 5.8, 2.3); g.sound.play("charge", 1.35);
    g.fx.gather(a.center, 38, 2.6, WARNA);
    await g.wait(1.15);
    a.play("roar"); g.sound.play("layangga"); g.fx.ring(a.pos, TERANG, 6);
    g.fx.light(a.center, HIJAU, 60, 1.2); g.store.set({ card: null });
    await g.wait(0.58);
    const atas = P(d, 1.3, 0, 4.7);
    a.setAura(HIJAU, 0); a.play("leap"); g.sound.play("dash");
    g.cam.cut(t => shot(v(9.3, 2 + t * 1.5, 1.3), v(0, 2.6, -0.4), 45, { range: 12, roll: 6 - t * 5 }));
    jejak(g, a, 0.83); g.fx.dustRing(a.pos, 1.1);
    const masuk = P(d, 3.8, 0, 1.72);
    await g.tween(0.83, k => {
      a.pos.lerpVectors(a.home, masuk, k);
      a.pos.y += 0.44 * Math.sin(k * Math.PI);
      a.pos.x -= 0.91 * Math.sin(k * Math.PI);
      a.facing = Math.PI - 1.47 * k * k;
      a.sudutTerbang = 0.48 - 0.36 * k;
    });
    d.play("guard");
    g.cam.cut(t => g.orbit(d.at(0, 2.5), -26 + t * 15, 17, 11.6, 45, { range: 14, roll: -4 }));
    const tekan = g.mash(2.15);
    topan(g, pusat, 4.2, () => tekan.k);
    g.sound.play("topan", 3.75); g.sound.play("kertas", 3);
    g.fx.light(pusat, HIJAU, 50, 4, { hold: true });
    g.fx.sigil(d.pos, EMAS, 7, 4.45);
    jejak(g, a, 2.15);
    await g.tween(2.15, k => {
      const sudut = k * TAU, r = 3.8 - 2.5 * k;
      a.pos.set(d.home.x + r * Math.sin(sudut), 1.72 + k * 2.98, d.home.z + r * Math.cos(sudut));
      // Arah singgung spiral, lalu putar masuk ke pusat menjelang puncak.
      const putar = THREE.MathUtils.smoothstep(k, 0.78, 1);
      a.facing = sudut + Math.PI - (1 - putar) * Math.atan2(r * TAU, 2.5);
      a.sudutTerbang = 0.12 + 0.18 * Math.sin(k * Math.PI);
      g.rumble(0.14 + tekan.k * 0.26);
    });
    await tekan.done;
    a.face(d.pos); a.play("roar", { speed: 0.84 });
    g.fx.light(atas.clone().add(v(0.6, 1.5, -1.4)), "#ffedc1", 8, 1.1, { dist: 4, hold: true });
    g.cam.cut(t => shot(atas.clone().add(v(1.2 - t, -0.6, -5.8)), a.center, 40, { roll: -6, range: 7 }));
    g.sound.redam(1.65); g.sound.play("cap", cap); g.fx.gather(a.center, 48, 2, WARNA);
    await g.wait(0.78);
    g.cam.cut(t => shot(P(d, 6.8 - t, 7.4 - t, 3.9), d.at(0.28, 2.6 - t * 1.1), 45, { range: 14, roll: 5 }));
    const tekanAkhir = g.ring("serang", 1.22);
    a.play("leap"); g.sound.play("fall"); jejak(g, a, 1.22, EMAS);
    const sasaran = P(d, 0.92, 0, 0.54);
    await g.tween(1.22, k => {
      a.pos.lerpVectors(atas, sasaran, k * k);
      a.pos.z += 0.89 * Math.sin(Math.PI * k);
      a.sudutTerbang = -1.16 * THREE.MathUtils.smoothstep(k, 0, 0.72);
    });
    const q = await tekanAkhir, kekuatan = (0.88 + tekan.k * 0.23) * ATK[q];
    a.play("strike"); g.hitstop(0.14); g.rumble(0);
    g.sound.play("mega"); g.shake(0.92); g.punch(0.26, 0.02, 0.52); g.shockwave(pusat, 0.1);
    g.vfx.boom(pusat, 4 + cap * 0.38, "angin"); g.fx.ring(d.pos, TERANG, 8);
    g.fx.sparks(pusat, 88, 13, WARNA); g.fx.debris(d.pos, 26, 7);
    flinch(g, d, 1.8); hit(0.72, false, kekuatan);
    await g.wait(0.1);
    const balik = kembali(g, a, 0.96, 1.72);
    await g.wait(0.35);
    g.cam.cut(t => shot(P(d, 7.8 + t * 0.75, 1.8, 1.12), d.at(0, 1.62), 44, { range: 9 }));
    stempel(g, d.at(1.58, 1.86), 4.5 + cap * 0.38);
    g.fx.light(pusat, EMAS, 68, 0.7);
    g.shake(0.46); flinch(g, d); hit(0.28, true, kekuatan);
    void knock(g, d, 0.86);
    await balik;
    void gloom(g, 0, 0.76, "#145c58"); void runes(g, 0, 0.76);
    await g.wait(0.83);
  },
};

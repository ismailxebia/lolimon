/** PENGIKUT: monster imut yang menapaki jejak pemain. Saat pemain lari ia mengejar di jejak yang sama; saat pemain berhenti ia mendekat, duduk, lalu punya kesibukan sendiri. */
import * as THREE from "three";
import { finish, hx } from "../textures";
import { Actor, type Sheet } from "../sprite";
import { TINGGI_IMUT } from "../tokoh/imut";
import type { Makhluk } from "../tokoh/makhluk";
import { ARAH, kini, layarKini, tinggi, type Halangan, type P2 } from "./denah";

const rnd = (a: number, b: number) => a + Math.random() * (b - a), sudut = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), jepit = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
/** jarak ideal di belakang pemain, sepanjang jejak (satuan). */
const JARAK = 1.05, LAJU_MAKS = 6.2, JARI = 0.15;
/** panjang satu putaran langkah (satuan) dan putaran per detik klip aslinya. */
const LARI = { putaran: 1.0, asli: 2.2 }, JALAN = { putaran: 0.36, asli: 1.6 };
export interface Hub {
  bunyi: (n: string, p?: number) => void;
  /** telapak kecil menyentuh tanah. */
  tapak: (p: THREE.Vector3, hadap: number, kuat: number) => void;
  /** kepulan debu: 1 = mendarat, 2 = muncul. */
  debu: (p: THREE.Vector3, besar: number) => void;
}
type Laku = "duduk" | "berdiri" | "lihat" | "cium" | "goyang" | "senang" | "tidur" | "kupu";

export class Pengikut {
  a: Actor; private m!: Makhluk; private spesies = "";
  /** jejak pemain: letak dan panjang kumulatifnya. Titik terakhir selalu letak pemain sekarang. */
  private jejak: { x: number; z: number; s: number }[] = [];
  private s = 0; private laju = 0; private lajuP = 0; private vp = new THREE.Vector2(); private p0 = new THREE.Vector3();
  private mode: "ikut" | "dekat" | "santai" | "takut" = "santai"; private tunggu = -1;
  /** simpangan dari jejak: `sisih` sisa pintas jalan dan menghindar, `geser` memilih sisi supaya tidak tertutup badan pemain. */
  /** `mau` = letak yang dituju frame ini; badan mengejarnya lewat pegas teredam (`gerak` = kecepatannya), jadi laju tidak pernah berubah mendadak. */
  private mau = new THREE.Vector2(); private gerak = new THREE.Vector2();
  private sisih = new THREE.Vector2(); private geser = 0; private pihak = 1; private halang = 0;
  private h = 0; private vh = 0; private fase0 = 0; private langkah = 0; private diamP = 0; private benih = Math.random() * 90;
  private laku: Laku = "berdiri"; private t = 0; private lama = 0; private tuju: P2 = [0, 0]; private lalu?: Laku; private macet = 0; private pandang = { x: 0, y: 0 };
  private hati: { m: THREE.Mesh; t: number; x: number }[] = [];
  constructor(id: string, private sheets: Record<string, Sheet>, scene: THREE.Scene, cahaya: THREE.Vector3, public rintang: Halangan, private hub: Hub) {
    this.a = new Actor(`${id}-imut`, sheets[`${id}-imut`], scene, cahaya, { near: 0.22, blob: 0.72, height: TINGGI_IMUT, glow: 1.1 }); this.pakai(id);
    const G = [".kk.kk.", "krrkrrk", "krwrrrk", "krrrrrk", ".krrrk.", "..krk..", "...k..."], P: Record<string, string> = { k: "#7a1c38", r: "#f0506e", w: "#ffd8de" }, d = new Uint8Array(7 * 7 * 4);
    G.forEach((b, y) => [...b].forEach((c, x) => { if (P[c]) d.set([...hx(P[c]), 255], ((6 - y) * 7 + x) * 4); }));
    const mat = new THREE.MeshBasicMaterial({ map: finish(7, 7, d, true, false), transparent: true, alphaTest: 0.5 }), geo = new THREE.PlaneGeometry(0.2, 0.2);
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(geo, mat); m.visible = false; m.rotation.set(-0.45, ARAH, 0, "YXZ"); m.renderOrder = 19; scene.add(m); this.hati.push({ m, t: 9, x: 0 }); }
  }
  get pos() { return this.a.pos; }
  get kecepatan() { return this.laju; }
  get jenis() { return this.spesies; }
  /** `false` = pemain belum punya monster: tidak ada yang mengekor, di adegan mana pun. */
  ada = true;
  pakai(id: string) { this.m = this.sheets[`${id}-imut`].live as Makhluk; if (this.spesies && this.spesies !== id) this.a.swap(`${id}-imut`, this.sheets[`${id}-imut`]); this.spesies = id; }
  /** letakkan di samping pemain tanpa berjalan (masuk map, pulang dari duel): `kanan` dan `depan` menurut layar. */
  taruh(p: THREE.Vector3, kanan = -0.85, depan = 0.25) {
    let x = p.x, z = p.z; for (const [a, b] of [layarKini(kanan, depan), layarKini(-kanan, depan), layarKini(kanan, -depan), layarKini(0, 0.8), [0, 0]]) if (this.rintang.bisa(p.x + a, p.z + b, p.y, JARI)) { x = p.x + a; z = p.z + b; break; }
    this.pasang(x, z, p);
  }
  /** selama adegan, letak dan geraknya diatur adegan itu sendiri. */
  diatur = false;
  /** mulai mengikuti dari titik ini. */
  pasang(x: number, z: number, p: THREE.Vector3) {
    this.diatur = false; this.a.guling = 0; this.a.speed = 1; this.a.scale = 1; this.a.pos.set(x, tinggi(x, z), z); this.a.lantai = this.a.pos.y; this.mau.set(x, z); this.gerak.set(0, 0); this.a.face(p); this.p0.copy(p); this.vp.set(0, 0); this.jejak = [{ x, z, s: 0 }]; this.s = this.laju = this.lajuP = this.h = this.vh = this.geser = 0; this.sisih.set(0, 0); this.mode = "santai"; this.tunggu = -1; this.mulai("berdiri", rnd(0.8, 1.6)); this.a.play("idle"); this.a.visible = true;
  }
  takut() { this.mode = "takut"; this.laju = 0; this.a.play("takut"); }
  /** disentuh pemain: melompat senang. */
  elus() { if (this.mode === "takut" || this.laju > 1.2) return; this.mode = "santai"; this.mulai("senang", 1.34); this.hub.bunyi(`imut-${this.spesies}`); this.hati.forEach((q, i) => { q.t = -i * 0.16; q.x = (i - 1) * 0.26; }); }
  private mulai(l: Laku, lama: number) { this.laku = l; this.t = 0; this.lama = lama; if (l === "lihat") this.pandang = { x: rnd(-60, 60), y: rnd(-14, 12) }; }

  /* ---------- jejak ---------- */
  private catat(x: number, z: number) {
    const J = this.jejak, a = J[J.length - 1], b = J[J.length - 2]; if (!a) { J.push({ x, z, s: 0 }); return; }
    if (!b || Math.hypot(a.x - b.x, a.z - b.z) > 0.07) J.push({ x, z, s: a.s + Math.hypot(x - a.x, z - a.z) }); else { a.x = x; a.z = z; a.s = b.s + Math.hypot(x - b.x, z - b.z); }
    while (J.length > 4 && J[1].s < this.s - 1) J.shift();
  }
  private get ujung() { return this.jejak[this.jejak.length - 1].s; }
  private titik(s: number): P2 { const J = this.jejak; if (s <= J[0].s) return [J[0].x, J[0].z]; for (let i = 1; i < J.length; i++) if (s <= J[i].s) { const a = J[i - 1], b = J[i], k = (s - a.s) / Math.max(1e-5, b.s - a.s); return [a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k]; } const e = J[J.length - 1]; return [e.x, e.z]; }
  /** belokan patah pada jejak dilunakkan: rata-rata tiga titik di sekitarnya. */
  private halus(s: number): P2 { const a = this.titik(s - 0.24), b = this.titik(s), c = this.titik(Math.min(this.ujung, s + 0.24)); return [(a[0] + b[0] * 2 + c[0]) / 4, (a[1] + b[1] * 2 + c[1]) / 4]; }
  private kejar(p: THREE.Vector3) {
    const x = this.mau.x, z = this.mau.y, J: P2[] = [[x, z]]; let bebas = true; const L = Math.hypot(p.x - x, p.z - z), n = Math.ceil(L / 0.2); let y = tinggi(x, z);
    for (let i = 1; i < n; i++) { const a = x + ((p.x - x) * i) / n, b = z + ((p.z - z) * i) / n; if (!this.rintang.bisa(a, b, y, JARI)) { bebas = false; break; } y = tinggi(a, b); }
    if (!bebas) J.push(...this.rintang.jalur(x, z, p.x, p.z)); J.push([p.x, p.z]);
    this.jejak = []; let s = 0; J.forEach(([a, b], i) => { if (i) s += Math.hypot(a - J[i - 1][0], b - J[i - 1][1]); this.jejak.push({ x: a, z: b, s }); }); this.s = 0; this.sisih.set(0, 0); this.geser = 0; this.mode = "ikut"; this.macet = 0;
  }

  /* ---------- tiap frame ---------- */
  update(dt: number, T: number, pemain: Actor, k: { bicara?: THREE.Vector3; kupu?: THREE.Vector3 }, cam: THREE.Camera) {
    if (!this.ada) { this.a.visible = false; this.a.pos.y = -60; this.a.lantai = -60; this.p0.copy(pemain.pos); this.a.update(dt, cam); return; }
    if (this.diatur) { const a = this.a; a.squash += (0 - a.squash) * Math.min(1, dt * 9); this.p0.copy(pemain.pos); this.m.laju = this.m.belok = this.m.naik = 0; this.m.lihat.toleh = this.m.lihat.tunduk = 0; a.update(dt, cam); this.hatiNaik(dt); return; }
    const a = this.a, p = pemain.pos, dari = a.pos.clone(), dx = p.x - this.p0.x, dz = p.z - this.p0.z, L = Math.hypot(dx, dz), d = Math.max(dt, 1e-4);
    if (L > 2.5) this.taruh(p);
    this.p0.copy(p); this.lajuP += (L / d - this.lajuP) * Math.min(1, dt * 14); this.vp.lerp(new THREE.Vector2(dx / d, dz / d), Math.min(1, dt * 14)); this.diamP = this.lajuP < 0.3 ? this.diamP + dt : 0;
    if (L > 1e-5 || !this.jejak.length) this.catat(p.x, p.z);
    const jauh = Math.hypot(p.x - a.pos.x, p.z - a.pos.z); let x = this.mau.x, z = this.mau.y;
    if (this.mode === "ikut") [x, z] = this.mengikuti(dt, T, p, jauh);
    else if (this.mode !== "takut") {
      // pemain pergi: sadar sebentar, lalu mengejar
      if (this.lajuP > 0.6 && (jauh > 1.0 || this.menuju(jauh) < 0.2)) { if (this.tunggu < 0) this.tunggu = this.laku === "tidur" ? 0.42 : this.laku === "duduk" ? rnd(0.2, 0.32) : rnd(0.08, 0.2); this.tunggu -= dt; if (this.tunggu <= 0) { this.tunggu = -1; if (this.laku === "duduk" || this.laku === "tidur") this.loncat(1.7); this.kejar(p); } else if (a.playing !== "idle") a.play("idle"); }
      else this.tunggu = -1;
      if (this.tunggu < 0 && this.mode === "dekat") [x, z] = this.mendekat(dt, p);
      else if (this.mode === "santai" && this.tunggu < 0) this.santai(dt, T, p, k, jauh);
      if (this.mode === "santai") this.laju = Math.max(0, this.laju - dt * 14);
      // pemain lari ke arahnya: minggir
      if (this.lajuP > 1 && jauh < 0.95 && this.menuju(jauh) > 0.75) [x, z] = this.minggir(dt, p, x, z);
    } else a.facing += sudut(Math.atan2(7.6 - a.pos.x, -12 - a.pos.z) - a.facing) * Math.min(1, dt * 6);
    this.mau.set(x, z); { const w = 26, e = Math.exp(-w * dt); for (const [i, k, m] of [["x", "x", x], ["z", "y", z]] as const) { const o = a.pos[i] - m, q = (this.gerak[k] + w * o) * dt; this.gerak[k] = (this.gerak[k] - w * q) * e; a.pos[i] = m + (o + q) * e; } }
    const gx = a.pos.x - dari.x, gz = a.pos.z - dari.z, nyata = Math.hypot(gx, gz) / d, muka0 = a.facing;
    if (nyata > 0.3) a.facing += jepit(sudut(Math.atan2(gx, gz) - a.facing) * (1 - Math.exp(-dt * (6 + Math.min(6, nyata * 1.4)))), -13 * dt, 13 * dt);
    this.badan(dt, nyata, muka0); this.kepala(T, pemain, k, jauh); this.klip(dt, nyata);
    a.update(dt, cam); this.hatiNaik(dt);
  }
  /** seberapa lurus pemain bergerak ke arah hewan ini (-1..1). */
  private menuju(jauh: number) { const { x, z } = this.a.pos, l = this.vp.length(); return l < 0.3 || jauh < 1e-3 ? 0 : (this.vp.x * (x - this.p0.x) + this.vp.y * (z - this.p0.z)) / (l * jauh); }
  private mengikuti(dt: number, T: number, p: THREE.Vector3, jauh: number): P2 {
    const a = this.a, J = this.jejak, sisa = this.ujung - this.s, dekati = this.menuju(jauh) > 0.55 && jauh < 1.7;
    // memintas: kalau jejak berikutnya lewat di dekatnya, tidak perlu memutar dulu
    for (let i = J.length - 1; i > 0 && J[i].s > this.s + 0.4; i--) if (Math.hypot(J[i].x - a.pos.x, J[i].z - a.pos.z) < 0.36) { const o = this.halus(this.s); this.s = J[i].s; const n = this.halus(this.s); this.sisih.x += o[0] - n[0]; this.sisih.y += o[1] - n[1]; break; }
    // laju: menjaga jarak, dengan irama kecil yang tidak rata seperti hewan sungguhan
    let mau = dekati ? 0 : jepit(this.lajuP + (sisa - JARAK) * 2.7, 0, LAJU_MAKS) * (1 + 0.07 * Math.sin(T * 1.7 + this.benih) + 0.05 * Math.sin(T * 4.1 + this.benih)); if (sisa < JARAK * 0.62 || jauh < 0.62) mau = Math.min(mau, this.lajuP * 0.5); if (mau < 0.5 && this.lajuP < 0.5) mau = 0;
    this.laju += jepit(mau - this.laju, -17 * dt, 12 * dt); this.s = Math.min(this.ujung, this.s + this.laju * dt);
    const [x, z] = this.halus(this.s), q = this.titik(Math.min(this.ujung, this.s + 0.3)), r = this.titik(this.s - 0.3), ax = q[0] - r[0], az = q[1] - r[1], l = Math.hypot(ax, az) || 1, nx = -az / l, nz = ax / l, tegak = Math.abs((ax * kini.depan.x + az * kini.depan.z) / l) ** 1.4;
    // lari naik turun layar: bergeser ke samping supaya tidak tertutup badan pemain
    const samping = this.pihak * 0.52 * tegak + 0.1 * Math.sin(T * 0.9 + this.benih) + 0.05 * Math.sin(T * 2.3 + this.benih * 2), y = a.pos.y - this.h, ok = (g: number) => this.rintang.bisa(x + nx * g + this.sisih.x, z + nz * g + this.sisih.y, y, JARI);
    let g = samping; if (!ok(g)) { this.halang += dt; if (this.halang > 0.25 && ok(-g)) { this.pihak *= -1; this.halang = 0; g = -g; } else g = ok(g * 0.45) ? g * 0.45 : 0; } else this.halang = 0;
    this.geser += (g - this.geser) * (1 - Math.exp(-dt * (g ? 2.6 : 7))); this.sisih.multiplyScalar(Math.exp(-dt * (1.2 + this.laju * 0.6)));
    if (dekati && jauh < 1) { const [mx, mz] = this.minggir(dt, p, 0, 0); this.sisih.x += mx; this.sisih.y += mz; }
    if (this.diamP > 0.12 && this.laju < 0.7) this.berhenti(p);
    // tertinggal terlalu jauh atau tersangkut: muncul lagi di dekat pemain
    this.macet = jauh > 3.4 ? this.macet + dt : 0; if (jauh > 11 || this.macet > 4) { this.hub.debu(a.pos, 1.6); this.taruh(p); this.hub.debu(a.pos, 1.6); return [a.pos.x, a.pos.z]; }
    return [x + nx * this.geser + this.sisih.x, z + nz * this.geser + this.sisih.y];
  }
  /** langkah kecil ke samping garis lari pemain. */
  private minggir(dt: number, p: THREE.Vector3, x: number, z: number): P2 {
    const l = this.vp.length() || 1, nx = -this.vp.y / l, nz = this.vp.x / l, { pos } = this.a, sisi = Math.sign((pos.x - p.x) * nx + (pos.z - p.z) * nz) || this.pihak;
    for (const s of [sisi, -sisi]) { const u = nx * s * dt * 3.2, w = nz * s * dt * 3.2; if (this.rintang.bisa(pos.x + u * 4, pos.z + w * 4, pos.y - this.h, JARI)) { if (this.h === 0 && this.vh === 0) this.loncat(1.5); return [x + u, z + w]; } } return [x, z];
  }
  /** pemain berhenti: cari tempat di sampingnya yang terlihat dari kamera. */
  private berhenti(p: THREE.Vector3) {
    const { pos } = this.a, y = pos.y - this.h; let m = 1e9; this.lalu = undefined;
    for (const [a, b] of [[0.88, 0.22], [-0.88, 0.22], [0.98, -0.15], [-0.98, -0.15], [0.66, 0.62], [-0.66, 0.62], [0.2, 0.95], [-0.2, 0.95]].map(([a, b]) => layarKini(a, b))) { const x = p.x + a, z = p.z + b; if (!this.rintang.bisa(x, z, p.y, JARI) || Math.abs(tinggi(x, z) - y) > 0.5) continue; const c = Math.hypot(x - pos.x, z - pos.z) + rnd(0, 0.25); if (c < m) { m = c; this.tuju = [x, z]; } }
    const ex = pos.x - p.x, ez = pos.z - p.z, dx = ex * kini.kanan.x + ez * kini.kanan.z, dz = ex * kini.depan.x + ez * kini.depan.z, r = Math.hypot(dx, dz), sudahPas = r > 0.62 && r < 1.35 && (Math.abs(dx) > 0.55 || dz > 0.4); if (m > 8 || sudahPas) { this.mode = "santai"; this.mulai("berdiri", rnd(0.7, 1.5)); } else { this.mode = "dekat"; this.macet = 0; }
  }
  private mendekat(dt: number, p: THREE.Vector3): P2 {
    const pos = { x: this.mau.x, y: this.a.pos.y, z: this.mau.y }, dx = this.tuju[0] - pos.x, dz = this.tuju[1] - pos.z, L = Math.hypot(dx, dz), selesai = () => { this.mode = "santai"; if (this.lalu) this.mulai(this.lalu, rnd(1.6, 2.8)); else this.mulai("berdiri", rnd(0.6, 1.4)); this.lalu = undefined; };
    this.laju += jepit(Math.min(this.lalu ? 0.95 : 2.4, 0.35 + L * 3.2) - this.laju, -14 * dt, 9 * dt); if (L < 0.05) { selesai(); return [pos.x, pos.z]; }
    // memutari pemain, tidak menembusnya
    let ux = dx / L, uz = dz / L; const ex = pos.x - p.x, ez = pos.z - p.z, r = Math.hypot(ex, ez) || 1; if (r < 0.6) { ux += (ex / r) * (0.6 - r) * 5; uz += (ez / r) * (0.6 - r) * 5; const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l; }
    const s = Math.min(L, this.laju * dt), nx = pos.x + ux * s, nz = pos.z + uz * s; this.macet += dt; if (this.macet > 2.4 || !this.rintang.bisa(nx, nz, pos.y - this.h, JARI * 0.8)) { selesai(); return [pos.x, pos.z]; }
    return [nx, nz];
  }
  /** kesibukan saat pemain diam. */
  private santai(dt: number, T: number, p: THREE.Vector3, k: { bicara?: THREE.Vector3; kupu?: THREE.Vector3 }, jauh: number) {
    const a = this.a; this.t += dt; const main = (n: string) => { if (a.playing !== n) a.play(n); };
    main(this.laku === "berdiri" || this.laku === "lihat" ? (this.laku === "lihat" && this.diamP > 5 ? "duduk" : "idle") : this.laku === "kupu" ? "idle" : this.laku);
    // badan ikut menghadap pemain kalau sudah terlalu menyerong; kepalanya menoleh lebih dulu
    const lihat = k.bicara ?? (this.laku === "kupu" && k.kupu ? k.kupu : p), e = sudut(Math.atan2(lihat.x - a.pos.x, lihat.z - a.pos.z) + (this.laku === "duduk" || this.laku === "berdiri" ? Math.sign((p.x - a.pos.x) * kini.kanan.x + (p.z - a.pos.z) * kini.kanan.z) * -0.5 : 0) - a.facing); if (Math.abs(e) > 0.5 && !["tidur", "cium", "goyang", "lihat"].includes(this.laku)) a.facing += e * (1 - Math.exp(-dt * 4.5));
    if (this.laku === "kupu" && k.kupu && this.h === 0 && this.t > 0.7 && Math.sin(T * 5) > 0.9) this.loncat(2.4);
    if (this.t < this.lama) return;
    if (k.bicara) { this.mulai("duduk", 1.5); return; }
    if (this.laku === "berdiri") { this.mulai("duduk", rnd(2.4, 5)); return; }
    if (this.laku === "tidur") { this.t = 0; return; }
    if (this.laku !== "duduk") { this.mulai(jauh > 1.7 ? "berdiri" : "duduk", rnd(1.6, 4)); if (jauh > 1.7) this.berhenti(p); return; }
    const q = Math.random();
    if (this.diamP > 26 && q < 0.6) this.mulai("tidur", 60);
    else if (k.kupu && k.kupu.distanceTo(a.pos) < 2.4 && q < 0.7) this.mulai("kupu", rnd(1.8, 3.2));
    else if (q < 0.34) this.mulai("lihat", rnd(1.3, 2.6));
    else if (q < 0.64) { for (let i = 0; i < 6; i++) { const r = rnd(0, 6.28), x = a.pos.x + Math.cos(r) * rnd(0.4, 0.9), z = a.pos.z + Math.sin(r) * rnd(0.3, 0.7), j = Math.hypot(x - p.x, z - p.z); if (j > 0.6 && j < 1.9 && this.rintang.bisa(x, z, a.pos.y, JARI)) { this.tuju = [x, z]; this.lalu = "cium"; this.mode = "dekat"; this.macet = 0; return; } } this.mulai("cium", 2); }
    else if (q < 0.8) this.mulai("goyang", 0.78); else if (q < 0.9) { this.mulai("senang", 0.67); this.hub.bunyi(`imut-${this.spesies}`, 0.5); } else this.mulai("duduk", rnd(2, 5));
  }
  private loncat(v: number) { if (this.h > 0.01) return; this.vh = v; this.h = 0.001; this.a.squash = -0.1; }
  /** tinggi badan: mengikuti medan, melompat-lompat di tangga, gepeng saat mendarat. */
  private badan(dt: number, nyata: number, muka0: number) {
    const a = this.a, y = tinggi(a.pos.x, a.pos.z), f = 0.3, miring = Math.abs(tinggi(a.pos.x + Math.sin(a.facing) * f, a.pos.z + Math.cos(a.facing) * f) - y);
    if (this.h > 0 || this.vh > 0) { this.vh -= dt * 15; this.h += this.vh * dt; if (this.h <= 0) { this.h = this.vh = 0; a.squash = 0.2; this.hub.debu(a.pos, 0.6); } } else if (miring > 0.11 && miring < 0.5 && nyata > 1.2) this.loncat(1.45);
    a.lantai += (y - a.lantai) * (1 - Math.exp(-dt * 18)); const y0 = a.pos.y; a.pos.y = a.lantai + this.h; a.squash += (0 - a.squash) * Math.min(1, dt * 11);
    this.m.laju = nyata; this.m.belok = (sudut(a.facing - muka0) / Math.max(dt, 1e-3)); this.m.naik = (a.pos.y - y0) / Math.max(dt, 1e-3);
  }
  /** kepala menoleh sendiri: ke jejak saat lari, ke wajah pemain atau lawan bicaranya saat diam. */
  private kepala(T: number, pemain: Actor, k: { bicara?: THREE.Vector3; kupu?: THREE.Vector3 }, jauh: number) {
    const a = this.a, m = this.m, ke = (q: THREE.Vector3, naik: number, batas: number) => { m.lihat.toleh = (jepit(sudut(Math.atan2(q.x - a.pos.x, q.z - a.pos.z) - a.facing), -batas, batas) * 180) / Math.PI; m.lihat.tunduk = jepit((-Math.atan2(q.y + naik - a.pos.y - 0.5, Math.max(0.4, Math.hypot(q.x - a.pos.x, q.z - a.pos.z))) * 180) / Math.PI, -26, 18); };
    if (this.mode === "takut" || this.laku === "tidur" || this.laku === "cium" || this.laku === "goyang") { m.lihat.toleh = m.lihat.tunduk = 0; return; }
    if (this.mode === "ikut") { const [x, z] = this.titik(Math.min(this.ujung, this.s + 0.9)), lirik = Math.sin(T * 0.8 + this.benih) > 0.55; if (lirik) ke(pemain.pos, 1.2, 0.9); else ke(new THREE.Vector3(x, a.pos.y, z), 0.45, 0.6); return; }
    if (this.laku === "lihat") { m.lihat.toleh = this.pandang.x; m.lihat.tunduk = this.pandang.y; return; }
    if (this.laku === "kupu" && k.kupu) { ke(k.kupu, 0, 1.2); return; } if (k.bicara && Math.sin(T * 0.6 + this.benih) > -0.2) { ke(k.bicara, 1.4, 1.1); return; }
    ke(pemain.pos, 1.35, jauh > 0.3 ? 1.1 : 0);
  }
  private klip(dt: number, nyata: number) {
    const a = this.a; this.langkah = this.mode === "ikut" || this.mode === "dekat" ? nyata : 0;
    if (this.mode === "ikut" || this.mode === "dekat") { const lari = nyata > (a.playing === "lari" ? 0.95 : 1.25); if (nyata > 0.22) { const n = lari ? "lari" : "jalan"; if (a.playing !== n) a.play(n, { fase: ["lari", "jalan"].includes(a.playing) ? a.fase : 0 }); const q = lari ? LARI : JALAN; a.speed = Math.max(0.55, nyata / q.putaran / q.asli); } else if (a.playing !== "idle") a.play("idle"); }
    if (a.playing === "lari" || a.playing === "jalan") { const f = a.fase; if (f < this.fase0 && this.h === 0) this.hub.tapak(a.at(0.1, 0, 0.05), a.facing, a.playing === "lari" ? 1 : 0.4); else if (this.fase0 < 0.5 && f >= 0.5 && this.h === 0) this.hub.tapak(a.at(-0.1, 0, -0.05), a.facing, a.playing === "lari" ? 0.6 : 0.3); this.fase0 = f; } else this.fase0 = 0; void dt;
  }
  private hatiNaik(dt: number) { for (const q of this.hati) { q.t += dt; q.m.visible = q.t > 0 && q.t < 1.1; if (q.m.visible) { q.m.rotation.y = kini.az; const k = q.t / 1.1; const [hx, hz] = layarKini(q.x + Math.sin(q.t * 6 + q.x * 9) * 0.05, 0.1); q.m.position.set(this.a.pos.x + hx, this.a.lantai + 1.0 + k * 0.62, this.a.pos.z + hz); q.m.scale.setScalar(k < 0.15 ? k / 0.15 : k > 0.8 ? (1 - k) / 0.2 : 1); } } }
}

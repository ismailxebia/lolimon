/**
 * PASAR TELAGA saat dikunjungi: datang dari jalan timur Padang Watu Tegak, pulang lewat jalan yang sama. Jalan ke hutan beringin di ujung timur masih tertutup akar.
 * Mataharinya dari barat laut, di balik pohon-pohon raksasa: jalan pasarnya teduh berbercak, telaganya terang.
 *  pasar   : Nyi Sari meminta tolong mencari pencuri ikan asapnya
 *  jejak0-2: bekas Kedipa di dermaga, ayunan, dan pohon kepuh
 *  umpan   : dibekali ikan asap untuk menunggu Kedipa
 */
import * as THREE from "three";
import { rnd, v } from "../panggung";
import { Actor } from "../sprite";
import { pedagang } from "../tokoh/karakter/pedagang";
import { wiji } from "../tokoh/karakter/wiji";
import { Tokoh } from "../tokoh/piksel";
import type { Karakter } from "../tokoh/templat";
import { cermin } from "./air";
import { IkanTelaga } from "./ikanTelaga";
import { sebarBerkas, SinarTipis } from "./sinarTipis";
import { angin } from "./angin";
import { AIR, Halangan, type P2 } from "./denah";
import * as T from "./denahTelaga";
import * as K from "./denahWatu";
import { KupuBanyak } from "./kebunWana";
import { babak, jaga } from "./kiWana";
import { AKAR_KATA, BEKAS, LENGKAP, PASAR } from "./naskahTelaga";
import type { Orang, Peta } from "./peta";
import { JEJAK as LANGKAH_JEJAK, sudah, type Langkah } from "./tahapAir";
import type { IsiTelaga } from "./telagaBangun";
import type { Warga } from "./warga";

const TIRAI = [0.03, 0.055, 0.048] as const, warna = (h: string) => new THREE.Color(h), halus = THREE.MathUtils.smoothstep;
export const MATAHARI_TELAGA = v(-0.6, 0.78, -0.2).normalize();
/** enam titik jatuh cahaya: tepi jalan masuk, tengah pasar, pangkal dermaga, bale-bale, teras kepuh, dan jalan timur. */
export const SOROT_TELAGA = ([[-18.4, -2.6, 1.2], [-3.4, -0.9, 1.25], [1.2, 1.7, 1.0], [-1.0, 9.2, 1.3], [5.6, -6.6, 1.2], [11.6, 0.9, 1.2]] as const).map(([x, z, r]): [number, number, number] => [T.HX + x, z, r]);
/** celah tajuk tempat cahaya turun: beberapa gerombol di hutan utara dengan jeda teduh di antaranya, dan sedikit di jalan dan tepi telaga. */
const CELAH: P2[] = [[-20.4, -8.6], [-19.2, -6.4], [-13.8, -10.6], [-12.6, -8.2], [-10.4, -9.6], [-9.2, -7.2], [-7.4, -12.6], [-6.4, -8.6], [-5.4, -10.4], [-3.0, -9.0], [-1.6, -7.2], [0.4, -12.4], [1.6, -9.6], [3.2, -7.2], [6.2, -10.2], [9.6, -10.6], [11, -7.4], [13.4, -10.2], [15.8, -9.4], [16.4, -4.4], [21, -7.6], [-18.6, 0.2], [-6.6, -0.2], [8.4, 0.4], [-16.4, 3.8], [11.8, 3.2]];
/** tempat tiga bekas Kedipa: di papan dermaga, dekat ayunan, dan di banir Kepuh Ageng. */
const JEJAK: P2[] = [[2.3, 9.9], [-11.1, 4.5], [5.2, -8.4]], LANGKAH = LANGKAH_JEJAK;
const kata = (k: string[]) => ({ awal: k, win: k, lose: k });
const SARI: Warga = { id: "sari", nama: "Nyi Sari", x: 12.2, z: -3.95, hadap: 0.25, gerak: "idleKhas", kata: kata(PASAR.sari.minta) };
const RAWI: Warga = { id: "rawi", nama: "Mbok Rawi", x: -1.95, z: -3.45, hadap: -0.15, gerak: "idleKhas", kata: kata(PASAR.rawi) };
const JAKA: Warga = { id: "jaka", nama: "Jaka", x: 15.0, z: 6.1, hadap: -0.5, gerak: "idleKhas", kata: kata(PASAR.jaka) };
const KARTA: Warga = { id: "karta2", nama: "Pak Karta", x: -15.6, z: -0.45, hadap: 0.5, gerak: "idleKhas", kata: kata(PASAR.karta) };
/** Kang Wiji tanpa ikatan padinya: caping dan simpul pinggang saja. */
const tanpaPadi: Partial<Karakter> = { tempel: wiji.tempel!.slice(0, 22), sikap: undefined };

export class PasarTelaga {
  isi!: IsiTelaga; rintang = new Halangan(T.WILAYAH, (x, z) => T.tertutup(x - T.HX, z)); orang: Orang[] = []; private badan: Tokoh[] = []; pernah = false;
  private kupu = new KupuBanyak(16, { x: T.HX + 6.9, z: 4.2 }); private jam = { daun: 0, asap: 0, riak: 0, bekas: 0 }; private kaki = v(0, 0, 0); private ikan!: IkanTelaga; private tipis!: SinarTipis; private pancing!: THREE.Group; private gosong: THREE.Mesh[] = [];
  constructor(private p: Peta) {}

  async bangun(jeda: () => Promise<void>, dir: THREE.Vector3) {
    const p = this.p, { bangunTelaga } = await import("./telagaBangun"); await jeda(); this.isi = await bangunTelaga(this.rintang, p.lod, p.g.camera, jeda); cermin(this.isi.air.reflektor, p.lod); this.isi.grup.add(this.kupu.grup); this.perabot();
    this.ikan = new IkanTelaga(this.isi.air, MATAHARI_TELAGA); this.tipis = new SinarTipis(sebarBerkas(CELAH, T.tinggi, T.HX), MATAHARI_TELAGA, p.surya, p.awan.rt.texture); this.isi.grup.add(this.ikan.grup, this.tipis.jala); this.isi.grup.visible = false; p.scene.add(this.isi.grup); await jeda();
    this.huni(SARI, pedagang("Nyi Sari", ["#7c3f34", "#b9654a", "#dc9468"], ["#9a7434", "#c79a48", "#e3bf6c", "#f4dc9c"], { N: "#4f7f6c", n: "#3d6658", m: "#28463f", T: "#8fb58c", t: "#6b9374", d: "#3a5c50", e: "#2c4a42", D: "#24403a" }), {}, dir); await jeda();
    this.huni(RAWI, pedagang("Mbok Rawi", ["#2f4763", "#4a6f94", "#7fa6c0"], ["#8f9aa0", "#bcc4c0", "#dcdfd2", "#f4f0e0"], { N: "#8a5a48", n: "#6e443a", m: "#482c2a", T: "#d8c39c", t: "#a88a6c", d: "#3e5876", e: "#2d4260", D: "#263650", h: "#5c5052", j: "#8a7c78" }), {}, dir); await jeda();
    this.huni(JAKA, { ...wiji, ...tanpaPadi, idleKhas: [{ t: 2.6, angguk: 8 }, { t: 3.6, angguk: 11, condong: 4 }, { t: 5.2, angguk: 6, toleh: -10 }, { t: 6.4, angguk: 8 }] }, { N: "#6f8f78", n: "#557060", m: "#3b4f49", z: "#9cb896", w: "#c98a62", x: "#a56a4c", v: "#7c4c3c" }, dir); await jeda();
    this.huni(KARTA, { ...wiji, ...tanpaPadi, idleKhas: [{ t: 2.4 }, { t: 3.4, toleh: 16, angguk: -4 }, { t: 4.6, toleh: 14 }, { t: 6.0 }] }, { N: "#9a5a3c", n: "#74402f", m: "#4e2b28", z: "#cf8f5e", w: "#6f8a5a", x: "#526c48", v: "#3a5038" }, dir); await jeda();
    this.rintang.siapkan(); await jeda();
  }
  private huni(warga: Warga, badan: Karakter, rona: Partial<Karakter["warna"]>, dir: THREE.Vector3) {
    const p = this.p, d: Warga = { ...warga, x: T.HX + warga.x }, t = new Tokoh(p.g.renderer, { ...badan, nama: d.nama!, warna: { ...badan.warna, ...rona } }), y = T.tinggi(warga.x, d.z); this.badan.push(t);
    const a = new Actor(d.id, { meta: t.meta, color: t.color, aux: t.aux, live: t }, p.scene, dir, { near: 0.3, blob: 1.2, height: 1.8 }).place(d.x, y, d.z, d.hadap); a.lantai = y; a.hemat = 5; a.group.visible = false;
    this.orang.push({ a, d, ke: 0, diam: 3, sibuk: false, badan: this.rintang.tambahBulat(d.x, d.z, 0.2, true) });
  }
  /** joran Jaka dan bekas gosong Kedipa. */
  private perabot() {
    const g = (this.pancing = new THREE.Group()), a = v(T.HX + JAKA.x - 0.3, T.tinggi(JAKA.x, JAKA.z) + 0.75, JAKA.z + 0.25), b = v(T.HX + 13.3, 1.75, 8.2), c = v(T.HX + 13.0, AIR + 0.05, 8.7), kayu = new THREE.MeshLambertMaterial({ color: "#a8793f" }), joran = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, 0.55).add(v(0, 0.22, 0)), b), 12, 0.022, 5), kayu), benang = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(b, b.clone().lerp(c, 0.5).add(v(0.05, -0.1, 0)), c), 8, 0.006, 3), new THREE.MeshBasicMaterial({ color: "#f4f0e0" })), apung = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshLambertMaterial({ color: "#d8573c" }));
    apung.position.copy(c); apung.name = "apung"; joran.castShadow = true; g.add(joran, benang, apung); this.isi.grup.add(g);
    const N = 24, d = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x - 11.5) / 11.5, w = (y - 11.5) / 11.5, t = [[0, 0.3, 0.42], [-0.5, -0.24, 0.2], [-0.18, -0.52, 0.2], [0.2, -0.52, 0.2], [0.52, -0.22, 0.2]].some(([a0, b0, r]) => Math.hypot(u - a0, w - b0) < r); d.set([34, 22, 24, t ? 190 : 0], (y * N + x) * 4); }
    const map = new THREE.DataTexture(d, N, N); map.magFilter = THREE.NearestFilter; map.needsUpdate = true; const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }); JEJAK.forEach(([x, z], i) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62).rotateX(-Math.PI / 2), m); o.rotation.y = -Math.PI / 2 + i; o.position.set(T.HX + x, T.tinggi(x, z) + 0.03, z); o.layers.set(1); this.isi.grup.add(o); this.gosong.push(o); });
  }
  buang() { for (const t of this.badan) t.buang(); }
  private get c() { return this.p.g.store.state.cerita; }
  private ada(l: Langkah) { return sudah(this.c, l); }
  private get sisa() { return LANGKAH.filter((l) => !this.ada(l)).length; }
  pulih() { for (const o of this.orang) o.sibuk = false; }
  tampil(ya: boolean) { if (ya) { const u = this.p.awan.u; u.tPetak.value = this.tipis.petak(); u.uPetak.value = 1; } for (const o of this.orang) { o.sibuk = false; o.a.group.visible = ya; if (ya) { o.a.facing = o.d.hadap; o.a.play(o.d.gerak ?? "idle"); } } }

  /* ---------- masuk dan pulang ---------- */
  /** ujung jalan timur di padang, sesudah pedatinya jalan. */
  diPadang() {
    const p = this.p, a = p.pemain.pos; if (!p.bebas || a.x < K.HX + K.TIMUR.x || Math.abs(a.z - K.TIMUR.z) > 1.8) return;
    void p.hutan.tirai(() => {
      p.pindah("telaga"); p.hutan.taruh(T.HX + T.TIBA.x, T.TIBA.z, Math.PI / 2); p.hutan.sebut("Pasar Telaga", "Teduh di bawah, terang di air", p.tujuan("Jalan-jalan di pasar, atau duduk di tepi telaga")); if (this.pernah) { p.lepas(); return; }
      // kunjungan pertama: dari atas telaga, kamera menyusuri air dan lapak sampai ke pemain di jalan masuk
      this.pernah = true; const id = p.adegan; p.kam.f.set(T.HX + 4, 2.6, 8); p.kam.h = 20; p.arahan = { f: () => v(T.HX - 6, 2.2, 0.4), h: 18.5, ikut: true, cepat: 0.7, tajam: true }; void p.g.wait(3.2).then(() => { if (id === p.adegan) p.lepas(); });
    }, TIRAI, "telaga");
  }
  private kembali() { const p = this.p; void p.hutan.tirai(() => { const q = K.TIMUR.tiba; p.pindah("watu"); p.hutan.taruh(K.HX + q.x, q.z, -Math.PI / 2); p.lepas(); p.hutan.sebut("Padang Watu Tegak", "Batu yang lebih tua daripada raja", p.tujuan("Lihat-lihat batu tua, atau pulang ke lembah")); }, TIRAI, "watu"); }

  /* ---------- yang bisa dikerjakan ---------- */
  titik() {
    const o: { di: THREE.Vector3; r: number; ajak: string; kerja: () => void }[] = [{ di: v(T.HX + T.AKAR.x - 0.8, T.tinggi(T.AKAR.x - 0.8, T.AKAR.z), T.AKAR.z), r: 1.7, ajak: "Sentuh akar", kerja: () => void this.renung(AKAR_KATA, v(T.HX + T.AKAR.x + 0.6, 1.3, T.AKAR.z), "derit") }];
    if (this.ada("pasar")) JEJAK.forEach(([x, z], i) => { if (!this.ada(LANGKAH[i])) o.unshift({ di: v(T.HX + x, T.tinggi(x, z), z), r: 1.6, ajak: "Periksa bekas", kerja: () => void this.periksa(i) }); }); return o;
  }
  kata(id: string): string[] | undefined { const S = PASAR.sari; if (id === "sari") return this.ada("umpan") ? S.usai : !this.ada("pasar") ? S.minta : this.sisa ? S.tunggu : S.cerita; }
  sesudah(id: string) {
    if (id !== "sari") return; const p = this.p, g = p.g;
    if (!this.ada("pasar")) { p.misi.catat("pasar"); g.sound.play("ok"); } else if (!this.sisa && !this.ada("umpan")) { p.misi.catat("umpan"); g.sound.play("buff"); p.fx.sparks(p.pemain.at(0, 1.3), 14, 1.6, ["#ffffff", "#ffe6a0", "#ffc85a"]); this.kabar(PASAR.sari.dapat); }
  }
  private kabar(teks: string) { const S = this.p.g.store; S.set({ narasi: teks }); void this.p.g.wait(3).then(() => { if (S.state.narasi === teks) S.set({ narasi: null }); }); }
  /** pemain bicara sendiri sambil memandang sesuatu. */
  private async renung(isi: string[], arah: THREE.Vector3, bunyi?: string, sudahnya?: () => void) {
    const P = this.p, p = P.pemain; P.misi.mulai(); const A = babak(P), usai = () => { sudahnya?.(); P.misi.tutup(); }; P.penutup = usai;
    await jaga((async () => { void A.kamera(null, { f: () => p.pos.clone().lerp(arah, 0.45).add(v(0, 0.8, 0)), h: 9.6, el: 26, az: 45 }, 1.4); await A.tunggu(P.hadapkan(p, arah, 0.3)); if (bunyi) P.g.sound.play(bunyi, 0.5); for (const t of isi) await A.ucap(p, t); usai(); })());
  }
  private async periksa(i: number) {
    const [x, z] = JEJAK[i], q = v(T.HX + x, T.tinggi(x, z), z); this.p.fx.ring(q.clone().setY(q.y + 0.06), "#ffe6a0", 0.3, 0.7, 1.2);
    await this.renung(this.sisa === 1 ? [...BEKAS[i], LENGKAP] : BEKAS[i], q, "aksara", () => this.p.misi.catat(LANGKAH[i]));
  }

  /* ---------- tiap frame ---------- */
  suasana() {
    const p = this.p, s = 1 - p.waktu * 0.7, A = this.isi.air; p.suasana();
    // matahari dari balik tajuk: sinarnya kehijauan lembut; langit mengisi teduhnya dengan biru sejuk, dan cahaya balik datang dari telaga di depan
    p.surya.color.lerp(warna("#fff3cc"), 0.6 * s); p.surya.intensity *= 1.06; p.langit.color.lerp(warna("#b4e2e2"), 0.7 * s); p.langit.groundColor.lerp(warna("#8fb890"), 0.6 * s); p.langit.intensity *= 1.36; p.balik.position.set(T.HX - 5, 8, 13); p.balik.color.lerp(warna("#e4f6ea"), 0.7 * s); p.balik.intensity *= 1.15;
    const f = p.scene.fog as THREE.Fog; f.color.lerp(warna("#bfe2d4"), 0.75 * s); f.near -= 1; f.far -= 14; p.unggun.intensity = 0; p.gaib.intensity = 0; p.sinar.redup(0.72); this.tipis.uWarna.value.copy(p.surya.color).lerp(warna("#fff4c8"), 0.5); this.tipis.uKuat.value = (1 - p.waktu * 0.5) * (1 - p.suram);
    A.uSurya.value.copy(p.air.uSurya.value); A.uDalam.value.copy(p.air.uDalam.value).lerp(warna("#1d7f86"), 0.72 * s); A.uDangkal.value.copy(p.air.uDangkal.value).lerp(warna("#98d8bc"), 0.6 * s);
  }
  update(dt: number) {
    const p = this.p, g = p.g, a = p.pemain.pos, f = p.kam.f, t = g.time, I = this.isi, J = this.jam, x0 = a.x - T.HX, dekat = (q: THREE.Vector3, r: number) => Math.hypot(q.x - f.x, q.z - f.z) < r;
    if (p.bebas && x0 < T.PINTU.x && Math.abs(a.z - T.PINTU.z) < 2.2) this.kembali();
    this.kupu.update(dt, t, f); { const n = p.bebas ? p.misi.ajakan() : null; if (g.store.state.ajakan !== n) g.store.set({ ajakan: n }); }
    I.air.update(dt); I.air.reflektor.visible = p.lod.tampak(I.air.titik, 1.6); p.lod.angka.pantul = I.air.reflektor.visible; g.sound.jarak(0, Math.max(0, 1 - Math.max(0, T.tepiAir(x0, a.z)) / 7) * 0.75, 0);
    // perahu mengangguk, kain dan ayunan berayun
    for (const q of I.perahu) { q.g.position.set(q.p.x + Math.sin(t * 0.31 + q.s) * 0.05, q.p.y + Math.sin(t * 0.9 + q.s) * 0.022, q.p.z + Math.cos(t * 0.27 + q.s) * 0.05); q.g.rotation.set(Math.sin(t * 0.8 + q.s) * 0.028, q.ry + Math.sin(t * 0.22 + q.s) * 0.03, Math.sin(t * 0.63 + q.s * 2) * 0.016, "YXZ"); }
    for (const q of I.gantung) q.o.rotation.x = 0.03 + (Math.sin(t * 1.05 + q.s) * 0.06 + Math.sin(t * 2.3 + q.s) * 0.02) * angin.uKuat.value; I.ayunan.rotation.x = Math.sin(t * 1.28) * 0.09;
    { const o = this.pancing.getObjectByName("apung")!; o.position.y = AIR + 0.04 + Math.sin(t * 1.7) * 0.02; }
    const lari = Math.min(1, Math.hypot(a.x - this.kaki.x, a.z - this.kaki.z) / Math.max(dt, 1e-3) / 3); this.kaki.copy(a);
    // ikan: takut pada kaki di dermaga dan di tepi air; yang naik atau kabur meninggalkan riak
    this.tipis.update(); for (const q of this.ikan.update(dt, { x: f.x - T.HX, z: f.z }, { x: x0, z: a.z, lari })) { I.air.riak(T.HX + q.x, q.z, q.kuat); if (q.kuat > 0.8) p.fx.emit({ n: 3, pos: v(T.HX + q.x, AIR + 0.05, q.z), dir: v(0, 1, 0), cone: 0.4, speed: [0.4, 1.1], gravity: 6, life: [0.2, 0.42], size: [0.045, 0.03], colors: ["#e8fff8", "#a8e0e0"], gain: 1.1 }); }
    // riak kecil dari perahu dan pelampung
    J.riak += dt; while (J.riak > 1.6) { J.riak -= 1.6; if (Math.random() < 0.6) { const q = I.perahu[Math.floor(Math.random() * 4)]; I.air.riak(q.p.x + rnd(-0.8, 0.8), q.p.z + rnd(-0.8, 0.8), 0.35); } else I.air.riak(T.HX + 13, 8.7, 0.45); }
    // daun gugur berputar pelan dari tajuk
    J.daun += dt; while (J.daun > 0.42) { J.daun -= 0.42; const x = f.x + rnd(-11, 9), z = f.z + rnd(-9, 7), y = T.tinggi(x - T.HX, z); p.fx.emit({ n: 1, pos: v(x, y + rnd(3.5, 6.5), z), dir: v(0.45, -0.7, 0.3), cone: 0.35, speed: [0.35, 0.75], swirl: 1.7, life: [5, 8], size: [0.13, 0.12], colors: Math.random() < 0.3 ? ["#e8c878", "#c89a50"] : ["#b4d88a", "#6fa86a"], kind: "leaf", add: false }); }
    // asap para-para ikan dan uap jamu
    J.asap += dt; while (J.asap > 0.3) { J.asap -= 0.3; for (const q of I.asap) if (dekat(q, 17)) p.fx.emit({ n: 1, pos: q, spread: [0.45, 0.05, 0.25], dir: v(0.3, 1, -0.12), cone: 0.12, speed: [0.3, 0.6], drag: 0.12, life: [2.6, 4.4], size: [0.26, 1.2], colors: ["#dfe6dc", "#b8c4bc"], kind: "puff", add: false, alpha: 0.2 }); if (dekat(I.uap, 15)) p.fx.emit({ n: 1, pos: I.uap, spread: 0.04, dir: v(0.15, 1, 0), cone: 0.14, speed: [0.3, 0.55], life: [1.2, 2.2], size: [0.1, 0.38], colors: ["#ffffff"], kind: "puff", add: false, alpha: 0.22 }); }
    // bekas Kedipa berkelip kecil selama dicari
    const cari = this.ada("pasar"); this.gosong.forEach((o) => (o.visible = cari)); if (cari) { J.bekas += dt; while (J.bekas > 0.16) { J.bekas -= 0.16; JEJAK.forEach(([x, z], i) => { if (this.ada(LANGKAH[i]) || halus(Math.hypot(x0 - x, a.z - z), 3, 16) > Math.random()) return; p.fx.emit({ n: 1, pos: v(T.HX + x, T.tinggi(x, z) + 0.08, z), spread: [0.3, 0.05, 0.3], dir: v(0, 1, 0), cone: 0.3, speed: [0.25, 0.8], life: [0.6, 1.4], size: [0.075, 0.03], colors: ["#ffffff", "#ffe98a", "#bfe8ff"], gain: 2 }); }); } }
  }
}

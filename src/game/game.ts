import * as THREE from "three";
import { buildArena, FLOOR, HALL, type Arena } from "./arena";
import { Actor, loadSheets, type Sheet } from "./sprite";
import { KARAKTER } from "./tokoh/karakter";
import { Makhluk } from "./tokoh/makhluk";
import { Beluhima } from "./tokoh/beluhima";
import { IMUT } from "./tokoh/imut";
import { buatTokoh } from "./tokoh/alihWana";
import { Fx } from "./fx";
import { Vfx } from "./vfx";
import { Post } from "./post";
import { Sound } from "./audio";
import { aturKantong, KARTU_AWAL, MAKS_ISI, muatKantong, nyawaLiar, peluang, type Liar } from "./kantong";
import { Gelanggang } from "./gelanggang";
import { bacaSimpanan, hapusSimpanan, ringkas } from "./simpan";
import { jurusLiar, kaburLiar, munculLiar, usaiLiar } from "./liar";
import { bersihkanSegel, panaskanTangkap, tangkapLiar } from "./tangkap";
import { panaskanBulan, Rembulan } from "./bulan";
import { panaskanPecahan } from "./pecahan";
import { panaskanKilat } from "./duniaCermin";
import { Walangkaca } from "./tokoh/walangkaca";
import { panaskanEmbun, pulihkan, sapuEmbun } from "./embun";
import { lepasHangat, pasangHangat } from "./hangat";
import { HP, Pengatur } from "./mutu";
import { daya, freshFighters, LAWAN, MONSTERS, monsterId, monsterOf, Store, tim, TRAINERS, type AkhirLiar, type Grade, type Mood, type Move, type Prompt, type Side } from "./data";
import { intro, playMove, trainerCall, finale, react } from "./scenes";
import { ease } from "./panggung";
import { Tangkas } from "./tangkas";
import { panaskan } from "./tinta";
import { panaskanKitab } from "./kitab";
import { Peta } from "./peta/peta";
import { panaskanSapta } from "./tokoh/sapta";
import { WARGA, type Hasil } from "./peta/warga";

const V = THREE.Vector3;
export interface Shot { pos: THREE.Vector3; look: THREE.Vector3; fov?: number; roll?: number; focus?: THREE.Vector3; range?: number; bokeh?: number; /** Kerapatan sprite yang disorot pada bidikan dekat. */ ppu?: number }
type ShotFn = (t: number) => Shot;
type Ease = (k: number) => number;
interface Task { t: number; dur: number; real: boolean; fn?: (k: number) => void; res: () => void }
interface Resolved { pos: THREE.Vector3; look: THREE.Vector3; fov: number; roll: number; focus: number; range: number; bokeh: number; mundur: number }
/**
 * Batas zoom. Sprite punya 32 piksel per satuan dunia; di tampilan duel biasa sekitar 7 satuan terlihat setinggi layar.
 * Adegan boleh sedikit lebih dekat dari itu, tapi tidak sampai pikselnya jadi kotak-kotak besar.
 */
const LUAS = { biasa: 7, dekat: 5.7, mutlak: 5.3 };
/** layar tegak melihat jauh lebih luas, jadi pikselnya sudah halus dan kameranya boleh lebih dekat. */
const longgar = (asp: number) => Math.min(1, Math.pow(asp / 1.7, 0.4));

const n1 = (x: number) => Math.sin(x * 1.7) * 0.5 + Math.sin(x * 3.1 + 1.3) * 0.3 + Math.sin(x * 6.7 + 4.1) * 0.2;

export class Game {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 1, 0.3, 80);
  post!: Post;
  fx!: Fx;
  vfx!: Vfx;
  arena!: Arena;
  sound = new Sound();
  /** lion = monster pemain (ikut trainer), rhino = monster lawan, raka = trainer pemain, arga = lawan. */
  lion!: Actor; rhino!: Actor; raka!: Actor; arga!: Actor;
  time = 0;
  paused = false;
  /** semua benda arena selain lampu; dan tanda bahwa adegan sedang di dunia lain (arena dilepas dari panggung). */
  candi: THREE.Object3D[] = []; dunia = false;
  private tasks = new Set<Task>();
  private slowS = 1; private slowT = 0; private stopT = 0;
  private trauma = 0; private rumbleK = 0;
  private from?: Resolved; private shotFn!: ShotFn; private shotT = 0; private blendT = 1; private blendD = 0; private blendE: Ease = ease.io;
  private cur!: Resolved;
  private mouse = new THREE.Vector2(); private mouseS = new THREE.Vector2();
  private raf = 0; private last = 0; dead = false;
  private popId = 0;
  private pick?: (m: Move) => void;
  private dpr = 1; private slowFrames = 0;
  private emberT = 0; private moteT = 0;
  private run = 0;
  private sheets!: Record<string, Sheet>;
  /** trainer 3D yang terdaftar di tokoh/karakter. */
  private tokoh: { buang(): void }[] = [];
  private rakaDir = 0;
  /** putaran kamera oleh pemain saat memilih jurus. */
  private spin = { az: 0, el: 0, zoom: 1, taz: 0, tel: 0, tzoom: 1 };
  private drag?: { x: number; y: number; moved: number };
  private hover?: Actor;
  private reacting = false;
  /** ajakan tekan yang sedang berjalan. */
  private ask?: { k: number; left: () => number; press: () => void };
  /** permainan kecil di tengah jurus (menulis, membidik, menghafal, menahan). */
  tangkas = new Tangkas(this);
  /** kampung sebelum duel; punya panggung, cahaya, dan partikelnya sendiri. */
  peta!: Peta;
  private diPeta = false;
  /** Uji dan mode tonton di studio menjawab ajakan otomatis. */
  auto?: Grade;

  constructor(private canvas: HTMLCanvasElement, public store: Store, private readonly studio?: string) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false, depth: false }); this.renderer.info.autoReset = false;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.scene.background = new THREE.Color(0x07060c);
    this.scene.fog = new THREE.FogExp2(0x2a2230, 0.011);
  }

  /** kemajuan layar muat: `teks` menyebut apa yang sedang dikerjakan, `ke` = letak bilah saat tahap ini selesai. */
  private tahap = { ke: 0 };
  private async lapor(teks: string, ke: number) { this.store.set({ tahap: teks, progress: Math.max(this.store.state.progress, this.tahap.ke) }); this.tahap = { ke }; await this.napas(); }
  private napas = async () => { const p = this.store.state.progress; this.store.set({ progress: p + Math.max(0, this.tahap.ke - p) * 0.16 }); await new Promise((ok) => setTimeout(ok)); };
  async init() {
    aturKantong(this.store, muatKantong()); const trainer = this.store.state.trainer;
    // unduhan berjalan sendiri selagi badan tokoh dirakit
    const unduh = loadSheets((p) => { if (this.studio) this.store.set({ progress: p * 0.5 }); }, this.studio, this.renderer, [monsterId("player", trainer)]); unduh.catch(() => {});
    const badan: Record<string, Sheet> = {}, rakit = (id: string): Sheet => { const t = buatTokoh(this.renderer, KARAKTER[id]); this.tokoh.push(t); return { meta: t.meta, color: t.color, aux: t.aux, live: t }; };
    // trainer 3D dirender langsung; sisanya memakai lembar sprite. Yang belum tampil di kampung dirakit saat dibutuhkan
    const perlu = Object.keys(KARAKTER).filter((id) => id === trainer || id === "kiarga" || (!this.studio && WARGA.some((w) => w.id === id)));
    if (!this.studio) await this.lapor("Membangunkan warga kampung", 0.3);
    for (const id of perlu) { badan[id] = rakit(id); if (!this.studio) await this.napas(); }
    if (!this.studio) await this.lapor("Mengunduh gambar monster dan warga", 0.42);
    const sheets = await unduh; if (this.dead) return; Object.assign(sheets, badan);
    const menyusul = (id: string, buat: () => Sheet) => Object.defineProperty(sheets, id, { configurable: true, enumerable: false, get: () => { const s = buat(); Object.defineProperty(sheets, id, { configurable: true, enumerable: true, writable: true, value: s }); return s; } });
    if (!this.studio) await this.lapor("Mendirikan gerbang candi", 0.46);
    this.arena = buildArena(this.scene, sheets); const candi = (this.candi = this.scene.children.filter((o) => !(o instanceof THREE.Light)));
    if (!this.studio) {
      for (const id of Object.keys(KARAKTER)) if (!badan[id]) menyusul(id, () => rakit(id));
      // monster imut yang mengekor di kampung; dirender dengan cara yang sama
      for (const [id, j] of Object.entries(IMUT)) menyusul(`${id}-imut`, () => { const m = new Makhluk(this.renderer, j); this.tokoh.push(m); return { meta: m.meta, color: m.color, aux: m.aux, live: m }; });
    }
    // monster duel yang badannya 3D langsung; sisi lawan punya badan sendiri supaya dua yang sejenis bisa berhadapan
    for (const id of !this.studio ? ["beluhima", "beluhima~lawan"] : this.studio === "beluhima" ? ["beluhima"] : []) menyusul(id, () => { const m = new Beluhima(this.renderer); m.pose("idle", 0, 1); m.render(0, 0.1, 0); this.tokoh.push(m); return { meta: m.meta, color: m.color, aux: m.aux, live: m }; });
    if (this.studio === "walangkaca") menyusul("walangkaca", () => { const m = new Walangkaca(this.renderer); m.pose("idle", 0, 1); m.render(0, 0.1, 0); this.tokoh.push(m); return { meta: m.meta, color: m.color, aux: m.aux, live: m }; });
    this.sheets = sheets;
    this.fx = new Fx(this.scene, this.arena.rockMat);
    this.vfx = new Vfx(this.fx, this.scene);
    const dir = this.arena.arahBayang;
    const monster = (side: Side) => { const id = side === "player" && this.studio ? this.studio : monsterId(side, this.store.state.trainer); return new Actor(id, this.lembarSisi(side, id), this.scene, dir, MONSTERS[id].gaya.tubuh); };
    this.lion = monster("player").place(0.1, 0, 3.3, Math.PI);
    this.rhino = monster("enemy").place(0, 0, -3.3, 0);
    this.raka = new Actor(this.store.state.trainer, sheets[this.store.state.trainer], this.scene, dir, { near: 0.35, blob: 1.25, height: 1.72 }).place(-2.35, 0, 3.75, 0);
    this.arga = new Actor("kiarga", sheets.kiarga, this.scene, dir, { near: 0.35, blob: 1.45, height: 1.82 }).place(2.75, 0, -3.7, 0);
    this.raka.face(new V(0.6, 0, -3.3));
    this.arga.face(new V(-0.8, 0, 3.3));
    this.lion.facing = Math.PI; this.rhino.facing = 0;
    this.post = new Post(this.renderer, this.scene, this.camera);
    this.post.warp = { scene: this.vfx.warp, on: () => this.vfx.warping > 0 };
    this.vfx.warm(this.lion);
    if (!this.studio) {
      this.peta = new Peta(this, sheets); await this.peta.bangun(this.napas, (teks, ke) => this.lapor(teks, ke)); if (this.dead) return;
      await this.lapor("Menyalakan matahari dan bayangan", 0.99); pasangHangat(this.renderer); await this.peta.panaskan(); if (this.dead) return; panaskanSapta(this);
      // sisanya menyusul selagi pemain di layar judul
      this.gelanggang = new Gelanggang(this, candi); const A = this.peta.antrean;
      this.peta.daftarkan("hutan", async () => { for (const id of Object.keys(IMUT)) { void sheets[`${id}-imut`]; await this.napasLatar(); } });
      A.tambah("duel", "Menata gelanggang dan jurus", 18, async (jeda) => {
        for (const id of Object.keys(MONSTERS)) void sheets[id]?.siap?.(); await this.gelanggang!.bangun(jeda); void sheets.beluhima; await jeda(); void sheets["beluhima~lawan"]; await jeda();
        await this.rakitShader(this.gelanggang!.grup, this.scene); await jeda(); panaskan(this); await jeda(); panaskanKitab(this); await jeda(); panaskanTangkap(this); await jeda(); panaskanEmbun(this); await jeda(); panaskanBulan(this); await jeda();
      });
      this.peta.daftarkan("candi"); this.peta.daftarkan("lembah"); this.peta.daftarkan("bambu"); this.peta.daftarkan("watu"); this.peta.daftarkan("telaga");
    } else if (this.studio === "beluhima") { pasangHangat(this.renderer); panaskanEmbun(this); panaskanBulan(this); }
    else if (this.studio === "walangkaca") { pasangHangat(this.renderer); panaskanPecahan(this); }
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.rakaDir = this.raka.facing; this.poseTitle(true);
    this.cam.cut(this.titleShot);
    this.resize(); if (this.studio === "walangkaca") panaskanKilat(this);
    window.addEventListener("resize", this.ukurUlang);
    window.addEventListener("pointermove", this.onMove);
    window.addEventListener("pointerup", this.onUp);
    window.addEventListener("pointercancel", this.onCancel);
    window.addEventListener("keydown", this.onKey);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur); if (this.peta) { window.addEventListener("pagehide", this.peta.simpanSegera); document.addEventListener("visibilitychange", this.peta.simpanSegera); }
    this.canvas.style.touchAction = "none"; // geser jari = putar kamera, bukan gulir halaman
    this.canvas.addEventListener("pointerdown", this.onDown);
    this.canvas.addEventListener("wheel", this.onWheel, { passive: true });
    this.tick(1 / 60);
    this.store.set({ phase: "title", progress: 1, simpanan: ringkas(bacaSimpanan()) });
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
    if (this.peta) void this.peta.antrean.mulai().catch((e) => { console.error(e); if (!this.dead) this.store.set({ phase: "error" }); });
  }
  private napasLatar = () => new Promise<void>((ok) => setTimeout(ok, 14));
  /** merakit shader sekelompok benda untuk sasaran gambar yang benar-benar dipakai, lalu menunggu kartu grafis selesai tanpa membekukan halaman. */
  async rakitShader(benda: THREE.Object3D, adegan: THREE.Scene) {
    const r = this.renderer, lama = r.getRenderTarget(); r.setRenderTarget(this.post.composer.inputBuffer); let siap: Promise<unknown>; try { siap = r.compileAsync(benda, this.camera, adegan); } finally { r.setRenderTarget(lama); }
    await Promise.race([siap, new Promise((ok) => setTimeout(ok, 15000))]);
  }
  dispose() {
    this.dead = true;
    this.run++;
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.ukurUlang);
    window.removeEventListener("pointermove", this.onMove);
    window.removeEventListener("pointerup", this.onUp);
    window.removeEventListener("pointercancel", this.onCancel);
    window.removeEventListener("keydown", this.onKey);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur); if (this.peta) { window.removeEventListener("pagehide", this.peta.simpanSegera); document.removeEventListener("visibilitychange", this.peta.simpanSegera); }
    this.canvas.removeEventListener("pointerdown", this.onDown);
    this.canvas.removeEventListener("wheel", this.onWheel);
    this.sound.dispose();
    for (const t of this.tokoh) t.buang(); this.peta?.candi.buang(); this.peta?.lembah.buang(); this.peta?.bambu.buang(); this.peta?.watu.buang(); this.peta?.telaga.buang();
    this.post?.composer.dispose(); lepasHangat();
    this.renderer.dispose();
  }
  private onMove = (e: PointerEvent) => {
    this.mouse.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    if (this.diPeta) { if (e.target === this.canvas || e.buttons) this.peta.geser(e); return; }
    const d = this.drag, s = this.spin;
    if (d) {
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      d.x = e.clientX; d.y = e.clientY; d.moved += Math.abs(dx) + Math.abs(dy);
      s.taz = Math.max(-75, Math.min(75, s.taz - dx * 0.22));
      s.tel = Math.max(-17, Math.min(28, s.tel + dy * 0.14));
    }
    this.hover = this.free && !d && e.target === this.canvas ? this.pickActor(e.clientX, e.clientY) : undefined;
    this.canvas.style.cursor = d && d.moved > 6 ? "grabbing" : this.hover ? "pointer" : this.free ? "grab" : "";
  };
  private onDown = (e: PointerEvent) => {
    if (this.studio && this.auto) return;
    if (this.diPeta) { this.peta.turun(e); return; }
    if (this.ask) { this.ask.press(); return; }
    this.tangkas.tekan();
    if (this.free) this.drag = { x: e.clientX, y: e.clientY, moved: 0 };
  };
  private onBlur = () => { if (this.diPeta) this.peta.lepasSemua(); };
  kursor(c: string) { this.canvas.style.cursor = c; }
  private onCancel = () => { if (this.diPeta) this.peta.lepasSemua(); this.tangkas.lepas(); this.drag = undefined; this.canvas.style.cursor = ""; };
  private onUp = (e: PointerEvent) => {
    if (this.studio && this.auto) return;
    if (this.diPeta) { this.peta.naik(); return; }
    if (e.target === this.canvas || !this.studio) this.tangkas.lepas();
    const d = this.drag;
    if (d) this.onCancel();
    if (!d || d.moved > 8 || !this.free) return;
    const a = this.pickActor(e.clientX, e.clientY);
    if (a) void this.poke(a);
  };
  private onWheel = (e: WheelEvent) => { if (this.free) this.spin.tzoom = Math.max(0.5, Math.min(1.25, this.spin.tzoom * Math.exp(e.deltaY * 0.001))); };
  private onKeyUp = (e: KeyboardEvent) => { if (this.studio && this.auto) return; if (this.diPeta) this.peta.tombol(e, false); else if (this.tangkas.tombol(e, false)) e.preventDefault(); };
  private onKey = (e: KeyboardEvent) => {
    if (this.studio && this.auto) return;
    if (this.diPeta) { this.peta.tombol(e, true); return; }
    if (this.tangkas.tombol(e, true)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (!this.ask || e.repeat || (e.key !== " " && e.key !== "Enter")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    this.ask.press();
  };
  /** pemain bebas melihat-lihat arena. */
  private get free() { return this.store.state.phase === "menu"; }
  private pickActor(x: number, y: number) {
    const u = x / window.innerWidth, v = 1 - y / window.innerHeight;
    let best: Actor | undefined, bd = 1;
    for (const a of [this.lion, this.rhino, this.raka, this.arga]) {
      const lo = this.project(a.at(0, 0)), hi = this.project(a.at(0, a.height)), h = Math.abs(hi.y - lo.y), w = (h * (a === this.lion || a === this.rhino ? 1.1 : 0.55)) / this.camera.aspect;
      const dx = Math.abs(u - (lo.x + hi.x) / 2) / (w * 0.5 + 0.005), dy = Math.abs(v - (lo.y + hi.y) / 2) / (h * 0.55 + 0.005), d = Math.max(dx, dy);
      if (d < bd) { bd = d; best = a; }
    }
    return best;
  }
  private async poke(a: Actor) {
    if (this.reacting) return;
    this.reacting = true;
    await react(this, a);
    this.reacting = false;
  }
  /** jurus yang sedang disorot di menu: monsternya ikut bersiap. */
  preview(m: Move | null) {
    if (!this.lion) return;
    const s = this.store.state, warna = this.gaya("player");
    if (this.lion.name === "layangga") {
      // Sinar tipis pada bulu. Aura penuh baru muncul saat mengisi tenaga.
      const siap = m && s.phase === "menu" && s.player.energy + m.energy >= 0;
      this.lion.rim(...warna.rim, siap ? (m.tag ? 0.4 : 0.14) : 0);
      return;
    }
    if (!m || s.phase !== "menu") { this.lion.setAura(warna.inti, s.player.atk > 0 ? 0.55 : 0); return; }
    const ok = s.player.energy + m.energy >= 0, big = m.tag === "Pamungkas";
    this.lion.setAura({ Surya: "#ffc23a", Bara: "#ff6a1c", Aksara: "#d08cff", Tinta: "#8a4cff" }[m.el as string] ?? warna.inti, ok ? (big ? 1 : 0.62) : 0);
  }
  /** Di arena, beri jarak antara Jingga dan ekor Layangga di sudut kamera awal. */
  private poseTitle(on: boolean) {
    this.raka.visible = true;
    this.raka.home.z = !on && this.lion.name === "layangga" ? 5.16 : 3.75;
    this.raka.facing = this.rakaDir + (on && this.raka.live ? 0.813 : 0);
    this.raka.pos.copy(this.raka.home);
    this.lion.pos.copy(this.lion.home);
    this.lion.facing = Math.PI;
    if (on && this.gaya("player").pal === "angin") {
      this.raka.visible = this.camera.aspect >= 1;
      this.raka.pos.z -= 1.35;
      this.lion.pos.copy(this.raka.home).add(new V(-1.8, 0, 0.1));
      this.lion.facing += 0.68;
    }
  }
  /** ganti trainer pemain di layar judul. */
  pickTrainer(id: string) {
    aturKantong(this.store, { aktif: -1 });
    this.store.set({ trainer: id, ...freshFighters(id) });
    this.raka.swap(id, this.sheets[id]); this.poseTitle(true);
    this.pasangMonster();
    this.raka.play("win", { restart: true });
    void this.wait(1.7).then(() => { if (this.raka.playing === "win") this.raka.play("idle"); });
    this.sound.play("select");
  }
  /** monster pemain mengikuti trainernya; muncul dari kepulan warnanya sendiri. */
  private pasangMonster(diam = false) {
    const id = monsterId("player", this.store.state.trainer), a = this.lion, siap = this.sheets[id].siap;
    if (a.name === id) return;
    if (siap && !diam) return void siap().then(() => { if (!this.dead && this.store.state.phase === "title" && monsterId("player", this.store.state.trainer) === id) this.pasangMonster(true); });
    const w = MONSTERS[id].gaya;
    a.swap(id, this.sheets[id], w.tubuh);
    a.play("roar", { restart: true });
    a.setAura(w.inti, 0);
    a.mat.u.uDissolveCol.value.set(w.inti);
    this.lepasLembar();
    void this.tween(0.45, (k) => (a.mat.u.uDissolve.value = 1 - k), ease.out);
    this.fx.gather(a.center, 26, 2.2, [w.panas, w.inti], 0.1);
    void this.wait(1.6).then(() => { if (a.playing === "roar" && this.store.state.phase === "title") a.play("idle"); });
  }
  /** mengganti ukuran kanvas mengosongkan isinya, jadi hanya boleh tepat sebelum menggambar. Kalau sesudahnya, satu frame hitam sempat tampil di layar. */
  private perluUkur = false;
  private ukurUlang = () => { if (this.paused) this.resize(); else this.perluUkur = true; };
  private resize = () => {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
    if (HP) this.dpr = this.pengatur.rasio(w, h);
    this.renderer.setPixelRatio(this.dpr);
    this.camera.aspect = w / h;
    if (this.store.state.phase === "title") this.poseTitle(true);
    this.post.size(w, h);
  };

  /* ---------- waktu ---------- */
  wait(s: number, real = false) { return this.tween(s, undefined, ease.lin, real); }
  tween(dur: number, fn?: (k: number) => void, e: Ease = ease.lin, real = false) {
    const run = this.run;
    return new Promise<void>((ok) => {
      fn?.(e(0));
      this.tasks.add({ t: 0, dur: Math.max(dur, 1e-4), real, fn: fn && ((k) => fn(e(k))), res: () => { if (run === this.run) ok(); } });
    });
  }
  slow(scale: number, real: number) { this.slowS = scale; this.slowT = real; }
  hitstop(s: number) { this.stopT = Math.max(this.stopT, s); }
  shake(k: number) { this.trauma = Math.min(1.15, this.trauma + k); }
  rumble(k: number) { this.rumbleK = k; }
  private tanpaKilat = false;
  flash(color: THREE.ColorRepresentation, a: number, dur: number) {
    if (this.tanpaKilat) return;
    const c = new THREE.Color(color), f = this.post.flash;
    void this.tween(dur, (k) => f.set(c.r, c.g, c.b, a * (1 - k) ** 1.6), ease.lin, true);
  }
  /** beberapa frame hitam-putih ala anime. */
  async impact(n = 2) {
    for (let i = 0; i < n; i++) {
      this.post.impact = i % 2 ? 1 : 2;
      await this.wait(0.045, true);
    }
    this.post.impact = 0;
  }
  punch(blur: number, ca: number, dur: number) { void this.tween(dur, (k) => { this.post.blur = blur * (1 - k); this.post.ca = ca * (1 - k); }, ease.out, true); }
  shockwave(p: THREE.Vector3, k = 0.05, dur = 0.6) {
    const s = this.project(p);
    void this.tween(dur, (t) => Object.assign(this.post.shock, { x: s.x, y: s.y, r: t * 0.95, k: k * (1 - t) }), ease.out);
  }
  project(p: THREE.Vector3) { const v = p.clone().project(this.camera); return { x: v.x * 0.5 + 0.5, y: v.y * 0.5 + 0.5 }; }

  /* ---------- kamera ---------- */
  cam = {
    cut: (s: Shot | ShotFn) => { this.shotFn = typeof s === "function" ? s : () => s; this.shotT = 0; this.blendT = 1; this.blendD = 0; this.from = undefined; },
    to: (s: Shot | ShotFn, dur: number, e: Ease = ease.io) => {
      this.from = { ...this.cur, pos: this.cur.pos.clone(), look: this.cur.look.clone(), mundur: this.mundurK };
      this.shotFn = typeof s === "function" ? s : () => s;
      this.shotT = 0; this.blendT = 0; this.blendD = dur; this.blendE = e;
      return this.wait(dur);
    },
  };
  /** kamera mengitari titik: azimut & elevasi dalam derajat. */
  orbit(look: THREE.Vector3, az: number, el: number, dist: number, fov = 30, extra: Partial<Shot> = {}): Shot {
    const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180;
    return { look, pos: new V(look.x + Math.sin(a) * Math.cos(e) * dist, look.y + Math.sin(e) * dist, look.z + Math.cos(a) * Math.cos(e) * dist), fov, ...extra };
  }
  titleShot: ShotFn = (t) => {
    // trainer pilihan dan monsternya dari depan, melayang pelan
    const s = Math.sin(t * 0.21), r = this.raka.home;
    if (this.gaya("player").pal === "angin") {
      // Di HP potret sudah mewakili Jingga. Sisakan bagian kiri atas untuk tupainya.
      const tegak = this.camera.aspect < 1;
      const x = tegak ? this.lion.pos.x - 1.02 : r.x - 0.46;
      return { pos: new V(x + s * 0.1 - this.mouseS.x * 0.12, 1.42, r.z - (tegak ? 7.95 : 9.1)),
        look: new V(x, tegak ? -0.61 : 1.48, r.z), fov: 34, range: 4.5, bokeh: 4.5, focus: this.lion.center };
    }
    return { pos: new V(r.x + 0.1 + s * 0.3 - this.mouseS.x * 0.3, 1.2 + Math.sin(t * 0.17) * 0.08 - this.mouseS.y * 0.15, r.z - 5.6), look: new V(r.x + 0.42, 1.08, r.z), fov: 33, range: 3.6, bokeh: 4.5, focus: r.clone().setY(1) };
  };
  baseShot: ShotFn = (t) => {
    const s = this.spin, near = 1 - s.zoom;
    if (this.lion.name === "layangga") {
      // Pandangan rendah dari samping, telapak kaki bebas dari panel jurus.
      const tegak = this.camera.aspect < 1;
      const look = new V(0.1 + this.mouseS.x * 0.14, (tegak ? -0.65 : 0.16) + near * 0.9, 0.13 + near * 3);
      // Di sisi panjang pelataran, lebarkan lensa saat zoom keluar agar tetap di dalam candi.
      const jarak = 10.7 * Math.min(1, s.zoom);
      const fov = 2 * Math.atan((tegak ? 4.2 : 4.05) * s.zoom / jarak) * 180 / Math.PI;
      return this.orbit(look, 69 + Math.sin(t * 0.22) * 1.2 + this.mouseS.x * 1.8 + s.az,
        16 + Math.sin(t * 0.17) * 0.55 - this.mouseS.y * 1.3 + s.el, jarak, fov, { range: 9.5, bokeh: 3.4 });
    }
    return this.orbit(new V(0.15 + this.mouseS.x * 0.25, 0.55 + near * 0.9, -0.1 + near * 3), 36 + Math.sin(t * 0.22) * 2.6 + this.mouseS.x * 5 + s.az, 26 + Math.sin(t * 0.17) * 1.1 - this.mouseS.y * 2.5 + s.el, 15.6 * s.zoom, 29, { range: 9.5, bokeh: 3.4 });
  };
  private resolve(s: Shot): Resolved {
    const f = s.focus ?? s.look;
    return { pos: s.pos.clone(), look: s.look.clone(), fov: s.fov ?? 30, roll: s.roll ?? 0, focus: s.pos.distanceTo(f), range: s.range ?? 6, bokeh: s.bokeh ?? 4, mundur: 1 };
  }
  /** berapa kali lipat jarak kamera harus ditambah supaya piksel tokoh di dalam bingkai tidak terlalu besar. */
  private jarakAman(r: Resolved, mula: number, luas: (h: number) => number) {
    const maju = r.look.clone().sub(r.pos), D = maju.length(), tan = Math.tan((r.fov * Math.PI) / 360), asp = Math.max(1.7, this.camera.aspect);
    maju.divideScalar(D);
    const kanan = new V(-maju.z, 0, maju.x).normalize(), atas = kanan.clone().cross(maju), q = new V();
    let m = mula;
    for (let i = 0; i < 3; i++) for (const a of this.pemeran) {
      q.set(a.pos.x, a.pos.y + a.height * 0.5, a.pos.z).sub(r.pos);
      const z0 = q.dot(maju), z = z0 + (m - 1) * D;
      if (a.luput || a.gaib || !a.visible) continue; // yang sedang disembunyikan tidak ikut dihitung
      const x = (Math.abs(q.dot(kanan)) - a.height * 0.4) / (z * tan * asp), y = (Math.abs(q.dot(atas)) - a.height * 0.5) / (z * tan), w = 1 - Math.min(1, Math.max(0, (Math.max(x, y) - 0.85) / 0.3));
      const h = 2 * z * tan, t = luas(h);
      if (t > h && w > 0) m += (((t - h) / (2 * tan)) * w) / D;
    }
    return m;
  }
  /** yang berdiri di belakang atau persis di depan lensa tidak ikut difoto: kalau ikut, pikselnya raksasa dan menutupi tokoh utama. */
  private saring(r: Resolved, baru: boolean, bebas: boolean) {
    const maju = r.look.clone().sub(r.pos), D = maju.length(), q = new V();
    for (const a of this.pemeran) {
      const z = q.set(a.pos.x, a.pos.y + a.height * 0.5, a.pos.z).sub(r.pos).dot(maju) / D;
      if (bebas) a.luput = false;
      else if (baru) a.luput = z < Math.max(0.6, D * 0.35);
      else if (a.luput) a.luput = z < Math.max(1.2, D * 0.42);
      else a.luput = z + (this.mundurK - 1) * D < 0.4; // sudah masuk bingkai: hanya hilang kalau kamera aslinya menembus dia
    }
  }
  private get pemeran() { return [this.lion, this.rhino, this.raka, this.arga]; }
  private bebasZoom(f: ShotFn) { return f === this.baseShot || f === this.titleShot; }
  private updateCam(dt: number, real: number) {
    this.shotT += dt;
    this.mouseS.lerp(this.mouse, 1 - Math.exp(-real * 3));
    const s0 = this.spin, q0 = 1 - Math.exp(-real * 9);
    if (!this.free) s0.taz = s0.tel = 0, s0.tzoom = 1;
    s0.az += (s0.taz - s0.az) * q0; s0.el += (s0.tel - s0.el) * q0; s0.zoom += (s0.tzoom - s0.zoom) * q0;
    const bidikan = this.shotFn(this.shotT), r = this.resolve(bidikan), bebas = this.bebasZoom(this.shotFn);
    const lg = longgar(this.camera.aspect) * Math.min(1, 32 / (bidikan.ppu ?? 32));
    // jarak ditentukan sekali di awal tiap bidikan supaya gerak kameranya tetap terasa
    this.saring(r, this.shotFn !== this.shotLama, bebas);
    if (this.shotFn !== this.shotLama) { this.shotLama = this.shotFn; this.mundurAwal = bebas ? 1 : this.jarakAman(r, 1, (h) => { const L = LUAS.biasa * lg; return h < L ? LUAS.dekat * lg + (h / L) * (LUAS.biasa - LUAS.dekat) * lg : h; }); if (!this.from) this.mundurK = this.mundurAwal; }
    r.mundur = this.mundurAwal;
    if (this.from && this.blendT < 1) {
      this.blendT = Math.min(1, this.blendT + dt / this.blendD);
      const k = this.blendE(this.blendT), f = this.from;
      r.pos.lerpVectors(f.pos, r.pos, k); r.look.lerpVectors(f.look, r.look, k);
      for (const q of ["fov", "roll", "focus", "range", "bokeh", "mundur"] as const) r[q] = f[q] + (r[q] - f[q]) * k;
    }
    this.cur = r;
    const c = this.camera, perlu = bebas ? r.mundur : this.jarakAman(r, r.mundur, () => LUAS.mutlak * lg);
    this.mundurK += (perlu - this.mundurK) * (this.from && this.blendT < 1 ? 1 : 1 - Math.exp(-dt * 7));
    const M = this.mundurK, D = r.pos.distanceTo(r.look), maju = r.look.clone().sub(r.pos).divideScalar(D);
    // mundur sepanjang garis pandang sampai dinding; sisanya dari sudut lensa
    let m = M;
    for (const [q, batas] of [["x", HALL.x - 0.7], ["z", HALL.z - 0.7], ["y", HALL.top - 0.5]] as const) {
      const d = r.pos[q] - r.look[q], ujung = d > 0 ? batas : q === "y" ? -99 : -batas;
      if (M > 1 && Math.abs(d) > 1e-3) m = Math.min(m, Math.max(1, (ujung - r.look[q]) / d));
    }
    c.position.copy(r.look).addScaledVector(maju, -D * m);
    c.position.y += Math.min(0.6, (m - 1) * 0.6); // sedikit naik: lantainya terbaca dan batu di tepi arena tidak menutupi
    c.position.y = Math.max(c.position.y, FLOOR + 0.35, M > 1 ? Math.min(r.pos.y, 0.4) : -9);
    const lensa = M / m;
    this.tambah = D * (m - 1);
    c.up.set(0, 1, 0);
    c.lookAt(r.look);
    this.goyang(real, D * m * 0.022, r.roll);
    // layar sempit: perlebar bidang pandang supaya kedua petarung tetap masuk
    const asp = c.aspect, tan = Math.tan((r.fov * Math.PI) / 360) * lensa * (asp < 1.7 ? Math.pow(1.7 / asp, 0.9) : 1);
    const lebar = this.shotFn === this.baseShot && this.lion.name === "layangga";
    c.fov = Math.min(lebar ? 112 : 78, (Math.atan(tan) * 360) / Math.PI);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }
  /** guncangan kamera; dipakai duel dan map. */
  goyang(real: number, amp: number, roll: number) {
    const c = this.camera;
    this.trauma = Math.max(0, this.trauma - real * 1.35);
    const s = this.trauma ** 2 + this.rumbleK * 0.12, T = this.shakeClock;
    this.shakeClock += real;
    c.translateX(n1(T * 31) * s * amp * 2 + n1(T * 0.9) * 0.012);
    c.translateY(n1(T * 27 + 9) * s * amp * 2 + n1(T * 0.8 + 5) * 0.012);
    c.rotateZ((roll * Math.PI) / 180 + n1(T * 23 + 4) * s * 0.035);
  }
  private shakeClock = 0;
  /** keadaan batas zoom: bidikan yang sudah dihitung, jaraknya, jarak yang sedang dipakai, dan tambahan jarak ke fokus. */
  private shotLama?: ShotFn; private mundurAwal = 1; private mundurK = 1; private tambah = 0;

  /* ---------- loop ---------- */
  private frame = (now: number) => {
    if (this.dead) return;
    this.raf = requestAnimationFrame(this.frame);
    if (HP && now - this.last < 10) return; // layar 120 Hz cukup 60: HP tidak cepat panas
    // cap waktu rAF bisa lebih tua dari performance.now(): jangan sampai waktu mundur
    const raw = Math.max(0, now - this.last) / 1000;
    this.last = now;
    if (this.paused) return;
    if (this.perluUkur) { this.perluUkur = false; this.resize(); }
    this.tick(Math.min(raw, HP ? 1 / 12 : 1 / 20)); // HP yang melambat tetap berjalan pada kecepatan waktu yang benar
    if (HP) { if (this.peta?.antrean.sibuk) this.pengatur.tahan(); else if (this.pengatur.catat(raw)) this.perluUkur = true; return; }
    // turunkan resolusi bila perangkat kewalahan
    if (raw < 0.25) this.slowFrames = raw > 1 / 42 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 0.5);
    if (this.slowFrames > 70 && this.dpr > 0.8) { this.dpr = Math.max(0.75, this.dpr - 0.3); this.slowFrames = 0; this.perluUkur = true; }
  };
  pengatur = new Pengatur();
  private bayangKe = 0; private bayangDi = ""; private bayangPos = new V();
  /** HP: selagi tidak ada yang bergerak cepat, bayangan digambar ulang tiap dua frame. Saat pemain lari atau jurus berlangsung tetap tiap frame, supaya menempel di kaki. */
  private perluBayang() {
    const di = this.diPeta ? this.peta.di : this.store.state.phase, p = this.diPeta ? this.peta.pemain.pos : this.lion.pos, baru = di !== this.bayangDi || p.distanceToSquared(this.bayangPos) > 1e-6; this.bayangDi = di; this.bayangPos.copy(p);
    if (baru || (!this.diPeta && di !== "menu" && di !== "title")) this.bayangKe = 0; return this.bayangKe++ % 2 === 0;
  }
  /** segitiga dan perintah gambar di frame sebelumnya. */
  beban = { segitiga: 0, gambar: 0 };
  tick(real: number) {
    let k = this.store.state.fast && !this.diPeta ? 1.9 : 1;
    if (this.stopT > 0) { this.stopT -= real; k *= 0.02; }
    else if (this.slowT > 0) { this.slowT -= real; k *= this.slowS; }
    const dt = real * k;
    // angka segitiga dihitung per frame, bukan per lintasan
    { const i = this.renderer.info; this.beban = { segitiga: i.render.triangles, gambar: i.render.calls }; i.reset(); }
    if (HP) this.renderer.shadowMap.autoUpdate = this.perluBayang();
    this.time += dt;
    for (const t of [...this.tasks]) {
      t.t += t.real ? real : dt;
      const q = Math.min(1, t.t / t.dur);
      t.fn?.(q);
      if (q >= 1) { this.tasks.delete(t); t.res(); }
    }
    if (this.diPeta) { const f = this.peta.update(dt, real); if (HP) { this.peta.scene.updateMatrixWorld(); this.peta.gabung.periksa(); } this.post.render(this.time, real, f.fokus, f.rentang, f.bokeh); return; }
    this.updateCam(dt, real);
    if (this.gelanggang?.hidup) this.gelanggang.update(dt, this.cur.look); else this.ambient(dt);
    this.arena.malam = this.rembulan.malam; if (!this.gelanggang?.hidup) this.arena.update(this.time, this.cur.look, this.camera, !this.bebasZoom(this.shotFn) || this.blendT < 1 || (this.shotFn === this.baseShot && this.lion.name === "layangga"));
    this.rembulan.update();
    for (const a of [this.lion, this.rhino, this.raka, this.arga]) { a.hover += ((a === this.hover && this.free ? 1 : 0) - a.hover) * Math.min(1, real * 12); a.update(dt, this.camera); }
    this.fx.update(dt);
    this.post.render(this.time, real, this.cur.focus + this.tambah, this.cur.range + this.tambah * 0.35, this.cur.bokeh);
  }
  private ambient(dt: number) {
    if (this.dunia) return;
    this.emberT += dt;
    while (this.emberT > 0.045) {
      this.emberT -= 0.045;
      for (const [i, b] of this.arena.braziers.entries()) {
        const api = this.rembulan.obor(i); if (Math.random() > api) { if (this.rembulan.malam < 0.9 && Math.random() < 0.5) this.fx.emit({ n: 1, pos: b.pos, spread: 0.15, dir: new V(0.4, 1, 0), cone: 0.3, speed: [0.5, 1.2], drag: 0.6, life: [0.8, 1.6], size: [0.2, 0.55], colors: ["#4b5266", "#2a2f40"], alpha: 0.35, add: false }); continue; }
        this.fx.emit({ n: 1, pos: b.pos, spread: [0.2, 0.05, 0.2], dir: new V(0, 1, 0), cone: 0.15, speed: [1.1, 2.1], drag: 0.8, life: [0.35, 0.8], size: [0.55, 0.12], colors: ["#fff0a8", "#ffae2e", "#ff5a18", "#7a1a18"], gain: 1.5, kind: "flame" });
        if (Math.random() < 0.12) this.fx.emit({ n: 1, pos: b.pos, spread: 0.2, dir: new V(0, 1, 0), cone: 0.35, speed: [0.8, 1.8], swirl: 0, drag: 0.4, life: [1, 2.4], size: [0.05, 0.02], colors: ["#ffd070", "#ff6a20"], gain: 3 });
      }
    }
    this.moteT += dt;
    while (this.moteT > 0.028) {
      this.moteT -= 0.028;
      const malam = this.rembulan.malam > 0.4, lit = !malam && Math.random() < 0.75, t = Math.random();
      const z = [-6.6, 0, 6.6][Math.floor(Math.random() * 3)];
      const p = lit ? new V(-11.5 + t * 12.5 + (Math.random() - 0.5) * 2, 6.8 - t * 6.2 + (Math.random() - 0.5) * 2.4, z * (1 - t * 0.55) + (Math.random() - 0.5) * 3 - t * 1.8) : new V((Math.random() - 0.5) * 18, Math.random() * 6, (Math.random() - 0.5) * 20);
      this.fx.emit({ n: 1, pos: p, dir: new V(0.4, -0.25, 0.1), cone: 0.8, speed: [0.05, 0.28], life: [3, 7], size: [0.045, 0.03], colors: malam ? ["#bfe0ff", "#7fb4f0"] : ["#ffe9bc", "#ffd592"], gain: lit ? 1.5 : 0.35, alpha: lit ? 0.85 : 0.5 });
      if (Math.random() < 0.02) this.fx.emit({ n: 1, pos: new V((Math.random() - 0.5) * 14 - 2, 8, (Math.random() - 0.5) * 14), dir: new V(0.3, -1, 0.1), cone: 0.3, speed: [0.5, 0.9], life: [7, 9], size: [0.17, 0.17], colors: ["#7a9a44", "#a8b85a"], kind: "leaf", add: false, floor: 0.04 });
    }
  }

  /* ---------- antarmuka ---------- */
  /** kalimat dengan potret; `face` = kunci di TRAINERS. */
  say(side: Side, text: string, mood: Mood = "biasa") { this.store.set({ line: { face: this.face(side), text, mood, side } }); }
  face(side: Side) { return side === "player" ? this.store.state.trainer : "kiarga"; }

  /** bonus tenaga dari tekan yang tepat. */
  gain(side: Side, n: number) { const f = this.store.state[side]; this.store.set({ [side]: { ...f, energy: Math.min(100, f.energy + n) } }); }

  /* ---------- tekan tepat waktu ---------- */
  private promptId = 0;
  /** 0..1 menuju saat tepat (cincin), atau isi tenaga (gempur). Dibaca UI tiap frame. */
  promptK() { return this.ask?.k ?? 0; }
  /** sedang di jendela "sempurna". */
  promptHot() { return !!this.ask && this.ask.left() > 0 && this.ask.left() <= 0.17; }
  grade(g: Grade, early = false, teks?: string) {
    const S = this.store, p = S.state.prompt;
    if (!p || p.grade) return;
    S.set({ prompt: { ...p, grade: g, early, teks }, streak: g === "perfect" ? S.state.streak + 1 : g === "good" ? S.state.streak : 0 });
    this.sound.play(g === "perfect" ? "perfect" : g === "good" ? "ok" : "miss");
  }
  open(kind: Prompt["kind"]) { this.store.set({ prompt: { id: ++this.promptId, kind, grade: null } }); return this.promptId; }
  close(id: number) { void this.wait(0.55, true).then(() => { if (this.store.state.prompt?.id === id) this.store.set({ prompt: null }); }); }
  /** cincin mengecil selama `lead` detik; selesai tepat di saat benturan. */
  async ring(kind: "serang" | "tangkis", lead: number): Promise<Grade> {
    const id = this.open(kind);
    const speed = () => (this.store.state.fast ? 1.9 : 1);
    const ask: { k: number; left: () => number; press: () => void } = (this.ask = {
      k: 0,
      left: () => (lead * (1 - ask.k)) / speed(),
      press: () => { const l = ask.left(); this.grade(l <= 0.17 ? "perfect" : l <= 0.36 ? "good" : "miss", true); },
    });
    if (this.auto) { const a = this.auto; void this.wait(lead * 0.92).then(() => this.grade(a)); }
    await this.tween(lead, (k) => (ask.k = k));
    if (this.ask === ask) this.ask = undefined;
    const p = this.store.state.prompt;
    if (p?.id === id && !p.grade) this.grade("miss");
    this.close(id);
    return this.store.state.prompt?.id === id ? (this.store.state.prompt.grade ?? "miss") : "miss";
  }
  /** tekan secepatnya: isi naik per tekan dan turun pelan. */
  mash(dur: number) {
    const id = this.open("gempur");
    const m = { k: 0, on: true, done: Promise.resolve() };
    const ask = (this.ask = { k: 0, left: () => 0, press: () => { m.k = Math.min(1, m.k + 0.105); this.sound.play("tap", m.k); this.shake(0.05); } });
    let last = 0;
    m.done = this.tween(dur, (k) => {
      const dt = (k - last) * dur; last = k;
      if (this.auto && this.auto !== "miss") m.k = Math.min(1, m.k + dt * 0.95);
      else m.k = Math.max(0, m.k - dt * 0.2);
      ask.k = m.k;
    }).then(() => {
      m.on = false;
      if (this.ask === ask) this.ask = undefined;
      this.grade(m.k > 0.82 ? "perfect" : m.k > 0.4 ? "good" : "miss");
      this.close(id);
    });
    return m;
  }
  popup(p: THREE.Vector3, text: string, kind: "dmg" | "crit" | "buff" | "miss") {
    const s = this.project(p), id = ++this.popId;
    this.store.set({ popups: [...this.store.state.popups.slice(-7), { id, x: Math.min(0.9, Math.max(0.1, s.x)), y: Math.min(0.82, Math.max(0.16, 1 - s.y)), text, kind }] });
    setTimeout(() => !this.dead && this.store.set({ popups: this.store.state.popups.filter((q) => q.id !== id) }), 1500);
  }
  choose(m: Move) { this.pick?.(m); }
  info(side: Side) { return TRAINERS[this.face(side)]; }
  monster(side: Side) { return side === "player" && this.studio ? MONSTERS[this.studio] : monsterOf(side, this.store.state.trainer); }
  gaya(side: Side) { return this.monster(side).gaya; }

  /* ---------- pertarungan ---------- */
  actors(side: Side) { return side === "player" ? { mon: this.lion, man: this.raka } : { mon: this.rhino, man: this.arga }; }

  private damage(side: Side, m: Move) {
    const me = this.store.state[side], foe = this.store.state[side === "player" ? "enemy" : "player"];
    const crit = Math.random() < 0.12;
    const d = daya(m, me) * (me.atk > 0 ? 1.35 : 1) * (foe.def > 0 ? 0.62 : 1) * (0.93 + Math.random() * 0.14) * (crit ? 1.45 : 1) * (side === "player" ? (this.maju ? 0.82 + this.maju.lv * 0.012 : 1) : this.liar ? 0.42 + this.liar.lv * 0.024 : 1);
    return { total: Math.max(1, Math.round(d)), crit };
  }
  private async act(side: Side, m: Move) {
    const S = this.store, foeSide: Side = side === "player" ? "enemy" : "player";
    const me = S.state[side];
    S.set({ [side]: { ...me, energy: Math.max(0, Math.min(100, me.energy + m.energy)) } });
    S.set({ phase: "scene", hud: false, bars: true });
    const { total, crit } = this.damage(side, m);
    const hit = (frac: number, last = false, mul = 1) => {
      if (!m.power) return;
      const amt = Math.max(1, Math.round(total * frac * mul));
      const f = S.state[foeSide];
      S.set({ [foeSide]: { ...f, hp: Math.max(0, f.hp - amt) }, hud: true });
      const mon = this.actors(foeSide).mon;
      this.popup(mon.at(0, mon.height * 0.95 + Math.random() * 0.3, (Math.random() - 0.5) * 1.2), String(amt), crit && last ? "crit" : mul < 0.7 ? "miss" : "dmg");
    };
    if (side === "player" || !this.liar) await trainerCall(this, side, m); else S.set({ narasi: `${this.monster("enemy").name}: ${m.name}` });
    // jurus asli hanya dibuat untuk satu sisi; monster liar dan badawatu tangkapan memakai jurus umum
    const q = (side === "enemy" ? this.liar : tim.aktif === "badawatu") ? await jurusLiar(this, side, m, hit) : await playMove(this, side, m, hit);
    if (m.perCap && S.state[side].cap !== undefined) S.set({ [side]: { ...S.state[side], cap: 0 } });
    if (this.liar && side === "enemy" && m.id === "bekal") { const f = S.state.enemy; S.set({ enemy: { ...f, hp: Math.min(f.max, f.hp + Math.round(f.max * 0.16)) } }); }
    if (m.id === "auman") S.set({ [side]: { ...S.state[side], atk: 4 } });
    if (side === "enemy" && this.lion.name === "sarpana" && S.state.player.def > 0)
      S.set({ player: { ...S.state.player, def: S.state.player.def - 1 } });
    if (m.id === "sisik" || m.id === "cermin") S.set({ [side]: { ...S.state[side], def: Math.max(S.state[side].def, q === "perfect" ? 2 : 1) } });
    if (m.id === "kulit") S.set({ [side]: { ...S.state[side], def: 3 } });
    if (m.id === "tatap") {
      const f = S.state[foeSide], n = Math.min(f.energy, q === "perfect" ? 45 : q === "good" ? 30 : 18), mon = this.actors(foeSide).mon;
      S.set({ [foeSide]: { ...f, energy: f.energy - n }, hud: true }); this.popup(mon.at(0, mon.height), n ? `TENAGA -${n}` : "TENAGA HABIS", "buff"); await this.wait(0.5);
    }
    // hafal semua: dua giliran penuh; lupa: hanya serangan berikutnya
    if (m.id === "pola") S.set({ [side]: { ...S.state[side], atk: q === "miss" ? 2 : 3, def: q === "perfect" ? 3 : q === "good" ? 2 : S.state[side].def } });
    S.set({ card: null, line: null, cutin: null, narasi: null });
    this.settle();
    return S.state[foeSide].hp <= 0;
  }
  /** kembalikan semua ke posisi netral setelah adegan. */
  settle() {
    for (const a of [this.lion, this.rhino]) { a.pos.copy(a.home); a.scale = 1; a.squash = 0; a.shakeX = 0; a.flash(1, 1, 1, 0); if (a.playing !== "faint") a.play("idle"); }
    for (const a of [this.lion, this.rhino]) pulihkan(a, this.gelanggang?.hidup ? 1.1 : 1);
    this.lion.facing = Math.PI; this.rhino.facing = 0;
    const p = this.store.state, saya = this.gaya("player"), dia = this.gaya("enemy");
    this.lion.rim(...saya.rim, p.player.atk > 0 ? 1.1 : 0);
    this.rhino.rim(...dia.rim, p.enemy.def > 0 ? 1.1 : 0);
    this.lion.setAura(saya.inti, p.player.atk > 0 ? 0.55 : 0);
    this.rhino.setAura("#2fe0c4", p.enemy.def > 0 ? 0.5 : 0);
    this.raka.play("idle"); this.arga.play("idle");
    this.rumble(0);
    Object.assign(this.post, { blur: 0, ca: 0, lines: 0, impact: 0, sat: 1.1 });
    this.post.flash.w = 0;
    this.post.shock.k = 0;
    this.post.center.set(0.5, 0.5);
  }
  private ai(): Move {
    const e = this.store.state.enemy, M = this.monster("enemy").moves;
    if (e.energy >= 100 && e.hp < e.max * 0.75) return M[3];
    if (e.def <= 0 && Math.random() < (e.hp < e.max * 0.6 ? 0.34 : 0.16)) return M[2];
    return Math.random() < 0.5 ? M[0] : M[1];
  }
  private reset() {
    for (const a of [this.lion, this.rhino]) { a.visible = true; a.gaib = false; a.scale = 1; a.shakeX = 0; a.pos.copy(a.home); a.mat.u.uDissolve.value = 0; a.rim(0, 0, 0, 0); a.play("idle", { restart: true }); }
    this.rembulan.padam(); sapuEmbun(this); this.arena.gloom = 0; this.arena.runes.value = 0; this.post.kaca.hidup = false;
    this.post.vig = 0.62; this.post.impact = this.post.lines = this.post.tinta = 0;
    this.ask = undefined; this.reacting = false; this.tangkas.reset();
    this.raka.pos.copy(this.raka.home); this.arga.pos.copy(this.arga.home);
    this.raka.face(new V(0.6, 0, -3.3)); this.arga.face(new V(-0.8, 0, 3.3));
  }
  /* ---------- map ---------- */
  /** masuk kampung; `hasil` diisi kalau pulang dari duel. */
  masukPeta(hasil: Hasil = "awal") { this.keMap(); void this.peta.masuk(hasil); }
  /** dari layar judul: melanjutkan progres yang tersimpan di peramban. */
  lanjutkan() { const s = bacaSimpanan(); if (!s) return this.masukPeta(); this.keMap(); void this.peta.lanjut(s); }
  /** permainan baru: progres dan isi kantong yang lama dihapus. */
  mulaiBaru() { hapusSimpanan(); aturKantong(this.store, { kartu: KARTU_AWAL, isi: [], aktif: -1 }); this.store.set({ simpanan: null }); this.masukPeta(); }
  private keMap() {
    this.run++;
    this.tasks.clear();
    this.sound.start(this.store.state.sound);
    this.sound.music(false); this.bereskanLiar();
    this.reset(); this.settle();
    this.store.set({ ...this.segar(), line: null, cutin: null, prompt: null, card: null });
    this.diPeta = true; this.post.hangatkan(); this.trauma = 0;
    this.post.panggung(this.peta.scene);
    this.kursor("");
  }
  private tinggalkanPeta() {
    if (!this.diPeta) return;
    this.diPeta = false; this.peta.batal(); this.sound.peta(false);
    this.post.panggung(this.scene); this.post.tilt.kuat = 0; this.post.rona = undefined;
  }
  /** gambar terakhir map jadi selembar kaca: dihantam tiga kali, tertahan, lalu meledak dan arena terlihat di baliknya. */
  async keDuel(mulai: () => unknown = () => this.start(), siap = this.siapkanLembar(LAWAN)) {
    const run = this.run, K = this.post.kaca, sah = () => run === this.run; K.pasang(0.5, 0.53); this.store.set({ lewati: false, bars: true, balon: null }); Object.assign(this.post, { lines: 0, blur: 0, ca: 0 }); this.rumble(0); this.trauma = 0; K.gelap = 0.75;
    const pukul = (jari: number, kuat: number) => { const r0 = K.retak; this.sound.play("kacaRetak", kuat); this.flash("#eafffa", 0.1 + kuat * 0.16, 0.12); void this.tween(0.16 + kuat * 0.1, (k) => (K.retak = r0 + (jari - r0) * k), ease.out, true); void this.tween(0.34, (k) => (K.tendang = kuat * (1 - k)), ease.out, true); };
    pukul(0.17, 0.35); await this.wait(0.3, true); if (!sah()) return; pukul(0.46, 0.65); await this.wait(0.24, true); if (!sah()) return; pukul(1.9, 1); void this.impact(2);
    void this.tween(0.52, (k) => (K.tegang = k), ease.in, true); await this.wait(0.56, true); if (!sah()) return;
    if (siap) { await siap; if (!sah()) return; }
    // kilat hitam pembuka duel dilewati: arenanya masih tertutup kaca
    this.tanpaKilat = true; void mulai(); this.tanpaKilat = false; K.hidup = true; this.sound.play("kacaPecah"); this.shake(0.9); this.flash("#f4fffc", 0.34, 0.14); this.punch(0.2, 0.012, 0.9);
    // ledakannya cepat, lalu waktu nyaris berhenti, lalu semuanya jatuh
    const lama = 2.7, waktu = (s: number) => s < 0.17 ? s * 1.9 : s < 0.95 ? 0.323 + (s - 0.17) * 0.3 : 0.557 + (s - 0.95) * 0.3 + (s - 0.95) ** 2 * 0.95;
    await this.tween(lama, (k) => { const s = k * lama; K.t = waktu(s) + 1e-3; K.gelap = 0.75 * (1 - Math.min(1, s / 0.9)) ** 1.5; K.tendang = Math.max(0, 1 - s / 0.3) * 0.7; K.habis = Math.max(0, (k - 0.88) / 0.12); }, ease.lin, true); K.hidup = false;
  }
  /* ---------- monster liar ---------- */
  gelanggang?: Gelanggang;
  /** malam bulan milik Mahkota Upas. */
  rembulan = new Rembulan(this);
  /** monster liar yang sedang dihadapi; kosong = duel resmi melawan Ki Arga. */
  liar?: Liar; private asal = { pos: new V(), hadap: 0 }; private lanjut?: () => void;
  /** kedua monster di panggung memakai lembar yang benar untuk duel berikutnya. */
  private samakan() { for (const side of ["player", "enemy"] as const) { const a = this.actors(side).mon, id = monsterId(side, this.store.state.trainer); if (a.name !== id) { a.swap(id, this.lembarSisi(side, id), MONSTERS[id].gaya.tubuh); a.play("idle"); } } this.lepasLembar(); }
  /** muat lembar monster yang akan bertarung sebelum tampil. */
  siapkanLembar(lawan: string) { const S = [this.sheets[lawan], this.sheets[monsterId("player", this.store.state.trainer)]].filter((s) => s?.siap); return S.length ? Promise.race([Promise.all(S.map((s) => s.siap!())), new Promise((ok) => setTimeout(ok, 12000))]) : undefined; }
  /** HP: kosongkan memori kartu grafis dari monster yang tidak sedang di panggung. */
  private lepasLembar() { for (const [id, s] of Object.entries(this.sheets)) if (s.padat && id in MONSTERS && id !== LAWAN && id !== this.lion.name && id !== this.rhino.name) s.padat.lepas(); }
  /** hutan dilipat lagi: candi, Ki Arga, dan lawannya kembali. */
  private bereskanLiar() { bersihkanSegel(this); this.lanjut = undefined; this.gelanggang?.nyala(false); if (!this.liar) return; this.liar = undefined; tim.liar = null; this.arga.visible = this.raka.visible = true; this.store.set({ liar: null, akhir: null, narasi: null }); this.samakan(); }
  /** pertemuan dengan monster liar di hutan: layar map dipotret jadi kaca (tanpa potret kacanya hitam), pecah, gelanggang hutan di baliknya. */
  async keLiar(liar: Liar, pos: THREE.Vector3, hadap: number) { this.asal = { pos, hadap }; const run = this.run; this.post.potret(); await this.wait(0.034, true); if (run !== this.run) return; await this.keDuel(() => this.mulaiLiar(liar), this.siapkanLembar(liar.id)); }
  private async mulaiLiar(liar: Liar) {
    const S = this.store; this.run++; this.tasks.clear(); this.tinggalkanPeta(); this.liar = liar; tim.liar = liar.id; this.samakan(); this.sound.start(S.state.sound);
    const f = this.segar(), hp = nyawaLiar(liar); S.set({ ...f, enemy: { ...f.enemy, hp, max: hp }, phase: "scene", hud: false, bars: true, line: null, cutin: null, prompt: null, streak: 0, card: null, popups: [], turn: 1, liar, akhir: null, narasi: null });
    this.reset(); this.settle(); this.poseTitle(false); this.arga.visible = false; this.gelanggang?.nyala(true);
    await munculLiar(this, liar, MONSTERS[liar.id].name); this.sound.music(true); await this.battleLiar(liar);
  }
  /** peluang tertangkap saat ini kalau lemparannya biasa saja (untuk layar). */
  peluangTangkap(tepat = 1) { const e = this.store.state.enemy; return this.liar ? peluang(this.liar, e.hp / e.max, tepat) : 0; }
  /** tombol di menu duel liar: melempar kartu atau kabur menggantikan jurus giliran ini. */
  aksiLiar(a: "kartu" | "kabur") { if (this.store.state.phase !== "menu" || !this.liar || (a === "kartu" && (this.store.state.kantong.kartu < 1 || this.store.state.kantong.isi.length >= MAKS_ISI))) return; this.sound.play("select"); this.pick?.({ id: a } as Move); }
  private async battleLiar(liar: Liar) {
    const S = this.store; let lempar = 0;
    for (;;) {
      void this.cam.to(this.baseShot, 1.0); S.set({ phase: "menu", hud: true, bars: false, line: null, card: null });
      const m = await new Promise<Move>((ok) => (this.pick = ok)); this.pick = undefined; this.drag = this.hover = undefined; this.canvas.style.cursor = "";
      if (m.id === "kabur") { await kaburLiar(this); return this.pulangLiar(); }
      if (m.id === "kartu") {
        const k = S.state.kantong; aturKantong(S, { kartu: k.kartu - 1 });
        if (await tangkapLiar(this, (t) => this.peluangTangkap(t), lempar++ > 0)) { const q = S.state.kantong; aturKantong(S, { isi: [...q.isi, { id: liar.id, lv: liar.lv }] }); return this.usai({ jenis: "tangkap", liar, kartu: 0 }); }
        this.settle();
      } else if (await this.act("player", m)) { await usaiLiar(this, true); const n = Math.random() < 0.7 ? 1 : 2, k = S.state.kantong; aturKantong(S, { kartu: Math.min(99, k.kartu + n), isi: k.isi.map((q, i) => (i === k.aktif ? { ...q, lv: Math.min(99, q.lv + 1) } : q)) }); return this.usai({ jenis: "menang", liar, kartu: n }); }
      void this.cam.to(this.baseShot, 0.7); S.set({ bars: false, hud: true }); await this.wait(0.7);
      if (await this.act("enemy", this.ai())) { await usaiLiar(this, false); return this.usai({ jenis: "kalah", liar, kartu: 0 }); }
      const s = S.state; S.set({ turn: s.turn + 1, player: { ...s.player, atk: Math.max(0, s.player.atk - 1), energy: Math.min(100, s.player.energy + 8) }, enemy: { ...s.enemy, atk: Math.max(0, s.enemy.atk - 1), def: Math.max(0, s.enemy.def - 1), energy: Math.min(100, s.enemy.energy + 8) } }); this.settle();
    }
  }
  /** papan akhir pertemuan; menunggu pemain menekan lanjut. */
  private async usai(akhir: AkhirLiar) { if (this.peta) this.peta.misi.hasilDuel = akhir.jenis; this.sound.music(false); this.store.set({ phase: "scene", hud: false, bars: true, prompt: null, narasi: null, akhir }); await new Promise<void>((ok) => (this.lanjut = ok)); await this.pulangLiar(); }
  /** kedua petarung dalam keadaan segar; monster tangkapan tumbuh bersama tingkatnya. */
  private segar() { const f = freshFighters(this.store.state.trainer), m = this.maju; if (m) f.player.hp = f.player.max = Math.round(f.player.max * Math.min(1, 0.62 + m.lv * 0.016)); return f; }
  /** monster tangkapan yang sedang maju; kosong = bawaan trainer. */
  private get maju() { const k = this.store.state.kantong; return k.isi[k.aktif]; }
  private lembarSisi(side: Side, id: string) { return (side === "enemy" && this.sheets[`${id}~lawan`]) || this.sheets[id]; }
  lembar(id: string) { return this.sheets[id].meta; }
  /** gambar dan ukuran lembar, untuk lukisan di kartu suci. */
  muat(id: string) { return this.sheets[id]; }
  punyaImut(m: { name: string }) { return Object.keys(IMUT).some((id) => MONSTERS[id] === m); }
  /** jalan cerita: belum punya monster, atau sudah membawa yang dipilih di altar. */
  aturCerita(kosong: boolean, awal: string | null = null) { tim.awal = awal; this.store.set({ cerita: { kosong, awal, batu: [], langkah: [] } }); if (this.store.state.kantong.aktif !== -1 && (kosong || awal)) aturKantong(this.store, { aktif: -1 }); if (this.peta) { this.peta.pet.ada = !kosong; if (awal) this.peta.pet.pakai(this.imut()); } }
  bukaPapan(on: boolean) { if (this.store.state.papan === on || (on && this.store.state.cerita.kosong)) return; if (on && !this.peta.bebas) return; if (on) this.peta.berhenti(); else this.peta.kunci = false; this.sound.play("select"); this.store.set({ papan: on, ajak: null, ajakan: null }); }
  /** -1 = kembali ke monster bawaan trainer. */
  pilihMonster(i: number) { if (this.store.state.kantong.aktif !== i) { aturKantong(this.store, { aktif: i }); this.sound.play("buff"); } if (!this.liar) { this.samakan(); this.store.set({ ...this.segar() }); } this.peta?.pet.pakai(this.imut()); }
  lepasMonster(i: number) { const k = this.store.state.kantong; if (i === k.aktif) return; aturKantong(this.store, { isi: k.isi.filter((_, n) => n !== i), aktif: k.aktif > i ? k.aktif - 1 : k.aktif }); this.sound.play("whoosh"); }
  /** siapa yang mengekor di map: yang maju kalau punya wujud kecil, kalau tidak monster bawaan trainer. */
  imut(trainer = this.store.state.trainer) { const id = monsterId("player", trainer); return id in IMUT ? id : tim.awal ?? TRAINERS[trainer]?.monster ?? "singabara"; }
  lanjutLiar() { if (!this.lanjut) return; this.sound.play("select"); this.lanjut(); }
  /** kembali ke hutan, berdiri di petak rumput yang sama. */
  private async pulangLiar() {
    const f = this.post.flash; await this.tween(0.36, (k) => f.set(0.98, 0.9, 0.72, k), ease.out, true); this.run++; this.tasks.clear(); this.sound.music(false); this.bereskanLiar(); this.reset(); this.settle(); this.diPeta = true; this.post.hangatkan(); this.trauma = 0; this.post.panggung(this.peta.scene); this.kursor(""); this.store.set({ ...this.segar(), cutin: null });
    this.peta.hutan.pulang(this.asal.pos, this.asal.hadap);
  }
  async start(skipIntro = false) {
    this.run++;
    this.tasks.clear();
    this.tinggalkanPeta(); this.bereskanLiar(); this.samakan();
    const S = this.store;
    this.sound.start(S.state.sound);
    S.set({ ...this.segar(), phase: "scene", hud: false, bars: true, line: null, cutin: null, prompt: null, streak: 0, card: null, popups: [], turn: 1 });
    this.reset();
    this.settle();
    this.poseTitle(false);
    if (!skipIntro) await intro(this);
    this.sound.music(true);
    await this.battle();
  }
  private async battle() {
    const S = this.store;
    for (;;) {
      void this.cam.to(this.baseShot, 1.1);
      S.set({ phase: "menu", hud: true, bars: false, line: null, card: null });
      const m = await new Promise<Move>((ok) => (this.pick = ok));
      this.pick = undefined;
      this.drag = this.hover = undefined;
      this.canvas.style.cursor = "";
      if (await this.act("player", m)) return this.end("win");
      void this.cam.to(this.baseShot, 0.8);
      S.set({ bars: false, hud: true });
      await this.wait(0.95);
      if (await this.act("enemy", this.ai())) return this.end("lose");
      const s = S.state;
      S.set({ turn: s.turn + 1, player: { ...s.player, atk: Math.max(0, s.player.atk - 1), energy: Math.min(100, s.player.energy + 8) }, enemy: { ...s.enemy, def: Math.max(0, s.enemy.def - 1), energy: Math.min(100, s.enemy.energy + 8) } });
      this.settle();
    }
  }
  private async end(r: "win" | "lose") {
    this.sound.music(false);
    await finale(this, r);
    this.store.set({ phase: r, hud: false, bars: true, prompt: null });
  }
  /** kembali ke layar judul untuk memilih trainer lain. */
  toTitle() {
    this.run++;
    this.tasks.clear();
    this.tinggalkanPeta(); this.bereskanLiar(); this.aturCerita(false); this.samakan(); this.sound.music(false);
    this.reset(); this.settle();
    this.peta.rekam = false; this.store.set({ ...this.segar(), simpanan: ringkas(bacaSimpanan()), phase: "title", hud: false, bars: false, line: null, cutin: null, prompt: null, card: null });
    this.poseTitle(true);
    this.cam.cut(this.titleShot);
  }
  toggleSound() { const on = !this.store.state.sound; this.store.set({ sound: on }); this.sound.mute(!on); }
  toggleFast() { this.store.set({ fast: !this.store.state.fast }); }

  /* ---------- alat uji (dev) ---------- */
  /** maju deterministik tanpa rAF, dipakai untuk memeriksa frame adegan. */
  async step(sec: number) {
    this.paused = true;
    for (let i = 0; i < Math.round(sec * 60); i++) {
      this.tick(1 / 60);
      for (let j = 0; j < 14; j++) await Promise.resolve();
    }
  }
  async demo(side: Side, i: number) {
    this.run++;
    this.tasks.clear();
    this.tinggalkanPeta();
    this.settle();
    this.reset();
    const fighters = freshFighters(this.store.state.trainer, this.studio);
    if (this.studio) {
      this.poseTitle(false);
      fighters.player.energy = Math.max(40, -this.monster(side).moves[i].energy);
    }
    this.store.set({ phase: "scene", ...fighters, prompt: null, popups: [], streak: 0 });
    await this.act(side, this.monster(side).moves[i]);
    if (this.studio) {
      this.store.set({ hud: true, bars: false });
      await this.cam.to(this.baseShot, 0.8);
      await this.wait(0.85);
    } else void this.cam.to(this.baseShot, 0.8);
  }
}

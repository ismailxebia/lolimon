/** GELANGGANG duel liar: tanah lapang di tengah hutan yang menggantikan candi di panggung duel. Lampu candi dipinjam sebagai matahari, jadi susunan cahayanya (dan shadernya) tetap. */
import * as THREE from "three";
import type { Game } from "./game";
import { angin } from "./peta/angin";
import { ARAH } from "./peta/denah";
import { Halangan } from "./peta/denah";
import { GELANGGANG as L } from "./peta/denahHutan";
import { catHutan, texIlalang } from "./peta/hutanCat";
import { bidang, HIAS, ilalang, tajuk } from "./peta/hutanBangun";
import { buatLangit } from "./peta/langit";
import { Lod, lod } from "./peta/lod";
import { bahanBatu, bongkah, Kartu, kartuMaterial, kebun } from "./peta/tanaman";
import { tinggi } from "./peta/denah";

const V = THREE.Vector3, W = (x: number) => x + L.HX, SURYA = new V(-0.34, 0.8, 0.49).normalize();
const C = (h: string) => new THREE.Color(h);

export class Gelanggang {
  grup = new THREE.Group(); hidup = false;
  /** adegan menangkap: 0 = siang, 1 = gelap gulita; `badai` = kencangnya angin yang ditarik segel. */
  malam = 0; badai = 0;
  private lod = new Lod(); private langit = buatLangit(); private lama?: { pos: THREE.Vector3; ke: THREE.Vector3; warna: THREE.Color; fill: THREE.Color; decay: number; jarak: number; sudut: number; jauh: number; kabut: THREE.Color; tebal: number };
  private T = 0; private gelap = false;
  /** `candi` = semua benda arena yang diam selama duel di hutan. */
  constructor(private g: Game, private candi: THREE.Object3D[]) {}

  async bangun(jeda: () => Promise<void>) {
    const rintang = new Halangan(), K = kebun(rintang, 6203), { R, rd } = K, isi = new THREE.Group(), pohon: { x: number; z: number; r: number }[] = [], jauh = (x: number, z: number, r: number) => pohon.every((p) => Math.hypot(p.x - x, p.z - z) > r + p.r * 0.5);
    // `depan` = sisi kamera utama: pohonnya lebih mundur supaya panggung terbuka
    for (let i = 0; i < 500 && pohon.length < 30; i++) { const a = rd() * 6.283, x = Math.cos(a), z = Math.sin(a), depan = (x + z) * 0.707 > 0.1, r = depan ? R(18.5, 23) : R(11.8, 18), h = R(7, 10), k = h * R(0.27, 0.33); if (!jauh(x * r, z * r, k * 0.7 + 0.5)) continue; pohon.push({ x: x * r, z: z * r, r: k }); if (i % 4 === 0) K.cemara(W(x * r), z * r, h, HIAS[i % 7], 60); else K.pohon(W(x * r), z * r, h, k, HIAS[(i + 1) % 7], 92); }
    await jeda(); for (let i = 0; i < 34; i++) { const a = (i / 34) * 6.283 + R(-0.08, 0.08), r = 26 + (i % 3) * 4; tajuk(K, W(Math.cos(a) * r), Math.sin(a) * r, R(10, 14), HIAS[i % 5]); }
    for (let i = 0; i < 24; i++) { const a = rd() * 6.283, r = R(11.4, 16); if (!jauh(Math.cos(a) * r, Math.sin(a) * r, 0.5)) continue; K.semak(W(Math.cos(a) * r), Math.sin(a) * r, R(0.45, 0.95), HIAS[i % 7], (["daun", "pink", "runcing", "putih", "daun"] as const)[i % 5]); }
    for (let i = 0, n = 0; i < 7000 && n < 2100; i++) { const x = R(-17, 17), z = R(-17, 17), r = Math.hypot(x, z); if (L.pasir(x, z) > 0.4 || (L.rimbun(x, z) > 0.1 && rd() < 0.8)) continue; n++; const jenis = rd() < 0.82 ? Math.floor(rd() * 4) : rd() < 0.6 ? 7 : 6, g = R(0.66, 0.9); K.helai(W(x), z, (jenis === 7 ? R(0.5, 0.8) : R(0.28, 0.5)) * (r < 7 ? 0.8 : 1), jenis, [g * 0.94, g, g * 0.92]); }
    const T = new Kartu(); for (let i = 0; i < 9000 && T.n < 1500; i++) { const a = rd() * 6.283, r = R(6.2, 11.6); ilalang(T, rd, Math.cos(a) * r, Math.sin(a) * r, L); }
    isi.add(T.jala(kartuMaterial(texIlalang(), 4, 1, true), true, true, this.lod)); await jeda();
    const mB = bahanBatu(), o = new THREE.Object3D(); for (const [seed, gepeng] of [[21, 0.72], [22, 0.6]] as const) { const b: { m: THREE.Matrix4; c: THREE.Color }[] = []; for (let i = 0; i < 22; i++) { const besar = i < 5, a = rd() * 6.283, r = besar ? R(6.8, 9.6) : R(4.6, 12), s = besar ? R(0.7, 1.15) : R(0.08, 0.3), x = Math.cos(a) * r, z = Math.sin(a) * r; o.position.set(W(x), tinggi(W(x), z) + s * 0.14, z); o.rotation.set(0, rd() * 6.3, R(-0.15, 0.15)); o.scale.set(s * 1.5, s * 1.35, s * 1.35); o.updateMatrix(); const c = R(1, 1.35); b.push({ m: o.matrix.clone(), c: new THREE.Color(c, c, c * 0.95) }); } isi.add(this.lod.sebar([bongkah(seed, gepeng, 3), bongkah(seed, gepeng, 1)], mB, b)); }
    K.selesai(isi, isi, this.lod);
    const tanah = await catHutan(rintang, pohon, jeda, L), lantai = new THREE.Mesh(bidang(L), new THREE.MeshStandardMaterial({ map: tanah.map, normalMap: tanah.normal, normalScale: new THREE.Vector2(0.75, 0.75), roughness: 0.95 })); lantai.receiveShadow = true; isi.add(lantai);
    isi.position.x = -L.HX; this.grup.add(isi, this.langit.mesh); const u = this.langit.u; u.uAtas.value.set("#2f7fd6"); u.uBawah.value.set("#b4e2dc"); u.uAwan.value.set("#fffaf0"); u.uTeduh.value.set("#b4cfe8"); u.uGunung.value.set("#4b8f6c");
    // semua petak ikut membayangi: dilihat sekali dari kamera yang mencakup seluruh gelanggang
    const atas = new THREE.OrthographicCamera(-50, 50, 50, -50, 0.1, 120); atas.position.set(L.HX, 60, 0); atas.lookAt(L.HX, 0, 0); atas.updateMatrixWorld(); this.lod.update(new V(L.HX, 0, 0), atas);
    this.g.scene.add(this.grup); await jeda(); this.g.camera.layers.enable(1); this.grup.visible = false;
  }

  nyala(on: boolean) {
    this.g.rembulan.padam(); this.malam = this.badai = 0; if (on === this.hidup) return; this.hidup = on; const { g } = this, { key, fill, hemi, gate, braziers } = g.arena, kabut = g.scene.fog as THREE.FogExp2; this.grup.visible = on; for (const o of this.candi) o.visible = !on;
    if (on) {
      this.lama = { pos: key.position.clone(), ke: key.target.position.clone(), warna: key.color.clone(), fill: fill.color.clone(), decay: key.decay, jarak: key.distance, sudut: key.angle, jauh: key.shadow.camera.far, kabut: kabut.color.clone(), tebal: kabut.density };
      key.position.copy(SURYA).multiplyScalar(44); key.target.position.set(0, 0, 0); key.color.set("#ffe9bf"); key.decay = 0; key.distance = 0; key.angle = 0.46; key.shadow.camera.far = 80; fill.color.set("#d8f8e4"); kabut.color.set("#a4d4bc"); kabut.density = 0.0135; for (const b of braziers) b.light.intensity = 0; gate.intensity = 0;
    } else if (this.lama) { const l = this.lama; key.position.copy(l.pos); key.target.position.copy(l.ke); key.color.copy(l.warna); fill.color.copy(l.fill); key.decay = l.decay; key.distance = l.jarak; key.angle = l.sudut; key.shadow.camera.far = l.jauh; kabut.color.copy(l.kabut); kabut.density = l.tebal; g.post.rona = undefined; hemi.color.set("#b4b8dc"); }
    key.target.updateMatrixWorld(); key.shadow.camera.updateProjectionMatrix(); for (const a of [g.lion, g.rhino, g.raka]) { a.mat.u.uTint.value.setScalar(on ? 1.1 : 1); }
  }
  /** menggantikan `arena.update` selama duel liar. */
  update(dt: number, look: THREE.Vector3) {
    const { g } = this, { key, hemi, fill, mood } = g.arena, k = g.arena.gloom, c = g.camera, T = g.time; angin.uT.value = T; angin.uKuat.value += (1 + k * 1.6 + this.badai * 4 - angin.uKuat.value) * Math.min(1, dt * (3 + this.badai * 3));
    key.intensity = 8.4 * (1 - k * 0.8); hemi.color.copy(C("#a8d8e4")).lerp(mood, k); hemi.groundColor.copy(C("#8c9a58")).lerp(mood, k * 0.6); hemi.intensity = 1.7 * (1 - k * 0.55); fill.intensity = 0.85 * (1 - k * 0.5);
    const u = this.langit.u, q = 1 - k * 0.8; u.uAtas.value.set("#2f7fd6").multiplyScalar(q); u.uBawah.value.set("#b4e2dc").multiplyScalar(q); u.uAwan.value.set("#fffaf0").multiplyScalar(q); (g.scene.fog as THREE.FogExp2).color.set("#a4d4bc").lerp(mood, k * 0.7).multiplyScalar(1 - k * 0.55);
    const n = this.malam; if (n > 0.001) { // malam segel: matahari padam, tinggal sisa cahaya biru; panggung diterangi kartu dan segelnya
      const m = 1 - n, c = 1 - m ** 1.5, redam = (q: THREE.Color, ke: string) => { const b = C(ke), p = (x: number, y: number) => (x ** 0.4545 * (1 - c) + y ** 0.4545 * c) ** 2.2; q.setRGB(p(q.r, b.r), p(q.g, b.g), p(q.b, b.b)); }; u.uTeduh.value.set("#b4cfe8"); u.uGunung.value.set("#4b8f6c"); key.intensity *= m * m; fill.intensity *= 1 - n * 0.9; hemi.intensity *= 1 - n * 0.8; hemi.color.lerp(C("#3f78a8"), n); hemi.groundColor.lerp(C("#16323a"), n); for (const w of [u.uAtas, u.uBawah, u.uAwan, u.uTeduh, u.uGunung]) redam(w.value, w === u.uAtas ? "#04101c" : w === u.uBawah ? "#0c2a34" : w === u.uGunung ? "#081a22" : "#123642"); redam((g.scene.fog as THREE.FogExp2).color, "#07171f"); this.gelap = true;
    } else if (this.gelap) { this.gelap = false; u.uTeduh.value.set("#b4cfe8"); u.uGunung.value.set("#4b8f6c"); }
    // rumput menyibak di sekitar yang berlaga; pohon di antara kamera dan panggung menyingkir
    const a = g.lion.pos, b = g.rhino.pos, r = g.raka.pos; angin.uPemain.value.set(W(a.x), a.y, a.z); angin.uPet.value.set(W(b.x), b.y, b.z); angin.uJejak.value.set(W(r.x), r.y, r.z);
    const dx = c.position.x - look.x, dz = c.position.z - look.z, az = Math.atan2(dx, dz), el = Math.atan2(c.position.y - look.y, Math.hypot(dx, dz)); lod.uFokus.value.set(L.HX, 0, 0); lod.uPandang.value.set(Math.sin(az), Math.cos(az), Math.sin(el), Math.cos(el)); angin.uPutar.value.set(Math.cos(az - ARAH), Math.sin(az - ARAH));
    angin.uLayar.value.copy(look).applyMatrix4(c.matrixWorldInverse); angin.uLayar.value.z *= -1;
    g.post.rona = { gelap: new THREE.Color().setRGB(0.001, 0.006, 0.011), terang: new THREE.Color().setRGB(0.022 * q, 0.013 * q, -0.012 * q), sinar: new THREE.Vector4(0, 0, 0, 0), bloom: 0.75, kontras: 0.42 }; g.post.vig = 0.5 + k * 0.25 + n * 0.4;
    this.T += dt; while (this.T > 0.09) { this.T -= 0.09; const p = new V((Math.random() - 0.5) * 20, 0.4 + Math.random() * 4, (Math.random() - 0.5) * 20); if (Math.random() < 0.22) g.fx.emit({ n: 1, pos: p.setY(5 + Math.random() * 3), dir: new V(0.6, -0.7, 0.2), cone: 0.35, speed: [0.5, 1.2], life: [4, 7], size: [0.13, 0.13], colors: ["#abce6a", "#5a9648", "#e0b050"], kind: "leaf", add: false }); else g.fx.emit({ n: 1, pos: p, dir: new V(0.5, 0.05, 0.1), cone: 0.8, speed: [0.04, 0.3], life: [3, 6], size: [0.035, 0.022], colors: ["#fffaf0", "#cfe070"], gain: 1.4, alpha: 0.6 }); }
  }
}

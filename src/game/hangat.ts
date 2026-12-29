/** PROGRAM TETAP HANGAT. Efek di game ini dibuat, dipakai sekejap, lalu dibuang. Bawaannya three.js ikut membuang program shadernya, sehingga efek yang sama
 *  dirakit ulang dari nol setiap kali muncul: layar tersendat 0,1 sampai 0,3 detik tepat di puncak adegan. Di sini satu bahan dari tiap program disimpan, jadi programnya tidak pernah dirakit dua kali. */
import * as THREE from "three";

type Program = { usedTimes: number };
const simpan = new Set<THREE.Material>(), MAKS = 500, proto = THREE.Material.prototype as THREE.Material & { buangAsli?: () => void };

export function pasangHangat(renderer: THREE.WebGLRenderer) {
  const asli = (proto.buangAsli ??= proto.dispose);
  // bahan yang jadi pemakai terakhir sebuah program disimpan saja; sisanya dibuang seperti biasa
  proto.dispose = function (this: THREE.Material) {
    if (simpan.has(this)) return; const p = (renderer.properties.get(this) as { programs?: Map<string, Program> }).programs;
    if (p && simpan.size < MAKS && [...p.values()].some((q) => q.usedTimes <= 1)) { simpan.add(this); return; } asli.call(this);
  };
}
/** dipanggil saat gamenya ditutup: yang disimpan benar-benar dibuang. */
export function lepasHangat() { const asli = proto.buangAsli; if (asli) { proto.dispose = asli; for (const m of simpan) asli.call(m); } simpan.clear(); }

/** menggambar benda-benda yang belum tampil sekali saja ke sasaran yang sama dengan saat dimainkan, di balik layar muat. Merakit saja tidak cukup: pengandar grafisnya
 *  baru benar-benar menyelesaikan program saat pertama kali dipakai menggambar. `buat` menaruh bendanya di adegan dan mengembalikan pembersihnya. */
export function gambarDulu(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, sasaran: THREE.WebGLRenderTarget, buat: () => () => void) {
  const ada = new Set(scene.children), bersih = buat(), baru = scene.children.filter((o) => !ada.has(o)); for (const o of baru) o.traverse((q) => { q.visible = true; q.frustumCulled = false; });
  const lama = renderer.getRenderTarget(); renderer.setRenderTarget(sasaran);
  // semua program mulai dirakit bersamaan; tanpa ini satu per satu saling menunggu
  for (const o of baru) renderer.compile(o, camera, scene);
  renderer.render(scene, camera); renderer.setRenderTarget(lama); bersih();
}

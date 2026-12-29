/** PERINGAN: alat untuk bentuk besar yang diam. Yang rata cukup dua segitiga, yang di luar layar tidak ikut digambar, dan benda kecil sebahan jadi satu. */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** susunan segitiga untuk kisi `nx` x `nz` titik: blok 4 x 4 kotak yang rata digambar dengan segitiga besar. Tepinya tetap memakai semua titik di sebelah blok yang rapat,
 *  jadi tidak ada celah. `beda` = selisih tinggi terbesar yang dianggap rata; atribut lain harus berubah lurus di dalam blok. */
export function kisiHemat(g: THREE.BufferGeometry, nx: number, nz: number, beda: number) {
  const B = 4, bx = Math.floor((nx - 1) / B), bz = Math.floor((nz - 1) / B), rata = new Uint8Array(bx * bz), id: number[] = [], A = Object.entries(g.attributes).filter(([n]) => n !== "normal").map(([n, a]) => ({ a: a.array, s: a.itemSize, e: n === "position" ? beda : 2e-4 }));
  for (let j = 0; j < bz; j++) for (let i = 0; i < bx; i++) {
    const k0 = j * B * nx + i * B, k1 = k0 + B, k2 = k0 + B * nx, k3 = k2 + B; let ya = 1;
    for (let v = 0; v <= B && ya; v++) for (let u = 0; u <= B && ya; u++) { const k = k0 + v * nx + u, s = u / B, t = v / B; for (const { a, s: S, e } of A) for (let c = 0; c < S; c++) if (Math.abs(a[k * S + c] - ((a[k0 * S + c] * (1 - s) + a[k1 * S + c] * s) * (1 - t) + (a[k2 * S + c] * (1 - s) + a[k3 * S + c] * s) * t)) > e) { ya = 0; break; } }
    rata[j * bx + i] = ya;
  }
  const rapat = (i: number, j: number) => (i < 0 || j < 0 ? false : i >= bx || j >= bz ? true : !rata[j * bx + i]);
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { if (!rapat(Math.floor(i / B), Math.floor(j / B))) continue; const k = j * nx + i; id.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); }
  for (let j = 0; j < bz; j++) for (let i = 0; i < bx; i++) {
    if (!rata[j * bx + i]) continue; const k0 = j * B * nx + i * B, sisi: [boolean, number, number][] = [[rapat(i - 1, j), k0, nx], [rapat(i, j + 1), k0 + B * nx, 1], [rapat(i + 1, j), k0 + B * nx + B, -nx], [rapat(i, j - 1), k0 + B, -1]];
    if (!sisi.some((s) => s[0])) { id.push(k0, k0 + B * nx, k0 + B, k0 + B, k0 + B * nx, k0 + B * nx + B); continue; }
    const c = k0 + 2 * nx + 2; for (const [r, a, d] of sisi) for (let q = 0; q < B; q += r ? 1 : B) id.push(c, a + q * d, a + (q + (r ? 1 : B)) * d);
  }
  g.setIndex(id); return g;
}

/** potong satu bentuk menjadi petak-petak selebar `luas`, jadi hanya petak yang tampak yang digambar. Normalnya harus sudah dihitung supaya sambungannya tidak terlihat. */
export function petakkan(m: THREE.Mesh, luas: number) {
  const g = m.geometry, ix = g.index, P = g.attributes.position, n = (ix ?? P).count, laci = new Map<string, number[]>(), grup = new THREE.Group(), at = (i: number) => (ix ? ix.getX(i) : i);
  for (let i = 0; i < n; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2), k = `${Math.floor((P.getX(a) + P.getX(b) + P.getX(c)) / 3 / luas)},${Math.floor((P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3 / luas)}`; let q = laci.get(k); if (!q) laci.set(k, (q = [])); q.push(a, b, c); }
  for (const id of laci.values()) {
    const baru = new Map<number, number>(), idx = id.map((k) => { let q = baru.get(k); if (q === undefined) baru.set(k, (q = baru.size)); return q; }), h = new THREE.BufferGeometry();
    for (const [nama, a] of Object.entries(g.attributes)) { const s = a.itemSize, o = new Float32Array(baru.size * s); for (const [dari, ke] of baru) for (let c = 0; c < s; c++) o[ke * s + c] = a.array[dari * s + c]; h.setAttribute(nama, new THREE.BufferAttribute(o, s)); }
    h.setIndex(idx); const q = new THREE.Mesh(h, m.material); q.castShadow = m.castShadow; q.receiveShadow = m.receiveShadow; q.customDepthMaterial = m.customDepthMaterial; q.layers.mask = m.layers.mask; grup.add(q);
  }
  g.dispose(); return grup;
}

/** jadikan satu semua jala sebahan yang langsung berada di `grup` (tiang, tali, pagar). */
export function satukan(grup: THREE.Object3D, bahan: THREE.Material[]) {
  for (const m of bahan) for (const bayang of [true, false]) {
    const M = grup.children.filter((o): o is THREE.Mesh => (o as THREE.Mesh).isMesh && (o as THREE.Mesh).material === m && o.castShadow === bayang); if (M.length < 2) continue;
    const j = new THREE.Mesh(mergeGeometries(M.map((o) => { o.updateMatrix(); return o.geometry.applyMatrix4(o.matrix); })), m); j.castShadow = bayang; j.receiveShadow = M[0].receiveShadow; grup.remove(...M); grup.add(j);
  }
}

/** potongan yang letaknya tidak mungkin terlihat di cermin air dikeluarkan dari pantulan (lapis 1, sama seperti rumput). */
export function tanpaPantul(grup: THREE.Group, luar: (b: THREE.Box3) => boolean) { for (const o of grup.children as THREE.Mesh[]) { o.geometry.computeBoundingBox(); if (luar(o.geometry.boundingBox!)) o.layers.set(1); } return grup; }

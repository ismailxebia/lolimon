/** KAWANAN IKAN: gerak ikan di telaga, tanpa gambar. Ikan berenang mengibas sebentar lalu meluncur, berbelok bersama kawanannya, menjauhi tepi, dan melesat kabur kalau ada kaki di dekatnya. */
export interface Ikan {
  x: number; z: number; /** arah renang (radian, 0 = ke timur, positif ke selatan) */ h: number; v: number;
  /** fase kibasan ekor, lebar kibasan 0..1, dan lengkung badan saat berbelok. */ fase: number; kibas: number; lengkung: number;
  panjang: number; /** 0 = di permukaan, 1 = dekat dasar */ dalam: number; emas: number;
  k: number; jam: number; dorong: boolean; takut: number; naik: number;
}
interface Kawan { x: number; z: number; jam: number }
const putar = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export class KawananIkan {
  ikan: Ikan[] = []; private kawan: Kawan[]; private tepi: (x: number, z: number) => number; private acak: () => number;
  /** ikan yang baru memecah permukaan pada langkah ini. */ riak: { x: number; z: number; kuat: number }[] = [];
  /** `tepi` = jarak ke darat (negatif di air). `awal` = pusat tiap kawanan. */
  constructor(tepi: (x: number, z: number) => number, awal: [number, number, number][], acak: () => number = Math.random) {
    this.tepi = tepi; this.acak = acak; this.kawan = awal.map(([x, z]) => ({ x, z, jam: 0 }));
    awal.forEach(([x, z, n], k) => { for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.5 * Math.sqrt(i); this.ikan.push({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, h: acak() * 6.28, v: 0.3, fase: acak() * 6, kibas: 0.4, lengkung: 0, panjang: 0.66 + acak() * 0.4, dalam: 0.3 + acak() * 0.5, emas: 0, k, jam: acak(), dorong: false, takut: 0, naik: 0 }); } });
    this.ikan.forEach((q, i) => { if (i % 5 === 2) { q.emas = 1; q.panjang += 0.1; q.dalam *= 0.7; } });
  }
  /** `dekat` = pusat pandangan: kawanan memilih tujuan di sekitarnya, jadi selalu ada yang lewat di layar. `kaki` = pemain yang membuat ikan takut. */
  update(dt: number, dekat: { x: number; z: number }, kaki?: { x: number; z: number; lari: number }) {
    dt = Math.min(dt, 0.05); const R = this.acak, T = this.tepi; this.riak.length = 0;
    this.kawan.forEach((c, i) => { if ((c.jam -= dt) > 0) return; c.jam = 4 + R() * 6; for (let n = 0; n < 24; n++) { const luas = i % 2 ? 9 : 5, bebas = n > 14, x = bebas ? c.x + (R() - 0.5) * 9 : dekat.x + (R() - 0.5) * luas * 2, z = bebas ? c.z + (R() - 0.5) * 7 : dekat.z + (R() - 0.3) * luas * 1.5; if (T(x, z) < -1.1) { c.x = x; c.z = z; break; } } });
    for (const q of this.ikan) {
      const c = this.kawan[q.k]; let tx = c.x - q.x, tz = c.z - q.z; const L = Math.hypot(tx, tz) || 1, tarik = Math.min(1, L / 1.6); tx = (tx / L) * tarik; tz = (tz / L) * tarik;
      // searah dengan teman terdekat, tapi tidak bertumpuk
      for (const t of this.ikan) { if (t === q || t.k !== q.k) continue; const dx = q.x - t.x, dz = q.z - t.z, d = Math.hypot(dx, dz); if (d > 2 || d < 1e-4) continue; const s = d < 0.8 ? (0.8 - d) * 2.4 : 0; tx += (dx / d) * s + Math.cos(t.h) * 0.12; tz += (dz / d) * s + Math.sin(t.h) * 0.12; }
      tx += Math.cos(q.fase * 0.13 + q.panjang * 40) * 0.3; tz += Math.sin(q.fase * 0.11 + q.panjang * 70) * 0.3;
      // tepi dirasakan dari jauh, jadi ikannya melengkung menyusuri garis air, bukan memantul
      const e = 0.3, ax = q.x + Math.cos(q.h) * 0.7, az = q.z + Math.sin(q.h) * 0.7, t0 = Math.max(T(q.x, q.z), T(ax, az)), dorong = Math.max(0, Math.min(1, (t0 + 1.15) / 0.75)); let nx = T(q.x + e, q.z) - T(q.x - e, q.z), nz = T(q.x, q.z + e) - T(q.x, q.z - e); const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl; tx -= nx * dorong * 3.2; tz -= nz * dorong * 3.2;
      q.takut = Math.max(0, q.takut - dt);
      if (kaki) { const dx = q.x - kaki.x, dz = q.z - kaki.z, d = Math.hypot(dx, dz), batas = 1.0 + kaki.lari * 0.9; if (d < batas && q.takut <= 0.2) { if (q.takut === 0) { this.riak.push({ x: q.x, z: q.z, kuat: 0.55 }); q.v = 2.6 + R(); } q.takut = 0.9 + R() * 0.7; } if (q.takut > 0.2 && d < 3.2) { tx = (dx / (d || 1)) * 2.4 - nx * dorong * 4; tz = (dz / (d || 1)) * 2.4 - nz * dorong * 4; } }
      const beda = putar(Math.atan2(tz, tx) - q.h), belok = Math.max(-1, Math.min(1, beda * 1.4)) * (q.takut > 0.2 ? 7 : 1.1 + q.v * 1.1 + dorong * 2.4); q.h = putar(q.h + belok * dt);
      q.lengkung += (Math.max(-1, Math.min(1, belok * 0.34)) - q.lengkung) * Math.min(1, dt * 6);
      // mengibas lalu meluncur
      if ((q.jam -= dt) <= 0) { q.dorong = !q.dorong; q.jam = q.dorong ? 0.35 + R() * 0.55 : 0.7 + R() * 1.7; }
      const kayuh = q.takut > 0.2 ? 1 : q.dorong ? 0.62 : 0; q.v += kayuh * (q.takut > 0.2 ? 5.5 : 1.7) * dt; q.v *= Math.exp(-dt * (0.75 + q.v * 0.42)); q.v = Math.max(0.09, q.v);
      q.kibas += ((q.takut > 0.2 ? 1 : 0.14 + kayuh * 0.86) - q.kibas) * Math.min(1, dt * 5); q.fase += dt * (2.2 + q.v * 9 + kayuh * 5);
      const px = q.x + Math.cos(q.h) * q.v * dt, pz = q.z + Math.sin(q.h) * q.v * dt; if (T(px, pz) < -0.34) { q.x = px; q.z = pz; } else { q.x -= nx * dt * 0.5; q.z -= nz * dt * 0.5; q.v *= 0.92; }
      // sesekali naik mencium permukaan
      if (q.naik > 0) { const lama = q.naik; q.naik -= dt; if (lama > 0.7 && q.naik <= 0.7) this.riak.push({ x: q.x + Math.cos(q.h) * q.panjang * 0.5, z: q.z + Math.sin(q.h) * q.panjang * 0.5, kuat: 0.85 }); } else if (q.takut === 0 && R() < dt * 0.028) q.naik = 2;
      const mau = q.naik > 0 ? 0 : q.takut > 0 ? 0.95 : 0.34 + 0.3 * Math.sin(q.fase * 0.05 + q.panjang * 50) + q.panjang * 0.16; q.dalam += (Math.max(0, Math.min(1, mau)) - q.dalam) * Math.min(1, dt * 1.6);
    }
  }
}

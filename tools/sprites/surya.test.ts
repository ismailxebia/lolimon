import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PNG } from "pngjs";
import { MOODS, PICK, TRAINERS } from "../../src/game/data";
import { Vector3 } from "three";
import { ALAS, cetak, L, T } from "../../src/game/tokoh/cetak";
import { rangka, siapkan, siapkanSikap } from "../../src/game/tokoh/gerak";
import { KARAKTER, STUDIO } from "../../src/game/tokoh/karakter";
import { impor } from "./impor";
import { SIZE } from "./portraits";

test("Surya di Studio dan duel memakai wajah dasar yang sama dengan Damar", () => {
  assert.ok(PICK.includes("surya"));
  assert.equal(TRAINERS.surya.name, STUDIO.surya.nama);
  assert.equal(KARAKTER.surya, STUDIO.surya);
  const surya = cetak(STUDIO.surya), damar = cetak(STUDIO.damar);
  try {
    for (let r = 14; r <= 23; r++) assert.deepEqual(surya.irisKepala(r), damar.irisKepala(r));
  } finally {
    for (const model of [surya, damar]) {
      model.geo.dispose();
      model.atlas.dispose();
    }
  }
});

test("jarik Surya menyempit di bawah lutut", () => {
  const model = cetak(STUDIO.surya);
  const { aInfo, aKulit, position } = model.geo.attributes;
  const ukuran = (r: number) => {
    const x: number[] = [], z: number[] = [];
    for (let i=0; i<position.count; i++) {
      if (aInfo.getX(i) !== L.badan || aKulit.getW(i) !== r) continue;
      x.push(position.getX(i));
      z.push(position.getZ(i));
    }
    assert.ok(x.length);
    return { lebar: Math.max(...x)-Math.min(...x), tebal: Math.max(...z)-Math.min(...z) };
  };
  const panggul = ukuran(53);
  for (let r=64; r<=72; r++) {
    const betis = ukuran(r);
    assert.ok(betis.lebar < panggul.lebar-1 && betis.tebal < panggul.tebal-1, String(r));
  }
  model.geo.dispose();
  model.atlas.dispose();
});

test("pergelangan dan telapak Surya mengayun di luar sarung pedang", () => {
  const k = STUDIO.surya, model = cetak(k), s = siapkan(model.sendi), pose = siapkanSikap(k);
  // Ambil sampel sepanjang sarung, tali, pelindung tangan dan gagang.
  const pedang = k.tempel!.filter(t=>t.tulang==="panggul").flatMap(({ruas}) =>
    ruas.flatMap(([x,r,z,j],i) => {
      const [u,v,w,h] = ruas[i+1] ?? ruas[i];
      const n = Math.max(1,Math.ceil(Math.hypot(x-u,r-v,z-w)));
      return Array.from({length:n},(_,q) => ({
        titik: new Vector3(x,ALAS-r,z).lerp(new Vector3(u,ALAS-v,w),q/n),
        radius: j+(h-j)*q/n,
      }));
    }));
  assert.ok(pedang.length);
  for (const klip of ["walk","jelajah","lari","command"]) for (let i=0; i<=60; i++) {
    const b = rangka(pose(klip,i/60).p,s), inv = b[T.panggul].clone().invert();
    for (const sisi of ["R","L"] as const) {
      const gelang = s[`gelang${sisi}`];
      for (const y of [-5,-3,0,3,6]) {
        const tulang = y<0 ? T[`tangan${sisi}`] : T[`bawah${sisi}`];
        const pusat = gelang.clone().add(new Vector3(0,y,0)).applyMatrix4(b[tulang]).applyMatrix4(inv);
        const ruang = y === 0 ? 2.6 : 3;
        for (const {titik,radius} of pedang) {
          assert.ok(pusat.distanceToSquared(titik) > (ruang+radius)**2, `${klip} ${sisi} ${i} ${y}`);
        }
      }
    }
  }
  model.geo.dispose();
  model.atlas.dispose();
});

test("impor tujuh ekspresi Surya mempertahankan permata hijau dan latar transparan", async () => {
  const { w, h } = SIZE;
  const atlas = PNG.sync.read(readFileSync(new URL("../../public/sprites/surya.potret.png", import.meta.url)));
  assert.deepEqual([atlas.width, atlas.height], [w * MOODS.length, h]);
  const potret = await impor("surya");
  assert.equal(new Set(potret.map(p => Buffer.from(p).toString("base64"))).size, MOODS.length);
  for (const [i, p] of potret.entries()) {
    assert.equal(p[3], 0);
    let hijau = 0;
    for (let y = 0; y < h; y++) {
      const awal = (y * atlas.width + i * w) * 4;
      assert.ok(atlas.data.subarray(awal, awal + w * 4).equals(p.subarray(y * w * 4, (y + 1) * w * 4)));
      if (y >= 40 && y < 56) for (let x = 42; x < 62; x++) {
        const j = (y * w + x) * 4;
        if (p[j + 3] && p[j + 1] > Math.max(p[j], p[j + 2]) + 25) hijau++;
      }
    }
    assert.ok(hijau >= 6, MOODS[i]);
  }
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { Matrix4, Vector3 } from "three";
import { ALAS, cetak, T } from "../../src/game/tokoh/cetak";
import { pijarTongkat } from "../../src/game/tokoh/alihWana";
import { HIDUP, hidup, rangka, siapkan, siapkanSikap, tekukJari } from "../../src/game/tokoh/gerak";
import { STUDIO } from "../../src/game/tokoh/karakter";
import { HENTAK } from "../../src/game/tokoh/karakter/gerakWana";
import { rimba } from "../../src/game/tokoh/karakter/rimba";
import { periksa, type Karakter } from "../../src/game/tokoh/templat";

const { wana, damar } = STUDIO;

test("jari Penjaga Rimba menekuk tanpa celah saat membuka cakar", () => {
  const { jari, sendi } = cetak(rimba), s = siapkan(sendi), pose = siapkanSikap(rimba);
  assert.equal(jari.filter(j => j.induk===T.tanganR).length,4);
  const b = Array.from({length:Object.keys(T).length+jari.length}, () => new Matrix4());
  const pertama = rimba.tempel!.find(t => t.tekuk)!;
  const ujung = pertama.ruas.at(-1)!;
  const tulangUjung = Object.keys(T).length + pertama.tekuk!.sudut.length - 1;
  const hitung = (t:number) => {
    const { p } = pose("alih",t);
    rangka(p,s).forEach((m,i) => b[i].copy(m));
    tekukJari(b,jari,p.cengkeram);
    for (const [i,j] of jari.entries()) {
      const pusat = j.pusat.clone().applyMatrix4(b[j.induk]);
      const anak = b[b.length-jari.length+i];
      assert.ok(j.pusat.clone().applyMatrix4(anak).distanceTo(pusat)<1e-6);
      assert.ok(Math.abs(anak.determinant()-(1+p.tumbuh)**3)<1e-6);
    }
    return new Vector3(ujung[0],ALAS-ujung[1],ujung[2])
      .applyMatrix4(b[tulangUjung])
      .applyMatrix4(b[T.tanganR].clone().invert());
  };
  for (let i=0; i<=100; i++) hitung(i/100);
  assert.ok(hitung(.74).distanceTo(hitung(.801))>4);
});

test("kilau muncul sesekali dan memuncak saat tongkat diangkat lalu telapak terbuka", () => {
  for (const fase of [0,1]) {
    assert.equal(pijarTongkat(0,fase),0);
    assert.ok(pijarTongkat(1.41,fase)>.8);
    assert.equal(pijarTongkat(3,fase),0);
    assert.ok(pijarTongkat(6.31,fase)>.8);
  }
  assert.ok(pijarTongkat(0,.215)>.95);
  assert.equal(pijarTongkat(0,.5),0);
  assert.ok(pijarTongkat(0,.77)>.95);
});
const gerak = ["idle", "idleKhas", "walk", "jelajah", "lari", "talk", "wibawa"];

function siapkanModel(k: Karakter) {
  const m = cetak(k);
  const s = siapkan(m.sendi), pose = siapkanSikap(k);
  m.geo.dispose();
  m.atlas.dispose();
  const ukur = (klip: string, t: number) => {
    const p = hidup(pose(klip,t).p, t*10, HIDUP[klip] ?? 0);
    return rangka(p,s);
  };
  const r = Math.min(...k.gambar.kepala.map(([baris]) => baris));
  const tinggi = new Vector3(0, ALAS-r, 0).applyMatrix4(ukur("idle",0)[T.kepala]).y;
  return { s, ukur, tinggi, iris: m.irisKepala };
}

test("hanya Resi memakai wajah Damar, bahu dan tinggi Penjaga Rimba lebih besar", () => {
  for (const k of [wana,rimba]) assert.deepEqual(periksa(k), []);
  const resi = siapkanModel(wana), asal = siapkanModel(damar), pohon = siapkanModel(rimba);
  for (let r=14; r<=23; r++) assert.deepEqual(resi.iris(r),asal.iris(r));
  assert.notDeepEqual(pohon.iris(16),asal.iris(16));
  assert.ok(pohon.s.bahuL.x > asal.s.bahuL.x);
  assert.ok(pohon.tinggi > asal.tinggi+7);
});

test("satu selempang melewati bahu, telapak Resi santai di tutup tas tanpa mengangkatnya", () => {
  const { s, ukur } = siapkanModel(wana);
  const selempang = wana.tempel!.filter(t => t.lekat?.jarak !== undefined);
  assert.equal(selempang.length,2); // depan dan belakang bertemu di bahu
  assert.deepEqual(selempang[0].ruas[0],selempang[1].ruas[0]);
  const pose = siapkanSikap(wana);
  for (const klip of gerak) for (let i=0; i<=100; i++) {
    const b = ukur(klip,i/100);
    const tangan = s.gelangR.clone().add(new Vector3(0,-3.9,0)).applyMatrix4(b[T.tanganR]);
    const pangkal = s.tas.clone().applyMatrix4(b[T.panggul]);
    const { p,r } = pose(klip,i/100);
    assert.equal(p.sandang,0);
    assert.equal(r.tr,0);
    assert.ok(tangan.distanceTo(pangkal) < .01, `${klip} ${i}`);
  }
});

test("tongkat mengikuti tangan kiri sepanjang perubahan dan menapak saat hentakan", () => {
  for (const k of [wana,rimba]) {
    const { s, ukur } = siapkanModel(k);
    for (const klip of [...gerak, "command", "brace", "lose", "alih"]) for (let i=0; i<=100; i++) {
      const b = ukur(klip,i/100);
      const tangan = s.gelangL.clone().add(new Vector3(0,-3.9,0)).applyMatrix4(b[T.tanganL]);
      const tongkat = s.tongkat.clone().applyMatrix4(b[T.alat]);
      assert.ok(tangan.distanceTo(tongkat) < 1e-6, `${k.nama} ${klip} ${i}`);
    }
    const dasar = (t: number) => new Vector3(-1.7,0,0).applyMatrix4(ukur("alih",t)[T.alat]);
    assert.ok(dasar(.28).y > 10);
    const pijak = dasar(HENTAK);
    assert.ok(Math.abs(pijak.y) < .1);
    for (let i=0; i<=100; i++) {
      const t = HENTAK + (1-HENTAK)*i/100;
      assert.ok(dasar(t).distanceTo(pijak) < .2, `${k.nama} ${t}`);
    }
  }
});

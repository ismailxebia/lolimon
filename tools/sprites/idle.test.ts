import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import { cetak, T } from "../../src/game/tokoh/cetak";
import { hidup, KLIP, rangka, siapkan, siapkanSikap } from "../../src/game/tokoh/gerak";
import { KARAKTER, STUDIO } from "../../src/game/tokoh/karakter";
import { periksa } from "../../src/game/tokoh/templat";

const lama = KLIP.idleKhas.count / KLIP.idleKhas.fps;
const napas = KLIP.idle.count / KLIP.idle.fps;

test("semua tokoh Studio punya Idle, masing-masing tokoh utama punya gerak sendiri", () => {
  const aksi = Object.values(KARAKTER).map(k=>k.idleKhas);
  assert.equal(new Set(aksi.map(a=>JSON.stringify(a))).size, aksi.length);
  assert.equal(STUDIO.polos.idleKhas, STUDIO.damar.idleKhas);
  assert.equal(STUDIO.larasV1.idleKhas, STUDIO.laras.idleKhas);
  for (const k of Object.values(STUDIO)) {
    const urutan = k.idleKhas!;
    assert.ok(urutan?.length && urutan[0].t > 2 && urutan.at(-1)!.t < lama, k.nama);
    assert.ok(urutan.every(({t},i)=>!i || t > urutan[i-1].t));
    const pose = siapkanSikap(k);
    for (const t of [0, .1, .2, .9, 1]) {
      assert.deepEqual(pose("idleKhas",t), pose("idle",(t * (lama / napas)) % 1));
    }
  }
});

for (const id of ["damar", "jingga", "gani", "laras", "wira", "surya"]) {
  const k = STUDIO[id];
  test(`Idle ${k.nama} tetap menapak, tangan bersambung, dan benda mengikuti pose`, () => {
    assert.deepEqual(periksa(k), []);
    const model = cetak(k), s = siapkan(model.sendi), pose = siapkanSikap(k);
    let lalu: Vector3[] | undefined, lajuJari: Vector3 | undefined, puncak = 0;
    // Goyangan badan punya periode berbeda dari klip. Uji juga saat
    // gerakan diulang dengan berat badan di kaki yang berlawanan.
    for (let i=0; i<=3*lama*60; i++) {
      const umur = i/60, t = umur % lama, sikap = pose("idleKhas", t/lama, umur);
      const p = hidup(sikap.p,umur,1), b = rangka(p,s);
      assert.deepEqual([p.fr,p.fl,p.lompat], [[0,0,0],[0,0,0],0]);
      assert.deepEqual([sikap.r.tr,sikap.r.tl], [0,0]);
      const titik = (nama: string, tulang: number, turun=0) =>
        s[nama].clone().add(new Vector3(0,-turun,0)).applyMatrix4(b[tulang]);
      const kanan = titik("gelangR",T.tanganR,3.6), kiri = titik("gelangL",T.tanganL,3.6);
      const ujung = titik("gelangR",T.tanganR,6.3);
      const siku = titik("sikuR",T.bawahR);
      const kini = [kanan,kiri,ujung,siku,titik("sikuL",T.bawahL),titik("gelangL",T.tanganL,6.3)];
      if (s.alat) kini.push(new Vector3(-6.1,29.1,6.55).applyMatrix4(b[T.alat]));
      if (lalu) for (const [j,v] of kini.entries()) {
        // Hanya telapak dan ujung jari Damar yang menyapu cepat ke dahi.
        const batas = id==="damar" && (j===0 || j===2) ? 1.75 : 1.4;
        assert.ok(v.distanceTo(lalu[j])<batas,`${id} t=${umur} sendi ${j}`);
      }
      if (id==="damar" && lalu) {
        const laju = ujung.clone().sub(lalu[2]);
        if (lajuJari) assert.ok(laju.distanceTo(lajuJari)<.3, `Jari Damar tersentak di ${umur}`);
        lajuJari = laju;
        if (t>5.65) assert.deepEqual(sikap,pose("idle",t/napas % 1,umur));
      }
      lalu = kini;
      if (id==="damar" && t>=3.65 && t<=4.48) {
        const dahi = kanan.clone().applyMatrix4(b[T.kepala].clone().invert());
        assert.ok(dahi.y>68 && dahi.y<73 && dahi.z>12 && p.bentang>.9);
      } else if (id==="jingga" && p.sandang>.5) {
        const tas = new Vector3(-9,35+p.sandang,9).applyMatrix4(b[T.panggul]);
        const tali = new Vector3(2.7,49+p.sandang,7.6).applyMatrix4(b[T.dada]);
        assert.ok(kanan.distanceTo(tas)<3.5 && kiri.distanceTo(tali)<3.5);
      } else if (id==="gani") {
        const alat = s.alat.clone().applyMatrix4(b[T.alat]);
        const sabuk = s.alat.clone().applyMatrix4(b[T.panggul]);
        if (p.ambil===0) assert.deepEqual(alat,sabuk);
        else if (p.ambil<1) assert.ok(kanan.distanceTo(sabuk)<2.5);
        else {
          assert.ok(kanan.distanceTo(alat)<1e-6);
          // Rahang ikut berputar di ruang telapak, termasuk saat badan berbalik.
          const lokal = b[T.tanganR].clone().invert().multiply(b[T.alat]);
          assert.ok(new Vector3(0,-1,0).transformDirection(lokal).distanceTo(new Vector3(0,0,-1))<1e-6);
          assert.ok(new Vector3(1,0,0).transformDirection(lokal).distanceTo(new Vector3(1,0,0))<1e-6);
        }
        if (p.ambil>0) {
          const gelang = titik("gelangR",T.tanganR);
          assert.ok(gelang.distanceTo(titik("gelangR",T.bawahR))<1e-6);
          assert.ok(siku.distanceTo(titik("sikuR",T.atasR))<1e-6);
          const bawah = gelang.clone().sub(siku);
          assert.ok(bawah.angleTo(kanan.clone().sub(gelang)) < Math.PI/5);
          const rahang = kini.at(-1)!.clone().applyMatrix4(b[T.panggul].clone().invert()).sub(s.alat);
          if (rahang.y < -5.5) assert.ok(Math.hypot(rahang.x,rahang.z)<2);
        }
        if (p.pilin<130) continue;
        assert.ok(p.ambil===1 && kini.at(-1)!.y>54 && kanan.y>siku.y+3);
      } else if (id==="laras" && t>5.15 && t<6.04) {
        const dagu = ujung.clone().applyMatrix4(b[T.kepala].clone().invert());
        assert.ok(Math.abs(dagu.x)<2.5 && Math.abs(dagu.y-59)<2 && Math.abs(dagu.z-9)<2.5);
        assert.ok(kiri.distanceTo(siku)<6);
      } else if (id==="surya" && t>=4.3 && t<=4.95) {
        // Saat memberi salam, telapak mengikuti dada sepanjang bungkukan.
        const dada = b[T.dada].clone().invert(), telapak = kanan.clone().applyMatrix4(dada);
        assert.ok(Math.abs(telapak.x)<1 && Math.abs(telapak.y-48)<1);
        assert.ok(telapak.z>7.4 && telapak.z<9.4);
        assert.ok(Math.abs(ujung.clone().applyMatrix4(dada).z-telapak.z)<.7);
        // Dari depan, lengan bawah terlihat di antara siku dan gelang.
        const gelang = titik("gelangR",T.tanganR);
        assert.ok(gelang.distanceTo(titik("gelangR",T.bawahR))<1e-6);
        assert.ok(siku.distanceTo(titik("sikuR",T.atasR))<1e-6);
        assert.ok(gelang.x-siku.x>5 && gelang.y>siku.y);
        assert.ok(siku.y<kanan.y && p.angguk>6 && p.salam>.96);
        const jari = titik("gelangR",T.tanganR,8.54).sub(gelang);
        assert.ok(jari.x>7.5 && jari.y>1 && jari.y<3);
        assert.equal(sikap.r.mata,"tutup");
      } else if (id==="wira" && p.bentang>.94) {
        assert.ok(ujung.y > titik("gelangR",T.tanganR).y + 4);
        assert.ok(Math.hypot(ujung.x,ujung.z)<33);
      } else continue;
      puncak++;
    }
    assert.ok(puncak>70, id);
    model.geo.dispose();
    model.atlas.dispose();
  });
}

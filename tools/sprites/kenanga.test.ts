import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import { KARAKTER, STUDIO } from "../../src/game/tokoh/karakter";
import { damar } from "../../src/game/tokoh/karakter/damar";
import { laras } from "../../src/game/tokoh/karakter/laras";
import { cetak, L, T } from "../../src/game/tokoh/cetak";
import { periksa } from "../../src/game/tokoh/templat";
import { KLIP, rangka, siapkan, siapkanSikap } from "../../src/game/tokoh/gerak";
import { Jarik } from "../../src/game/tokoh/jarik";
import { Sampur } from "../../src/game/tokoh/sampur";

const { kenanga } = KARAKTER;
const model = cetak(kenanga), sendi = siapkan(model.sendi);
const gerak = ["idle","walk","jelajah","lari","talk","command","brace","win","lose"];
const poseKenanga = siapkanSikap(kenanga);

test("model Kenanga di duel dan Studio memakai dasar kepala dan mata tokoh cewe", () => {
  assert.equal(kenanga, STUDIO.kenanga);
  assert.deepEqual(periksa(kenanga), []);
  assert.deepEqual(periksa(kenanga.selubung!), []);
  assert.equal(kenanga.muka, damar);
  assert.deepEqual(kenanga.wajah.rautMata, laras.wajah.rautMata);
  assert.deepEqual(kenanga.hidung, damar.hidung);
  assert.deepEqual(kenanga.wajah.mulut, damar.wajah.mulut);
  for (const h of ["s","S","r","g","R"] as const) assert.equal(kenanga.warna[h], damar.warna[h]);
});

test("Kenanga memakai langkah, tempo dan perintah bawaan di Studio dan duel", () => {
  for (const tokoh of [kenanga, STUDIO.kenanga]) {
    for (const nama of ["walk","jelajah","lari","talk","command"]) {
      assert.equal(KLIP[tokoh.gerak?.[nama] ?? nama], KLIP[nama]);
    }
  }
  for (const nama of ["walk","jelajah","lari"]) {
    const k = KLIP[nama];
    const awal = Object.values(k.f(0,0).p).flat(), akhir = Object.values(k.f(1,0).p).flat();
    assert.ok(awal.every((v,i)=>Math.abs(v-akhir[i])<1e-6));
    const maju = k.f(.08,0).p.fr[2] - k.f(.18,0).p.fr[2];
    const laju = maju*k.fps/(k.count*.1);
    assert.ok(Math.abs(laju - (nama==="walk" ? 46*9/8 : nama==="jelajah" ? 56 : 100)) < .01);
  }
});

test("Idle Kenanga membuka jari bertahap dan menunduk sambil memejamkan mata", () => {
  const k = KLIP.idleKhas, lama = k.count/k.fps;
  assert.equal(k.loop,true);
  assert.equal(lama,10);
  const awal = poseKenanga("idleKhas",0);
  const genggam = [...kenanga.genggam!.geser];
  let lalu = awal.p, angkat = 0, pejam = 0;
  let jariLalu: Vector3[] | undefined;
  for (let i=0; i<=600; i++) {
    const t = i/600, {p,r} = poseKenanga("idleKhas",t);
    if (t <= .32 || t >= .72) assert.deepEqual({p,r},poseKenanga("idle",(4*t)%1));
    assert.deepEqual([p.fr,p.fl,p.jr,p.jl,p.lompat],[awal.p.fr,awal.p.fl,0,0,0]);
    assert.equal(p.pegang,1);
    assert.equal(r.tr,1);
    for (const sisi of ["hr","hl"] as const) {
      assert.ok(Math.hypot(...p[sisi].map((x,j)=>x-lalu[sisi][j])) < 1);
    }
    angkat = Math.max(angkat,p.hl[1]);
    assert.ok(Math.abs(p.lentik - lalu.lentik) < .04);
    const b = rangka(p,sendi);
    const jari = [
      sendi.gelangR.clone().add(new Vector3(0,-9.5,0)).applyMatrix4(b[T.tanganR]),
      sendi.gelangL.clone().add(new Vector3(0,-9.5,0)).applyMatrix4(b[T.tanganL]),
    ];
    if (jariLalu) {
      for (const j of [0,1]) assert.ok(jari[j].distanceTo(jariLalu[j]) < .85);
    }
    if (r.mata === "tutup") {
      pejam++;
      assert.ok(p.angguk > 7 && p.lentik > .95);
      const [kanan,kiri] = jari;
      assert.ok(kanan.y > 51 && kanan.y < 58 && kiri.y < 40);
      assert.ok(kanan.z > 8 && kiri.z > 8 && kanan.x < kiri.x);
    }
    jariLalu = jari;
    lalu = p;
  }
  assert.ok(angkat > 10 && angkat < 14);
  assert.ok(pejam/60 > .5 && pejam/60 < 1);
  assert.deepEqual(poseKenanga("idleKhas",1),awal);
  assert.deepEqual(kenanga.genggam!.geser,genggam);
});

test("tangan kanan menunjuk saat kamera pemanggilan pindah", () => {
  const k = KLIP.command;
  for (const saat of [.45,.62]) {
    const {p,r} = k.f(saat*k.fps/k.count,saat);
    const b = rangka(p,sendi);
    const kanan = sendi.gelangR.clone().applyMatrix4(b[T.tanganR]);
    assert.equal(r.tr,2);
    assert.ok(kanan.z>13 && kanan.y>40);
  }
});

test("satu jalur sampur dari telapak kanan ke kiri melalui punggung, panjang tetap", () => {
  const a = new Sampur(kenanga.sampur!,model.tinta);
  const telapak = (sisi: "R" | "L") => sendi["gelang"+sisi].clone().add(new Vector3(0,-3.9,0));
  for (const nama of [...gerak,"idleKhas","duduk","bangun"]) {
    const k = KLIP[nama], waktu = k.count/k.fps;
    const jumlah = Math.max(48, Math.ceil(30*waktu));
    for (let i=0; i<jumlah; i++) {
      const {p} = poseKenanga(nama,i/jumlah,i*waktu/jumlah);
      const b = rangka(p,sendi);
      a.langkah(waktu/jumlah,sendi,b,nama==="lari" ? 490 : 0);
      const q = a.titik;
      const kanan = telapak("R").applyMatrix4(b[T.tanganR]), kiri = telapak("L").applyMatrix4(b[T.tanganL]);
      const awal = q.findIndex(v=>v.distanceTo(kanan)<1e-6);
      const akhir = q.findIndex(v=>v.distanceTo(kiri)<1e-6);
      assert.ok(awal>0 && awal<akhir && akhir<q.length-1,nama);
      const lokal = b[T.panggul].clone().invert();
      assert.ok(q.slice(awal,akhir).some(v=>{
        const p = v.clone().applyMatrix4(lokal);
        return Math.abs(p.x)<3 && p.z < -7;
      }), nama);
      let panjang = 0;
      for (let j=1; j<q.length; j++) {
        panjang += q[j].distanceTo(q[j-1]);
        assert.ok(q[j].y>=0 && Math.hypot(q[j].x,q[j].z)<55,nama);
      }
      assert.ok(Math.abs(panjang-kenanga.sampur!.panjang)<1e-5,nama);
      assert.ok(a.geo.attributes.position.array.every(Number.isFinite));
    }
  }
  a.geo.dispose();
});

test("sampur melingkari kedua lengan bawah dan mengikuti masing-masing telapak", () => {
  const a = new Sampur(kenanga.sampur!,model.tinta), b = rangka(KLIP.command.f(.35,0).p,sendi);
  a.langkah(1,sendi,b,0);
  const diam = a.titik.map(q=>q.clone());
  // Titik tumpu ada di sepanjang lengan bawah, selebar radius kain
  // dari porosnya. Ujung kain mengikuti tangan dengan jeda.
  for (const sisi of ["R","L"] as const) {
    const m = b[sisi==="R" ? T.bawahR : T.bawahL];
    const siku = sendi["siku"+sisi].clone().applyMatrix4(m);
    const poros = sendi["gelang"+sisi].clone().applyMatrix4(m).sub(siku);
    const lipatan = diam.filter(q=>{
      const v = q.clone().sub(siku), t = v.dot(poros)/poros.lengthSq();
      const r = v.addScaledVector(poros,-t).length();
      return t>.4 && t<.8 && r>2.5 && r<3.5;
    });
    assert.ok(lipatan.length>=4);
    assert.ok(lipatan.some(q=>lipatan[0].distanceTo(q)>4));
    const ubah = b.map(m=>m.clone()), tangan = sisi==="R" ? T.tanganR : T.tanganL;
    const telapak = sendi["gelang"+sisi].clone().add(new Vector3(0,-3.9,0)).applyMatrix4(b[tangan]);
    const j = diam.findIndex(v=>v.distanceTo(telapak)<1e-6), ujung = sisi==="R" ? 0 : diam.length-1;
    assert.ok(j>0);
    ubah[tangan].elements[12] += 4;
    a.langkah(1,sendi,b,0);
    a.langkah(1/60,sendi,ubah,0);
    assert.ok(Math.abs(a.titik[j].x - diam[j].x - 4)<1e-6);
    assert.ok(a.titik[ujung].distanceTo(diam[ujung])<2);
  }
  for (const pola of [kenanga.gambar.lenganDekat,kenanga.gambar.lenganJauh]) {
    for (const [r,,warna] of pola) if (r>=39 && r<=41) assert.doesNotMatch(warna,/[LCMF]/);
  }
  a.geo.dispose();
});

test("ujung sampur tertinggal saat maju lalu kembali turun setelah berhenti", () => {
  const b = rangka({ ...KLIP.idle.f(0,0).p, hr:kenanga.genggam!.geser, pegang:1 },sendi);
  const hasil = [30,60,120].map(fps => {
    const a = new Sampur(kenanga.sampur!, model.tinta), p = new Vector3();
    const akhir = a.titik.at(-1)!;
    const maju = (detik: number, laju: number) => {
      for (let i=0; i<detik*fps; i++) { p.z += laju/fps; a.langkah(1/fps, sendi, b, 0, p); }
    };
    maju(2,0);
    const awal = akhir.clone();
    maju(1,2);
    assert.ok(akhir.z < awal.z - 6);
    maju(4,0);
    assert.ok(akhir.distanceTo(awal) < 1);
    const diam = akhir.clone();
    a.langkah(0,sendi,b,0,p);
    assert.deepEqual(akhir, diam);
    p.x += 50;
    a.langkah(1/fps,sendi,b,0,p,Math.PI);
    assert.ok(akhir.distanceTo(diam) < 5);
    a.geo.dispose();
    return diam;
  });
  assert.ok(hasil[0].distanceTo(hasil[2]) < 1);
});

test("gerak jarik hanya mengubah bagian bawah kain pada salinan pemakai", () => {
  const jarik = new Jarik(model.geo);
  const {position, aInfo, aKulit} = model.geo.attributes;
  const awal = position.array.slice();
  jarik.langkah(sendi, rangka(KLIP.lari.f(.24,.24).p, sendi));
  const pos = jarik.geo.attributes.position;
  let berubah = 0;
  for (let i=0; i<pos.count; i++) {
    if (pos.getZ(i) === position.getZ(i)) continue;
    assert.equal(aInfo.getX(i), L.badan);
    assert.ok(aKulit.getW(i) > 48);
    berubah++;
  }
  assert.ok(berubah > 0 && pos.array.every(Number.isFinite));
  assert.deepEqual(position.array, awal);
  jarik.geo.dispose();
});

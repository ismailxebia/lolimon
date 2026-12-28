import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import { ALAS, cetak, L, T } from "../../src/game/tokoh/cetak";
import { rangka, siapkan, siapkanSikap } from "../../src/game/tokoh/gerak";
import { STUDIO } from "../../src/game/tokoh/karakter";
import { periksa } from "../../src/game/tokoh/templat";

const { kiarga } = STUDIO;
const model = cetak(kiarga), sendi = siapkan(model.sendi), sikap = siapkanSikap(kiarga);

test("Idle Ki Arga memegang gagang dan menahan warangka sampai keris kembali tersarung", () => {
  assert.deepEqual(periksa(kiarga), []);
  const cabut = new Vector3(...kiarga.genggam!.cabut!);
  assert.ok(cabut.length() > 5 && cabut.length() < 8);
  const [x,r,z] = kiarga.tempel!.find(t=>t.cabut==="gagang" && t.huruf==="L")!.ruas[1];
  const sandaran = new Vector3(2.6,41.1,8.2);
  let lalu = 0, buka = 0, tutup = false;
  let lengan: Vector3[] | undefined;
  for (let i=0; i<=600; i++) {
    const t = i/600, {p,r:raut} = sikap("idleKhas",t);
    if (t<=.32 || t>=.75) assert.deepEqual({p,r:raut}, sikap("idle",(4*t)%1));
    assert.equal(p.lentik,0);
    assert.ok(Math.abs(p.tarik-lalu)<.05);
    if (p.tarik<lalu) tutup = true;
    if (tutup) assert.ok(p.tarik<=lalu);
    if (p.tarik>.95) buka++;
    const b = rangka(p,sendi), lokal = b[T.dada].clone().invert();
    const tangan = (sisi: "R" | "L") => sendi["gelang"+sisi].clone()
      .add(new Vector3(0,-3.9,0)).applyMatrix4(b[sisi==="R" ? T.tanganR : T.tanganL]).applyMatrix4(lokal);
    const kanan = tangan("R"), kiri = tangan("L");
    const siku = sendi.sikuR.clone().applyMatrix4(b[T.bawahR]).applyMatrix4(lokal);
    if (lengan) {
      assert.ok(kanan.distanceTo(lengan[0])<.5 && kiri.distanceTo(lengan[1])<.7);
      assert.ok(siku.distanceTo(lengan[2])<.5);
    }
    if (p.tarik>0) {
      const gagang = new Vector3(x, ALAS-r, z).addScaledVector(cabut,p.tarik);
      assert.ok(kanan.distanceTo(gagang)<1.7 && kiri.distanceTo(sandaran)<3);
      if (p.tarik>.95) assert.ok(siku.z>4);
    }
    lengan = [kanan,kiri,siku];
    lalu = p.tarik;
  }
  assert.ok(buka>=20 && buka<60 && tutup);
  for (const klip of ["idle","walk","command","wibawa"]) assert.equal(sikap(klip,.55).p.tarik,0);
});

test("hanya gagang dan ujung bilah yang bergeser saat keris ditarik", () => {
  const {aInfo,aBenda,aUv} = model.geo.attributes;
  const bobot = new Map<number,Set<number>>();
  for (let i=0; i<aInfo.count; i++) {
    if (aInfo.getX(i) !== L.benda) continue;
    const id = aBenda.getX(i);
    if (!bobot.has(id)) bobot.set(id,new Set());
    bobot.get(id)!.add(aUv.getY(i));
  }
  const bagian = kiarga.tempel!.flatMap(t=>t.kembar ? [t,t] : [t]);
  for (const [id,nilai] of bobot) {
    const gerak = bagian[id-1].cabut;
    if (gerak === "bilah") assert.ok(nilai.has(0) && nilai.has(1));
    else assert.deepEqual(nilai, new Set([gerak === "gagang" ? 1 : 0]));
  }
  assert.ok([...bobot.values()].some(s=>s.has(0) && s.has(1)));
});

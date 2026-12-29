import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3, type WebGLRenderer } from "three";
import { GERAK_KUMBARA, Kumbara, langkahKumbara, TELAPAK } from "../../src/game/tokoh/kumbara";
import { kerangka, T } from "../../src/game/tokoh/kumbaraBentuk";
import { nyala } from "../../src/game/tokoh/kumbaraApi";
import { cat } from "../../src/game/tokoh/kumbaraCat";

class Uji extends Kumbara {
  get tulang() { return this.R.tulang; }
}

test("Kumbara berjalan dengan minimal tiga tumpuan dan mengulang langkah tanpa lompatan", () => {
  for(let k=0;k<=240;k++) {
    const telapak=TELAPAK.map((_,i)=>langkahKumbara(i,k/240));
    assert.ok(telapak.every(v=>v.y>=0));
    assert.ok(telapak.filter(v=>v.y<1e-5).length>=3);
  }
  TELAPAK.forEach((_,i)=>assert.ok(langkahKumbara(i,0).distanceTo(langkahKumbara(i,1))<1e-6));
});

test("Kumbara mempertahankan engsel, sambungan kaki dan batas bingkai dari semua arah", () => {
  const model=new Uji({} as WebGLRenderer), bentuk=kerangka(), {w,h,ppu,ox,oy}=model.meta;
  assert.equal(ppu,64);
  for(const warna of Object.values(cat)) assert.equal(warna.w.length,8);
  const p=bentuk.attributes.position, bone=bentuk.attributes.aTulang;
  const pitch=.04+.25*1.15, titik=new Vector3(), a=new Vector3(), b=new Vector3();
  for(const [nama,klip] of Object.entries(GERAK_KUMBARA)) {
    let jarak=Infinity, tepi=Infinity;
    for(let i=0;i<=klip.count;i++) {
      model.pose(nama,i/klip.count,1/klip.fps);
      const m=model.tulang;
      assert.ok(m.every(q=>q.elements.every(Number.isFinite)));
      for(let k=0;k<6;k++){
        const atas=T.kaki+3*k;
        for (const j of [atas,atas+1]){
          a.set(0,0,100).applyMatrix4(m[j]);
          b.set(0,0,0).applyMatrix4(m[j+1]);
          assert.ok(a.distanceTo(b)<1e-6);
        }
        assert.ok(titik.set(0,0,100).applyMatrix4(m[atas+2]).y>=-1e-6);
      }
      for (const j of [T.lengan+2,T.lengan+6]) {
        a.set(0,-30,0).applyMatrix4(m[j]);
        b.set(0,-30,0).applyMatrix4(m[j+1]);
        assert.ok(a.distanceTo(b)<1e-6);
      }
      for(let j=0;j<p.count;j++){
        const t=bone.getX(j);
        titik.fromBufferAttribute(p,j).applyMatrix4(m[t]).multiplyScalar(ppu);
        if(t<T.kaki) jarak=Math.min(jarak,titik.y);
        const r=Math.hypot(titik.x,titik.z), y=oy-titik.y*Math.cos(pitch), dz=r*Math.sin(pitch);
        tepi=Math.min(tepi,ox-r,w-ox-r,y-dz,h-y-dz);
      }
    }
    assert.ok(jarak>-.5,`${nama} menembus lantai ${jarak}px`);
    assert.ok(tepi>1,`${nama} melewati tepi bingkai`);
  }
  bentuk.dispose(); model.buang();
});

test("Api Kumbara terus berubah tanpa memindahkan pangkal dari guci", () => {
  const api=nyala(), posisi=api.geo.attributes.position;
  api.ubah(0,0,0,0);
  const awal=posisi.array.slice();
  api.ubah(1,24,14,-15);
  assert.ok(posisi.array.every(Number.isFinite));
  assert.deepEqual(awal.slice(0,3),posisi.array.slice(0,3));
  assert.notDeepEqual(awal,posisi.array);
  api.geo.dispose();
});

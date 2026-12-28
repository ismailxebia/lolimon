// node --import tsx --test tools/sprites/kaldera.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { MathUtils, Vector3 } from "three";
import { KECIL, PANJANG, RUAS, TulangKaldera } from "../../src/game/tulangKaldera";
import { WujudKaldera } from "../../src/game/wujudKaldera";

const tahap = ["besar","ancang","maju","putar","tegak","ikat","siap","terkam","pulang"] as const;
const jarak = Math.hypot(6.6,.1);

test("Kaldera mempertahankan panjang tubuh dari sarang sampai kembali", () => {
  const s=new TulangKaldera(jarak);
  s.update(0);
  const rumah=s.kepala.clone();
  for(const nama of tahap) for(let i=1;i<=64;i++){
    const k=i/64;
    s[nama]=nama==="besar" ? MathUtils.lerp(KECIL,1,k) : k;
    if(nama==="pulang") s.besar=MathUtils.lerp(1,KECIL,MathUtils.smoothstep(k,0,.54));
    s.update(k*1.6);
    let total=0;
    for(let j=1;j<=RUAS;j++){
      const panjang=s.titik[j-1].distanceTo(s.titik[j])/s.besar;
      assert.ok(panjang>PANJANG/RUAS*.89 && panjang<=PANJANG/RUAS+1e-6, nama+" ruas "+j);
      assert.ok(s.titik[j].y>=0);
      total+=panjang;
    }
    assert.ok(Math.abs(total-PANJANG)<.07, nama+" panjang "+total);
  }
  assert.ok(s.kepala.distanceTo(rumah)<.19);
  assert.ok(s.ekor.distanceTo(new Vector3(0,0,jarak))<1);
});

function belitan(s:TulangKaldera){
  const p=s.titik.filter((_,i)=>s.leher[i]<=0);
  let sudut=0, radius=0;
  for(let i=1;i<p.length;i++){
    const u=p[i-1],v=p[i];
    sudut+=Math.atan2(u.x*v.z-u.z*v.x,u.x*v.x+u.z*v.z);
    radius+=Math.hypot(v.x,v.z);
  }
  return { putaran:sudut/(2*Math.PI), radius:radius/(p.length-1) };
}

test("belitan memanjang saat radius menyusut lalu mengangkat dan membanting mangsa", () => {
  const s=new TulangKaldera(jarak);
  s.besar=s.ancang=s.maju=s.putar=s.tegak=1;
  s.update(1);
  const awal=belitan(s), y=s.kepala.y, z=s.kepala.z;
  s.ikat=1; s.update(2);
  const kunci=belitan(s);
  assert.ok(awal.putaran>1 && kunci.putaran>awal.putaran+.4);
  assert.ok(kunci.radius<awal.radius-.7);
  s.siap=1; s.update(3);
  assert.ok(s.kepala.y>y+.8 && s.kepala.z<z+.2 && s.angkat>1);
  s.terkam=1; s.update(4);
  assert.equal(s.angkat,0);
  assert.ok(s.kepala.y<2.8 && belitan(s).putaran>1);
});

test("gerak tegak dan terkam tidak membalik kepala atau sisik perut", () => {
  const w=new WujudKaldera(jarak);
  const {s,wajah}=w;
  try {
    s.besar=s.ancang=s.maju=1;
    w.update(0);
    let t=0;
    for(const gerak of ["putar","tegak","ikat","siap","terkam"] as const){
      for(let i=1;i<=60;i++){
        const awal=wajah.kepala.quaternion.clone();
        s[gerak]=i/60;
        w.update(t+=1/60);
        assert.ok(awal.angleTo(wajah.kepala.quaternion)<.32,gerak+" "+i);
        const normal=w.badan.geometry.attributes.normal;
        const keliling=normal.count/(RUAS+1);
        for(let j=0;j<=RUAS;j++){
          if(s.leher[j]<=0) assert.ok(normal.getY(j*keliling)<0);
        }
      }
    }
  } finally { w.buang(); }
});

test("titik gigitan mengikuti tinggi lawan dan rahang berputar di engselnya", () => {
  for(const tinggi of [1.36,1.68,2,2.6,2.7]){
    const w=new WujudKaldera(jarak,tinggi);
    const {s,wajah}=w;
    try {
      s.besar=s.ancang=s.maju=s.putar=s.tegak=s.ikat=s.siap=1;
      w.buka=1; w.update(1);
      const engsel=wajah.dagu.position.clone();
      assert.ok(wajah.dagu.rotation.x>1 && wajah.taring.rotation.x<.05);
      s.terkam=1; w.buka=.12; w.update(1.47);
      assert.deepEqual(wajah.dagu.position,engsel);
      assert.ok(wajah.dagu.rotation.x<.15 && wajah.taring.rotation.x>1);
      assert.ok(w.moncong.y>tinggi*.35 && w.moncong.y<tinggi*.7);
      assert.ok(Math.hypot(w.moncong.x,w.moncong.z)<1);
    } finally { w.buang(); }
  }
});

test("dagu tetap di atas lantai saat melesat dan mengitari lawan", () => {
  const w=new WujudKaldera(jarak);
  const {s,wajah}=w;
  try {
    s.besar=s.ancang=1;
    const p=new Vector3(), dagu=wajah.dagu.geometry.attributes.position;
    for(const tahap of ["maju","putar"] as const) for(let i=0;i<=60;i++){
      const k=i/60;
      s[tahap]=k;
      w.buka=tahap==="maju" ? .12+.29*k : .41+.16*Math.sin(k*Math.PI*2)-.04*k;
      w.update(k);
      wajah.kepala.updateMatrixWorld();
      for(let j=0;j<dagu.count;j++){
        p.fromBufferAttribute(dagu,j).applyMatrix4(wajah.dagu.matrixWorld);
        assert.ok(p.y>=0);
      }
    }
  } finally { w.buang(); }
});

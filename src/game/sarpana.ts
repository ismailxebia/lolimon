/** Sarpana, Kobra Kaldera. Derik, sisik basal dan jalur lava di punggung. */
import * as THREE from "three";
import type { Game } from "./game";
import type { Actor } from "./sprite";
import type { Grade } from "./data";
import { rahangKaldera } from "./kaldera";
import { MELATA, PATUK, SABET } from "./gerakSarpana";
import { bekasPatuk, gurat, rahangBumi } from "./taringSarpana";
import { ATK, DEF, ease, flinch, gloom, knock, mixv, P, parry, runes, v, type Adegan, type Hit } from "./panggung";
import { gambar, simpan } from "./tinta";

const EMAS = "#ffc65a", MERAH = "#ff5420", BARA = "#fe6e23", WARNA = ["#fff5c4", EMAS, MERAH, BARA];
const PI = Math.PI, TAU = 2 * PI;
const batas = (x: number) => Math.min(1, Math.max(0, x));

const sabit = simpan(() => gambar(64, 64, (x,y) => {
  const a = Math.hypot(x-31.5,y-31.5), b = Math.hypot(x-32,y-19);
  if (a > 31 || b < 27) {
    if (Math.abs(x-32)*1.45 + Math.abs(y-30) < 9) return MERAH;
    return;
  }
  if (a > 29 || b < 29) return "#fffbe0";
  if (a > 25) return EMAS;
  return a > 21 ? "#ff7840" : MERAH;
}));
const sisik = simpan(() => gambar(24, 32, (x,y) => {
  const q = Math.abs(x-11.5) * 1.32 + Math.abs(y-15.5);
  if (q > 15) return;
  if (q > 12) return y < 16 ? "#fff6b2" : EMAS;
  if (q < 6) return y < 16 ? MERAH : "#c2280c";
  return x < 12 ? "#795756" : "#45373d";
}));
function motif(g: Game, map: THREE.Texture, n: number, dur: number, gerak: (o: THREE.Object3D, i: number, k: number, t: number) => void) {
  const geo = new THREE.PlaneGeometry(1, 1);
  const mat = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, alphaTest: 0.5 });
  const mesh = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D();
  mesh.frustumCulled = false;
  return g.fx.run(dur, (k, _, t) => {
    for (let i=0; i<n; i++) {
      o.quaternion.copy(g.camera.quaternion);
      gerak(o,i,k,t);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, mesh, () => { mesh.dispose(); geo.dispose(); mat.dispose(); });
}

/** Jejak panas mengikuti lengkung yang sama dengan badan, sampai ujung ekor lewat. */
async function melata(g: Game, a: Actor, d: Actor, ke: THREE.Vector3, lengkung: number, dur: number) {
  const dari = a.pos.clone();
  const jalan = (k:number) => {
    const p=mixv(dari,ke,k);
    p.x+=lengkung*Math.sin(k*PI);
    p.z+=Math.sign(a.home.z)*Math.sin(2*k*PI)*lengkung*0.23;
    return p;
  };
  a.play("run", { restart:true, speed:MELATA.jumlah/(dur*MELATA.fps) });
  g.sound.play("dash");
  gurat(g,jalan,dur);
  let jejak=0;
  await g.tween(dur, k=>{
    a.pos.copy(jalan(k));
    a.face(d.home);
    if(k>jejak && k<0.95) {
      g.fx.sparks(a.at(-0.34,0.12),3,2,WARNA);
      jejak+=0.09;
    }
  },ease.io);
}

/** Tumpuan lawan terangkat saat tanah pecah, lalu beratnya jatuh kembali. */
async function hempas(g: Game,d: Actor,arah: number,kuat: number) {
  const terbang=d.home.clone().add(v(0,0,-arah*kuat));
  await g.tween(0.46,k=>{
    d.pos.lerpVectors(d.home,terbang,1-(1-k)**2);
    d.pos.y=kuat*2.6*k*(1-k);
    d.guling=-0.17*Math.sin(k*PI);
  });
  d.guling=0;
  g.sound.play("land");
  g.shake(0.29);
  g.fx.dustRing(terbang,1.1,16);
  await g.tween(0.15,k=>{d.squash=0.12*Math.sin(PI*k);});
  d.squash=0;
  await g.tween(0.37,k=>d.pos.lerpVectors(terbang,d.home,k),ease.io);
}

/** Patuk Kembar: tandai mangsa dari dekat, cabut taring, berpindah sisi, ledakkan bekas gigitan. */
export async function patukan(g: Game, a: Actor, d: Actor, hit: Hit, pola: readonly number[]) {
  const lawan=a===g.rhino;
  const arah=lawan ? -1 : 1, az=lawan ? -180 : 0;
  const tepi=d.name==="badawatu" ? 0.78 : Math.min(0.53,d.height*0.24);
  const sasaran=d.center;
  // Buka dengan mata dan derik dalam satu bingkai. Sisi layar tidak dibalik saat memotong kamera.
  a.face(d.home);
  g.cam.cut(t=>g.orbit(a.at(0.22,1.02),az+134+t*13,8,4.7-ease.out(batas(t/0.64))*0.92,29,
    {ppu:78,roll:-3,range:1.9,bokeh:6}));
  g.sound.play("derik");
  void gloom(g,0.42,0.46,"#80402b");
  g.fx.light(a.at(-0.2,0.4),MERAH,6,0.65,{dist:2.6,hold:true});
  await g.wait(0.28);
  g.sound.play("sarpana");
  g.vfx.star(a.at(0.42,1.23,-0.18),0.67,"emas",0.21);
  await g.wait(0.24);

  let q: Grade="miss", hapusBekas:(()=>void)|undefined;
  for(let i=0;i<pola.length;i++){
    const akhir=i===pola.length-1;
    const gerak=akhir ? PATUK : SABET;
    const jarak=gerak.jangkau+tepi;
    const sisi=arah*(akhir ? -0.74 : i ? -0.59 : 0.68);
    const tujuan=P(d,Math.sqrt(jarak*jarak-sisi*sisi),sisi,0);
    const tengah=()=>mixv(a.center,sasaran,0.47);
    if(!i){
      g.cam.cut(t=>g.orbit(tengah(),az+68+t*25,23-t*6,10.2-2.55*ease.out(batas(t/0.52)),35,
        {ppu:48,roll:3-4*batas(t/0.52)}));
    } else {
      // Naik sesaat agar lintasan yang memutari kaki mangsa terbaca.
      g.cam.cut(t=>g.orbit(tengah(),az+70+48*batas(t/0.55),43,7.9,34,{ppu:54,roll:5-9*batas(t/0.55)}));
      g.vfx.ghost(a,MERAH,0.19);
    }
    await melata(g,a,d,tujuan,arah*(i ? -1.05 : 0.89),i ? 0.51 : 0.53);
    g.fx.dust(a.pos,5,0.48);

    // Patuk pendek menyapu rendah. Untuk penutup, tahan lengkung leher hingga detak kedua.
    const lama=akhir ? 1.07 : 0.79;
    const lead=gerak.kena/gerak.fps;
    a.play("windup");
    if(akhir){
      g.cam.cut(t=>g.orbit(a.at(1.03,0.63),az+124-t*23,5+t*7,5.5-t*1.25,31,{ppu:78,range:2.5,roll:-4}));
      g.sound.redam(0.99);
      g.sound.play("detak");
      g.rumble(0.105);
      void gloom(g,0.81,0.47,"#622645");
      g.fx.gather(a.at(0.12,0.69),27,1.56,WARNA,0.065);
      g.fx.light(a.at(0.24,0.36),BARA,9,0.91,{hold:true,dist:3.2});
      g.vfx.haze(a.center,2.6,0.86,0.004);
      a.rim(1,0.27,0.034,0.52);
    } else {
      g.cam.cut(t=>g.orbit(tengah(),az+98+t*6,21-t*6,7.65-0.64*batas(t),34,{ppu:51,roll:2}));
    }
    const tekan=g.ring(lawan ? "tangkis" : "serang",lama);
    const mulai=g.time+lama-lead;
    await g.wait(lama-lead);
    if(akhir){
      g.rumble(0);
      // Buka ke samping saat leher melesat, tahan kedua petarung di bingkai sampai kena.
      g.cam.cut(t=>g.orbit(tengah(),az+89,12+3*batas(t/lead),7.75-0.58*ease.out(batas(t/lead)),34,
        {ppu:52,roll:-3+3*batas(t/lead),range:5}));
      void g.tween(lead,k=>{g.post.lines=0.54*Math.sin(PI*k);});
      g.sound.play("whoosh");
    }
    // Kompensasi sisa waktu tick terakhir supaya cincin dan taring bertemu di 2×.
    a.play(gerak.klip,{fase:Math.max(0,g.time-mulai)*gerak.fps/gerak.jumlah});
    g.sound.play("slash");
    q=await tekan;
    const luka=a.at(gerak.jangkau,gerak.tinggi);
    if(lawan) parry(g,d,q);
    hit(pola[i],akhir,lawan ? DEF[q] : ATK[q]);
    flinch(g,d,akhir ? 1.16 : 0.72);
    g.hitstop(akhir ? 0.11 : 0.055);
    g.shake(akhir ? 0.46 : 0.21);
    g.fx.sparks(luka,akhir ? 23 : 12,akhir ? 7 : 4,WARNA);
    g.vfx.star(luka,akhir ? 1.6 : 0.94,"magma",0.19);
    if(!akhir){
      g.sound.play("retakBatu",0.6);
      g.vfx.ripple(luka,2.15,0.029,0.29);
      hapusBekas?.();
      hapusBekas=bekasPatuk(g,d,tepi);
    } else {
      hapusBekas?.();
      a.rim(1,0.33,0.08,0);
      g.sound.play("heavy");
      g.slow(0.41,0.24);
      g.punch(0.085,0.006,0.23);
      g.shockwave(luka,0.026,0.41);
      g.fx.light(luka,EMAS,25,0.26);
    }
    const pulih=(gerak.jumlah-gerak.kena)/gerak.fps;
    if(!akhir) await g.wait(pulih);
    else {
      await g.wait(0.13);
      // Pasangan taring tumbuh di kiri dan kanan mangsa. Lihat dari depan agar tidak bertumpuk.
      g.cam.cut(t=>g.orbit(mixv(sasaran,d.center,0.48),az+32+15*batas(t),12+12*batas(t),
        8.2+1.1*ease.out(batas(t/0.7)),34,{ppu:49,roll:2*(1-batas(t)),range:6}));
      g.sound.play("batu",1);
      rahangBumi(g,d.home,arah);
      g.shake(0.49);
      void hempas(g,d,arah,0.93);
      void gloom(g,0,0.91);
      await g.wait(pulih-0.13);
      a.play("idle");
      await g.wait(0.32);
    }
  }
  g.cam.cut(t=>g.orbit(mixv(a.center,d.center,0.47),az+86-22*batas(t),22,10.5,36));
  await melata(g,a,d,a.home,-0.52*arah,0.56);
  a.play("idle"); g.fx.dust(a.home,8,0.52);
  await g.wait(0.24);
  return q;
}

export const SARPANA: Record<string, Adegan> = {
  patuk: (g,a,d,hit) => patukan(g,a,d,hit,[0.4,0.6]),

  async sabit(g,a,d,hit) {
    g.cam.cut(t => g.orbit(a.at(0,1.13), 151+Math.min(2.5,t)*16, 7, 5, 34));
    a.play("windup"); g.sound.play("sarpana");
    void gloom(g,0.56,0.8,"#863929");
    g.fx.sigil(a.home,BARA,3.4,2.7);
    await g.wait(0.55);
    const isi = g.mash(1.65);
    const pusat = a.at(0.22,1.21);
    const tempat = [-1,1,0].map(i => pusat.clone().add(v(1.31*i,i ? 0.08 : 1.12,0)));
    g.sound.play("charge",1.58);
    const isiSabit = motif(g,sabit(),3,2.3,(o,i,k,t) => {
      o.position.lerpVectors(pusat,tempat[i],ease.out(batas(t*1.6)));
      o.scale.setScalar((0.68+isi.k*0.7)*batas(t*3));
      o.rotateZ(t*4.5 + i*TAU/3);
    });
    g.fx.gather(pusat,56,2.9,WARNA);
    await isi.done;
    g.fx.stop(isiSabit);
    a.play("roar"); g.sound.play("sarpana");
    g.cam.cut(t => g.orbit(mixv(a.center,d.center,0.55), 48+t*19, 21-t*5, 10.7, 37));
    const kuat = 0.82 + isi.k*0.49;
    await Promise.all(tempat.map(async (asal,i) => {
      const akhir = i===2, arah = i===0 ? -1 : 1, tujuan = d.at(0.76,akhir ? 1.6 : 1, arah*0.32);
      const p = asal.clone(), tunda = i*0.21;
      motif(g,sabit(),1,0.68+tunda,(o,_,k,t) => {
        const u = ease.in2(batas((t-tunda)/0.68)), busur = Math.sin(PI*u);
        p.lerpVectors(asal,tujuan,u);
        p.x += akhir ? 0 : arah*busur*1.35;
        p.y += busur*(akhir ? 1.72 : 0.49);
        o.position.copy(p); o.rotateZ(t*9*arah);
        o.scale.setScalar(kuat*(akhir ? 1.48 : 1.03));
      });
      await g.wait(tunda + 0.025);
      g.sound.play("whoosh");
      g.fx.light(() => p,MERAH,12,0.65,{ hold: true });
      g.fx.run(0.62, (_,dt) => g.fx.sparks(p,Math.round(105*dt),1.2,WARNA));
      await g.wait(0.655);
      if (akhir) g.cam.cut(t => g.orbit(d.center,-29+t*15,8,7.1,35));
      g.vfx.slash(tujuan, akhir ? 5.6 : 3.9, arah*0.86,"magma",0.45,arah);
      g.sound.play(akhir ? "heavy" : "slash"); flinch(g,d); g.shake(akhir ? 0.48 : 0.24);
      hit(akhir ? 0.5 : 0.25,akhir,kuat);
    }));
    a.play("idle"); g.hitstop(0.08); void knock(g,d,0.57,0.15);
    g.vfx.ripple(d.center,5.1);
    await gloom(g,0,0.82);
  },

  async sisik(g,a) {
    g.cam.cut(t => g.orbit(a.at(0,0.96), 191 - t*18, 13, 6.5, 32));
    a.play("windup"); g.sound.play("sarpana");
    void runes(g,0.65,0.75,BARA);
    await g.wait(0.74);
    g.store.set({ card: null });
    const tahan = g.tangkas.tahan(3.85);
    const lapis = motif(g,sisik(),18,6,(o,i,k,t) => {
      const u = batas(tahan.isi.k), a0 = i*TAU/9 + (i>8 ? 0.35 : 0) + t*(1.3+u);
      const r = 1.96 - u*0.64, h = (i>8 ? 0.84 : 0.3) + u*0.5 + Math.sin(t*3+i)*0.09;
      o.position.copy(a.home).add(v(Math.sin(a0)*r,h,Math.cos(a0)*r));
      o.scale.set(0.36+u*0.26,0.52+u*0.33,1).multiplyScalar(batas(t*3));
    });
    const q = await tahan.hasil;
    g.fx.stop(lapis);
    a.play("roar"); g.sound.play("guard");
    const penuh = q === "perfect";
    if (q !== "miss") g.gain("player",penuh ? 15 : 5);
    g.fx.ring(a.home,EMAS,2.3);
    g.vfx.shield(a.center,3.65,penuh ? "emas" : "magma",1.24);
    g.fx.emit({ pos:a.center, n:46, spread:[1,0.45,1], dir:v(0,1,0), cone:0.34, speed:[1.2,3.3], size:[0.14,0.02], life:[0.6,1.2], colors:WARNA, kind:"leaf" });
    g.fx.light(a.at(0.5,1.8), EMAS, 22, 1.3);
    await g.wait(0.56);
    g.popup(a.at(0,2.13),penuh ? "TAHAN +2" : "TAHAN +1","buff");
    a.play("idle"); g.sound.play("buff");
    await runes(g,0,0.84);
    return q;
  },

  kaldera: rahangKaldera,
};

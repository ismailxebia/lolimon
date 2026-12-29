/** Kelomang pembawa tungku. Studio saja. Satu model bertulang untuk
 * seluruh arah, ruas kaki diselesaikan dari ujung yang sedang menapak. */
import * as THREE from "three";
import { nyala } from "./kumbaraApi";
import { cat, lukis, pendar } from "./kumbaraCat";
import { kerangka, sisi, T } from "./kumbaraBentuk";
import { jepit, Satwa, type KlipSatwa, type V3 } from "./satwa";

const TAU = Math.PI*2, V = THREE.Vector3, Matriks = THREE.Matrix4;
const klip = (count:number, loop=false): KlipSatwa => ({count,fps:24,loop});
export const GERAK_KUMBARA = {
  idle: klip(120,true), run: klip(24,true), windup: klip(18), strike: klip(27),
  roar: klip(64), leap: klip(31), hurt: klip(19), faint: klip(44),
};
const halus=(x:number)=>{const t=jepit(x);return t*t*(3-2*t);};
const gelombang=(t:number,a:number,b:number,c:number,d:number)=>halus((t-a)/(b-a))*(1-halus((t-c)/(d-c)));
const geser=(x:number,y:number,z:number)=>new Matriks().makeTranslation(x,y,z);
const putar=(x:number,y=0,z=0)=>new Matriks().makeRotationFromEuler(new THREE.Euler(x,y,z,"YXZ"));
const arah = new V(0,0,1);

const SKALA = 1/312;
const ukuran = new Matriks().makeScale(SKALA,SKALA,SKALA);
/** Letak ujung kaki saat diam. Kaki sisi capit besar ditarik sedikit ke
 * belakang agar beban dua capit yang tidak simetris tetap seimbang. */
export const TELAPAK: V3[] = [[-142,0,194],[-137,0,91],[-117,0,16],[245,0,119],[275,0,0],[263,0,-107]];

/** Berjalan menyamping dengan dua kelompok tumpuan bergantian. */
export function langkahKumbara(i:number,t:number) {
  const [x,,z]=TELAPAK[i], u=(t+(i%2)*.5+(i%3)*.044)%1, ayun=halus((u-.56)/.44);
  const tinggi=u<.56 ? 0 : 39*Math.sin(Math.PI*ayun);
  return new V(x+(u<.56 ? 1-2*u/.56 : 2*ayun-1)*40,tinggi,z+tinggi*.14);
}

/** Nilai kendali dibaurkan sebelum sendi diselesaikan. Dengan begitu telapak
 * tetap menapak dan pangkal capit tetap menyatu saat pengguna berganti klip. */
function kendali(nama:string,t:number) {
  const serang=nama==="strike", lari=nama==="run";
  return {
    langkah: lari?Math.sin(TAU*t):0,
    ancang: nama==="windup"?halus(t):serang?1-halus(t/.24):0,
    jepit: serang?gelombang(t,0,.24,.28,.88):0,
    tutup: serang?gelombang(t,.12,.22,.38,.69):0,
    gertak: nama==="roar"?gelombang(t,.03,.32,.65,.96):0,
    ketuk: nama==="roar"?gelombang(t,.27,.32,.36,.46)+gelombang(t,.48,.54,.58,.73):0,
    lompatan: nama==="leap"?Math.sin(Math.PI*halus((t-.18)/.61)):0,
    jongkok: nama==="leap"?gelombang(t,0,.13,.16,.29)+gelombang(t,.68,.83,.86,1)*.66:0,
    sakit: nama==="hurt"?gelombang(t,0,.18,.3,.98):0,
    rebah: nama==="faint"?halus(t/.58)*(1-halus((t-.76)/.24)):0,
    singkap: nama==="idle"?gelombang(t,.34,.47,.56,.73):0,
  };
}
type Kendali = ReturnType<typeof kendali>;
const kunci = Object.keys(kendali("",0)) as (keyof Kendali)[];

export class Kumbara extends Satwa {
  static readonly pendar=pendar;
  private nama="";
  private terakhir=kendali("",0);
  private awal=kendali("",0);
  private baur=1;
  private telapak=TELAPAK.map(p=>new V(...p));
  private asal=TELAPAK.map(p=>new V(...p));
  private api: ReturnType<typeof nyala>;
  private kelopak=0;
  constructor(r: THREE.WebGLRenderer) {
    const api=nyala();
    super(r,{w:244,h:226,ox:122,oy:179,ppu:64,besar:1},Object.values(cat),T.jumlah,lukis,[kerangka(),api.geo],GERAK_KUMBARA);
    this.api=api;
  }
  /** Tautkan kedua ujung ruas tanpa memutus pangkal ketika tekukan berubah. */
  private ruas(id:number,a:THREE.Vector3,b:THREE.Vector3) {
    const v=b.clone().sub(a), panjang=v.length(), q=new THREE.Quaternion().setFromUnitVectors(arah,v.normalize());
    this.R.tulang[id].compose(a,q,new V(1,1,panjang/100));
  }
  private kaki(i:number, lompat:number, rebah:number) {
    const s=i<3?-1:1, k=i%3, b=T.kaki+3*i;
    const pinggul=new V(s*(k===1?138:111),(s<0?92:119)-k*5,77-k*81).applyMatrix4(this.R.tulang[T.badan]);
    const ujung=this.telapak[i].clone();
    ujung.y += lompat*(88+12*k);
    ujung.x -= s*(lompat*26+rebah*31);
    const tumit=ujung.clone().add(new V(s*(17-14*rebah),63-rebah*38,-5));
    // Lutut di perpotongan dua lingkaran, kutub menghadap atas dan ke luar.
    const d=tumit.clone().sub(pinggul), jarak=d.length(); d.normalize();
    const kutub=new V(s*.8,1,(1-k)*.48);
    kutub.addScaledVector(d,-kutub.dot(d)).normalize();
    const atas=(s>0?117:82)+k*4, bawah=(s>0?82:62)+k*6;
    const u=jepit((atas*atas-bawah*bawah+jarak*jarak)/(2*jarak),jarak*.24,jarak*.74);
    const lutut=pinggul.clone().addScaledVector(d,u).addScaledVector(kutub,Math.sqrt(Math.max(100,atas*atas-u*u))*(1-rebah*.67));
    this.ruas(b,pinggul,lutut); this.ruas(b+1,lutut,tumit); this.ruas(b+2,tumit,ujung);
  }

  pose(nama:string,t:number,dt:number,kedip=false) {
    this.T+=dt;
    const m=this.R.tulang, w=this.T, nafas=Math.sin(w*2.68);
    if(this.nama!==nama) {
      this.baur=this.nama && !(this.nama==="windup" && nama==="strike") ? 0 : 1;
      this.nama=nama;
      this.awal=this.terakhir;
      for(let i=0;i<6;i++) this.asal[i].copy(this.telapak[i]);
    }
    this.baur=Math.min(1,this.baur+dt/.16);
    const f=halus(this.baur), g=kendali(nama,t);
    for(const k of kunci) g[k]=this.awal[k]+(g[k]-this.awal[k])*f;
    this.terakhir=g;
    const {langkah,ancang,jepit,tutup,gertak,ketuk,lompatan,jongkok,sakit,rebah,singkap}=g;
    const y=4*nafas+5*langkah*langkah+82*lompatan+21*gertak-21*ancang-25*jongkok-35*rebah-4*sakit;
    m[T.badan].copy(geser(6*langkah,y,20*jepit-13*ancang-17*sakit))
      .multiply(putar(.018*nafas+.06*ancang-.044*jepit+.104*rebah,.029*langkah-.044*singkap,-.028*langkah+.07*sakit));
    const badan=m[T.badan];
    const goyang=.019*Math.sin(w*2.68-.86)+.042*langkah;
    m[T.guci].copy(badan).multiply(geser(0,106,-20)).multiply(putar(-.64+goyang+.096*jepit-.09*gertak-.069*sakit+.092*jongkok+.047*rebah,0,-.022*Math.sin(w*1.68)-.08*rebah));
    // Mulut guci ikut terguncang tetapi api tetap naik, bahkan saat guci condong.
    const sumber=new V(0,332,0).applyMatrix4(m[T.guci]);
    m[T.api].copy(putar(0,.55)).setPosition(sumber);
    m[T.kepala].copy(badan).multiply(geser(0,162,106)).multiply(putar(.062*singkap-.12*gertak,.125*singkap+.025*nafas)).multiply(geser(0,-162,-106));
    for (const [i,s] of sisi.entries()) {
      const kepala=m[T.kepala], a=T.lengan+i*4, besar=!i;
      const liat=.05*Math.sin(w*1.8+i*.46)+singkap*.125;
      m[T.mata+i].copy(kepala).multiply(geser(s*63,220+i*17,182)).multiply(putar(liat+rebah*.91+sakit*.24,0,-s*.055*nafas));
      m[T.sungut+i].copy(kepala).multiply(geser(s*21,238,206)).multiply(putar(.07*Math.cos(w*2.7-i*.45)+.2*jepit+.36*rebah,0,s*(.048*Math.sin(w*3+i*.62)+.095*ancang)));
      const angkat=(besar?1:.7)*(ancang*63+jepit*26+gertak*72-9*ketuk)+nafas*4+s*langkah*13;
      const lipat=rebah*(besar?42:43)+sakit*14+jongkok*17+12*lompatan;
      const bahu=new V(108*s,162,87).applyMatrix4(badan);
      const siku=new V(175*s,173+angkat*.61,125-35*ancang+43*jepit).applyMatrix4(badan);
      const tapak=new V(besar?-218:179,(besar?149:128)+angkat+singkap*(besar?16:-6)+lipat,(besar?188:208)-57*ancang+100*jepit).applyMatrix4(badan);
      const pergelangan=tapak.clone().add(new V(besar?22:5,6,-48));
      this.ruas(a,bahu,siku); this.ruas(a+1,siku,pergelangan);
      // Pergelangan menerjang lebih dulu, jari bawah menyusul lalu mengunci sekejap.
      const buka=.025*Math.sin(w*2.76+i)+.216*ancang-.205*tutup+.198*gertak-.34*ketuk+.09*singkap+.062*lompatan;
      m[a+2].copy(badan).setPosition(tapak).multiply(putar(.023*nafas-.37*ancang-.22*gertak+.133*jepit-.186*rebah-.048*jongkok-.126*lompatan, (besar?-.47:-.33)+.04*langkah+s*.17*ancang));
      if(!besar)m[a+2].scale(new V(.81,.81,.82));
      m[a+3].copy(m[a+2]).multiply(geser(0,-30,0)).multiply(putar(buka)).multiply(geser(0,30,0));
    }
    for(let i=0;i<6;i++){
      const tujuan=nama==="run"?langkahKumbara(i,t):new V(...TELAPAK[i]);
      this.telapak[i].lerpVectors(this.asal[i],tujuan,f);
      this.kaki(i,lompatan,rebah);
    }
    for(const tulang of m)tulang.premultiply(ukuran);
    this.kelopak+=Math.max(-dt*10,Math.min(dt*13,(kedip?1:0)-this.kelopak));
    this.R.angka.set(.51+.19*nafas+.33*gertak,.35+.6*jepit+.22*ancang,singkap*.24-this.kelopak,rebah);
    this.api.ubah(w,41*gertak-12*ancang+14*jepit-88*rebah,22*ancang+9*gertak-34*rebah,-21*langkah-26*jepit);
  }
}

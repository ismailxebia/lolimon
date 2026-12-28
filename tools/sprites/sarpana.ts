/** Sarpana. +Z ke arah mangsa. Derik, lilitan, leher dan kepala mengikuti satu tulang belakang. */
import { Sculpt, ap, add, sub, mul, dot, norm, clamp, ramp, euler, lerp, mix3, type Mat, type V3 } from "./sdf";
import { ANCANG, MELATA, PATUK, SABET } from "../../src/game/gerakSarpana";
import type { Model } from "./models";

const mats: Record<string, Mat> = {
  arang: { ramp: ramp("#221c23","#342c32","#44393e","#524449","#605355","#736362"), bias: -0.035 },
  sela: { ramp: ramp("#221b22","#29222a","#352b2f","#403538","#504043") },
  perut: { ramp: ramp("#63423a","#875f50","#ac8269","#c6a084","#dfbf94"), bias: 0.12 },
  ruas: { ramp: ramp("#49312f","#705048","#926d5a") },
  tanduk: { ramp: ramp("#281e24","#46353a","#685151","#947368","#bd9780"), tips:true },
  bilah: { ramp: ramp("#1e181d","#322a30","#554648","#70605e","#988277"), tips:true },
  derik: { ramp: ramp("#57382a","#96633f","#b98653","#d6a872","#ffdaa0") },
  bibir: { ramp: ramp("#0e0b14","#1a1018") },
  lidah: { ramp: ramp("#ac221b","#f54c25","#ff7c38"), emissive:0.39, tips:true },
  bisa: { ramp: ramp("#852c21","#ac3e21","#db4822","#f6652a"), emissive:0.23 },
  pijar: { ramp: ramp("#ff5a19","#ff942a","#ffd85f"), emissive:0.8 },
  gigi: { ramp: ramp("#bb8b70","#f5d2a1","#ffedcd") },
};

const dasar = { ayun:0, geleng:0, angkat:0, derik:0, tarik:0, sabet:false, frame:-1, fase:0, buka:0, lidah:0, bara:0, lari:0, jatuh:0, tunduk:0 };
type Pose = typeof dasar;
const PI = Math.PI, TAU = PI*2;
const sisi = [-1,1];

// Spline mulus melalui titik kendali, termasuk sambungan leher dan lilitan.
function lengkung(b:V3[], t:number): V3 {
  const i=Math.floor(t), u=t-i, ambil=(j:number) => b[clamp(i+j,0,b.length-1)];
  const a=ambil(-1), c=ambil(0), d=ambil(1), e=ambil(2);
  const ruas=(j:number) => c[j]+0.5*u*(d[j]-a[j]+u*(2*a[j]-5*c[j]+4*d[j]-e[j]+u*(3*(c[j]-d[j])+e[j]-a[j])));
  return [ruas(0),ruas(1),ruas(2)];
}

function kepala(s:Sculpt, p:Pose) {
  s.begin(0.09).ell([0,0,-0.085],[0.43,0.329,0.462],"arang");
  s.ell([0,-0.045,0.22],[0.336,0.217,0.398],"arang");
  s.box([0,-0.059,0.443],[0.221,0.139,0.196],0.115,"arang");
  // Rahang berengsel. Garis bibir berlanjut ke belakang pangkal taring.
  s.push([0,-0.127,-0.105],euler(p.buka*39));
  s.begin(0.04).ell([0,-0.102,0.307],[0.322,0.111,0.427],"perut");
  s.ell([0,-0.058,0.073],[0.35,0.127,0.239],"perut");
  s.begin(0.03).ell([0,-0.009,0.315],[0.375,0.052,0.456],"bibir");
  if(p.buka>0.19) s.begin(0.02).ell([0,0.038,0.42],[0.183,0.042,0.294],"lidah");
  s.pop();
  for(const d of sisi) {
    // Dua tanduk beruas melengkung ke belakang, pangkal diselubungi pelat kening.
    const jalur:V3[]=[[0.26,0.171,-0.145],[0.349,0.345,-0.264],[0.387,0.498,-0.324],[0.409,0.639,-0.359],[0.332,0.827,-0.478]];
    const r=[0.138,0.096,0.073,0.048,0.009];
    s.push([0,0,0],euler(0,0,-d*3));
    for(let j=0;j<4;j++) {
      const q=(i:number):V3 => [jalur[i][0]*d,jalur[i][1],jalur[i][2]];
      s.begin(0).cap(q(j),q(j+1),r[j],r[j+1]*0.82,"tanduk",([u])=>u<0.12 ? {mat:"sela"} : undefined);
    }
    s.pop();
    s.begin(0.02).tongue([0.306*d,0.068,0.134],[0.475*d,0.128,0.057],[0.534*d,0.143,-0.205],0.105,"bilah",4);
    s.begin(0.035).tongue([0.305*d,-0.047,0.129],[0.44*d,-0.018,-0.008],[0.572*d,-0.037,-0.166],0.088,"arang",4);
    s.begin(0).ell([0.303*d,0.042,0.253],[0.16,0.098,0.058],"bibir",euler(-12,d*49,d*25));
    s.begin(0.02).tongue([0.157*d,0.09,0.409],[0.371*d,0.187,0.187],[0.381*d,0.313,0.061],0.07,"bilah",4);
    s.stamp({
      at:[0.335*d,0.051,0.282],dir:[0.83*d,0.25,0.61],minFacing:0.14,center:true,emissive:0.89,
      pal:{ o:"#ff6713", a:"#ffbf20", i:"#fff9ad", x:"#200d15", r:"#b93210" },
      rows:["xx........","xxrxx.....","xroxoxxx..","xoaxiaorxx","xoaxiaaorx","xroxioorxx",".xxxxxxxx."].map(row => d===-1 ? row : row.split("").reverse().join("")),
      thin:[".xx.","xrox","xaix","xaix","xrox",".xx."],
    });
    s.begin(0).ell([0.137*d,0.033,0.597],[0.035,0.027,0.036],"bibir",euler(-23,d*19,0));
    if(p.buka>0.12) s.begin(0.014).tongue([0.184*d,-0.135,0.514],[0.202*d,-0.277,0.575],[0.162*d,-0.19-p.buka*0.342,0.436],0.063,"gigi",4,0.016);
  }
  // Pelat tengah menyempit hingga pangkal moncong.
  s.begin(0.024).tongue([0,0.259,-0.099],[0,0.274,0.227],[0,0.057,0.532],0.09,"bilah",5);
  if(p.lidah>0) {
    const ujung:V3=[0,-0.166-p.lidah*0.134,0.646+p.lidah*0.166];
    s.begin(0.013).cap([0,-0.148,0.589],[0,-0.17,0.724],0.031,0.023,"lidah");
    s.cap([0,-0.17,0.724],ujung,0.029,0.021,"lidah");
    for(const d of sisi) s.cap(ujung,[d*0.072,ujung[1]-0.094,ujung[2]+0.071],0.022,0.009,"lidah");
  }
}

/** Posisi istirahat. Akar ekor ada di ruas 0, sendi tengkuk di ruas 25. */
const diam: V3[] = [
  [1.494,1.031,0.512],[1.522,0.805,0.488],[1.68,0.472,0.391],
  [1.672,0.236,0.152],[1.56,0.158,-0.272],[1.273,0.183,-0.689],
  [0.796,0.208,-1.02],[0.334,0.211,-0.861],[0.076,0.254,-0.348],
  [0.147,0.272,0.092],[0.545,0.283,0.674],[1.055,0.29,0.568],
  [1.152,0.288,-0.231],[0.826,0.428,-0.539],[0.17,0.58,-0.823],
  [-0.486,0.302,-0.87],[-1.008,0.27,-0.55],[-1.135,0.262,0.017],
  [-0.91,0.25,0.602],[-0.423,0.246,0.839],[-0.041,0.264,0.913],
  [0.111,0.749,0.645],[0.044,1.309,0.213],[-0.058,1.938,-0.302],
  [-0.012,2.348,-0.121],[0.037,2.352,0.534],
];
const tulang = diam.map((q,i) => sub(q,diam[Math.max(0,i-1)]));
const rad = PI/180;
const halus = (u:number) => { const k=clamp(u); return k*k*(3-2*k); };

// Gelombang berangkat dari lilitan terluar. Kepala mundur lebih dulu setelah menggigit,
// sementara pangkal masih maju sedikit sebelum menarik lilitan pulang.
function ulur(frame:number, urut:number, sabet:boolean) {
  const { kena, jumlah } = sabet ? SABET : PATUK;
  const awal=urut*kena*0.26, akhir=kena*(1.07-urut*0.14);
  const lepas=kena*(1.25-0.21*urut);
  return halus((frame-awal)/(akhir-awal)) * (1-halus((frame-lepas)/(jumlah-1-lepas-urut*kena*0.22)));
}

/** Kinematika maju: putar tiap tulang terhadap induknya tanpa mengubah panjangnya. */
export function rangka(p:Pose): V3[] {
  const titik=diam.map(q => [...q] as V3);
  // Ekor bergerak dari kontak dengan tanah, tanpa menarik belitan penumpu.
  for(let i=2;i>=0;i--) {
    const putar = p.derik * (3-i)*2.2 + 6*p.lari*Math.sin(p.fase-i*0.6);
    titik[i]=sub(titik[i+1],ap(euler(0,0,putar),tulang[i+1]));
  }
  // Belitan dalam (3..14) tetap di tanah. Busur depan berputar keluar,
  // lalu ruas terakhir mulai mengangkat leher dari sisi kiri.
  const arah = [-46,-48,-10,5,26,55];
  for(let i=15;i<=20;i++) {
    const d=tulang[i], k=ulur(p.frame,(i-15)/10,p.sabet)*(p.sabet ? 0.52 : 1) + p.lari*0.32;
    const sudut=lerp(Math.atan2(d[0],d[2]),arah[i-15]*rad,k)
      + p.lari*0.24*Math.sin(p.fase-0.91*(i-15));
    const y=d[1]+(i===19 ? 0.062 : i===20 ? 0.19 : 0)*k;
    const r=Math.sqrt(dot(d,d)-y*y);
    titik[i]=add(titik[i-1],[Math.sin(sudut)*r,y,Math.cos(sudut)*r]);
  }
  // Sudut terhadap lantai dari pangkal sampai tengkuk. Sudut >90° menyimpan
  // lengkung S ke belakang. Saat lepas, rahang tetap sejajar arah mangsa.
  // Patuk pendek menyimpan S pada dada. Patuk kedua melepas seluruh lengkung.
  const siaga=[133,156,134,51,1], lurus=p.sabet ? [87,137,48,-27,-19] : [46,53,40,5,-16];
  for(let i=21;i<=25;i++) {
    const d=tulang[i], j=i-21, k=ulur(p.frame,(i-15)/10,p.sabet);
    const awal=lerp(Math.atan2(d[1],d[2]),siaga[j]*rad,p.tarik);
    let elevasi=lerp(awal,lurus[j]*rad,k);
    // Lekukan berjalan dari dada ke tengkuk. Jaga tinggi pandang saat S terbuka.
    elevasi+=rad*(p.sabet ? [10,-2,-16,-8,3] : [-24,6,22,-13,-9])[j]*Math.sin(PI*k);
    elevasi+=rad*(p.angkat*[0,1,-0.3,-1.2,0][j] + p.lari*[4,15,7,-17,1][j]);
    const sapuan=p.sabet ? Math.sin(PI*k)*[0.078,0.115,0.056,-0.018,-0.004][j] : 0;
    const x=lerp(d[0]+p.ayun*0.034,[0.098,0.078,0.042,0.017,0][j],k)+sapuan;
    const r=Math.sqrt(dot(d,d)-x*x);
    titik[i]=add(titik[i-1],[x,Math.sin(elevasi)*r,Math.cos(elevasi)*r]);
  }
  return titik;
}

function bentuk(p:Pose) {
  const s=new Sculpt();
  const j=p.jatuh, alur=rangka(p);
  if(j) for(let i=21;i<=25;i++) alur[i]=mix3(alur[i],[-0.15,0.41,0.21+(i-20)*0.156],j);
  const kepalaAt=alur[25];
  const tebal=[0.083,0.091,0.108,0.141,0.158,0.183,0.205,0.235,0.258,0.272,0.283,0.29,0.288,0.28,0.278,0.276,0.271,0.262,0.252,0.244,0.247,0.235,0.225,0.246,0.256,0.264];
  const r=(t:number) => lerp(tebal[Math.floor(t)],tebal[Math.ceil(t)],t%1);
  // Batas ventral mengikuti lengkung leher hingga ke bawah dagu.
  const perut=(t:number):V3 => {
    if(t<=19) return [0,-1,0];
    const delta = sub(lengkung(alur,t+0.24),lengkung(alur,t-0.24));
    const sudut = Math.atan2(delta[1],delta[2])*halus((t-19)/1.65);
    return [0,-Math.cos(sudut),Math.sin(sudut)];
  };
  s.begin(0.057);
  for(let a=0;a<25;a+=0.5) {
    const b=a+0.5, A=lengkung(alur,a), B=lengkung(alur,b);
    const pa=perut(a),pb=perut(b);
    s.cap(A,B,r(a),r(b),"arang",([u],_,n)=>{
      const t=a+0.5*u, v=dot(n,mix3(pa,pb,u));
      if(v>0.57) {
        const ruas=(t*3.18+0.36*v)%1;
        return {mat:ruas<0.16 ? "ruas":"perut"};
      }
      const lava=(t*1.01+0.037*Math.sin(19*v)+0.201*(1+v))%1;
      if(v< -0.058 && Math.abs(lava-0.5)<(0.115+0.048*p.bara)*(0.27-0.67*v))
        return {mat:p.bara>0.54 && Math.abs(lava-0.5)<0.071 ? "pijar" : "bisa"};
      // Sisik kecil bertumpuk, dua baris bersebelahan berselang setengah sisik.
      const baris=Math.acos(clamp(-v,-1,1))*5.7;
      const x=Math.abs((t*5.3+0.5*Math.floor(baris))%1-0.5), y=baris%1;
      return y<0.14+x*x*1.38 || (x>0.41 && y>0.53) ? {mat:"sela"} : {bias:y<0.62 ? 0.038 : -0.022};
    });
  }
  // Duri tumbuh dari punggung, melandai ke arah ekor. Sisakan ruang di dalam lilitan.
  for(let i=6.5;i<25;i+=i>20 ? 0.62 : 1) {
    if(i>12 && i<14) continue;
    const pos=lengkung(alur,i), arah=norm(sub(lengkung(alur,i-0.18),lengkung(alur,i+0.18)));
    const atas=mul(perut(i),-1);
    const h=(i>21 ? 0.236 : 0.186);
    const akar=add(pos,mul(atas,r(i)-0.025));
    const tengah=add(akar,add(mul(atas,h*0.69),mul(arah,h*0.17)));
    const ujung=add(akar,add(mul(atas,h),mul(arah,h*(i>20 ? 0.87 : 0.29))));
    s.begin(0.026).tongue(akar,tengah,ujung,h*0.35,"bilah",3);
    if (i>21 && i<24.1) for(const d of sisi) {
      const serong=add(mul(atas,0.79),[d*0.64,0,0]);
      const tengah=add(pos,mul(serong,0.297));
      s.begin(0.015).tongue(add(pos,mul(serong,0.18)),tengah,add(add(tengah,mul(arah,0.128)),mul(serong,0.074)),0.071,"bilah",3);
    }
  }
  s.push(alur[0],euler(3,0,-22+p.derik*9+8*p.lari*Math.sin(p.fase)));
  for(let i=0;i<6;i++) {
    const besar=0.143-i*0.013;
    s.begin(0).ell([0,i*0.11,0],[besar,0.093-i*0.004,besar],"derik",undefined,([,y])=>y < -0.33 ? {mat:"tanduk"} : undefined);
  }
  s.begin(0.02).cap([0,0.55,0],[0,0.659,0],0.055,0.009,"derik");
  s.pop();
  s.push(kepalaAt,euler(4+p.tunduk, p.geleng,-p.ayun*4-19*j));
  kepala(s,p);
  return s;
}

const klip = (name:string, fps:number, n:number, pose:(u:number,t:number)=>Partial<Pose>, loop=true) => ({
  name,fps,loop,frames:Array.from({length:n},(_,i)=>{
    const u=i/(loop ? n : n-1);
    return {...dasar,...pose(u,TAU*u)};
  }),
});
const siap=(k:number) => ({tarik:k, geleng:-4*k, derik:k, tunduk:5*k, buka:0.26*k,bara:k});
const anims=[
  klip("idle",6,12,(u,t)=>({
    ayun:Math.sin(t)*0.58, angkat:1.4*Math.sin(t*2), geleng:6*Math.sin(t),
    derik:Math.sin(t*2)*0.66, lidah:u>0 && u<0.49 ? 0.71+0.29*Math.cos(3*t) : 0,
  })),
  klip("windup",ANCANG.fps,ANCANG.jumlah,u=>siap(halus(u)),false),
  ...[PATUK,SABET].map(({klip:nama,fps,jumlah,kena})=>klip(nama,fps,jumlah,u=>{
    const f=Math.round(u*(jumlah-1)), sabet=nama===SABET.klip, k=ulur(f,1,sabet);
    const lepas=halus(f/kena), tutup=halus((f-kena+0.8)/2.6);
    return {
      ...siap(1-lepas), frame:f, sabet,
      buka:(0.26+0.74*halus(f/(kena*0.67)))*(1-tutup),
      derik:1-1.48*halus(u/0.43)+0.48*halus((u-0.43)/0.56),
      bara:1-halus((u-0.36)/0.48), tunduk:5*(1-lepas)+(sabet ? 5 : -12)*k+7*k*tutup,
      geleng:-4*(1-lepas)+(sabet ? 18*Math.sin(k*PI) : 0),
    };
  },false)),
  klip("roar",9,7,(u,t)=>{
    const k=Math.sin(u*PI)**2;
    return {tunduk:-17*k,buka:k,angkat:-1.5*k,derik:Math.sin(t*2),bara:k,tarik:k*0.21};
  }),
  klip("run",MELATA.fps,MELATA.jumlah,(u,t)=>({lari:Math.sin(u*PI)**2,fase:t,derik:Math.sin(t),ayun:Math.sin(t),tunduk:4*Math.sin(t)})),
  klip("hurt",12,3,u=>({...siap(1-u),ayun:u-1,tunduk:-27*(1-u)}),false),
  klip("faint",10,4,u=>({jatuh:halus(u),tunduk:6*u}),false),
];
export const sarpana:Model={
  name:"sarpana",w:176,h:188,ox:88,oy:142,ppu:78,besar:0.53,dirs:16,
  lebar:{strike:{w:282,z:1.8},sabet:{w:202,z:0.92}},
  pitch:19,edge:0.085,mats,anims,build:bentuk,
};

/** Kumbara. +Z ke muka. Ukuran pahatan memakai satuan gambar konsep,
 * 312 satuan untuk satu satuan arena. Pusat di lantai, tepat di bawah guci. */
import { Jaring, jumlah, satuan, silang, type Info, type V3 } from "./satwa";
import { M, P } from "./kumbaraCat";

export const T = { badan: 0, guci: 1, kepala: 2, mata: 3, sungut: 5, lengan: 7, kaki: 15, api: 33, jumlah: 34 };
export const sisi = [-1, 1] as const;
export const info = (bahan: number, bagian: number, pola = 0, geser = 0): Info => ({ bahan, bagian, pola, geser });
const putaran = Math.PI * 2;

function sambung(j: Jaring, awal: number, n: number) {
  for (let i = awal; i < awal + n; i++) j.idx.push(i, i + 1, i + n + 1, i + 1, i + n + 2, i + n + 1);
}

/** Penampang elips sepanjang kurva. Sumbu kedua mengikuti arah tekuk sendi. */
type Ruas = [number,number,number,number,number?];
function ruas(j: Jaring, t: number, bahan: Info, p: Ruas[], acuan: V3 = [1,0,0], n = 12) {
  const q: V3[] = p.map(([x,y,z]) => [x,y,z]);
  for (let i = 0; i < p.length; i++) {
    const arah = satuan(jumlah(q[Math.min(i+1,p.length-1)],q[Math.max(i-1,0)],-1));
    const b = satuan(silang(arah, acuan)), a = silang(b,arah);
    const w = p[i][3], h = p[i][4] ?? w, start = j.banyak;
    for (let k = 0; k <= n; k++) {
      const f = k / n * putaran, u = Math.cos(f), v = Math.sin(f);
      const titik = jumlah(jumlah(q[i],a,w*u),b,h*v);
      let normal = satuan(jumlah([a[0]*u*h,a[1]*u*h,a[2]*u*h],b,v*w));
      if (!i || i === p.length-1) normal = satuan(jumlah(normal,arah,i ? .55 : -.55));
      j.titik(titik,normal,u,i/(p.length-1),bahan,t);
    }
    if (i) sambung(j,start-n-1,n);
  }
}

/** Guci berlubang, bibir luar dan dalam, bahu berukir, lis bawah melengkung
 * di atas kepala. Nomor bidang dipisah di sambungan agar selebar satu piksel. */
function guci(j: Jaring) {
  const profil: [number, number, number, number, number][] = [
    [12,1,M.arang,0,-1],[13,129,M.arang,0,0],[28,148,M.besi,0,0],
    [36,176,M.kuningan,1,-.6],[47,185,M.kuningan,1,.5],[56,182,M.liat,1,-.65],
    [91,193,M.liat,1,0],[130,194,M.liat,1,0],[155,190,M.liat,1,0],
    [157,195,M.kuningan,1,0],[167,195,M.kuningan,1,.55],[169,189,M.kuningan,2,0],
    [201,184,M.kuningan,2,0],[231,171,M.kuningan,2,0],[233,174,M.kuningan,1,.65],
    [242,170,M.kuningan,1,.4],[246,164,M.liat,3,0],[255,143,M.liat,3,0],
    [277,129,M.liat,3,0],[306,126,M.liat,3,0],[317,133,M.liat,3,-.5],
    [319,141,M.kuningan,1,.4],[328,146,M.kuningan,1,.85],[337,143,M.kuningan,1,.85],
    [341,135,M.kuningan,1,1.25],[341,117,M.liat,0,-.7],[321,111,M.bara,7,0],[312,1,M.bara,7,0]
  ];
  const n = 80;
  function titik(k: number, a: number): V3 {
    const [y,r] = profil[k], depan = Math.pow(Math.max(0, Math.cos(a)),6);
    return [Math.sin(a)*r, y + depan * 107 * Math.max(0, 1-y/161), Math.cos(a)*r];
  }
  for(let k=0;k<profil.length-1;k++){
    const [y,,m,pola,tebal]=profil[k], bagian=y<36?4:y<56?5:y<156?6:y<168?7:y<232?8:y<246?9:y<319?10:11;
    const awal = j.banyak;
    for (const i of [k,k+1]) for(let t=0;t<=n;t++) {
      const a=(t/n-.5)*putaran, tegak=jumlah(titik(k+1,a),titik(k,a),-1), kanan=jumlah(titik(i,a+.002),titik(i,a-.002),-1);
      j.titik(titik(i,a),satuan(silang(tegak,kanan)),a,profil[i][0],info(m,bagian,pola,tebal),T.guci);
    }
    sambung(j,awal,n);
  }
}

function kepala(j: Jaring) {
  j.elips([0,156,18],[171,88,155],info(M.arang,1),T.badan);
  j.elips([0,103,78],[131,42,112],info(M.liat,2,0,.28),T.badan);
  j.elips([0,171,134],[117,67,79],info(M.arang,12),T.kepala);
  // Pelindung dahi dan lipatan karapas.
  j.elips([0,222,123],[134,31,73],info(M.besi,13,0,-1.05),T.kepala);
  j.elips([0,218,198],[55,23,32],info(M.besi,13,0,.85),T.kepala);
  for(const [i,s] of sisi.entries()){
    j.elips([s*70,202,171],[45,29,47],info(M.batu,14+i,0,.4),T.kepala);
    j.elips([s*22,174,213],[19,27,20],info(M.besi,16+i,0,.77),T.kepala);
    ruas(j,T.kepala,info(M.besi,18+i,0,-.12),[[s*56,162,185,18],[s*58,148,210,19],[s*49,128,222,14],[s*31,112,233,2]]);
    // Tangkai mata berpangkal di cekungan, dengan kelopak perunggu.
    const mata = T.mata+i;
    j.elips([0,0,0],[22,16,23],info(M.arang,20+i),mata,16,10);
    ruas(j,mata,info(M.arang,22+i,0,2.35),[[0,0,0,17],[s*9,18,5,15],[s*20,49,9,14],[s*26,70,11,21]]);
    j.elips([s*26,66,11],[27,27,26],info(M.bara,24+i,0,1.4),mata,20,14);
    j.elips([s*27,83,17],[26,39,27],info(M.nila,26+i,P.mata),mata,26,18);
    // Sungut pipih dengan tiga takik api pada kedua tepinya.
    const t=T.sungut+i, C=info(M.bara,28+i,P.bulu);
    ruas(j,t,info(M.arang,28+i,0,2.14),[[0,-11,0,8],[s*4,43,7,7],[s*12,82,10,6],[s*21,113,8,5]]);
    ruas(j,t,C,[[s*11,79,10,3],[s*24,120,7,13,8],[s*54,165,2,20,12],[s*64,209,-5,16,9],[s*67,231,-18,10,5],[s*68,260,-48,1]]);
    for(let q=0;q<3;q++){
      const a=101+q*35, x=20+q*17;
      ruas(j,t,C,[[s*x,a,8-q*6,6],[s*(x+19),a+23,3-q*6,12,7],[s*(x+57-5*q),a+46,2-q*5,1]]);
    }
    for (let q=0;q<2;q++) {
      const x=34+q*22, a=119+q*32;
      ruas(j,t,C,[[s*x,a,6,7],[s*(x-3),a+29,5,13,9],[s*(x-22),a+56,2,1]]);
    }
  }
}

/** Capit dalam koordinat engsel. Jari bawah berputar sendiri dari pangkal;
 * sisi besar bergerigi, sisi kecil lebih melengkung dan berujung rapat. */
function capit(j:Jaring, i:number) {
  const a = T.lengan + i*4, besar=i===0, b=40+i*6;
  ruas(j,a, info(M.batu,b,P.ruas),[[0,0,0,26],[0,0,22,34],[0,0,75,28],[0,0,100,31]]);
  ruas(j,a+1,info(M.besi,b+1,P.ruas,.45),[[0,0,0,32],[0,0,17,37],[0,0,25,26],[0,0,83,35],[0,0,100,24]]);
  const c=info(M.besi,b+2,P.capit,besar?.57:0);
  j.elips([0,0,0],[65,77,80],c,a+2,28,20);
  ruas(j,a+2,c,[[0,5,-6,50,57],[0,25,42,61,49],[0,27,87,52,43],[0,5,126,38,34],[0,-32,158,26,25],[0,-68,171,13],[0,-92,169,2]]);
  ruas(j,a+3,info(M.besi,b+3,P.capit,-.18),[[0,-27,-8,39,40],[0,-54,16,45,43],[0,-95,48,38,27],[0,-113,81,30,18],[0,-119,114,17,11],[0,-115,148,2]]);
  if (besar) {
    const feu=info(M.bara,b+4,P.bara);
    ruas(j,a+2,feu,[[0,47,18,5],[0,71,45,35,12],[0,67,81,29,10],[0,39,118,2]]);
    ruas(j,a+3,feu,[[0,-29,21,38,14],[0,-72,53,38,16],[0,-97,87,26,11],[0,-109,126,2]]);
    for (let k=0;k<3;k++) {
      const z=71+k*28, y=-12-k*k*5;
      ruas(j,a+2,feu,[[0,y+12,z,24],[0,y-8,z,18],[0,y-29,z-4,1]], [1,0,0],7);
      ruas(j,a+3,feu,[[0,-68-k*16,z-21,16],[0,-47-k*16,z-16,2]], [1,0,0],7);
    }
  }
}

export function kerangka() {
  const j=new Jaring();
  guci(j); kepala(j);
  for (let i=0;i<2;i++) capit(j,i);
  for (let i=0;i<6;i++) {
    const t=T.kaki+i*3, b=60+i*3, g=(i<3?-.58:0)+(i%3===2?-.62:0);
    ruas(j,t,info(M.batu,b,P.ruas,g),[[0,0,0,13],[0,0,15,22],[0,0,69,17],[0,0,90,21],[0,0,100,14]],[1,0,0],9);
    ruas(j,t+1,info(M.besi,b+1,P.ruas,g),[[0,0,0,16],[0,0,12,21],[0,0,69,17],[0,0,88,20],[0,0,100,13]],[1,0,0],9);
    ruas(j,t+2,info(M.besi,b+2,0,g),[[0,0,0,16],[0,0,21,17],[0,5,67,11],[0,0,100,1.8]],[1,0,0],9);
  }
  return j.geometri();
}

import { Jaring } from "./satwa";
import { M, P } from "./kumbaraCat";
import { info, T } from "./kumbaraBentuk";

// Pusat, kedua jari-jari dan suhu tiap penampang. Sumbu Y mengarah ke atas.
// Semua pusaran berbagi medan panas di shader supaya bagian yang tumpang
// tindih membentuk satu nyala, termasuk saat dilihat dari belakang.
type Cincin = [x:number,y:number,z:number,lebar:number,dalam:number,panas:number];
const TAU=2*Math.PI;

export function nyala() {
  const j=new Jaring(), n=18;
  const baris:{mulai:number; tinggi:number; indeks:number}[]=[];
  function lidah(indeks:number, bentuk:Cincin[]) {
    const capit=indeks===6, tulang=capit?T.lengan+2:T.api;
    const bahan=info(capit?M.bara:M.api,90+indeks,P.lidah);
    const pangkal=j.banyak;
    for(const [x,y,z,rx,rz,panas] of bentuk){
      const tinggi=capit?(y-60)/117:y/217;
      const mulai=j.banyak;
      baris.push({mulai,tinggi:Math.max(0,tinggi),indeks});
      for(let i=0;i<=n;i++){
        const a=TAU*i/n, s=Math.sin(a), c=Math.cos(a);
        j.titik([x+s*rx,y,z+c*rz],[s,.08,c],tinggi,panas,bahan,tulang);
        const p=mulai+i;
        if(mulai!==pangkal && i<n) j.idx.push(p-n-1,p-n,p,p,p-n,p+1);
      }
    }
  }

  // Ekor besar melipat ke kiri, baru membalik di ujung. Sisakan celah
  // langit di kedua sisinya, dengan dua jilatan yang menggulung ke dalam.
  lidah(0,[
    [0,-48,0,85,81,1.25],[0,-14,0,109,94,1.16],[2,20,0,108,91,1.13],
    [6,51,0,82,75,1.02],[16,76,0,57,53,.82],[35,95,0,44,39,.68],
    [62,112,0,54,40,.59],[84,126,0,39,30,.48],[91,140,0,30,25,.37],
    [85,152,0,24,22,.38],[73,164,1,21,19,.32],[68,176,2,15,15,.31],
    [69,187,4,15,12,.29],[78,198,6,12,9,.25],[91,207,9,8,6,.19],[111,215,13,.5,.5,.1],
  ]);
  lidah(1,[[-31,7,19,63,50,1.04],[-35,56,16,44,39,.82],[-19,85,9,35,31,.58],
    [-12,103,6,21,24,.44],[-18,116,3,14,16,.36],[-4,129,6,18,13,.27],[26,137,8,1,1,.11]]);
  lidah(2,[[-44,-8,-11,50,46,1.02],[-69,37,-12,44,36,.8],[-81,62,-9,29,23,.6],
    [-84,81,-2,24,19,.39],[-73,98,2,16,13,.26],[-53,115,10,.5,.5,.1]]);
  lidah(3,[[64,-38,6,39,42,.9],[82,-12,5,47,46,.86],[88,14,6,40,42,.69],
    [103,35,7,34,28,.65],[117,48,10,17,18,.34],[121,65,10,10,10,.23],[114,85,14,.5,.5,.07]]);
  lidah(4,[[78,-35,3,25,22,.83],[108,-10,2,29,25,.61],[122,2,0,22,18,.46],
    [132,13,1,13,12,.27],[143,27,1,.5,.5,.05]]);
  lidah(5,[[-11,-9,-47,52,46,1.19],[3,38,-63,45,35,.97],[14,79,-75,29,23,.63],
    [7,102,-83,18,16,.39],[10,118,-76,11,9,.26],[26,131,-58,.5,.5,.08]]);
  // Unjuk api jingga naik dari belahan capit. Pangkal dikunci pada engsel atas.
  lidah(6,[[0,40,91,14,10,.85],[0,55,87,30,31,.97],[0,70,77,34,39,1.05],[0,86,80,26,32,.88],
    [0,104,97,23,22,.66],[1,117,100,17,18,.53],[4,128,91,14,15,.54],
    [6,139,74,10,10,.41],[6,149,64,8,9,.32],[4,161,59,6,6,.25],[1,177,74,1,1,.12]]);

  // Pecahan nyala meruncing, berputar dan habis di udara.
  const mula=j.banyak, jumlah=12, segi=7;
  const bentuk=[[0,-1,0],[0,-.56,.85],[.31,-.12,1],[.85,.46,.61],[.77,1.12,0]];
  for(let s=0;s<jumlah;s++){
    const bahan=info(s<6?M.api:M.bara,104+s,P.percik);
    for(let h=0;h<bentuk.length;h++){
      const [x,y,r]=bentuk[h];
      for(let i=0;i<=segi;i++){
        const a=TAU*i/segi, z=Math.cos(a), b=Math.sin(a);
        const p=j.titik([x+r*b,y,r*z],[b,.2,z],y,r,bahan,s<8?T.api:T.lengan+2);
        if(h && i<segi)j.idx.push(p-segi-1,p-segi,p,p,p-segi,p+1);
      }
    }
  }
  const geo=j.geometri(true), attr=geo.attributes.position;
  function ubah(waktu:number,tinggi:number,capit:number,angin:number) {
    for(const {mulai,tinggi:h,indeks:k} of baris){
      const api=k!==6, a=Math.min(1,h*1.64), w=4.9*waktu-h*8+k*1.17;
      const dx=a*(api?9:5)*(Math.sin(w)+.43*Math.sin(1.62*w)) + h*angin;
      const dy=h*(9*Math.sin(waktu*3.75+k)+6*Math.sin(waktu*5.12-4*h)+(api?tinggi:capit));
      const dz=a*(api?9:13)*Math.sin(.84*w+.24*k);
      const lebar=1+.061*a*Math.cos(w*1.2);
      for(let i=mulai;i<=mulai+n;i++){
        const x=j.p[3*i], y=j.p[3*i+1], z=j.p[3*i+2];
        const lekuk=api ? 0 : Math.min(1, Math.max(0,(107-y)/42))*(75-z)*.38;
        attr.setXYZ(i,x*lebar+dx,y+dy+lekuk,z+dz);
      }
    }
    const ukuran=(segi+1)*bentuk.length;
    for(let s=0;s<jumlah;s++) {
      const api=s<8, a=(waktu*(api?.57:.87)+s*.38197)%1, sudut=s*2.39;
      const r=api?86+78*a:25+31*a;
      const l=(api?(s%2===0?13:7):5.7)*Math.sin(Math.PI*a)**.76;
      const x=Math.cos(sudut)*r+17*Math.sin(6*a+s)+a*angin;
      const y=api?35+a*(214+tinggi):77+a*(126+capit), z=Math.sin(sudut)*r+(api?0:71);
      for(let i=mula+s*ukuran;i<mula+(s+1)*ukuran;i++){
        attr.setXYZ(i,x+l*j.p[3*i],y+l*1.68*j.p[3*i+1],z+l*j.p[3*i+2]);
      }
    }
    attr.needsUpdate=true;
  }
  return {geo,ubah};
}

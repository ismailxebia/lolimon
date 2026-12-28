import type { Karakter, Tempelan } from "../templat";

type Ruas = Tempelan["ruas"];
export const SANDARAN_TAS: [number,number,number] = [-13.28,48.5,9.04];

// Pusat batu di ruang tongkat, termasuk pemendekan pucuk kayu di wujud Rimba.
const barisPucuk = (r:number) => 38+(r-38)*.87;
export const MATA_TONGKAT = {
  resi: [1.3,29.23,1.17],
  rimba: [1.12,barisPucuk(11.16),.1],
} as const;

/** Ujung selempang dijahit di dua sisi kantong. Lintasan melewati
 * punggung dan bahu kiri, kemudian melengkung ke tangan kanan. */
export function tasWana(rimba:boolean): Tempelan[] {
  const x=rimba?-13.9:-13.3, z=rimba?7.45:5.9, atas=rimba?46.45:48.5, hadap=-34;
  const tas:Tempelan[]=[];
  const a=hadap*Math.PI/180;
  const titik=(dx:number,dy:number,dz:number,j:number): Ruas[number] =>
    [x+Math.cos(a)*dx+Math.sin(a)*dz,atas+dy,z-Math.sin(a)*dx+Math.cos(a)*dz,j];
  const ujung = titik(4,-.65,.45,1);
  const depan:Ruas=[
    [5.6,24.5,0,1],[5.7,25.4,3,1],[5.3,27.4,5.2,1],[4.6,30,6.6,1],
    [3.6,32,7.1,1],[2.1,34.5,7.5,1],[.1,37,7.85,1],[-2,39.6,8.1,1],
    [-4.4,42,8.13,1],[-7.1,44.1,8.37,1],[-8.8,45.4,8.55,1],ujung,titik(3.55,1.1,.23,1),
  ];
  const belakang:Ruas=[
    [5.6,24.5,0,1],[5.3,25,-3.4,1],[4.3,26.6,-6.1,1],[2.5,29.4,-7.7,1],
    [.2,32.4,-8.1,1],[-2.4,35.4,-8.4,1],[-5.8,39,-7.95,1],[-8.7,42,-6.6,1],
    [-9.38,44,-4.4,1],[-9.94,atas-2,-1,1],[-11.26,atas-.9,2.44,1],
    titik(-2.56,.18,-1.64,1),titik(-3.16,1.72,-1.45,1),
  ];
  for(const jalur of [depan,belakang]) {
    const arah=jalur===depan?1:-1;
    // Satu permukaan utuh agar warna selempang stabil saat badan berputar.
    const ruas:Ruas=jalur.map(([x,r,z])=>{
      const jarak = Math.abs(z)>2 && r<45 ? (rimba && r<43 ? 1.41 : .48) : 0;
      return [x,r,z+arah*jarak,1.08];
    });
    tas.push({tulang:"dada",huruf:"A",ruas,lekat:{jarak:1},alir:true,garis:false});
  }
  // Dua belahan kulit dijahit melengkung. Sisi bawah menggembung
  // sedikit karena isi tas, lalu menyempit lagi di dasar.
  const kulit = (huruf:string,maju:number,tebal:number,profil:number[][]) =>
    tas.push({tulang:"panggul",huruf,putar:hadap,lekat:{baris:atas},siku:.82,
      skala:[1,.24,tebal],garis:huruf!=="A",ruas:profil.map(([dy,j])=>titik(0,dy,maju,j))});
  kulit("H",-.2,.54,[[.32,3.8],[1.6,4.9],[6.2,5.39],[8.4,4.96],[10.5,3.9],[11.34,1.86]]);
  kulit("B",.42,.55,[[.42,3.7],[2.5,4.9],[6.52,5.1],[8.1,4.78],[9.84,3.56],[10.63,1.73]]);
  kulit("G",1.34,.6,[[.3,3.86],[1.7,4.94],[3.64,4.45],[4.84,3.28],[5.61,1.7]]);
  kulit("A",1.86,.57,[[.04,3.72],[1.2,4.78],[2.97,4.42],[4.1,3.38],[4.84,2.16]]);
  const tanda=(huruf:string,dx:number,dy:number,maju:number,j:number) => tas.push({
    tulang:"panggul",huruf,lekat:{baris:atas},putar:hadap,skala:[1,1,.64],garis:false,
    ruas:[titik(dx,dy,maju,j)],
  });
  tanda("H",0,3.7,4.31,1.24);
  tanda("J",0,3.7,5.12,.68);
  for(const sd of [-1,1]) {
    tanda("B",sd*2.89,3.58,3.43,.57);
    tanda("H",sd*3.9,1.18,3.16,.57);
  }
  tanda("A",-2.5,7.6,2.73,.73);
  tanda("A",-1.5,8.35,2.67,.65);
  return tas;
}
/** Satu lintasan untuk tiap helai, sulur atau cabang. Akar dan jari
 * mengikuti telapak masing-masing, bukan titik tetap di ruang layar. */
export function hiasWana(rimba: boolean): Tempelan[] {
  const hasil: Tempelan[] = [];
  const di = (tulang: Tempelan["tulang"], opsi: Partial<Tempelan> = {}) =>
    (huruf: string, ruas: Ruas, tambahan: Partial<Tempelan> = {}) =>
      hasil.push({ tulang, huruf, ruas, alir:true, ...opsi, ...tambahan });

  const rambut = di("kepala",{rambut:true}), kepala = di("kepala");
  rambut("h", [[-1.4,13,-10.1,2.5]], {siku:.65});
  rambut("h", [[-2,13,-10.6,1.1],[-6.7,16,-11.6,2],[-9,19.4,-12,1.5],[-12.4,22,-11.8,.56]], {ayun:.7,skala:[1,1,.52]});
  rambut("j", [[-3,13,-10.7,.8],[-8.1,15,-11,1.5],[-12,18,-10,.55]], {ayun:.5,skala:[1,1,.6]});
  // Rambut putih di tengkuk dan pelipis, terpisah dari simpul kain.
  for (const x of [-5,-2,1,4,6]) {
    const z = -9.1 + Math.abs(x)*.45, panjang = rimba ? 5 : 0;
    rambut("E", [[x,15,z,2.2],[x*.97,20,z-1,2.6],[x*1.2,23,z-1.8,2],[x*1.44,25+panjang-Math.abs(x)*.3,z-2.1,.34]], {ayun:.64});
  }
  rambut("C", [[-7.4,12.9,4,1.1],[-7.4,14,4.7,1.1],[-7.5,18,4.3,.9],[-6.2,21,5.4,1.3],[-3.4,23.4,7,1.2]], {kembar:true});
  // Kumis mengapit mulut. Baris bibir tidak tertutup saat bicara.
  kepala("C", [[0,19.9,10.3,.91],[2.2,20.2,10,1.04],[3.2,21,9.5,.98],[3.8,22.4,9.1,.6]], {kembar:true,garis:false});
  const panjang = rimba ? 7.8 : 0;
  kepala("E", [[0,23.4,7.6,3.4],[0,25.5,7.9,3.28],[0,28+panjang,8.3,.56]], {skala:[1.28,.46,.78]});
  kepala("C", [[-5.7,20.8,6.3,1],[-4,23.5,7.7,1.8],[-2.8,25.5,8.6,1.4],[-1.5,27+panjang*.8,9,.32]], {kembar:true,garis:false});
  kepala("C", [[0,22.6,9.6,1.4],[.1,25.7,10,2.2],[.6,28+panjang,9,.56]], {garis:false,skala:[1,.75,.75],ayun:.2});
  if (rimba) {
    kepala("E", [[-4,22.4,8.5,1.4],[-3.8,26.8,8.7,1.72],[-2.4,32,9.2,.5]], {kembar:true,garis:false,ayun:.26});
    kepala("C",[[-1.4,23.8,9.8,.93],[-1.8,28.6,10.76,1.2],[-1.1,33,10.2,.53]],{garis:false,ayun:.25});
    rambut("C",[[-8.3,13,-2,1.4],[-9,17,-3,1.95],[-10,20.7,-4,1.58],[-13.6,23.7,-3,.56]],{kembar:true,ayun:.51});
    rambut("E",[[-8.7,15,-2,1.38],[-9.4,20,-1,2.04],[-10.5,23,-1,1.45],[-9.8,28,1,.34]],{kembar:true,ayun:.62});
    rambut("C", [[-7,16,-5.7,1.8],[-8,20,-6,2],[-9.4,23.5,-4,.96],[-9,28,-4,.27]], {kembar:true,ayun:.62});
  }
  // Ikat pinggang kain dan simpulnya, di bawah lintasan selempang.
  const sabuk=di("dada",{lekat:{baris:43},garis:false});
  for(const [r,z,h] of [[41.7,7.25,"H"],[42.7,7.35,"N"],[44,7.24,"m"]] as const) {
    sabuk(h,[[-4.1,r-.52,z-.25,.85],[0,r,z,.86],[4.6,r-.51,z-.43,.83]]);
  }
  if (rimba) {
    sabuk("V",[[.6,42.2,8,1.38],[2,43.5,8.3,1.48]]);
    di("dada",{lekat:{baris:47},ayun:.62})("N",[[1,44.3,8,1.34],[1.8,51.3,8.6,1.58],[1.58,56.6,8.6,1.26]], {skala:[1,.45,.51]});
    const kelim=di("panggul",{ayun:.57,lekat:{baris:62}});
    kelim("n",[[-10,52,2,2.7],[-12,58,2.4,2.4],[-15,63.5,4,.47]]);
    kelim("N",[[-8,55,6,2.44],[-8,60,7.1,2.48],[-11,64.7,8,.42]], {skala:[1.22,1,.56],garis:false});
    kelim("z",[[-7,55,7.2,.76],[-8.1,60,8.62,.94],[-10.3,63.2,8.7,.41]],{garis:false});
    kelim("n",[[-5,56,8.6,1.3],[-4.6,62,9.2,1.68],[-3.6,68.8,9,.34]],{garis:false});
    kelim("n",[[11,53,4,2.1],[13.6,56,3,1.65],[16,61.2,4,.42]]);
    const siku=di("atasR",{kembar:true});
    siku("N",[[-14,32,3,2],[-16.3,35,2,1.55],[-18,38,1,.28]]);
    siku("n",[[-13,36,-3,1.9],[-14.4,38.4,-3.7,1.54],[-15.5,41,-4,.44]]);
    siku("n",[[-10,36,3,1.6],[-10.3,39,3.46,1.44],[-9.5,42,4,.42]]);
  }
  // Jahitan dan deret lipatan pendek di atas siku.
  const bahuKain = di("atasR",{kembar:true,garis:false});
  bahuKain("n", [[-10,30,-2,.66],[-12,32,-2.5,.86],[-13,35,-1.9,.64]]);
  bahuKain("m", [[-12,37,2.3,.64],[-13,38,.6,.84],[-13.4,38.2,-1,.38]]);
  bahuKain("z", [[-11.8,35.9,2.5,.57],[-13,36.9,1,.6],[-13.6,37,-1,.34]]);
  // Serat dan buku kayu. Pusat kepalan ada di baris 42, ujung di 81.5.
  const tongkat = di("alat");
  tongkat("L", [[-1.7,80.1,0,1.39],[-1.35,70,0,1.6],[-2.35,61,-.5,1.68],[-.4,55,.2,1.78],[0,45,0,1.52],[0,39,0,1.52],[-1.4,34,.25,1.8],[.5,32,.4,1.84],[1.6,30,0,2.36],[1,28.6,0,1.81]]);
  tongkat("V", [[-1,34,0,1.25],[-.2,31.2,-.4,1],[1.6,29,-.3,1.4]]);
  if (!rimba) {
    // Pada tongkat tua, yang terlihat hanya mata batu kecil di antara kayu.
    const [x,r,z] = MATA_TONGKAT.resi;
    tongkat("V", [[x-2,r+2,.5,1],[x-1.9,r-.4,.3,.87],[x-.31,r-2.1,.2,.69]]);
    tongkat("Y", [[x+.63,r-2.25,z,.43],[x+.44,r-.26,z,1.72],[x-.16,r+.63,z,1.69],[x-.82,r+1.91,z,.47]], {garis:false});
    tongkat("A", [[x-1.21,r+1.08,1.91,.64],[x,r+1.75,2,.77],[x+1.4,r+.98,1.87,.49]], {garis:false});
  }
  // Jari kiri membungkus tongkat dari sisi luar. Pangkal lebih tebal
  // dari ujungnya. Alur gelap di bawah tiap buku terbaca dari samping.
  const buku = rimba ? 1.12 : 1;
  for (const [i,r] of [40.3,42.1,43.81].entries()) {
    const x = 2.56-.26*i, ujung = -1.24+.18*i;
    tongkat("g", [[x+.64,r+.43,.47,.75],[x,r+.58,2.7,1],[.26,r+.76,3.64,.79],[ujung,r+.91,3.12,.71]], {garis:false});
    tongkat("s", [[x+.33,r,0,.92],[x+.41,r-.15,1.31,buku],[x-.14,r-.26,2.91,buku],
      [.31,r-.05,3.61,buku*.87],[ujung,r+.3,3.17,.74]], {garis:false});
  }
  tongkat("S", [[-2.25,42,1,1.22],[-2.54,40.8,2.12,1.54],[-1.95,40.21,3.04,1.22],[-1.12,41.16,3.58,.99]], {garis:false});
  tongkat("s", [[-2.66,40.22,2.16,.9],[-1.96,39.81,3.06,.96],[-1.39,40.82,3.9,.8]], {garis:false});
  if (!rimba) {
    for (const sd of [-1,1]) {
      const x=sd*4.93, z=sd<0?-2.18:.27;
      const sandal=di(sd<0?"telapakR":"telapakL",{garis:false});
      sandal("b",[[x-2.6,77.3,z+2,.79],[x,76.8,z+2.5,.91],[x+2.6,77.3,z+2,.79]]);
      sandal("B",[[x-.56,77,z+2.93,.66],[x+.84,77.15,z+3,.6]]);
    }
    return hasil;
  }

  // Lesung mata, ujung telinga dan cabang yang menyibak ikat kepala.
  kepala("L", [[-7.5,16,2,2],[-9.9,15,1.7,1.35],[-13.8,12.1,1.7,.46]], {kembar:true,skala:[1,1,.7]});
  kepala("H", [[-8,16,3.3,.68],[-11.9,13.7,2.6,.58]], {kembar:true,garis:false});
  kepala("V", [[-7.4,8,4,1.6],[-11,6,3,1.15],[-14,4.2,2.5,1.34],[-15.2,1.5,3,.65],[-16.9,.1,2,.35]]);
  kepala("L", [[-13.7,4.4,2.5,.87],[-17,5,3,.76],[-19,3.6,2.9,.32]]);
  kepala("M", [[-15.6,1.5,3,.56],[-17.4,.3,3.1,1.46],[-19.8,-1,3,.36]],{skala:[1,.77,.7]});
  kepala("O", [[-16,4.8,3,.74],[-17.2,6.4,4,1.28],[-19,7.1,4.4,.32]]);
  kepala("M", [[-10.3,6.6,3.3,.55],[-10.2,3.1,3,.4],[-9.8,1.6,3,.86]]);
  kepala("L", [[5,8,7.1,1.46],[6.3,5.7,7.8,1.31],[6,2.3,7.8,1.16],[4,.5,7.2,.84],[4.5,-2.7,7,.48]]);
  kepala("O", [[-8,8.1,5,.72],[-5,8.6,8.2,.64],[-2.2,7,10,.58],[-1.2,4.6,9,.3]],{garis:false});

  const bahu = di("dada",{kembar:true});
  bahu("V", [[-8.5,29,-.8,1.9],[-13,25,-1.4,1.38],[-15,21,-2,1],[-18.6,19,-1,.46]]);
  bahu("V", [[-13,25,-1,1.2],[-17,24,0,.94],[-19,22,0,.44]]);
  bahu("L", [[-14.5,22,-1,1],[-14.1,18,-2,.78],[-15,16,-2,.28]]);
  bahu("O", [[-6.7,26,-1,1.9],[-10,26.1,-.5,3.2],[-14,28,.8,1.63]], {skala:[1,.67,1.7]});
  for (let i=0;i<6;i++) {
    const x = -7-i*1.48, z = 5.8 - Math.abs(i-2)*.4;
    bahu(i%2===1 ? "O" : "M", [[x,24.45+i*.45,z-1.6,1.5],[x-.6,26.4+i*.38,z,1.46],[x-1-i*.6,28+i%3+i*.41,z+1,.48]], {skala:[1,.88,.65],garis:false});
  }
  di("dada")("V", [[-11,26,-1,1.32],[-17,24.4,0,.9],[-20,25.6,.5,.85],[-22,27.6,0,.64],[-24.7,28,.4,.29]]);
  const lumut = di("dada",{kembar:true});
  for(let i=0;i<4;i++) {
    const x=-8-i*1.7;
    lumut(i%2 ? "M":"O",[[x,25.2+i*.53,-4,1.55],[x-.9,27.1+i*.6,-5.36,1.61],[x-1.61,30+i*.51,-5.94,.38]],{garis:false});
  }
  // Tiga jari dan ibu jari bersendi. Urutan dari tepi kelingking
  // sampai telunjuk. Masing-masing melengkung ke arah tengah telapak.
  const tangan = di("tanganR");
  for (const [i,[x,z,panjang]] of [[-2.56,-1.75,6.07],[-.92,.6,7.85],[.89,2.46,6.75]].entries()) {
    const akar = -11.46+x, buku = -12.27+x*1.39, ujung = -11.78+x*1.42;
    tangan("L", [
      [akar,50.44,z,1.5],[akar-.2,53,z,1.66],
      [buku,53+panjang*.49,z+.28,1.49],[ujung,53+panjang-.41,z+1.21,1.27],
      [ujung+1.54,53+panjang+.77,z+2.13,.69],
    ], {tekuk:{sumbu:[-.77,0,1], sudut:[6,18-i*2,24,16], tunda:i*.09}});
    tangan("s",[[akar,49.54,z+1.1,.82],[akar-.46,51.7,z+1.24,.74],[akar-.54,52.3,z+1.21,.48]],{garis:false});
  }
  tangan("L", [[-9.3,50.2,1.12,1.81],[-7.78,52,1.65,1.66],[-6.8,54.2,2.39,1.35],[-7.1,56.5,3.22,.83]],
    {tekuk:{sumbu:[-.28,0,-1],sudut:[6,16,21],tunda:.14}});
  tangan("V", [[-14.63,48,-.4,.68],[-14.95,50,1.16,.86],[-14.24,52,1.45,.46]], {garis:false});
  const lengan = di("bawahR");
  lengan("L", [[-11,48,.3,1.27],[-15,45,2,1.4],[-17,41,2,1.1],[-18.9,38,2,.44]]);
  lengan("V", [[-12,46,-.5,1],[-15,44,.2,.77],[-17,44.5,0,.31]]);
  lengan("M", [[-15,44,.1,.56],[-16,45.3,0,1],[-17,46,0,.25]]);
  // Lilit sulur dari balik lengan ke depan, di kedua pergelangan.
  for (const sd of [-1,1]) {
    const ruas: Ruas = [];
    for (let i=0;i<=22;i++) {
      const a = i*.4;
      ruas.push([sd*(11.67+4.85*Math.cos(a)),38.7+i*.48,4.87*Math.sin(a),.86]);
    }
    di(sd===-1?"bawahR":"bawahL")("O",ruas.map(([x,r,z])=>[x,r,z,1.15]),{garis:false});
    di(sd===-1?"bawahR":"bawahL")("M",ruas.map(([x,r,z])=>[x,r-.3,z*1.11,.79]),{garis:false});
  }
  // Cabang mahkota tongkat. Bagian tengah berongga, menyisakan ruang bagi cahaya.
  tongkat("L", [[.6,32,0,1.6],[1,27,0,1.7],[3.5,23,.2,1.4],[2.32,19,.3,1.57],[4.52,15,.4,1.88],[6.15,10.45,0,1.69],[5.74,6,-.12,1.5],[2.72,3.4,0,1.39],[1.4,.3,0,.98],[2.24,-2,0,.4]]);
  tongkat("V", [[1.6,27,0,1.3],[.4,24,.5,1],[-1.5,21,.6,1],[-2.1,17,-.1,.74],[-1.3,15,.3,.3]]);
  // Dua sulur kayu menjepit batu dari bawah, menyisakan ruang di atas.
  tongkat("L", [[2.72,18,0,1.6],[-.66,16.42,.08,1.38],[-3,14.12,.35,1.28],[-3.63,10.62,.4,1.13],[-2.93,8.1,.6,.49]]);
  tongkat("V", [[-3.15,13.4,0,1.04],[-5.12,11.96,0,.82],[-6,9.51,0,.43]]);
  tongkat("A", [[-.9,16.44,1.09,.72],[.91,16.74,1.4,.92],[3.57,15.37,1.24,.66]],{garis:false});
  tongkat("M", [[-3.98,11.07,0,.41],[-5.74,9.1,0,1.08],[-6.42,6.62,.1,.25]],{garis:false});
  tongkat("L", [[4.94,6.08,.28,1.1],[3.51,6.82,.35,.86],[3.02,7.86,.3,.54]]);
  tongkat("L", [[6,10,0,1.35],[9.1,8.4,0,1],[10.2,5.8,.3,.45]]);
  tongkat("L", [[3,3.2,0,.98],[.7,3,0,.82],[-1.7,4.6,.1,.43]]);
  tongkat("L", [[-.4,55,.2,1.29],[1.6,53,0,1],[2.7,50,0,.36]]);
  for (const [start,end] of [[3,39],[45,75]]) {
    const ruas: Ruas = [];
    for (let y=start;y<=end;y++) {
      const a = y*.52, x = y<12 ? 5.6 : y<25 ? 3.4 : y<32 ? 1.3 : y<59 ? -.45 : -1.65;
      ruas.push([x+1.97*Math.cos(a),y,1.87*Math.sin(a),.72]);
    }
    tongkat("M",ruas,{garis:false});
  }

  for (const [x,y] of [[-2,64],[1,52],[1,33],[4,21]]) {
    tongkat("M",[[x,y,0,.62],[x+2,y-1,0,.92],[x+3,y-2,.2,.23]]);
  }
  // Empat akar penopang di tiap kaki. Ujungnya rata dengan alas sandal.
  for (const sd of [-1,1]) {
    const kaki = di(sd===-1?"telapakR":"telapakL"), x = sd<0?-6.15:4.93, z = sd<0 ? -2.15 : .3;
    for (const [dx,dz] of [[-3.7,10.7],[2.6,10.6],[8.5,5.6],[10.2,-3.7]]) {
      kaki("L",[[x,72.9,z,1.52],[x+sd*dx*.26,77.6,z+dz*.24,1.77],
        [x+sd*dx*.59,78.8,z+dz*.55,1.42],[x+sd*dx*.8,80.2,z+dz*.74,.96],[x+sd*dx,80.6,z+dz,.53]]);
    }
    kaki("L",[[x+sd*1.9,71,z-.7,1.26],[x+sd*3,76.5,z-2.5,1.41],[x+sd*4.2,79.5,z-4.25,.87],[x+sd*6.4,80.5,z-5.76,.42]]);
    kaki("O",[[x+sd*2,74,z+1,.98],[x+sd*1.2,76,z+2.8,1.1],[x+sd*3.4,79,z+5.1,.83]],{garis:false});
    di(sd<0?"betisR":"betisL")("L", [[x,75,z,1.2],[x+sd*2,72,z+1,1],[x+sd*3,69,z+1,.4]]);
  }
  // Sejajarkan pucuk dengan dahan di atas blangkon. Pertahankan ruas
  // yang berada di dalam kepalan dan panjang tongkat di bawah tangan.
  for (const benda of hasil) if(benda.tulang==="alat") {
    for(const titik of benda.ruas) if(titik[1]<38) titik[1]=barisPucuk(titik[1]);
  }
  const [x,r,z] = MATA_TONGKAT.rimba;
  // Bongkahan patah. Puncak condong ke kanan, pecahan di kiri lebih
  // pendek. Bidang retak dan seratnya ikut berputar bersama tongkat.
  const pecahan = {siku:1.48, skala:[1,.46,.91] as [number,number,number], garis:false};
  tongkat("Y", [[x+.54,r-5.11,z-.52,.41],[x-.04,r-3.23,z-.31,1.58],
    [x+.48,r-.82,z,2.62],[x+.14,r+.94,z+.12,2.91],
    [x-.57,r+3.48,z+.29,1.85],[x-1,r+4.38,z+.43,.84]], pecahan);
  tongkat("Y", [[x-3.21,r-3.19,z+.55,.34],[x-2.17,r-.79,z+1.02,1.24],
    [x-1.84,r+1.58,z+.85,1.43],[x-.91,r+3.56,z+.64,.67]],pecahan);
  tongkat("Y", [[x+3.31,r-1.7,z-.7,.32],[x+2.39,r+.28,z-.18,1.15],
    [x+1.64,r+2.42,z-.2,.43]],pecahan);
  return hasil;
}

// Punggung dibentangkan sepanjang keliling mantel. Alur jatuh dari
// belikat, mengecil di sabuk dan membuka kembali sampai kelim.
export function punggung(kayu:boolean) {
  const pola: Record<number,string> = {23:"r",24:"u",25:"m",26:"n",27:"n"};
  for(let r=28;r<=68;r++) {
    const susut = Math.abs(45-r);
    const lipat = Math.round(4 + susut*.14);
    pola[r] = Array.from({length:28}, (_,x) => {
      if (r < 31 && x < 11-(r-28)*3) return r===28 ? "m" : "n";
      if (r === 64 && !kayu) return "n";
      if (r === 65 && !kayu) return "m";
      if (kayu && r>61) {
        const batas = [66,65,64,65,66,68,67,66,63,64,66,66,65,63,62,64][x%16];
        if(r>=batas) return r===batas ? "m":"_";
      }
      if(x===0 || (r>48 && x===1)) return r>54 ? "m":"n";
      if(x===lipat && (r>48 || r<40)) return "n";
      if(x===lipat+1 && (r>54 || r<36)) return "z";
      if(x>=11 && x<=14 && r>=32 && r<=49) return x===12 ? "m":"n";
      if(r>=40 && r<46 && r===45-Math.floor(x*.36)) return "n";
      if(r>45 && r<50 && x>6 && x<11) return "n";
      if(r>55 && x>13 && x<16) return "n";
      return "N";
    }).join("");
  }
  return pola;
}

export const bahanWana: Karakter["tambahan"] = {
    H:{warna:"#603b2e",tepi:"k",teduh:"k",terang:"h"},
    J:{warna:"#e4aa65",tepi:"k",teduh:"j"},
    C:{warna:"#f6ecda",tepi:"F",teduh:"E"},
    E:{warna:"#d7cabb",tepi:"F",teduh:"F",terang:"C"},
    F:{warna:"#ab9386",tepi:"k",teduh:"F",terang:"E"},
    A:{warna:"#d09b57",tepi:"H",teduh:"B"},
    B:{warna:"#a67240",tepi:"k",teduh:"H",terang:"A"},
    G:{warna:"#4d2e23",tepi:"k",teduh:"k",terang:"J"},
    L:{warna:"#a76c41",tepi:"k",teduh:"V",terang:"j"},
    V:{warna:"#704333",tepi:"k",teduh:"H",terang:"L"},
    M:{warna:"#999545",tepi:"k",teduh:"O"},
    O:{warna:"#5a602d",tepi:"k",teduh:"H",terang:"M"},
    Y:{warna:"#12ba7a",tepi:"i",teduh:"i",terang:"v"},
  };

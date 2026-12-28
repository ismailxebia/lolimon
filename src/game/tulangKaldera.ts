/** +Z dari lawan ke Sarpana. Jarak diukur sepanjang jalur, bukan langsung antar titik kontrol. */
import { CatmullRomCurve3, MathUtils, Vector3 } from "three";
import { v } from "./panggung";

const { lerp, smoothstep } = MathUtils;
const TAU = 2*Math.PI;
export const RUAS = 176;
export const PANJANG = 26;
export const KECIL = 0.316;

export class TulangKaldera {
  // Indeks nol selalu tengkuk. Gerak ekor tertinggal sepanjang PANJANG.
  readonly titik = Array.from({length:RUAS+1}, () => new Vector3());
  readonly kepala = this.titik[0];
  readonly ekor = this.titik[RUAS];
  readonly depan = new Vector3();
  readonly leher = new Float32Array(RUAS+1);
  private readonly tulang = new CatmullRomCurve3();
  private readonly sampel: Vector3[] = [];
  private readonly jarak: number[] = [];

  besar = KECIL;
  ancang = 0;
  maju = 0;
  putar = 0;
  tegak = 0;
  ikat = 0;
  siap = 0;
  terkam = 0;
  pulang = 0;
  get angkat() { return this.ikat * (1+.19*this.siap) * (1-this.terkam); }
  get rebah() { return smoothstep(this.pulang,.115,.44); }
  constructor(readonly rumah: number, readonly tinggiLawan=2.7) {}

  /** Gulungan bertingkat. Riak dari lantai menyusul kepala ketika S dirapatkan. */
  private sarang(p: Vector3[], t: number, skala: number, tarik: number, mulai=0) {
    const awal = p.length;
    for (let i=mulai; i<=48; i++) {
      const k = i/48, a = (1-k)*TAU*2.65;
      const r = 1.06 + (1-k)*2.32 + 0.072*Math.sin(a*2-t*6) - 0.12*tarik;
      p.push(v(r*Math.cos(a),0.392+1.71*smoothstep(k,0.54,1.08),r*Math.sin(a)));
    }
    const ayun = Math.sin(t*3.8)*0.18;
    p.push(v(0.87,2.19,-0.66), v(0.31,2.37,-0.89), v(-0.44,2.93-0.27*tarik,-0.35),
      v(-1.08+ayun-0.22*tarik,3.85-0.65*tarik,0.42),v(-0.87+ayun,4.51-0.77*tarik,0.64+0.26*tarik),
      v(-0.44+ayun,4.96-1.12*tarik,-0.06+0.32*tarik),
      v(0.03+ayun,4.98-1.52*tarik+0.09*Math.sin(t*4),-1.09+0.34*tarik));
    for(let i=awal; i<p.length; i++) {
      p[i].multiplyScalar(skala);
      p[i].z+=this.rumah;
    }
    return p.length-1;
  }

  /** Leher bisa maju dan mengunci dari atas sementara belitan di bawah terus menekan. */
  update(t: number) {
    const p: Vector3[] = [];
    const rumah=this.sarang(p,t,this.maju>0?1:this.besar,this.ancang);
    const tarik=this.ikat, turun=this.terkam, lepas=smoothstep(this.pulang,0,0.32);
    const rentang=this.siap*(1-smoothstep(turun,0,.72));
    // Leher yang ditinggalkan kepala ikut merayap turun setelah pangkal bebas.
    const geser=smoothstep(this.putar,.45,1);
    for(let i=0;i<=rumah;i++){
      p[i].y=lerp(p[i].y,.42,geser*.73);
    }
    p.push(v(.68,2.82-1.91*geser,4.49),v(1.62,1.45-.96*geser,3.74),v(2.62,.65,2.2));
    const masuk = p.length;
    // Panjang yang dibebaskan oleh susutnya radius dialihkan ke putaran tambahan di pangkal.
    const kecil=MathUtils.clamp((2.7-this.tinggiLawan)/1.34,0,1);
    const r=2.45-(.84+.07*kecil)*tarik+.44*lepas;
    const lilit=1.25+0.52*tarik;
    for(let i=0;i<=48;i++){
      const k=i/48, a=(k-1)*TAU*lilit+Math.PI/2;
      // Longgarkan sisi depan tepat saat leher merendah. Rahang punya jalan keluar.
      const depan=Math.max(0,-Math.sin(a));
      const buka=depan*depan*turun;
      const jari=r+(1-k)*.29+.045*Math.sin(a*3-t*8)+buka*(.29+.31*kecil);
      const y=.415+k*(1.54+(.98-.36*kecil)*tarik-.64*turun-.27*lepas+.17*rentang)-buka*(.33+.16*kecil);
      p.push(v(jari*Math.cos(a),y,-jari*Math.sin(a)));
    }
    // Tengkuk berbalik ke tengah. Pada puncaknya lawan tampak di celah leher dan rahang.
    const bawah=p.length-1;
    const condong=0.22*Math.sin(t*3.8)*(1-turun);
    const tinggi=.65*tarik;
    const selisih=(this.tinggiLawan-2.7)*.66;
    p.push(v(-0.92,2.46+tinggi-0.28*turun,-r+0.05),
      v(-1.69,3.23+tinggi-0.32*turun,-r+0.64),
      v(-1.95-.48*rentang,4.12+tinggi-0.41*turun,-r+1.08),
      v(-1.48+condong-.68*rentang,5.06+tinggi-0.58*turun,-r+0.62),
      v(-0.63+condong-.31*rentang,5.84+tinggi-0.8*turun,-r+0.14-.35*rentang),
      v(0.29+condong,6.24+tinggi-1.12*turun+.22*rentang,-r+0.32-.61*rentang),
      v(0.72+condong,6.17+tinggi-1.45*turun+.37*rentang,-r+1.19-.71*rentang));
    const puncak = p.length-1;
    // Sumbu tengkuk menukik. Kepala berhenti di permukaan lawan, lalu menyapu keluar.
    p.push(v(.83,4.28+.32*selisih,.09), v(.64,3.4+.63*selisih,.4), v(.42,2.62+selisih,.81));
    const kena=p.length-1;
    p.push(v(.31,2.89+.24*selisih,1.89),v(.89,1.87,3.26),v(.92,.81,4.51),v(.53,.29,this.rumah-.95));
    // Lepas dari mangsa. Lengkungan tinggi rebah ke samping, diikuti sapuan ekor.
    const jatuh=this.rebah;
    for(let i=bawah+1;i<=kena+3;i++){
      const k=(i-bawah)/(kena+3-bawah);
      p[i].lerp(v(-2.45*Math.sin(k*1.72*Math.PI)+.12*k,
        lerp(p[bawah].y,.47,k)+.42*Math.sin(k*Math.PI),
        -r+6.54*k-.72*Math.sin(k*TAU)),jatuh);
    }
    // Tengkuk naik terakhir, sesudah bagian luar gulungan terbentuk.
    const awal=p.length;
    const balik=this.sarang(p,t,KECIL,0,18);

    // Tabel panjang busur. Tiap ruas diambil dengan jarak fisik yang sama, termasuk saat berbelok.
    this.tulang.points=p;
    const n=balik*6, s=this.sampel, jarak=this.jarak;
    for(let i=0;i<=n;i++){
      this.tulang.getPoint(i/n, s[i] ??= new Vector3());
      jarak[i]=i ? jarak[i-1]+s[i].distanceTo(s[i-1]) : 0;
    }
    const antar=(a:number,b:number,k:number)=>lerp(jarak[6*a],jarak[6*b],k);
    const ujung = this.pulang>=.5 ? antar(awal,balik,(this.pulang-.5)*2) :
      this.pulang>0 ? antar(kena,awal,2*this.pulang) :
      turun>0 ? antar(puncak,kena,turun) :
      this.tegak>0 ? antar(bawah,puncak,this.tegak) :
      this.putar>0 ? antar(masuk,bawah,this.putar) : antar(rumah,masuk,this.maju);
    let j=n;
    for(let i=0;i<=RUAS;i++){
      const z=ujung-PANJANG*this.besar*i/RUAS;
      while(j>1 && jarak[j-1]>z) j--;
      const u=MathUtils.clamp((z-jarak[j-1])/(jarak[j]-jarak[j-1]),0,1);
      this.titik[i].lerpVectors(s[j-1],s[j],u);
      this.leher[i]=(j-1+u)/6-bawah;
    }
    // Saat menyusur lantai, topang engsel rahang di atas tanah. Koreksi menyebar
    // ke pangkal leher lalu tarik setiap tulang ke panjang asalnya dari kepala.
    const jarakRuas=PANJANG*this.besar/RUAS;
    const topang=Math.max(0,1.4*this.besar-this.kepala.y);
    if(topang>0){
      for(let i=0;i<=RUAS;i++){
        const titik=this.titik[i];
        titik.y+=topang*(1-smoothstep(i,0,19));
        if(i){
          const induk=this.titik[i-1];
          titik.sub(induk).setLength(jarakRuas).add(induk);
        }
      }
    }
    this.depan.subVectors(this.kepala,this.titik[3]).normalize();
  }
}

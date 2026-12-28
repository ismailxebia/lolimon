/** Satu jalur dari kelim kanan, melewati kedua telapak dan punggung,
 * ke kelim kiri. Kedua juntai berbagi penampang dengan kain tengah. */
import { BufferGeometry, CatmullRomCurve3, DynamicDrawUsage, Float32BufferAttribute, Matrix4, Vector3 } from "three";
import { L, T } from "./cetak";
import type { Sendi } from "./gerak";
import type { Sampiran, Tinta } from "./templat";

const titik = () => new Vector3();
const JUNTAI = 10, LILIT = 8;
const TELAPAK_R = JUNTAI, BALUT_R = TELAPAK_R + LILIT;
const BALUT_L = BALUT_R + 18, TELAPAK_L = BALUT_L + LILIT, RUAS = TELAPAK_L + JUNTAI;
const rantai = () => Array.from({ length: RUAS + 1 }, titik);
const atas = new Vector3(0,1,0);

// Dari sisi dalam ke luar, lalu kembali di balik kain. Jalur terang berbeda
// dari bagian cekung sehingga lipatan selebar satu piksel tetap terbaca.
const profil = [
  [-1,0], [-.76,.65], [-.44,.93], [-.13,.48], [.18,.86], [.57,.75], [.87,.43],
  [1,-.06], [.7,-.81], [.29,-1], [-.04,-.58], [-.34,-.83], [-.72,-.67],
];
const sisi = profil.length;

export class Sampur {
  readonly geo = new BufferGeometry();
  readonly titik = rantai();
  private lama = rantai();
  private pangkalR = titik(); private pangkalL = titik();
  private kanan = titik();
  private kiri = titik();
  private pusat = titik();
  private pinggang = titik();
  private lututR = titik(); private lututL = titik();
  private mataR = titik(); private mataL = titik();
  private lenganR = titik(); private lenganL = titik();
  private tengah = titik(); private laju = titik();
  private titikBusur = Array.from({length:7},titik);
  private busur = new CatmullRomCurve3(this.titikBusur);
  private jeda = 0;
  private asal = titik();
  private arah = 0;
  private balik = new Matrix4();
  private beda = titik();
  private sumbu = titik();
  private lebar = titik();
  private tebal = titik();
  private normal = titik();
  private p = titik();

  constructor(private kain: Sampiran, tinta: Tinta) {
    const { warna, kelim } = kain;
    const uv = [], info = [], kulit = [], benda = [], idx = [];
    // Empat sudut per bidang. Huruf tidak boleh berinterpolasi ke warna bahan lain.
    for (let i = 0; i < RUAS; i++) for (let j = 0; j < sisi; j++) {
      const k = uv.length / 2;
      const bahan = tinta.kode((i === 0 || i === RUAS - 1 ? kelim : warna)[j]);
      // Bayangan lipatan yang menekuk di lengan memisahkan sutra dan kulit.
      const balut = (i>TELAPAK_R && i<BALUT_R) || (i>=BALUT_L && i<TELAPAK_L-1);
      const kode = balut && j!==3 && j!==10 ? tinta.teduh[bahan] : bahan;
      for (let v = 0; v < 4; v++) {
        uv.push(kode, 0); info.push(L.benda, 3);
        kulit.push(T.panggul, T.panggul, 1, 60); benda.push(90, 0, 0);
      }
      idx.push(k, k+2, k+1, k+1, k+2, k+3);
    }
    for (const name of ["position","normal"]) this.geo.setAttribute(name, new Float32BufferAttribute(new Float32Array(uv.length * 1.5), 3).setUsage(DynamicDrawUsage));
    this.geo.setAttribute("aUv", new Float32BufferAttribute(uv, 2));
    this.geo.setAttribute("aInfo", new Float32BufferAttribute(info, 2));
    this.geo.setAttribute("aKulit", new Float32BufferAttribute(kulit, 4));
    this.geo.setAttribute("aBenda", new Float32BufferAttribute(benda, 3));
    this.geo.setIndex(idx);
  }

  /** Lintasan melingkar di luar volume lengan bawah. Arah yang menghadap
   * telapak ikut berputar bersama lengan saat siku ditekuk. */
  private lilit(sd: -1 | 1, sendi: Sendi, b: Matrix4[]) {
    const kanan = sd<0, n = kanan ? "R" : "L", m = b[kanan ? T.bawahR : T.bawahL];
    const siku = sendi["siku"+n], gelang = sendi["gelang"+n];
    const poros = kanan ? this.lenganR : this.lenganL;
    poros.subVectors(gelang,siku).transformDirection(m);
    const luar = this.lebar.set(sd,0,0).transformDirection(m);
    luar.addScaledVector(poros,-luar.dot(poros)).normalize();
    const muka = this.tebal.crossVectors(poros,luar).multiplyScalar(sd);
    // Dari punggung, kain melintas di luar lengan lalu menyempit di balik
    // gelang. Titik terakhir ikut telapak meski pergelangan ditekuk.
    const awal = kanan ? BALUT_R : BALUT_L;
    for (let j=0; j<LILIT; j++) {
      const u = j/(LILIT-1), a = -.59+u*3.04;
      const f = .46+.41*u*u, r = 3.1-.85*u**4;
      this.titik[awal+sd*j].lerpVectors(siku,gelang,f).applyMatrix4(m)
        .addScaledVector(luar,r*Math.cos(a)).addScaledVector(muka,r*Math.sin(a));
    }
    const telapak = this.titik[kanan ? TELAPAK_R : TELAPAK_L].copy(gelang);
    telapak.y -= 3.9;
    telapak.applyMatrix4(b[kanan ? T.tanganR : T.tanganL]);
  }

  private lintasan(dt: number, mulai: boolean, sendi: Sendi, b: Matrix4[], angin: number) {
    const q = this.titik, dada = b[T.dada], panggul = b[T.panggul];
    this.kanan.set(-1,0,0).transformDirection(dada);
    this.kiri.copy(this.kanan).negate();
    this.pusat.set(0,40,0).applyMatrix4(dada);
    this.pinggang.set(0,27,0).applyMatrix4(panggul);
    this.lututR.copy(sendi.lututR).applyMatrix4(b[T.betisR]);
    this.lututL.copy(sendi.lututL).applyMatrix4(b[T.betisL]);
    this.mataR.copy(sendi.mataR).applyMatrix4(b[T.betisR]);
    this.mataL.copy(sendi.mataL).applyMatrix4(b[T.betisL]);
    this.lilit(-1,sendi,b);
    this.lilit(1,sendi,b);
    const [kanan, sisiR, tepiR, lipat, tepiL, sisiL, kiri] = this.titikBusur;
    kanan.copy(q[BALUT_R]); kiri.copy(q[BALUT_L]);
    const kendur = Math.max(3, 7.6-.45*(kanan.distanceTo(kiri)-25));
    const sasaran = this.p.set(0,35,-10.3).applyMatrix4(panggul);
    sasaran.y = .5*(kanan.y+kiri.y)-kendur;
    sasaran.z -= angin*.006;
    if (mulai) { this.tengah.copy(sasaran); this.laju.setScalar(0); }
    const n = Math.max(1,Math.ceil(dt*120)), h = dt/n;
    for (let j=0; j<n; j++) {
      this.laju.addScaledVector(this.beda.subVectors(sasaran,this.tengah),225*h).multiplyScalar(Math.exp(-17*h));
      this.tengah.addScaledVector(this.laju,h);
    }
    lipat.copy(sasaran).add(this.beda.subVectors(this.tengah,sasaran).clampLength(0,4));
    lipat.z = Math.min(lipat.z,sasaran.z+1.3);
    tepiR.set(-7,35,-8.4).applyMatrix4(panggul);
    tepiL.set(7,35,-8.4).applyMatrix4(panggul);
    tepiR.y = lipat.y*.78+kanan.y*.22; tepiL.y = lipat.y*.78+kiri.y*.22;
    sisiR.set(-12,39,-3.8).applyMatrix4(dada).lerp(kanan,.42);
    sisiL.set(12,39,-3.8).applyMatrix4(dada).lerp(kiri,.42);
    sisiR.y = kanan.y*.69+lipat.y*.31; sisiL.y = kiri.y*.69+lipat.y*.31;
    for (let i=BALUT_R+1; i<BALUT_L; i++) this.busur.getPoint((i-BALUT_R)/(BALUT_L-BALUT_R),q[i]);
    let terpakai = 0;
    for (let i=TELAPAK_R; i<TELAPAK_L; i++) terpakai += q[i].distanceTo(q[i+1]);
    return this.kain.panjang-terpakai;
  }

  langkah(dt: number, sendi: Sendi, b: Matrix4[], angin: number, pos?: Vector3, arah = 0) {
    if (dt <= 0 && this.jeda) return;
    const geser = this.beda.copy(this.asal);
    if (pos) geser.sub(pos).multiplyScalar(46);
    else geser.setScalar(0);
    const mulai = !this.jeda || dt >= .2 || geser.lengthSq() > 24*24 || Math.cos(arah-this.arah) < -.65;
    if (!mulai && pos) {
      // Inersia di ruang dunia. Rotasi kamera Studio tidak memengaruhi kain.
      geser.applyAxisAngle(atas, -arah);
      const pindah = (v: Vector3) => v.applyAxisAngle(atas, this.arah-arah).add(geser);
      this.titik.forEach(pindah); this.lama.forEach(pindah); pindah(this.tengah);
      this.laju.applyAxisAngle(atas,this.arah-arah);
    }
    if (pos) this.asal.copy(pos);
    this.arah = arah;
    const q = this.titik;
    this.pangkalR.copy(q[TELAPAK_R]); this.pangkalL.copy(q[TELAPAK_L]);
    const sisa = this.lintasan(mulai ? 0 : dt, mulai, sendi, b, pos ? 0 : angin);
    const kanan = Math.min(23.5,sisa*.61), kiri = sisa-kanan;
    const langkah = mulai ? 16 : Math.ceil(dt*120), h = mulai ? 1/120 : dt/langkah;
    for (const sd of [-1,1] as const) {
      const dari = sd<0 ? TELAPAK_R : TELAPAK_L;
      const ruas = Math.max(.1,(sd<0 ? kanan : kiri)/JUNTAI);
      const awal = sd<0 ? this.pangkalR : this.pangkalL, akhir = this.lama[dari].copy(q[dari]);
      if (mulai) {
        awal.copy(akhir);
        for (let j=1; j<=JUNTAI; j++) {
          const i = dari+sd*j;
          q[i].copy(akhir); q[i].y -= j*ruas; q[i].x += sd*.33*j;
          this.lama[i].copy(q[i]);
        }
      }
      for (let j=1; j<=langkah; j++) {
        q[dari].lerpVectors(awal,akhir,j/langkah);
        this.simulasi(dari,sd,JUNTAI,ruas,h,j===1 && !mulai ? this.jeda : h,pos ? 0 : angin);
      }
    }
    this.jeda = h;
    this.bentuk(b[T.panggul]);
  }

  // Jarak minimum ke bagian tubuh yang terbungkus kain.
  private hindari(p: Vector3, a: Vector3, b: Vector3, radius: number) {
    const s = this.sumbu.subVectors(b,a);
    const v = this.beda.subVectors(p,a);
    v.addScaledVector(s, -Math.min(1, Math.max(0, v.dot(s) / Math.max(.01,s.lengthSq()))));
    const d = v.length();
    if (d < radius) p.addScaledVector(v, radius / Math.max(.001,d) - 1);
  }

  // Verlet dengan panjang ruas tetap. Tekukan dekat tangan lebih kaku
  // daripada kelim. Hambatan udara mengikuti laju masing-masing ruas.
  private simulasi(dari: number, sd: number, jumlah: number, ruas: number, h: number, lalu: number, angin: number) {
    const q = this.titik, redam = Math.exp(-4.1*h)*h/lalu;
    const luar = sd<0 ? this.kanan : this.kiri;
    const lutut = sd<0 ? this.lututR : this.lututL, mata = sd<0 ? this.mataR : this.mataL;
    for (let j=1; j<=jumlah; j++) {
      const i = dari+sd*j, p = q[i], v = this.beda.subVectors(p,this.lama[i]);
      this.lama[i].copy(p);
      p.addScaledVector(v,redam/(1+.036*v.length()*h/lalu));
      p.y -= 9.81*46*h*h;
      p.z -= angin*(.22+.78*j/jumlah)*h*h;
    }
    for (let pass=0; pass<7; pass++) {
      for (let j=1; j<=jumlah; j++) {
        const i = dari+sd*j, p = q[i], a = q[i-sd], d = this.beda.subVectors(p,a);
        const f = (1-ruas/Math.max(.001,d.length()))*(j===1 ? 1 : .5);
        p.addScaledVector(d,-f);
        if (j>1) a.addScaledVector(d,f);
        if (pass<2 && j<jumlah) p.lerp(this.p.lerpVectors(a,q[i+sd],.5),.13-.085*j/jumlah);
        if (j<=3) {
          // Lipatan keluar dari genggaman ke samping sebelum jatuh.
          const buka = this.beda.subVectors(p,q[dari]).dot(luar);
          if (buka < .46*j*ruas) p.addScaledVector(luar,(.46*j*ruas-buka)*.18);
        }
        this.hindari(p,this.pusat,this.pinggang,10.25);
        this.hindari(p,this.pinggang,lutut,9.2);
        this.hindari(p,lutut,mata,6.6);
        p.y = Math.max(.85,Math.min(p.y,a.y-ruas*(.12+.23*j/jumlah)));
      }
    }
    for (let j=1; j<=jumlah; j++) {
      const i = dari+sd*j, a = q[i-sd], d = this.beda.subVectors(q[i],a);
      d.y = Math.min(-.08,d.y,-(.13+.21*j/jumlah)*Math.hypot(d.x,d.z));
      d.setLength(ruas);
      if (a.y+d.y < 1.3) {
        // Ketika duduk, sisa panjang kain rebah di tanah, tidak memendek.
        const jatuh = Math.max(0,a.y-1.3);
        d.y = 0;
        if (d.lengthSq()<1e-6) d.x = sd;
        d.setLength(Math.sqrt(Math.max(0,ruas*ruas-jatuh*jatuh)));
        d.y = -jatuh;
      }
      q[i].copy(a).add(d);
    }
  }

  private bentuk(panggul: Matrix4) {
    const inv = this.balik.copy(panggul).invert(), pos = this.geo.getAttribute("position"), nor = this.geo.getAttribute("normal");
    for (let i=0; i<=RUAS; i++) {
      const q = this.titik[i], sd = i<=TELAPAK_R ? -1 : 1;
      const u = Math.max(0,TELAPAK_R-i,i-TELAPAK_L)/JUNTAI;
      const turun = this.sumbu.subVectors(this.titik[Math.min(i+1,RUAS)],this.titik[Math.max(0,i-1)]).normalize();
      // Penampang tegak di punggung, menguncup di jari, terpilin ke arah
      // jatuhnya masing-masing ujung. Satu cincin bersama di setiap sambungan.
      const w = this.lebar.copy(atas);
      const balutR = i>TELAPAK_R && i<=BALUT_R, balutL = i>=BALUT_L && i<TELAPAK_L;
      if (balutR || balutL) {
        // Lebar kain mengikuti sumbu lengan, supaya tampak menutupi
        // sebagian kulit lalu mengecil saat masuk di sela jari.
        w.copy(balutR ? this.lenganR : this.lenganL).negate();
      } else if (u>0) {
        // Saat menyabet mendatar, bidang lebar ikut berputar agar yang
        // menghadap penonton tetap sisi kain, bukan hanya tepinya.
        w.set(-turun.y,turun.x,0).normalize().applyAxisAngle(turun,-.24-.24*u-.15*sd*turun.z);
        w.lerp(atas,Math.max(0,1-u*5));
      }
      w.addScaledVector(turun,-w.dot(turun)).normalize();
      const z = this.tebal.crossVectors(turun,w).normalize();
      const buka = Math.min(1,Math.abs(i-TELAPAK_R)/4,Math.abs(i-TELAPAK_L)/4);
      const lebar = (.37+.63*buka)*(balutR || balutL ? .71 : .8+.2*Math.sin(u*2.2))*this.kain.lebar*.5;
      for (let j=0; j<sisi; j++) {
        const [x,y] = profil[j];
        const n = this.normal.copy(w).multiplyScalar(x).addScaledVector(z,y).normalize().transformDirection(inv);
        const p = this.p.copy(q).addScaledVector(w,x*lebar).addScaledVector(z,y*(balutR || balutL ? .86 : .9+.7*buka))
          .addScaledVector(turun,-sd*Math.max(0,x+.22)*u**6*3.6);
        p.y = Math.max(.15,p.y); p.applyMatrix4(inv);
        // Satu titik menjadi sudut bersama di empat bidang sebelahnya.
        const tulis = (k: number) => {
          pos.setXYZ(k,p.x,p.y,p.z); nor.setXYZ(k,n.x,n.y,n.z);
        };
        const a = (i*sisi+j)*4, b = (i*sisi+(j+sisi-1)%sisi)*4+1;
        if (i < RUAS) { tulis(a); tulis(b); }
        if (i > 0) { tulis(a-sisi*4+2); tulis(b-sisi*4+2); }
      }
    }
    pos.needsUpdate = nor.needsUpdate = true;
  }
}

import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Matrix4, Vector3 } from "three";
import { L, T } from "./cetak";
import type { Sendi } from "./gerak";

const v = () => new Vector3();

/** Jarik tertutup. Di setiap baris kain, lutut atau betis yang paling maju
 * mendorong bagian depan, kaki yang tertinggal menarik bagian belakang.
 * Di samping keduanya bertemu dalam satu permukaan dengan motif yang sama. */
export class Jarik {
  readonly geo: BufferGeometry;
  private baris: { r: number; awal: number; akhir: number }[] = [];
  private balik = new Matrix4();
  private lututR = v(); private lututL = v();
  private mataR = v(); private mataL = v();
  private kanan = v(); private kiri = v();
  private tengah = v(); private beda = v();

  constructor(private asli: BufferGeometry) {
    // Cetakan dipakai bersama oleh Studio dan aktor. Hanya salinan pemakai
    // yang boleh bergerak. Posisi jarik dihitung dalam ruang panggul.
    this.geo = asli.clone();
    const { aInfo: bagian, aKulit: kulit, position } = this.geo.attributes;
    if (position instanceof BufferAttribute) position.setUsage(DynamicDrawUsage);
    for (let i = 0; i < kulit.count; i++) {
      const r = kulit.getW(i);
      if (bagian.getX(i) !== L.badan || r <= 48) continue;
      kulit.setXYZ(i,T.panggul,T.panggul,1);
      const terakhir = this.baris.at(-1);
      if (terakhir?.r === r) terakhir.akhir = i;
      else this.baris.push({ r, awal:i, akhir:i });
    }
  }

  langkah(sendi: Sendi, b: Matrix4[]) {
    const inv = this.balik.copy(b[T.panggul]).invert();
    const geser = (q: Vector3, ikat: Vector3, tulang: number) => q.copy(ikat).applyMatrix4(b[tulang]).applyMatrix4(inv).sub(ikat);
    geser(this.lututR, sendi.lututR, T.pahaR);
    geser(this.lututL, sendi.lututL, T.pahaL);
    geser(this.mataR, sendi.mataR, T.betisR);
    geser(this.mataL, sendi.mataL, T.betisL);
    const src = this.asli.attributes.position, pos = this.geo.attributes.position;
    for (const {r, awal, akhir} of this.baris) {
      const u = Math.min(1,(r-48)/14), v = Math.max(0,(r-62)/13);
      // Lipatan melembutkan tekukan di lutut. Ujung tetap jatuh sedikit
      // di bawah betis saat tumit naik, tanpa menyeret bagian pinggang.
      const dari = (p: Vector3, lutut: Vector3, mata: Vector3) =>
        p.copy(lutut).multiplyScalar(u * u * (2-u)).lerp(mata, v * .88);
      const a = dari(this.kanan, this.lututR, this.mataR);
      const c = dari(this.kiri, this.lututL, this.mataL);
      const m = this.tengah.lerpVectors(a,c,.5), d = this.beda.subVectors(c,a).multiplyScalar(.5);
      const bentang = Math.hypot(3.5+d.x,d.z) || 1;
      for (let i = awal; i <= akhir; i++) {
        const x = src.getX(i), y = src.getY(i), z = src.getZ(i);
        const sisi = Math.tanh((x * (3.5+d.x) + z * d.z) / (3.7*bentang));
        const naik = m.y + d.y * sisi;
        pos.setXYZ(i, x+m.x+d.x*sisi, y+naik*(naik > 0 ? .81 : .65), z+m.z+d.z*sisi);
      }
    }
    pos.needsUpdate = true;
  }
}

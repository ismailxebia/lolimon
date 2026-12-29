/**
 * TUJUH BATU SAPTA sebagai model 3D piksel, memakai perender yang sama dengan monster (lihat satwa.ts).
 * Ketujuhnya digambar sekaligus ke satu lembar kecil, lalu tiap batu tampil sebagai papan yang menghadap kamera.
 */
import * as THREE from "three";
import { gambarDulu } from "../hangat";
import { SAPTA } from "../peta/sapta";
import { jaringSapta, PECAHAN, TULANG } from "./saptaBentuk";
import { cat, lukis } from "./saptaCat";
import { Satwa } from "./satwa";

/** satu petak `SEL` piksel, empat petak per baris. 64 piksel per satuan dunia, sama dengan monster. */
export const SEL = 72, KOLOM = 4, PPU = 64, BESAR = 0.45;
const BARIS = 2, W = SEL * KOLOM, H = SEL * BARIS, PM = PPU * BESAR, MIRING = 0.2;
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), satu = new THREE.Vector3(1, 1, 1);

export class BatuSapta extends Satwa {
  /** putaran tambahan tiap batu (radian), di atas ayunan pelannya sendiri. */
  putar = new Float32Array(SAPTA.length);
  private papan: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>[] = [];
  private bidang7 = new THREE.PlaneGeometry(SEL / PPU, SEL / PPU);
  constructor(r: THREE.WebGLRenderer) {
    super(r, { w: W, h: H, ox: 0, oy: H, ppu: PPU, besar: BESAR }, Object.values(cat), TULANG, lukis, [jaringSapta(SAPTA.map((b) => b.id)).geometri()], { idle: { count: 1, fps: 1, loop: true } });
  }
  pose(_: string, t: number) {
    this.T = t; const m = this.R.tulang, q = new THREE.Quaternion(), miring = new THREE.Quaternion().setFromAxisAngle(X, MIRING), p = new THREE.Vector3();
    SAPTA.forEach((_, i) => {
      // tidak pernah diam menyamping: siluet mukanya selalu terbaca
      p.set(((i % KOLOM) + 0.5) * SEL / PM, (BARIS - Math.floor(i / KOLOM) - 0.5) * SEL / PM, 0); q.setFromAxisAngle(Y, Math.sin(t * 0.8 + i * 1.7) * 0.42 + this.putar[i]).premultiply(miring); m[i].compose(p, q, satu);
    });
    const w = SAPTA.findIndex((b) => b.id === "wengi"); m[PECAHAN].copy(m[w]).multiply(new THREE.Matrix4().makeTranslation(0, 0.05 * Math.sin(t * 1.6), 0));
  }
  /** hitung dan gambar satu saat. Dipanggil sekali per frame selama batunya tampil. */
  tampil(t: number) { this.pose("idle", t); this.render(0, -0.04 / 1.15); }
  /** papan satu batu; besar dan letaknya diatur pemanggil (skala 1 = tinggi batu ±0,95 satuan). `redup` = masih membatu, belum ditemukan. */
  batu(i: number, redup = false) {
    const m = new THREE.Mesh(this.bidang7, new THREE.ShaderMaterial({
      transparent: redup, uniforms: { peta: { value: this.color }, aux: { value: this.aux }, sel: { value: new THREE.Vector2(i % KOLOM, BARIS - 1 - Math.floor(i / KOLOM)) }, redup: { value: redup ? 1 : 0 }, terang: { value: 1 }, warna: { value: new THREE.Color(SAPTA[i].warna) } },
      vertexShader: "varying vec2 vU; uniform vec2 sel; void main(){ vU = (uv + sel) * float(" + SEL + "); vec4 p = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); p.xy += position.xy * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * p; }",
      fragmentShader: /* glsl */ `varying vec2 vU; uniform sampler2D peta, aux; uniform float redup, terang; uniform vec3 warna;
        void main(){
          vec2 f = fract(vU) - 0.5, g = clamp(f / max(fwidth(vU), 1e-4), -0.5, 0.5), z = vec2(${W}.0, ${H}.0); vec4 c = texture2D(peta, (floor(vU) + 0.5 + g) / z); if (c.a < 0.5) discard; c.rgb /= c.a;
          float n = texture2D(aux, (floor(vU) + 0.5) / z).b, l = dot(c.rgb, vec3(0.3, 0.55, 0.15));
          vec3 batu = mix(vec3(0.075, 0.085, 0.115), vec3(0.34, 0.37, 0.43), smoothstep(0.0, 0.8, pow(l, 0.7))) + warna * 0.07;
          gl_FragColor = vec4(mix(c.rgb * (1.0 + n * 0.4 * terang), batu, redup), mix(1.0, 0.86, redup));
        }`,
    }));
    m.layers.set(1); m.scale.setScalar(1e-3); this.papan.push(m); return m;
  }
  override buang() { super.buang(); for (const m of this.papan) m.material.dispose(); this.bidang7.dispose(); }
}

/** shadernya dirakit di balik layar muat, jadi adegan tidak tersendat saat batunya pertama kali muncul. */
export function panaskanSapta(g: { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.Camera; post: { composer: { inputBuffer: THREE.WebGLRenderTarget } } }) {
  gambarDulu(g.renderer, g.scene, g.camera, g.post.composer.inputBuffer, () => { const b = new BatuSapta(g.renderer), grup = new THREE.Group(); b.tampil(0); grup.add(b.batu(0), b.batu(1, true)); g.scene.add(grup); return () => { g.scene.remove(grup); b.buang(); }; });
}

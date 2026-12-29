import type { RefObject } from "react";
import { panggung } from "./PanggungSarpana";

type Atur = { arah: number; gerak: string; putar: boolean; empat: boolean; lambat: boolean };

const BADAN = {
  kumbara: { alas: "", buat: () => import("@/game/tokoh/kumbara").then((m) => m.Kumbara), turun: -7, tegak: -8, lebar: 232 },
  beluhima: { alas: "es", buat: () => import("@/game/tokoh/beluhima").then((m) => m.Beluhima), turun: 0, tegak: 0, lebar: 238 },
  walangkaca: { alas: "kaca", buat: () => import("@/game/tokoh/walangkaca").then((m) => m.Walangkaca), turun: -12, tegak: -14, lebar: 248 },
} as const;
/** Monster berbadan 3D: dirender langsung ke kisi pikselnya, lalu ditaruh di meja studio yang sama dengan Sarpana. */
export function mesinBeluhima(id: keyof typeof BADAN, c: HTMLCanvasElement, atur: RefObject<Atur>, gagal: () => void) {
  const z = BADAN[id]; let mati = false, raf = 0, beres = () => {};
  void (async () => {
    const [THREE, Badan] = await Promise.all([import("three"), z.buat()]);
    if (mati) return;
    const r = new THREE.WebGLRenderer({ canvas: c, antialias: false, alpha: false }), b = new Badan(r), { w: W, h: H, ox, oy, anims } = b.meta;
    // Komposisi langsung di GPU. Tekstur panggung tetap sampai ukuran layar berubah.
    r.autoClear = false;
    const latar = new THREE.Texture();
    latar.magFilter = latar.minFilter = THREE.NearestFilter;
    latar.generateMipmaps = false;
    const m = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, depthTest: false, blending: THREE.NoBlending, uniforms: {
        a: { value: b.color }, aux: { value: b.aux }, bg: { value: latar }, sudut: { value: new THREE.Vector2() }, asal: { value: new THREE.Vector2() }
      },
      vertexShader: "void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `precision highp float; uniform sampler2D a, bg, aux; uniform vec2 sudut, asal; out vec4 o;
        void main(){
          ivec2 p=ivec2(gl_FragCoord.xy-sudut), q=p-ivec2(asal);
          o=texelFetch(bg,p,0);
          if(any(lessThan(q,ivec2(0))) || any(greaterThanEqual(q,textureSize(a,0)))) return;
          vec4 c = texelFetch(a, q, 0);
          if(c.a>.5) o=vec4(mix(c.rgb * 12.92, 1.055 * pow(max(c.rgb, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c.rgb)), 1.0);
          ${"pendar" in Badan ? Badan.pendar : ""}
        }`,
    });
    const layar = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), kam = new THREE.Camera();
    q.frustumCulled = false; layar.add(q);
    beres = () => { b.buang(); latar.dispose(); m.dispose(); q.geometry.dispose(); r.dispose(); r.forceContextLoss(); };
    let banyak = 0, dulu = performance.now(), jadwal = dulu, lama = "", waktu = 0, kedip = 2;
    const lamanya = (n: string) => anims[n].count / anims[n].fps;
    const gambar = (now: number) => {
      raf = requestAnimationFrame(gambar);
      const a = atur.current;
      if (document.hidden || (now < jadwal-1 && a.gerak === lama)) return;
      const interval = 1000 / (a.empat ? 24 : 30);
      jadwal = a.gerak !== lama ? now + interval : Math.max(jadwal + interval, now + interval * .5);
      const dt = Math.min(0.08, Math.max(0, now - dulu) / 1000), laju = dt * ((id === "kumbara" || a.gerak === "strike") && a.lambat ? 0.5 : 1); dulu = now;
      // lebar sayap selalu muat, juga di layar HP yang tegak
      const w = c.clientWidth, h = c.clientHeight;
      if (!w || !h) return;
      const panel = a.empat ? 2 : 1, tinggi = Math.max(a.empat ? 228 : 292, Math.ceil(z.lebar*h/w)), lebar = Math.max(1, Math.round(w*tinggi/h));
      if (banyak !== panel || c.width !== lebar * panel || c.height !== tinggi * panel) {
        banyak = panel;
        r.setSize(lebar*panel, tinggi*panel, false);
        const dasar = Math.round(tinggi / 2) + (a.empat ? 74 : 66) + (h > w * 1.05 ? z.tegak : z.turun);
        latar.image = panggung(lebar, tinggi, dasar, z.alas);
        latar.needsUpdate = true;
        m.uniforms.asal.value.set(Math.floor(lebar / 2) - ox, tinggi - dasar + oy - H);
      }
      if (a.gerak !== lama) { lama = a.gerak; waktu = 0; }
      waktu += laju; if (a.putar) a.arah = (a.arah + dt * 2.75) % 16;
      let n = a.gerak, t = waktu;
      if (n === "strike") {
        // ancang, serang, lalu istirahat sebentar sebelum mengulang
        const siap = lamanya("windup") + 0.12, kena = lamanya("strike"); t %= siap + kena + 0.9;
        if (t < siap) { n = "windup"; } else if (t < siap + kena) { t -= siap; } else { n = "idle"; t -= siap + kena; }
      } else if (id === "kumbara" && n === "windup") {
        const lama = lamanya(n);
        t %= 2*lama+1.15;
        t = Math.max(0, Math.min(t,2*lama+.8-t));
      } else if (!anims[n].loop) t %= lamanya(n) + 0.8;
      const k = t / lamanya(n); kedip -= dt; if (kedip < -0.13) kedip = 1.8 + Math.random() * 3;
      b.pose(n, anims[n].loop ? k % 1 : Math.min(1, k), laju, kedip < 0);
      (a.empat ? (id === "kumbara" ? [1.4,-1.4,6.6,9.4] : [14, 2, 10, 6]) : [a.arah]).forEach((d, i) => {
        const x = (i % 2) * lebar, y = (panel - 1 - Math.floor(i / 2)) * tinggi;
        b.render((-d * Math.PI) / 8, 0.25);
        m.uniforms.sudut.value.set(x,y);
        r.setViewport(x,y,lebar,tinggi);
        r.render(layar, kam);
      });
    };
    raf = requestAnimationFrame(gambar);
  })().catch((e: unknown) => { console.error(e); if (!mati) gagal(); });
  return () => { mati = true; cancelAnimationFrame(raf); beres(); };
}

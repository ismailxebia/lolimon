import type { RefObject } from "react";
import { panggung } from "./PanggungSarpana";

type Atur = { arah: number; gerak: string; putar: boolean; empat: boolean; lambat: boolean };

/** Beluhima berbadan 3D: dirender langsung ke kisi pikselnya, lalu ditaruh di meja studio yang sama dengan Sarpana. */
export function mesinBeluhima(c: HTMLCanvasElement, atur: RefObject<Atur>, gagal: () => void) {
  let mati = false, raf = 0, beres = () => {};
  void (async () => {
    const [THREE, { Beluhima }] = await Promise.all([import("three"), import("@/game/tokoh/beluhima")]);
    if (mati) return;
    const ctx = c.getContext("2d")!, r = new THREE.WebGLRenderer({ antialias: false, alpha: true, premultipliedAlpha: false }), b = new Beluhima(r), { w: W, h: H, ox, oy, anims } = b.meta;
    r.setPixelRatio(1); r.setSize(W, H, false);
    const m = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, depthTest: false, blending: THREE.NoBlending, uniforms: { a: { value: b.color } },
      vertexShader: "void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `precision highp float; uniform sampler2D a; out vec4 o;
        void main(){ vec4 c = texelFetch(a, ivec2(gl_FragCoord.xy), 0); o = c.a > 0.5 ? vec4(mix(c.rgb * 12.92, 1.055 * pow(max(c.rgb, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c.rgb)), 1.0) : vec4(0.0); }`,
    });
    const layar = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), kam = new THREE.Camera();
    q.frustumCulled = false; layar.add(q);
    beres = () => { b.buang(); m.dispose(); q.geometry.dispose(); r.dispose(); r.forceContextLoss(); };
    let bg: HTMLCanvasElement | undefined, dasar = 0, dulu = performance.now(), lama = "", waktu = 0, kedip = 2;
    const lamanya = (n: string) => anims[n].count / anims[n].fps;
    const gambar = (now: number) => {
      raf = requestAnimationFrame(gambar);
      const a = atur.current, dt = Math.min(0.05, Math.max(0, now - dulu) / 1000), laju = dt * (a.gerak === "strike" && a.lambat ? 0.5 : 1); dulu = now;
      // lebar sayap selalu muat, juga di layar HP yang tegak
      const panel = a.empat ? 2 : 1, tinggi = Math.max(a.empat ? 228 : 292, Math.ceil((238 * c.clientHeight) / Math.max(1, c.clientWidth))), lebar = Math.max(1, Math.round((c.clientWidth / Math.max(1, c.clientHeight)) * tinggi));
      if (!bg || c.width !== lebar * panel || c.height !== tinggi * panel || bg.height !== tinggi) { c.width = lebar * panel; c.height = tinggi * panel; dasar = Math.round(tinggi / 2) + (a.empat ? 74 : 66); bg = panggung(lebar, tinggi, dasar, true); }
      if (a.gerak !== lama) { lama = a.gerak; waktu = 0; }
      waktu += laju; if (a.putar) a.arah = (a.arah + dt * 2.75) % 16;
      let n = a.gerak, t = waktu;
      if (n === "strike") {
        // ancang, sambar, lalu melayang sebentar sebelum mengulang
        const siap = lamanya("windup") + 0.12, kena = lamanya("strike"); t %= siap + kena + 0.9;
        if (t < siap) { n = "windup"; } else if (t < siap + kena) { t -= siap; } else { n = "idle"; t -= siap + kena; }
      } else if (!anims[n].loop) t %= lamanya(n) + 0.8;
      const k = t / lamanya(n); kedip -= dt; if (kedip < -0.13) kedip = 1.8 + Math.random() * 3;
      b.pose(n, anims[n].loop ? k % 1 : Math.min(1, k), laju, kedip < 0);
      (a.empat ? [14, 2, 10, 6] : [a.arah]).forEach((d, i) => {
        const x = (i % 2) * lebar, y = Math.floor(i / 2) * tinggi;
        b.render((-d * Math.PI) / 8, 0.25); r.setRenderTarget(null); r.render(layar, kam);
        ctx.save(); ctx.beginPath(); ctx.rect(x, y, lebar, tinggi); ctx.clip();
        ctx.drawImage(bg!, x, y); ctx.drawImage(r.domElement, x + Math.floor(lebar / 2) - ox, y + dasar - oy); ctx.restore();
      });
    };
    raf = requestAnimationFrame(gambar);
  })().catch((e: unknown) => { console.error(e); if (!mati) gagal(); });
  return () => { mati = true; cancelAnimationFrame(raf); beres(); };
}

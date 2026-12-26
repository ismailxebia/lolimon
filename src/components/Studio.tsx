"use client";

import { useEffect, useRef, useState } from "react";
import { STUDIO } from "@/game/tokoh/karakter";
import css from "./Studio.module.css";

const KLIP = [["idle", "Diam"], ["walk", "Jalan"], ["jelajah", "Jelajah"], ["lari", "Lari"], ["talk", "Bicara"], ["command", "Perintah"], ["brace", "Bertahan"], ["win", "Menang"], ["lose", "Kalah"]] as const;
const ARAH = [[0, "Depan"], [26, "Serong (konsep)"], [90, "Samping"], [135, "Serong belakang"], [180, "Belakang"]] as const;

const AWAL = { tokoh: Object.keys(STUDIO)[0], yaw: 26, klip: "idle", laju: 1, putar: false };

/** meja periksa tokoh 3D berpiksel: putar bebas, ganti gerakan, lambatkan. */
export default function Studio() {
  const kanvas = useRef<HTMLCanvasElement>(null), atur = useRef(AWAL);
  const [ui, setUi] = useState(AWAL), [galat, setGalat] = useState("");
  const ubah = (p: Partial<typeof ui>) => { atur.current = { ...atur.current, ...p }; setUi(atur.current); };
  useEffect(() => {
    let raf = 0, mati = false, beres = () => {};
    void (async () => {
      const THREE = await import("three"), { Tokoh, W, H } = await import("@/game/tokoh/piksel"), { KLIP: K } = await import("@/game/tokoh/gerak");
      if (mati || !kanvas.current) return;
      const c = kanvas.current, r = new THREE.WebGLRenderer({ canvas: c, antialias: false }), semua: Record<string, InstanceType<typeof Tokoh>> = {};
      let t = (semua[atur.current.tokoh] = new Tokoh(r, STUDIO[atur.current.tokoh]));
      const m = new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3, depthTest: false, uniforms: { a: { value: t.color }, uk: { value: new THREE.Vector2() } },
        vertexShader: "void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }",
        fragmentShader: `precision highp float; uniform sampler2D a; uniform vec2 uk; out vec4 o;
          void main(){ float k = max(1.0, floor(min(uk.x / ${W}.0, uk.y / ${H}.0))); vec2 p = floor((gl_FragCoord.xy - floor((uk - vec2(${W}.0, ${H}.0) * k) * 0.5)) / k);
            vec4 c = p.x < 0.0 || p.y < 0.0 || p.x >= ${W}.0 || p.y >= ${H}.0 ? vec4(0.0) : texelFetch(a, ivec2(p), 0);
            vec3 bg = vec3(118.0, 130.0, 140.0) / 255.0; float by = length((p - vec2(36.0, 7.0)) / vec2(17.0, 3.2)) < 1.0 ? 0.82 : 1.0;
            o = vec4(c.a > 0.5 ? mix(c.rgb * 12.92, 1.055 * pow(max(c.rgb, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c.rgb)) : bg * by, 1.0); }`,
      });
      const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), kam = new THREE.Camera();
      q.frustumCulled = false; s.add(q);
      const ukur = () => { const d = Math.min(2, window.devicePixelRatio || 1); r.setPixelRatio(d); r.setSize(c.clientWidth, c.clientHeight, false); m.uniforms.uk.value.set(c.width, c.height); };
      ukur(); window.addEventListener("resize", ukur);
      let last = performance.now(), jam = 0, klip = "", kedip = 2;
      const gambar = (now: number) => {
        raf = requestAnimationFrame(gambar);
        const dt = Math.min(0.05, Math.max(0, now - last) / 1000), A = atur.current; last = now;
        t = semua[A.tokoh] ??= new Tokoh(r, STUDIO[A.tokoh]); m.uniforms.a.value = t.color;
        if (A.klip !== klip) { klip = A.klip; jam = 0; }
        const k = K[klip], lama = k.count / k.fps;
        jam += (dt * A.laju) / lama; if (!k.loop && jam > 1.9) jam = 0;
        kedip -= dt; if (kedip < -0.13) kedip = 1.8 + Math.random() * 3;
        const yaw = A.putar ? ((A.yaw + dt * 40 + 180) % 360) - 180 : A.yaw; if (A.putar) ubah({ yaw });
        t.pose(klip, k.loop ? jam % 1 : Math.min(1, jam), dt * A.laju, kedip < 0);
        t.render((yaw * Math.PI) / 180, 0.07);
        r.setRenderTarget(null); r.render(s, kam);
      };
      raf = requestAnimationFrame(gambar);
      if (process.env.NODE_ENV !== "production") Object.assign(window, { __tokoh: t, __henti: () => cancelAnimationFrame(raf), __karakter: STUDIO, __coba: (k: (typeof STUDIO)[string]) => new Tokoh(r, k) });
      beres = () => { window.removeEventListener("resize", ukur); for (const x of Object.values(semua)) x.buang(); r.dispose(); };
    })().catch((e: unknown) => { console.error(e); setGalat(e instanceof Error ? e.message : String(e)); });
    return () => { mati = true; cancelAnimationFrame(raf); beres(); };
  }, []);
  const seret = useRef<number | null>(null);
  return (
    <main className={css.akar}>
      <canvas
        ref={kanvas} className={css.kanvas} aria-label="Pratinjau tokoh, seret untuk memutar"
        onPointerDown={(e) => { seret.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { if (seret.current === null) return; const d = e.clientX - seret.current; seret.current = e.clientX; ubah({ yaw: ((atur.current.yaw + d * 0.6 + 540) % 360) - 180, putar: false }); }}
        onPointerUp={() => { seret.current = null; }} onPointerCancel={() => { seret.current = null; }}
      />
      {galat && <p className={css.galat}>Studio butuh WebGL 2. {galat}</p>}
      <section className={css.panel}>
        <h1 className={css.judul}>Studio tokoh: {STUDIO[ui.tokoh].nama}</h1>
        <div className={css.tab} role="tablist" aria-label="Tokoh">
          {Object.entries(STUDIO).map(([id, k], i, semua) => (
            <button
              key={id} role="tab" aria-selected={ui.tokoh === id} tabIndex={ui.tokoh === id ? 0 : -1} onClick={() => ubah({ tokoh: id })}
              onKeyDown={(e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return; e.preventDefault(); const n = (i + d + semua.length) % semua.length; ubah({ tokoh: semua[n][0] }); (e.currentTarget.parentElement?.children[n] as HTMLElement).focus(); }}
            >{k.nama}</button>
          ))}
        </div>
        <div className={css.grup}><h2>Gerakan</h2><div>{KLIP.map(([k, n]) => <button key={k} aria-pressed={ui.klip === k} onClick={() => ubah({ klip: k })}>{n}</button>)}</div></div>
        <div className={css.grup}><h2>Arah</h2><div>{ARAH.map(([a, n]) => <button key={a} aria-pressed={!ui.putar && Math.abs(ui.yaw - a) < 1} onClick={() => ubah({ yaw: a, putar: false })}>{n}</button>)}<button aria-pressed={ui.putar} onClick={() => ubah({ putar: !ui.putar })}>Putar terus</button></div>
          <input type="range" min={-180} max={180} step={1} value={Math.round(ui.yaw)} aria-label="Sudut" onChange={(e) => ubah({ yaw: +e.target.value, putar: false })} /></div>
        <div className={css.grup}><h2>Kecepatan</h2><div>{[1, 0.5, 0.2].map((k) => <button key={k} aria-pressed={ui.laju === k} onClick={() => ubah({ laju: k })}>{k}x</button>)}</div></div>
      </section>
    </main>
  );
}

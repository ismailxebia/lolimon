/** npm run sprites            -> bake semua sheet ke public/sprites
 *  npm run sprites -- --only raka,kala  -> hanya karakter tertentu
 *  npm run sprites -- --preview raka    -> contoh cepat ke folder .preview
 *  potret dari gambar hasil generate: taruh di tools/potret/ (lihat impor.ts) */
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { cpus } from "node:os";
import { fileURLToPath } from "node:url";
import { PNG } from "pngjs";
import { MODELS, PPU, PITCH, DIRS } from "./models";
import { render, type Frame } from "./sdf";
import { BUSTS, FACES, SIZE, drawBust } from "./portraits";
import { impor, sumber } from "./impor";

type Job = { m: string; a: number; f: number; dir: number };
const one = (j: Job): Frame => {
  const M = MODELS[j.m];
  return render(M.build(M.anims[j.a].frames[j.f]), M.mats, { w: M.w, h: M.h, ox: M.ox, oy: M.oy, ppu: (M.ppu ?? PPU) * (M.besar ?? 1), pitch: M.pitch ?? PITCH, yaw: (j.dir * 360) / (M.dirs ?? DIRS), edge: M.edge });
};

if (!isMainThread) {
  parentPort!.on("message", (j: Job & { id: number }) => {
    const r = one(j);
    parentPort!.postMessage({ id: j.id, color: r.color, aux: r.aux });
  });
} else {
  const args = process.argv.slice(2);
  const pv = args.indexOf("--preview");
  const oi = args.indexOf("--only");
  const only = (pv >= 0 ? args[pv + 1] : oi >= 0 ? args[oi + 1] : undefined)?.split(",");
  // tokoh 3D (misalnya damar) tidak punya lembar sprite, hanya potret
  const names = (only ?? Object.keys(MODELS)).filter((n) => MODELS[n]), faceOnly = (only ?? Object.keys(BUSTS)).filter((n) => (BUSTS[n] || sumber(n)) && !MODELS[n]);
  const out = fileURLToPath(new URL(pv >= 0 ? "../../.preview/" : "../../public/sprites/", import.meta.url));
  mkdirSync(out, { recursive: true });

  const file = fileURLToPath(import.meta.url);
  const pool = Array.from({ length: Math.max(2, cpus().length - 2) }, () => new Worker(file, { execArgv: process.execArgv, workerData }));
  let next = 0;
  const waiting = new Map<number, (r: Frame) => void>();
  const free = [...pool];
  const queue: (Job & { id: number })[] = [];
  const pump = () => {
    while (free.length && queue.length) free.pop()!.postMessage(queue.shift());
  };
  for (const w of pool)
    w.on("message", (r) => {
      free.push(w);
      waiting.get(r.id)!(r);
      waiting.delete(r.id);
      pump();
    }).on("error", (e) => { console.error(e); process.exit(1); });
  const run = (j: Job) => new Promise<Frame>((ok) => {
    const id = next++;
    waiting.set(id, ok);
    queue.push({ ...j, id });
    pump();
  });
  const blit = (png: PNG, src: Uint8Array, w: number, h: number, X: number, Y: number) => {
    for (let y = 0; y < h; y++) png.data.set(src.subarray(y * w * 4, (y + 1) * w * 4), ((Y + y) * png.width + X) * 4);
  };

  /** gambar di tools/potret/ menang atas gambar kode. */
  const potret = async (n: string) => {
    const dari = sumber(n) ? await impor(n) : FACES.map((f) => drawBust(n, f));
    const face = new PNG({ width: SIZE.w * FACES.length, height: SIZE.h });
    dari.forEach((s, i) => blit(face, s, SIZE.w, SIZE.h, i * SIZE.w, 0));
    writeFileSync(out + n + ".potret.png", PNG.sync.write(face));
  };

  const t0 = Date.now();
  if (pv < 0) for (const n of faceOnly) { await potret(n); console.log(`${n}: potret`); }
  const meta: Record<string, unknown> = oi >= 0 && existsSync(out + "meta.json") ? JSON.parse(readFileSync(out + "meta.json", "utf8")) : {};
  await Promise.all(
    names.map(async (n) => {
      const M = MODELS[n];
      const list = M.anims.flatMap((a, ai) => a.frames.map((_, f) => ({ a: ai, f })));
      const cols = pv >= 0 ? list.filter((l) => l.f === 0 || l.f === M.anims[l.a].frames.length - 1 && M.anims[l.a].name !== "idle") : list;
      const nd = M.dirs ?? DIRS;
      const dirs = pv >= 0 && nd > 1 ? [0, 1, 2, 3, 4, 7].map(i => i * nd / 8) : Array.from({ length: nd }, (_, i) => i);
      const color = new PNG({ width: cols.length * M.w, height: dirs.length * M.h });
      const aux = new PNG({ width: color.width, height: color.height });
      await Promise.all(dirs.flatMap((d, y) => cols.map(async (c, x) => {
        const fr = await run({ m: n, a: c.a, f: c.f, dir: d });
        let edge = 0;
        for (let i = 0; i < M.w; i++) edge += +(fr.color[i * 4 + 3] > 0) + +(fr.color[((M.h - 1) * M.w + i) * 4 + 3] > 0);
        for (let i = 0; i < M.h; i++) edge += +(fr.color[i * M.w * 4 + 3] > 0) + +(fr.color[(i * M.w + M.w - 1) * 4 + 3] > 0);
        if (edge) console.warn(`terpotong: ${n} ${M.anims[c.a].name}#${c.f} dir${d} (${edge}px)`);
        blit(color, fr.color, M.w, M.h, x * M.w, y * M.h);
        blit(aux, fr.aux, M.w, M.h, x * M.w, y * M.h);
      })));
      writeFileSync(out + n + ".png", PNG.sync.write(color));
      // alpha penuh supaya normal tidak rusak oleh premultiply browser
      // normal dibulatkan ke 16 tahap: tetap cukup halus untuk piksel, berkas jauh lebih kecil
      for (let i = 0; i < aux.data.length; i += 4) {
        aux.data[i] = Math.min(255, Math.round(aux.data[i] / 16) * 16);
        aux.data[i + 1] = Math.min(255, Math.round(aux.data[i + 1] / 16) * 16);
        aux.data[i + 3] = 255;
      }
      writeFileSync(out + n + ".aux.png", PNG.sync.write(aux));
      if (pv < 0 && (BUSTS[n] || sumber(n))) await potret(n);
      let start = 0;
      const anims: Record<string, unknown> = {};
      for (const a of M.anims) {
        anims[a.name] = { start, count: a.frames.length, fps: a.fps, loop: a.loop };
        start += a.frames.length;
      }
      meta[n] = { w: M.w, h: M.h, ox: M.ox, oy: M.oy, cols: list.length, dirs: nd, ppu: M.ppu ?? PPU, anims };
      console.log(`${n}: ${cols.length}x${dirs.length} frame, ${color.width}x${color.height}`);
    }),
  );
  if (pv < 0) writeFileSync(out + "meta.json", JSON.stringify(meta, null, 1));
  console.log(((Date.now() - t0) / 1000).toFixed(1) + "s");
  // tutup worker satu per satu; process.exit saat worker hidup bisa macet
  await Promise.all(pool.map((w) => w.terminate()));
}

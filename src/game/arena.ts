/** Balairung candi: arena berundak, pilar, relief Kala, cahaya jendela. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { arenaTex, bannerTex, brickTex, foliageTex, friezeTex, goboTex, groundTex, rng, type Tex } from "./textures";
import { spriteMaterial, type Sheet } from "./sprite";

const PPU = 32;
export const FLOOR = -0.95; // pelataran bawah
export const HALL = { x: 12, z: 13.5, top: 10 };
export const LIGHT_POS = new THREE.Vector3(-17, 14.5, 5);

type V = [number, number, number];

/** kumpulkan kotak ber-UV skala dunia, lalu gabung per material. */
class Bin {
  geos: THREE.BufferGeometry[] = [];
  constructor(private tex: { w: number; h: number }) {}
  box(c: V, s: V, tint = 1, rot: V = [0, 0, 0], uvOff = 0) {
    const g = new THREE.BoxGeometry(s[0], s[1], s[2]);
    const uv = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position;
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
      const x = p.getX(i) + c[0], y = p.getY(i) + c[1], z = p.getZ(i) + c[2];
      const u = nx > 0.5 ? z : x, v = ny > 0.5 ? z : y;
      uv.setXY(i, ((u + uvOff) * PPU) / this.tex.w, ((v + uvOff * 0.37) * PPU) / this.tex.h);
      // gelap ke bawah = AO murah
      const k = tint * (ny > 0.5 ? 1 : p.getY(i) < 0 ? 0.62 : 1);
      col.set([k, k, k], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    if (rot[0] || rot[1] || rot[2]) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)));
    g.translate(...c);
    this.geos.push(g);
    return this;
  }
  mesh(mat: THREE.Material, cast = true) {
    const m = new THREE.Mesh(mergeGeometries(this.geos), mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    return m;
  }
}
const std = (t: Tex, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.92, metalness: 0, vertexColors: true, ...extra });

export interface Arena {
  key: THREE.SpotLight;
  hemi: THREE.HemisphereLight;
  fill: THREE.DirectionalLight;
  braziers: { light: THREE.PointLight; pos: THREE.Vector3; seed: number }[];
  gate: THREE.PointLight;
  rockMat: THREE.MeshStandardMaterial;
  runes: { value: number };
  runeColor: { value: THREE.Color };
  /** 0 = siang tenang, 1 = gelap mencekam. */
  gloom: number;
  /** malam bulan: jendela dan berkas mataharinya ikut padam. */
  malam: number;
  /** arah cahaya untuk bayangan tokoh; dipakai bersama keempat tokoh. */
  arahBayang: THREE.Vector3;
  setMood: (color: THREE.ColorRepresentation) => void;
  /** warna suasana gelap yang terakhir dipasang. */
  mood: THREE.Color;
  update: (t: number, look: THREE.Vector3, cam: THREE.Camera, adegan?: boolean) => void;
}

export function buildArena(scene: THREE.Scene, sheets: Record<string, Sheet>): Arena {
  const rd = rng(42);
  const R = (a: number, b: number) => a + rd() * (b - a);
  const brick = brickTex(3, 256, 16, 0.32), big = brickTex(9, 256, 32, 0.42), ground = groundTex(4), frieze = friezeTex(2);
  const mBrick = std(brick), mBig = std(big), mGround = std(ground), mFrieze = std(frieze);
  const bB = new Bin(brick), bG = new Bin(big), bF = new Bin(frieze), bWall = new Bin(big);

  /* ---- lantai arena ---- */
  const AX = 11, AZ = 13;
  const at = arenaTex(AX, AZ);
  const runes = { value: 0 }, runeColor = { value: new THREE.Color("#ff9a3c") };
  const mArena = new THREE.MeshStandardMaterial({ map: at.map, normalMap: at.normal, roughness: 0.78 });
  mArena.onBeforeCompile = (s) => {
    s.uniforms.uRunes = runes; s.uniforms.uRuneCol = runeColor; s.uniforms.uGlowMap = { value: at.glow };
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uRunes; uniform vec3 uRuneCol; uniform sampler2D uGlowMap;")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += uRuneCol * texture2D(uGlowMap, vMapUv).r * uRunes;");
  };
  const top = new THREE.Mesh(new THREE.PlaneGeometry(AX, AZ).rotateX(-Math.PI / 2), mArena);
  top.receiveShadow = true;
  scene.add(top);
  // tepi arena: balok kasar + pita ukir
  for (const [ax, len, fix] of [[0, AX, AZ / 2], [0, AX, -AZ / 2], [1, AZ, AX / 2], [1, AZ, -AX / 2]] as const) {
    const s = Math.sign(fix);
    let p = -len / 2 - 0.3;
    while (p < len / 2 + 0.3) {
      const w = Math.min(R(0.5, 1.05), len / 2 + 0.32 - p);
      if (w < 0.1) break;
      const c = p + w / 2, d = R(0.42, 0.56), up = R(-0.05, 0.08);
      const gate = ax === 0 && Math.abs(c) < 1.7;
      if (!gate) bB.box(ax ? [fix + s * d / 2 - s * 0.06, -0.14 + up, c] : [c, -0.14 + up, fix + s * d / 2 - s * 0.06], ax ? [d, 0.3, w - 0.02] : [w - 0.02, 0.3, d], R(0.86, 1.12), [R(-0.02, 0.02), R(-0.03, 0.03), R(-0.02, 0.02)], rd() * 8);
      p += w;
    }
    bF.box(ax ? [fix + s * 0.12, -0.47, 0] : [0, -0.47, fix + s * 0.12], ax ? [0.4, 0.44, len + 0.2] : [len + 0.2, 0.44, 0.4], 0.92);
    p = -len / 2 - 0.45;
    while (p < len / 2 + 0.45) {
      const w = R(0.7, 1.3), c = p + w / 2, d = R(0.55, 0.85);
      bG.box(ax ? [fix + s * d / 2 - s * 0.1, -0.82, c] : [c, -0.82, fix + s * d / 2 - s * 0.1], ax ? [d, 0.34, w - 0.03] : [w - 0.03, 0.34, d], R(0.75, 0.98), [0, R(-0.03, 0.03), 0], rd() * 8);
      p += w;
    }
  }
  // tangga depan & belakang dengan pipi batu
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) bB.box([0, -0.12 - i * 0.24, s * (AZ / 2 + 0.2 + i * 0.36)], [3.0, 0.24, 0.42], 1.08 - i * 0.06, [0, 0, 0], i * 1.7);
    for (const x of [-1.72, 1.72]) {
      bB.box([x, -0.28, s * (AZ / 2 + 0.72)], [0.42, 0.46, 1.7], 1.05, [s * 0.52, 0, 0], x);
      bB.box([x, -0.02, s * (AZ / 2 + 0.05)], [0.56, 0.62, 0.56], 1.1, [0, 0, 0], x * 3);
    }
  }

  /* ---- pelataran + dinding ---- */
  const gnd = new THREE.PlaneGeometry(HALL.x * 2, HALL.z * 2).rotateX(-Math.PI / 2);
  const guv = gnd.attributes.uv;
  for (let i = 0; i < guv.count; i++) guv.setXY(i, (guv.getX(i) * HALL.x * 2 * PPU) / 256, (guv.getY(i) * HALL.z * 2 * PPU) / 256);
  gnd.setAttribute("color", new THREE.BufferAttribute(new Float32Array(gnd.attributes.position.count * 3).fill(0.85), 3));
  const floor = new THREE.Mesh(gnd, mGround);
  floor.position.y = FLOOR;
  floor.receiveShadow = true;
  scene.add(floor);

  const WINZ = [-6.6, 0, 6.6], WY = 6.6, WW = 2.7, WH = 3.4;
  const H = HALL.top - FLOOR, my = FLOOR + H / 2;
  // dinding kiri: disusun di sekitar jendela
  const wx = -HALL.x - 0.4;
  bWall.box([wx, FLOOR + (WY - WH / 2 - FLOOR) / 2, 0], [0.8, WY - WH / 2 - FLOOR, HALL.z * 2], 0.95);
  bWall.box([wx, (WY + WH / 2 + HALL.top) / 2, 0], [0.8, HALL.top - WY - WH / 2, HALL.z * 2], 0.7);
  const zs = [-HALL.z, ...WINZ.flatMap((z) => [z - WW / 2, z + WW / 2]), HALL.z];
  for (let i = 0; i < zs.length; i += 2) bWall.box([wx, WY, (zs[i] + zs[i + 1]) / 2], [0.8, WH, zs[i + 1] - zs[i]], 0.95);
  bWall.box([HALL.x + 0.4, my, 0], [0.8, H, HALL.z * 2], 0.9);
  bWall.box([0, my, -HALL.z - 0.4], [HALL.x * 2 + 1.6, H, 0.8], 0.95);
  bWall.box([0, my, HALL.z + 0.4], [HALL.x * 2 + 1.6, H, 0.8], 0.85);
  // batu menonjol acak supaya dinding tidak datar
  for (let i = 0; i < 210; i++) {
    const side = i % 4, w = R(0.7, 1.5), h = R(0.4, 0.95), y = FLOOR + R(0.3, H - 1.5) * Math.pow(rd(), 0.5), d = R(0.12, 0.38);
    if (side < 2) {
      const z = R(-HALL.z + 1, HALL.z - 1);
      if (side === 0 && y > WY - 2.3 && y < WY + 2.4 && WINZ.some((q) => Math.abs(q - z) < 2.6)) continue;
      bG.box([(side ? 1 : -1) * (HALL.x - d / 2 + 0.05), y, z], [d, h, w], R(0.8, 1.1), [0, 0, 0], rd() * 8);
    } else {
      const x = R(-HALL.x + 1, HALL.x - 1);
      if (side === 2 && Math.abs(x) < 4 && y < 7) continue;
      bG.box([x, y, (side === 2 ? -1 : 1) * (HALL.z - d / 2 + 0.05)], [w, h, d], R(0.8, 1.1), [0, 0, 0], rd() * 8);
    }
  }
  // sabuk ukir di dinding
  for (const y of [3.1, 8.9]) {
    if (y > 4) bF.box([-HALL.x + 0.12, y, 0], [0.34, 0.5, HALL.z * 2], 1);
    else bF.box([-HALL.x + 0.12, y, 0], [0.34, 0.5, HALL.z * 2], 1);
    bF.box([HALL.x - 0.12, y, 0], [0.34, 0.5, HALL.z * 2], 0.9);
    bF.box([0, y, HALL.z - 0.12], [HALL.x * 2, 0.5, 0.34], 0.9);
    for (const s of [-1, 1]) bF.box([s * 8.1, y, -HALL.z + 0.12], [7.8, 0.5, 0.34], 1);
  }

  /* ---- jendela bercahaya ---- */
  const paneMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.2, 4.7, 3.7) });
  const lattice = new Bin(brick);
  for (const z of WINZ) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(WW, WH).rotateY(Math.PI / 2), paneMat);
    pane.position.set(-HALL.x - 0.55, WY, z);
    scene.add(pane);
    for (const o of [-1, 0, 1, 2]) lattice.box([-HALL.x - 0.28, WY, z + (o - 0.5) * (WW / 3)], [0.2, WH, 0.13], 0.7);
    for (const o of [-2, -1, 0, 1, 2]) lattice.box([-HALL.x - 0.28, WY + o * (WH / 4), z], [0.18, 0.12, WW], 0.7);
    bF.box([-HALL.x + 0.02, WY - WH / 2 - 0.2, z], [0.7, 0.36, WW + 0.7], 1.05);
    bB.box([-HALL.x + 0.02, WY + WH / 2 + 0.18, z], [0.6, 0.36, WW + 0.9], 1.05);
  }
  scene.add(lattice.mesh(mBrick, false));

  /* ---- pilar ---- */
  const pillars: [number, number, number][] = [[-7.6, -9.6, 1], [-7.6, -3.3, 1], [-7.6, 3.3, 0.36], [-7.6, 9.6, 1], [7.6, -9.6, 1], [7.6, -3.3, 1], [7.6, 3.3, 1], [7.6, 9.6, 1]];
  const posts: { g: THREE.Group; x: number; z: number }[] = [];
  for (const [x, z, k] of pillars) {
    const pB = new Bin(brick), pG = new Bin(big), pF = new Bin(frieze), grp = new THREE.Group();
    const hh = H * k;
    pG.box([x, FLOOR + 0.3, z], [1.9, 0.6, 1.9], 0.95, [0, 0, 0], x);
    pF.box([x, FLOOR + 0.82, z], [1.62, 0.44, 1.62], 1);
    pB.box([x, FLOOR + 1.15, z], [1.4, 0.24, 1.4], 1.05, [0, 0, 0], z);
    const n = Math.round((hh - 2.2) / 0.95);
    for (let i = 0; i < n; i++) pB.box([x + R(-0.03, 0.03), FLOOR + 1.27 + (i + 0.5) * 0.95, z + R(-0.03, 0.03)], [1.12 + R(-0.03, 0.05), 0.94, 1.12 + R(-0.03, 0.05)], R(0.9, 1.08), [0, R(-0.02, 0.02), 0], rd() * 8);
    if (k === 1) {
      pF.box([x, HALL.top - 1.0, z], [1.5, 0.5, 1.5], 1);
      pG.box([x, HALL.top - 0.4, z], [1.9, 0.8, 1.9], 0.9);
    } else {
      bB.box([x + 0.1, FLOOR + hh - 0.7, z], [0.8, 0.5, 0.7], 1, [0.1, 0.5, 0.14]);
      bG.box([x + 2.0, FLOOR + 0.5, z + 0.9], [1.1, 1.0, 1.0], 0.95, [0.1, 0.7, 0.2]);
      bB.box([x + 1.1, FLOOR + 0.35, z + 2.1], [1.0, 0.8, 0.9], 0.95, [0.4, 0.3, 0.1]);
    }
    grp.add(pB.mesh(mBrick), pG.mesh(mBig), pF.mesh(mFrieze));
    scene.add(grp);
    posts.push({ g: grp, x, z });
  }
  // balok langit-langit
  for (const z of [-9.6, -3.3, 3.3, 9.6]) bB.box([0, HALL.top - 0.1, z], [HALL.x * 2, 0.75, 1.1], 0.6);
  for (const x of [-7.6, 7.6]) bB.box([x, HALL.top + 0.3, 0], [1.1, 0.7, HALL.z * 2], 0.6);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(HALL.x * 2, HALL.z * 2).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x07060c }));
  ceil.position.y = HALL.top + 0.5;
  scene.add(ceil);

  /* ---- gerbang Kala di dinding belakang ---- */
  const gz = -HALL.z;
  bG.box([-2.75, FLOOR + 1.9, gz + 0.7], [1.5, 3.8, 1.5], 1).box([2.75, FLOOR + 1.9, gz + 0.7], [1.5, 3.8, 1.5], 1, [0, 0, 0], 3);
  bF.box([-2.75, FLOOR + 3.95, gz + 0.75], [1.8, 0.5, 1.8], 1.1).box([2.75, FLOOR + 3.95, gz + 0.75], [1.8, 0.5, 1.8], 1.1);
  bG.box([0, FLOOR + 4.4, gz + 0.6], [7.6, 0.6, 1.3], 1, [0, 0, 0], 5);
  for (let i = 0; i < 3; i++) bB.box([0, FLOOR + 0.12 + i * 0.22, gz + 1.9 - i * 0.4], [4 - i * 0.1, 0.22, 0.42], 1);
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(4, 4.4), new THREE.MeshBasicMaterial({ color: 0x03060a }));
  dark.position.set(0, FLOOR + 2.1, gz + 0.12);
  scene.add(dark);
  const kala = sheets.kala, km = kala.meta;
  const kMat = spriteMaterial(kala);
  kMat.u.uCell.value.set(0, 0, 1, 1);
  kMat.u.uNear.value = 0;
  kMat.u.uGlow.value = 2.2;
  const kMesh = new THREE.Mesh(new THREE.PlaneGeometry(km.w / 30, km.h / 30), kMat);
  kMesh.position.set(0, FLOOR + 6.35, gz + 1.32);
  kMesh.rotation.x = 0.1;
  scene.add(kMesh);
  const kBack = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ visible: false }));
  scene.add(kBack);

  scene.add(bB.mesh(mBrick), bG.mesh(mBig), bF.mesh(mFrieze), bWall.mesh(mBig, false));

  /* ---- arca penjaga: billboard 8 arah ---- */
  const statues: { m: THREE.Mesh; mat: ReturnType<typeof spriteMaterial>; f: number }[] = [];
  const am = sheets.arca.meta;
  const statue = (x: number, z: number, f: number, sc = 1.25) => {
    const mat = spriteMaterial(sheets.arca);
    const g = new THREE.PlaneGeometry(am.w / PPU, am.h / PPU);
    g.translate((am.w / 2 - am.ox) / PPU, (am.oy - am.h / 2) / PPU, 0);
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, FLOOR, z);
    m.scale.setScalar(sc);
    scene.add(m);
    statues.push({ m, mat, f });
    const cast = new THREE.Mesh(new THREE.CapsuleGeometry(0.6, 1.4, 2, 6), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    cast.castShadow = true;
    cast.position.set(x, FLOOR + 1.3, z);
    scene.add(cast);
  };
  statue(-4.6, -10.3, 0.35, 1.45);
  statue(4.6, -10.3, -0.35, 1.45);
  statue(-10.2, 0, Math.PI / 2, 1.2);
  statue(10.2, 0, -Math.PI / 2, 1.2);
  statue(-4.6, 10.8, Math.PI - 0.35, 1.3);
  statue(4.6, 10.8, Math.PI + 0.35, 1.3);

  /* ---- bebatuan ---- */
  const rockMat = std(big, { vertexColors: false, flatShading: true, roughness: 0.95 });
  const rockGeo = (seed: number) => {
    const g = new THREE.IcosahedronGeometry(0.5, 1);
    const r = rng(seed), p = g.attributes.position;
    const seen = new Map<string, number>();
    for (let i = 0; i < p.count; i++) {
      const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join();
      if (!seen.has(k)) seen.set(k, 0.72 + r() * 0.5);
      const s = seen.get(k)!;
      p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.82, p.getZ(i) * s);
    }
    g.computeVertexNormals();
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + p.getY(i) * 0.5) * 0.24, (p.getZ(i) + p.getY(i)) * 0.24);
    return g;
  };
  const geos = [rockGeo(1), rockGeo(2), rockGeo(3)];
  const spots: [number, number, number, number][] = [];
  for (const [cx, cz, n, sp] of [[-6.6, 6.2, 8, 1.3], [6.7, -5.6, 7, 1.2], [-6.7, -6.4, 7, 1.2], [6.6, 6.5, 6, 1.1], [-10, 5, 7, 1.5], [10, -7, 7, 1.5], [-10.4, -8.5, 6, 1.4], [2.8, -9.2, 4, 0.8], [-3, 9.5, 5, 1]] as const)
    for (let i = 0; i < n; i++) spots.push([cx + R(-sp, sp), cz + R(-sp, sp), FLOOR, Math.pow(rd(), 1.7) * 1.2 + 0.22]);
  for (const [x, z, s] of [[-4.7, 1.3, 0.62], [-4.35, 1.9, 0.34], [-4.95, 2.2, 0.42], [4.6, 1.2, 0.72], [4.95, 0.4, 0.4], [4.2, 1.8, 0.28], [-4.7, -5.4, 0.7], [-4.0, -5.8, 0.36], [4.7, 5.4, 0.6], [4.1, 5.8, 0.3], [-3.6, -0.6, 0.2], [3.3, -0.9, 0.18]] as const) spots.push([x, z, 0, s]);
  geos.forEach((g, gi) => {
    const mine = spots.filter((_, i) => i % 3 === gi);
    const im = new THREE.InstancedMesh(g, rockMat, mine.length);
    const o = new THREE.Object3D();
    mine.forEach(([x, z, y, s], i) => {
      o.position.set(x, y + s * 0.25, z);
      o.rotation.set(R(-0.3, 0.3), rd() * 6.3, R(-0.3, 0.3));
      o.scale.setScalar(s);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
      const c = R(0.85, 1.25);
      im.setColorAt(i, new THREE.Color(c, c, c * 1.03));
    });
    im.castShadow = im.receiveShadow = true;
    scene.add(im);
  });

  /* ---- panji batik + dedaunan ---- */
  const sway: { m: THREE.ShaderMaterial | THREE.MeshLambertMaterial; u: { value: number } }[] = [];
  const cloth = (tex: THREE.Texture, amp: number, freq: number) => {
    const u = { value: 0 };
    const m = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      s.uniforms.uT = u;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", `#include <begin_vertex>
        { vec4 wp = modelMatrix * vec4(position, 1.0); float k = 1.0 - uv.y;
          transformed.z += sin(uT * ${freq.toFixed(2)} + wp.x * 1.3 + wp.z + k * 3.2) * ${amp.toFixed(3)} * k;
          transformed.x += sin(uT * ${(freq * 0.7).toFixed(2)} + wp.z * 1.7 + k * 2.0) * ${(amp * 0.4).toFixed(3)} * k; }`);
    };
    sway.push({ m, u });
    return m;
  };
  const banner = cloth(bannerTex(), 0.16, 1.5);
  const bgeo = new THREE.PlaneGeometry(1.0, 3.2, 1, 10);
  for (const [x, z] of [[-7.6, -9.6], [-7.6, -3.3], [7.6, -9.6], [7.6, -3.3], [7.6, 3.3], [-7.6, 9.6], [7.6, 9.6]]) {
    const b = new THREE.Mesh(bgeo, banner);
    b.position.set(x - Math.sign(x) * 0.64, 5.7, z);
    b.rotation.y = -Math.sign(x) * Math.PI / 2;
    b.castShadow = true;
    const own = posts.find((q) => q.x === x && q.z === z)!.g;
    own.add(b);
    if (Math.abs(z) > 5) {
      const b2 = new THREE.Mesh(bgeo, banner);
      b2.position.set(x, 5.7, z - Math.sign(z) * 0.64);
      if (z > 0) b2.rotation.y = Math.PI;
      own.add(b2);
    }
  }
  const vines = [cloth(foliageTex("vine", 3), 0.12, 0.9), cloth(foliageTex("vine", 8), 0.12, 0.8)];
  const vg = new THREE.PlaneGeometry(1, 4, 1, 8).translate(0, -2, 0);
  const vine = (x: number, y: number, z: number, ry: number, s = 1) => {
    const m = new THREE.Mesh(vg, vines[Math.floor(rd() * 2)]);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.scale.set(s, s * R(0.7, 1.25), s);
    scene.add(m);
  };
  for (let i = 0; i < 26; i++) vine(-HALL.x + 0.35, R(6, 9.6), R(-12, 12), Math.PI / 2 + R(-0.2, 0.2), R(0.8, 1.3));
  for (let i = 0; i < 20; i++) { const x = R(-11, 11); if (Math.abs(x) > 3.6) vine(x, R(6, 9.6), -HALL.z + 0.4, R(-0.2, 0.2), R(0.8, 1.3)); }
  for (let i = 0; i < 14; i++) vine(HALL.x - 0.35, R(5, 9.6), R(-12, 12), -Math.PI / 2, R(0.8, 1.3));
  for (let i = 0; i < 9; i++) vine(R(-9, 9), HALL.top - 0.45, [-9.6, -9.6, -3.3][i % 3] + 0.6, R(-0.4, 0.4), R(0.55, 0.95));
  const ferns = [cloth(foliageTex("fern", 2), -0.05, 1.7), cloth(foliageTex("grass", 5), -0.05, 2.1), cloth(foliageTex("fern", 7), -0.05, 1.6)];
  const fg = new THREE.PlaneGeometry(1.25, 1).translate(0, 0.47, 0);
  const fern = (x: number, y: number, z: number, s: number) => {
    const mt = ferns[Math.floor(rd() * 3)], a = rd() * 3;
    for (const k of [0, Math.PI / 2]) {
      const m = new THREE.Mesh(fg, mt);
      m.position.set(x, y, z);
      m.rotation.y = a + k;
      m.scale.setScalar(s);
      scene.add(m);
    }
  };
  for (let i = 0; i < 60; i++) {
    const e = i % 4, t = R(-1, 1);
    const p: [number, number] = e === 0 ? [-HALL.x + R(0.4, 1.8), t * 12] : e === 1 ? [t * 11, -HALL.z + R(0.5, 1.6)] : e === 2 ? [HALL.x - R(0.4, 1.8), t * 12] : [(rd() > 0.5 ? 1 : -1) * R(6.1, 6.8), t * 7];
    if (e === 1 && Math.abs(p[0]) < 3.5) continue;
    fern(p[0], FLOOR, p[1], R(0.6, 1.25));
  }
  for (const [x, z, s] of [[-5.1, 1.75, 0.55], [5.1, 0.85, 0.6], [-5.0, -5.0, 0.7], [5.0, 5.0, 0.6], [-5.2, 6.0, 0.7], [5.2, -6.0, 0.7], [-5.2, -1.6, 0.4]]) fern(x, 0, z, s);

  /* ---- cahaya ---- */
  const key = new THREE.SpotLight("#ffdca6", 6600, 60, 0.5, 0.25, 2);
  key.position.copy(LIGHT_POS);
  key.target.position.set(0.3, 0, -0.2);
  key.map = goboTex();
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 8;
  key.shadow.camera.far = 45;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  key.shadow.radius = 2.5;
  scene.add(key, key.target);
  const hemi = new THREE.HemisphereLight("#b4b8dc", "#7a5842", 2.3);
  const fill = new THREE.DirectionalLight("#9aa8e0", 0.75);
  fill.position.set(6, 6, 10);
  scene.add(hemi, fill);
  const gate = new THREE.PointLight("#2ff0cf", 26, 9, 2);
  gate.position.set(0, FLOOR + 2.2, gz + 2.0);
  scene.add(gate);

  // anglo api di empat sudut
  const braziers: Arena["braziers"] = [];
  const bowl = new THREE.CylinderGeometry(0.44, 0.24, 0.34, 8), leg = new THREE.CylinderGeometry(0.16, 0.3, 1.1, 6);
  const bronze = new THREE.MeshStandardMaterial({ color: "#5a3a20", roughness: 0.5, metalness: 0.6, flatShading: true });
  for (const [x, z] of [[-6.4, -7.9], [6.4, -7.9], [-6.4, 7.9], [6.4, 7.9]]) {
    const b = new THREE.Mesh(bowl, bronze), l = new THREE.Mesh(leg, rockMat);
    b.position.set(x, FLOOR + 1.3, z);
    l.position.set(x, FLOOR + 0.55, z);
    b.castShadow = l.castShadow = true;
    const light = new THREE.PointLight("#ff8a3a", 30, 10, 2);
    light.position.set(x, FLOOR + 2.1, z);
    scene.add(b, l, light);
    braziers.push({ light, pos: new THREE.Vector3(x, FLOOR + 1.45, z), seed: rd() * 99 });
  }

  /* ---- berkas cahaya jendela ---- */
  const dir = new THREE.Vector3().subVectors(key.target.position, LIGHT_POS).normalize();
  const beams: { m: THREE.Mesh; mat: THREE.ShaderMaterial }[] = [];
  const LEN = 15;
  for (const z of WINZ)
    for (let i = 0; i < 4; i++) {
      const wd = [2.6, 0.7, 0.9, 0.5][i], off = [0, -0.9, 0.45, 1.05][i];
      const mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        uniforms: { uT: { value: 0 }, uK: { value: [0.1, 0.14, 0.13, 0.15][i] }, uC: { value: new THREE.Color("#ffdca4") }, uS: { value: rd() * 50 } },
        vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `varying vec2 vUv; uniform float uT, uK, uS; uniform vec3 uC;
          float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
          float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
          void main(){
            float a = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x);
            a *= smoothstep(0.0, 0.05, vUv.y) * pow(max(0.0, 1.0 - vUv.y), 0.85);
            float d = n(vec2(vUv.x * 5.0 + uS, vUv.y * 4.0 - uT * 0.12)) * 0.6 + n(vec2(vUv.x * 11.0 - uT * 0.08, vUv.y * 9.0 + uS)) * 0.4;
            gl_FragColor = vec4(uC, a * uK * (0.35 + d * 1.15));
          }`,
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(wd, LEN).translate(0, LEN / 2, 0), mat);
      m.position.set(-HALL.x + 0.1, WY + (i ? R(-0.7, 0.7) : 0), z + off);
      m.renderOrder = 5;
      scene.add(m);
      beams.push({ m, mat });
    }

  const mood = new THREE.Color("#8d9cd6");
  const calm = { sky: new THREE.Color("#b4b8dc"), grd: new THREE.Color("#7a5842") };
  const v = new THREE.Vector3(), w = new THREE.Vector3(), mtx = new THREE.Matrix4();
  const self: Arena = {
    key, hemi, fill, braziers, gate, rockMat, runes, runeColor, gloom: 0, malam: 0, arahBayang: new THREE.Vector3().sub(LIGHT_POS).normalize(),
    setMood: (c) => void mood.set(c), mood,
    update(t, look, cam, adegan) {
      const g = self.gloom, n = self.malam;
      key.intensity = 6600 * (1 - g * 0.9);
      hemi.intensity = 2.6 * (1 - g * 0.62);
      hemi.color.copy(calm.sky).lerp(mood, g);
      hemi.groundColor.copy(calm.grd).lerp(mood, g * 0.6);
      fill.intensity = 0.75 * (1 - g * 0.5);
      paneMat.color.setRGB(5.2, 4.7, 3.7).multiplyScalar((1 - g * 0.8) * (1 - n)); if (n > 0) { paneMat.color.r += 0.10 * n; paneMat.color.g += 0.2 * n; paneMat.color.b += 0.46 * n; }
      for (const b of braziers) {
        const f = 0.82 + 0.1 * Math.sin(t * 11 + b.seed) + 0.08 * Math.sin(t * 23.7 + b.seed * 2);
        b.light.intensity = 34 * f;
        b.light.position.x = b.pos.x + Math.sin(t * 9 + b.seed) * 0.04;
      }
      gate.intensity = 24 + Math.sin(t * 1.7) * 6;
      for (const s of sway) s.u.value = t;
      cam.getWorldPosition(v);
      // pilar yang menutupi pandangan disembunyikan
      const lx = look.x - v.x, lz = look.z - v.z, ll = lx * lx + lz * lz;
      for (const p of posts) {
        const px = p.x - v.x, pz = p.z - v.z, k = (px * lx + pz * lz) / ll;
        const near = Math.hypot(px, pz) < 2.6;
        p.g.visible = !(near || (k > 0 && k < 1 && Math.hypot(px - lx * k, pz - lz * k) < (adegan && k < 0.8 ? 1.7 + k * Math.sqrt(ll) * 0.55 : 1.25 + k * 2.6)));
      }
      for (const b of beams) {
        b.mat.uniforms.uT.value = t;
        b.mat.uniforms.uC.value.setRGB(1, 0.8, 0.52).multiplyScalar((1 - g * 0.85) * (1 - n));
        w.copy(b.m.position).addScaledVector(dir, 6).sub(v).normalize();
        const x = new THREE.Vector3().crossVectors(dir, w).normalize();
        const zz = new THREE.Vector3().crossVectors(x, dir);
        b.m.quaternion.setFromRotationMatrix(mtx.makeBasis(x, dir, zz));
      }
      for (const s of statues) {
        // kamera adegan bisa mundur sampai ke belakang arca: yang berdiri di antara lensa dan tokoh menyingkir
        const px = s.m.position.x - v.x, pz = s.m.position.z - v.z, k = (px * lx + pz * lz) / ll, L = Math.sqrt(ll);
        s.m.visible = !(adegan && k > -0.1 && k < 0.6 && Math.hypot(px - lx * k, pz - lz * k) < 1.4 + Math.max(0, k) * L * 0.8);
        const az = Math.atan2(v.x - s.m.position.x, v.z - s.m.position.z);
        const d = Math.round(((((az - s.f) / (Math.PI * 2)) * 8) % 8 + 8) % 8) % 8;
        s.mat.u.uCell.value.set(0, 1 - (d + 1) / 8, 1, 1 / 8);
        s.m.rotation.set(-0.22, az, 0, "YXZ");
      }
    },
  };
  return self;
}

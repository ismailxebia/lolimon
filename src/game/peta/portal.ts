/** PORTAL GAIB: pusaran toska berpiksel di udara. Mula-mula cuma celah tipis, lalu melebar, dan akhirnya runtuh ke dalam. */
import * as THREE from "three";

export class Portal {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  /** 0 = tertutup, 1 = terbuka penuh (jari-jari 1,55 satuan). */
  buka = 0;
  /** 0 = celah tegak, 1 = bundar. */
  lebar = 0;
  /** kilat putih dari dalam saat ada yang lewat. */
  kilat = 0;
  constructor() {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uT: { value: 0 }, uBuka: { value: 0 }, uLebar: { value: 0 }, uKilat: { value: 0 } },
      vertexShader: "varying vec2 u; void main(){ u = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `varying vec2 u; uniform float uT, uBuka, uLebar, uKilat;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){
          vec2 p = (floor(u * 46.0) + 0.5) / 46.0;
          // celah tegak -> bundar
          vec2 q = p / (0.8 * max(uBuka, 1e-3) * vec2(mix(0.07, 1.0, uLebar), 1.0)); float r = length(q);
          float s = sin(r * 5.2 - uT * 3.4), c = cos(r * 5.2 - uT * 3.4); vec2 w = mat2(c, -s, s, c) * q;
          float g = n(w * 2.6 + 7.0) * 0.6 + n(w * 6.0 - 3.0) * 0.4, bergerigi = (n(vec2(atan(q.y, q.x) * 4.0, uT * 3.0)) - 0.5) * 0.16;
          float t = r + bergerigi;
          if (t < 1.0) {
            // dalam: gelap di tengah, lengan pusaran makin terang ke tepi, bintang kecil
            float l = g + r * 0.55; vec3 k = l > 1.12 ? vec3(0.62, 1.5, 1.3) : l > 0.92 ? vec3(0.1, 0.86, 0.76) : l > 0.72 ? vec3(0.03, 0.4, 0.44) : l > 0.52 ? vec3(0.03, 0.17, 0.27) : vec3(0.02, 0.06, 0.14);
            if (h(floor(w * 15.0)) > 0.975) k = vec3(1.0, 1.7, 1.5);
            if (t > 0.86) k = vec3(1.5, 2.8, 2.5); else if (t > 0.77) k = vec3(0.25, 1.9, 1.6);
            k = mix(k, vec3(1.7, 2.5, 2.3), clamp(uKilat * (1.3 - r * 0.7), 0.0, 1.0));
            gl_FragColor = vec4(k, 1.0); return;
          }
          // luar: lidah cahaya yang terlepas dari bibir portal
          float a = (1.24 - t) / 0.24; if (a <= 0.0 || n(vec2(atan(q.y, q.x) * 7.0, r * 9.0 - uT * 5.0)) > a * 0.72) discard;
          gl_FragColor = vec4(0.2, 1.5, 1.25, 0.9);
        }`,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 3.9), m); this.mesh.visible = false; this.mesh.renderOrder = 6; this.mesh.name = "portal";
  }
  tutup() { this.buka = this.lebar = this.kilat = 0; this.mesh.visible = false; }
  update(t: number) { const u = this.mesh.material.uniforms; this.mesh.visible = this.buka > 0.01; u.uT.value = t; u.uBuka.value = this.buka; u.uLebar.value = this.lebar; u.uKilat.value = this.kilat; }
}

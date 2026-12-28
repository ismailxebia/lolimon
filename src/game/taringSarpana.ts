/** Efek Patuk Kembar. Semua posisi memakai satuan arena dan waktu simulasi duel. */
import * as THREE from "three";
import type { Game } from "./game";
import type { Actor } from "./sprite";
import { ease, v } from "./panggung";
import { gambar, simpan } from "./tinta";

const panas = ["#fff1a3", "#ff982b", "#ff3c16"];
const sat = (x: number) => Math.max(0, Math.min(1,x));

/** Dua lubang taring dengan cabang retakan, dilukis pada bidang yang sama dengan sisik lawan. */
const bekas = simpan(() => gambar(64,52,(x,y) => {
  const t=y-25, u=Math.abs(x-31.5+t*0.36)-10+t*0.14;
  const tusuk=Math.abs(u)+Math.abs(t+3)*0.27;
  const retak=Math.abs(u-Math.floor(t/5)%2*3);
  const cabang=Math.abs(t+u*0.67-Math.floor(u/4)%2*3);
  if (tusuk<2.7) return "#431425";
  if (tusuk<4.2) return "#ffe6a0";
  if (tusuk<5.4 || retak<1.6 && Math.abs(t)<17 || cabang<1.1 && u<11) return "#ff8112";
  if (retak<1 && Math.abs(t)<23 || cabang<1 && u<16) return "#dc3617";
}));

export function bekasPatuk(g: Game, d: Actor, jarak: number) {
  const mat=new THREE.MeshBasicMaterial({map:bekas(), transparent:true, depthTest:false, depthWrite:false});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(1,0.81),mat);
  m.userData.own=true;
  m.renderOrder=9;
  const hidup=g.fx.run(5,(_,dt,t)=>{
    const denyut=0.5-0.5*Math.cos(t*14);
    m.quaternion.copy(d.mesh.quaternion);
    m.position.copy(d.pos).add(d.mesh.position);
    m.translateX(-jarak+0.15);
    m.translateY(Math.min(d.height*0.46,0.84));
    m.scale.setScalar(ease.out(sat(t*6))*(0.64+denyut*0.08));
    mat.color.setRGB(1.7+denyut,0.62+denyut,0.53);
    mat.opacity=0.96;
    if (dt>0 && Math.random()<dt*13) g.fx.sparks(m.position,1,1.8,panas);
  },m);
  return () => g.fx.stop(hidup);
}

/** Lintasan panas digambar di antara dua tepi jalur melata. Ujungnya selalu di ekor. */
export function gurat(g: Game, jalan: (k:number)=>THREE.Vector3, dur: number) {
  const titik:number[]=[], uv:number[]=[], tris:number[]=[];
  for(let i=0;i<=64;i++){
    const k=i/64, p=jalan(k);
    const s=jalan(Math.min(1,k+0.01)).sub(jalan(Math.max(0,k-0.01))).normalize();
    const w=0.22+0.035*Math.cos(k*63);
    for(const a of [-1,1]){
      titik.push(p.x+s.z*a*w,0.052,p.z-s.x*a*w);
      uv.push(k,a);
    }
    const j=i*2;
    if(i) tris.push(j-2,j-1,j,j,j-1,j+1);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(titik,3));
  geo.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(tris);
  const u={ujung:{value:0},dingin:{value:0}};
  const m=new THREE.Mesh(geo,new THREE.ShaderMaterial({
    uniforms:u,side:THREE.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p; void main(){ p=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`varying vec2 p; uniform float ujung,dingin;
      void main(){
        vec2 q=floor(p*vec2(150.,12.))/vec2(150.,12.);
        float ekor=ujung-q.x;
        float l=abs(q.y+0.09*sin(q.x*76.));
        float sisik=abs(fract(q.x*13.-l*0.32)-0.5);
        float v=1.-smoothstep(0.0,0.85,ekor)-dingin;
        if(ekor<0. || v<0. || l>0.89-0.55*sisik) discard;
        vec3 col=l<0.14||sisik<0.08 ? vec3(4.,1.58,0.21) : l<0.55 ? vec3(2.7,0.21,0.014) : vec3(0.17,0.015,0.026);
        gl_FragColor=vec4(col*v,smoothstep(0.,0.42,v));
      }`,
  }));
  m.renderOrder=2; m.userData.own=true;
  g.fx.run(dur+0.66,(_k,_dt,t)=>{
    u.ujung.value=ease.io(sat(t/dur));
    u.dingin.value=sat((t-dur)/0.66);
  },m);
}

/** Sepasang taring basal melengkung. Lapisan arang pecah dari pangkal ke ujung. */
export function rahangBumi(g:Game, pusat:THREE.Vector3, arah:number) {
  g.fx.crack(pusat,5.5,"#ff4115",2.3);
  g.fx.light(pusat.clone().setY(0.38),"#ff481b",36,0.7);
  for(const sisi of [-1,1]) {
    const path = new THREE.CatmullRomCurve3([
      v(0,-0.38,0),v(sisi*0.12,0.32,0),v(sisi*0.07,1.02,arah*0.17),
      v(-sisi*0.28,1.83,arah*0.47),v(-sisi*0.99,2.48,arah*0.82)
    ]);
    const geo=new THREE.TubeGeometry(path,18,1,7,false), p=geo.attributes.position,uv=geo.attributes.uv;
    for(let i=0;i<p.count;i++){
      const t=uv.getX(i), c=path.getPointAt(t);
      const q=new THREE.Vector3().fromBufferAttribute(p,i).sub(c).multiplyScalar(0.43*(1-t*t)+0.009).add(c);
      p.setXYZ(i,q.x,q.y,q.z);
    }
    geo.computeBoundingSphere();
    const u={k:{value:0}};
    const mat=new THREE.ShaderMaterial({
      uniforms:u,side:THREE.DoubleSide,
      vertexShader:`varying vec2 p; void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 p;uniform float k;
        void main(){
          vec2 q=floor(p*vec2(96.,70.))/vec2(96.,70.);
          float muka=floor(q.y*7.);
          float b=0.5+0.46*sin(muka*0.898+1.1);
          float belah=abs(fract(3.25*q.x+abs(fract(q.y*3.)-0.5)*0.44)-0.5);
          vec3 batu=mix(vec3(0.026,0.013,0.022),vec3(0.30,0.16,0.13),b*b);
          float panas=max(1.-smoothstep(0.02,0.115,belah),smoothstep(0.71,0.96,q.x));
          panas=max(panas,1.-smoothstep(0.,0.07,abs(q.x-k*4.)));
          vec3 api=mix(vec3(1.7,0.062,0.006),vec3(5.,2.1,0.37),panas*panas);
          gl_FragColor=vec4(mix(batu,api,panas*(1.-smoothstep(0.53,0.95,k))),1.);
        }`,
    });
    const m=new THREE.Mesh(geo,mat);
    m.userData.own=true;
    m.position.copy(pusat).add(v(1.5*sisi,0,arah*0.31));
    g.fx.run(0.94,(k,_,t)=>{
      const buka=ease.out(sat((t-(sisi>0?0.045:0))/0.26)), runtuh=ease.in2(sat((k-0.48)/0.52));
      u.k.value=k;
      m.position.y=-2.57*(1-buka+runtuh);
      m.rotation.z=sisi*(buka*0.18-0.1-runtuh*0.6);
      m.scale.setScalar(1-0.4*runtuh);
    },m);
    const kaki=m.position.clone().setY(0.15);
    g.fx.sparks(kaki,22,6,panas,v(-sisi*0.3,1,0),0.5);
    g.fx.debris(kaki,10,5,[0.06,0.29]);
    g.vfx.after(0.55,()=>g.fx.dust(kaki,5,0.52));
  }
}

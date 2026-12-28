/** Rahang Kaldera. Seluruh adegan mengikuti tulang punggung yang sama, dari sarang ke mangsa dan pulang. */
import * as THREE from "three";
import type { Game } from "./game";
import type { Actor } from "./sprite";
import { ATK, DEF, ease, flinch, gloom, mixv, parry, runes, shot, v, type Adegan } from "./panggung";
import { KECIL } from "./tulangKaldera";
import { WujudKaldera } from "./wujudKaldera";

const MERAH="#ff4013", EMAS="#ffba46", WARNA=["#ffec9b", EMAS, MERAH, "#f26723"];
const { smoothstep: halus, lerp } = THREE.MathUtils;
const TAU=2*Math.PI;

/** Inti kawah mendingin dari luar ke dalam. Retakan membelah kerak saat taring jatuh. */
function kawah(g: Game, pusat: THREE.Vector3) {
  const u = { waktu: { value: 0 }, tutup: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `varying vec2 p;
      void main() {
        p = uv*2.0-1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
      }`,
    fragmentShader: `varying vec2 p;
      uniform float waktu, tutup;
      void main(){
        vec2 q = (floor(p * 87.0) + 0.5) / 87.0;
        float r = length(q), a = atan(q.y,q.x);
        float sinar = pow(max(0.0, cos(11.0*a + waktu*1.64)), 3.0);
        float api = sin(37.0*a + waktu*5.0) * sin(13.0*a - waktu*3.0);
        float kawah = sin(9.0*a - waktu*0.85) * sin(23.0*a - waktu*2.4);
        float batas = 0.647 + 0.086*sinar + 0.058*api + 0.05*kawah;
        if (r > batas + 0.087) discard;
        vec3 emas = vec3(2.1,0.98,0.19), merah = vec3(1.36,0.104,0.012);
        vec3 c = r < 0.55 ? vec3(2.4,1.82,0.64) : r < 0.605 ? emas : r < batas ? merah : vec3(0.42,0.047,0.009);
        if (r < 0.56) {
          float z = sqrt(max(0.0,1.0-r*r/0.3136));
          vec2 batu = q * (5.6 - 1.43*z) + vec2(0.22*waktu,0.0);
          batu += 0.021 * sin(31.0*q.yx + waktu);
          float d1 = 10.0, d2 = 10.0;
          for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){
            vec2 p0 = floor(batu)+vec2(float(i),float(j));
            float f = dot(p0,vec2(37.71,79.22));
            float d = length(p0 + 0.5 + 0.38*sin(vec2(f,1.71*f)) - batu);
            if (d < d1) { d2=d1; d1=d; } else d2=min(d,d2);
          }
          float retak = d2-d1;
          c = retak<0.09 ? vec3(2.1,1.26,0.36) : retak<0.24 ? emas : vec3(1.5,0.23,0.024)*(0.46 + 0.49*z);
          if(retak>0.115 && r > 0.56*(1.0-tutup)) {
            c = retak<0.24 ? merah : retak<0.36 ? vec3(0.25,0.033,0.014) : vec3(0.046,0.032,0.045)*(0.58+z-q.x+q.y);
          }
        }
        gl_FragColor = vec4(c, r > batas ? 0.65 : 1.0);
      }`,
  });
  const lingkar = new THREE.Mesh(new THREE.PlaneGeometry(), mat);
  lingkar.userData.own = true;
  const bentuk = { ukuran: 0, tutup: 0, lantai: false };
  const hidup = g.fx.run(16, (_, _dt, t) => {
    u.waktu.value = t;
    u.tutup.value = bentuk.tutup;
    lingkar.position.copy(pusat);
    lingkar.scale.setScalar(Math.max(0.001, bentuk.ukuran));
    if (bentuk.lantai) lingkar.rotation.set(-Math.PI/2,0,0);
    else lingkar.quaternion.copy(g.camera.quaternion);
  }, lingkar);
  return { bentuk, hapus: () => g.fx.stop(hidup) };
}

/** Lempeng di bibir kawah terangkat berurutan, lalu jatuh karena beratnya sendiri. */
function pecah(g:Game, pusat:THREE.Vector3, daya:number) {
  const n=22, geo=new THREE.DodecahedronGeometry(1), mat=new THREE.MeshLambertMaterial({color:"#573733",flatShading:true});
  const batu=new THREE.InstancedMesh(geo,mat,n), o=new THREE.Object3D();
  batu.castShadow=batu.receiveShadow=true;
  batu.frustumCulled=false;
  g.fx.run(1.66,(_k,_dt,t)=>{
    for(let i=0;i<n;i++){
      const a=i/n*TAU, k=Math.max(0,t-.045*(i%4)), h=.52+.39*Math.sin(i*7.01)**2;
      const naik=Math.max(0, (k*5.1-k*k*5.6)*h*daya);
      const r=2.34+ease.out(Math.min(1,k))*1.46;
      o.position.copy(pusat).add(v(Math.cos(a)*r,naik-.37,Math.sin(a)*r));
      o.rotation.set(k*(i%2?1:-1),-a,i*.71+k*1.1);
      o.scale.set(.34,h*.67,.49).multiplyScalar(.42+.58*halus(naik,0,.45));
      o.updateMatrix(); batu.setMatrixAt(i,o.matrix);
    }
    batu.instanceMatrix.needsUpdate=true;
  },batu,()=>{batu.dispose();geo.dispose();mat.dispose();});
  g.fx.crack(pusat,9.6,MERAH,3.6);
  g.fx.ring(pusat,EMAS,6.1,0.63);
  g.fx.debris(pusat,32,7,[0.04,0.31]);
  g.fx.sparks(pusat.clone().setY(.62),82,11,WARNA,v(0,1,0),.86);
  g.fx.light(pusat.clone().setY(.64),MERAH,98,1.14);
  for(let i=0;i<14;i++){
    const a=i*TAU/14, posisi=pusat.clone().add(v(Math.cos(a)*2.45,.06,Math.sin(a)*2.45));
    g.vfx.after(.03+(i%3)*.052,()=>{
      g.fx.fire(posisi,10,.89,3.2+1.5*(i%2),v(.36*Math.cos(a),1,.36*Math.sin(a)));
      g.fx.sparks(posisi,8,6,WARNA);
    });
  }
}

async function terpental(g: Game, d: Actor, arah:number) {
  const ke=d.home.clone().add(v(arah*.28,0,-arah*1.37));
  await g.tween(.74,k=>{
    d.pos.lerpVectors(d.home,ke,1-(1-k)**2);
    d.pos.y=6.18*k*(1-k);
    d.guling=-.52*Math.sin(Math.PI*k);
    d.squash=-.085*Math.sin(Math.PI*k);
  });
  d.guling=0;
  g.fx.dustRing(ke,1.42,24);
  g.shake(.43); g.sound.play("land");
  await g.tween(.23,k=>{d.squash=.18*Math.sin(Math.PI*k);});
  d.squash=0;
  await g.tween(.62,k=>d.pos.lerpVectors(ke,d.home,k),ease.io);
}

export const rahangKaldera: Adegan = async (g,a,d,hit)=>{
  const liar=a===g.rhino, arah=liar ? -1 : 1, az=liar ? 180 : 0;
  const pusat=d.home.clone(), rumah=a.home.distanceTo(pusat);
  const dunia=(x:number,y:number,z:number)=>v(pusat.x+x*arah,y,pusat.z+z*arah);
  const letak=(p:THREE.Vector3)=>dunia(p.x,p.y,p.z);
  const w=new WujudKaldera(rumah,d.height), s=w.s;
  // Sisakan ruang untuk tubuh yang membesar dan batu di bibir kawah.
  const pelatih=[g.raka,g.arga].map(tokoh=>({tokoh,asal:tokoh.pos.clone()}));
  const mundur=(k:number)=>{
    for(const {tokoh,asal} of pelatih){
      tokoh.pos.copy(asal);
      tokoh.pos.x+=Math.sign(asal.x)*2.26*k;
      tokoh.pos.z+=Math.sign(asal.z)*1.18*k;
      tokoh.pos.y+=Math.abs(Math.sin(k*2*Math.PI))*.18;
    }
  };
  w.grup.position.copy(pusat); w.grup.rotation.y=liar ? Math.PI : 0;
  const mata=()=>letak(s.kepala), mulut=()=>letak(w.moncong);
  const dekat=d.mat.u.uNear.value;
  const gerak=(dur:number,fn?:(k:number)=>void)=>g.tween(dur,k=>{
    fn?.(k);
    if(s.ikat>0 && s.pulang===0){
      d.pos.y=1.13*s.angkat;
      d.guling=.115*s.angkat;
      d.squash=.09*s.angkat;
    }
    w.update(g.time);
  });
  const inti=dunia(0,2.6,rumah+2.45), api=kawah(g,inti);
  const cakram=api.bentuk;
  try {
    // 1. Ancang-ancang. Derik berhenti, kepala turun, skala baru dibuka dengan tarikan kamera.
    a.face(d.home); a.play("windup");
    g.cam.cut(t=>g.orbit(a.at(.1,.85),az+126+26*t,10-6*t,5.15-1.32*t,29,{ppu:78,range:2.2,roll:-4+t*4}));
    g.sound.play("derik"); g.sound.play("rumble",2.8);
    void gloom(g,.91,1.28,"#4c2242"); void runes(g,1.22,1.42,MERAH);
    g.fx.crack(a.home,5.9,MERAH,4.2);
    g.fx.light(a.at(0,.3),MERAH,12,.8);
    await g.wait(.61);
    g.store.set({card:null});
    const isi=liar ? undefined : g.mash(1.89);
    g.sound.play("kaldera");
    g.fx.dustRing(a.home,1.38,18);
    g.fx.gather(a.at(.2,1.67),46,3.8,WARNA,.093);
    a.visible=false; d.mat.u.uNear.value=.11;
    g.scene.add(w.grup);
    // 2. Mulai rendah di sisi moncong. Perlihatkan besarnya badan dari belakang mangsa.
    g.cam.cut(t=>g.orbit(dunia(0,3.02*s.besar,rumah-.35),az+127+t*19,6,4.6+5.9*s.besar,
      37+10*s.besar,{ppu:78,roll:-5+t*5,range:8,bokeh:1.5}));
    const tumbuh=(k:number)=>{
      const tenaga=isi?.k ?? k;
      const u=halus(k,0,.9);
      mundur(halus(k,.09,.5));
      s.besar=lerp(KECIL,1,u);
      s.ancang=.22*(1-tenaga)*Math.sin(Math.PI*k);
      w.buka=.09+.83*halus(k,.25,.8);
      w.panas=.28+.72*(isi?.k ?? u);
      cakram.ukuran=9.3*u; cakram.tutup=.79-.44*u;
      inti.y=1.22+2.85*u;
      g.rumble(.08+.13*u);
    };
    await gerak(1.04,k=>tumbuh(k*.55));
    g.cam.cut(t=>shot(dunia(2.98-t*.57,1.36,-4.8),dunia(0,2.67+.32*t,rumah-.72),49,
      {roll:3-3*t,range:14,bokeh:1.4}));
    g.sound.play("sarpana");
    await gerak(.85,k=>tumbuh(.55+.45*k));
    if(isi) await isi.done;
    const daya=isi?.k ?? 1;

    // 3. Leher menyimpan tenaga, lalu tubuh melepas lilitan dan menelusuri lantai.
    g.cam.cut(t=>g.orbit(mata(),az+143-26*t,4,6.84-t*.53,41,{range:3.2,ppu:68,roll:-3}));
    g.sound.redam(.83); g.sound.play("detak"); g.rumble(0);
    await gerak(.48,k=>{
      s.ancang=halus(k,0,1); w.buka=.92-.8*s.ancang;
      cakram.tutup=.35+.65*k; cakram.ukuran=9.3*(1-k*k);
    });
    g.sound.play("dash");
    g.fx.dustRing(a.home,1.93,27);
    g.cam.cut(t=>shot(dunia(9.6,1.3+t*4.2,4.2+t*1.4),mixv(dunia(0,1.23,3.15),mata(),.24),43,
      {range:12,roll:-6+8*t,ppu:43}));
    await gerak(.54,k=>{
      s.maju=k*k*(1.56-.56*k); w.buka=.12+.29*k;
      d.facing=az*Math.PI/180+Math.PI/2*halus(k,0,1);
      g.post.lines=.58*Math.sin(Math.PI*k);
    });
    if(d.punya("guard")) d.play("guard");
    g.fx.sigil(pusat,MERAH,6.6,4.75,1.25);
    g.sound.play("fire",1.71);
    g.fx.light(mulut,MERAH,19,1.74,{hold:true,dist:4});
    // 4. Dari atas, kepala melingkari musuh dan ekor lepas dari sarang.
    const tangkis1=liar ? g.ring("tangkis",1.61) : undefined;
    g.cam.cut(t=>g.orbit(dunia(0,1.08,1.46-1.42*halus(t,0,1.38)),az+101-57*t,49+9*Math.sin(t*2),13.16-2.49*halus(t,0,1.54),49,
      {range:13,roll:-4+4*t}));
    let percik=0;
    await gerak(1.61,k=>{
      s.putar=k+.08*Math.sin(k*Math.PI);
      w.buka=.41+.16*Math.sin(k*TAU)-.04*k;
      w.panas=lerp(.28+.72*daya,.74,k);
      // Kaki terjebak saat putaran pertama, pandangan tertinggal di depan.
      d.facing=(az*Math.PI/180)+Math.PI/2+TAU*1.25*Math.min(.6,s.putar);
      if(k>=percik){
        g.fx.sparks(mata().setY(.16),5,3.4,WARNA);
        percik+=.054;
      }
    });
    if(tangkis1){
      const q=await tangkis1; parry(g,d,q); hit(.27,false,DEF[q]);
    }
    // 5. Lihat ke atas dari celah lilitan. Cakram terbentuk di belakang kepala, jauh dari sasaran.
    g.sound.play("heavy"); g.shake(.34);
    g.cam.cut(t=>shot(dunia(4.8-t*1.86,1.02+t*.55,9.1),
      dunia(0,1.54+halus(t,0,.83)*2.04,0),52,{roll:4-t*3,range:12,bokeh:1.1}));
    await gerak(.92,k=>{
      s.tegak=k+.12*Math.sin(k*Math.PI); w.buka=.37+.49*k;
      inti.set(pusat.x-.72*arah,2.85+3.18*k,pusat.z-4.06*arah);
      cakram.ukuran=8.63*halus(k,.05,.98); cakram.tutup=.91-.08*k;
      g.rumble(.14*k);
    });
    const tangkis2=liar ? g.ring("tangkis",.93) : undefined;
    g.cam.cut(t=>g.orbit(dunia(0,3.65+t*.58,0),az+33-32*t,6+7*t,12.11-.17*t,52,
      {range:14,bokeh:1.2,roll:2-t*2}));
    g.sound.play("retakBatu",.83);
    await gerak(.93,k=>{
      s.ikat=halus(k,0,1);
      d.shakeX=.048*Math.sin(31*k);
      w.buka=.86-.58*s.ikat; w.panas=.74+.26*s.ikat;
      cakram.tutup=.83-.29*k;
      g.rumble(.14+.14*k);
    });
    if(tangkis2){
      const q=await tangkis2; parry(g,d,q); hit(.27,false,DEF[q]);
    }
    d.shakeX=0;
    g.rumble(0); g.sound.redam(1.52); g.sound.play("detak");
    // 6. Menganga di atas mangsa. Potong ke profil sebelum ujung rahang mulai turun.
    const tekan=g.ring(liar ? "tangkis" : "serang",1.19);
    // Buka ruang untuk cincin di tengah tanpa memindahkan titik sasaran.
    const tepi=Math.min(1,g.camera.aspect/1.45);
    g.cam.cut(t=>shot(dunia(2.39-t*1.9,4.78,6.44-t*2.13),mata().add(v(-1.25*tepi*arah,-.31,0)),41,
      {ppu:70,range:4,roll:-4+5*t,bokeh:3}));
    g.fx.light(mulut,EMAS,17,.81,{hold:true,dist:3});
    await gerak(.72,k=>{
      s.siap=halus(k,0,.95);
      w.buka=.28+.72*halus(k,0,.8);
      cakram.tutup=.54-.31*k;
    });
    g.sound.play("fall");
    g.cam.cut(t=>g.orbit(dunia(0,4.21-2.12*halus(t,.17,.5),.24),az+45+t*34,11+13*halus(t,.1,.5),
      12.86-4.31*halus(t,.17,.55),50,{range:13,bokeh:1,roll:6-10*t}));
    await gerak(.47,k=>{
      s.terkam=k*k;
      w.buka=1-.88*halus(k,.72,1);
      cakram.ukuran=8.63*(1-halus(k,0,.74));
      g.post.lines=.79*Math.sin(k*Math.PI);
    });
    const q=await tekan;
    if(liar) parry(g,d,q);
    hit(liar ? .46 : 1,true,liar ? DEF[q] : (.73+.32*daya)*ATK[q]);
    flinch(g,d,1.37);
    g.hitstop(.119); g.shake(.76); g.sound.play("mega");
    g.punch(.073,.005,.26); g.shockwave(mulut(),.026,.44);
    g.vfx.star(mulut(),2.14,"emas",.23);
    await g.wait(.164);
    // 7. Saat rahang melepas mangsa, bibir kawah terangkat mengikuti gelombang kejut.
    cakram.lantai=true; inti.copy(pusat).setY(.038);
    pecah(g,pusat,.89+daya*.31);
    g.sound.play("runtuh",1.24);
    g.shake(.53); g.flash("#ffb44a",.23,.19);
    g.slow(.48,.43);
    const pulih=terpental(g,d,arah);
    g.cam.cut(t=>g.orbit(dunia(0,2.72,.8),az+65-24*t,21+12*t,11.75+2.63*ease.out(Math.min(1,t)),46,
      {range:16,bokeh:1.1,roll:-4+4*t}));
    await gerak(.68,k=>{
      cakram.ukuran=8.8*ease.out(k); cakram.tutup=.08+.79*k;
      s.pulang=.29*k; s.besar=1-.28*halus(k,0,1); w.buka=.12+.46*Math.sin(Math.PI*k);
    });
    g.cam.cut(t=>g.orbit(dunia(0,1.17,2.93+.66*halus(t,0,1.4)),az+66-t*14,24+8*t,12.7,42,{range:12}));
    void runes(g,0,1.3); void gloom(g,0,1.38,"#4c2242");
    await gerak(1.62,k=>{
      mundur(1-halus(k,.34,.93));
      const pulang=k+.025*Math.sin(k*Math.PI);
      s.pulang=lerp(.29,1,lerp(pulang,1,halus(k,.87,1)));
      s.besar=lerp(.72,KECIL,halus(k,0,.33));
      w.panas=1-k; w.buka=.12*(1-k);
      cakram.ukuran=8.8*(1-halus(k,.05,.88));
    });
    await pulih;
    g.fx.dustRing(a.home,.87,12);
    await gerak(.16);
  } finally {
    mundur(0);
    api.hapus();
    w.buang();
    d.mat.u.uNear.value=dekat;
    a.visible=true; a.play("idle",{restart:true}); a.face(d.home);
    d.pos.copy(d.home); d.shakeX=0; d.guling=0; d.squash=0;
    d.face(a.home); d.play("idle");
    g.rumble(0); g.post.lines=0;
  }
  await g.wait(.16);
};

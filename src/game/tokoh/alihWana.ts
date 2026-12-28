import * as THREE from "three";
import type { SheetMeta } from "../sprite";
import type { Karakter } from "./templat";
import { ALAS } from "./cetak";
import { wana } from "./karakter/wana";
import { rimba } from "./karakter/rimba";
import { MATA_TONGKAT } from "./karakter/hiasWana";
import { HENTAK } from "./karakter/gerakWana";
import { Tokoh, H, OY } from "./piksel";

// Pita cahaya mengikuti batas kulit kayu. Untuk tiap piksel selalu pilih
// satu badan beserta normalnya, agar garis siluet tidak rangkap atau kabur.
const fragmen = /* glsl */ `
  precision highp float;
  uniform sampler2D resi, pohon, nr, np;
  uniform vec3 pucuk;
  uniform float pijar;
  uniform float fase, waktu, yaw;
  uniform bool bayang;
  layout(location=0) out vec4 warna;
  layout(location=1) out vec4 normalWana;
  const vec3 giok = vec3(.16,1.,.68), emas = vec3(1.,.74,.22);
  const float hentak = ${HENTAK};
  void api(vec2 q, float radius, vec3 cahaya) {
    q = abs(q);
    float jarak = max(q.x,q.y) + .48*min(q.x,q.y);
    float k = max(0.,1.-jarak/radius);
    if (k > 0.) {
      if (warna.a > .5) warna.rgb += cahaya*(.24*k*k + .15*step(.65,k));
      else if (k > .28) warna = vec4(mix(vec3(.115,.154,.17),cahaya,k*k*.74),1.);
      if (k > .79) warna = vec4(mix(cahaya,vec3(1.),.58),1.);
    }
  }
  void lontar(vec2 p, float a, vec2 asal, float skala) {
    vec2 titik = asal + vec2(3.1*cos(a), 5.*sin(a*1.6+.3));
    vec2 d = p - floor(titik);
    if (abs(d.x)>9. || abs(d.y)>10. || warna.a>.5) return;
    float c = .55*sin(a*2.-.6);
    vec2 q = round(mat2(cos(c),sin(c),-sin(c),cos(c))*d/skala);
    q.x += round(.07*q.y*q.y);
    vec2 b = abs(q);
    if(b.x>2. || b.y>4.) return;
    vec3 k = b.x==2. || b.y==4. ? vec3(.34,.16,.062) : vec3(.98,.74,.38);
    if (b.x<=1. && b.y<=2. && mod(q.y,2.)==0. && q.x!=sign(q.y)) k=vec3(.62,.34,.12);
    if (q.y==3.) k=vec3(1.,.89,.54);
    warna = vec4(k,1.);
  }
  // Lebar berkas bertambah ke luar. Energi berkurang sepanjang
  // berkas, lalu dibulatkan ke tingkat warna pada kisi piksel.
  float berkas(vec2 d, vec2 poros, float panjang, float bukaan) {
    float t = abs(dot(d,poros));
    float sisi = abs(dot(d,vec2(-poros.y,poros.x)));
    float lebar = .53 + t*bukaan;
    float terang = 1.-smoothstep(.19*lebar,lebar+.48,sisi);
    return terang*(1.-smoothstep(1.,panjang,t));
  }
  // Cahaya jatuh pada bidang yang menghadap mata tongkat. Pakai normal
  // dan kedalaman sebelum komposisi agar tidak menembus wajah atau jubah.
  void sinarTongkat(vec2 p) {
    vec2 d = round(pucuk.xy) - p;
    float z = (normalWana.a-.5)*128.;
    bool badan = warna.a>.5;
    normalWana.a = badan ? 1. : 0.;
    if (badan && z>pucuk.z+4.) return;
    // Perbedaan normal memisahkan bidang pecahan yang saling bertemu.
    // Sorotan menyapu dari bawah ke atas sebelum berkas keluar.
    vec2 q = abs(d);
    float r = max(q.x,q.y)+.5*min(q.x,q.y);
    bool batu = badan && r<7. && warna.g>warna.r*1.95 && warna.g>warna.b*1.22;
    if (batu) {
      vec2 n = (normalWana.xy-.5)/.22;
      float bidang = dot(n,vec2(-.82,.65));
      warna.rgb = bidang<-.49 ? vec3(.002,.076,.055) :
                  bidang<-.11 ? vec3(.003,.238,.136) :
                  bidang<.38 ? vec3(.012,.515,.258) :
                  bidang<.8 ? vec3(.088,.825,.435) : vec3(.56,1.,.76);
      // Belahan kecil memotong serat panjang batu. Arah bidang ikut
      // putaran tongkat, jadi sisi belakang punya potongan tersendiri.
      float sisi = -d.x*cos(yaw) - sin(yaw)*(z-pucuk.z);
      float retak = d.y + .76*sisi + .29*(z-pucuk.z);
      if (fase>.68 && retak>1.25) warna.rgb *= vec3(.41,.55,.71);
      if (fase>.68 && abs(retak-1.02)<.46 && sisi>-.75) warna.rgb = vec3(.034,.72,.46);
      if (d.y<-.7 && n.y>.24) warna.rgb = mix(warna.rgb,vec3(.47,1.,.77),.64);
      float sapu = abs(d.y-.59*d.x-(pijar*13.-6.));
      if (sapu<.76 && pijar>.1) warna.rgb = mix(warna.rgb,vec3(.9,1.,.84),.83);
      normalWana.b = .12 + .56*pijar;
    }
    if (pijar<=0.) return;
    ivec2 pusat = ivec2(gl_FragCoord.xy) + ivec2(d);
    if (any(lessThan(pusat,ivec2(0))) || any(greaterThanEqual(pusat,textureSize(resi,0)))) return;
    float depan = fase>.684 ? texelFetch(np,pusat,0).a : texelFetch(nr,pusat,0).a;
    if (depan<1. && (depan-.5)*128.>pucuk.z+4.) return;
    if (badan) {
      vec2 n = (normalWana.xy-.5)/.22;
      vec3 arah = vec3(d,pucuk.z-z);
      float sisi = dot(vec3(n,sqrt(max(0.,1.-dot(n,n)))),arah/max(.1,length(arah)));
      float jarak = 1.-smoothstep(5.,46.,length(arah));
      float pantul = jarak * (.24+.76*max(0.,sisi));
      warna.rgb += vec3(.033,.158,.117) * floor(pantul*7.+.5)/7. * pijar;
    }
    if (r>24.) return;
    float kuat = smoothstep(.18,.94,pijar);
    float panjang = (fase>.68 ? 22. : 13.)*kuat;
    // Dua berkas panjang berpotongan di batu, dengan serat yang lebih
    // tipis di antaranya. Kemiringan tetap supaya ujung tidak bergetar.
    float garis = 0.;
    if (panjang>1.) {
      garis = max(berkas(d,vec2(.8,.6),panjang,.084),
                  berkas(d,vec2(-.447,.894),panjang*.78,.051)*.88);
      garis = max(garis,berkas(d,vec2(.967,-.255),panjang*.66,.036)*.66);
      garis = max(garis,berkas(d,vec2(.304,.953),panjang*.56,.038)*.56);
      garis = max(garis,berkas(d,vec2(.914,.406),panjang*.91,.024)*.38);
    }
    float halo = max(0.,1.-r/(4.+5.*pijar));
    float energi = floor(9.*pijar*(.68*halo*halo + .75*garis)) / 9.;
    if (energi>.06) {
      vec3 sinar = mix(giok,vec3(.91,1.,.75),min(1.,energi));
      if (badan) warna.rgb += sinar * energi * (batu ? .61 : .33);
      else {
        warna = vec4(mix(vec3(.15,.235,.238),sinar,min(1.,energi)),1.);
        normalWana.b = energi;
      }
    }
    float kilau = min(q.x,q.y)==0. ? max(q.y,.9*q.x) : r*2.55;
    if (pijar>.3 && kilau<=floor(3.2*pijar)) {
      warna = vec4(mix(warna.rgb,mix(giok,vec3(1.),r<1.1?.97:.66),smoothstep(.26,.82,pijar)),1.);
      normalWana.b = pijar;
    }
  }
  void main() {
    ivec2 uv = ivec2(gl_FragCoord.xy);
    vec2 p = vec2(uv) - vec2(float(textureSize(resi,0).x/2),${H-OY}.);
    float tinggi = p.y + 1.3*sin(.23*p.x+waktu*3.) + .75*cos(p.x*.46-p.y*.21);
    float batas = mix(-12.,118.,smoothstep(hentak,.857,fase));
    float jarak = tinggi - batas;
    bool kayu = jarak<0.;
    warna = kayu ? texelFetch(pohon,uv,0) : texelFetch(resi,uv,0);
    normalWana = kayu ? texelFetch(np,uv,0) : texelFetch(nr,uv,0);
    if (bayang) return;
    float mekar = smoothstep(.39,.84,fase);
    float pukul = clamp((fase-hentak)/.15,0.,1.);
    float ledak = max(0.,1.-abs(fase-.798)*15.);
    float sulur = max(0.,1.-abs(fase-.56)*4.1);
    if (warna.a>.5) {
      if (abs(jarak)<5.) warna.rgb = mix(warna.rgb,jarak>0.?emas:giok,1.-abs(jarak)*.2);
      if (abs(jarak)<1.2) warna.rgb=vec3(.95,1.,.8);
      if (kayu && abs(p.x)<23. && p.y>52.) {
        // Pijar mata pada kulit kayu di sekelilingnya.
        float cahaya=0.;
        for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++) {
          vec3 sampel=texelFetch(pohon,uv+ivec2(i,j),0).rgb;
          if(sampel.g>.89 && sampel.b>.52 && sampel.r<.65) cahaya+=1./(1.+float(i*i+j*j));
        }
        warna.rgb += giok*min(.62,.075*cahaya);
      }
    }
    sinarTongkat(p);
    if (pukul>0. && pukul<1.) {
      vec2 tanah = vec2(p.x,4.*p.y);
      if (abs(length(tanah)-pukul*33.)<1.4 && (p.y<1. || warna.a<.5))
        warna=vec4(mix(emas,giok,pukul),1.);
    }
    // Garis energi naik mengitari badan, di belakang wajah pada putaran terakhir.
    if(sulur>0.) {
      float a = p.y*.17 - waktu*7.;
      vec2 q = vec2(p.x-26.*cos(a),p.y-batas);
      if (abs(q.y)<17.*sulur && abs(q.x)<1.28 && (sin(a)>0. || warna.a<.5))
        warna=vec4(mix(emas,giok,step(0.,q.y)),1.);
    }
    if(mekar>.14) {
      for(int i=0;i<3;i++) {
        float a=waktu*.46+float(i)*2.0944+yaw;
        vec2 asal = i==0 ? vec2(37.,32.) : i==1 ? vec2(-38.,53.) : vec2(-29.,74.);
        lontar(p,a,asal,(1.04+.12*sin(a))*mekar);
      }
    }
    for(int i=0;i<26;i++) {
      float n=float(i);
      float f=fract(.38196*n + waktu*(.17+.004*n));
      float a=5.74*n+waktu*.86+yaw;
      float k=sin(3.14159*f);
      vec2 q=vec2(cos(a)*(18.+13.*mekar+4.*sin(2.*n)),7.+f*78.);
      if (i>=6) {
        if(sulur+ledak<.05) break;
        k*=max(sulur,ledak);
        q=vec2((23.+12.*sin(n))*cos(a*1.4),mix(batas+27.*sin(n*3.),65.+26.*cos(a),ledak));
      }
      if (warna.a>.5 && (sin(a)<.45 || abs(p.x)<13.)) continue;
      vec2 d=abs(p-round(q));
      vec3 tinta=mod(n,3.)<1.?giok:emas;
      if (k>.25) api(d,k*3.6,tinta);
      if (k>.9 && warna.a<.5 && min(d.x,d.y)==0. && max(d.x,d.y)<=2.) warna=vec4(mix(tinta,vec3(1.),.52),1.);
    }
  }`;

/** Satu kilau dengan serangan singkat dan peluruhan panjang. Saat
 * berubah, kilau mengikuti angkatan tongkat dan bukaan telapak. */
export function pijarTongkat(waktu:number, fase:number) {
  const kilau = (t:number) => THREE.MathUtils.smoothstep(t,0,.36)*(1-THREE.MathUtils.smoothstep(t,.36,1.52));
  if (fase>0 && fase<1) return Math.max(kilau((fase-.164)*7.1),kilau((fase-.705)*5.6));
  return kilau(waktu%4.9-1.05) * (fase===1 ? 1 : .86);
}

/** Studio dan duel memakai adegan yang sama. Hanya bagian peralihan yang
 * perlu merender kedua badan. Wujud pohon baru dicetak saat dibutuhkan. */
export class Wana {
  private resi: Tokoh;
  private pohon?: Tokoh;
  private layar = new THREE.Scene();
  private kamera = new THREE.Camera();
  private hasil: THREE.WebGLRenderTarget;
  private bay: THREE.WebGLRenderTarget;
  private bidang: THREE.Mesh<THREE.PlaneGeometry,THREE.ShaderMaterial>;
  private titik = new THREE.Vector3();
  private fase = 0;
  private waktu = 0;
  private berubah = false;
  readonly meta: SheetMeta;

  constructor(private renderer:THREE.WebGLRenderer) {
    const t = this.resi = new Tokoh(renderer,wana);
    this.meta = t.meta;
    const target = () => {
      const rt = new THREE.WebGLRenderTarget(t.meta.w,H,{count:2,depthBuffer:false,generateMipmaps:false});
      rt.textures[0].colorSpace=THREE.SRGBColorSpace;
      rt.textures[1].minFilter=rt.textures[1].magFilter=THREE.NearestFilter;
      return rt;
    };
    this.hasil=target(); this.bay=target();
    const m=new THREE.ShaderMaterial({
      glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,
      uniforms:{
        resi:{value:t.color},pohon:{value:t.color},nr:{value:t.aux},np:{value:t.aux},
        pucuk:{value:new THREE.Vector3()},pijar:{value:0},waktu:{value:0},fase:{value:0},yaw:{value:0},bayang:{value:false},
      },
      vertexShader:"void main(){gl_Position=vec4(position.xy,0.,1.);}",fragmentShader:fragmen,
    });
    this.bidang=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);
    this.bidang.frustumCulled=false; this.layar.add(this.bidang);
  }
  get color(){return this.hasil.textures[0];}
  get aux(){return this.hasil.textures[1];}
  get bayangan(){return this.bay.textures[0];}

  wujud(pohon:boolean) { this.berubah=pohon; }

  pose(klip:string,t:number,dt:number,kedip=false,pos?:THREE.Vector3,hadap?:number) {
    if (klip==="alih") this.berubah=t>=.85;
    // Di arena wujud rimba bertahan sampai perintah pamungkas selesai.
    else if (pos && klip!=="command") this.berubah=false;
    const sebelumnya=this.fase;
    this.fase=klip==="alih"?t:this.berubah?1:0;
    this.waktu+=dt<.5?dt:0;
    if(this.fase<.86) this.resi.pose(klip,t,sebelumnya>=.86 ? 1 : dt,kedip,pos,hadap);
    if(this.fase>.30) (this.pohon??=new Tokoh(this.renderer,rimba)).pose(klip,t,sebelumnya<=.30 ? 1 : dt,kedip,pos,hadap);
  }
  render(yaw:number,pitch:number,cahaya?:number) {
    const u=this.bidang.material.uniforms, R=this.renderer, lama=R.getRenderTarget();
    const orang=this.fase<.86?this.resi:undefined, kayu=this.fase>.30?this.pohon:undefined;
    orang?.render(yaw,pitch,cahaya);
    kayu?.render(yaw,pitch,cahaya);
    const a=orang??kayu!, b=kayu??orang!;
    // Dua kepala tongkat bergantian di balik gelombang pertumbuhan.
    const mekar = this.fase>.684;
    const [x, baris, depan] = mekar ? MATA_TONGKAT.rimba : MATA_TONGKAT.resi;
    const v = (mekar ? b : a).titikTulang("alat",this.titik.set(x,ALAS-baris,depan));
    const z = v.z*Math.cos(yaw)-v.x*Math.sin(yaw);
    u.pucuk.value.set(v.x*Math.cos(yaw)+v.z*Math.sin(yaw),v.y-z*Math.sin(pitch),z);
    u.pijar.value = pijarTongkat(this.waktu,this.fase);
    u.fase.value=this.fase; u.waktu.value=this.waktu; u.yaw.value=yaw;
    u.nr.value=a.aux; u.np.value=b.aux;
    u.resi.value=a.color; u.pohon.value=b.color; u.bayang.value=false;
    R.setRenderTarget(this.hasil); R.render(this.layar,this.kamera);
    if(cahaya!==undefined) {
      u.resi.value=a.bayangan; u.pohon.value=b.bayangan; u.bayang.value=true;
      R.setRenderTarget(this.bay); R.render(this.layar,this.kamera);
    }
    R.setRenderTarget(lama);
  }
  buang(){
    this.resi.buang(); this.pohon?.buang();
    this.hasil.dispose(); this.bay.dispose(); this.bidang.material.dispose(); this.bidang.geometry.dispose();
  }
}

export const buatTokoh = (renderer:THREE.WebGLRenderer,k:Karakter) => k===wana ? new Wana(renderer) : new Tokoh(renderer,k);

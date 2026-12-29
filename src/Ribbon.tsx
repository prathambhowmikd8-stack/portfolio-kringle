import {useEffect,useRef} from 'react';
import * as THREE from 'three';
/* A figure-eight band that carries the work. The name passes through its middle:
   the far strand runs behind the letters, the near strand runs in front. */
const TILES=25,SEG=560;
const vert=`attribute float s;attribute float side;uniform float uSpin,uW,uA,uB,uD;varying vec2 vUv;varying float vZ,vL;
vec3 c(float t){float q=1.+cos(t)*cos(t);return vec3(uA*sin(t)/q,uB*sin(t)*cos(t)/q,uD*cos(t));}
void main(){float t=s*6.2831853;vec3 p=c(t),g=normalize(c(t+.004)-c(t-.004));vec3 n=normalize(vec3(-g.y,g.x,0.));vec3 b=normalize(cross(g,n));float f=t+uSpin;vec3 w=n*cos(f)+b*sin(f);vec3 q=p+w*side*uW*.5;vUv=vec2(s,side*.5+.5);vec3 nn=normalize(cross(g,w));vL=abs(nn.z);vec4 m=modelMatrix*vec4(q,1.);vZ=p.z/uD;gl_Position=projectionMatrix*viewMatrix*m;}`;
const frag=`precision highp float;uniform sampler2D uT;uniform float uOff,uN,uAsp,uDraw;uniform vec3 uBg;varying vec2 vUv;varying float vZ,vL;
void main(){float x=vUv.x*uN;if(vUv.x>uDraw)discard;float a=x-uOff;float id=mod(floor(a),16.);vec2 u=vec2(fract(a),vUv.y);vec2 h=vec2(uAsp,1.)*.5;vec2 p=(u-.5)*vec2(uAsp,1.);float g=.028,r=.075;vec2 d=abs(p)-(h-vec2(g*.75,0.)-r);float k=length(max(d,0.))+min(max(d.x,d.y),0.)-r;float e=fwidth(k);float al=1.-smoothstep(-e,e*.6,k);if(al<.02)discard;
vec2 cell=vec2(mod(id,4.),3.-floor(id/4.));vec2 uu=vec2(u.x,u.y);vec3 c=textureGrad(uT,(cell+clamp(uu,.004,.996))/4.,dFdx(vec2(vUv.x*uN,vUv.y))/4.,dFdy(vec2(vUv.x*uN,vUv.y))/4.).rgb;
c*=.72+.28*smoothstep(0.,.75,vL);float fog=smoothstep(.15,-1.,vZ)*.45;c=mix(c,uBg,fog);gl_FragColor=vec4(c,al);}`;
export default function Ribbon({word,onReady}:{word:string;onReady:()=>void}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{const cv=ref.current!,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});R.outputColorSpace=THREE.LinearSRGBColorSpace;R.setClearColor(0xefede8,0);
  const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,10,9000),G=new THREE.Group();S.add(G);
  const n=(SEG+1)*2,s=new Float32Array(n),side=new Float32Array(n),pos=new Float32Array(n*3),ix:number[]=[];
  /* even spacing along the curve so every tile keeps its shape */
  const c=(t:number)=>{const q=1+Math.cos(t)**2;return[Math.sin(t)/q,1.28*Math.sin(t)*Math.cos(t)/q,.27*Math.cos(t)]},L=[0],M=4000;let pv=c(0);for(let i=1;i<=M;i++){const q=c(i/M*Math.PI*2);L.push(L[i-1]+Math.hypot(q[0]-pv[0],q[1]-pv[1],q[2]-pv[2]));pv=q}
  const inv=(u:number)=>{const g=u*L[M];let a=0,b=M;while(b-a>1){const m=(a+b)>>1;L[m]<g?a=m:b=m}return(a+(g-L[a])/(L[b]-L[a]||1))/M};
  const arc=new Float32Array(n);for(let i=0;i<=SEG;i++){for(let j=0;j<2;j++){const k=i*2+j;s[k]=inv(i/SEG);arc[k]=i/SEG;side[k]=j?1:-1}if(i<SEG)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('s',new THREE.BufferAttribute(s,1));geo.setAttribute('arc',new THREE.BufferAttribute(arc,1));geo.setAttribute('side',new THREE.BufferAttribute(side,1));geo.setIndex(ix);
  const u={uSpin:{value:.5},uW:{value:150},uA:{value:430},uB:{value:200},uD:{value:130},uT:{value:null as THREE.Texture|null},uOff:{value:0},uN:{value:TILES},uAsp:{value:.7},uDraw:{value:0},uBg:{value:new THREE.Color(0xefede8).convertLinearToSRGB()}};u.uBg.value.setRGB(.937,.929,.91);
  const mat=new THREE.ShaderMaterial({uniforms:u,vertexShader:vert.replace('attribute float side;','attribute float side;attribute float arc;').replace('vUv=vec2(s,','vUv=vec2(arc,'),fragmentShader:frag,side:THREE.DoubleSide,alphaToCoverage:true});
  const band=new THREE.Mesh(geo,mat);band.frustumCulled=false;G.add(band);
  const tx=document.createElement('canvas');tx.width=2048;tx.height=1024;const tt=new THREE.CanvasTexture(tx);const tm=new THREE.MeshBasicMaterial({map:tt,transparent:true,opacity:0,depthWrite:false});const tp=new THREE.Mesh(new THREE.PlaneGeometry(1,1024/2048),tm);tp.renderOrder=2;S.add(tp);let tw=1;
  const paint=()=>{const g=tx.getContext('2d')!;g.clearRect(0,0,2048,1024);g.fillStyle='#000';g.font='700 480px "Bricolage Grotesque Variable"';(g as any).letterSpacing='-22px';const ls=word.split(' '),ws=ls.map(l=>g.measureText(l).width),w=Math.max(...ws),k=Math.min(1,1980/w);g.save();g.translate(1024,512);g.scale(k,k);g.textAlign='center';/* both lines are set to one width */ls.forEach((l,i)=>{g.save();const f=w/ws[i];g.translate(0,(i-(ls.length-1)/2)*410+172);g.scale(f,Math.min(f,1.04));g.fillText(l,0,0);g.restore()});g.restore();tw=w*k/2048;tt.needsUpdate=true;size()};
  let W=1,H=1,small=false;const size=()=>{if(!cv.clientWidth||!cv.clientHeight)return;W=cv.clientWidth;H=cv.clientHeight;small=W<760;R.setPixelRatio(Math.min(devicePixelRatio,2));R.setSize(W,H,false);cam.aspect=W/H;cam.position.z=H/2/Math.tan(cam.fov*Math.PI/360);cam.updateProjectionMatrix();const a=small?W*.43:Math.min(W*.315,H*.6);u.uA.value=a;u.uB.value=a*1.28;u.uD.value=a*.27;u.uW.value=a*.335;u.uAsp.value=a*L[M]/TILES/u.uW.value;const w=a*1.3/tw;tp.scale.set(w,w,1);const dy=small?H*.12:H*.035;G.position.y=dy;tp.position.y=dy+a*.01};
  document.fonts.load('700 100px "Bricolage Grotesque Variable"').then(paint);const ro=new ResizeObserver(size);ro.observe(cv);
  let t0=0,vel=0,drag=false,px=0,mx=0,my=0,gx=0,gy=0,on=true,raf=0,told=false,last=0,sy=scrollY;
  new THREE.TextureLoader().load('img/a/atlas.jpg',t=>{t.colorSpace=THREE.NoColorSpace;t.anisotropy=R.capabilities.getMaxAnisotropy();t.generateMipmaps=true;u.uT.value=t;t0=performance.now()+250});
  const dn=(e:PointerEvent)=>{drag=true;px=e.clientX;cv.setPointerCapture(e.pointerId);cv.style.cursor='grabbing'},mv=(e:PointerEvent)=>{mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1;if(drag){const d=e.clientX-px;px=e.clientX;vel+=d*.00085}},up=()=>{drag=false;cv.style.cursor=''};
  cv.addEventListener('pointerdown',dn);addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);
  const io=new IntersectionObserver(e=>{on=e[0].isIntersecting});io.observe(cv);
  const ease=(x:number)=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;
  const loop=(now:number)=>{raf=requestAnimationFrame(loop);const dt=Math.min(50,now-last)/16.67;last=now;if(!on||!t0)return;const e=calm?9999:now-t0;const p=Math.max(0,Math.min(1,e/2350));u.uDraw.value=p>=1?2:ease(p);tm.opacity=Math.max(0,Math.min(1,(e-1850)/800));if(!told&&e>2150){told=true;onReady()}
   const ds=scrollY-sy;sy=scrollY;vel+=ds*.00006;vel*=Math.pow(.94,dt);const base=calm?0:.0052;u.uOff.value+=(base+vel*2.2)*dt;u.uSpin.value+=(calm?0:.0021+vel*.22)*dt;gx+=(mx-gx)*.05*dt;gy+=(my-gy)*.05*dt;G.rotation.set(gy*.10+.03,gx*.16,small?.16:.13);tp.rotation.set(gy*.04,gx*.07,0);R.render(S,cam)};raf=requestAnimationFrame(loop);
  return()=>{cancelAnimationFrame(raf);ro.disconnect();io.disconnect();cv.removeEventListener('pointerdown',dn);removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);R.dispose();geo.dispose();mat.dispose()}},[word]);
 return <canvas ref={ref} className="ribbon" aria-hidden="true"/>}

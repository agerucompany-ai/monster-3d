/* 3Dバトル 試作 — 技の演出(ためる → 放つ → 当たる → 余韻 の4段)。
 * battle.js の tfxAttack(タイプの演出の入口)・evolveFx・fusionFx を横取りして、ここの演出に差しかえる(ルール・ダメージ・当たる時刻の知らせ onHit はそのまま)。
 * 重くしない工夫: 粒は全部で1回の描画(THREE.Points 1つ・上限 N)。光は本物のライトを足さず、加算の板と粒で見せる。影は足さない。iPhone は粒の数を 0.55 倍。
 * 座標は盤の中(1マス=1)。
 */
(function(){
'use strict';
const FX=window.LabFX={ live:0, peak:0, n:0, rate:1 };   // rate=確認用のスロー(0.25 で4倍ゆっくり)
let B=null, X=null, E=null, root=null, LOW=false, K=1, NR=13, NC=9;
const tw=[];            // 動かしている物 {t0,dur,fn(k,ms),end}
let _clk=0, _real=0; const now=()=>_clk;   // 演出の時計(スローにできる)
const rnd=(a,b)=>a+Math.random()*(b-a);
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const ease={ out:k=>1-(1-k)*(1-k), in:k=>k*k, io:k=>k<0.5?2*k*k:1-Math.pow(-2*k+2,2)/2 };
function after(ms,fn){ tw.push({t0:now()+ms,dur:0,fn:null,end:fn}); }
function run(delay,dur,fn,end){ tw.push({t0:now()+delay,dur,fn,end}); }

// ---------------------------------------------------------------- 絵(canvas で作る)
const TEX={};
function ctex(key,w,h,draw){ if(TEX[key]) return TEX[key]; const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); return (TEX[key]=t); }
const texGlow=()=>ctex('glow',64,64,(x,w)=>{ const g=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(0.25,'rgba(255,255,255,0.75)'); g.addColorStop(0.6,'rgba(255,255,255,0.18)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,w,w); });
const texRing=()=>ctex('ring',128,128,(x,w)=>{ const g=x.createRadialGradient(w/2,w/2,w*0.28,w/2,w/2,w/2); g.addColorStop(0,'rgba(255,255,255,0)'); g.addColorStop(0.62,'rgba(255,255,255,0.12)'); g.addColorStop(0.86,'rgba(255,255,255,1)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,w,w); });
const texPillar=()=>ctex('pillar',64,128,(x,w,h)=>{ const g=x.createLinearGradient(0,h,0,0); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(0.35,'rgba(255,255,255,0.6)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,w,h); x.globalCompositeOperation='destination-out'; for(let i=0;i<14;i++){ x.fillStyle='rgba(0,0,0,'+rnd(0.15,0.5)+')'; x.fillRect(rnd(0,w),0,rnd(1,4),h); } });
const texCrack=()=>ctex('crack',256,256,(x,w)=>{ x.lineCap='round'; const br=(px,py,a,len,wd,dep)=>{ let cx=px, cy=py; x.beginPath(); x.moveTo(cx,cy); const n=5; for(let i=0;i<n;i++){ a+=rnd(-0.5,0.5); cx+=Math.cos(a)*len/n; cy+=Math.sin(a)*len/n; x.lineTo(cx,cy); if(dep>0&&Math.random()<0.45) { x.stroke(); br(cx,cy,a+rnd(-1,1),len*0.55,wd*0.6,dep-1); x.beginPath(); x.moveTo(cx,cy); } } x.lineWidth=wd; x.stroke(); };
  x.strokeStyle='rgba(255,255,255,0.95)'; for(let i=0;i<9;i++) br(w/2,w/2,i/9*6.283+rnd(-0.2,0.2),rnd(60,112),rnd(3,5.5),2);
  const g=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w*0.2); g.addColorStop(0,'rgba(255,255,255,0.9)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,w,w); });
const texBeam=()=>ctex('beam',64,128,(x,w,h)=>{ const im=x.createImageData(w,h); for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const u=(i+0.5)/w*2-1, v=1-(j+0.5)/h; const ax=Math.exp(-u*u*7.5), ay=Math.min(1,v*9)*Math.pow(1-v,1.3); const a=ax*ay, k=(j*w+i)*4; im.data[k]=im.data[k+1]=im.data[k+2]=255; im.data[k+3]=Math.round(255*a); } x.putImageData(im,0,0); });
const texLine=()=>ctex('line',32,4,(x,w,h)=>{ const g=x.createLinearGradient(0,0,w,0); g.addColorStop(0,'rgba(255,255,255,0)'); g.addColorStop(0.5,'rgba(255,255,255,1)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,w,h); });
const texDark=()=>ctex('dark',64,64,(x,w)=>{ const g=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2); g.addColorStop(0,'rgba(255,255,255,0.9)'); g.addColorStop(0.5,'rgba(255,255,255,0.55)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,w,w); });
const texScorch=()=>ctex('scorch',128,128,(x,w)=>{ const g=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2); g.addColorStop(0,'rgba(0,0,0,0.78)'); g.addColorStop(0.55,'rgba(0,0,0,0.5)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(0,0,w,w); });

// ---------------------------------------------------------------- 粒(全部で1回の描画)
const PT={ N:0, n:0, geo:null, mesh:null };
function ptInit(){ const N=PT.N=LOW?800:1500; PT.px=new Float32Array(N*3); PT.col=new Float32Array(N*3); PT.sz=new Float32Array(N); PT.al=new Float32Array(N);
  PT.v=new Float32Array(N*3); PT.age=new Float32Array(N).fill(-1); PT.life=new Float32Array(N); PT.g=new Float32Array(N); PT.dr=new Float32Array(N); PT.s0=new Float32Array(N); PT.s1=new Float32Array(N); PT.c0=new Float32Array(N*3); PT.c1=new Float32Array(N*3); PT.a0=new Float32Array(N); PT.sw=new Float32Array(N); PT.next=0;
  const g=PT.geo=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(PT.px,3)); g.setAttribute('color',new THREE.BufferAttribute(PT.col,3)); g.setAttribute('aSize',new THREE.BufferAttribute(PT.sz,1)); g.setAttribute('aAlpha',new THREE.BufferAttribute(PT.al,1));
  for(const k of ['position','color','aSize','aAlpha']) g.attributes[k].setUsage(THREE.DynamicDrawUsage);
  const m=new THREE.ShaderMaterial({ uniforms:{uScale:{value:600}}, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, vertexColors:true,
    vertexShader:'attribute float aSize; attribute float aAlpha; uniform float uScale; varying vec3 vC; varying float vA; void main(){ vC=color; vA=aAlpha; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=min(160.0, aSize*uScale/max(0.1,-mv.z)); }',
    fragmentShader:'varying vec3 vC; varying float vA; void main(){ vec2 d=gl_PointCoord-0.5; float r=length(d)*2.0; float a=smoothstep(1.0,0.0,r); a=a*a*vA; if(a<0.004) discard; gl_FragColor=vec4(vC*a,a); }' });
  const p=PT.mesh=new THREE.Points(g,m); p.frustumCulled=false; p.renderOrder=20; root.add(p); g.setDrawRange(0,0); }
const _c=new THREE.Color();
// 粒を1つ: o={x,y,z,vx,vy,vz,life(ms),g(重力),drag,s0,s1(大きさ),c0,c1(色),a(濃さ),sw(ゆらぎ)}
function pt(o){ const N=PT.N; let i=PT.next; for(let k=0;k<N;k++){ if(PT.age[i]<0) break; i=(i+1)%N; } PT.next=(i+1)%N;
  PT.px[i*3]=o.x; PT.px[i*3+1]=o.y; PT.px[i*3+2]=o.z; PT.v[i*3]=o.vx||0; PT.v[i*3+1]=o.vy||0; PT.v[i*3+2]=o.vz||0; PT.age[i]=0; PT.life[i]=o.life||600; PT.g[i]=o.g||0; PT.dr[i]=o.drag||0; PT.s0[i]=o.s0||0.2; PT.s1[i]=o.s1!=null?o.s1:0.02; PT.a0[i]=o.a!=null?o.a:1; PT.sw[i]=o.sw||0;
  _c.set(o.c0); PT.c0[i*3]=_c.r; PT.c0[i*3+1]=_c.g; PT.c0[i*3+2]=_c.b; _c.set(o.c1!=null?o.c1:o.c0); PT.c1[i*3]=_c.r; PT.c1[i*3+1]=_c.g; PT.c1[i*3+2]=_c.b; }
function ptTick(dtMs){ const N=PT.N, dt=dtMs/1000; let hi=0, live=0; const t=now()*0.004;
  for(let i=0;i<N;i++){ if(PT.age[i]<0){ PT.al[i]=0; PT.sz[i]=0; continue; } PT.age[i]+=dtMs; const k=PT.age[i]/PT.life[i]; if(k>=1){ PT.age[i]=-1; PT.al[i]=0; PT.sz[i]=0; continue; }
    const j=i*3, d=Math.max(0,1-PT.dr[i]*dt); PT.v[j]*=d; PT.v[j+1]=PT.v[j+1]*d-PT.g[i]*dt; PT.v[j+2]*=d;
    const sw=PT.sw[i]; PT.px[j]+=(PT.v[j]+(sw?Math.sin(t+i)*sw:0))*dt; PT.px[j+1]+=PT.v[j+1]*dt; PT.px[j+2]+=(PT.v[j+2]+(sw?Math.cos(t*1.3+i)*sw:0))*dt;
    PT.sz[i]=PT.s0[i]+(PT.s1[i]-PT.s0[i])*k; PT.al[i]=PT.a0[i]*(k<0.12?k/0.12:1-(k-0.12)/0.88);
    PT.col[j]=PT.c0[j]+(PT.c1[j]-PT.c0[j])*k; PT.col[j+1]=PT.c0[j+1]+(PT.c1[j+1]-PT.c0[j+1])*k; PT.col[j+2]=PT.c0[j+2]+(PT.c1[j+2]-PT.c0[j+2])*k; hi=i+1; live++; }
  const g=PT.geo; g.setDrawRange(0,hi); for(const k of ['position','color','aSize','aAlpha']) g.attributes[k].needsUpdate=true; FX.live=live; if(live>FX.peak) FX.peak=live; }
const cnt=n=>Math.max(1,Math.round(n*K));
function burst(p,n,o){ for(let i=0;i<cnt(n);i++){ const a=rnd(0,6.283), e=rnd(o.e0!=null?o.e0:-0.2,o.e1!=null?o.e1:1.3), sp=rnd(o.v0||1,o.v1||3); const ce=Math.cos(e);
    pt({x:p.x+rnd(-1,1)*(o.r||0.05),y:p.y+rnd(-1,1)*(o.r||0.05),z:p.z+rnd(-1,1)*(o.r||0.05),vx:Math.cos(a)*ce*sp,vy:Math.sin(e)*sp,vz:Math.sin(a)*ce*sp,life:rnd(o.l0||350,o.l1||800),g:o.g||0,drag:o.drag||0,s0:rnd(o.s0||0.14,o.s1||0.3),s1:o.se!=null?o.se:0.02,c0:o.c0,c1:o.c1,a:o.a,sw:o.sw}); } }
function converge(p,n,rad,ms,o){ for(let i=0;i<cnt(n);i++){ const a=rnd(0,6.283), e=rnd(-0.3,1.2), r=rad*rnd(0.7,1.2), dl=rnd(0,ms*0.6); const life=ms-dl; const sx=Math.cos(a)*Math.cos(e)*r, sy=Math.sin(e)*r, sz=Math.sin(a)*Math.cos(e)*r;
    after(dl,()=>pt({x:p.x+sx,y:p.y+sy,z:p.z+sz,vx:-sx/(life/1000),vy:-sy/(life/1000),vz:-sz/(life/1000),life,s0:o.s0||0.1,s1:o.s1||0.26,c0:o.c0,c1:o.c1,a:o.a||0.9})); } }
function emit(ms,every,fn){ const n=Math.max(1,Math.round(ms/every)); for(let i=0;i<n;i++) after(i*every,()=>fn(i/n)); }

// ---------------------------------------------------------------- 形(板・輪・柱・稲妻)
function addM(m){ root.add(m); FX.n++; return m; }
function kill(m){ if(!m) return; root.remove(m); FX.n--; m.traverse(o=>{ if(o.geometry&&!o.geometry._keep) o.geometry.dispose(); if(o.material) o.material.dispose(); }); }
function matAdd(tex,col,op){ return new THREE.MeshBasicMaterial({map:tex,color:col,transparent:true,opacity:op!=null?op:1,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false}); }
let G_PLANE=null, G_CYL=null, G_CONE=null, G_OCT=null, G_SPH=null;
function geos(){ G_PLANE=new THREE.PlaneGeometry(1,1); G_PLANE.rotateX(-Math.PI/2); G_CYL=new THREE.CylinderGeometry(1,1,1,14,1,true); G_CYL.translate(0,0.5,0); G_CONE=new THREE.ConeGeometry(1,1,5); G_CONE.translate(0,0.5,0); G_OCT=new THREE.OctahedronGeometry(1); G_OCT.translate(0,1,0); G_SPH=new THREE.SphereGeometry(1,14,10); for(const g of [G_PLANE,G_CYL,G_CONE,G_OCT,G_SPH]) g._keep=true; }
function glow(p,col,size,ms,o){ o=o||{}; const s=new THREE.Sprite(new THREE.SpriteMaterial({map:texGlow(),color:col,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})); s.position.copy(p); s.renderOrder=18; addM(s);
  run(o.delay||0,ms,k=>{ const e=o.grow?ease.out(k):1; s.scale.setScalar(size*(o.grow?0.3+0.7*e:1)*(1+(o.pulse||0)*Math.sin(k*40))); s.material.opacity=(o.op||1)*(o.hold?(k<0.15?k/0.15:(k>0.7?(1-k)/0.3:1)):(1-k)); if(o.follow) s.position.copy(o.follow()); },()=>kill(s)); return s; }
function ring(p,col,r0,r1,ms,o){ o=o||{}; const m=new THREE.Mesh(G_PLANE,matAdd(texRing(),col,0)); m.position.set(p.x,p.y+(o.y||0.06),p.z); m.renderOrder=6; addM(m);
  run(o.delay||0,ms,k=>{ const e=ease.out(k), r=r0+(r1-r0)*e; m.scale.set(r*2,1,r*2); m.material.opacity=(o.op||0.95)*(1-k)*(k<0.1?k/0.1:1); },()=>kill(m)); }
// 光の柱: 筒ではなく、カメラを向く やわらかい光の帯(芯は細く明るく・外はぼかす)。形の角が見えない
function pillar(p,col,rad,h,ms,o){ o=o||{}; const mk=(c,w,op)=>{ const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:texBeam(),color:c,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})); sp.center.set(0.5,0); sp.position.copy(p); sp.renderOrder=16; sp.userData={w,op}; addM(sp); return sp; };
  const L=[mk(col,rad*3.2,(o.op||0.9)*0.5), mk(0xffffff,rad*0.9,(o.op||0.9)*0.85)];
  run(o.delay||0,ms,k=>{ const up=ease.out(Math.min(1,k/(o.rise||0.12))), f=(k<0.08?k/0.08:1-ease.in((k-0.08)/0.92)); for(const sp of L){ sp.scale.set(sp.userData.w*(1+(o.widen||0.3)*k),Math.max(0.01,h*up),1); sp.material.opacity=sp.userData.op*f; } },()=>{ for(const sp of L) kill(sp); }); }
function decal(p,tex,col,size,ms,o){ o=o||{}; const mat=o.dark?new THREE.MeshBasicMaterial({map:tex,color:col,transparent:true,opacity:0,depthWrite:false,fog:false}):matAdd(tex,col,0); mat.polygonOffset=true; mat.polygonOffsetFactor=-2; mat.polygonOffsetUnits=-2;
  // 地面のかたむきに合わせる
  const h=E.hLocal, d=0.3, nx=(h(p.x-d,p.z)-h(p.x+d,p.z))/(2*d), nz=(h(p.x,p.z-d)-h(p.x,p.z+d))/(2*d); const n=V(nx,1,nz).normalize();
  const m=new THREE.Mesh(G_PLANE,mat); m.position.set(p.x,h(p.x,p.z)+0.04,p.z); m.quaternion.setFromUnitVectors(V(0,1,0),n); m.rotateY(rnd(0,6.28)); m.scale.set(size,1,size); m.renderOrder=o.dark?4:5; addM(m);
  run(o.delay||0,ms,k=>{ m.material.opacity=(o.op||1)*(k<0.04?k/0.04:(k<(o.hold||0.3)?1:1-(k-(o.hold||0.3))/(1-(o.hold||0.3)))); if(o.grow) { const s=size*(0.5+0.5*ease.out(Math.min(1,k*6))); m.scale.set(s,1,s); } },()=>kill(m)); }
// 稲妻: 細い白い芯のジグザグ＋やわらかいにじみ。途中から枝分かれ。何回か形を変える(帯はカメラの方を向く)
function bolt(a,b,col,wid,ms,o){ o=o||{}; const n=o.n||12, cam=B('camera'); const mkGeo=()=>{ const geo=new THREE.BufferGeometry(); const pos=new Float32Array(n*2*3), uv=new Float32Array(n*2*2), idx=[]; for(let i=0;i<n-1;i++){ const q=i*2; idx.push(q,q+1,q+2, q+1,q+3,q+2); } for(let i=0;i<n;i++){ uv[i*4]=0; uv[i*4+1]=0.5; uv[i*4+2]=1; uv[i*4+3]=0.5; } geo.setAttribute('position',new THREE.BufferAttribute(pos,3)); geo.setAttribute('uv',new THREE.BufferAttribute(uv,2)); geo.setIndex(idx); return geo; };
  const lay=[[0xffffff,wid*0.9,1],[col,wid*3.2,0.6],[col,wid*9,0.16]].map(([c,w,op])=>{ const m=new THREE.Mesh(mkGeo(),matAdd(texLine(),c,op)); m.frustumCulled=false; m.renderOrder=19; m.userData={w,op}; return m; });
  const g=new THREE.Group(); for(const m of lay) g.add(m); addM(g); const dir=b.clone().sub(a), L=dir.length(); const P=[]; const side=V(0,0,0), tc=V(0,0,0);
  const shape=()=>{ P.length=0; const jit=(o.jit!=null?o.jit:0.09)*L; const up=Math.abs(dir.y)>L*0.7?V(1,0,0):V(0,1,0); const s1=dir.clone().cross(up).normalize(), s2=dir.clone().cross(s1).normalize(); let ox=0, oy=0;
    for(let i=0;i<n;i++){ const k=i/(n-1), w=(i===0||i===n-1)?0:1; ox=ox*0.45+rnd(-1,1)*jit; oy=oy*0.45+rnd(-1,1)*jit; P.push(a.clone().addScaledVector(dir,k).addScaledVector(s1,ox*w).addScaledVector(s2,oy*w)); }
    for(const m of lay){ const pp=m.geometry.attributes.position.array, wd=m.userData.w; for(let i=0;i<n;i++){ const p=P[i], q=P[Math.min(n-1,i+1)], r0=P[Math.max(0,i-1)]; tc.copy(cam.position).sub(p); side.copy(q).sub(r0).cross(tc).normalize().multiplyScalar(wd*(i===n-1?0.5:1));
        pp[i*6]=p.x-side.x; pp[i*6+1]=p.y-side.y; pp[i*6+2]=p.z-side.z; pp[i*6+3]=p.x+side.x; pp[i*6+4]=p.y+side.y; pp[i*6+5]=p.z+side.z; } m.geometry.attributes.position.needsUpdate=true; } };
  shape(); let last=0; const re=o.re||70;
  run(o.delay||0,ms,(k,t)=>{ if(t-last>re){ last=t; shape(); } const f=(k<0.55?1:1-(k-0.55)/0.45)*((((t/38)|0)%3)?1:0.55); for(const m of lay) m.material.opacity=m.userData.op*f; },()=>kill(g));
  if(o.branch){ for(let j=0;j<o.branch;j++){ const p=P[2+((Math.random()*(n-5))|0)], sg=Math.random()<0.5?-1:1, bl=L*rnd(0.12,0.24); const q=V(p.x+sg*bl*rnd(0.6,1),p.y-bl*rnd(0.4,0.9),p.z+rnd(-0.4,0.4)*bl); bolt(p.clone(),q,col,wid*0.5,ms*0.7,{n:6,jit:0.16,delay:(o.delay||0)+20+j*30}); } }
  return P; }
function spikes(p,n,col,h,ms,o){ o=o||{}; const g=new THREE.Group(); g.position.copy(p); const mats=[]; for(let i=0;i<n;i++){ const mt=new THREE.MeshPhongMaterial({color:col,emissive:col,emissiveIntensity:o.glow!=null?o.glow:0.18,shininess:12,transparent:true,opacity:o.op||1,flatShading:true,fog:false}); mats.push(mt); const m=new THREE.Mesh(o.oct?G_OCT:G_CONE,mt); const a=i/n*6.283+rnd(-0.3,0.3), r=i===0?0:rnd(0.12,o.r||0.42); m.position.set(Math.cos(a)*r,0,Math.sin(a)*r); const hh=h*(i===0?1:rnd(0.45,0.85)); m.userData.h=hh; m.userData.w=hh*(o.w||0.2); m.rotation.set(Math.sin(a)*0.35*(i?1:0),rnd(0,3),-Math.cos(a)*0.35*(i?1:0)); m.scale.set(0.001,0.001,0.001); _c.set(col).offsetHSL(0,0,rnd(-0.08,0.08)); mt.color.copy(_c); g.add(m); }
  addM(g); run(o.delay||0,ms,k=>{ const up=ease.out(Math.min(1,k/0.1)), dn=k>0.7?(k-0.7)/0.3:0; g.children.forEach((m,i)=>{ const u=m.userData; m.scale.set(u.w,(o.oct?u.h*0.5:u.h)*up*(1-dn*0.9)+0.001,u.w); mats[i].opacity=(o.op||1)*(1-dn); if(dn) mats[i].transparent=true; }); },()=>kill(g)); }
// ふくらむ/しぼむ やわらかい玉(球の形は見せない)
function dome(p,col,r,ms,o){ o=o||{}; const m=new THREE.Sprite(new THREE.SpriteMaterial({map:o.dark?texDark():texGlow(),color:col,transparent:true,opacity:0,depthWrite:false,blending:o.dark?THREE.NormalBlending:THREE.AdditiveBlending,fog:false})); m.position.copy(p); m.renderOrder=15; addM(m);
  run(o.delay||0,ms,k=>{ const e=o.implode?1-ease.in(k):ease.out(k); m.scale.setScalar(Math.max(0.01,r*2.4*e)); m.material.opacity=(o.op||0.5)*(o.implode?Math.min(1,k*1.6):1-k); },()=>kill(m)); }
// 光線: やわらかい帯を重ねる(白い芯＋色のにじみ)
function beam(a,b,col,rad,ms,o){ o=o||{}; const cam=B('camera'); const mk=(c,w,op)=>{ const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(12),3)); geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0.5,1,0.5,0,0.5,1,0.5]),2)); geo.setIndex([0,1,2,1,3,2]); const m=new THREE.Mesh(geo,matAdd(texLine(),c,0)); m.frustumCulled=false; m.renderOrder=17; m.userData={w,op}; addM(m); return m; };
  const L=[mk(col,rad*5,0.4),mk(col,rad*2.2,0.7),mk(0xffffff,rad*0.8,1)]; const d=b.clone().sub(a), side=V(0,0,0), e=V(0,0,0);
  run(o.delay||0,ms,(k,t)=>{ const g=Math.min(1,k/0.14), f=k<0.7?1:1-(k-0.7)/0.3; e.copy(a).addScaledVector(d,g); side.copy(d).cross(V(0,0,0).copy(cam.position).sub(a)).normalize(); for(const m of L){ const w=m.userData.w*f*(1+0.12*Math.sin(t*0.06)), pp=m.geometry.attributes.position.array; pp[0]=a.x-side.x*w; pp[1]=a.y-side.y*w; pp[2]=a.z-side.z*w; pp[3]=a.x+side.x*w; pp[4]=a.y+side.y*w; pp[5]=a.z+side.z*w; pp[6]=e.x-side.x*w; pp[7]=e.y-side.y*w; pp[8]=e.z-side.z*w; pp[9]=e.x+side.x*w; pp[10]=e.y+side.y*w; pp[11]=e.z+side.z*w; m.geometry.attributes.position.needsUpdate=true; m.material.opacity=m.userData.op*f; } },()=>{ for(const m of L) kill(m); }); }
// 画面の光(短く・弱め)とゆれ・一瞬の止め
// 光や暗さの幕は、盤の絵(mb-cv)の上だけにかける(まわりのボタンや札にはかけない)
function cover(el){ const cv=document.getElementById('mb-cv'); if(!cv) return; const r=cv.getBoundingClientRect(); el.style.inset='auto'; el.style.left=r.left+'px'; el.style.top=r.top+'px'; el.style.width=r.width+'px'; el.style.height=r.height+'px'; }
function flash(col,a,ms){ a=Math.min(0.12,a*0.4); ms=Math.min(140,ms); const el=document.getElementById('labFlash'); if(!el) return; if(E&&E.S===1) cover(el); el.style.transition='none'; el.style.background=col; el.style.opacity=String(a); void el.offsetWidth; el.style.transition='opacity '+ms+'ms ease-out'; el.style.opacity='0'; }
// 技の間だけ場を少し暗くして、光を引き立てる(明るい昼の場でも光が見えるように)
function dim(a,ms){ let el=document.getElementById('labDim'); if(!el){ el=document.createElement('div'); el.id='labDim'; el.style.cssText='position:fixed;inset:0;z-index:9001;pointer-events:none;opacity:0;background:#05060c'; document.body.appendChild(el); } if(E&&E.S===1) cover(el); else el.style.zIndex='8989'; el.style.transition='opacity 180ms ease-out'; el.style.opacity=String(a); clearTimeout(dim.t); dim.t=setTimeout(()=>{ el.style.transition='opacity 420ms ease-in'; el.style.opacity='0'; },ms/FX.rate); }
function shake(a){ try{ B('addShake')(a); }catch(e){} }
function stopMs(ms){ try{ B('hitStop')(ms); }catch(e){} }

// ---------------------------------------------------------------- タイプごとの色と型
//   rel(放ち方): ball=玉が飛ぶ / sky=空から落ちる / beam=光線 / ground=地面を走る / blade=刃が飛ぶ
const TY={
  '炎':{ c:0xff7a1a, c2:0xffd34a, c3:0xff3010, rel:'ball',   fl:'#ffb060' },
  '水':{ c:0x3aa8ff, c2:0xbfe8ff, c3:0x1560d0, rel:'ball',   fl:'#a0d8ff' },
  '森':{ c:0x5fd05a, c2:0xd8ff8a, c3:0x1f8a3a, rel:'blade',  fl:'#c0ffa0' },
  '雷':{ c:0xffe24a, c2:0xffffff, c3:0x6ab0ff, rel:'sky',    fl:'#ffffff' },
  '風':{ c:0x9af0d8, c2:0xffffff, c3:0x4ac0b0, rel:'blade',  fl:'#d8fff4' },
  '地':{ c:0xd09a50, c2:0xffe0a0, c3:0x8a5a2a, rel:'ground', fl:'#ffe0b0' },
  '氷':{ c:0x8adfff, c2:0xffffff, c3:0x4a90e0, rel:'ball',   fl:'#e0f6ff' },
  '光':{ c:0xfff2a0, c2:0xffffff, c3:0xffc840, rel:'sky',    fl:'#fffbe0' },
  '闇':{ c:0xa050ff, c2:0xe0b0ff, c3:0x30104a, rel:'ball',   fl:'#c090ff' },
  '竜':{ c:0xff60c0, c2:0xffe080, c3:0x8030d0, rel:'beam',   fl:'#ffc0e8' },
};
const tyOf=s=>{ const k=String(s||'').split('+')[0]; return TY[k]?k:'炎'; };

// ---- 1段目: ためる(撃つ子のまわり)
function charge(ty,A,ms,S){ const T=TY[ty]; const mid=V(A.x,A.y+0.55,A.z);
  glow(mid,T.c,1.6*S,ms+120,{grow:true,op:0.75,hold:true});
  ring(A,T.c,1.3*S,0.25*S,ms,{op:0.8});   // 輪がしぼむ
  converge(mid,26,1.5*S,ms,{c0:T.c,c1:T.c2});
  if(ty==='雷'){ for(let i=0;i<4;i++) after(i*ms/4,()=>{ const a=rnd(0,6.28); bolt(V(mid.x+Math.cos(a)*0.55,mid.y+rnd(-0.3,0.5),mid.z+Math.sin(a)*0.55),V(mid.x-Math.cos(a)*0.4,mid.y+rnd(-0.4,0.4),mid.z-Math.sin(a)*0.4),T.c,0.008,120,{n:6,jit:0.12}); }); }
  else if(ty==='炎'){ emit(ms,28,()=>{ const a=rnd(0,6.28), r=rnd(0.25,0.6); pt({x:A.x+Math.cos(a)*r,y:A.y+0.05,z:A.z+Math.sin(a)*r,vx:-Math.sin(a)*1.4,vy:rnd(1.2,2.4),vz:Math.cos(a)*1.4,life:rnd(380,620),s0:0.2,s1:0.03,c0:T.c2,c1:T.c3,drag:0.6}); }); }
  else if(ty==='水'){ emit(ms,30,()=>{ const a=rnd(0,6.28); pt({x:A.x+Math.cos(a)*0.7,y:A.y+0.1,z:A.z+Math.sin(a)*0.7,vx:-Math.cos(a)*1.2,vy:rnd(1.0,2.0),vz:-Math.sin(a)*1.2,life:520,s0:0.13,s1:0.2,c0:T.c2,c1:T.c}); }); }
  else if(ty==='森'||ty==='風'){ emit(ms,24,k=>{ const a=k*12.6, r=0.75-0.4*k; pt({x:A.x+Math.cos(a)*r,y:A.y+0.1+k*1.2,z:A.z+Math.sin(a)*r,vx:-Math.sin(a)*2,vy:0.6,vz:Math.cos(a)*2,life:420,s0:0.16,s1:0.04,c0:T.c2,c1:T.c,drag:1.5}); }); }
  else if(ty==='地'){ emit(ms,40,()=>{ const a=rnd(0,6.28), r=rnd(0.3,0.8); pt({x:A.x+Math.cos(a)*r,y:A.y+0.02,z:A.z+Math.sin(a)*r,vy:rnd(1.5,3),life:500,g:5,s0:0.16,s1:0.1,c0:T.c,c1:T.c3,a:0.9}); }); decal(A,texCrack(),T.c2,1.5*S,ms+500,{op:0.7,grow:true}); }
  else if(ty==='氷'){ emit(ms,26,()=>{ const a=rnd(0,6.28), r=rnd(0.2,0.9); pt({x:A.x+Math.cos(a)*r,y:A.y+rnd(0.1,1.4),z:A.z+Math.sin(a)*r,vy:-0.3,life:600,s0:0.06,s1:0.16,c0:0xffffff,c1:T.c,sw:0.4}); }); }
  else if(ty==='光'){ pillar(A,T.c,0.35*S,3.2*S,ms+200,{op:0.5,rise:0.6}); }
  else if(ty==='闇'){ dome(mid,0x1a0830,1.1*S,ms,{dark:true,implode:true,op:0.75}); }
  else if(ty==='竜'){ ring(A,T.c2,0.3*S,1.4*S,ms*0.8,{delay:ms*0.2}); emit(ms,30,()=>{ const a=rnd(0,6.28); pt({x:mid.x+Math.cos(a)*0.9,y:mid.y+rnd(-0.4,0.6),z:mid.z+Math.sin(a)*0.9,vx:-Math.cos(a)*2,vz:-Math.sin(a)*2,life:380,s0:0.12,s1:0.3,c0:T.c2,c1:T.c}); }); }
}
// ---- 2段目: 放つ(撃つ子 → 当たる所)。戻り値=当たるまでのms
function release(ty,A,Bp,S,melee){ const T=TY[ty]; const a=V(A.x,A.y+0.6,A.z), b=V(Bp.x,Bp.y+0.5,Bp.z); const d=a.distanceTo(b);
  glow(a,T.c2,1.5*S,220,{op:0.9}); burst(a,14,{c0:T.c2,c1:T.c,v0:1.5,v1:3.5,l0:200,l1:420});
  let rel=T.rel; if(melee&&(rel==='ball'||rel==='blade'||rel==='beam')) rel='near';
  if(rel==='near'){ const ms=150; emit(ms,14,k=>{ const p=a.clone().lerp(b,k); burst(p,5,{c0:T.c2,c1:T.c,v0:0.5,v1:1.6,l0:180,l1:360,s0:0.16,s1:0.3}); }); return ms; }
  if(rel==='sky'){ const ms=ty==='光'?260:170; const top=V(Bp.x+rnd(-1.2,1.2),Bp.y+9,Bp.z+rnd(-1.2,1.2));
    if(ty==='雷'){ after(ms-90,()=>{ bolt(top,V(Bp.x,Bp.y+0.05,Bp.z),T.c,0.03*S,320,{n:18,jit:0.035,branch:3}); bolt(top.clone().add(V(0.4,0,0.3)),V(Bp.x+rnd(-0.4,0.4),Bp.y+0.05,Bp.z+rnd(-0.4,0.4)),T.c3,0.014*S,220,{n:14,jit:0.05,delay:60,branch:1}); }); }
    else { after(ms-200,()=>{ pillar(V(Bp.x,Bp.y,Bp.z),T.c,0.3*S,10,520,{op:0.8,rise:0.25,widen:0.1}); }); }
    return ms; }
  if(rel==='ground'){ const ms=Math.max(220,d*110); emit(ms,34,k=>{ const p=V(A.x+(Bp.x-A.x)*k,0,A.z+(Bp.z-A.z)*k); p.y=E.hLocal(p.x,p.z); burst(p,6,{c0:T.c,c1:T.c3,v0:1,v1:2.6,e0:0.6,e1:1.5,g:7,l0:300,l1:520,s0:0.14,s1:0.24,se:0.08}); if((k*10|0)%2===0) spikes(p,2,0x8a6a44,0.38*S,520,{w:0.26,r:0.2,glow:0.05}); }); shake(0.12); return ms; }
  if(rel==='beam'){ const ms=160; after(40,()=>beam(a,b,T.c,0.16*S,520)); emit(420,30,()=>{ const k=rnd(0,1), p=a.clone().lerp(b,k); burst(p,2,{c0:T.c2,c1:T.c,v0:0.4,v1:1.2,l0:200,l1:400}); }); return ms; }
  // 玉・刃: 山なりに飛ぶ。尾を引く
  const ms=Math.max(240,Math.min(520,d*95)); const arc=rel==='blade'?0.25:Math.min(1.6,0.35+d*0.16); const head=glow(a,T.c2,(rel==='blade'?0.7:1.0)*S,ms+40,{op:1,hold:true}); const cur=V(0,0,0);
  let lastT=0; run(0,ms,(k,t)=>{ cur.copy(a).lerp(b,k); cur.y+=Math.sin(k*Math.PI)*arc; head.position.copy(cur); if(t-lastT>(LOW?26:16)){ lastT=t;
      if(ty==='炎'){ pt({x:cur.x,y:cur.y,z:cur.z,vx:rnd(-0.5,0.5),vy:rnd(0.2,1),vz:rnd(-0.5,0.5),life:rnd(260,480),s0:0.42*S,s1:0.05,c0:T.c2,c1:T.c3}); pt({x:cur.x,y:cur.y,z:cur.z,vx:rnd(-1,1),vy:rnd(-0.2,1.2),vz:rnd(-1,1),life:520,g:2,s0:0.08,s1:0.02,c0:0xffffff,c1:T.c}); }
      else if(ty==='闇'){ pt({x:cur.x,y:cur.y,z:cur.z,life:520,s0:0.5*S,s1:0.05,c0:T.c,c1:T.c3,sw:0.5}); }
      else if(rel==='blade'){ for(let i=0;i<2;i++){ const a2=t*0.03+i*3.14; pt({x:cur.x+Math.cos(a2)*0.22,y:cur.y+Math.sin(a2)*0.22,z:cur.z,life:300,s0:0.2,s1:0.02,c0:T.c2,c1:T.c}); } }
      else { pt({x:cur.x,y:cur.y,z:cur.z,vx:rnd(-0.4,0.4),vy:rnd(-0.4,0.4),vz:rnd(-0.4,0.4),life:rnd(260,420),s0:0.3*S,s1:0.04,c0:T.c2,c1:T.c}); pt({x:cur.x,y:cur.y,z:cur.z,vy:-0.6,life:420,g:3,s0:0.08,s1:0.03,c0:0xffffff,c1:T.c}); } } });
  return ms; }
// ---- 3段目: 当たる
function impact(ty,P,S,big){ const T=TY[ty]; const c=V(P.x,P.y+0.5,P.z), g0=V(P.x,P.y,P.z); const Z=S*(big?1.25:1);
  glow(c,0xffffff,0.7*Z,130,{op:0.95}); glow(c,T.c2,1.5*Z,240,{op:0.45}); glow(c,T.c,3.4*Z,460,{op:0.32,grow:true});
  ring(g0,T.c2,0.2,1.9*Z,420); ring(g0,T.c,0.1,2.7*Z,640,{delay:70,op:0.7});
  flash(T.fl,big?0.34:0.22,220); shake(big?0.5:0.3); stopMs(big?80:50);
  if(ty==='雷'){ pillar(g0,T.c3,0.2*Z,3.4,420,{op:0.5,widen:0.1,rise:0.05});
    burst(c,60,{c0:0xffffff,c1:T.c,v0:2.5,v1:7,g:9,l0:300,l1:800,s0:0.07,s1:0.16,e0:0,e1:1.4}); decal(g0,texCrack(),T.c,2.4*Z,2600,{hold:0.25,op:1,grow:true}); decal(g0,texScorch(),0x000000,1.9*Z,3200,{dark:true,op:0.6,hold:0.5});
    for(let i=0;i<5;i++){ const a=i/5*6.28+rnd(0,1); bolt(V(c.x,c.y+0.2,c.z),V(c.x+Math.cos(a)*1.3*Z,E.hLocal(c.x+Math.cos(a)*1.3*Z,c.z+Math.sin(a)*1.3*Z)+0.05,c.z+Math.sin(a)*1.3*Z),T.c,0.012,220,{n:7,jit:0.1,delay:i*25}); } }
  else if(ty==='炎'){ pillar(g0,T.c,0.3*Z,2.2*Z,520,{op:0.4,widen:0.6}); emit(520,LOW?26:16,k=>{ for(let i=0;i<2;i++){ const a=rnd(0,6.28), r=rnd(0,0.5)*Z*(1-k*0.5); pt({x:g0.x+Math.cos(a)*r,y:g0.y+0.05,z:g0.z+Math.sin(a)*r,vx:Math.cos(a)*0.5,vy:rnd(2.4,4.6)*Z,vz:Math.sin(a)*0.5,life:rnd(320,620),drag:1.2,s0:rnd(0.42,0.7)*Z,s1:0.05,c0:i?0xfff0b0:T.c2,c1:T.c3,sw:1.1,a:1}); } pt({x:g0.x+rnd(-0.5,0.5),y:g0.y+0.6,z:g0.z+rnd(-0.5,0.5),vy:3.2,life:700,s0:0.9*Z,s1:1.5*Z,c0:0x603018,c1:0x100804,a:0.16,sw:0.8}); });
    burst(c,70,{c0:T.c2,c1:T.c3,v0:1.5,v1:5,e0:0.1,e1:1.5,g:-1.2,drag:1.6,l0:400,l1:950,s0:0.3,s1:0.6,se:0.04}); burst(c,26,{c0:0xffffff,c1:T.c,v0:3,v1:7,g:8,l0:400,l1:900,s0:0.06,s1:0.12});
    decal(g0,texScorch(),0x000000,2.8*Z,3600,{dark:true,op:0.85,hold:0.55}); glow(V(g0.x,g0.y+0.7,g0.z),0xff5a10,2.6*Z,700,{op:0.55,hold:true,pulse:0.05}); decal(g0,texCrack(),T.c,1.9*Z,2400,{hold:0.3,op:0.9}); }
  else if(ty==='水'){ burst(c,60,{c0:T.c2,c1:T.c,v0:2,v1:6,e0:0.7,e1:1.5,g:11,l0:500,l1:950,s0:0.12,s1:0.24,se:0.06}); pillar(g0,T.c2,0.45*Z,2.8*Z,520,{op:0.7,widen:0.9}); emit(320,LOW?22:12,k=>{ for(let j=0;j<3;j++){ const a=rnd(0,6.28), r=rnd(0,0.35)*Z; pt({x:g0.x+Math.cos(a)*r,y:g0.y+0.05,z:g0.z+Math.sin(a)*r,vx:Math.cos(a)*1.4,vy:rnd(4,7.5)*Z,vz:Math.sin(a)*1.4,g:13,life:rnd(500,900),s0:0.22*Z,s1:0.07,c0:0xffffff,c1:T.c}); } }); for(let i=0;i<3;i++) ring(g0,T.c2,0.2,(1.4+i*0.7)*Z,700,{delay:140+i*150,op:0.6}); }
  else if(ty==='森'){ spikes(g0,9,0x2f6a2c,0.8*Z,1300,{w:0.07,r:0.6}); pillar(g0,T.c,0.3*Z,2.2*Z,520,{op:0.35}); emit(500,22,k=>{ const a=k*16; pt({x:g0.x+Math.cos(a)*0.5*Z,y:g0.y+0.1+k*1.6,z:g0.z+Math.sin(a)*0.5*Z,vx:-Math.sin(a)*2.2,vy:1.2,vz:Math.cos(a)*2.2,life:600,s0:0.2,s1:0.06,c0:T.c2,c1:T.c3,drag:1.2,sw:0.6}); }); burst(c,46,{c0:T.c2,c1:T.c3,v0:1.5,v1:4.5,g:2.5,drag:1.2,l0:600,l1:1300,s0:0.12,s1:0.22,se:0.06,sw:0.9}); }
  else if(ty==='風'){ emit(700,16,k=>{ const a=k*22, r=(0.3+k*0.7)*Z; pt({x:g0.x+Math.cos(a)*r,y:g0.y+k*2.8*Z,z:g0.z+Math.sin(a)*r,vx:-Math.sin(a)*3,vy:1.5,vz:Math.cos(a)*3,life:420,s0:0.24,s1:0.04,c0:T.c2,c1:T.c,drag:1}); pt({x:g0.x-Math.cos(a)*r,y:g0.y+k*2.8*Z,z:g0.z-Math.sin(a)*r,vx:Math.sin(a)*3,vy:1.5,vz:-Math.cos(a)*3,life:420,s0:0.2,s1:0.04,c0:0xffffff,c1:T.c,drag:1}); }); pillar(g0,T.c,0.55*Z,3.2*Z,820,{op:0.5,widen:0.8}); emit(760,LOW?20:12,k=>{ for(let j=0;j<3;j++){ const a=k*26+j*2.09, r=(0.2+k*0.8)*Z, y=g0.y+((k*3+j*0.33)%1)*3*Z; pt({x:g0.x+Math.cos(a)*r,y,z:g0.z+Math.sin(a)*r,vx:-Math.sin(a)*4.5,vy:2,vz:Math.cos(a)*4.5,life:360,s0:0.34*Z,s1:0.05,c0:0xffffff,c1:T.c3,drag:0.8,a:0.8}); } }); burst(c,24,{c0:0xe8f0e0,c1:0x607068,v0:2,v1:5,e0:0,e1:0.5,drag:1.5,l0:500,l1:900,s0:0.3,s1:0.6,se:0.7,a:0.35}); }
  else if(ty==='地'){ spikes(g0,8,0x8a6a44,1.0*Z,1500,{w:0.26,r:0.55,glow:0.05}); burst(c,44,{c0:T.c,c1:T.c3,v0:2,v1:6,e0:0.5,e1:1.5,g:12,l0:500,l1:1000,s0:0.14,s1:0.26,se:0.1}); decal(g0,texCrack(),0x2a1a08,2.8*Z,3600,{dark:true,op:0.85,hold:0.6,grow:true}); shake(0.25); }
  else if(ty==='氷'){ spikes(g0,7,0xa8dcf8,1.1*Z,1500,{oct:true,w:0.17,r:0.5,op:0.86,glow:0.45}); glow(V(g0.x,g0.y+0.6,g0.z),T.c,2.6*Z,900,{op:0.4,hold:true}); burst(c,50,{c0:0xffffff,c1:T.c,v0:1.5,v1:5,g:4,l0:500,l1:1100,s0:0.08,s1:0.18}); ring(g0,0xffffff,0.2,2.2*Z,900,{op:0.7}); decal(g0,texGlow(),T.c,2.6*Z,2600,{op:0.5,hold:0.5}); }
  else if(ty==='光'){ pillar(g0,T.c2,0.9*Z,9,700,{op:1,widen:0.2}); for(let i=0;i<3;i++) ring(V(g0.x,g0.y+0.5+i*0.7,g0.z),T.c,0.3,(1.6-i*0.3)*Z,620,{delay:i*90,op:0.8}); burst(c,60,{c0:0xffffff,c1:T.c3,v0:2,v1:6,drag:2,l0:500,l1:1100,s0:0.1,s1:0.2}); }
  else if(ty==='闇'){ dome(c,0x12041e,1.5*Z,420,{dark:true,op:0.85}); dome(c,T.c,1.9*Z,520,{op:0.4}); converge(c,30,1.8*Z,260,{c0:T.c2,c1:T.c}); after(260,()=>burst(c,50,{c0:T.c2,c1:T.c3,v0:2,v1:6,drag:1.5,l0:500,l1:1000,s0:0.14,s1:0.3})); decal(g0,texScorch(),0x200838,2.4*Z,3000,{dark:true,op:0.8,hold:0.5}); }
  else if(ty==='竜'){ pillar(g0,T.c,0.8*Z,5*Z,640,{op:1,widen:0.5}); pillar(g0,T.c2,0.4*Z,7*Z,460,{op:0.9,spin:-3}); burst(c,70,{c0:T.c2,c1:T.c3,v0:2,v1:7,g:2,drag:1,l0:500,l1:1100,s0:0.2,s1:0.44,se:0.04}); ring(g0,T.c2,0.3,3.4*Z,800,{delay:140}); decal(g0,texCrack(),T.c,2.6*Z,2600,{hold:0.3}); }
}
// ---- 4段目: 余韻
function linger(ty,P,S){ const T=TY[ty]; const g0=V(P.x,P.y,P.z);
  if(ty==='雷'){ emit(900,110,()=>{ const a=rnd(0,6.28), b2=a+rnd(1,2.5), r=rnd(0.3,1.0)*S; const h=E.hLocal; const p=V(g0.x+Math.cos(a)*r,0,g0.z+Math.sin(a)*r), q=V(g0.x+Math.cos(b2)*r,0,g0.z+Math.sin(b2)*r); p.y=h(p.x,p.z)+0.06; q.y=h(q.x,q.z)+rnd(0.06,0.5); bolt(p,q,T.c,0.007,130,{n:6,jit:0.14}); }); emit(1100,60,()=>pt({x:g0.x+rnd(-0.6,0.6),y:g0.y+0.1,z:g0.z+rnd(-0.6,0.6),vy:rnd(0.4,1.1),life:800,s0:0.34,s1:0.7,c0:0x3a4460,c1:0x10141c,a:0.5,sw:0.3})); }
  else if(ty==='炎'){ emit(1300,LOW?46:30,()=>{ const a=rnd(0,6.28), r=rnd(0,0.6)*S; pt({x:g0.x+Math.cos(a)*r,y:g0.y+0.05,z:g0.z+Math.sin(a)*r,vx:rnd(-0.2,0.2),vy:rnd(1.2,2.6),vz:rnd(-0.2,0.2),life:rnd(360,700),s0:0.4,s1:0.05,c0:T.c2,c1:T.c3,sw:0.3}); }); emit(1700,90,()=>pt({x:g0.x+rnd(-0.7,0.7),y:g0.y+0.3,z:g0.z+rnd(-0.7,0.7),vy:rnd(0.8,1.6),life:1200,s0:0.05,s1:0.02,c0:T.c2,c1:T.c3,sw:0.8})); glow(V(g0.x,g0.y+0.3,g0.z),T.c,2.2*S,1400,{op:0.45,hold:true,pulse:0.04}); }
  else if(ty==='水'){ emit(900,50,()=>pt({x:g0.x+rnd(-0.8,0.8),y:g0.y+0.2,z:g0.z+rnd(-0.8,0.8),vy:rnd(0.3,0.9),life:900,s0:0.3,s1:0.7,c0:0x9ad0f0,c1:0x304860,a:0.35,sw:0.3})); }
  else if(ty==='森'){ emit(1200,60,()=>pt({x:g0.x+rnd(-0.9,0.9),y:g0.y+rnd(0.8,1.8),z:g0.z+rnd(-0.9,0.9),vy:-0.5,life:1100,s0:0.11,s1:0.05,c0:T.c2,c1:T.c,sw:0.9})); }
  else if(ty==='風'){ emit(700,40,k=>{ const a=k*14; pt({x:g0.x+Math.cos(a)*1.1,y:g0.y+0.15,z:g0.z+Math.sin(a)*1.1,vx:-Math.sin(a)*2,vz:Math.cos(a)*2,life:500,s0:0.2,s1:0.4,c0:0xd0d8c8,c1:0x505850,a:0.4,drag:1}); }); }
  else if(ty==='地'){ emit(800,50,()=>pt({x:g0.x+rnd(-0.9,0.9),y:g0.y+0.1,z:g0.z+rnd(-0.9,0.9),vy:rnd(0.3,0.9),life:1000,s0:0.4,s1:0.9,c0:0x8a7050,c1:0x2a2218,a:0.4,sw:0.2})); }
  else if(ty==='氷'){ emit(1300,50,()=>pt({x:g0.x+rnd(-0.9,0.9),y:g0.y+rnd(0.1,1.6),z:g0.z+rnd(-0.9,0.9),vy:-0.25,life:900,s0:0.04,s1:0.13,c0:0xffffff,c1:T.c,sw:0.3})); }
  else if(ty==='光'){ emit(1300,45,()=>pt({x:g0.x+rnd(-0.9,0.9),y:g0.y+rnd(1.4,3),z:g0.z+rnd(-0.9,0.9),vy:-0.9,life:1100,s0:0.1,s1:0.03,c0:0xffffff,c1:T.c3,sw:0.3})); }
  else if(ty==='闇'){ emit(1200,55,()=>pt({x:g0.x+rnd(-0.7,0.7),y:g0.y+0.1,z:g0.z+rnd(-0.7,0.7),vy:rnd(0.6,1.4),life:1100,s0:0.3,s1:0.05,c0:T.c,c1:T.c3,a:0.7,sw:0.6})); }
  else if(ty==='竜'){ emit(1200,45,()=>pt({x:g0.x+rnd(-0.8,0.8),y:g0.y+0.1,z:g0.z+rnd(-0.8,0.8),vy:rnd(0.8,2),life:900,s0:0.16,s1:0.03,c0:T.c2,c1:T.c,sw:0.5})); }
}

// ---------------------------------------------------------------- 攻撃1回(battle.js の tfxAttack の代わり)
const cellP=(r,c)=>{ const x=c-(NC-1)/2, z=r-(NR-1)/2; return V(x,E.hLocal(x,z),z); };
FX.attack=function(q){ if(!root) return null; const ty=tyOf(q.ty); const S=0.85+0.3*Math.min(1.4,(q.a&&q.a.k)||(typeof q.a==='number'?q.a:1)); const big=S>1.12;
  const A=cellP(q.ar,q.ac); const cells=(q.cells||[]).slice(); if(!cells.length) return null;
  const att=q.att, mid=att?+att.mid:0; const melee=q.mode==='melee';
  const isHammer=(mid===1028) && ty==='雷';
  const chargeMs=isHammer?0:(melee?260:430); let last=0;
  const strike=(x,i,t0)=>{ const P=cellP(x.r,x.c); let tgt=P; if(x.miss){ const dx=P.x-A.x, dz=P.z-A.z, d=Math.hypot(dx,dz)||1; tgt=V(P.x-dz/d*0.75,P.y,P.z+dx/d*0.75); tgt.y=E.hLocal(tgt.x,tgt.z); x.mside={px:-dz/d,pz:dx/d,side:1,x:tgt.x,y:tgt.y,z:tgt.z}; }
    after(t0,()=>{ const tr=release(ty,A,tgt,S,melee&&i===0); after(tr,()=>{ impact(ty,tgt,S,big&&i===0); linger(ty,tgt,S); try{ q.onHit(x); }catch(e){ console.error(e); } }); });
    return t0+(ty==='雷'||ty==='光'?170:420); };
  if(isHammer){   // トールガ: 手のハンマー(モデルの Attack の振り下ろし)に合わせて、空から稲妻を落とす。振り下ろしは 480ms(本体の担当の SKY_BOLT と同じ)
    const h=(att&&B('sprites')[att.uid]&&B('sprites')[att.uid].m3d&&B('sprites')[att.uid].m3d.h)||1.3; const HT=480; const head=V(A.x,A.y+h*1.05,A.z);
    glow(head,0xffe890,0.9*h,HT,{grow:true,op:0.7,hold:true}); converge(head,22,1.3*h,HT*0.9,{c0:0xffffff,c1:0xffd24a,s0:0.07,s1:0.16});
    for(let i=0;i<3;i++) after(i*130,()=>{ const a2=rnd(0,6.28); bolt(V(head.x+Math.cos(a2)*0.6,head.y+rnd(0.3,0.9),head.z+Math.sin(a2)*0.6),head.clone(),0xffe24a,0.008,140,{n:6,jit:0.12}); });
    cells.forEach((x,i)=>{ const P=cellP(x.r,x.c); let tgt=P; if(x.miss){ tgt=V(P.x+0.7,0,P.z); tgt.y=E.hLocal(tgt.x,tgt.z); }
      after(HT+i*90,()=>{ const top=V(tgt.x+rnd(-1.1,1.1),tgt.y+11,tgt.z+rnd(-0.5,0.2)); bolt(top,V(tgt.x,tgt.y+0.05,tgt.z),0xffe9a0,0.034*S,380,{n:20,jit:0.03,branch:3}); bolt(top,V(tgt.x+rnd(-0.3,0.3),tgt.y,tgt.z+rnd(-0.3,0.3)),0x8fc4ff,0.016*S,260,{n:16,jit:0.045,delay:85,branch:1});
        glow(V(top.x*0.5+tgt.x*0.5,tgt.y+7.5,tgt.z-0.6),0xcfe4ff,2.4,300,{op:0.22});
        after(60,()=>{ impact('雷',tgt,S*1.1,true); linger('雷',tgt,S); try{ q.onHit(x); }catch(e){ console.error(e); } }); }); });
    last=HT+60+cells.length*90; }
  else { charge(ty,A,chargeMs,S); cells.forEach((x,i)=>{ const t=strike(x,i,chargeMs+i*(q.mode==='map'?110:80)); if(t>last) last=t; }); }
  try{ E.shotSide({r:q.ar,c:q.ac}, cells.slice(0,4), (last+1500)/FX.rate); }catch(e){}
  dim((E.P&&E.P.time==='night')?0.12:0.3, last+450);
  return last; };

// ---------------------------------------------------------------- 進化・融合(battle.js の演出に、光の柱と回りこむカメラを足す)
FX.evolve=function(r,c,o){ if(!root) return; const P=cellP(r,c); const gold=o&&o.clutch?0xffa050:0xfff0a0;
  try{ E.shotOrbit(r,c,2700,1); }catch(e){}
  pillar(P,gold,0.4,9,1900,{op:0.55,rise:0.3,widen:0.2}); for(let i=0;i<3;i++) ring(P,gold,0.2,1.8+i*0.5,800,{delay:i*260,op:0.8});
  emit(1200,14,k=>{ const a=k*20, rr=1.2-0.9*k; pt({x:P.x+Math.cos(a)*rr,y:P.y+0.1+k*2.2,z:P.z+Math.sin(a)*rr,vx:-Math.sin(a)*1.5,vy:1.4,vz:Math.cos(a)*1.5,life:520,s0:0.18,s1:0.03,c0:0xffffff,c1:gold,drag:1}); });
  after(1050,()=>{ const c0=V(P.x,P.y+0.8,P.z); glow(c0,0xffffff,1.5,260,{op:1}); glow(c0,gold,3.4,520,{op:0.4}); flash('#fff6c8',0.3,140); ring(P,0xffffff,0.3,3.6,700); pillar(P,gold,0.5,11,700,{op:0.7,widen:0.1}); burst(c0,90,{c0:0xffffff,c1:gold,v0:2,v1:7,drag:1.4,g:1,l0:600,l1:1400,s0:0.1,s1:0.24}); shake(0.3);
    emit(1400,40,()=>pt({x:P.x+rnd(-1.2,1.2),y:P.y+rnd(2,3.4),z:P.z+rnd(-1.2,1.2),vy:-1,life:1200,s0:0.1,s1:0.03,c0:0xffffff,c1:gold,sw:0.4})); }); };
FX.fusion=function(r,c,ca,cb){ if(!root) return; const P=cellP(r,c), c0=V(P.x,P.y+0.8,P.z); const A=ca||0x60b0ff, Bc=cb||0xff80c0;
  try{ E.shotOrbit(r,c,2800,1.15); }catch(e){}
  emit(700,12,k=>{ for(const [col,ph] of [[A,0],[Bc,Math.PI]]){ const a=k*14+ph, rr=2.0*(1-k)+0.15; pt({x:P.x+Math.cos(a)*rr,y:P.y+0.3+k*0.9,z:P.z+Math.sin(a)*rr,vx:-Math.sin(a)*1.2,vz:Math.cos(a)*1.2,life:480,s0:0.3,s1:0.04,c0:0xffffff,c1:col,drag:1}); } });
  ring(P,A,2.4,0.2,700,{op:0.8}); ring(P,Bc,1.8,0.2,700,{op:0.8,delay:80}); dome(c0,0xffffff,1.2,700,{implode:true,op:0.7});
  after(720,()=>{ glow(c0,0xffffff,1.6,260,{op:1}); glow(c0,A,3.4,520,{op:0.4}); flash('#ffffff',0.3,140); pillar(P,A,0.4,9,900,{op:0.6}); pillar(V(P.x+0.15,P.y,P.z),Bc,0.3,11,900,{op:0.6}); ring(P,0xffffff,0.3,4,800); ring(P,A,0.3,3,900,{delay:120}); ring(P,Bc,0.3,2.4,900,{delay:240});
    burst(c0,60,{c0:0xffffff,c1:A,v0:2,v1:7,drag:1.3,l0:600,l1:1300,s0:0.12,s1:0.26}); burst(c0,60,{c0:0xffffff,c1:Bc,v0:2,v1:7,drag:1.3,l0:600,l1:1300,s0:0.12,s1:0.26}); shake(0.4); stopMs(70);
    emit(1500,36,()=>pt({x:P.x+rnd(-1.4,1.4),y:P.y+rnd(2,3.6),z:P.z+rnd(-1.4,1.4),vy:-1,life:1300,s0:0.1,s1:0.03,c0:0xffffff,c1:Math.random()<0.5?A:Bc,sw:0.4})); }); };

// ---------------------------------------------------------------- 毎フレーム・つなぎこみ
let _last=0;
FX.tick=function(){ if(!root) return; const rt=performance.now(); _clk+=Math.min(100,_real?rt-_real:16)*FX.rate; _real=rt; const t=now(); const dt=Math.min(60,_last?t-_last:16); _last=t;
  for(let i=tw.length-1;i>=0;i--){ const w=tw[i]; if(t<w.t0) continue; const k=w.dur>0?Math.min(1,(t-w.t0)/w.dur):1; try{ if(w.fn) w.fn(k,t-w.t0); }catch(e){ console.error('labfx',e); w.dur=0; }
    if(k>=1||w.dur<=0){ tw.splice(i,1); try{ if(w.end) w.end(); }catch(e){ console.error('labfx end',e); } } }
  ptTick(dt); try{ const r=B('renderer'); PT.mesh.material.uniforms.uScale.value=r.domElement.height/(2*Math.tan(36*Math.PI/360))*E.S; }catch(e){} };
FX.patch=function(b,x,env){ B=b; X=x; E=env; LOW=!!env.LOW; K=LOW?0.55:1; NR=env.NR; NC=env.NC;
  B(`{ const t0=tfxAttack; tfxAttack=function(mode,ty,a,ar,ac,cells,mapAim,mapCells,onHit,lungeMs){ try{ const r=window.LabFX.attack({mode,ty,a,ar,ac,cells,mapAim,mapCells,onHit,lungeMs,att:unitAt(ar,ac)}); if(r!=null) return r; }catch(e){ console.error('labfx',e); } return t0(mode,ty,a,ar,ac,cells,mapAim,mapCells,onHit,lungeMs); };
     const e0=evolveFx; evolveFx=function(r,c,o){ e0(r,c,o); try{ window.LabFX.evolve(r,c,o||{}); }catch(e){ console.error('labfx',e); } };
     const f0=fusionFx; fusionFx=function(r,c,ca,cb){ f0(r,c,ca,cb); try{ window.LabFX.fusion(r,c,ca,cb); }catch(e){ console.error('labfx',e); } }; }`); };
// 盤の入れ物ができたら呼ぶ
FX.mount=function(scene){ root=new THREE.Group(); scene.add(root); geos(); ptInit();
  // はじめての技でカクッとしないよう、形を1回ずつ地面の下で出しておく
  const p=V(0,-30,0); glow(p,0xffffff,0.1,60); ring(p,0xffffff,0.1,0.2,60); pillar(p,0xffffff,0.1,0.1,60); bolt(p,V(0,-29,0),0xffffff,0.01,60,{n:4}); dome(p,0xffffff,0.1,60); spikes(p,1,0xffffff,0.1,60); beam(p,V(0,-29,0),0xffffff,0.01,60); pt({x:0,y:-30,z:0,life:60,c0:0xffffff}); };
FX.demo=function(ty,ar,ac,tr,tc,mid){ return FX.attack({mode:'proj',ty,a:1,ar,ac,cells:[{r:tr,c:tc,k:tr+','+tc}],onHit(){},att:mid?{mid,uid:-1}:null}); };
})();

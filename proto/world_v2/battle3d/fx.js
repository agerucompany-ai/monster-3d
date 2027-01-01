/* 3Dの勝負(中国編から・2026-12-17) — 技の演出(ためる → 放つ → 当たる → 余韻 の4段)。
 * battle.js の見せ方の口(VIEW.attack・evolve・fusion)から呼ばれて、ここの演出に差しかえる(ルール・ダメージ・当たる時刻の知らせ onHit はそのまま)。
 * 重くしない工夫: 粒は全部で1回の描画(THREE.Points 1つ・上限 N)。光は本物のライトを足さず、加算の板と粒で見せる。影は足さない。iPhone は粒の数を 0.55 倍。
 * 座標は盤の中(1マス=1)。
 */
(function(){
'use strict';
const FX=window.MonBattleFX={ live:0, peak:0, n:0, rate:1 };   // rate=確認用のスロー(0.25 で4倍ゆっくり)
let B=null, X=null, E=null, root=null, LOW=false, K=1, NR=13, NC=9;
const tw=[];            // 動かしている物 {t0,dur,fn(k,ms),end}
let _clk=0, _real=0; const now=()=>_clk;   // 演出の時計(スローにできる)
const rnd=(a,b)=>a+Math.random()*(b-a);
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const ease={ out:k=>1-(1-k)*(1-k), in:k=>k*k, io:k=>k<0.5?2*k*k:1-Math.pow(-2*k+2,2)/2 };
let CTX=null;   // 2026-12-23 演出の大きさ(P=中心・z=倍率)。ふつうの視点では大きめ・大技のアップでは小さめ。予約した続きにも 同じ大きさを引きつぐ
function after(ms,fn){ tw.push({t0:now()+ms,dur:0,fn:null,end:fn,cx:CTX}); }
function run(delay,dur,fn,end){ tw.push({t0:now()+delay,dur,fn,end,cx:CTX}); }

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
  PT.px[i*3]=o.x; PT.px[i*3+1]=o.y; PT.px[i*3+2]=o.z; PT.v[i*3]=o.vx||0; PT.v[i*3+1]=o.vy||0; PT.v[i*3+2]=o.vz||0; PT.age[i]=0; PT.life[i]=o.life||600; PT.g[i]=o.g||0; PT.dr[i]=o.drag||0; PT.s0[i]=o.s0||0.2; PT.s1[i]=o.s1!=null?o.s1:0.02; PT.a0[i]=o.a!=null?o.a:1; PT.sw[i]=o.sw||0; if(CTX){ const P=CTX.P, z=CTX.z, j=i*3; PT.px[j]=P.x+(PT.px[j]-P.x)*z; PT.px[j+1]=P.y+(PT.px[j+1]-P.y)*z; PT.px[j+2]=P.z+(PT.px[j+2]-P.z)*z; PT.v[j]*=z; PT.v[j+1]*=z; PT.v[j+2]*=z; PT.g[i]*=z; PT.s0[i]*=z; PT.s1[i]*=z; PT.sw[i]*=z; }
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
function addM(m){ if(CTX){ const g=new THREE.Group(), P=CTX.P, z=CTX.z; g.position.set(P.x*(1-z),P.y*(1-z),P.z*(1-z)); g.scale.setScalar(z); g.add(m); root.add(g); m._cg=g; } else root.add(m); FX.n++; return m; }
function kill(m){ if(!m) return; if(m._cg){ root.remove(m._cg); m._cg.remove(m); m._cg=null; } else root.remove(m); FX.n--; m.traverse(o=>{ if(o.isInstancedMesh) o.dispose(); if(o.geometry&&!o.geometry._keep) o.geometry.dispose(); if(o.material) o.material.dispose(); }); }
function matAdd(tex,col,op){ return new THREE.MeshBasicMaterial({map:tex,color:col,transparent:true,opacity:op!=null?op:1,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false}); }
let G_PLANE=null, G_CYL=null, G_CONE=null, G_OCT=null, G_SPH=null;
function geos(){ G_PLANE=new THREE.PlaneGeometry(1,1); G_PLANE.rotateX(-Math.PI/2); G_CYL=new THREE.CylinderGeometry(1,1,1,14,1,true); G_CYL.translate(0,0.5,0); G_CONE=new THREE.ConeGeometry(1,1,5); G_CONE.translate(0,0.5,0); G_OCT=new THREE.OctahedronGeometry(1); G_OCT.translate(0,1,0); G_SPH=new THREE.SphereGeometry(1,14,10); for(const g of [G_PLANE,G_CYL,G_CONE,G_OCT,G_SPH]) g._keep=true; }
function glow(p,col,size,ms,o){ o=o||{}; const s=new THREE.Sprite(new THREE.SpriteMaterial({map:texGlow(),color:col,transparent:true,opacity:0,depthWrite:false,depthTest:size<1.2,/* 2026-12-23 大きな光は 地面のかたむきで下半分が切れるので 奥行きを見ない */blending:THREE.AdditiveBlending,fog:false})); s.position.copy(p); s.renderOrder=18; addM(s);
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
function bolt(a,b,col,wid,ms,o){ o=o||{}; const n=o.n||12, cam=B.camera; const mkGeo=()=>{ const geo=new THREE.BufferGeometry(); const pos=new Float32Array(n*2*3), uv=new Float32Array(n*2*2), idx=[]; for(let i=0;i<n-1;i++){ const q=i*2; idx.push(q,q+1,q+2, q+1,q+3,q+2); } for(let i=0;i<n;i++){ uv[i*4]=0; uv[i*4+1]=0.5; uv[i*4+2]=1; uv[i*4+3]=0.5; } geo.setAttribute('position',new THREE.BufferAttribute(pos,3)); geo.setAttribute('uv',new THREE.BufferAttribute(uv,2)); geo.setIndex(idx); return geo; };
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
function dome(p,col,r,ms,o){ o=o||{}; const m=new THREE.Sprite(new THREE.SpriteMaterial({map:o.dark?texDark():texGlow(),color:col,transparent:true,opacity:0,depthWrite:false,depthTest:r<0.7,blending:o.dark?THREE.NormalBlending:THREE.AdditiveBlending,fog:false})); m.position.copy(p); m.renderOrder=o.ro||15; addM(m);
  run(o.delay||0,ms,k=>{ const e=o.implode?1-ease.in(k):ease.out(k); m.scale.setScalar(Math.max(0.01,r*2.4*e)); m.material.opacity=(o.op||0.5)*(o.implode?Math.min(1,k*1.6):1-k); },()=>kill(m)); }
// 光線: やわらかい帯を重ねる(白い芯＋色のにじみ)
function beam(a,b,col,rad,ms,o){ o=o||{}; const cam=B.camera; const mk=(c,w,op)=>{ const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(12),3)); geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0.5,1,0.5,0,0.5,1,0.5]),2)); geo.setIndex([0,1,2,1,3,2]); const m=new THREE.Mesh(geo,matAdd(texLine(),c,0)); m.frustumCulled=false; m.renderOrder=17; m.userData={w,op}; addM(m); return m; };
  const L=[mk(col,rad*5,0.4),mk(col,rad*2.2,0.7),mk(0xffffff,rad*0.8,1)]; const d=b.clone().sub(a), side=V(0,0,0), e=V(0,0,0);
  run(o.delay||0,ms,(k,t)=>{ const g=Math.min(1,k/0.14), f=k<0.7?1:1-(k-0.7)/0.3; e.copy(a).addScaledVector(d,g); side.copy(d).cross(V(0,0,0).copy(cam.position).sub(a)).normalize(); for(const m of L){ const w=m.userData.w*f*(1+0.12*Math.sin(t*0.06)), pp=m.geometry.attributes.position.array; pp[0]=a.x-side.x*w; pp[1]=a.y-side.y*w; pp[2]=a.z-side.z*w; pp[3]=a.x+side.x*w; pp[4]=a.y+side.y*w; pp[5]=a.z+side.z*w; const w2=o.tip?w*0.03:w; pp[6]=e.x-side.x*w2; pp[7]=e.y-side.y*w2; pp[8]=e.z-side.z*w2; pp[9]=e.x+side.x*w2; pp[10]=e.y+side.y*w2; pp[11]=e.z+side.z*w2; m.geometry.attributes.position.needsUpdate=true; m.material.opacity=m.userData.op*f; } },()=>{ for(const m of L) kill(m); }); }
// 両はしが細い光(斬り跡・十字)
function beam2(a,b,col,rad,ms,o){ const m=a.clone().add(b).multiplyScalar(0.5); o=Object.assign({},o||{},{tip:true}); beam(m,a,col,rad,ms,o); beam(m,b,col,rad,ms,o); }
// 画面の光(短く・弱め)とゆれ・一瞬の止め
// 光や暗さの幕は、盤の絵(mb-cv)の上だけにかける(まわりのボタンや札にはかけない)
function cover(el){ const cv=document.getElementById('mb-cv'); if(!cv) return; const r=cv.getBoundingClientRect(); el.style.inset='auto'; el.style.left=r.left+'px'; el.style.top=r.top+'px'; el.style.width=r.width+'px'; el.style.height=r.height+'px'; }
function flash(col,a,ms){ a=Math.min(0.12,a*0.4); ms=Math.min(140,ms); const el=document.getElementById('labFlash'); if(!el) return; if(E&&E.S===1) cover(el); el.style.transition='none'; el.style.background=col; el.style.opacity=String(a); void el.offsetWidth; el.style.transition='opacity '+ms+'ms ease-out'; el.style.opacity='0'; }
// 技の間だけ場を少し暗くして、光を引き立てる(明るい昼の場でも光が見えるように)
//   2026-12-23 オーナー「攻撃のエフェクトも頼むね」: 幕を画面の上に重ねると 技の光まで暗くなって弱く見えるので、3Dの場の中(地面と体の手前・光の奥)に敷く
let _dimM=null, _dimT=null;
function dim(a,ms){ if(!root) return dimDom(a,ms); try{
  if(!_dimM||_dimM.parent!==root){ const g=new THREE.PlaneGeometry(2,2); _dimM=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{o:{value:0}},transparent:true,depthTest:false,depthWrite:false,vertexShader:'void main(){ gl_Position=vec4(position.xy,0.0,1.0); }',fragmentShader:'uniform float o; void main(){ gl_FragColor=vec4(0.012,0.008,0.03,o); }'})); _dimM.frustumCulled=false; _dimM.renderOrder=3; _dimM.visible=false; root.add(_dimM); }
  const u=_dimM.material.uniforms.o, m=_dimM, t0=now(), end=t0+ms; if(_dimT&&_dimT.on&&_dimT.end>t0){ _dimT.a=Math.max(_dimT.a,a); _dimT.end=Math.max(_dimT.end,end); return; }
  const D=_dimT={on:true,a,end,v:u.value}; m.visible=true; let last=t0;
  const step=()=>{ if(!D.on) return; const t=now(), dt=t-last; last=t; const tg=t<D.end?D.a:0; const sp=dt/(t<D.end?170:380); D.v+=Math.max(-sp*0.7,Math.min(sp*0.7,tg-D.v)); u.value=D.v; if(t>=D.end&&D.v<0.004){ D.on=false; m.visible=false; u.value=0; return; } after(0,step); }; after(0,step);
 }catch(e){ console.error('labfx dim',e); } }
function dimDom(a,ms){ let el=document.getElementById('labDim'); if(!el){ el=document.createElement('div'); el.id='labDim'; el.style.cssText='position:fixed;inset:0;z-index:9001;pointer-events:none;opacity:0;background:#05060c'; document.body.appendChild(el); } if(E&&E.S===1) cover(el); else el.style.zIndex='8989'; el.style.transition='opacity 180ms ease-out'; el.style.opacity=String(a); clearTimeout(dim.t); dim.t=setTimeout(()=>{ el.style.transition='opacity 420ms ease-in'; el.style.opacity='0'; },ms/FX.rate); }
function shake(a){ try{ B.addShake(a); }catch(e){} }
function stopMs(ms){ try{ B.hitStop(ms); }catch(e){} }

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
const tyOf2=s=>{ const a=String(s||'').split('+'); return (a[1]&&TY[a[1]]&&a[1]!==a[0])?a[1]:null; };   // 2つのタイプの技の 2つめ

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

// ---------------------------------------------------------------- 系統・融合・ボスの必殺技の型(2026-12-21 オーナー「攻撃のエフェクトって全部ある？」)
//   今までは技のタイプ(1つめ)の演出だけで、どの子の必殺技も同じ見た目だった。技ごとに「型」を1つ決めて、タイプの演出の上に足す(色は技の2つのタイプ)。
//   型: claw 爪・刃 / bite 牙・あご / stomp ふみつけ・のしかかり / breath 息・ほえ声 / meteor 流れ星 / dive 急降下 / drain 吸いとる / tornado うず・あらし / beam 光線・砲 / wave 波 / bolts 落雷 / horn 角・槍・突進 / roll ころがる / wing つばさ / eclipse 日蝕
//   rel(A,a,b,T,T2,S,P)=放つ所(戻り値=当たるまでのms) / hit(A,P,T,T2,S)=当たった所 / pre=ためる所
const SIG_M={
  sig_enou:'claw', starter_enou:'wing', sig_sasori:'meteor', sig_sala:'roll', sig_otter:'wave', sig_croc:'bite', sig_whale:'wave', sig_kuma:'claw', starter_kuma:'stomp', sig_aloe:'drain', sig_mantis:'claw',
  sig_tora:'bolts', starter_tora:'horn', sig_piri:'bolts', sig_taka:'dive', sig_kabuto:'horn', sig_armad:'roll', sig_kuwa:'bite', sig_zou:'stomp', sig_yuki:'bite', sig_pen:'tornado', sig_seal:'bite',
  sig_prism:'beam', sig_grif:'claw', sig_ghost:'claw', sig_owl:'beam', sig_bat:'drain', sig_dino:'horn', sig_seiryu:'wave', sig_lind:'breath', sig_byakko:'claw', sig_genbu:'bite', sig_firerex:'meteor', fire_ladder4_firerex:'breath',
  fsig_2061:'horn', godherak_cross:'beam', ragna_dark:'claw', ragna_fire:'breath', fsig_2071:'bolts',
  fsig_2004:'wing', fsig_2005:'drain', fsig_2006:'bite', fsig_2007:'tornado', fsig_2008:'dive', fsig_2009:'beam', fsig_2010:'meteor', fsig_2011:'beam', fsig_2012:'stomp', fsig_2013:'horn', fsig_2014:'wing', fsig_2015:'bolts', fsig_2016:'breath', fsig_2017:'wing', fsig_2018:'wave',
  fsig_2020:'breath', fsig_2024:'bolts', fsig_2025:'stomp', fsig_2027:'bite', fsig_2028:'breath', fsig_2030:'breath', fsig_2031:'wave', fsig_2032:'wave', fsig_2033:'horn', fsig_2035:'tornado', fsig_2036:'horn', fsig_2037:'dive', fsig_2038:'stomp', fsig_2039:'bite',
  fsig_2041:'claw', fsig_2042:'dive', fsig_2043:'horn', fsig_2044:'breath', fsig_2045:'wing', fsig_2046:'breath', fsig_2047:'bolts', fsig_2048:'bite', fsig_2049:'horn', fsig_2051:'wing', fsig_2053:'roll', fsig_2054:'beam', fsig_2055:'stomp', fsig_2056:'horn', fsig_2058:'breath', fsig_2059:'eclipse',
  fsig_2062:'bite', fsig_2063:'claw', fsig_2064:'bite', fsig_2065:'horn', fsig_2066:'horn', fsig_2067:'stomp', fsig_2068:'beam', fsig_2069:'horn', fsig_2070:'claw', fsig_2072:'breath', fsig_2073:'bite', fsig_2074:'bite', fsig_2075:'beam', fsig_2076:'bite', fsig_2077:'claw', fsig_2078:'tornado',
  fsig_2079:'bite', fsig_2080:'wing', fsig_2081:'bolts', fsig_2082:'bite', fsig_2083:'tornado', fsig_2084:'stomp',
  sig_uma:'meteor', sig_uma_totsu:'horn', fsig_2085:'meteor', sig_sekien:'horn', fsig_2087:'bolts', sig_boltin:'horn', fsig_2086:'meteor', sig_kuroshade:'horn' };   /* 2026-12-26 ウマのテリオン: 飛車=走りながら矢の雨・突撃=まとって突っこむ(演出は moves_sig.js) */
const COMBO_M={};   // 2026-12-21 シリーズの合体攻撃(ディノツインストンプ)はなくした。組の合体攻撃 30本は下の FX.combo
FX.isBig=function(mv){ return !!mv&&(!!SIG_M[mv.id]||(+mv.power||0)>=170); };   // 寄って見せる技: 必殺技と 威力170以上
FX.SIG_M=SIG_M; FX.COMBO_M=COMBO_M;
const texFoot=()=>ctex('foot',128,128,(x,w)=>{ x.fillStyle='rgba(0,0,0,0.82)'; const el=(cx,cy,rx,ry,a)=>{ x.beginPath(); x.ellipse(cx,cy,rx,ry,a,0,6.283); x.fill(); }; el(64,84,24,26,0); el(64,36,11,27,0); el(33,48,10,24,-0.5); el(95,48,10,24,0.5); x.beginPath(); x.moveTo(64,2); x.lineTo(58,14); x.lineTo(70,14); x.fill(); x.beginPath(); x.moveTo(20,22); x.lineTo(22,34); x.lineTo(31,28); x.fill(); x.beginPath(); x.moveTo(108,22); x.lineTo(106,34); x.lineTo(97,28); x.fill(); });
// 爪あと(ななめの光の筋 n 本)
function slash(P,col,S,n,flip){ for(let i=0;i<n;i++) after(i*70,()=>{ const off=(i-(n-1)/2)*0.3*S, f=flip?-1:1; const p0=V(P.x-0.7*S*f+off,P.y+1.4*S,P.z-0.2), p1=V(P.x+0.6*S*f+off,P.y+0.12,P.z+0.3); beam(p0,p1,col,0.045*S,280); burst(p1,5,{c0:0xffffff,c1:col,v0:1,v1:3,l0:200,l1:420,s0:0.08,s1:0.16}); }); }
// 牙(下から生える牙と上からおりる牙が かみ合う)
function jaw(P,col,col2,S,ms){ const g=new THREE.Group(); g.position.copy(P); const up=[], dn=[], n=5;
  for(let j=0;j<2;j++) for(let i=0;i<n;i++){ const mt=new THREE.MeshBasicMaterial({color:j?col2:col,transparent:true,opacity:0,fog:false}); const m=new THREE.Mesh(G_CONE,mt); const u=i-(n-1)/2; m.scale.set(0.12*S,(i%2?0.5:0.72)*S,0.12*S); m.position.set(u*0.27*S,0,-Math.abs(u)*0.07*S+(j?0.08:-0.08)); if(j) m.rotation.x=Math.PI; m.renderOrder=17; g.add(m); (j?up:dn).push(m); }
  addM(g); run(0,ms,k=>{ const c=k<0.3?ease.in(k/0.3):1, op=k<0.1?k/0.1:(k>0.65?(1-k)/0.35:1); for(const m of dn){ m.position.y=(-0.55+0.55*c)*S; m.material.opacity=op; } for(const m of up){ m.position.y=(2.4-0.85*c)*S; m.material.opacity=op; } },()=>kill(g)); }
// a→b へ粒を流す(息・吸いとる)
function stream(a,b,ms,every,n,o){ const d=b.clone().sub(a), L=d.length()||1; d.multiplyScalar(1/L); emit(ms,every,()=>{ for(let i=0;i<n;i++){ const sp=rnd(o.v0||7,o.v1||11), j=o.jit!=null?o.jit:0.9; pt({x:a.x+rnd(-0.08,0.08),y:a.y+rnd(-0.08,0.08),z:a.z+rnd(-0.08,0.08),vx:d.x*sp+rnd(-j,j),vy:d.y*sp+rnd(-j,j),vz:d.z*sp+rnd(-j,j),life:L/sp*1000*(o.over||1.1),s0:o.s0||0.2,s1:o.s1!=null?o.s1:0.55,c0:i%3===2?o.c2:o.c0,c1:o.c1,a:o.a,drag:o.drag||0}); } }); }
// ---- 2026-12-23 大技の部品: 燃える岩・炎の壁・大きな斬り跡
let G_ROCK=null;
function rockGeo(){ if(G_ROCK) return G_ROCK; const g=new THREE.IcosahedronGeometry(1,1), a=g.attributes.position; for(let i=0;i<a.count;i++){ const x=a.getX(i), y=a.getY(i), z=a.getZ(i); const k=0.84+0.28*Math.abs(Math.sin(x*12.9+y*78.2+z*37.7)); a.setXYZ(i,x*k,y*k,z*k); } g.computeVertexNormals(); g._keep=true; return (G_ROCK=g); }
// 岩が s0 から b へ落ちる(尾を引く)。hot=炎の岩 / 色は T
function rockFall(s0,b,size,ms,T,o){ o=o||{}; const mt=new THREE.MeshPhongMaterial({color:o.col||0x6a3420,emissive:o.em!=null?o.em:0xd02000,emissiveIntensity:o.emi!=null?o.emi:0.3,shininess:4,flatShading:true,fog:false,transparent:true}); const m=new THREE.Mesh(rockGeo(),mt); m.scale.setScalar(size); m.renderOrder=15; m.position.copy(s0); addM(m);
  const d=s0.clone().sub(b).normalize(), cur=s0.clone(); const ax=rnd(3,7), az=rnd(3,7);
  if(!o.cold){ glow(s0,T.c,size*4.6,ms+40,{op:0.6,hold:true,follow:()=>cur}); glow(s0,0xfff0b0,size*2.6,ms+40,{op:0.7,hold:true,follow:()=>V(cur.x-d.x*size*0.5,cur.y-d.y*size*0.5,cur.z-d.z*size*0.5)}); }
  let last=-99; run(0,ms,(k,t)=>{ cur.copy(s0).lerp(b,o.lin?k:Math.pow(k,1.5)); m.position.copy(cur); m.rotation.set(t*0.001*ax,0,t*0.001*az); if(t-last<(LOW?34:18)) return; last=t; const n=size>0.7?6:2;
    for(let i=0;i<n;i++) pt({x:cur.x+d.x*size*0.5+rnd(-0.95,0.95)*size,y:cur.y+d.y*size*0.7+rnd(-0.8,0.9)*size,z:cur.z+d.z*size*0.5+rnd(-0.6,0.95)*size,vx:d.x*rnd(1,4),vy:d.y*rnd(1,4),vz:d.z*rnd(1,4),life:rnd(260,size>0.7?760:460),s0:size*rnd(1.1,1.9),s1:size*0.15,c0:o.cold?0xffffff:T.c2,c1:o.cold?T.c:T.c3,a:0.9}); },()=>kill(m)); return ms; }
// 炎の壁: 輪になって外へ広がる
function fireWall(P,r1,ms,c0,c1,h){ const n=LOW?16:30; emit(ms,LOW?60:34,k=>{ const r=0.35+(r1-0.35)*ease.out(k); for(let i=0;i<n/2;i++){ const a=rnd(0,6.283), x=P.x+Math.cos(a)*r, z=P.z+Math.sin(a)*r; pt({x,y:E.hLocal(x,z)+0.08,z,vx:Math.cos(a)*1.6,vy:rnd(1.6,3.4)*(h||1),vz:Math.sin(a)*1.6,life:rnd(260,480),s0:rnd(0.45,0.8),s1:0.06,c0,c1,sw:0.6}); } }); ring(P,c0,0.3,r1*1.15,ms*1.15,{op:1}); ring(P,c1,0.2,r1*1.35,ms*1.4,{delay:70,op:0.85}); }
// 大きな十字の斬り跡(2体の色)
function xSlash(P,c1,c2,S){ const L=1.7*S, y=P.y+0.75*S; for(const [sd,col,dl] of [[1,c1,0],[-1,c2,110]]) after(dl,()=>{ const a=V(P.x-L*sd,y+L*0.75,P.z-0.1), b=V(P.x+L*sd,y-L*0.55,P.z+0.35); beam2(a,b,col,0.17*S,430); beam2(a,b,0xffffff,0.05*S,360,{delay:30}); burst(V(P.x,y,P.z),16,{c0:0xffffff,c1:col,v0:2,v1:7,l0:260,l1:560,s0:0.08,s1:0.2,drag:1.2}); shake(0.25); }); }
// 岩の破片が飛びちる
function debris(P,n,col,S){ for(let i=0;i<(LOW?Math.ceil(n/2):n);i++){ const mt=new THREE.MeshPhongMaterial({color:col,emissive:col,emissiveIntensity:0.12,flatShading:true,fog:false,transparent:true}); const m=new THREE.Mesh(rockGeo(),mt); const z=rnd(0.07,0.17)*S, a=rnd(0,6.283), sp=rnd(1.5,3.6), vy=rnd(3.5,6.5); m.scale.setScalar(z); m.renderOrder=8; addM(m); const g=11, x0=P.x, z0=P.z, y0=P.y+0.15; run(0,rnd(700,1000),(k,t)=>{ const q=t/1000; m.position.set(x0+Math.cos(a)*sp*q,Math.max(y0-0.1,y0+vy*q-g*q*q/2),z0+Math.sin(a)*sp*q); m.rotation.set(q*9,q*7,0); mt.opacity=k>0.75?(1-k)/0.25:1; },()=>kill(m)); } }
const MOT={
  claw:{ hit(A,P,T,T2,S){ slash(P,T.c2,S,3); after(110,()=>slash(P,T2.c,S*0.85,2,true)); } },
  bite:{ hit(A,P,T,T2,S){ jaw(P,T.c2,T2.c2,S*1.1,640); after(190,()=>{ const c=V(P.x,P.y+0.8*S,P.z); glow(c,0xffffff,1.7*S,200,{op:0.9}); burst(c,30,{c0:T.c2,c1:T2.c,v0:2,v1:5.5,g:5,l0:300,l1:700,s0:0.1,s1:0.2}); ring(P,T2.c,0.2,1.9*S,420,{op:0.8}); shake(0.3); }); } },
  stomp:{ hit(A,P,T,T2,S){ pillar(V(P.x,P.y,P.z),T.c2,0.7*S,5,280,{op:0.7,rise:0.05}); for(let i=0;i<3;i++) ring(P,i%2?T2.c:T.c,0.3,(2.2+i*0.9)*S,720,{delay:i*110,op:0.85}); decal(P,texCrack(),0x1a1008,3.4*S,3200,{dark:true,op:0.8,hold:0.6,grow:true}); spikes(P,10,0x8a6a44,0.7*S,1200,{w:0.24,r:0.9,glow:0.05});
      burst(V(P.x,P.y+0.1,P.z),40,{c0:0xd8c8a8,c1:0x504030,v0:2,v1:5,e0:0,e1:0.5,drag:1.6,l0:500,l1:1000,s0:0.3,s1:0.6,se:0.8,a:0.4}); shake(0.55); } },
  breath:{ rel(A,a,b,T,T2,S){ stream(a,b,460,LOW?24:13,3,{c0:T.c2,c1:T.c3,c2:T2.c,s0:0.22*S,s1:0.6*S,jit:1.0}); return 200; }, hit(A,P,T,T2,S){ ring(P,T2.c,0.3,2.4*S,620,{op:0.7}); } },
  meteor:{ rel(A,a,b,T,T2,S){ const ms=430, s0=V(b.x+2.6,b.y+9,b.z-1.6), cur=s0.clone(); const head=glow(s0,0xffffff,1.3*S,ms+60,{op:1,hold:true,follow:()=>cur}); glow(s0,T.c,2.8*S,ms+60,{op:0.6,hold:true,follow:()=>cur});
      run(0,ms,k=>{ cur.copy(s0).lerp(b,ease.in(k)); for(let i=0;i<2;i++) pt({x:cur.x+rnd(-0.1,0.1),y:cur.y+rnd(-0.1,0.1),z:cur.z,vx:rnd(-0.4,0.4)+0.9,vy:rnd(1,2.6),vz:rnd(-0.4,0.4),life:rnd(300,560),s0:0.5*S,s1:0.05,c0:i?T2.c2:T.c2,c1:T.c3}); }); return ms; },
    hit(A,P,T,T2,S){ for(let i=0;i<2;i++) ring(P,i?T2.c:T.c2,0.3,(2.6+i)*S,700,{delay:i*120}); decal(P,texScorch(),0x000000,3*S,3400,{dark:true,op:0.85,hold:0.55}); burst(V(P.x,P.y+0.3,P.z),36,{c0:0xffffff,c1:T.c,v0:3,v1:8,g:9,l0:400,l1:900,s0:0.08,s1:0.16}); shake(0.5); } },
  dive:{ rel(A,a,b,T,T2,S){ const s0=V((a.x+b.x)/2,b.y+7,(a.z+b.z)/2-1); beam(s0,b,T.c2,0.1*S,320); beam(s0,b,T2.c,0.2*S,320,{delay:40}); stream(s0,b,160,20,2,{c0:0xffffff,c1:T.c,c2:T2.c,v0:26,v1:34,jit:0.5,s0:0.16,s1:0.04}); return 170; }, hit(A,P,T,T2,S){ slash(P,T.c2,S,2); ring(P,T2.c,0.2,2.2*S,480); } },
  drain:{ hit(A,P,T,T2,S){ const p=V(P.x,P.y+0.6,P.z), a=V(A.x,A.y+0.7,A.z); stream(p,a,620,34,2,{c0:T.c2,c1:0x8affa0,c2:T2.c,v0:5,v1:7,jit:0.5,s0:0.2,s1:0.08,over:1}); dome(p,T2.c3,1.2*S,520,{dark:true,implode:true,op:0.6});
      after(700,()=>{ glow(a,0x8affa0,2.2*S,520,{op:0.6}); ring(A,0x8affa0,0.2,1.5*S,620,{op:0.8}); emit(500,40,()=>pt({x:A.x+rnd(-0.5,0.5),y:A.y+0.1,z:A.z+rnd(-0.5,0.5),vy:rnd(1.2,2.4),life:700,s0:0.12,s1:0.03,c0:0xffffff,c1:0x8affa0})); }); } },
  tornado:{ hit(A,P,T,T2,S){ pillar(P,T.c,0.6*S,3.6*S,900,{op:0.45,widen:0.8}); emit(820,LOW?22:13,k=>{ for(let j=0;j<3;j++){ const a=k*26+j*2.09, r=(0.2+k*0.9)*S, y=P.y+((k*3+j*0.33)%1)*3.2*S; pt({x:P.x+Math.cos(a)*r,y,z:P.z+Math.sin(a)*r,vx:-Math.sin(a)*4.5,vy:2,vz:Math.cos(a)*4.5,life:380,s0:0.34*S,s1:0.05,c0:j===1?T2.c2:T.c2,c1:j===1?T2.c:T.c,drag:0.8,a:0.85}); } }); for(let i=0;i<2;i++) ring(P,i?T2.c:T.c,0.3,(1.8+i*0.8)*S,700,{delay:200+i*220,op:0.7}); } },
  beam:{ rel(A,a,b,T,T2,S){ ring(A,T.c2,0.2,1.4*S,360); beam(a,b,T.c,0.3*S,580); beam(a,b,T2.c2,0.13*S,580,{delay:50}); stream(a,b,300,30,2,{c0:0xffffff,c1:T2.c,c2:T.c2,v0:14,v1:20,jit:0.6,s0:0.12,s1:0.04}); return 150; }, hit(A,P,T,T2,S){ pillar(P,T2.c,0.35*S,4*S,480,{op:0.6,widen:0.3}); } },
  wave:{ rel(A,a,b,T,T2,S,P){ const d=Math.hypot(P.x-A.x,P.z-A.z), ms=Math.max(280,d*110); emit(ms,45,k=>{ const p=V(A.x+(P.x-A.x)*k,0,A.z+(P.z-A.z)*k); p.y=E.hLocal(p.x,p.z); pillar(p,k>0.5?T2.c2:T.c2,0.5*S,(1.2+k*1.2)*S,420,{op:0.6,widen:0.8}); burst(V(p.x,p.y+0.2,p.z),8,{c0:0xffffff,c1:T.c,v0:1.5,v1:4,e0:0.6,e1:1.5,g:10,l0:400,l1:800,s0:0.12,s1:0.22,se:0.05}); ring(p,T.c,0.1,1.1*S,420,{op:0.5}); }); return ms; },
    hit(A,P,T,T2,S){ for(let i=0;i<3;i++) ring(P,i===1?T2.c:T.c2,0.2,(1.6+i*0.8)*S,760,{delay:i*130,op:0.7}); } },
  bolts:{ hit(A,P,T,T2,S){ for(let i=0;i<3;i++) after(60+i*120,()=>{ const q=V(P.x+rnd(-0.6,0.6)*S,0,P.z+rnd(-0.6,0.6)*S); q.y=E.hLocal(q.x,q.z)+0.05; const top=V(q.x+rnd(-1.2,1.2),q.y+10,q.z+rnd(-0.6,0.3)); bolt(top,q,i===1?T2.c:T.c,0.024*S,300,{n:16,jit:0.04,branch:2}); glow(V(q.x,q.y+0.4,q.z),0xffffff,1.4*S,160,{op:0.8}); burst(V(q.x,q.y+0.2,q.z),10,{c0:0xffffff,c1:T2.c,v0:2,v1:6,g:9,l0:250,l1:600,s0:0.06,s1:0.14}); }); flash(T.fl,0.2,160); } },
  horn:{ rel(A,a,b,T,T2,S){ const d=b.clone().sub(a), L=d.length()||1, e=b.clone().addScaledVector(d,0.9/L); beam(a,e,0xffffff,0.06*S,300); beam(a,e,T.c,0.15*S,300,{delay:30}); for(let i=0;i<4;i++) glow(a.clone().lerp(b,(i+1)/4),T2.c,(0.5+i*0.22)*S,260,{delay:i*30,op:0.8}); return 140; },
    hit(A,P,T,T2,S){ const dx=P.x-A.x, dz=P.z-A.z, L=Math.hypot(dx,dz)||1; for(let i=0;i<cnt(26);i++){ const sp=rnd(3,9); pt({x:P.x,y:P.y+rnd(0.3,0.9),z:P.z,vx:dx/L*sp+rnd(-1.4,1.4),vy:rnd(-0.5,2.5),vz:dz/L*sp+rnd(-1.4,1.4),life:rnd(300,650),drag:1.5,s0:0.16,s1:0.03,c0:0xffffff,c1:i%2?T2.c:T.c}); } ring(P,T2.c,0.2,2.2*S,460,{op:0.8}); } },
  roll:{ rel(A,a,b,T,T2,S,P){ const d=Math.hypot(P.x-A.x,P.z-A.z), ms=Math.max(280,d*120), cur=V(A.x,A.y+0.4,A.z); glow(cur,T.c2,1.3*S,ms+40,{op:0.9,hold:true,follow:()=>cur}); glow(cur,T2.c,2.2*S,ms+40,{op:0.4,hold:true,follow:()=>cur});
      emit(ms,30,k=>{ cur.set(A.x+(P.x-A.x)*k,0,A.z+(P.z-A.z)*k); cur.y=E.hLocal(cur.x,cur.z)+0.4+Math.abs(Math.sin(k*9))*0.25; burst(V(cur.x,cur.y-0.3,cur.z),5,{c0:T.c,c1:T.c3,v0:1,v1:2.6,e0:0.4,e1:1.4,g:7,l0:300,l1:520,s0:0.14,s1:0.24,se:0.08}); }); return ms; },
    hit(A,P,T,T2,S){ ring(P,T.c2,0.2,2.4*S,520); ring(P,T2.c,0.2,1.7*S,620,{delay:90}); shake(0.4); } },
  wing:{ rel(A,a,b,T,T2,S){ const ms=300, d=b.clone().sub(a), L=d.length()||1, px=-d.z/L, pz=d.x/L; run(0,ms,k=>{ for(const sd of [-1,1]){ const w=Math.sin(k*Math.PI)*1.25*S*sd; const x=a.x+d.x*k+px*w, y=a.y+d.y*k+Math.sin(k*Math.PI)*0.6, z=a.z+d.z*k+pz*w; pt({x,y,z,vx:px*sd*0.6,vy:rnd(-0.2,0.8),vz:pz*sd*0.6,life:rnd(300,520),s0:0.34*S,s1:0.04,c0:sd>0?T.c2:T2.c2,c1:sd>0?T.c:T2.c}); } }); return ms; },
    hit(A,P,T,T2,S){ burst(V(P.x,P.y+0.8,P.z),30,{c0:T.c2,c1:T2.c,v0:1,v1:3.5,g:1.5,drag:1.4,l0:600,l1:1200,s0:0.12,s1:0.2,se:0.05,sw:0.9}); } },
  eclipse:{ pre(A,T,T2,S,ms){ dim(0.5,ms+900); },   // 日蝕: 黒い太陽と金の輪 → 光と闇の柱
    hit(A,P,T,T2,S){ const sun=V(P.x,P.y+3.4*S,P.z); glow(sun,0xffe890,3.4*S,900,{op:0.9,hold:true}); dome(sun,0x05020a,1.05*S,900,{dark:true,op:1,ro:19}); after(160,()=>{ beam(sun,V(P.x,P.y+0.05,P.z),T.c,0.34*S,620); beam(sun,V(P.x,P.y+0.05,P.z),0xa050ff,0.16*S,620,{delay:60}); });
      after(260,()=>{ dome(V(P.x,P.y+0.6,P.z),0x12041e,1.7*S,520,{dark:true,op:0.85}); for(let i=0;i<2;i++) ring(P,i?0xa050ff:0xfff2a0,0.3,(2.2+i*0.9)*S,700,{delay:i*120}); burst(V(P.x,P.y+0.5,P.z),40,{c0:0xffffff,c1:0xa050ff,v0:2,v1:6,drag:1.6,l0:500,l1:1000,s0:0.12,s1:0.26}); }); } },
  // 合体攻撃 ディノツインストンプ(12/21 Geminiの案): 大きな足が 2回 ふみつける(足あとが残る)
  dinostomp:{ pre(A,T,T2,S,ms){ ring(A,0xffe080,0.3,2.6*S,ms+200,{op:0.8}); ring(A,0xff60c0,0.3,3.6*S,ms+300,{delay:120,op:0.6}); },
    hit(A,P,T,T2,S){ for(let i=0;i<2;i++) after(i*260,()=>{ const q=V(P.x+(i?0.35:-0.3)*S,0,P.z+(i?-0.25:0.2)*S); q.y=E.hLocal(q.x,q.z); const top=V(q.x,q.y+6,q.z); glow(top,0xffe080,2.2*S,200,{op:0.5,follow:(()=>{ const t0=now(); return ()=>top.set(q.x,q.y+6*Math.max(0,1-(now()-t0)/150),q.z); })()}); pillar(q,0xffe0a0,0.8*S,5,240,{op:0.75,rise:0.05});
        after(150,()=>{ decal(q,texFoot(),0x000000,2.3*S,3400,{dark:true,op:0.8,hold:0.65}); for(let j=0;j<2;j++) ring(q,j?0xff60c0:0xffe0a0,0.3,(2.4+j)*S,700,{delay:j*100}); spikes(q,8,0x8a6a44,0.6*S,1100,{w:0.24,r:0.95,glow:0.05}); burst(V(q.x,q.y+0.1,q.z),36,{c0:0xd8c8a8,c1:0x504030,v0:2,v1:5.5,e0:0,e1:0.6,drag:1.6,l0:500,l1:1000,s0:0.3,s1:0.6,se:0.8,a:0.4}); shake(0.6); stopMs(50); }); }); } },
};
function impact2(ty,P,S){ const T=TY[ty], c=V(P.x,P.y+0.5,P.z); ring(P,T.c,0.2,2.3*S,560,{delay:90,op:0.8}); glow(c,T.c,2.4*S,380,{op:0.35}); pillar(P,T.c,0.22*S,2.6*S,420,{op:0.45,delay:60}); burst(c,26,{c0:T.c2,c1:T.c3,v0:1.5,v1:5,g:3,drag:1.2,l0:400,l1:850,s0:0.12,s1:0.26,se:0.03}); }

// ---------------------------------------------------------------- 攻撃1回(battle.js の tfxAttack の代わり)
const cellP=(r,c)=>{ const x=c-(NC-1)/2, z=r-(NR-1)/2; return V(x,E.hLocal(x,z),z); };
// ---- 2026-12-23 ファイアレクスの技(オーナー「ファイアレクスの攻撃のエフェクトも頼むね」)。戻り値=さいごに当たるまでのms。当たった時に q.onHit(x)
const REX={
  // 覇炎メテオ: 空が暗くなり、ほえる → 小さな燃える岩が 範囲ぜんぶへ降る → 巨大な隕石が落ちて 炎の輪が広がる
  sig_firerex(q,A,T,T2){ const cells=q.cells, mc=(q.mapCells||[]).map(p=>Array.isArray(p)?p:[p.r,p.c]); const foe=cells.filter(x=>{ const u=B.unitAt&&B.unitAt(x.r,x.c); return !u||!q.att||u.owner!==q.att.owner; }), L=foe.length?foe:cells; let gx=0,gz=0; for(const x of L){ const p=cellP(x.r,x.c); gx+=p.x/L.length; gz+=p.z/L.length; } const G=V(gx,E.hLocal(gx,gz),gz);
    const T0=520, BIG=1950; dim(0.62,BIG+900); charge('炎',A,T0,1.7); pillar(A,T.c,0.7,6,900,{op:0.9,rise:0.3,widen:0.5}); after(T0-140,()=>{ for(let i=0;i<3;i++) ring(A,i===1?T2.c:T.c2,0.3,3.6+i,700,{delay:i*110,op:0.9}); shake(0.35); });
    const sky=V(G.x+1.4,G.y+6.2,G.z-2.4); glow(sky,0xff4a10,9,BIG-300,{delay:300,op:0.42,hold:true,pulse:0.03});
    const n=LOW?8:16; for(let i=0;i<n;i++){ const c=mc.length?mc[(Math.random()*mc.length)|0]:[L[i%L.length].r,L[i%L.length].c]; const p=cellP(c[0],c[1]), t=T0+60+i*(1050/n)+rnd(0,60); after(t,()=>{ const s=rnd(0.16,0.3), b=V(p.x+rnd(-0.3,0.3),p.y+0.1,p.z+rnd(-0.3,0.3)); rockFall(V(b.x+2.2,b.y+7,b.z-1.6),b,s,360,T); after(360,()=>{ glow(V(b.x,b.y+0.3,b.z),T.c2,1.5,240,{op:0.9}); ring(b,T.c,0.1,0.95,380); burst(b,12,{c0:T.c2,c1:T.c3,v0:1.5,v1:4,e0:0.4,e1:1.4,g:6,l0:260,l1:560,s0:0.14,s1:0.32}); decal(b,texScorch(),0x000000,1.1,2600,{dark:true,op:0.8,hold:0.5}); shake(0.14); }); }); }
    const b=V(G.x,G.y+0.55,G.z), s0=V(G.x+4.2,G.y+11,G.z-4.2); for(let i=0;i<2;i++) ring(G,i?0xff3010:T.c2,3.4,1.0,900,{delay:BIG-1000+i*160,op:0.7});
    after(BIG-820,()=>rockFall(s0,b,LOW?1.15:1.3,820,T));
    after(BIG,()=>{ const c=V(G.x,G.y+0.7,G.z); glow(c,0xffffff,6.5,220,{op:1}); glow(c,T.c2,10,620,{op:0.65}); glow(c,0xff4a10,7,1500,{op:0.5,hold:true,pulse:0.04}); pillar(G,T.c,1.5,9,900,{op:1,widen:0.6}); pillar(G,T2.c2,0.6,11,620,{op:0.9}); fireWall(G,4.6,680,T.c2,T.c3,1.5);
      decal(G,texScorch(),0x000000,6.4,4200,{dark:true,op:0.9,hold:0.55}); decal(G,texCrack(),T.c,6,3000,{op:1,hold:0.4,grow:true}); spikes(G,12,0x5a3a2a,1.1,1500,{w:0.26,r:1.4,glow:0.35}); debris(G,16,0x7a4a30,1.5); burst(c,70,{c0:0xfff0b0,c1:T.c3,v0:3,v1:9,e0:0.1,e1:1.4,g:7,l0:500,l1:1100,s0:0.2,s1:0.5}); flash('#ffd090',0.34,200); shake(1.1); stopMs(110); });
    let last=BIG; cells.forEach(x=>{ const P=cellP(x.r,x.c), t=BIG+40+Math.hypot(P.x-G.x,P.z-G.z)*85; if(t>last) last=t; after(t,()=>{ if(!x.miss){ pillar(P,T.c,0.5,3.4,620,{op:0.9}); glow(V(P.x,P.y+0.6,P.z),T.c2,2.6,360,{op:0.8}); ring(P,T.c2,0.2,1.5,460); linger('炎',P,1); } try{ q.onHit(x); }catch(e){ console.error(e); } }); }); return last; },
  // フレイノヴァ: 体に炎を集めて → 炎の輪が 2マス先まで爆発する。当たった所に 火柱
  fire_ladder4_firerex(q,A,T,T2){ const T0=520, m=V(A.x,A.y+0.7,A.z); dim(0.5,T0+1100); charge('炎',A,T0,1.6); converge(m,LOW?24:44,2.8,T0,{c0:T.c2,c1:T.c3,s0:0.16,s1:0.4}); glow(m,T.c,3.4,T0+60,{op:0.7,grow:true,hold:true});
    after(T0,()=>{ glow(m,0xffffff,3.6,200,{op:1}); glow(m,T.c2,6.5,520,{op:0.7}); pillar(A,T.c,0.9,5.5,720,{op:0.95,widen:0.7}); fireWall(A,2.7,460,T.c2,T.c3,1.25); after(170,()=>fireWall(A,2.9,520,T.c,T.c3,0.8)); decal(A,texCrack(),T.c,4.6,2400,{op:1,hold:0.35,grow:true}); decal(A,texScorch(),0x000000,4.6,3200,{dark:true,op:0.7,hold:0.5}); burst(m,60,{c0:T.c2,c1:T.c3,v0:4,v1:9,e0:-0.05,e1:0.6,drag:2.2,l0:380,l1:800,s0:0.25,s1:0.55}); flash('#ffc070',0.3,160); shake(0.7); stopMs(60); });
    let last=T0; q.cells.forEach(x=>{ const P=cellP(x.r,x.c), t=T0+90+Math.hypot(P.x-A.x,P.z-A.z)*95; if(t>last) last=t; after(t,()=>{ if(!x.miss){ impact('炎',P,1.15,true); pillar(P,T.c,0.75,5,760,{op:1,widen:0.5}); pillar(P,0xff3010,0.4,6.4,560,{op:0.9,delay:70}); linger('炎',P,1.1); } try{ q.onHit(x); }catch(e){ console.error(e); } }); }); return last; },
  // 猛炎ファング: 炎をまとって突っこみ → 燃える大きなあごが かみくだき → 牙の光が つきぬける
  fsig_2079(q,A,T,T2){ const x=q.cells[0], P=cellP(x.r,x.c), T0=440, dx=P.x-A.x, dz=P.z-A.z, L=Math.hypot(dx,dz)||1, ux=dx/L, uz=dz/L, a=V(A.x,A.y+0.6,A.z), b=V(P.x,P.y+0.6,P.z); dim(0.52,T0+1300); charge('炎',A,T0,1.35); converge(a,18,1.8,T0,{c0:T2.c2,c1:T2.c}); ring(A,T2.c,1.6,0.3,T0,{op:0.8});
    const MS=200; after(T0,()=>{ stream(a,b,MS+80,12,LOW?3:6,{c0:T.c2,c1:T.c3,c2:T2.c,v0:11,v1:17,jit:1.3,s0:0.5,s1:0.12}); beam(a,b,T.c,0.34,300); fireTrail(A,P,T); shake(0.2); });
    const H=T0+MS; if(!x.miss){ after(H-60,()=>jaw(P,0xffe9a0,T.c,2.15,760)); after(H+150,()=>{ const c=V(P.x,P.y+1,P.z); glow(c,0xffffff,3.4,220,{op:1}); glow(c,T.c,6,560,{op:0.6}); impact('炎',P,1.35,true); impact2('竜',P,1.3); const e=V(P.x+ux*2.6,P.y+0.7,P.z+uz*2.6), s=V(P.x-ux*1.5,P.y+0.7,P.z-uz*1.5); for(const o of [-0.22,0.22]) beam(V(s.x-uz*o,s.y,s.z+ux*o),V(e.x-uz*o,e.y,e.z+ux*o),o<0?T2.c:T.c2,0.16,460); for(let i=0;i<cnt(34);i++){ const sp=rnd(4,11); pt({x:P.x,y:P.y+rnd(0.4,1.1),z:P.z,vx:ux*sp+rnd(-1.6,1.6),vy:rnd(-0.4,3),vz:uz*sp+rnd(-1.6,1.6),life:rnd(320,700),drag:1.4,s0:0.4,s1:0.05,c0:T.c2,c1:i%2?T2.c:T.c3}); } debris(P,8,0x7a4a30,1.1); shake(0.7); stopMs(90); linger('炎',P,1.2); }); }
    after(H+150,()=>{ try{ q.onHit(x); }catch(e){ console.error(e); } }); return H+150; },
};
function fireTrail(A,P,T){ const d=Math.hypot(P.x-A.x,P.z-A.z), n=Math.max(3,Math.ceil(d*3)); for(let i=0;i<=n;i++) after(i*18,()=>{ const k=i/n, x=A.x+(P.x-A.x)*k, z=A.z+(P.z-A.z)*k, y=E.hLocal(x,z); emit(700,LOW?110:70,()=>pt({x:x+rnd(-0.15,0.15),y:y+0.05,z:z+rnd(-0.15,0.15),vy:rnd(1,2.6),life:rnd(260,520),s0:0.42,s1:0.05,c0:T.c2,c1:T.c3,sw:0.4})); }); }
FX.attack=function(q){ if(!root) return null; if(FX.playMove&&q.mv&&(q.cells||[]).length&&!REX[q.mv.id]){ try{ const t=FX.playMove(q); if(t!=null) return t; }catch(e){ console.error('mv play',e); } } FX.mvOn=0;   /* 2026-12-23 技ごとの演出(moves.js)が先。無い技だけ 下の型 */ { const f=q.mv&&REX[q.mv.id]; if(f&&(q.cells||[]).length){ try{ return f(q,cellP(q.ar,q.ac),TY['炎'],TY['竜']); }catch(e){ console.error('labfx rex',e); } } } const ty=tyOf(q.ty); const mv=q.mv||null; const ty2=tyOf2(q.ty); const T=TY[ty], T2=TY[ty2||ty]; const mot=MOT[(mv&&(COMBO_M[mv._cfx]||SIG_M[mv.id]))||'']||null;   /* 2026-12-21 技ごとの型(SIG_M)・2つめのタイプの色 */ const S=0.85+0.3*Math.min(1.4,(q.a&&q.a.k)||(typeof q.a==='number'?q.a:1)); const big=S>1.12;
  const A=cellP(q.ar,q.ac); const cells=(q.cells||[]).slice(); if(!cells.length) return null;
  const att=q.att, mid=att?+att.mid:0; const melee=q.mode==='melee';
  const isHammer=(mid===1028) && ty==='雷';
  let chargeMs=isHammer?0:(melee?260:430); let last=0;
  if(!isHammer&&E.shotBig&&FX.isBig(mv)&&att){ try{ const L=cells.slice(0,6).map(x=>cellP(x.r,x.c)), n=L.length, Bc=V(L.reduce((s,p)=>s+p.x,0)/n,L.reduce((s,p)=>s+p.y,0)/n,L.reduce((s,p)=>s+p.z,0)/n), hh=(u)=>{ const s=u&&B.sprites[u.uid]; return (s&&s.m3d&&s.m3d.h)||(s&&s.sc)||1.2; }; chargeMs+=E.shotBig({A,B:Bc,sa:B.sprites[att.uid],sb:(u=>u&&B.sprites[u.uid])(B.unitAt(cells[0].r,cells[0].c)),ha:hh(att),hb:hh(B.unitAt(cells[0].r,cells[0].c)),charge:chargeMs,fly:melee?240:430,hold:850+Math.min(3,n-1)*140})||0; }catch(e){ console.warn('b3d shot',e&&e.message); } }   /* 2026-12-23 大技だけ寄る(ギリシャの場) */
  const strike=(x,i,t0)=>{ const P=cellP(x.r,x.c); let tgt=P; if(x.miss){ const dx=P.x-A.x, dz=P.z-A.z, d=Math.hypot(dx,dz)||1; tgt=V(P.x-dz/d*0.75,P.y,P.z+dx/d*0.75); tgt.y=E.hLocal(tgt.x,tgt.z); x.mside={px:-dz/d,pz:dx/d,side:1,x:tgt.x,y:tgt.y,z:tgt.z}; }
    after(t0,()=>{ const useM=mot&&i<3; let tr; if(useM&&mot.rel){ const a=V(A.x,A.y+0.6,A.z); glow(a,T.c2,1.5*S,220,{op:0.9}); tr=mot.rel(A,a,V(tgt.x,tgt.y+0.5,tgt.z),T,T2,S,tgt); } else tr=release(ty,A,tgt,S,melee&&i===0);
      after(tr,()=>{ impact(ty,tgt,S,big&&i===0); if(ty2) impact2(ty2,tgt,S); if(useM&&mot.hit&&!x.miss){ try{ mot.hit(A,tgt,T,T2,S); }catch(e){ console.error('labfx sig',e); } } linger(ty,tgt,S); try{ q.onHit(x); }catch(e){ console.error(e); } }); });
    return t0+(ty==='雷'||ty==='光'?170:420); };
  if(isHammer){   // トールガ: 手のハンマー(モデルの Attack の振り下ろし)に合わせて、空から稲妻を落とす。振り下ろしは 480ms(本体の担当の SKY_BOLT と同じ)
    const h=(att&&B.sprites[att.uid]&&B.sprites[att.uid].m3d&&B.sprites[att.uid].m3d.h)||1.3; const HT=480; const head=V(A.x,A.y+h*1.05,A.z);
    glow(head,0xffe890,0.9*h,HT,{grow:true,op:0.7,hold:true}); converge(head,22,1.3*h,HT*0.9,{c0:0xffffff,c1:0xffd24a,s0:0.07,s1:0.16});
    for(let i=0;i<3;i++) after(i*130,()=>{ const a2=rnd(0,6.28); bolt(V(head.x+Math.cos(a2)*0.6,head.y+rnd(0.3,0.9),head.z+Math.sin(a2)*0.6),head.clone(),0xffe24a,0.008,140,{n:6,jit:0.12}); });
    cells.forEach((x,i)=>{ const P=cellP(x.r,x.c); let tgt=P; if(x.miss){ tgt=V(P.x+0.7,0,P.z); tgt.y=E.hLocal(tgt.x,tgt.z); }
      after(HT+i*90,()=>{ const top=V(tgt.x+rnd(-1.1,1.1),tgt.y+11,tgt.z+rnd(-0.5,0.2)); bolt(top,V(tgt.x,tgt.y+0.05,tgt.z),0xffe9a0,0.034*S,380,{n:20,jit:0.03,branch:3}); bolt(top,V(tgt.x+rnd(-0.3,0.3),tgt.y,tgt.z+rnd(-0.3,0.3)),0x8fc4ff,0.016*S,260,{n:16,jit:0.045,delay:85,branch:1});
        glow(V(top.x*0.5+tgt.x*0.5,tgt.y+7.5,tgt.z-0.6),0xcfe4ff,2.4,300,{op:0.22});
        after(60,()=>{ impact('雷',tgt,S*1.1,true); linger('雷',tgt,S); try{ q.onHit(x); }catch(e){ console.error(e); } }); }); });
    last=HT+60+cells.length*90; }
  else { charge(ty,A,chargeMs,S); if(ty2){ const mid2=V(A.x,A.y+0.55,A.z); converge(mid2,14,1.3*S,chargeMs,{c0:T2.c,c1:T2.c2}); ring(A,T2.c,1.0*S,0.2*S,chargeMs,{op:0.6,delay:60}); } if(mot&&mot.pre){ try{ mot.pre(A,T,T2,S,chargeMs); }catch(e){ console.error('labfx sig',e); } } cells.forEach((x,i)=>{ const t=strike(x,i,chargeMs+i*(q.mode==='map'?110:80)); if(t>last) last=t; }); }
  /* 2026-12-19 オーナー「バトル中勝手にアップにするのやめて」: 攻撃の時に カメラを寄せない */
  dim((E.P&&E.P.real)?0.2:((E.P&&E.P.time==='night')?0.12:0.3), last+450);
  return last; };

// ---------------------------------------------------------------- 合体攻撃(2026-12-21 決まった2系統の組 30本・battle.js doPairCombo → VIEW.combo)
//   2体がそれぞれ ためる(自分のタイプの色)→ 金の稲妻でつながる → 1体目の型(m1)→ 2体目の型(m2)の順に当たる → 技ごとの見せ場(x)→ 変わった地形(q.tch)の演出。
//   カメラは動かさない(オーナー「バトル中勝手にアップにするのやめて」)。ダメージ・地形の決まりは battle.js が先に済ませている(ここは見た目だけ)。
//   m1・m2 = 上の MOT の型。x = sky 空からの大きな稲妻 / steam 蒸気 / rings2 2体からの咆哮の輪 / linebeam 道すじの光 / crossbeam 十字の光 / rainbow 虹の橋 / dim 暗くする / chain 相手から相手へ走る稲妻 / dawn 朝の光 / quake 地ひびき
const COMBO_FX={
  lionbolt:{m1:'breath',m2:'bolts',f:'thunder',x:['sky']},        steambite:{m1:'bite',m2:'bite',f:'geyser',x:['steam','linebeam']},   blizzclaw:{m1:'claw',m2:'claw',f:'xslash',x:['sky']},
  dohyo:{m1:'horn',m2:'bite',f:'quake',x:['quake']},            gorostomp:{m1:'bolts',m2:'dinostomp',f:'quake',x:['quake']},        splashedge:{m1:'claw',m2:'wave',f:'xslash',x:[]},
  kotouken:{m1:'claw',m2:'claw',f:'xslash',x:['chain']},         doubleroar:{m1:'breath',m2:'breath',f:'roar',x:['rings2','quake']}, ambush:{m1:'bite',m2:'claw',f:'xslash',x:['dim']},
  oceanshock:{m1:'bolts',m2:'wave',f:'geyser',x:['chain']},      bellyslide:{m1:'roll',m2:'roll',f:'ice',x:['linebeam']},          icesplash:{m1:'wave',m2:'tornado',f:'ice',x:[]},
  magmafang:{m1:'bite',m2:'breath',f:'erupt',x:['quake']},      goldendive:{m1:'dive',m2:'dive',f:'cross',x:['crossbeam']},         irisbridge:{m1:'wing',m2:'beam',f:'cross',x:['rainbow']},
  icefield:{m1:'wing',m2:'tornado',x:['gale']}, desertsting:{m1:'meteor',m2:'tornado',f:'sand',x:[]},           nilejudge:{m1:'meteor',m2:'bite',f:'jaws',x:[]},
  berserk:{m1:'bolts',m2:'claw',f:'thunder',x:['sky','quake']},   kaminari:{m1:'bolts',m2:'bolts',f:'thunder',x:['chain','sky']},       forestfield:{m1:'drain',m2:'wave',x:['dawn']},
  dreamrex:{m1:'breath',m2:'breath',f:'roar',x:['linebeam']},  trickboo:{m1:'drain',m2:'drain',f:'void',x:['dim']},               shadowsonar:{m1:'dive',m2:'beam',f:'void',x:['dim']},
  ironstrike:{m1:'roll',m2:'stomp',f:'quake',x:['quake']},      beetlesaber:{m1:'claw',m2:'horn',f:'xslash',x:[]},                   magmacrack:{m1:'stomp',m2:'breath',f:'erupt',x:['fissure','quake']},
  icecrack:{m1:'claw',m2:'bite',f:'ice',x:['quake']},         flatfield:{m1:'stomp',m2:'stomp',x:['quake']},    morningbloom:{m1:'drain',m2:'beam',f:'bloom',x:['dawn']},
};
FX.COMBO_FX=COMBO_FX;
const RAINBOW=[0xff5050,0xffa040,0xffe24a,0x5fd05a,0x3aa8ff,0x6a5aff,0xc060ff];
// 変わった地形 1マスの演出
function terrFx(k,P,S){ const c=V(P.x,P.y+0.3,P.z);
  if(k==='burn'){ pillar(P,0xff7a1a,0.34*S,1.5*S,900,{op:0.7}); emit(900,LOW?120:70,()=>pt({x:P.x+rnd(-0.3,0.3),y:P.y+0.1,z:P.z+rnd(-0.3,0.3),vy:rnd(1,2.4),life:rnd(400,800),s0:0.3*S,s1:0.04,c0:0xffd34a,c1:0xff3010})); decal(P,texScorch(),0x000000,1.1*S,2600,{dark:true,op:0.55,hold:0.6}); }
  else if(k==='ice'||k==='crack'){ spikes(P,k==='ice'?5:7,0xcff4ff,(k==='ice'?0.5:0.75)*S,1300,{w:0.16,r:0.4,glow:0.25}); ring(P,0x8adfff,0.1,0.9*S,520,{op:0.8}); burst(c,14,{c0:0xffffff,c1:0x8adfff,v0:1,v1:3,g:3,l0:400,l1:800,s0:0.08,s1:0.18}); if(k==='crack') decal(P,texCrack(),0xbfe8ff,1.5*S,1800,{op:0.8,hold:0.5}); }
  else if(k==='water'){ ring(P,0x3aa8ff,0.1,0.95*S,620,{op:0.85}); ring(P,0xbfe8ff,0.1,0.6*S,520,{op:0.7,delay:120}); burst(c,16,{c0:0xbfe8ff,c1:0x1560d0,v0:1.4,v1:3.6,g:7,l0:420,l1:760,s0:0.1,s1:0.2}); }
  else if(k==='dry'){ emit(700,LOW?110:60,()=>pt({x:P.x+rnd(-0.35,0.35),y:P.y+0.15,z:P.z+rnd(-0.35,0.35),vy:rnd(0.8,1.8),life:rnd(700,1200),s0:0.3*S,s1:0.9*S,c0:0xffffff,c1:0x9aa5b0,a:0.5})); ring(P,0xffffff,0.1,0.8*S,500,{op:0.5}); }
  else if(k==='grow'){ spikes(P,6,0x3fae4a,0.62*S,1500,{w:0.15,r:0.36,glow:0.12}); burst(c,12,{c0:0xd8ff8a,c1:0x1f8a3a,v0:0.8,v1:2.4,g:2,l0:500,l1:900,s0:0.08,s1:0.16}); ring(P,0x5fd05a,0.1,0.8*S,560,{op:0.7}); }
  else if(k==='gloom'){ dome(P,0x6a30c0,0.62*S,900,{op:0.5}); burst(c,10,{c0:0xa050ff,c1:0x30104a,v0:0.4,v1:1.4,l0:600,l1:1100,s0:0.2,s1:0.4,a:0.6}); }
  else if(k==='lava'){ pillar(P,0xff5010,0.3*S,1.9*S,760,{op:0.8}); decal(P,texCrack(),0xff7a1a,1.5*S,2200,{op:0.9,hold:0.6}); burst(c,16,{c0:0xffd34a,c1:0xff3010,v0:1.5,v1:4.2,g:6,l0:420,l1:860,s0:0.1,s1:0.22}); }
  else if(k==='pit'||k==='raise'){ decal(P,texCrack(),0x4a3a26,1.7*S,2400,{dark:true,op:0.8,hold:0.6}); burst(c,20,{c0:0xd8c8a8,c1:0x504030,v0:1.4,v1:4,g:7,drag:1.2,l0:420,l1:900,s0:0.12,s1:0.3,a:0.6}); spikes(P,5,0x8a6a44,0.36*S,800,{w:0.22,r:0.5,glow:0.04}); }
  else if(k==='snow'){ ring(P,0xeef5fa,0.1,0.85*S,560,{op:0.7}); burst(V(P.x,P.y+1.2,P.z),10,{c0:0xffffff,c1:0xcfe8ff,v0:0.3,v1:1.2,g:1.6,l0:700,l1:1300,s0:0.06,s1:0.14,r:0.4}); }
  else if(k==='clear'){ pillar(P,0xfff2a0,0.3*S,2.2*S,700,{op:0.6}); ring(P,0xffffff,0.1,0.8*S,520,{op:0.7}); }
  else ring(P,0xd8ff8a,0.1,0.8*S,520,{op:0.6}); }
// さいごの一撃(2体の力が1つになって いちばんの相手へ)。色は2体のタイプ
const FIN={
  xslash(P,a,b,S){ xSlash(P,a.c,b.c,S*1.25); after(240,()=>{ ring(P,a.c2,0.3,2.8*S,520); pillar(P,b.c,0.5*S,4*S,480,{op:0.8}); }); },
  thunder(P,a,b,S){ for(let i=0;i<(LOW?3:5);i++) after(i*70,()=>{ const q=i?V(P.x+rnd(-1.1,1.1),0,P.z+rnd(-1.1,1.1)):V(P.x,0,P.z); q.y=E.hLocal(q.x,q.z)+0.05; bolt(V(q.x+rnd(-1.4,1.4),q.y+11,q.z-0.5),q,i%2?b.c:0xfff0a0,(i?0.03:0.06)*S,420,{n:20,jit:0.035,branch:3}); glow(V(q.x,q.y+0.4,q.z),0xffffff,i?1.6:3.4,200,{op:0.95}); }); decal(P,texCrack(),0xffe24a,3.6*S,2200,{op:1,hold:0.35,grow:true}); debris(P,8,0x8a7a60,S); },
  quake(P,a,b,S){ spikes(P,12,0x9a7448,1.35*S,1500,{w:0.3,r:1.1,glow:0.1}); for(let j=1;j<=2;j++) after(j*120,()=>{ for(let i=0;i<8;i++){ const an=i/8*6.283+j*0.4, x=P.x+Math.cos(an)*j*0.95*S, z=P.z+Math.sin(an)*j*0.95*S; spikes(V(x,E.hLocal(x,z),z),2,0x8a6a44,(1-j*0.25)*S,1100,{w:0.22,r:0.2,glow:0.08}); } }); decal(P,texCrack(),0x201208,4.6*S,3000,{dark:true,op:0.9,hold:0.6,grow:true}); debris(P,16,0x9a7448,1.4*S); burst(V(P.x,P.y+0.2,P.z),40,{c0:0xd8c8a8,c1:0x604830,v0:2,v1:6,e0:0,e1:0.8,drag:1.6,l0:500,l1:1100,s0:0.4,s1:0.8,se:1,a:0.45}); shake(0.6); },
  geyser(P,a,b,S){ for(let i=0;i<3;i++) after(i*90,()=>pillar(P,i%2?0xffffff:0x5ac0ff,(0.9-i*0.2)*S,(5+i)*S,820,{op:0.95,widen:0.5,rise:0.2})); emit(700,LOW?26:13,()=>{ for(let j=0;j<3;j++){ const an=rnd(0,6.283); pt({x:P.x+Math.cos(an)*0.3,y:P.y+0.1,z:P.z+Math.sin(an)*0.3,vx:Math.cos(an)*rnd(0.8,2.6),vy:rnd(6,10),vz:Math.sin(an)*rnd(0.8,2.6),g:13,life:rnd(700,1200),s0:0.36*S,s1:0.1,c0:0xffffff,c1:0x3aa8ff}); } }); for(let i=0;i<3;i++) ring(P,i%2?a.c:0xbfe8ff,0.3,(2.4+i*0.8)*S,800,{delay:160+i*130}); },
  ice(P,a,b,S){ spikes(P,9,0xbfeaff,1.9*S,1600,{oct:true,w:0.26,r:0.75,op:0.9,glow:0.5}); for(let i=0;i<8;i++) after(60+i*18,()=>{ const an=i/8*6.283, x=P.x+Math.cos(an)*1.25*S, z=P.z+Math.sin(an)*1.25*S; spikes(V(x,E.hLocal(x,z),z),2,0xdff6ff,0.9*S,1300,{oct:true,w:0.16,r:0.15,op:0.9,glow:0.5}); }); glow(V(P.x,P.y+0.8,P.z),0x2a80e0,3.4*S,900,{op:0.5,hold:true}); after(900,()=>burst(V(P.x,P.y+0.9,P.z),50,{c0:0xffffff,c1:0x8adfff,v0:2,v1:6,g:6,l0:400,l1:900,s0:0.1,s1:0.24})); ring(P,0x5ab8ff,0.3,3.2*S,760); },
  erupt(P,a,b,S){ pillar(P,0xff5010,1.1*S,6.5*S,900,{op:1,widen:0.5}); pillar(P,0xffd34a,0.5*S,7.5*S,700,{op:0.95,delay:60}); emit(760,LOW?30:15,()=>{ for(let j=0;j<3;j++){ const an=rnd(0,6.283); pt({x:P.x,y:P.y+0.2,z:P.z,vx:Math.cos(an)*rnd(0.6,3),vy:rnd(5,9.5),vz:Math.sin(an)*rnd(0.6,3),g:11,life:rnd(700,1200),s0:0.42*S,s1:0.1,c0:0xffe27a,c1:0xff2a08}); } }); debris(P,14,0x6a2a14,1.4*S); decal(P,texCrack(),0xff6a10,4.4*S,2600,{op:1,hold:0.5,grow:true}); fireWall(P,2.4*S,520,0xffd34a,0xff3010,0.9); },
  roar(P,a,b,S){ for(let i=0;i<4;i++) after(i*90,()=>{ dome(V(P.x,P.y+0.6,P.z),i%2?b.c:a.c,(1.4+i*0.55)*S,420,{op:0.6}); ring(P,i%2?b.c:a.c2,0.3,(2.2+i*0.7)*S,620); }); pillar(P,a.c,0.7*S,5*S,620,{op:0.95}); pillar(P,b.c,0.5*S,6*S,620,{op:0.9,delay:90}); fireWall(P,2.6*S,480,a.c2,b.c,0.8); },
  cross(P,a,b,S){ const y=P.y+0.4; for(const [dx,dz,c] of [[1,0,0xffe89a],[0,1,0xffffff]]) beam2(V(P.x-dx*3.2*S,y,P.z-dz*3.2*S),V(P.x+dx*3.2*S,y,P.z+dz*3.2*S),c,0.26*S,680); pillar(P,0xfff0a0,1.0*S,9,820,{op:1,widen:0.25}); for(let i=0;i<3;i++) ring(V(P.x,P.y+0.3+i*0.7,P.z),i%2?a.c:0xffe89a,0.3,(2.6-i*0.4)*S,700,{delay:i*90}); emit(800,LOW?40:20,()=>pt({x:P.x+rnd(-1.4,1.4),y:P.y+rnd(1.6,3.6),z:P.z+rnd(-1.4,1.4),vy:-1.1,life:900,s0:0.26,s1:0.05,c0:0xffffff,c1:0xffd24a,sw:0.6})); },
  sand(P,a,b,S){ emit(1000,LOW?26:13,k=>{ for(let j=0;j<4;j++){ const an=k*24+j*1.571, r=(0.35+k*1.3)*S, y=P.y+((k*2.4+j*0.25)%1)*3.4*S; pt({x:P.x+Math.cos(an)*r,y,z:P.z+Math.sin(an)*r,vx:-Math.sin(an)*5,vy:1.6,vz:Math.cos(an)*5,life:460,s0:0.6*S,s1:0.16,c0:j%2?0xffd890:0xff9a40,c1:0x8a4a1a,drag:0.8,a:0.8}); } }); after(620,()=>{ const s=V(P.x+0.6,P.y+4.6,P.z-0.4); beam(s,V(P.x,P.y+0.2,P.z),0xff4020,0.22*S,420); burst(V(P.x,P.y+0.4,P.z),36,{c0:0xffd34a,c1:0xa030d0,v0:2,v1:6,l0:300,l1:800,s0:0.16,s1:0.34}); ring(P,0xc040ff,0.3,2.6*S,620); shake(0.4); }); },
  jaws(P,a,b,S){ jaw(P,0xfff0b0,b.c,2.2*S,820); after(280,()=>{ glow(V(P.x,P.y+1,P.z),0xffffff,3.2*S,220,{op:1}); pillar(P,b.c,0.8*S,5*S,620,{op:0.9}); burst(V(P.x,P.y+0.8,P.z),44,{c0:0xffffff,c1:b.c,v0:3,v1:7,g:8,l0:400,l1:900,s0:0.14,s1:0.32}); for(let i=0;i<2;i++) ring(P,i?a.c:b.c,0.3,(2.6+i)*S,700,{delay:i*110}); shake(0.5); }); },
  void(P,a,b,S){ const c=V(P.x,P.y+1.0*S,P.z); dome(c,0x0a0214,2.1*S,900,{dark:true,op:0.95,ro:19}); converge(c,LOW?26:50,3*S,520,{c0:0xe0b0ff,c1:0xa050ff}); for(let i=0;i<3;i++) ring(P,i%2?a.c:0xa050ff,2.8*S,0.3,520,{delay:i*90,op:0.9}); after(540,()=>{ glow(c,0xe0b0ff,4.6*S,360,{op:1}); burst(c,60,{c0:0xe0b0ff,c1:0x5a10a0,v0:3,v1:8,drag:1.4,l0:500,l1:1000,s0:0.2,s1:0.46}); ring(P,0xe0b0ff,0.3,3.4*S,700); pillar(P,0xa050ff,0.7*S,6*S,620,{op:0.95}); shake(0.5); }); },
  bloom(P,a,b,S){ pillar(P,0xfff2a0,0.9*S,7,1000,{op:0.95,widen:0.3}); for(let i=0;i<8;i++) after(i*40,()=>{ const an=i/8*6.283, x=P.x+Math.cos(an)*1.2*S, z=P.z+Math.sin(an)*1.2*S; spikes(V(x,E.hLocal(x,z),z),3,i%2?0x5fd05a:0xff9ac8,0.7*S,1300,{w:0.12,r:0.2,glow:0.35}); }); emit(1000,LOW?40:18,k=>{ const an=k*22, r=0.4+k*1.6; pt({x:P.x+Math.cos(an)*r,y:P.y+0.2+k*2.4,z:P.z+Math.sin(an)*r,vx:-Math.sin(an)*1.6,vy:0.9,vz:Math.cos(an)*1.6,life:900,s0:0.3,s1:0.08,c0:0xffffff,c1:k*10%2<1?0xffa0d0:0xd8ff8a,sw:0.6}); }); for(let i=0;i<3;i++) ring(P,i%2?0xff9ac8:0xd8ff8a,0.3,(2.2+i*0.7)*S,800,{delay:i*130}); },
};
FX.FIN=FIN;
// 2体の力が 1つの玉になって 相手へ飛ぶ(2色の らせん)
function comboOrb(A,Bq,P,TA,TB,ms){ const mid=V((A.x+Bq.x)/2,Math.max(A.y,Bq.y)+2.1,(A.z+Bq.z)/2), a0=V(A.x,A.y+0.7,A.z), b0=V(Bq.x,Bq.y+0.7,Bq.z), end=V(P.x,P.y+0.6,P.z), M=ms*0.5; const pa=a0.clone(), pb=b0.clone(), pc=mid.clone();
  glow(a0,TA.c,1.8,M+30,{op:0.95,hold:true,follow:()=>pa}); glow(b0,TB.c,1.8,M+30,{op:0.95,hold:true,follow:()=>pb});
  run(0,M,k=>{ const e=ease.out(k); pa.copy(a0).lerp(mid,e); pb.copy(b0).lerp(mid,e); for(const [p,T] of [[pa,TA],[pb,TB]]) pt({x:p.x,y:p.y,z:p.z,vy:-0.4,life:380,s0:0.6,s1:0.08,c0:T.c2,c1:T.c}); });
  after(M,()=>{ glow(mid,0xffffff,2,160,{op:0.9}); glow(mid,TA.c,2.6,ms-M+30,{op:0.9,hold:true,follow:()=>pc}); glow(mid,TB.c,4.2,ms-M+30,{op:0.6,hold:true,follow:()=>pc}); glow(mid,0xffffff,1.2,ms-M+30,{op:1,hold:true,follow:()=>pc}); run(0,ms-M,(k,t)=>{ pc.copy(mid).lerp(end,k*k); for(const [ph,T] of [[0,TA],[Math.PI,TB]]) pt({x:pc.x+Math.cos(t*0.03+ph)*0.4,y:pc.y+Math.sin(t*0.03+ph)*0.4,z:pc.z,life:420,s0:0.55,s1:0.06,c0:T.c2,c1:T.c}); }); }); }
function comboOrbAt(t,A,Bq,P,TA,TB,ms){ after(t,()=>comboOrb(A,Bq,P,TA,TB,ms)); }
FX.combo=function(q){ if(!root||!q||!q.a||!q.b) return null; if(FX.playCombo&&FX.CB&&FX.CB[q.id]){ try{ const t=FX.playCombo(q,terrFx); if(t!=null) return t; }catch(e){ console.error('cb play',e); } } FX.mvOn=0;   /* 2026-12-23 30本それぞれの専用の演出(moves_combo.js)が先。失敗した時だけ 下の型 */ const F=COMBO_FX[q.id]||{m1:'',m2:'',x:[]}; const tyA=tyOf(q.a.ty), tyB=tyOf(q.b.ty), TA=TY[tyA], TB=TY[tyB]; const S=1.4;
  const A=cellP(q.a.r,q.a.c), Bq=cellP(q.b.r,q.b.c); const hits=(q.hits||[]).slice(0,LOW?4:7), cells=(q.cells||[]).slice(0,LOW?18:40); const tgt=q.t?cellP(q.t.r,q.t.c):(hits[0]?cellP(hits[0].r,hits[0].c):A); const X=F.x||[]; const has=k=>X.indexOf(k)>=0;
  const CH=440;
  if(!has('dim')) dim(0.5,q.field?CH+2000:CH+2050);   // 明るい地面で 光が白くとばないように
  // 地形を変える合体: 2体がためる → 輪が盤ぜんぶへ広がる → 変わったマスが 近い順に光る(当てる演出はない)
  if(q.field){ charge(tyA,A,CH+200,S); charge(tyB,Bq,CH+200,S); for(let i=0;i<3;i++) after(90+i*110,()=>bolt(V(A.x,A.y+0.7,A.z),V(Bq.x,Bq.y+0.7,Bq.z),i%2?TA.c2:0xffe27a,0.02,170,{n:8,jit:0.12}));
    const mid=V((A.x+Bq.x)/2,(A.y+Bq.y)/2,(A.z+Bq.z)/2); for(let j=0;j<4;j++) after(CH+j*180,()=>ring(mid,j%2?TB.c:TA.c,0.4,11,1300,{op:0.75})); after(CH,()=>{ pillar(mid,0xffffff,0.5,6,900,{op:0.5}); shake(q.field==='flat'?0.6:0.3); });
    if(q.field==='ice') emit(1500,LOW?60:30,()=>{ const a2=rnd(0,6.283), r=rnd(1,7); pt({x:mid.x+Math.cos(a2)*r,y:mid.y+rnd(2,4),z:mid.z+Math.sin(a2)*r,vx:rnd(2,4),vy:rnd(-1.6,-0.6),vz:rnd(-0.5,0.5),life:rnd(700,1300),s0:0.1,s1:0.04,c0:0xffffff,c1:0x8adfff,sw:0.4}); });
    const all=(q.tch||[]), step=Math.max(1,Math.ceil(all.length/(LOW?18:44))); all.forEach((x,i)=>{ if(i%step) return; const P=cellP(x.r,x.c), d=Math.hypot(P.x-mid.x,P.z-mid.z); after(CH+200+d*110,()=>{ try{ terrFx(x.k,P,0.9); }catch(e){ console.error('labfx combo',e); } }); });
    FX.n++; FX.lastCombo=q.id; return CH+2400; }
  // ためる: 2体それぞれの色 ＋ 金の稲妻でつながる
  charge(tyA,A,CH,S); charge(tyB,Bq,CH,S); ring(A,0xffe27a,1.2*S,0.2,CH,{op:0.7}); ring(Bq,0xffe27a,1.2*S,0.2,CH,{op:0.7});
  for(let i=0;i<3;i++) after(90+i*110,()=>bolt(V(A.x,A.y+0.7,A.z),V(Bq.x,Bq.y+0.7,Bq.z),i%2?TA.c2:0xffe27a,0.02,170,{n:8,jit:0.12}));
  if(has('dim')) dim(0.68,CH+2050);
  // 当たるマスの形(床の光)
  cells.forEach((p,i)=>after(CH-120+Math.min(260,i*12),()=>{ const P=cellP(p.r,p.c); ring(P,i%2?TA.c:TB.c,0.42,0.5,620,{op:0.55}); }));
  const part=(ty,T,T2,O,key,t0,second)=>{ const mot=MOT[key]||null; if(mot&&mot.pre){ try{ mot.pre(O,T,T2,S,CH); }catch(e){ console.error('labfx combo',e); } }
    hits.forEach((h,i)=>after(t0+i*80,()=>{ const P=cellP(h.r,h.c); let tr; const a=V(O.x,O.y+0.6,O.z); try{ if(mot&&mot.rel&&i<3){ glow(a,T.c2,1.4*S,220,{op:0.9}); tr=mot.rel(O,a,V(P.x,P.y+0.5,P.z),T,T2,S,P); } else tr=release(ty,O,P,S,false); }catch(e){ console.error('labfx combo',e); tr=200; }
      after(tr,()=>{ impact(ty,P,S,i===0&&second); if(mot&&mot.hit&&i<3){ try{ mot.hit(O,P,T,T2,S); }catch(e){ console.error('labfx combo',e); } } if(second) linger(ty,P,S); }); })); };
  part(tyA,TA,TB,A,F.m1,CH,false); part(tyB,TB,TA,Bq,F.m2,CH+300,true);
  const T1=CH+420;
  // 技ごとの見せ場
  if(has('sky')) after(T1,()=>{ const top=V(tgt.x+rnd(-0.8,0.8),tgt.y+11,tgt.z-0.4); bolt(top,V(tgt.x,tgt.y+0.05,tgt.z),TA.c2,0.04*S,420,{n:22,jit:0.03,branch:3}); bolt(top,V(tgt.x+0.2,tgt.y,tgt.z+0.1),TB.c,0.02*S,300,{n:16,jit:0.05,delay:90,branch:1}); flash(TB.fl,0.25,160); shake(0.35); });
  if(has('quake')) after(T1,()=>{ shake(0.55); ring(tgt,0xd8c8a8,0.3,3.2*S,700,{op:0.6}); decal(tgt,texCrack(),0x4a3a26,2.4*S,2200,{dark:true,op:0.7,hold:0.5}); });
  if(has('rings2')) for(const O of [A,Bq]) for(let j=0;j<3;j++) after(CH+j*150,()=>{ ring(O,j%2?TB.c:TA.c,0.3,3.4*S,760,{op:0.8}); });
  if(has('steam')) cells.forEach((p,i)=>after(T1+i*50,()=>{ const P=cellP(p.r,p.c); emit(520,LOW?120:70,()=>pt({x:P.x+rnd(-0.4,0.4),y:P.y+0.2,z:P.z+rnd(-0.4,0.4),vx:rnd(-0.3,0.3),vy:rnd(0.9,2.2),vz:rnd(-0.3,0.3),life:rnd(700,1300),s0:0.35*S,s1:1.1*S,c0:0xffffff,c1:0xb0b8c0,a:0.55})); }));
  if(has('linebeam')&&cells.length){ const lines=q.shape==='twin'?[A,Bq]:[A]; const far=cells.reduce((m,p)=>{ const P=cellP(p.r,p.c); return (!m||Math.hypot(P.x-A.x,P.z-A.z)>Math.hypot(m.x-A.x,m.z-A.z))?P:m; },null); const dx=far.x-A.x, dz=far.z-A.z; lines.forEach((O,j)=>after(CH+j*120,()=>{ const e=j?V(O.x+dx,O.y+0.5,O.z+dz):V(far.x,far.y+0.5,far.z); beam(V(O.x,O.y+0.5,O.z),e,j?TB.c:TA.c,0.2*S,620); beam(V(O.x,O.y+0.5,O.z),e,0xffffff,0.07*S,520); })); }
  if(has('crossbeam')) after(T1,()=>{ for(const [dx,dz] of [[1,0],[0,1]]){ beam2(V(tgt.x-dx*2.2,tgt.y+0.35,tgt.z-dz*2.2),V(tgt.x+dx*2.2,tgt.y+0.35,tgt.z+dz*2.2),dx?TA.c:TB.c,0.16*S,560); } pillar(tgt,0xffffff,0.28*S,3.4*S,520,{op:0.6}); });
  if(has('rainbow')&&cells.length){ const far=cellP(cells[cells.length-1].r,cells[cells.length-1].c); RAINBOW.forEach((col,j)=>after(CH-200+j*45,()=>{ const n=14; let prev=null; for(let i=0;i<=n;i++){ const k=i/n, p=V(A.x+(far.x-A.x)*k, A.y+0.3+Math.sin(k*Math.PI)*(2.2-j*0.13), A.z+(far.z-A.z)*k); if(prev) beam(prev,p,col,0.05,900); prev=p; } })); }
  if(has('chain')) hits.forEach((h,i)=>{ if(!i) return; after(T1+i*90,()=>{ const a=cellP(hits[i-1].r,hits[i-1].c), b=cellP(h.r,h.c); bolt(V(a.x,a.y+0.6,a.z),V(b.x,b.y+0.6,b.z),0xffe24a,0.03*S,260,{n:10,jit:0.14,branch:1}); }); });
  // 地割れ: 呼んだ子から 道すじのマスへ ひびが順に走り、そのあと 赤く光る(マグマは 地形の演出 lava がふき上げる)
  if(has('fissure')) cells.forEach((p,i)=>after(CH+i*70,()=>{ const P=cellP(p.r,p.c); decal(P,texCrack(),0x2a1608,1.9*S,2600,{dark:true,op:0.9,hold:0.7}); burst(V(P.x,P.y+0.15,P.z),10,{c0:0xd8c8a8,c1:0x504030,v0:1,v1:3,g:7,l0:300,l1:700,s0:0.1,s1:0.24,a:0.6}); shake(0.12); after(420,()=>{ decal(P,texCrack(),0xff6a10,1.9*S,1500,{op:0.95,hold:0.5}); glow(V(P.x,P.y+0.2,P.z),0xff5010,1.6*S,700,{op:0.6}); }); }));
  // 吹雪: 呼んだ子から 範囲へ 白い粒が流れる
  if(has('gale')&&cells.length) emit(1100,LOW?70:36,()=>{ const p=cells[(Math.random()*cells.length)|0], P=cellP(p.r,p.c); const dx=P.x-A.x, dz=P.z-A.z, d=Math.hypot(dx,dz)||1; pt({x:A.x+rnd(-0.6,0.6),y:A.y+rnd(0.3,1.6),z:A.z+rnd(-0.6,0.6),vx:dx/d*rnd(5,8),vy:rnd(-0.3,0.4),vz:dz/d*rnd(5,8),life:rnd(450,800),s0:0.12*S,s1:0.04,c0:0xffffff,c1:0x8adfff,sw:0.4}); });
  if(has('dawn')) after(T1,()=>{ for(const O of [A,Bq,tgt]){ pillar(O,0xfff2a0,0.4*S,4*S,900,{op:0.45}); burst(V(O.x,O.y+0.4,O.z),14,{c0:0xffffff,c1:0xd8ff8a,v0:0.5,v1:1.8,g:-0.6,l0:700,l1:1300,s0:0.08,s1:0.16}); } flash('#fffbe0',0.18,260); });
  // 変わった地形
  const ORB=T1+230, HIT=ORB+430; q.hitAt=HIT; comboOrbAt(ORB,A,Bq,tgt,TA,TB,HIT-ORB);
  after(HIT,()=>{ const c=V(tgt.x,tgt.y+0.8,tgt.z); glow(c,0xffffff,2.4,130,{op:0.9}); glow(c,TA.c3,5,520,{op:0.4}); glow(c,TB.c3,4.2,700,{op:0.4}); try{ if(FIN[F.f]) FIN[F.f](tgt,TA,TB,S); }catch(e){ console.error('labfx fin',e); } hits.forEach((h,i)=>{ const P=cellP(h.r,h.c); if(Math.hypot(P.x-tgt.x,P.z-tgt.z)<0.3) return; after(60+i*50,()=>{ pillar(P,i%2?TA.c:TB.c,0.45*S,3.2*S,560,{op:0.9}); ring(P,i%2?TB.c:TA.c,0.2,1.5*S,460); }); }); flash('#ffffff',0.3,150); shake(0.85); stopMs(90); });
  const T2=HIT+260; (q.tch||[]).slice(0,LOW?12:30).forEach((x,i)=>after(T2+Math.min(500,i*45),()=>{ try{ terrFx(x.k,cellP(x.r,x.c),S); }catch(e){ console.error('labfx combo',e); } }));
  // 動かされた子(投げ・おしだし・すべり)の道すじ
  (q.mv||[]).forEach(m=>after(T1+120,()=>{ const a=cellP(m.from.r,m.from.c), b=cellP(m.to.r,m.to.c); beam(V(a.x,a.y+0.4,a.z),V(b.x,b.y+0.4,b.z),0xffffff,0.06,420); ring(b,0xffffff,0.1,0.9,420,{op:0.7}); }));
  FX.n++; FX.lastCombo=q.id;
  return T2+900; };

// ---------------------------------------------------------------- 進化・融合(battle.js の演出に、光の柱と回りこむカメラを足す)
FX.evolve=function(r,c,o){ if(!root) return; const P=cellP(r,c); const gold=o&&o.clutch?0xffa050:0xfff0a0;
  /* 2026-12-21 進化の光に その子のタイプの演出を足す(前は どの子も同じ金色だけ): 進化先(o.to)か そのマスの子のタイプ(2つめも) */
  let ty=null, ty2=null; try{ const u=B.unitAt?B.unitAt(r,c):null; const m=B.MID?B.MID((o&&o.to)||(u&&u.mid)):null; if(m){ if(TY[m.type]) ty=m.type; if(TY[m.type2]&&m.type2!==ty) ty2=m.type2; } }catch(e){}
  if(ty){ const T=TY[ty]; charge(ty,P,1000,1.15); pillar(P,T.c,0.3,7,1700,{op:0.4,rise:0.3,delay:120}); after(1050,()=>{ impact2(ty,P,1.3); if(ty2) after(140,()=>impact2(ty2,P,1.1)); linger(ty,P,1.1); for(let i=0;i<2;i++) ring(P,i&&ty2?TY[ty2].c:T.c,0.3,2.6+i*0.9,760,{delay:120+i*140,op:0.8}); }); }
  /* 2026-12-19 カメラは まわりこまない(オーナー「勝手にアップにするのやめて」) */
  pillar(P,gold,0.4,9,1900,{op:0.55,rise:0.3,widen:0.2}); for(let i=0;i<3;i++) ring(P,gold,0.2,1.8+i*0.5,800,{delay:i*260,op:0.8});
  emit(1200,14,k=>{ const a=k*20, rr=1.2-0.9*k; pt({x:P.x+Math.cos(a)*rr,y:P.y+0.1+k*2.2,z:P.z+Math.sin(a)*rr,vx:-Math.sin(a)*1.5,vy:1.4,vz:Math.cos(a)*1.5,life:520,s0:0.18,s1:0.03,c0:0xffffff,c1:gold,drag:1}); });
  after(1050,()=>{ const c0=V(P.x,P.y+0.8,P.z); glow(c0,0xffffff,1.5,260,{op:1}); glow(c0,gold,3.4,520,{op:0.4}); flash('#fff6c8',0.3,140); ring(P,0xffffff,0.3,3.6,700); pillar(P,gold,0.5,11,700,{op:0.7,widen:0.1}); burst(c0,90,{c0:0xffffff,c1:gold,v0:2,v1:7,drag:1.4,g:1,l0:600,l1:1400,s0:0.1,s1:0.24}); shake(0.3);
    emit(1400,40,()=>pt({x:P.x+rnd(-1.2,1.2),y:P.y+rnd(2,3.4),z:P.z+rnd(-1.2,1.2),vy:-1,life:1200,s0:0.1,s1:0.03,c0:0xffffff,c1:gold,sw:0.4})); }); };
FX.fusion=function(r,c,ca,cb,o){ const ent=(o&&(ENTRY[+o.mid]||FUSE2[+o.mid]))||null, on3d=!!root&&!(o&&o.flat);   /* 2026-12-21 o={mid,land}: 特別な登場のある子は、1つになった光が弾けるかわりに 隕石の登場へ。12-23 o.flat=2Dの盤から(場面だけ出す)・o.info=場面に出す名前や絵 */
  if(ent){ let ok=false; const P0=on3d?cellP(r,c):null; try{ ok=!!cineStart(o,()=>{ if(P0&&root){ try{ if(ent==='meteor') meteorLand(P0); else fuseLand(P0,(o.info&&o.info.tys||[])[0],(o.info&&o.info.tys||[])[1]); }catch(e){ console.error('labfx land',e); } } if(o.land) o.land(); }); }catch(e){ console.error('labfx cine',e); } if(!ok&&o.land){ try{ o.land(); }catch(e){} } }
  if(!on3d) return; const P=cellP(r,c), c0=V(P.x,P.y+0.8,P.z); const A=ca||0x60b0ff, Bc=cb||0xff80c0;
  /* 2026-12-19 カメラは まわりこまない(オーナー「勝手にアップにするのやめて」) */
  emit(700,12,k=>{ for(const [col,ph] of [[A,0],[Bc,Math.PI]]){ const a=k*14+ph, rr=2.0*(1-k)+0.15; pt({x:P.x+Math.cos(a)*rr,y:P.y+0.3+k*0.9,z:P.z+Math.sin(a)*rr,vx:-Math.sin(a)*1.2,vz:Math.cos(a)*1.2,life:480,s0:0.3,s1:0.04,c0:0xffffff,c1:col,drag:1}); } });
  ring(P,A,2.4,0.2,700,{op:0.8}); ring(P,Bc,1.8,0.2,700,{op:0.8,delay:80}); dome(c0,0xffffff,1.2,700,{implode:true,op:0.7});
  if(ent) return;
  after(720,()=>{ glow(c0,0xffffff,1.6,260,{op:1}); glow(c0,A,3.4,520,{op:0.4}); flash('#ffffff',0.3,140); pillar(P,A,0.4,9,900,{op:0.6}); pillar(V(P.x+0.15,P.y,P.z),Bc,0.3,11,900,{op:0.6}); ring(P,0xffffff,0.3,4,800); ring(P,A,0.3,3,900,{delay:120}); ring(P,Bc,0.3,2.4,900,{delay:240});
    burst(c0,60,{c0:0xffffff,c1:A,v0:2,v1:7,drag:1.3,l0:600,l1:1300,s0:0.12,s1:0.26}); burst(c0,60,{c0:0xffffff,c1:Bc,v0:2,v1:7,drag:1.3,l0:600,l1:1300,s0:0.12,s1:0.26}); shake(0.4); stopMs(70);
    emit(1500,36,()=>pt({x:P.x+rnd(-1.4,1.4),y:P.y+rnd(2,3.6),z:P.z+rnd(-1.4,1.4),vy:-1,life:1300,s0:0.1,s1:0.03,c0:0xffffff,c1:Math.random()<0.5?A:Bc,sw:0.4})); }); };

// ---------------------------------------------------------------- 特別な登場: 隕石(2026-12-21 オーナー「ファイアレクスの融合エフェクト。宇宙までいって、隕石のようにまた参上する」)
//   2026-12-23 オーナー「ファイアレクスの融合演出しょぼすぎ」: 盤の上の小さな光をやめて、画面いっぱいの場面(cine)にした。アニメ(Terion-Battle-v4.mp4 の 51〜66秒)と同じ流れ:
//   ① 2体が オレンジと水色の光になる → 光の柱で空へ ② 雲の上へ のぼる2本の光 ③ 宇宙(星・地球のふち・朝日)で 2つの光が まわりあい、正面からぶつかる ④ 白い玉 → ファイアレクスの姿 → 炎をまとう
//   ⑤ 火の玉になって地球へ ⑥ 空から ななめに落ちてくる隕石 → そのマスに当たる(白い光・ゆれ・火の輪・土けむり) ⑦ 名前の帯(名前・融合！・必殺技の名前とよみがな)
//   場面は three.js を使わない 2D の絵(canvas 1枚)を 画面の上に重ねるだけ。3Dの場でも 2Dの盤でも同じに出る。3Dのカメラは動かさない(オーナー12/19「勝手にアップにするのやめて」。ゆらすのは 重ねた絵と盤の絵の要素だけ)。
//   2回目からは 画面を押すと 着地まで とばせる。
const ENTRY={ 2079:'meteor' };   // 融合の子の id → 登場の型
FX.ENTRY=ENTRY;
const CT={ rise:900, space:1500, clash:2900, born:3250, dive:4050, sky:4500, hit:5200, name:5350, out:6800, end:7150 };   // 場面の切りかわる時刻(ms)。hit=マスに当たる時(battle.js が ここで姿を出す)
FX.CT=CT; FX.cineOn=false; FX.cineMan=false;   // cineMan=確認用: 時計を止めて FX.cineStep(ms) で進める
FX.fusionEntry=function(mid){ return ENTRY[+mid]==='meteor'?CT.hit:(FUSE2[+mid]?CT2.hit:0); };   // 戻り値=始まりから地面に当たるまでのms(0=ふつうの登場)
function sfx(k){ try{ if(B.sfx) B.sfx(k); }catch(e){} }
// 3Dの場: 当たったマスの演出(白い光 → 火柱・三重の衝撃波・割れ目とこげ・岩のかけら・土けむりの輪・火の粉)
function meteorLand(P){ const FI=TY['炎'], DR=TY['竜'], c=V(P.x,P.y+0.6,P.z); glow(c,0xffffff,5.5,260,{op:1}); glow(c,FI.c2,8,520,{op:0.5});
  impact('炎',P,1.5,true); impact2('竜',P,1.4); for(let i=0;i<3;i++) ring(P,i===1?DR.c:(i?FI.c:0xffffff),0.4,4.2+i*1.5,820+i*140,{delay:i*110,op:0.9}); pillar(P,FI.c2,0.9,7,700,{op:0.85,widen:0.5});
  decal(P,texCrack(),FI.c,4.4,3000,{hold:0.35,op:0.95,grow:true}); decal(P,texScorch(),0x000000,3.8,4200,{dark:true,op:0.9,hold:0.6}); spikes(P,12,0x6a4a34,0.9,1700,{w:0.24,r:1.25,glow:0.3});
  burst(c,60,{c0:0xffe0a0,c1:0x5a3020,v0:3,v1:9,e0:0.3,e1:1.4,g:11,l0:600,l1:1300,s0:0.14,s1:0.3,se:0.08});
  for(let i=0;i<cnt(44);i++){ const a=i/44*6.283, sp=rnd(3.5,6); pt({x:P.x+Math.cos(a)*0.5,y:P.y+0.2,z:P.z+Math.sin(a)*0.5,vx:Math.cos(a)*sp,vy:rnd(0.2,1.2),vz:Math.sin(a)*sp,life:rnd(700,1300),drag:2.2,s0:0.5,s1:1.3,c0:0xf0dcb8,c1:0x6a5038,a:0.42}); }
  linger('炎',P,1.5); emit(1700,50,()=>pt({x:P.x+rnd(-1.8,1.8),y:P.y+rnd(2.2,3.8),z:P.z+rnd(-1.8,1.8),vy:-1.1,life:1300,s0:0.11,s1:0.03,c0:0xffffff,c1:Math.random()<0.7?FI.c:DR.c,sw:0.5})); }

// ---- 場面の部品(2Dの絵)
let CINE=null;
const C_OR='255,140,30', C_YE='255,226,120', C_RD='255,64,20', C_CY='70,212,255', C_WH='255,255,255', C_DU='222,198,160';
const clamp01=v=>v<0?0:(v>1?1:v), hsh=(i,k)=>{ const v=Math.sin(i*127.1+k*311.7)*43758.5453; return v-Math.floor(v); }, lerp=(a,b,k)=>a+(b-a)*k;
const cImg={};   // 絵(url → {im,ok,sil})
function cLoad(url){ if(!url) return null; if(cImg[url]) return cImg[url]; const o=cImg[url]={im:new Image(),ok:false,sil:{}}; o.im.onload=()=>{ o.ok=true; }; o.im.src=url; return o; }
function cSil(o,col){ if(!o||!o.ok) return null; if(o.sil[col]) return o.sil[col]; const c=document.createElement('canvas'); c.width=o.im.naturalWidth; c.height=o.im.naturalHeight; const x=c.getContext('2d'); x.drawImage(o.im,0,0); x.globalCompositeOperation='source-in'; x.fillStyle=col; x.fillRect(0,0,c.width,c.height); return (o.sil[col]=c); }
const cG={};
function cGlow(rgb){ if(cG[rgb]) return cG[rgb]; const c=document.createElement('canvas'); c.width=c.height=96; const x=c.getContext('2d'); const g=x.createRadialGradient(48,48,0,48,48,48); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(0.16,'rgba('+rgb+',0.92)'); g.addColorStop(0.48,'rgba('+rgb+',0.3)'); g.addColorStop(1,'rgba('+rgb+',0)'); x.fillStyle=g; x.fillRect(0,0,96,96); return (cG[rgb]=c); }
function cPuff(){ if(cG.puff) return cG.puff; const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d'); const g=x.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,'rgba('+C_DU+',0.95)'); g.addColorStop(0.55,'rgba('+C_DU+',0.6)'); g.addColorStop(1,'rgba('+C_DU+',0)'); x.fillStyle=g; x.fillRect(0,0,64,64); return (cG.puff=c); }
function gl(x,px,py,size,rgb,al){ if(al<=0.003||size<=0.5) return; x.globalAlpha=al>1?1:al; x.drawImage(cGlow(rgb),px-size/2,py-size/2,size,size); }
// 絵を1枚(中心 px,py・大きさ s・向き rot・flip=左右を返す)。sil=色でぬりつぶした形
function art(x,o,px,py,s,rot,flip,al,sil){ if(!o||!o.ok||al<=0.003) return; const im=sil?cSil(o,sil):o.im; if(!im) return; x.save(); x.translate(px,py); if(rot) x.rotate(rot); if(flip) x.scale(-1,1); x.globalAlpha=al>1?1:al; x.drawImage(im,-s/2,-s/2,s,s); x.restore(); }
// 宇宙の絵(星・地球のふち)を1枚に作っておく
function mkSpace(W,H,q){ const c=document.createElement('canvas'); c.width=Math.round(W*q); c.height=Math.round(H*q); const x=c.getContext('2d'); x.scale(q,q); const M=Math.max(W,H);
  const g=x.createLinearGradient(0,0,W*0.3,H); g.addColorStop(0,'#02051a'); g.addColorStop(0.6,'#061242'); g.addColorStop(1,'#0b2270'); x.fillStyle=g; x.fillRect(0,0,W,H);
  const ns=Math.min(260,Math.round(W*H/2200)); for(let i=0;i<ns;i++){ const sx=rnd(0,W), sy=rnd(0,H), big=Math.random()<0.07, r=big?rnd(1.3,2.2):rnd(0.4,1.1); x.fillStyle='rgba(255,'+(rnd(228,255)|0)+','+(rnd(205,255)|0)+','+rnd(0.45,1).toFixed(2)+')'; x.beginPath(); x.arc(sx,sy,r,0,6.283); x.fill(); if(big){ x.strokeStyle='rgba(255,255,255,0.45)'; x.lineWidth=0.7; x.beginPath(); x.moveTo(sx-7,sy); x.lineTo(sx+7,sy); x.moveTo(sx,sy-7); x.lineTo(sx,sy+7); x.stroke(); } }
  const R=M*1.25, ex=W*0.8, ey=H*0.6+R, sa=-Math.PI/2+0.1, sx=ex+Math.cos(sa)*R, sy=ey+Math.sin(sa)*R;
  const at=x.createRadialGradient(ex,ey,R-3,ex,ey,R+M*0.075); at.addColorStop(0,'rgba(190,232,255,0.98)'); at.addColorStop(0.22,'rgba(80,160,255,0.5)'); at.addColorStop(1,'rgba(40,90,230,0)'); x.fillStyle=at; x.fillRect(0,0,W,H);
  x.save(); x.beginPath(); x.arc(ex,ey,R,0,6.283); x.clip(); const eg=x.createRadialGradient(sx,sy,M*0.02,sx,sy+M*0.2,M*1.1); eg.addColorStop(0,'#6cb8ff'); eg.addColorStop(0.3,'#2a74e0'); eg.addColorStop(0.7,'#0e3796'); eg.addColorStop(1,'#061850'); x.fillStyle=eg; x.fillRect(0,0,W,H);
  const A0=-Math.PI/2-0.85, A1=-Math.PI/2+0.4;
  for(let i=0;i<16;i++){ const a=rnd(A0,A1), rr=R-rnd(M*0.03,M*0.42); x.fillStyle=(i%3?'rgba(64,158,92,':'rgba(170,150,96,')+rnd(0.35,0.6).toFixed(2)+')'; x.beginPath(); x.ellipse(ex+Math.cos(a)*rr,ey+Math.sin(a)*rr,rnd(M*0.02,M*0.06),rnd(M*0.008,M*0.024),a+1.57+rnd(-0.5,0.5),0,6.283); x.fill(); }
  x.lineCap='round'; for(let i=0;i<9;i++){ const a=rnd(A0,A1), rr=R-rnd(M*0.02,M*0.4), px=ex+Math.cos(a)*rr, py=ey+Math.sin(a)*rr, cr=rnd(M*0.03,M*0.09), a0=rnd(0,6.28); x.strokeStyle='rgba(255,255,255,'+rnd(0.25,0.5).toFixed(2)+')'; x.lineWidth=rnd(M*0.006,M*0.016); x.beginPath(); x.arc(px,py,cr,a0,a0+rnd(2,4)); x.stroke(); x.lineWidth*=0.6; x.beginPath(); x.arc(px,py,cr*0.55,a0+1,a0+rnd(3,5)); x.stroke(); }
  for(let i=0;i<110;i++){ const a=rnd(A0,A1), rr=R-rnd(4,M*0.46); x.fillStyle='rgba(255,255,255,'+rnd(0.22,0.8).toFixed(2)+')'; x.beginPath(); x.ellipse(ex+Math.cos(a)*rr,ey+Math.sin(a)*rr,rnd(M*0.01,M*0.045),rnd(M*0.004,M*0.012),a+1.57+rnd(-0.35,0.35),0,6.283); x.fill(); }
  const sh=x.createLinearGradient(0,0,W,0); sh.addColorStop(0,'rgba(2,6,30,0.6)'); sh.addColorStop(0.6,'rgba(2,6,30,0)'); x.fillStyle=sh; x.fillRect(0,0,W,H); x.restore();
  x.strokeStyle='rgba(210,242,255,0.9)'; x.lineWidth=1.6; x.beginPath(); x.arc(ex,ey,R-0.5,A0-0.2,A1+0.2); x.stroke();
  return {c,sx,sy,ex,ey,R}; }
function mkCloud(){ const c=document.createElement('canvas'); c.width=256; c.height=128; const x=c.getContext('2d'); const pf=[[58,84,34],[98,62,44],[146,58,48],[190,80,36],[124,90,40],[82,96,28],[170,96,30],[214,98,22],[40,100,20]];
  for(const [px,py,r] of pf){ const g=x.createRadialGradient(px,py-r*0.25,r*0.1,px,py,r); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(0.7,'rgba(246,250,255,0.92)'); g.addColorStop(1,'rgba(226,238,255,0)'); x.fillStyle=g; x.beginPath(); x.arc(px,py,r,0,6.283); x.fill(); }
  x.globalCompositeOperation='source-atop'; const g=x.createLinearGradient(0,40,0,128); g.addColorStop(0,'rgba(150,180,235,0)'); g.addColorStop(1,'rgba(150,180,235,0.55)'); x.fillStyle=g; x.fillRect(0,0,256,128); return c; }
// 粒(場面の中の火の粉・土けむり)
function cp(C,o){ if(C.pt.length>=C.maxP) return; o.age=0; C.pt.push(o); }
function cpTick(C,dt){ const x=C.x, s=dt/1000, P=C.pt; for(let i=P.length-1;i>=0;i--){ const p=P[i]; p.age+=dt; if(p.age>=p.life){ P[i]=P[P.length-1]; P.pop(); continue; } const d=Math.max(0,1-(p.drag||0)*s); p.vx*=d; p.vy=p.vy*d+(p.g||0)*s; p.x+=p.vx*s; p.y+=p.vy*s; }
  x.globalCompositeOperation='source-over'; const pf=cPuff(); for(const p of P){ if(p.sh){ shp(x,p,p.age/p.life); continue; } if(!p.n) continue; const k=p.age/p.life, sz=lerp(p.s0,p.s1,k); x.globalAlpha=(p.a||1)*(k<0.15?k/0.15:1-(k-0.15)/0.85); x.drawImage(pf,p.x-sz/2,p.y-sz/2,sz,sz); }
  x.globalCompositeOperation='lighter'; for(const p of P){ if(p.n||p.sh) continue; const k=p.age/p.life; gl(x,p.x,p.y,lerp(p.s0,p.s1,k),p.c,(p.a||1)*(k<0.1?k/0.1:1-(k-0.1)/0.9)); } x.globalAlpha=1; x.globalCompositeOperation='source-over'; }
function cSpark(C,px,py,n,c,v0,v1,o){ o=o||{}; for(let i=0;i<n;i++){ const a=o.a0!=null?rnd(o.a0,o.a1):rnd(0,6.283), sp=rnd(v0,v1)*C.u; cp(C,{x:px,y:py,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*(o.fy||1),life:rnd(o.l0||350,o.l1||800),s0:(o.s0||0.03)*C.u,s1:(o.s1||0.006)*C.u,c:Array.isArray(c)?c[i%c.length]:c,drag:o.drag||1.4,g:(o.g||0)*C.u}); } }
// 空(青空と雲)
function drawSky(C,al,scroll){ const x=C.x, W=C.W, H=C.H; x.globalAlpha=al; const g=x.createLinearGradient(0,0,0,H); g.addColorStop(0,'#1a4fd0'); g.addColorStop(0.55,'#4e8ff0'); g.addColorStop(1,'#a6d2ff'); x.fillStyle=g; x.fillRect(-40,-40,W+80,H+80);
  const n=C.low?8:12, span=H*1.5; for(let i=0;i<n;i++){ const sc=(0.5+hsh(i,1)*1.1)*C.u/256*0.9, cw=256*sc, ch=128*sc; const px=hsh(i,2)*(W+cw)-cw, py=((hsh(i,3)*span+scroll*(0.5+hsh(i,1)))%span+span)%span-ch-H*0.1; x.globalAlpha=al*(0.75+0.25*hsh(i,4)); x.drawImage(C.cloud,px,py,cw,ch); } x.globalAlpha=1; }
// 宇宙(星・地球・朝日)。zoom=地球へ寄る
function drawSpace(C,al,zoom){ const x=C.x, W=C.W, H=C.H, S=C.space, t=C.t; x.save(); if(zoom&&zoom!==1){ x.translate(W*0.82,H*0.66); x.scale(zoom,zoom); x.translate(-W*0.82,-H*0.66); } x.globalAlpha=al; x.drawImage(S.c,-1,-1,W+2,H+2);
  x.globalCompositeOperation='lighter'; const pu=1+0.06*Math.sin(t*0.006), u=C.u; gl(x,S.sx,S.sy,u*1.25*pu,C_OR,0.32*al); gl(x,S.sx,S.sy,u*0.6*pu,C_YE,0.8*al); gl(x,S.sx,S.sy,u*0.22,C_WH,al);
  x.strokeStyle='rgba(255,236,190,'+(0.4*al).toFixed(3)+')'; x.lineWidth=Math.max(1,u*0.004); x.beginPath(); for(let i=0;i<12;i++){ const a=i/12*6.283+t*0.00012, l=u*(0.16+0.2*hsh(i,7))*pu; x.moveTo(S.sx+Math.cos(a)*u*0.03,S.sy+Math.sin(a)*u*0.03); x.lineTo(S.sx+Math.cos(a)*l,S.sy+Math.sin(a)*l); } x.stroke(); x.restore(); x.globalAlpha=1; x.globalCompositeOperation='source-over'; }
// 先の太い光の帯(a=根もと・b=先。w0・w1=はば)
function streak(x,ax,ay,bx,by,w0,w1,rgb,al){ const dx=bx-ax, dy=by-ay, L=Math.hypot(dx,dy)||1, nx=-dy/L, ny=dx/L; const g=x.createLinearGradient(ax,ay,bx,by); g.addColorStop(0,'rgba('+rgb+',0)'); g.addColorStop(0.25,'rgba('+rgb+','+(0.45*al).toFixed(3)+')'); g.addColorStop(1,'rgba('+rgb+','+al.toFixed(3)+')'); x.fillStyle=g; x.globalAlpha=1;
  x.beginPath(); x.moveTo(ax+nx*w0,ay+ny*w0); x.lineTo(bx+nx*w1,by+ny*w1); x.lineTo(bx-nx*w1,by-ny*w1); x.lineTo(ax-nx*w0,ay-ny*w0); x.closePath(); x.fill(); }
// 尾(通った所を つないだ帯。先ほど太く明るい)
function trail(x,T,now,life,wid,rgb){ const n=T.length; if(n<2) return; x.lineCap='round'; for(let i=n-1;i>0;i-=2){ const k=1-(now-T[i].t)/life; if(k>0) gl(x,T[i].x,T[i].y,wid*2.6*k,rgb,0.3*k); } x.globalAlpha=1; for(let pass=0;pass<2;pass++){ for(let i=1;i<n;i++){ const k=1-(now-T[i].t)/life; if(k<=0) continue; x.strokeStyle=pass?'rgba(255,255,255,'+(0.85*k*k).toFixed(3)+')':'rgba('+rgb+','+(0.55*k).toFixed(3)+')'; x.lineWidth=Math.max(0.5,wid*(pass?0.3:1)*k); x.beginPath(); x.moveTo(T[i-1].x,T[i-1].y); x.lineTo(T[i].x,T[i].y); x.stroke(); } } }
// 炎の尾(頭 hx,hy から 向き(dx,dy)の逆へ のびる。ゆらぐ)
function flame(x,hx,hy,dx,dy,len,wid,t,al){ const nx=-dy, ny=dx, N=13;   // やわらかい光の玉を 尾にそって ならべる(角のある形にしない)。x は lighter のまま呼ぶ
  for(let i=N;i>=0;i--){ const k=i/N, kk=Math.pow(k,1.25), off=Math.sin(t*0.02+i*1.1)*wid*0.5*k, px=hx-dx*len*kk+nx*off, py=hy-dy*len*kk+ny*off, sz=wid*3.4*(1-0.7*k)*(1+0.16*Math.sin(t*0.031+i*2.3));
    gl(x,px,py,sz*1.6,C_RD,al*0.5*(1-k*0.8)); gl(x,px,py,sz*1.15,C_OR,al*0.75*(1-k)); if(k<0.6) gl(x,px,py,sz*0.75,C_YE,al*(1-k/0.6)); } gl(x,hx,hy,wid*2.2,C_WH,al); x.globalAlpha=1; }
function cineCss(){ if(document.getElementById('fuseCineCss')) return; const s=document.createElement('style'); s.id='fuseCineCss'; s.textContent=
  '#fuseCine{position:fixed;inset:0;z-index:9990;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}'+
  '#fuseCine canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block}'+
  '#fuseCine .fcBar{position:absolute;left:-40px;right:-40px;background:#000;transition:transform .3s ease-out}'+
  '#fuseCine .fcSkip{position:absolute;right:14px;bottom:8px;color:#fff;opacity:.75;font-weight:800;font-size:13px;letter-spacing:.08em;pointer-events:none}'+
  '#fuseCine .fcN{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center;pointer-events:none;transition:opacity .3s ease-in;transform:translateY(-50%)}'+
  '#fuseCine .fcBand{position:relative;width:118%;margin:0 -9%;padding:.5em 0 .62em;text-align:center;background:linear-gradient(90deg,rgba(70,6,0,0),rgba(120,14,0,.93) 16%,rgba(206,52,6,.96) 50%,rgba(120,14,0,.93) 84%,rgba(70,6,0,0));box-shadow:0 -3px 0 -1px #ffd36a,0 3px 0 -1px #ffd36a,0 0 34px rgba(255,110,20,.55);transform:skewY(-3deg);animation:fcIn .34s cubic-bezier(.2,1.5,.4,1) both}'+
  '#fuseCine .fcSub{display:inline-block;margin-bottom:.35em;padding:.08em .9em .12em;border-radius:99px;background:#1a0a04;border:2px solid #ffd36a;color:#ffe9a8;font-weight:900;font-size:clamp(13px,3.6vmin,26px);letter-spacing:.2em;text-indent:.2em;animation:fcPop .3s .08s cubic-bezier(.2,1.6,.4,1) both}'+
  '#fuseCine .fcName{display:block;font-weight:900;font-size:clamp(34px,11vmin,96px);line-height:1.05;letter-spacing:.08em;text-indent:.08em;color:#fff;-webkit-text-stroke:.035em #5a0c00;paint-order:stroke fill;text-shadow:0 .05em 0 #5a0c00,0 0 .22em #ff8a1a,0 0 .5em #ff4a10;animation:fcPop .36s .1s cubic-bezier(.2,1.6,.4,1) both}'+
  '#fuseCine .fcMv{display:block;margin-top:.5em;font-weight:900;font-size:clamp(16px,4.6vmin,38px);line-height:1.9;color:#ffe9a8;letter-spacing:.14em;text-shadow:0 .06em 0 #3a0800,0 0 .4em #ff5a10;animation:fcPop .3s .3s cubic-bezier(.2,1.6,.4,1) both}'+
  '#fuseCine .fcMv rt{font-size:.46em;font-weight:800;letter-spacing:.04em;color:#fff}'+
  '#fuseCine.f2 .fcBand{background:linear-gradient(90deg,rgba(var(--f0),0),rgba(14,12,34,.9) 14%,rgba(var(--f0),.9) 38%,rgba(var(--f1),.9) 62%,rgba(14,12,34,.9) 86%,rgba(var(--f1),0));box-shadow:0 -3px 0 -1px #fff2c0,0 3px 0 -1px #fff2c0,0 0 34px rgba(var(--f0),.6)}#fuseCine.f2 .fcSub{background:#12102a}#fuseCine.f2 .fcName{-webkit-text-stroke-color:#14102c;text-shadow:0 .05em 0 #14102c,0 0 .22em rgba(var(--f0),.9),0 0 .5em rgba(var(--f1),.9)}#fuseCine.f2 .fcMv{text-shadow:0 .06em 0 #14102c,0 0 .3em #14102c}'+
  '@keyframes fcIn{from{transform:skewY(-3deg) scaleY(0);opacity:0}to{transform:skewY(-3deg) scaleY(1);opacity:1}}@keyframes fcPop{from{transform:scale(2.2);opacity:0}to{transform:scale(1);opacity:1}}';
  document.head.appendChild(s); }
// ---- 場面を始める。o={mid,info:{name,sub,move,img,mats,px(),sfx(k),motion,cv}}・onHit=マスに当たった時に1回だけ呼ぶ
function cineStart(o,onHit){ if(CINE) cineKill(); const I=o.info||{}; cineCss(); const W=window.innerWidth, H=window.innerHeight, port=H>W; const low=LOW||Math.min(W,H)<520||/iPhone|iPad|Android/i.test(navigator.userAgent);
  let R=Math.min(window.devicePixelRatio||1,low?1.5:2); while(W*H*R*R>2.3e6&&R>1) R-=0.25;
  const el=document.createElement('div'); el.id='fuseCine'; const cv=document.createElement('canvas'); cv.width=Math.round(W*R); cv.height=Math.round(H*R); el.appendChild(cv);
  const bar=Math.round(port?H*0.13:H*0.1), bars=[0,1].map(i=>{ const b=document.createElement('div'); b.className='fcBar'; b.style.height=(bar+40)+'px'; b.style[i?'bottom':'top']='-40px'; b.style.transform='translateY('+(i?100:-100)+'%)'; el.appendChild(b); return b; });
  let seen=false; try{ seen=!!localStorage.getItem('w2_cine_'+o.mid); }catch(e){} if(FX.cineSkip!=null) seen=!!FX.cineSkip;
  if(seen){ const s=document.createElement('div'); s.className='fcSkip'; s.textContent='スキップ ▶▶'; el.appendChild(s); }
  document.body.appendChild(el); void el.offsetWidth; bars.forEach(b=>{ b.style.transform='translateY(0)'; });
  const u=Math.min(W,(H-2*bar)*1.35);
  const C=CINE={ el,cv,bars,x:cv.getContext('2d'),W,H,R,bar,port,low,u,t:0,last:0,pt:[],maxP:low?150:280,I,o,onHit,hit:false,seen,sh:0,wf:0,motion:I.motion!==false,
    A:cLoad(I.mats&&I.mats[0]), B:cLoad(I.mats&&I.mats[1]), F:cLoad(I.img), space:ENTRY[+o.mid]?mkSpace(W,H,Math.min(R,1.5)):null, cloud:ENTRY[+o.mid]?mkCloud():null, tr:[[],[],[]], tx:W/2, ty:H*0.56, cvT:null, ct:CT };
  const f2=!ENTRY[+o.mid]&&FUSE2[+o.mid]; if(f2){ const q=f2.split(' '), ty=(I.tys&&I.tys.length?I.tys:['光','光']); C.ct=CT2; C.f2=1; C.st=q[0]; C.ar=q[1]; C.P=ty.map(k=>CR[k]||CR['光']); C.P2=ty.slice().sort((a,b)=>'炎雷氷闇光水風森竜地'.indexOf(a)-'炎雷氷闇光水風森竜地'.indexOf(b)).map(k=>CR[k]||CR['光']); C.pd=C.P2[0]; C.N=ty.length; C.mt=ty.map((k,i)=>cLoad(I.mats&&I.mats[i])); C.cx=W/2; C.cy=H*(C.st==='volcano'?0.5:0.48); C.dir=(+o.mid)%2?-1:1; C.bg=mkStage(C.st,W,H,Math.min(R,1.25),{2085:'炎',2087:'雷',2056:'氷',2013:'地'}[+o.mid]); el.style.setProperty('--f0',C.P[0][0]); el.style.setProperty('--f1',C.P[C.N-1][0]); el.classList.add('f2'); }
  FX.cineOn=true; FX.cineN=(FX.cineN||0)+1;
  el.addEventListener('pointerdown',e=>{ e.preventDefault(); e.stopPropagation(); if(C.seen&&!C.hit&&CINE===C) C.t=Math.max(C.t,C.ct.hit-1); });
  for(const k of ['click','touchstart','mousedown']) el.addEventListener(k,e=>{ e.stopPropagation(); if(k!=='click'&&e.cancelable) e.preventDefault(); },{passive:false});
  requestAnimationFrame(cineFrame); return C; }
function cineFrame(rt){ const C=CINE; if(!C) return; if(!FX.cineMan){ const dt=Math.min(80,C.last?rt-C.last:16)*(FX.rate||1); cineAdv(dt); } C.last=rt; if(CINE) requestAnimationFrame(cineFrame); }
function cineAdv(dt){ const C=CINE; if(!C) return; try{ while(dt>0.01&&CINE===C){ const d=Math.min(dt,34); dt-=d; const t0=C.t; C.t+=d; (C.f2?cine2Events:cineEvents)(C,t0,C.t); (C.f2?cine2Draw:cineDraw)(C,d); if(C.t>=C.ct.end){ cineKill(); return; } } }catch(e){ console.error('labfx cine',e); cineKill(); } }   /* 長いコマは 34ms ずつに分けて進める(尾が とぎれない) */
FX.cineStep=function(ms){ cineAdv(ms); return CINE?CINE.t:-1; };
FX.cineTest=function(o){ o=o||{}; return !!cineStart({mid:o.mid||2079,info:o},o.onHit||null); };   // 確認用: 場面だけを出す
function cinePx(C){ try{ const p=C.I.px&&C.I.px(); if(p&&isFinite(p[0])&&isFinite(p[1])){ C.tx=Math.max(C.W*0.08,Math.min(C.W*0.92,p[0])); C.ty=Math.max(C.bar+C.u*0.1,Math.min(C.H-C.bar-C.u*0.05,p[1])); } }catch(e){} }
function cineHit(C){ if(C.hit) return; C.hit=true; C.el.style.pointerEvents='none'; const sk=C.el.querySelector('.fcSkip'); if(sk) sk.remove(); try{ localStorage.setItem('w2_cine_'+C.o.mid,'1'); }catch(e){} cinePx(C);
  try{ if(C.onHit) C.onHit(); }catch(e){ console.error('labfx cine hit',e); } }
function cineKill(){ const C=CINE; if(!C) return; CINE=null; FX.cineOn=false; if(!C.hit) cineHit(C); try{ if(C.I.cv&&C.cvT!=null) C.I.cv.style.transform=C.cvT; }catch(e){} try{ C.el.remove(); }catch(e){} }
function cSfx(C,k){ try{ if(C.I.sfx) C.I.sfx(k); else sfx(k); }catch(e){} }
function cineName(C){ const I=C.I; if(!I.name) return; const d=document.createElement('div'); d.className='fcN'; const up=C.ty>C.H*0.52; d.style.top=(up?C.bar+(C.H-2*C.bar)*0.27:C.H-C.bar-(C.H-2*C.bar)*0.27)+'px';
  const b=document.createElement('div'); b.className='fcBand'; const s=document.createElement('span'); s.className='fcSub'; s.textContent=I.sub||'融合！'; const n=document.createElement('span'); n.className='fcName'; n.textContent=I.name; b.appendChild(s); b.appendChild(n);
  if(I.move){ const m=document.createElement('span'); m.className='fcMv'; m.innerHTML=I.move; b.appendChild(m); } d.appendChild(b); C.el.appendChild(d); C.nm=d; }
function cineEvents(C,t0,t1){ const X=k=>t0<k&&t1>=k, u=C.u, cx=C.W*0.46, cy=C.H/2;
  if(X(560)){ cSfx(C,'meteorUp'); C.sh=Math.max(C.sh,5); }
  if(X(CT.clash)){ cSfx(C,'meteorClash'); C.wf=1; C.sh=12; cSpark(C,cx,cy,C.low?26:44,[C_OR,C_CY,C_WH],0.5,2.2,{l0:400,l1:900,s0:0.05,drag:1.8}); }
  if(X(CT.born+240)){ cSfx(C,'meteorRoar'); C.sh=Math.max(C.sh,7); cSpark(C,cx,cy,C.low?14:26,[C_OR,C_YE,C_RD],0.4,1.5,{l0:400,l1:800,s0:0.06,drag:1.2}); }
  if(X(CT.dive)) cSfx(C,'meteorFall');
  if(X(CT.sky)){ C.wf=Math.max(C.wf,0.7); C.pt.length=0; cinePx(C); }
  if(X(CT.sky+120)) cSfx(C,'meteorFall');
  if(X(CT.hit)){ cineHit(C); C.wf=C.motion?1:0.5; C.sh=0; const tx=C.tx, ty=C.ty, nd=C.low?22:36; C.pt.length=0;
    for(let i=0;i<nd;i++){ const a=i/nd*6.283+rnd(-0.1,0.1), sp=rnd(0.55,1.05)*u; cp(C,{n:1,x:tx+Math.cos(a)*u*0.05,y:ty+Math.sin(a)*u*0.02,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*0.4-u*0.05,life:rnd(800,1400),s0:u*0.12,s1:u*rnd(0.3,0.46),a:0.6,drag:2.4,g:-0.04*u}); }
    cSpark(C,tx,ty,C.low?30:50,[C_YE,C_OR,C_RD,C_WH],0.5,2.4,{a0:-Math.PI+0.2,a1:-0.2,l0:500,l1:1200,s0:0.04,drag:0.9,g:2.6}); }
  if(X(CT.name)) cineName(C);
  if(X(CT.out)){ C.bars.forEach((b,i)=>{ b.style.transform='translateY('+(i?100:-100)+'%)'; }); if(C.nm) C.nm.style.opacity='0'; } }
// くるくる まわりあう 2つの光の位置(s=0..1。i=0 オレンジ・1 水色)
function cometPos(C,i,s){ const cx=C.W*0.46, cy=C.H/2, rx=Math.min(C.W*0.38,C.u*0.62), ry=Math.min((C.H-2*C.bar)*0.34,rx*0.8); const SP=0.68, RU=0.84;
  const sp=q=>{ const k=q/SP, a=(i?-0.35:Math.PI-0.35)+k*k*0.5*6.283*0.6+k*6.283*0.95, r=(1-0.5*k)*(1+2.2*Math.pow(Math.max(0,1-q/0.16),2)); return [cx+Math.cos(a)*rx*r, cy+Math.sin(a)*ry*r]; };
  const far=[cx+(i?1:-1)*Math.max(C.W*0.56,rx*1.5), cy];
  if(s<SP) return sp(s); if(s<RU){ const k=(s-SP)/(RU-SP), p=sp(SP), e=ease.io(k), bow=Math.sin(k*Math.PI)*ry*0.5*(i?1:-1); return [lerp(p[0],far[0],e), lerp(p[1],far[1],e)+bow]; }
  const k=(s-RU)/(1-RU); return [lerp(far[0],cx,k*k), cy]; }
function cineDraw(C,dt){ const x=C.x, W=C.W, H=C.H, u=C.u, t=C.t, cy=H/2, FI=[C.A,C_OR,'#ffae3a'], AQ=[C.B,C_CY,'#58dcff']; x.setTransform(C.R,0,0,C.R,0,0); x.globalCompositeOperation='source-over'; x.globalAlpha=1; x.clearRect(0,0,W,H);
  C.sh*=Math.pow(0.02,dt/1000); if(C.sh<0.3) C.sh=0; const jx=C.motion?rnd(-1,1)*C.sh:0, jy=C.motion?rnd(-1,1)*C.sh:0; x.translate(jx,jy);
  if(t<CT.rise){   // ① 2体が光になって 柱で空へ
    const a=Math.min(1,t/240); x.globalAlpha=a; const g=x.createLinearGradient(0,0,0,H); g.addColorStop(0,'#071034'); g.addColorStop(0.6,'#16368e'); g.addColorStop(1,'#3d78d8'); x.fillStyle=g; x.fillRect(-40,-40,W+80,H+80);
    const la=clamp01((t-380)/300); if(la>0){ x.globalCompositeOperation='lighter'; x.globalAlpha=1; x.strokeStyle='rgba(200,225,255,'+(0.5*la).toFixed(3)+')'; x.lineWidth=Math.max(1,u*0.004); x.beginPath(); for(let i=0;i<(C.low?16:26);i++){ const lx=hsh(i,11)*W, ly=((hsh(i,12)*H*1.4-t*(1.6+hsh(i,13)*1.6))%(H*1.4)+H*1.4)%(H*1.4)-H*0.2, ll=u*(0.1+0.22*hsh(i,14)); x.moveTo(lx,ly); x.lineTo(lx,ly+ll); } x.stroke(); x.globalCompositeOperation='source-over'; }
    const s=Math.min(u*0.48,W*0.46), y0=cy+u*0.05, off=Math.min(u*0.29,W*0.26);
    [[FI,-1],[AQ,1]].forEach(([T,sd])=>{ const kin=ease.out(Math.min(1,t/220)), px=W/2+sd*(off+(1-kin)*u*0.6), kt=clamp01((t-180)/300), kw=clamp01((t-470)/150), ks=ease.io(clamp01((t-590)/130)), kr=ease.in(clamp01((t-670)/230)), py=y0-kr*(H*0.5+s*1.6), kp=clamp01((t-630)/110);
      x.globalCompositeOperation='lighter'; gl(x,px,py,s*(1.25+0.7*kt+0.2*Math.sin(t*0.03)),T[1],0.8*kt*a);
      if(kp>0){ const bw=s*(0.5-0.12*clamp01((t-740)/160))*kp, top=lerp(y0,-40,ease.out(kp)); const g2=x.createLinearGradient(px-bw,0,px+bw,0); g2.addColorStop(0,'rgba('+T[1]+',0)'); g2.addColorStop(0.28,'rgba('+T[1]+',0.8)'); g2.addColorStop(0.5,'rgba(255,255,255,1)'); g2.addColorStop(0.72,'rgba('+T[1]+',0.8)'); g2.addColorStop(1,'rgba('+T[1]+',0)'); x.fillStyle=g2; x.globalAlpha=1; x.fillRect(px-bw,top,bw*2,H+80-top);
        x.strokeStyle='rgba(255,255,255,0.55)'; x.lineWidth=Math.max(1,u*0.003); x.beginPath(); for(let i=0;i<6;i++){ const lx=px+(hsh(i,sd+3)-0.5)*bw*1.3, ly=((hsh(i,5)*H-t*4)%H+H)%H; x.moveTo(lx,ly); x.lineTo(lx,ly+u*0.25); } x.stroke(); }
      x.globalCompositeOperation='source-over'; const sw=s*(1-0.7*ks), shh=s*(1+1.0*ks);
      const dr=(im,al)=>{ if(!im||al<=0.003) return; x.save(); x.translate(px,py); if(sd<0) x.scale(-1,1); x.globalAlpha=al>1?1:al; x.drawImage(im,-sw/2,-shh/2,sw,shh); x.restore(); };
      if(T[0]&&T[0].ok){ dr(T[0].im,a*kin*(1-kw)); dr(cSil(T[0],T[2]),a*kt*0.85*(1-kw)); dr(cSil(T[0],'#ffffff'),kw); } else { x.globalCompositeOperation='lighter'; gl(x,px,py,s*0.9,C_WH,a); x.globalCompositeOperation='source-over'; }
      if(t>200&&t<720&&Math.random()<0.8) cp(C,{x:px+rnd(-0.4,0.4)*s,y:y0+s*rnd(0.1,0.45),vx:0,vy:-rnd(0.5,1.3)*u,life:rnd(350,650),s0:u*0.035,s1:u*0.006,c:Math.random()<0.3?C_WH:T[1],drag:0.4}); });
    x.globalAlpha=1; }
  else if(t<CT.space){   // ② 雲の上へ: 2本の光が ならんで のぼる。空が宇宙の色になる
    const k=(t-CT.rise)/(CT.space-CT.rise), dk=Math.pow(clamp01((k-0.45)/0.55),1.4); drawSky(C,1,t*1.9); if(dk>0) drawSpace(C,dk,1);
    x.globalCompositeOperation='lighter'; [[FI,W*0.24,W*0.46],[AQ,W*0.72,W*0.54]].forEach(([T,ox,vx])=>{ const oy=H+30, vy=C.bar+(H-2*C.bar)*0.2, e=ease.out(Math.min(1,k*1.3)), e2=ease.in(clamp01((k-0.5)/0.5)), hx=lerp(ox,vx,e), hy=lerp(oy,vy,e), bx=lerp(ox,vx,e2), by=lerp(oy,vy,e2), fa=1-0.4*e2;
      x.globalCompositeOperation='source-over'; streak(x,bx,by,hx,hy,u*0.1*(1-e2*0.8),u*0.024,T[1],0.95*fa); x.globalCompositeOperation='lighter'; streak(x,bx,by,hx,hy,u*0.05*(1-e2*0.8),u*0.012,T[1],0.6*fa); streak(x,bx,by,hx,hy,u*0.022*(1-e2*0.8),u*0.007,C_WH,0.95*fa); gl(x,hx,hy,u*(0.42-0.2*e),T[1],0.9); gl(x,hx,hy,u*(0.16-0.07*e),C_WH,1);
      if(Math.random()<0.7) cp(C,{x:lerp(bx,hx,rnd(0.3,1))+rnd(-1,1)*u*0.02,y:lerp(by,hy,rnd(0.3,1)),vx:rnd(-0.1,0.1)*u,vy:rnd(0.3,0.9)*u,life:rnd(260,480),s0:u*0.03,s1:u*0.005,c:T[1],drag:0.5}); });
    x.globalCompositeOperation='source-over'; }
  else if(t<CT.born){   // ③ 宇宙: 2つの光が まわりあう → 左右から正面でぶつかる → 白い玉
    drawSpace(C,1,1); const cx=W*0.46; x.globalCompositeOperation='lighter';
    if(t<CT.clash){ const s=(t-CT.space)/(CT.clash-CT.space); [FI,AQ].forEach((T,i)=>{ const p=cometPos(C,i,s), q=cometPos(C,i,Math.max(0,s-0.012)), TR=C.tr[i]; TR.push({x:p[0],y:p[1],t}); while(TR.length&&t-TR[0].t>520) TR.shift(); const hs=u*(0.2+0.05*Math.sin(t*0.02));
        trail(x,TR,t,520,u*0.13,T[1]); gl(x,p[0],p[1],hs*2.5,T[1],0.85); gl(x,p[0],p[1],hs*0.95,C_WH,1);
        const vx=p[0]-q[0], vy=p[1]-q[1]; x.globalCompositeOperation='source-over'; if(T[0]&&T[0].ok){ const fl=vx>0, rot=fl?Math.atan2(vy,vx):Math.atan2(-vy,-vx); art(x,T[0],p[0],p[1],hs*1.25,rot,fl,0.95,T[2]); art(x,T[0],p[0],p[1],hs*1.25,rot,fl,0.55,'#ffffff'); } x.globalCompositeOperation='lighter';
        if(Math.random()<0.9) cp(C,{x:p[0]+rnd(-1,1)*u*0.02,y:p[1]+rnd(-1,1)*u*0.02,vx:-vx*rnd(2,8)+rnd(-0.1,0.1)*u,vy:-vy*rnd(2,8)+rnd(-0.1,0.1)*u,life:rnd(300,600),s0:u*0.035,s1:u*0.005,c:Math.random()<0.25?C_WH:T[1],drag:1}); }); }
    else { const d=t-CT.clash, k=d/(CT.born-CT.clash); [FI,AQ].forEach((T,i)=>trail(x,C.tr[i],t,520,u*0.13,T[1]));
      const sw=W*1.5*ease.out(Math.min(1,d/120)), shh=u*0.03*(1-k)+u*0.004; for(const [rgb,sd] of [[C_OR,-1],[C_CY,1]]){ const g=x.createLinearGradient(cx,0,cx+sd*sw*0.5,0); g.addColorStop(0,'rgba(255,255,255,'+(1-k*0.7).toFixed(3)+')'); g.addColorStop(0.25,'rgba('+rgb+','+(0.9*(1-k)).toFixed(3)+')'); g.addColorStop(1,'rgba('+rgb+',0)'); x.fillStyle=g; x.globalAlpha=1; x.beginPath(); x.ellipse(cx,cy,sw*0.5,shh,0,sd<0?Math.PI/2:-Math.PI/2,sd<0?Math.PI*1.5:Math.PI/2); x.fill(); }
      for(let i=0;i<2;i++){ const rk=ease.out(clamp01((d-i*70)/340)); if(rk>0&&rk<1){ x.globalAlpha=1; x.strokeStyle='rgba('+(i?C_CY:C_WH)+','+(0.9*(1-rk)).toFixed(3)+')'; x.lineWidth=u*0.035*(1-rk)+1; x.beginPath(); x.arc(cx,cy,u*(0.08+0.95*rk),0,6.283); x.stroke(); } }
      gl(x,cx,cy,u*(1.3-0.4*k),C_WH,0.4*(1-k)+0.15); gl(x,cx,cy,u*(0.46+0.05*Math.sin(t*0.05)),C_WH,1); gl(x,cx,cy,u*0.3,C_WH,1); }
    x.globalCompositeOperation='source-over'; }
  else if(t<CT.sky){   // ④ 白い玉 → ファイアレクスの姿 → 炎をまとう ⑤ 火の玉になって地球へ
    const dv=t>=CT.dive, kd=dv?(t-CT.dive)/(CT.sky-CT.dive):0, e=ease.in(kd), k=clamp01((t-CT.born)/(CT.dive-CT.born)); drawSpace(C,1,1+0.3*e);
    const sA=Math.min(W*0.98,(H-2*C.bar)*1.3,u*1.02), S=C.space, px=lerp(W*0.46,lerp(S.sx,W*0.8,0.5)-u*0.02,e), py=lerp(cy,S.sy+u*0.1,e), sc=(0.32+0.68*ease.out(clamp01(k/0.3)))*(1+0.05*k)*(1-0.86*e), rot=0.75*ease.io(clamp01(kd*1.6));
    const kc=clamp01((k-0.3)/0.3), kf=clamp01((k-0.32)/0.4), dl=Math.hypot(1,0.62), dx=1/dl, dy=0.62/dl;
    x.globalCompositeOperation='lighter'; gl(x,px,py,sA*sc*(1.7+0.1*Math.sin(t*0.02)),kc>0.5?C_OR:C_WH,0.55+0.2*kf); if(k<0.45) gl(x,px,py,u*0.5*(1-k/0.45)+u*0.1,C_WH,1-k/0.45);
    if(dv){ flame(x,px+dx*sA*sc*0.25,py+dy*sA*sc*0.25,dx,dy,u*(0.5+1.3*kd)*(1-0.55*e),sA*sc*(0.34+0.1*kd),t,Math.min(1,kd*3)); }
    x.globalCompositeOperation='source-over'; const F=C.F;
    if(F&&F.ok){ art(x,F,px,py,sA*sc,rot,true,(kc)*(1-0.55*clamp01(kd*2))); art(x,F,px,py,sA*sc,rot,true,1-kc,'#ffffff'); if(dv){ x.globalCompositeOperation='lighter'; art(x,F,px,py,sA*sc,rot,true,0.6*clamp01(kd*2.5),'#ff9a2a'); x.globalCompositeOperation='source-over'; } }
    if(kf>0&&!dv){ const n=C.low?2:3; for(let i=0;i<n;i++){ const a=rnd(-2.7,-0.5), r=sA*sc*rnd(0.2,0.42); cp(C,{x:px+Math.cos(a)*r*1.1+rnd(-0.06,0.06)*sA,y:py+Math.sin(a)*r*0.75,vx:-rnd(0.05,0.35)*u,vy:-rnd(0.25,0.7)*u,life:rnd(320,620),s0:u*rnd(0.07,0.13)*kf,s1:u*0.01,c:[C_YE,C_OR,C_OR,C_RD][(Math.random()*4)|0],drag:0.6,a:0.85}); } }
    if(dv){ x.globalCompositeOperation='lighter'; gl(x,px,py,sA*sc*1.1+u*0.1,C_YE,0.45*clamp01(kd*2)); if(kd>0.75) gl(x,px,py,u*1.6*(kd-0.75)*4,C_WH,(kd-0.75)*3); x.globalCompositeOperation='source-over';
      for(let i=0;i<(C.low?2:4);i++) cp(C,{x:px+rnd(-0.5,0.5)*sA*sc*0.4,y:py+rnd(-0.5,0.5)*sA*sc*0.4,vx:-dx*rnd(0.3,1.2)*u+rnd(-0.15,0.15)*u,vy:-dy*rnd(0.3,1.2)*u+rnd(-0.15,0.15)*u,life:rnd(260,520),s0:u*rnd(0.05,0.11)*(1-0.6*e),s1:u*0.008,c:[C_YE,C_OR,C_RD][(Math.random()*3)|0],drag:0.8}); C.sh=Math.max(C.sh,1.5); } }
  else if(t<CT.hit){   // ⑥ 空から ななめに落ちてくる隕石(だんだん盤が見えてくる)
    const k=(t-CT.sky)/(CT.hit-CT.sky), e=0.42*k+0.58*k*k, dl=Math.hypot(0.62,1), dx=0.62/dl, dy=1/dl, tx=C.tx, ty=C.ty, L=(ty+H*0.12)/dy, hx=tx-dx*L*(1-e), hy=ty-dy*L*(1-e), sc=0.1+0.9*Math.pow(e,1.15), hs=u*0.36*sc;
    drawSky(C,1-0.62*k*k,-t*0.25);
    x.globalCompositeOperation='lighter'; x.globalAlpha=1; x.strokeStyle='rgba(255,240,210,'+(0.25+0.35*k).toFixed(3)+')'; x.lineWidth=Math.max(1,u*0.004); x.beginPath(); for(let i=0;i<(C.low?10:18);i++){ const o1=(hsh(i,21)-0.5)*W*1.6, q=((hsh(i,22)+t*0.0022*(0.6+hsh(i,23)))%1), sx=tx+o1*dy-dx*L*(1-q*1.2), sy=ty-o1*dx*0.4-dy*L*(1-q*1.2), ll=u*(0.08+0.2*hsh(i,24))*(0.5+k); x.moveTo(sx,sy); x.lineTo(sx+dx*ll,sy+dy*ll); } x.stroke();
    gl(x,hx,hy,hs*5.2,C_OR,0.5); flame(x,hx,hy,dx,dy,Math.max(u*0.5,L*0.62)*(0.4+0.6*sc),hs*0.62,t,1); gl(x,hx,hy,hs*2.6,C_YE,0.85);
    x.globalCompositeOperation='source-over'; const F=C.F, rot=Math.atan2(dy,dx)-0.25; if(F&&F.ok){ art(x,F,hx,hy,hs*1.9,rot,true,0.92); x.globalCompositeOperation='lighter'; art(x,F,hx,hy,hs*1.9,rot,true,0.5,'#ff8a20'); }
    x.globalCompositeOperation='lighter'; gl(x,hx+dx*hs*0.5,hy+dy*hs*0.5,hs*1.3,C_WH,0.9); x.globalCompositeOperation='source-over';
    for(let i=0;i<(C.low?3:5);i++){ const sd=rnd(-1,1); cp(C,{x:hx+rnd(-1,1)*hs*0.4,y:hy+rnd(-1,1)*hs*0.4,vx:(-dx*rnd(0.4,1.4)+dy*sd*0.5)*u,vy:(-dy*rnd(0.4,1.4)-dx*sd*0.5)*u,life:rnd(260,560),s0:u*rnd(0.03,0.1)*(0.4+sc),s1:u*0.006,c:[C_YE,C_OR,C_RD,C_WH][(Math.random()*4)|0],drag:0.7}); }
    C.sh=Math.max(C.sh,1+5*k*k); }
  else {   // ⑦ 着地: 盤の上に 白い光・火の輪・土けむり(絵は すきとおる。下の盤で 姿が出る)
    const g=t-CT.hit, tx=C.tx, ty=C.ty; if(g<1500){ x.globalCompositeOperation='lighter'; const k1=clamp01(g/650); gl(x,tx,ty,u*(0.7+1.5*ease.out(k1)),C_YE,0.9*(1-k1)); gl(x,tx,ty,u*(0.4+0.7*ease.out(k1)),C_WH,1-k1); gl(x,tx,ty-u*0.06,u*0.9,C_OR,0.5*(1-clamp01(g/1400)));
      const pk=clamp01(g/520); if(pk<1){ const pw=u*0.16*(1-pk)+u*0.02, ph=(H*0.75)*ease.out(Math.min(1,g/140)); const g2=x.createLinearGradient(tx-pw,0,tx+pw,0); g2.addColorStop(0,'rgba(255,120,20,0)'); g2.addColorStop(0.3,'rgba(255,170,50,'+(0.8*(1-pk)).toFixed(3)+')'); g2.addColorStop(0.5,'rgba(255,255,230,'+(1-pk).toFixed(3)+')'); g2.addColorStop(0.7,'rgba(255,170,50,'+(0.8*(1-pk)).toFixed(3)+')'); g2.addColorStop(1,'rgba(255,120,20,0)'); x.fillStyle=g2; x.globalAlpha=1; x.fillRect(tx-pw,ty-ph,pw*2,ph); }
      for(let i=0;i<3;i++){ const rk=ease.out(clamp01((g-i*110)/(760+i*120))); if(rk>0&&rk<1){ x.globalAlpha=1; x.strokeStyle='rgba('+[C_WH,C_YE,C_OR][i]+','+(0.95*(1-rk)).toFixed(3)+')'; x.lineWidth=u*(0.06-0.012*i)*(1-rk)+1; x.beginPath(); x.ellipse(tx,ty+u*0.02,u*(0.1+(0.85+i*0.22)*rk),u*(0.1+(0.85+i*0.22)*rk)*0.42,0,0,6.283); x.stroke(); } }
      if(g<700&&Math.random()<0.8) cp(C,{x:tx+rnd(-0.25,0.25)*u,y:ty+rnd(-0.03,0.05)*u,vx:rnd(-0.08,0.08)*u,vy:-rnd(0.3,0.9)*u,life:rnd(400,800),s0:u*rnd(0.05,0.1),s1:u*0.008,c:[C_YE,C_OR,C_RD][(Math.random()*3)|0],drag:0.5});
      x.globalCompositeOperation='source-over'; } }
  cpTick(C,dt);
  if(C.wf>0.004){ x.globalAlpha=Math.min(1,C.wf); x.fillStyle='#fff'; x.fillRect(-40,-40,W+80,H+80); x.globalAlpha=1; C.wf*=Math.pow(0.0015,dt/(t>=CT.hit?520:380)); }
  // 当たった時のゆれ(重ねた絵と 盤の絵の要素だけ。3Dのカメラは動かさない)
  cineShake(C,t-CT.hit); }
function cineShake(C,g){ if(C.hit&&C.motion){ const am=g<560?16*Math.pow(1-g/560,2):0; const tf=am>0.3?'translate('+(rnd(-1,1)*am).toFixed(1)+'px,'+(rnd(-1,1)*am).toFixed(1)+'px)':''; if(C.I.cv){ if(C.cvT==null) C.cvT=C.I.cv.style.transform||''; C.I.cv.style.transform=tf||C.cvT; } C.el.style.transform=tf; } }

// ---------------------------------------------------------------- 融合の登場の場面: ファイアレクス以外(2027-01-01 オーナー「融合の演出もファイアレクスだけやから他のやつも考えて」)
//   1体ごとに 舞台(12)×現れ方(7)×素材のタイプの色 を決めた表が FUSE2。流れ: ① 2体が光になる → ② 舞台の中を走って ぶつかる → ③ 器(火口・氷の結晶・つぼみ・たまご…)に入る → ④ 器がわれて 姿を現す → ⑤ 盤のマスへ → ⑥ 名前の帯
//   隕石(ファイアレクス)と同じ 2Dの絵の重ね。2回目からは 押すと着地まで とばせる。
const FUSE2={ 1018:'woods rise',2004:'volcano swoop',2005:'woods rise',2006:'cave rise',2007:'wild swoop',2008:'wild rise',2009:'wild shards',2010:'gale drop',2011:'heaven swoop',2012:'ice rise',2013:'plain rise',2014:'gale swoop',2015:'storm swoop',2016:'desert rise',2017:'heaven dash',2018:'deep drop',
  2020:'volcano swoop',2024:'volcano bolt',2025:'volcano rise',2027:'cave shadow',2028:'volcano drop',2030:'storm bolt',2031:'heaven swoop',2032:'deep dash',2033:'deep shards',2035:'deep shadow',2036:'woods bolt',2037:'gale swoop',2038:'woods dash',2039:'ice dash',2041:'wild bolt',2042:'gale bolt',2043:'cave dash',2044:'ice swoop',2045:'plain swoop',
  2046:'night bolt',2047:'storm drop',2048:'desert dash',2049:'ice drop',2051:'night shadow',2053:'cave shards',2054:'cave bolt',2055:'cave drop',2056:'plain shards',2058:'ice shards',2059:'heaven shadow',2061:'heaven drop',2062:'night drop',2063:'woods shadow',2064:'night shards',2065:'gale dash',2066:'woods drop',2067:'heaven rise',2068:'desert shadow',
  2069:'storm shadow',2070:'desert drop',2071:'storm rise',2072:'storm dash',2073:'deep rise',2074:'deep bolt',2075:'heaven bolt',2076:'wild drop',2077:'wild dash',2078:'desert swoop',2080:'night swoop',2081:'night bolt',2082:'deep swoop',2083:'ice bolt',2085:'plain dash',2086:'night dash',2087:'plain bolt' };
FX.FUSE2=FUSE2;
const CT2={ go:640, clash:1900, born:2480, arr:3380, hit:3980, name:4080, out:5350, end:5700 };
const CR={ 炎:['255,120,30','255,226,120'],水:['40,140,255','150,230,255'],地:['205,140,66','255,222,150'],風:['60,214,140','210,255,230'],雷:['255,200,20','255,250,170'],闇:['146,66,255','226,172,255'],氷:['100,210,255','228,250,255'],光:['255,206,80','255,250,215'],竜:['196,84,232','248,196,255'],森:['96,206,66','222,255,150'] };
const ARTR={2038:1};   // 右を向いた絵
const MEET={volcano:'fall',storm:'orbit',deep:'fall',ice:'cross',gale:'helix',woods:'fall',cave:'cross',heaven:'helix',night:'orbit',wild:'cross',desert:'orbit',plain:'race'};
const BIT={volcano:'rock',storm:0,deep:'drop',ice:'shard',gale:'feather',woods:'leaf',cave:'rock',heaven:'feather',night:0,wild:'leaf',desert:0,plain:'leaf'};
const BITC={volcano:['#4a2418','#7a3a1c','#2c1712'],deep:['#9fe6ff','#5ab8ff','#e6fbff'],ice:['#d8f6ff','#8fdcff','#ffffff'],gale:['#ffffff','#d6ffec','#a8f0d0'],woods:['#7ed04a','#4aa83a','#f6a8d0'],cave:['#7a5a3e','#a07a50','#584030'],heaven:['#ffffff','#fff2c0','#ffe08a'],wild:['#6ea848','#3e7a34','#c8a050'],plain:['#8ed45a','#f4f0a0','#5cae48']};
// 形のある粒(葉・羽・氷・岩・しずく)
function shp(x,p,k){ const s=lerp(p.s0,p.s1,k); x.save(); x.translate(p.x,p.y); x.rotate((p.r||0)+p.age*(p.w||0)); x.globalAlpha=(p.a||1)*(k<0.8?1:(1-k)/0.2); x.fillStyle=p.c; x.beginPath();
  if(p.sh==='leaf'||p.sh==='feather'){ const w=p.sh==='leaf'?0.32:0.2; x.scale(1,0.45+0.55*Math.abs(Math.sin(p.age*0.006+(p.r||0)))); x.moveTo(-s/2,0); x.quadraticCurveTo(0,-s*w*1.6,s/2,0); x.quadraticCurveTo(0,s*w*1.6,-s/2,0); }
  else if(p.sh==='drop') x.arc(0,0,s*0.3,0,6.283);
  else if(p.sh==='shard'){ x.moveTo(0,-s/2); x.lineTo(s*0.2,-s*0.05); x.lineTo(0,s/2); x.lineTo(-s*0.2,s*0.05); x.closePath(); }
  else { x.moveTo(-s*0.45,-s*0.1); x.lineTo(-s*0.1,-s*0.45); x.lineTo(s*0.4,-s*0.25); x.lineTo(s*0.42,s*0.25); x.lineTo(-s*0.05,s*0.42); x.closePath(); }
  x.fill(); if(p.sh==='shard'){ x.fillStyle='rgba(255,255,255,0.55)'; x.beginPath(); x.moveTo(0,-s/2); x.lineTo(0,s/2); x.lineTo(-s*0.2,s*0.05); x.fill(); } x.restore(); }
function bits(C,px,py,n,v0,v1,o){ const sh=BIT[C.st]; if(!sh) return; o=o||{}; const c=BITC[C.st], u=C.u; for(let i=0;i<n;i++){ const a=o.a0!=null?rnd(o.a0,o.a1):rnd(0,6.283), v=rnd(v0,v1)*u; cp(C,{sh,x:px,y:py,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rnd(600,1300),s0:u*rnd(0.035,0.085),s1:u*0.03,c:c[i%c.length],r:rnd(0,6.28),w:rnd(-0.01,0.01),drag:o.drag||0.9,g:(sh==='rock'||sh==='drop'||sh==='shard'?1.6:0.25)*u}); } }
// ---- 舞台の絵(1枚に描いておく)
function ridge(x,W,H,y,amp,seed,col,sharp){ x.fillStyle=col; x.beginPath(); x.moveTo(-5,H+5); const n=sharp||9; for(let i=0;i<=n;i++){ const px=W*i/n, py=y-amp*(0.2+0.8*hsh(i,seed)); if(sharp) x.lineTo(px,i%2?py:y+amp*0.2); else { const qx=W*(i-0.5)/n; x.quadraticCurveTo(qx,y-amp*(0.1+0.9*hsh(i+40,seed)),px,py); } } x.lineTo(W+5,H+5); x.closePath(); x.fill(); }
const PLAIN={ 炎:['#3a1030','#b02c28','#ff8a30','#ffd060','#8a3a4a','#a8502e','#c86a30','#4a1c18'],雷:['#14183c','#3c4878','#c8a850','#ffe890','#3c4468','#5a6a48','#b8a848','#3a4a28'],氷:['#2858a0','#7cb8e8','#d8f2ff','#ffffff','#8cb8dc','#b0d8ec','#f4fcff','#90c4e0'],地:['#3a78b8','#98b8c8','#f0dcb0','#ffe8b8','#a08878','#98804c','#c8ac68','#6a5030'],光:['#1e50b8','#68a8f0','#ffe6b0','#ffd080','#7a98c8','#5a9a70','#9cd468','#2e7a3c'] };   // 草原: その子の色の時刻と地面
function mkStage(st,W,H,q,c0){ const c=document.createElement('canvas'); c.width=Math.round(W*q); c.height=Math.round(H*q); const x=c.getContext('2d'); x.scale(q,q); const M=Math.max(W,H), m=Math.min(W,H), cx=W/2, cy=H/2;
  const sky=a=>{ const g=x.createLinearGradient(0,0,0,H); a.forEach((k,i)=>g.addColorStop(i/(a.length-1),k)); x.fillStyle=g; x.fillRect(0,0,W,H); };
  const halo=(px,py,r,rgb,al)=>{ const g=x.createRadialGradient(px,py,0,px,py,r); g.addColorStop(0,'rgba('+rgb+','+al+')'); g.addColorStop(1,'rgba('+rgb+',0)'); x.fillStyle=g; x.fillRect(px-r,py-r,r*2,r*2); };
  const stars=(n,y)=>{ for(let i=0;i<n;i++){ x.fillStyle='rgba(255,255,255,'+rnd(0.3,1).toFixed(2)+')'; x.beginPath(); x.arc(rnd(0,W),rnd(0,y),rnd(0.5,1.7),0,6.283); x.fill(); } };
  const puff=(px,py,r,rgb,al)=>{ for(let i=0;i<7;i++) halo(px+rnd(-1,1)*r,py+rnd(-0.35,0.35)*r,r*rnd(0.5,0.9),rgb,al); };
  if(st==='volcano'){ sky(['#14060c','#4a1016','#b83a18','#ff8a30']); for(let i=0;i<9;i++) puff(rnd(0,W),rnd(0,H*0.3),m*0.24,'30,12,16',0.5); ridge(x,W,H,H*0.74,H*0.1,3,'#3a1418',13);
    const ty=H*0.56, tw=m*0.17, bw=Math.max(W*0.62,m*0.7); const g=x.createLinearGradient(0,ty,0,H); g.addColorStop(0,'#5a2018'); g.addColorStop(1,'#16080a'); x.fillStyle=g; x.beginPath(); x.moveTo(cx-tw,ty); x.lineTo(cx+tw,ty); x.quadraticCurveTo(cx+tw*1.9,H*0.78,cx+bw,H+5); x.lineTo(cx-bw,H+5); x.quadraticCurveTo(cx-tw*1.9,H*0.78,cx-tw,ty); x.fill();
    x.lineCap='round'; for(let i=0;i<7;i++){ let px=cx+(i-3)*tw*0.3, py=ty; const dx=(i-3)*0.11; for(let p=0;p<2;p++){ x.strokeStyle=p?'#ffe08a':'#ff5a14'; x.lineWidth=m*(p?0.006:0.018); x.beginPath(); px=cx+(i-3)*tw*0.3; py=ty; x.moveTo(px,py); for(let j=1;j<9;j++) x.lineTo(px+dx*j*m*0.09+Math.sin(j*1.9+i)*m*0.014,py+j*(H-ty)/8); x.stroke(); } }
    x.fillStyle='#ffd060'; x.beginPath(); x.ellipse(cx,ty,tw,tw*0.24,0,0,6.283); x.fill(); halo(cx,ty,m*0.5,'255,140,40',0.75); }
  else if(st==='storm'){ sky(['#070a1e','#141c46','#2c3a78','#4a5a98']); for(let i=0;i<(W>700?34:24);i++){ const py=rnd(-0.05,1.05)*H, ce=Math.abs(py/H-0.5)*2; puff(rnd(0,W),py,m*rnd(0.16,0.3),ce>0.5?'12,16,40':'44,56,108',0.42); } halo(cx,cy,m*0.55,'150,170,255',0.35); }
  else if(st==='deep'){ sky(['#3ac0f0','#1470c8','#0a3a8c','#04123c']); x.globalCompositeOperation='lighter'; for(let i=0;i<9;i++){ const px=W*(i/8)+rnd(-20,20), w=m*rnd(0.03,0.09); const g=x.createLinearGradient(0,0,0,H*0.75); g.addColorStop(0,'rgba(180,240,255,0.34)'); g.addColorStop(1,'rgba(180,240,255,0)'); x.fillStyle=g; x.beginPath(); x.moveTo(px-w*0.4,0); x.lineTo(px+w*0.4,0); x.lineTo(px+w*2+(px-cx)*0.35,H*0.75); x.lineTo(px-w*2+(px-cx)*0.35,H*0.75); x.fill(); } x.globalCompositeOperation='source-over'; ridge(x,W,H,H*0.9,H*0.1,5,'#062054'); ridge(x,W,H,H*0.96,H*0.08,8,'#030f30');
    x.lineCap='round'; for(let i=0;i<16;i++){ const px=rnd(0,W), h=rnd(0.05,0.14)*H; x.strokeStyle=i%2?'#0c4a5c':'#0a3250'; x.lineWidth=m*0.014; x.beginPath(); x.moveTo(px,H); x.quadraticCurveTo(px+m*0.05,H-h*0.5,px+rnd(-0.03,0.03)*m,H-h); x.stroke(); } }
  else if(st==='ice'){ sky(['#030a26','#0a2256','#1e5a94','#a8e4f4']); stars(90,H*0.6); x.globalCompositeOperation='lighter'; for(let k=0;k<3;k++){ for(let i=0;i<46;i++){ const px=W*i/45, py=H*(0.2+k*0.08)+Math.sin(i*0.23+k*2)*H*0.05, h=H*(0.16+0.06*Math.sin(i*0.5+k)); const g=x.createLinearGradient(0,py-h,0,py); g.addColorStop(0,'rgba(120,100,255,0)'); g.addColorStop(0.7,'rgba('+['80,255,190','90,210,255','190,130,255'][k]+',0.2)'); g.addColorStop(1,'rgba(120,255,220,0)'); x.fillStyle=g; x.fillRect(px-W/40,py-h,W/19,h); } } x.globalCompositeOperation='source-over';
    ridge(x,W,H,H*0.76,H*0.17,4,'#5aa6cc',11); ridge(x,W,H,H*0.85,H*0.12,9,'#a6dcf0',15); const g=x.createLinearGradient(0,H*0.82,0,H); g.addColorStop(0,'#dff6ff'); g.addColorStop(1,'#78bcdc'); x.fillStyle=g; x.fillRect(0,H*0.84,W,H); }
  else if(st==='gale'){ sky(['#1260c8','#3c9cf0','#a4e0ff','#eafcff']); for(let i=0;i<14;i++){ const py=H*(0.08+0.9*Math.random()); puff(rnd(0,W),py,m*rnd(0.12,0.24),'255,255,255',0.3); } for(let i=0;i<9;i++) puff(W*i/8,H*0.97,m*0.25,'255,255,255',0.5); }
  else if(st==='woods'){ sky(['#0c3a2c','#1e6a3c','#7ac060','#e2f6a0']); halo(cx,H*0.38,m*0.75,'250,255,190',0.75); for(let L=0;L<3;L++){ const col=['#3e8a4a','#1e5c34','#0c3420'][L], n=6+L; for(let i=0;i<n;i++){ const px=W*(i+0.2+0.6*hsh(i,L+30))/n; if(L===2&&Math.abs(px-cx)<m*0.3) continue; const w=m*(0.025+0.022*L); x.fillStyle=col; x.beginPath(); x.moveTo(px-w*0.6,0); x.lineTo(px+w*0.6,0); x.lineTo(px+w*1.5,H); x.lineTo(px-w*1.5,H); x.fill(); } for(let i=0;i<20;i++){ x.fillStyle=col; x.beginPath(); x.arc(W*hsh(i,L+50),H*(0.0+0.06*L)*hsh(i,L+60),m*(0.07+0.07*hsh(i,L+70)),0,6.283); x.fill(); } }
    ridge(x,W,H,H*0.88,H*0.05,6,'#1c5a2c'); ridge(x,W,H,H*0.95,H*0.05,12,'#0a3018'); }
  else if(st==='cave'){ sky(['#100a10','#2a1a1c','#4a2e26','#201210']); halo(cx,cy,m*0.7,'255,170,80',0.42); for(const up of [0,1]) for(let i=0;i<13;i++){ const px=W*(i+hsh(i,up+2))/13, h=H*(0.08+0.17*hsh(i,up+5))*(0.6+Math.abs(px/W-0.5)*1.5), w=m*0.075; x.fillStyle=i%2?'#1a0f10':'#2e1c18'; x.beginPath(); if(up){ x.moveTo(px-w,-2); x.lineTo(px+w,-2); x.lineTo(px,h+H*0.07); } else { x.moveTo(px-w,H+2); x.lineTo(px+w,H+2); x.lineTo(px,H-h-H*0.06); } x.fill(); }
    const cc=['90,230,180','255,190,80','120,190,255']; for(let i=0;i<15;i++){ const px=W*hsh(i,81), lo=i%3, py=lo?H*(0.84+0.1*hsh(i,82)):H*(0.1+0.08*hsh(i,82)), s=m*(0.04+0.06*hsh(i,83)); halo(px,py,s*2.4,cc[i%3],0.4); for(let j=-1;j<2;j++){ x.save(); x.translate(px,py); x.rotate(j*0.5+(lo?0:Math.PI)); x.fillStyle='rgba('+cc[i%3]+',0.9)'; x.beginPath(); x.moveTo(-s*0.18,0); x.lineTo(-s*0.18,-s*0.8); x.lineTo(0,-s*1.1); x.lineTo(s*0.18,-s*0.8); x.lineTo(s*0.18,0); x.fill(); x.fillStyle='rgba(255,255,255,0.4)'; x.fillRect(-s*0.18,-s*0.8,s*0.12,s*0.8); x.restore(); } } }
  else if(st==='heaven'){ sky(['#3a62c0','#86a8ec','#ffe2b0','#fff8e0']); x.globalCompositeOperation='lighter'; const sy=H*0.3; for(let i=0;i<22;i++){ const a=i/22*6.283+rnd(-0.06,0.06), w=rnd(0.03,0.08); const g=x.createRadialGradient(cx,sy,0,cx,sy,M*0.8); g.addColorStop(0,'rgba(255,240,190,0.5)'); g.addColorStop(1,'rgba(255,240,190,0)'); x.fillStyle=g; x.beginPath(); x.moveTo(cx,sy); x.lineTo(cx+Math.cos(a-w)*M,sy+Math.sin(a-w)*M); x.lineTo(cx+Math.cos(a+w)*M,sy+Math.sin(a+w)*M); x.fill(); } x.globalCompositeOperation='source-over'; halo(cx,sy,m*0.5,'255,252,225',1); for(let i=0;i<16;i++) puff(W*rnd(-0.05,1.05),H*(0.8+0.2*Math.random()),m*0.2,i%3?'255,255,255':'255,222,190',0.42); for(let i=0;i<5;i++) puff(i%2?W*0.96:W*0.04,H*(0.25+i*0.12),m*0.13,'255,255,255',0.3); }
  else if(st==='night'){ sky(['#06021c','#170a40','#3a1c70','#6a3a90']); stars(150,H*0.85); const r=m*0.36, my=H*0.42; halo(cx,my,r*2,'200,170,255',0.5); const g=x.createRadialGradient(cx-r*0.3,my-r*0.3,r*0.1,cx,my,r); g.addColorStop(0,'#fffbe8'); g.addColorStop(1,'#dcc8f4'); x.fillStyle=g; x.beginPath(); x.arc(cx,my,r,0,6.283); x.fill(); x.fillStyle='rgba(160,140,200,0.3)'; for(const [a,b,s] of [[-0.35,-0.2,0.2],[0.3,0.1,0.26],[-0.1,0.45,0.16],[0.2,-0.5,0.12],[-0.55,0.25,0.1]]){ x.beginPath(); x.arc(cx+a*r,my+b*r,s*r,0,6.283); x.fill(); } ridge(x,W,H,H*0.86,H*0.12,7,'#180a34',15); ridge(x,W,H,H*0.95,H*0.08,2,'#08031a',21); }
  else if(st==='wild'){ sky(['#4a2050','#c04a50','#ff9a4a','#ffe08a']); halo(W*0.7,H*0.5,m*0.5,'255,246,190',1); ridge(x,W,H,H*0.68,H*0.1,4,'#a04a50'); x.fillStyle='#7c3646'; x.beginPath(); x.moveTo(W*0.02,H*0.72); x.lineTo(W*0.22,H*0.47); x.lineTo(W*0.3,H*0.47); x.lineTo(W*0.56,H*0.72); x.fill(); puff(W*0.27,H*0.38,m*0.1,'90,40,70',0.5); puff(W*0.33,H*0.3,m*0.13,'90,40,70',0.4); ridge(x,W,H,H*0.77,H*0.06,9,'#5a3040');
    const fern=(px,py,s,col)=>{ x.strokeStyle=col; x.lineCap='round'; for(let i=0;i<9;i++){ const a=-Math.PI/2+(i-4)*0.34; x.lineWidth=s*0.07; x.beginPath(); x.moveTo(px,py); x.quadraticCurveTo(px+Math.cos(a)*s*0.7,py+Math.sin(a)*s*0.9,px+Math.cos(a)*s*1.15,py+Math.sin(a)*s*0.55+s*0.1); x.stroke(); } }; for(let i=0;i<7;i++){ const px=W*(i+0.5*hsh(i,3))/6.5, h=H*(0.12+0.13*hsh(i,4)); if(Math.abs(px-cx)<m*0.2) continue; x.strokeStyle='#341c30'; x.lineWidth=m*0.022; x.beginPath(); x.moveTo(px,H*0.9); x.quadraticCurveTo(px+m*0.03,H*0.9-h*0.5,px,H*0.86-h); x.stroke(); fern(px,H*0.86-h,m*0.13,'#341c30'); } ridge(x,W,H,H*0.9,H*0.04,5,'#281426'); for(let i=0;i<8;i++) fern(W*i/7,H*0.99,m*0.15,'#180a1a'); }
  else if(st==='desert'){ sky(['#2a5ab0','#f0a860','#ffd890','#ffe8b0']); halo(W*0.5,H*0.34,m*0.5,'255,250,210',1); x.fillStyle='#fffdf0'; x.beginPath(); x.arc(W*0.5,H*0.34,m*0.11,0,6.283); x.fill(); const pyr=(px,s)=>{ const b=H*0.76; x.fillStyle='#e0a458'; x.beginPath(); x.moveTo(px-s,b); x.lineTo(px,b-s*0.95); x.lineTo(px+s*0.25,b); x.fill(); x.fillStyle='#a8683a'; x.beginPath(); x.moveTo(px+s*0.25,b); x.lineTo(px,b-s*0.95); x.lineTo(px+s,b); x.fill(); }; pyr(W*0.82,m*0.25); pyr(W*0.16,m*0.34); pyr(W*0.5,m*0.16); ridge(x,W,H,H*0.8,H*0.06,3,'#e8b060'); ridge(x,W,H,H*0.88,H*0.06,7,'#cc8a44'); ridge(x,W,H,H*0.96,H*0.05,11,'#9a5c30'); }
  else { const p=PLAIN[c0]||PLAIN['光']; sky(p.slice(0,4)); halo(cx,H*0.62,m*0.6,'255,246,200',0.95); ridge(x,W,H,H*0.63,H*0.08,4,p[4],13); ridge(x,W,H,H*0.66,H*0.04,8,p[5]); const g=x.createLinearGradient(0,H*0.64,0,H); g.addColorStop(0,p[6]); g.addColorStop(1,p[7]); x.fillStyle=g; x.fillRect(0,H*0.65,W,H); }
  const tint=x.createRadialGradient(cx,cy,m*0.3,cx,cy,M*0.75); tint.addColorStop(0,'rgba(0,0,0,0)'); tint.addColorStop(1,'rgba(4,2,16,0.55)'); x.fillStyle=tint; x.fillRect(0,0,W,H); return c; }
// いなずま(1本)
function zap(x,ax,ay,bx,by,w,rgb,al){ const n=9, P=[[ax,ay]], L=Math.hypot(bx-ax,by-ay); for(let i=1;i<n;i++){ const k=i/n; P.push([lerp(ax,bx,k)+rnd(-1,1)*L*0.06,lerp(ay,by,k)+rnd(-1,1)*L*0.03]); } P.push([bx,by]); x.lineJoin='round'; x.lineCap='round'; x.globalAlpha=al; for(const [ww,c] of [[w*3.2,'rgba('+rgb+',0.35)'],[w*1.3,'rgba('+rgb+',0.95)'],[w*0.55,'#fff']]){ x.strokeStyle=c; x.lineWidth=ww; x.beginPath(); P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])); x.stroke(); } x.globalAlpha=1; }
// 舞台の動く所
function drawStage(C,al){ const x=C.x, W=C.W, H=C.H, u=C.u, t=C.t, st=C.st; x.globalAlpha=al; const z=1.04+0.05*Math.sin(t*0.0009); x.drawImage(C.bg,W/2-W*z/2,H/2-H*z/2,W*z,H*z); x.globalAlpha=1; if(al<0.25) return; x.globalCompositeOperation='lighter';
  if(st==='storm'&&(t%430)<90){ const i=Math.floor(t/430); x.globalAlpha=al*0.3; x.fillStyle='#b8c8ff'; x.fillRect(0,0,W,H); zap(x,W*hsh(i,1),-20,W*hsh(i,2),H*(0.5+0.4*hsh(i,3)),u*0.008,'190,200,255',al); }
  else if(st==='gale'||st==='plain'||st==='desert'){ x.strokeStyle=st==='desert'?'rgba(255,226,160,0.6)':'rgba(255,255,255,0.6)'; x.globalAlpha=al; x.lineWidth=Math.max(1,u*0.005); x.beginPath(); for(let i=0;i<(C.low?14:24);i++){ const l=u*(0.12+0.3*hsh(i,4)), sp=(0.9+hsh(i,5))*u*0.0026, px=W+l-((t*sp+hsh(i,6)*(W+l*2))%(W+l*2)), py=H*hsh(i,7); x.moveTo(px,py); x.lineTo(px+l,py); } x.stroke(); }
  else if(st==='volcano') gl(x,W/2,H*0.56,u*(1.1+0.1*Math.sin(t*0.02)),C_OR,0.5*al);
  x.globalCompositeOperation='source-over'; x.globalAlpha=1;
  // ただよう粒
  if(al>0.6&&Math.random()<(C.low?0.3:0.55)){ const c=BITC[st], sh=BIT[st], pal={volcano:C_OR,storm:'170,190,255',night:'214,180,255',desert:'255,220,150'}[st]; if(st==='volcano') cp(C,{x:rnd(0,W),y:H+10,vx:rnd(-0.1,0.1)*u,vy:-rnd(0.4,0.9)*u,life:1300,s0:u*0.03,s1:u*0.006,c:C_OR}); else if(st==='deep') cp(C,{sh:'drop',x:rnd(0,W),y:H+10,vx:0,vy:-rnd(0.3,0.8)*u,life:1400,s0:u*rnd(0.02,0.06),s1:u*0.05,c:'rgba(200,244,255,0.6)'}); else if(pal) cp(C,{x:rnd(0,W),y:rnd(0,H),vx:st==='desert'?-u*0.8:0,vy:-0.05*u,life:900,s0:u*0.03,s1:u*0.006,c:pal}); else if(sh&&sh!=='rock') cp(C,{sh:sh==='shard'?'drop':sh,x:rnd(0,W*1.2),y:-10,vx:-rnd(0.05,0.5)*u,vy:rnd(0.3,0.7)*u,life:1700,s0:u*(sh==='shard'?0.03:0.06),s1:u*0.03,c:c[(Math.random()*c.length)|0],r:rnd(0,6),w:rnd(-0.006,0.006)}); } }
// 光の通り道(i 番目・全部で n・s=0..1)
function meetPos(C,i,s){ const n=C.N, W=C.W, H=C.H, cx=C.cx, cy=C.cy, sd=n===3?[-1,1,0][i]:(i?1:-1), m=MEET[C.st], Rr=Math.min(W*0.4,C.u*0.6);
  if(m==='orbit'){ const a=i/n*6.283+Math.PI+s*s*11+s*2, r=Rr*Math.pow(1-s,0.75)*(1+0.6*Math.max(0,1-s*6)); return [cx+Math.cos(a)*r,cy+Math.sin(a)*r*0.72]; }
  if(m==='helix'){ const a=s*9+i/n*6.283, r=Rr*0.75*(1-s*s); return [cx+Math.cos(a)*r,lerp(H+30,cy,ease.out(s))+Math.sin(a)*r*0.25]; }
  if(m==='fall'){ const e=ease.in(s); return [cx+sd*Rr*(1-e)*(1+0.25*Math.sin(s*9)),lerp(C.bar+H*0.03,cy,0.35*s+0.65*s*s*s)+(sd===0?-H*0.04*(1-s):0)]; }
  if(m==='race'){ const px=lerp(-W*0.15,W*0.78,Math.min(1,s/0.72)), b=clamp01((s-0.72)/0.28); return [lerp(px-(i?0:W*0.08),cx,ease.io(b)),cy+sd*C.u*0.17*(1-ease.io(clamp01((s-0.45)/0.5)))+Math.abs(Math.sin(s*24+i))*-C.u*0.05*(1-b)]; }
  const q=s<0.42?s/0.42:(s<0.62?1:1), far=W*0.5+40; if(s<0.42) return [cx+sd*lerp(far,-Rr*0.95,ease.io(q)),cy+sd*Math.sin(q*3.14)*C.u*0.16]; if(s<0.66){ const k=(s-0.42)/0.24; return [cx-sd*Rr*(0.95+0.25*Math.sin(k*3.14)),cy-Math.sin(k*3.14)*C.u*0.14*sd]; } const k=(s-0.66)/0.34; return [cx-sd*Rr*0.95*(1-k*k),cy]; }
// 器: 2つの光が入って、われて出てくる物(al=こさ・k=ひびの進み 0..1)
function vessel(C,al,k){ const x=C.x, u=C.u, t=C.t, cx=C.cx, cy=C.cy, st=C.st, r=u*0.27*(1+0.04*Math.sin(t*0.03)), jx=k>0?rnd(-1,1)*u*0.012*k:0; if(al<=0.01) return; x.save(); x.translate(cx+jx,cy); x.globalAlpha=al;
  const ball=(a,b,c,rx,ry)=>{ const g=x.createRadialGradient(-r*0.3,-r*0.35,r*0.05,0,0,r*1.1); g.addColorStop(0,a); g.addColorStop(0.55,b); g.addColorStop(1,c); x.fillStyle=g; x.beginPath(); x.ellipse(0,0,rx||r,ry||r,0,0,6.283); x.fill(); };
  if(st==='ice'||st==='cave'){ const n=7, c=st==='ice'?['#ffffff','#9fe4ff','#4aa8e0','#d8f6ff']:['#fff2c0','#e0a850','#8a5628','#ffd890']; for(let i=0;i<n;i++){ const a=-Math.PI/2+(i-3)*0.42, h=r*(1.55-Math.abs(i-3)*0.2); x.save(); x.translate(0,r*0.75); x.rotate(a+Math.PI/2); x.globalAlpha=al*0.85; x.fillStyle=c[1+i%2]; x.beginPath(); x.moveTo(-r*0.24,0); x.lineTo(-r*0.24,-h*0.82); x.lineTo(0,-h*1.12); x.lineTo(r*0.24,-h*0.82); x.lineTo(r*0.24,0); x.fill(); x.fillStyle=c[3]; x.globalAlpha=al*0.6; x.beginPath(); x.moveTo(-r*0.24,0); x.lineTo(-r*0.24,-h*0.82); x.lineTo(0,-h*1.12); x.lineTo(-r*0.06,0); x.fill(); x.restore(); } }
  else if(st==='woods'){ for(let i=0;i<7;i++){ const a=(i-3)*0.3*(1+k*0.9); x.save(); x.translate(0,r*0.8); x.rotate(a); const g=x.createLinearGradient(0,0,0,-r*1.9); g.addColorStop(0,'#4aa83a'); g.addColorStop(0.4,'#ff9ac8'); g.addColorStop(1,'#fff0f8'); x.fillStyle=g; x.beginPath(); x.moveTo(0,0); x.bezierCurveTo(-r*0.75,-r*0.6,-r*0.35,-r*1.5,0,-r*1.85); x.bezierCurveTo(r*0.35,-r*1.5,r*0.75,-r*0.6,0,0); x.fill(); x.strokeStyle='rgba(200,60,130,0.35)'; x.lineWidth=u*0.004; x.stroke(); x.restore(); } }
  else if(st==='wild'){ ball('#fffbe8','#f0dcb0','#a8804a',r*0.82,r*1.08); x.fillStyle='rgba(120,160,70,0.75)'; for(const [a,b,s] of [[-0.35,-0.45,0.16],[0.3,-0.15,0.2],[-0.2,0.35,0.18],[0.28,0.6,0.13],[0.1,-0.75,0.1]]){ x.beginPath(); x.ellipse(a*r,b*r,s*r,s*r*0.8,0.4,0,6.283); x.fill(); } }
  else if(st==='deep'){ ball('rgba(240,255,255,0.95)','rgba(90,190,255,0.5)','rgba(160,240,255,0.85)'); x.fillStyle='rgba(255,255,255,0.9)'; x.beginPath(); x.ellipse(-r*0.4,-r*0.5,r*0.2,r*0.11,-0.7,0,6.283); x.fill(); }
  else if(st==='storm'||st==='desert'||st==='gale'){ for(let i=0;i<26;i++){ const rgb=st==='storm'?(i%2?'150,164,226':'34,40,86'):(st==='desert'?(i%2?'196,126,58':'244,196,120'):(i%3?'70,170,200':'236,255,255')); const a=i*2.4+t*0.006*(1+i%3*0.3), q=(i/26), rr=st==='gale'?r*(0.25+q*1.1):r*(0.3+0.85*hsh(i,9)), py=st==='gale'?r*(1.2-q*2.5):Math.sin(a)*rr*0.8; x.globalAlpha=al*(st==='gale'?0.8:0.55); const g=x.createRadialGradient(Math.cos(a)*rr,py,0,Math.cos(a)*rr,py,r*0.55); g.addColorStop(0,'rgba('+rgb+',0.95)'); g.addColorStop(1,'rgba('+rgb+',0)'); x.fillStyle=g; x.fillRect(-r*2.2,-r*2.2,r*4.4,r*4.4); } if(st==='gale'){ x.lineCap='round'; for(let i=0;i<9;i++){ const q=(i+((t*0.004)%1))/9, rr=r*(0.2+q*1.25), a=t*0.016+i*2; x.globalAlpha=al*0.95; x.strokeStyle=i%3?'#ffffff':'rgba('+C.P[i%C.N][0]+',1)'; x.lineWidth=u*0.013; x.beginPath(); x.ellipse(0,r*(1.25-q*2.6),rr,rr*0.27,0,a,a+3.9); x.stroke(); } } x.globalCompositeOperation='lighter'; if(st==='storm') for(let z=0;z<2;z++) zap(x,rnd(-1,1)*r,rnd(-1,1)*r,rnd(-1,1)*r*1.6,rnd(-1,1)*r*1.6,u*0.007,'200,210,255',al); }
  else if(st==='night'){ x.fillStyle='#0a0420'; x.beginPath(); x.arc(lerp(r*2.2,0,ease.out(Math.min(1,al*1.1))),0,r*1.12,0,6.283); x.fill(); x.globalCompositeOperation='lighter'; x.strokeStyle='rgba(226,180,255,0.9)'; x.lineWidth=u*0.014; x.beginPath(); x.arc(0,0,r*1.14,0,6.283); x.stroke(); }
  else if(st==='volcano'){ ball('#fff6c0','#ff9a2a','#a02408'); x.save(); x.beginPath(); x.arc(0,0,r,0,6.283); x.clip(); for(let i=0;i<19;i++){ const a=i*2.4, q=r*(0.28+0.72*Math.sqrt(i/19)), w=r*(0.15+0.08*hsh(i,4))*(1-0.25*k); x.fillStyle=i%2?'rgba(66,22,16,0.94)':'rgba(92,34,20,0.94)'; x.beginPath(); for(let j=0;j<6;j++){ const b=j/6*6.283+i, v=w*(0.8+0.4*hsh(i*7+j,5)); x[j?'lineTo':'moveTo'](Math.cos(a)*q+Math.cos(b)*v,Math.sin(a)*q+Math.sin(b)*v); } x.closePath(); x.fill(); } x.restore(); }
  else { ball('rgba(255,255,255,0.9)','rgba('+C.P[0][0]+',0.75)','rgba('+C.P[C.N-1][0]+',0.5)'); for(let i=0;i<6;i++){ x.strokeStyle=i%2?'#fffbe0':'rgb('+C.P[(i>>1)%C.N][0]+')'; x.lineWidth=u*(i%2?0.008:0.026); x.beginPath(); x.ellipse(0,0,r*1.25,r*(0.35+0.3*(i>>1)),t*0.003*((i>>1)+1)+(i>>1),0,6.283); x.stroke(); } }
  x.globalCompositeOperation='lighter'; x.globalAlpha=1; C.P.forEach((p,i)=>{ const a=t*0.012+i*6.283/C.N; gl(x,Math.cos(a)*r*0.3,Math.sin(a)*r*0.3,r*1.5,p[0],0.75*al); }); gl(x,0,0,r*(0.9+1.4*k),C_WH,al*(0.5+0.5*k));
  if(k>0.1){ x.strokeStyle='rgba(255,255,255,'+(0.95*al).toFixed(2)+')'; x.lineWidth=u*0.008; x.lineJoin='round'; x.beginPath(); for(let i=0;i<7;i++){ const a=i/7*6.283+0.4; x.moveTo(0,0); for(let j=1;j<5;j++){ const q=r*1.1*Math.min(1,k*1.3)*j/4, b=a+(hsh(i*5+j,8)-0.5)*0.6; x.lineTo(Math.cos(b)*q,Math.sin(b)*q); } } x.stroke(); }
  x.restore(); x.globalAlpha=1; x.globalCompositeOperation='source-over'; }
// 新しい子の絵(右向きに走る時は dir=1)
function facing(C,dir){ return ARTR[C.o.mid]?dir<0:dir>0; }
function glowTail(x,hx,hy,dx,dy,len,wid,t,al,P){ for(let i=12;i>=0;i--){ const k=i/12, off=Math.sin(t*0.02+i*1.1)*wid*0.45*k, px=hx-dx*len*k-dy*off, py=hy-dy*len*k+dx*off, s=wid*3*(1-0.7*k), p=P[i%P.length]; gl(x,px,py,s*1.4,p[0],al*0.7*(1-k*0.8)); if(k<0.6) gl(x,px,py,s*0.8,p[1],al*0.8*(1-k/0.6)); } gl(x,hx,hy,wid*2,C_WH,al*0.8); }
function cine2Events(C,t0,t1){ const X=k=>t0<k&&t1>=k, T=C.ct, u=C.u, P=C.P, cols=[]; for(const p of P) cols.push(p[0],p[1]); cols.push(C_WH);
  if(X(160)) cSfx(C,'evoCharge'); if(X(T.go-60)){ cSfx(C,'meteorUp'); C.sh=Math.max(C.sh,4); C.wf=Math.max(C.wf,0.45); }
  if(X(T.clash)){ cSfx(C,'meteorClash'); C.wf=0.85; C.sh=11; cSpark(C,C.cx,C.cy,C.low?26:44,cols,0.5,2.1,{l0:400,l1:900,s0:0.05,drag:1.8}); }
  if(X(T.born)){ cSfx(C,'fuseBurst'); C.wf=1; C.sh=12; bits(C,C.cx,C.cy,C.low?22:38,0.5,1.8); cSpark(C,C.cx,C.cy,C.low?24:44,cols,0.6,2.3,{l0:450,l1:950,s0:0.05,drag:1.5}); if(C.st==='volcano') cSpark(C,C.cx,C.cy,30,[C_OR,C_YE,C_RD],0.8,2.2,{a0:-2.4,a1:-0.7,l0:600,l1:1200,s0:0.1,g:1.8}); }
  if(X(T.born+260)){ cSfx(C,'meteorRoar'); C.sh=Math.max(C.sh,6); }
  if(X(T.arr)){ cinePx(C); C.pt.length=0; cSfx(C,'meteorFall'); C.wf=Math.max(C.wf,0.5); }
  if(X(T.hit)){ cineHit(C); C.wf=C.motion?0.9:0.45; C.sh=0; C.pt.length=0; const tx=C.tx, ty=C.ty, nd=C.low?14:24; for(let i=0;i<nd;i++){ const a=i/nd*6.283, sp=rnd(0.5,0.95)*u; cp(C,{n:1,x:tx+Math.cos(a)*u*0.05,y:ty,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*0.4,life:rnd(600,1100),s0:u*0.09,s1:u*0.28,a:0.45,drag:2.4}); } bits(C,tx,ty,C.low?16:28,0.5,1.7,{a0:-Math.PI+0.2,a1:-0.2}); cSpark(C,tx,ty,C.low?28:48,cols,0.5,2.3,{a0:-Math.PI+0.2,a1:-0.2,l0:500,l1:1100,s0:0.04,drag:0.9,g:2.4}); }
  if(X(T.name)) cineName(C); if(X(T.out)){ C.bars.forEach((b,i)=>{ b.style.transform='translateY('+(i?100:-100)+'%)'; }); if(C.nm) C.nm.style.opacity='0'; } }
function cine2Draw(C,dt){ const x=C.x, W=C.W, H=C.H, u=C.u, t=C.t, T=C.ct, P=C.P, cx=C.cx, cy=C.cy, N=C.N, F=C.F; x.setTransform(C.R,0,0,C.R,0,0); x.globalCompositeOperation='source-over'; x.globalAlpha=1; x.clearRect(0,0,W,H);
  C.sh*=Math.pow(0.02,dt/1000); if(C.sh<0.3) C.sh=0; if(C.motion) x.translate(rnd(-1,1)*C.sh,rnd(-1,1)*C.sh);
  if(t<T.go){ drawStage(C,Math.min(1,t/200)); const s=Math.min(u*0.5,W*(N===3?0.36:0.47))*(N===3&&!C.port?0.8:1), kl=clamp01((t-300)/(T.go-300)); C.mt.forEach((A,i)=>{ const sd=N===3?[-1,1,0][i]:(i?1:-1), kin=ease.out(Math.min(1,t/240)), px=W/2+sd*(Math.min(u*0.29,W*(N===3?0.33:0.26))+(1-kin)*W*0.5), py=H/2+(N===3&&!sd?-u*(C.port?0.2:0.1):0)+(1-kin)*0, fl=sd<0;
      x.globalCompositeOperation='lighter'; gl(x,px,py,s*(1.3+0.5*kl),P[i][0],0.55+0.4*kl); x.globalCompositeOperation='source-over'; if(A&&A.ok){ art(x,A,px,py,s*(1-0.45*kl*kl),0,fl,kin); art(x,A,px,py,s*(1-0.45*kl*kl),0,fl,kl,'#ffffff'); } x.globalCompositeOperation='lighter'; gl(x,px,py,s*1.1*kl,C_WH,kl*kl); x.globalCompositeOperation='source-over';
      if(t>160&&Math.random()<0.7) cp(C,{x:px+rnd(-0.4,0.4)*s,y:py+rnd(0,0.45)*s,vx:0,vy:-rnd(0.4,1)*u,life:rnd(300,600),s0:u*0.04,s1:u*0.006,c:P[i][Math.random()<0.5?0:1],drag:0.4}); }); }
  else if(t<T.born){ drawStage(C,1); const s=clamp01((t-T.go)/(T.clash-T.go)), va=clamp01((s-0.55)/0.35), vk=clamp01((t-T.clash)/(T.born-T.clash)); vessel(C,va,ease.in(vk)); x.globalCompositeOperation='lighter';
    for(let i=0;i<N;i++){ const TR=C.tr[i]; if(s<1){ const p=meetPos(C,i,s), b=meetPos(C,i,Math.max(0,s-0.02)); TR.push({x:p[0],y:p[1],t}); while(TR.length&&t-TR[0].t>430) TR.shift(); const hs=u*0.21, vx=p[0]-b[0], vy=p[1]-b[1]; trail(x,TR,t,430,u*0.12,P[i][0]); if(C.st==='gale'||C.st==='heaven'||C.st==='plain'||C.st==='desert'){ x.globalCompositeOperation='source-over'; for(let q=TR.length-1;q>=0;q-=2){ const z=1-(t-TR[q].t)/430; gl(x,TR[q].x,TR[q].y,u*0.3*z,P[i][0],0.75*z); } gl(x,p[0],p[1],hs*2.3,P[i][0],0.9); x.globalCompositeOperation='lighter'; } gl(x,p[0],p[1],hs*2.5,P[i][0],0.85); gl(x,p[0],p[1],hs,C_WH,1); const A=C.mt[i]; if(A&&A.ok){ x.globalCompositeOperation='source-over'; const fl=vx>0, ro=clamp01(1)*(fl?Math.atan2(vy,vx):Math.atan2(-vy,-vx)); art(x,A,p[0],p[1],hs*1.35,ro*0.6,fl,0.9); art(x,A,p[0],p[1],hs*1.35,ro*0.6,fl,0.45,'#ffffff'); x.globalCompositeOperation='lighter'; }
        if(Math.random()<0.8) cp(C,{x:p[0],y:p[1],vx:-vx*rnd(2,7)+rnd(-0.1,0.1)*u,vy:-vy*rnd(2,7)+rnd(-0.1,0.1)*u,life:rnd(260,520),s0:u*0.035,s1:u*0.005,c:P[i][Math.random()<0.3?1:0],drag:1}); if(C.st==='storm'&&i&&Math.random()<0.35){ const q=meetPos(C,0,s); zap(x,p[0],p[1],q[0],q[1],u*0.006,P[i][0],0.9); } }
      else trail(x,TR,t,430,u*0.12,P[i][0]); }
    if(vk>0){ const rk=ease.out(Math.min(1,vk*1.3)); x.strokeStyle='rgba(255,255,255,'+(0.9*(1-rk)).toFixed(3)+')'; x.lineWidth=u*0.03*(1-rk)+1; x.globalAlpha=1; x.beginPath(); x.arc(cx,cy,u*(0.1+0.9*rk),0,6.283); x.stroke(); if(Math.random()<0.9){ const a=rnd(0,6.283), r=u*rnd(0.5,0.8); cp(C,{x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r,vx:-Math.cos(a)*r*2.6,vy:-Math.sin(a)*r*2.6,life:360,s0:u*0.045,s1:u*0.01,c:P[(Math.random()*N)|0][0]}); } } x.globalCompositeOperation='source-over'; }
  else if(t<T.arr){ const k=(t-T.born)/(T.arr-T.born), sA=Math.min(W*0.98,(H-2*C.bar)*(C.port?1.2:0.96),u*1.0), sc=(0.35+0.65*ease.out(clamp01(k/0.25)))*(1+0.06*k), kc=clamp01((k-0.1)/0.16); drawStage(C,1); x.globalCompositeOperation='lighter';
    x.save(); x.translate(cx,cy); x.rotate(t*0.0005); for(let i=0;i<14;i++){ const a=i/14*6.283, p=P[i%N], g=x.createRadialGradient(0,0,u*0.1,0,0,u*1.1); g.addColorStop(0,'rgba('+p[1]+',0.5)'); g.addColorStop(1,'rgba('+p[0]+',0)'); x.fillStyle=g; x.beginPath(); x.moveTo(0,0); x.arc(0,0,u*1.1,a,a+0.2); x.fill(); } x.restore();
    gl(x,cx,cy,sA*sc*1.5,P[0][0],0.6); gl(x,cx,cy,sA*sc*1.1,P[N-1][0],0.45); if(k<0.4) gl(x,cx,cy,u*1.2*(1-k/0.4)+u*0.1,C_WH,1-k/0.4); for(let i=0;i<2;i++){ const rk=ease.out(clamp01((k-i*0.1)/0.5)); if(rk>0&&rk<1){ x.globalAlpha=1; x.strokeStyle='rgba('+P[i%N][1]+','+(0.9*(1-rk)).toFixed(3)+')'; x.lineWidth=u*0.03*(1-rk)+1; x.beginPath(); x.arc(cx,cy,u*(0.1+rk),0,6.283); x.stroke(); } }
    x.globalCompositeOperation='source-over'; const fl=facing(C,C.dir); art(x,F,cx,cy,sA*sc,0,fl,kc); art(x,F,cx,cy,sA*sc,0,fl,1-kc,'#ffffff');
    if(k>0.3&&Math.random()<0.9){ const a=rnd(0,6.283); cp(C,{x:cx+Math.cos(a)*sA*0.4,y:cy+Math.sin(a)*sA*0.35,vx:0,vy:-rnd(0.3,0.8)*u,life:rnd(350,700),s0:u*0.06,s1:u*0.008,c:P[(Math.random()*N)|0][(Math.random()*2)|0],drag:0.5}); } if(C.ar==='bolt'&&Math.random()<0.25) zap(x,cx+rnd(-1,1)*sA*0.45,cy-sA*0.5,cx+rnd(-1,1)*sA*0.5,cy+sA*0.4,u*0.006,P[0][1],0.9);
    if(k>0.86){ x.globalCompositeOperation='lighter'; gl(x,cx,cy,u*2*(k-0.86)/0.14,C_WH,(k-0.86)/0.14); x.globalCompositeOperation='source-over'; } }
  else if(t<T.hit) arrive(C,(t-T.arr)/(T.hit-T.arr));
  else { const g=t-T.hit, tx=C.tx, ty=C.ty; if(g<1300){ x.globalCompositeOperation='lighter'; const k1=clamp01(g/600); gl(x,tx,ty,u*(0.6+1.3*ease.out(k1)),P[0][1],0.85*(1-k1)); gl(x,tx,ty,u*(0.35+0.6*ease.out(k1)),C_WH,1-k1); const pk=clamp01(g/560); if(pk<1){ const pw=u*0.15*(1-pk)+u*0.02, ph=H*0.7*ease.out(Math.min(1,g/140)), p=P[N-1]; const g2=x.createLinearGradient(tx-pw,0,tx+pw,0); g2.addColorStop(0,'rgba('+p[0]+',0)'); g2.addColorStop(0.3,'rgba('+p[0]+','+(0.8*(1-pk)).toFixed(3)+')'); g2.addColorStop(0.5,'rgba(255,255,255,'+(1-pk).toFixed(3)+')'); g2.addColorStop(0.7,'rgba('+p[0]+','+(0.8*(1-pk)).toFixed(3)+')'); g2.addColorStop(1,'rgba('+p[0]+',0)'); x.fillStyle=g2; x.globalAlpha=1; x.fillRect(tx-pw,ty-ph,pw*2,ph); }
      for(let i=0;i<3;i++){ const rk=ease.out(clamp01((g-i*100)/(700+i*110))); if(rk>0&&rk<1){ x.globalAlpha=1; x.strokeStyle='rgba('+[C_WH,P[0][0],P[N-1][0]][i]+','+(0.95*(1-rk)).toFixed(3)+')'; x.lineWidth=u*(0.05-0.01*i)*(1-rk)+1; x.beginPath(); x.ellipse(tx,ty+u*0.02,u*(0.1+(0.8+i*0.2)*rk),u*(0.1+(0.8+i*0.2)*rk)*0.42,0,0,6.283); x.stroke(); } } if(C.ar==='bolt'&&g<380&&Math.random()<0.6) zap(x,tx+rnd(-0.3,0.3)*u,-20,tx,ty,u*0.012,P[0][0],1-g/380); x.globalCompositeOperation='source-over'; } }
  cpTick(C,dt); if(C.wf>0.004){ x.globalAlpha=Math.min(1,C.wf); x.fillStyle='#fff'; x.fillRect(-40,-40,W+80,H+80); x.globalAlpha=1; C.wf*=Math.pow(0.0015,dt/(t>=T.hit?480:300)); } cineShake(C,t-T.hit); }
// ⑤ 盤のマスへ(だんだん盤が見えてくる)
function arrive(C,k){ const x=C.x, W=C.W, H=C.H, u=C.u, t=C.t, tx=C.tx, ty=C.ty, P=C.P2, N=C.N, F=C.F, hs=u*0.5, D=C.dir, m=C.ar; drawStage(C,1-0.85*ease.out(k)); x.globalCompositeOperation='lighter'; const e=0.35*k+0.65*k*k;
  const tailBit=(hx,hy,dx,dy)=>{ for(let i=0;i<(C.low?2:4);i++) cp(C,{x:hx+rnd(-0.3,0.3)*hs,y:hy+rnd(-0.3,0.3)*hs,vx:-dx*rnd(0.3,1.2)*u+rnd(-0.1,0.1)*u,vy:-dy*rnd(0.3,1.2)*u+rnd(-0.1,0.1)*u,life:rnd(240,500),s0:u*rnd(0.03,0.08),s1:u*0.006,c:P[i%N][i%2],drag:0.7}); if(Math.random()<0.5) bits(C,hx,hy,1,0.1,0.5); };
  const fly=(hx,hy,dx,dy,len,s,rot)=>{ gl(x,hx,hy,s*2.4,P[0][0],0.5); glowTail(x,hx,hy,dx,dy,len,s*0.34,t,0.9,P); x.globalCompositeOperation='source-over'; for(let i=2;i>0;i--) art(x,F,hx-dx*s*0.34*i,hy-dy*s*0.34*i,s,rot,facing(C,dx),0.3/i,'rgb('+P[0][0]+')'); art(x,F,hx,hy,s,rot,facing(C,dx),1); tailBit(hx,hy,dx,dy); };
  if(m==='drop'){ const L=ty+H*0.15, q=0.3*D, hx=tx-q*L*(1-e), hy=ty-hs*0.3-L*(1-e), n=Math.hypot(q,1); fly(hx,hy,q/n,1/n,u*0.9,hs*(0.5+0.6*e),0.15*D); }
  else if(m==='dash'){ const hx=lerp(D>0?-hs:W+hs,tx,ease.out(k)*0.3+0.7*k), hy=ty-hs*0.35-Math.abs(Math.sin(k*9))*hs*0.25*(1-k); fly(hx,hy,D,0,u*0.9,hs*1.1,-0.12*D*Math.cos(k*9)); if(Math.random()<0.8) cp(C,{n:1,x:hx-D*hs*0.3,y:ty,vx:-D*0.3*u,vy:-0.1*u,life:500,s0:u*0.06,s1:u*0.2,a:0.5,drag:1.5}); }
  else if(m==='swoop'){ const b=q=>{ const a=1-q, p0=[D>0?-hs:W+hs,C.bar+H*0.08], p1=[tx+D*W*0.42,ty-H*0.36]; return [a*a*p0[0]+2*a*q*p1[0]+q*q*tx,a*a*p0[1]+2*a*q*p1[1]+q*q*(ty-hs*0.35)]; }, p=b(e), o=b(Math.max(0,e-0.03)), vx=p[0]-o[0], vy=p[1]-o[1], n=Math.hypot(vx,vy)||1; fly(p[0],p[1],(vx/n)||D,(vy/n)||0,u*0.9,hs*(0.7+0.6*Math.sin(k*3.14)+0.35*k),Math.atan2(vy,Math.abs(vx)+0.01)*0.5*(vx<0?-1:1)); }
  else { const rise=()=>{ const q=ease.out(clamp01((k-0.3)/0.7)), s=hs*1.25; x.save(); x.beginPath(); x.rect(-60,-60,W+120,ty+60+u*0.02); x.clip(); art(x,F,tx,ty+s*0.55-s*1.0*q,s,0,facing(C,D),1); art(x,F,tx,ty+s*0.55-s*1.0*q,s,0,facing(C,D),0.9*(1-q),m==='shadow'?'#1a0636':'#ffffff'); x.restore(); };
    if(m==='rise'){ gl(x,tx,ty,u*(0.5+0.8*k),P[0][0],0.9*k+0.1); x.strokeStyle='rgba('+P[0][1]+','+Math.min(1,k*3).toFixed(2)+')'; x.lineWidth=u*0.012; x.lineJoin='round'; x.globalAlpha=1; x.beginPath(); for(let i=0;i<9;i++){ const a=i/9*6.283; x.moveTo(tx,ty); for(let j=1;j<5;j++){ const q=u*0.42*Math.min(1,k*2)*j/4, b=a+(hsh(i*5+j,6)-0.5)*0.5; x.lineTo(tx+Math.cos(b)*q,ty+Math.sin(b)*q*0.42); } } x.stroke(); x.globalCompositeOperation='source-over'; rise(); C.sh=Math.max(C.sh,2+4*k); if(Math.random()<0.9) bits(C,tx+rnd(-0.2,0.2)*u,ty,2,0.5,1.3,{a0:-2.3,a1:-0.8}); cSpark(C,tx+rnd(-0.15,0.15)*u,ty,2,[P[0][0],P[N-1][1]],0.5,1.4,{a0:-2.1,a1:-1,l0:250,l1:520,s0:0.05}); }
    else if(m==='shadow'){ x.globalCompositeOperation='source-over'; const r=u*0.45*ease.out(Math.min(1,k*2.2)); const g=x.createRadialGradient(tx,ty,0,tx,ty,r||1); g.addColorStop(0,'rgba(8,2,24,1)'); g.addColorStop(0.7,'rgba(26,6,58,0.9)'); g.addColorStop(1,'rgba(60,20,120,0)'); x.save(); x.translate(0,ty*0.58); x.scale(1,0.42); x.fillStyle=g; x.globalAlpha=1; x.beginPath(); x.arc(tx,ty,r,0,6.283); x.fill(); x.restore(); rise(); x.globalCompositeOperation='lighter'; const ey=Math.sin(clamp01((k-0.08)/0.5)*3.14); for(const hd of (+C.o.mid===2027?[-1,0,1]:[0])) for(const sd of [-1,1]){ x.save(); x.translate(tx+hd*u*0.25+sd*u*(+C.o.mid===2027?0.055:0.09),ty-u*(0.04+(hd?0:0.03))); x.rotate(sd*0.35); x.scale(1,0.4*ey+0.01); gl(x,0,0,u*0.2,C.pd[0],1); gl(x,0,0,u*0.1,C_WH,1); x.restore(); } if(Math.random()<0.9) cp(C,{x:tx+rnd(-0.35,0.35)*u,y:ty,vx:0,vy:-rnd(0.3,0.9)*u,life:500,s0:u*0.08,s1:u*0.01,c:P[(Math.random()*N)|0][0]}); }
    else if(m==='bolt'){ gl(x,tx,ty,u*0.9*k,P[0][0],0.8); const n=k<0.55?1:3, p=P[0]; if((t%130)<80) for(let i=0;i<n;i++) zap(x,tx+rnd(-0.5,0.5)*W*(1-k*0.6),-20,tx+rnd(-1,1)*u*0.3*(1-k),ty,u*(0.008+0.018*k),p[0],1); if(k>0.5){ const q=(k-0.5)*2; x.globalCompositeOperation='source-over'; const hy=lerp(-hs,ty-hs*0.35,q*q); art(x,F,tx,hy,hs*1.2,0,facing(C,D),1); art(x,F,tx,hy,hs*1.2,0,facing(C,D),0.65,'#ffffff'); } C.sh=Math.max(C.sh,2+4*k); }
    else { x.globalCompositeOperation='source-over'; const n=C.low?16:26, sh=BIT[C.st]||'shard'; for(let i=0;i<n;i++){ const a=i/n*6.283+k*2.2, r=u*(1.1*(1-e)+0.05), c=i%2?P[i%N][0]:P[i%N][1]; shp(x,{sh:'shard',x:tx+Math.cos(a)*r,y:ty-hs*0.4+Math.sin(a)*r*0.8,s0:u*(0.1+0.08*hsh(i,2)),s1:u*0.12,r:a+1.57,age:0,c:'rgb('+c+')'},0.3); } const q=clamp01((k-0.45)/0.55); art(x,F,tx,ty-hs*0.4,hs*1.2*(0.6+0.4*q),0,facing(C,D),q); art(x,F,tx,ty-hs*0.4,hs*1.2*(0.6+0.4*q),0,facing(C,D),q*(1-q)*3,'#ffffff'); x.globalCompositeOperation='lighter'; gl(x,tx,ty-hs*0.4,u*0.9*k,P[0][1],0.7*k); } }
  x.globalCompositeOperation='source-over'; x.globalAlpha=1; C.sh=Math.max(C.sh,1+3*k*k); }
// 3Dの盤: 着いたマスの演出
function fuseLand(P,a,b){ const A=TY[a]||TY['光'], Bt=TY[b]||A, c=V(P.x,P.y+0.6,P.z); glow(c,0xffffff,4.4,240,{op:1}); glow(c,A.c2,6,460,{op:0.45}); impact(a,P,1.3,true); impact2(b,P,1.3); for(let i=0;i<3;i++) ring(P,[0xffffff,A.c,Bt.c][i],0.4,3.8+i*1.2,760+i*120,{delay:i*100,op:0.9}); pillar(P,Bt.c2,0.7,7,680,{op:0.8,widen:0.4}); decal(P,texCrack(),A.c,3.4,2400,{hold:0.35,op:0.85,grow:true}); linger(a,P,1.2); }

// ---------------------------------------------------------------- 毎フレーム・つなぎこみ
let _last=0;
// 技ごとの演出(moves_kit.js・moves.js)へ 部品を渡す
FX.kit={V,rnd,ease,after,run,emit,pt,burst,converge,glow,ring,pillar,decal,bolt,beam,beam2,dome,shake,stopMs,flash,dim,addM,kill,ctex,rockGeo,cellP,tyOf,now,octG:()=>{ if(!G_OCT) geos(); return G_OCT; },TX:{crack:texCrack,scorch:texScorch,glow:texGlow,foot:texFoot},get E(){ return E; },get B(){ return B; },get LOW(){ return LOW; },get ready(){ return !!root; },zoom(P,z,fn){ const o=CTX; CTX=(P&&z!==1)?{P,z}:null; try{ return fn(); } finally{ CTX=o; } },get X(){ return X; },onTick:null};
FX.tick=function(){ if(!root) return; const rt=performance.now(); _clk+=Math.min(100,_real?rt-_real:16)*FX.rate; _real=rt; const t=now(); const dt=Math.min(60,_last?t-_last:16); _last=t;
  for(let i=tw.length-1;i>=0;i--){ const w=tw[i]; if(t<w.t0) continue; const k=w.dur>0?Math.min(1,(t-w.t0)/w.dur):1; CTX=w.cx||null; try{ if(w.fn) w.fn(k,t-w.t0); }catch(e){ console.error('labfx',e); w.dur=0; }
    if(k>=1||w.dur<=0){ tw.splice(i,1); try{ if(w.end) w.end(); }catch(e){ console.error('labfx end',e); } } } CTX=null;
  if(FX.kit.onTick) FX.kit.onTick(t); ptTick(dt); try{ const r=B.renderer; PT.mesh.material.uniforms.uScale.value=r.domElement.height/(2*Math.tan(36*Math.PI/360))*E.S; }catch(e){} };
// 勝負ごとに呼ぶ(b=battle.js が見せる中身 MonBattle.viewIn / env=場の大きさ・カメラの見せ場の口)。演出の入口は battle.js の VIEW.attack・evolve・fusion(arena.js が渡す)
FX.patch=function(b,x,env){ B=b; X=x; E=env; LOW=!!env.LOW; K=LOW?0.55:1; NR=env.NR; NC=env.NC; };
// 盤の入れ物ができたら呼ぶ
FX.mount=function(scene){ if(root&&root.parent===scene) return; root=new THREE.Group(); scene.add(root); geos(); ptInit();
  // はじめての技でカクッとしないよう、形を1回ずつ地面の下で出しておく
  const p=V(0,-30,0); glow(p,0xffffff,0.1,60); ring(p,0xffffff,0.1,0.2,60); pillar(p,0xffffff,0.1,0.1,60); bolt(p,V(0,-29,0),0xffffff,0.01,60,{n:4}); dome(p,0xffffff,0.1,60); spikes(p,1,0xffffff,0.1,60); beam(p,V(0,-29,0),0xffffff,0.01,60); pt({x:0,y:-30,z:0,life:60,c0:0xffffff}); try{ if(FX.mk&&FX.mk.warm) FX.mk.warm(); }catch(e){} };
FX.demo=function(ty,ar,ac,tr,tc,mid){ return FX.attack({mode:'proj',ty,a:1,ar,ac,cells:[{r:tr,c:tc,k:tr+','+tc}],onHit(){},att:mid?{mid,uid:-1}:null}); };
})();

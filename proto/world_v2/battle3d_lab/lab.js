/* 3Dバトル 試作 — 本体のフィールド(3Dの地図)の上で、今の勝負(battle.js)をそのまま動かす。
 * ・ルールは battle.js のまま(1行も書きかえない)。このファイルは「見せ方」だけを差しかえる:
 *     盤の板 → その場所のフィールドの地面 / マスの高さ → 地面の高さ / カメラ → 回せる・寄る・横から映す / 移動 → 道をたどって歩く / 技の演出 → fx.js
 * ・本体(greece_town.html)は stage.html が読んで「中をのぞく口(__GEV)」を足したもの。battle.js にも同じ口(__ev)を足して読む。
 * ・座標: フィールド=メートル。盤の1マス= S メートル。盤の中(battle.js の座標)は B3D という入れ物に入れて S 倍して地図に置く。
 */
(function(){
'use strict';
const LAB=window.__LAB, G=window.__GEV, Q=new URLSearchParams(location.search);
if(!LAB||!G){ console.error('lab: stage.html から開いてください'); return; }
const NR=13, NC=9;
// 場所: フィールドの地図(map)の (x,z) を盤のまん中に置く。S=1マスの大きさ(m)。t=時間帯
const PLACES=window.LAB_PLACES;
const PK=PLACES[Q.get('place')]?Q.get('place'):'pond', P=Object.assign({},PLACES[PK]), S=P.S; if(Q.get('tt')) P.t=Q.get('tt');
const ids=(k,d)=>{ const a=(Q.get(k)||'').split(',').map(Number).filter(n=>n>0); return a.length?a:d; };
const ME=ids('me',[1022,1001]), FOE=ids('foe',[1028,1003]);
const LOW=/iPhone|iPad|Android|Mobile/i.test(navigator.userAgent)||Q.get('q')==='low';
const X=window.LABX={ P, PK, S, ready:false, log:[], fps:{n:0,t:0,v:0,min:999,hist:[]} };
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
let B=null;            // battle.js の中をのぞく口
let F={};              // フィールドの物(scene・camera・renderer など)
let B3D=null, OVL=null, bcam=null;
const say=m=>{ X.log.push(m); const el=document.getElementById('labMsg'); if(el) el.textContent=m; };

// ------------------------------------------------------------ 画面の部品(試作のラベルだけ)
function addCss(){ const st=document.createElement('style'); st.textContent=`
body>*:not(#cv):not(#mbRoot):not(.lab){display:none!important}
#mbRoot{background:transparent!important}
#labMsg{position:fixed;left:0;right:0;bottom:22%;text-align:center;z-index:9500;font:700 14px/1.4 'Hiragino Sans','Yu Gothic UI',sans-serif;color:#fff;text-shadow:0 1px 4px #000;pointer-events:none;letter-spacing:.08em}
#labBar{position:fixed;right:calc(8px + env(safe-area-inset-right));bottom:calc(46% + env(safe-area-inset-bottom));z-index:9400;display:flex;flex-direction:column;gap:8px}
#labBar button{min-width:52px;min-height:40px;border-radius:10px;border:1px solid rgba(255,255,255,.35);background:rgba(14,20,44,.72);color:#eef2ff;font:700 12px 'Hiragino Sans','Yu Gothic UI',sans-serif;padding:0 8px}
#labBar button.on{background:#2f5fb0;border-color:#9fc0ff}
#labFlash{position:fixed;inset:0;z-index:8990;pointer-events:none;opacity:0;background:#fff}
#labFps{position:fixed;left:6px;bottom:6px;z-index:9600;font:11px ui-monospace,Consolas,monospace;color:#cfe;background:rgba(0,0,0,.45);padding:2px 6px;border-radius:4px;display:none;pointer-events:none}
@media (orientation:landscape) and (max-height:540px){ #labBar{bottom:auto;top:calc(54px + env(safe-area-inset-top));right:calc(8px + env(safe-area-inset-right));flex-direction:row} }
`; document.head.appendChild(st);
  const mk=(tag,id)=>{ const e=document.createElement(tag); e.id=id; e.className='lab'; document.body.appendChild(e); return e; };
  mk('div','labMsg').textContent='場所をつくっている'; mk('div','labFlash'); const fp=mk('div','labFps'); if(Q.get('fps')) fp.style.display='block';
  const bar=mk('div','labBar'); bar.style.display='none';
  const bt=(txt,fn)=>{ const b=document.createElement('button'); b.textContent=txt; b.onclick=e=>{ e.stopPropagation(); fn(b); }; bar.appendChild(b); return b; };
  X.btnAll=bt('全体',()=>camMode(CAM.mode==='all'?'follow':'all'));
  bt('もどる',()=>{ location.href=LAB.base+'index.html'; });
}

// ------------------------------------------------------------ フィールドの準備
async function prepField(){
  for(let i=0;i<600 && !(window.WORLD&&WORLD.READY&&WORLD.READY.scene);i++) await sleep(50);
  F.scene=G('scene'); F.camera=G('camera'); F.renderer=G('renderer'); F.HERO=G('HERO'); F.CAM=G('CAM'); F.POST=G('POST'); F.sun=G('sun'); F.hemi=G('hemi'); F.amb=G('amb');
  F.groundAt=G('groundAt'); F.TER=G('TER'); F.D=G('D'); F.FP=G('FP'); F.U=G('U');
  try{ G('setTime')(P.t,true); }catch(e){}
  // 人・野生・連れ歩き・主人公は出さない(舞台だけ使う)
  G(`for(const n of NPCS){ scene.remove(n.g); try{ n.lbl.remove(); }catch(e){} n.dead=true; } NPCS.length=0; for(const m of MONS){ if(m.inst&&m.inst.root.parent) scene.remove(m.inst.root); m.dead=true; } MONS.length=0;`);
  for(const s of ['uiUpdate=function(){}','exitCheck=function(){}','partnerUpdate=function(){}','reachTick=function(){}','pickTick=function(){}','darkDraw=function(){}','blobAt=function(){}']){ try{ G(s); }catch(e){} }
  try{ G(`if(typeof FOL!=='undefined'){ for(const f of (FOL.list||FOL||[])){ const r=f&&(f.root||f.g||(f.inst&&f.inst.root)); if(r&&r.parent) r.parent.remove(r); } }`); }catch(e){}
  F.HERO.root.visible=false; G('CFG').hero.walk=0; G('CFG').hero.run=0;
  F.HERO.x=P.x; F.HERO.z=P.z; F.CAM.tx=P.x; F.CAM.tz=P.z;
  F.camera.near=0.6; F.camera.far=420; F.camera.updateProjectionMatrix(); try{ F.POST.U.uNear.value=0.6; F.POST.U.uDof.value=0.55; }catch(e){}
  // まわりの区画ができるまで待つ
  for(let i=0;i<240;i++){ await sleep(50); try{ if(WORLD.pending()===0 && i>10) break; }catch(e){} }
  try{ G('setTime')(P.t,true); }catch(e){}
}

// ------------------------------------------------------------ 盤の高さ・マスの種類(フィールドの地図から)
const lx2w=x=>P.x+x*S, lz2w=z=>P.z+z*S;
let Y0=0;                                   // 盤の基準の高さ(m)。盤の中の高さ0 = ここ
function hLocal(x,z){ return (F.groundAt(lx2w(x),lz2w(z))-Y0)/S; }
function waterAt(wx,wz){   // その地点が水の中か(小川・ため池・海)
  try{ const T=F.TER; const q=T.streamQ(wx,wz); if(T.streams&&T.streams.length&&q[0]<T.streams[0].w+0.35) return 'water'; }catch(e){}
  for(const o of F.D.objects){ if(o.t==='pond'){ const r=o.r||5, a=(wx-o.x)/(r*(o.sx||1.3)), b=(wz-o.z)/r; if(a*a+b*b<0.92) return 'water'; }
    else if(o.t==='pool'){ const hw=(o.w||8)/2, hd=(o.d||o.L||8)/2; if(Math.abs(wx-o.x)<hw&&Math.abs(wz-o.z)<hd) return 'water'; } }
  try{ if(F.TER.full(wx,wz)<0.12) return 'sea'; }catch(e){}
  return null; }
function buildGrid(){
  // 基準の高さ=盤のまん中あたりの地面
  let s=0,n=0; for(let r=4;r<9;r++) for(let c=2;c<7;c++){ s+=F.groundAt(lx2w(c-(NC-1)/2),lz2w(r-(NR-1)/2)); n++; } Y0=s/n;
  const grid=[], info=[]; const FP=F.FP||[];
  const tall=(F.D.grass&&F.D.grass.tall)||[];
  for(let r=0;r<NR;r++){ const row=[]; for(let c=0;c<NC;c++){ const lx=c-(NC-1)/2, lz=r-(NR-1)/2, wx=lx2w(lx), wz=lz2w(lz);
      let t='plain'; const wt=waterAt(wx,wz);
      if(wt) t=wt;
      else { let tree=false, hard=false; for(const f of FP){ const d=Math.hypot(f.x-wx,f.z-wz); const isTree=f.k<0.34; if(isTree){ if(d<S*0.62) tree=true; } else if(d<Math.max(f.hw,f.hd)*0.8+S*0.25) hard=true; }
        const h0=F.groundAt(wx,wz), sl=Math.max(Math.abs(F.groundAt(wx+S*0.5,wz)-F.groundAt(wx-S*0.5,wz)),Math.abs(F.groundAt(wx,wz+S*0.5)-F.groundAt(wx,wz-S*0.5)))/S;
        let grass=false; for(const e of tall){ const a=(wx-e[0])/e[2], b=(wz-e[1])/e[3]; if(a*a+b*b<1) grass=true; }
        if(hard) t='ruins'; else if(tree||grass) t='forest'; else if(sl>0.42) t='wasteland';
        info.push([r,c,+h0.toFixed(2),+sl.toFixed(2)]); }
      row.push(t); } grid.push(row); }
  // 陣地のまん中(リーダーの置き場)とそのとなりは、立てる所にしておく
  for(const r of [0,NR-1]) for(let c=3;c<=5;c++) if(grid[r][c]==='water'||grid[r][c]==='sea') grid[r][c]='plain';
  X.grid=grid; X.Y0=Y0; return grid; }

// マス目の線と、マスの種類のうすい色(地面に沿わせる)
const TINT={forest:0x2f8a3c, wasteland:0xb98a4a, ruins:0xe9dfc2, water:0x4fc3e8, sea:0x2a78d0, lava:0xff5a20, snow:0xf2f8ff, gloom:0x8a50c0};
function buildOverlay(){
  if(OVL){ B3D.remove(OVL); OVL.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.material) o.material.dispose(); }); }
  OVL=new THREE.Group(); OVL.renderOrder=2; B3D.add(OVL);
  const H=B('heightAt'), terr=B('state').terrain, x0=-(NC)/2, z0=-(NR)/2, N=4, pos=[];
  const seg=(ax,az,bx,bz)=>{ for(let i=0;i<N;i++){ const u=i/N, v=(i+1)/N; const x1=ax+(bx-ax)*u, z1=az+(bz-az)*u, x2=ax+(bx-ax)*v, z2=az+(bz-az)*v; pos.push(x1,H(x1,z1)+0.035,z1, x2,H(x2,z2)+0.035,z2); } };
  for(let r=0;r<=NR;r++) for(let c=0;c<NC;c++) seg(x0+c,z0+r,x0+c+1,z0+r);
  for(let c=0;c<=NC;c++) for(let r=0;r<NR;r++) seg(x0+c,z0+r,x0+c,z0+r+1);
  const lg=new THREE.BufferGeometry(); lg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  const lines=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:P.t==='night'?0.26:0.3,depthWrite:false,fog:false})); lines.renderOrder=2; OVL.add(lines);
  // 陣地(青・赤)とまん中の3列(金)の色板: battle.js は1マス1枚(81回の描画) → 色ごとに1枚にまとめて、うすくする
  const zone={}; for(const m of B('gridGroup').children){ if(!m.material||!m.material.color||m.userData.labHide) continue; const k=m.material.color.getHex(); if(k!==0x2f6bd0&&k!==0xd0432f&&k!==0xffd24a) continue; m.userData.labHide=1; m.visible=false; (zone[k]=zone[k]||[]).push(m.geometry); }
  for(const k in zone){ const p=[], idx=[]; for(const g of zone[k]){ const a=g.attributes.position, b=p.length/3; for(let i=0;i<a.count;i++) p.push(a.getX(i),a.getY(i)+0.004,a.getZ(i)); const I=g.index.array; for(let i=0;i<I.length;i++) idx.push(b+I[i]); }
    const g2=new THREE.BufferGeometry(); g2.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g2.setIndex(idx); const m=new THREE.Mesh(g2,new THREE.MeshBasicMaterial({color:+k,transparent:true,opacity:(+k===0xffd24a)?0.1:0.11,depthWrite:false,fog:false})); m.renderOrder=1; OVL.add(m); }
  // 闘気の水晶と光の柱は、寄って見ると大きすぎる → 小さく
  B('structGroup').traverse(o=>{ if(o.userData.labS) return; if(o.isMesh&&o.geometry&&o.geometry.type==='OctahedronGeometry'){ o.userData.labS=1; o.scale.multiplyScalar(0.55); } else if(o.isSprite&&o.scale.y>2.5){ o.userData.labS=1; o.scale.multiplyScalar(0.45); } });
  // 種類ごとに1枚にまとめる
  const by={}; for(let r=0;r<NR;r++) for(let c=0;c<NC;c++){ const t=terr[r][c]; if(!TINT[t]) continue; (by[t]=by[t]||[]).push([r,c]); }
  for(const t in by){ const p=[], idx=[]; const M=3; for(const [r,c] of by[t]){ const cx=c-(NC-1)/2, cz=r-(NR-1)/2, b=p.length/3;
      for(let j=0;j<=M;j++) for(let i=0;i<=M;i++){ const x=cx-0.46+0.92*i/M, z=cz-0.46+0.92*j/M; p.push(x,H(x,z)+0.022,z); }
      for(let j=0;j<M;j++) for(let i=0;i<M;i++){ const a=b+j*(M+1)+i; idx.push(a,a+M+1,a+1, a+1,a+M+1,a+M+2); } }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setIndex(idx);
    const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:TINT[t],transparent:true,opacity:(t==='water'||t==='sea')?0.1:0.2,depthWrite:false,fog:false})); m.renderOrder=1; OVL.add(m); }
}

// ------------------------------------------------------------ カメラ(フィールドの座標・メートル)
//   yaw=0 は自分の陣(盤の手前)の後ろから。指1本=回す / 2本=寄せ・引き＋ずらす / ホイール=寄せ・引き。
//   mode: all=全体 / follow=動く子・選んだ子へ寄る。攻撃の間は横から映す(shot)。進化・融合はまわりこむ(orbit)。
const YAW0=0.36; const CAM={ mode:'follow', yaw:YAW0, pitch:0.7, zoom:1, panx:0, panz:0, cur:null, focus:null, shot:null };
const _v=new THREE.Vector3();
function aspect(){ return innerWidth/Math.max(1,innerHeight); }
function portrait(){ return innerWidth*VR.kx<innerHeight*VR.ky*0.9; }
function l2w(x,y,z,out){ return (out||new THREE.Vector3()).set(P.x+x*S, Y0+y*S, P.z+z*S); }
// 勝負の画面で盤が見える所(mb-cv: 上のバーと下の帯の間・横向きは左側)のまん中へ、絵のまん中をずらす
let VR={dx:0,dy:0,kx:1,ky:1,key:''};
function viewSync(){ const cv=document.getElementById('mb-cv'); const W=innerWidth,H=innerHeight; let r=cv&&cv.getBoundingClientRect(); if(!r||r.width<20||r.height<20) r={left:0,top:0,width:W,height:H};
  const dx=Math.round(W/2-(r.left+r.width/2)), dy=Math.round(H/2-(r.top+r.height/2)); const key=W+'x'+H+'|'+dx+'|'+dy+'|'+Math.round(r.width);
  if(key!==VR.key){ VR={dx,dy,kx:r.width/W,ky:r.height/H,key}; for(const cam of [F.camera,bcam]){ if(!cam) continue; if(dx||dy) cam.setViewOffset(W,H,dx,dy,W,H); else if(cam.view) cam.clearViewOffset(); } } }
function LIM(mx,my0,my1){ return {x:VR.kx*mx, y0:-VR.ky*my0, y1:VR.ky*my1}; }   // 見える所のまん中(cx,cy)からの幅
function vcx(){ return -2*VR.dx/innerWidth; } function vcy(){ return 2*VR.dy/innerHeight; }
function fitDist(pts, yaw, pitch, tgt, lim){   // pts(ワールド)が画面の内側に入る いちばん近い距離
  const cam=fitDist.c||(fitDist.c=new THREE.PerspectiveCamera()); cam.fov=BASE_FOV; cam.aspect=aspect(); cam.near=0.5; cam.far=500; if(VR.dx||VR.dy) cam.setViewOffset(innerWidth,innerHeight,VR.dx,VR.dy,innerWidth,innerHeight); else if(cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix();
  const L=lim||LIM(0.9,0.8,0.8), cx=vcx(), cy=vcy(); let lo=3, hi=120;
  for(let i=0;i<18;i++){ const d=(lo+hi)/2; cam.position.set(tgt.x+Math.sin(yaw)*Math.cos(pitch)*d, tgt.y+Math.sin(pitch)*d, tgt.z+Math.cos(yaw)*Math.cos(pitch)*d); cam.lookAt(tgt.x,tgt.y,tgt.z); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    let ok=true; for(const p of pts){ _v.copy(p).project(cam); if(_v.z>1||Math.abs(_v.x-cx)>L.x||_v.y-cy<L.y0||_v.y-cy>L.y1){ ok=false; break; } } if(ok) hi=d; else lo=d; }
  return hi; }
function boardPts(r0,r1){ const a=[]; for(const r of [r0,r1]) for(const c of [-0.5,NC-0.5]){ const x=c-(NC-1)/2, z=r-(NR-1)/2; a.push(l2w(x,hLocal(x,z),z)); a.push(l2w(x,hLocal(x,z)+1.2,z)); } return a; }
function camMode(m){ CAM.mode=m; CAM.panx=CAM.panz=0; CAM.zoom=1; if(X.btnAll) X.btnAll.classList.toggle('on',m==='all'); }
function unitWorld(uid){ const s=B('sprites')[uid]; if(!s) return null; const p=s.grp.position; return l2w(p.x,p.y,p.z); }
function camGoal(now){
  const st=B('state'); const ph=st&&st.phase; const g={};
  const lim=LIM(portrait()?0.8:0.9,0.84,portrait()?0.8:0.6);
  const sh=CAM.shot;
  if(sh && now<sh.until){   // 見せ場
    if(sh.kind==='side'){ g.t=sh.t.clone(); g.yaw=sh.yaw; g.pitch=sh.pitch; g.dist=sh.dist; }
    else { const k=(now-sh.t0)/Math.max(1,sh.until-sh.t0); g.t=sh.t.clone(); g.yaw=sh.yaw0+k*sh.turn; g.pitch=sh.pitch; g.dist=sh.dist*(1-0.12*Math.sin(k*Math.PI)); }
    g.k=sh.k||7; return g; }
  if(sh){ CAM.shot=null; }
  if(ph==='place'){ const pts=boardPts(NR-4.2,NR-0.5); const t=l2w(0,hLocal(0,(NR-1)/2-1.2),(NR-1)/2-1.4); g.yaw=(CAM.yaw-YAW0)*0.5; g.pitch=portrait()?0.95:0.7; g.t=t; g.dist=fitDist(pts,g.yaw,g.pitch,t,lim); g.k=4; }
  else if(CAM.mode==='all' || (!CAM.focus && !(function(){ try{ const sl=B('sel'); if(sl){ CAM.focus={uid:sl.uid}; return true; } }catch(e){} return false; })())){ const t=l2w(0,hLocal(0,0),portrait()?0:0.4); g.yaw=CAM.yaw-YAW0; g.pitch=Math.max(CAM.pitch,portrait()?1.0:0.72); g.t=t; g.dist=fitDist(boardPts(-0.5,NR-0.5),g.yaw,g.pitch,t,lim); g.k=4; }
  else { let t=null; const sp=B('sprites');
    for(const uid in sp){ const s=sp[uid]; if(s.move){ t=unitWorld(uid); CAM.focus={uid:+uid}; break; } }
    if(!t){ let sl=null; try{ sl=B('sel'); }catch(e){} if(sl&&sl.owner===0&&st.units[sl.uid]){ t=unitWorld(sl.uid); CAM.focus={uid:sl.uid}; } }   // 自分の番: 選んでいる子
    if(!t && CAM.focus.uid!=null) t=unitWorld(CAM.focus.uid);
    if(!t){ const f=CAM.focus; const x=(f.c||0)-(NC-1)/2, z=(f.r||0)-(NR-1)/2; t=l2w(x,hLocal(x,z),z); }
    t.y+=0.55*S; g.t=t; g.yaw=CAM.yaw; g.pitch=CAM.pitch; g.dist=(portrait()?27:15.5)*S/1.55; g.k=5; }
  g.dist*=CAM.zoom; g.t.x+=CAM.panx; g.t.z+=CAM.panz; return g; }
function camTick(dt){
  const now=performance.now(), g=camGoal(now), c=CAM.cur||(CAM.cur={x:g.t.x,y:g.t.y,z:g.t.z,yaw:g.yaw,pitch:g.pitch,dist:g.dist});
  const k=1-Math.exp(-dt*(g.k||5)); let dy=g.yaw-c.yaw; while(dy>Math.PI) dy-=Math.PI*2; while(dy<-Math.PI) dy+=Math.PI*2;
  c.x+=(g.t.x-c.x)*k; c.y+=(g.t.y-c.y)*k; c.z+=(g.t.z-c.z)*k; c.yaw+=dy*k; c.pitch+=(g.pitch-c.pitch)*k; c.dist+=(g.dist-c.dist)*k;
  const cam=F.camera; let px=c.x+Math.sin(c.yaw)*Math.cos(c.pitch)*c.dist, py=c.y+Math.sin(c.pitch)*c.dist, pz=c.z+Math.cos(c.yaw)*Math.cos(c.pitch)*c.dist;
  const gy=F.groundAt(px,pz)+0.7; if(py<gy) py=gy;   // 地面にもぐらない
  cam.position.set(px,py,pz); cam.lookAt(c.x,c.y,c.z); cam.updateMatrixWorld();
  // フィールドの仕組み(区画の出し入れ・影・ピント)は「主人公のいる所」を見ている → 注目点を主人公の位置として渡す
  F.HERO.x=c.x; F.HERO.z=c.z; F.CAM.tx=c.x; F.CAM.tz=c.z; F.CAM.ty=c.y; try{ F.POST.U.uFocus.value=c.dist; }catch(e){}
}
// battle.js から見たカメラ(盤の中の座標)。画面への写し方は本物と同じになる
function syncProxy(){ if(!bcam) return; const cam=F.camera; bcam.fov=cam.fov; bcam.aspect=cam.aspect; bcam.near=cam.near/S; bcam.far=cam.far/S; bcam.view=(cam.view&&cam.view.enabled)?Object.assign({},cam.view):null; bcam.updateProjectionMatrix();
  bcam.position.set((cam.position.x-P.x)/S,(cam.position.y-Y0)/S,(cam.position.z-P.z)/S); bcam.quaternion.copy(cam.quaternion); bcam.updateMatrixWorld(true); bcam.matrixWorldInverse.copy(bcam.matrixWorld).invert(); }
function proxyBack(){ const cam=F.camera; cam.position.set(P.x+bcam.position.x*S, Y0+bcam.position.y*S, P.z+bcam.position.z*S); if(Math.abs(cam.fov-bcam.fov)>1e-4){ cam.fov=bcam.fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); }
const BASE_FOV=36;
// 攻撃の見せ場: 撃つ子と当たる子を横から
function shotSide(a, cells, holdMs){
  if(!cells||!cells.length){ return; }
  const A=l2w(a.c-(NC-1)/2, hLocal(a.c-(NC-1)/2,a.r-(NR-1)/2), a.r-(NR-1)/2);
  let mx=0,mz=0,my=0,n=0; const pts=[A.clone(), A.clone().setY(A.y+1.5*S)];
  for(const q of cells){ const x=q.c-(NC-1)/2, z=q.r-(NR-1)/2; const w=l2w(x,hLocal(x,z),z); mx+=w.x; mz+=w.z; my+=w.y; n++; pts.push(w, w.clone().setY(w.y+1.7*S)); }
  mx/=n; mz/=n; my/=n; const dx=mx-A.x, dz=mz-A.z; const dir=Math.atan2(dx,dz);
  let y1=dir+Math.PI/2*0.82, y2=dir-Math.PI/2*0.82; const cy=CAM.cur?CAM.cur.yaw:CAM.yaw; const ad=(p,q)=>{ let d=p-q; while(d>Math.PI) d-=Math.PI*2; while(d<-Math.PI) d+=Math.PI*2; return Math.abs(d); };
  const yaw=ad(y1,cy)<=ad(y2,cy)?y1:y2; const t=new THREE.Vector3((A.x+mx)/2,(A.y+my)/2+0.7*S,(A.z+mz)/2);
  const pitch=portrait()?0.4:0.34; const dist=Math.max(S*7, fitDist(pts,yaw,pitch,t,portrait()?LIM(0.5,0.6,0.6):LIM(0.7,0.62,0.6)));
  const now=performance.now(); CAM.shot={kind:'side', t, yaw, pitch, dist, t0:now, until:now+holdMs, k:6.5, fx:true}; }
function shotOrbit(r,c,ms,pad){ const x=c-(NC-1)/2, z=r-(NR-1)/2; const t=l2w(x,hLocal(x,z)+0.8,z); const now=performance.now();
  CAM.shot={kind:'orbit', t, yaw0:(CAM.cur?CAM.cur.yaw:0), turn:Math.PI*1.1, pitch:0.3, dist:S*(portrait()?8.5:6.2)*(pad||1), t0:now, until:now+ms, k:6}; }
X.fitDist=fitDist; X.boardPts=boardPts; X.LIM=LIM; X.VRf=()=>VR; X.F=F; X.shotSide=shotSide; X.shotOrbit=shotOrbit; X.CAM=CAM; X.camMode=camMode;

// 指: 1本=回す・2本=寄せ/引き＋ずらす(タップは battle.js がそのまま受ける)
function wireTouch(cv){
  const pt=new Map(); let drag=null, pinch=null; const CV=()=>B('CAMV');
  cv.addEventListener('pointerdown',e=>{ if(e.isPrimary){ pt.clear(); pinch=null; } pt.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pt.size===1){ drag={x:e.clientX,y:e.clientY,on:false}; CV().dragged=false; }
    else if(pt.size===2){ const [p,q]=[...pt.values()]; pinch={d:Math.hypot(p.x-q.x,p.y-q.y)||1,z:CAM.zoom,cx:(p.x+q.x)/2,cy:(p.y+q.y)/2}; drag=null; CV().dragged=true; try{ B('clearTimeout(_lpTimer); _lpTimer=0;'); }catch(err){} } },true);
  cv.addEventListener('pointermove',e=>{ if(!pt.has(e.pointerId)) return; pt.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinch&&pt.size>=2){ const [p,q]=[...pt.values()]; const dd=Math.hypot(p.x-q.x,p.y-q.y)||1; CAM.zoom=clamp(pinch.z*pinch.d/dd,0.35,1.7);
      const cx=(p.x+q.x)/2, cy=(p.y+q.y)/2, mx=cx-pinch.cx, my=cy-pinch.cy; pinch.cx=cx; pinch.cy=cy; const k=(CAM.cur?CAM.cur.dist:20)/Math.max(300,innerHeight)*0.9, yw=CAM.cur?CAM.cur.yaw:0;
      CAM.panx-=(Math.cos(yw)*mx+Math.sin(yw)*my)*k; CAM.panz-=(-Math.sin(yw)*mx+Math.cos(yw)*my)*k; CAM.panx=clamp(CAM.panx,-12,12); CAM.panz=clamp(CAM.panz,-14,14); if(CAM.shot) CAM.shot=null; return; }
    if(!drag) return; const mx=e.clientX-drag.x, my=e.clientY-drag.y;
    if(!drag.on){ if(Math.hypot(mx,my)<14) return; drag.on=true; CV().dragged=true; try{ B('clearTimeout(_lpTimer); _lpTimer=0;'); }catch(err){} if(CAM.shot) CAM.shot=null; }
    CAM.yaw-=mx*0.0075; CAM.pitch=clamp(CAM.pitch+my*0.005,0.16,1.35); drag.x=e.clientX; drag.y=e.clientY; },true);
  const up=e=>{ pt.delete(e.pointerId); if(pt.size<2) pinch=null; if(pt.size===0) drag=null; };
  cv.addEventListener('pointerup',up,true); cv.addEventListener('pointercancel',up,true);
  cv.addEventListener('wheel',e=>{ e.preventDefault(); CAM.zoom=clamp(CAM.zoom*Math.exp(e.deltaY*0.0012),0.35,1.7); },{passive:false});
}

// ------------------------------------------------------------ 触った所のマス・子(盤の中の座標で光線をたどる)
function pickAt(px,py){
  const nx=(px/innerWidth)*2-1, ny=-(py/innerHeight)*2+1; const o=bcam.position, d=new THREE.Vector3(nx,ny,0.5).unproject(bcam).sub(o).normalize();
  const H=B('heightAt'), sp=B('sprites'), st=B('state'); const us=[]; let cell=null; const seen={};
  const cyl=[]; for(const uid in sp){ const s=sp[uid], u=st.units[uid]; if(!u) continue; const h=(s.m3d&&s.m3d.h)||s.sc||1; cyl.push({uid:+uid,x:s.grp.position.x,y:s.grp.position.y,z:s.grp.position.z,h:h*1.02,r:Math.max(0.3,Math.min(0.62,h*0.36))}); }
  const p=new THREE.Vector3();
  for(let t=0.5;t<140;t+=0.08){ p.copy(o).addScaledVector(d,t);
    for(const q of cyl){ if(seen[q.uid]) continue; if(p.y>=q.y&&p.y<=q.y+q.h&&Math.hypot(p.x-q.x,p.z-q.z)<q.r){ seen[q.uid]=1; us.push(q.uid); } }
    if(p.y<=H(p.x,p.z)){ const c=Math.round(p.x+(NC-1)/2), r=Math.round(p.z+(NR-1)/2); if(r>=0&&c>=0&&r<NR&&c<NC) cell=[r,c]; break; } }
  return {us,cell}; }
X.pickAt=pickAt;
// 確認用: 決めた子に決めた技を撃たせる(番・1ターン目の決まりを外して)
X.testAtk=function(a,b,id){ const st=B('state'); st.turn=Math.max(3,st.turn||0); const A=st.units[a]; if(!A) return false; A.wait=false; A.acted=false; A.moved=false; return MonBattle._dbg.atkMv(a,b,id); };
X.testPut=function(list){ for(const [u,r,c] of list) MonBattle._dbg.put(u,r,c); };

// ------------------------------------------------------------ 移動: 道をたどって歩く・走る
function findPath(r0,c0,r1,c1,owner){ const st=B('state'); const key=(r,c)=>r*NC+c; const prev=new Map([[key(r0,c0),-1]]); const q=[[r0,c0]]; const D8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  while(q.length){ const [r,c]=q.shift(); if(r===r1&&c===c1) break;
    for(const [dr,dc] of D8){ const nr=r+dr, nc=c+dc; if(nr<0||nc<0||nr>=NR||nc>=NC||prev.has(key(nr,nc))) continue; const uid=st.board[nr][nc]; const u=uid!=null?st.units[uid]:null;
      if(u && u.owner!==owner && !(nr===r1&&nc===c1)) continue; prev.set(key(nr,nc),key(r,c)); q.push([nr,nc]); } }
  if(!prev.has(key(r1,c1))) return [[r0,c0],[r1,c1]]; const out=[]; let k=key(r1,c1); while(k!==-1){ out.push([Math.floor(k/NC),k%NC]); k=prev.get(k); } return out.reverse(); }
function walkPre(){ const sp=B('sprites'), st=B('state'), now=performance.now(), H=B('heightAt');
  for(const uid in sp){ const s=sp[uid], m=s.move; if(!m) continue; const u=st.units[uid];
    if(!m.lab){ const fr=Math.round(m.fz+(NR-1)/2), fc=Math.round(m.fx+(NC-1)/2), tr=Math.round(m.tz+(NR-1)/2), tc=Math.round(m.tx+(NC-1)/2);
      const cells=findPath(clamp(fr,0,NR-1),clamp(fc,0,NC-1),tr,tc,u?u.owner:0); const pts=cells.map(([r,c])=>[c-(NC-1)/2, r-(NR-1)/2]); pts[0]=[m.fx,m.fz]; pts[pts.length-1]=[m.tx,m.tz];
      const len=[0]; for(let i=1;i<pts.length;i++) len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
      const L=len[len.length-1]||1; const run=L>2.6; m.lab={pts,len,L,run,fin:[m.tx,m.ty,m.tz]}; m.dur=Math.max(260,L*(run?250:400)); }
    const Lb=m.lab, k=clamp((now-m.t0)/m.dur,0,1), d=(k*k*(3-2*k)*0.35+k*0.65)*Lb.L; let i=1; while(i<Lb.len.length-1&&Lb.len[i]<d) i++;
    const a=Lb.pts[i-1], b=Lb.pts[i], f=clamp((d-Lb.len[i-1])/Math.max(1e-4,Lb.len[i]-Lb.len[i-1]),0,1); Lb.x=a[0]+(b[0]-a[0])*f; Lb.z=a[1]+(b[1]-a[1])*f; Lb.y=H(Lb.x,Lb.z);
    if(k>=1){ m.fx=a[0]; m.fz=a[1]; m.tx=Lb.fin[0]; m.ty=Lb.fin[1]; m.tz=Lb.fin[2]; Lb.x=m.tx; Lb.y=m.ty; Lb.z=m.tz; } else { m.fx=a[0]; m.fz=a[1]; m.tx=b[0]; m.tz=b[1]; }   // 向き=いまの区間
    s._lab=Lb; } }
function walkPost(){ const sp=B('sprites');
  for(const uid in sp){ const s=sp[uid]; const Lb=s._lab; if(!Lb) continue; s.grp.position.set(Lb.x,Lb.y,Lb.z);
    if(s.m3d && s.move && !Lb.run && s.m3d.cur==='Run' && s.m3d.act.Walk){ try{ B('m3dPlay')(s.m3d,'Walk',0.1); }catch(e){} }
    if(!s.move) s._lab=null; }
  // 夜など暗い地図では、子だけ自分の色で少し光らせる(設定画の色が分かるように)
  if(X.unitGlow>0.01) for(const uid in sp){ const I=sp[uid].m3d; if(!I) continue; for(const m of I.mats){ if(!m.emissive) continue; if(m.map&&m.emissiveMap!==m.map){ m.emissiveMap=m.map; m.needsUpdate=true; } const g=X.unitGlow; if(m.emissive.r<g) m.emissive.r=g; if(m.emissive.g<g) m.emissive.g=g; if(m.emissive.b<g) m.emissive.b=g; } }
  if(CAM.shot) for(const uid in sp){ const s=sp[uid]; if(s.lsp) s.lsp.visible=false; } }   // 見せ場の間は大きな名札を出さない

// ------------------------------------------------------------ 勝負(battle.js)を読んで、見せ方を差しかえる
async function loadBattle(){
  let src=await LAB.fetch(LAB.game+'../battle/battle.js',{cache:'no-cache'}).then(r=>r.text());
  const A='root.MonBattle=API;'; if(src.indexOf(A)<0) throw new Error('battle.js の形が変わっている');
  src=src.replace(A,'API.__ev=function(s){ return eval(s); }; '+A)+'\n//# sourceURL=battle_lab.js';
  const sc=document.createElement('script'); sc.textContent=src; document.head.appendChild(sc);
  if(!window.MonBattle||!MonBattle.__ev) throw new Error('battle.js が動かない');
  B=MonBattle.__ev; X.B=B; B('CFG').base=new URL('../battle/',LAB.game).href;
  await MonBattle.init({});
}
function patchBattle(){
  window.__LABB={ hLocal, pickAt, syncProxy, walkPre, walkPost,
    focus(r,c){ const u=B('unitAt')(r,c); CAM.focus=u?{uid:u.uid,r,c}:{r,c}; },
    show(cells,o){ if(!o||!o.fx){ if(cells&&cells[0]){ const q=cells[0]; this.focus(q.r!=null?q.r:q[0], q.c!=null?q.c:q[1]); } return; }
      const cs=cells.map(q=>Array.isArray(q)?{r:q[0],c:q[1]}:q).filter(q=>q&&q.r!=null&&q.r>=0); if(cs.length<2) return; shotSide(cs[0], cs.slice(1), Math.max(1700,(o.hold||900)+1300)); },
    all(){ camMode(CAM.mode==='all'?'follow':'all'); } };
  // 高さ: マスの種類で決めた段ではなく、その場所の地面
  B(`cellH=function(r,c){ return window.__LABB.hLocal(Math.min(NC-1,Math.max(0,c))-(NC-1)/2, Math.min(NR-1,Math.max(0,r))-(NR-1)/2); };
     heightAt=function(x,z){ return window.__LABB.hLocal(x,z); };`);
  // カメラ: battle.js の決まった見下ろしをやめて、試作のカメラに任せる
  B(`fit=function(){ const hud=$id('hud'), on=!!(state&&(state.phase==='battle'||state.phase==='end')); if(hud && hud._on!==on){ hud._on=on; hud.style.display=on?'':'none'; }
       const pb=(state&&state.phase==='place')?$id('placeBar'):null; const side=sideLayout(); if(ROOT){ const sp=!!(side&&pb); if(ROOT._sp!==sp){ ROOT._sp=sp; ROOT.classList.toggle('mb-sidePlace',sp); } }
       const b=$id('camAll'); if(b&&b.style.display!=='none') b.style.display='none';
       if(!camera) return; camera.fov=${BASE_FOV}; window.__LABB.syncProxy(); _camDist=camera.position.length(); };
     camOn=function(){ return false; };
     camFocus=function(r,c,lock){ window.__LABB.focus(r,c); };
     camShow=function(cells,o){ window.__LABB.show(cells||[],o||{}); };
     camAll=function(){ window.__LABB.all(); };
     animate=function(){};
     window.__LABB.tick=function(){ if(!BT.loop||!renderer) return; _frameNo++; BT.frames=(BT.frames||0)+1; fit(); applyShake(); applyCamPunch();
       if(!fx2Frozen()){ PART.begin(); updateEffects(); tfxUpdate(); PART.flush(); updateAmbient(); window.__LABB.walkPre(); updateSpriteIdle(); window.__LABB.walkPost(); if(window.LabFX&&LabFX.tick) LabFX.tick(); }
       const t=performance.now()*0.001; updateHL(t); monUniforms(camera,sunLight,monLightLevel([hemiLight,ambLight,sunLight,fillLight])); };
     onPick=function(ev){ if(!pickEnabled) return; window._lastPickPx=[ev.clientX,ev.clientY]; const k=window.__LABB.pickAt(ev.clientX,ev.clientY);
       const hitU=k.us.map(id=>state.units[id]).filter(u=>u&&!(sel&&u.uid===sel.uid)); let spriteCell=null;
       if(hitU.length){ const isDone=u=>u.owner===0&&u.moved&&u.acted; const ch=hitU.find(u=>!isDone(u))||hitU[0]; spriteCell=[ch.r,ch.c]; }
       handlePick(spriteCell, k.cell); };
     unitAtScreen=function(px,py){ if(!state) return null; const k=window.__LABB.pickAt(px,py); if(k.us.length) return state.units[k.us[0]]||null; return k.cell?unitAt(k.cell[0],k.cell[1]):null; };`);
  // 盤の板・盤の外の景色・空は出さない(フィールドの地図がその役)。作り直すたびに隠す
  B(`{ const bt0=buildTerrain; buildTerrain=function(){ bt0(); window.__LABB.prune&&window.__LABB.prune(); };
       const bf0=buildFarScape; buildFarScape=function(k){ bf0(k); window.__LABB.prune&&window.__LABB.prune(); };
       setBoardVisible=function(v){ for(const g of [gridGroup,structGroup,unitGroup,fxGroup]) if(g) g.visible=v; if(tileGroup) tileGroup.visible=false; if(decoGroup) decoGroup.visible=false; }; }`);
  window.__LABB.prune=function(){ try{ B(`tileGroup.visible=false; decoGroup.visible=false; if(typeof farGroup!=='undefined'&&farGroup) farGroup.visible=false; if(typeof skyDome!=='undefined'&&skyDome) skyDome.visible=false; if(typeof cloudLayer!=='undefined'&&cloudLayer) cloudLayer.visible=false;`); }catch(e){ console.warn('lab prune',e&&e.message); }
    try{ if(B3D&&B('state')) buildOverlay(); }catch(e){ console.warn('lab overlay',e&&e.message); } };
  X.dump=function(){ const o=[]; B('structGroup').traverse(m=>{ if(m.material) o.push(m.type+':'+(m.geometry?m.geometry.type:'')+':'+m.material.blending+':'+m.scale.toArray().map(v=>+v.toFixed(2)).join('/')); }); const g={}; B('gridGroup').children.forEach(m=>{ const k=m.material.color.getHexString()+':'+m.material.opacity; g[k]=(g[k]||0)+1; }); return {st:o.slice(0,30), g, fxg:B('fxGroup').children.length}; };
  if(window.LabFX&&LabFX.patch) LabFX.patch(B, X, {S, NR, NC, LOW, P, shotOrbit, shotSide, l2w, hLocal});
}

function graft(){
  const bs=B('scene'); bcam=B('camera');
  B3D=new THREE.Group(); B3D.position.set(P.x,Y0,P.z); B3D.scale.setScalar(S); F.scene.add(B3D); B3D.add(bs); bs.background=null; bs.fog=null;
  B(`scene.remove(hemiLight); scene.remove(ambLight); scene.remove(sunLight); scene.remove(sunLight.target); scene.remove(fillLight);`);
  X.B3D=B3D; window.__LABB.prune(); if(window.LabFX&&LabFX.mount) LabFX.mount(bs);
  lightSync();
}
// 子の明るさ(battle.js の子の材質は自前の光の強さを見る) = フィールドの時間帯に合わせる
function lightSync(){ try{ const k0=(F.hemi.intensity+F.sun.intensity)/1.2; X.unitGlow=P.t==='night'?0.3:(P.t==='evening'?0.1:clamp((0.8-k0)*1.1,0,0.5)); X.lightK=k0; const k=clamp(k0,0.6,1.15); const sl=B('sunLight'); sl.intensity=1.3*k; B('hemiLight').intensity=0.6*k; B('ambLight').intensity=0.26*k; B('fillLight').intensity=0.4*k;
    const d=F.sun.position.clone().sub(F.sun.target.position).normalize(); sl.position.set(d.x*15,d.y*15,d.z*15); sl.target.position.set(0,0,0); sl.updateMatrixWorld(); sl.target.updateMatrixWorld(); }catch(e){} }

// ------------------------------------------------------------ 毎フレーム(フィールドのループの「カメラの番」に入る)
function frame(dt){
  if(!B3D||!B){ return; }
  viewSync(); F.camera.fov=BASE_FOV; F.camera.updateProjectionMatrix(); camTick(dt);
  window.__LABB.tick(); proxyBack();
  { const q=F.camera.position; if(!(isFinite(q.x)&&isFinite(q.y)&&isFinite(q.z))||Math.abs(q.x-P.x)>300){ if(!X.badCam){ X.badCam=JSON.stringify({q:q.toArray(),cur:CAM.cur,shot:CAM.shot&&{k:CAM.shot.kind,d:CAM.shot.dist,y:CAM.shot.yaw,t:CAM.shot.t},b:bcam.position.toArray(),fov:bcam.fov}); console.warn('lab badcam',X.badCam); } } }
  const f=X.fps; f.n++; f.t+=dt; if(f.t>=1){ f.v=f.n/f.t; f.hist.push(+f.v.toFixed(1)); if(f.hist.length>120) f.hist.shift(); f.n=0; f.t=0; const el=document.getElementById('labFps'); if(el&&el.style.display==='block'){ const ri=(F.POST.ri||F.renderer.info.render); el.textContent=f.v.toFixed(0)+'fps '+ri.calls+'dc '+(ri.triangles/1000).toFixed(0)+'k'; } if((f.hist.length%5)===0) lightSync(); }
}

async function main(){
  addCss();
  await prepField(); say('勝負をよみこんでいる');
  await loadBattle(); patchBattle();
  const grid=buildGrid();
  // battle.js は自分の描画係(WebGL)を作ろうとする → フィールドの描画係を渡す(画面は1枚・描くのは1回)
  const R0=THREE.WebGLRenderer, st0=F.renderer.shadowMap.type; THREE.WebGLRenderer=function(){ return F.renderer; };
  const party=ME.map((mid,i)=>({mid, rank:5})), foe=FOE.map((mid,i)=>({mid, rank:5, leader:i===0}));
  const box={}; for(const p of party) box[MonBattle.baseFormId(p.mid)]={rank:5};
  const done=MonBattle.startBattle({ kind:'trainer', size:9, terrainTheme:{grid, look:'olive', jp:P.jp}, backdrop:'olive', intro:false, showResult:true, fusionUnlocked:true, autoButton:true,
    player:{ party, items:{heal:2}, box, rankCap:10, owned:MonBattle.MONSTERS.map(m=>m.id) }, enemy:{ name:'あいて', party:foe.map(e=>Object.assign({evo:true},e)) },
    onEnd:res=>{ X.result=res; } });
  for(let i=0;i<200 && !B('renderer');i++) await sleep(20);
  THREE.WebGLRenderer=R0; F.renderer.shadowMap.type=st0; F.renderer.shadowMap.needsUpdate=true;
  graft(); wireTouch(document.getElementById('mb-cv'));
  G(`camUpdate=function(dt){ window.__LABF(dt); }`); window.__LABF=frame;
  camMode(Q.get('cam')==='all'?'all':'follow'); document.getElementById('labBar').style.display='flex'; say(''); X.ready=true;
  if(Q.get('auto')){ await sleep(300); try{ B('autoPlace(); beginBattle();'); }catch(e){ console.warn('lab auto',e); } }
  done.then(()=>{ X.ended=true; });
}
main().catch(e=>{ console.error('lab', e); say('うまく始められなかった: '+(e&&e.message||e)); });
})();

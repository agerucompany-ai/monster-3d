/* 3Dバトル 試作(勝負用の立体の場) — オーナー 12/13「マップと全く同じだと戦略性がなくなる。3Dの要素だけでいい」「立体的なマップで戦うのがよい」
 * ・場(盤の大きさ 縦13×横9・マスの地形の配り方・ルール)は今の勝負(battle.js)のまま。battle.js は1行も書きかえない(読んだ文字に「中をのぞく口」を1行足して動かす)。
 * ・足すのは見せ方だけ: マスに高さ(丘・くぼ地・段々・火口の共通の形)/ 回せるカメラ・寄る・横から映す / 道をたどって歩く / 光と時刻 / 技の演出(fx.js)
 * ・高さは見た目だけ(射程やダメージは変えない)。水・海・溶岩のマスは低いまま、そこから離れるほど高くできる形にして、地形の配り方と食いちがわないようにする。
 */
(function(){
'use strict';
const Q=new URLSearchParams(location.search), NR=13, NC=9;
const PLACES=window.LAB_PLACES, PK=PLACES[Q.get('place')]?Q.get('place'):'pond', P=Object.assign({},PLACES[PK]);
if(Q.get('shape')) P.shape=Q.get('shape'); if(Q.get('time')) P.time=Q.get('time');
const ids=(k,d)=>{ const a=(Q.get(k)||'').split(',').map(Number).filter(n=>n>0); return a.length?a:d; };
const ME=ids('me',[1022,1001]), FOE=ids('foe',[1028,1003]);
const LOW=/iPhone|iPad|Android|Mobile/i.test(navigator.userAgent)||Q.get('q')==='low';
const X=window.LABX={ P, PK, S:1, ready:false, log:[], fps:{n:0,t:0,v:0,hist:[]}, unitGlow:0 };
const sleep=ms=>new Promise(r=>setTimeout(r,ms)), clamp=(v,a,b)=>v<a?a:v>b?b:v;
let B=null, cam=null, OVL=null, PROPS=null;
const say=m=>{ X.log.push(m); const el=document.getElementById('labMsg'); if(el) el.textContent=m; };

function addCss(){ const st=document.createElement('style'); st.textContent=`
#labMsg{position:fixed;left:0;right:0;top:44%;text-align:center;z-index:9500;font:700 14px/1.4 'Hiragino Sans','Yu Gothic UI',sans-serif;color:#fff;text-shadow:0 1px 4px #000;pointer-events:none;letter-spacing:.08em}
#labBar{position:fixed;right:calc(8px + env(safe-area-inset-right));bottom:calc(46% + env(safe-area-inset-bottom));z-index:9400;display:flex;flex-direction:column;gap:8px}
#labBar button{min-width:52px;min-height:40px;border-radius:10px;border:1px solid rgba(255,255,255,.35);background:rgba(14,20,44,.72);color:#eef2ff;font:700 12px 'Hiragino Sans','Yu Gothic UI',sans-serif;padding:0 8px}
#labBar button.on{background:#2f5fb0;border-color:#9fc0ff}
#labFlash{position:fixed;inset:0;z-index:9001;pointer-events:none;opacity:0;background:#fff}
#labFps{position:fixed;left:6px;bottom:6px;z-index:9600;font:11px ui-monospace,Consolas,monospace;color:#cfe;background:rgba(0,0,0,.45);padding:2px 6px;border-radius:4px;display:none;pointer-events:none}
@media (orientation:landscape) and (max-height:540px){ #labBar{bottom:auto;top:calc(54px + env(safe-area-inset-top));right:calc(8px + env(safe-area-inset-right));flex-direction:row} }
`; document.head.appendChild(st);
  const mk=(tag,id)=>{ const e=document.createElement(tag); e.id=id; document.body.appendChild(e); return e; };
  mk('div','labMsg').textContent='よみこみ中'; mk('div','labFlash'); const fp=mk('div','labFps'); if(Q.get('fps')) fp.style.display='block';
  const bar=mk('div','labBar'); bar.style.display='none';
  const bt=(txt,fn)=>{ const b=document.createElement('button'); b.textContent=txt; b.onclick=e=>{ e.stopPropagation(); fn(b); }; bar.appendChild(b); return b; };
  X.btnAll=bt('全体',()=>camMode(CAM.mode==='all'?'follow':'all'));
  bt('もどる',()=>{ location.href='index.html'; });
}

// ------------------------------------------------------------ 立体の場: マスの高さ(共通の形 × 地形)
const LIQ={sea:1,water:1,lava:1};
const TYPE_UP={plain:0, forest:0.08, wasteland:0.3, ruins:0.18, snow:0.12, gloom:0.05};
let HMAP=null, HKEY='';
function buildHeights(){ const st=B('state'); if(!st||!st.terrain) return; const T=st.terrain; const key=T.map(r=>r.join(',')).join('|'); if(key===HKEY&&HMAP) return; HKEY=key;
  const TH=B('TERR_H'); const liq=[]; for(let r=0;r<NR;r++) for(let c=0;c<NC;c++) if(LIQ[T[r][c]]) liq.push([r,c]);
  HMAP=[]; for(let r=0;r<NR;r++){ const row=[]; for(let c=0;c<NC;c++){ const t=T[r][c]; if(LIQ[t]){ row.push((TH[t]||0)*1.5); continue; }
      let d=99; for(const q of liq) d=Math.min(d,Math.max(Math.abs(q[0]-r),Math.abs(q[1]-c)));
      let h=0; const sh=P.shape;
      if(sh==='hill'){ h=1.7*Math.exp(-((c-2.2)**2+(r-3.6)**2)/7.5)+1.4*Math.exp(-((c-6.2)**2+(r-9.2)**2)/7)+0.6*Math.exp(-((c-7.2)**2+(r-1.6)**2)/5); h=Math.round(h/0.35)*0.35; if(d<99) h=Math.min(h,d*0.35); }
      else if(sh==='pond'){ const dd=d>=99?Math.hypot(c-4,r-6)*0.6:d; h=Math.max(0,Math.min(3,Math.round(dd))-1)*0.45+0.1; }          // 水から1マス離れるごとに1段あがる くぼ地
      else if(sh==='ruins'){ const k=Math.max(Math.abs(c-4)/4.5,Math.abs(r-6)/6.5); h=Math.floor(k*3.2)*0.45; if(d<99) h=Math.min(h,d*0.45); }           // まん中が低い段々
      else if(sh==='crater'){ const k=Math.hypot((c-4)/4.2,(r-6)/6.2); h=Math.round((1.5*Math.exp(-((k-0.62)**2)/0.05)+0.15)/0.35)*0.35; if(d<99) h=Math.min(h,d*0.4); }       // 輪の形の高まり
      h+=TYPE_UP[t]||0; row.push(h); } HMAP.push(row); }
  X.hmap=HMAP; }
function cellHLab(r,c){ if(!HMAP) buildHeights(); if(!HMAP) return 0; return HMAP[clamp(r,0,NR-1)][clamp(c,0,NC-1)]; }

// ------------------------------------------------------------ カメラ(盤の座標・1マス=1)
//   yaw=0 は自分の陣(盤の手前)の後ろから。指1本=回す / 2本=寄せ・引き＋ずらす / ホイール=寄せ・引き。
//   mode: all=全体 / follow=動く子・選んだ子へ寄る。攻撃の間は横から映す。進化・融合はまわりこむ。
const YAW0=0.36, BASE_FOV=36; const CAM={ mode:'follow', yaw:YAW0, pitch:0.7, zoom:1, panx:0, panz:0, cur:null, focus:null, shot:null, last:0 };
const _v=new THREE.Vector3(); let VW=390, VH=600;
const H=(x,z)=>B('heightAt')(x,z);
const portrait=()=>VW<VH*0.9;
const cw=(r,c,up)=>{ const x=c-(NC-1)/2, z=r-(NR-1)/2; return new THREE.Vector3(x,H(x,z)+(up||0),z); };
function fitDist(pts,yaw,pitch,tgt,L){ const c=fitDist.c||(fitDist.c=new THREE.PerspectiveCamera()); c.fov=BASE_FOV; c.aspect=VW/VH; c.near=0.3; c.far=400; c.updateProjectionMatrix(); let lo=2.5, hi=80;
  for(let i=0;i<18;i++){ const d=(lo+hi)/2; c.position.set(tgt.x+Math.sin(yaw)*Math.cos(pitch)*d,tgt.y+Math.sin(pitch)*d,tgt.z+Math.cos(yaw)*Math.cos(pitch)*d); c.lookAt(tgt.x,tgt.y,tgt.z); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    let ok=true; for(const p of pts){ _v.copy(p).project(c); if(_v.z>1||Math.abs(_v.x)>L.x||_v.y<L.y0||_v.y>L.y1){ ok=false; break; } } if(ok) hi=d; else lo=d; } return hi; }
function boardPts(r0,r1){ const a=[]; for(const r of [r0,(r0+r1)/2,r1]) for(const c of [-0.5,(NC-1)/2,NC-0.5]){ const p=cw(r,c); a.push(p, p.clone().setY(p.y+1.2)); } return a; }
function camMode(m){ CAM.mode=m; CAM.panx=CAM.panz=0; CAM.zoom=1; if(X.btnAll) X.btnAll.classList.toggle('on',m==='all'); }
function unitPos(uid){ const s=B('sprites')[uid]; return s?s.grp.position.clone():null; }
function camGoal(now){ const st=B('state'), ph=st&&st.phase, g={}; const topPx=(()=>{ const tb=document.getElementById('mb-topbar'); return (tb&&tb.offsetParent&&tb.innerHTML)?tb.offsetHeight:0; })(); const y1=1-2*(topPx+6)/VH-0.04;
  const lim={x:portrait()?0.9:0.86,y0:-0.86,y1}; const sh=CAM.shot;
  if(sh&&now<sh.until){ if(sh.kind==='side'){ g.t=sh.t.clone(); g.yaw=sh.yaw; g.pitch=sh.pitch; g.dist=sh.dist; } else { const k=(now-sh.t0)/Math.max(1,sh.until-sh.t0); g.t=sh.t.clone(); g.yaw=sh.yaw0+k*sh.turn; g.pitch=sh.pitch; g.dist=sh.dist*(1-0.12*Math.sin(k*Math.PI)); } g.k=sh.k||7; return g; }
  if(sh) CAM.shot=null;
  if(ph==='place'){ const t=cw(NR-2.2,(NC-1)/2); g.yaw=(CAM.yaw-YAW0)*0.5; g.pitch=portrait()?0.95:0.72; g.t=t; g.dist=fitDist(boardPts(NR-4.4,NR-0.5),g.yaw,g.pitch,t,lim); g.k=4; }
  else { let t=null; if(CAM.mode!=='all'){ const sp=B('sprites'); for(const uid in sp){ if(sp[uid].move){ t=unitPos(uid); CAM.focus={uid:+uid}; break; } }
      if(!t){ let sl=null; try{ sl=B('sel'); }catch(e){} if(sl&&sl.owner===0&&st.units[sl.uid]){ t=unitPos(sl.uid); CAM.focus={uid:sl.uid}; } }
      if(!t&&CAM.focus){ if(CAM.focus.uid!=null) t=unitPos(CAM.focus.uid); if(!t&&CAM.focus.r!=null) t=cw(CAM.focus.r,CAM.focus.c); } }
    if(t){ t.y+=0.55; g.t=t; g.yaw=CAM.yaw; g.pitch=CAM.pitch; g.dist=portrait()?15:9.5; g.k=5; }
    else { t=cw((NR-1)/2,(NC-1)/2); t.y=0.3; g.yaw=CAM.yaw-YAW0; g.pitch=Math.max(CAM.pitch,portrait()?1.0:0.74); g.t=t; g.dist=fitDist(boardPts(-0.5,NR-0.5),g.yaw,g.pitch,t,lim); g.k=4; } }
  g.dist*=CAM.zoom; g.t.x+=CAM.panx; g.t.z+=CAM.panz; return g; }
function camTick(w,h){ if(!cam) cam=B('camera'); VW=w; VH=h; const now=performance.now(), dt=Math.min(0.1,CAM.last?(now-CAM.last)/1000:0.016); CAM.last=now;
  const g=camGoal(now), c=CAM.cur||(CAM.cur={x:g.t.x,y:g.t.y,z:g.t.z,yaw:g.yaw,pitch:g.pitch,dist:g.dist});
  const k=1-Math.exp(-dt*(g.k||5)); let dy=g.yaw-c.yaw; while(dy>Math.PI) dy-=Math.PI*2; while(dy<-Math.PI) dy+=Math.PI*2;
  c.x+=(g.t.x-c.x)*k; c.y+=(g.t.y-c.y)*k; c.z+=(g.t.z-c.z)*k; c.yaw+=dy*k; c.pitch+=(g.pitch-c.pitch)*k; c.dist+=(g.dist-c.dist)*k;
  let px=c.x+Math.sin(c.yaw)*Math.cos(c.pitch)*c.dist, py=c.y+Math.sin(c.pitch)*c.dist, pz=c.z+Math.cos(c.yaw)*Math.cos(c.pitch)*c.dist; const gy=H(px,pz)+0.5; if(py<gy) py=gy;
  cam.position.set(px,py,pz); cam.lookAt(c.x,c.y,c.z); cam.updateMatrixWorld();
  const f=X.fps; f.n++; f.t+=dt; if(f.t>=1){ f.v=f.n/f.t; f.hist.push(+f.v.toFixed(1)); if(f.hist.length>120) f.hist.shift(); f.n=0; f.t=0; const el=document.getElementById('labFps'); if(el&&el.style.display==='block'){ const ri=B('renderer').info.render; el.textContent=f.v.toFixed(0)+'fps '+ri.calls+'dc '+(ri.triangles/1000).toFixed(0)+'k'; } }
  return c.dist; }
function shotSide(a,cells,holdMs){ if(!cells||!cells.length) return; const A=cw(a.r,a.c); let mx=0,mz=0,my=0,n=0; const pts=[A.clone(),A.clone().setY(A.y+1.5)];
  for(const q of cells){ const w=cw(q.r,q.c); mx+=w.x; mz+=w.z; my+=w.y; n++; pts.push(w,w.clone().setY(w.y+1.7)); } mx/=n; mz/=n; my/=n; const dir=Math.atan2(mx-A.x,mz-A.z);
  const y1=dir+Math.PI/2*0.82, y2=dir-Math.PI/2*0.82, cy=CAM.cur?CAM.cur.yaw:CAM.yaw; const ad=(p,q)=>{ let d=p-q; while(d>Math.PI) d-=Math.PI*2; while(d<-Math.PI) d+=Math.PI*2; return Math.abs(d); };
  const yaw=ad(y1,cy)<=ad(y2,cy)?y1:y2, t=new THREE.Vector3((A.x+mx)/2,(A.y+my)/2+0.7,(A.z+mz)/2), pitch=portrait()?0.56:0.5;
  const dist=Math.max(6.4,fitDist(pts,yaw,pitch,t,portrait()?{x:0.6,y0:-0.6,y1:0.6}:{x:0.72,y0:-0.62,y1:0.6})); const now=performance.now(); CAM.shot={kind:'side',t,yaw,pitch,dist,t0:now,until:now+holdMs,k:6.5}; }
function shotOrbit(r,c,ms,pad){ const t=cw(r,c,0.8), now=performance.now(); CAM.shot={kind:'orbit',t,yaw0:(CAM.cur?CAM.cur.yaw:0),turn:Math.PI*1.1,pitch:0.32,dist:(portrait()?6.4:4.6)*(pad||1),t0:now,until:now+ms,k:6}; }
X.CAM=CAM; X.camMode=camMode; X.shotSide=shotSide; X.shotOrbit=shotOrbit;

function wireTouch(cv){ const pt=new Map(); let drag=null, pinch=null; const CV=()=>B('CAMV'); const noLP=()=>{ try{ B('clearTimeout(_lpTimer); _lpTimer=0;'); }catch(e){} };
  cv.addEventListener('pointerdown',e=>{ if(e.isPrimary){ pt.clear(); pinch=null; } pt.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pt.size===1){ drag={x:e.clientX,y:e.clientY,on:false}; CV().dragged=false; } else if(pt.size===2){ const [p,q]=[...pt.values()]; pinch={d:Math.hypot(p.x-q.x,p.y-q.y)||1,z:CAM.zoom,cx:(p.x+q.x)/2,cy:(p.y+q.y)/2}; drag=null; CV().dragged=true; noLP(); } },true);
  cv.addEventListener('pointermove',e=>{ if(!pt.has(e.pointerId)) return; pt.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinch&&pt.size>=2){ const [p,q]=[...pt.values()]; const dd=Math.hypot(p.x-q.x,p.y-q.y)||1; CAM.zoom=clamp(pinch.z*pinch.d/dd,0.4,1.7); const cx=(p.x+q.x)/2, cy=(p.y+q.y)/2, mx=cx-pinch.cx, my=cy-pinch.cy; pinch.cx=cx; pinch.cy=cy;
      const k=(CAM.cur?CAM.cur.dist:12)/Math.max(300,VH)*0.9, yw=CAM.cur?CAM.cur.yaw:0; CAM.panx=clamp(CAM.panx-(Math.cos(yw)*mx+Math.sin(yw)*my)*k,-6,6); CAM.panz=clamp(CAM.panz-(-Math.sin(yw)*mx+Math.cos(yw)*my)*k,-8,8); CAM.shot=null; return; }
    if(!drag) return; const mx=e.clientX-drag.x, my=e.clientY-drag.y; if(!drag.on){ if(Math.hypot(mx,my)<14) return; drag.on=true; CV().dragged=true; noLP(); CAM.shot=null; }
    CAM.yaw-=mx*0.0075; CAM.pitch=clamp(CAM.pitch+my*0.005,0.18,1.35); drag.x=e.clientX; drag.y=e.clientY; },true);
  const up=e=>{ pt.delete(e.pointerId); if(pt.size<2) pinch=null; if(pt.size===0) drag=null; }; cv.addEventListener('pointerup',up,true); cv.addEventListener('pointercancel',up,true);
  cv.addEventListener('wheel',e=>{ e.preventDefault(); CAM.zoom=clamp(CAM.zoom*Math.exp(e.deltaY*0.0012),0.4,1.7); },{passive:false}); }

// ------------------------------------------------------------ 触った所のマス・子(光線を地面までたどる)
function pickAt(px,py){ if(!cam) cam=B('camera'); const rc=B('renderer').domElement.getBoundingClientRect(); const nx=((px-rc.left)/rc.width)*2-1, ny=-((py-rc.top)/rc.height)*2+1; const o=cam.position, d=new THREE.Vector3(nx,ny,0.5).unproject(cam).sub(o).normalize();
  const sp=B('sprites'), st=B('state'), us=[], seen={}, cyl=[]; let cell=null;
  for(const uid in sp){ const s=sp[uid]; if(!st.units[uid]) continue; const h=(s.m3d&&s.m3d.h)||s.sc||1; cyl.push({uid:+uid,x:s.grp.position.x,y:s.grp.position.y,z:s.grp.position.z,h:h*1.02,r:clamp(h*0.36,0.3,0.62)}); }
  const p=new THREE.Vector3(); for(let t=0.5;t<120;t+=0.06){ p.copy(o).addScaledVector(d,t);
    for(const q of cyl){ if(!seen[q.uid]&&p.y>=q.y&&p.y<=q.y+q.h&&Math.hypot(p.x-q.x,p.z-q.z)<q.r){ seen[q.uid]=1; us.push(q.uid); } }
    if(p.y<=H(p.x,p.z)){ const c=Math.round(p.x+(NC-1)/2), r=Math.round(p.z+(NR-1)/2); if(r>=0&&c>=0&&r<NR&&c<NC) cell=[r,c]; break; } }
  return {us,cell}; }
X.pickAt=pickAt;
X.testAtk=function(a,b,id){ const st=B('state'); st.turn=Math.max(3,st.turn||0); const A=st.units[a]; if(!A) return false; A.wait=false; A.acted=false; A.moved=false; return MonBattle._dbg.atkMv(a,b,id); };
X.testPut=function(list){ for(const [u,r,c] of list) MonBattle._dbg.put(u,r,c); };

// ------------------------------------------------------------ 移動: 道をたどって、段や坂を歩いてのぼる
function findPath(r0,c0,r1,c1,owner){ const st=B('state'), key=(r,c)=>r*NC+c, prev=new Map([[key(r0,c0),-1]]), q=[[r0,c0]], D8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  while(q.length){ const [r,c]=q.shift(); if(r===r1&&c===c1) break; for(const [dr,dc] of D8){ const nr=r+dr, nc=c+dc; if(nr<0||nc<0||nr>=NR||nc>=NC||prev.has(key(nr,nc))) continue; const uid=st.board[nr][nc], u=uid!=null?st.units[uid]:null; if(u&&u.owner!==owner&&!(nr===r1&&nc===c1)) continue; prev.set(key(nr,nc),key(r,c)); q.push([nr,nc]); } }
  if(!prev.has(key(r1,c1))) return [[r0,c0],[r1,c1]]; const out=[]; let k=key(r1,c1); while(k!==-1){ out.push([Math.floor(k/NC),k%NC]); k=prev.get(k); } return out.reverse(); }
function walkPre(){ const sp=B('sprites'), st=B('state'), now=performance.now();
  for(const uid in sp){ const s=sp[uid], m=s.move; if(!m) continue; const u=st.units[uid];
    if(!m.lab){ const fr=clamp(Math.round(m.fz+(NR-1)/2),0,NR-1), fc=clamp(Math.round(m.fx+(NC-1)/2),0,NC-1), tr=Math.round(m.tz+(NR-1)/2), tc=Math.round(m.tx+(NC-1)/2);
      const pts=findPath(fr,fc,tr,tc,u?u.owner:0).map(([r,c])=>[c-(NC-1)/2,r-(NR-1)/2]); pts[0]=[m.fx,m.fz]; pts[pts.length-1]=[m.tx,m.tz];
      const len=[0]; for(let i=1;i<pts.length;i++) len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])); const L=len[len.length-1]||1, run=L>2.6; m.lab={pts,len,L,run,fin:[m.tx,m.ty,m.tz]}; m.dur=Math.max(260,L*(run?250:400)); }
    const Lb=m.lab, k=clamp((now-m.t0)/m.dur,0,1), d=(k*k*(3-2*k)*0.35+k*0.65)*Lb.L; let i=1; while(i<Lb.len.length-1&&Lb.len[i]<d) i++;
    const a=Lb.pts[i-1], b=Lb.pts[i], f=clamp((d-Lb.len[i-1])/Math.max(1e-4,Lb.len[i]-Lb.len[i-1]),0,1); Lb.x=a[0]+(b[0]-a[0])*f; Lb.z=a[1]+(b[1]-a[1])*f; Lb.y=H(Lb.x,Lb.z);
    m.fx=a[0]; m.fz=a[1]; if(k>=1){ m.tx=Lb.fin[0]; m.ty=Lb.fin[1]; m.tz=Lb.fin[2]; Lb.x=m.tx; Lb.y=m.ty; Lb.z=m.tz; } else { m.tx=b[0]; m.tz=b[1]; } s._lab=Lb; } }
function walkPost(){ const sp=B('sprites'); for(const uid in sp){ const s=sp[uid], Lb=s._lab; if(Lb){ s.grp.position.set(Lb.x,Lb.y,Lb.z); if(s.m3d&&s.move&&!Lb.run&&s.m3d.cur==='Run'&&s.m3d.act.Walk){ try{ B('m3dPlay')(s.m3d,'Walk',0.1); }catch(e){} } if(!s.move) s._lab=null; } }
  // 暗い場では、子だけ自分の色で少し光らせる(色が分かるように)
  if(X.unitGlow>0.01) for(const uid in sp){ const I=sp[uid].m3d; if(!I) continue; for(const m of I.mats){ if(!m.emissive) continue; if(m.map&&m.emissiveMap!==m.map){ m.emissiveMap=m.map; m.needsUpdate=true; } const g=X.unitGlow; if(m.emissive.r<g) m.emissive.r=g; if(m.emissive.g<g) m.emissive.g=g; if(m.emissive.b<g) m.emissive.b=g; } }
  if(CAM.shot) for(const uid in sp){ const s=sp[uid]; if(s.lsp) s.lsp.visible=false; } }

// ------------------------------------------------------------ マス目の線・陣地の色・立体の飾り(木・岩・柱)
function buildOverlay(){ const sc=B('scene'); for(const g of [OVL,PROPS]) if(g){ sc.remove(g); g.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.material&&o.material.dispose) o.material.dispose(); }); }
  OVL=new THREE.Group(); sc.add(OVL); PROPS=new THREE.Group(); sc.add(PROPS);
  // 盤のまわりの大地(盤の外が何もない色の面に見えないように)。遠くは霧で空の色へとける
  try{ const L=B('lookOf')(B('boardThemeNow')()); const col=new THREE.Color(L.ground); if(P.time==='night') col.multiplyScalar(0.55); const gd=new THREE.Mesh(new THREE.CircleGeometry(150,40),new THREE.MeshLambertMaterial({color:col})); gd.rotation.x=-Math.PI/2; gd.position.y=B('_baseH')-0.34; gd.receiveShadow=true; PROPS.add(gd); }catch(e){ console.warn('lab ground',e&&e.message); }
  const x0=-NC/2, z0=-NR/2, N=5, pos=[]; const seg=(ax,az,bx,bz)=>{ for(let i=0;i<N;i++){ const u=i/N, v=(i+1)/N, x1=ax+(bx-ax)*u, z1=az+(bz-az)*u, x2=ax+(bx-ax)*v, z2=az+(bz-az)*v; pos.push(x1,H(x1,z1)+0.03,z1,x2,H(x2,z2)+0.03,z2); } };
  for(let r=0;r<=NR;r++) for(let c=0;c<NC;c++) seg(x0+c,z0+r,x0+c+1,z0+r); for(let c=0;c<=NC;c++) for(let r=0;r<NR;r++) seg(x0+c,z0+r,x0+c,z0+r+1);
  const lg=new THREE.BufferGeometry(); lg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); const lines=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:0.2,depthWrite:false,fog:false})); lines.renderOrder=2; OVL.add(lines);
  // 陣地(青・赤)とまん中の3列(金)の色板: 1マス1枚(81回の描画) → 色ごとに1枚にまとめて うすく
  const zone={}; for(const m of B('gridGroup').children){ if(!m.material||!m.material.color||m.userData.labHide) continue; const k=m.material.color.getHex(); if(k!==0x2f6bd0&&k!==0xd0432f&&k!==0xffd24a) continue; m.userData.labHide=1; m.visible=false; (zone[k]=zone[k]||[]).push(m.geometry); }
  for(const k in zone){ const p=[], idx=[]; for(const g of zone[k]){ const a=g.attributes.position, b=p.length/3; for(let i=0;i<a.count;i++) p.push(a.getX(i),a.getY(i)+0.004,a.getZ(i)); const I=g.index.array; for(let i=0;i<I.length;i++) idx.push(b+I[i]); }
    const g2=new THREE.BufferGeometry(); g2.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g2.setIndex(idx); const m=new THREE.Mesh(g2,new THREE.MeshBasicMaterial({color:+k,transparent:true,opacity:0.1,depthWrite:false,fog:false})); m.renderOrder=1; OVL.add(m); }
  // 段の境目: 高さがちがうとなりのマスの間に、暗い帯(段の側面に見える)。どこが高いか低いかが分かる
  { const p=[], idx=[], col=[]; const band=(ax,az,bx,bz,nx,nz,dh)=>{ const M=4, w=0.17, b0=p.length/3, a=Math.min(0.6,0.25+dh*0.5); for(let i=0;i<=M;i++){ const t=i/M, x=ax+(bx-ax)*t, z=az+(bz-az)*t; for(const sg of [-1,1]){ const px=x+nx*w*sg, pz=z+nz*w*sg; p.push(px,H(px,pz)+0.026,pz); col.push(a,a,a); } } for(let i=0;i<M;i++){ const q=b0+i*2; idx.push(q,q+1,q+2,q+1,q+3,q+2); } };
    for(let r=0;r<NR;r++) for(let c=0;c<NC;c++){ const h=cellHLab(r,c), x=c-(NC-1)/2, z=r-(NR-1)/2; if(c+1<NC){ const dh=Math.abs(cellHLab(r,c+1)-h); if(dh>0.2) band(x+0.5,z-0.5,x+0.5,z+0.5,1,0,dh); } if(r+1<NR){ const dh=Math.abs(cellHLab(r+1,c)-h); if(dh>0.2) band(x-0.5,z+0.5,x+0.5,z+0.5,0,1,dh); } }
    if(p.length){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setIndex(idx); const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x1c140c,transparent:true,opacity:0.42,depthWrite:false,side:THREE.DoubleSide,fog:false})); m.renderOrder=1; OVL.add(m); } }
  // 高さの色: 高いマスほど明るく(どこが高いかが、動ける所・射程の光の下でも分かる)
  { const by={}; for(let r=0;r<NR;r++) for(let c=0;c<NC;c++){ const lv=Math.min(4,Math.round(cellHLab(r,c)/0.4)); if(lv>0) (by[lv]=by[lv]||[]).push([r,c]); }
    for(const lv in by){ const p=[], idx=[], M=3; for(const [r,c] of by[lv]){ const cx=c-(NC-1)/2, cz=r-(NR-1)/2, b=p.length/3; for(let j=0;j<=M;j++) for(let i=0;i<=M;i++){ const x=cx-0.47+0.94*i/M, z=cz-0.47+0.94*j/M; p.push(x,H(x,z)+0.02,z); } for(let j=0;j<M;j++) for(let i=0;i<M;i++){ const a=b+j*(M+1)+i; idx.push(a,a+M+1,a+1,a+1,a+M+1,a+M+2); } }
      const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setIndex(idx); const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xfff4d0,transparent:true,opacity:0.055*lv,depthWrite:false,fog:false})); m.renderOrder=1; OVL.add(m); } }
  B('structGroup').traverse(o=>{ if(o.userData.labS) return; if(o.isMesh&&o.geometry&&o.geometry.type==='OctahedronGeometry'){ o.userData.labS=1; o.scale.multiplyScalar(0.6); } else if(o.isSprite&&o.scale.y>2.5){ o.userData.labS=1; o.scale.multiplyScalar(0.5); } });
  // 立体の飾り: 森=木をもう1本(マスの奥)・荒地=大きめの岩・遺跡=折れた柱。子が立つまん中はあける
  try{ const PR0=PROPS; PROPS=new THREE.Group(); const T=B('state').terrain, theme=B('boardThemeNow')(), tree=B('treeMesh'), rock=B('rockMesh'); const rnd=(r,c,k)=>{ const s=Math.sin(r*127.1+c*311.7+k*74.7)*43758.5453; return s-Math.floor(s); };
    for(let r=0;r<NR;r++) for(let c=0;c<NC;c++){ const t=T[r][c], x=c-(NC-1)/2, z=r-(NR-1)/2, sd=(r+99)*7+(c+99)*13;
      if(t==='forest'){ const tx=x+((sd%2)?-0.3:0.3), tz=z-0.34; const m=tree(theme,sd+5,0.5+rnd(r,c,1)*0.15); m.position.set(tx,H(tx,tz)-0.02,tz); PROPS.add(m); }
      else if(t==='wasteland'){ for(let i=0;i<2;i++){ const a=rnd(r,c,i)*6.28, rr=0.34, sz=0.2+rnd(r,c,i+3)*0.12; const rx=x+Math.cos(a)*rr, rz=z-0.12-Math.abs(Math.sin(a))*0.26; const m=rock(sz,['#8a836f','#776f5e','#9a917a'][i%3],sd+i); m.position.set(rx,H(rx,rz)+sz*0.3,rz); PROPS.add(m); } }
      else if(t==='ruins'&&rnd(r,c,4)>0.45){ const hh=0.16+rnd(r,c,5)*0.2, cx=x+((sd%2)?0.33:-0.33), cz=z-0.33; const col=new THREE.Mesh(new THREE.CylinderGeometry(0.085,0.1,hh,8),new THREE.MeshLambertMaterial({color:0xe8e0cc})); col.position.set(cx,H(cx,cz)+hh/2,cz); PROPS.add(col); const bs=new THREE.Mesh(new THREE.BoxGeometry(0.26,0.07,0.26),new THREE.MeshLambertMaterial({color:0xd6ccb2})); bs.position.set(cx,H(cx,cz)+0.04,cz); PROPS.add(bs); } }
    PROPS.traverse(o=>{ if(o.isMesh&&o.material&&o.material.type!=='MeshBasicMaterial'&&!o.material.isShaderMaterial){ o.castShadow=true; o.receiveShadow=true; } }); try{ B('mergeStatic')(PROPS,!LOW); }catch(e){} PR0.add(PROPS); PROPS=PR0; }catch(e){ console.warn('lab props',e&&e.message); } }

// ------------------------------------------------------------ 光と時刻(場所ごと)
function timeGrade(){ const t=P.time; try{ const hemi=B('hemiLight'), amb=B('ambLight'), sun=B('sunLight'), fill=B('fillLight'), sky=B('skyDome'), cl=B('cloudLayer'), sc=B('scene');
    if(t==='night'){ hemi.color.set(0x8fa8ff); hemi.groundColor.set(0x1a2440); hemi.intensity*=0.62; amb.intensity*=0.7; sun.color.set(0xa8c0ff); sun.intensity*=0.5; fill.intensity*=0.6; if(sky) sky.material.color.set(0x1c2a58); if(cl){ cl.material.opacity=0.18; cl.material.color.set(0x8090c0); } sc.background.set(0x0c1430); if(sc.fog) sc.fog.color.set(0x0c1430); X.unitGlow=0.3; sun.position.set(-6,14,7); }
    else if(t==='evening'){ hemi.color.set(0xffd0a0); hemi.intensity*=0.9; sun.color.set(0xffb070); sun.intensity*=0.95; if(sky) sky.material.color.set(0xffc090); if(cl) cl.material.color.set(0xffd0b0); sc.background.set(0xe8b890); if(sc.fog) sc.fog.color.set(0xe8b890); X.unitGlow=0.08; sun.position.set(10,8,6); }
    else { if(sky) sky.material.color.set(0xffffff); X.unitGlow=0; hemi.intensity*=0.82; amb.intensity*=0.7; sun.intensity*=0.92; sc.background.set(0x9fc8e8); if(sc.fog) sc.fog.color.set(0x9fc8e8); }   // 昼: 白っぽくならないよう、まわりの光を少し下げて空の色を青く
    try{ B('tileGroup').traverse(o=>{ if(o.userData&&o.userData.board&&o.material&&o.material.color) o.material.color.setScalar(t==='day'?0.8:1); }); }catch(e){} }catch(e){ console.warn('lab time',e&&e.message); } }

// ------------------------------------------------------------ 勝負(battle.js)を読んで、見せ方を差しかえる
async function loadBattle(){ let src=await fetch('../battle/battle.js',{cache:'no-cache'}).then(r=>r.text()); const A='root.MonBattle=API;'; if(src.indexOf(A)<0) throw new Error('battle.js の形が変わっている');
  { const M='const nd=d+moveCost(u,rr,cc);'; if(src.indexOf(M)>=0) src=src.replace(M,'const nd=d+moveCost(u,rr,cc)+((window.__LABB&&window.__LABB.climb)?window.__LABB.climb(u,r,c,rr,cc):0);'); else { X.noClimb=true; console.warn('lab: 移動の所の形が変わっていて、のぼりの決まりを入れられない'); } }
  src=src.replace(A,'API.__ev=function(s){ return eval(s); }; '+A)+'\n//# sourceURL=battle_lab.js'; const sc=document.createElement('script'); sc.textContent=src; document.head.appendChild(sc);
  if(!window.MonBattle||!MonBattle.__ev) throw new Error('battle.js が動かない'); B=MonBattle.__ev; X.B=B; B('CFG').base=new URL('../battle/',location.href).href; await MonBattle.init({}); }
function patchBattle(){
  window.__LABB={ cellH:cellHLab, pickAt, walkPre, walkPost, camTick, timeGrade,
    focus(r,c){ const u=B('unitAt')(r,c); CAM.focus=u?{uid:u.uid,r,c}:{r,c}; },
    show(cells,o){ if(!o||!o.fx){ if(cells&&cells[0]){ const q=cells[0]; this.focus(q.r!=null?q.r:q[0],q.c!=null?q.c:q[1]); } return; } const cs=cells.map(q=>Array.isArray(q)?{r:q[0],c:q[1]}:q).filter(q=>q&&q.r!=null&&q.r>=0); if(cs.length<2) return; shotSide(cs[0],cs.slice(1),Math.max(1700,(o.hold||900)+1300)); },
    all(){ camMode(CAM.mode==='all'?'follow':'all'); }, rebuilt(){ HKEY=''; try{ cam=B('camera'); buildOverlay(); }catch(e){ console.warn('lab overlay',e&&e.message); } } };
  // 高さ: 地形の決まった段の代わりに、場の形(丘・くぼ地・段々)。マスのまん中は平ら・マスの間は坂(段がはっきり見えるよう 坂は急に)
  B(`cellH=function(r,c){ return window.__LABB.cellH(r,c); };
     heightAt=function(x,z){ const cx=x+(NC-1)/2, cz=z+(NR-1)/2; const c0=Math.floor(cx), r0=Math.floor(cz); let u=cx-c0, v=cz-r0; u=u*u*(3-2*u); u=u*u*(3-2*u); v=v*v*(3-2*v); v=v*v*(3-2*v);
       const h00=cellH(r0,c0), h01=cellH(r0,c0+1), h10=cellH(r0+1,c0), h11=cellH(r0+1,c0+1); let h=(h00*(1-u)+h01*u)*(1-v)+(h10*(1-u)+h11*u)*v;
       const d=boardOut(x,z)-(BOARD_M-1.6); if(d>0){ const k=Math.min(1,d/1.6); h=h*(1-k)+_baseH*k; } return h; };`);
  // カメラ: battle.js の決まった見下ろしの代わりに、試作のカメラ
  B(`fit=function(){ if(!renderer||!camera) return; const hud=$id('hud'), on=!!(state&&(state.phase==='battle'||state.phase==='end')); if(hud && hud._on!==on){ hud._on=on; hud.style.display=on?'':'none'; }
       const cv=renderer.domElement; const cw=cv.clientWidth, ch=cv.clientHeight; darkSync(); if(cw===0||ch===0) return; if(cw!==_cw||ch!==_ch){ renderer.setSize(cw,ch,false); _cw=cw;_ch=ch; }
       const pb=(state&&state.phase==='place')?$id('placeBar'):null; const side=sideLayout(); if(ROOT){ const sp=!!(side&&pb); if(ROOT._sp!==sp){ ROOT._sp=sp; ROOT.classList.toggle('mb-sidePlace',sp); } }
       const b=$id('camAll'); if(b&&b.style.display!=='none') b.style.display='none';
       camera.clearViewOffset(); camera.fov=${BASE_FOV}; camera.aspect=cw/ch; camera.updateProjectionMatrix(); _camDist=window.__LABB.camTick(cw,ch);
       if(scene.fog){ scene.fog.near=Math.max(16,_camDist*1.5); scene.fog.far=Math.max(70,_camDist*4.5); } };
     camOn=function(){ return false; }; camFocus=function(r,c){ window.__LABB.focus(r,c); }; camShow=function(cells,o){ window.__LABB.show(cells||[],o||{}); }; camAll=function(){ window.__LABB.all(); };
     { const u0=updateSpriteIdle; updateSpriteIdle=function(){ window.__LABB.walkPre(); u0(); window.__LABB.walkPost(); if(window.LabFX&&LabFX.tick) LabFX.tick(); }; }
     onPick=function(ev){ if(!pickEnabled) return; window._lastPickPx=[ev.clientX,ev.clientY]; const k=window.__LABB.pickAt(ev.clientX,ev.clientY);
       const hitU=k.us.map(id=>state.units[id]).filter(u=>u&&!(sel&&u.uid===sel.uid)); let spriteCell=null; if(hitU.length){ const isDone=u=>u.owner===0&&u.moved&&u.acted; const ch=hitU.find(u=>!isDone(u))||hitU[0]; spriteCell=[ch.r,ch.c]; } handlePick(spriteCell,k.cell); };
     unitAtScreen=function(px,py){ if(!state) return null; const k=window.__LABB.pickAt(px,py); if(k.us.length) return state.units[k.us[0]]||null; return k.cell?unitAt(k.cell[0],k.cell[1]):null; };
     { const bt0=buildTerrain; buildTerrain=function(){ window.__LABB.rebuilt0&&window.__LABB.rebuilt0(); bt0(); window.__LABB.timeGrade(); window.__LABB.rebuilt(); }; }`);
  window.__LABB.rebuilt0=function(){ HKEY=''; HMAP=null; buildHeights(); };
  // ---- 高さの決まり(試作だけ・オーナー12/13「高さも入れてみよう」)。?h=0 で切れる
  //   STEP=1段とみなす高さの差 / 高い所から低い所へ: 射程+1 / 低い所から高い所への となりの攻撃: 0.85倍 / 1段のぼるごとに移動を1多く使う(風タイプは除く)
  const HR=X.HR={ on:Q.get('h')!=='0', STEP:0.25, range:1, upX:0.85, climb:1, n:{range:[0,0],up:[0,0],climb:0} };
  const hOf=u=>cellHLab(u.r,u.c);
  window.__LABB.climb=function(u,r,c,rr,cc){ if(!HR.on) return 0; const up=cellHLab(rr,cc)-cellHLab(r,c); if(up<HR.STEP) return 0; if(B('hasType')(B('mon')(u),'風')) return 0; return HR.climb; };
  window.__LABB.hi=function(a,b){ return HR.on && (hOf(a)-hOf(b))>=HR.STEP; };
  window.__LABB.note=function(k,o){ HR.n[k][o]++; };
  if(HR.on) B(`{ const a0=attackTargetsV2; attackTargetsV2=function(u,mv){ const res=a0(u,mv); if(!mv) return res; const m2=mvNow(u,mv); if(!isOffense(m2)||m2.target==='map'||!moveUsable(u,m2)) return res; const b=moveRange(u,m2)[1];
         for(const e of alive(1-u.owner)){ if(res.includes(e)) continue; if(cheby(e,u)!==b+${1}) continue; if(!window.__LABB.hi(u,e)) continue; if(hidFrom(e,u,m2)) continue; if(m2.target==='single'&&isHidden(e)) continue; res.push(e); e._hiR=1; } return res; };
       const c0=calcDamageV2; calcDamageV2=function(att,def,mv,o){ let v=c0(att,def,mv,o); if(att&&def&&att.r!=null&&def.r!=null&&cheby(att,def)<=1&&window.__LABB.hi(def,att)) v=Math.max(1,Math.round(v*${0.85})); return v; };
       const d0=doAttackV2; doAttackV2=function(att,def,mv){ try{ if(att&&def&&def.r!=null){ const m2=mv?mvNow(att,mv):null; if(m2&&cheby(att,def)>moveRange(att,m2)[1]&&window.__LABB.hi(att,def)){ floatText(att.r,att.c,'高所 射程+1','#ffe680','tag'); window.__LABB.note('range',att.owner); } else if(cheby(att,def)<=1&&window.__LABB.hi(def,att)){ floatText(def.r,def.c,'高所 ダメージ×0.85','#9fd0ff','tag'); window.__LABB.note('up',att.owner); } } }catch(e){} return d0(att,def,mv); }; }`);
  if(window.LabFX&&LabFX.patch) LabFX.patch(B,X,{S:1,NR,NC,LOW,P,shotOrbit,shotSide,hLocal:(x,z)=>B('heightAt')(x,z)});
}
async function main(){ addCss(); await loadBattle(); patchBattle();
  const party=ME.map(mid=>({mid,rank:5})), foe=FOE.map((mid,i)=>({mid,rank:5,leader:i===0})); const box={}; for(const p of party) box[MonBattle.baseFormId(p.mid)]={rank:5};
  const done=MonBattle.startBattle({ kind:'trainer', size:9, terrainTheme:P.theme, backdrop:P.backdrop, intro:false, showResult:true, fusionUnlocked:true, autoButton:true,
    player:{ party, items:{heal:2}, box, rankCap:10, owned:MonBattle.MONSTERS.map(m=>m.id) }, enemy:{ name:'あいて', party:foe.map(e=>Object.assign({evo:true},e)) }, onEnd:res=>{ X.result=res; } });
  for(let i=0;i<300&&!(B('renderer')&&B('state'));i++) await sleep(20);
  cam=B('camera'); if(window.LabFX&&LabFX.mount) LabFX.mount(B('scene')); window.__LABB.rebuilt0(); try{ B('buildTerrain()'); B('syncUnits()'); }catch(e){ console.warn('lab rebuild',e&&e.message); }
  wireTouch(document.getElementById('mb-cv')); camMode(Q.get('cam')==='all'?'all':'follow'); document.getElementById('labBar').style.display='flex'; say(''); X.ready=true;
  if(Q.get('auto')){ await sleep(300); try{ B('autoPlace(); beginBattle();'); }catch(e){ console.warn('lab auto',e); } }
  done.then(()=>{ X.ended=true; }); }
main().catch(e=>{ console.error('lab',e); say('うまく始められなかった: '+(e&&e.message||e)); });
})();

/* 3Dの勝負(中国編から・2026-12-17 オーナー「中国編からバトルのシステムも3Dのやつを実装して欲しい」)
 * 勝負用の立体の場(オーナー12/13「マップと全く同じだと戦略性がなくなる。3Dの要素だけでいい」「立体的なマップで戦うのがよい」)。
 *  ・battle.js の「見せ方の口」(startBattle の opts.view3d → window.MonBattleView.begin)から呼ばれる。battle.js の中の関数は上書きしない。
 *  ・場(盤 縦13×横9・マスの地形の配り方・ルール)は battle.js のまま。ここが足すのは: マスの高さ(場の形)/ 回せるカメラ・寄る・横から映す / 道をたどって歩く / 光と時刻 / まわりの飾り / 技の演出(fx.js)
 *  ・水・海・溶岩のマスは低いまま、そこから離れるほど高くできる形にして、地形の配り方と食いちがわないようにする。
 *  ・どの勝負を3Dにするか・どの地図でどの場かは places.js(B3D)。
 */
(function(){
'use strict';
const NR=13, NC=9;
const B3D=window.B3D, FX=window.MonBattleFX;
const X=window.B3DX={ ready:false, fps:{n:0,t:0,v:0,hist:[],max:0,worst:[]}, unitGlow:0 };   // 確かめ用にのぞける物
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
let IN=null, P=null, QL='high', LOW=false, ACTIVE=false, cam=null, OVL=null, PROPS=null, SECT=null, WIRED=null, KEEP=null;

// ------------------------------------------------------------ 立体の場: マスの高さ(場の形 × 地形)
//   x=c-4(左右)・z=r-6(手前が+)。新しい形は点対称(自分の側と相手の側で同じ高さ)にして、どちらかが得をしないようにする
const ST=0.45;   // 1段の高さ(battle.js の HR.STEP=0.25 より大きい=1段ちがえば高さの決まりが効く)
const q=(v)=>Math.round(v)*ST;
const SHAPES={
  hill:(x,z,c,r)=>{ const h=1.7*Math.exp(-((c-2.2)**2+(r-3.6)**2)/7.5)+1.4*Math.exp(-((c-6.2)**2+(r-9.2)**2)/7)+0.6*Math.exp(-((c-7.2)**2+(r-1.6)**2)/5); return Math.round(h/0.35)*0.35; },
  pond:(x,z,c,r,d)=>{ const dd=d>=99?Math.hypot(x,z)*0.6:d; return Math.max(0,Math.min(3,Math.round(dd))-1)*ST+0.1; },          // 水から1マス離れるごとに1段あがる くぼ地
  ruins:(x,z)=>{ const k=Math.max(Math.abs(x)/4.5,Math.abs(z)/6.5); return Math.floor(k*3.2)*ST; },                              // まん中が低い段々
  crater:(x,z)=>{ const k=Math.hypot(x/4.2,z/6.2); return Math.round((1.5*Math.exp(-((k-0.62)**2)/0.05)+0.15)/0.35)*0.35; },     // 輪の形の高まり
  roots:(x,z)=>q((1.5*Math.exp(-((x+2.3)**2+(z+2.8)**2)/5.5)+1.5*Math.exp(-((x-2.3)**2+(z-2.8)**2)/5.5)+0.55*Math.exp(-(x*x+z*z)/2.5))/ST),   // 巨木の根の盛りあがり2つ＋まん中の小さなこぶ
  marsh:(x,z,c,r,d)=>{ if(d<99) return (d>=2?ST:0)+(d>=4?ST:0)+0.08; return (Math.cos(x*1.25)*Math.cos(z*0.85)>0.3?ST:0)+0.08; },   // 水ぎわは低く、離れると浮き島のように少し高い
  karst:(x,z)=>{ let h=0; for(const [tx,tz,top,rad] of [[-2.6,-3.3,3,1.25],[2.6,3.3,3,1.25],[3.1,-0.9,2,1.1],[-3.1,0.9,2,1.1]]){ const dd=Math.hypot(x-tx,z-tz); const v=dd<rad?top:(dd<rad+1.05?top-1:(dd<rad+2.1?top-2:0)); if(v>h) h=v; } return h*ST; },   // 平らな頂の岩の塔が4つ
  bamboo:(x,z)=>q(clamp(1.25*Math.cos(x*0.72)*Math.cos(z*0.5)+0.55,0,2)),                                                        // まん中が小山・四すみへ下がってまた上がる
  pit:(x,z)=>{ const k=Math.max(Math.abs(x)/4.5,Math.abs(z)/6.5); return Math.min(3,Math.floor(k*4.2))*ST; },                    // 段々に掘り下げた穴(まん中が底)
  wall:(x)=>{ const a=Math.abs(x); return (a<=1?2:(a<=2?1:0))*ST; },                                                             // 堤のてっぺんが縦に走る(まん中の3列が高い)
  deck:(x,z)=>{ const a=Math.abs(z); if(a>=5) return ST; if(Math.abs(x)<=1&&a<=1) return ST; return 0; },                         // 船: 前と後ろの高い甲板・まん中の荷の台
  blocks:(x,z)=>{ const inb=(x0,x1,z0,z1)=>(x>=x0&&x<=x1&&z>=z0&&z<=z1)||(-x>=x0&&-x<=x1&&-z>=z0&&-z<=z1); if(inb(-4,-2,-4,-2)) return 2*ST; if(inb(1,3,-1,1)) return ST; if(inb(-1,0,-6,-5)) return ST; return 0; },   // 工場の台と通路
  canyon:(x)=>clamp(Math.round((Math.abs(x)-1.2)*0.62),0,3)*ST,                                                                  // 谷の底がまん中・両わきが岩の段
  dunes:(x,z)=>q(1+Math.cos(x*0.8+z*0.55)),                                                                                      // 砂の波
  saddle:(x,z)=>Math.min(3,Math.round(Math.abs(x*0.5+z*0.25)))*ST,                                                               // ななめの谷すじ・両すみへ上がる山道
};
const LIQ={sea:1,water:1,lava:1};
const TYPE_UP={plain:0, forest:0.08, wasteland:0.3, ruins:0.18, snow:0.12, gloom:0.05};
let HMAP=null, HKEY='';
function buildHeights(){ const st=IN.state; if(!st||!st.terrain) return; const T=st.terrain; const key=T.map(r=>r.join(',')).join('|'); if(key===HKEY&&HMAP) return; HKEY=key;
  const TH=IN.TERR_H; const liq=[]; for(let r=0;r<NR;r++) for(let c=0;c<NC;c++) if(LIQ[T[r][c]]) liq.push([r,c]);
  const F=SHAPES[P.shape]||SHAPES.pond, capK=(P.shape==='hill')?0.35:(P.shape==='crater'?0.4:ST);
  HMAP=[]; for(let r=0;r<NR;r++){ const row=[]; for(let c=0;c<NC;c++){ const t=T[r][c]; if(LIQ[t]){ row.push((TH[t]||0)*1.5); continue; }
      let d=99; for(const k of liq) d=Math.min(d,Math.max(Math.abs(k[0]-r),Math.abs(k[1]-c)));
      let h=F(c-(NC-1)/2,r-(NR-1)/2,c,r,d); if(d<99&&P.shape!=='pond'&&P.shape!=='marsh') h=Math.min(h,d*capK);   // 水のとなりは高くしない
      h+=TYPE_UP[t]||0; row.push(h); } HMAP.push(row); }
  X.hmap=HMAP; }
function cellHV(r,c){ if(!HMAP) buildHeights(); if(!HMAP) return IN.terrH(r,c); return HMAP[clamp(r,0,NR-1)][clamp(c,0,NC-1)]; }

// ------------------------------------------------------------ カメラ(盤の座標・1マス=1)
//   yaw=0 は自分の陣(盤の手前)の後ろから。指1本=回す / 2本=寄せ・引き＋ずらす / ホイール=寄せ・引き。
//   mode: all=全体 / follow=動く子・選んだ子へ寄る。攻撃の間は横から映す。進化・融合はまわりこむ。
const YAW0=0, BASE_FOV=36; const CAM={ mode:'follow', yaw:YAW0, pitch:0.95, zoom:1, panx:0, panz:0, cur:null, focus:null, shot:null, last:0 };
const _v=new THREE.Vector3(); let VW=390, VH=600;
const H=(x,z)=>IN.heightAt(x,z);
const portrait=()=>VW<VH*0.9;
const cw=(r,c,up)=>{ const x=c-(NC-1)/2, z=r-(NR-1)/2; return new THREE.Vector3(x,H(x,z)+(up||0),z); };
function fitDist(pts,yaw,pitch,tgt,L){ const c=fitDist.c||(fitDist.c=new THREE.PerspectiveCamera()); c.fov=BASE_FOV; c.aspect=VW/VH; c.near=0.3; c.far=400; c.updateProjectionMatrix(); let lo=2.5, hi=80;
  for(let i=0;i<18;i++){ const d=(lo+hi)/2; c.position.set(tgt.x+Math.sin(yaw)*Math.cos(pitch)*d,tgt.y+Math.sin(pitch)*d,tgt.z+Math.cos(yaw)*Math.cos(pitch)*d); c.lookAt(tgt.x,tgt.y,tgt.z); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    let ok=true; for(const p of pts){ _v.copy(p).project(c); if(_v.z>1||Math.abs(_v.x)>L.x||_v.y<L.y0||_v.y>L.y1){ ok=false; break; } } if(ok) hi=d; else lo=d; } return hi; }
function boardPts(r0,r1){ const a=[]; for(const r of [r0,(r0+r1)/2,r1]) for(const c of [-0.5,(NC-1)/2,NC-0.5]){ const p=cw(r,c); a.push(p, p.clone().setY(p.y+1.2)); } return a; }
function camBtn(){ try{ const b=document.getElementById('mb-camAll'); if(b) b.classList.toggle('on',CAM.mode==='all'); }catch(e){} }
function camMode(m){ CAM.mode=m; CAM.panx=CAM.panz=0; CAM.zoom=1; camBtn(); }
function unitPos(uid){ const s=IN.sprites[uid]; return s?s.grp.position.clone():null; }
function unitTall(uid){ const s=IN.sprites[uid]; return (s&&s.m3d&&s.m3d.h)||(s&&s.sc)||1; }
function camGoal(now){ const st=IN.state, ph=st&&st.phase, g={}; const topPx=(()=>{ const tb=document.getElementById('mb-topbar'); return (tb&&tb.offsetParent&&tb.innerHTML)?tb.offsetHeight:0; })(); const y1=1-2*(topPx+6)/VH-0.04;
  const lim={x:portrait()?0.9:0.86,y0:-0.86,y1}; const sh=CAM.shot;
  if(sh&&now<sh.until){ if(sh.kind==='side'){ g.t=sh.t.clone(); g.yaw=sh.yaw; g.pitch=sh.pitch; g.dist=sh.dist; } else { const k=(now-sh.t0)/Math.max(1,sh.until-sh.t0); g.t=sh.t.clone(); g.yaw=sh.yaw0+k*sh.turn; g.pitch=sh.pitch; g.dist=sh.dist*(1-0.12*Math.sin(k*Math.PI)); } g.k=sh.k||7; return g; }
  if(sh) CAM.shot=null;
  if(ph==='place'){ const t=cw(NR-2.2,(NC-1)/2); g.yaw=(CAM.yaw-YAW0)*0.5; g.pitch=CAM.pitch;   /* 2026-12-19 オーナー(iPhone): 並べる時(横向き 41度)と勝負の時(54度)で高さが自分で変わっていた → 同じ高さ */ g.t=t; g.dist=fitDist(boardPts(NR-4.4,NR-0.5),g.yaw,g.pitch,t,lim); g.k=4; }
  else { let t=null, tall=1; if(CAM.mode!=='all'){ const sp=IN.sprites; for(const uid in sp){ if(sp[uid].move){ t=unitPos(uid); CAM.focus={uid:+uid}; break; } }
      if(!t){ const sl=IN.sel; if(sl&&sl.owner===0&&st.units[sl.uid]){ t=unitPos(sl.uid); CAM.focus={uid:sl.uid}; } }
      if(!t&&CAM.focus){ if(CAM.focus.uid!=null) t=unitPos(CAM.focus.uid); if(!t&&CAM.focus.r!=null) t=cw(CAM.focus.r,CAM.focus.c); }
      if(t&&CAM.focus&&CAM.focus.uid!=null) tall=unitTall(CAM.focus.uid); }
    if(t){ const big=clamp(tall/1.9,1,1.7); t.y+=0.55*big; g.t=t; g.yaw=CAM.yaw; g.pitch=CAM.pitch; g.dist=(portrait()?15:9.5)*big; g.k=5; }   // 大きい子(古代・ボス)は体が入るまで引く
    else { t=cw((NR-1)/2,(NC-1)/2); t.y=0.3; g.yaw=CAM.yaw-YAW0; g.pitch=Math.max(CAM.pitch,portrait()?1.0:0.74); g.t=t; g.dist=fitDist(boardPts(-0.5,NR-0.5),g.yaw,g.pitch,t,lim); g.k=4; } }
  g.dist*=CAM.zoom; g.t.x+=CAM.panx; g.t.z+=CAM.panz; return g; }
function camTick(w,h){ cam=IN.camera; VW=w; VH=h; const now=performance.now(), raw=CAM.last?(now-CAM.last)/1000:0.016, dt=Math.min(0.1,raw); CAM.last=now;
  const g=camGoal(now), c=CAM.cur||(CAM.cur={x:g.t.x,y:g.t.y,z:g.t.z,yaw:g.yaw,pitch:g.pitch,dist:g.dist});
  const k=1-Math.exp(-dt*(g.k||5)); let dy=g.yaw-c.yaw; while(dy>Math.PI) dy-=Math.PI*2; while(dy<-Math.PI) dy+=Math.PI*2;
  c.x+=(g.t.x-c.x)*k; c.y+=(g.t.y-c.y)*k; c.z+=(g.t.z-c.z)*k; c.yaw+=dy*k; c.pitch+=(g.pitch-c.pitch)*k; c.dist+=(g.dist-c.dist)*k;
  let px=c.x+Math.sin(c.yaw)*Math.cos(c.pitch)*c.dist, py=c.y+Math.sin(c.pitch)*c.dist, pz=c.z+Math.cos(c.yaw)*Math.cos(c.pitch)*c.dist; const gy=H(px,pz)+0.5; if(py<gy) py=gy;
  cam.position.set(px,py,pz); cam.lookAt(c.x,c.y,c.z); cam.updateMatrixWorld();
  farSync();   // 遠景は battle.js が作り直すたびに新しくなるので、毎コマ見て合わせる(軽い)
  // カメラの手前に来る背の高い飾り(巨木・岩の塔・建物)は出さない(盤が隠れないように)。飾りは8つの向きに分けてある
  if(SECT){ const az=Math.atan2(px,pz); for(let i=0;i<8;i++){ const s=SECT[i]; if(!s) continue; let d=(i+0.5)/8*Math.PI*2-Math.PI-az; while(d>Math.PI) d-=Math.PI*2; while(d<-Math.PI) d+=Math.PI*2; const vis=Math.abs(d)>1.05; if(s.visible!==vis) s.visible=vis; } }
  const f=X.fps; f.n++; f.t+=dt; if(raw*1000>f.max) f.max=raw*1000; if(f.t>=1){ f.v=f.n/f.t; f.hist.push(+f.v.toFixed(1)); f.worst.push(Math.round(f.max)); if(f.hist.length>240){ f.hist.shift(); f.worst.shift(); } f.n=0; f.t=0; f.max=0; try{ const ri=IN.renderer.info.render; f.calls=ri.calls; f.tris=ri.triangles; }catch(e){} }
  return c.dist; }
// 盤の見た目についてくる遠景(battle.js の farGroup: まわりの地面の輪・木・丘・海の板)。船・堤・ダム(ARENAS の far:'off')では出さない(まわりは DECO が全部作る)。
//   battle.js は遠景を持ち主つきで見せていないので、場の直下の入れ物のうち「半径200をこえる面を持つ物」を遠景とみなす(盤・マス目・飾り・子の入れ物にそんな大きな面は無い)。battle.js が IN.farGroup を見せるようになったらそちらを使う。
let FARG=null;
function farOf(){ if(IN.farGroup) return IN.farGroup; if(FARG&&FARG.parent===IN.scene) return FARG; FARG=null; const skip=[IN.tileGroup,IN.gridGroup,IN.structGroup,OVL,PROPS];
  for(const g of IN.scene.children){ if(!g.isGroup||skip.indexOf(g)>=0) continue; let big=false; g.traverse(o=>{ if(big||!o.isMesh||!o.geometry||!o.material||!o.material.isMeshLambertMaterial) return; if(!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if(o.geometry.boundingSphere.radius>200) big=true; }); if(big){ FARG=g; break; } } return FARG; }
function farSync(){ if(!P) return; const off=P.far==='off', gr=P.far==='ground'; if(!off&&!gr&&!FARG) return; const g=farOf(); if(!g) return; if(g.visible===off) g.visible=!off;
  if(gr&&g.userData.b3dRing!==1){ g.userData.b3dRing=1; for(const o of g.children){ const q=o.isMesh&&o.geometry&&o.geometry.type==='RingGeometry'&&o.geometry.parameters; if(q&&q.outerRadius>200) o.visible=false; } } }   // far:'ground'=遠景の地面の輪だけ消す(下にある 場の ground の色の大地が見える)。木・丘はそのまま
// 盤の余白を切る(far:'off' の場): battle.js の盤は まわり3マスぶんの地面(と木・岩)まで1枚で作ってある。船・堤・ダムではそこが「残った地面」に見えるので、盤(9×13)の外を切って、まわりは DECO の甲板・堤の面にする。
//   盤の面は材質の切り口(clippingPlanes)で切る。盤の外の飾りは、まとめてある物は材質を写して切り、1つずつの物(ゆれる木など)は消す。盤の下地の箱も消す。どれも battle.js が盤を作り直すたびに新しくなるので、戻す物は「切り口を使う」の印だけ。
const EDGE=0.1, FT=-0.04;   // EDGE=盤のふちから残す幅 / FT=まわりの面(甲板・堤の上)の高さ
let TRIM=[];
function trimMargin(){ for(const m of TRIM){ try{ m.dispose(); }catch(e){} } TRIM=[]; const R=IN.renderer; if(!R) return; if(!P||P.far!=='off'){ R.localClippingEnabled=false; return; }
  R.localClippingEnabled=true; const mx=NC/2+EDGE, mz=NR/2+EDGE, V=(x,z)=>new THREE.Vector3(x,0,z); const PL=[new THREE.Plane(V(1,0),mx),new THREE.Plane(V(-1,0),mx),new THREE.Plane(V(0,1),mz),new THREE.Plane(V(0,-1),mz)];
  for(const o of IN.tileGroup.children){ if(!o.isMesh) continue; if(o.userData.board){ o.material.clippingPlanes=PL; o.material.clipShadows=true; o.material.needsUpdate=true; } else if(o.geometry&&o.geometry.type==='BoxGeometry') o.visible=false; }
  const ch=IN.scene.children, dg=ch[ch.indexOf(IN.structGroup)+1];   // 盤の飾りの入れ物(battle.js の decoGroup。場には 盤・マス目・建物・飾り・子・演出 の順で足してある)
  if(dg&&dg.isGroup&&dg!==OVL&&dg!==PROPS) for(const o of dg.children){
      if(o.userData.liquid){ const a=o.geometry.attributes.position, ix=[]; for(let k=0;k<a.count;k+=4){ const cx=(a.getX(k)+a.getX(k+2))/2, cz=(a.getZ(k)+a.getZ(k+2))/2; if(Math.abs(cx)<NC/2&&Math.abs(cz)<NR/2) ix.push(k,k+2,k+1,k,k+3,k+2); } o.geometry.setIndex(ix); continue; }   // 水・海・溶岩の面(マスごとの四角)は盤の中のマスだけ残す
      if(o.isMesh&&o.geometry&&o.geometry.attributes.aPh){ const a=o.geometry.attributes.position, ix=[]; for(let k=0;k<a.count;k+=4){ const cx=(a.getX(k)+a.getX(k+1))/2, cz=(a.getZ(k)+a.getZ(k+1))/2; if(Math.abs(cx)<mx&&Math.abs(cz)<mz) ix.push(k,k+1,k+2,k,k+2,k+3); } o.geometry.setIndex(ix); continue; }   // 草の束(1束=四角2枚)も盤の中だけ
      if(o.isMesh&&o.userData.merged){ const m=o.material.clone(); m.clippingPlanes=PL; m.clipShadows=true; o.material=m; TRIM.push(m); continue; }
      const q=o.position; if(Math.abs(q.x)>mx||Math.abs(q.z)>mz) o.visible=false; } }
// 盤の中の面(surf の場=船・堤・ダム): battle.js の盤は地形の絵(草・砂・岩)で塗ってあり、草の束・木・岩も乗る → 盤の絵の上から甲板(木の板)・コンクリートを塗り直し、盤の飾り(水・海・溶岩の面のほか)は出さない。
//   マスの地形・高さ・効き目は battle.js のまま(見た目だけ)。地形のちがいは 板の色あいと目じるしで残す(荒地=すれた面・森=荷の山/ブロック・遺跡=鉄の板/しき石)。氷・雪・水・海・溶岩のマスは塗り直さない。
function surface(){ if(!P||!P.surf) return; const wood=P.surf==='wood', T=IN.state&&IN.state.terrain; if(!T) return;
  for(const o of IN.tileGroup.children){ if(!o.isMesh||!o.userData.board||!o.material.map||!o.material.map.image||o.material.map.image._b3dSurf) continue; const cv=o.material.map.image, gp=o.geometry.parameters; if(!cv.getContext||!gp) continue;
    const BM=Math.round((gp.width-NC)/2), cp=cv.width/gp.width, x=cv.getContext('2d'); const rs=(k)=>{ const s=Math.sin(k*127.1+311.7)*43758.5453; return s-Math.floor(s); };
    for(let r=0;r<NR;r++) for(let c=0;c<NC;c++){ const t=T[r][c]; if(LIQ[t]||t==='ice'||t==='snow') continue; const ox=(c+BM)*cp, oy=(r+BM)*cp, sd=r*31+c*7;
      if(wood){ const base=t==='wasteland'?[118,96,66]:(t==='forest'?[134,116,78]:(t==='ruins'?[150,136,112]:[156,127,88])); const n=3;
        for(let i=0;i<n;i++){ const k=0.92+rs(sd+i*3+c*11)*0.16; x.fillStyle='rgb('+Math.round(base[0]*k)+','+Math.round(base[1]*k)+','+Math.round(base[2]*k)+')'; x.fillRect(ox+i*cp/n-0.5,oy-0.5,cp/n+1,cp+1); }
        { x.strokeStyle='rgba(60,44,26,0.5)'; x.lineWidth=1.5; for(let i=1;i<n;i++){ x.beginPath(); x.moveTo(ox+i*cp/n,oy); x.lineTo(ox+i*cp/n,oy+cp); x.stroke(); } x.strokeStyle='rgba(60,44,26,0.35)'; for(let i=0;i<n;i++){ const yy=oy+cp*(0.2+rs(sd+i*5)*0.6); x.beginPath(); x.moveTo(ox+i*cp/n,yy); x.lineTo(ox+(i+1)*cp/n,yy); x.stroke(); }   // 板の目と つぎ目
          if(t==='wasteland'){ x.fillStyle='rgba(30,22,12,0.22)'; for(let i=0;i<5;i++){ x.beginPath(); x.ellipse(ox+cp*(0.15+rs(sd+i)*0.7),oy+cp*(0.15+rs(sd+i+9)*0.7),cp*0.16,cp*0.05,rs(sd+i+3)*3,0,6.283); x.fill(); } }
          if(t==='ruins'){ x.strokeStyle='rgba(50,54,60,0.7)'; x.lineWidth=3; x.strokeRect(ox+cp*0.08,oy+cp*0.08,cp*0.84,cp*0.84); x.fillStyle='rgba(30,34,40,0.75)'; for(const [u,v] of [[0.08,0.08],[0.92,0.08],[0.08,0.92],[0.92,0.92]]){ x.beginPath(); x.arc(ox+cp*u,oy+cp*v,cp*0.045,0,6.283); x.fill(); } } } }   // 遺跡=鉄のわくの付いた ふた(荷の口)
      else { const base=t==='wasteland'?[122,125,131]:(t==='forest'?[128,138,124]:(t==='ruins'?[166,170,176]:[143,147,154])); const k=0.95+rs(sd)*0.1; x.fillStyle='rgb('+Math.round(base[0]*k)+','+Math.round(base[1]*k)+','+Math.round(base[2]*k)+')'; x.fillRect(ox-0.5,oy-0.5,cp+1,cp+1);
        for(let i=0;i<10;i++){ x.fillStyle=rs(sd+i*2)<0.5?'rgba(255,255,255,0.10)':'rgba(0,0,0,0.10)'; x.beginPath(); x.arc(ox+rs(sd+i+20)*cp,oy+rs(sd+i+40)*cp,1+rs(sd+i)*1.6,0,6.283); x.fill(); }
        if(t==='ruins'){ x.strokeStyle='rgba(60,64,72,0.5)'; x.lineWidth=2; const h=cp/2; for(let a=0;a<2;a++) for(let b=0;b<2;b++) x.strokeRect(ox+a*h+2,oy+b*h+2,h-4,h-4); }   // しき石
        else if(t==='wasteland'){ x.strokeStyle='rgba(30,32,38,0.5)'; x.lineWidth=1.5; x.beginPath(); let px=ox+cp*0.1, py=oy+cp*(0.2+rs(sd+1)*0.6); x.moveTo(px,py); for(let i=0;i<4;i++){ px+=cp*0.2; py+=(rs(sd+i+60)-0.5)*cp*0.3; x.lineTo(px,py); } x.stroke(); }   // ひび
        else if(t==='forest'){ x.fillStyle='rgba(70,110,60,0.35)'; for(let i=0;i<4;i++){ x.beginPath(); x.ellipse(ox+cp*(0.15+rs(sd+i+70)*0.7),oy+cp*(0.15+rs(sd+i+80)*0.7),cp*0.1,cp*0.05,rs(sd+i)*3,0,6.283); x.fill(); } } } }   // こけ
    const b0=BM*cp, bw=NC*cp, bh=NR*cp; x.strokeStyle='rgba(0,0,0,0.26)'; x.lineWidth=2; for(let i=0;i<=NC;i++){ x.beginPath(); x.moveTo(b0+i*cp,b0); x.lineTo(b0+i*cp,b0+bh); x.stroke(); } for(let i=0;i<=NR;i++){ x.beginPath(); x.moveTo(b0,b0+i*cp); x.lineTo(b0+bw,b0+i*cp); x.stroke(); }
    x.strokeStyle='rgba(255,240,200,0.42)'; x.lineWidth=3; for(const rr of [3,5,8,10]){ x.beginPath(); x.moveTo(b0,b0+rr*cp); x.lineTo(b0+bw,b0+rr*cp); x.stroke(); }   // 陣とまん中の区切り(battle.js の盤の絵と同じ行)
    x.strokeStyle='rgba(0,0,0,0.45)'; x.lineWidth=4; x.strokeRect(b0,b0,bw,bh); cv._b3dSurf=1; o.material.map.needsUpdate=true; }
  const ch=IN.scene.children, dg=ch[ch.indexOf(IN.structGroup)+1]; if(dg&&dg.isGroup&&dg!==OVL&&dg!==PROPS) for(const o of dg.children){ if(o.userData.liquid||o.isLight) continue; o.visible=false; } }   // 盤の飾り(草の束・木・岩・花)は出さない。水・海・溶岩の面と光は残す
function shotSide(a,cells,holdMs){ if(!cells||!cells.length) return; const A=cw(a.r,a.c); let mx=0,mz=0,my=0,n=0; const pts=[A.clone(),A.clone().setY(A.y+1.5)]; let tall=1.5; const ua=IN.unitAt(a.r,a.c); if(ua) tall=Math.max(tall,unitTall(ua.uid)); pts[1].y=A.y+tall;
  for(const k of cells){ const w=cw(k.r,k.c); mx+=w.x; mz+=w.z; my+=w.y; n++; const ub=IN.unitAt(k.r,k.c); pts.push(w,w.clone().setY(w.y+Math.max(1.7,ub?unitTall(ub.uid):0))); } mx/=n; mz/=n; my/=n; const dir=Math.atan2(mx-A.x,mz-A.z);
  const y1=dir+Math.PI/2*0.82, y2=dir-Math.PI/2*0.82, cy=CAM.cur?CAM.cur.yaw:CAM.yaw; const ad=(p,k)=>{ let d=p-k; while(d>Math.PI) d-=Math.PI*2; while(d<-Math.PI) d+=Math.PI*2; return Math.abs(d); };
  const ys=ad(y1,cy)<=ad(y2,cy)?y1:y2; let dy0=ys-cy; while(dy0>Math.PI) dy0-=Math.PI*2; while(dy0<-Math.PI) dy0+=Math.PI*2; const yaw=cy, t=new THREE.Vector3((A.x+mx)/2,(A.y+my)/2+0.7,(A.z+mz)/2), pitch=CAM.cur?CAM.cur.pitch:CAM.pitch;   /* 2026-12-19 オーナー(iPhone)「勝手にカメラの角度が変わるのが違和感ある」: 攻撃の時は、今の向き・高さのまま寄るだけ(左右13度の回りこみ・低めへの傾きをやめる) */   /* 2026-12-19 オーナー「マップが斜め・やりにくい」: 攻撃のたびに横(80度)へ回りこみ盤が斜めになっていた → 向きは今のまま(左右に少しだけ)・高めから寄るだけ */
  const dist=Math.max(6.4,fitDist(pts,yaw,pitch,t,portrait()?{x:0.6,y0:-0.6,y1:0.6}:{x:0.72,y0:-0.62,y1:0.6})); const now=performance.now(); CAM.shot={kind:'side',t,yaw,pitch,dist,t0:now,until:now+holdMs,k:6.5}; }
function shotOrbit(r,c,ms,pad){ const u=IN.unitAt(r,c), big=u?clamp(unitTall(u.uid)/1.9,1,1.8):1; const t=cw(r,c,0.8*big), now=performance.now(); CAM.shot={kind:'orbit',t,yaw0:(CAM.cur?CAM.cur.yaw:0),turn:0,pitch:(CAM.cur?CAM.cur.pitch:CAM.pitch),dist:(portrait()?6.4:4.6)*(pad||1)*big,t0:now,until:now+ms,k:6}; }
X.CAM=CAM; X.camMode=camMode; X.shotSide=shotSide; X.shotOrbit=shotOrbit;

function wireTouch(cv){ if(WIRED===cv) return; WIRED=cv; const pt=new Map(); let drag=null, pinch=null; const CV=()=>IN.CAMV;
  cv.addEventListener('pointerdown',e=>{ if(!ACTIVE) return; if(e.isPrimary){ pt.clear(); pinch=null; } pt.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pt.size===1){ drag={x:e.clientX,y:e.clientY,on:false}; CV().dragged=false; } else if(pt.size===2){ const [p,k]=[...pt.values()]; pinch={d:Math.hypot(p.x-k.x,p.y-k.y)||1,z:CAM.zoom,cx:(p.x+k.x)/2,cy:(p.y+k.y)/2}; drag=null; CV().dragged=true; IN.noLongPress(); } },true);
  cv.addEventListener('pointermove',e=>{ if(!ACTIVE||!pt.has(e.pointerId)) return; pt.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinch&&pt.size>=2){ const [p,k0]=[...pt.values()]; const dd=Math.hypot(p.x-k0.x,p.y-k0.y)||1; CAM.zoom=clamp(pinch.z*pinch.d/dd,0.4,1.7); const cx=(p.x+k0.x)/2, cy=(p.y+k0.y)/2, mx=cx-pinch.cx, my=cy-pinch.cy; pinch.cx=cx; pinch.cy=cy;
      const k=(CAM.cur?CAM.cur.dist:12)/Math.max(300,VH)*0.9, yw=CAM.cur?CAM.cur.yaw:0; CAM.panx=clamp(CAM.panx-(Math.cos(yw)*mx+Math.sin(yw)*my)*k,-6,6); CAM.panz=clamp(CAM.panz-(-Math.sin(yw)*mx+Math.cos(yw)*my)*k,-8,8); CAM.shot=null; return; }
    if(!drag) return; const mx=e.clientX-drag.x, my=e.clientY-drag.y; if(!drag.on){ if(Math.hypot(mx,my)<14) return; drag.on=true; CV().dragged=true; IN.noLongPress(); CAM.shot=null; }
    CAM.yaw-=mx*0.0075; CAM.pitch=clamp(CAM.pitch+my*0.005,0.18,1.35); drag.x=e.clientX; drag.y=e.clientY; },true);
  const up=e=>{ pt.delete(e.pointerId); if(pt.size<2) pinch=null; if(pt.size===0) drag=null; }; cv.addEventListener('pointerup',up,true); cv.addEventListener('pointercancel',up,true);
  cv.addEventListener('wheel',e=>{ if(!ACTIVE) return; e.preventDefault(); CAM.zoom=clamp(CAM.zoom*Math.exp(e.deltaY*0.0012),0.4,1.7); },{passive:false}); }

// ------------------------------------------------------------ 触った所のマス・子(光線を地面までたどる)
function pickAt(px,py){ cam=IN.camera; const rc=IN.renderer.domElement.getBoundingClientRect(); const nx=((px-rc.left)/rc.width)*2-1, ny=-((py-rc.top)/rc.height)*2+1; const o=cam.position, d=new THREE.Vector3(nx,ny,0.5).unproject(cam).sub(o).normalize();
  const sp=IN.sprites, st=IN.state, us=[], seen={}, cyl=[]; let cell=null;
  for(const uid in sp){ const s=sp[uid]; if(!st.units[uid]) continue; const h=(s.m3d&&s.m3d.h)||s.sc||1; cyl.push({uid:+uid,x:s.grp.position.x,y:s.grp.position.y,z:s.grp.position.z,h:h*1.02,r:clamp(h*0.36,0.3,0.62)}); }
  const p=new THREE.Vector3(); for(let t=0.5;t<160;t+=0.06){ p.copy(o).addScaledVector(d,t);
    for(const k of cyl){ if(!seen[k.uid]&&p.y>=k.y&&p.y<=k.y+k.h&&Math.hypot(p.x-k.x,p.z-k.z)<k.r){ seen[k.uid]=1; us.push(k.uid); } }
    if(p.y<=H(p.x,p.z)){ const c=Math.round(p.x+(NC-1)/2), r=Math.round(p.z+(NR-1)/2); if(r>=0&&c>=0&&r<NR&&c<NC) cell=[r,c]; break; } }
  return {us,cell}; }
X.pickAt=pickAt;

// ------------------------------------------------------------ 移動: 道をたどって、段や坂を歩いてのぼる
function findPath(r0,c0,r1,c1,owner){ const st=IN.state, key=(r,c)=>r*NC+c, prev=new Map([[key(r0,c0),-1]]), qu=[[r0,c0]], D8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  while(qu.length){ const [r,c]=qu.shift(); if(r===r1&&c===c1) break; for(const [dr,dc] of D8){ const nr=r+dr, nc=c+dc; if(nr<0||nc<0||nr>=NR||nc>=NC||prev.has(key(nr,nc))) continue; const uid=st.board[nr][nc], u=uid!=null?st.units[uid]:null; if(u&&u.owner!==owner&&!(nr===r1&&nc===c1)) continue; prev.set(key(nr,nc),key(r,c)); qu.push([nr,nc]); } }
  if(!prev.has(key(r1,c1))) return [[r0,c0],[r1,c1]]; const out=[]; let k=key(r1,c1); while(k!==-1){ out.push([Math.floor(k/NC),k%NC]); k=prev.get(k); } return out.reverse(); }
function walkPre(){ const sp=IN.sprites, st=IN.state, now=performance.now();
  for(const uid in sp){ const s=sp[uid], m=s.move; if(!m) continue; const u=st.units[uid];
    if(!m.lab){ const fr=clamp(Math.round(m.fz+(NR-1)/2),0,NR-1), fc=clamp(Math.round(m.fx+(NC-1)/2),0,NC-1), tr=Math.round(m.tz+(NR-1)/2), tc=Math.round(m.tx+(NC-1)/2);
      const pts=findPath(fr,fc,tr,tc,u?u.owner:0).map(([r,c])=>[c-(NC-1)/2,r-(NR-1)/2]); pts[0]=[m.fx,m.fz]; pts[pts.length-1]=[m.tx,m.tz];
      const len=[0]; for(let i=1;i<pts.length;i++) len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])); const L=len[len.length-1]||1, run=L>2.6; m.lab={pts,len,L,run,fin:[m.tx,m.ty,m.tz]}; m.dur=Math.max(260,L*(run?250:400)); }
    const Lb=m.lab, k=clamp((now-m.t0)/m.dur,0,1), d=(k*k*(3-2*k)*0.35+k*0.65)*Lb.L; let i=1; while(i<Lb.len.length-1&&Lb.len[i]<d) i++;
    const a=Lb.pts[i-1], b=Lb.pts[i], f=clamp((d-Lb.len[i-1])/Math.max(1e-4,Lb.len[i]-Lb.len[i-1]),0,1); Lb.x=a[0]+(b[0]-a[0])*f; Lb.z=a[1]+(b[1]-a[1])*f; Lb.y=H(Lb.x,Lb.z);
    m.fx=a[0]; m.fz=a[1]; if(k>=1){ m.tx=Lb.fin[0]; m.ty=Lb.fin[1]; m.tz=Lb.fin[2]; Lb.x=m.tx; Lb.y=m.ty; Lb.z=m.tz; } else { m.tx=b[0]; m.tz=b[1]; } s._lab=Lb; } }
function walkPost(){ const sp=IN.sprites; for(const uid in sp){ const s=sp[uid], Lb=s._lab; if(Lb){ s.grp.position.set(Lb.x,Lb.y,Lb.z); if(s.m3d&&s.move&&!Lb.run&&s.m3d.cur==='Run'&&s.m3d.act&&s.m3d.act.Walk){ try{ IN.m3dPlay(s.m3d,'Walk',0.1); }catch(e){} } if(!s.move) s._lab=null; } }
  // 暗い場では、子だけ自分の色で少し光らせる(色が分かるように)
  if(X.unitGlow>0.01) for(const uid in sp){ const I=sp[uid].m3d; if(!I) continue; for(const m of I.mats){ if(!m.emissive) continue; if(m.map&&m.emissiveMap!==m.map){ m.emissiveMap=m.map; m.needsUpdate=true; } const g=X.unitGlow; if(m.emissive.r<g) m.emissive.r=g; if(m.emissive.g<g) m.emissive.g=g; if(m.emissive.b<g) m.emissive.b=g; } }
  if(CAM.shot) for(const uid in sp){ const s=sp[uid]; if(s.lsp) s.lsp.visible=false; }
  if(FX&&FX.tick) FX.tick(); }

// ------------------------------------------------------------ まわりの飾り(場ごと)。背の高い物は tall() で向きごとの入れ物へ(カメラの手前に来たら出さない)
let MAT={};
const lam=(c)=>MAT[c]||(MAT[c]=new THREE.MeshLambertMaterial({color:c}));
function decoKit(){ const BY=IN.baseH-0.34; const rs=(k)=>{ const s=Math.sin(k*127.1+311.7)*43758.5453; return s-Math.floor(s); };
  const low=(m)=>{ PROPS.add(m); return m; }, tall=(m)=>{ const i=clamp(Math.floor((Math.atan2(m.position.x,m.position.z)+Math.PI)/(Math.PI*2)*8),0,7); SECT[i].add(m); return m; };
  const K={ BY, FT, rs, low, tall,
    // 盤(9×13)のまわりを囲む面: 盤のふちから外(±xo・±zo)まで、高さ FT の板を4枚(盤の下は空ける=水・溶岩のマスに突き出ない)
    frame(xo,zo,col){ const mx=NC/2+EDGE, mz=NR/2+EDGE, h=FT-BY; for(const sg of [-1,1]){ K.low(K.box(xo-mx,h,zo*2,col,sg*(mx+xo)/2,BY,0,0)); K.low(K.box(mx*2,h,zo-mz,col,0,BY,sg*(mz+zo)/2,0)); } },
    box(w,h,d,col,x,y,z,ry){ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),lam(col)); m.position.set(x,y+h/2,z); if(ry) m.rotation.y=ry; return m; },
    cyl(rt,rb,h,col,x,y,z,seg){ const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||8),lam(col)); m.position.set(x,y+h/2,z); return m; },
    cone(r,h,col,x,y,z,seg){ const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,seg||7),lam(col)); m.position.set(x,y+h/2,z); return m; },
    ball(r,col,x,y,z,sy){ const m=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),lam(col)); m.position.set(x,y,z); if(sy) m.scale.y=sy; return m; },
    // 盤のまわりに n 個: fn(x,z,i,奥かどうか)。盤(±4.5×±6.5)と余白の外、楕円の上に散らす
    ring(n,r0,r1,fn,seed){ for(let i=0;i<n;i++){ const a=(i+rs(i+(seed||0))*0.7)/n*Math.PI*2, rr=r0+(r1-r0)*rs(i*3+(seed||0)+7); fn(Math.sin(a)*rr*0.86, Math.cos(a)*rr*1.12, i); } },
    flat(col,y,rad,op){ const m=new THREE.Mesh(new THREE.CircleGeometry(rad||150,40),op!=null?new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false}):new THREE.MeshLambertMaterial({color:col})); m.rotation.x=-Math.PI/2; m.position.y=y; return m; },
    // 下の海・水の面(盤よりずっと低い)。盤の上の木の影が遠くの水面に落ちて黒いごみに見えるので、影は受けない
    sea(col,y,w,d,x){ const m=new THREE.Mesh(new THREE.PlaneGeometry(w||340,d||340),new THREE.MeshLambertMaterial({color:col})); m.rotation.x=-Math.PI/2; m.position.set(x||0,y,0); m.userData.noSh=1; return m; },
    mist(col,y,op){ if(QL==='low') return; const m=new THREE.Mesh(new THREE.RingGeometry(8.2,90,40,1),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false,side:THREE.DoubleSide})); m.rotation.x=-Math.PI/2; m.position.y=y; m.renderOrder=3; PROPS.add(m); } };
  return K; }
const DECO={
  // 禁区の密林: 見上げるほどの巨木と根・たれるつた・足もとの霧
  jungle(K){ const n=QL==='low'?9:16; K.ring(n,9.5,15,(x,z,i)=>{ const rad=0.9+K.rs(i)*0.8, h=15+K.rs(i+9)*9; K.tall(K.cyl(rad*0.72,rad,h,['#3a2c22','#44332a','#33271e'][i%3],x,K.BY,z,9));
      for(let j=0;j<3;j++){ const a=K.rs(i*5+j)*6.28; K.low(K.cone(rad*0.9,1.6+K.rs(i+j)*1.2,'#2f241c',x+Math.cos(a)*rad*1.05,K.BY,z+Math.sin(a)*rad*1.05,5)); }   // 根
      K.tall(K.ball(3.2+K.rs(i+2)*2.2,['#1f4a2a','#28563a','#1a3f26'][i%3],x,K.BY+h*0.92,z,0.55)); K.tall(K.ball(2.6,'#245032',x+1.8,K.BY+h*0.8,z-1.2,0.5)); },11);
    K.ring(QL==='low'?10:24,8.6,10.5,(x,z,i)=>{ K.low(K.ball(0.4+K.rs(i)*0.35,['#2f6a3a','#3a7a44','#28603a'][i%3],x,K.BY+0.25,z,0.65)); },23);   // 下草のしげみ
    K.mist('#b9d0c0',K.BY+0.9,0.1); K.mist('#c8dccc',K.BY+2.4,0.07); },
  // 霧の湿地: まわりは浅い水・あし・立ち枯れの木・うすい霧
  marsh(K){ K.low(K.flat('#2f5f5a',K.BY+0.16,150)); K.ring(QL==='low'?14:34,7.6,13,(x,z,i)=>{ for(let j=0;j<3;j++) K.low(K.cone(0.07,1.1+K.rs(i+j)*0.9,['#8a9a4a','#7a8a40','#9aa858'][j],x+(K.rs(i*3+j)-0.5)*0.7,K.BY+0.1,z+(K.rs(i*7+j)-0.5)*0.7,4)); },5);
    K.ring(QL==='low'?4:8,9.5,16,(x,z,i)=>{ const h=4+K.rs(i)*4; K.tall(K.cyl(0.1,0.28,h,'#5a5048',x,K.BY,z,6)); K.tall(K.cyl(0.05,0.09,h*0.45,'#5a5048',x+0.5,K.BY+h*0.5,z,5)).rotation.z=-0.9; },41);
    K.ring(8,8,14,(x,z,i)=>{ K.low(K.ball(0.9+K.rs(i)*0.8,'#4a7a48',x,K.BY+0.15,z,0.3)); },57);   // 浮き島
    K.mist('#c4d4cc',K.BY+0.7,0.12); K.mist('#d0dcd6',K.BY+1.9,0.08); },
  // カルスト: 立ちならぶ石の塔(てっぺんに緑)
  karst(K){ K.ring(QL==='low'?7:13,10,19,(x,z,i)=>{ const rad=1.4+K.rs(i)*1.8, h=7+K.rs(i+5)*12; K.tall(K.cyl(rad*0.55,rad,h,['#8a8d86','#7c8078','#969a90'][i%3],x,K.BY,z,7)); K.tall(K.ball(rad*0.75,'#4f7a45',x,K.BY+h,z,0.45)); K.low(K.cyl(rad*1.05,rad*1.3,0.9,'#6f736a',x,K.BY,z,7)); },3);
    K.ring(QL==='low'?6:14,7.6,9.5,(x,z,i)=>{ K.low(IN.rockMesh(0.45+K.rs(i)*0.5,['#8a8d86','#7c8078'][i%2],i+3)).position.set(x,K.BY+0.3,z); },19); },
  // 竹林: 細い竹が立ちならぶ
  bamboo(K){ const n=QL==='low'?26:64; K.ring(n,7.6,13,(x,z,i)=>{ const h=6+K.rs(i)*4.5, col=['#7aa04a','#6a9440','#88ac54'][i%3]; const m=K.tall(K.cyl(0.07,0.1,h,col,x,K.BY,z,5)); m.rotation.z=(K.rs(i+3)-0.5)*0.12; K.tall(K.cone(0.75,2.4,['#4f8a3a','#5a9644'][i%2],x,K.BY+h-1.6,z,5)); if(i%2) K.tall(K.cone(0.55,1.6,'#66a04c',x+0.3,K.BY+h*0.62,z+0.2,5)); },2);
    K.ring(10,8,11,(x,z,i)=>{ K.low(IN.rockMesh(0.3+K.rs(i)*0.3,'#8f8a7c',i)).position.set(x,K.BY+0.2,z); },31); },
  // 鉱山の穴: 段々に掘った壁が外へ上がる・送電の鉄塔・ベルトの台
  mine(K){ for(let k=0;k<4;k++){ const o=8.6+k*2.6, h=1.3*(k+1), col=['#b08a58','#a47e50','#b8935f','#9a7648'][k]; for(const s of [-1,1]){ K.tall(K.box(o*2+2.6,h,2.6,col,0,K.BY,s*(o+2.2),0)); K.tall(K.box(2.6,h,o*2+4.4,col,s*(o+0.2),K.BY,0,0)); } }
    for(const [x,z] of [[-12,-14],[12,-15],[-14,6]]){ K.tall(K.cyl(0.08,0.5,9,'#5a5f66',x,K.BY+4,z,4)); K.tall(K.box(3.2,0.1,0.1,'#5a5f66',x,K.BY+12,z,0)); K.tall(K.box(2.2,0.1,0.1,'#5a5f66',x,K.BY+10.6,z,0)); }
    K.tall(K.box(1.1,0.5,9,'#4a4d52',-8.6,K.BY+2.2,-9,0.5)); K.ring(QL==='low'?6:12,7.6,9,(x,z,i)=>{ K.low(IN.rockMesh(0.4+K.rs(i)*0.5,['#a88a60','#8f7450'][i%2],i+8)).position.set(x,K.BY+0.3,z); },13); },
  // 防潮堤の上: 堤が前後へ長くのびる・左は海・右は下の町
  seawall(K){ K.tall(K.box(13.4,7,150,'#8d9198',0,K.BY-7,0,0)); K.frame(6.7,75,'#8d9198'); for(const s of [-1,1]){ K.low(K.box(0.4,0.8,150,'#a8acb2',s*6.5,K.FT,0,0)); } K.low(K.sea('#2f6a94',K.BY-5.5));
    for(let i=0;i<(QL==='low'?10:22);i++){ const x=12+K.rs(i)*26, z=-45+K.rs(i+7)*90, h=3+K.rs(i+3)*9; K.tall(K.box(2.5+K.rs(i+1)*3,h,2.5+K.rs(i+2)*3,['#c9ccd2','#b4b8c0','#d6d8dc'][i%3],x,K.BY-5.4,z,0)); }
    K.low(K.box(30,0.25,160,'#6c7078',27,K.BY-5.5,0,0)); for(let i=0;i<8;i++){ const z=-28+i*8; if(Math.abs(z)>NR/2+1.2) K.low(K.box(0.5,0.02,1.6,'#d8d8d0',0,K.FT,z,0)); }   // まん中の白い線(盤の外だけ)
    for(let i=0;i<(QL==='low'?10:24);i++){ const x=-(10+K.rs(i+80)*60), z=-70+K.rs(i+81)*140; const w=K.box(0.14,0.02,2.5+K.rs(i+82)*5,'#5a92b8',x,K.BY-5.49,z,0); w.userData.noSh=1; K.low(w); }   // 海の波がしら(堤に沿って)
    for(let i=0;i<10;i++) K.low(K.box(1.3,0.9,1.3,'#7d8188',-7.6-K.rs(i+90)*1.4,K.BY-5.5,-30+i*6.5+K.rs(i+91)*2,K.rs(i)*1.5)); },   // 堤の足もとの波消しの石
  dam(K){ K.tall(K.box(13.4,9,150,'#9a9da2',0,K.BY-9,0,0)); K.frame(6.7,75,'#9a9da2'); for(const s of [-1,1]) K.low(K.box(0.4,0.8,150,'#b0b4b8',s*6.5,K.FT,0,0)); K.low(K.sea('#3a7a8a',K.BY-1.6,170,300,-6.7-85));   /* ためた水は上流(左)だけ。丸い板だと下流(右)にも水がはみ出ていた */ K.low(K.flat('#4a6a5a',K.BY-8.5,170));
    for(let i=0;i<7;i++) K.tall(K.box(2.2,9,1.2,'#8a8d92',7.8,K.BY-9,-27+i*9,0));   // 下流の側の ひかえ壁
    K.low(K.box(2.4,0.06,150,'#6a9aa8',8.2+6,K.BY-8.45,0,0));   // 下流の細い川
    K.ring(QL==='low'?5:9,22,34,(x,z,i)=>{ const rad=4+K.rs(i)*4, h=10+K.rs(i+5)*10; K.tall(K.cone(rad,h,['#5f7a58','#6a8460','#56704f'][i%3],x,K.BY-8,z,6)); },9); },
  // 船の上: まわりは海・船べり・後ろの建物(かじを取る所)と柱・荷の箱
  ship(K){ K.low(K.sea('#2c5f86',K.BY-1.7)); K.tall(K.box(11.4,2.4,20.5,'#4a5058',0,K.BY-2.4,0,0)); const bow=K.cone(5.7,7,'#4a5058',0,K.BY-2.4,-13.7,4); bow.rotation.x=-Math.PI/2; bow.rotation.z=Math.PI/4; bow.position.y=K.BY-1.2; bow.scale.z=0.42; K.tall(bow);
    K.frame(5.7,10.25,'#9c7f58'); const mx=NC/2+EDGE, mz=NR/2+EDGE;   // 盤のまわりは甲板(木の色)
    for(const sg of [-1,1]){ for(let i=0;i<2;i++) K.low(K.box(0.03,0.012,20.5,'#6f5a3e',sg*(mx+0.37+i*0.37),K.FT,0,0)); for(let i=-6;i<=6;i++) K.low(K.box(0.03,0.012,10.25-mz,'#6f5a3e',i*0.74,K.FT,sg*(mz+10.25)/2,0)); }   // 板の目
    for(const s of [-1,1]){ K.low(K.box(0.25,0.6,20.5,'#7a8088',s*5.6,K.FT,0,0)); K.low(K.box(11.4,0.6,0.25,'#7a8088',0,K.FT,s*10.15,0)); }   // 船べり(横・前後)
    for(let i=0;i<(QL==='low'?10:22);i++){ const a=K.rs(i+70)*6.28, rr=14+K.rs(i+71)*60; const w=K.box(2+K.rs(i+72)*4,0.02,0.12,'#4f86ad',Math.sin(a)*rr,K.BY-1.69,Math.cos(a)*rr*1.2,0); w.userData.noSh=1; K.low(w); }   // 波がしら(海がべた塗りの面に見えないように)
    for(const s of [-1,1]){ const w=K.box(0.22,0.02,21.5,'#6fa3c6',s*5.95,K.BY-1.69,1,0); w.userData.noSh=1; K.low(w); }   // 船べりぞいの白い波
    K.tall(K.box(7,3.4,3,'#d8dadc',0,K.FT,12.4,0)); K.tall(K.box(5,1.6,2.2,'#c8cacc',0,K.FT+3.4,12.4,0)); K.tall(K.cyl(0.12,0.16,6,'#8a8f96',0,K.FT+5,12.4,6)); K.tall(K.box(3,0.12,0.12,'#8a8f96',0,K.FT+9.5,12.4,0));
    const cc=['#b8503a','#3a6fa8','#d0a030','#4f8a5a']; for(let i=0;i<(QL==='low'?2:4);i++){ const s=i%2?1:-1; K.low(K.box(1.6,0.9,0.9,cc[i%4],s*(1.6+(i>>1)*1.9),K.FT,-(mz+1.0+(i>>1)*0.2),0)); }   // 荷の箱(盤の外・へさき側)
    for(let i=0;i<(QL==='low'?2:5);i++){ const x=(i%2?1:-1)*(30+K.rs(i)*25), z=-50+K.rs(i+3)*70; K.tall(K.box(6,2.2,22,'#5a6068',x,K.BY-1.9,z,0.3*i)); K.tall(K.box(4,3,4,'#c8cacc',x,K.BY+0.3,z+6,0.3*i)); } },
  // 無人の工場: 太い管・丸い槽・高いえんとつ・動かない建物
  factory(K){ K.ring(QL==='low'?6:11,11,20,(x,z,i)=>{ const t=i%3; if(t===0){ const h=9+K.rs(i)*8; K.tall(K.cyl(0.55,0.8,h,'#7a7d82',x,K.BY,z,8)); K.tall(K.cyl(0.62,0.62,0.5,'#b8503a',x,K.BY+h-1.2,z,8)); }
        else if(t===1){ const rad=1.8+K.rs(i)*1.4; K.tall(K.cyl(rad,rad,3.4+K.rs(i+2)*2,'#9a9ea4',x,K.BY,z,12)); K.tall(K.ball(rad,'#a8acb2',x,K.BY+3.4+K.rs(i+2)*2,z,0.35)); }
        else { const w=5+K.rs(i)*4, h=4+K.rs(i+4)*4; K.tall(K.box(w,h,4+K.rs(i+1)*3,['#5f6368','#54585e'][i%2],x,K.BY,z,K.rs(i)*0.6)); K.tall(K.box(w*0.9,0.3,0.6,'#d8c060',x,K.BY+h*0.6,z+2.4,K.rs(i)*0.6)); } },4);
    for(const s of [-1,1]){ const p1=K.low(K.cyl(0.28,0.28,26,'#8a6a4a',s*7.6,0,0,8)); p1.rotation.x=Math.PI/2; p1.position.y=K.BY+0.78; const p2=K.low(K.cyl(0.2,0.2,26,'#6a7a8a',s*8.3,0,0,8)); p2.rotation.x=Math.PI/2; p2.position.y=K.BY+1.1;   /* 盤のわきを走る管。cyl は高さの半分だけ持ち上げるので、寝かせると13も上の空に浮いていた → 台の上の高さに置き直す */ for(let i=-2;i<=2;i++) K.low(K.box(1.2,1,0.25,'#4a4d52',s*7.9,K.BY,i*5.5,0)); }
    K.ring(QL==='low'?5:12,8.6,10.5,(x,z,i)=>{ K.low(K.ball(0.4+K.rs(i)*0.3,'#3a7a44',x,K.BY+0.2,z,0.6)); },27); },   // 工場をのみこむ草
  // 谷の底: 両わきに赤茶の岩の壁
  canyon(K){ for(const s of [-1,1]) for(let i=0;i<(QL==='low'?6:11);i++){ const z=-24+i*(QL==='low'?9:4.6), h=6+K.rs(i+s*9+20)*7, w=4+K.rs(i+2)*3; K.tall(K.box(w,h,5.2,['#a8744a','#9a6a44','#b58052'][i%3],s*(9.4+w/2+K.rs(i+5)*1.5),K.BY,z,(K.rs(i)-0.5)*0.3)); K.tall(K.box(w*0.7,h*0.35,4.2,'#c08a58',s*(9.2+w/2),K.BY+h,z,(K.rs(i+1)-0.5)*0.4)); }
    K.ring(QL==='low'?6:14,7.6,9.2,(x,z,i)=>{ K.low(IN.rockMesh(0.4+K.rs(i)*0.6,['#a8744a','#8f6440'][i%2],i+5)).position.set(x,K.BY+0.3,z); },15); },
  // 北の荒野: 砂の丘と遠くの岩の台
  dunes(K){ K.ring(QL==='low'?6:12,12,26,(x,z,i)=>{ K.low(K.ball(4+K.rs(i)*5,['#c8ac78','#bfa270','#d2b684'][i%3],x,K.BY-0.6,z,0.22)); },6); K.ring(QL==='low'?3:6,20,34,(x,z,i)=>{ const w=5+K.rs(i)*5, h=4+K.rs(i+3)*5; K.tall(K.cyl(w*0.8,w,h,'#a8845a',x,K.BY,z,7)); },44);
    K.ring(QL==='low'?5:10,7.8,10,(x,z,i)=>{ K.low(IN.rockMesh(0.35+K.rs(i)*0.4,'#a8906a',i+2)).position.set(x,K.BY+0.25,z); },8); },
  // 北の門(荒野に立つ門): 奥(相手の側)に土の色の高い壁と門・両わきの見はり台。まわりは砂の丘
  gate(K){ const zc=-(NR/2+3.4), wc='#a08a68', dk='#7c6a50'; for(const s of [-1,1]){ K.tall(K.box(26,7.5,2.6,wc,s*(13+3.2),K.BY,zc,0)); K.tall(K.box(26,0.5,3.2,dk,s*(13+3.2),K.BY+7.5,zc,0)); K.tall(K.box(4.2,10.5,4.2,wc,s*5.3,K.BY,zc,0)); K.tall(K.box(5,0.6,5,dk,s*5.3,K.BY+10.5,zc,0)); K.tall(K.box(3.4,1.4,3.4,'#8a3a2c',s*5.3,K.BY+11.1,zc,0)); }
    K.tall(K.box(6.4,2.6,2.6,wc,0,K.BY+5.2,zc,0)); K.tall(K.box(7.4,0.5,3.4,dk,0,K.BY+7.8,zc,0)); K.tall(K.box(6.4,5.2,0.5,'#4a3a2c',0,K.BY,zc-0.6,0));   // 門の上の渡りと、閉じた門のとびら
    for(let i=0;i<11;i++){ for(const s of [-1,1]) K.tall(K.box(1.1,0.9,0.6,wc,s*(8.4+i*2.3),K.BY+8,zc+1.0,0)); }   // 壁の上のでこぼこ
    K.ring(QL==='low'?5:10,17,30,(x,z,i)=>{ if(z<zc+6) return; K.low(K.ball(3+K.rs(i)*4,['#b89a68','#ae9060','#c2a472'][i%3],x,K.BY-0.5,z,0.16)); },6);
    K.ring(QL==='low'?5:10,7.8,10,(x,z,i)=>{ K.low(IN.rockMesh(0.35+K.rs(i)*0.4,'#a8906a',i+2)).position.set(x,K.BY+0.25,z); },8);
    for(let i=0;i<6;i++){ const z=NR/2+3+i*4.5; for(const s of [-1,1]) K.low(K.box(0.5,0.05,2.2,'#9a8460',s*1.6,K.BY+0.01,z,0)); } },   // 門へ続く道のわだち(手前)
  // 凍った山道: 氷の柱と雪の岩
  ice(K){ K.ring(QL==='low'?8:16,9,16,(x,z,i)=>{ const h=3+K.rs(i)*6; K.tall(K.cone(0.7+K.rs(i+2)*0.7,h,['#cfe6f6','#b8d8f0','#e2f0fa'][i%3],x,K.BY,z,5)); K.low(K.ball(1.2+K.rs(i+4),'#eef3f8',x+1,K.BY,z+0.6,0.4)); },12); },
  // 古い都: 赤い柱と黒いかわらの門・石の灯ろう
  capital(K){ K.ring(QL==='low'?6:12,9.2,10.4,(x,z,i)=>{ K.tall(K.cyl(0.26,0.3,4.4,'#a8382c',x,K.BY,z,10)); K.tall(K.box(1.5,0.3,1.5,'#3a3c40',x,K.BY+4.4,z,0)); K.low(K.box(0.7,0.35,0.7,'#b8b0a0',x,K.BY,z,0)); },1);
    for(const s of [-1,1]){ const z=s*13.5; K.tall(K.box(11,0.5,2.6,'#3a3c40',0,K.BY+5.4,z,0)); K.tall(K.box(12.4,0.35,3.4,'#2f3134',0,K.BY+5.9,z,0)); for(const xx of [-4.5,-1.5,1.5,4.5]) K.tall(K.cyl(0.32,0.36,5.4,'#a8382c',xx,K.BY,z,10)); }
    K.ring(8,8,8.8,(x,z,i)=>{ K.low(K.box(0.4,0.9,0.4,'#9a9488',x,K.BY,z,0)); K.low(K.box(0.6,0.3,0.6,'#8a8478',x,K.BY+0.9,z,0)); },61); },
  // 火口: 黒い岩のふちと、ふちの赤い光
  crater(K){ K.ring(QL==='low'?8:16,9.5,15,(x,z,i)=>{ const h=2.5+K.rs(i)*5; K.tall(K.cone(1.6+K.rs(i+1)*1.6,h,['#3a302c','#463a34','#2f2724'][i%3],x,K.BY,z,6)); },17);
    K.ring(QL==='low'?5:10,7.8,10,(x,z,i)=>{ K.low(IN.rockMesh(0.4+K.rs(i)*0.5,'#3a302c',i+1)).position.set(x,K.BY+0.3,z); },29); },
};

// ------------------------------------------------------------ マス目の線・陣地の色・段の境目・高さの色・マスの上の飾り(木・岩・柱)
function disposeTree(g){ if(!g) return; if(g.parent) g.parent.remove(g); g.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.material&&o.material.dispose) o.material.dispose(); }); }
function buildOverlay(){ const sc=IN.scene; disposeTree(OVL); disposeTree(PROPS); MAT={};
  OVL=new THREE.Group(); sc.add(OVL); PROPS=new THREE.Group(); sc.add(PROPS); SECT=[]; for(let i=0;i<8;i++){ const g=new THREE.Group(); SECT.push(g); }
  // 盤のまわりの大地(盤の外が何もない色の面に見えないように)。遠くは霧で空の色へとける
  try{ const L=IN.lookOf(IN.boardThemeNow()); const col=new THREE.Color(P.ground||L.ground); if(P.time==='night') col.multiplyScalar(0.55); else if(P.time==='dawn'||P.time==='storm') col.multiplyScalar(0.75);
    if(P.deco!=='ship'&&P.deco!=='marsh'&&P.far!=='off'){ const gd=new THREE.Mesh(new THREE.CircleGeometry(150,40),new THREE.MeshLambertMaterial({color:col})); gd.rotation.x=-Math.PI/2; gd.position.y=IN.baseH-0.34; gd.receiveShadow=true; PROPS.add(gd); } }catch(e){ console.warn('b3d ground',e&&e.message); }
  const x0=-NC/2, z0=-NR/2, N=5, pos=[]; const seg=(ax,az,bx,bz)=>{ for(let i=0;i<N;i++){ const u=i/N, v=(i+1)/N, x1=ax+(bx-ax)*u, z1=az+(bz-az)*u, x2=ax+(bx-ax)*v, z2=az+(bz-az)*v; pos.push(x1,H(x1,z1)+0.03,z1,x2,H(x2,z2)+0.03,z2); } };
  for(let r=0;r<=NR;r++) for(let c=0;c<NC;c++) seg(x0+c,z0+r,x0+c+1,z0+r); for(let c=0;c<=NC;c++) for(let r=0;r<NR;r++) seg(x0+c,z0+r,x0+c,z0+r+1);
  const lg=new THREE.BufferGeometry(); lg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); const lines=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:0.2,depthWrite:false,fog:false})); lines.renderOrder=2; OVL.add(lines);
  // 陣地(青・赤)とまん中の3列(金)の色板: 1マス1枚(81回の描画) → 色ごとに1枚にまとめて うすく
  const zone={}; for(const m of IN.gridGroup.children){ if(!m.material||!m.material.color||m.userData.labHide) continue; const k=m.material.color.getHex(); if(k!==0x2f6bd0&&k!==0xd0432f&&k!==0xffd24a) continue; m.userData.labHide=1; m.visible=false; (zone[k]=zone[k]||[]).push(m.geometry); }
  for(const k in zone){ const p=[], idx=[]; for(const g of zone[k]){ const a=g.attributes.position, b=p.length/3; for(let i=0;i<a.count;i++) p.push(a.getX(i),a.getY(i)+0.004,a.getZ(i)); const I=g.index.array; for(let i=0;i<I.length;i++) idx.push(b+I[i]); }
    const g2=new THREE.BufferGeometry(); g2.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g2.setIndex(idx); const m=new THREE.Mesh(g2,new THREE.MeshBasicMaterial({color:+k,transparent:true,opacity:0.1,depthWrite:false,fog:false})); m.renderOrder=1; OVL.add(m); }
  // 段の境目: 高さがちがうとなりのマスの間に、暗い帯(段の側面に見える)。どこが高いか低いかが分かる
  { const p=[], idx=[]; const band=(ax,az,bx,bz,nx,nz)=>{ const M=4, w=0.17, b0=p.length/3; for(let i=0;i<=M;i++){ const t=i/M, x=ax+(bx-ax)*t, z=az+(bz-az)*t; for(const sg of [-1,1]){ const px=x+nx*w*sg, pz=z+nz*w*sg; p.push(px,H(px,pz)+0.026,pz); } } for(let i=0;i<M;i++){ const k=b0+i*2; idx.push(k,k+1,k+2,k+1,k+3,k+2); } };
    for(let r=0;r<NR;r++) for(let c=0;c<NC;c++){ const h=cellHV(r,c), x=c-(NC-1)/2, z=r-(NR-1)/2; if(c+1<NC){ const dh=Math.abs(cellHV(r,c+1)-h); if(dh>0.2) band(x+0.5,z-0.5,x+0.5,z+0.5,1,0); } if(r+1<NR){ const dh=Math.abs(cellHV(r+1,c)-h); if(dh>0.2) band(x-0.5,z+0.5,x+0.5,z+0.5,0,1); } }
    if(p.length){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setIndex(idx); const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x1c140c,transparent:true,opacity:0.42,depthWrite:false,side:THREE.DoubleSide,fog:false})); m.renderOrder=1; OVL.add(m); } }
  // 高さの色: 高いマスほど明るく(どこが高いかが、動ける所・射程の光の下でも分かる)
  { const by={}; for(let r=0;r<NR;r++) for(let c=0;c<NC;c++){ const lv=Math.min(4,Math.round(cellHV(r,c)/0.4)); if(lv>0) (by[lv]=by[lv]||[]).push([r,c]); }
    for(const lv in by){ const p=[], idx=[], M=3; for(const [r,c] of by[lv]){ const cx=c-(NC-1)/2, cz=r-(NR-1)/2, b=p.length/3; for(let j=0;j<=M;j++) for(let i=0;i<=M;i++){ const x=cx-0.47+0.94*i/M, z=cz-0.47+0.94*j/M; p.push(x,H(x,z)+0.02,z); } for(let j=0;j<M;j++) for(let i=0;i<M;i++){ const a=b+j*(M+1)+i; idx.push(a,a+M+1,a+1,a+1,a+M+1,a+M+2); } }
      const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setIndex(idx); const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xfff4d0,transparent:true,opacity:0.055*lv,depthWrite:false,fog:false})); m.renderOrder=1; OVL.add(m); } }
  IN.structGroup.traverse(o=>{ if(o.userData.labS) return; if(o.isMesh&&o.geometry&&o.geometry.type==='OctahedronGeometry'){ o.userData.labS=1; o.scale.multiplyScalar(0.6); } else if(o.isSprite&&o.scale.y>2.5){ o.userData.labS=1; o.scale.multiplyScalar(0.5); } });
  // マスの上の飾り: 森=木をもう1本(マスの奥)・荒地=大きめの岩・遺跡=折れた柱。子が立つまん中はあける
  const shadow=(g)=>g.traverse(o=>{ if(o.isMesh&&o.material&&o.material.type!=='MeshBasicMaterial'&&!o.material.isShaderMaterial){ o.castShadow=QL!=='low'; o.receiveShadow=true; } });
  try{ const G=new THREE.Group(); const T=IN.state.terrain, theme=IN.boardThemeNow(); const rnd=(r,c,k)=>{ const s=Math.sin(r*127.1+c*311.7+k*74.7)*43758.5453; return s-Math.floor(s); }; const thin=QL==='low';
    for(let r=0;r<NR;r++) for(let c=0;c<NC;c++){ const t=T[r][c], x=c-(NC-1)/2, z=r-(NR-1)/2, sd=(r+99)*7+(c+99)*13; if(thin&&((r+c)&1)) continue;
      if(P.surf&&(t==='forest'||t==='wasteland')){ const wood=P.surf==='wood', tx=x+((sd%2)?-0.3:0.3), tz=z-0.32, y=H(tx,tz);   // 船・堤: 森=荷の山(たると箱)/ブロック、荒地=なわの束/こわれたかけら(木・岩は出さない)
        if(t==='forest'){ if(wood){ const b=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.13,0.3,8),lam('#8a5f38')); b.position.set(tx,y+0.15,tz); G.add(b); const k=new THREE.Mesh(new THREE.BoxGeometry(0.24,0.2,0.24),lam(['#b8503a','#3a6fa8','#d0a030'][sd%3])); k.position.set(tx+((sd%2)?0.26:-0.26),y+0.1,tz+0.04); k.rotation.y=rnd(r,c,2); G.add(k); }
          else { const b=new THREE.Mesh(new THREE.BoxGeometry(0.42,0.26,0.2),lam('#9a9ea4')); b.position.set(tx,y+0.13,tz); b.rotation.y=(rnd(r,c,2)-0.5)*0.5; G.add(b); const k=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.16,0.2),lam('#7d8188')); k.position.set(tx+((sd%2)?0.3:-0.3),y+0.08,tz+0.06); G.add(k); } }
        else { if(wood){ const b=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.17,0.07,10),lam('#c8b48a')); b.position.set(tx,y+0.035,tz); G.add(b); } else for(let i=0;i<2;i++){ const sz=0.09+rnd(r,c,i)*0.06; const b=new THREE.Mesh(new THREE.BoxGeometry(sz*1.6,sz,sz*1.2),lam(['#7d8188','#6c7078'][i])); b.position.set(tx+(i?0.2:-0.05),y+sz/2,tz+(i?0.1:0)); b.rotation.y=rnd(r,c,i+5)*3; G.add(b); } } }
      else if(t==='forest'){ const tx=x+((sd%2)?-0.3:0.3), tz=z-0.34; if(P.deco==='bamboo'){ for(let i=0;i<2;i++){ const bx=tx+(i?0.16:-0.1), hh=0.8+rnd(r,c,i)*0.35; const b=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.035,hh,5),lam('#7aa04a')); b.position.set(bx,H(bx,tz)+hh/2,tz); G.add(b); const lf=new THREE.Mesh(new THREE.ConeGeometry(0.2,0.6,5),lam('#5a9644')); lf.position.set(bx,H(bx,tz)+hh-0.2,tz); G.add(lf); } }
        else { const m=IN.treeMesh(theme,sd+5,0.34+rnd(r,c,1)*0.08); m.position.set(tx,H(tx,tz)-0.02,tz); G.add(m); } }
      else if(t==='wasteland'){ for(let i=0;i<2;i++){ const a=rnd(r,c,i)*6.28, rr=0.34, sz=0.2+rnd(r,c,i+3)*0.12; const rx=x+Math.cos(a)*rr, rz=z-0.12-Math.abs(Math.sin(a))*0.26; const m=IN.rockMesh(sz,['#8a836f','#776f5e','#9a917a'][i%3],sd+i); m.position.set(rx,H(rx,rz)+sz*0.3,rz); G.add(m); } }
      else if(t==='ruins'&&rnd(r,c,4)>0.45){ const hh=0.16+rnd(r,c,5)*0.2, cx=x+((sd%2)?0.33:-0.33), cz=z-0.33; const ind=(P.deco==='factory'||P.deco==='seawall'||P.deco==='ship'||P.deco==='dam'), red=P.deco==='capital';
        const col=new THREE.Mesh(ind?new THREE.BoxGeometry(0.2,hh*1.4,0.2):new THREE.CylinderGeometry(0.085,0.1,hh,8),lam(ind?'#7a7d82':(red?'#a8382c':'#e8e0cc'))); col.position.set(cx,H(cx,cz)+hh/2,cz); G.add(col); const bs=new THREE.Mesh(new THREE.BoxGeometry(0.26,0.07,0.26),lam(ind?'#5a5d62':'#d6ccb2')); bs.position.set(cx,H(cx,cz)+0.04,cz); G.add(bs); } }
    shadow(G); try{ IN.mergeStatic(G,false); }catch(e){} PROPS.add(G); }catch(e){ console.warn('b3d props',e&&e.message); }
  /* 2026-12-19 オーナー「やりにくい」(スマホ): 盤の中の森のマスの木(battle.js の飾り)が子より高く、手前の子や奥のマスをかくしていた → 盤の中の背の高い飾りは0.6倍に(盤の外はそのまま) */
  try{ const ch=IN.scene.children, dg=ch[ch.indexOf(IN.structGroup)+1], bb=new THREE.Box3(); if(dg&&dg.isGroup&&dg!==OVL&&dg!==PROPS) for(const o of dg.children){ if(o.userData.liquid||o.isLight||o.isSprite||o.isInstancedMesh||o.userData.b3dSm) continue; const px=o.position.x, pz=o.position.z; if(Math.abs(px)>NC/2||Math.abs(pz)>NR/2) continue; bb.setFromObject(o); if(bb.isEmpty()||bb.max.y-bb.min.y<0.7) continue; o.userData.b3dSm=1; o.scale.multiplyScalar(0.6); } }catch(e){ console.warn('b3d trees',e&&e.message); }
  // 盤のふちの側面(far:'off' の場): 余白を切ると、高いマスのふちの下がすけて見えるので、ふちに沿って まわりの面(FT)まで壁を下ろす
  if(P.far==='off'){ const mx=NC/2+EDGE, mz=NR/2+EDGE, p=[], idx=[], pts=[]; const N=4; for(let i=0;i<NC*N;i++) pts.push([-mx+2*mx*i/(NC*N),-mz]); for(let i=0;i<NR*N;i++) pts.push([mx,-mz+2*mz*i/(NR*N)]); for(let i=0;i<NC*N;i++) pts.push([mx-2*mx*i/(NC*N),mz]); for(let i=0;i<NR*N;i++) pts.push([-mx,mz-2*mz*i/(NR*N)]);
    for(const [x,z] of pts){ const hx=clamp(x,-NC/2+0.02,NC/2-0.02), hz=clamp(z,-NR/2+0.02,NR/2-0.02); p.push(x,Math.max(FT,H(hx,hz))+0.004,z, x,FT-0.3,z); } const n=pts.length; for(let i=0;i<n;i++){ const a=i*2, b=((i+1)%n)*2; idx.push(a,a+1,b, b,a+1,b+1); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setIndex(idx); g.computeVertexNormals(); const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({color:P.deco==='ship'?'#6a5338':'#74787e',side:THREE.DoubleSide})); m.receiveShadow=true; PROPS.add(m); }
  // 場のまわりの飾り
  try{ const fn=DECO[P.deco]; if(fn){ const K=decoKit(); const keep=PROPS; const LOWG=new THREE.Group(); PROPS=LOWG; fn(K); PROPS=keep; LOWG.traverse(o=>{ if(o.isMesh&&o.material&&o.material.isMeshLambertMaterial&&!o.userData.noSh) o.receiveShadow=true; }); try{ IN.mergeStatic(LOWG,false); }catch(e){} PROPS.add(LOWG);
      for(const g of SECT){ try{ IN.mergeStatic(g,false); }catch(e){} PROPS.add(g); } } }catch(e){ console.warn('b3d deco',e&&e.message); } }

// ------------------------------------------------------------ 光と時刻(場ごと)。battle.js が場の見た目(applyAtmosphere)を入れ直したすぐあとに掛ける
const TIMES={
  night:  { hemi:0x8fa8ff, hemiG:0x1a2440, hemiK:0.62, ambK:0.7, sun:0xa8c0ff, sunK:0.5, fillK:0.6, sky:0x1c2a58, cloud:[0.18,0x8090c0], bg:0x0c1430, glow:0.3, sunPos:[-6,14,7] },
  dawn:   { hemi:0xc0b8e8, hemiG:0x2a2c48, hemiK:0.72, ambK:0.78, sun:0xffc0a8, sunK:0.62, fillK:0.7, sky:0x8f88c8, cloud:[0.3,0xe0b0c0], bg:0x6f6a98, glow:0.18, sunPos:[-10,6,6] },
  evening:{ hemi:0xffd0a0, hemiK:0.9, sun:0xffb070, sunK:0.95, sky:0xffc090, cloud:[null,0xffd0b0], bg:0xe8b890, glow:0.08, sunPos:[10,8,6] },
  storm:  { hemi:0x9aa6c0, hemiG:0x2c3038, hemiK:0.72, ambK:0.8, sun:0xc0c8e0, sunK:0.5, fillK:0.7, sky:0x5a6478, cloud:[0.7,0x60687a], bg:0x4a5262, glow:0.14 },
  mist:   { hemi:0xd0e0d4, hemiK:0.84, ambK:0.9, sun:0xe8f0e0, sunK:0.6, sky:0xb8c8c0, cloud:[0.3,0xd0d8d0], bg:0xa9bdb4, glow:0.05, tile:0.85 },
  day:    { sky:0xffffff, hemiK:0.82, ambK:0.7, sunK:0.92, bg:0x9fc8e8, glow:0, tile:0.8 },   // 昼: 白っぽくならないよう、まわりの光を少し下げて空の色を青く
};
function timeGrade(){ const T=TIMES[P.time]||TIMES.day; try{ const L=IN.lights, sky=IN.skyDome, cl=IN.cloudLayer, sc=IN.scene;
    if(T.hemi!=null) L.hemi.color.set(T.hemi); if(T.hemiG!=null) L.hemi.groundColor.set(T.hemiG); if(T.hemiK) L.hemi.intensity*=T.hemiK; if(T.ambK) L.amb.intensity*=T.ambK; if(T.sun!=null) L.sun.color.set(T.sun); if(T.sunK) L.sun.intensity*=T.sunK; if(T.fillK) L.fill.intensity*=T.fillK;
    if(sky) sky.material.color.set(T.sky); if(cl&&T.cloud){ if(T.cloud[0]!=null) cl.material.opacity=T.cloud[0]; cl.material.color.set(T.cloud[1]); } else if(cl) cl.material.color.set(0xffffff);
    sc.background.set(T.bg); if(sc.fog) sc.fog.color.set(T.bg); X.unitGlow=T.glow||0; if(T.sunPos) L.sun.position.set(T.sunPos[0],T.sunPos[1],T.sunPos[2]);
    L.sun.castShadow=QL!=='low';
    try{ IN.tileGroup.traverse(o=>{ if(o.userData&&o.userData.board&&o.material&&o.material.color) o.material.color.setScalar(T.tile||1); }); }catch(e){} }catch(e){ console.warn('b3d time',e&&e.message); } }

// ------------------------------------------------------------ 勝負の始めと終わり(battle.js の viewSet / viewEnd から)
const MV=window.MonBattleView={ X,
  begin(cfg, IN_){ if(!window.THREE||!B3D) return null; IN=IN_; cfg=cfg||{}; const key=B3D.ARENAS[cfg.arena]?cfg.arena:'karst'; P=Object.assign({key},B3D.ARENAS[key]); if(cfg.time) P.time=cfg.time; if(cfg.shape&&SHAPES[cfg.shape]) P.shape=cfg.shape;
    QL=cfg.quality||B3D.quality(); LOW=QL!=='high'; ACTIVE=true; HMAP=null; HKEY=''; X.P=P; X.QL=QL; X.ready=false; X.fps={n:0,t:0,v:0,hist:[],max:0,worst:[]};
    Object.assign(CAM,{mode:cfg.cam==='all'?'all':'follow', yaw:YAW0, pitch:0.95, zoom:1, panx:0, panz:0, cur:null, focus:null, shot:null, last:0});
    if(FX&&FX.patch) FX.patch(IN,X,{S:1,NR,NC,LOW,P,shotOrbit,shotSide,hLocal:(x,z)=>IN.heightAt(x,z)});
    const V={ hr:cfg.hr!==false, fogK:P.fogK||1, cellH:cellHV, camTick, pickAt, walkPre, walkPost, timeGrade,
      focus(r,c){ const u=IN.unitAt(r,c); CAM.focus=u?{uid:u.uid,r,c}:{r,c}; },
      show(cells,o){ if(!o||!o.fx){ if(cells&&cells[0]){ const k=cells[0]; this.focus(k.r!=null?k.r:k[0],k.c!=null?k.c:k[1]); } return; } const cs=cells.map(k=>Array.isArray(k)?{r:k[0],c:k[1]}:k).filter(k=>k&&k.r!=null&&k.r>=0); if(cs.length<2) return; shotSide(cs[0],cs.slice(1),Math.max(1700,(o.hold||900)+1300)); },
      all(){ camMode(CAM.mode==='all'?'follow':'all'); },
      before(){ HKEY=''; HMAP=null; buildHeights(); },
      rebuilt(){ try{ cam=IN.camera; const R=IN.renderer; if(R){ wireTouch(R.domElement); if(!KEEP) KEEP={pr:R.getPixelRatio()}; if(QL==='low'&&R.getPixelRatio()>1) R.setPixelRatio(1); } if(FX&&FX.mount) FX.mount(IN.scene); buildOverlay(); trimMargin(); surface(); camBtn(); X.ready=true; }catch(e){ console.warn('b3d overlay',e&&e.message); } },
      quality(){ return QL; }, setQuality(v){ QL=B3D.setQuality(v); LOW=QL!=='high'; X.QL=QL; const R=IN.renderer; if(R&&KEEP){ const pr=QL==='low'?Math.min(1,KEEP.pr):KEEP.pr; if(R.getPixelRatio()!==pr) R.setPixelRatio(pr); } if(FX&&FX.patch) FX.patch(IN,X,{S:1,NR,NC,LOW,P,shotOrbit,shotSide,hLocal:(x,z)=>IN.heightAt(x,z)}); },   // 勝負のメニューの「画質」
      attack(k){ return (FX&&FX.attack)?FX.attack(k):null; }, evolve(r,c,o){ if(FX&&FX.evolve) FX.evolve(r,c,o); }, fusion(r,c,a,b){ if(FX&&FX.fusion) FX.fusion(r,c,a,b); },
      // 体の大きさ: 古代・ボスは3Dの場で大きく見せる(四神・テンリュウ)。battle.js の決まった大きさ k に掛ける
      sizeK(u,k){ const b=B3D.BIG[+u.mid]; if(u.anc||u.isBoss) return k*Math.max(B3D.BIG_ANC,b||0); const m=B3D.bigMids&&B3D.bigMids[+u.mid]; if(m&&u.owner===0) return k*m; return k; },   /* bigMids=こちらの大きい子(ビャクガ) */
      end(){ ACTIVE=false; try{ if(FARG){ FARG.visible=true; FARG=null; } for(const m of TRIM){ try{ m.dispose(); }catch(e){} } TRIM=[]; if(IN.renderer) IN.renderer.localClippingEnabled=false; disposeTree(OVL); disposeTree(PROPS); OVL=PROPS=null; SECT=null; MAT={}; const R=IN.renderer; if(R&&KEEP){ if(R.getPixelRatio()!==KEEP.pr) R.setPixelRatio(KEEP.pr); } KEEP=null; if(IN.lights&&IN.lights.sun) IN.lights.sun.castShadow=true;
          for(const m of IN.gridGroup.children){ if(m.userData&&m.userData.labHide){ m.userData.labHide=0; m.visible=true; } } const b=document.getElementById('mb-camAll'); if(b) b.classList.remove('on'); X.unitGlow=0; }catch(e){} } };
    return V; } };
})();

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
const UNIT_K=1.5, UNIT_BIG=1.0;   // 3Dの場の体の大きさ(ふつうの子 / 古代・ボス・大きい子)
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
// 2026-12-20 オーナー「山の地形ならすごい凹凸があっていいが、荒野とか草原はなるべく平面で」:
//   flat=荒野・草原・谷の底・竹林(村)・湿地の場。陸のマスは全部同じ高さ(0)。地形ごとの小さな上げ(TYPE_UP)も足さない=荒地と平地の間に段ができない。水・海・溶岩のマスだけ今までどおり低い
//   glade=森の場: 根の盛りあがりは1段まで(山ではないので ゆるく)。山・岩・鉱山・火口・氷の山道(karst・pit・crater・saddle…)は今までどおり でこぼこ
SHAPES.flat=()=>0;
SHAPES.soft=(x,z)=>0.12+0.12*Math.sin(x*0.62+1.1)*Math.cos(z*0.48+0.4);   // 2026-12-23 ギリシャの場: ゆるい起伏(見た目だけ)
SHAPES.ledge=(x,z)=>Math.round((0.5+0.5*Math.sin(x*0.7+z*0.42+0.6))*2)*0.24;   // 岩場: 低い段
SHAPES.glade=(x,z)=>Math.min(ST,SHAPES.roots(x,z));
let HMAP=null, HKEY='';
function buildHeights(){ const st=IN.state; if(!st||!st.terrain) return; const T=st.terrain; const CH=st.cmbH||null;   /* 2026-12-21 合体攻撃でへこんだ・盛りあがったマス(battle.js state.cmbH) */ const FL=!!st.cmbFlat;   /* 合体攻撃(大地均平陣)で 盤を平らにした */ const key=T.map(r=>r.join(',')).join('|')+(CH?JSON.stringify(CH):'')+(FL?'F':''); if(key===HKEY&&HMAP) return; HKEY=key;
  const TH=IN.TERR_H; const liq=[]; for(let r=0;r<NR;r++) for(let c=0;c<NC;c++) if(LIQ[T[r][c]]) liq.push([r,c]);
  const F=FL?SHAPES.flat:(SHAPES[P.shape]||SHAPES.pond), capK=(P.shape==='hill')?0.35:(P.shape==='crater'?0.4:ST), flat=FL||P.shape==='flat';
  HMAP=[]; for(let r=0;r<NR;r++){ const row=[]; for(let c=0;c<NC;c++){ const t=T[r][c]; if(LIQ[t]){ row.push((TH[t]||0)*1.5); continue; }
      let d=99; for(const k of liq) d=Math.min(d,Math.max(Math.abs(k[0]-r),Math.abs(k[1]-c)));
      let h=F(c-(NC-1)/2,r-(NR-1)/2,c,r,d); if(d<99&&P.shape!=='pond'&&P.shape!=='marsh') h=Math.min(h,d*capK);   // 水のとなりは高くしない
      if(!flat) h+=TYPE_UP[t]||0; if(CH&&CH[r+','+c]) h+=CH[r+','+c]; row.push(h); } HMAP.push(row); }
  X.hmap=HMAP; slab(); if(RL()) RL().prep({IN,P,BLK,exT,exH,NR,NC,QL,LIQ}); }
function cellHV(r,c){ if(!HMAP) buildHeights(); if(!HMAP) return IN.terrH(r,c); return HMAP[clamp(r,0,NR-1)][clamp(c,0,NC-1)]; }
// 盤は土のかたまり(下の buildBlocks): マスごとに 上の面の高さ(HMAP)。
// 2026-12-20 オーナー「バトルマップだけなんか浮いてる感じがして、周りとの境目無くしてほしい」: 宙に浮く箱庭をやめた。地面の場は 盤のまわり EXT マスにも 同じ土のかたまりを続ける(BLK.eh / BLK.et):
//   盤のすぐ外のマスは ふちのマスと同じ地形・同じ高さ。外へ行くほど まわりの地面の高さ(BLK.gy=盤のふちの陸のマスの高さのまん中の値)へ寄り、絵も まわりの地面の色へとける。その外は同じ高さ・同じ色の大地。
//   水・海・溶岩のふちは 外へ3マス続いて岸で終わる(battle.js の水の面と同じ広さ)。船・堤・ダム(far:'off')は 今までどおり まわりの面(FT)に埋まる(BLK.emb)
let BLK=null;
const EXT=5;
const RL=()=>(P&&P.real&&window.B3DReal)||null;   // 2026-12-23 ギリシャの場(real.js)。無ければ null=今までの箱庭
const RS=(k)=>{ const s=Math.sin(k*127.1+311.7)*43758.5453; return s-Math.floor(s); };
function slab(){ const emb=P.far==='off', T=IN.state.terrain, E=emb?0:EXT; let mn=1e9; for(const row of HMAP) for(const v of row) if(v<mn) mn=v;
  let gy=FT, dom='plain';
  { const a=[], n={}; for(let r=0;r<NR;r++) for(let c=0;c<NC;c++){ const t=T[r][c]; if(LIQ[t]) continue; n[t]=(n[t]||0)+1; if(r===0||c===0||r===NR-1||c===NC-1) a.push(HMAP[r][c]); }
    let bn=-1; for(const t in n) if(n[t]>bn){ bn=n[t]; dom=t; } if(!emb){ a.sort((p,q)=>p-q); gy=a.length?a[a.length>>1]:0; if(P.deco==='marsh') gy=-0.3; } }   // 湿地のまわりは浅い水(陸は水の下へ ゆるく沈む)
  const eh=[], et=[];
  for(let r=-E;r<NR+E;r++){ const hr=[], tr=[]; for(let c=-E;c<NC+E;c++){ const rr=clamp(r,0,NR-1), cc=clamp(c,0,NC-1), t=T[rr][cc];
      if(rr===r&&cc===c){ hr.push(HMAP[r][c]); tr.push(t); continue; }
      const dr=Math.abs(r-rr), dc=Math.abs(c-cc), ch=Math.max(dr,dc), d=Math.hypot(dr,dc);
      if(LIQ[t]&&ch<=(P.real?1:3)){ hr.push(HMAP[rr][cc]); tr.push(t); continue; }
      const he=LIQ[t]?gy:HMAP[rr][cc]; let w=clamp(1-(d-1)/(E-1),0,1); if(d>1.01) w=clamp(w*(0.75+0.5*RS(r*17+c*29+5)),0,1); if(ch>=E) w=0;
      let h=gy+(he-gy)*w; if(Math.abs(h-gy)<0.06) h=gy; hr.push(h); tr.push((LIQ[t]||(t==='ruins'&&dom!=='ruins'))?dom:t); }   /* 盤の外では 石だたみ(遺跡)のマスは まわりの土に(盤の続きのマスに見えないように) */ eh.push(hr); et.push(tr); }
  for(const row of eh) for(const v of row) if(v<mn) mn=v;
  const yb=emb?FT-0.3:Math.min(mn,gy)-0.35;
  BLK={fl:false,emb,E,yb,gy,dom,eh,et}; X.blk=BLK; }
const exH=(r,c)=>BLK.eh[r+BLK.E][c+BLK.E], exT=(r,c)=>BLK.et[r+BLK.E][c+BLK.E], exIn=(r,c)=>r>=-BLK.E&&c>=-BLK.E&&r<NR+BLK.E&&c<NC+BLK.E;
// 高さ(battle.js の heightAt の代わり): マスの中はどこも そのマスの高さ(平らな上の面)。盤の外は まわりに続く土のかたまりの高さ・その外は まわりの地面
function hAt(x,z){ if(!HMAP) buildHeights(); if(!HMAP||!BLK) return 0; if(RL()) return RL().surf(x,z); const r=Math.round(z+(NR-1)/2), c=Math.round(x+(NC-1)/2); if(exIn(r,c)) return exH(r,c); return BLK.gy; }

// ------------------------------------------------------------ カメラ(盤の座標・1マス=1)
//   yaw=0 は自分の陣(盤の手前)の後ろから。指1本=回す / 2本=寄せ・引き＋ずらす / ホイール=寄せ・引き。
//   2026-12-19 オーナー「バトル中勝手にアップにするのやめて」: カメラは 指で動かした時と カメラのボタンを押した時だけ動く。
//   mode: all=盤の全体(始めはこれ) / follow=ボタンを押した時に 選んでいる子(いなければ最後に見た所)へ寄って そのまま止まる。動く子・選んだ子を追わない。攻撃の時に寄らない。進化・融合で まわりこまない。
const YAW0=0, BASE_FOV=36; const CAM={ mode:'all', yaw:YAW0, pitch:0.95, zoom:1, panx:0, panz:0, cur:null, focus:null, anchor:null, shot:null, last:0 };
const _v=new THREE.Vector3(); let VW=390, VH=600;
const H=(x,z)=>IN.heightAt(x,z);
const portrait=()=>VW<VH*0.9;
// 2026-12-29 オーナー「バトルマップの下半分も伸ばして」: 縦の画面は 横幅で大きさが決まり、マス目が画面の6割で終わっていた → 望遠ぎみ(奥の列も広く)にして、足りない分は 縦に少し引きのばし(TS まで)、ボタンのすぐ上まで盤を下ろす。
//   引きのばしは カメラの写し方の表(projectionMatrix)に入れる。指の当たり・名札も同じ表を使うので ずれない。cam._pf={s:縦の倍率,b:上下のずらし}
const TFOV=24, TS=1.3; const FV=()=>portrait()?TFOV:BASE_FOV;
function pfHook(){ if(cam._pfh) return; cam._pfh=1; const f=cam.updateProjectionMatrix; cam.updateProjectionMatrix=function(){ f.call(this); const q=this._pf; if(!q) return; const e=this.projectionMatrix.elements; e[5]*=q.s; e[9]=e[9]*q.s-q.b; this.projectionMatrixInverse.copy(this.projectionMatrix).invert(); }; }
function topY(){ let y=0; for(const id of ['mb-topbar','mb-camAll']){ const e=document.getElementById(id); if(e&&e.offsetParent) y=Math.max(y,e.offsetTop+e.offsetHeight); } return Math.min(y,VH*0.2); }
function tallFit(g,lim){ const pts=boardPts(-0.5,NR-0.5,true), d=fitDist(pts,g.yaw,g.pitch,g.t,{x:0.975,y0:-0.99,y1:0.99}); let a=1e9,b=-1e9; const c=fitDist.c; c.position.set(g.t.x+Math.sin(g.yaw)*Math.cos(g.pitch)*d,g.t.y+Math.sin(g.pitch)*d,g.t.z+Math.cos(g.yaw)*Math.cos(g.pitch)*d); c.lookAt(g.t.x,g.t.y,g.t.z); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert(); for(const p of pts){ _v.copy(p).project(c); a=Math.min(a,_v.y); b=Math.max(b,_v.y); }
  const y0=-1+2*(padB()+4)/VH, y1=1-2*(topY()-8)/VH, s=clamp((y1-y0)/(b-a),0.8,TS); return {d:s<1?d/s:d, s:Math.max(1,s), b:y0-a*s+Math.max(0,(y1-y0)-(b-a)*s)*0.2}; }
const cw=(r,c,up)=>{ const x=c-(NC-1)/2, z=r-(NR-1)/2; return new THREE.Vector3(x,H(x,z)+(up||0),z); };
function fitDist(pts,yaw,pitch,tgt,L){ const c=fitDist.c||(fitDist.c=new THREE.PerspectiveCamera()); c.fov=FV(); c.aspect=VW/VH; c.near=0.3; c.far=400; c.updateProjectionMatrix(); let lo=2.5, hi=80;
  for(let i=0;i<18;i++){ const d=(lo+hi)/2; c.position.set(tgt.x+Math.sin(yaw)*Math.cos(pitch)*d,tgt.y+Math.sin(pitch)*d,tgt.z+Math.cos(yaw)*Math.cos(pitch)*d); c.lookAt(tgt.x,tgt.y,tgt.z); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    let ok=true; for(const p of pts){ _v.copy(p).project(c); if(_v.z>1||Math.abs(_v.x)>L.x||_v.y<L.y0||_v.y>L.y1){ ok=false; break; } } if(ok) hi=d; else lo=d; } return hi; }
function boardPts(r0,r1,low){ const a=[]; for(const r of [r0,(r0+r1)/2,r1]) for(const c of [-0.5,(NC-1)/2,NC-0.5]){ const p=cw(r,c); a.push(p, p.clone().setY(p.y+1.2)); } if(low&&BLK&&BLK.fl) for(const c of [-0.5,NC-0.5]){ const p=cw(r1,c); p.y=BLK.yb-0.45; a.push(p); } return a; }   // low=手前の土の切り口の下まで入れる
function camBtn(){ try{ const b=document.getElementById('mb-camAll'); if(b) b.classList.toggle('on',CAM.mode==='all'); }catch(e){} }
function camMode(m){ CAM.mode=m; CAM.panx=CAM.panz=0; CAM.zoom=1; CAM.anchor=null;
  if(m!=='all'){ let t=null; const st=IN.state, sl=IN.sel; if(sl&&st&&st.units[sl.uid]) t=unitPos(sl.uid); if(!t&&CAM.focus){ if(CAM.focus.uid!=null) t=unitPos(CAM.focus.uid); if(!t&&CAM.focus.r!=null) t=cw(CAM.focus.r,CAM.focus.c); } if(!t) t=cw(NR-3,(NC-1)/2); t.y+=0.55; CAM.anchor=t; }   // 寄る所は 押した時に1回だけ決める
  camBtn(); }
function unitPos(uid){ const s=IN.sprites[uid]; return s?s.grp.position.clone():null; }
function unitTall(uid){ const s=IN.sprites[uid]; return (s&&s.m3d&&s.m3d.h)||(s&&s.sc)||1; }
const FITC={k:'',d:0,o:0};
// 2026-12-28 ボタンを盤の上に浮かせた時: battle.js の VIEW.pad={b:下,r:右}(px)だけ 盤をせまく収めて、そのぶん 上・左へ寄せて映す(カメラの窓をずらす)
const tallP=()=>{ const k=VH/VW; return k>1.9?1.12:(k>1.6?1.04:(RL()?0.93:1.0)); };   // 縦に長い画面: 少し上から見て 盤を縦にも大きく(並べる時と勝負の時で同じ角度)
const padB=()=>X.pad&&X.pad.b||0, padR=()=>X.pad&&X.pad.r||0;
function camGoal(now){ const st=IN.state, ph=st&&st.phase, g={}; const topPx=(()=>{ const tb=document.getElementById('mb-topbar'); return (tb&&tb.offsetParent&&tb.innerHTML&&!tb.classList.contains('lite'))?tb.offsetHeight:0; })(); const y1=1-2*(topPx+6)/VH-0.04;
  const kb=1-padB()/VH, kr=1-padR()/VW, lim={x:0.95*kr,y0:-0.95*kb,y1:kb*0.96-2*(topPx+6)/VH};
  if(portrait()&&(ph==='place'||CAM.mode==='all'||!CAM.anchor)){ const t=cw((NR-1)/2,(NC-1)/2); t.y=0.3; g.t=t; g.yaw=ph==='place'?0:CAM.yaw-YAW0; g.pitch=ph==='place'?tallP():Math.max(CAM.pitch,tallP()); g.k=4; const ky=['t',g.yaw.toFixed(3),g.pitch.toFixed(3),VW,VH,Math.round(topY()),padB(),NR,NC,!!BLK].join(); if(FITC.k!==ky){ FITC.k=ky; const q=tallFit(g); FITC.d=q.d; FITC.s=q.s; FITC.b=q.b; } g.dist=FITC.d; g.s=FITC.s; g.b=FITC.b; }
  else if(ph==='place'){ const t=cw(NR-2.2,(NC-1)/2); g.yaw=0; g.pitch=portrait()?Math.max(0.95,tallP()):0.95;   /* 2026-12-24 オーナー「バトル始まる前にマップの角度を変えられるのもうっとおしい」: 並べる間は 角度を固定 */   /* 2026-12-19 オーナー(iPhone): 並べる時(横向き 41度)と勝負の時(54度)で高さが自分で変わっていた → 同じ高さ */ g.t=t; g.dist=fitDist(boardPts(NR-4.4,NR-0.5),g.yaw,g.pitch,t,lim); g.k=4; }
  else if(CAM.mode!=='all'&&CAM.anchor){ g.t=CAM.anchor.clone(); g.yaw=CAM.yaw; g.pitch=CAM.pitch; g.dist=portrait()?15*Math.tan(BASE_FOV*Math.PI/360)/Math.tan(TFOV*Math.PI/360):9.5; g.s=1; g.b=padB()/VH; g.k=5; }
  else { const t=cw((NR-1)/2,(NC-1)/2); t.y=0.3; g.yaw=CAM.yaw-YAW0; g.pitch=Math.max(CAM.pitch,portrait()?tallP():0.74); g.t=t; const ky=[g.yaw.toFixed(3),g.pitch.toFixed(3),VW,VH,y1.toFixed(3),padB(),padR(),NR,NC,!!BLK].join(); if(FITC.k!==ky){ FITC.k=ky; FITC.d=1e9; const P0=boardPts(-0.5,NR-0.5,true), sx=Math.sin(g.yaw), cx=Math.cos(g.yaw), q=t.clone(); const C=[]; for(let i=-15;i<=14;i++){ const o=i*0.2; q.set(t.x+sx*o,t.y,t.z+cx*o); const d=fitDist(P0,g.yaw,g.pitch,q,lim); C.push([d,o]); if(d<FITC.d) FITC.d=d; } const b=C.find(v=>v[0]<=FITC.d*1.02); FITC.d=b[0]; FITC.o=b[1]; }   /* 2026-12-27 盤をできるだけ大きく: 見る所を手前へずらして 上下の余りをなくす。縦のスマホ(横幅で決まる)では余りを上へ(ボタンとせりふの場所) */ t.x+=Math.sin(g.yaw)*FITC.o; t.z+=Math.cos(g.yaw)*FITC.o; g.dist=FITC.d; g.k=4; }
  g.dist*=CAM.zoom; g.t.x+=CAM.panx; g.t.z+=CAM.panz; return g; }
// 2026-12-25 オーナー「自分がリーダーのテリオンになりきって、目線をリーダーテリオンにして、バトルできるモードが欲しい」
//   LV: 目の位置=リーダーの頭・自分の体は写さない。1本指=見まわす・2本指=広く/せまく。右のカメラのボタン=盤の全体と切りかえ(BT.leadTop)
const LV={ yaw:Math.PI, pitch:-0.2, fov:1, x:0,y:0,z:0, on:false, uid:null, hid:null };
function leadUnit(){ const b=IN&&IN.BT, st=IN&&IN.state; if(!b||!b.lead||b.leadTop||b.auto||!st) return null; if(LV.on&&!(st.units[LV.uid]&&st.units[LV.uid].leader)&&IN.sprites[LV.uid]&&!Object.values(st.units).some(q=>q.owner===0&&q.leader)) return {uid:LV.uid,gone:1};   /* 倒れた数はもう出ているが 当たる演出がまだの間 */ if(st.phase!=='battle'&&!(st.phase==='end'&&LV.on)) return null; for(const k in st.units){ const u=st.units[k]; if(u.owner===0&&u.leader&&u.hp>0) return IN.sprites[u.uid]?u:null; } return null; }
function leadFace(){ const st=IN.state, me=leadUnit(); if(!me) return; let t=null; for(const k in st.units){ const u=st.units[k]; if(u.owner===1&&(!t||u.leader)) t=u; } if(!t) return; const a=unitPos(me.uid), b=unitPos(t.uid); if(a&&b){ LV.yaw=Math.atan2(b.x-a.x,b.z-a.z); LV.pitch=-0.2; } }
function leadOff(){ if(LV.orn){ for(const o of LV.orn) o.visible=true; LV.orn=null; } if(LV.hid){ LV.hid.visible=true; LV.hid=null; } if(LV.on){ LV.on=false; LV.uid=null; CAM.cur=null; cam.fov=BASE_FOV; cam.updateProjectionMatrix(); const SG=RL()?RL().secs:SECT; if(SG) for(const q of SG) if(q) q.visible=true; } }
function leadTick(u,dt){ const s=IN.sprites[u.uid], g=s.grp, h=clamp(unitTall(u.uid),1,3.2), ty=g.position.y+Math.max(1.25,h*0.95); if(!LV.on||LV.uid!==u.uid){ const f=!LV.on; LV.on=true; LV.uid=u.uid; LV.x=g.position.x; LV.y=ty; LV.z=g.position.z; if(f) leadFace(); }
  if(LV.hid&&LV.hid!==g) LV.hid.visible=true; LV.hid=g; g.visible=false; for(const o of IN.structGroup.children){ if(o.isSprite||(o.isMesh&&o.geometry&&o.geometry.type==='OctahedronGeometry')){ if(o.visible){ o.visible=false; (LV.orn||(LV.orn=[])).push(o); } } } const k=1-Math.exp(-dt*12); LV.x+=(g.position.x-LV.x)*k; LV.y+=(ty-LV.y)*k; LV.z+=(g.position.z-LV.z)*k; const gy=H(LV.x,LV.z)+0.9; const y=Math.max(LV.y,gy), cp=Math.cos(LV.pitch);
  const fv=(portrait()?68:52)*LV.fov; if(Math.abs(cam.fov-fv)>0.01||cam.near!==0.1){ cam.fov=fv; cam.updateProjectionMatrix(); } cam.position.set(LV.x,y,LV.z); cam.lookAt(LV.x+Math.sin(LV.yaw)*cp,y+Math.sin(LV.pitch),LV.z+Math.cos(LV.yaw)*cp); if(LV.kick){ const K=LV.kick, t=(performance.now()-K.t0)/(420+380*K.k); if(t>=1) LV.kick=null; else { const e=(1-t)*(1-t), sd=K.a==null?1:-Math.sin(K.a); cam.rotateX(0.13*K.k*e*Math.cos(t*16)); cam.rotateY(0.10*K.k*e*sd*Math.cos(t*14)); cam.rotateZ((0.16*sd+0.05)*K.k*e*Math.cos(t*13)); cam.position.y-=0.18*K.k*e; } } cam.updateMatrixWorld(); if(RL()) RL().tick(cam); farSync(); const SG=RL()?RL().secs:SECT; if(SG) for(const q of SG) if(q&&!q.visible) q.visible=true; }
function camTick(w,h){ cam=IN.camera; VW=w; VH=h; pfHook(); if(cam._pf){ cam._pf=null; cam.updateProjectionMatrix(); } { const n0=performance.now(), u=leadUnit(); if(u){ const d=Math.min(0.1,CAM.last?(n0-CAM.last)/1000:0.016); CAM.last=n0; leadTick(u,d); return 8; } if(LV.on&&IN.BT._lko&&n0-IN.BT._lko<2600){ cam.fov=(portrait()?68:52)*LV.fov; cam.updateProjectionMatrix(); const e=Math.min(1,(n0-IN.BT._lko)/900); cam.position.set(LV.x,LV.y-0.75*e*e,LV.z); cam.lookAt(LV.x+Math.sin(LV.yaw),LV.y-0.75*e*e-0.15+0.3*e,LV.z+Math.cos(LV.yaw)); cam.rotateZ(0.5*e*e); cam.updateMatrixWorld(); if(RL()) RL().tick(cam); farSync(); return 8; } leadOff(); }   /* 倒れた時は 目線のまま くずれ落ちる */ const now=performance.now(), raw=CAM.last?(now-CAM.last)/1000:0.016, dt=Math.min(0.1,raw); CAM.last=now;
  const g=camGoal(now), c=CAM.cur||(CAM.cur={x:g.t.x,y:g.t.y,z:g.t.z,yaw:g.yaw,pitch:g.pitch,dist:g.dist});
  const k=1-Math.exp(-dt*(g.k||5)); let dy=g.yaw-c.yaw; while(dy>Math.PI) dy-=Math.PI*2; while(dy<-Math.PI) dy+=Math.PI*2;
  c.x+=(g.t.x-c.x)*k; c.y+=(g.t.y-c.y)*k; c.z+=(g.t.z-c.z)*k; c.yaw+=dy*k; c.pitch+=(g.pitch-c.pitch)*k; c.dist+=(g.dist-c.dist)*k; if(portrait()){ if(c.s==null){ c.s=g.s; c.b=g.b; } c.s+=(g.s-c.s)*k; c.b+=(g.b-c.b)*k; } else c.s=null;
  let px=c.x+Math.sin(c.yaw)*Math.cos(c.pitch)*c.dist, py=c.y+Math.sin(c.pitch)*c.dist, pz=c.z+Math.cos(c.yaw)*Math.cos(c.pitch)*c.dist; const gy=H(px,pz)+0.5; if(py<gy) py=gy;
  cam.position.set(px,py,pz); cam.lookAt(c.x,c.y,c.z); if(c.s!=null){ cam.fov=TFOV; cam._pf={s:c.s,b:c.b}; cam.updateProjectionMatrix(); } else if(padB()||padR()){ cam.setViewOffset(VW,VH,padR()/2,padB()/2,VW,VH); cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
  if(RL()){ shotTick(now); RL().tick(cam); }
  farSync(); if(TIDY>0&&--TIDY===0) tidySprites();   // 遠景は battle.js が作り直すたびに新しくなるので、毎コマ見て合わせる(軽い)
  // カメラの手前に来る背の高い飾り(巨木・岩の塔・建物)は出さない(盤が隠れないように)。飾りは8つの向きに分けてある
  const SG=RL()?RL().secs:SECT; if(SG){ const az=Math.atan2(px,pz); for(let i=0;i<8;i++){ const s=SG[i]; if(!s) continue; let d=(i+0.5)/8*Math.PI*2-Math.PI-az; while(d>Math.PI) d-=Math.PI*2; while(d<-Math.PI) d+=Math.PI*2; const vis=Math.abs(d)>1.05; if(s.visible!==vis) s.visible=vis; } }
  const f=X.fps; f.n++; f.t+=dt; if(raw*1000>f.max) f.max=raw*1000; if(f.t>=1){ f.v=f.n/f.t; f.hist.push(+f.v.toFixed(1)); f.worst.push(Math.round(f.max)); if(f.hist.length>240){ f.hist.shift(); f.worst.shift(); } f.n=0; f.t=0; f.max=0; autoLight(f.v); try{ const ri=IN.renderer.info.render; f.calls=ri.calls; f.tris=ri.triangles; }catch(e){} }
  return c.dist; }
// 盤の見た目についてくる遠景(battle.js の farGroup: まわりの地面の輪・木・丘・海の板)。船・堤・ダム(ARENAS の far:'off')では出さない(まわりは DECO が全部作る)。
//   battle.js は遠景を持ち主つきで見せていないので、場の直下の入れ物のうち「半径200をこえる面を持つ物」を遠景とみなす(盤・マス目・飾り・子の入れ物にそんな大きな面は無い)。battle.js が IN.farGroup を見せるようになったらそちらを使う。
let FARG=null;
function farOf(){ if(IN.farGroup) return IN.farGroup; if(FARG&&FARG.parent===IN.scene) return FARG; FARG=null; const skip=[IN.tileGroup,IN.gridGroup,IN.structGroup,OVL,PROPS];
  for(const g of IN.scene.children){ if(!g.isGroup||skip.indexOf(g)>=0) continue; let big=false; g.traverse(o=>{ if(big||!o.isMesh||!o.geometry||!o.material||!o.material.isMeshLambertMaterial) return; if(!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if(o.geometry.boundingSphere.radius>200) big=true; }); if(big){ FARG=g; break; } } return FARG; }
function farSync(){ if(!P) return; const off=P.far==='off'||!!RL(), gr=P.far==='ground', g=farOf(); if(!g) return; if(g.visible===off) g.visible=!off; const dy=(BLK&&!BLK.emb)?BLK.gy-(IN.baseH-0.34):0; if(g.position.y!==dy) g.position.y=dy;   // 地面の場: 遠景(木・丘)は まわりの地面の高さ(BLK.gy)に合わせる
  if((gr||(BLK&&!BLK.emb))&&g.userData.b3dRing!==1){ g.userData.b3dRing=1; for(const o of g.children){ const q=o.isMesh&&o.geometry&&o.geometry.type==='RingGeometry'&&o.geometry.parameters; if(q&&q.outerRadius>200) o.visible=false; } } }   // far:'ground'=遠景の地面の輪だけ消す(下にある 場の ground の色の大地が見える)。木・丘はそのまま
// ------------------------------------------------------------ 盤=土のかたまりの箱庭(2026-12-19 オーナー「バトルのマップは紙状のものが折れ曲がってるだけ。抜本的に変えて」→ 見本A)
//   1マス=厚みのある土のかたまり。上の面は地形の絵(草・岩・雪・板…)、側面は土や岩の層。高いマスは柱のように積み上がり、段は崖に見える。盤のふちは土の切り口。
//   高さは決まりの高さ(HMAP=cellHV)そのまま(子はかたまりの上の面に立つ)。battle.js の1枚の盤(曲げた板)と下地の箱は出さない。
//   描く回数: 上の面(+草のふち)で1回・側面で1回(・盤のふちの水の切り口で1回)。絵は小さなキャンバス(上の面 1マス64〜96px・側面 128×256〜)。
const EDGE=0, FT=-0.04;   // EDGE=盤のふちと まわりの面(甲板・堤の上)のすき間 / FT=まわりの面の高さ
const LIQ_C={sea:[0.16,0.45,0.70], water:[0.33,0.66,0.66], lava:[1.0,0.42,0.10]};
function liqY(t,theme){ return t==='sea'?(theme==='sky'?-0.06:-0.1):(t==='water'?-0.075:-0.045); }   // battle.js の buildLiquid と同じ高さ
function sideKind(theme){ if(P.surf) return P.surf==='wood'?'wood':'concrete'; const d=P.deco||''; theme=theme||'';
  if(d==='karst'||d==='capital') return 'rock'; if(d==='canyon'||d==='dunes'||d==='gate'||d==='mine') return 'sand'; if(d==='ice') return 'ice'; if(d==='crater') return 'basalt';
  if(/snow/.test(theme)) return 'ice'; if(theme==='desert') return 'sand'; if(/volcan/.test(theme)) return 'basalt'; if(theme==='rocky'||theme==='mountain') return 'rock'; return 'soil'; }
// 船・堤・ダム(surf)の上の面: 甲板(木の板)・コンクリート。地形のちがいは 板の色あいと目じるしで残す(荒地=すれた面・森=こけ・遺跡=鉄のふた/しき石)
function surfCell(x,wood,t,ox,oy,cp,sd,c){ const rs=RS;
      if(wood){ const base=t==='wasteland'?[118,96,66]:(t==='forest'?[134,116,78]:(t==='ruins'?[150,136,112]:[156,127,88])); const n=3;
        for(let i=0;i<n;i++){ const k=0.92+rs(sd+i*3+c*11)*0.16; x.fillStyle='rgb('+Math.round(base[0]*k)+','+Math.round(base[1]*k)+','+Math.round(base[2]*k)+')'; x.fillRect(ox+i*cp/n-0.5,oy-0.5,cp/n+1,cp+1); }
        { x.strokeStyle='rgba(60,44,26,0.5)'; x.lineWidth=1.5; for(let i=1;i<n;i++){ x.beginPath(); x.moveTo(ox+i*cp/n,oy); x.lineTo(ox+i*cp/n,oy+cp); x.stroke(); } x.strokeStyle='rgba(60,44,26,0.35)'; for(let i=0;i<n;i++){ const yy=oy+cp*(0.2+rs(sd+i*5)*0.6); x.beginPath(); x.moveTo(ox+i*cp/n,yy); x.lineTo(ox+(i+1)*cp/n,yy); x.stroke(); }   // 板の目と つぎ目
          if(t==='wasteland'){ x.fillStyle='rgba(30,22,12,0.22)'; for(let i=0;i<5;i++){ x.beginPath(); x.ellipse(ox+cp*(0.15+rs(sd+i)*0.7),oy+cp*(0.15+rs(sd+i+9)*0.7),cp*0.16,cp*0.05,rs(sd+i+3)*3,0,6.283); x.fill(); } }
          if(t==='ruins'){ x.strokeStyle='rgba(50,54,60,0.7)'; x.lineWidth=3; x.strokeRect(ox+cp*0.08,oy+cp*0.08,cp*0.84,cp*0.84); x.fillStyle='rgba(30,34,40,0.75)'; for(const [u,v] of [[0.08,0.08],[0.92,0.08],[0.08,0.92],[0.92,0.92]]){ x.beginPath(); x.arc(ox+cp*u,oy+cp*v,cp*0.045,0,6.283); x.fill(); } } } }   // 遺跡=鉄のわくの付いた ふた(荷の口)
      else { const base=t==='wasteland'?[122,125,131]:(t==='forest'?[128,138,124]:(t==='ruins'?[166,170,176]:[143,147,154])); const k=0.95+rs(sd)*0.1; x.fillStyle='rgb('+Math.round(base[0]*k)+','+Math.round(base[1]*k)+','+Math.round(base[2]*k)+')'; x.fillRect(ox-0.5,oy-0.5,cp+1,cp+1);
        for(let i=0;i<10;i++){ x.fillStyle=rs(sd+i*2)<0.5?'rgba(255,255,255,0.10)':'rgba(0,0,0,0.10)'; x.beginPath(); x.arc(ox+rs(sd+i+20)*cp,oy+rs(sd+i+40)*cp,1+rs(sd+i)*1.6,0,6.283); x.fill(); }
        if(t==='ruins'){ x.strokeStyle='rgba(60,64,72,0.5)'; x.lineWidth=2; const h=cp/2; for(let a=0;a<2;a++) for(let b=0;b<2;b++) x.strokeRect(ox+a*h+2,oy+b*h+2,h-4,h-4); }   // しき石
        else if(t==='wasteland'){ x.strokeStyle='rgba(30,32,38,0.5)'; x.lineWidth=1.5; x.beginPath(); let px=ox+cp*0.1, py=oy+cp*(0.2+rs(sd+1)*0.6); x.moveTo(px,py); for(let i=0;i<4;i++){ px+=cp*0.2; py+=(rs(sd+i+60)-0.5)*cp*0.3; x.lineTo(px,py); } x.stroke(); }   // ひび
        else if(t==='forest'){ x.fillStyle='rgba(70,110,60,0.35)'; for(let i=0;i<4;i++){ x.beginPath(); x.ellipse(ox+cp*(0.15+rs(sd+i+70)*0.7),oy+cp*(0.15+rs(sd+i+80)*0.7),cp*0.1,cp*0.05,rs(sd+i)*3,0,6.283); x.fill(); } } }   // こけ
}
// 上の面の絵(1マスずつ・となりへにじませない=かたまりごとに分かれて見える)。マス目は ふちのうすい線だけ
function paintTops(cv,cp,cells,theme,grid){ const x=cv.getContext('2d'), rs=RS, wood=P.surf==='wood';   // cells=[地形, 左, 上, 乱数のたね, 列]。grid=マス目の線(盤の中だけ)
  for(const [t,ox,oy,sd,c] of cells){ let pal=null; try{ pal=IN.terrPal(t,theme); }catch(e){} if(!pal||!pal.length) pal=['#7fae5a','#6f9e4c','#8fbd68'];
    x.save(); x.beginPath(); x.rect(ox,oy,cp,cp); x.clip(); x.fillStyle=pal[0]; x.fillRect(ox,oy,cp,cp);
    if(P.surf&&!LIQ[t]&&t!=='ice'&&t!=='snow') surfCell(x,wood,t,ox,oy,cp,sd,c);
    else { const R=(k)=>rs(sd*3.7+k), px=(k)=>ox+cp*R(k), py=(k)=>oy+cp*R(k+50);
      for(let i=0;i<8;i++){ x.globalAlpha=0.4+R(i+100)*0.4; x.fillStyle=pal[1+(i%Math.max(1,pal.length-1))]||pal[0]; x.beginPath(); x.ellipse(px(i),py(i),cp*(0.14+R(i+150)*0.2),cp*(0.09+R(i+200)*0.12),R(i+250)*3,0,6.283); x.fill(); } x.globalAlpha=1;
      if(t==='plain'||t==='forest'){ x.lineWidth=Math.max(1,cp/48); x.lineCap='round';
        for(let i=0;i<16;i++){ x.strokeStyle=i%3?'rgba(255,255,200,0.22)':'rgba(0,50,10,0.2)'; const a=px(i+300), b=py(i+300); x.beginPath(); x.moveTo(a,b); x.lineTo(a+(R(i+400)-0.5)*cp*0.08,b-cp*(0.05+R(i+450)*0.07)); x.stroke(); }
        if(t==='forest'){ x.fillStyle='rgba(0,30,0,0.16)'; for(let i=0;i<5;i++){ x.beginPath(); x.ellipse(px(i+500),py(i+500),cp*0.1,cp*0.06,R(i+520)*3,0,6.283); x.fill(); } }
        else if(theme!=='desert'&&R(600)>0.5){ const n=1+((R(601)*3)|0); for(let i=0;i<n;i++){ const a=ox+cp*(0.15+R(i+610)*0.7), b=oy+cp*(0.15+R(i+620)*0.7), q=cp*0.028; x.fillStyle=['#ffffff','#fff3a0','#ffd0e0'][(R(i+630)*3)|0]; for(let k=0;k<5;k++){ x.beginPath(); x.arc(a+Math.cos(k*1.257)*q,b+Math.sin(k*1.257)*q,q*0.7,0,6.283); x.fill(); } x.fillStyle='#f0b030'; x.beginPath(); x.arc(a,b,q*0.6,0,6.283); x.fill(); } } }   // 小さな花
      else if(t==='wasteland'||t==='mountain'){ for(let i=0;i<16;i++){ x.fillStyle=i%2?'rgba(255,255,255,0.14)':'rgba(0,0,0,0.13)'; x.beginPath(); x.arc(px(i+300),py(i+300),cp*(0.012+R(i+320)*0.03),0,6.283); x.fill(); }
        x.strokeStyle='rgba(40,30,20,0.28)'; x.lineWidth=Math.max(1,cp/56); for(let j=0;j<2;j++){ let a=ox+cp*(0.1+R(j+340)*0.3), b=oy+cp*(0.2+R(j+350)*0.6); x.beginPath(); x.moveTo(a,b); for(let i=0;i<4;i++){ a+=cp*0.14; b+=(R(j*9+i+360)-0.5)*cp*0.22; x.lineTo(a,b); } x.stroke(); } }
      else if(t==='snow'){ x.fillStyle='rgba(150,185,225,0.22)'; for(let i=0;i<6;i++){ x.beginPath(); x.ellipse(px(i+300),py(i+300),cp*0.14,cp*0.07,0,0,6.283); x.fill(); } x.fillStyle='rgba(255,255,255,0.9)'; for(let i=0;i<8;i++){ x.beginPath(); x.arc(px(i+320),py(i+320),cp*0.012,0,6.283); x.fill(); } }
      else if(t==='ice'){ x.strokeStyle='rgba(255,255,255,0.75)'; x.lineWidth=Math.max(1.5,cp/40); for(let i=0;i<4;i++){ const a=ox+cp*(0.1+R(i+300)*0.6), b=oy+cp*(0.15+R(i+310)*0.7); x.beginPath(); x.moveTo(a,b); x.lineTo(a+cp*0.26,b-cp*0.12); x.stroke(); } x.strokeStyle='rgba(50,120,165,0.45)'; x.lineWidth=Math.max(1,cp/56); x.beginPath(); x.moveTo(ox+cp*R(330),oy+cp*0.1); x.lineTo(ox+cp*(0.3+R(331)*0.4),oy+cp*0.5); x.lineTo(ox+cp*R(332),oy+cp*0.9); x.stroke(); }
      else if(t==='gloom'){ x.fillStyle='rgba(190,130,255,0.2)'; for(let i=0;i<7;i++){ x.beginPath(); x.arc(px(i+300),py(i+300),cp*(0.02+R(i+310)*0.04),0,6.283); x.fill(); } }
      else if(t==='ruins'){ x.strokeStyle='rgba(90,76,52,0.4)'; x.lineWidth=Math.max(1.5,cp/40); const k=cp/2; for(let yy=0;yy<2;yy++) for(let xx=0;xx<2;xx++) x.strokeRect(ox+xx*k+cp*0.04,oy+yy*k+cp*0.04,k-cp*0.08,k-cp*0.08); x.fillStyle='rgba(255,255,255,0.12)'; for(let i=0;i<5;i++){ x.beginPath(); x.arc(px(i+300),py(i+300),cp*(0.015+R(i+310)*0.025),0,6.283); x.fill(); } }
      else if(t==='lava'){ x.fillStyle='rgba(255,120,40,0.3)'; for(let i=0;i<5;i++){ x.beginPath(); x.arc(px(i+300),py(i+300),cp*(0.03+R(i+310)*0.05),0,6.283); x.fill(); } }
      else if(LIQ[t]){ x.fillStyle='rgba(0,20,40,0.22)'; x.fillRect(ox,oy,cp,cp); } }
    if(grid){ x.strokeStyle='rgba(0,0,0,0.22)'; x.lineWidth=Math.max(2,cp/20); x.strokeRect(ox,oy,cp,cp);   // マス目=ふちのうすい線(半分は切れる)
      x.strokeStyle='rgba(255,255,255,0.13)'; x.lineWidth=1; const q=cp/40+1; x.strokeRect(ox+q,oy+q,cp-q*2,cp-q*2); }
    x.restore(); } }
// 側面の絵(土・岩・砂岩・氷・黒い岩の層 / 船の板 / コンクリート)。横は2マスでくり返す(マスの境に たての割れ目)・縦は かたまりの上の面から下へ
function paintSide(kind,hi){ const W=hi?256:128, Hh=hi?512:256, u=W/128, cv=document.createElement('canvas'); cv.width=W; cv.height=Hh; const x=cv.getContext('2d'), rs=RS;
  const wrap=(fn)=>{ for(const dx of [-W,0,W]){ x.save(); x.translate(dx,0); fn(); x.restore(); } };
  if(kind==='wood'||kind==='concrete'){ const wd=kind==='wood'; x.fillStyle=wd?'#7a5f40':'#8a8e94'; x.fillRect(0,0,W,Hh); const n=wd?16:6;
    for(let i=0;i<n;i++){ const y=Hh*i/n, k=0.9+rs(i*7+1)*0.2; x.fillStyle=wd?'rgba('+Math.round(122*k)+','+Math.round(95*k)+','+Math.round(64*k)+',1)':'rgba('+Math.round(138*k)+','+Math.round(142*k)+','+Math.round(148*k)+',1)'; x.fillRect(0,y,W,Hh/n+1); x.fillStyle='rgba(0,0,0,0.3)'; x.fillRect(0,y,W,Math.max(1,u)); x.fillStyle='rgba(255,255,255,0.1)'; x.fillRect(0,y+Math.max(1,u),W,Math.max(1,u)); }
    for(let i=0;i<60;i++){ x.fillStyle=i%2?'rgba(255,255,255,0.06)':'rgba(0,0,0,0.08)'; const a=rs(i*3+5)*W, b=rs(i*5+9)*Hh; if(wd) x.fillRect(a,b,u*(6+rs(i)*14),Math.max(1,u*0.7)); else { x.beginPath(); x.arc(a,b,u*(1+rs(i)*2.5),0,6.283); x.fill(); } }
    if(!wd) for(let i=0;i<5;i++){ const a=rs(i*11+2)*W; const g=x.createLinearGradient(0,0,0,Hh*0.5); g.addColorStop(0,'rgba(40,44,50,0.25)'); g.addColorStop(1,'rgba(40,44,50,0)'); x.fillStyle=g; wrap(()=>x.fillRect(a,0,u*(2+rs(i)*4),Hh*0.5)); } }   // 雨だれ
  else { const K={ soil:{a:'#a06e42',b:'#58361f',bands:['#8a5a32','#b07e4c','#74492a','#986438'],stone:['#a09a8e','#857f74'],n:hi?22:16},
      rock:{a:'#abada4',b:'#5c5f59',bands:['#9a9c94','#b8bab2','#84867f','#a4a69e'],stone:['#c8cac2','#8c8e87'],n:10,crack:1},
      sand:{a:'#cf9c62',b:'#84583a',bands:['#dcae76','#b98452','#a8744a','#c8925a'],stone:['#b89070','#9a7658'],n:8},
      ice:{a:'#e2f0f8',b:'#7aa2c2',bands:['#f4f9fc','#c4dcec','#a8c8e0','#dcecf6'],stone:['#ffffff','#b8d4e8'],n:8,crack:1},
      basalt:{a:'#544843',b:'#221b19',bands:['#5e524c','#3e3531','#4a3f3a','#322a27'],stone:['#6c5f58','#2c2522'],n:10,crack:1,glow:1} }[kind]||null; const Kd=K;
    const g=x.createLinearGradient(0,0,0,Hh); g.addColorStop(0,Kd.a); g.addColorStop(1,Kd.b); x.fillStyle=g; x.fillRect(0,0,W,Hh);
    for(let i=0;i<9;i++){ const y=Hh*(0.07+i*0.105+rs(i*3+1)*0.04), th=Hh*(0.018+rs(i*5+2)*0.035), kf=1+(i%3), ph=rs(i*7+3)*6.28, amp=Hh*(0.006+rs(i+4)*0.012); x.globalAlpha=0.5; x.fillStyle=Kd.bands[i%Kd.bands.length]; x.beginPath();   // 層(横にくり返す波)
      for(let j=0;j<=16;j++){ const px=W*j/16; x.lineTo(px,y+Math.sin(j/16*6.283*kf+ph)*amp); } for(let j=16;j>=0;j--){ const px=W*j/16; x.lineTo(px,y+th+Math.sin(j/16*6.283*kf+ph+0.8)*amp); } x.closePath(); x.fill(); } x.globalAlpha=1;
    for(let i=0;i<150;i++){ x.fillStyle=i%2?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.1)'; x.beginPath(); x.arc(rs(i*3+11)*W,rs(i*5+13)*Hh,u*(0.6+rs(i)*1.4),0,6.283); x.fill(); }
    if(Kd.crack) for(let i=0;i<6;i++){ let a=rs(i*13+1)*W, b=Hh*(0.05+rs(i*17+2)*0.7); const pts=[[a,b]]; for(let j=0;j<5;j++){ a+=(rs(i*19+j)-0.5)*u*10; b+=Hh*0.035; pts.push([a,b]); } x.strokeStyle='rgba(0,0,0,0.3)'; x.lineWidth=Math.max(1,u); wrap(()=>{ x.beginPath(); pts.forEach((p,j)=>j?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])); x.stroke(); }); }
    for(let i=0;i<Kd.n;i++){ const a=rs(i*23+5)*W, b=Hh*(0.1+Math.pow(rs(i*29+7),0.7)*0.86), rx=u*(3.5+rs(i*31+9)*6.5), ry=rx*(0.55+rs(i+3)*0.25), rot=(rs(i*37)-0.5)*0.8;   // 埋まった石
      wrap(()=>{ x.fillStyle='rgba(0,0,0,0.3)'; x.beginPath(); x.ellipse(a+u,b+u*1.5,rx,ry,rot,0,6.283); x.fill(); x.fillStyle=Kd.stone[i%2]; x.beginPath(); x.ellipse(a,b,rx,ry,rot,0,6.283); x.fill(); x.fillStyle='rgba(255,255,255,0.22)'; x.beginPath(); x.ellipse(a-rx*0.25,b-ry*0.3,rx*0.5,ry*0.4,rot,0,6.283); x.fill(); }); }
    if(Kd.glow) for(let i=0;i<4;i++){ let a=rs(i*41+1)*W, b=Hh*(0.3+rs(i*43+2)*0.5); const pts=[[a,b]]; for(let j=0;j<4;j++){ a+=(rs(i*47+j)-0.5)*u*14; b+=Hh*0.04; pts.push([a,b]); } wrap(()=>{ x.strokeStyle='rgba(255,110,30,0.85)'; x.lineWidth=Math.max(1.5,u*1.6); x.beginPath(); pts.forEach((p,j)=>j?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])); x.stroke(); x.strokeStyle='rgba(255,220,120,0.8)'; x.lineWidth=Math.max(0.7,u*0.6); x.stroke(); }); }
    const g3=x.createLinearGradient(0,Hh*0.55,0,Hh); g3.addColorStop(0,'rgba(0,0,0,0)'); g3.addColorStop(1,'rgba(0,0,0,0.32)'); x.fillStyle=g3; x.fillRect(0,Hh*0.55,W,Hh*0.45); }
  const g2=x.createLinearGradient(0,0,0,Hh*0.06); g2.addColorStop(0,'rgba(0,0,0,0.42)'); g2.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g2; x.fillRect(0,0,W,Hh*0.06);   // 上の面のすぐ下の影
  for(const sx of [0,W/2,W]){ x.fillStyle='rgba(0,0,0,0.24)'; x.fillRect(sx-u,0,u*2,Hh); x.fillStyle='rgba(255,255,255,0.07)'; x.fillRect(sx+u,0,u,Hh); }   // マスの境の たての割れ目(かたまりが1つずつに見える)
  const t=new THREE.CanvasTexture(cv); t.wrapS=THREE.RepeatWrapping; t.wrapT=THREE.ClampToEdgeWrapping; t.anisotropy=4; return t; }
function buildBlocks(){ const T=IN.state&&IN.state.terrain; if(!T) return; if(!HMAP) buildHeights(); if(!HMAP||!BLK) return; const TG=IN.tileGroup; for(const o of TG.children) o.visible=false;   // battle.js の1枚の盤と下地の箱は出さない
  if(RL()){ RL().build(); return; }
  const theme=IN.boardThemeNow(), hi=QL==='high'&&!IN.IS_MOBILE, cp=hi?96:64, tk=(TIMES[P.time]||TIMES.day).tile||1, E=BLK.E, WC=NC+2*E, WR=NR+2*E, cpo=hi?48:32;
  const cv=document.createElement('canvas'); cv.width=NC*cp; cv.height=NR*cp; { const L=[]; for(let r=0;r<NR;r++) for(let c=0;c<NC;c++) L.push([T[r][c],c*cp,r*cp,r*31+c*7,c]); paintTops(cv,cp,L,theme,true); } const ttex=new THREE.CanvasTexture(cv); ttex.anisotropy=4; const stex=paintSide(sideKind(theme),hi);
  // 盤の外に続く土のかたまりの上の面の絵(マス目の線なし)。外へ行くほど まわりの地面の色(GC)へとける
  let otex=null; BLK.gc=null;
  if(E){ const co=document.createElement('canvas'); co.width=WC*cpo; co.height=WR*cpo; const L=[]; for(let r=-E;r<NR+E;r++) for(let c=-E;c<NC+E;c++){ if(r>=0&&c>=0&&r<NR&&c<NC) continue; L.push([exT(r,c),(c+E)*cpo,(r+E)*cpo,(r+40)*31+(c+40)*7,c+40]); } paintTops(co,cpo,L,theme,false);
    const x=co.getContext('2d'); let pal=null; try{ pal=IN.terrPal(BLK.dom,theme); }catch(e){} x.fillStyle=(pal&&pal[0])||'#7fae5a'; const hex=String(x.fillStyle), cr=parseInt(hex.slice(1,3),16)||0, cg=parseInt(hex.slice(3,5),16)||0, cb=parseInt(hex.slice(5,7),16)||0; BLK.gc=hex;
    const stops=(g)=>{ const a0=0.35/E, a1=(E-0.75)/E; for(let i=0;i<=8;i++){ const k=i/8, s=k*k*(3-2*k); g.addColorStop(a0+(a1-a0)*k,'rgba('+cr+','+cg+','+cb+','+s.toFixed(3)+')'); } g.addColorStop(0,'rgba('+cr+','+cg+','+cb+',0)'); g.addColorStop(1,'rgba('+cr+','+cg+','+cb+',1)'); return g; };
    const x0=E*cpo, x1=(E+NC)*cpo, y0=E*cpo, y1=(E+NR)*cpo, R=E*cpo;
    x.fillStyle=stops(x.createLinearGradient(x0,0,0,0)); x.fillRect(0,y0,x0,y1-y0); x.fillStyle=stops(x.createLinearGradient(x1,0,x1+R,0)); x.fillRect(x1,y0,R,y1-y0);
    x.fillStyle=stops(x.createLinearGradient(0,y0,0,0)); x.fillRect(x0,0,x1-x0,y0); x.fillStyle=stops(x.createLinearGradient(0,y1,0,y1+R)); x.fillRect(x0,y1,x1-x0,R);
    for(const [px,py,rx,ry] of [[x0,y0,0,0],[x1,y0,x1,0],[x0,y1,0,y1],[x1,y1,x1,y1]]){ x.fillStyle=stops(x.createRadialGradient(px,py,0,px,py,R)); x.fillRect(rx,ry,R,R); }
    otex=new THREE.CanvasTexture(co); otex.anisotropy=4; }
  const A={p:[],n:[],u:[],i:[]}, O={p:[],n:[],u:[],i:[]}, S={p:[],n:[],u:[],c:[],i:[]}, Wt={p:[],c:[],i:[]}; const SPAN=2.6;
  for(let r=-E;r<NR+E;r++) for(let c=-E;c<NC+E;c++){ const ins=r>=0&&c>=0&&r<NR&&c<NC, h=exH(r,c), b=BLK.yb, cx=c-(NC-1)/2, cz=r-(NR-1)/2, t=exT(r,c), D=ins?A:O, e=0.6/(ins?cp:cpo);
    const uv=ins?((wx,wz)=>{ A.u.push((c+clamp(wx-(cx-0.5),e,1-e))/NC, 1-(r+clamp(wz-(cz-0.5),e,1-e))/NR); }):((wx,wz)=>{ O.u.push((c+E+clamp(wx-(cx-0.5),e,1-e))/WC, 1-(r+E+clamp(wz-(cz-0.5),e,1-e))/WR); });
    { const k=D.p.length/3; D.p.push(cx-0.5,h,cz-0.5, cx-0.5,h,cz+0.5, cx+0.5,h,cz+0.5, cx+0.5,h,cz-0.5); D.n.push(0,1,0,0,1,0,0,1,0,0,1,0); uv(cx-0.5,cz-0.5); uv(cx-0.5,cz+0.5); uv(cx+0.5,cz+0.5); uv(cx+0.5,cz-0.5); D.i.push(k,k+1,k+2,k,k+2,k+3); }   // 上の面
    for(const [nx,nz] of [[0,1],[1,0],[0,-1],[-1,0]]){ const rr=r+nz, cc=c+nx, has=exIn(rr,cc), tx=nz, tz=-nx; const ax=cx+nx*0.5-tx*0.5, az=cz+nz*0.5-tz*0.5, bx=ax+tx, bz=az+tz, segs=[];
      if(!has){ if(BLK.emb) segs.push([h,b,1]); else if(BLK.gy<h-0.01) segs.push([h,BLK.gy,0]); } else { const nt=exH(rr,cc); if(nt<h-0.01) segs.push([h,Math.max(nt,b),0]); }   // となりより高い分(段の崖)/ 船・堤の盤のふち
      for(const [y1,y0,outer] of segs){ if(y1-y0<0.005) continue; const k=S.p.length/3; S.p.push(ax,y1,az, ax,y0,az, bx,y0,bz, bx,y1,bz); S.n.push(nx,0,nz,nx,0,nz,nx,0,nz,nx,0,nz);
        const ua=((ax*tx+az*tz)+0.5)/2, ub=ua+0.5, v1=1-(h-y1)/SPAN, v0=1-(h-y0)/SPAN; S.u.push(ua,v1,ua,v0,ub,v0,ub,v1); const kb=(outer?1:0.74)*tk; S.c.push(tk,tk,tk,kb,kb,kb,kb,kb,kb,tk,tk,tk); S.i.push(k,k+1,k+2,k,k+2,k+3); }
      if(!P.surf&&!LIQ[t]&&segs.length&&segs[0][0]===h&&h-segs[0][1]>0.12){ const drop=h-segs[0][1], o=0.006;   // 草(上の面の色)のふちが側面へ少したれる
        for(let j=0;j<3;j++){ const s0=j/3, s1=(j+1)/3, d=Math.min(drop*0.5,0.055+RS(r*13+c*7+j*3+nx*5+nz*11)*0.075), k=D.p.length/3; const p0x=ax+tx*s0+nx*o, p0z=az+tz*s0+nz*o, p1x=ax+tx*s1+nx*o, p1z=az+tz*s1+nz*o;
          D.p.push(p0x,h+0.002,p0z, p0x,h-d,p0z, p1x,h-d,p1z, p1x,h+0.002,p1z); D.n.push(nx,0.35,nz,nx,0.35,nz,nx,0.35,nz,nx,0.35,nz); uv(p0x-nx*0.05,p0z-nz*0.05); uv(p0x-nx*0.13,p0z-nz*0.13); uv(p1x-nx*0.13,p1z-nz*0.13); uv(p1x-nx*0.05,p1z-nz*0.05); D.i.push(k,k+1,k+2,k,k+2,k+3); } }
      if(LIQ[t]&&!has&&BLK.emb){ const ly=liqY(t,theme); if(ly>h+0.01){ const k=Wt.p.length/3, o=0.004, col=LIQ_C[t]; Wt.p.push(ax+nx*o,ly,az+nz*o, ax+nx*o,h,az+nz*o, bx+nx*o,h,bz+nz*o, bx+nx*o,ly,bz+nz*o); for(let j=0;j<4;j++) Wt.c.push(col[0]*(j===1||j===2?0.6:1),col[1]*(j===1||j===2?0.6:1),col[2]*(j===1||j===2?0.6:1)); Wt.i.push(k,k+1,k+2,k,k+2,k+3); } } } }   // 盤のふちの水・海・溶岩の切り口(船・堤だけ)
  const mk=(D)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(D.p,3)); if(D.n) g.setAttribute('normal',new THREE.Float32BufferAttribute(D.n,3)); if(D.u) g.setAttribute('uv',new THREE.Float32BufferAttribute(D.u,2)); if(D.c) g.setAttribute('color',new THREE.Float32BufferAttribute(D.c,3)); g.setIndex(D.i); return g; };
  const sh=QL!=='low';
  const mt=new THREE.Mesh(mk(A),new THREE.MeshLambertMaterial({map:ttex})); mt.material.color.setScalar(tk); mt.receiveShadow=true; mt.castShadow=sh; mt.userData.board=true; mt.userData.b3dBlock=1; TG.add(mt);
  if(otex&&O.i.length){ const mo=new THREE.Mesh(mk(O),new THREE.MeshLambertMaterial({map:otex})); mo.material.color.setScalar(tk); mo.receiveShadow=true; mo.castShadow=sh; mo.userData.b3dBlock=4; TG.add(mo); }   // 盤の外に続く地面
  const ms=new THREE.Mesh(mk(S),new THREE.MeshLambertMaterial({map:stex,vertexColors:true})); ms.receiveShadow=true; ms.castShadow=sh; ms.userData.b3dBlock=2; TG.add(ms);
  if(Wt.i.length){ const mw=new THREE.Mesh(mk(Wt),new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0.86,depthWrite:false})); mw.renderOrder=1; mw.userData.b3dBlock=3; TG.add(mw); }
  X.blocks={cells:NR*NC,tops:A.i.length/3,sides:S.i.length/3,outer:O.i.length/3}; }
// 盤の飾り(battle.js の decoGroup)の片づけ: battle.js は盤のまわり3マスぶんの地面にも 木・岩・草・水の面を作る → 盤(9×13)の外の物は出さない。
//   盤の中の 木・岩・柱は このファイルが かたまりの上に置き直す(下の buildOverlay)。残す物=水・海・溶岩の面(盤の中のマスだけ)・草の束(盤の中だけ。船・堤は出さない)・花や火の粉の光・闇の盤のおおいと たいまつ・光源
let TIDY=0;
const tidyM=()=>(BLK&&!BLK.emb)?BLK.E:0;   // 地面の場は 盤の外に続く地面の上の 水の面・草の束・花も残す(盤のふちで切らない)
function tidySprites(){ const dg=IN.decoGroup; if(!dg) return; const mx=NC/2+tidyM(), mz=NR/2+tidyM(); for(const o of dg.children){ if(o.isSprite&&o.visible&&(Math.abs(o.position.x)>mx||Math.abs(o.position.z)>mz)) o.visible=false; } }
function tidyDeco(){ const dg=IN.decoGroup; if(!dg) return; const mx=NC/2+tidyM(), mz=NR/2+tidyM();
  for(const o of dg.children){ if(o.isLight) continue; if(RL()&&(o.userData.liquid||(o.isMesh&&o.geometry&&o.geometry.attributes.aPh)||(o.isSprite&&o.material&&o.material.blending!==THREE.AdditiveBlending))){ o.visible=false; continue; }
    if(o.userData.liquid){ const a=o.geometry.attributes.position, ix=[]; for(let k=0;k<a.count;k+=4){ const cx=(a.getX(k)+a.getX(k+2))/2, cz=(a.getZ(k)+a.getZ(k+2))/2; if(Math.abs(cx)<mx&&Math.abs(cz)<mz) ix.push(k,k+2,k+1,k,k+3,k+2); } o.geometry.setIndex(ix); continue; }
    if(o.isMesh&&o.geometry&&o.geometry.attributes.aPh){ if(P.surf){ o.visible=false; continue; } const a=o.geometry.attributes.position, ix=[]; for(let k=0;k<a.count;k+=4){ const cx=(a.getX(k)+a.getX(k+1))/2, cz=(a.getZ(k)+a.getZ(k+1))/2; if(Math.abs(cx)<mx&&Math.abs(cz)<mz) ix.push(k,k+1,k+2,k,k+2,k+3); } o.geometry.setIndex(ix); continue; }
    if(o.isSprite){ const add=o.material&&o.material.blending===THREE.AdditiveBlending; if((P.surf&&!add)||Math.abs(o.position.x)>mx||Math.abs(o.position.z)>mz) o.visible=false; continue; }
    if(o.isMesh&&o.renderOrder===-5) continue;   // 闇の盤のおおい
    if(o.isMesh&&o.material&&o.material.color){ const hx=o.material.color.getHex(); if(hx===0x4a3220||hx===0x2a2420) continue; }   // たいまつ
    if(o.isPoints) continue;
    o.visible=false; }
  TIDY=6; }
// 2026-12-19 オーナー「バトル中勝手にアップにするのやめて」: 攻撃の時に寄る(shotSide)・進化/融合で まわりこむ(shotOrbit)は やめた。呼ばれても何もしない(口だけ残す)
function shotSide(){} function shotOrbit(){}
// 2026-12-24 オーナー「やっぱまだアップすぎてよくわからん」「もうそのままでいい」: 大技でもカメラは動かさない(いつもの視点のまま)。呼ばれても何もしない(口だけ残す)
function shotBig(){ return 0; }
function barVis(v){ const sp=IN.sprites; for(const u in sp){ const q=sp[u]; if(q.bar) q.bar.visible=v; if(q.ring) q.ring.visible=v; if(q.disc) q.disc.visible=v; if(q.lring){ if(!v){ if(q._lr==null) q._lr=q.lring.visible; q.lring.visible=false; } else if(q._lr!=null){ q.lring.visible=q._lr; q._lr=null; } } if(v&&q._hid){ q._hid=0; q.grp.visible=true; } } }   // アップの間は 体力の棒と足もとの輪を出さない
// 重い端末: 毎秒26コマを下回る状態が続いたら、この勝負の間だけ 自分で軽くする(1=細かさを下げる → 2=「軽い」と同じ)。設定は書きかえない
let AL=0, ALn=0; function softGL(){ if(softGL.v==null){ softGL.v=false; try{ const g=IN.renderer.getContext(), e=g.getExtension('WEBGL_debug_renderer_info'); softGL.v=/Basic Render|SwiftShader|llvmpipe|Software/i.test(String(e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'')); }catch(e){} } return softGL.v; }   // 2026-12-27 オーナー「PCだとすごくおもかった」: 絵の部品(GPU)が働いていないPCでは、始めから「軽い」と同じ・点を荒くする
function autoLight(v){ if(!RL()||document.hidden||v<=0||performance.now()-(X.t0||0)<6000){ ALn=0; return; } ALn=v<26?ALn+1:0; if(ALn<4) return; ALn=0; const R=IN.renderer; if(AL===0){ AL=1; if(R.getPixelRatio()>1){ R.setPixelRatio(1); IN.refit&&IN.refit(); return; } } if(AL===1&&QL!=='low'){ AL=2; QL='low'; LOW=true; X.QL=QL; shotEnd(); setTimeout(()=>{ if(ACTIVE) try{ IN.rebuild(); }catch(e){} },0); } }
function shotEnd(){ if(!CAM.shot&&!CAM.shotOn) return; CAM.shot=null; CAM.shotOn=false; if(OVL) OVL.visible=true; IN.gridGroup.visible=true; if(IN.hlVis) IN.hlVis(true); if(RL()){ RL().setGrid(0.62); RL().dof=0; RL().setCut(null); } }
function shotTick(now){ const s=CAM.shot; if(!s){ if(CAM.shotOn) shotEnd(); return; } CAM.shotOn=true; const t=now-s.t0; if(t>s.end){ shotEnd(); return; } const mix=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k], ez=(k)=>{ k=clamp(k,0,1); return k*k*(3-2*k); };
  const k=Math.min(ez(t/420),ez((s.end-t)/340)), p=mix(s.p0,s.p1,k), q=mix(s.q0,s.q1,k); const gy=RL().surf(p[0],p[2])+0.4; if(p[1]<gy) p[1]=gy; cam._pf=null; cam.position.set(p[0],p[1],p[2]); cam.fov=s.f0+(s.f1-s.f0)*k; cam.updateProjectionMatrix(); cam.lookAt(q[0],q[1],q[2]); cam.updateMatrixWorld(); RL().dof=0; RL().setCut(p,q,0.6); }
// ------------------------------------------------------------ 差しこみの小窓(2026-12-25 オーナー「融合時と合体攻撃の必殺技の時だけ」「正面のカット」「マップは縮小せず、空いた所と自陣にちょっと被さるくらいの所にインサートで」)
//   盤の大きさもカメラも変えない。下の欄の上に重ね、盤の手前(自陣)に少しかぶせる。2台目のカメラで 出す子の正面 → 当たる相手の正面 と切りかえる。押すと閉じる。
const SUB={ el:null, cv:null, cx:null, cam:null, sc:null, until:0, t0:0, n:0, on:false }; X.SUB=SUB;
const unitAtC=(r,c)=>{ for(const k in IN.state.units){ const q=IN.state.units[k]; if(q.r===r&&q.c===c) return q.uid; } return null; };
function subSub(uid,r,c){ const sp=uid!=null?IN.sprites[uid]:null, p=sp?sp.grp.position:cw(r,c), k=sp&&sp.m3d; return {uid, x:p.x,y:p.y,z:p.z, h:clamp((k&&k.h)||(sp&&sp.sc)||1.5,0.9,4), yaw:sp&&sp.m3dYaw!=null?sp.m3dYaw:((uid!=null&&IN.state.units[uid]&&IN.state.units[uid].owner===1)?0:Math.PI)}; }
function subYaw(L){ let a=0,b=0; for(const q of L){ a+=Math.sin(q.yaw); b+=Math.cos(q.yaw); } return Math.abs(a)+Math.abs(b)<0.2?L[0].yaw:Math.atan2(a,b); }
function subShow(cuts,ms){ if(!cuts.length) return; SUB.sc={cuts}; SUB.t0=performance.now(); SUB.until=SUB.t0+ms; }
const subRate=()=>(window.MonBattleFX&&MonBattleFX.rate)||1;
function subCombo(q,T){ const rt=subRate(), A=subSub(unitAtC(q.a.r,q.a.c),q.a.r,q.a.c), B=subSub(unitAtC(q.b.r,q.b.c),q.b.r,q.b.c); const hit=((q.hitAt>0?q.hitAt:T*0.6)||1200)/rt, end=Math.max(hit+700/rt,(T||1800)/rt), c1=hit*0.72, C=[]; const near=Math.hypot(A.x-B.x,A.z-B.z)<3.3;
  if(near) C.push({t:0,L:[A,B],yaw:subYaw([A,B])+0.12,pitch:0.2,solo:1}); else { C.push({t:0,L:[A],yaw:A.yaw+0.22,pitch:0.2,solo:1}); C.push({t:c1/2,L:[B],yaw:B.yaw-0.22,pitch:0.2,solo:1}); }
  const H1=(q.hits||[]).slice().sort((a,b)=>Math.hypot(a.r-(q.t?q.t.r:a.r),a.c-(q.t?q.t.c:a.c))-Math.hypot(b.r-(q.t?q.t.r:b.r),b.c-(q.t?q.t.c:b.c))).slice(0,2).map(h=>subSub(unitAtC(h.r,h.c),h.r,h.c)); if(H1.length) C.length=0; if(H1.length) C.push({t:0,L:H1.length>1&&Math.hypot(H1[0].x-H1[1].x,H1[0].z-H1[1].z)<3?H1:[H1[0]],yaw:H1[0].yaw-0.18,pitch:0.26,wide:1.25}); subShow(C,end); }
function subFuse(r,c){ const N=subSub(unitAtC(r,c),r,c), M=[]; for(const u in IN.sprites) if(!IN.state.units[u]){ const sp=IN.sprites[u]; if(sp.grp&&sp.grp.visible){ const q=subSub(+u,r,c); if(Math.hypot(q.x-N.x,q.z-N.z)<4) M.push(q); } } const rt=subRate(); subShow([{t:0,L:M.concat(N),yaw:N.yaw+0.15,pitch:0.22,to:[N],fu:[r,c,N.uid],mv:[700/rt,700/rt]}],2700/rt); }   // 融合: 素材の2体が集まる所から、できた子の正面へ寄る
function subEl(){ if(SUB.el&&SUB.el.isConnected) return SUB.el; const w=document.getElementById('mb-wrap'); if(!w) return null; const d=document.createElement('div'); d.id='mb-sub'; d.style.cssText='position:absolute;display:none;z-index:19;background:#0a0d18;overflow:hidden;border:2px solid #ffd86b;border-radius:12px;box-shadow:0 6px 22px rgba(0,0,0,.6);box-sizing:border-box;touch-action:manipulation'; const c=document.createElement('canvas'); c.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block'; d.appendChild(c); w.parentNode.insertBefore(d,w.nextSibling); d.addEventListener('click',()=>{ SUB.until=0; }); SUB.el=d; SUB.cv=c; SUB.cx=c.getContext('2d',{alpha:false}); return d; }
function subHide(){ if(SUB.on){ SUB.on=false; if(SUB.el) SUB.el.style.display='none'; } }
function subPlace(c,g){ const h=Math.cos(g.pitch)*g.dist; c.position.set(g.t.x+Math.sin(g.yaw)*h,g.t.y+Math.sin(g.pitch)*g.dist,g.t.z+Math.cos(g.yaw)*h); c.lookAt(g.t.x,g.t.y,g.t.z); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert(); }
function subFit(c,L,yaw,pitch,wide){ let a=1e9,b=-1e9,d=1e9,e=-1e9,y0=1e9,y1=-1e9; const P=[]; for(const q of L){ const w=q.h*0.5; a=Math.min(a,q.x); b=Math.max(b,q.x); d=Math.min(d,q.z); e=Math.max(e,q.z); y0=Math.min(y0,q.y); y1=Math.max(y1,q.y+q.h); for(const m of [[-w,0],[w,0],[0,-w],[0,w]]) P.push(new THREE.Vector3(q.x+m[0],q.y-0.05,q.z+m[1]),new THREE.Vector3(q.x+m[0],q.y+q.h*1.08,q.z+m[1])); }
  const t={x:(a+b)/2,y:(y0+y1)/2,z:(d+e)/2}; let lo=2.2,hi=40; for(let i=0;i<14;i++){ const m=(lo+hi)/2; subPlace(c,{t,dist:m,yaw,pitch}); let ok=true; for(const p of P){ _v.copy(p).project(c); if(_v.z>1||Math.abs(_v.x)>0.9||Math.abs(_v.y)>0.88){ ok=false; break; } } if(ok) hi=m; else lo=m; } return {t,dist:hi*(wide||1),yaw,pitch}; }
function subTick(sc){ const st=IN.state, BT=IN.BT, hud=document.getElementById('mb-hud'), now=performance.now(); if(!hud||!st||!BT||BT.headless||!SUB.sc||now>=SUB.until) return subHide(); if(document.getElementById('formFx')){ const d=now-(SUB.pt||now); SUB.t0+=d; SUB.until+=d; SUB.pt=now; return subHide(); } SUB.pt=now;   // 初めての姿の全画面の場面の間は 待って、閉じてから出す
  const el=subEl(); if(!el) return; const h=hud.getBoundingClientRect(), rt=el.parentNode.getBoundingClientRect(), flt=!!X.pad&&(X.pad.b||X.pad.r), land=flt?(X.pad.r>0):h.height>rt.height*0.8; let x,y,w,q;
  if(flt&&!land){ q=clamp(rt.height*0.23,120,260); w=Math.min(rt.width-12,q*2.2); x=(rt.width-w)/2; y=rt.height-q-6; } else if(land){ w=Math.min(rt.width*0.44,Math.max(h.width+rt.width*0.1,300)); q=Math.min(rt.height*0.56,w*0.7); x=rt.right-rt.left-w-6; y=rt.height-q-6; } else { const ov=innerHeight*0.07; q=clamp(h.height+ov-6,innerHeight*0.25,innerHeight*0.36); w=h.width-12; x=h.left-rt.left+6; y=Math.min(h.top-rt.top-ov,h.bottom-rt.top-q-6); }
  const k=[x,y,w,q].map(Math.round).join(); if(SUB.k!==k){ SUB.k=k; const z=k.split(','); el.style.left=z[0]+'px'; el.style.top=z[1]+'px'; el.style.width=z[2]+'px'; el.style.height=z[3]+'px'; for(const u of SUB.sc.cuts) u.g=null; }
  const R=IN.renderer, cv=R.domElement, pr=R.getPixelRatio(); let W=w*pr, HH=q*pr; const f=Math.min(1,cv.width/W,cv.height/HH); W=Math.floor(W*f); HH=Math.floor(HH*f); if(W<8||HH<8) return subHide();
  if(SUB.on&&(SUB.n++&1)&&(QL==='low'||(X.fps&&X.fps.v>0&&X.fps.v<40))) return;   // 重い時は 1コマおき
  if(SUB.cv.width!==W||SUB.cv.height!==HH){ SUB.cv.width=W; SUB.cv.height=HH; }
  const c=SUB.cam||(SUB.cam=new THREE.PerspectiveCamera()); c.fov=30; c.aspect=W/HH; c.near=0.2; c.far=IN.camera.far; c.updateProjectionMatrix();
  const t=now-SUB.t0; let u=SUB.sc.cuts[0]; for(const z of SUB.sc.cuts) if(t>=z.t) u=z; if(!u.g){ if(u.fu){ const q=subSub(u.fu[2],u.fu[0],u.fu[1]); if(IN.sprites[u.fu[2]]&&IN.sprites[u.fu[2]].m3dYaw!=null){ u.yaw=q.yaw+0.15; u.to=[q]; } else u.wait=1; } u.g=subFit(c,u.L,u.yaw,u.pitch,u.wide); u.g2=u.to?subFit(c,u.to,u.yaw,u.pitch*0.8,1):null; }
  if(u.wait&&IN.sprites[u.fu[2]]&&IN.sprites[u.fu[2]].m3dYaw!=null){ u.wait=0; u.g=null; return; } let g=u.g; if(u.g2){ let m=clamp((t-u.mv[0])/u.mv[1],0,1); m=m*m*(3-2*m); g={t:{},yaw:u.yaw,pitch:u.g.pitch+(u.g2.pitch-u.g.pitch)*m,dist:u.g.dist+(u.g2.dist-u.g.dist)*m}; for(const n of ['x','y','z']) g.t[n]=u.g.t[n]+(u.g2.t[n]-u.g.t[n])*m; } else g=Object.assign({},g,{dist:g.dist*(1-0.1*clamp((t-u.t)/1200,0,1))});   // じわっと寄る
  subPlace(c,g); const gy=H(c.position.x,c.position.z)+0.35; if(c.position.y<gy){ c.position.y=gy; c.lookAt(g.t.x,g.t.y,g.t.z); c.updateMatrixWorld(); }
  const keep=new Set(u.L.concat(u.to||[]).map(z=>String(z.uid))), au=R.shadowMap.autoUpdate, gv=IN.gridGroup.visible, ov=OVL?OVL.visible:false; R.shadowMap.autoUpdate=false; IN.gridGroup.visible=false; if(OVL) OVL.visible=false; const bs=[]; const off=b=>{ if(b&&b.visible){ b.visible=false; bs.push(b); } };
  const lh=LV.hid; if(lh) lh.visible=true;
  for(const id in IN.sprites){ const z=IN.sprites[id]; off(z.bar); off(z.lsp); off(z.ring); off(z.disc); off(z.lring); if(u.solo&&!keep.has(id)) off(z.grp); }   // 名札・体力の棒・足もとの輪は 盤だけに。出す子の正面のカットでは 手前に立つほかの子を写さない
  try{ if(RL()) RL().setCut([c.position.x,c.position.y,c.position.z],[g.t.x,g.t.y,g.t.z],1.1); R.setViewport(0,0,W/pr,HH/pr); if(!(RL()&&RL().renderSub&&RL().renderSub(sc,c,W,HH))) R.render(sc,c); SUB.cx.drawImage(cv,0,cv.height-HH,W,HH,0,0,W,HH); SUB.drawn=(SUB.drawn||0)+1; if(!SUB.on){ SUB.on=true; el.style.display='block'; } }
  finally{ for(const b of bs) b.visible=true; if(lh&&LV.hid===lh) lh.visible=false; R.shadowMap.autoUpdate=au; IN.gridGroup.visible=gv; if(OVL) OVL.visible=ov; if(RL()) RL().setCut(null); R.setRenderTarget(null); R.setViewport(0,0,cv.width/pr,cv.height/pr); } }
function subEnd(){ subHide(); SUB.sc=null; SUB.until=0; SUB.pt=0; SUB.k=''; if(SUB.el){ SUB.el.remove(); SUB.el=null; } }
X.CAM=CAM; X.camMode=camMode; X.shotSide=shotSide; X.shotOrbit=shotOrbit;

function wireTouch(cv){ if(WIRED===cv) return; WIRED=cv; const pt=new Map(); let drag=null, pinch=null; const CV=()=>IN.CAMV;
  cv.addEventListener('pointerdown',e=>{ if(!ACTIVE) return; if(CAM.shot) shotEnd(); if(e.isPrimary){ pt.clear(); pinch=null; } pt.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pt.size===1){ drag={x:e.clientX,y:e.clientY,on:false}; CV().dragged=false; } else if(pt.size===2){ const [p,k]=[...pt.values()]; pinch={d:Math.hypot(p.x-k.x,p.y-k.y)||1,z:CAM.zoom,cx:(p.x+k.x)/2,cy:(p.y+k.y)/2}; drag=null; CV().dragged=true; IN.noLongPress(); } },true);
  cv.addEventListener('pointermove',e=>{ if(!ACTIVE||!pt.has(e.pointerId)) return; pt.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinch&&pt.size>=2){ const [p,k0]=[...pt.values()]; const dd=Math.hypot(p.x-k0.x,p.y-k0.y)||1; if(LV.on){ LV.fov=clamp((pinch.f||(pinch.f=LV.fov))*pinch.d/dd,0.55,1.35); return; } CAM.zoom=clamp(pinch.z*pinch.d/dd,0.4,1.7); const cx=(p.x+k0.x)/2, cy=(p.y+k0.y)/2, mx=cx-pinch.cx, my=cy-pinch.cy; pinch.cx=cx; pinch.cy=cy;
      const k=(CAM.cur?CAM.cur.dist:12)/Math.max(300,VH)*0.9, yw=CAM.cur?CAM.cur.yaw:0; CAM.panx=clamp(CAM.panx-(Math.cos(yw)*mx+Math.sin(yw)*my)*k,-6,6); CAM.panz=clamp(CAM.panz-(-Math.sin(yw)*mx+Math.cos(yw)*my)*k,-8,8); CAM.shot=null; return; }
    if(!drag) return; if(!IN.state||IN.state.phase==='place') return;   // 並べる間は 1本指で回さない
    const mx=e.clientX-drag.x, my=e.clientY-drag.y; if(!drag.on){ if(Math.hypot(mx,my)<14) return; drag.on=true; CV().dragged=true; IN.noLongPress(); CAM.shot=null; }
    if(LV.on){ LV.yaw+=mx*0.0055; LV.pitch=clamp(LV.pitch+my*0.004,-1.1,0.6); drag.x=e.clientX; drag.y=e.clientY; return; } CAM.yaw-=mx*0.0075; CAM.pitch=clamp(CAM.pitch+my*0.005,0.18,1.35); drag.x=e.clientX; drag.y=e.clientY; },true);
  const up=e=>{ pt.delete(e.pointerId); if(pt.size<2) pinch=null; if(pt.size===0) drag=null; }; cv.addEventListener('pointerup',up,true); cv.addEventListener('pointercancel',up,true);
  cv.addEventListener('wheel',e=>{ if(!ACTIVE) return; e.preventDefault(); CAM.zoom=clamp(CAM.zoom*Math.exp(e.deltaY*0.0012),0.4,1.7); },{passive:false}); }

// ------------------------------------------------------------ 触った所のマス・子(光線を地面までたどる)
function pickAt(px,py){ cam=IN.camera; const rc=IN.renderer.domElement.getBoundingClientRect(); const nx=((px-rc.left)/rc.width)*2-1, ny=-((py-rc.top)/rc.height)*2+1; const o=cam.position, d=new THREE.Vector3(nx,ny,0.5).unproject(cam).sub(o).normalize();
  const sp=IN.sprites, st=IN.state, us=[], seen={}, cyl=[]; let cell=null;
  for(const uid in sp){ const s=sp[uid]; if(!st.units[uid]||(LV.on&&+uid===LV.uid)) continue; const h=(s.m3d&&s.m3d.h)||s.sc||1; cyl.push({uid:+uid,x:s.grp.position.x,y:s.grp.position.y,z:s.grp.position.z,h:h*1.02,r:clamp(h*0.36,0.3,0.62)}); }
  const p=new THREE.Vector3(); for(let t=0.5;t<160;t+=0.06){ p.copy(o).addScaledVector(d,t);
    for(const k of cyl){ if(!seen[k.uid]&&p.y>=k.y&&p.y<=k.y+k.h&&Math.hypot(p.x-k.x,p.z-k.z)<k.r){ seen[k.uid]=1; us.push(k.uid); } }
    if(p.y<=H(p.x,p.z)){ const c=Math.round(p.x+(NC-1)/2), r=Math.round(p.z+(NR-1)/2); if(r>=0&&c>=0&&r<NR&&c<NC) cell=[r,c]; break; } }
  return {us,cell}; }
X.pickAt=pickAt;

// ------------------------------------------------------------ 移動: 道をたどって、段や坂を歩いてのぼる
function findPath(r0,c0,r1,c1,owner){ const st=IN.state, key=(r,c)=>r*NC+c, prev=new Map([[key(r0,c0),-1]]), qu=[[r0,c0]], D8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  while(qu.length){ const [r,c]=qu.shift(); if(r===r1&&c===c1) break; for(const [dr,dc] of D8){ const nr=r+dr, nc=c+dc; if(nr<0||nc<0||nr>=NR||nc>=NC||prev.has(key(nr,nc))) continue; const uid=st.board[nr][nc], u=uid!=null?st.units[uid]:null; if(u&&u.owner!==owner&&!(nr===r1&&nc===c1)) continue; prev.set(key(nr,nc),key(r,c)); qu.push([nr,nc]); } }
  if(!prev.has(key(r1,c1))) return [[r0,c0],[r1,c1]]; const out=[]; let k=key(r1,c1); while(k!==-1){ out.push([Math.floor(k/NC),k%NC]); k=prev.get(k); } return out.reverse(); }
function walkPre(){ try{ walkPre0(); }catch(e){ console.warn('b3d walk',e&&e.message); for(const u in IN.sprites){ const s=IN.sprites[u]; if(s.move){ s.move=null; s._lab=null; const q=IN.state&&IN.state.units[u]; if(q){ const x=q.c-(NC-1)/2, z=q.r-(NR-1)/2; s.grp.position.set(x,cellHV(q.r,q.c),z); } } } } }   // 1つの子の動きの失敗で 画面ごと止めない
function walkPre0(){ const sp=IN.sprites, st=IN.state, now=performance.now();
  for(const uid in sp){ const s=sp[uid], m=s.move; if(!m) continue; const u=st.units[uid];
    if(m.lab&&m.lab.fn){ const Lb=m.lab, k=clamp((now-m.t0)/m.dur,0,1), q=Lb.fn(k)||[Lb.fin[0],Lb.fin[2],0,0]; if(k>=1){ m.tx=Lb.fin[0]; m.ty=Lb.fin[1]; m.tz=Lb.fin[2]; Lb.x=m.tx; Lb.y=m.ty; Lb.z=m.tz; } else { Lb.x=q[0]; Lb.z=q[1]; Lb.y=hAt(q[0],q[1])+(q[4]||0); m.fx=q[0]-(q[2]||0); m.fz=q[1]-(q[3]||0); m.tx=q[0]+(q[2]||0); m.tz=q[1]+(q[3]||0); } s._lab=Lb; continue; }   /* 2026-12-26 技の演出が 体を走らせる(ウマの飛車・突撃: moves_sig.js umaRun)。fn(k)=[x,z,向きx,向きz,高さの足し]。終わりは fin(元のマス)へ戻る */
    if(!m.lab){ const fr=clamp(Math.round(m.fz+(NR-1)/2),0,NR-1), fc=clamp(Math.round(m.fx+(NC-1)/2),0,NC-1), tr=Math.round(m.tz+(NR-1)/2), tc=Math.round(m.tx+(NC-1)/2);
      const pts=findPath(fr,fc,tr,tc,u?u.owner:0).map(([r,c])=>[c-(NC-1)/2,r-(NR-1)/2]); if(pts.length<2) pts.push([m.tx,m.tz]);   /* 2026-12-23 同じマスの中でもう一度動く時、道が1点だけになり 下の b が無くて 毎コマ止まっていた(勝負中に操作できなくなる) */ pts[0]=[m.fx,m.fz]; pts[pts.length-1]=[m.tx,m.tz];
      const len=[0]; for(let i=1;i<pts.length;i++) len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])); const L=len[len.length-1]||1, run=L>2.6; m.lab={pts,len,L,run,fin:[m.tx,m.ty,m.tz]}; m.dur=Math.max(150,L*(run?125:200));   /* 2026-12-21 オーナー「バトル中の移動が遅い」: 1マスあたりの時間を半分に(前 歩き400・走り250・下限260) */ }
    const Lb=m.lab, k=clamp((now-m.t0)/m.dur,0,1), d=(k*k*(3-2*k)*0.35+k*0.65)*Lb.L; let i=1; while(i<Lb.len.length-1&&Lb.len[i]<d) i++;
    const a=Lb.pts[i-1], b=Lb.pts[i], f=clamp((d-Lb.len[i-1])/Math.max(1e-4,Lb.len[i]-Lb.len[i-1]),0,1); Lb.x=a[0]+(b[0]-a[0])*f; Lb.z=a[1]+(b[1]-a[1])*f; { const ya=hAt(a[0],a[1]), yb=hAt(b[0],b[1]), dh=Math.abs(yb-ya); Lb.y=ya+(yb-ya)*f*f*(3-2*f)+(dh>0.12?Math.sin(f*Math.PI)*(0.1+dh*0.3):0); }   /* 段は ぴょんと とびこえる(かたまりの崖にめりこまない) */
    m.fx=a[0]; m.fz=a[1]; if(k>=1){ m.tx=Lb.fin[0]; m.ty=Lb.fin[1]; m.tz=Lb.fin[2]; Lb.x=m.tx; Lb.y=m.ty; Lb.z=m.tz; } else { m.tx=b[0]; m.tz=b[1]; } s._lab=Lb; } }
function walkPost(){ const sp=IN.sprites; for(const uid in sp){ const s=sp[uid], Lb=s._lab; if(Lb){ s.grp.position.set(Lb.x,Lb.y,Lb.z); if(s.m3d&&s.move&&!Lb.run&&s.m3d.cur==='Run'&&s.m3d.act&&s.m3d.act.Walk){ try{ IN.m3dPlay(s.m3d,'Walk',0.1); }catch(e){} } if(!s.move) s._lab=null; } }
  // 暗い場では、子だけ自分の色で少し光らせる(色が分かるように)
  if(X.unitGlow>0.01) for(const uid in sp){ const I=sp[uid].m3d; if(!I) continue; for(const m of I.mats){ if(!m.emissive) continue; if(m.map&&m.emissiveMap!==m.map){ m.emissiveMap=m.map; m.needsUpdate=true; } const g=X.unitGlow; if(m.emissive.r<g) m.emissive.r=g; if(m.emissive.g<g) m.emissive.g=g; if(m.emissive.b<g) m.emissive.b=g; } }
  if(CAM.shot) for(const uid in sp){ const s=sp[uid]; if(s.lsp) s.lsp.visible=false; }
  if(FX&&FX.tick) FX.tick(); }

// ------------------------------------------------------------ まわりの飾り(場ごと)。背の高い物は tall() で向きごとの入れ物へ(カメラの手前に来たら出さない)
let MAT={};
const lam=(c)=>MAT[c]||(MAT[c]=new THREE.MeshLambertMaterial({color:c}));
function decoKit(){ const BY=(BLK&&!BLK.emb)?BLK.gy:IN.baseH-0.34;   /* 地面の場では まわりの地面の高さ */ const rs=(k)=>{ const s=Math.sin(k*127.1+311.7)*43758.5453; return s-Math.floor(s); };
  const low=(m)=>{ PROPS.add(m); return m; }, tall=(m)=>{ const i=clamp(Math.floor((Math.atan2(m.position.x,m.position.z)+Math.PI)/(Math.PI*2)*8),0,7); SECT[i].add(m); return m; };
  const K={ BY, FT, rs, low, tall, WY:liqY('water')-0.015,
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
  marsh(K){ K.low(K.flat('#2f5f5a',K.WY,150));   /* まわりの浅い水: 盤の水の面のすぐ下(陸のマスより低い) */ K.ring(QL==='low'?14:34,7.6,13,(x,z,i)=>{ for(let j=0;j<3;j++) K.low(K.cone(0.07,1.1+K.rs(i+j)*0.9,['#8a9a4a','#7a8a40','#9aa858'][j],x+(K.rs(i*3+j)-0.5)*0.7,K.BY+0.1,z+(K.rs(i*7+j)-0.5)*0.7,4)); },5);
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
function disposeTree(g){ if(!g) return; if(g.parent) g.parent.remove(g); g.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.material&&o.material.dispose){ if(o.material.map&&o.material.map.dispose) o.material.map.dispose(); o.material.dispose(); } }); }
function buildOverlay(){ const sc=IN.scene; disposeTree(OVL); disposeTree(PROPS); MAT={};
  OVL=new THREE.Group(); sc.add(OVL); PROPS=new THREE.Group(); sc.add(PROPS); SECT=[]; for(let i=0;i<8;i++){ const g=new THREE.Group(); SECT.push(g); }
  // 盤のまわりの大地。地面の場: 盤の外に続く土のかたまり(buildBlocks)の外がわに、同じ高さ(BLK.gy)・同じ色(BLK.gc)で広がる(まん中は四角く空ける=水のマスにかぶらない)。遠くは霧で空の色へとける
  const GY=(BLK&&!BLK.emb)?BLK.gy:IN.baseH-0.34;
  try{ if(!RL()&&P.deco!=='ship'&&P.deco!=='marsh'&&P.far!=='off'){ let gd=null;
      if(BLK&&!BLK.emb&&BLK.gc){ const hx=NC/2+BLK.E, hz=NR/2+BLK.E, R=150, sp=new THREE.Shape(); sp.moveTo(-R,-R); sp.lineTo(R,-R); sp.lineTo(R,R); sp.lineTo(-R,R); sp.closePath(); const hl=new THREE.Path(); hl.moveTo(-hx,-hz); hl.lineTo(-hx,hz); hl.lineTo(hx,hz); hl.lineTo(hx,-hz); hl.closePath(); sp.holes.push(hl);
        const cv=document.createElement('canvas'); cv.width=cv.height=4; const x=cv.getContext('2d'); x.fillStyle=BLK.gc; x.fillRect(0,0,4,4); gd=new THREE.Mesh(new THREE.ShapeGeometry(sp),new THREE.MeshLambertMaterial({map:new THREE.CanvasTexture(cv)})); gd.material.color.setScalar((TIMES[P.time]||TIMES.day).tile||1); }   // 盤の上の面と同じ作り(絵＋同じ明るさ)=色がぴったり合う
      else { const L=IN.lookOf(IN.boardThemeNow()); gd=new THREE.Mesh(new THREE.CircleGeometry(150,40),new THREE.MeshLambertMaterial({color:new THREE.Color(L.ground)})); }
      gd.rotation.x=-Math.PI/2; gd.position.y=GY; gd.receiveShadow=true; PROPS.add(gd); } }catch(e){ console.warn('b3d ground',e&&e.message); }
  // 陣地(青・赤)とまん中の3列(金)の色板: 1マス1枚(81回の描画) → 色ごとに1枚にまとめて うすく
  const zone={}; for(const m of IN.gridGroup.children){ if(!m.material||!m.material.color||m.userData.labHide) continue; const k=m.material.color.getHex(); if(k!==0x2f6bd0&&k!==0xd0432f&&k!==0xffd24a) continue; m.userData.labHide=1; m.visible=false; (zone[k]=zone[k]||[]).push(m.geometry); }
  for(const k in zone){ const p=[], idx=[]; for(const g of zone[k]){ const a=g.attributes.position, b=p.length/3; for(let i=0;i<a.count;i++) p.push(a.getX(i),a.getY(i)+0.004,a.getZ(i)); const I=g.index.array; for(let i=0;i<I.length;i++) idx.push(b+I[i]); }
    const g2=new THREE.BufferGeometry(); g2.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g2.setIndex(idx); const m=new THREE.Mesh(g2,new THREE.MeshBasicMaterial({color:+k,transparent:true,opacity:0.13,depthWrite:false,fog:false})); m.renderOrder=1; OVL.add(m); }
  IN.structGroup.traverse(o=>{ if(o.userData.labS) return; if(o.isMesh&&o.geometry&&o.geometry.type==='OctahedronGeometry'){ o.userData.labS=1; o.scale.multiplyScalar(0.6); } else if(o.isSprite&&o.scale.y>2.5){ o.userData.labS=1; o.scale.multiplyScalar(0.5); } });
  if(RL()) return;   // ギリシャの場: 木・石・草・家は real.js が置く
  // マスの上の飾り(かたまりの上に置く): 森=丸い木を2〜3本・荒地=白い岩のかたまり・遺跡=折れた柱・雪=雪のこぶ・氷=氷のかけら・闇=結晶・草地=ところどころ しげみ。子が立つまん中と手前はあける
  const shadow=(g)=>g.traverse(o=>{ if(o.isMesh&&o.material&&o.material.type!=='MeshBasicMaterial'&&!o.material.isShaderMaterial){ o.castShadow=QL!=='low'; o.receiveShadow=true; } });
  try{ const G=new THREE.Group(); const T=IN.state.terrain, theme=IN.boardThemeNow(), kind=sideKind(theme), lowq=QL==='low'; const rnd=(r,c,k)=>{ const s=Math.sin(r*127.1+c*311.7+k*74.7)*43758.5453; return s-Math.floor(s); };
    const gBlob=new THREE.IcosahedronGeometry(1,lowq?0:1), gTrunk=new THREE.CylinderGeometry(0.7,1,1,5), gShard=new THREE.ConeGeometry(1,1,4), gCry=new THREE.OctahedronGeometry(1);
    const put=(geo,col,x,y,z,sx,sy,sz,ry,rz)=>{ const m=new THREE.Mesh(geo,lam(col)); m.position.set(x,y,z); m.scale.set(sx,sy,sz); if(ry) m.rotation.y=ry; if(rz) m.rotation.z=rz; G.add(m); return m; };
    const leaf=/snow/.test(theme)?['#e4f0ea','#8fbc9c','#f6fbf8']:(theme==='desert'?['#7f9c4c','#93ac5c','#6c8a40']:(theme==='gloom'?['#5e3c80','#7250a0','#4a2e66']:(P.time==='night'?['#3f8a4a','#52a05a','#2f7440']:['#3f9a3c','#5cb84e','#2f8236'])));
    const rockC=kind==='sand'?['#f0e6d2','#e0d2b8','#f8f0e0']:(kind==='basalt'?['#6c5f58','#574b45','#7c6e66']:(kind==='ice'?['#eef5fa','#d6e6f2','#ffffff']:['#ebe8df','#d8d4ca','#f4f2ec']));
    const tree=(x,z,y,s,sd)=>{ put(gTrunk,'#6b4a2e',x,y+0.13*s,z,0.045*s,0.26*s,0.045*s); put(gBlob,leaf[sd%3],x,y+0.38*s,z,0.21*s,0.19*s,0.21*s,sd); put(gBlob,leaf[(sd+1)%3],x+((sd%2)?0.1:-0.1)*s,y+0.31*s,z+0.05*s,0.14*s,0.13*s,0.14*s,sd*2); if(QL==='high') put(gBlob,leaf[(sd+2)%3],x+((sd%2)?-0.04:0.04)*s,y+0.52*s,z-0.03*s,0.13*s,0.12*s,0.13*s,sd*3); };
    let nRock=0; for(const row of T) for(const t of row) if(t==='wasteland') nRock++; const manyRock=nRock>NR*NC*0.4;
    const E2=(BLK&&!BLK.emb)?BLK.E:0;   // 盤の外に続く地面にも 木・岩を まばらに続ける(外へ行くほど少なく)
    for(let r=-E2;r<NR+E2;r++) for(let c=-E2;c<NC+E2;c++){ const ins=r>=0&&c>=0&&r<NR&&c<NC; if(!ins){ const dd=Math.hypot(Math.max(0,-r,r-NR+1),Math.max(0,-c,c-NC+1)); if(dd>E2-1.2||rnd(r,c,31)<0.3+(dd-1)/(E2-1)*0.7) continue; }
      const t=ins?T[r][c]:exT(r,c), x=c-(NC-1)/2, z=r-(NR-1)/2, sd=(r+99)*7+(c+99)*13, h=ins?cellHV(r,c):exH(r,c), sg=(sd%2)?1:-1;
      if(P.surf&&(t==='forest'||t==='wasteland')){ const wood=P.surf==='wood', tx=x-sg*0.3, tz=z-0.32, y=h;   // 船・堤: 森=荷の山(たると箱)/ブロック、荒地=なわの束/こわれたかけら(木・岩は出さない)
        if(t==='forest'){ if(wood){ const b=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.13,0.3,8),lam('#8a5f38')); b.position.set(tx,y+0.15,tz); G.add(b); const k=new THREE.Mesh(new THREE.BoxGeometry(0.24,0.2,0.24),lam(['#b8503a','#3a6fa8','#d0a030'][sd%3])); k.position.set(tx+sg*0.26,y+0.1,tz+0.04); k.rotation.y=rnd(r,c,2); G.add(k); }
          else { const b=new THREE.Mesh(new THREE.BoxGeometry(0.42,0.26,0.2),lam('#9a9ea4')); b.position.set(tx,y+0.13,tz); b.rotation.y=(rnd(r,c,2)-0.5)*0.5; G.add(b); const k=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.16,0.2),lam('#7d8188')); k.position.set(tx+sg*0.3,y+0.08,tz+0.06); G.add(k); } }
        else { if(wood){ const b=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.17,0.07,10),lam('#c8b48a')); b.position.set(tx,y+0.035,tz); G.add(b); } else for(let i=0;i<2;i++){ const sz=0.09+rnd(r,c,i)*0.06; const b=new THREE.Mesh(new THREE.BoxGeometry(sz*1.6,sz,sz*1.2),lam(['#7d8188','#6c7078'][i])); b.position.set(tx+(i?0.2:-0.05),y+sz/2,tz+(i?0.1:0)); b.rotation.y=rnd(r,c,i+5)*3; G.add(b); } } }
      else if(t==='forest'){ if(P.deco==='bamboo'){ for(let i=0;i<3;i++){ const bx=x+[-0.32,0.3,0.05][i]+(rnd(r,c,i+7)-0.5)*0.08, bz=z+[-0.3,-0.34,-0.38][i], hh=0.75+rnd(r,c,i)*0.3; put(gTrunk,'#7aa04a',bx,h+hh/2,bz,0.04,hh,0.04); const lf=new THREE.Mesh(new THREE.ConeGeometry(0.19,0.55,5),lam(['#5a9644','#6aa850','#4f8a3a'][i])); lf.position.set(bx,h+hh-0.16,bz); G.add(lf); } }
        else { tree(x-0.31+(rnd(r,c,1)-0.5)*0.06,z-0.32,h,0.78+rnd(r,c,2)*0.2,sd); tree(x+0.31+(rnd(r,c,3)-0.5)*0.06,z-0.34+(rnd(r,c,4)-0.5)*0.05,h,0.72+rnd(r,c,5)*0.22,sd+1); if(!lowq&&rnd(r,c,6)>0.6) tree(x+sg*0.38,z+0.02+(rnd(r,c,8)-0.5)*0.1,h,0.55+rnd(r,c,9)*0.12,sd+2); } }
      else if(t==='wasteland'||t==='mountain'){ if(manyRock&&t==='wasteland'&&rnd(r,c,11)>0.42) continue;   /* 盤のほとんどが荒地の場(鉱山・砂の場)は 岩を置くマスを半分より少なく(岩だらけで子が見えなくならないように) */
        const n=(t==='mountain'?3:1)+((rnd(r,c,6)>0.4)?1:0)+((!lowq&&!manyRock&&rnd(r,c,12)>0.5)?1:0); for(let i=0;i<n;i++){ const sz=(i===0?0.2:0.13)+rnd(r,c,i+3)*0.08, rx=x+[-0.28,0.3,sg*0.38,0][i]+(rnd(r,c,i)-0.5)*0.08, rz=z+[-0.3,-0.33,0.02,-0.4][i]; const m=IN.rockMesh(sz,rockC[(sd+i)%3],sd+i); m.position.set(rx,h+sz*0.28,rz); G.add(m); } }
      else if(t==='ruins'&&!ins){ /* 盤の外に柱は立てない */ }
      else if(t==='ruins'){ const ind=(P.deco==='factory'||!!P.surf), red=P.deco==='capital', cx=x+sg*0.32, cz=z-0.33, hh=0.2+rnd(r,c,5)*0.22;
        if(rnd(r,c,4)>0.3){ const col=new THREE.Mesh(ind?new THREE.BoxGeometry(0.2,hh*1.4,0.2):new THREE.CylinderGeometry(0.085,0.1,hh,8),lam(ind?'#7a7d82':(red?'#a8382c':'#e8e0cc'))); col.position.set(cx,h+hh/2,cz); G.add(col); const bs=new THREE.Mesh(new THREE.BoxGeometry(0.26,0.07,0.26),lam(ind?'#5a5d62':'#d6ccb2')); bs.position.set(cx,h+0.04,cz); G.add(bs); }
        if(rnd(r,c,6)>0.45){ const k=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.1,0.14),lam(ind?'#6a6d72':'#cfc6ae')); k.position.set(x-sg*0.3,h+0.05,z-0.34); k.rotation.y=rnd(r,c,7)*3; G.add(k); } }
      else if(P.surf){ /* 甲板・堤の上: ほかの地形は絵だけ */ }
      else if(t==='snow'){ put(gBlob,'#f6f9fc',x-0.28,h+0.02,z-0.3,0.2,0.1,0.16,sd); if(rnd(r,c,2)>0.4) put(gBlob,'#eaf1f8',x+0.3,h+0.02,z-0.34,0.15,0.08,0.13,sd*2); }
      else if(t==='ice'){ for(let i=0;i<2;i++){ const hh=0.2+rnd(r,c,i)*0.16; put(gShard,i?'#cfeaf8':'#e6f6ff',x+(i?0.3:-0.3),h+hh/2,z-0.32-i*0.03,0.07,hh,0.07,rnd(r,c,i+2)*3,(rnd(r,c,i+4)-0.5)*0.4); } }
      else if(t==='gloom'){ for(let i=0;i<2;i++){ const s=0.07+rnd(r,c,i)*0.04; put(gCry,i?'#9a6ae0':'#b98aff',x+(i?0.31:-0.3),h+s*1.5,z-0.32,s,s*2,s,rnd(r,c,i+2)*3,(rnd(r,c,i+4)-0.5)*0.5); } }
      else if(t==='plain'&&!lowq){ const k=rnd(r,c,7); if(k>0.74){ put(gBlob,leaf[sd%3],x+sg*0.33,h+0.04,z-0.34,0.13,0.09,0.12,sd); put(gBlob,leaf[(sd+1)%3],x+sg*0.2,h+0.03,z-0.38,0.08,0.06,0.08,sd*2); } else if(k>0.62){ const m=IN.rockMesh(0.09,rockC[sd%3],sd); m.position.set(x-sg*0.34,h+0.025,z-0.34); G.add(m); } } }
    shadow(G); try{ IN.mergeStatic(G,false); }catch(e){} for(const g of [gBlob,gTrunk,gShard,gCry]) g.dispose(); PROPS.add(G); }catch(e){ console.warn('b3d props',e&&e.message); }
  // 場のまわりの飾り
  try{ const fn=DECO[P.deco]; if(fn){ const K=decoKit(); const keep=PROPS; const LOWG=new THREE.Group(); PROPS=LOWG; fn(K); PROPS=keep;
      if(BLK&&!BLK.emb){ const up=(m)=>{ const px=m.position.x, pz=m.position.z; if(Math.abs(px)<=NC/2&&Math.abs(pz)<=NR/2) return; let y=hAt(px,pz); if(P.deco==='marsh') y=Math.max(y,K.WY); if(y-BLK.gy>0.01) m.position.y+=y-BLK.gy; }; for(const m of LOWG.children) up(m); for(const g of SECT) for(const m of g.children) up(m); }   /* 盤の外に続く地面が高い所(山の段)では 飾りも その高さに乗せる */
      LOWG.traverse(o=>{ if(o.isMesh&&o.material&&o.material.isMeshLambertMaterial&&!o.userData.noSh) o.receiveShadow=true; }); try{ IN.mergeStatic(LOWG,false); }catch(e){} PROPS.add(LOWG);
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
function timeGrade(){ if(RL()){ try{ X.unitGlow=RL().grade(); }catch(e){ console.warn('b3d real grade',e&&e.message); } return; } const T=TIMES[P.time]||TIMES.day; try{ const L=IN.lights, sky=IN.skyDome, cl=IN.cloudLayer, sc=IN.scene;
    if(T.hemi!=null) L.hemi.color.set(T.hemi); if(T.hemiG!=null) L.hemi.groundColor.set(T.hemiG); if(T.hemiK) L.hemi.intensity*=T.hemiK; if(T.ambK) L.amb.intensity*=T.ambK; if(T.sun!=null) L.sun.color.set(T.sun); if(T.sunK) L.sun.intensity*=T.sunK; if(T.fillK) L.fill.intensity*=T.fillK;
    if(sky) sky.material.color.set(T.sky); if(cl&&T.cloud){ if(T.cloud[0]!=null) cl.material.opacity=T.cloud[0]; cl.material.color.set(T.cloud[1]); } else if(cl) cl.material.color.set(0xffffff);
    sc.background.set(T.bg); if(sc.fog) sc.fog.color.set(T.bg); X.unitGlow=T.glow||0; if(T.sunPos) L.sun.position.set(T.sunPos[0],T.sunPos[1],T.sunPos[2]);
    L.sun.castShadow=QL!=='low';
    try{ IN.tileGroup.traverse(o=>{ if(o.userData&&o.userData.board&&o.material&&o.material.color) o.material.color.setScalar(T.tile||1); }); }catch(e){} }catch(e){ console.warn('b3d time',e&&e.message); } }

// ------------------------------------------------------------ 勝負の始めと終わり(battle.js の viewSet / viewEnd から)
const MV=window.MonBattleView={ X,
  begin(cfg, IN_){ if(!window.THREE||!B3D) return null; IN=IN_; cfg=cfg||{}; const key=B3D.ARENAS[cfg.arena]?cfg.arena:'karst'; P=Object.assign({key},B3D.ARENAS[key]); if(P.real&&window.B3DReal) P.far=undefined; if(cfg.time) P.time=cfg.time; if(cfg.shape&&SHAPES[cfg.shape]) P.shape=cfg.shape;
    QL=cfg.quality||B3D.quality(); if(IN.renderer&&softGL()) QL='low'; LOW=QL!=='high'; ACTIVE=true; HMAP=null; HKEY=''; BLK=null; X.P=P; X.QL=QL; X.ready=false; AL=0; ALn=0; X.t0=performance.now(); X.fps={n:0,t:0,v:0,hist:[],max:0,worst:[]};
    Object.assign(CAM,{mode:'all', yaw:YAW0, pitch:0.95, zoom:1, panx:0, panz:0, cur:null, focus:null, anchor:null, shot:null, last:0});
    if(FX&&FX.patch) FX.patch(IN,X,{S:1,NR,NC,LOW,P,shotOrbit,shotSide,shotBig,hLocal:(x,z)=>IN.heightAt(x,z)});
    X.pad=null; const V={ get fov(){ return FV(); }, set pad(p){ X.pad=p; }, get pad(){ return X.pad; }, thinHL:!!RL(), hr:cfg.hr!==false, fogK:P.fogK||1, cellH:cellHV, heightAt:hAt, camTick, pickAt, walkPre, walkPost, timeGrade,
      focus(r,c){ const u=IN.unitAt(r,c); CAM.focus=u?{uid:u.uid,r,c}:{r,c}; },
      show(cells,o){ if(o&&o.fx) return; if(cells&&cells[0]){ const k=cells[0]; this.focus(k.r!=null?k.r:k[0],k.c!=null?k.c:k[1]); } },   // 攻撃の時に寄らない(見た所を覚えるだけ。カメラのボタンで寄る時の当てに使う)
      all(){ camMode(CAM.mode==='all'?'follow':'all'); },
      before(){ HKEY=''; HMAP=null; buildHeights(); },
      rebuilt(){ try{ cam=IN.camera; const R=IN.renderer; if(R){ wireTouch(R.domElement); if(!KEEP) KEEP={pr:R.getPixelRatio()}; if(QL==='low'&&R.getPixelRatio()>1) R.setPixelRatio(1); if(softGL()){ R.shadowMap.enabled=false; R.setPixelRatio(0.6); IN.refit&&IN.refit(); } } if(FX&&FX.mount) FX.mount(IN.scene); R.localClippingEnabled=false; buildBlocks(); tidyDeco(); buildOverlay(); camBtn(); X.ready=true; }catch(e){ console.warn('b3d overlay',e&&e.message); } },
      render(sc,cm){ if(!SUB.bad) try{ subTick(sc); }catch(e){ SUB.bad=1; subHide(); console.error('b3d sub',e); } return RL()?RL().render(sc,cm):false; }, cine(){ return null; } /* メニューの「大技のアップ」も出さない */, setCine(v){ B3D.setCine(v); if(!v) shotEnd(); },   // 仕上げの描画・「大技のアップ」
      quality(){ return QL; }, setQuality(v){ QL=B3D.setQuality(v); LOW=QL!=='high'; X.QL=QL; const R=IN.renderer; if(R&&KEEP){ const pr=QL==='low'?Math.min(1,KEEP.pr):KEEP.pr; if(R.getPixelRatio()!==pr) R.setPixelRatio(pr); } if(FX&&FX.patch) FX.patch(IN,X,{S:1,NR,NC,LOW,P,shotOrbit,shotSide,shotBig,hLocal:(x,z)=>IN.heightAt(x,z)}); },   // 勝負のメニューの「画質」
      attack(k){ return (FX&&FX.attack)?FX.attack(k):null; }, combo(q){ const T=(FX&&FX.combo)?FX.combo(q):null; try{ subCombo(q,T); }catch(e){ console.warn('b3d sub',e&&e.message); } return T; },   /* 2026-12-21 合体攻撃(30本)の演出 */ evolve(r,c,o){ if(FX&&FX.evolve) FX.evolve(r,c,o); }, fusion(r,c,a,b,o){ if(!(o&&FX&&FX.fusionEntry&&FX.fusionEntry(o.mid))) try{ subFuse(r,c); }catch(e){ console.warn('b3d sub',e&&e.message); } if(FX&&FX.fusion) FX.fusion(r,c,a,b,o); }, fusionEntry(mid){ return (FX&&FX.fusionEntry)?FX.fusionEntry(mid):0; },   /* 2026-12-21 o={mid,land}: 特別な登場(隕石) */
      // 体の大きさ: 古代・ボスは3Dの場で大きく見せる(四神・テンリュウ)。battle.js の決まった大きさ k に掛ける
      // 体の大きさ: 3Dの場では どの子も大きめに(2026-12-19 見本A=1体が1マスをほぼうめる)。古代・ボスは さらに大きく(四神・テンリュウ)。battle.js の決まった大きさ k に掛ける
      sizeK(u,k){ const b=B3D.BIG[+u.mid]; if(u.anc||u.isBoss) return k*Math.max(B3D.BIG_ANC,b||0)*UNIT_BIG; const m=B3D.bigMids&&B3D.bigMids[+u.mid]; if(m&&u.owner===0) return k*m*UNIT_BIG; return k*(UNIT_K-0.3*clamp((k-1)/0.75,0,1)); }   /* 小さい子ほど大きくする(1段目 0.9→1.35・2段目 1.0→1.5・3段目/融合 1.35→1.84・3体融合 1.75→2.1) */,   /* bigMids=こちらの大きい子(ビャクガ) */
      leadFace, get lead(){ return LV; }, leadKick(k,a){ LV.kick={t0:performance.now(),k,a}; },
      end(){ try{ leadOff(); LV.on=false; subEnd(); SUB.bad=0; shotEnd(); if(RL()) RL().end(); }catch(e){ console.warn('b3d real end',e&&e.message); } ACTIVE=false; try{ { const g=farOf(); if(g){ g.visible=true; g.position.y=0; } FARG=null; } BLK=null; TIDY=0; disposeTree(OVL); disposeTree(PROPS); OVL=PROPS=null; SECT=null; MAT={}; const R=IN.renderer; if(R&&KEEP){ if(R.getPixelRatio()!==KEEP.pr) R.setPixelRatio(KEEP.pr); } KEEP=null; if(IN.lights&&IN.lights.sun) IN.lights.sun.castShadow=true;
          for(const m of IN.gridGroup.children){ if(m.userData&&m.userData.labHide){ m.userData.labHide=0; m.visible=true; } } const b=document.getElementById('mb-camAll'); if(b) b.classList.remove('on'); X.unitGlow=0; }catch(e){} } };
    return V; } };
})();

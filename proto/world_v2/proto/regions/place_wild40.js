// 中国編40話版: 野生の子の置き場所と種類を決めて china40_wild.json に書く(2026-12-20)。 node regions/place_wild40.js
//   オーナー 12/20「野生が全く出ないマップがある。ゴースト系は恐竜ゾーンに出さず、色んな恐竜を野生に出してよ。」
//   前は野生が少なく(広い禁区 192×224m に7体など)、物語で歩く道から遠い所にいて、案内どおり歩くと1体も見ない地図があった。
//   → 物語で歩く道(china40_routes.json = shots/_tool/play.py が通しで歩いた道)のわき 4〜8m に 26m おきに置き、残りは歩ける所へ まんべんなく置く。
//   種類は下の POOL(地図ごと・数字は出やすさ)。禁区(恐竜のいる所)と村はずれは闇タイプ(お化け・フクロウ・コウモリ)を出さず、恐竜の系統(ティラチ・ラプント・ティラノス)と大むかしの子(ワニ・ゾウ・ヤモリ)を中心に。
//   融合の姿(プラテノ・ブラキオ・グリザウルス)は野生に出さない(2026-11-21 の決まり「融合は野生に出さずボスと人の勝負だけ」・融合に子はいない)。3D の体の無い子(アロエン・ギラファノ)も出さない。
//   このあと python regions/make_china40.py が china40_wild.json を読んで地図に書く。置き場所は本体の地面と当たりで確かめてある(歩ける・入口から行ける・静かな所の外・出入り口や人や古代から離す)。
const fs=require('fs'), path=require('path');
const SRC=fs.readFileSync(path.join(__dirname,'check_china40.js'),'utf8'); const HEAD=SRC.slice(0,SRC.indexOf('const T=ctx.__T'));
const mod={exports:{}}; new Function('require','__dirname','module',HEAD)(require,__dirname,mod); const T=mod.exports.__T;
const POOL={
  // ---- 村はずれと禁区(1〜8話・恐竜のいる所): 闇タイプなし
  cn_border:{1068:4,1019:2,1039:1,1017:1,178:2,1033:1,1030:1},                                   // 村はずれ: ティラチ・カマコロ・コクワッコ・アロピコ・クマッパ・カブッコ・ピーグル
  cn_oasis:{1068:3,1069:2,1011:3,1012:1,1017:2,1033:1,1042:1},                                   // 霧の湿地: ティラチ・ラプント・クロッコ・クロベク・アロピコ・カブッコ・パオッコ
  cn_plateau:{1030:3,1031:2,1068:3,1069:2,1042:2,1043:1,1033:1,178:1,1039:1},                    // 空の群れの谷: ピーグル・ディーグル・ティラチ・ラプント・パオッコ・パオドン・カブッコ・クマッパ・コクワッコ
  cn_deepwood:{1068:3,1069:3,1042:2,1019:2,178:2,1033:1,185:1,1017:1},                           // 角の森: ティラチ・ラプント・パオッコ・カマコロ・クマッパ・カブッコ・アロガルド・アロピコ
  cn_thunder:{1022:3,1068:3,1069:2,1036:2,1037:1,1039:1,1030:1,1007:2,1043:1},                   // 雷の岩場: ビリトラ・ティラチ・ラプント・アルマド・アルマガネ・コクワッコ・ピーグル・スミヤモ・パオドン
  cn_volcano:{1007:2,1008:2,1009:3,1004:2,1005:2,1006:3},                                  // ダーインシャン火山(前の名前=黒い火山。2026-12-21 寄り道。ボスのスルヴァは make_china40.py の VBOSS。野生は炎タイプだけ=オーナー12/21): スミヤモ・オキヤモ・マグヤモラ・スコルン・スコルピオ・メテオラ(炎タイプだけ)
  cn_lake:{1068:3,1069:2,1011:3,1012:1,1017:2,1033:1,1042:1,166:1},                              // 研究所の跡: ティラチ・ラプント・クロッコ・クロベク・アロピコ・カブッコ・パオッコ・ニジッコ
  cn_fossil:{1068:5,1069:4,1070:2,1007:2,1008:1,1005:1,1036:1,1043:1,1022:1},                    // グリザウルスの谷: ティラチ・ラプント・ティラノス・スミヤモ・オキヤモ・スコルピオ・アルマド・パオドン・ビリトラ
  cn_front:{1019:2,1020:1,1039:2,1040:1,1036:2,1030:2,1022:2,178:1,1033:1,1068:1},               // 前線の谷: カマコロ・カマケン・コクワッコ・ギラクワ・アルマド・ピーグル・ビリトラ・クマッパ・カブッコ・ティラチ(禁区から出てきた子)
  // ---- ほかの土地
  cn_bamboo:{1019:3,1020:1,1030:2,1039:2,166:2,1022:1,1033:1,178:2,1017:1,1059:1},               // 四川の村(竹林): カマコロ・カマケン・ピーグル・コクワッコ・ニジッコ・ビリトラ・カブッコ・クマッパ・アロピコ・オバケロ
  cn_kunlun:{1045:4,1046:3,1043:2,1044:1,1030:1,178:2,1022:1},                                   // 凍った山道(雪): スノピ・レパルド・パオドン・マンモガイア・ピーグル・クマッパ・ビリトラ
  cn_pillars:{1030:2,1031:2,166:1,1019:1,1039:1,1036:1,1037:1,1065:1,1059:1},                    // 吊り橋と封印の岩: ピーグル・ディーグル・ニジッコ・カマコロ・コクワッコ・アルマド・アルマガネ・コモリン・オバケロ
  cn_pass:{1039:2,1040:2,1036:1,1037:2,1059:1,1065:2,1007:1},                                    // 四川の鉱山: コクワッコ・ギラクワ・アルマド・アルマガネ・オバケロ・コモリン・スミヤモ
  cn_gorges:{1014:2,1015:1,1011:2,1022:2,1039:1,166:2,1037:1,1038:1,178:1,1059:1},               // 四川のダム(水辺): ホエマル・ホエルン・クロッコ・ビリトラ・コクワッコ・ニジッコ・アルマガネ・アルマディオ・クマッパ・オバケロ
  cn_outer:{1037:2,1038:1,1059:1,1060:1,1022:1,166:1,1065:1,1007:1},                             // 海門・壁の外の町: アルマガネ・アルマディオ・オバケロ・ボロウル・ビリトラ・ニジッコ・コモリン・スミヤモ
  cn_bund:{1059:1,166:2,1039:1,1022:1,1033:1,1030:1},                                            // 海門・壁の内の町: オバケロ・ニジッコ・コクワッコ・ビリトラ・カブッコ・ピーグル
  cn_sea:{1014:2,1015:1,1011:1,1030:1,1031:1,166:1},                                             // 海門の港と防波堤(海): ホエマル・ホエルン・クロッコ・ピーグル・ディーグル・ニジッコ
  cn_factory:{1022:2,166:1,1060:1,1037:1,1040:1,1007:1,1020:1,1033:1,178:1},                     // 南嶺・無人の工場の森: ビリトラ・ニジッコ・ボロウル・アルマガネ・ギラクワ・スミヤモ・カマケン・カブッコ・クマッパ
  cn_karst:{1030:2,1031:1,166:2,1014:2,1011:1,1019:1,1020:1,1022:1,1033:1,178:1,185:1,1039:1},   // 南嶺・冷たい水の池: ピーグル・ディーグル・ニジッコ・ホエマル・クロッコ・カマコロ・カマケン・ビリトラ・カブッコ・クマッパ・アロガルド・コクワッコ
  cn_north:{1005:2,1006:1,1004:1,1037:1,1038:1,1022:1,1031:1,1043:1,1007:1,1008:1},              // 北の荒野(砂と岩): スコルピオ・メテオラ・スコルン・アルマガネ・アルマディオ・ビリトラ・ディーグル・パオドン・スミヤモ・オキヤモ
  cn_baiyun:{1005:1,1006:1,1040:1,1037:1,1038:1,1060:1,1059:1,1063:1,1065:1,1007:1},             // 白雲の鉱山: スコルピオ・メテオラ・ギラクワ・アルマガネ・アルマディオ・ボロウル・オバケロ・ヨルフク・コモリン・スミヤモ
  cn_fleet:{1015:2,1014:1,1031:2,166:1,1011:1},                                                  // 広東の港・艦隊の海: ホエルン・ホエマル・ディーグル・ニジッコ・クロッコ
  cn_wall:{1031:2,1030:1,1060:1,166:1} };                                                        // 海門・防潮堤の上: ディーグル・ピーグル・ボロウル・ニジッコ
const NODARK=['cn_border','cn_oasis','cn_plateau','cn_deepwood','cn_thunder','cn_volcano','cn_lake','cn_fossil','cn_front'];   // 闇タイプを出さない地図
const MON={}; for(const m of JSON.parse(fs.readFileSync(path.join(__dirname,'../../battle/data/monsters.json'),'utf8'))) MON[m.id]=m;
const H={base:0.72, mid:0.98, final:1.3}, HX={178:0.78,1033:0.86,1007:0.7};   // 高さ(今までの野生と同じ: 1段目 0.72・2段目 0.98・3段目 1.3)
for(const id in POOL) for(const k in POOL[id]){ const m=MON[k]; if(!m) throw new Error('いない子 '+k); if(!m.model3d) throw new Error('3Dの体が無い '+m.name); if(m.role==='fusion'||(m.fusion_from||[]).length) throw new Error('融合の姿は野生に出さない '+m.name); if(NODARK.includes(id)&&m.type==='闇') throw new Error('禁区に闇タイプ '+id+' '+m.name); }
let ROUTES={}; try{ ROUTES=JSON.parse(fs.readFileSync(path.join(__dirname,'china40_routes.json'),'utf8')); }catch(e){ console.log('china40_routes.json が無い(道のわきに置けない)'); }
const R=id=>JSON.parse(fs.readFileSync(path.join(__dirname,id+'.json'),'utf8'));
function rng(seed){ let s=seed>>>0; return ()=>{ s=(s+0x6D2B79F5)>>>0; let t=s; t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; }; }
const STEP=26, FILL=30;   // 道のわきは26mおき・そのほかは30m以上はなす(本体が 1.5倍に増やすので 置く数は控えめ。2026-11-20 オーナー「野生多すぎ・半分に」)
(async()=>{ const out={}; const only=process.argv.slice(2);
  for(const id of Object.keys(POOL)){ if(only.length&&!only.includes(id)) continue; const D=R(id); await T.load(id); const w=D.walk, nx=Math.floor(w[2]-w[0])+1, nz=Math.floor(w[3]-w[1])+1; const pass=new Uint8Array(nx*nz), seen=new Uint8Array(nx*nz);
    for(let j=0;j<nz;j++) for(let i=0;i<nx;i++){ const x=w[0]+i, z=w[1]+j; if(T.walkOK(x,z)&&T.colFree(x,z,0.5)) pass[j*nx+i]=1; }
    const cell=(x,z)=>{ const i=Math.round(x-w[0]), j=Math.round(z-w[1]); return (i<0||j<0||i>=nx||j>=nz)?-1:j*nx+i; };
    const starts=Object.values(D.arrive).concat([D.spawn]); const q=[];
    for(const s of [D.spawn]){ let c0=cell(s[0],s[1]); for(let r=1;r<5&&(c0<0||!pass[c0]);r++) for(let a=0;a<8;a++){ const cc=cell(s[0]+Math.cos(a*0.785)*r,s[1]+Math.sin(a*0.785)*r); if(cc>=0&&pass[cc]){ c0=cc; break; } } if(c0>=0&&pass[c0]&&!seen[c0]){ seen[c0]=1; q.push(c0); } }
    while(q.length){ const c=q.pop(), i=c%nx, j=(c-i)/nx; for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){ const a=i+di, b=j+dj; if(a<0||b<0||a>=nx||b>=nz) continue; const k=b*nx+a; if(pass[k]&&!seen[k]&&Math.abs(T.G(w[0]+a,w[1]+b)-T.G(w[0]+i,w[1]+j))<=1.5){ seen[k]=1; q.push(k); } } }
    const inRect=(x,z,r)=>x>=r[0]&&x<=r[2]&&z>=r[1]&&z<=r[3]; const anc=D.wild.filter(o=>o.ancient||o.boss||o.fuse);
    const quiet=(x,z)=>(D.quiet||[]).some(r=>inRect(x,z,[r[0]-1.5,r[1]-1.5,r[2]+1.5,r[3]+1.5]));
    const ok=(x,z)=>{ const c=cell(x,z); if(c<0||!seen[c]) return false; if(x<w[0]+3||x>w[2]-3||z<w[1]+3||z>w[3]-3) return false; if(quiet(x,z)) return false; if(starts.some(s=>Math.hypot(x-s[0],z-s[1])<9)) return false;
      if(D.exits.some(e=>inRect(x,z,[e.r[0]-4,e.r[1]-4,e.r[2]+4,e.r[3]+4]))) return false; if(D.npcs.some(n=>Math.hypot(x-n.x,z-n.z)<4)) return false; if(anc.some(m=>Math.hypot(x-m.x,z-m.z)<7)) return false;
      let n=0; for(let a=0;a<12;a++){ const cc=cell(x+Math.cos(a*0.5236)*3,z+Math.sin(a*0.5236)*3); if(cc>=0&&seen[cc]) n++; } return n>=9; };   // まわり3mの12方向のうち9方向は歩ける(歩き回れる・崖のきわや細い橋の上に置かない)
    const cand=[]; for(let j=0;j<nz;j++) for(let i=0;i<nx;i++){ const x=w[0]+i, z=w[1]+j; if(ok(x,z)) cand.push([x,z]); }
    const rnd=rng([...id].reduce((a,c)=>a*31+c.charCodeAt(0),7)); const pts=[]; const far=(x,z,d)=>pts.every(p=>Math.hypot(p[0]-x,p[1]-z)>=d);
    // 1) 物語で歩く道のわき
    // 道 = 物語で歩いた道(china40_routes.json) ＋ 着く場所から それぞれの出口までの いちばん近い道(通りぬける時に歩く所)
    const route=(ROUTES[id]||[]).flat();
    for(const a0 of Object.values(D.arrive)){ let c0=cell(a0[0],a0[1]); if(c0<0||!seen[c0]) continue; const prev=new Int32Array(nx*nz).fill(-1); prev[c0]=c0; const bq=[c0];
      for(let h=0;h<bq.length;h++){ const c=bq[h], i=c%nx, j=(c-i)/nx; for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){ const a=i+di, b=j+dj; if(a<0||b<0||a>=nx||b>=nz) continue; const k=b*nx+a; if(seen[k]&&prev[k]<0&&Math.abs(T.G(w[0]+a,w[1]+b)-T.G(w[0]+i,w[1]+j))<=1.5){ prev[k]=c; bq.push(k); } } }
      for(const e of D.exits){ const ex=(e.r[0]+e.r[2])/2, ez=(e.r[1]+e.r[3])/2; if(Math.hypot(ex-a0[0],ez-a0[1])<15) continue; let g=-1, gd=1e9; for(const c of bq){ const x=w[0]+c%nx, z=w[1]+((c-c%nx)/nx), d=Math.hypot(x-ex,z-ez); if(d<gd){ gd=d; g=c; } } if(g<0||gd>6) continue;
        const pth=[]; for(let c=g;c!==c0;c=prev[c]) pth.push([w[0]+c%nx,w[1]+((c-c%nx)/nx)]); pth.reverse(); for(let i=0;i<pth.length;i+=2) route.push(pth[i]); } }
    let nRoute=0;
    for(const [rx,rz] of route){ if(quiet(rx,rz)||starts.some(s=>Math.hypot(rx-s[0],rz-s[1])<12)) continue; if(!far(rx,rz,STEP)) continue;
      let best=null, bs=-1; for(const gap of [3.5,1.8]){ if(best) break; for(const [x,z] of cand){ const d=Math.hypot(x-rx,z-rz); if(d<(gap<3?2.5:4)||d>8) continue; let dr=1e9; for(const [ax,az] of route){ const dd=Math.hypot(ax-x,az-z); if(dd<dr) dr=dd; } if(gap>3&&dr<gap) continue;   // 道の真上には置かない(せまい峠や橋のたもとで わきに置く所が無い時だけ、道の上でもよい)
        let dp=1e9; for(const p of pts){ const dd=Math.hypot(p[0]-x,p[1]-z); if(dd<dp) dp=dd; } if(dp<14) continue; const s=Math.min(dp,60)+rnd()*6; if(s>bs){ bs=s; best=[x,z]; } } }
      if(best){ pts.push(best); nRoute++; } else if(process.env.DBG) console.log("  道のわきに置けない",rx,rz,cand.filter(([x,z])=>{ const d=Math.hypot(x-rx,z-rz); return d>=4&&d<=8; }).length); }
    // 2) そのほかの歩ける所へ まんべんなく(いちばん空いている所から)
    const area=seen.reduce((a,b)=>a+b,0), old=D.wild.filter(o=>!(o.ancient||o.boss||o.fuse)).length, want=Math.max(old, Math.min(18, Math.round(area/1500)), nRoute+2);
    while(pts.length<want){ let best=null, bs=-1; for(const [x,z] of cand){ let dp=1e9; for(const p of pts){ const dd=Math.hypot(p[0]-x,p[1]-z); if(dd<dp) dp=dd; } if(dp===1e9) dp=40+rnd()*40; if(dp>bs){ bs=dp; best=[x,z]; } } if(!best||bs<(pts.length<old?13:(cand.length<4000?16:FILL))) break; pts.push(best); }
    // 3) 種類: 出やすさの数だけ札を作ってまぜ、どの種類も1体は出るように先頭に1枚ずつ
    const pool=POOL[id], ids=Object.keys(pool).map(Number); const sh=a=>{ for(let i=a.length-1;i>0;i--){ const j=Math.floor(rnd()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
    const W=ids.reduce((a,k)=>a+pool[k],0), n0=pts.length, num={}; let tot=0; for(const k of ids){ num[k]=Math.max(n0>=ids.length?1:0, Math.floor(n0*pool[k]/W)); tot+=num[k]; }   // 出やすさの割合どおりの数(置く数が種類より多ければ どの種類も1体は出る)
    const byRem=ids.slice().sort((a,b)=>(n0*pool[b]/W-num[b])-(n0*pool[a]/W-num[a])||pool[b]-pool[a]); for(let i=0;tot<n0;i++){ num[byRem[i%ids.length]]++; tot++; } for(let i=ids.length-1;tot>n0;i=(i+ids.length-1)%ids.length){ const k=byRem[i]; if(num[k]>1||n0<ids.length&&num[k]>0){ num[k]--; tot--; } }
    let deck=[]; for(const k of ids) for(let n=0;n<num[k];n++) deck.push(k); deck=sh(deck);
    // 3段目(大きい子)は道からいちばん遠い所へ(道のわきで いきなり強い子に寄ってこられないように)
    const dRoute=p=>{ let d=1e9; for(const [ax,az] of route){ const dd=Math.hypot(ax-p[0],az-p[1]); if(dd<d) d=dd; } return d; }; const order=pts.map((p,i)=>i).sort((a,b)=>dRoute(pts[b])-dRoute(pts[a]));
    const big=deck.filter(k=>MON[k].role==='stage3_final'), rest=deck.filter(k=>MON[k].role!=='stage3_final'); const asg=new Array(pts.length); order.forEach((pi,n)=>{ asg[pi]=n<big.length?big[n]:rest[n-big.length]; });
    out[id]=pts.map((p,i)=>{ const k=asg[i], m=MON[k]; return {id:k, x:p[0], z:p[1], r:5, h:HX[k]||H[m.role.replace('stage3_','')]||0.72}; });
    const cnt={}; for(const o of out[id]) cnt[MON[o.id].name]=(cnt[MON[o.id].name]||0)+1;
    console.log(id,D.name,'歩ける',area,'前',old,'→',pts.length,'体(道のわき',nRoute+')',Object.entries(cnt).map(([k,v])=>k+'×'+v).join(' ')); }
  const P=path.join(__dirname,'china40_wild.json'); let all={}; if(only.length){ try{ all=JSON.parse(fs.readFileSync(P,'utf8')); }catch(e){} } Object.assign(all,out);
  fs.writeFileSync(P,'{\n'+Object.keys(all).map(k=>' '+JSON.stringify(k)+': '+JSON.stringify(all[k])).join(',\n')+'\n}\n'); console.log('書いた',P); process.exit(0); })().catch(e=>{ console.log('ERR',e.stack); process.exit(1); });

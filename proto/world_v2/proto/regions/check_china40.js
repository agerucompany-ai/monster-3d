// 中国編40話版の地図の確かめ(2026-12-17)。本体(greece_town.html)のスクリプトを画面なしで読みこみ、地図の地面と当たり(ぶつかり)を本物のコードで組む。
//   node regions/check_china40.js            … 中国の地図を全部確かめる(JSON・出入り口のつながり・立つ場所)
//   node regions/check_china40.js cn_wall --map … 1枚だけ。--map で歩ける所の図(1文字=2m)を出す
//   node regions/check_china40.js --moves    … 立てない所にある野生・人の動かし先を china40_moves.json に書く(make_china40.py が読む)
// 本体のスクリプトを画面なしで読みこみ、地図の地面と当たり(ぶつかり)だけを本物のコードで組む
const fs=require('fs'), vm=require('vm'), path=require('path');
const PROTO=path.resolve(__dirname,'..').replace(/\\/g,'/')+'/';
function makeAny(){ const f=function(){}; const any=new Proxy(f,{ get(t,k){ if(k===Symbol.toPrimitive) return ()=>0; if(k==='then') return undefined; if(k===Symbol.iterator) return function*(){}; if(k==='length') return 0; if(k==='style'||k==='classList'||k==='dataset') return any; return any; }, set(){ return true; }, apply(){ return any; }, construct(){ return any; }, has(){ return true; } }); return any; }
const any=makeAny();
const ctx={ console, Math, JSON, Date, Promise, Map, Set, WeakMap, Float32Array, Uint8Array, Uint16Array, Uint32Array, Int32Array, Float64Array, Uint8ClampedArray, ArrayBuffer, DataView, Array, Object, String, Number, Boolean, RegExp, Error, Symbol, parseInt, parseFloat, isNaN, isFinite, URLSearchParams, encodeURIComponent, decodeURIComponent, encodeURI, decodeURI, Intl, BigInt, Reflect, Proxy, TextDecoder, TextEncoder, structuredClone,
  performance:{now:()=>Date.now()}, setTimeout:()=>0, clearTimeout:()=>{}, setInterval:()=>0, clearInterval:()=>{}, requestAnimationFrame:()=>0, cancelAnimationFrame:()=>{}, queueMicrotask,
  navigator:{userAgent:'node',maxTouchPoints:0,serviceWorker:any,language:'ja'}, location:{search:'?q=high',href:'http://x/',hostname:'localhost',pathname:'/',hash:'',reload(){} }, history:any,
  localStorage:{getItem:()=>null,setItem:()=>{},removeItem:()=>{}}, sessionStorage:{getItem:()=>null,setItem:()=>{},removeItem:()=>{}},
  document:any, Image:function(){ return any; }, Audio:function(){ return any; }, AudioContext:function(){ return any; }, devicePixelRatio:1, innerWidth:1280, innerHeight:720, screen:{width:1280,height:720},
  addEventListener:()=>{}, removeEventListener:()=>{}, matchMedia:()=>({matches:false,addEventListener(){}}), alert:()=>{}, confirm:()=>false,
  fetch:(u)=>{ u=String(u).split('?')[0]; const p=path.resolve(PROTO,u); try{ const s=fs.readFileSync(p,'utf8'); return Promise.resolve({ok:true,status:200,json:()=>Promise.resolve(JSON.parse(s)),text:()=>Promise.resolve(s)}); }catch(e){ return Promise.reject(new Error('fetch '+u)); } } };
ctx.window=ctx; ctx.self=ctx; ctx.globalThis=ctx; ctx.top=ctx; ctx.parent=ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../../../three.min.js'),'utf8'),ctx,{filename:'three.min.js'});
vm.runInContext(fs.readFileSync(PROTO+'lib/progress.js','utf8'),ctx,{filename:'progress.js'});
vm.runInContext(`THREE.WebGLRenderer=function(){ return __any; }; THREE.WebGLRenderTarget=function(){ return __any; }; THREE.TextureLoader=function(){ this.load=()=>new THREE.Texture(); }; THREE.GLTFLoader=function(){ return __any; }; THREE.DRACOLoader=function(){ return __any; };`.replace(/__any/g,'globalThis.__ANY'),Object.assign(ctx,{__ANY:any}));
const html=fs.readFileSync(PROTO+'greece_town.html','utf8'); const m=/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/.exec(html);
const DRIVER=`
;globalThis.__T={ async load(id){ const nd=JSON.parse(__fs.readFileSync(__P+'regions/'+id+'.json','utf8')); if(!MIDX||!Object.keys(MIDX).length) MIDX=JSON.parse(__fs.readFileSync(__P+'models/index.json','utf8')); try{ clearMap(); }catch(e){ __T.clearErr=String(e&&e.message); } D=nd; MAP=id;
    PATHS={un:D.paths.unpaved,town:D.paths.townPaved,stone:D.paths.stone.map(p=>prepPoly(p.p,p.w)),dirt:D.paths.dirt.map(p=>prepPoly(p.p,p.w)),sc:D.paths.stoneCircles,sr:D.paths.stoneRects,sa:D.paths.sandRects||null,rockAll:D.terrain.rockAll||0};
    TER=makeTerrain(D); initChunks(); let n=0, err=0, first=null; for(const c of CHUNKS.values()){ if(c.state===0){ try{ const it=buildChunk(c); while(!it.next().done){} n++; }catch(e){ err++; if(!first) first=e; } } }
    let cols=0; for(const c of CHUNKS.values()) cols+=(c.cols||[]).length; return {chunks:CHUNKS.size,built:n,err,first:first&&String(first.stack||first).slice(0,600),cols,state2:[...CHUNKS.values()].filter(c=>c.state===2).length}; },
  ok(x,z,r){ return {walk:walkOK(x,z), free:colFree(x,z,r||0.5), h:+G(x,z).toFixed(2)}; }, walkOK:(x,z)=>walkOK(x,z), colFree:(x,z,r)=>colFree(x,z,r), G:(x,z)=>G(x,z), D:()=>D };`;
ctx.__fs=fs; ctx.__P=PROTO;
try{ { const src=m[1]; const i=src.lastIndexOf('})();'); vm.runInContext(src.slice(0,i)+DRIVER+src.slice(i),ctx,{filename:'game.js'}); };  }catch(e){ console.log('LOAD ERR',String(e.stack).split('\n').slice(0,6).join('\n')); }
module.exports=ctx;

const T=ctx.__T; const REG=__dirname+'/';
const IDS=['cn_bamboo','cn_border','cn_oasis','cn_plateau','cn_deepwood','cn_thunder','cn_volcano','cn_lake','cn_fossil','cn_front','cn_kunlun','cn_pillars','cn_pass','cn_gorges','cn_outer','cn_bund','cn_sea','cn_factory','cn_karst','cn_north','cn_baiyun','cn_fleet','cn_wall'];
const args=process.argv.slice(2), only=args.filter(a=>!a.startsWith('--')), MAPF=args.includes('--map'), MOVES=args.includes('--moves');
const R=id=>JSON.parse(fs.readFileSync(REG+id+'.json','utf8'));
(async()=>{ if(!T){ console.log('本体のスクリプトが読めない'); process.exit(1); } let bad=0; const moves={}; const say=(id,s)=>{ bad++; console.log('  ×',id,s); };
  const ids=only.length?only:IDS; const ALL={}; for(const id of IDS.concat(['oliva_hill','nr_oslo'])){ try{ ALL[id]=R(id); }catch(e){ say(id,'JSON が読めない '+e.message); } }
  // つながり: 出口の行き先と着く場所
  for(const id of ids){ const d=ALL[id]; if(!d) continue; for(const e of d.exits){ const t=ALL[e.to]||(()=>{ try{ return R(e.to); }catch(_){ return null; } })(); if(!t) say(id,'出口の行き先の地図が無い '+e.to); else if(!(t.arrive&&t.arrive[e.at])) say(id,'出口の着く場所が無い '+e.to+'.'+e.at); } }
  for(const id of ids){ const D=ALL[id]; if(!D) continue; let info; try{ info=await T.load(id); }catch(e){ say(id,'地図を組めない '+String(e.stack).slice(0,300)); continue; }
    if(info.err) say(id,'区画を組む時のエラー '+info.err+'件: '+info.first);
    const w=D.walk, st=1, nx=Math.floor((w[2]-w[0])/st)+1, nz=Math.floor((w[3]-w[1])/st)+1; const pass=new Uint8Array(nx*nz), seen=new Uint8Array(nx*nz);
    for(let j=0;j<nz;j++) for(let i=0;i<nx;i++){ const x=w[0]+i*st, z=w[1]+j*st; if(T.walkOK(x,z)&&T.colFree(x,z,0.35)) pass[j*nx+i]=1; }
    const cell=(x,z)=>{ const i=Math.round((x-w[0])/st), j=Math.round((z-w[1])/st); return (i<0||j<0||i>=nx||j>=nz)?-1:j*nx+i; };
    const s0=D.spawn; let c0=cell(s0[0],s0[1]); if(c0<0||!pass[c0]){ say(id,'spawn が歩けない所 '+s0); for(let r=1;r<5&&(c0<0||!pass[c0]);r++) for(let a=0;a<8;a++){ const cc=cell(s0[0]+Math.cos(a*0.785)*r,s0[1]+Math.sin(a*0.785)*r); if(cc>=0&&pass[cc]){ c0=cc; break; } } }
    const q=[]; if(c0>=0&&pass[c0]){ seen[c0]=1; q.push(c0); }
    while(q.length){ const c=q.pop(), i=c%nx, j=(c-i)/nx; for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){ const a=i+di, b=j+dj; if(a<0||b<0||a>=nx||b>=nz) continue; const k=b*nx+a; if(pass[k]&&!seen[k]){ seen[k]=1; q.push(k); } } }
    const reach=(x,z)=>{ for(const [dx,dz] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){ const c=cell(x+dx,z+dz); if(c>=0&&seen[c]) return true; } return false; };
    const inRect=(x,z,r)=>x>=r[0]&&x<=r[2]&&z>=r[1]&&z<=r[3];
    for(const [k,a] of Object.entries(D.arrive)){ if(!T.walkOK(a[0],a[1])) say(id,'着く場所 '+k+' が歩けない地面 '+a); else if(!T.colFree(a[0],a[1],0.5)) say(id,'着く場所 '+k+' が物に重なる '+a); else if(!reach(a[0],a[1])) say(id,'着く場所 '+k+' が spawn からつながらない '+a); }
    for(const e of D.exits){ let ok=false; for(let x=e.r[0];x<=e.r[2]&&!ok;x+=0.5) for(let z=e.r[1];z<=e.r[3]&&!ok;z+=0.5) if(T.walkOK(x,z)&&reach(x,z)) ok=true; if(!ok) say(id,'出口 →'+e.to+' に歩いて入れない '+JSON.stringify(e.r)); for(const a of Object.values(D.arrive)) if(inRect(a[0],a[1],e.r)) say(id,'着く場所が出口の上 →'+e.to); }
    const starts=Object.values(D.arrive);
    const why=(o,kind,x,z)=>{ const W=[], r=kind==='古代'?1.0:0.5; if(x<w[0]+2||x>w[2]-2||z<w[1]+2||z>w[3]-2) W.push('地図のはし'); if(!T.walkOK(x,z)) W.push('歩けない地面'); else { if(!T.colFree(x,z,r)) W.push('物に重なる'); if(!reach(x,z)) W.push('入口から行けない'); }
      if(kind==='野生'&&(D.quiet||[]).some(q=>inRect(x,z,q))) W.push('静かな所(勝負が始まらない)'); if(starts.some(s=>Math.hypot(x-s[0],z-s[1])<4)) W.push('出入り口のすぐそば'); if(D.exits.some(e=>inRect(x,z,[e.r[0]-2,e.r[1]-2,e.r[2]+2,e.r[3]+2]))) W.push('出口の上');
      for(const n of D.npcs) if(n!==o&&Math.hypot(x-n.x,z-n.z)<1.6) W.push('人に重なる'); for(const m of D.wild) if(m!==o&&m.ancient&&Math.hypot(x-m.x,z-m.z)<(kind==='古代'?5:2.5)) W.push('古代に近すぎる');
      if(kind==='野生'){ let okN=0; for(let a=0;a<12;a++){ const rr=(o.r||5)*0.6; if(T.walkOK(x+Math.cos(a*0.5236)*rr,z+Math.sin(a*0.5236)*rr)) okN++; } if(okN<4) W.push('歩き回る先が無い'); } return W; };
    const items=D.wild.map(o=>[o,o.ancient?'古代':'野生',o.id]).concat(D.npcs.map(o=>[o,'人',o.n])).concat((D.helpers||[]).map(o=>[o,'人','helper'+o.id]));
    for(const [o,kind,nm] of items){ const W=why(o,kind,o.x,o.z); if(!W.length) continue; let best=null; for(let r=1;r<=24&&!best;r++) for(let a=0;a<24;a++){ const x=Math.round((o.x+Math.cos(a*0.2618)*r)*2)/2, z=Math.round((o.z+Math.sin(a*0.2618)*r)*2)/2; if(!why(o,kind,x,z).length){ best=[x,z]; break; } }
      if(kind==='人'){ console.log('  注意',id,'人',nm,'('+o.x+','+o.z+')',W.join('・')); } else if(MOVES&&best){ (moves[id]=moves[id]||{})[nm+'@'+o.x+','+o.z]=best; console.log('  →',id,kind,nm,o.x+','+o.z,'を',best.join(','),'へ('+W.join('・')+')'); } else say(id,kind+' '+nm+' ('+o.x+','+o.z+') '+W.join('・')+(best?' → 近くの置ける所 '+best.join(','):' → 近くに置ける所が無い')); }
    const rc=seen.reduce((a,b)=>a+b,0), pc=pass.reduce((a,b)=>a+b,0);
    console.log(id,D.name,'Lv'+D.lv.join('〜'),'区画',info.built+'/'+info.chunks,'当たり',info.cols,'歩ける',pc,'つながる',rc,'野生',D.wild.filter(o=>!o.ancient).length,'古代',D.wild.filter(o=>o.ancient).length,'人',D.npcs.length);
    if(MAPF){ const mark={}; const put=(x,z,ch)=>{ mark[Math.round((x-w[0])/2)+','+Math.round((z-w[1])/2)]=ch; }; for(const o of D.wild) put(o.x,o.z,o.ancient?'A':'w'); for(const o of D.npcs) put(o.x,o.z,'n'); for(const a of starts) put(a[0],a[1],'@'); for(const e of D.exits) put((e.r[0]+e.r[2])/2,(e.r[1]+e.r[3])/2,'E');
      for(let z=w[1];z<=w[3];z+=2){ let L=''; for(let x=w[0];x<=w[2];x+=2){ const k=Math.round((x-w[0])/2)+','+Math.round((z-w[1])/2); const c=cell(x,z); L+=mark[k]||(c>=0&&seen[c]?'.':(c>=0&&pass[c]?'o':(T.walkOK(x,z)?'#':(T.G(x,z)<0.22?'~':' ')))); } console.log(String(z).padStart(4),L); } console.log('   . 歩ける  o 歩けるが入口からつながらない  # 物  ~ 水  @ 着く所  E 出口  w 野生  A 古代  n 人'); } }
  if(MOVES){ const P=REG+'china40_moves.json'; let old={}; try{ old=JSON.parse(fs.readFileSync(P,'utf8')); }catch(e){} for(const id in moves) old[id]=Object.assign(old[id]||{},moves[id]); fs.writeFileSync(P,JSON.stringify(old,null,1)+'\n'); console.log('動かし先を書いた',P); }
  console.log(bad?('問題 '+bad+' 件'):'問題なし'); process.exit(bad?1:0); })().catch(e=>{ console.log('ERR',e.stack); process.exit(1); });

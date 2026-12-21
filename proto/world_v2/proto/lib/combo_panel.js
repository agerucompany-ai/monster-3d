// タイトルの「合体技」の画面(2026-12-21 オーナー「合体攻撃ができるペアをイラスト付きで技名、ダメージ、射程とかをタイトル画面に表示させてよ」)
// 開くたびにデータを読む(写さない): ../battle/data/series.json(合体攻撃)・monsters.json・moves.json・stats_v2.json、
// 合体の決まりの数字(射程の下限・合計の倍率・Lv・闘気・集まるマス)とタイプの色は ../battle/battle.js の本文から取り出す。
(function(){
'use strict';
const BASE='../battle/';
const AIL={poison:'毒', burn:'やけど', freeze:'凍結', para:'マヒ'}, AIL_IC={poison:'poison', burn:'burn', freeze:'freeze', para:'para'};
const STAT={atk:'攻撃', def:'守り', mob:'移動'};
const DEF={sumMin:1.2, reach:3, gather:2, cost2:35, cost3:25, lv:15, col:{炎:'#e8503a',水:'#2f86c5',地:'#9c7a3c',風:'#4fa86a',雷:'#d6a915',闇:'#6a4a8c',氷:'#5cc8e0',光:'#f3d65a',竜:'#b15ad6',森:'#5cbf3a'}};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// 技名の読みがな(battle.js / dex_common.js の rubyParts・rubyHTML と同じ決まり)
const RB_K=/[㐀-鿿豈-﫿々〆0-9０-９]/, RB_S=/[㐀-鿿豈-﫿々〆0-9０-９]+|[^㐀-鿿豈-﫿々〆0-9０-９]+/g;
function rbHira(s){ return String(s).replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)); }
function rubyParts(name,yomi,ruby){ name=String(name||''); if(Array.isArray(ruby)&&ruby.map(x=>x[0]).join('')===name) return ruby.map(x=>[String(x[0]),String(x[1]||'')]);
  if(!yomi || !RB_K.test(name)) return [[name,'']]; const segs=name.match(RB_S);
  const m=new RegExp('^'+segs.map(x=>RB_K.test(x)?'(.+?)':rbHira(x).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('')+'$').exec(rbHira(yomi)); if(!m) return [[name,String(yomi)]]; let i=1; return segs.map(x=>RB_K.test(x)?[x,m[i++]]:[x,'']); }
function rubyHTML(parts){ const W=s=>{ let n=0; for(const c of String(s)) n+=c.charCodeAt(0)<0x2000?.55:1; return n; }; const side=(j,d)=>{ const p=parts[j]; if(!p) return d<0?.6:2; if(p[1]) return 0; const q=parts[j+d]; return Math.min(1, W(p[0])*(q&&q[1]?.45:.9)); };
  return parts.map(([t,r],i)=>r?'<span class="rbx" style="--k:'+W(t).toFixed(2)+';--w:'+W(r).toFixed(2)+';--L:'+side(i-1,-1).toFixed(2)+';--R:'+side(i+1,1).toFixed(2)+'">'+esc(t)+'<span class="rbt">'+esc(r)+'</span></span>':esc(t)).join(''); }
const rubyH=(o)=>rubyHTML(rubyParts(o.name, o.yomi, o.ruby));

const CSS=`
#cmb{position:fixed;inset:0;z-index:9600;display:none;flex-direction:column;background:#0c1228;color:#eef1fa;font-size:14px;line-height:1.4}
#cmb.on{display:flex}
#cmb *{box-sizing:border-box}
#cmb .cTop{flex:none;display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top)) calc(10px + env(safe-area-inset-right)) 8px calc(10px + env(safe-area-inset-left));background:#141c3c;border-bottom:1px solid #2a3564}
#cmb .cTab{display:flex;gap:6px;flex:1;min-width:0}
#cmb .cTab button,#cmb .cCls{font:inherit;font-weight:800;font-size:14px;height:40px;padding:0 14px;border-radius:999px;border:1px solid #3a4a86;background:#1a2450;color:#cfd6ee;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;gap:5px}
#cmb .cTab button.on{background:#2c3e66;border-color:#fff;color:#fff}
#cmb .cTab button .n{font-size:11px;opacity:.75}
#cmb .cTab img,#cmb .cCls img{width:18px;height:18px}
#cmb .cCls{background:linear-gradient(180deg,var(--ui-main-a,#e0a838),var(--ui-main-b,#b97a1c));color:var(--ui-main-tx,#1a1006);border-color:var(--ui-main-ln,#f0c060)}
#cmb .cBody{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:8px calc(10px + env(safe-area-inset-right)) calc(18px + env(safe-area-inset-bottom)) calc(10px + env(safe-area-inset-left))}
#cmb .cMsg{padding:40px 0;text-align:center;color:#9aa5c8}
#cmb section{margin:0 0 14px}
#cmb h2{margin:6px 0 6px;font-size:15px;display:flex;align-items:center;gap:6px;padding:4px 8px;border-left:5px solid var(--sc,#2c3e66);background:#141c3c;border-radius:4px}
#cmb h2 img{width:22px;height:22px}
#cmb h2 .n{font-size:11px;color:#9aa5c8;font-weight:700}
#cmb .cMem{display:flex;gap:4px;overflow-x:auto;padding:2px 0 6px;scrollbar-width:none}
#cmb .cMem::-webkit-scrollbar{display:none}
#cmb .cMem img{flex:none;width:38px;height:38px;border-radius:8px;background:#1a2450;object-fit:contain}
#cmb .cGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:8px}
#cmb .cCard{background:#10162f;border:1px solid #2a3564;border-radius:12px;padding:8px}
#cmb .cRow{display:flex;align-items:flex-start;justify-content:center;gap:2px}
#cmb .cSl{flex:1 1 0;min-width:0;max-width:112px;display:flex;flex-direction:column;align-items:center;text-align:center}
#cmb .cSl .im{width:100%;max-width:84px;aspect-ratio:1;border-radius:12px;background:#1a2450;display:flex;align-items:center;justify-content:center;overflow:hidden}
#cmb .cSl .im img{width:100%;height:100%;object-fit:contain}
#cmb .cSl .im.any{border:2px dashed var(--sc,#3a4a86);background:#141c3c}
#cmb .cSl .im.any img{width:54%;height:54%}
#cmb .cSl .im.grp{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;padding:3px;align-content:center;border:2px dashed var(--sc,#3a4a86)}
#cmb .cSl.res .im{background:#22306a;border:2px solid #f0c060}
#cmb .cSl .nm{font-size:11.5px;font-weight:800;margin-top:3px;line-height:1.25;word-break:keep-all;overflow-wrap:anywhere}
#cmb .cOp{flex:none;align-self:flex-start;width:16px;margin-top:26px;text-align:center;font-weight:900;font-size:16px;color:#9aa5c8}
#cmb .r3 .cSl .im{max-width:66px} #cmb .r3 .cOp{margin-top:19px;width:13px}
#cmb .cNm{margin:6px 0 4px;text-align:center;font-size:17px;font-weight:900;letter-spacing:.04em;color:#ffe9a8}
#cmb .cNm.no{color:#7f8ab0}
#cmb .cSt{display:flex;flex-wrap:wrap;gap:4px;justify-content:center}
#cmb .cSt span{display:inline-flex;align-items:center;gap:4px;background:#1a2450;border-radius:6px;padding:2px 7px;font-size:12.5px;font-weight:800;white-space:nowrap}
#cmb .cSt span i{font-style:normal;font-size:10.5px;font-weight:700;color:#9aa5c8}
#cmb .cSt span img{width:14px;height:14px}
#cmb .cSt span.fx{background:#152a3a}
#cmb .tyb{display:inline-block;font-size:11px;font-weight:800;color:#fff;border-radius:4px;padding:0 5px;line-height:17px;text-shadow:0 1px 1px rgba(0,0,0,.35)}
#cmb .cSt .tyb{margin-left:1px}
@media (max-width:420px){ #cmb .cGrid{grid-template-columns:1fr} }
@media (max-height:430px) and (orientation:landscape){ #cmb .cTop{padding-top:calc(4px + env(safe-area-inset-top));padding-bottom:4px} #cmb .cTab button,#cmb .cCls{height:36px} }
#cmb .rbx{--F:.8;--Fe:clamp(calc(var(--F)*.72),calc((var(--k) + var(--L) + var(--R))/var(--w)),var(--F));--x:calc(var(--w)*var(--Fe) - var(--k));display:inline-block;position:relative;padding-top:calc(var(--F)*1.05em);line-height:1.2;text-indent:0;white-space:nowrap}#cmb .rbt{position:absolute;top:calc((var(--F)*1.02 - var(--Fe))*1em/var(--Fe));left:calc(-1em*min(var(--L),max(min(var(--L),var(--x)/2),var(--x) - var(--R)))/var(--Fe));font-size:calc(var(--Fe)*1em);line-height:1;white-space:nowrap;letter-spacing:0;font-weight:700;transform:scaleX(min(1,calc((var(--k) + var(--L) + var(--R))/(var(--w)*var(--Fe)))));transform-origin:0 0;pointer-events:none}.mvr .nm .rbt{color:var(--sub)}
`;

let EL=null, D=null, TAB='combo', SEQ=0;
const IMG=id=>BASE+'img/'+id+'.webp';
const UI=n=>BASE+'img/ui/'+n+'.webp';
function build(){ if(EL) return; const st=document.createElement('style'); st.textContent=CSS; document.head.appendChild(st);
  EL=document.createElement('div'); EL.id='cmb';
  EL.innerHTML='<div class="cTop"><div class="cTab"><button data-t="combo"><img src="'+UI('combo')+'" alt="">合体攻撃<span class="n" id="cmbN1"></span></button><button data-t="fuse"><img src="'+UI('fuse')+'" alt="">融合<span class="n" id="cmbN2"></span></button></div><button class="cCls" id="cmbCls"><img src="'+UI('cancel')+'" alt="">とじる</button></div><div class="cBody" id="cmbBody"></div>';
  document.body.appendChild(EL);
  EL.querySelector('.cTab').addEventListener('click',ev=>{ const b=ev.target.closest('button'); if(!b) return; TAB=b.dataset.t; render(); EL.querySelector('#cmbBody').scrollTop=0; });
  EL.querySelector('#cmbCls').addEventListener('click',close);
  document.addEventListener('keydown',ev=>{ if(ev.key==='Escape' && EL.classList.contains('on')) close(); }); }

// battle.js の本文から 合体の決まりの数字とタイプの色を取り出す(読めなければ今の値)
function rules(src){ const R=Object.assign({}, DEF, {col:Object.assign({}, DEF.col)}); if(!src) return R;
  try{ const m=/const\s+TYPE_COL\s*=\s*(\{[^}]*\})/.exec(src); if(m) R.col=Function('"use strict";return ('+m[1]+')')(); }catch(e){}
  const lv=/const\s+COMBO_LV\s*=\s*(\d+)/.exec(src); if(lv) R.lv=+lv[1];
  const i=src.indexOf('combo:{k:'); if(i>=0){ const s=src.slice(i, i+4000).replace(/\/\*[\s\S]*?\*\//g,''); const n=(re,k)=>{ const m=re.exec(s); if(m) R[k]=+m[1]; };
    n(/sumMin:\s*([\d.]+)/,'sumMin'); n(/reach:\s*(\d+)/,'reach'); n(/gather:\s*(\d+)/,'gather'); n(/cost:\s*\{\s*2:\s*(\d+)/,'cost2'); n(/cost:\s*\{\s*2:\s*\d+\s*,\s*3:\s*(\d+)/,'cost3'); }
  return R; }

async function load(){ const o={cache:'no-cache'};
  const j=u=>fetch(BASE+u,o).then(r=>{ if(!r.ok) throw new Error(u+' '+r.status); return r.json(); });
  const [mons, moves, stats, series, bjs]=await Promise.all([ j('data/monsters.json'), j('data/moves.json'), j('data/stats_v2.json'), j('data/series.json').catch(()=>({series:[]})), fetch(BASE+'battle.js',o).then(r=>r.ok?r.text():'').catch(()=>'') ]);
  const d={M:{}, no:{}, MV:(moves&&moves.moves)||moves||{}, S:(stats&&stats.creatures)||stats||{}, R:rules(bjs)};
  d.list=mons.filter(m=>!m.retired); d.list.forEach((m,i)=>{ d.M[m.id]=m; d.no[m.id]=i; });
  d.series=((series&&series.series)||[]).filter(s=>!s.off && (s.combos||[]).length);
  d.fusions=d.list.filter(m=>m.model3d && (m.recipe||m.recipe3||[]).length>=2 && (m.recipe||m.recipe3).every(p=>d.M[p])).map(m=>({m, ps:(m.recipe||m.recipe3).slice()}));
  return d; }

const tyb=t=>'<span class="tyb" style="background:'+(D.R.col[t]||'#666')+'">'+esc(t)+'</span>';
const tybs=a=>a.filter((t,i)=>t&&a.indexOf(t)===i).map(tyb).join('');
const lastOf=id=>{ let c=id; const seen={}; while(D.M[c] && D.M[c].evolves_to!=null && D.M[D.M[c].evolves_to] && !seen[c]){ seen[c]=1; c=D.M[c].evolves_to; } return c; };
const lineIds=id=>{ const out=[]; let c=id; const seen={}; while(c!=null && D.M[c] && !seen[c]){ seen[c]=1; out.push(c); c=D.M[c].evolves_to; } return out; };
const pct=x=>Math.round(Math.abs(x)*100)+'%';
function fxChips(fx, kind){ fx=fx||{}; const o=[]; const ic=n=>'<img src="'+UI(n)+'" alt="">';
  if(fx.ail && AIL[fx.ail]) o.push(ic(AIL_IC[fx.ail])+AIL[fx.ail]+(typeof fx.chance==='number'?' '+pct(fx.chance):''));
  if(fx.pierce) o.push('<i>守り無視</i>'+pct(fx.pierce));
  if(fx.drain) o.push(ic('heal')+'<i>吸収</i>'+pct(fx.drain));
  if(fx.heal) o.push(ic('heal')+'<i>回復</i>'+pct(fx.heal));
  for(const k of ['buff','debuff']){ const b=fx[k]; if(b && STAT[b.stat] && b.x) o.push('<i>'+(k==='buff'?'味方':'相手')+'</i>'+STAT[b.stat]+(b.x>0?'+':'−')+pct(b.x)); }
  if(fx.knock) o.push('<i>おしだし</i>'+fx.knock);
  if(fx.hits>1) o.push(fx.hits+'<i>回</i>');
  return o.map(h=>'<span class="fx">'+h+'</span>').join(''); }
const stat=(lb,v)=>'<span><i>'+lb+'</i>'+v+'</span>';
function slot(id, nm, cls){ return '<div class="cSl '+(cls||'')+'"><div class="im"><img src="'+IMG(id)+'" loading="lazy" decoding="async" alt=""></div><div class="nm">'+esc(nm)+'</div></div>'; }
function slotAny(s){ return '<div class="cSl"><div class="im any"><img src="'+UI(s.icon||'combo')+'" alt=""></div><div class="nm">'+esc(s.name)+'</div></div>'; }
function slotGrp(ids, k){ return '<div class="cSl"><div class="im grp">'+ids.slice(0,9).map(id=>'<img src="'+IMG(id)+'" loading="lazy" alt="">').join('')+'</div><div class="nm">'+esc(ids.slice(0,9).map(id=>D.M[id]?D.M[id].name:'').filter(Boolean).join('・'))+(ids.length>9?' ほか':'')+'</div><div class="nm">どれか'+k+'体</div></div>'; }   /* 2026-12-21 オーナー「ムシって何なんか分からん」: グループの名前でなく、入れる子の名前を出す */
const OP=c=>'<span class="cOp">'+c+'</span>';

function rangeStr(mv){ if(!mv || !Array.isArray(mv.range)) return '—'; const [a,b]=mv.range; return a===b?String(b):a+'-'+b; }
function areaStr(mv){ if(mv.target==='area') return '射程内の敵 全員'; if(mv.target==='single') return '1体'; if(mv.target==='map'){ const s=mv.shape; if(!s) return 'マップ'; const t=Array.isArray(s)?s:[s.type||s.kind||s.id, s.r!=null?s.r:(s.len!=null?s.len:'')]; const J={around:'まわり', cross:'十字', line:'直線', blast:'爆発'}; return (J[t[0]]||String(t[0]))+(t[1]!==''&&t[1]!=null?' '+t[1]:''); } return ''; }

// ---- 合体攻撃(series.json) ----
function comboCard(s, c){ const n=Math.max(2, c.n||2), R=D.R; const sl=[];
  for(const nd of (c.need||[])){ const m=D.M[+nd]; if(!m) continue; if(m.role==='fusion') sl.push(slot(m.id, m.name)); else { const L=lineIds(m.id); sl.push(slot(L[L.length-1], L.map(id=>D.M[id]?D.M[id].name:'').filter(Boolean).join('・'))); } }   /* 「〜系」でなく その系統の全部の段の名前 */
  if(c.needAny && c.needAny.ids){ const ids=c.needAny.ids.map(Number).filter(id=>D.M[id]).map(id=>D.M[id].role==='fusion'?id:lastOf(id)); sl.push(slotGrp(ids, c.needAny.k||1)); for(let i=1;i<(c.needAny.k||1) && sl.length<n-0; i++) sl.push(null); }
  let cnt=sl.length; const out=sl.filter(Boolean); while(cnt<n){ out.push(s._mem&&s._mem.length?slotGrp(s._mem,1):slotAny(s)); cnt++; }
  const mv=D.MV[c.move]||D.MV['combo_'+c.id]||null;   // 技の表に合体の技があれば その名前・数字
  const nmO=mv?mv:c, pw=(c.power!=null?c.power:(mv&&mv.power!=null?mv.power:null));
  const reach=Math.max(R.reach||0, c.range||0, mv&&Array.isArray(mv.range)?mv.range[1]:0);
  const ty=mv?[mv.type,mv.type2,mv.type3]:[c.type,c.type2];
  let h='<div class="cCard" data-c="'+esc(c.id)+'"><div class="cRow '+(out.length>2?'r3':'')+'">'+out.join(OP('+'))+'</div>';
  h+='<div class="cNm">'+rubyH(nmO)+'</div>'; const tb=tybs(ty);
  h+='<div class="cSt">'+(tb?stat('タイプ', tb):'')+stat('ダメージ', pw!=null?esc(pw):n+'体の技の合計×'+R.sumMin)+stat('射程', reach)+stat('範囲','射程内の敵 全員')+fxChips(Object.assign({}, mv&&mv.effect, c.fx))
    +stat('Lv', R.lv+'〜')+stat('闘気', n>=3?R.cost3:R.cost2)+stat('なかま', R.gather+'マス以内')+'</div></div>';
  return h; }
function comboHtml(){ if(!D.series.length) return '<div class="cMsg">—</div>'; let h='';
  for(const s of D.series){ const mem=[]; for(const b of (s.lines||[])) for(const id of lineIds(+b)) if(!mem.includes(id)) mem.push(id);
    for(const f of (s.fusions||[])) if(D.M[+f] && !mem.includes(+f)) mem.push(+f);
    s._mem=mem;
    if(Array.isArray(s.types)) for(const m of D.list) if(s.types.includes(m.type)||s.types.includes(m.type2)){ if(!mem.includes(m.id)) mem.push(m.id); }
    h+='<section style="--sc:'+esc(s.color||'#2c3e66')+'"><h2><img src="'+UI(s.icon||'combo')+'" alt="">'+esc(s.name)+'<span class="n">'+mem.length+'</span></h2><div class="cMem">'+mem.map(id=>'<img src="'+IMG(id)+'" loading="lazy" alt="" title="'+esc(D.M[id].name)+'">').join('')+'</div><div class="cGrid">'+s.combos.map(c=>comboCard(s,c)).join('')+'</div></section>'; }
  return h; }

// ---- 融合の子の技(moves.json の fsig_<id>) ----
function fuseMove(m){ let mv=D.MV['fsig_'+m.id]; if(mv && mv.enabled!==false) return mv; const L=(D.S[m.id]&&D.S[m.id].learnset)||[];
  for(const e of L){ const x=D.MV[e.move]; if(x && x.role==='sig_fusion' && x.enabled!==false) return x; } return null; }
function fuseCard(f){ const m=f.m, mv=fuseMove(m);
  let h='<div class="cCard" data-f="'+m.id+'"><div class="cRow '+(f.ps.length>2?'r3':'')+'">'+f.ps.map(p=>slot(p, D.M[p].name)).join(OP('+'))+OP('=')+slot(m.id, m.name, 'res')+'</div>';
  if(!mv) return h+'<div class="cNm no">—</div></div>';
  h+='<div class="cNm">'+rubyH(mv)+'</div>';
  const ar=areaStr(mv), tb=tybs([mv.type,mv.type2,mv.type3]); h+='<div class="cSt">'+(tb?stat('タイプ', tb):'')+stat('ダメージ', mv.power!=null?esc(mv.power):'—')+(mv.target==='map'?'':stat('射程', rangeStr(mv)))+(ar?stat('範囲', esc(ar)):'')+fxChips(mv.effect)+(mv.mp>0?stat('回数', mv.mp):'')+'</div></div>';
  return h; }
function fuseHtml(){ if(!D.fusions.length) return '<div class="cMsg">—</div>'; const two=D.fusions.filter(f=>f.ps.length<=2), tri=D.fusions.filter(f=>f.ps.length>2); let h='';
  if(two.length) h+='<section><h2><img src="'+UI('fuse')+'" alt="">融合<span class="n">'+two.length+'</span></h2><div class="cGrid">'+two.map(fuseCard).join('')+'</div></section>';
  if(tri.length) h+='<section><h2><img src="'+UI('fuse3')+'" alt="">3体融合<span class="n">'+tri.length+'</span></h2><div class="cGrid">'+tri.map(fuseCard).join('')+'</div></section>';
  return h; }

function render(){ if(!EL) return; EL.querySelectorAll('.cTab button').forEach(b=>b.classList.toggle('on', b.dataset.t===TAB)); const body=EL.querySelector('#cmbBody');
  if(!D){ body.innerHTML='<div class="cMsg">…</div>'; return; }
  EL.querySelector('#cmbN1').textContent=D.series.reduce((a,s)=>a+s.combos.length,0); EL.querySelector('#cmbN2').textContent=D.fusions.length;
  body.innerHTML=TAB==='fuse'?fuseHtml():comboHtml(); }
function open(tab){ build(); if(tab) TAB=tab; D=null; EL.classList.add('on'); render(); const q=++SEQ;
  return load().then(d=>{ if(q!==SEQ) return; D=d; render(); EL.querySelector('#cmbBody').scrollTop=0; }).catch(e=>{ console.error(e); if(q===SEQ) EL.querySelector('#cmbBody').innerHTML='<div class="cMsg">読みこめません</div>'; }); }
function close(){ if(EL) EL.classList.remove('on'); SEQ++; }
window.ComboPanel={open, close};
})();

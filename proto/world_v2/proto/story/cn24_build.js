// 中国編24話版: セリフ(cn24_src/*.json・確定した文)から cn_scenes.js を作り、cn_story.js と cn_scenes.js を greece_town.html に貼りこむ。
//   node story/cn24_build.js          … cn_scenes.js を作り直して貼りこむ
//   node story/cn24_build.js --from C:/work/cn24 … 直したセリフの JSON を cn24_src へ写してから作り直す
//   node story/cn24_build.js --art    … intro/anime_cn24_*.webp を数えて intro/cn24_art.json(絵の一覧)も作り直す
// セリフの文は一字も変えない。形 {場面キー:[{n,t,keep?}]} → {w,n,t,keep}。ヤマト=hero エリー=elly アレク=alek リュウ=hao レン=dimi ほかは w:'x'＋名前。語り(n なし)は w:null。
const fs=require('fs'), path=require('path');
const HERE=__dirname, SRC=path.join(HERE,'cn24_src'), HTML=path.join(HERE,'..','greece_town.html'), INTRO=path.join(HERE,'..','intro');
const WHO={'ヤマト':'hero','エリー':'elly','アレク':'alek','リュウ':'hao','レン':'dimi',
  'ルーカス':'lucas','ノア':'noa','ワン':'wang','ドミニク':'dominic','ジュリア':'julian','ゲイリー':'gary','ショーン':'shawn','レオン':'leon','ケイン':'kane','ジョナサン':'jonathan','ザック':'zack','アーサー':'arthur','トマ':'toma','ケイレブ':'caleb'};   // 2026-12-17 中国編の14人に顔の絵(v3/portraits)。名前がぴったり同じ行だけ(「リュウ（声）」や町の人は w:'x' のまま)
// --from <フォルダ>: 直したセリフ(ep01_02_final.json・final_*.json)を cn24_src へ写してから組み立てる
{ const i=process.argv.indexOf('--from'); if(i>0){ const D=process.argv[i+1]; const fl=fs.readdirSync(D).filter(f=>/^(ep01_02_final|final_[\d-]+)\.json$/.test(f)); if(!fl.length) throw new Error('セリフの JSON が無い '+D); for(const f of fs.readdirSync(SRC)) if(f.endsWith('.json')) fs.unlinkSync(path.join(SRC,f)); for(const f of fl) fs.copyFileSync(path.join(D,f),path.join(SRC,f)); console.log('写した',fl.length,'本'); } }
const files=fs.readdirSync(SRC).filter(f=>f.endsWith('.json')).sort((a,b)=>(+a.match(/(\d\d)/)[1])-(+b.match(/(\d\d)/)[1]));
const ALL={}; let nLine=0;
for(const f of files){ const j=JSON.parse(fs.readFileSync(path.join(SRC,f),'utf8')); for(const k of Object.keys(j)){ if(!/^c24_\d\d_\d+(m\d|w|l)?$/.test(k)) throw new Error('場面キーの形がちがう '+k); if(ALL[k]) throw new Error('場面キーが重なる '+k); ALL[k]=j[k]; } }
const keys=Object.keys(ALL).sort((a,b)=>{ const p=k=>{ const m=k.match(/^c24_(\d\d)_(\d+)(.*)$/); return [+m[1],+m[2],m[3]]; }; const x=p(a), y=p(b); return x[0]-y[0]||x[1]-y[1]||(x[2]<y[2]?-1:x[2]>y[2]?1:0); });
const out=['// 中国編の会話の場面(24話版・2026-12-14。story/cn24_build.js が cn24_src/*.json から作る。ここは直接直さない)','const CN_SC={}, CN_DIR={};'];
for(const k of keys){ const L=ALL[k].map(x=>{ const extra=Object.keys(x).filter(q=>!['n','t','keep'].includes(q)); if(extra.length||typeof x.t!=='string'||!x.t) throw new Error('行の形がちがう '+k+' '+JSON.stringify(x));
    const o=x.n?(WHO[x.n]?{w:WHO[x.n]}:{w:'x',n:x.n}):{w:null}; o.t=x.t; if(x.keep) o.keep=1; nLine++; return o; });
  out.push('CN_SC.'+k+'='+JSON.stringify(L).replace(/"(w|n|t|keep)":/g,'$1:')+';'); }
const EOL='\r\n';
fs.writeFileSync(path.join(HERE,'cn_scenes.js'), out.join(EOL)+EOL);
// ---- 貼りこむ: 「// ====」＋「// 中国編の物語のしかけ」の行から、「// エジプト編の会話の場面」の行の手前まで
let h=fs.readFileSync(HTML,'utf8'); const eol=h.includes('\r\n')?'\r\n':'\n'; const lines=h.split(/\r?\n/);
const a=lines.findIndex(x=>x.startsWith('// 中国編の物語のしかけ')), b=lines.findIndex(x=>x.startsWith('// エジプト編の会話の場面'));
if(a<1||b<a||!lines[a-1].startsWith('// ====')) throw new Error('貼りこむ場所が見つからない');
const rd=f=>fs.readFileSync(path.join(HERE,f),'utf8').split(/\r?\n/).filter((x,i,A)=>!(i===A.length-1&&x===''));
const neu=rd('cn_story.js').concat([''],rd('cn_maps.js'),[''],rd('cn_scenes.js'),['']);   // cn_maps.js=24話版の地図の置き物(OB.*)
lines.splice(a-1, b-(a-1), ...neu);
fs.writeFileSync(HTML, lines.join(eol));
console.log('場面',keys.length,'行',nLine,'貼りこみ',neu.length,'行');
if(process.argv.includes('--art')){ const A={}; for(const f of fs.readdirSync(INTRO)){ const m=f.match(/^(anime_cn24_\d\d_\d+(?:[wl])?[a-z]?)\.webp$/); if(m) A[m[1]]=1; }
  const P=path.join(INTRO,'cn24_art.json'); let old={}; try{ old=JSON.parse(fs.readFileSync(P,'utf8')); }catch(e){} for(const k in A) if(old[k]&&typeof old[k]==='object') A[k]=old[k];   // 手で書いた at・has・v は残す
  fs.writeFileSync(P, JSON.stringify(A,null,1)+'\n'); console.log('絵',Object.keys(A).length); }

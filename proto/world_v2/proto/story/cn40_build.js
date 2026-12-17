// 中国編40話版: 会話(cn40_src/epNN.json)から cn_scenes.js を作り、cn_story.js・cn_maps.js・cn_scenes.js を greece_town.html に貼りこむ。
//   node story/cn40_build.js
// 形 {"_meta":{場面キー:{place,tod}}, 場面キー:[{n,t,f}]} → CN_SC.キー=[{w,n,t,f}]・CN_TOD.キー='時刻'。顔の絵のある人は w=絵の鍵(f=表情)・ほかは w:'x'＋名前・語り(n なし)は w:null。書き方は cn40_src/_書き方.md
const fs=require('fs'), path=require('path');
const HERE=__dirname, SRC=path.join(HERE,'cn40_src'), HTML=path.join(HERE,'..','greece_town.html');
const WHO={'ヤマト':'hero','エリー':'elly','アレク':'alek','リュウ':'hao','ルーカス':'lucas','ノア':'noa','ワン':'wang','ドミニク':'dominic','ジュリア':'julian','ゲイリー':'gary','ショーン':'shawn','レオン':'leon','ケイン':'kane','ジョナサン':'jonathan','アーサー':'arthur','トマ':'toma','ケイレブ':'caleb','メイ':'mei','タオ':'tao'};
const FACE=['normal','smile','surprised','serious','sad','angry'], TODS=['morning','noon','evening','night','dawn'];
const BAN=/グー|ルオ|マックス|ザック|ジュリアン|ハオ|タン(?![ク])|軍師|番頭/;
const ALL={}, TOD={}; let nLine=0;
for(let ep=1;ep<=40;ep++){ const f='ep'+String(ep).padStart(2,'0')+'.json'; const j=JSON.parse(fs.readFileSync(path.join(SRC,f),'utf8'));
  for(const k of Object.keys(j)){ if(k==='_meta'){ for(const q in j._meta){ const t=j._meta[q]&&j._meta[q].tod; if(TODS.includes(t)) TOD[q]=t; } continue; }
    if(!new RegExp('^c40_'+String(ep).padStart(2,'0')+'_\\d+(m\\d|w|l)?$').test(k)) throw new Error('場面キーの形がちがう '+f+' '+k); if(ALL[k]) throw new Error('場面キーが重なる '+k); ALL[k]=j[k]; } }
const keys=Object.keys(ALL).sort((a,b)=>{ const p=k=>{ const m=k.match(/^c40_(\d\d)_(\d+)(.*)$/); return [+m[1],+m[2],m[3]]; }; const x=p(a), y=p(b); return x[0]-y[0]||x[1]-y[1]||(x[2]<y[2]?-1:x[2]>y[2]?1:0); });
const out=['// 中国編の会話の場面(40話版・2026-12-17。story/cn40_build.js が cn40_src/epNN.json から作る。ここは直接直さない)','const CN_SC={}, CN_DIR={}, CN_TOD='+JSON.stringify(TOD)+';'];
for(const k of keys){ const L=ALL[k].map(x=>{ const extra=Object.keys(x).filter(q=>!['n','t','f'].includes(q)); if(extra.length||typeof x.t!=='string'||!x.t) throw new Error('行の形がちがう '+k+' '+JSON.stringify(x));
    if(BAN.test(x.t)||(x.n&&BAN.test(x.n))) console.warn('旧版の名前かも',k,x.n||'',x.t);
    const o=x.n?(WHO[x.n]?{w:WHO[x.n]}:{w:'x',n:x.n}):{w:null}; o.t=x.t; if(x.f&&x.f!=='normal'&&WHO[x.n]){ if(!FACE.includes(x.f)) throw new Error('表情がちがう '+k+' '+x.f); o.f=x.f; } nLine++; return o; });
  out.push('CN_SC.'+k+'='+JSON.stringify(L).replace(/"(w|n|t|f)":/g,'$1:')+';'); }
fs.writeFileSync(path.join(HERE,'cn_scenes.js'), out.join('\r\n')+'\r\n');
// ---- 貼りこむ: 「// ====」＋「// 中国編の物語のしかけ」の行から、「// エジプト編の会話の場面」の行の手前まで
let h=fs.readFileSync(HTML,'utf8'); const eol=h.includes('\r\n')?'\r\n':'\n'; const lines=h.split(/\r?\n/);
const a=lines.findIndex(x=>x.startsWith('// 中国編の物語のしかけ')), b=lines.findIndex(x=>x.startsWith('// エジプト編の会話の場面'));
if(a<1||b<a||!lines[a-1].startsWith('// ====')) throw new Error('貼りこむ場所が見つからない');
const rd=f=>fs.readFileSync(path.join(HERE,f),'utf8').split(/\r?\n/).filter((x,i,A)=>!(i===A.length-1&&x===''));
const neu=rd('cn_story.js').concat([''],rd('cn_maps.js'),[''],rd('cn_scenes.js'),['']);
lines.splice(a-1, b-(a-1), ...neu);
fs.writeFileSync(HTML, lines.join(eol));
console.log('場面',keys.length,'行',nLine,'時刻',Object.keys(TOD).length,'貼りこみ',neu.length,'行');

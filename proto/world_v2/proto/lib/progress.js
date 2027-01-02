// =====================================================================================
// progress.js — テリオンモンスター 進行の部品(2026-10-26)
//   仲間(倒して仲間・ランダム・その種類で初回のみ) / レベル1〜99・EXP / ジェム / テリオン研究所の「テリオンを生み出す」(ガチャ・2026-10-27 ゆりかごから改名) / パーティと牧場 / メニュー(パーティ・牧場・ずかん・もちもの)
//   正本: world_bible.md 2-7b・2-8、decisions.md 18・21・26・41、game_design.md 6-4、Windows共有_変更点_2026-10-26.md 3.5(G1〜G11)
//   オーナー 10/26: オス・メス/交配/世代/性別切替は入れない(G3は無視)
//   battle.js には触らず(呼ぶ時の opts に recruit / decorate / startStage / party[].lv を渡すだけ)。セーブは w2_save_v1 の中の prog。
//   使い方は proto/PROGRESS_INTEGRATION.md
// =====================================================================================
(function(root){
'use strict';
const P={};
// ---------------------------------------------------------------- 決めた数(ここだけ触れば調整できる)
const CFG={
  key:'w2_save_v1', sub:'prog',
  startLv:5,                                  // 相棒のはじめのレベル
  recruit:{1:0.50, 2:0.30, 3:0.15},           // 倒した時に仲間になる確率(段ごと)。その種類(系統)で初回のみ
  recruitArc:{greece:1.0, china:0.75, egypt:0.6, norse:0.45},   /* 2026-12-16 エジプト編はなし(egypt の数は使わないが残す) */   // 2026-10-28 オーナー: 5〜50%。後の編ほど下がる
  cradleW:{1:60, 2:30, 3:10},   // 生み出すで出る段の重み(1体あたり)
  recruitDragon:0.05, recruitMin:0.05, recruitMax:0.50,           // 竜タイプは5%
  // 2026-10-30 店(オーナー承認の数): 肉=戦いの中で野生の子にあげると 倒した時に仲間になる確率に足す(同じ子は足し算)。上限80%・竜30%。闘気の水晶=戦いの中で選んだ子の闘気+50
  //   2026-10-30 オーナー決定: 有償ジェムでも買える。生み出すと同じく 無料ジェムを先に使い、足りない分だけ有償ジェムをサーバーで引く(therion-pay の SPEND shop:600)
  shop:[{k:'meat1', price:100, add:0.10}, {k:'meat2', price:300, add:0.20}, {k:'meat3', price:600, add:0.35}, {k:'ki', price:150}, {k:'fball', price:50}],
  // 2027-01-02 オーナー「一日一回ガチャ回してジェムコインをゲット」「融合はフュージョンボールを毎回消費・買ったり拾ったり」「人との勝負に勝ったらコインもらえる」
  daily:[{g:50,w:45,c:'#6fc3f0'},{g:100,w:30,c:'#7ad36a'},{g:200,w:16,c:'#ffb53a'},{g:300,w:7,c:'#f0689a'},{g:1000,w:2,c:'#ffe066'}],   // 1日1回・無料。g=ジェム w=重み(たすと100)
  ballStart:5,   // 融合を覚えた時にもらえるフュージョンボールの数(1回だけ)
  fedMax:0.80, fedMaxDragon:0.30,
  expNeed:(lv)=>Math.round(12+1.6*lv*lv),     // 次のレベルまでのEXP(Lv1→2=14・Lv5=52・Lv10=172・Lv50=4012・Lv98=15378)
  expGain:(enemyLv,stage,kind)=>Math.round((10+4*enemyLv)*([1,1.5,2][stage-1]||1)*({wild:1,trainer:1.5,master:2.5,ancient:2.5}[kind]||1)),   // 倒した相手1体ぶん
  benchExp:0.5,                               // 盤に出なかったパーティの子はEXP半分
  restExp:0.3,                                // 2026-12-11 その勝負に入っていない仲間(パーティの残り・ほかの仲間)は 盤に出た子1体ぶんの30%
  packExp:0.5,                                // 野生の群れのリーダー以外の子は1体ぶんの半分(2026-10-27・群れになってもEXPが倍々にならないように)
  packLeadLv:2,                               // 群れのリーダー(触った子)は帯のレベル+2
  cradlePrice:150,
  dataPrice:500,                              // 2026-12-06 オーナー「合体攻撃は基本的にジェムでデータを買えるように」: 融合のデータ1つのジェム(データ商人)                            // 「テリオンを生み出す」1回のジェム(中の名前は cradle のまま)
  comboPrice:300,   // 2027-01-03 オーナー「融合データとか合体技とかも買えるように」→「買って覚える」: 合体技のデータ1つのジェム
  dupGemsBack:75,
  bossLearn:0.33,                             // 2026-10-28 オーナー「だいたい33％」: ボスの姿(進化)・古代テリオン(融合)を倒した時に覚える確率。初めての時だけ・また戦えば何度でも挑める                             // ダブりで相手がLv99の時だけジェムを返す(ふだんのダブりは「その子が1レベル上がる」)
  partyMax:3, partyMaxLate:4, partyMaxFinal:6,   /* 2026-11-21 オーナー: 3→4(ギリシャはここまで)→中国の大会優勝で5→北欧で6 */ followMax:3,    // 連れて歩く数(序盤3・守り②のあと4・中国の大会優勝で5・北欧編に入ったら6=2026-10-27 終盤のボス戦が6対6)・画面でついて歩くのは3
  arc:'greece',
};
// 編ごとの野生の系統(1段目のid)。テリオン_編ごとの表.md より。相棒3系統(1001/178/1022)は「生み出す」に入れない・融合といにしえは入れない
const ARC_ORDER=['greece','china','norse'];   // 2026-12-16 オーナー「エジプト編をなしにする」: ギリシャ→中国→北欧(前は ['greece','china','egypt','norse']。ARC_POOL.egypt・ARC_RULE.egypt は使わないが残す)
const ARC_POOL={
  greece:[1007,1014,1039,178,1026,1030,1033,166,1053,1062,1065,1036,1042,1004],   // 2026-12-03 アルマド・パオッコ・スコルンはギリシャの子(エジプトから移す)   // 2026-11-21 オーナー「ほえまるもギリシャ」「こくわっこもギリシャ」
  china:[1019,1022,1045,1059,1068,195, 1007,1014,1039,178,1030,1033,166,1062,1065],   /* 2026-12-17 オーナー「トールキッド、コグリフ以外のギリシャの1段目は中国でも出して良いよ」: 中国の野生に出すギリシャの子を足す(コグリフ1053・トールキッド1026は入れない) */   // 2026-12-16 オーナー: プカッコ系(26)は中国から外して北欧で初めて出す(前は末尾に 26)。サソリ・アルマジロ・ゾウの系統は中国の野生に全部の段が出るが、図鑑の数はギリシャの一覧のまま(1段目がギリシャにいるので重ねない)   // 2026-12-04 オーナー「プカッコも中国で野生で出てくる設定に図鑑も変えて」(北欧から移す)   // 2026-12-03 オーナー: ピーグル系(1030)はギリシャの子なので中国の図鑑から外す   // 2026-10-28 決定54: ピリポン系(70)→ビリトラ系(1022)に入れかえ(御三家の変更・新テリオン_御三家融合.md)
  egypt:[],   // 2026-12-03 オーナー: アルマド・パオッコ・スコルン(とコグリフ)はギリシャの子なのでエジプトの図鑑から外す(前は [1004,1036,1042])                                  // 2026-10-28 決定54: クロッコ系(1011)を外した(アレクの相棒)
  norse:[1017,1048,16,198,26],   /* 2026-12-16 プカッコ系(26)を北欧へ戻す */                         // 2026-10-28 決定54: クマ系(178)は御三家から外れて北欧の野生に
};
const STARTERS=[1001,70,1011];
// 2026-11-17 オーナー「フォルレオンに進化できるのが早すぎる…レベルいくらで進化を覚えるで良い」: 御三家の系統は 進化の仕方をレベルで覚える(2段目=Lv6・3段目=Lv12。物語で初めて進化する話の Lv)。その系統でいちばん高い子の Lv で見る
const EVO_LV={2:6, 3:12};
// 2026-11-19 オーナー「二段階進化が簡単すぎる」→「12話のフォルレオンはそのまま。そのあと少ししたら他のやつも3段目にできるくらい。Lvと12話クリアの両方」:
//   3段目 = 12話の決勝に勝ったあと(evo3Gate) かつ Lv。御三家は Lv12(=12話)・ほかの系統は Lv18(13〜14話のころの野生の帯)。2段目は今まで通り Lv6
//   物語の勝負の隊(相棒たち)は台本どおりに進化する(storyEvoLv=EVO_LV を その話の元の Lv で見る・greece_town grFightOpt)
const EVO_LV_WILD={2:6, 3:18};
function evoNeed(id){ const st=stageOf(id); return (STARTERS.includes(baseOf(id))?EVO_LV:EVO_LV_WILD)[st]; }
P.evo3Gate=P.evo3Gate||null;   // greece_town が入れる(12話の決勝に勝ったか)。無い時(試し等)は通す
function gateOk(id){ if(stageOf(id)<3) return true; try{ return !P.evo3Gate||!!P.evo3Gate(); }catch(e){ return true; } }
P.storyEvoLv=(mid)=>lvForm(mid)?EVO_LV[stageOf(mid)]:null;
// 2026-11-20 進化の解禁: 4話の場面(SAVE.unlock.evo)か、物語が5話より先なら解禁(立っていないセーブがあった→トールキッドが進化を覚えなかった)
function evoOn(){ if(SAVE&&SAVE.unlock&&SAVE.unlock.evo) return true; let ep=0; try{ ep=P.storyEp?+P.storyEp()||0:0; }catch(e){} if(ep>4){ if(SAVE&&SAVE.unlock) SAVE.unlock.evo=true; return true; } return false; }
function lineLv(b){ const pg=prog(); let mx=0; if(pg) for(const c of pg.roster) if(baseOf(c.mid)===b) mx=Math.max(mx,+c.lv||1); return mx; }
// 2026-11-17 オーナー「他のやつがなかなか進化を覚えないのはなぜ？」: 御三家だけでなく ふつうの系統はみな Lv で進化を覚える(ボス・切り札の姿とその先は今まで通り倒して覚える)。御三家は Lv だけ(早すぎないように)
function lvForm(id){ const m=mon(id); if(!m||m.role==='fusion'||stageOf(id)<2) return false; const ln=lineOf(id); for(const x of ln.slice(0,ln.indexOf(+id)+1)) if(BOSS_FORMS.includes(+x)||TRUMP_FORMS.includes(+x)) return false; return true; }   // レベルで覚える姿か
function starterLine(id){ return STARTERS.includes(baseOf(id)); }
function lvFormOk(id){ const need=evoNeed(id); return !need || (P.hasLine(id) && lineLv(baseOf(id))>=need && gateOk(id)); }   // 御三家(2026-10-28 決定54: フォルン・ピリポン・クロッコ。前は 1001/178/1022)
// 2026-10-28 オーナー「進化の2段目と融合進化は仲間にするというより、進化とか融合の仕方を覚える」:
//   持つ子(仲間・牧場)=系統の1段目だけ。2段目・3段目の姿=「進化の仕方」(prog.forms)・融合=「融合の仕方」(prog.fusions)を覚える
//   古代テリオン(マップの ancient の融合体)を倒す → bossLearn の確率でその融合の仕方を覚える(2026-12-21 仲間の記録には入らない・融合でだけ出る)
//   古代テリオン以外の融合の仕方 = 物語で融合が解禁(守り④のあと unlock.fusion)された時にまとめて覚える
//   ボスの姿(セイリュウ・ボルケン・トールガ)は野生・群れ・生み出すに出ない。倒す → bossLearn の確率でその進化の仕方を覚える
const RETIRED=[2068,2010,2012,2016,2011,2049,2041];   /* 2026-12-26 オーナー: ブリザヤク2049・タイガーベア2041 も廃止(ヒョウガイア2053 は同日に廃止をやめて戻した) */   // 2026-12-16 オーナー「エジプト編なし」で廃止: アヌビド・オシラント・オベリオン・スフィンガ・ラーガ(monsters.json の "retired":true と battle.js の RETIRED に合わせる。融合の一覧・データ商人・ずかんに出さない)
const isFus=m=>!!m&&m.role==='fusion'&&!RETIRED.includes(+m.id);
const ANCIENT_FUSIONS=[2042,2037,2036,2066,2017,2045,2067,2061,2028,2004,2053,2046,2048,2022,2058,2032,2030,2059,2018,2027,2008,2035,2070,2069,2065,2044,2064,2062,2056,2013,2033,2071, 2051,2038,2063, 2005,1018, 2084];   /* 2026-12-17 追加: ゲンブ2084(四神の玄武・材料の無い融合の札) */   /* 2026-12-16 追加: ラドーグ2005(中国の古代)・ユグドラン1018(アロエン＋リュバーンの融合に作り直し・世界樹の森の古代) */   // 2026-12-16 廃止の5体(2016,2010,2068,2012,2011)を外し、中国の地図に古代として出した4体(タイガーベア2041・ヤタクロウ2051・モスノシシ2038・デスカマキリ2063)を足す(スルヴァ2070・オーロフ2044は前から入っている)   // proto/regions の wild[].ancient の融合体(2071 ラグナディオ=3体融合)
const BOSS_FORMS=[291,1024,1028];
const TRUMP_FORMS=[1061];   // 2026-12-16 オーナー: 切り札のまま、中国編のドミニク・ヤン(雪の高原=国境の湖の町の使い手・24話のあと)の切り札に(前はエジプト編第17話ランサムの切り札)。2026-10-28 オーナー: 物語の人の切り札(ボス)の姿。野生・群れ・生み出すに出ない(野生は手前の姿で止まる)・倒すと bossLearn で覚える(greece_town の endEncounter)
// 地方(編)ごとの野生のレベル帯と開始の段(オーナー 10/26: 後半は2段目/3段目から)。マップごとの上書きは P.config.areas[キー]={lv:[a,b], startStage:n}
// pack = 野生の群れの数(リーダー含む・2026-10-27 オーナー「敵が1体はおかしい」→「野生戦は絞る」: 2〜3体)。自分が盤に出せる数も同じ(battle.js が群れの数に合わせる)
const ARC_RULE={ greece:{lv:[2,4],startStage:1,pack:2}, china:{lv:[30,52],startStage:2,pack:2}, egypt:{lv:[30,38],startStage:2,pack:2}, norse:{lv:[70,91],startStage:3,pack:3} };   /* 2026-12-16 オーナー「中国編のスタートが30近辺、北欧スタートは70くらい」: 中国 18〜24→30〜52(地図ごとの lv は24話版の話の順)・北欧 47〜68→70〜91(全部+23)。ギリシャはそのまま */   // 北欧の帯は 2026-10-27 に後ろほど上げた(マップの D.lv が優先・コア 66〜68)
const AREA_RULE={ oliva_hill:{lv:[2,4]}, oliva_maze:{lv:[4,6]}, arcadia:{lv:[5,8]}, athens:{lv:[7,10]}, crete:{lv:[9,12]}, egypt_late:{lv:[38,44],startStage:3} };   // 2026-12-16 オーナー: 中国も帯が Lv40 以上の地図(cn_kunlun・cn_karst・cn_sea・cn_gorges・cn_thunder・cn_capital)は 3段目から(地図の startStage:3。エジプト後半と同じ考え)
P.config={cfg:CFG, areas:AREA_RULE, arcs:ARC_RULE, pools:ARC_POOL, starters:STARTERS, ancientFusions:ANCIENT_FUSIONS, bossForms:BOSS_FORMS, trumpForms:TRUMP_FORMS};

// ---------------------------------------------------------------- モンスターの表(名前・段・進化先)
let MON={}, MORD={}, BASE='', IMG=(mid)=>BASE+'img/'+mid+'.webp'+(PIMG_VER[mid]?'?v='+PIMG_VER[mid]:''); const PIMG_VER={2041:'20261217o'};   /* 2026-12-17 描き直した絵は版名を付ける */
const ICON=(n)=>`<img class="ui-ic" src="${BASE||scriptBase()}img/ui/${n}.webp" alt="">`;   // 自前のUIアイコン(battle/img/ui・2026-10-27 絵文字の代わり)
function scriptBase(){ try{ const s=document.currentScript&&document.currentScript.src; if(s) return s.replace(/lib\/progress\.js.*$/,'')+'../battle/'; }catch(e){} return '../battle/'; }
function mon(mid){ return MON[+mid]||null; }
function baseOf(mid){ let m=mon(mid), g=0; while(m&&m.evolves_from!=null&&g++<6) m=mon(m.evolves_from); return m?m.id:+mid; }
function lineOf(mid){ const o=[]; let m=mon(baseOf(mid)), g=0; while(m&&g++<6){ o.push(m.id); m=m.evolves_to!=null?mon(m.evolves_to):null; } return o; }
function stageOf(mid){ const m=mon(mid); return m?(m.level||1):1; }
function byOrd(a,b){ return (MORD[a]??1e6)-(MORD[b]??1e6) || a-b; }   // monsters.json の順(新しい番号の順)
function nameOf(mid){ const m=mon(mid); return m?m.name:('#'+mid); }
P.mon=mon; P.baseOf=baseOf; P.lineOf=lineOf; P.stageOf=stageOf; P.nameOf=nameOf; P.img=(mid)=>IMG(mid);

// ---------------------------------------------------------------- レベル
const LV_MAX=99;
function lvRank(lv){ lv=Math.max(1,Math.min(LV_MAX,+lv||1)); return 1+(lv-1)*19/(LV_MAX-1); }   // battle.js と同じ写し(Lv1=ランク1・Lv99=ランク20=+38%)
function rankLv(rank){ return Math.max(1,Math.min(LV_MAX,Math.round(1+((+rank||1)-1)*(LV_MAX-1)/19))); }
function statX(lv){ lv=Math.max(1,Math.min(LV_MAX,+lv||1)); return 1+0.05*(lv-1); }   // 2026-11-17: battle.js の lvRank(1Lv=+5%)と同じ   // 体力・攻撃の倍率
P.lvRank=lvRank; P.rankLv=rankLv; P.statX=statX; P.expNeed=CFG.expNeed; P.LV_MAX=LV_MAX;
function addExp(c, n){ const out={uid:c.uid, mid:c.mid, before:c.lv, exp:0}; if(c.lv>=LV_MAX){ c.exp=0; return out; }
  c.exp=(c.exp||0)+n; out.exp=n; let g=0; while(c.lv<LV_MAX && c.exp>=CFG.expNeed(c.lv) && g++<LV_MAX){ c.exp-=CFG.expNeed(c.lv); c.lv++; } if(c.lv>=LV_MAX) c.exp=0; out.after=c.lv; return out; }

// ---------------------------------------------------------------- セーブ
let SAVE=null, onSave=null, listeners=[], ready=null;
function emit(k,d){ for(const f of listeners) if(f.k===k||f.k==='*') try{ f.fn(d,k); }catch(e){ console.error('progress on',e); } }
P.on=(k,fn)=>{ listeners.push({k,fn}); return ()=>{ listeners=listeners.filter(x=>x.fn!==fn); }; };
function uid(){ return 'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function prog(){ return SAVE&&SAVE[CFG.sub]; }
function newProg(){ return {v:1, gems:0, roster:[], party:[], partyMax:CFG.partyMax, lines:{}, quests:{}, log:[], arc:CFG.arc, pulls:0}; }
// 古いセーブ(party:[{mid,rank}]・box:{base:{rank,stack}}・partner・gems)から作る
// 2026-11-11: retired momonga line becomes the corresponding wind bird form; retain uid/level/experience.
function migrateRetiredLine(sv){ if(!sv) return; const ids={49:1030,1029:1031,51:1032};
  for(const c of (sv.party||[])) if(c&&typeof c==='object'&&ids[c.mid]) c.mid=ids[c.mid];
  if(ids[sv.partner]) sv.partner=ids[sv.partner];
  if(Array.isArray(sv.owned)) sv.owned=[...new Set(sv.owned.map(n=>ids[n]||n))];
  if(sv.box) for(const old in ids) if(sv.box[old]){ const cur=sv.box[ids[old]], prev=sv.box[old]; if(!cur || (+prev.lv||+prev.rank||0)>(+cur.lv||+cur.rank||0)) sv.box[ids[old]]=prev; delete sv.box[old]; }
  const pg=sv[CFG.sub]; if(!pg) return;
  for(const c of (pg.roster||[])) if(ids[c.mid]) c.mid=ids[c.mid];
  for(const key of ['lines','forms']) if(pg[key]) for(const old in ids) if(pg[key][old]){ pg[key][ids[old]]=pg[key][ids[old]]||pg[key][old]; delete pg[key][old]; }
}
function migrate(sv){ const pg=newProg(); const seen=new Set();
  const add=(mid,rank,src)=>{ mid=+mid; if(!mon(mid)||seen.has(mid)) return null; seen.add(mid); if(mon(mid).role==='fusion'){ pg.fusions=pg.fusions||{}; pg.fusions[mid]=1; (P.lastPurged=P.lastPurged||[]).push(mid); return null; }   /* 2026-12-21 融合の子は仲間に入れない(融合の仕方を覚えるだけ) */ const c={uid:uid(), mid, lv:rank!=null?Math.max(1,Math.min(LV_MAX,Math.round(+rank)||CFG.startLv)):CFG.startLv, exp:0, src, t:Date.now()}; pg.roster.push(c); pg.lines[baseOf(mid)]=1; pg.forms=pg.forms||{}; pg.forms[+mid]=1; return c; };   // 古い成長ランク(1〜20)の数をそのままLvに(相棒★5→Lv5)
  for(const p of (sv.party||[])){ const c=add(p.mid, p.rank, 'old'); if(c&&pg.party.length<CFG.partyMax) pg.party.push(c.uid); }
  for(const b in (sv.box||{})){ add(b, (sv.box[b]||{}).rank, 'old'); }
  if(sv.partner&&!seen.has(+sv.partner)){ const c=add(sv.partner, null, 'start'); if(c) pg.party.unshift(c.uid); }
  if(!pg.party.length&&pg.roster.length) pg.party.push(pg.roster[0].uid);
  if(sv.gems) pg.gems=+sv.gems||0;
  pg.migrated=Date.now(); return pg; }
function legacySync(){ const pg=prog(); if(!pg) return; const party=P.party();
  SAVE.party=party.map(c=>({mid:c.mid, rank:Math.round(lvRank(c.lv)), lv:c.lv}));
  const box={}; for(const c of pg.roster){ const b=baseOf(c.mid); if(!box[b]||box[b].lv<c.lv) box[b]={rank:Math.round(lvRank(c.lv)), lv:c.lv}; } SAVE.box=box; SAVE.gems=pg.gems; }
function readLS(){ try{ const s=JSON.parse(localStorage.getItem(CFG.key)); return s&&typeof s==='object'?s:null; }catch(e){ return null; } }
function writeLS(){ try{ const cur=readLS()||{}; if(cur!==SAVE){ cur[CFG.sub]=SAVE[CFG.sub]; cur.party=SAVE.party; cur.box=SAVE.box; cur.gems=SAVE.gems; if(cur.v==null) Object.assign(cur,{v:1,flags:cur.flags||{},unlock:cur.unlock||{evo:false,fusion:false},owned:cur.owned||[]}); localStorage.setItem(CFG.key, JSON.stringify(cur)); } }catch(e){ console.warn('progress save',e); } }
P.save=function(){ if(!SAVE) return; legacySync(); if(onSave) { try{ onSave(SAVE); }catch(e){ console.error(e); } } else writeLS(); emit('change', prog()); };
P.state=()=>prog(); P.saveObj=()=>SAVE;

// init({save, onSave, base, arc, monsters}) → Promise
//   save: フィールドが持っている SAVE(同じ物を渡す。省略=localStorage から読む/無ければ作る) / onSave: フィールドの saveGame(省略=自分で localStorage に書く)
P.init=function(o){ o=o||{}; BASE=o.base||scriptBase(); if(o.arc) CFG.arc=o.arc; onSave=o.onSave||null;
  ready=(o.monsters?Promise.resolve(o.monsters):(root.MonBattle&&root.MonBattle.MID&&Object.keys(root.MonBattle.MID).length?Promise.resolve((root.MonBattle.MONSTERS&&root.MonBattle.MONSTERS.length?root.MonBattle.MONSTERS:Object.values(root.MonBattle.MID)).slice()):fetch(BASE+'data/monsters.json?v=20261227x').then(r=>r.json())))
    .then(list=>{ MON={}; MORD={}; list.forEach((m,i)=>{ MON[m.id]=m; MORD[m.id]=i; });   /* 2026-11-13 ずかんの並び=monsters.json の順 */
      SAVE=o.save||readLS()||{v:1,flags:{},unlock:{evo:false,fusion:false},owned:[],stage:'field'};
      fusionBackup(SAVE); migrateRetiredLine(SAVE); if(!SAVE[CFG.sub]) SAVE[CFG.sub]=migrate(SAVE);
      const pg=SAVE[CFG.sub]; if(!pg.lines) pg.lines={}; if(!pg.quests) pg.quests={}; if(!pg.log) pg.log=[]; if(!pg.partyMax) pg.partyMax=CFG.partyMax; if(!pg.arc) pg.arc=CFG.arc; if(pg.arc==='egypt') pg.arc='china'; if(pg.forms&&pg.forms[1018]) delete pg.forms[1018];   /* 2026-12-16 ユグドランは進化の姿でなく融合の子になった(前に覚えた「進化の仕方」は消す) */   /* 2026-12-16 エジプト編なし: 前のセーブの編を中国へ */
      pg.roster=pg.roster.filter(c=>mon(c.mid)); pg.party=pg.party.filter(u=>pg.roster.some(c=>c.uid===u));
      if(!pg.party.length&&pg.roster.length) pg.party.push(pg.roster[0].uid);
      normalizeLearn(pg); fusionPurge(pg); legacySync(); emit('change',pg); return Promise.all([loadMoves(),loadPairs()]).then(()=>P); });
  return ready; };
// ---------------------------------------------------------------- 技(2026-10-27 Phase B): stats_v2.json の覚える技・moves.json。battle.js が読んでいればそれを使う
let LS={}, MV={}, STV={};
// 2026-11-02 技名の読みがな(moves.json の yomi・battle.js の rubyParts と同じ決まり)
const RB_K=/[\u3400-\u9fff\uf900-\ufaff\u3005\u30060-9\uff10-\uff19]/, RB_S=/[\u3400-\u9fff\uf900-\ufaff\u3005\u30060-9\uff10-\uff19]+|[^\u3400-\u9fff\uf900-\ufaff\u3005\u30060-9\uff10-\uff19]+/g; function rbHira(s){ return String(s).replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)); } function rubyParts(name,yomi,ruby){ name=String(name||''); if(Array.isArray(ruby)&&ruby.map(x=>x[0]).join('')===name) return ruby.map(x=>[String(x[0]),String(x[1]||'')]);   /* 11/03 当て字: moves.json の ruby=[[かたまり,読み],…] があればそれ */ if(!yomi || !RB_K.test(name)) return [[name,'']]; const segs=name.match(RB_S); const m=new RegExp('^'+segs.map(x=>RB_K.test(x)?'(.+?)':rbHira(x).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('')+'$').exec(rbHira(yomi)); if(!m) return [[name,String(yomi)]]; let i=1; return segs.map(x=>RB_K.test(x)?[x,m[i++]]:[x,'']); } function rubyHTML(parts,esc){ /* 11/03 読みが長くても漢字の間を空けない(.rbx/.rbt・CSS の --k 漢字の幅 --w 読みの字数 --L/--R はみ出してよい幅) */ const W=s=>{ let n=0; for(const c of String(s)) n+=c.charCodeAt(0)<0x2000?.55:1; return n; }; const side=(j,d)=>{ const p=parts[j]; if(!p) return d<0?.6:2; if(p[1]) return 0; const q=parts[j+d]; return Math.min(1, W(p[0])*(q&&q[1]?.45:.9)); }; return parts.map(([t,r],i)=>r?'<span class="rbx" style="--k:'+W(t).toFixed(2)+';--w:'+W(r).toFixed(2)+';--L:'+side(i-1,-1).toFixed(2)+';--R:'+side(i+1,1).toFixed(2)+'">'+esc(t)+'<span class="rbt">'+esc(r)+'</span></span>':esc(t)).join(''); }
const rbEsc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function rubyH(name,yomi,ruby){ return rubyHTML(rubyParts(name,yomi,ruby),rbEsc); }
function rubyByName(n){ for(const k in MV){ if(MV[k]&&MV[k].name===n) return rubyH(n,MV[k].yomi,MV[k].ruby); } return rbEsc(n); }
function loadMoves(){ const MB=root.MonBattle;
  if(MB && MB.v2Ready && MB.MOVES2){ MV=MB.MOVES2; for(const id in MB.MID){ const m=MB.MID[id]; if(m._v2){ LS[id]=m._v2; } } return Promise.resolve(); }
  if(typeof fetch!=='function') return Promise.resolve();
  return Promise.all([fetch(BASE+'data/stats_v2.json?v=20261227x').then(r=>r.json()), fetch(BASE+'data/moves.json?v=20261227x').then(r=>r.json())]).then(([st,mv])=>{ LS=st.creatures||{}; MV={}; const M=mv.moves||{}; for(const k in M) MV[k]=Object.assign({id:k},M[k]); }).catch(e=>console.warn('progress 技のデータ',e)); }
// 戦う姿: その編の開始の段まで(持っている姿)
function formFor(c){ return +c.mid;   /* 2026-12-21 オーナー「デフォルトがみんな一段進化してるところからスタートしてるからフォルンとかで良い」: 勝負は どの編でも持っている姿(一段目)から始まる(prepare の player.startBase)。メニュー・技の表も その姿で出す(前=その編の開始の段まで上げた姿) */ let m=mon(c.mid), g=0; const st=P.startStage(); const own=new Set(P.ownedList()); while(m && m.evolves_to!=null && mon(m.evolves_to) && (mon(m.evolves_to).level||1)<=st && own.has(m.evolves_to) && g++<4) m=mon(m.evolves_to); return m?m.id:c.mid; }
function learnAt(mid){ const L=LS[mid]||LS[String(mid)]; return L?(L.learnset||[]).filter(e=>MV[e.move]&&MV[e.move].enabled!==false):[]; }
function movesAt(mid, lv){ const L=LS[mid]||LS[String(mid)]; return dropDom(learnAt(mid).filter(e=>(L&&L.fixed)||(e.lv||1)<=lv).map(e=>MV[e.move])); }
// 下位互換の技は出さない(battle.js の dropDominated と同じ決まり・回数は最大で見る)
function domB(B,A){ if(B===A||B.category!==A.category||B.target!==A.target||B.type!==A.type) return false; if(A.target==='map'||!(A.category==='attack'||A.category==='ailment'||A.category==='debuff')) return false;
  if(!(B.range[0]<=A.range[0]&&B.range[1]>=A.range[1])) return false; if(A.p!==false&&B.p===false) return false; const H=m=>(m.effect&&m.effect.hits)||1;
  if(B.power*H(B)<A.power*H(A)||(B.hit||100)<(A.hit||100)) return false; const ea=A.effect||{}, eb=B.effect||{}; const ch=e=>e.chance==='stage'?0.3:(+e.chance||0);
  if(ea.ail&&(eb.ail!==ea.ail||ch(eb)<ch(ea))) return false; if((ea.drain||0)>(eb.drain||0)||(ea.pierce||0)>(eb.pierce||0)) return false;
  if(!(A.mp>0)&&(B.mp>0)) return false; return true; }
function dropDom(list){ return list.filter((A,i)=>!list.some((B,j)=>domB(B,A)&&!(domB(A,B)&&j>i))); }
function newMovesBetween(mid, a, b){ const L=LS[mid]||LS[String(mid)]; if(!L||L.fixed) return []; return learnAt(mid).filter(e=>(e.lv||1)>a && (e.lv||1)<=b).map(e=>MV[e.move]); }
P.movesOf=(c)=>{ const f=formFor(c); return movesAt(f, c.lv); }; P.formFor=formFor; P.newMovesBetween=newMovesBetween;
P.ready=()=>ready||Promise.reject(new Error('Progress.init を先に'));
P.attachSave=function(sv, fn){ SAVE=sv; onSave=fn||onSave; fusionBackup(SAVE); migrateRetiredLine(SAVE); if(!SAVE[CFG.sub]) SAVE[CFG.sub]=migrate(SAVE); normalizeLearn(SAVE[CFG.sub]); fusionPurge(SAVE[CFG.sub]); comboMig(); legacySync(); emit('change',prog()); };

// ---------------------------------------------------------------- 仲間・パーティ・牧場
P.roster=()=>(prog()?prog().roster.slice():[]);
P.get=(u)=>prog()?prog().roster.find(c=>c.uid===u)||null:null;
P.party=()=>{ const pg=prog(); return pg?pg.party.map(u=>pg.roster.find(c=>c.uid===u)).filter(Boolean):[]; };
P.ranch=()=>{ const pg=prog(); return pg?pg.roster.filter(c=>!pg.party.includes(c.uid)):[]; };
P.partyMax=()=>prog()?prog().partyMax:CFG.partyMax;
P.setPartyMax=(n)=>{ const pg=prog(); if(!pg) return; pg.partyMax=Math.max(1,Math.min(6,+n||CFG.partyMax)); while(pg.party.length>pg.partyMax) pg.party.pop(); P.save(); };
P.unlockLate=()=>{ if(P.partyMax()<CFG.partyMaxLate) P.setPartyMax(CFG.partyMaxLate); };   // 減らさない(前の版で5体にしたセーブはそのまま)
P.followers=()=>P.party().slice(0,CFG.followMax).map(c=>c.mid);   // 画面でついて歩く子(3体まで)
P.leader=()=>P.party()[0]||null;
P.isBossForm=(mid)=>BOSS_FORMS.includes(+mid)||TRUMP_FORMS.includes(+mid);
P.isAncientFusion=(mid)=>ANCIENT_FUSIONS.includes(+mid);
// ---------------------------------------------------------------- 覚える(2026-10-28): 進化の仕方(prog.forms)・融合の仕方(prog.fusions)
function learnForm(mid){ const pg=prog(); if(!pg) return []; pg.forms=pg.forms||{}; const ln=lineOf(mid), i=ln.indexOf(+mid), out=[];   // その姿まで(3段目を覚えたら2段目も)
  for(let j=1;j<=i;j++){ const id=ln[j]; if(stageOf(id)>=2&&!pg.forms[id]){ pg.forms[id]=1; out.push(id); } } return out; }
P.hasLine=(mid)=>{ const pg=prog(); if(!pg) return false; const b=baseOf(mid); return pg.roster.some(c=>baseOf(c.mid)===b); };   // その系統の子(1段目)を持っている
P.knowsForm=(mid)=>{ const pg=prog(); if(!pg||!mon(mid)) return false; if(stageOf(mid)<=1) return P.hasLine(mid); if(lvForm(mid)) return lvFormOk(mid) || (!starterLine(mid) && !!(pg.forms&&pg.forms[+mid])); return !!(pg.forms&&pg.forms[+mid]); };
// 2026-11-19 オーナー「融合も条件をクリアして融合の仕方を覚えてからにしたい。いまは2体あつめたら自動でできる」:
//   融合が解禁(unlock.fusion)されても全部は覚えない。覚えた融合(prog.fusions)だけできる。覚え方 = ①物語の勝負で見せた融合 ②材料の2体の系統をどちらも Lv FUSE_LV まで育てる ③古代テリオンを倒す(今まで通り)
const FUSE_LV=30;   // 2026-11-19 オーナー「融合のレベルが低すぎる。30くらいから」(10→30。ギリシャ編の終わり=22話のころの野生の帯)
P.FUSE_LV=FUSE_LV;
P.knowsFusion=(fid)=>{ const pg=prog(); const m=mon(fid); if(!pg||!m||m.role!=='fusion') return false; return !!(pg.fusions&&pg.fusions[+fid]); };
function fuseLvOk(fid){ const m=mon(fid); if(!m||m.role!=='fusion'||ANCIENT_FUSIONS.includes(+fid)||!Array.isArray(m.recipe)||m.recipe.length!==2) return false; return m.recipe.every(r=>P.hasLine(r)&&lineLv(baseOf(r))>=FUSE_LV); }
P.learnFusion=(fid)=>{ const pg=prog(); if(!pg||!mon(fid)) return false; pg.fusions=pg.fusions||{}; if(pg.fusions[+fid]) return false; pg.fusions[+fid]=1; return true; };
P.fusionLearnCheck=()=>{ return [];   /* 2026-12-06 オーナー「合体攻撃は基本的にジェムでデータを買えるように」: Lvで勝手に覚えるのはやめた(データ商人で買う・落ちているデータを拾う) */ const pg=prog(); if(!pg||!(SAVE&&SAVE.unlock&&SAVE.unlock.fusion)) return []; const out=[]; for(const m of Object.values(MON)) if(isFus(m)&&!(pg.fusions&&pg.fusions[m.id])&&fuseLvOk(m.id)){ P.learnFusion(m.id); out.push(m.id); } return out.sort(byOrd); };   // 今 条件を満たした融合を覚える(覚えた分を返す)
P.monsAll=()=>Object.values(MON); P.fuseSrc=null;   // 2026-12-22 呼ぶ側(greece_town.html の fuseSrcText)が入れる: その融合のテリオンがボスとして出る所の言葉(「〇〇の××に勝つと覚える」)
P.fuseHint=(fid)=>{ const m=mon(fid); if(!m) return ''; if(P.knowsFusion(fid)) return ''; { let t=''; try{ t=typeof P.fuseSrc==='function'?P.fuseSrc(+fid):''; }catch(e){} if(t) return t; } if(ANCIENT_FUSIONS.includes(+fid)) return '古代テリオンの'+m.name+'に勝つと覚える'; if(!(SAVE&&SAVE.unlock&&SAVE.unlock.fusion)) return '物語で融合を知るまで、まだできない';
  return `町の店で、ジェム${CFG.dataPrice}で買える(宝箱から出ることもある)`; };
P.hasForm=(mid)=>{ const m=mon(mid); if(!m) return false; return m.role==='fusion'?P.knowsFusion(mid):P.knowsForm(mid); };
P.fusionKnownList=()=>Object.values(MON).filter(m=>isFus(m)&&P.knowsFusion(m.id)).map(m=>m.id).sort(byOrd);   // 2026-11-13 monsters.json の順(Object.values は id の小さい順になる)
P.formsList=()=>{ const pg=prog(); const o=new Set(pg&&pg.forms?Object.keys(pg.forms).map(Number).filter(id=>mon(id)&&!(lvForm(id)&&starterLine(id))):[]); for(const id of lvLineForms()) if(lvFormOk(id)) o.add(id); return [...o]; };
function lvLineForms(){ const pg=prog(); const bs=new Set(pg?pg.roster.map(c=>baseOf(c.mid)):[]); const o=[]; for(const b of bs) for(const id of lineOf(b)) if(lvForm(id)) o.push(id); return o; }
P.evoLv=(mid)=>lvForm(mid)?evoNeed(mid):null;   // レベルで覚える姿なら その Lv
P.evoHint=(id,cur)=>{ id=+id; const m=mon(id); if(!m) return ''; if(!evoOn()) return '物語で進化を知るまで、まだできない';   // 2026-11-17 オーナー「進化の条件がわからない」: 覚えていない理由を勝負の中で見せる
  if(P.knowsForm&&P.knowsForm(id)) return ''; if(lvForm(id)){ const need=evoNeed(id), b=baseOf(id); return (gateOk(id)?'':'11話の決勝に勝ったあと、')+`Lv${need}で覚える・いまLv${cur||lineLv(b)||1}`; }
  return 'この姿の相手に勝つと覚えることがある'; };
P.evoAvail=()=>{ if(!evoOn()) return []; return lvLineForms().filter(id=>P.knowsForm(id)); };   // 今 進化できる(レベルで覚えた)姿
// その姿を手に入れた(野生のリーダー・生み出す・ボス): 2段目以上 → 進化の仕方を覚える / その系統の子がいなければ1段目の子を1体
function obtain(mid, lv, src){ const out={mid:+mid, forms:[], gave:null}; if(mon(mid)&&mon(mid).role==='fusion'){ if(P.learnFusion(mid)) out.learned=+mid; return out; } if(stageOf(mid)>=2) out.forms=learnForm(mid); if(!P.hasLine(mid)) out.gave=P.add(baseOf(mid), lv, src); return out; }
P.obtain=obtain;
const formTag=(ids)=>'進化の仕方を覚えた：'+ids.map(nameOf).join('・');
function caughtOf(o, p){ const pg=prog(), c=o.gave; const r={isNew:true, p, forms:o.forms.slice(), uid:c?c.uid:null, gaveMid:c?c.mid:null, lv:c?c.lv:null, inParty:!!(c&&pg.party.includes(c.uid))};
  r.tag=o.learned?fuseTag(o.learned):o.forms.length?formTag(o.forms):(c?nameOf(c.mid)+'が仲間になった！':''); if(o.learned) r.learned=o.learned; return r; }
// 古代テリオン・ボスを倒した時(battle.js の recruit から): 融合体 → 融合の仕方 / ボスの姿 → 進化の仕方。bossLearn の確率・覚えるまで何度でも
P.learnBoss=function(lead){ const pg=prog(); const mid=+(lead&&lead.mid); const m=mon(mid); if(!pg||!m) return null; const fus=m.role==='fusion';
  const knew=fus&&!!(pg.fusions&&pg.fusions[mid]);
  if(fus?knew:(P.knowsForm(mid)&&P.hasLine(mid))) return null;
  const p=fus?1:CFG.bossLearn; if(!(Math.random()<p)) return {isNew:false, miss:true, p, tag:'覚えられなかった'};
  if(fus){ pg.fusions=pg.fusions||{}; pg.fusions[mid]=1; return {isNew:true, p, learned:mid, tag:fuseTag(mid)}; }   // 2026-12-21 オーナー「ミノタスは融合でできるやつなのに、パーティにいる。あくまで仲間になるのではなく、融合を覚えるという感じ」: 融合の子は仲間(パーティ・牧場)に入らない。融合の仕方を覚えるだけ(11/21・12/11 の「その姿の子が仲間に入る」は取りやめ)
  return caughtOf(obtain(mid, lead.lv||1, 'boss'), p); };
P.recruitBoss=P.learnBoss;   // 前の名前
// 2026-12-21 オーナー「ミノタスは融合でできるやつなのに、パーティにいる。あくまで仲間になるのではなく、融合を覚えるという感じ」:
//   融合の子(monsters.json の role:'fusion')は、どの道から来ても仲間の記録(roster・パーティ・牧場)に入れない。入れようとしたら その融合の仕方(prog.fusions)を覚えるだけ。
//   前のセーブ: 読みこんだ時に、仲間の記録にいる融合の子を外して融合の仕方に直す(fusionPurge)。直す前のセーブは localStorage の「セーブの鍵＋_bak_fusion_時刻」に残す(fusionBackup・鍵ごとに新しい2つまで)。ほかの子・Lv・ジェム・旗はそのまま
const fuseTag=(mid)=>nameOf(mid)+'の融合を覚えた！'; P.fuseTag=fuseTag;
function hasFusionBody(sv){ if(!sv) return false; const F=id=>{ const m=mon(+id); return !!m&&m.role==='fusion'; }; const pg=sv[CFG.sub];
  if(pg&&Array.isArray(pg.roster)&&pg.roster.some(c=>c&&F(c.mid))) return true; if(pg) return false;   // 新しい形のセーブは roster だけ見る(party・box は roster から作り直した写し)
  if(Array.isArray(sv.party)&&sv.party.some(c=>c&&F(typeof c==='object'?c.mid:c))) return true; if(sv.box&&Object.keys(sv.box).some(F)) return true; return F(sv.partner); }
function fusionBackup(sv){ try{ if(typeof localStorage==='undefined'||!hasFusionBody(sv)) return null; const base=(P.bakKey||CFG.key)+'_bak_fusion_', k=base+Date.now();
    const old=[]; for(let i=0;i<localStorage.length;i++){ const q=localStorage.key(i); if(q&&q.startsWith(base)) old.push(q); } old.sort(); while(old.length>1) localStorage.removeItem(old.shift());
    localStorage.setItem(k, JSON.stringify(sv)); P.lastBackup=k; return k; }catch(e){ console.warn('progress 融合の直しの控え',e&&e.message); return null; } }
function fusionPurge(pg){ if(!pg||!Array.isArray(pg.roster)) return []; const out=[], drop=new Set(); pg.fusions=pg.fusions||{};
  for(const c of pg.roster){ const m=mon(c.mid); if(m&&m.role==='fusion'){ drop.add(c.uid); pg.fusions[+c.mid]=1; if(!out.includes(+c.mid)) out.push(+c.mid); } }
  if(pg.lines) for(const k of Object.keys(pg.lines)){ const m=mon(+k); if(m&&m.role==='fusion') delete pg.lines[k]; }
  if(!drop.size) return out;
  pg.roster=pg.roster.filter(c=>!drop.has(c.uid)); pg.party=(pg.party||[]).filter(u=>!drop.has(u)&&pg.roster.some(c=>c.uid===u)); if(!pg.party.length&&pg.roster.length) pg.party.push(pg.roster[0].uid);
  const L=pg.roster.find(c=>c.uid===pg.party[0]); if(SAVE&&L){ const pm=mon(SAVE.partner); if(!pm||pm.role==='fusion') SAVE.partner=L.mid; } if(SAVE&&Array.isArray(SAVE.grTeam)) SAVE.grTeam=SAVE.grTeam.filter(u=>!drop.has(u));
  pg.fusePurged=(pg.fusePurged||[]).concat(out).filter((x,i,A)=>A.indexOf(x)===i); P.lastPurged=(P.lastPurged||[]).concat(out).filter((x,i,A)=>A.indexOf(x)===i); return out; }
// 2026-12-22 オーナー「融合は覚えた融合だけ。その融合のテリオンをボスとして倒すと覚える」: 前のセーブは、もう倒したボス・もう過ぎた物語の融合を 読みこんだ時に覚える(呼ぶ側が旗から拾った id を渡す)。
//   足す前のセーブは localStorage の「セーブの鍵＋_bak_fuselearn_時刻」に残す(鍵ごとに新しい2つまで)。戻り値=今 新しく覚えた融合
P.learnMigrate=function(ids){ const pg=prog(); if(!pg) return []; pg.fusions=pg.fusions||{}; const add=[...new Set((ids||[]).map(Number))].filter(id=>{ const m=mon(id); return m&&m.role==='fusion'&&!pg.fusions[id]; }).sort(byOrd); if(!add.length) return [];
  try{ if(typeof localStorage!=='undefined'&&SAVE){ const base=(P.bakKey||CFG.key)+'_bak_fuselearn_', old=[]; for(let i=0;i<localStorage.length;i++){ const q=localStorage.key(i); if(q&&q.startsWith(base)) old.push(q); } old.sort(); while(old.length>1) localStorage.removeItem(old.shift()); const k=base+Date.now(); localStorage.setItem(k, JSON.stringify(SAVE)); P.lastLearnBackup=k; } }catch(e){ console.warn('progress 融合を覚える直しの控え',e&&e.message); }
  for(const id of add) pg.fusions[id]=1; pg.fuseLearnMig=(pg.fuseLearnMig||[]).concat(add); P.save(); return add; };
// 材料の2体(どの段でも)から、その組の融合の id(無ければ 0)
P.fusionOf=(a,b)=>{ if(!mon(a)||!mon(b)) return 0; const x=baseOf(a), y=baseOf(b); for(const m of Object.values(MON)){ if(m.role!=='fusion'||!Array.isArray(m.recipe)||m.recipe.length!==2) continue; const r=m.recipe.map(q=>mon(q)?baseOf(q):-1); if((r[0]===x&&r[1]===y)||(r[0]===y&&r[1]===x)) return +m.id; } return 0; };
P.fusionPurge=()=>{ const r=fusionPurge(prog()); if(r.length) P.save(); return r; };
P.bossDone=(mid)=>{ const m=mon(mid); if(!m) return true; return m.role==='fusion'?!!(prog()&&prog().fusions&&prog().fusions[+mid]):(P.knowsForm(mid)&&P.hasLine(mid)); };   // 覚えた(もう再戦しなくてよい)
// 古いセーブ: 2段目・3段目の子 → その進化の仕方を覚える＋その系統の子は1体(1段目・いちばん高いLv)に。融合体の子 → 融合の仕方
function normalizeLearn(pg){ if(!pg||pg.learnV>=1) return; const F={}; for(const k in (pg.forms||{})){ const m=mon(+k); if(m&&m.role!=='fusion'&&stageOf(+k)>=2) F[+k]=1; } pg.forms=F; pg.fusions=pg.fusions||{};
  const groups={}, keepOf={}, drop=new Set();
  for(const c of pg.roster){ const m=mon(c.mid); if(m&&m.role==='fusion'){ pg.fusions[c.mid]=1; drop.add(c.uid); (P.lastPurged=P.lastPurged||[]).push(+c.mid); continue; } if(stageOf(c.mid)>=2) learnForm(c.mid); const b=baseOf(c.mid); (groups[b]=groups[b]||[]).push(c); }
  for(const b in groups){ const g=groups[b]; const best=g.slice().sort((x,y)=>((y.lv||1)-(x.lv||1))||((pg.party.includes(y.uid)?1:0)-(pg.party.includes(x.uid)?1:0)))[0]; best.mid=+b; for(const c of g) if(c!==best){ drop.add(c.uid); keepOf[c.uid]=best.uid; } }
  pg.roster=pg.roster.filter(c=>!drop.has(c.uid)); const np=[]; for(const u of pg.party){ const k=keepOf[u]||u; if(!np.includes(k)&&pg.roster.some(c=>c.uid===k)) np.push(k); } pg.party=np;
  if(!pg.party.length&&pg.roster.length) pg.party.push(pg.roster[0].uid);
  const st=pg.roster.find(c=>c.src==='start'); const sb=st?baseOf(st.mid):(SAVE&&SAVE.partner?baseOf(SAVE.partner):null); if(sb&&STARTERS.includes(sb)){ pg.starter=sb; const ln=lineOf(sb); learnForm(ln[ln.length-1]); }   // 相棒の系統は進化の仕方を知っている(物語で進化する)
  if(SAVE){ const L=pg.party.map(u=>pg.roster.find(c=>c.uid===u)).filter(Boolean)[0]; if(L) SAVE.partner=L.mid; }
  pg.learnV=1; }
P.add=function(mid, lv, src){ const pg=prog(); if(!pg||!mon(mid)) return null; if(mon(mid).role==='fusion'){ P.learnFusion(mid); return null; }   /* 2026-12-21 融合の子は仲間に入れない(融合の仕方を覚えるだけ) */ mid=baseOf(mid); const c={uid:uid(), mid:+mid, lv:Math.max(1,Math.min(LV_MAX,+lv||1)), exp:0, src:src||'', t:Date.now()}; pg.roster.push(c); pg.lines[baseOf(mid)]=1;
  if(pg.party.length<pg.partyMax) pg.party.push(c.uid); return c; };
P.giveStarter=function(mid){ const pg=prog(); if(!pg) return null; const c=P.add(mid, CFG.startLv, 'start'); if(c){ pg.starter=baseOf(mid); const ln=lineOf(mid); learnForm(ln[ln.length-1]); pg.party=pg.party.filter(u=>u!==c.uid); pg.party.unshift(c.uid); SAVE.partner=+mid; P.save(); } return c; };
P.toParty=function(u){ const pg=prog(); const c=P.get(u); if(!pg||!c||pg.party.includes(u)) return false; if(pg.party.length>=pg.partyMax) return false; pg.party.push(u); P.save(); return true; };
P.toRanch=function(u){ const pg=prog(); if(!pg||!pg.party.includes(u)||pg.party.length<=1) return false; pg.party=pg.party.filter(x=>x!==u); P.save(); return true; };
P.swap=function(uParty,uRanch){ const pg=prog(); if(!pg) return false; const i=pg.party.indexOf(uParty); if(i<0||pg.party.includes(uRanch)||!P.get(uRanch)) return false; pg.party[i]=uRanch; P.save(); return true; };
P.setLeader=function(u){ const pg=prog(); if(!pg||!pg.party.includes(u)) return false; pg.party=[u].concat(pg.party.filter(x=>x!==u)); SAVE.partner=P.get(u).mid; P.save(); return true; };
P.release=function(u){ const pg=prog(); if(!pg) return false; if(pg.party.includes(u)&&pg.party.length<=1) return false; pg.roster=pg.roster.filter(c=>c.uid!==u); pg.party=pg.party.filter(x=>x!==u); P.save(); return true; };
// 持っている種類(バトルの進化の判定に渡す): 持っている子(1段目)＋覚えた進化の仕方(物語で進化が解禁されたあと)。2026-10-28
P.evoOn=()=>evoOn();
P.ownedList=function(){ const pg=prog(); const o=new Set(); const evo=evoOn();   /* 2026-11-20 オーナー「トールキッドが謎に進化を覚えない」: 進化の解禁(4話の場面で立つ)が立っていないセーブがあった → 5話より先なら解禁あつかい */ for(const c of (pg?pg.roster:[])) o.add(baseOf(c.mid)); if(evo) for(const id of P.formsList()) o.add(id); if(SAVE&&SAVE.test) for(const id of (SAVE.owned||[])) o.add(+id); return [...o]; };
P.legacyBox=function(){ const box={}; for(const c of P.roster()){ const b=baseOf(c.mid); if(!box[b]||box[b].lv<c.lv) box[b]={rank:Math.round(lvRank(c.lv)), lv:c.lv}; } return box; };
P.battleParty=()=>P.party().map(c=>({mid:c.mid, lv:c.lv, uid:c.uid}));

// ---------------------------------------------------------------- ずかん(2026-10-27): 見た=バトルで出会った姿(その段まで)・もっている=仲間にいる姿。編ごとの数は ARC_POOL の系統の全部の姿
P.markSeen=function(mids, st){ const pg=prog(); if(!pg) return; pg.seen=pg.seen||{}; st=+st||1; for(const mid of mids||[]){ if(!mon(mid)) continue; pg.seen[+mid]=1; const ln=lineOf(mid), i=ln.indexOf(+mid); ln.forEach((id,j)=>{ if(j>i&&stageOf(id)<=st) pg.seen[id]=1; }); } };   // 野生は開始の段まで進化して出るので、その姿も「見た」
P.dex=function(){ const pg=prog(); const seen=(pg&&pg.seen)||{}; const own=new Set(P.roster().map(c=>baseOf(c.mid)).concat(P.formsList())); /* もっている=持っている子(1段目)＋覚えた進化の仕方 */ const ARCJ={greece:'ギリシャ',china:'中国',norse:'北欧'};   /* 2026-12-16 エジプト編なし */
  const rows=ARC_ORDER.map(a=>{ const ids=[]; for(const b of ARC_POOL[a]) for(const id of lineOf(b)) if(!ids.includes(id)) ids.push(id); return {arc:a, name:ARCJ[a], total:ids.length, seen:ids.filter(id=>seen[id]||own.has(id)).length, owned:ids.filter(id=>own.has(id)).length}; });
  const lines=[...new Set(P.roster().map(c=>baseOf(c.mid)))].sort(byOrd);   // 2026-11-13 オーナー「図鑑の並びもふるいまま」: id の順 → monsters.json の順
  return {rows, owned:[...own], lines, fusions:P.fusionKnownList()}; };

// ---------------------------------------------------------------- ジェム
P.gems=()=>prog()?prog().gems:0;
P.addGems=function(n, reason){ const pg=prog(); if(!pg) return 0; n=Math.round(+n||0); if(!n) return pg.gems; pg.gems=Math.max(0,pg.gems+n); pg.log.unshift({t:Date.now(), n, r:reason||''}); pg.log=pg.log.slice(0,30); P.save(); emit('gems',{n,reason,total:pg.gems}); return pg.gems; };
P.quest=function(id, gems){ const pg=prog(); if(!pg||pg.quests[id]) return false; pg.quests[id]=Date.now(); P.addGems(gems, 'quest:'+id); return true; };   // クエスト達成(同じidは1回だけ)
P.buyGems=function(){ const has=listeners.some(f=>f.k==='buy'); emit('buy',{}); return has; };   // 課金(2026-10-27 Square): lib/pay.js が on('buy') で購入の画面を開く。いなければ「じゅんび中」
// 有償ジェム(2026-10-27 Square・サーバーが正本)。lib/pay.js が setPaid({balance(), spend(n, reason)}) を渡す。無ければ有償は0として今までどおり
let PAID=null;
P.setPaid=function(p){ PAID=p||null; if(UI.refresh) UI.refresh(); };
P.paidGems=function(){ try{ const b=PAID&&PAID.balance(); return b==null?null:Math.max(0,+b||0); }catch(e){ return null; } };   // null = まだ分からない(サーバーにつながっていない)
P.totalGems=()=>P.gems()+(P.paidGems()||0);

// ---------------------------------------------------------------- 店(2026-10-30): 肉3種・闘気の水晶をジェムで買う。もちもの=SAVE.items(フィールドの ITEMS と同じ物)
function itemsObj(){ if(!SAVE) return null; if(!SAVE.items||typeof SAVE.items!=='object') SAVE.items={}; return SAVE.items; }
P.items=()=>Object.assign({}, (SAVE&&SAVE.items)||{});
P.itemCount=(k)=>Math.max(0,+(((SAVE&&SAVE.items)||{})[k])||0);
P.shopList=()=>CFG.shop.map(x=>({k:x.k, name:(ITEMJ[x.k]||[x.k])[0], icon:(ITEMJ[x.k]||[0,'potion'])[1], price:x.price, add:x.add||0, have:P.itemCount(x.k), canBuy:P.totalGems()>=x.price}));
P.buyItem=function(k){ const pg=prog(); const x=CFG.shop.find(s=>s.k===k); if(!pg||!x) return {ok:false, why:'nosave'}; if(pg.gems<x.price) return {ok:false, why:'gems'};
  const it=itemsObj(); pg.gems-=x.price; it[k]=(+it[k]||0)+1; pg.log.unshift({t:Date.now(), n:-x.price, r:'shop'}); pg.log=pg.log.slice(0,30); P.save(); emit('gems',{n:-x.price,reason:'shop',total:pg.gems}); emit('shop',{k, have:it[k]}); return {ok:true, k, have:it[k]}; };
// 有償ジェムも使う買い方(2026-10-30): 無料ジェムで足りればそのまま。足りない分だけ PAID.spend(need,'shop')。サーバーが引けた時だけ無料の分も引いて渡す
P.buyItemAsync=async function(k){ const pg=prog(); const x=CFG.shop.find(s=>s.k===k); if(!pg||!x) return {ok:false, why:'nosave'};
  if(pg.gems>=x.price) return P.buyItem(k);
  const need=x.price-pg.gems, paid=P.paidGems(); if(!PAID||paid==null||paid<need) return {ok:false, why:'gems'};
  if(P._shopBusy) return {ok:false, why:'busy'}; P._shopBusy=true;
  try{ const r=await PAID.spend(need,'shop'); if(!r||!r.ok) return {ok:false, why:(r&&r.why)||'paid'};
    const it=itemsObj(); const free=pg.gems; pg.gems=0; if(free) pg.log.unshift({t:Date.now(), n:-free, r:'shop'}); pg.log.unshift({t:Date.now(), n:-need, r:'shop_paid'}); pg.log=pg.log.slice(0,30);
    it[k]=(+it[k]||0)+1; P.save(); emit('gems',{n:-free,reason:'shop',total:pg.gems}); emit('shop',{k, have:it[k]}); return {ok:true, k, have:it[k], paid:need}; }
  finally{ P._shopBusy=false; } };

// ---------------------------------------------------------------- 2026-12-06 融合のデータ(データ商人で買う・道で拾う)
//  オーナー「合体攻撃は基本的にジェムコインでデータを買えるように。ジェムを集めるインセンティブ」「各街でデータ商人が合体攻撃のデータを販売」「たまに合体攻撃のデータを拾う」
//  売る物 = まだ覚えていない融合(古代は除く・材料2体)のうち、材料の系統を1つでも持っている物
P.dataList=()=>{ const pg=prog(); if(!pg) return []; return Object.values(MON).filter(m=>isFus(m)&&!ANCIENT_FUSIONS.includes(+m.id)&&Array.isArray(m.recipe)&&m.recipe.length===2&&m.recipe.every(r=>mon(r))&&!P.knowsFusion(m.id)&&m.recipe.some(r=>P.hasLine(r)))
  .map(m=>m.id).sort(byOrd).map(fid=>{ const m=mon(fid); return {fid, name:m.name, recipe:m.recipe.map(nameOf), both:m.recipe.every(r=>P.hasLine(r)), price:CFG.dataPrice, canBuy:pg.gems>=CFG.dataPrice&&!!(SAVE&&SAVE.unlock&&SAVE.unlock.fusion)}; }).sort((a,b)=>(+b.both)-(+a.both)); };   // 材料を両方持っている物を上に
P.buyFusion=function(fid){ const pg=prog(); if(!pg) return {ok:false, why:'nosave'}; if(!(SAVE&&SAVE.unlock&&SAVE.unlock.fusion)) return {ok:false, why:'lock'}; if(P.knowsFusion(fid)) return {ok:false, why:'have'};
  if(pg.gems<CFG.dataPrice) return {ok:false, why:'gems'}; pg.gems-=CFG.dataPrice; pg.log.unshift({t:Date.now(), n:-CFG.dataPrice, r:'data'}); pg.log=pg.log.slice(0,30); P.learnFusion(fid); P.save(); emit('gems',{n:-CFG.dataPrice,reason:'data',total:pg.gems}); return {ok:true, fid}; };
// ---------------------------------------------------------------- 2027-01-03 合体技のデータ(店で買う・宝箱で拾う)。覚えた合体技(prog.combos)だけ使える。物語の勝負は覚えていなくても使える(greece_town.html が comboKnown を渡さない)・Lv15から の決まりは そのまま
//  前のセーブ: もう使えていた合体技(2系統とも Lv15 以上)は 1回だけ まとめて覚える(comboMig)
let PAIRS=[];
function loadPairs(){ return fetch(BASE+'data/series.json?v=20261226b').then(r=>r.json()).then(d=>{ PAIRS=((d&&d.pairs)||[]).filter(c=>c&&!c.off&&mon(+c.a)&&mon(+c.b)); comboMig(); }).catch(e=>{ PAIRS=[]; console.warn('合体の表が読めない',e&&e.message); }); }
const pairLvOk=c=>{ const L=root.COMBO_LV||15; return [c.a,c.b].every(q=>P.hasLine(+q)&&lineLv(baseOf(+q))>=L); };
function comboMig(){ const pg=prog(); if(!pg||!PAIRS.length||pg.comboV) return; pg.comboV=1; pg.combos=pg.combos||{}; for(const c of PAIRS) if(pairLvOk(c)) pg.combos[c.id]=1; P.save(); }
P.knowsCombo=(id)=>{ const pg=prog(); return !!(pg&&pg.combos&&pg.combos[id]); };
P.comboKnown=()=>{ comboMig(); return PAIRS.length?PAIRS.filter(c=>P.knowsCombo(c.id)).map(c=>c.id):null; };   // null=表が読めない時は 止めない(全部使える)
P.comboList=()=>{ const pg=prog(); if(!pg) return []; comboMig(); return PAIRS.filter(c=>!P.knowsCombo(c.id)&&(P.hasLine(+c.a)||P.hasLine(+c.b))).map(c=>({id:c.id, name:c.name, a:+c.a, b:+c.b, both:P.hasLine(+c.a)&&P.hasLine(+c.b), lvOk:pairLvOk(c), price:CFG.comboPrice, canBuy:pg.gems>=CFG.comboPrice})).sort((x,y)=>(+y.both)-(+x.both)); };
P.learnCombo=(id)=>{ const pg=prog(); if(!pg||P.knowsCombo(id)||!PAIRS.some(c=>c.id===id)) return false; (pg.combos||(pg.combos={}))[id]=1; P.save(); return true; };
P.buyCombo=function(id){ const pg=prog(); if(!pg) return {ok:false, why:'nosave'}; if(!PAIRS.some(c=>c.id===id)) return {ok:false, why:'none'}; if(P.knowsCombo(id)) return {ok:false, why:'have'}; if(pg.gems<CFG.comboPrice) return {ok:false, why:'gems'};
  pg.gems-=CFG.comboPrice; pg.log.unshift({t:Date.now(), n:-CFG.comboPrice, r:'combo'}); pg.log=pg.log.slice(0,30); P.learnCombo(id); emit('gems',{n:-CFG.comboPrice,reason:'combo',total:pg.gems}); return {ok:true, id}; };
P.pickCombo=function(rnd){ const L=P.comboList(), b=L.filter(x=>x.both), A=b.length?b:L; if(!A.length) return null; const q=A[Math.floor((rnd==null?Math.random():rnd)*A.length)]; P.learnCombo(q.id); return q; };   // 宝箱
P.pickFusion=function(rnd){ const L=P.dataList(); if(!L.length) return null; const b=L.filter(x=>x.both), q=(b.length?b:L)[Math.floor((rnd==null?Math.random():rnd)*(b.length?b:L).length)]; P.learnFusion(q.fid); P.save(); return q; };   // 道で拾ったデータ(材料を両方持っている物を先に)
P.addItem=function(k,n){ const it=itemsObj(); if(!it) return 0; it[k]=(+it[k]||0)+(n||1); P.save(); return it[k]; };   // 道で拾った肉
P.useItem=function(k){ const it=itemsObj(); if(!it||!(+it[k]>0)) return false; it[k]=+it[k]-1; P.save(); return true; };   // battle.js が使った時に呼ぶ(opts.useItem)

// ---------------------------------------------------------------- 2027-01-02 1日1回のガチャ・フュージョンボール・人との勝負のジェム
const dayKey=()=>{ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };   // その端末の日付。日付を前にもどしても もう一度は回せない(大きい日付だけ通す)
P.daily={ ready(){ const pg=prog(); return !!pg&&dayKey()>(pg.daily||''); }, odds:()=>CFG.daily.slice(),
  pull(rnd){ const pg=prog(); if(!pg||!this.ready()) return {ok:false}; const L=CFG.daily; let r=(rnd==null?Math.random():rnd)*L.reduce((a,x)=>a+x.w,0), q=L[L.length-1]; for(const x of L){ r-=x.w; if(r<0){ q=x; break; } } pg.daily=dayKey(); P.addGems(q.g,'daily'); return {ok:true, g:q.g, c:q.c}; } };
P.ballCount=()=>P.itemCount('fball');
P.ballGift=function(){ const pg=prog(); if(!pg||pg.ball0||!(SAVE&&SAVE.unlock&&(SAVE.unlock.fusion||SAVE.unlock.fusion1))) return 0; pg.ball0=1; P.addItem('fball',CFG.ballStart); return CFG.ballStart; };   // 融合を知ったら1回だけもらえる(前からのセーブも)
function winGems(res, ctx){ if(!res.rewards||!(res.rewards.gems>0)) return 0; const pg=prog(), k=(ctx.area||'')+'|'+(ctx.foe||'')+'|'+(ctx.enemy||[]).map(e=>e.mid).join(','), t=dayKey(); pg.won=pg.won||{}; if(pg.won[k]===t) return 0; for(const x in pg.won) if(pg.won[x]!==t) delete pg.won[x]; pg.won[k]=t; return res.rewards.gems; }   // 同じ相手からは1日1回(名前＋手持ちで見分ける。「ヴィクター一味」「大会の出場者」は同じ地図に同じ名前で何人もいる)

// ---------------------------------------------------------------- 野生・地方の決まり
P.arc=()=>prog()&&prog().arc||CFG.arc;
P.setArc=(a)=>{ if(a==='egypt') a='china';   /* 2026-12-16 エジプト編なし: エジプトの地図(試作)に入っても編は中国のまま */ if(prog()&&ARC_POOL[a]){ prog().arc=a; if(a==='norse' && prog().partyMax<CFG.partyMaxFinal) P.setPartyMax(CFG.partyMaxFinal); P.save(); } };   // 北欧編に入ったら6体まで(2026-10-27)
P.unlockFinal=()=>P.setPartyMax(CFG.partyMaxFinal);
P.rule=function(area){ const arc=P.arc(); const r=Object.assign({}, ARC_RULE[arc]||ARC_RULE.greece); const a=area&&P.config.areas[area]; if(a){ if(a.lv) r.lv=a.lv; if(a.startStage) r.startStage=a.startStage; if(a.pack) r.pack=a.pack; } return r; };
P.wildLv=function(area){ const [a,b]=P.rule(area).lv; return a+Math.floor(Math.random()*(b-a+1)); };
// 2026-11-18 オーナー「どのマップでも上げたらあかん。最初は苦しい。徐々に上げて、おれがいるところ(白い都)は15〜16」: 野生だけ(人の札は前のまま)マップごとの帯。始まりは元のまま・白い都で15〜16
const WILD_LV_MAP={ oliva_hill:[2,4], oliva_maze:[4,6], arcadia:[5,7], dig:[6,8], facility:[7,9], nafria:[8,10], liongate:[9,11], cloudroad:[10,12], corinth:[11,13], marble:[12,14], delphi:[13,15], athens:[15,16], crete_maze:[16,17], stadium_under:[16,18] };
// 2026-11-18 追記 オーナー「1話というか1面=+1〜1.5」: ギリシャのマップでは今の話数で決める(1話で約2〜4・1話ごとに+1.25・11話で15〜16)。話が無い時(試し等)は上の表
P.storyEp=P.storyEp||null;
P.wildLvW=function(area){ const r=WILD_LV_MAP[area]; if(!r) return P.wildLv(area); let lo=r[0], hi=r[1]; try{ const ep=P.storyEp?+P.storyEp()||0:0; if(ep>0){ const c=1.5+1.25*ep; lo=Math.floor(c); hi=Math.ceil(c+0.5); } }catch(e){} return Math.min(LV_MAX, lo+Math.floor(Math.random()*(hi-lo+1))); };
P.wildEnemy=function(mid, area){ return {mid:+mid, lv:P.wildLvW(area)}; };
P.startStage=(area)=>P.rule(area).startStage||1;
// 野生の群れ(2026-10-27): リーダー=触った子(帯+packLeadLv・leader)+そのマップの野生(pool)から n-1 体(帯のレベル)。n = 編の pack と「自分が盤に出せる数」の小さい方
// 自分が盤に出せる数 = battle.js の packCount と同じ数え方(先頭から・その段の姿のLv合計が 3×段 まで)。battle.js の表は init 前で空のことがあるので自分の表(MON)で数える
function fieldCount(party, st, owned, bud){ const cap=(bud||3)*st; let used=0, n=0; const own=owned?new Set(owned.map(Number)):null;
  for(const p of (party||[])){ let m=mon(p.mid), g=0; while(m&&m.evolves_to!=null&&mon(m.evolves_to)&&(mon(m.evolves_to).level||1)<=st&&(!own||own.has(m.evolves_to))&&g++<4) m=mon(m.evolves_to); const lv=m?(m.level||1):1; if(n>0&&used+lv>cap) continue; used+=lv; n++; } return n; }
// 2026-11-16 オーナー「野生の数制限を直して・連れてる数だけ敵も出る」: 群れの数 = 自分が盤に出せる数(連れている数まで)。編の pack の上限はやめた。
//   4体以上の時は盤の決まりを大きい方へ(SIZE_RULES 7=3体・9=4体・11=5体・13=6体。盤の見た目は 13×9 のまま)
const WILD_SIZE={3:7, 4:9, 5:11, 6:13}, WILD_BUD={7:3, 9:4, 11:5, 13:6};
P.wildSize=function(party){ const n=Math.max(1,Math.min(6,(party||[]).length||1)); return WILD_SIZE[Math.max(3,n)]; };
P.packSize=function(area, party, owned, size){ const st=P.startStage(area); const bud=WILD_BUD[size||P.wildSize(party)]||3; return Math.max(1, fieldCount(party, st, owned, bud)||1); };
// 合体攻撃の組(battle/data/series.json の pairs・地形を変える組は除く)。2026-12-25 オーナー「野生も合体攻撃狙ってきたりしてよ」: 中国編から先の群れ(3体以上)は、その地図の子で組めるなら 2組まで入れる
const WILD_PAIRS=[[1001,70,0],[1001,1011,0],[1022,1045,0],[1033,1039,1],[70,1068,1],[1019,1014,0],[1022,1019,1],[1011,1019,0],[70,1014,1],[1048,16,1],[26,1048,0],[1068,1007,0],[1053,1030,0],[1053,166,1],[1004,1030,0],[1004,1011,1],[1026,178,1],[1026,70,0],[198,1068,0],[1059,1065,0],[1062,1065,0],[1036,1042,0],[1019,1033,0],[1036,1007,0],[178,16,0],[1017,166,1]];   // 3つ目の1=条件がきびしくて なかなか撃てない組(ほかに無い時だけ)
function wildPairIds(lead, ids, n){ const B=id=>+P.baseOf(+id), H=new Map(ids.map(i=>[B(i),i])), have=new Set([B(lead)]), out=[]; const L=WILD_PAIRS.map(q=>[q,q[2]+Math.random()*0.9]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]); let k=0; for(const [a,b] of L){ if(k>=2) break; const need=[a,b].filter(x=>!have.has(x)); if(need.length===0||need.some(x=>!H.has(x))||out.length+need.length>n) continue; for(const x of need){ have.add(x); out.push(H.get(x)); } k++; } return out; }
P.wildPack=function(lead, area, pool, n){ const L=Object.assign({}, lead, {leader:true}); L.lv=Math.min(LV_MAX,(+L.lv||P.wildLvW(area))+CFG.packLeadLv); const out=[L];
  const st=P.startStage(area); const ids=(pool||[]).map(Number).filter(id=>mon(id)&&!BOSS_FORMS.some(b=>lineOf(id).indexOf(b)>=0&&stageOf(b)<=st)); if(n>=3&&P.arc()!=='greece') for(const id of wildPairIds(L.mid,ids,n-1)) out.push({mid:id, lv:P.wildLvW(area), pack:true}); for(let k=out.length;k<n&&ids.length;k++) out.push({mid:ids[Math.floor(Math.random()*ids.length)], lv:P.wildLvW(area), pack:true}); return out; };

// ---------------------------------------------------------------- バトル(battle.js の startBattle に渡す物を作り、結果を反映)
// 倒して仲間(G1): その系統を初めて → 段ごとの確率で仲間に / すでに持っている系統 → 何も起きない(null)
function dragonT(mid){ const m=mon(mid); return !!m && [].concat(m.type||[],m.type2||[]).some(t=>String(t).indexOf('竜')>=0); }
P.recruitable=function(mid){ const m=mon(mid); if(!m) return false; if(P.knowsForm(mid)&&P.hasLine(mid)) return false; return !(BOSS_FORMS.includes(+mid)||TRUMP_FORMS.includes(+mid)||m.role==='fusion'); };   // 肉をあげて意味がある子(仲間になる判定がある子)
P.recruitRoll=function(lead){ if(!mon(lead.mid)) return null; if(P.knowsForm(lead.mid)&&P.hasLine(lead.mid)) return null; if(BOSS_FORMS.includes(+lead.mid)||TRUMP_FORMS.includes(+lead.mid)||mon(lead.mid).role==='fusion') return null;   // 2026-10-28: 1段目=仲間 / 2段目以上=進化の仕方を覚える(系統の子がいなければ1段目の子も)
  const st=stageOf(lead.mid); const m=mon(lead.mid); const ty=[].concat(m.type||[],m.type2||[]); let p;
  if(ty.some(t=>String(t).indexOf('竜')>=0)) p=CFG.recruitDragon;
  else { p=(CFG.recruit[st]!=null?CFG.recruit[st]:0.3)*((CFG.recruitArc||{})[P.arc()]||1); }
  p=Math.max(CFG.recruitMin,Math.min(CFG.recruitMax,p));
  if(+lead.fed>0) p=Math.min(dragonT(lead.mid)?CFG.fedMaxDragon:CFG.fedMax, p+(+lead.fed));   // 2026-10-30 店の肉(足し算・上限80%・竜30%)
  const ok=Math.random()<p;
  if(!ok) return {isNew:false, miss:true, p, tag:st>=2?'覚えられなかった':undefined};
  return caughtOf(obtain(lead.mid, joinLv(lead.lv||1), 'wild'), p); };
// 2026-11-19 オーナー「野生で仲間になるやつのレベルが高すぎる。仲間になったときにこちらのパーティーより大体高い」: 戦う時の Lv はそのまま、仲間になる時は パーティの平均より2低い所まで下げる(相手の Lv より上げない)
function joinLv(lv){ const pt=P.party(); if(!pt.length) return lv; const av=pt.reduce((a,c)=>a+(+c.lv||1),0)/pt.length; return Math.max(1, Math.min(+lv||1, Math.round(av)-2)); }
P.joinLv=joinLv;
// prepare(opt, ctx): startBattle の opts に player / recruit / decorate / startStage を足す。ctx={area, zeroday}
function battleItems(){ const o={}; for(const k of Object.keys(ITEMJ)){ const n=P.itemCount(k); if(n>0) o[k]=n; } return o; }
P.prepare=function(opt, ctx){ opt=opt||{}; ctx=ctx||{}; const pl=opt.player||{};
  const party=P.battleParty(); if(!party.length) throw new Error('progress: パーティが空');
  const bench=P.ranch().map(c=>({mid:c.mid, lv:c.lv, uid:c.uid}));   // 2026-11-21 オーナー「どこでも戦闘時に入れ替えられるように」: 勝負の並べる画面で入れかえる控え
  opt.player=Object.assign({startBase:true}, pl, {party, bench:pl.bench||bench, swap:pl.swap||((a,b)=>P.swap(a,b)), box:P.legacyBox(), owned:pl.owned||P.ownedList(), fusionKnown:pl.fusionKnown||P.fusionKnownList(), rankCap:20, items:battleItems()});   // 盤 v4: 回復の道具はなし。2026-10-30 店の肉・闘気の水晶だけ
  if(opt.startStage==null) opt.startStage=P.startStage(ctx.area);
  opt.noWildForms=TRUMP_FORMS.slice();   // battle.js: 野生・古代テリオン戦では切り札の姿まで上げない
  if((opt.kind||'wild')==='wild' && opt.enemy && Array.isArray(opt.enemy.pack) && opt.enemy.party && opt.enemy.party.length===1){   // 野生の群れ(呼ぶ側が enemy.pack=そのマップの野生の種類 を渡した時)
    const sz=P.wildSize(party); opt.size=sz; const n=P.packSize(ctx.area, party, opt.player.owned, sz); opt.enemy=Object.assign({}, opt.enemy, {party:P.wildPack(opt.enemy.party[0], ctx.area, opt.enemy.pack, n)}); delete opt.enemy.pack; }
  P.markSeen(((opt.enemy&&opt.enemy.party)||[]).map(e=>e.mid), opt.startStage);   // ずかんの「見た」(2026-10-27)
  const zeroday=!!(ctx.zeroday||opt.zeroday||(opt.enemy&&opt.enemy.zeroday));
  const enemy=(opt.enemy&&opt.enemy.party)||[];
  const kind=opt.kind||'wild';
  opt.recruit=(lead)=>P.recruitRoll(lead);
  opt.recruitable=(mid)=>P.recruitable(mid); opt.useItem=(k)=>P.useItem(k);   // 2026-10-30 肉をあげられる子 / 使った道具をセーブから引く
  P.ballGift(); opt.player.items=battleItems(); opt.player.items.fball=P.ballCount(); opt.needBall=true; opt.comboKnown=P.comboKnown();   // 覚えた合体技だけ   // 融合1回にフュージョンボール1個(battle.js)
  opt.decorate=(res)=>P.applyResult(res,{party, enemy, kind, zeroday, area:ctx.area, foe:(opt.enemy&&opt.enemy.name)||''});
  return opt; };
// 結果を反映(decorate から1回だけ呼ばれる)。戻り値=結果画面に足す行
P.applyResult=function(res, ctx){ const rows=[]; const pg=prog(); if(!pg) return rows; res.progress={exp:[], lvup:[], gems:0, recruit:res.caught||null};
  if(res.result!=='win'){ if(res.rewards) res.rewards.gems=0; P.save(); return rows; }
  const stage=(mid)=>stageOf(mid);
  const total=Math.round(ctx.enemy.reduce((s,e)=>s+CFG.expGain(e.lv||1, stage(e.mid), ctx.kind)*(e.pack?CFG.packExp:1),0))||CFG.expGain(1,1,ctx.kind);
  const got=new Set();   // 2026-12-11 EXPをもらった子(下の「勝負に入っていない仲間」と二重にしない)
  const give=(c,n,rest)=>{ got.add(c.uid); const r=addExp(c,n); if(rest) r.rest=1; res.progress.exp.push(r);
    if(!rest) rows.push(`${nameOf(c.mid)}　EXP +${n}`); if(r.after>r.before){ res.progress.lvup.push(r); rows.push(`<span class="lvup">${nameOf(c.mid)}　Lv${r.before} → Lv${r.after}</span>`);
      for(const id of lineOf(c.mid)) if(lvForm(id)&&gateOk(id)){ const need=evoNeed(id); if(evoOn()&&r.before<need&&r.after>=need&&lineLv(baseOf(id))<=r.after&&!(!starterLine(id)&&pg.forms&&pg.forms[id])){ (res.progress.evo||(res.progress.evo=[])).push({from:lineOf(c.mid)[stageOf(id)-2], to:id}); rows.push(`<span class="lvup">${nameOf(lineOf(c.mid)[stageOf(id)-2])}が進化できるようになった！</span>`); } }
      const f=formFor(c); const nw=newMovesBetween(f, r.before, r.after); if(nw.length){ const L={uid:c.uid, mid:f, name:nameOf(f), moves:nw.map(x=>x.name)}; (res.progress.learn||(res.progress.learn=[])).push(L); rows.push(`<span class="lvup">新しい技を覚えた　${nameOf(f)}「${L.moves.map(rubyByName).join('」「')}」</span>`); } 
      { const CL=window.COMBO_LV||15; if(r.before<CL&&r.after>=CL&&PAIRS.some(q=>P.knowsCombo(q.id)&&(+q.a===baseOf(c.mid)||+q.b===baseOf(c.mid)))){ (res.progress.combo||(res.progress.combo=[])).push(c.mid); rows.push(`<span class="lvup">合体技が使えるようになった　${nameOf(formFor(c))}</span>`); } }   /* 2026-11-29 オーナー「覚えたって出ないと分からない」 */
    } };
  (res.party||[]).forEach((p,i)=>{ const ent=ctx.party[i]; const c=ent&&P.get(ent.uid); if(!c) return; give(c, Math.max(1,Math.round(total*(p.out?1:CFG.benchExp)))); });
  // 2026-12-11 オーナー「戦いに出してないやつも経験値30%もらえるようにしてよ。レベル低いやつが後半にでてきたときにレベルの上がりが遅い」: その勝負に入っていない仲間(パーティの残り・ほかの仲間)みんなに、盤に出た子1体ぶんの30%。結果の行は Lv が上がった子だけ(EXP の行は出さない)
  { const n=Math.max(1,Math.round(total*CFG.restExp)); const K0=res.caught&&res.caught.isNew&&res.caught, nw=K0&&(K0.uid||(K0.card&&K0.card.uid)); for(const c of pg.roster.slice()) if(c&&c.uid&&!got.has(c.uid)&&c.uid!==nw) give(c,n,true); }   // この勝負で仲間になった子には配らない
  if(res.progress.learn&&res.progress.learn.length) UI.learnNotice(res.progress.learn);
  if(res.rewards){ if(ctx.kind==='trainer'||ctx.kind==='master'||(ctx.zeroday&&ctx.kind!=='wild')){ const g=winGems(res,ctx); res.rewards.gems=res.progress.gems=g; if(g) P.addGems(g,ctx.zeroday?'zeroday':'trainer'); } else res.rewards.gems=0; }   // 2027-01-02 オーナー「人との勝負に勝ったらコインもらえる」(前はヴィクターだけ・G2)
  const K=res.caught; if(K&&K.isNew){ if(K.forms&&K.forms.length) rows.push(`<span class="lvup">${formTag(K.forms)}</span>`); /* 2026-12-21 融合を覚えた時の字は札(tag)に出る */
    const c=K.uid&&P.get(K.uid); if(c) rows.push(`${nameOf(c.mid)}　Lv${c.lv}　${K.inParty?'仲間':'牧場'}`); }
  else if(K&&K.miss&&K.tag) rows.push(K.tag);
  P.save(); return rows; };
P.battle=async function(opt, ctx){ P.prepare(opt, ctx); const sb=root.startBattle||(root.MonBattle&&root.MonBattle.startBattle); if(!sb) throw new Error('battle.js が読まれていない'); const res=await sb(opt); return res; };

// ---------------------------------------------------------------- テリオン研究所の「テリオンを生み出す」(ガチャ・中の名前は cradle)
P.cradle={
  price:()=>CFG.cradlePrice,
  pool(){ const arc=P.arc(); const ids=[]; for(const a of ARC_ORDER){ for(const id of ARC_POOL[a]) if(mon(id)&&!STARTERS.includes(id)&&!ids.includes(id)) ids.push(id); if(a===arc) break; }
    // 2026-10-28 オーナー「ジェムで2段目以降も集められるように」: 系統の上の段も出る。出せる段は 今の編の開始の段+1 まで(ギリシャ=2段目まで・中国から3段目まで)。段ごとの重み CFG.cradleW
    const maxSt=Math.min(3,(ARC_RULE[arc]&&ARC_RULE[arc].startStage||1)+1), W=CFG.cradleW, rows=[];
    for(const b of ids) for(const id of lineOf(b)){ const st=stageOf(id); if(st<=maxSt&&mon(id)&&!BOSS_FORMS.includes(id)&&!TRUMP_FORMS.includes(id)) rows.push({mid:id, st, w:W[st]||0}); }
    const tot=rows.reduce((a,r)=>a+r.w,0)||1;
    return rows.map(r=>({mid:r.mid, name:nameOf(r.mid), stage:r.st, w:r.w, pct:+(100*r.w/tot).toFixed(1), owned:r.st<=1?P.hasLine(r.mid):P.knowsForm(r.mid), learn:r.st>=2})); },   // learn=2段目以上(出たら進化の仕方を覚える)   // 確率はそのまま画面に出す
  canPull(){ return P.totalGems()>=CFG.cradlePrice && this.pool().length>0; },
  pull(){ const pg=prog(); if(!pg) return {ok:false, why:'nosave'}; const pool=this.pool(); if(!pool.length) return {ok:false, why:'empty'}; if(pg.gems<CFG.cradlePrice) return {ok:false, why:'gems'};
    pg.gems-=CFG.cradlePrice; pg.log.unshift({t:Date.now(), n:-CFG.cradlePrice, r:'cradle'}); return this._roll(pg, pool); },
  // 無料ジェムを先に使い、足りない分だけ有償ジェムをサーバーで引く(2026-10-27)。サーバーが引けた時だけ無料の分も引いて生み出す
  async pullAsync(){ const pg=prog(); if(!pg) return {ok:false, why:'nosave'}; const pool=this.pool(); if(!pool.length) return {ok:false, why:'empty'}; const price=CFG.cradlePrice;
    if(pg.gems>=price) return this.pull();
    const need=price-pg.gems, paid=P.paidGems(); if(!PAID||paid==null||paid<need) return {ok:false, why:'gems'};
    if(this._busy) return {ok:false, why:'busy'}; this._busy=true;
    try{ const r=await PAID.spend(need,'cradle'); if(!r||!r.ok) return {ok:false, why:(r&&r.why)||'paid'};
      const free=pg.gems; pg.gems=0; if(free) pg.log.unshift({t:Date.now(), n:-free, r:'cradle'}); pg.log.unshift({t:Date.now(), n:-need, r:'cradle_paid'});
      return this._roll(pg, pool); } finally{ this._busy=false; } },
  _roll(pg, pool){ pg.pulls=(pg.pulls||0)+1; pg.log=pg.log.slice(0,30);
    let rr=Math.random()*pool.reduce((a,r)=>a+(r.w||1),0), pick=pool[pool.length-1].mid; for(const r of pool){ rr-=(r.w||1); if(rr<0){ pick=r.mid; break; } } const out={ok:true, mid:pick, name:nameOf(pick)};
    const newForm=stageOf(pick)>=2&&!P.knowsForm(pick), newLine=!P.hasLine(pick); out.stage=stageOf(pick);
    if(!newForm&&!newLine){ const b=baseOf(pick); const same=pg.roster.filter(c=>baseOf(c.mid)===b).sort((a,b)=>a.t-b.t)[0]; out.dup=true; out.target=same.uid; out.targetMid=same.mid;
      if(same.lv>=LV_MAX){ pg.gems+=CFG.dupGemsBack; out.gemsBack=CFG.dupGemsBack; } else { const r=addExp(same, CFG.expNeed(same.lv)-(same.exp||0)); out.before=r.before; out.after=r.after; } }   // ダブり=その子が1レベル上がる(Lv99ならジェム75を返す)
    else { const o=obtain(pick, 1, 'cradle'); out.forms=o.forms; if(o.gave){ out.uid=o.gave.uid; out.gaveMid=o.gave.mid; out.lv=o.gave.lv; out.inParty=pg.party.includes(o.gave.uid); } }   // 2段目以上=進化の仕方を覚える(系統の子がいなければ1段目の子も)
    P.save(); emit('cradle', out); return out; }
};

// ---------------------------------------------------------------- UI(子ども向け・ラベルとボタンと数字だけ)
const UI={}; P.ui=UI; let R=null, cur=null, pick=null, pend=null;
const CSS=`
img.ui-ic{display:inline-block;width:1.25em;height:1.25em;vertical-align:-.3em;margin:0 .15em 0 0;object-fit:contain;filter:drop-shadow(0 1px 1px rgba(0,0,0,.35));pointer-events:none}
#pgRoot{position:fixed;inset:0;z-index:8000;pointer-events:none;font-family:"Hiragino Maru Gothic ProN","Hiragino Sans","BIZ UDPGothic","Yu Gothic UI","Meiryo",sans-serif;color:#f4f6ff;-webkit-user-select:none;user-select:none}
#pgRoot *{box-sizing:border-box}
#pgBar{position:absolute;top:calc(env(safe-area-inset-top,0px) + 8px);right:calc(8px + env(safe-area-inset-right,0px));display:flex;gap:6px;pointer-events:auto}
#pgBar button{font-family:inherit;font-weight:800;font-size:14px;line-height:1;padding:9px 12px;border-radius:999px;border:2px solid rgba(255,255,255,.55);background:rgba(20,28,56,.86);color:#fff;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.35)}
#pgBar button.gem{background:rgba(18,58,42,.9);border-color:#4fd47a;color:#c9ffd9}
#pgPanel{position:absolute;inset:0;display:none;pointer-events:auto;background:radial-gradient(ellipse at top,#1a2450,#07091a 70%);overflow:hidden;flex-direction:column}
#pgPanel.on{display:flex}
#pgHead{display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 10px) calc(12px + env(safe-area-inset-right,0px)) 8px calc(12px + env(safe-area-inset-left,0px))}
#pgHead h2{margin:0;font-size:20px;letter-spacing:.08em;color:#ffe9a8;flex:1}
#pgHead .gem{font-weight:800;color:#8ff0b0;font-size:16px}
/* 2026-12-09 オーナー「歩いてる時のメニューの × とタイトルに戻るが押せない」(iPhone の実機): 2つとも画面のいちばん上の段(上から10〜50px)にあった。実機では上のはしの帯(時計・切り欠きのあたり)に入ると押せないので、
   フィールドの「メニュー」ボタンと同じ場所(右下・下から84px＝そこは実機で押せている)へ移す。頭の行は題とジェムの数だけ */
/* 2026-12-13 オーナー「これ全部おかしい」: 縦向きで「タイトルへ」「とじる」が札の数字や名前の上に浮いてかぶっていた → メニューの下の帯(背景つき)に置く。送れる中身はこの帯の上で終わる */
#pgFoot{flex:none;display:flex;justify-content:flex-end;gap:8px;z-index:4;padding:8px calc(12px + env(safe-area-inset-right,0px)) calc(8px + env(safe-area-inset-bottom,0px)) calc(12px + env(safe-area-inset-left,0px));background:#0a0e22;border-top:1px solid rgba(255,255,255,.16)}
#pgFoot button{pointer-events:auto;font-family:inherit;font-weight:800;font-size:15px;line-height:1;min-height:44px;padding:0 18px;border-radius:999px;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;box-shadow:0 3px 10px rgba(0,0,0,.45);transition:transform .16s cubic-bezier(.3,1.6,.5,1),filter .12s ease-out}
#pgFoot #pgClose{border:2px solid var(--ui-main-ln);background:linear-gradient(180deg,var(--ui-main-a),var(--ui-main-b));color:var(--ui-main-tx)}
#pgFoot #pgToTitle{border:2px solid rgba(255,255,255,.5);background:#2c3e66;color:#fff}
/* 2026-12-19 オーナー(iPhone)「メニューから閉じるが押せない」: 縦向きの「とじる」が画面のいちばん下(下から8px＋余白)にあった。iPhone の Safari は、画面の下のはしを押すと隠れていた下の帯が出てくるだけで、押しがページに届かないことがある(上のはしも同じ・12/09)
   → 縦向きは、切り替えの行のすぐ下(上と下のはしから離れた所)に置く。横向きは 12/12 のまま切り替えの行の右。押した指を離した時(pointerup)でも閉じる */
#pgHead{order:-3}#pgTabs{order:-2}#pgFoot{order:-1}#pgBody{order:0}
#pgFoot{border-top:0;border-bottom:1px solid rgba(255,255,255,.16);padding-top:6px;padding-bottom:8px}
#pgFoot button{min-height:48px}
#pgBody{flex:1;overflow:auto;padding:4px calc(12px + env(safe-area-inset-right,0px)) 16px calc(12px + env(safe-area-inset-left,0px));-webkit-overflow-scrolling:touch;min-height:0}
.pgSec{margin:8px 0 4px;font-size:13px;font-weight:800;color:#c9d2ea;letter-spacing:.1em;display:flex;justify-content:space-between}
.pgGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}
.pgCard{position:relative;background:rgba(255,255,255,.08);border:2px solid rgba(255,255,255,.18);border-radius:14px;padding:8px 6px 6px;text-align:center;cursor:pointer;min-height:132px}
.pgCard.on{border-color:#ffd977;background:rgba(255,217,119,.14)}
.pgCard.pend{border-color:#6ad0ff;background:rgba(106,208,255,.14)}
.pgCard img{width:64px;height:64px;object-fit:contain;filter:drop-shadow(0 4px 8px rgba(0,0,0,.5))}
.pgCard .nm{font-size:13px;font-weight:800;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pgCard .lv{font-size:12px;color:#ffd86b;font-weight:800}
.pgCard .bar{height:5px;border-radius:3px;background:rgba(255,255,255,.15);margin:4px 4px 0;overflow:hidden}
.pgCard .bar i{display:block;height:100%;background:#6ad0ff}
.pgCard .ld{position:absolute;top:4px;left:6px;width:14px;height:14px;border-radius:50%;border:3px solid #e8302a}
.pgCard .tg{position:absolute;top:4px;right:6px;font-size:11px;font-weight:800;padding:2px 6px;border-radius:999px;background:#1b2448;border:1px solid rgba(255,217,119,.5);color:#ffe9a8}
.pgAct{display:flex;gap:8px;margin:8px 0}
.pgBtn{font-family:inherit;font-weight:800;font-size:15px;line-height:1.1;transition:transform .16s cubic-bezier(.3,1.6,.5,1),filter .12s ease-out;-webkit-tap-highlight-color:transparent;padding:12px 16px;border-radius:14px;border:2px solid rgba(255,255,255,.5);background:rgba(44,62,102,.9);color:#fff;cursor:pointer;flex:1}
.pgBtn.main{background:linear-gradient(180deg,var(--ui-main-a),var(--ui-main-b));border-color:var(--ui-main-ln);color:var(--ui-main-tx);font-size:18px;padding:16px}
.pgBtn.risk{background:linear-gradient(180deg,var(--ui-risk-a),var(--ui-risk-b));border-color:rgba(255,170,150,.5);color:#fff}
.pgShTab{display:flex;gap:6px;margin:2px 0 8px}.pgShTab button{flex:1;display:flex;align-items:center;justify-content:center;gap:5px;min-height:46px;border-radius:12px;border:2px solid rgba(255,255,255,.18);background:rgba(255,255,255,.07);color:#dfe6fa;font:800 15px/1 inherit;font-family:inherit}.pgShTab button.on{background:#2c3e66;border-color:#ffd977;color:#fff}.pgShTab img.ui-ic{width:22px;height:22px;margin:0}.pgPr{display:flex;flex:none}
.pgShop span{flex:1;display:flex;flex-direction:column;gap:2px}.pgShop small{font-size:12px;color:#9fe0ff;font-weight:800}.pgShop b{min-width:2.6em;text-align:right}.pgBuy{flex:0 0 auto;min-width:96px;padding:10px 12px}.pgBuy:disabled{opacity:.45}
.pgBtn.gem{background:linear-gradient(180deg,var(--ui-main-a),var(--ui-main-b));border-color:var(--ui-main-ln);color:var(--ui-main-tx)}
.pgBtn:disabled{background:var(--ui-off);border-color:rgba(255,255,255,.1);color:var(--ui-off-tx)}
.pgBtn:active:not(:disabled),#pgTabs button:active,#pgFoot button:active,#pgBar button:active{transform:scale(.96);filter:brightness(1.16);transition:transform .07s ease-out,filter .07s ease-out}
.pgBig{text-align:center;padding:10px 0 4px}
.pgBig .n{font-size:44px;font-weight:900;color:#8ff0b0;line-height:1}
.pgBig .u{font-size:14px;color:#c9d2ea;font-weight:800}
.pgOdds{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:6px}
.pgOdds div{background:rgba(255,255,255,.07);border-radius:10px;padding:6px 4px;text-align:center;font-size:12px;font-weight:800}
.pgOdds img{width:48px;height:48px;object-fit:contain;display:block;margin:0 auto}
.pgOdds b{display:block;color:#ffd86b}
.pgOdds .own{color:#8ff0b0;font-size:11px}
#pgHatch{display:none;flex-direction:column;align-items:center;gap:8px;padding:12px}
#pgHatch.on{display:flex}
#pgHatch img{width:min(46vw,200px);aspect-ratio:1;object-fit:contain;filter:drop-shadow(0 10px 20px rgba(0,0,0,.6));animation:pgPop .7s cubic-bezier(.2,.9,.3,1.2) both}
#pgHatch .nm{font-size:22px;font-weight:900}
#pgHatch .tag{display:inline-block;font-size:14px;font-weight:800;padding:4px 14px;border-radius:999px;background:#1b2448;border:1px solid rgba(255,217,119,.5);color:#ffe9a8}
#pgHatch .tag.dup{background:#123a2a;border-color:#4fd47a;color:#b8f5cc}
@keyframes pgPop{from{transform:scale(.3);opacity:0}to{transform:scale(1);opacity:1}}
.pgLog{font-size:13px;font-weight:700;color:#c9d2ea;display:flex;flex-direction:column;gap:4px}
.pgLog div{display:flex;justify-content:space-between;background:rgba(255,255,255,.06);border-radius:8px;padding:6px 10px}
.pgLog .p{color:#8ff0b0}.pgLog .m{color:#ff9a8a}
#pgLearn{position:absolute;left:0;right:0;margin:0 auto;top:calc(env(safe-area-inset-top,0px) + 70px);width:min(92vw,380px);box-sizing:border-box;background:rgba(12,18,44,.95);border:2px solid #ffd977;border-radius:16px;padding:10px 12px;display:none;pointer-events:auto;box-shadow:0 8px 24px rgba(0,0,0,.5);animation:pgPop .4s ease-out both}
#pgLearn .t{font-size:16px;font-weight:900;color:#ffe9a8;letter-spacing:.08em;margin-bottom:6px;text-align:center}
#pgLearn .r{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:800;padding:3px 0}
#pgLearn .r img{width:40px;height:40px;object-fit:contain}
#pgLearn .r span{color:#9fe0ff}
.pgMv{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:8px 10px;margin:8px 0}
.pgMvHd{display:flex;align-items:center;gap:6px;font-size:15px}.pgMvHd span{margin-left:auto;color:#ffd86b;font-weight:800}
.pgSt{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin:6px 0 2px;font-size:12px;line-height:1.3;color:#c9d2ea;text-align:center}
.pgSt b{display:block;font-size:15px;line-height:1.3;margin-top:2px;color:#fff}
.pgTy{display:inline-block;min-width:1.4em;padding:0 .2em;border-radius:5px;font-size:11px;font-weight:900;color:#fff;text-align:center;margin-right:3px;text-shadow:0 1px 1px rgba(0,0,0,.6)}
.pgMvR{display:flex;align-items:center;gap:4px;font-size:13px;padding:4px 0;border-top:1px solid rgba(255,255,255,.07)}
.pgMvR .lvx{min-width:2.6em;font-size:12px;color:#9aa7c4}.pgMvR .sp{margin-left:auto;font-size:12px;color:#c8d4f0;white-space:nowrap}
.pgMvR.lock{opacity:.45}
.rbx{--F:.8;--Fe:clamp(calc(var(--F)*.72),calc((var(--k) + var(--L) + var(--R))/var(--w)),var(--F));--x:calc(var(--w)*var(--Fe) - var(--k));display:inline-block;position:relative;padding-top:calc(var(--F)*1.05em);line-height:1.2;text-indent:0;white-space:nowrap}.rbt{position:absolute;top:calc((var(--F)*1.02 - var(--Fe))*1em/var(--Fe));left:calc(-1em*min(var(--L),max(min(var(--L),var(--x)/2),var(--x) - var(--R)))/var(--Fe));font-size:calc(var(--Fe)*1em);line-height:1;white-space:nowrap;letter-spacing:0;font-weight:700;transform:scaleX(min(1,calc((var(--k) + var(--L) + var(--R))/(var(--w)*var(--Fe)))));transform-origin:0 0;pointer-events:none}
#pgTabs{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;padding:0 calc(6px + env(safe-area-inset-right,0px)) 8px calc(6px + env(safe-area-inset-left,0px))}
#pgTabs button{font-family:inherit;font-weight:800;font-size:12px;line-height:1.1;white-space:nowrap;transition:transform .16s cubic-bezier(.3,1.6,.5,1),filter .12s ease-out;-webkit-tap-highlight-color:transparent;min-height:58px;padding:6px 2px;border-radius:14px;border:2px solid rgba(255,255,255,.22);background:rgba(255,255,255,.07);color:#dfe6ff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;cursor:pointer}
#pgTabs button img.ui-ic{width:26px;height:26px;margin:0}
#pgTabs button.on{background:#2c3e66;border-color:#ffd977;color:#fff}
.pgIn{display:block;width:100%;font:800 20px/1.2 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.12em;text-align:center;padding:12px 10px;border-radius:12px;border:2px solid rgba(255,255,255,.35);background:#fff;color:#1b2448;margin:0 0 8px;-webkit-user-select:text;user-select:text}
.pgIn:focus{outline:0;border-color:#ffd977}
.pgLbl{font-size:12px;font-weight:800;color:#c9d2ea;margin:2px 2px 4px}
.pgCode{font:900 28px/1.2 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.08em;text-align:center;color:#fff;background:#2c3e66;border:2px solid #ffd977;border-radius:14px;padding:14px 6px;margin:0 0 8px;-webkit-user-select:text;user-select:text}
.pgNo{text-align:center;font-size:12px;font-weight:800;color:#8a96b8;margin-top:14px}
/* 2026-12-12 オーナー「横向きでプレイするとき、メニューを閉じるを押せない」: 横向きのスマホ(高さ540px まで)では「とじる」「タイトルへ」が、送れる中身(パーティの札など)のまん中に浮いて重なっていた。
   → 切り替えの行の右の空きへ(送れる中身の外・上から53px より下)。切り替えはそのぶん左へつめる。縦向きは今までどおり右下 */
@media (orientation:landscape) and (max-height:540px){
#pgPanel.pgMenu #pgTabs{padding-right:calc(6px + env(safe-area-inset-right,0px) + 214px)}
#pgPanel.pgMenu #pgFoot{position:absolute;right:calc(12px + env(safe-area-inset-right,0px));top:calc(env(safe-area-inset-top,0px) + 53px);bottom:auto;padding:0;background:none;border:0;pointer-events:none}
#pgPanel.pgMenu #pgBody{padding-bottom:calc(env(safe-area-inset-bottom,0px) + 24px)}
}
#pgConfirm{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(4,6,16,.66);z-index:5;pointer-events:auto}
#pgConfirm.on{display:flex}
#pgConfirm .box{width:min(86vw,340px);box-sizing:border-box;background:rgba(12,18,44,.97);border:2px solid #ffd977;border-radius:18px;padding:18px 14px 8px;text-align:center}
#pgConfirm .q{font-size:17px;font-weight:800;color:#fff;line-height:1.5}
#pgConfirm .pgAct .pgBtn{flex:1}
.pgDet{background:rgba(255,255,255,.07);border:2px solid rgba(255,255,255,.16);border-radius:16px;padding:10px 10px 6px;margin:0 0 10px}
.pgDet.lead{border-color:#ffd977}
.pgDetHd{display:flex;gap:10px;align-items:center}
.pgDetHd img.art{width:76px;height:76px;object-fit:contain;filter:drop-shadow(0 4px 8px rgba(0,0,0,.5));flex:none}
.pgDetHd .in{flex:1;min-width:0}
.pgDetHd .nm{font-size:17px;font-weight:900;display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.pgDetHd .nm img.ui-ic{width:20px;height:20px}
.pgChip{display:inline-block;font-size:12px;font-weight:800;padding:2px 9px;border-radius:999px;background:#1b2448;border:1px solid rgba(255,217,119,.5);color:#ffe9a8}
.pgLvR{display:flex;align-items:center;gap:6px;margin-top:4px;font-size:14px;font-weight:900;color:#ffd86b}
.pgExp{display:flex;align-items:center;gap:6px;font-size:12px;color:#9fe0ff;margin-top:4px;font-weight:800}
.pgExp .bar{flex:1;height:8px;border-radius:4px;background:rgba(255,255,255,.15);overflow:hidden}.pgExp .bar i{display:block;height:100%;background:#6ad0ff}
.pgTer{display:flex;flex-wrap:wrap;align-items:center;gap:4px;font-size:12px;font-weight:800;margin:8px 0 2px}
.pgTer .u{color:#8ff0b0;margin-left:2px}.pgTer .d{color:#ff9a8a;margin-left:8px}
.pgTer img.ui-ic{width:18px;height:18px}
.pgTn{display:inline-block;padding:1px 6px;border-radius:6px;font-size:11px;font-weight:800;color:#fff;text-shadow:0 1px 1px rgba(0,0,0,.5)}
.pgTn.lt{color:#2b2b38;text-shadow:none}
.pgDex{display:grid;grid-template-columns:5.2em 1fr 1fr;gap:6px;align-items:center;font-size:14px;font-weight:800;margin-bottom:6px}
.pgDex .h{font-size:12px;color:#9aa7c4;text-align:center}
.pgDex .c{background:rgba(255,255,255,.07);border-radius:10px;padding:7px 8px;text-align:center}
.pgDex .c b{color:#ffd86b;font-size:16px}
.pgItem{display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.07);border-radius:12px;padding:8px 12px;font-size:15px;font-weight:800;margin-bottom:6px}
.pgItem img.ui-ic{width:32px;height:32px}
.pgItem b{margin-left:auto;color:#ffd86b;font-size:17px}
.pgGrid.sm{grid-template-columns:repeat(auto-fill,minmax(74px,1fr))}
.pgGrid.sm .pgCard{min-height:96px;padding:6px 4px 4px}
.pgGrid.sm .pgCard img{width:52px;height:52px}
.pgPath{display:flex;align-items:center;gap:2px;margin:8px 0 2px;flex-wrap:wrap}
.pgPath .f{display:flex;flex-direction:column;align-items:center;width:90px;font-size:12px;font-weight:800;color:#dfe6ff;text-align:center}
.pgPath .f img{width:44px;height:44px;object-fit:contain;filter:drop-shadow(0 2px 4px rgba(0,0,0,.5))}
.pgPath .f span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:88px}
.pgPath .f.lock img{filter:grayscale(1) brightness(.35)}
.pgPath .f.lock span{color:#6f7a96}
.pgPath .f.cur span{color:#ffd86b}
.pgPath i{font-style:normal;color:#9aa7c4;font-weight:900}
.pgFu{display:flex;align-items:center;gap:4px;background:rgba(255,255,255,.07);border-radius:12px;padding:6px 8px;margin-bottom:6px;font-size:12px;font-weight:800}
.pgFu img{width:40px;height:40px;object-fit:contain}
.pgFu .to{width:56px;height:56px}
.pgFu b{font-size:14px;color:#ffe9a8;margin-left:4px;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pgFu i{font-style:normal;color:#9aa7c4}
.pgDot{display:inline-block;width:9px;height:9px;border-radius:50%;background:#ff4d4d;box-shadow:0 0 0 2px #fff;margin-left:5px;vertical-align:.35em}
.pgGa{position:relative;width:min(64vw,250px);margin:6px auto 2px;--c:#6fc3f0}
.pgGa svg{display:block;width:100%;overflow:visible}
.pgGa .hd{transform-origin:74px 196px}
.pgGa.go .hd{animation:gaH 1s cubic-bezier(.5,0,.4,1) forwards}
.pgGa.go .cp{animation:gaS .5s ease-in-out 2}
.pgGa .bl{position:absolute;left:67%;top:76%;width:15%;aspect-ratio:1;margin:-7.5% 0 0 -7.5%;opacity:0}
.pgGa .bl b,.pgGa .bl i{position:absolute;left:0;right:0;height:50%;display:block}
.pgGa .bl b{top:0;border-radius:99px 99px 0 0/100% 100% 0 0;background:radial-gradient(circle at 35% 45%,#fff 0 9%,transparent 24%),var(--c);border-bottom:2px solid #33405e}
.pgGa .bl i{bottom:0;border-radius:0 0 99px 99px/0 0 100% 100%;background:linear-gradient(#fff,#cfd6e6)}
.pgGa.go .bl{animation:gaD .8s .95s cubic-bezier(.3,.1,.4,1) forwards}
.pgGa.open .bl b{animation:gaT .45s ease-out forwards}.pgGa.open .bl i{animation:gaU .45s ease-out forwards}
.pgGa .gt{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%) scale(.2);opacity:0;white-space:nowrap;font-weight:900;font-size:40px;color:#fff;text-shadow:0 3px 0 #17305a,0 0 20px var(--c);pointer-events:none}
.pgGa .gt b{color:#fff3b8}
.pgGa.open .gt{animation:gaG .6s .15s cubic-bezier(.2,1.6,.4,1) forwards}.pgGa.done .gt{opacity:1;transform:translate(-50%,-50%) scale(1)}
@keyframes gaH{to{transform:rotate(360deg)}}@keyframes gaS{25%{transform:translate(2px,-3px)}75%{transform:translate(-2px,2px)}}
@keyframes gaD{0%{opacity:0;transform:translateY(-60%) scale(.7)}25%{opacity:1}60%{transform:translate(0,10%) scale(1)}100%{opacity:1;transform:translate(-110%,-210%) scale(2.1) rotate(-20deg)}}
@keyframes gaT{to{transform:translate(-60%,-170%) rotate(-50deg);opacity:0}}@keyframes gaU{to{transform:translate(50%,150%) rotate(40deg);opacity:0}}
@keyframes gaG{to{opacity:1;transform:translate(-50%,-50%) scale(1)}}
.pgOdds .lrn{color:#9fe0ff;font-size:11px}
#pgToast{position:absolute;left:50%;bottom:18%;transform:translateX(-50%);background:rgba(10,14,30,.92);border:1px solid rgba(255,217,119,.6);color:#ffe9a8;font-weight:800;font-size:15px;padding:10px 18px;border-radius:999px;display:none;pointer-events:none;white-space:nowrap}
`;
const REASON={shop:'店',shop_paid:'店(有償)',zeroday:'ヴィクター',trainer:'勝負',daily:'ガチャ',cradle:'生み出す',data:'融合のデータ',combo:'合体技のデータ',cradle_paid:'生み出す(有償)',dup:'ダブり',test:'テスト',start:'はじめ'};
function reasonJP(r){ if(!r) return ''; if(/^quest:/.test(r)) return 'クエスト'; return REASON[r]||r; }
function el(tag,cls,html){ const e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; return e; }
UI.mount=function(o){ o=o||{}; if(R) return R; const st=document.createElement('style'); st.textContent=CSS; document.head.appendChild(st);
  R=el('div'); R.id='pgRoot'; R.innerHTML=`<div id="pgBar"><button id="pgBtParty">仲間</button><button id="pgBtCradle">生み出す</button><button id="pgBtGems" class="gem">${ICON('gem')}0</button></div>
  <div id="pgPanel"><div id="pgHead"><h2 id="pgTitle"></h2><span class="gem" id="pgHeadGem"></span></div><div id="pgTabs"></div><div id="pgBody"></div><div id="pgFoot"><button id="pgToTitle" style="display:none">タイトルへ</button><button id="pgClose">とじる</button></div><div id="pgConfirm"><div class="box"><div class="q">セーブして<br>タイトルにもどる？</div><div class="pgAct"><button class="pgBtn" id="pgCfNo">やめる</button><button class="pgBtn main" id="pgCfYes">タイトルへ</button></div></div></div></div><div id="pgToast"></div>`;
  document.body.appendChild(R);
  R.querySelector('#pgBtParty').onclick=()=>UI.open('party'); R.querySelector('#pgBtCradle').onclick=()=>UI.open('cradle'); R.querySelector('#pgBtGems').onclick=()=>UI.open('gems');
  R.querySelector('#pgClose').addEventListener('pointerup',e=>{ if(e.pointerType==='mouse'||Date.now()-(UI._ot||0)<350) return; const r=e.currentTarget.getBoundingClientRect(); if(e.clientX<r.left-8||e.clientX>r.right+8||e.clientY<r.top-8||e.clientY>r.bottom+8) return; UI.close(); });
  R.querySelector('#pgClose').onclick=()=>{ if(Date.now()-(UI._ot||0)<350) return;   /* 「とじる」は「メニュー」と同じ場所。メニューを続けて2回押した時に、開いてすぐ閉じない */ UI.close(); };
  // 2026-11-13 オーナー「タイトル画面に戻るがないな」: メニューの「タイトルへ」→ 確かめる(画面の中の2つのボタン・window.confirm は使わない)→ on('title') の側がセーブしてタイトルを出す
  const cf=R.querySelector('#pgConfirm'); R.querySelector('#pgToTitle').onclick=()=>cf.classList.add('on'); R.querySelector('#pgCfNo').onclick=()=>cf.classList.remove('on');
  R.querySelector('#pgCfYes').onclick=()=>{ cf.classList.remove('on'); UI.close(); emit('title',{}); };
  if(o.bar===false) R.querySelector('#pgBar').style.display='none';
  P.on('change',()=>{ UI.refresh(); }); UI.refresh(); return R; };
const TYC={炎:'#e8503a',水:'#2f86c5',地:'#9c7a3c',風:'#4fa86a',雷:'#d6a915',闇:'#6a4a8c',氷:'#5cc8e0',光:'#f3d65a',竜:'#b15ad6',森:'#5cbf3a'};
const CATL={heal:'回復',cure:'浄化',revive:'蘇生',buff:'強化',debuff:'弱体',move:'移動',ailment:'状態'};
function tyb(t){ return `<span class="pgTy" style="background:${TYC[t]||'#666'}">${t}</span>`; }
function mvTyb(mv){ return [mv.type,mv.type2,mv.type3].filter((t,i,arr)=>t&&arr.indexOf(t)===i).map(tyb).join(''); }   // 2026-10-30 2つ(3つ)のタイプの技はタイプの札を並べる
function rngS(mv){ if(mv.target==='map'||mv.target==='self'||mv.target==='fallen') return ''; const [a,b]=mv.range; const a2=(mv.target==='ally'||mv.target==='ally_all')?0:a; return a2===b?`${b}`:`${a2}-${b}`; }
// 仲間の画面のカード: ステータス(Lv の倍率込み)と 覚えている技・次に覚える技
UI.movesCard=function(c){ const d=el('div','pgMv'); if(!c) return d; const f=formFor(c); const L=LS[f]||LS[String(f)]; const x=statX(c.lv);
  let h=`<div class="pgMvHd">${tyb(mon(f)?mon(f).type:'')}${mon(f)&&mon(f).type2?tyb(mon(f).type2):''}<b>${nameOf(f)}</b><span>Lv${c.lv}</span></div>`;
  if(L) h+=`<div class="pgSt"><span>HP<b>${Math.round(L.hp*x)}</b></span><span>攻撃<b>${Math.round(L.atk*x)}</b></span><span>防御<b>${Math.round(L.def*x)}</b></span><span>素早さ<b>${Math.round(L.spd*x)}</b></span><span>移動<b>${L.mob}</b></span></div>`;
  const all=learnAt(f); const keep=new Set(dropDom(all.map(e=>MV[e.move])).map(m=>m.id)); const gotIds=new Set(movesAt(f,c.lv).map(m=>m.id));
  const got=all.filter(e=>gotIds.has(e.move)), next=all.filter(e=>!(L&&L.fixed)&&(e.lv||1)>c.lv&&keep.has(e.move)).slice(0,3);   // 下位互換の技は出さない
  const row=(e,lock)=>{ const mv=MV[e.move]; return `<div class="pgMvR${lock?' lock':''}"><span class="lvx">${lock?'Lv'+e.lv:''}</span>${mvTyb(mv)}<b>${rubyH(mv.name,mv.yomi,mv.ruby)}</b><span class="sp">${mv.target==='map'?ICON('map'):(mv.target==='area'?ICON('area'):'')}${(mv.category==='attack'||mv.category==='ailment')&&mv.power>0?'威'+mv.power:(CATL[mv.category]||'')}${rngS(mv)?'・'+rngS(mv):''}・${mv.mp>0?mv.mp+'回':'∞'}</span></div>`; };
  h+=`<div class="pgSec"><span>技</span><span>${got.length}</span></div>`+got.map(e=>row(e,false)).join('')+next.map(e=>row(e,true)).join('');
  d.innerHTML=h; return d; };
// レベルアップで覚えた技のお知らせ(フィールドに戻ってから・タップで閉じる)
UI.learnNotice=function(list){ if(typeof document==='undefined') return; if(!R) UI.mount({bar:false}); UI._learnQ=(UI._learnQ||[]).concat(list);
  const show=()=>{ const br=document.getElementById('mbRoot'); if(br && br.style.display!=='none'){ setTimeout(show,300); return; }
    if(typeof window!=='undefined'&&typeof window.grStoryBusy==='function'&&window.grStoryBusy()){ UI._learnQ.length=0; return; }   // 2026-12-14 プレイ係「新しい技を覚えた の窓が、勝負のあとの場面の絵の上に出たまま」: 覚えた技は勝負の結果の画面に出ている。物語の場面が続く時は出さない
    let n=R.querySelector('#pgLearn'); if(!n){ n=el('div'); n.id='pgLearn'; R.appendChild(n); n.onclick=()=>{ n.style.display='none'; }; }
    const q=UI._learnQ.splice(0); if(!q.length) return; n.innerHTML=`<div class="t">新しい技を覚えた</div>`+q.map(L=>`<div class="r"><img src="${IMG(L.mid)}" alt=""><b>${L.name}</b><span>${L.moves.map(m=>'「'+rubyByName(m)+'」').join('')}</span></div>`).join('');
    n.style.display='block'; clearTimeout(UI._lt); UI._lt=setTimeout(()=>{ n.style.display='none'; },5200); emit('learn',q); };
  setTimeout(show,400); };
UI.showBar=(v)=>{ if(R) R.querySelector('#pgBar').style.display=v===false?'none':'flex'; };
UI.toast=function(t){ if(!R) return; const e=R.querySelector('#pgToast'); e.textContent=t; e.style.display='block'; clearTimeout(UI._tt); UI._tt=setTimeout(()=>e.style.display='none',1600); };
UI.refresh=function(){ if(!R) return; R.querySelector('#pgBtGems').innerHTML=ICON('gem')+(+P.totalGems()||0); R.querySelector('#pgHeadGem').innerHTML=ICON('gem')+(+P.totalGems()||0); if(cur) UI.render(); };   // 無料+有償
let tab='party'; UI.opts={};
UI.open=function(k,o){ if(!R) UI.mount(); o=o||{}; if(k==='party'){ k='menu'; o.tab=o.tab||'party'; } else if(k==='gems'){ k='menu'; o.tab=o.tab||'items'; }   // 2026-10-27: 仲間・牧場・ジェムは1つのメニュー(タブ)に
  if(k==='menu'){ tab=o.tab||tab||'party'; UI.opts=o; } cur=k; pick=null; pend=null; UI._hatch=null; if(k==='shop') UI._sh='item'; if(k==='data') UI._sh='fuse'; if(!R.querySelector('#pgPanel').classList.contains('on')) UI._ot=Date.now(); R.querySelector('#pgPanel').classList.add('on'); R.querySelector('#pgBar').style.visibility='hidden'; UI.render(); emit('ui',{open:k}); };
UI.close=function(){ if(!R) return; cur=null; R.querySelector('#pgConfirm').classList.remove('on'); R.querySelector('#pgPanel').classList.remove('on'); R.querySelector('#pgBar').style.visibility=''; emit('ui',{open:null}); };
UI.isOpen=()=>!!cur; UI.tab=()=>cur==='menu'?tab:null;
function card(c, opts){ const d=el('div','pgCard'+(opts.on?' on':'')+(opts.pend?' pend':'')); const need=CFG.expNeed(c.lv); const pct=c.lv>=LV_MAX?100:Math.min(100,Math.round(100*(c.exp||0)/need));
  d.innerHTML=`${opts.leader?'<i class="ld"></i>':''}${opts.tag?`<span class="tg">${opts.tag}</span>`:''}<img src="${IMG(c.mid)}" alt=""><div class="nm">${nameOf(c.mid)}</div><div class="lv">Lv${c.lv}</div><div class="bar"><i style="width:${pct}%"></i></div>`; d.dataset.uid=c.uid; return d; }
// メニュー(2026-10-27 オーナー「ステータスとかパーティーの情報みれるタブのような画面欲しいな」): パーティ・牧場・ずかん・もちもの。ラベル・アイコン・数字だけ
// 2026-11-16 オーナー「課金システムはいらない」: ジェムを買う・有償ジェムの表示をはずした(lib/pay.js は引き継ぎだけに使う)
const TABS=[['party','パーティ','ally'],['dex','ずかん','evolve'],['fuse','融合','fuse'],['items','もちもの','potion'],['daily','ガチャ','gem'],['move','引き継ぎ','move']];   // 2026-10-31 引き継ぎ(機種を変えた時・lib/pay.js の TherionPay.transfer)
const ITEMJ={meat1:['ふつうの肉','meat1'], meat2:['上等な肉','meat2'], meat3:['特上の肉','meat3'], ki:['闘気の水晶','kicrystal'], fball:['フュージョンボール','fball']};   // 2026-10-29 盤 v4: 回復の水筒・おやつの材料・〇〇のおやつはなくした(古いセーブに残っていても出さない)。2026-10-30 店の肉・闘気の水晶
function terrInfo(){ const MB=root.MonBattle; return MB&&MB.TYPE_TERR&&MB.BRIEF?{TT:MB.TYPE_TERR, J:MB.BRIEF.TERR_JP, H:MB.BRIEF.TERR_HEX, X:Math.round((MB.BRIEF.TERR_X||0.3)*100)}:null; }
function tnB(t,I){ const h=I.H[t]; const hx=h!=null?'#'+(h>>>0&0xffffff).toString(16).padStart(6,'0'):'#777'; const lt=h!=null&&(((h>>16)&255)*0.299+((h>>8)&255)*0.587+(h&255)*0.114)>150; return `<span class="pgTn${lt?' lt':''}" style="background:${hx}">${I.J[t]||t}</span>`; }
function canSwap(){ if(UI.opts&&UI.opts.canSwap===false){ UI.toast('入れかえは街の中で'); return false; } return true; }
// 1体ぶんの詳しい札: 絵・名前・タイプ・段・Lv と EXP・ステータス(Lv の倍率込み)・地形の得意/苦手・覚えている技(下位互換は出さない)・次に覚える技
// 進化の道すじ(1段目 › 2段目 › 3段目): 覚えていない姿は暗く
function pathHtml(mid, cur){ const ln=lineOf(mid); if(ln.length<2) return ''; return `<div class="pgPath">`+ln.map((id,i)=>`${i?'<i>›</i>':''}<div class="f${P.knowsForm(id)?'':' lock'}${id===cur?' cur':''}" data-mid="${id}"><img src="${IMG(id)}" alt=""><span>${nameOf(id)}</span></div>`).join('')+`</div>`; }
function fuseRow(fid){ const m=mon(fid)||{}; const mats=m.recipe3||m.recipe||m.fusion_from||[]; return `<div class="pgFu" data-fid="${fid}">`+mats.map((id,i)=>`${i?'<i>＋</i>':''}<img src="${IMG(id)}" alt="" title="${nameOf(id)}">`).join('')+`<i>→</i><img class="to" src="${IMG(fid)}" alt=""><b>${nameOf(fid)}</b></div>`; }
UI.pathHtml=pathHtml; UI.fuseRow=fuseRow;
UI.detail=function(c, o){ o=o||{}; const d=el('div','pgDet'+(o.leader?' lead':'')); if(!c) return d; const f=formFor(c); const m=mon(f)||{}; const L=LS[f]||LS[String(f)]; const x=statX(c.lv);
  const need=CFG.expNeed(c.lv), ex=c.lv>=LV_MAX?need:Math.min(need,c.exp||0), pct=Math.round(100*ex/need);
  let h=`<div class="pgDetHd"><img class="art" src="${IMG(f)}" alt=""><div class="in"><div class="nm">${o.leader?ICON('leader'):''}${nameOf(f)} ${tyb(m.type||'')}${m.type2?tyb(m.type2):''}</div>
    <div class="pgLvR"><span>Lv ${c.lv}</span><span class="pgChip">${stageOf(f)}段</span></div>
    <div class="pgExp"><span>EXP</span><span class="bar"><i style="width:${pct}%"></i></span><span>${c.lv>=LV_MAX?'MAX':ex+'/'+need}</span></div></div></div>`+pathHtml(c.mid, f);
  if(L) h+=`<div class="pgSt"><span>HP<b>${Math.round(L.hp*x)}</b></span><span>攻撃<b>${Math.round(L.atk*x)}</b></span><span>防御<b>${Math.round(L.def*x)}</b></span><span>素早さ<b>${Math.round(L.spd*x)}</b></span><span>機動<b>${L.mob}</b></span></div>`;
  const I=terrInfo(); if(I){ const tys=[m.type,m.type2].filter(t=>t&&I.TT[t]); const up=[], dn=[]; for(const t of tys){ for(const k of I.TT[t].up) if(!up.includes(k)) up.push(k); for(const k of I.TT[t].dn) if(!dn.includes(k)) dn.push(k); }
    if(tys.length) h+=`<div class="pgTer">${ICON('terrain')}<span class="u">+${I.X}%</span>${up.map(t=>tnB(t,I)).join('')}<span class="d">−${I.X}%</span>${dn.map(t=>tnB(t,I)).join('')}</div>`; }
  const all=learnAt(f); const keep=new Set(dropDom(all.map(e=>MV[e.move])).map(q=>q.id)); const gotIds=new Set(movesAt(f,c.lv).map(q=>q.id));
  const got=all.filter(e=>gotIds.has(e.move)), next=all.filter(e=>!(L&&L.fixed)&&(e.lv||1)>c.lv&&keep.has(e.move)).slice(0,2);
  const row=(e,lock)=>{ const mv=MV[e.move]; const pw=(mv.category==='attack'||mv.category==='ailment')&&mv.power>0?'威力'+mv.power:(CATL[mv.category]||''); const rg=rngS(mv);
    return `<div class="pgMvR${lock?' lock':''}"><span class="lvx">${lock?'Lv'+e.lv:''}</span>${mvTyb(mv)}<b>${rubyH(mv.name,mv.yomi,mv.ruby)}</b><span class="sp">${mv.target==='map'?ICON('map'):(mv.target==='area'?ICON('area'):'')}${pw}${rg?'・射程'+rg:''}・${mv.mp>0?mv.mp+'回':'∞'}</span></div>`; };
  h+=`<div class="pgSec"><span>技</span><span>${got.length}</span></div>`+got.map(e=>row(e,false)).join('')+next.map(e=>row(e,true)).join('');
  d.innerHTML=h; return d; };
// 引き継ぎ(2026-10-31): この機種から=合言葉(4〜8けたの数字)を決めてコードを出す / ほかの機種から=コードと合言葉で受け取る(この機種のセーブは上書き → 読み直す)
const XERR={wrong_passcode:'合言葉がちがう', no_code:'コードが見つからない', bad_code:'コードがちがう', bad_passcode:'合言葉は4〜8けたの数字', here_has_paid:'この機種に有償ジェムがあります', rate_limited:'しばらくしてから', off:'準備中', net:'通信エラー', storage:'保存できませんでした'};
function xMsg(r){ if(r.why==='wrong_passcode') return r.locked?'コードが消えました':`合言葉がちがう（のこり${r.left}回）`; return XERR[r.why]||XERR.net; }
function hm(t){ const d=new Date(t); return isNaN(d)?'':`${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; }
function moveTab(B){ const T=root.TherionPay&&root.TherionPay.transfer; const X=UI._xf||(UI._xf={pass:'', code:'', rpass:'', sure:false, busy:false});
  if(!T){ B.appendChild(el('div','pgItem','<span>準備中</span>')); return; }
  const inp=(k,ph,num,max)=>{ const i=el('input','pgIn'); i.value=X[k]; i.placeholder=ph; i.maxLength=max; i.autocomplete='off'; i.spellcheck=false; if(num){ i.inputMode='numeric'; i.pattern='[0-9]*'; } else { i.autocapitalize='characters'; }
    i.oninput=()=>{ X[k]=num?i.value.replace(/\D/g,''):i.value.toUpperCase(); if(i.value!==X[k]) i.value=X[k]; if(k!=='pass'&&X.sure){ X.sure=false; const g=B.querySelector('#pgXGet'); if(g) g.textContent='受け取る'; } }; return i; };
  const passOk=(s)=>/^\d{4,8}$/.test(s);
  // この機種から
  B.appendChild(el('div','pgSec','<span>この機種から</span>'));
  const iss=T.issued();
  if(iss){ B.appendChild(el('div','pgCode',iss.code)); B.appendChild(el('div','pgItem',`${ICON('hint')}<span>期限</span><b>${hm(iss.exp)}</b>`));
    const a=el('div','pgAct'); const bx=el('button','pgBtn','とりけす'); bx.onclick=async()=>{ if(X.busy) return; X.busy=true; bx.disabled=true; const r=await T.cancel(); X.busy=false; if(!r.ok) UI.toast(xMsg(r)); UI.render(); }; a.appendChild(bx); B.appendChild(a); }
  else { B.appendChild(el('div','pgLbl','合言葉')); B.appendChild(inp('pass','0000',true,8));
    const a=el('div','pgAct'); const b=el('button','pgBtn','コードを出す'); b.id='pgXIssue';
    b.onclick=async()=>{ if(X.busy) return; if(!passOk(X.pass)){ UI.toast(XERR.bad_passcode); return; } X.busy=true; b.disabled=true; const r=await T.issue(X.pass); X.busy=false; if(!r.ok){ b.disabled=false; UI.toast(xMsg(r)); return; } X.pass=''; UI.render(); };
    a.appendChild(b); B.appendChild(a); }
  // ほかの機種から
  B.appendChild(el('div','pgSec','<span>ほかの機種から</span>'));
  B.appendChild(el('div','pgLbl','コード')); B.appendChild(inp('code','XXXX-XXXX-XXXX',false,16));
  B.appendChild(el('div','pgLbl','合言葉')); B.appendChild(inp('rpass','0000',true,8));
  const a2=el('div','pgAct'); const g=el('button','pgBtn'+(X.sure?' risk':''),X.sure?'上書きして受け取る':'受け取る'); g.id='pgXGet'; if(X.sure){ g.style.flex='2.4'; g.style.whiteSpace='nowrap'; g.style.fontSize='16px'; }
  g.onclick=async()=>{ if(X.busy) return; if(X.code.replace(/[\s-]/g,'').length!==12){ UI.toast(XERR.bad_code); return; } if(!passOk(X.rpass)){ UI.toast(XERR.bad_passcode); return; }
    if(!X.sure){ X.sure=true; UI.render(); return; }   // 2回押し: この機種のセーブは上書きされる
    X.busy=true; g.disabled=true; const r=await T.redeem(X.code, X.rpass); X.busy=false;
    if(!r.ok){ X.sure=false; UI.toast(xMsg(r)); UI.render(); return; }
    UI.toast('受け取りました'); setTimeout(()=>T.reload(), 900); };
  a2.appendChild(g); if(X.sure){ const n=el('button','pgBtn','やめる'); n.onclick=()=>{ X.sure=false; UI.render(); }; a2.appendChild(n); } B.appendChild(a2);
  const no=T.deviceNo(); if(no) B.appendChild(el('div','pgNo','番号 '+no));
}

// ガチャ(1日1回): まるい機械・ハンドルを回す→カプセルが落ちて開く
let DY=null;
function dailyTab(B){ const rdy=P.daily.ready(); if(rdy) DY=null; const L=P.daily.odds(), w=el('div','pgGa'+(DY?' done':'')); const caps=[]; for(let i=0;i<17;i++){ const c=L[(i*3+1)%L.length].c, row=i<6?0:i<12?1:2, k=row===0?i:row===1?i-6:i-12, x=100+(k-(row<2?2.5:2))*21+(row===1?6:0), y=137-row*18; caps.push(`<g class="cp" style="animation-delay:${(i%5)*0.05}s"><circle cx="${x}" cy="${y}" r="11" fill="#fdfdff"/><path d="M${x-11} ${y}a11 11 0 0 1 22 0z" fill="${c}"/><path d="M${x-11} ${y}h22" stroke="#33405e" stroke-width="1.4"/><ellipse cx="${x-4}" cy="${y-5}" rx="3" ry="2" fill="#fff" opacity=".8"/></g>`); }
  w.innerHTML=`<svg viewBox="0 0 200 262" aria-hidden="true"><defs><linearGradient id="gaB" x1="0" x2="1"><stop offset="0" stop-color="#b8281f"/><stop offset=".28" stop-color="#ff6a50"/><stop offset=".6" stop-color="#e0402f"/><stop offset="1" stop-color="#8e1a16"/></linearGradient><radialGradient id="gaG" cx=".35" cy=".28"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".4" stop-color="#cfeaff" stop-opacity=".22"/><stop offset="1" stop-color="#8fc8f0" stop-opacity=".34"/></radialGradient><linearGradient id="gaY" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffe9a0"/><stop offset=".5" stop-color="#e6aa35"/><stop offset="1" stop-color="#a86f14"/></linearGradient></defs>
    <ellipse cx="100" cy="253" rx="74" ry="8" fill="#000" opacity=".35"/><circle cx="100" cy="88" r="74" fill="#16345a"/><clipPath id="gaC"><circle cx="100" cy="88" r="72"/></clipPath><g clip-path="url(#gaC)">${caps.join('')}</g><circle cx="100" cy="88" r="74" fill="url(#gaG)"/><path d="M44 52q14-26 42-34" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".75"/>
    <path d="M62 20q38-22 76 0l-6 12H68z" fill="url(#gaB)"/><circle cx="100" cy="7" r="7" fill="url(#gaY)"/><path d="M34 150h132l10 92q0 10-10 10H34q-10 0-10-10z" fill="url(#gaB)"/><rect x="28" y="143" width="144" height="13" rx="6" fill="url(#gaY)"/><rect x="24" y="240" width="152" height="12" rx="6" fill="url(#gaY)"/>
    <circle cx="74" cy="196" r="25" fill="url(#gaY)"/><circle cx="74" cy="196" r="20" fill="#fff6dc"/><g class="hd"><rect x="54" y="190" width="40" height="12" rx="6" fill="url(#gaB)"/><circle cx="74" cy="196" r="7" fill="url(#gaY)"/></g><rect x="112" y="176" width="44" height="48" rx="12" fill="#3a0d0c"/><rect x="112" y="176" width="44" height="48" rx="12" fill="none" stroke="url(#gaY)" stroke-width="4"/></svg><div class="bl"><b></b><i></i></div><div class="gt"></div>`;
  const b=el('button','pgBtn main',rdy?'ガチャを回す':(DY?'またあした':'きょうは回した')); b.disabled=!rdy; b.id='pgDaily'; const show=()=>{ w.querySelector('.gt').innerHTML=`${ICON('gem')}<b>+${DY.g}</b>`; w.style.setProperty('--c',DY.c); }; if(DY) show();
  b.onclick=()=>{ if(b.disabled) return; b.disabled=true; w.classList.remove('done'); w.classList.add('go'); const r0=L[0]; w.style.setProperty('--c',r0.c); const hold=UI.refresh; UI.refresh=()=>{}; let r; try{ r=P.daily.pull(); }finally{ UI.refresh=hold; } if(!r.ok){ UI.render(); return; } DY=r; w.style.setProperty('--c',r.c); setTimeout(()=>{ if(cur==='menu'&&tab==='daily'){ show(); w.classList.add('open'); } },1750); setTimeout(()=>{ UI.refresh(); },3100); };
  B.appendChild(w); const a=el('div','pgAct'); a.style.justifyContent='center'; a.appendChild(b); B.appendChild(a); B.appendChild(el('div','pgSec','<span>でるジェム</span>')); const o=el('div','pgOdds'); for(const x of L) o.appendChild(el('div','',`${ICON('gem')}${x.g}<b>${x.w}%</b>`)); B.appendChild(o); }
function shopCombo(B){ const L=P.comboList(); if(!L.length) B.appendChild(el('div','pgItem',PAIRS.length?'<span>いま売れるデータはない。仲間をふやしたら、また来てくれ。</span>':'<span>通信エラー</span>'));
    for(const x of L){ const im=q=>`<img src="${IMG(q)}" alt="" style="width:34px;height:34px;object-fit:contain">`; const d=el('div','pgItem pgShop',`<i class="pgPr">${im(x.a)}${im(x.b)}</i><span>${x.name}<small>${nameOf(x.a)}＋${nameOf(x.b)}${x.both?(x.lvOk?'':'　Lv'+(root.COMBO_LV||15)+'から'):'　(仲間が1体たりない)'}</small></span>`);
      const b=el('button','pgBtn gem pgBuy',`${ICON('gem')}${x.price}`); b.disabled=!x.canBuy; b.dataset.c=x.id;
      b.onclick=()=>{ if(b.disabled) return; b.disabled=true; const r=P.buyCombo(x.id); UI.toast(r.ok?`合体技「${x.name}」を覚えた！`:(r.why==='gems'?'ジェムがたりない':'買えない')); UI.render(); };
      d.appendChild(b); B.appendChild(d); } }
function shopFuse(B){ const lock=!(SAVE&&SAVE.unlock&&SAVE.unlock.fusion);   // 2026-12-06 融合のデータを売る
    B.appendChild(el('div','pgSec',`<span>融合のデータ</span><span>${ICON('gem')}${CFG.dataPrice}</span>`));
    if(lock) B.appendChild(el('div','pgItem','<span>融合を、物語でまだ知らない。……知ったら、また来てくれ。</span>'));
    const L=P.dataList(); if(!L.length) B.appendChild(el('div','pgItem','<span>いま売れるデータはない。仲間をふやしたら、また来てくれ。</span>'));
    for(const x of L){ const d=el('div','pgItem pgShop',`<img src="${IMG(x.fid)}" alt="" style="width:40px;height:40px;object-fit:contain"><span>${x.name}<small>${x.recipe.join('＋')}${x.both?'':'　(材料が1つたりない)'}</small></span>`);
      const b=el('button','pgBtn gem pgBuy',`${ICON('gem')}${x.price}`); b.disabled=!x.canBuy;
      b.onclick=()=>{ if(b.disabled) return; b.disabled=true; const r=P.buyFusion(x.fid); if(!r.ok){ UI.toast(r.why==='gems'?'ジェムがたりない':(r.why==='lock'?'まだ融合を知らない':'買えない')); UI.render(); return; } UI.toast(`${x.name}の融合を覚えた！`); UI.render(); };
      d.appendChild(b); B.appendChild(d); } }
UI.render=function(){ const B=R.querySelector('#pgBody'); B.innerHTML=''; const T=R.querySelector('#pgTitle'); const TB=R.querySelector('#pgTabs');
  TB.style.display=cur==='menu'?'grid':'none'; R.querySelector('#pgPanel').classList.toggle('pgMenu',cur==='menu');   /* 2026-12-12 横向きの並べ方(切り替えの行がある時だけ)の印 */ R.querySelector('#pgToTitle').style.display=cur==='menu'&&listeners.some(f=>f.k==='title')?'':'none';   // タイトルへ(on('title') がある時だけ)
  if(cur==='menu'){ T.textContent='メニュー'; TB.innerHTML=TABS.map(([k,n,ic])=>`<button data-t="${k}" class="${k===tab?'on':''}">${ICON(ic)}${n}${k==='daily'&&P.daily.ready()?'<i class="pgDot"></i>':''}</button>`).join('');
    TB.querySelectorAll('button').forEach(b=>b.onclick=()=>{ tab=b.dataset.t; pick=null; pend=null; UI.render(); B.scrollTop=0; emit('ui',{open:'menu',tab}); });
    const party=P.party(), ranch=P.ranch(), max=P.partyMax();
    if(tab==='ranch') tab='party';   // 2026-11-21 オーナー「牧場システムはなくていい」: 持っている子は全部パーティのタブの「ほかの仲間」に
    if(tab==='party'&&!pend){ B.appendChild(el('div','pgSec',`<span>パーティ</span><span>${party.length} / ${max}</span>`));
      party.forEach((c,i)=>{ const d=UI.detail(c,{leader:i===0}); const a=el('div','pgAct'); const b1=el('button','pgBtn','リーダーにする'); b1.disabled=i===0; b1.onclick=()=>{ if(!canSwap()) return; P.setLeader(c.uid); UI.render(); };
        const b2=el('button','pgBtn','はずす'); b2.disabled=party.length<=1; b2.onclick=()=>{ if(!canSwap()) return; P.toRanch(c.uid); UI.render(); }; a.appendChild(b1); a.appendChild(b2); d.appendChild(a); B.appendChild(d); }); }
    if(tab==='party'){
      if(pend){ const pc=P.get(pend); B.appendChild(el('div','pgSec',`<span>いれかえる相手</span><span>${pc?nameOf(pc.mid):''}</span>`)); const g=el('div','pgGrid');
        party.forEach((c,i)=>{ const d=card(c,{leader:i===0}); d.onclick=()=>{ P.swap(c.uid,pend); pend=null; pick=null; UI.toast('いれかえた'); UI.render(); }; g.appendChild(d); }); B.appendChild(g);
        const a=el('div','pgAct'); const bx=el('button','pgBtn','やめる'); bx.onclick=()=>{ pend=null; UI.render(); }; a.appendChild(bx); B.appendChild(a); }
      else { B.appendChild(el('div','pgSec',`<span>ほかの仲間</span><span>${ranch.length}</span>`)); const g=el('div','pgGrid');
        ranch.forEach(c=>{ const d=card(c,{on:pick===c.uid}); d.onclick=()=>{ pick=pick===c.uid?null:c.uid; UI.render(); }; g.appendChild(d); }); B.appendChild(g);
        if(!ranch.length) B.appendChild(el('div','pgSec','<span>—</span>'));
        if(pick&&ranch.some(c=>c.uid===pick)){ const full=party.length>=max; const a=el('div','pgAct'); const b1=el('button','pgBtn main',full?'いれかえる':'つれていく');
          b1.onclick=()=>{ if(!canSwap()) return; if(full){ pend=pick; pick=null; UI.render(); B.scrollTop=0; } else { P.toParty(pick); pick=null; UI.render(); } }; a.appendChild(b1); B.appendChild(a); B.appendChild(UI.detail(P.get(pick))); } } }
    else if(tab==='dex'){ const D=P.dex(); B.appendChild(el('div','pgDex','<span></span><span class="h">見た</span><span class="h">もっている</span>'));
      for(const r of D.rows) B.appendChild(el('div','pgDex',`<span>${r.name}</span><span class="c"><b>${r.seen}</b> / ${r.total}</span><span class="c"><b>${r.owned}</b> / ${r.total}</span>`));
      B.appendChild(el('div','pgSec',`<span>系統</span><span>${D.lines.length}</span>`));
      for(const b of D.lines){ const d=el('div','pgDet',pathHtml(b, null)); d.style.padding='2px 8px'; B.appendChild(d); }
      const fk=D.fusions.filter(f=>prog().fusions&&prog().fusions[f]); B.appendChild(el('div','pgSec',`<span>古代テリオン</span><span>${fk.length} / ${ANCIENT_FUSIONS.filter(f=>mon(f)).length}</span>`)); const g=el('div','pgGrid sm');
      fk.forEach(mid=>{ g.appendChild(el('div','pgCard',`<img src="${IMG(mid)}" alt=""><div class="nm">${nameOf(mid)}</div><div class="lv">${tyb(mon(mid).type)}${mon(mid).type2?tyb(mon(mid).type2):''}</div>`)); }); B.appendChild(g); if(!fk.length) B.appendChild(el('div','pgSec','<span>—</span>')); }
    else if(tab==='fuse'){ const all=Object.values(MON).filter(m=>isFus(m)).length; const fk=P.fusionKnownList(); const anc=fk.filter(f=>ANCIENT_FUSIONS.includes(f)), nor=fk.filter(f=>!ANCIENT_FUSIONS.includes(f));
      B.appendChild(el('div','pgSec',`<span>融合の仕方</span><span>${fk.length} / ${all}</span>`)); if(!fk.length) B.appendChild(el('div','pgItem','<span>—</span>'));
      if(anc.length){ B.appendChild(el('div','pgSec',`<span>古代テリオン</span><span>${anc.length}</span>`)); for(const f of anc) B.appendChild(el('div','',fuseRow(f))); }
      if(nor.length){ B.appendChild(el('div','pgSec',`<span>融合</span><span>${nor.length}</span>`)); for(const f of nor) B.appendChild(el('div','',fuseRow(f))); }
      if(SAVE&&SAVE.unlock&&SAVE.unlock.fusion){ const nx=Object.values(MON).filter(m=>isFus(m)&&!P.knowsFusion(m.id)&&!ANCIENT_FUSIONS.includes(m.id)&&Array.isArray(m.recipe)&&m.recipe.length===2&&m.recipe.some(r=>P.hasLine(r))&&!!(prog().seen&&prog().seen[m.id])).map(m=>m.id).sort(byOrd);   /* 2026-11-21 オーナー「出てない融合が図鑑に出てる」: 見たことがある融合だけ */   // 2026-11-19 まだ覚えていない融合と覚え方
        if(nx.length){ B.appendChild(el('div','pgSec',`<span>まだ覚えていない融合</span><span>${nx.length}</span>`)); for(const f of nx) B.appendChild(el('div','pgItem',`<span>${nameOf(f)}</span><small style="opacity:.8">${P.fuseHint(f)}</small>`)); } } }
    else if(tab==='items'){ const it=(SAVE&&SAVE.items)||{}; B.appendChild(el('div','pgSec','<span>もちもの</span>'));
      const ks=Object.keys(ITEMJ).filter(k=>+it[k]>0); for(const k of ks){ const j=ITEMJ[k]||[k,'potion']; B.appendChild(el('div','pgItem',`${ICON(j[1])}<span>${j[0]}</span><b>×${it[k]}</b>`)); } if(!ks.length) B.appendChild(el('div','pgItem','<span>なし</span>'));
      B.appendChild(el('div','pgSec','<span>ジェム</span>')); B.appendChild(el('div','pgItem',`${ICON('gem')}<span>ジェム</span><b>${P.gems()}</b>`));
      B.appendChild(el('div','pgSec','<span>きろく</span>'));
      const Lg=el('div','pgLog'); for(const g of (prog()?prog().log:[])) Lg.appendChild(el('div','',`<span>${reasonJP(g.r)}</span><span class="${g.n>=0?'p':'m'}">${g.n>=0?'+':''}${g.n}</span>`)); if(!Lg.children.length) Lg.appendChild(el('div','','<span>なし</span>')); B.appendChild(Lg); }
    else if(tab==='daily') dailyTab(B);
    else if(tab==='move') moveTab(B);
  }
  else if(cur==='shop'||cur==='data'){ T.textContent=cur==='shop'?'店':'データ商人'; TB.style.display='none';   // 2026-10-30 / 2027-01-03 どの店でも 道具・融合・合体技(データ商人は 融合・合体技)
    B.appendChild(el('div','pgItem',`${ICON('gem')}<span>ジェム</span><b id="pgShopGem">${P.gems()}</b>`));
    const SH=[['item','道具','meat1'],['fuse','融合','fuse'],['combo','合体技','combo']].filter(q=>cur==='shop'||q[0]!=='item'), sb=el('div','pgShTab',SH.map(([k,n,ic])=>`<button data-s="${k}" class="${UI._sh===k?'on':''}">${ICON(ic)}${n}</button>`).join('')); sb.querySelectorAll('button').forEach(b=>b.onclick=()=>{ UI._sh=b.dataset.s; UI.render(); B.scrollTop=0; }); B.appendChild(sb);
    if(UI._sh==='fuse') shopFuse(B); else if(UI._sh==='combo') shopCombo(B); else for(const x of P.shopList()){ const d=el('div','pgItem pgShop',`${ICON(x.icon)}<span>${x.name}${x.add?`<small>+${Math.round(x.add*100)}%</small>`:(x.k==='fball'?'<small>融合1回</small>':'<small>闘気+50</small>')}</span><b>×${x.have}</b>`);
      const b=el('button','pgBtn gem pgBuy',`${ICON('gem')}${x.price}`); b.disabled=!x.canBuy; b.dataset.k=x.k;
      b.onclick=async()=>{ if(b.disabled) return; b.disabled=true; let r; try{ r=await P.buyItemAsync(x.k); }catch(e){ r={ok:false, why:'net'}; } if(!r.ok){ b.disabled=!(P.totalGems()>=x.price); UI.toast(r.why==='gems'||r.why==='insufficient'?'ジェムがたりない':(r.why==='busy'?'処理中':'通信エラー')); return; } UI.toast(`${x.name}　×${r.have}`); UI.render(); };
      d.appendChild(b); B.appendChild(d); } }
  else if(cur==='cradle'){ T.textContent='生み出す'; const pool=P.cradle.pool(); const price=P.cradle.price();
    const h=el('div'); h.id='pgHatch'; B.appendChild(h);
    if(UI._hatch){ const r=UI._hatch; h.classList.add('on'); h.innerHTML=`<img src="${IMG(r.mid)}" alt=""><div class="nm">${r.name}</div>`+(r.dup?(r.gemsBack?`<span class="tag dup">ダブり　${ICON('gem')}+${r.gemsBack}</span>`:`<span class="tag dup">ダブり　${nameOf(r.targetMid)} Lv${r.before} → Lv${r.after}</span>`):((r.forms&&r.forms.length?`<span class="tag">${formTag(r.forms)}</span>`:'')+(r.gaveMid?`<span class="tag">${r.forms&&r.forms.length?nameOf(r.gaveMid)+'　':'生まれた！　'}Lv${r.lv}　${r.inParty?'仲間':'牧場'}</span>`:''))); }
    const a=el('div','pgAct'); const b=el('button','pgBtn main',`テリオンを生み出す　${ICON('gem')}${price}`); b.disabled=!P.cradle.canPull(); b.id='pgPull';
    b.onclick=async()=>{ b.disabled=true; let r; try{ r=await P.cradle.pullAsync(); }catch(e){ r={ok:false, why:'net'}; } if(!r.ok){ b.disabled=!P.cradle.canPull(); UI.toast(r.why==='gems'||r.why==='insufficient'?'ジェムがたりない':(r.why==='busy'?'処理中':'通信エラー')); return; } UI._hatch=r; UI.render(); };   // 無料が足りない時は有償をサーバーで引く(pullAsync)   // 生まれた子は _hatch に持ち、render で描く(save の change で描き直されても消えない)
    a.appendChild(b); B.appendChild(a);
    B.appendChild(el('div','pgSec',`<span>でる子と確率</span><span>${pool.length}しゅるい</span>`));
    function odds(){ const o=el('div','pgOdds'); o.id='pgOdds'; for(const q of P.cradle.pool()) o.appendChild(el('div','',`<img src="${IMG(q.mid)}" alt="">${q.name}<b>${q.pct}%</b>${q.learn?(q.owned?'<span class="own">覚えた</span>':'<span class="lrn">進化の仕方</span>'):(q.owned?'<span class="own">もってる</span>':'')}`)); return o; }
    B.appendChild(odds());
    B.appendChild(el('div','pgSec',`<span>ダブり</span><span>Lv +1</span>`));
  }
};

root.Progress=P;
if(typeof module!=='undefined'&&module.exports) module.exports=P;
})(typeof window!=='undefined'?window:globalThis);

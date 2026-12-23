/* 3Dの勝負(中国編から・2026-12-17 オーナー「中国編からバトルのシステムも3Dのやつを実装して欲しい」)
 * ここは「どの勝負を3Dにするか」と「どの地図でどの場を使うか」の表だけ。
 *  ・場(盤の大きさ 縦13×横9・マスの地形の配り方・ルール)は今の勝負(battle.js)のまま。場が決めるのは 見た目と高さだけ。
 *  ・高さの決まり(オーナー12/13): 高い所→低い所は射程+1 / 低い所→高い所の となりの攻撃 ×0.85 / 1段のぼる移動 +1(風タイプは除く)。battle.js の HR。
 *  ・切りかえはここ1か所(B3D.REGIONS)。北欧も3Dにする時は REGIONS に足して、NR の地図の表を足す。
 */
(function(){
'use strict';
// shape=立体の形(arena.js の SHAPES) / time=光と空(day・evening・night・mist・storm・dawn) / deco=まわりの飾り(arena.js の DECO) / ground=まわりの大地の色(無ければ盤の見た目の地面の色) / fogK=霧の近さ(小さいほど濃い)
// surf:'wood'|'concrete'=盤の中の見た目を甲板・コンクリートの面にする(草・砂・岩・木を出さない。マスの地形と高さはそのまま・見た目だけ。arena.js の surface)
// far:'off'=盤の見た目についてくる遠景(まわりの地面の輪・木・丘)を出さない。船・堤・ダムのように「まわりが地面でない」場に付ける(まわりは deco が全部作る)。far:'ground'=遠景の地面の輪だけ出さず、まわりを ground の色の大地にする(木・丘は残す)。何も書かなければ遠景はそのまま(ground の色は遠景の輪の下に隠れる)
const ARENAS={
  // --- 試作からの5つ(ギリシャの場。今は試し用の画面だけで使う)
  pond:    { jp:'夜のため池',         shape:'pond',    time:'night' },
  arena:   { jp:'白い都の闘技場',     shape:'ruins',   time:'day' },
  hill:    { jp:'オリーヴァ村の丘',   shape:'hill',    time:'evening' },
  sea:     { jp:'海辺の岩場',         shape:'pond',    time:'day' },
  volcano: { jp:'火山',               shape:'crater',  time:'evening', deco:'crater' },
  // --- ギリシャ編の場(2026-12-23 オーナー「ギリシャ編を大幅にアップグレードして欲しい」)。real=歩く地図と同じ部品と地面で作る(battle3d/real.js の SC の名前)
  gr_village: { jp:'オリーヴァ村', shape:'soft', time:'day', real:'village', fogK:1.7, hr:false },
  gr_olive: { jp:'オリーブの丘', shape:'soft', time:'day', real:'olive', fogK:1.7, hr:false },
  gr_forest: { jp:'アルカディアの森', shape:'soft', time:'day', real:'forest', fogK:1.7, hr:false },
  gr_dig: { jp:'森の外れの発掘場', shape:'soft', time:'day', real:'dig', fogK:1.7, hr:false },
  gr_cave: { jp:'森の奥の洞窟', shape:'soft', time:'night', real:'cave', fogK:1.7, hr:false },
  gr_port: { jp:'港町ナフリア', shape:'soft', time:'day', real:'port', fogK:1.7, hr:false },
  gr_rocky: { jp:'ナフリアの丘', shape:'ledge', time:'day', real:'rocky', fogK:1.7, hr:false },
  gr_lion: { jp:'獅子門の丘', shape:'ledge', time:'day', real:'lion', fogK:1.7, hr:false },
  gr_cloud: { jp:'雲の山道', shape:'ledge', time:'day', real:'cloud', fogK:1.7, hr:false },
  gr_canal: { jp:'運河の町コリンタ', shape:'soft', time:'day', real:'canal', fogK:1.7, hr:false },
  gr_marble: { jp:'大理石の谷', shape:'ledge', time:'day', real:'marble', fogK:1.7, hr:false },
  gr_city: { jp:'白い都', shape:'soft', time:'day', real:'city', fogK:1.7, hr:false },
  gr_stadium: { jp:'大競技場', shape:'soft', time:'day', real:'stadium', fogK:1.7, hr:false },
  gr_maze: { jp:'丘の下の迷宮', shape:'soft', time:'night', real:'maze', fogK:1.7, hr:false },
  // --- 北欧編の場(2026-12-23「一気にもっとクオリティ高いバトルマップにして」)
  nr_oslo: { jp:'未来のオスロ', shape:'soft', time:'day', real:'oslo', fogK:1.7, hr:false },
  nr_fjord: { jp:'フィヨルドの岸', shape:'soft', time:'day', real:'fjord', fogK:1.7, hr:false },
  nr_fjordsnow: { jp:'雪のフィヨルド', shape:'ledge', time:'day', real:'fjordsnow', fogK:1.7, hr:false },
  nr_iceland: { jp:'火の島', shape:'ledge', time:'day', real:'iceland', fogK:1.7, hr:false },
  nr_blackbeach: { jp:'黒い砂の浜', shape:'soft', time:'day', real:'blackbeach', fogK:1.7, hr:false },
  nr_mound: { jp:'王の塚', shape:'soft', time:'day', real:'mound', fogK:1.7, hr:false },
  nr_lapland: { jp:'オーロラの森', shape:'soft', time:'day', real:'lapland', fogK:1.7, hr:false },
  nr_ygg: { jp:'世界樹の森', shape:'soft', time:'day', real:'ygg', fogK:1.7, hr:false },
  nr_ice: { jp:'氷の谷', shape:'ledge', time:'day', real:'ice', fogK:1.7, hr:false },
  nr_icesea: { jp:'氷の海', shape:'soft', time:'day', real:'icesea', fogK:1.7, hr:false },
  nr_lab: { jp:'氷の研究所', shape:'flat', time:'day', real:'lab', fogK:1.7, hr:false },
  nr_core: { jp:'アークの中心', shape:'flat', time:'day', real:'core', fogK:1.7, hr:false },
  // --- 中国の場。2026-12-20 オーナー「山の地形ならすごい凹凸があっていいが、荒野とか草原はなるべく平面で」: 荒野・谷の底・竹林(村)・湿地・北の門=flat(陸は全部同じ高さ)/ 森=glade(根の盛りあがりは1段まで)/ 山・岩・鉱山・火口・氷の山道は でこぼこのまま
  jungle:  { jp:'禁区の密林', real:'jungle',         shape:'glade',   time:'mist',    deco:'jungle',  ground:'#2f4a2c', fogK:0.62 },
  marsh:   { jp:'霧の湿地', real:'marsh',           shape:'flat',    time:'mist',    deco:'marsh',   ground:'#3d5a4a', fogK:0.5 },
  karst:   { jp:'カルストの岩山', real:'karst',     shape:'karst',   time:'day',     deco:'karst' },
  bamboo:  { jp:'竹林', real:'bamboo',               shape:'flat',    time:'day',     deco:'bamboo' },
  mine:    { jp:'鉱山の穴', real:'mine',           shape:'pit',     time:'evening', deco:'mine' },
  seawall: { jp:'防潮堤の上', real:'seawall',         shape:'wall',    time:'day',     deco:'seawall', ground:'#8d9198', far:'off', surf:'concrete' },
  deck:    { jp:'船の上', real:'deck',             shape:'deck',    time:'day',     deco:'ship',    ground:'#2c5f86', far:'off', surf:'wood' },
  factory: { jp:'無人の工場', real:'factory',         shape:'blocks',  time:'evening', deco:'factory', ground:'#6a6c70', far:'ground' },
  canyon:  { jp:'谷の底', real:'canyon',             shape:'flat',    time:'day',     deco:'canyon' },
  dunes:   { jp:'北の荒野', real:'dunes',           shape:'flat',    time:'evening', deco:'dunes' },
  icepass: { jp:'凍った山道', real:'icepass',         shape:'saddle',  time:'day',     deco:'ice' },
  thunder: { jp:'雷の岩場', real:'thunder',           shape:'karst',   time:'storm',   deco:'karst' },
  capital: { jp:'古い都の広場', real:'capital',       shape:'ruins',   time:'day',     deco:'capital' },
  crater:  { jp:'火の山の火口', real:'crater',       shape:'crater',  time:'evening', deco:'crater' },
  dam:     { jp:'ダムの上', real:'dam',           shape:'wall',    time:'day',     deco:'dam',     ground:'#8d9198', far:'off', surf:'concrete' },
  gate:    { jp:'北の門', real:'gate',             shape:'flat',    time:'evening', deco:'gate',    ground:'#b89a6a', far:'ground' },   // 荒野に立つ門(31話)。まわりは砂の大地・奥に門と壁
};
// 地図 id → 場。byArea=地図の中の場所の名前(regions/*.json の areas[].n)ごとの上書き
const MAPS={
  // 北欧編
  nr_oslo:     { a:'nr_oslo',   byArea:{'ホルメンコーレンの森':'nr_lapland','港の岸':'nr_fjordsnow','港の船着き場':'nr_fjordsnow'} },
  nr_fjord:    { a:'nr_fjord',  byArea:{'説教壇の岩':'nr_fjordsnow','鷲の道':'nr_lapland'} },
  nr_lofoten:  { a:'nr_fjord' },
  nr_iceland:  { a:'nr_iceland',byArea:{'黒い砂の浜':'nr_blackbeach'} },
  nr_uppsala:  { a:'nr_mound' },
  nr_lapland:  { a:'nr_lapland',byArea:{'トルネ湖':'nr_ice','凍った湖の島':'nr_ice'} },
  nr_ygg:      { a:'nr_ygg' },
  nr_svalbard: { a:'nr_ice',    byArea:{'海の氷':'nr_icesea','ペンギンの氷':'nr_icesea','海の氷の先':'nr_icesea'} },
  nr_glacier:  { a:'nr_ice',    byArea:{'研究所の入口':'nr_lab','研究所の前の広場':'nr_lab'} },
  nr_core:     { a:'nr_core' },
  cn_volcano:  { a:'crater',    byArea:{'東の岩場':'thunder','黒い岩の原':'thunder'} },
  // ギリシャ編
  oliva_town:  { a:'gr_village', byArea:{'オリーブ畑':'gr_olive','花の野原':'gr_olive','パルテナ街道':'gr_olive','神殿の丘':'gr_olive','小川':'gr_olive','港':'gr_port','海辺':'gr_port'} },
  oliva_hill:  { a:'gr_olive',   byArea:{'オリーヴァ村':'gr_village','港':'gr_port'} },
  arcadia:     { a:'gr_forest',  byArea:{'森の奥の遺跡':'gr_dig','斜面の石の村':'gr_olive'} },
  dig:         { a:'gr_dig' },
  facility:    { a:'gr_cave' },
  nafria:      { a:'gr_port',    byArea:{'丘の遺跡':'gr_lion','丘の道':'gr_rocky','オリーブの段々畑':'gr_olive','ナフリアの丘':'gr_rocky'} },
  liongate:    { a:'gr_lion',    byArea:{'ふもとのオリーブ林':'gr_olive','船着き場':'gr_port','船着き場の町':'gr_port'} },
  cloudroad:   { a:'gr_cloud' },
  corinth:     { a:'gr_canal' },
  marble:      { a:'gr_marble' },
  athens:      { a:'gr_city',    byArea:{'西のオリーブ畑':'gr_olive','大競技場':'gr_stadium'} },
  crete_maze:  { a:'gr_maze' },
  cn_bamboo:   { a:'bamboo',  byArea:{'かまきり拳の道場':'capital'} },   // 四川の村
  cn_border:   { a:'bamboo' },                                            // 四川の村はずれ
  cn_oasis:    { a:'marsh' },                                             // 霧の湿地(禁区)
  cn_plateau:  { a:'canyon',  byArea:{'群れの頭の岩':'karst'} },          // 空の群れの谷(禁区)
  cn_deepwood: { a:'jungle' },                                            // 角の森(禁区)
  cn_thunder:  { a:'thunder' },                                           // 雷の岩場(禁区)
  cn_lake:     { a:'jungle' },                                            // 研究所の跡(禁区)
  cn_fossil:   { a:'canyon',  byArea:{'火の山の火口':'crater','火の山の坂':'crater'} },   // グリザウルスの谷(禁区)
  cn_front:    { a:'karst',   byArea:{'村への道':'bamboo'} },             // 前線の谷
  cn_kunlun:   { a:'icepass' },                                           // 凍った山道
  cn_pillars:  { a:'karst' },                                             // 吊り橋と封印の岩
  cn_pass:     { a:'mine' },                                              // 四川の鉱山
  cn_gorges:   { a:'canyon',  byArea:{'ダム':'dam','川の中の岩':'karst'} },   // 四川のダム
  cn_bund:     { a:'seawall' },                                           // 海門・壁の内の町
  cn_outer:    { a:'seawall', byArea:{'浜':'deck','貨物の線路':'factory'} },  // 海門・壁の外の町
  cn_sea:      { a:'deck' },                                              // 海門の港と防波堤
  cn_factory:  { a:'factory' },                                           // 南嶺・無人の工場の森
  cn_karst:    { a:'karst',   byArea:{'冷たい水の池':'marsh'} },          // 南嶺・冷たい水の池
  cn_north:    { a:'dunes',   byArea:{'北の門':'gate'} },                 // 北の荒野と北の門(門は荒野の門。前は防潮堤の場で まわりが海になっていた)
  cn_baiyun:   { a:'mine' },                                              // 白雲の鉱山(巨大な穴)
  cn_fleet:    { a:'deck' },                                              // 広東の港・艦隊の海
  cn_capital:  { a:'capital', byArea:{'城壁の外':'canyon'} },             // 古い都
  cn_wall:     { a:'seawall' },                                           // 海門・防潮堤の上
};
// 表に無い中国の地図は、盤の種類(terrainTheme)から場を選ぶ
const BY_THEME={ forest:'jungle', stream:'marsh', seaside:'deck', coast:'deck', desert:'dunes', rocky:'karst', mountain:'karst', castle:'seawall', ruins:'capital', volcanic:'crater', snowfield:'icepass', snow:'icepass', pasture:'canyon', meadow:'bamboo' };
// 体を大きく見せる子(3Dの場だけ。battle.js の unitSizeK に掛ける)。古代・ボスは全部 BIG_ANC 倍、下の表はそれより優先
const BIG={ 3291:1.7, 291:1.5, 2030:1.7, 2058:1.5, 3024:1.6 };   // セイリュウ(古代)・セイリュウ・テンリュウ・セツリュウ・ボルケン
const BIG_ANC=1.45;
// 試し用の画面(battle3d_lab/battle.html)で使う盤の種類と遠景 [terrainTheme, backdrop]。本体では地図の battle の設定を使う
const TEST={ nr_oslo:['snowfield','village'], nr_fjord:['seaside','coast'], nr_fjordsnow:['snowcoast','snow'], nr_iceland:['volcanic','volcano'], nr_blackbeach:['seaside','coast'], nr_mound:['meadow','forest'], nr_lapland:['snowforest','snow'], nr_ygg:['forest','worldtree'], nr_ice:['snowrock','snow'], nr_icesea:['snowcoast','snow'], nr_lab:['castle','castle'], nr_core:['arkcore','gloom'],
  gr_village:['olive','olive'], gr_olive:['olive','olive'], gr_forest:['forest','grove'], gr_dig:['ruins','grove'], gr_cave:['undercroft','agora'], gr_port:['seaside','aegean'], gr_rocky:['rocky','aegean'], gr_lion:['ruins','agora'], gr_cloud:['mountain','mountain'], gr_canal:['rocky','aegean'], gr_marble:['rocky','agora'], gr_city:['ruins','agora'], gr_stadium:['stadium','agora'], gr_maze:['darkmaze','labyrinth'],
  pond:['stream','olive'], arena:['stadium','agora'], hill:['olive','olive'], sea:['seaside','aegean'], volcano:['volcanic','olive'], jungle:['forest','grove'], marsh:['stream','grove'], karst:['rocky','mountain'], bamboo:['forest','grove'], mine:['desert','desert'],
  seawall:['castle','coast'], deck:['seaside','coast'], factory:['castle','castle'], canyon:['desert','desert'], dunes:['desert','desert'], icepass:['snowfield','snow'], thunder:['rocky','mountain'], capital:['ruins','agora'], crater:['volcanic','volcano'], dam:['castle','castle'], gate:['desert','desert'] };

const Q=(function(){ try{ return new URLSearchParams(location.search); }catch(e){ return {get(){ return null; }}; } })();
const B3D=window.B3D={ ARENAS, MAPS, BY_THEME, BIG, BIG_ANC, TEST,
  // 3Dにする編(地図 id の頭)。ギリシャ(gr_ ほか)・北欧(nr_)はまだ2D。北欧を3Dにする時はここに /^nr_/ を足す
  REGIONS:[/^cn_/, /^nr_/, /^(oliva_town|oliva_hill|arcadia|dig|facility|nafria|liongate|cloudroad|corinth|marble|athens|crete_maze)$/],   // 2026-12-23 ギリシャも立体の場に(高さの決まりは使わない=強さはそのまま)
  // 大技のアップ(ギリシャの場)。localStorage b3d_cine='0' で切る
  cine(){ try{ return localStorage.getItem('b3d_cine')!=='0'; }catch(e){ return true; } }, setCine(v){ try{ if(v) localStorage.removeItem('b3d_cine'); else localStorage.setItem('b3d_cine','0'); }catch(e){} },
  // 設定: localStorage b3d = '0' で3Dを切る(全部2Dに戻す)。URL の ?b3d=0 / ?b3d=1(どの地図でも3D・確かめ用)が先
  enabled(){ const u=Q.get('b3d'); if(u==='0') return false; if(u==='1') return true; try{ if(localStorage.getItem('b3d')==='0') return false; }catch(e){} return null; },
  // 重さの設定: 'low'=軽く(影なし・飾りを半分・粒を少なく・霧の板なし・解像度1倍) / 'mid'=スマホの既定(粒を少なく) / 'high'=PC の既定。localStorage b3d_q か URL ?b3dq=
  quality(){ let q=Q.get('b3dq'); if(!q){ try{ q=localStorage.getItem('b3d_q'); }catch(e){} } if(q==='low'||q==='mid'||q==='high') return q; return /iPhone|iPad|Android|Mobile/i.test(navigator.userAgent)?'mid':'high'; },
  setQuality(q){ try{ if(q) localStorage.setItem('b3d_q',q); else localStorage.removeItem('b3d_q'); }catch(e){} return B3D.quality(); },
  // この勝負を3Dにするか。する時は battle.js の startBattle に渡す view3d を返す(しない時は null)
  //   mapId=今の地図 / area=地図の中の場所の名前 / o={theme:盤の種類, time:本体の時刻(evening・night・dawn・storm), region:編}
  pick(mapId, area, o){ o=o||{}; const en=B3D.enabled(); if(en===false) return null;
    const hit=en===true || B3D.REGIONS.some(re=>re.test(mapId||'')) || o.region==='china'; if(!hit) return null;
    const M=MAPS[mapId]; let key=o.arena || (M&&M.byArea&&area&&M.byArea[area]) || (M&&M.a) || BY_THEME[o.theme] || 'karst'; if(!ARENAS[key]) key='karst';
    if(o.theme==='volcanic'&&!o.arena) key='crater';   // 溶岩の盤は火口の形(溶岩のマスが低いまま合う)
    const A=ARENAS[key]; const base=(A.time==='mist'||A.time==='storm')?A.time:'day';   // 本体では時刻はフィールドに合わせる(昼の場面のすぐあとの勝負が夕方にならないように)。霧・嵐は天気なので場のまま
    const time=o.rawTime || ({evening:'evening', night:'night', dawn:'dawn', storm:'storm'})[o.time] || base;
    return { arena:key, time, hr:A.hr!==false, real:A.real||null, quality:B3D.quality() }; },
};
})();

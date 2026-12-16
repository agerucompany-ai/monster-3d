// ============================================================================
// 中国編の物語のしかけ(24話版・2026-12-14 Windows。前の30話版=上海始まり を全部入れ替えた。設計: 設計_中国編24話.md)。
//  台詞は story/cn_scenes.js(story/cn24_build.js が cn24_src/*.json から作る。文は確定したものをそのまま)。
//  ギリシャ編の 2-4 共通のしかけ(gr_story.js の AREA_RULE・startEncounter の after/next・勝負の表の組み立て grFightOpt・勝負の中の吹き出し grInbStart)の上にのせる。
//  流れ: 下の CN_STEPS を上から順に1つずつ。どの段も「終わった所で旗(段の id)を立てて記録」するので、どこでやめても続きから。
//   kind: scene=場面(絵があれば全画面・無ければ地図の上) / battle=勝負(勝ち負けを id+'_b' に記録→あとの場面 key+'w'/'l'→旗) / go=地図を移る / tp=同じ地図の中で場所を移る / fn=しかけ
//   map+at: その地図のその場所に入った時(at '*' はどこでも=前の段に続けて流す)。obj=目的の表示(その段を待っている間)
//  場面キー c24_NN_M(NN=話・M=場面の順)。話が終わった旗 c24_NN。24話の終わりに c30(エジプト編の始まり)も立てる。
//  地図の当て方: 1話の頭=空港(上海 cn_bund の空の港)／秘境(1〜8話)=新しい地図5枚(2026-12-14 regions/cn_border・cn_oasis・cn_lake・cn_deepwood・cn_pass。置き物は story/cn_maps.js): 国境の村と秘境の入口(1・24話)／秘境の水場(2・3話)／霧の湖(4話)／深い森と原(5話)／峠と鉱山の村(8話)。6話の草原=西の高原 cn_plateau・7話と8話の頭の谷の口=化石の谷 cn_fossil
//   四川(9〜12話)=竹海の村 cn_bamboo＋雲海の石柱 cn_pillars／国境の湖の町(13〜16話)=雪の高原 cn_kunlun／南の港(17〜20話)=南の山 cn_karst／東の海の港町(21〜23話)=上海 cn_bund／防波堤(24話)=東の海 cn_sea
// ============================================================================
const CN_ELDER={3024:1024, 3291:291};   // 古の個体(白虎ボルケン・青龍セイリュウ)。仲間に入る時は、ふつうのボルケン・セイリュウの姿(進化の仕方)
const CN_GRIF=[1053,1054,1055];         // コグリフ系(エジプト編・北欧編のしかけが見ている)
const pad2=n=>String(n).padStart(2,'0');
const cnOn=()=>!!(storyOn()&&SAVE.flags&&SAVE.flags.ep30);

// ---- 背景の絵 ----
//  本物の絵: intro/anime_cn24_NN_M(+a,b,c…).webp を置いて、絵の一覧 intro/cn24_art.json を作り直す(node story/cn24_build.js --art)と、その場面が全画面の絵に替わる。
//   一覧の値: 1 か {at:その絵に替える行(頭の字か行の番号・無ければ a は場面の頭), has:'hero,elly'(絵の中に描いてある人=立ち絵を重ねない), v:'版'}
//  絵が無い間は【仮】: 今ある intro/anime_* を色を変えて当てる(下の CN_BG。地図の上で流す場面は絵なし)
const CN_BG={ cn_port:['anime_tokyo_skyport',''], cn_car:['anime_airship_window',''], cn_wild:['anime_olive_hill',''], cn_wild_dusk:['anime_olive_hill','dusk'], cn_wild_dawn:['anime_olive_hill','dawn'], cn_camp_night:['anime_olive_hill','night'],
  cn_room:['anime_oliva_lab',''], cn_room_night:['anime_oliva_lab','night'], cn_village:['anime_oliva_plaza',''], cn_village_dusk:['anime_oliva_plaza','dusk'], cn_village_night:['anime_oliva_plaza','night'],
  cn_snow:['anime_olive_hill','snow'], cn_snow_night:['anime_europe_night',''], cn_river_night:['anime_europe_night',''], cn_river_dawn:['anime_aegean_dawn','dawn'], cn_harbor:['anime_greek_port',''], cn_harbor_dusk:['anime_greek_port','dusk'], cn_harbor_night:['anime_greek_port','night'],
  cn_sea_dawn:['anime_aegean_dawn',''], cn_city_night:['anime_tokyo_street','night'], cn_ruins:['anime_temple_ruins',''], cn_ruins_night:['anime_temple_ruins','night'], cn_ship_night:['anime_airship_cabin_night',''] };
const CN_FILT={ night:'brightness(.42) saturate(.7) hue-rotate(195deg)', dusk:'sepia(.35) saturate(1.25) brightness(.82)', dawn:'sepia(.18) brightness(.96) saturate(1.1)', snow:'brightness(1.12) saturate(.22) contrast(.9)' };
const CN_ART={};   // 絵の一覧(cn24_art.json)。cnInit で読む
function cnArt(k){ const base='anime_cn24_'+k.slice(4), out=[]; for(const a in CN_ART){ if(a===base||(a.length===base.length+1&&a.startsWith(base)&&!SC['c24_'+a.slice(11)])) out.push(Object.assign({k:a},CN_ART[a])); } return out.sort((x,y)=>x.k<y.k?-1:1); }

// ---- 勝負の相手(エジプト編・北欧編のしかけも使う: 地図にいる人はその人で。いなければ仮の相手を今の場所に) ----
const cnNpc=(name,x)=>NPCS.find(q=>q.o.n===name&&(x==null||q.o.x===x));
function cnFoe(o,name,x){ const q=name&&cnNpc(name,x);
  if(q&&Math.hypot(q.x-HERO.x,q.z-HERO.z)<16) return {o:Object.assign({},q.o,{party:o.party||q.o.party,n:o.n||q.o.n,scene:undefined,after:undefined,flagWin:undefined,rule:undefined,cnStep:undefined,ai:o.ai||q.o.ai}), x:q.x, z:q.z, g:q.g, rig:q.rig, lbl:q.lbl, yaw:q.yaw};
  return stubFoe(Object.assign({trainer:1},q?{party:q.o.party,zeroday:q.o.zeroday}:{},o)); }
const ZD='手下';
const P=(...a)=>a.map(x=>typeof x==='number'?{mid:x}:x);

// ---- 勝負の盤(13行×9列。上=相手の側・下=こちら。字は GR_BOARD_T: .=平地 f=森 w=水 s=海 x=荒地 r=石 n=雪 i=氷原) ----
const CN_BOARDS={
  cn02:  ["fffffffff", "fffffffff", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxwww", "xxxxxwwww", "xxxxxwwww", "xxxxxxwww", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx"],   // 2話 白い石の河原(片側に水場・奥に森)
  cn05a: ["fffffffff", "fffffffff", "fffffffff", "ff.fff.ff", "fffffffff", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", ".........", ".........", ".........", ".........", "........."],   // 5話 森のきわ(大木)と黒い帯
  cn05b: ["xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", ".........", ".........", ".........", "........."],   // 5話 黒い帯(灰)
  cn06:  [".........", ".........", ".........", ".........", ".........", "....r....", "...rrr...", "....r....", ".........", ".........", ".........", ".........", "........."],   // 6話 草原(まん中に岩)
  cn07a: ["xxxxxxxxx", "xxrxxxxxx", "xxxxxxxxx", "xxxxxxrxx", "xxxxxxxxx", "xxxxxxxxx", "xrxxxxxxx", "xxxxxxxxx", "xxxxxrxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx"],   // 7話 谷の口の荒れ地(岩と砂)
  cn07b: ["xxxxxxxxx", "xxxxxxxxx", "xxxrrrxxx", "xxxxxxxxx", "xxxxxxxxx", "rxxxxxxxr", "rxxxxxxxr", "xxxxxxxxx", "xxxxxxxxx", "xxxrrrxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx"],   // 7話 夜の岩場(大岩)
  cn08a: ["xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx"],   // 8話 荒れ地の砂
  cn08b: ["rrxxxxxrr", "rrxxxxxrr", "rrxxxxxrr", "rrxxxxxrr", "rrxxxxxrr", "rrxxxxxrr", "rrxxxxxrr", "rrxxxxxrr", "rrxxxxxrr", "rrxxxxxrr", "rrxxxxxrr", "rrxxxxxrr", "rrxxxxxrr"],   // 8話 崖にはさまれた細い峠
  cn10:  [".........", ".........", ".........", ".........", ".........", ".........", ".........", ".........", ".........", ".........", ".........", ".........", "........."],   // 10話 石の柱の陣(床。柱は CN_PIL=前に出るたびに右へ1つ回る)
  cn12:  ["rrrrrrrrr", "rrrrrrrrr", "rrrrrrrrr", "rrrrrrrrr", "rrrrrrrrr", "rrrrrrrrr", "rrrrrrrrr", "rrrrrrrrr", "rrrrrrrrr", "rrrrrrrrr", "rrrrrrrrr", "rrrrrrrrr", "rrrrrrrrr"],   // 12話 研究所の奥の部屋(石の床)。5番目の番に、外の竹の森(CN_BAMBOO)へ変わる
  cn14:  ["iiiiiiiii", "ixxiiixxi", "ixxiiixxi", "iiiiiiiii", "iiixxiiii", "iiixxiiii", "iiiiiiiii", "xxiiiiixx", "xxiiiiixx", "iiiiiiiii", "iiixxxiii", "iiixxxiii", "iiiiiiiii"],   // 14話 黒い岩の陸と氷のまだら
  cn15:  ["iiiiiiiii", "iiiiiiiii", "iiiiiiiii", "iixxxxxii", "iixxxxxii", "iixxxxxii", "iixxxxxii", "iixxxxxii", "iixxxxxii", "iiiiiiiii", "iiiiiiiii", "iiiiiiiii", "iiiiiiiii"],   // 15話 氷の湖の島(まん中が陸)
  cn16a: ["iiiiiiiii", "iiiiiiiii", "iixiiiiii", "iiiiiiiii", "iiiiiixii", "iiiiiiiii", "iiiiiiiii", "ixiiiiiii", "iiiiiiiii", "iiiiiixii", "iiiiiiiii", "iiiiiiiii", "iiiiiiiii"],   // 16話 ほぼ全部が氷(岩の頭が三つ四つ)
  cn16b: ["iiiiiiiii", "iiisiiiii", "iiissiiii", "iiiiiiiii", "iiiiiisii", "isiiiissi", "issiiiiii", "iiiiiiiii", "iiiisiiii", "iiissiiii", "iiiiiiiii", "iiiiiiiii", "iiiiiiiii"],   // 16話 割れはじめた氷(割れ目=湖の水)
  cn18:  ["wwwwwwwww", "ww...wwww", "ww...wwww", "wwwwwwwww", "wwwww...w", "wwwww...w", "wwwwwwwww", "w...wwwww", "w...wwwww", "wwwwwwwww", "www...www", "www...www", "wwwwwwwww"],   // 18話 浅瀬と砂の州
  cn19:  ["wwwwwwwww", "wwwwwwwww", "wwwwwwwww", "wwwwwwwww", "wwwwwwwww", "wwwwwwwww", "w.......w", "w.......w", "w.......w", "wwwwwwwww", "wwwwwwwww", "wwwwwwwww", "wwwwwwwww"],   // 19話 川のまん中の細長い砂の州
  cn20:  ["wwwwwwwww", "wwrwwwwww", "wwwwwwrww", "wwwwwwwww", "ww....www", "ww....www", "wwwwwwwww", "wwwwrwwww", "www....ww", "www....ww", "wwwwwwwww", "wrwwwwwww", "wwwwwwwww"],   // 20話 川と岩と砂の州
  cn21:  ["rrrrrrrss", "rrrrrrrss", "rr..rrrss", "rr..rrrss", "rrrrrrrss", "rrrrrrrss", "rrrrr..ss", "rrrrr..ss", "rrrrrrrss", "rrrrrrrss", "rr..rrrss", "rr..rrrss", "rrrrrrrss"],   // 21話 コンテナの岸壁(右が海)
  cn23:  ["rrrrrrrrr", "rrrrrrrrr", ".........", ".........", "rr.....rr", ".........", ".........", ".........", "rr.....rr", ".........", ".........", "rrrrrrrrr", "rrrrrrrrr"],   // 23話 海ぞいの大通り
  cn24:  ["sssssssss", "sssssssss", "sssssssss", "sssssssss", "sssssssss", "sssssssss", "sssssssss", "sssrrrsss", "sssrrrsss", "sssrrrsss", "sssrrrsss", "sssrrrsss", "sssrrrsss"] };   // 24話 防波堤と海(氷の技が当たった所が凍る)

// 勝負のしかけ(2026-12-15。battle.js の opts.gim。氷・柱・割りこみ・持ちこたえ ほか)
const CN_PIL=[".........", ".........", ".........", ".#.#.#.#.", ".........", "..#.#.#..", ".........", ".#.#.#.#.", ".........", "..#.#.#..", ".........", ".........", "........."];   // 10話の石の柱(#)
const CN_BAMBOO=["rrr...rrr", "rr.....rr", "fff...fff", "fffffffff", "fffffffff", "fffffffff", "fffffffff", "fffffffff", "fffffffff", "fffffffff", "fffffffff", "fffffffff", "fffffffff"];   // 12話の外の竹の森
// ---- 勝負の表(gr_fights.js と同じ形。foe=相手 / anc=古代(一つの番に二回動く) / me=こちらの隊(台本どおり・その姿で出る) / must=勝つまで / noPick=自分の仲間から足さない)。強さ(ai・tune)は【仮】: 人の手で合わせる前 ----
//  lv=相手とこちらの Lv の下限(ギリシャ編の終わり=29 の続き)。自分の子は育てた Lv
const CN_EP_LV=[0, 30,31,31,32,33,34,35,36, 37,38,38,39, 40,41,42,43, 43,44,45,46, 46,47,47,48];   // 2026-12-16 オーナー「中国編のスタートが30近辺」: 話ごとの Lv を、その話で使う地図の野生の帯に合わせる(1話=国境の村30／2〜8話=秘境31〜36／9〜12話=竹海・石の柱37〜39／13〜16話=雪の高原40〜43／17〜20話=南の山43〜46／21〜24話=港と防波堤46〜48)。前は 30+話÷4(30〜36)
const cnLv=ep=>CN_EP_LV[ep]||30;
const cnFx=(mid,o)=>Object.assign({mid,fixed:true},o||{});
const CN_F={
  c24_02_4:{ep:2,  foe:{n:'野生のティラノス', party:[cnFx(1070)]}, me:[1003], noPick:1, must:1, board:'cn02', look:'desert', ai:{hpX:0.4,atkX:0.35}},   // ティラノス1回目(一体どうし)
  c24_05_6:{ep:5,  foe:{n:'野生のティラノス', party:[cnFx(1070),cnFx(1069),cnFx(1069)]}, me:[1003], noPick:1, must:1, board:'cn05a', look:'grove', gim:{watch:[1069]}, ai:{hpX:0.27,atkX:0.24}},   // 2回目(ラプント2は見ているだけ)
  c24_05_7:{ep:5,  foe:{n:'野生のティラノス', party:[cnFx(1070),cnFx(1069),cnFx(1069),cnFx(1069),cnFx(1069)]}, me:[1003], noPick:1, must:1, board:'cn05b', look:'desert', gim:{watch:[1069],watchRun:1}, ai:{hpX:0.22,atkX:0.33}},   // 3回目(ラプントは走りまわって灰を上げるだけ)
  c24_06_5:{ep:6,  foe:{n:'サンドラタイガー', party:[cnFx(2077)]}, me:[1003,1013], noPick:1, must:0, board:'cn06', look:'olive', gim:{cut:{turn:3,heal:1,hpX:2.2,atkX:2.3,ring:1,msg:'網が落ちてきた！ 虎の首に 青い光'}}, ai:{hpX:0.9,atkX:0.7}},   // 雷の虎(3番目の番に網とチップの割りこみ→あとは歯が立たない。負けて進む)
  c24_07_4:{ep:7,  foe:{n:'グー', party:[cnFx(2079),cnFx(1069),cnFx(1069),cnFx(1069)]}, me:[1003], noPick:1, must:0, board:'cn07a', look:'desert', ai:{hpX:1.2,atkX:1.0}},   // グー1回目(負けて進む)
  c24_07_7:{ep:7,  foe:{n:'野生のティラノス', party:[cnFx(1070)]}, me:[1003], noPick:1, must:1, board:'cn07b', look:'desert', ai:{hpX:0.35,atkX:0.3}, rounds:[{m:1,ai:{hpX:0.3,atkX:0.28}},{m:2,ai:{hpX:0.34,atkX:0.3}},{m:3,ai:{hpX:0.38,atkX:0.32}}]},   // 4・5・6回目(続けて3戦。m=その戦いの台詞の番号。負けたら その戦いから)
  c24_08_2:{ep:8,  foe:{n:'野生のティラノス', party:[cnFx(1070)]}, me:[1003], noPick:1, must:1, board:'cn08a', look:'desert', ai:{hpX:0.4,atkX:0.32}},   // 7回目(勝つとティラノスが仲間に)
  c24_08_4:{ep:8,  foe:{n:'グー', party:[cnFx(2079),cnFx(2013)]}, me:[1003,1070], must:1, board:'cn08b', look:'desert', ai:{hpX:0.5,atkX:0.5}},
  c24_10_4:{ep:10, foe:{n:'アーサー', party:[cnFx(1041),cnFx(1038)]}, me:[1003,1070], must:1, board:'cn10', look:'agora', gim:{pil:CN_PIL,stay:1}, ai:{hpX:0.75,atkX:0.75}},
  c24_12_3:{ep:12, anc:{mid:3024, tier:3, tune:{hp:2.4,atk:0.85}, minions:[]}, me:[1003,1070], must:1, board:'cn12', look:'agora', gim:{cut:{turn:3,msg:'グーの一団が 入ってきた！'}, phase:{turn:5,grid:CN_BAMBOO,look:'grove',msg:'外の竹の森へ！'}}},   // 白虎(勝つと仲間に)
  c24_14_2:{ep:14, foe:{n:'レオン', party:[cnFx(2077)]}, me:[1003,1070,1024], noPick:1, must:0, board:'cn14', look:'snow', gim:{ice:1,noIce:[2077]}, ai:{hpX:12.0,atkX:2.2}, maxTurn:7},   // レオン1回目(負けて進む。勝ちの場面が無いので勝てない形: 7番 持ちこたえたら打ち切り=負け・相手は倒しきれない体力)
  c24_15_3:{ep:15, foe:{n:'倉の番', party:[cnFx(1046),cnFx(1046),cnFx(1049),cnFx(1051)]}, me:[1003,1070,1025,1013], must:1, board:'cn15', look:'snow', gim:{ice:1}, ai:{hpX:0.9,atkX:0.85}},
  c24_16_2:{ep:16, foe:{n:'レオン', party:[cnFx(2077)]}, me:[1070,1024], noPick:1, must:1, board:'cn16a', look:'snow', gim:{ice:1}, ai:{hpX:0.5,atkX:0.45}},
  c24_16_4:{ep:16, anc:{mid:2053, tier:3, tune:{hp:2.1,atk:0.72}, minions:[]}, me:[1003,1025,1013], noPick:1, must:1, board:'cn16b', look:'snow', gim:{ice:1}},   // ドミニクのヒョウガイア(勝つと仲間に)
  c24_18_2:{ep:18, foe:{n:'ゲイリー', party:[cnFx(1010),cnFx(1015),cnFx(1015)]}, me:[1003,1024,2054,2031], noPick:1, must:0, board:'cn18', look:'aegean', gim:{ally:[2054,2031]}, ai:{hpX:10.0,atkX:1.6}, maxTurn:7},   // ためしの共闘(負けて進む・レンの子は、レンが動かす。勝てない形: 7番で打ち切り=負け・相手は倒しきれない体力)
  c24_19_4:{ep:19, foe:{n:'ワンの会社の船団', party:[cnFx(2008,{leader:true}),cnFx(2008),cnFx(2008),cnFx(2007),cnFx(2007)]}, me:[1003,1024,1025,2054,2031], noPick:1, must:1, board:'cn19', look:'aegean', wind:{dir:1}, gim:{ally:[2054,2031],chain:1}, ai:{hpX:0.3,atkX:0.4,winAll:true}},   // 船団(二人で一つの陣=レンの子はレンが動かす・風は山の方から・先頭を倒すと全部が1回止まる)
  c24_20_4:{ep:20, foe:{n:'ジュリア', party:[cnFx(2004,{leader:true}),cnFx(1032),cnFx(2042)]}, me:[1003,1024,2053], must:1, board:'cn20', look:'aegean', wind:{dir:-1,len:[3,3]}, gim:{limit:{turns:12,msg:'舟が 渦に流された…'}}, ai:{hpX:0.32,atkX:0.32}},   // 朱雀(風は向こう岸から=19話と逆・12番までに勝つ・勝つと仲間に)
  c24_21_4:{ep:21, foe:{n:'マックス', party:[cnFx(1044),cnFx(1071)]}, me:[1003,1070], must:1, board:'cn21', look:'agora', wind:{axis:'v',dir:1}, ai:{hpX:0.8,atkX:0.8}},
  c24_23_4:{ep:23, foe:{n:'放たれた群れ', party:[cnFx(1069),cnFx(1069),cnFx(2009),cnFx(2007),cnFx(1069)]}, me:[1003,1024,2053,2004,1070], noPick:1, must:1, board:'cn23', look:'agora', gim:{wave:{keep:5}}, special:{mode:'guard',turns:6,look:'people',wardHp:2.5}, ai:{hpX:0.6,atkX:0.6}},   // 持ちこたえる(倒しても次が来る・決めた番数を守りきる)
  c24_24_2:{ep:24, anc:{mid:3291, tier:4, tune:{hp:2.6,atk:0.85}, minions:[]}, me:[1024,2053,2004,1003], noPick:1, must:1, board:'cn24', look:'aegean', wind:{axis:'v',dir:-1}, gim:{ice:1,float:[3291]}} };   // 青龍(勝つと仲間に・風は台本どおり陸から=こちら→向こう)
{ let i=0; for(const k in CN_F){ const F=CN_F[k]; F.key=k; F.lv=F.lv0=cnLv(F.ep); F._ep=9000+(i++); if(F.foe) F.foe.noAdd=1;
  if(F.must===0&&F.foe){ F.maxTurn=F.maxTurn||7; F.ai=Object.assign({},F.ai,{hpX:Math.max((F.ai&&F.ai.hpX)||1,10)}); }   // 2026-12-15 負けて進む勝負(must:0 = 6話 雷の虎・7話 グー1回目・14話 レオン1回目・18話 ためし)は、勝ちの場面が無いか、勝ちの場面も負けの筋なので、勝つと話が食いちがっていた。勝てない形にする: 7番 持ちこたえたら打ち切り(時間切れ=残りの体力の多い相手の勝ち)・相手の体力は倒しきれない ×10 以上
  if(F.rounds) F.rounds=F.rounds.map(r=>Object.assign({},F,r,{rounds:null})); } }
const cnFNow=s=>{ const F=s.F, R=F&&F.rounds; return R?R[Math.min(R.length-1,(GF()[s.id+'_r']||0))]:F; };   // 続けて戦う勝負(7話夜)の、今の戦い
// me の 1024=ボルケン: 仲間に入る白虎は ふつうの姿(CN_ELDER)。古代の番号 3024 は技を覚えていない(相手として出す時だけ使う)ので、こちらの隊に入れると攻撃できなかった

// ---- 段の表 ----
const CN_STEPS=[]; const CN_BY={};
function S(o){ CN_STEPS.push(o); CN_BY[o.id]=o; return o; }
const sc=(ep,n,map,at,o)=>{ const key='c24_'+pad2(ep)+'_'+n; return S(Object.assign({id:key,ep,kind:'scene',key,map,at:at||'*'},o||{})); };
const bt=(ep,n,map,o)=>{ const key='c24_'+pad2(ep)+'_'+n; return S(Object.assign({id:key+'b',ep,kind:'battle',key,map,at:'*',F:CN_F[key]},o||{})); };
const go=(ep,id,map,to,at,o)=>S(Object.assign({id:'c24_'+pad2(ep)+'_'+id,ep,kind:'go',map,to,toAt:at,at:'*'},o||{}));
const tp=(ep,id,map,x,z,yaw,o)=>S(Object.assign({id:'c24_'+pad2(ep)+'_'+id,ep,kind:'tp',map,x,z,yaw,at:'*'},o||{}));
const fn=(ep,id,map,f,o)=>S(Object.assign({id:'c24_'+pad2(ep)+'_'+id,ep,kind:'fn',map,f,at:'*'},o||{}));
const B='cn_bund', BA='cn_bamboo', PL='cn_plateau', FO='cn_fossil', KA='cn_karst', PIL='cn_pillars', GO='cn_gorges', KU='cn_kunlun', SE='cn_sea', TH='cn_thunder', BD='cn_border', OA='cn_oasis', LK='cn_lake', DW='cn_deepwood', PS='cn_pass';
// === 恐竜の秘境(1〜8話) ===
// 第1話 道が切れる(空港→乗り場→ロボタクシー→国境の村→秘境の入口)
sc(1,1,B,'*',{bg:'cn_port',tod:'noon',objAway:'丘の空の船乗り場から、中国へ'});
sc(1,2,B,'*',{bg:'cn_port'});
sc(1,3,B,'*',{bg:'cn_car'});
go(1,'g',B,BD,'from_road',{tod:'evening'});   // 国境の村と秘境の入口
sc(1,4,BD,'石段の上',{obj:'石段を上って、国境の村へ'});
sc(1,5,BD,'秘境の入口',{obj:'村の裏の石段を下りて、秘境の入口へ'});
// 第2話 秘境の主(足あとの道→水場→ティラノス1回目→野営)
sc(2,1,BD,'足あとの道',{obj:'足あとを追って、森の奥へ'});
go(2,'g',BD,OA,'from_border',{tod:'evening'});   // 秘境の水場
sc(2,2,OA,'水場のほとり',{obj:'足あとを追って、水場へ'});
sc(2,3,OA);
bt(2,4,OA);
sc(2,5,OA);
sc(2,6,OA,'*',{bg:'cn_camp_night',tod:'night'});
// 第3話 空の目(勝負なし)
sc(3,1,OA,'*',{tod:'morning'});
sc(3,2,OA); sc(3,3,OA);
sc(3,4,OA,'*',{bg:'cn_camp_night',tod:'night'}); sc(3,5,OA,'*',{bg:'cn_camp_night'}); sc(3,6,OA,'*',{bg:'cn_camp_night'});
// 第4話 首の番号(霧の湖・勝負なし)
go(4,'g',OA,LK,'from_oasis',{tod:'morning'});   // 霧の湖
sc(4,1,LK,'湖の入口',{obj:'草の中の道を、霧の湖へ'});
sc(4,2,LK,'湖のほとり',{obj:'霧の湖のほとりへ'});
sc(4,3,LK,'*',{tod:'noon'}); sc(4,4,LK);
sc(4,5,LK,'*',{tod:'evening'});
// 第5話 森の壁(深い森→火→ティラノス2回目・3回目→流れのそば)
sc(5,1,LK,'*',{tod:'morning'});
go(5,'g',LK,DW,'from_lake',{tod:'noon'});   // 深い森と原
sc(5,2,DW,'境の道',{obj:'深い森の中へ'});
sc(5,3,DW,'*',{bg:'cn_wild'}); sc(5,4,DW,'*',{bg:'cn_wild_dusk'});
sc(5,5,DW,'森のはずれ',{obj:'黒い帯をたどって、森の外へ'});
bt(5,6,DW);
bt(5,7,DW,{tod:'evening'});
sc(5,8,DW,'*',{bg:'cn_camp_night',tod:'night'});
// 第6話 雷の虎(草原・負けて進む)
go(6,'g',DW,PL,'from_fossil',{tod:'morning'});   // 草原=西の高原の道
sc(6,1,PL); sc(6,2,PL);
sc(6,3,PL,'*',{tod:'noon'}); sc(6,4,PL);
bt(6,5,PL);
sc(6,6,PL);
sc(6,7,PL,'*',{tod:'evening'});
sc(6,8,PL,'*',{bg:'cn_camp_night',tod:'night'}); sc(6,9,PL,'*',{bg:'cn_camp_night'});
// 第7話 炎の王(谷の口・グー1回目=負けて進む・夜の岩場でティラノス)
go(7,'g',PL,FO,'from_plateau',{tod:'morning'});   // 谷の口の荒れ地=化石の谷
sc(7,1,FO); sc(7,2,FO,'*',{bg:'cn_wild',tod:'noon'});
sc(7,3,FO,'骨の広場',{obj:'尾根を下りて、谷の口へ'});
bt(7,4,FO);
sc(7,5,FO,'*',{tod:'evening'});
sc(7,6,FO,'*',{bg:'cn_camp_night',tod:'night'});
bt(7,7,FO);
sc(7,8,FO,'*',{bg:'cn_camp_night'});
sc(7,9,FO,'*',{tod:'dawn'});
// 第8話 群れごと(ティラノス7回目→仲間に・峠でグー2回目・鉱山の村)
sc(8,1,FO);
bt(8,2,FO,{tod:'morning',post:()=>cnJoin(1070)});
go(8,'g',FO,PS,'from_fossil',{tod:'noon'});   // 峠と鉱山の村
sc(8,3,PS,'峠',{obj:'運び道を追って、峠へ'});
bt(8,4,PS);
sc(8,5,PS,'鉱山の村',{obj:'峠を越えて、鉱山の村へ',tod:'evening'});
sc(8,6,PS,'*',{bg:'cn_room_night',tod:'night'});
sc(8,7,PS,'村の入口',{obj:'坂を下りて、村の入口へ',tod:'morning'});
sc(8,8,PS,'村の水場',{obj:'村のまん中の、石の水場へ',bg:'cn_village_night',tod:'night'});
// === 四川(9〜12話) ===
// 第9話 竹の森(勝負なし)
sc(9,1,PS,'*',{bg:'cn_village_night'});
go(9,'g',PS,BA,'from_bund',{tod:'morning'});
sc(9,2,BA); sc(9,3,BA);
sc(9,4,BA,'竹海の村',{obj:'竹の小道を通って、村の坂へ'});
sc(9,5,BA);
sc(9,6,BA,'*',{bg:'cn_room',tod:'evening'});
sc(9,7,BA,'*',{tod:'night'});
sc(9,8,BA,'*',{bg:'cn_village_night'}); sc(9,9,BA,'*',{bg:'cn_room_night'});
// 第10話 石の陣(アーサー)
sc(10,1,BA,'*',{bg:'cn_room',tod:'morning'}); sc(10,2,BA,'*',{bg:'cn_room'});
go(10,'g',BA,PIL,'valley',{tod:'morning'});   // 石の柱の谷(谷の入口)
sc(10,3,PIL);
bt(10,4,PIL);
sc(10,5,PIL);
go(10,'g2',PIL,BA,'from_plateau',{tod:'evening'});
sc(10,6,BA,'*',{bg:'cn_village_dusk'});
sc(10,7,BA);
// 第11話 橋と三回目(勝負なし)
sc(11,1,BA,'*',{tod:'morning'}); sc(11,2,BA);
go(11,'g',BA,PIL,'bridge',{tod:'morning'});   // 谷の北のつり橋
sc(11,3,PIL);
sc(11,4,PIL,'*',{bg:'cn_wild'});
tp(11,'t',PIL,-3,32,3.14159);   // 石の柱の谷の入口
sc(11,5,PIL,'*',{tod:'evening'});
go(11,'g2',PIL,BA,'from_plateau',{tod:'night'});
sc(11,6,BA,'*',{bg:'cn_village_night'});
sc(11,7,BA,'*',{bg:'cn_village',tod:'morning'}); sc(11,8,BA,'*',{bg:'cn_room'});
sc(11,9,BA);
// 第12話 封印(白虎)
sc(12,1,BA,'丘の塔',{obj:'山の上の研究所の跡(丘の塔)へ'});
sc(12,2,BA,'*',{bg:'cn_ruins'});
bt(12,3,BA,{post:()=>{ cnJoin(3024); cnParty5(); }});
sc(12,4,BA);
sc(12,5,BA,'*',{bg:'cn_village_night',tod:'night'});
sc(12,6,BA,'*',{tod:'morning'});
// === ロシア国境(13〜16話) ===
// 第13話 氷の道(勝負なし)
sc(13,1,BA,'*',{bg:'cn_car'});
go(13,'g',BA,KU,'from_capital',{tod:'noon'});   // 国境の湖の町=雪の高原
sc(13,2,KU,'*',{bg:'cn_room'});
sc(13,3,KU);
sc(13,4,KU,'観測所',{obj:'氷の道の入口の関所へ'});
sc(13,5,KU,'*',{tod:'evening'});
sc(13,6,KU,'*',{bg:'cn_room_night',tod:'night'});
sc(13,7,KU);
sc(13,8,KU,'*',{bg:'cn_room_night'});
// 第14話 最強(レオン・負けて進む)
sc(14,1,KU,'*',{tod:'morning'});
sc(14,2,KU);
bt(14,2,KU);
sc(14,3,KU);
sc(14,4,KU,'*',{tod:'evening'});
sc(14,5,KU,'*',{bg:'cn_room_night',tod:'night'}); sc(14,6,KU,'*',{bg:'cn_snow_night'}); sc(14,7,KU,'*',{bg:'cn_room_night'}); sc(14,8,KU,'*',{bg:'cn_room_night'});
// 第15話 倉(倉の番)
sc(15,1,KU,'*',{bg:'cn_room',tod:'morning'});
sc(15,2,KU,'*',{tod:'night'});
sc(15,3,KU);
bt(15,3,KU);
sc(15,4,KU);
sc(15,5,KU,'*',{bg:'cn_room_night'}); sc(15,6,KU,'*',{bg:'cn_room_night'});
// 第16話 玄武(レオン2回目・ドミニクのヒョウガイア)
sc(16,1,KU,'*',{tod:'dawn'});
sc(16,2,KU,'*',{tod:'morning'});
bt(16,2,KU);
sc(16,3,KU);
sc(16,4,KU);
bt(16,4,KU,{post:()=>cnJoin(2053)});
sc(16,5,KU);
sc(16,6,KU,'*',{tod:'noon'});
sc(16,7,KU,'*',{bg:'cn_harbor'});
// === 南と大河の港(17〜20話) ===
// 第17話 南の港(勝負なし)
sc(17,1,KU,'*',{bg:'cn_river_night'});
go(17,'g',KU,KA,'from_fossil',{tod:'morning'});   // 南の港=南の山(陽朔の西街=港の通り)
sc(17,2,KA);
sc(17,3,KA,'*',{bg:'cn_room'});
sc(17,4,KA,'古い桟橋',{obj:'港の外れの古い桟橋へ',tod:'evening'});
sc(17,5,KA,'*',{bg:'cn_room_night',tod:'night'});
sc(17,6,KA,'*',{bg:'cn_river_night'});
// 第18話 二人で一つの陣(ためしの共闘・負けて進む)
sc(18,1,KA,'*',{bg:'cn_room',tod:'morning'});
sc(18,2,KA,'*',{tod:'noon'});
bt(18,2,KA);
sc(18,3,KA);
sc(18,4,KA,'*',{tod:'evening'});
sc(18,5,KA,'*',{bg:'cn_room'});
sc(18,6,KA,'*',{bg:'cn_room_night',tod:'night'}); sc(18,7,KA,'*',{bg:'cn_village_night'}); sc(18,8,KA,'*',{bg:'cn_river_night'});
// 第19話 夜明けの風(船団)
sc(19,1,KA,'*',{bg:'cn_river_dawn',tod:'dawn'});
sc(19,2,KA,'*',{bg:'cn_village_night'});
sc(19,3,KA,'*',{bg:'cn_river_dawn'});
sc(19,4,KA);
bt(19,4,KA);
sc(19,5,KA,'*',{tod:'morning'});
sc(19,6,KA); sc(19,7,KA,'*',{tod:'noon'});
// 第20話 朱雀(ジュリア・2026-12-16 オーナー: ジュリアン→ジュリア・シャオに改名・女性)
sc(20,1,KA,'*',{bg:'cn_village_night',tod:'night'}); sc(20,2,KA,'*',{bg:'cn_village_night'}); sc(20,3,KA,'*',{bg:'cn_river_night'});
sc(20,4,KA,'*',{tod:'dawn'});
bt(20,4,KA,{post:()=>cnJoin(2004)});
sc(20,5,KA,'*',{tod:'morning'});
sc(20,6,KA,'*',{tod:'noon'});
sc(20,7,KA,'*',{bg:'cn_harbor'});
// === 東の海(21〜24話) ===
// 第21話 英雄の町(マックス)
go(21,'g',KA,B,'from_bamboo',{tod:'noon'});   // 東の海の港町=上海
sc(21,1,B); sc(21,2,B); sc(21,3,B);
sc(21,4,B,'外灘',{obj:'大通りを東へ、港の岸壁へ'});
bt(21,4,B);
sc(21,5,B);
sc(21,6,B,'*',{bg:'cn_room_night',tod:'night'}); sc(21,7,B,'*',{bg:'cn_ship_night'});
// 第22話 三段目(勝負なし)
sc(22,1,B,'*',{bg:'cn_room',tod:'morning'}); sc(22,2,B,'*',{bg:'cn_room'});
sc(22,3,B,'*',{tod:'evening'});
sc(22,4,B,'*',{bg:'cn_camp_night',tod:'night'});
sc(22,5,B,'*',{bg:'cn_room_night'});
// 第23話 止まる群れ(持ちこたえる)
sc(23,1,B,'*',{tod:'evening'}); sc(23,2,B);
sc(23,3,B,'*',{bg:'cn_city_night',tod:'night'});
sc(23,4,B);
bt(23,4,B);
sc(23,5,B);
sc(23,6,B,'*',{bg:'cn_ship_night'});
// 第24話 青龍(ワン)
go(24,'g',B,SE,'from_bund',{tod:'dawn'});   // 防波堤=東の海
sc(24,1,SE);
sc(24,2,SE,'防波堤の先',{obj:'防波堤の先へ'});
bt(24,2,SE,{post:()=>cnJoin(3291)});
sc(24,3,SE,'*',{tod:'morning'});
sc(24,4,SE);
go(24,'g2',SE,B,'from_sea',{tod:'morning'});
sc(24,5,B);
go(24,'g3',B,BD,'outskirts',{tod:'noon'});   // 国境の村の外れ(秘境の入口)
sc(24,6,BD,'*',{post:()=>{ flag('cn_dragon'); flag('c30'); }});   // c30=エジプト編の始まり
{ let t=null; CN_STEPS.forEach((s,i)=>{ const n=CN_STEPS[i+1]; s.last=!n||n.ep!==s.ep; if(s.kind==='go') t=s.tod||null; else if(s.tod) t=s.tod; s.todE=t; }); }   // todE=その段の時刻(地図に入った時から引きつぐ)

// ---- 仲間に入る(8話ティラノス・12話白虎・16話ヒョウガイア・20話フェニク・24話セイリュウ)。もう持っていれば足さない ----
function cnJoin(mid,quiet){ const Pg=window.Progress; if(!(Pg&&Pg.state&&Pg.state())) return; const to=CN_ELDER[mid]||mid, m=Pg.mon&&Pg.mon(to); if(!m) return;
  try{ if(m.role==='fusion'){ grLearn(to); } else if(!(Pg.hasLine(to)&&Pg.knowsForm(to))){ const L=Pg.leader&&Pg.leader(); Pg.obtain(to,(L&&L.lv)||cnLv(1),'story'); } if(SAVE&&Pg.lineOf){ SAVE.evoFx=SAVE.evoFx||{}; for(const id of Pg.lineOf(to)) SAVE.evoFx[id]=1; }   /* 入った子の系統は、あとから「進化できるようになった」の知らせを出さない(その姿で入ったので) */ if(Pg.save) Pg.save(); }catch(e){ console.warn('cnJoin',e&&e.message); }
  followersSet(); if(!quiet) toast(monName(mid)+'が仲間になった！'); }
function cnParty5(){ const Pg=window.Progress; if(Pg&&Pg.state&&Pg.state()&&Pg.partyMax()<5) Pg.setPartyMax(5); }   // 連れて歩けるのが5体に(前は中国の大会の優勝=cn_champ。24話版に大会は無いので、白虎が入る12話で)

// ---- 選ぶ窓(エジプト編の謎が使う。まちがえても選び直せる) ----
function cnAsk(label,opts){ return new Promise(res=>{ const w=document.createElement('div'); w.id='cnAsk';
  w.style.cssText='position:fixed;left:50%;bottom:calc(150px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:30;display:flex;flex-direction:column;gap:10px;width:min(88vw,420px);pointer-events:auto';
  const h=document.createElement('div'); h.textContent=label; h.style.cssText='align-self:center;padding:6px 18px;border-radius:999px;background:#2c3e66;color:#fff;font-weight:800;font-size:15px'; w.appendChild(h);
  opts.forEach((t,i)=>{ const b=document.createElement('button'); b.textContent=t; b.dataset.i=i; b.className='cnAskB';
    b.style.cssText='padding:13px 16px;border-radius:14px;border:2px solid #fff;background:rgba(255,250,240,.96);color:#2c3e66;font:inherit;font-size:16px;font-weight:800;text-align:left';
    b.onclick=e=>{ e.stopPropagation(); w.remove(); res(i); }; w.appendChild(b); });
  document.body.appendChild(w); }); }

// ---- 段を進める ----
function cnFill(f){ let last=-1; CN_STEPS.forEach((s,i)=>{ if(f[s.id]) last=i; }); for(let i=0;i<last;i++){ const s=CN_STEPS[i]; if(!f[s.id]&&(s.kind==='go'||s.kind==='tp')) f[s.id]=1; } }   // あとから足した「地図を移る」段(8話の峠へ)は、先の段が済んでいれば済みにする(途中のセーブを前へ戻さない)
function cnCur(){ const f=GF(); if(!cnOn()) return null; for(const s of CN_STEPS) if(!f[s.id]) return s; return null; }
function cnHere(s){ if(!s||s.map!==MAP) return false; if(!s.at||s.at==='*') return true; return (Array.isArray(s.at)?s.at:[s.at]).includes(AREA); }
let CN_RUN=false, CN_RETRY=false;
async function cnRun(){ if(CN_RUN) return; CN_RUN=true;
  try{ for(let g=0;g<400;g++){ const s=cnCur(); if(!s||!cnHere(s)||STORY||TRANS||ENC) break; const ok=await cnStep(s); cnTrials(); if(!ok) break; } }
  catch(e){ console.error('cn story',e); }
  finally{ CN_RUN=false; objUpdate(); } }
// 場面: 本物の絵(CN_ART)があれば全画面でその絵(行ごとに替える)・無ければ仮の絵(s.bg)か地図の上
async function cnScene(k,s){ const L0=SC[k]; if(!L0||!L0.length) return; const A=cnArt(k);
  if(A.length){ const L=L0.slice(); let first=null; for(const a of A){ const i=a.at==null?(a===A[0]?0:-1):(typeof a.at==='number'?a.at:L.findIndex(x=>x&&typeof x.t==='string'&&x.t.startsWith(a.at))); if(i<0||i>=L.length) continue; L[i]=Object.assign({},L[i],{bg:a.k,bgF:1}); if(i===0) first=a.k; }
    await runScene(L,{bg:first||A[0].k}); return; }
  if(s&&s.bg) await runScene(L0,{bg:s.bg}); else await storyField(k); }
async function cnStep(s){ const f=GF(); if(!f.cn24Mig) f.cn24Mig=1;   // 24話版で始めた印(古いセーブの移しかえ cnMigrate をかけない)
  if(s.todE&&s.kind!=='go'&&TODN!==s.todE&&TOD[s.todE]) setTime(s.todE,true);
  if(s.kind==='scene'){ await cnScene(s.key,s); }
  else if(s.kind==='go'){ await goMap(s.to,s.toAt); if(MAP!==s.to) return false; if(s.tod&&TOD[s.tod]) setTime(s.tod,true); }
  else if(s.kind==='tp'){ await cnTp(s.x,s.z,s.yaw); }
  else if(s.kind==='fn'){ await s.f(); }
  else if(s.kind==='battle'){ const b=f[s.id+'_b'];
    if(!b){ CN_RETRY=false; await cnFight(s); return false; }
    const win=b===2; await cnInbLeft(s.key);   // 勝負が早く終わって出なかった勝負中の台詞を先に流す(続けて戦う勝負は 1戦ごと)
    if(win&&s.F.rounds){ const r=(f[s.id+'_r']||0)+1; if(r<s.F.rounds.length){ f[s.id+'_r']=r; delete f[s.id+'_b']; saveGame(); CN_RETRY=false; await cnFight(s); return false; } }   // 続けて戦う勝負: 次の戦いへ
    await cnScene(s.key+((win&&SC[s.key+'w'])?'w':'l'),s);   // 負けて進む勝負(勝った時の場面が無い=14話レオン・18話ためし)は、勝っても負けの場面で先へ
    if(!win&&s.F.must){ delete f[s.id+'_b']; CN_RETRY=true; saveGame(); objUpdate(); return false; } }   // 勝つまで: その場の「もう一度勝負」のボタンから(ギリシャ編と同じ)
  if(s.post) await s.post();
  flag(s.id); if(s.last) flag('c24_'+pad2(s.ep)); saveGame(); followersSet(); return true; }
async function cnTp(x,z,yaw){ TRANS=true; fadeEl.classList.add('on'); await sleep(260);
  HERO.x=x; HERO.z=z; if(yaw!=null) HERO.yaw=yaw; HERO.speed=0; HERO.dir=null; CAM.tx=x; CAM.tz=z; HERO.y=groundAt(x,z); CAM.ty=HERO.y; partnerPlace();
  await settleMap(2500); LAST=performance.now(); fadeEl.classList.remove('on'); await sleep(260); TRANS=false; AREA=zoneAt(HERO.x,HERO.z)||D.name; saveGame(); }
// 勝負を始める(人=仮の相手を今の場所に・古代=仮の古代を今の場所に)。隊と相手は表(CN_F)どおり=ギリシャ編の grFightOpt が組む
async function cnFight(s){ const F=cnFNow(s);
  GR_TEAM=await grPickTeam({F});
  const stop=cnInb(s.key,F.m);
  try{
    if(F.anc){ const o={id:F.anc.mid, ancient:1, tier:F.anc.tier, lv:F.lv, h:1.6, size:9, flag:'cn24_w_'+s.id, x:HERO.x, z:HERO.z-3}; await startEncounter({type:'wild', m:{o, x:o.x, z:o.z, wild:true, stub:1}, gr:{s,F}, cn:s}); }
    else { const n=stubFoe({n:F.foe.n, trainer:1, party:F.foe.party.map(x=>Object.assign({lv:F.lv},x))}); await startEncounter({type:'trainer', n, gr:{s,F}, cn:s}); }
  } finally{ stop(); } }
// 勝負の中の台詞(場面 key+'m1','m2',…)。ギリシャ編の吹き出し(grInbStart: 盤の上の側・さわれない・1.5〜3秒で消える)で、区切りごとに出す。
//  はじめの区切り=1番目の番 / 間の区切り=3番目の番から(2つある時は 3・5番目) / 終わりの区切り=相手の体力が4割を切った時(か 7番目の番)
const CN_INB_T={};
// 2026-12-15 勝負の中の吹き出しは番の数で出すので、早く勝つ・早く負けると出ないまま次へ進み、筋が飛んでいた(12話 じいちゃんが初めて出る・19話 ゲイリーが先頭を打つ など)。
//  勝負が終わった時に、まだ画面に出ていない m の行があれば、勝ち/負けの場面の前に順に流す(全部の勝負に効く)
async function cnInbLeft(key){ const T=CN_INB_T[key]; delete CN_INB_T[key]; if(!T) return; const left=T.C.flat().filter(L=>L&&!T.shown.has(L)); if(left.length) await runScene(left,{field:true}); }
function cnInb(key,one){ const C=[]; for(let i=1;i<=9&&SC[key+'m'+i];i++) if(!one||one===i) C.push(SC[key+'m'+i]); if(!C.length||!storyOn()) return ()=>{};
  const mid=[C[0]]; GR_BT[key]={mid}; const stop=grInbStart(key); let ci=1, hp0=0;
  const T=CN_INB_T[key]={C,shown:new Set()};   // 画面に見えた行を覚える(勝負が早く終わって出なかった行は、勝ち/負けの場面の前に流す=cnInbLeft)
  const iv=setInterval(()=>{ try{ const el=document.getElementById('grInb'); if(el&&el.style.display!=='none'&&el.style.opacity!=='0'){ const tx=(el.lastChild&&el.lastChild.textContent)||''; if(tx) for(const L of C.flat()) if(L&&typeof L.t==='string'&&L.t.includes(tx)) T.shown.add(L); } }catch(e){}
    try{ const st=window.MonBattle&&MonBattle._dbg&&MonBattle._dbg.state; if(!st||st.phase!=='battle'||ci>=C.length) return;
      const foes=Object.values(st.units||{}).filter(u=>u&&u.owner===1), hp=foes.reduce((a,u)=>a+Math.max(0,+u.hp||0),0), mx=foes.reduce((a,u)=>a+(+u.maxhp||0),0); hp0=Math.max(hp0,mx);
      const last=ci===C.length-1, k=ci-1;   // k=間の区切りの何番目か
      if(last?(st.turn>=7||(hp0>0&&hp/hp0<0.4)):(st.turn>=3+2*k)) mid.push(C[ci++]); }catch(e){} },400);
  return ()=>{ clearInterval(iv); stop(); delete GR_BT[key]; }; }
// 古代テリオンの「試し」(物語で仲間になった白虎・玄武・朱雀・青龍は、そのあと地図に残る): 地図の wild[].trial の旗のあとは、近づいても始まらず「再戦」のボタンから
function cnTrials(){ if(!cnOn()||!MONS) return; const f=GF(); for(const m of MONS){ if(m.o.trial&&f[m.o.trial]) m.rematch=true; } }

// ---- 目的の表示 ----
const CN_MAPJ={cn_bund:'東の海の港町',cn_bamboo:'竹の森の村',cn_plateau:'草原',cn_fossil:'谷の口',cn_karst:'南の港',cn_pillars:'石の柱の谷',cn_gorges:'北の大河',cn_capital:'古い都',cn_kunlun:'国境の湖の町',cn_sea:'港の防波堤',cn_thunder:'東の島',cn_border:'国境の村',cn_oasis:'秘境の水場',cn_lake:'霧の湖',cn_deepwood:'深い森',cn_pass:'峠'};
function cnObjText(f){ const s=cnCur(); if(!s) return null; if(CN_RETRY&&s.kind==='battle') return 'もう一度、勝負する'; if(MAP!==s.map) return s.objAway||(CN_MAPJ[s.map]+'へ'); return s.obj||''; }
const CN_OLD=['cn_bund','cn_bamboo','cn_dojo','cn_plateau','guard_w','cn_fossil','cn_kagu','cn_karst','guard_s','cn_pillars','cn_gorges','guard_n','cn_thunder','cn_nue','cn_sajin','cn_capital','cn_champ','cn_kunlun','cn_setsu','cn_sea','cn_ransom','cn_dragon'];   // 本体の古い中国の並び(目的の表示)を飛ばすための旗

// ---- 古いセーブ(30話版の中国編を進めていた人): 一度だけ(旗 cn24Mig)。設計の案A ----
//  途中だった人(30話版の段の旗あり・c30 なし)=新しい1話の頭から(中国の地図にいたら空港へ移す)。手持ち・Lv・図鑑・お金はそのまま
//  終わっていた人(c30 あり)=新しい中国編は「済み」(24話の旗を全部立てる)＋ティラノスと四神を仲間に(読みこんだあと cnMigGive)。先(エジプト以降)はそのまま
function cnMigrate(sv){ const f=sv&&sv.flags; if(!f) return; if(!f.cnMap2){ f.cnMap2=1; if(sv.map==='cn_sea'||sv.map==='cn_pillars') sv.x=sv.z=null; }   // 2026-12-15 形が変わった地図(前の島の上で記録した人が海の中から始まった)は、一度だけ地図の入口から
  if(f.cn24Mig) return; f.cn24Mig=1; if(!f.ep30) return;
  const old=Object.keys(f).some(k=>/^c(0[1-9]|[12]\d|30)_[0-9a-z]+$/.test(k)&&!/^c24_\d\d(_|$)/.test(k));   // 30話版の段の旗(c01_1〜c30_4)
  if(f.cn_dragon&&!f.c30) f.c30=1;
  if(f.c30){ for(const s of CN_STEPS){ f[s.id]=1; if(s.kind==='battle') f[s.id+'_b']=2; if(s.last) f['c24_'+pad2(s.ep)]=1; } f.cn24Give=1; return; }
  if(old&&typeof sv.map==='string'&&sv.map.startsWith('cn_')){ sv.map='cn_bund'; sv.x=sv.z=null; sv.tod='noon'; } }
function cnMigGive(){ const f=SAVE&&SAVE.flags; if(!f||!f.cn24Give) return; if(!(window.Progress&&Progress.state&&Progress.state())) return; delete f.cn24Give; for(const id of [1070,3024,2053,2004,3291]) cnJoin(id,true); cnParty5(); saveGame(); }

// ---- 本体とギリシャのしかけにつなぐ(ここで包む。本体の html は直さない) ----
function cnInit(){ for(const k in CN_SC) for(const L of CN_SC[k]) if(L&&L.w==null) L.keep=1;   // 24話版の語りは全部出す(名前の入る語りを消す仕組み narDrop は、確定した文にはかけない。「ロボット」「ユキヒョウ」がエジプト・北欧の人の名前(ボット・ユキ)に当たって消えていた)
  Object.assign(SC,CN_SC); toastEl.style.zIndex=40; Object.assign(WHO,{hao:'リュウ'});
  GR_BOARD_T.i='ice'; for(const k in CN_BOARDS) GR_BOARDS[k]=CN_BOARDS[k];
  for(const k in CN_F) GR_SCRIPT[CN_F[k]._ep]={head:0};   // 隊は表の姿のまま出る(一段目に戻さない。台詞の「進化！」は勝負の前の場面)
  for(const k in CN_BG) BG_ALIAS[k]=CN_BG[k];
  const _grBg=grBg; grBg=function(b){ const a=CN_BG[b]; if(a){ if(ST&&ST.bg) ST.bg.style.filter=CN_FILT[a[1]]||''; return a[0]; } return _grBg(b); };
  fetch('intro/cn24_art.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).then(j=>{ for(const k in j){ const v=j[k]; if(!v) continue; const o=(typeof v==='object')?v:{}; CN_ART[k]=o; const ver=typeof v==='string'?v:o.v; if(ver) BG_VER[k]=ver; if(o.has!=null) IMG_HAS[k]=String(o.has); } }).catch(()=>{});
  // 場所に入った時: 中国の地図はどこでも、今の段がここなら流す
  for(const m of Object.keys(CN_MAPJ)){ AREA_RULE[m+':*']=f=>{ const s=cnCur(); return (s&&cnHere(s)&&!CN_RETRY)?cnRun:null; };
    MAP_TOD_RULE[m]=f=>{ const s=cnCur(); if(!s) return null; if(s.kind==='go') return (s.to===m&&TOD[s.tod])?s.tod:null; return (s.map===m&&s.todE&&TOD[s.todE])?s.todE:null; }; }   // 地図の時刻は今の段から
  // 負けた勝負のやり直し: その場の「もう一度勝負」のボタン(ギリシャ編の調べる場所 gr_retry を借りる)
  const _gs=grSpots; grSpots=function(best,bd){ if(storyOn()&&CN_RETRY&&!STORY&&!ENC&&!TRANS&&cnHere(cnCur())){ GR_RETRY_SPOT.x=HERO.x; GR_RETRY_SPOT.z=HERO.z; return {best:{n:'もう一度勝負', spot:GR_RETRY_SPOT}, bd:0}; } return _gs(best,bd); };
  const _rr=SPOT_RULE.gr_retry; SPOT_RULE.gr_retry=f=>_rr(f)||(CN_RETRY?(()=>{ CN_RETRY=false; return cnRun(); }):null);
  // 勝負の盤・風・専用の決まり(隊と相手は grFightOpt が表から組んだあと)
  const _bo=grBattleOpt; grBattleOpt=function(e,opt){ _bo(e,opt); if(!storyOn()) return; const s=cnStepOf(e);
    if(s&&s.F){ const F=(e.gr&&e.gr.F)||s.F; if(F.wind) opt.wind=typeof F.wind==='object'?Object.assign({},F.wind):true; if(F.maxTurn) opt.maxTurn=F.maxTurn; if(F.gim){ opt.gim=Object.assign({},F.gim); if(F.gim.phase) opt.gim.phase=Object.assign({},F.gim.phase,{grid:F.gim.phase.grid.map(r=>r.split('').map(c=>GR_BOARD_T[c]||'plain'))}); } if(F.special) opt.special=Object.assign({},F.special); if(F.size) opt.size=F.size; }
    if(e.m&&!e.m.stub&&CN_ELDER[+e.m.o.id]){ const to=CN_ELDER[+e.m.o.id]; opt.recruit=l=>Progress.learnBoss(Object.assign({},l,{mid:to})); } };   // 地図に残った白虎・青龍の再戦: 倒すとふつうの姿で覚える
  const _ab=grAfterBattle; grAfterBattle=function(e,win){ const s=storyOn()&&cnStepOf(e); if(s){ SAVE.flags[s.id+'_b']=win?2:1; return {after:null,next:()=>cnRun(),keep:true}; } return _ab(e,win); };
  // 着いた時: 再戦の印・古いセーブの仲間・地図がずれていたら今の段の地図へ(出口は物語が終わるまで閉じているので、歩いては行けない)
  const _ar=grArrive; grArrive=function(){ cnTrials(); cnMigGive(); _ar();
    if(cnOn()&&!TESTMODE&&MAP&&MAP.startsWith('cn_')){ const s=cnCur(); if(s&&s!==CN_STEPS[0]&&s.map!==MAP&&!STORY&&!ENC) setTimeout(()=>{ if(!STORY&&!ENC&&!TRANS&&cnCur()===s&&MAP!==s.map) goMap(s.map).then(()=>cnRun()); },600); } };
  const _ot=objText; objText=function(){ const f=SAVE?SAVE.flags:{}; if(!f.arrived||TESTMODE||!f.ep30||!storyOn()) return _ot();
    if(!f.c30){ const t=cnObjText(f); if(t!=null) return t; }
    const real=SAVE.flags, fake=Object.assign({},real); for(const k of CN_OLD) fake[k]=1; SAVE.flags=fake; try{ return _ot(); } finally{ SAVE.flags=real; } };   // 中国編のあと: 本体の古い中国の並びを飛ばして、エジプト編の目的へ
  const _ep=enterPlace; enterPlace=function(n){ if(n==='上海の研究所') n='アーク研究所';
    if(n==='道しるべ'&&MAP&&MAP.startsWith('cn_')){ toast(GF().c24_24?'この先へ行ける':'今は、先にやることがある'); return; }
    return _ep(n); };
  const _cg=contGame; contGame=async function(sv){ if(sv&&sv.flags){ cnMigrate(sv); cnFill(sv.flags); } return _cg(sv); };
  window.CN_DBG={ cur:()=>{ const s=cnCur(); return s&&{id:s.id,ep:s.ep,map:s.map,at:s.at,kind:s.kind}; }, steps:CN_STEPS, run:()=>cnRun(), here:()=>cnHere(cnCur()), obj:()=>cnObjText(GF()), retry:()=>CN_RETRY, art:CN_ART, fights:CN_F, join:cnJoin }; }
function cnStepOf(e){ if(!e) return null; if(e.cn) return e.cn; return null; }

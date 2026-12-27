// ============================================================================
// 中国編の物語のしかけ(40話版・2026-12-17 Windows。前の24話版を全部入れ替えた。正本: テリオンアニメ/あらすじ_中国編40話_全話_v14_20261217.md と 台本_中国編_40話版)。
//  台詞は story/cn_scenes.js(story/cn40_build.js が cn40_src/epNN.json から作る。台本の山場を短くまとめた物。行の f=顔の表情)。
//  ギリシャ編の共通のしかけ(gr_story.js の AREA_RULE・startEncounter の after/next・勝負の表の組み立て grFightOpt・勝負の中の吹き出し grInbStart)の上にのせる。
//  流れ: 下の CN_STEPS を上から順に1つずつ。どの段も「終わった所で旗(段の id)を立てて記録」するので、どこでやめても続きから。
//   kind: scene=場面(地図の上で流す) / battle=勝負(勝ち負けを id+'_b' に記録→あとの場面 key+'w'/'l'→旗) / go=地図を移る(2026-12-20 から: ヤマトが自分で歩いて出口を通る。ride=乗り場で「乗る」を押した時だけ移る。auto=前のようにすぐ移る) / tp=同じ地図の中で場所を移る(今は使っていない) / fn=しかけ
//   near:[x,z,r]=その点のそばまで歩いて来た時(場所の名前では分けられない所)
//   map+at: その地図のその場所に入った時(at '*' はどこでも=前の段に続けて流す)。obj=目的の表示(その段を待っている間)
//  場面キー c40_NN_M(NN=話・M=場面の順)。話が終わった旗 c40_NN。40話の終わりに c30(北欧編の始まり)も立てる。
//   1話に 場面_1 → 勝負_2(m1・m2=勝負の中の吹き出し / w=勝った / l=負けた) → 場面_3。勝負が2つの話(5・7・22・23・30・37)は 場面_3 のあと 勝負_4 → 場面_5。勝負なしの話(8・12・32・40)は 場面_1 → 場面_2
//  地図(regions/make_china40.py の22枚): 入口=四川の村 cn_bamboo(ギリシャの丘の空の船から)／1話 村はずれ cn_border／禁区 2 霧の湿地 cn_oasis・3 空の群れの谷 cn_plateau・4 角の森 cn_deepwood・5 雷の岩場 cn_thunder・6 研究所の跡 cn_lake・7 グリザウルスの谷 cn_fossil
//   8・9・13 前線の谷 cn_front／10・12 四川の村／11 凍った山道 cn_kunlun／14・15 吊り橋と封印の岩 cn_pillars／16 四川の鉱山 cn_pass／17・24 四川のダム cn_gorges
//   18頭・19・37 海門・壁の外の町 cn_outer／18・20 海門の港 cn_sea／21 無人の工場の森 cn_factory／22・23 南嶺 cn_karst／25・28・31 北の荒野と北の門 cn_north／26・27・29・30・32・33 白雲の鉱山 cn_baiyun
//   34〜36 広東の港・艦隊の海 cn_fleet／38・39 防潮堤の上 cn_wall／40 四川の村→海門の港(防波堤の先の船で北欧へ)
//  ビャクガ=図鑑の 2083(ライガ＋レパルド)・ゲンブ=図鑑の 2084(2026-12-17 に図鑑へ足した。3D の体 n2083.glb・n2084.glb も同じ日に Tripo で作った)。ファイアレクス=図鑑の 2079(フォルコン＋ラプント。名前をカエンレクスから直した)。ロボット兵=ギラクワ・コクワッコ(硬い殻の子)を仮に
// ============================================================================
const CN_ELDER={3024:1024, 3291:291};   // 古の個体(古代のボルケン・青龍セイリュウ。40話版の白虎はビャクガ 2083)。仲間に入る時は、ふつうのボルケン・セイリュウの姿(進化の仕方)
const CN_GRIF=[1053,1054,1055];         // コグリフ系(北欧編のしかけが見ている)
const pad2=n=>String(n).padStart(2,'0');
const cnOn=()=>!!(storyOn()&&SAVE.flags&&SAVE.flags.ep30);
const CN_END='c40_40';   // 中国編が終わった旗(地図の出口 need もこれ)

// ---- 場面の絵 ----
//  本物の絵: intro/anime_cn40_NN_M(+w/l)(+a,b,c…).webp と、絵の一覧 intro/cn40_art.json。一覧にある場面だけ全画面の絵になり、無い場面は今までどおり地図の上で流す。絵コンテ=テリオンアニメ/絵コンテ_中国編40話版/
//   一覧の値: {at:その絵に替える行(頭の字か行の番号・無ければ a は場面の頭), has:'hero,elly'(絵の中に描いてある人=立ち絵を重ねない), v:'版', use:'ほかの絵の名前'(同じ絵をもう一度出す)}
const CN_ART={};   // 絵の一覧(cn40_art.json)。cnInit で読む
function cnArt(k){ const base='anime_cn41_'+k.slice(4), out=[]; for(const a in CN_ART){ if(a===base||(a.length===base.length+1&&a.startsWith(base)&&!SC['c40_'+a.slice(11)])) out.push(Object.assign({k:a},CN_ART[a])); } return out.sort((x,y)=>x.k<y.k?-1:1); }
// ---- 仮の背景(s.bg を書いた段だけ) ----
const CN_BG={ cn_port:['anime_tokyo_skyport',''], cn_car:['anime_airship_window',''], cn_wild:['anime_olive_hill',''], cn_wild_dusk:['anime_olive_hill','dusk'], cn_wild_dawn:['anime_olive_hill','dawn'], cn_camp_night:['anime_olive_hill','night'],
  cn_room:['anime_oliva_lab',''], cn_room_night:['anime_oliva_lab','night'], cn_village:['anime_oliva_plaza',''], cn_village_dusk:['anime_oliva_plaza','dusk'], cn_village_night:['anime_oliva_plaza','night'],
  cn_snow:['anime_olive_hill','snow'], cn_snow_night:['anime_europe_night',''], cn_river_night:['anime_europe_night',''], cn_river_dawn:['anime_aegean_dawn','dawn'], cn_harbor:['anime_greek_port',''], cn_harbor_dusk:['anime_greek_port','dusk'], cn_harbor_night:['anime_greek_port','night'],
  cn_sea_dawn:['anime_aegean_dawn',''], cn_city_night:['anime_tokyo_street','night'], cn_ruins:['anime_temple_ruins',''], cn_ruins_night:['anime_temple_ruins','night'], cn_ship_night:['anime_airship_cabin_night',''] };
const CN_FILT={ night:'brightness(.42) saturate(.7) hue-rotate(195deg)', dusk:'sepia(.35) saturate(1.25) brightness(.82)', dawn:'sepia(.18) brightness(.96) saturate(1.1)', snow:'brightness(1.12) saturate(.22) contrast(.9)' };

// ---- 勝負の相手(北欧編のしかけも使う: 地図にいる人はその人で。いなければ仮の相手を今の場所に) ----
const cnNpc=(name,x)=>NPCS.find(q=>q.o.n===name&&(x==null||q.o.x===x));
function cnFoe(o,name,x){ const q=name&&cnNpc(name,x);
  if(q&&Math.hypot(q.x-HERO.x,q.z-HERO.z)<16) return {o:Object.assign({},q.o,{party:o.party||q.o.party,n:o.n||q.o.n,scene:undefined,after:undefined,flagWin:undefined,rule:undefined,cnStep:undefined,ai:o.ai||q.o.ai}), x:q.x, z:q.z, g:q.g, rig:q.rig, lbl:q.lbl, yaw:q.yaw};
  return stubFoe(Object.assign({trainer:1},q?{party:q.o.party,zeroday:q.o.zeroday}:{},o)); }
const ZD='手下';
const P=(...a)=>a.map(x=>typeof x==='number'?{mid:x}:x);

// ---- 勝負の盤(13行×9列。上=相手の側・下=こちら。字は GR_BOARD_T: .=平地 f=森 w=水 s=海 x=荒地 r=石 n=雪 i=氷原)。3Dの場の形は地図と場所から(battle3d/places.js) ----
const CN_BOARDS={
  cnVil:  [".........", "..f...f..", ".........", ".........", "....r....", ".........", ".........", ".........", ".........", "..f...f..", ".........", ".........", "........."],   // 村(平地・木が少し・まん中に石)
  cnMud:  ["fffffffff", "fffffffff", "xxxxxxxxx", "xxxxxxxxx", "wwwwxxxxx", "wwwwwxxxx", "wwwwwxxxx", "wwwwxxxxx", "xxxxxxwww", "xxxxxwwww", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx"],   // 霧の湿地(浅い沼と泥の岸)
  cnSky:  ["rrxxxxxrr", "rxxxxxxxr", "xxxxxxxxx", "xxxxrxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxrxxxrxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxrxxxx", "xxxxxxxxx", "xxxxxxxxx"],   // 空の群れの谷(岩と荒れ地)
  cnWood: ["fffffffff", "fffffffff", "ff.fff.ff", "fffffffff", "f.......f", ".........", ".........", ".........", "f.......f", "fffffffff", "ff.fff.ff", "fffffffff", "fffffffff"],   // 角の森(まん中がひらけた森)
  cnRock: ["rrxxxxxrr", "rxxxxxxxr", "xxxrrrxxx", "xxxxxxxxx", "xxxxxxxxx", "rxxxxxxxr", "rxxxxxxxr", "xxxxxxxxx", "xxxxxxxxx", "xxxrrrxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx"],   // 雷の岩場・谷の底(大岩)
  cnRuin: ["rrrrrrrrr", "rr.....rr", "r.......r", "....r....", ".........", "..r...r..", ".........", ".........", "....r....", ".........", "r.......r", "rr.....rr", "rrrrrrrrr"],   // 研究所の跡(崩れた床)
  cnVal:  ["xxxxxxxxx", "xxrxxxxxx", "xxxxxxxxx", "xxxxxxrxx", "xxxxxxxxx", "xxxxxxxxx", "xrxxxxxxx", "xxxxxxxxx", "xxxxxrxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx"],   // 谷の荒れ地
  cnSnow: ["nnnnnnnnn", "nnnnnnnnn", "nnrnnnnnn", "nnnnnnnnn", "nnnnnnrnn", "nnnnnnnnn", "nnnnnnnnn", "nrnnnnnnn", "nnnnnnnnn", "nnnnnnrnn", "nnnnnnnnn", "nnnnnnnnn", "nnnnnnnnn"],   // 凍った山道(雪と岩)
  cnPond: ["xxxxxxxxx", "xxxxxxxxx", "xxwwwwwxx", "xxwwwwwxx", "xxxwwwxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx"],   // 毒の池の堤(上に池)
  cnBrdg: ["rrxxxxxrr", "rrxxxxxrr", "wwwx.xwww", "wwwx.xwww", "wwwx.xwww", "wwwx.xwww", "wwwx.xwww", "wwwx.xwww", "wwwx.xwww", "wwwx.xwww", "rrxxxxxrr", "rrxxxxxrr", "rrxxxxxrr"],   // 吊り橋(まん中の細い道)
  cnSeal: [".........", ".........", "...rrr...", "..r...r..", ".........", ".........", ".........", ".........", ".........", "..r...r..", "...rrr...", ".........", "........."],   // 封印の岩(石の輪)
  cnMine: ["rrrrrrrrr", "rxxxxxxxr", "rxxxxxxxr", "rxxrxrxxr", "rxxxxxxxr", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "rxxxxxxxr", "rxxrxrxxr", "rxxxxxxxr", "rxxxxxxxr", "rrrrrrrrr"],   // 鉱山(坑道の壁)
  cnRail: ["xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "rrrrrrrrr", ".........", ".........", "rrrrrrrrr", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx"],   // 線路
  cnPort: ["rrrrrrrss", "rrrrrrrss", "rr..rrrss", "rr..rrrss", "rrrrrrrss", "rrrrrrrss", "rrrrr..ss", "rrrrr..ss", "rrrrrrrss", "rrrrrrrss", "rr..rrrss", "rr..rrrss", "rrrrrrrss"],   // 港の岸壁(右が海)
  cnWall: ["sssssssss", "sssssssss", "sssssssss", "sssssssss", ".........", "..r...r..", ".........", "....r....", ".........", ".r.....r.", ".........", "...r.r...", "........."],   // 防潮堤(上が海)。かげ(石)は7マスだけ(38話の cnTop と同じ直し): 前は全部が石で、大技が全員「かげで半分」・地の子がどこでも 攻撃+30%・受けるダメージ−20% になっていた(19話・37話)
  cnSea:  ["sssssssss", "sssssssss", "sssssssss", "sssssssss", "sssssssss", "sssssssss", "sssssssss", "sssrrrsss", "sssrrrsss", "sssrrrsss", "sssrrrsss", "sssrrrsss", "sssrrrsss"],   // 防波堤と沖
  cnFact: ["rrrrrrrrr", "r..r.r..r", ".........", ".........", "rr.....rr", ".........", "...www...", ".........", "rr.....rr", ".........", ".........", "r..r.r..r", "rrrrrrrrr"],   // 無人の工場の森(まん中に冷たい水)
  cnYard: [".........", ".........", "..r...r..", ".........", ".........", "...www...", "...www...", ".........", ".........", ".........", "..r...r..", ".........", "........."],   // ジュリアの屋敷の中庭(まん中に池)
  cnDune: ["xxxxxxxxx", "xxxxxxxxx", "xxxxxrxxx", "xxxxxxxxx", "xxxxxxxxx", "xrxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxrx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx"],   // 北の荒野(砂)
  cnPit:  ["rrrrrrrrr", "rxxxxxxxr", "xxxxxxxxx", "xxxxxxxxx", "xxxwwwxxx", "xxwwwwwxx", "xxxwwwxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "rxxxxxxxr", "rrrrrrrrr"],   // 白雲の鉱山(毒の泥の池)
  cnGate: ["rrrrrrrrr", "rrr...rrr", "xxx...xxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx", "xxxxxxxxx"],   // 北の門
  cnDeck: ["s.......s", "s.......s", "s.......s", "s..r.r..s", "s.......s", "sss...sss", "sss...sss", "s.......s", "s..r.r..s", "s.......s", "s.......s", "s.......s", "s.......s"],   // 船の上(両わきは海。始めの行は甲板=海の上に立って始まらない)
  cnLink: [".........", "..r...r..", ".........", ".........", ".........", "sss...sss", "sss...sss", "sss...sss", ".........", ".........", ".........", "..r...r..", "........."],   // つないだ2そうの船(35話)。まん中の3行は船の間の海で、その中央3列が つなぎ目の板(ファイアレクスがここを踏むと甲板がゆれる=gim.sway)。ここで向かい合うので、氷の技が海の上の子に当たって早い番から凍る(凍った所が渡り道になる)
  cnTop:  ["sssssssss", "sssssssss", "sssssssss", ".........", "..r...r..", ".........", "....r....", ".........", ".r.....r.", ".........", "...r.r...", ".........", "........."] };   // 防潮堤の上(ふちの向こうが海)。かげ(石)は7マスだけ=テンリュウの大技が全員半分にならない

// ---- 勝負の表(gr_fights.js と同じ形。foe=相手 / anc=古代(一つの番に二回動く。四神とテンリュウはこれ=3Dの場で大きく出る) / me=こちらの隊(台本どおり。2026-12-20 から 一段目で出て 勝負の中でこの姿まで進化できる=cnInit の GR_SCRIPT head:1) / must=1 勝つまで・0 負けて進む / noPick=自分の仲間から足さない / fuse=勝負の中でできる融合 / own=勝負の中で進化できる姿) ----
//  強さ(ai・tune)は【仮】: 人の手で合わせる前。段(1〜8 恐竜 < 15〜16 < 四神 < テンリュウ)の順だけ守る
//  lv=相手とこちらの Lv の下限(ギリシャ編の終わり=29 の続き・中国 30〜52)。自分の子は育てた Lv
const CN_EP_LV=[0, 30,31,32,33,34,35,36,37, 37,38,38,39,39,40,40,41, 41,42,43,43,44,45,45,46, 46,47,47,48,48,49,49,49, 49,50,50,51,51,52,52,52];   // 話ごとの Lv=その話の地図の野生の帯(1 村はずれ30／2〜7 禁区31〜36／8〜16 四川37〜41／17〜24 海門・南嶺41〜46／25〜33 北46〜49／34〜40 決戦50〜52)
const cnLv=ep=>CN_EP_LV[ep]||30;
const cnFx=(mid,o)=>Object.assign({mid,fixed:true},o||{});
const cnHd=mid=>cnFx(mid,{leader:true});
const FALC=1002, TIRA=1068, RAPT=1069, BIRI=1022, RAIGA=1023, SNOP=1045, LEPA=1046, BYAK=2083, FREX=2079, GENBU=2084;   // こちらの子(ヤマトのフォルコン・エリーのティラチ→ラプント・リュウのビリトラ→ライガとスノピ→レパルド・ビャクガ・ファイアレクス)・ゲンブ
const CN_BIG_BYAK={[BYAK]:1.5};   // こちらのビャクガは四神の大きさで出す(3Dの場)
const CN_T4=[FALC,RAPT,RAIGA,LEPA];   // 17話からの旅の4体
// 2026-12-19 オーナー「バトルは5体とかにして、敵もいろんなテリオンにしてよ。1体だけとかおもしろくない。5対5とかかな。」: どの勝負も だいたい5対5。
//  相手=頭(リーダー)＋その場所・その話に合う ちがう種類の4体(同じ種類は2体まで・融合の子の小さい版は置かない)。古代(四神・テンリュウ・オロチ)は minions の4体が始めからそばに並ぶ(cnInit の grBattleOpt で escort にする。目覚めで呼び足しはしない)
//  こちら=旅の隊＋その場面にいる人の子(エリーのピリポン・アレクのクロッコ・メイのホエリオス・来てくれた恐竜)。オーナー12/19「一騎打ちとかもいらんよ」=台本で一人で戦う所(15話 父と子・27話/37話1戦目 リュウとビャクガ)も両方が隊で出る(その場にいない人の子は入れない: 11話・37話1戦目・38話は4体)
//  勝ち負けは今までどおりリーダー(頭)で決まる。頭の hpX:0.5=1体だけの時は付かなかった「リーダーの体力2倍」を打ち消す分。強さの数は AI同士(shots/_tool/sim5.py)で前と同じくらいの勝ち目に寄せただけ=【仮】。人の手で合わせる
const PIRI=70, KROK=1011, HOEL=1016, TOMA=1019;   // エリーのピリポン・アレクのクロッコ・メイのホエリオス・トマのカマコロ
const CN_T5=[FALC,RAPT,RAIGA,LEPA,KROK];   // 17話からの旅の4体＋アレクのクロッコ
const cnSub=(k,...mids)=>mids.map(m=>cnFx(m,{hpX:k,atkX:k}));   // 取り巻き(体力と攻撃に同じ倍率)
const cnHd1=(mid,o)=>cnFx(mid,Object.assign({leader:true,hpX:0.5},o||{}));   // 前は1体だけだった頭
// 2026-12-21 オーナー「中国編に入ってグリフォと融合できない」→ 同日「絶対仲間のテリオンを選ばないといけないことになってるが、別に自分で育ててるやつでも良いことにしてよ」:
//  勝負の前に ギリシャ編と同じ「いっしょに出る子／仲間」の窓(grPickTeam)を出す。表の隊(me)は はじめから選んである子で、どの子も外せて 自分の仲間と入れかえられる(両方5体まで=F.cap・1体は必ず)。
//  外せないのは 自分で動く助っ人(gim.ally のホエリオス・恐竜)だけ。えらばなければ今までどおり台本の隊。
//  盤にいる子が材料の、覚えた融合(グリフォ＋フォルコン=ブレイグリオなど)はその勝負でできる(cnInit の fusionKnown)。材料がいない台本の融合(ファイアレクス)は起きないだけ
const CN_SIDE=5;
function cnPickPlan(F){ F.cap=Math.max(CN_SIDE,F.me.length); }   // 2026-12-25 どの勝負も5体まで(37話1戦目の3体・38話の4体の上限をやめた)
const CN_F={
/*CN41F*/
  c40_01_2:{ep:1,  foe:{n:'ドミニクの隊長', party:[cnHd(1004),...cnSub(1,1039,1036,1059,1042)]}, me:[FALC,BIRI,SNOP,PIRI,KROK], board:'cnVil', look:'grove', ai:{hpX:4.2,atkX:1.7}},
  
  c40_03_2:{ep:3,  foe:{n:'野生のブラキオ', party:[cnHd1(2008),...cnSub(1,111,26,1017,1065)]}, me:[FALC,71,BIRI,SNOP,KROK], fuse:[2072], board:'cnMud', look:'grove', ai:{hpX:1.45,atkX:0.54}},   // 浅いどろへさそった所から。フォルンとピリポンがひらめいて エルレオン
  c40_04_2:{ep:4, foe:{n:'野生のティラノス', party:[cnHd1(1070),...cnSub(1,1036,1039,198,1034)]}, me:[FALC,SNOP,BIRI,PIRI,KROK], own:[1047], fuse:[], board:'cnRock', look:'desert', ai:{hpX:1.9,atkX:0.75}},   // 骨の道の子(アルマド・コクワッコ・リュッコ・ヘラツノ)
  c40_05_2:{ep:5, foe:{n:'プラテノの親分', party:[cnHd1(2007),...cnSub(1,1033,1034,198,1065)]}, me:[FALC,BIRI,SNOP,PIRI,KROK], own:[1024,1047], fuse:[], board:'cnSky', look:'desert', ai:{hpX:1.55,atkX:0.67}},   // フレアホークは もう一体(ディーグル1031)がいないので 勝負の中では融合させず、絵と語りだけ。谷の子(カブッコ・ヘラツノ・リュッコ・コモリン)
  c40_06_2:{ep:6, foe:{n:'野生のトリケラス', party:[cnHd1(2009),...cnSub(1,179,178,1034,1033)]}, me:[FALC,KROK,TIRA,BIRI,SNOP], own:[RAPT], fuse:[2073], board:'cnWood', look:'grove', ai:{hpX:2.1,atkX:0.84}},   // グレンダイル=フォルコン+クロベク。森の子(ベルクマ・クマッパ・ヘラツノ・カブッコ)
  c40_07_2:{ep:7, foe:{n:'野生のリノケロス', party:[cnHd1(2043),...cnSub(1,1027,1026,1037,1036)]}, me:[1040,PIRI,KROK,BIRI,SNOP], own:[1013], fuse:[2036], board:'cnRock', look:'desert', gim:{cut:{turn:3,atkX:0.55,msg:'角が まっ暗になった！'}}, ai:{hpX:2,atkX:0.85}},   // フォルンは けがで休み(出さない)。ボルトディア=ギラクワ+ピリムサ。岩場の子(トールジン・トールキッド・アルマガネ・アルマド)
  c40_08_2:{ep:8, foe:{n:'恐竜の王グリザウルス', party:[cnHd1(2076),...cnSub(1,1017,198,179,1036)]}, me:[FALC,TIRA,BIRI,SNOP,KROK], own:[RAPT], fuse:[FREX], board:'cnVal', look:'grove', ai:{hpX:2.75,atkX:1}},   // ファイアレクス=フォルコン+ラプント。谷の子(アロピコ・リュッコ・ベルクマ・アルマド)
  c40_09_2:{ep:9, foe:{n:'ドミニク', party:[cnHd(2013),...cnSub(1,1004,1036,1042,1037)]}, me:[FALC,KROK,PIRI,SNOP,BIRI], own:[1003,1013,1047], fuse:[], must:0, maxTurn:7, gim:{crush:{turn:6,msg:'大きなきばに おし切られた…'}}, board:'cnGate', look:'desert', ai:{hpX:1,atkX:0.6}},   // 負けて進む(勝った時の場面 2w は無い=どちらでも 2l へ)。隊長の子(スコルン・アルマド・パオッコ・アルマガネ)
  // なし(レオンに一秒で負けるのは 場面2の絵で),
  // なし,
  c40_12_2:{ep:12, foe:{n:'ドミニク', party:[cnHd1(2013),...cnSub(1,1004,1036,1042,1037)]}, me:[FALC,KROK,SNOP,BIRI,PIRI], own:[1003,1013,1047], fuse:[], board:'cnPond', look:'grove', ai:{hpX:1.75,atkX:0.82}},   // レイドパルドの氷・フォルレオンとクロコディアの合体攻撃。盤は上に水。隊長の子(スコルン・アルマド・パオッコ・アルマガネ)
  c40_13_2:{ep:13, foe:{n:'野生のカザンガメ', party:[cnHd1(2025),...cnSub(1,1007,1008,1036,1037)]}, me:[FALC,KROK,BIRI,SNOP,PIRI], own:[1003,1013], fuse:[], board:'cnRock', look:'desert', tod:'night', ai:{hpX:1.55,atkX:0.71}},   // 甲羅に引っこんだ所へ フォルレオン＋クロコディアの合体攻撃スチームヴァイト
  c40_14_2:{ep:14, foe:{n:'スルヴァ', party:[cnHd1(2070),...cnSub(1,1007,1008,1065,1066)]}, me:[FALC,KROK,BIRI,SNOP,PIRI], must:0, maxTurn:7, gim:{crush:{turn:6,msg:'大きな足に おし切られた…'}}, own:[1003,1013], fuse:[], board:'cnRuin', look:'desert', tod:'night', ai:{hpX:1,atkX:0.7}},
  c40_15_2:{ep:15, foe:{n:'スルヴァ', party:[cnHd1(2070),...cnSub(1,1007,1008,1065,1066)]}, me:[KROK,1063,FALC,SNOP,PIRI], own:[1012], fuse:[2082], board:'cnRuin', look:'desert', tod:'night', ai:{hpX:3.2,atkX:1.12}},   // クロコアウル=クロベク1012＋ヨルフク1063(図鑑の組み合わせ)。1063 は一段目(フクピィ)に下げないこと
  // 勝負なし,
  // 勝負なし,
  // 勝負なし,
  // 勝負なし,
  // 勝負なし,
  // 勝負なし,
  c40_22_2:{ep:22, foe:{n:'フロストディア', party:[cnHd1(2039),...cnSub(1,16,1048,1051,178)]}, me:[FALC,1073,BIRI,SNOP,PIRI], own:[1074], fuse:[2085], board:'cnSnow', look:'snow', ai:{hpX:2.1,atkX:0.86}},   // ロアがロアノに育つ→フォルンと融合してセキエン
  c40_23_2:{ep:23, foe:{n:'ヒョウガイア', party:[cnHd1(2053),...cnSub(1,1048,1049,16,1036)]}, me:[FALC,1074,BIRI,SNOP,PIRI], fuse:[2085], board:'cnSnow', look:'snow', tod:'evening', ai:{hpX:2.15,atkX:0.87}},   // ロアノは22話で育ったまま
  c40_24_2:{ep:24, foe:{n:'ケイン', party:[cnHd1(2032),...cnSub(1,111,26,1036,1039)]}, me:[BIRI,1040,PIRI,FALC,SNOP], own:[1024], fuse:[2036], board:'cnPort', look:'aegean', ai:{hpX:1.35,atkX:0.65}},   // ギラクワ＋ピリポン=ボルトディア、ビリトラ→ボルケン
  c40_25_2:{ep:25, foe:{n:'セラホエル', party:[cnHd1(2031),...cnSub(1,1014,26,1033,166)]}, me:[1040,PIRI,1074,FALC,1063], fuse:[2036], board:'cnSea', look:'aegean', tod:'evening', ai:{hpX:1.45,atkX:0.68}},   // ヤマトの子だけ(ピリポンはあずかり物)
  c40_26_2:{ep:26, foe:{n:'クラーク', party:[cnHd1(2035),...cnSub(1,111,1014,1065,1048)]}, me:[BIRI,SNOP,FALC,1074,PIRI], fuse:[BYAK], big:CN_BIG_BYAK, board:'cnDeck', look:'aegean', tod:'night', ai:{hpX:3.6,atkX:1.22}},   // ビリトラ＋スノピ=ビャクガ
  c40_27_2:{ep:27, foe:{n:'レオン', party:[cnHd1(2077),...cnSub(1,1026,1005,1037,1008)]}, me:[1074,FALC,1040,1063,PIRI], own:[1075], board:'cnVal', look:'desert', tod:'morning', ai:{hpX:2.5,atkX:0.98}},   // ロアノ→ハクバオー。リュウは手を出さない=ヤマトの子だけ
  c40_28_2:{ep:28, anc:{mid:2004, tier:4, tune:{hp:3,atk:2.4}, minions:[1007,1008,1033,1034]}, me:[BIRI,SNOP], fuse:[BYAK], big:CN_BIG_BYAK, must:0, maxTurn:5, gim:{crush:{turn:4,msg:'炎の羽ばたきに 飛ばされた…'}}, noPick:1, board:'cnSeal', look:'agora', tod:'night'},   // 負けて進む。部屋にはリュウだけ=2体
  c40_29_2:{ep:29, anc:{mid:2004, tier:4, tune:{hp:11,atk:5}, minions:[1007,1008,1033,1034], escX:1}, me:[BIRI,SNOP,1074,FALC,PIRI], fuse:[BYAK,2087], big:CN_BIG_BYAK, board:'cnSeal', look:'agora', tod:'night'},   // ビャクガとボルティン(どちらもビリトラを使うので順番に)。勝つとフェニク2004が仲間になる
  c40_30_2:{ep:30, foe:{n:'デスカマキリ', party:[cnHd1(2063),...cnSub(1,1020,1065,1059,1036)]}, me:[FALC,1074,BIRI,SNOP,1040], own:[1003], board:'cnMine', look:'desert', tod:'night', gim:{low:{mid:2063, r0:9, turn:3, start:[7,8], atkX:0.6, hint:'広い所では かまが とどく。低い道(青い印の4行)へ さがって さそいこもう！', msg:'かまが 天井に ささった！ 今だ！'}}, ai:{hpX:3.8,atkX:1.3}},   // フォルレオンだけで勝つ=融合なし。gim.low は前の33話のしかけ(天井の低い道へさがる)
  c40_31_2:{ep:31, foe:{n:'ヤタクロウ', party:[cnHd1(2051),...cnSub(1,1031,1062,1065,1034)]}, me:[BIRI,SNOP,FALC,1074,1063], own:[1024], board:'cnBrdg', look:'desert', tod:'night', ai:{hpX:2.8,atkX:1.07}},   // 明かりを消した夜。ビリトラ→ボルケン
  c40_32_2:{ep:32, foe:{n:'ディアボーグ', party:[cnHd1(1061),...cnSub(1,1060,1059,1066,1065)]}, me:[FALC,BIRI,SNOP,PIRI,1074], own:[1003,1024], fuse:[2083], big:CN_BIG_BYAK, board:'cnRuin', look:'agora', tod:'night', ai:{hpX:4.4,atkX:2.2}},   // ろう屋の門。ヤマト(フォルン・あずかったピリポン・ロアノ)とリュウだけ=エリーのティラチ・アレクのクロッコはろう屋の中
  c40_33_2:{ep:33, foe:{n:'レオン', party:[cnHd1(2046),...cnSub(1,1061,1066,1063,1027)]}, me:[FALC,1074,1063,PIRI,KROK], own:[1003], fuse:[2086], board:'cnSnow', look:'snow', tod:'night', ai:{hpX:1.3,atkX:1.05}},   // 屋上のノクトライガ。ヨルフク1063＋ロアノでクロシェイド
  c40_34_2:{ep:34, anc:{mid:2048, tier:3, tune:{hp:11,atk:3.4}, minions:[1005,1008,1037,1034], escX:1.35}, me:[FALC,KROK,1063,PIRI,BIRI], own:[1013], fuse:[2082], board:'cnDune', look:'desert', wind:{dir:1}},   // サジンノオロチ(前の28話の表と同じ強さ・砂あらし=横風)。クロコアウル=クロッコ＋ヨルフク
  c40_35_2:{ep:35, anc:{mid:3291, tier:4, tune:{hp:16,atk:6.2}, minions:[26,111,1051,1049], escX:1.6}, me:[BIRI,SNOP,FALC,PIRI,KROK], own:[1024,1047], fuse:[2083], big:CN_BIG_BYAK, board:'cnPort', look:'aegean', gim:{float:[3291]}},   // セイリュウ。頭はリュウの二体=ビャクガの最後の勝負
  c40_36_2:{ep:36, foe:{n:'ラドーグ', party:[cnHd1(2005),...cnSub(1,1072,1034,179,1020)]}, me:[FALC,1074,1063,1040], own:[1003], fuse:[2085], ban:[BIRI,RAIGA,1024,SNOP,LEPA,1047,2083], board:'cnLink', look:'aegean', ai:{hpX:0.95,atkX:0.8}},   // 船へ飛びうつったのはヤマトだけ=ヤマトの子4体。35話で力尽きたビリトラ・スノピ・ビャクガは40話まで出さない(ban)
  c40_37_2:{ep:37, anc:{mid:2030, tier:5, tune:{hp:3.2,atk:1.8}, minions:[199,1027,1066,1028]}, me:[FALC,PIRI,1074,KROK,TIRA], fuse:[2072,2085], ban:[BIRI,RAIGA,1024,SNOP,LEPA,1047,2083,2004], must:0, maxTurn:5, board:'cnTop', look:'aegean', wind:{axis:'v',dir:1}, gim:{crush:{turn:4,msg:'大きな雷に おし切られた…'}}},   // テンリュウ1回目=完敗(負けて進む)。@2w は無し=勝っても負けの場面で先へ。フェニクは場面1でもうやられている
  // なし,
  c40_39_2:{ep:39, foe:{n:'モスノシシの群れ', party:[cnHd1(2038),cnFx(2038,{hpX:0.4,atkX:0.6}),...cnSub(1,1043,1037,1036)]}, me:[KROK,PIRI,TIRA,1042,1004], own:[1013,71], fuse:[2074], ban:[FALC,1001,1003,1073,1074,BIRI,RAIGA,1024,SNOP,LEPA,1047,2083], board:'cnMud', look:'grove', ai:{hpX:0.8,atkX:0.74}},   // 地上。アレクとエリーの子＋隊長のパオッコとスコルン。フォルン・ロアノは空の勝負にとっておく。同じ種類は2体まで=モスノシシ2頭と、土の子3体
c40_39_4:{ep:39, anc:{mid:2030, tier:5, tune:{hp:16,atk:2.3}, minions:[199,1027,1066,1028], escX:1.1}, me:[FALC,TIRA,1074,1063,2004], own:[1003,RAPT], fuse:[2079,2086,2072], ban:[BIRI,RAIGA,1024,SNOP,LEPA,1047,2083], board:'cnTop', look:'aegean', wind:{axis:'v',dir:-1}},   // 決着。風はこちらから向こう(東南の風)。5体までなので、エルレオンはピリポンを入れかえた時だけ(台本でもピリムサは地上へ行ったあと)
  // なし,
/*CN41F_END*/};
// 始めから融合できる勝負(gim.fuseFree): 台本でファイアレクスが出る話。17話からは隊が進化済みの姿で出るので、ふつうの決まり(戦いの中で進化した子がいる か 味方が1体倒れた)では融合のボタンが出ない。台本で出ない話(17・18・21・24・27・34)はそのまま
const CN_FUSE_FREE=[];
{ let i=0; for(const k in CN_F){ const F=CN_F[k]; F.key=k; if(F.fuse&&F.fuse.length&&CN_FUSE_FREE.includes(F.ep)) F.gim=Object.assign({fuseFree:1},F.gim||{}); F.lv=F.lv0=cnLv(F.ep); F._ep=9000+(i++); if(F.must==null) F.must=1; if(F.foe) F.foe.noAdd=1;   // 相手は表どおり(こちらに合わせて足さない)
  if(F.must===0){ F.maxTurn=F.maxTurn||5; if(F.foe) F.ai=Object.assign({},F.ai,{hpX:Math.max((F.ai&&F.ai.hpX)||1,10)}); if(F.anc) F.anc.tune=Object.assign({},F.anc.tune,{hp:Math.max(F.anc.tune.hp||1,30)}); }   // 負けて進む勝負は勝てない形: 決めた番で打ち切り(時間切れ=残りの体力の多い相手の勝ち)・相手の体力は倒しきれない
  if(F.rounds) F.rounds=F.rounds.map(r=>Object.assign({},F,r,{rounds:null}));
  for(const G of [F].concat(F.rounds||[])) cnPickPlan(G); } }
const cnFNow=s=>{ const F=s.F, R=F&&F.rounds; return R?R[Math.min(R.length-1,(GF()[s.id+'_r']||0))]:F; };   // 続けて戦う勝負(15話)の、今の戦い

// ---- 段の表 ----
const CN_STEPS=[]; const CN_BY={};
function S(o){ CN_STEPS.push(o); CN_BY[o.id]=o; return o; }
const cnKey=(ep,n)=>'c40_'+pad2(ep)+'_'+n;
const sc=(ep,n,map,at,o)=>{ const key=cnKey(ep,n); return S(Object.assign({id:key,ep,kind:'scene',key,map,at:at||'*',tod:(typeof CN_TOD==='object'&&CN_TOD[key])||undefined},o||{})); };
const bt=(ep,n,map,o)=>{ const key=cnKey(ep,n); return S(Object.assign({id:key+'b',ep,kind:'battle',key,map,at:'*',F:CN_F[key],tod:(CN_F[key]&&CN_F[key].tod)||undefined},o||{})); };
const go=(ep,id,map,to,at,o)=>S(Object.assign({id:cnKey(ep,id),ep,kind:'go',map,to,toAt:at,at:'*'},o||{}));
const tp=(ep,id,map,x,z,yaw,o)=>S(Object.assign({id:cnKey(ep,id),ep,kind:'tp',map,x,z,yaw,at:'*'},o||{}));
const fn=(ep,id,map,f,o)=>S(Object.assign({id:cnKey(ep,id),ep,kind:'fn',map,f,at:'*'},o||{}));
const BA='cn_bamboo', BD='cn_border', OA='cn_oasis', PL='cn_plateau', DW='cn_deepwood', TH='cn_thunder', LK='cn_lake', FO='cn_fossil', FR='cn_front', KU='cn_kunlun', PIL='cn_pillars', PS='cn_pass', GO='cn_gorges',
  OU='cn_outer', B='cn_bund', SE='cn_sea', FA='cn_factory', KA='cn_karst', NO='cn_north', BY='cn_baiyun', FL='cn_fleet', WA='cn_wall', VO='cn_volcano', CA='cn_capital';
// 暗号や選ぶ所(2026-12-27): 直前の場面の最後の絵を見ながら選ぶ。まちがえたら「ちがう」と出て もう一度
const ask=(ep,id,map,label,opts,ok,o)=>fn(ep,id,map,()=>cnQuiz(cnKey(ep,id),label,opts,ok),o);
async function cnQuiz(sid,label,opts,ok){ const i0=CN_STEPS.findIndex(s=>s.id===sid); let bg=null; for(let j=i0-1;j>=0&&j>i0-6&&!bg;j--){ const t=CN_STEPS[j]; if(t.kind!=='scene') continue; const A=cnArt(t.key); if(A.length){ const a=A[A.length-1]; bg=a.use||a.k; } }
  const w=document.createElement('div'); w.id='cnAsk'; w.className='cnQz'; w.innerHTML='<style>.cnQz{position:fixed;inset:0;z-index:29;background:#0d1424;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:calc(12px + env(safe-area-inset-top)) calc(12px + env(safe-area-inset-right)) calc(14px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left));box-sizing:border-box}.cnQz img{display:block;max-width:100%;max-height:52vh;border-radius:10px;min-height:0}.cnQz .q{width:min(92vw,460px);display:flex;flex-direction:column;gap:9px;flex:0 0 auto}.cnQz h4{margin:0 0 3px;color:#fff;font:800 18px/1.45 inherit;font-size:18px;text-align:center}.cnQz .cnAskB{padding:12px 16px;border-radius:12px;border:0;background:#fffaf0;color:#2c3e66;font:inherit;font-size:16px;font-weight:800;text-align:left;cursor:pointer}.cnQz .cnAskB.ng{background:#d9a39c}@media(orientation:landscape){.cnQz{flex-direction:row;gap:20px}.cnQz img{max-width:62vw;max-height:88vh;flex:0 1 auto}.cnQz .q{width:min(34vw,420px)}}@media(orientation:landscape) and (max-height:540px){.cnQz .cnAskB{padding:9px 12px;font-size:15px}.cnQz h4{font-size:16px}}</style>'; if(bg){ const im=new Image(); im.src=bgUrl(bg); im.alt=''; w.appendChild(im); }
  const q=document.createElement('div'); q.className='q'; const h=document.createElement('h4'); h.textContent=label; q.appendChild(h); w.appendChild(q); document.body.appendChild(w); STORY=true;
  try{ await new Promise(res=>opts.forEach((t,i)=>{ const b=document.createElement('button'); b.textContent=t; b.className='cnAskB'; b.onclick=e=>{ e.stopPropagation(); if(i===ok) res(); else { b.classList.add('ng'); toast('ちがう'); } }; q.appendChild(b); })); } finally{ STORY=false; w.remove(); } }
function cnSteps(){   // CN_TOD(場面ごとの時刻・cn_scenes.js)を読んでから組む(cnInit から)
/*CN41S*/
go(1,'g',BA,BD,'in_bamboo',{auto:1,objAway:'丘の空の船乗り場から、中国の四川へ'});
// 第1話 恐竜を、仲間にしよう
sc(1,1,BD); bt(1,2,BD); sc(1,3,BD);
go(1,'g2',BD,OA,'in_border',{obj:'雲南の森へ、歩いて行く'});
sc(1,4,OA);
// 第2話 地図だけ残して
sc(2,1,OA);
sc(2,2,OA,'泥の岸',{obj:'地図を見て、シダの原を進む'});
sc(2,3,OA,['浅い沼','向こう岸'],{obj:'その先の、大きな沼へ'});
// 第3話 雲の上の首
sc(3,1,OA); bt(3,2,OA); sc(3,3,OA);
go(4,'g',OA,PL,'in_oasis');
// 第4話 音を立てるな
sc(4,1,PL,'骨の道',{obj:'骨の道を進む'}); bt(4,2,PL,{tod:'morning'}); sc(4,3,PL);
// 第5話 谷の空中戦
sc(5,1,PL,'群れの頭の岩',{nm:'赤い谷のつり橋',obj:'赤い谷の、つり橋へ'}); bt(5,2,PL,{tod:'noon'}); sc(5,3,PL); sc(5,4,PL,'上流の森への道',{nm:'上流の森',obj:'上流の森へ'});
go(6,'g',PL,DW,'in_plateau');
// 第6話 はぐれた小さな恐竜
sc(6,1,DW,'森の奥',{obj:'森の奥へ'}); bt(6,2,DW,{tod:'morning'}); sc(6,3,DW);
go(7,'g',DW,TH,'in_deepwood');
// 第7話 三つ数えろ
sc(7,1,TH,'岩場の入口',{nm:'雷の岩場',obj:'雷の岩場の奥へ'}); bt(7,2,TH,{tod:'morning'}); sc(7,3,TH,'*',{post:()=>cnJoin(1040)});   // 7話の終わりに ギラクワ(1040)が仲間に入る
go(8,'g',TH,FO,'in_lake');
// 第8話 王の谷
sc(8,1,FO,'群れの広場',{nm:'王の谷',obj:'王の谷のまん中へ'}); bt(8,2,FO,{tod:'evening'}); sc(8,3,FO); sc(8,4,FO);
go(9,'g',FO,FR,'in_fossil');
// 第9話 動く山
sc(9,1,FR,'守りの柵',{nm:'剣門関',obj:'剣門関の門へ'}); bt(9,2,FR); sc(9,3,FR); sc(9,4,FR,'谷の広場',{nm:'石の橋',obj:'石の橋へ'}); sc(9,5,FR);
// 第10話 世界一の男
sc(10,1,FR); sc(10,2,FR,'川の岩',{obj:'川の中の岩へ'}); sc(10,3,FR); sc(10,4,FR); sc(10,5,FR);
go(11,'g',FR,BA,'in_front');
// 第11話 一人じゃ勝てない
sc(11,1,BA); sc(11,2,BA,'棚田',{obj:'棚田へ'}); sc(11,3,BA,'かまきり拳の道場',{nm:'棚田の上の小屋',obj:'棚田の上の小屋へ'}); sc(11,4,BA,'動く山の通った道',{obj:'動く山の通った道へ'}); sc(11,5,BA); sc(11,6,BA);
go(12,'g',BA,FR,'in_bamboo');
// 第12話 せまい谷
sc(12,1,FR,'谷の広場',{nm:'せまい谷',obj:'せまい谷へ'}); bt(12,2,FR); sc(12,3,FR,'守りの柵',{nm:'谷のおく',obj:'谷のおくへ'}); sc(12,4,FR); sc(12,5,FR); sc(12,6,FR);
go(13,'g',FR,VO,'in_thunder',{via:[FO,LK,TH]});
// 第13話 こげた翼
sc(13,1,'cn_volcano','溶岩の池',{nm:'火山の山道',obj:'火山の山道をのぼる'}); bt(13,2,'cn_volcano',{tod:'night'}); sc(13,3,'cn_volcano');   // 第13話 こげた翼
// 第14話 ほら穴の足音
sc(14,1,'cn_volcano','火口',{nm:'火山のほら穴',obj:'火山のほら穴へ'}); bt(14,2,'cn_volcano'); sc(14,3,'cn_volcano');   // 第14話 ほら穴の足音(負けて進む。勝った時の場面 2w は無し=いつも 2l)
// 第15話 足を止めろ
sc(15,1,'cn_volcano'); bt(15,2,'cn_volcano'); fn(15,'j','cn_volcano',async()=>{ cnJoin(1063); }); sc(15,3,'cn_volcano','ふもとの森',{obj:'ふもとの森へ'}); sc(15,4,'cn_volcano');   // 第15話 足を止めろ。勝ったあと ヨルフクが仲間に
go(16,'g',VO,CA,'in_gorges',{via:[GO]});
// 第16話 成都の城
sc(16,1,'cn_capital'); sc(16,2,'cn_capital'); sc(16,3,'cn_capital');   // 第16話 成都の城
ask(16,'q1','cn_capital','虎の どこを おす？',['ひげ','鼻','牙'],1);   // 手がかり=場面2 ノア「鼻をおせば開きます」。解くと門が開く(場面4の1行目)
sc(16,4,'cn_capital');
// 第17話 動く石の迷路
sc(17,1,'cn_capital');   // 第17話 動く石の迷路
ask(17,'q1','cn_capital','次に 動く石は？',['左の石','まん中の石','右の石'],2);   // 手がかり=リュウ「右の石、ざらざら鳴ってる」。解くと右のかべが動く
sc(17,2,'cn_capital');
ask(17,'q2','cn_capital','出口の門は どの字？',['休','死','景','開'],2);   // 手がかり=「出口の『景』の門が開いた」。解くと奥の広間へ
sc(17,3,'cn_capital');
// 第18話 いなずまと雪
sc(18,1,'cn_capital');   // 第18話 いなずまと雪
ask(18,'q1','cn_capital','上の字だけ つなぐと？',['にしのとらへ','ひとりでほえろ','にひきでほえろ','にひきでねむれ'],2);   // 手がかり=詩の絵 z1_1(読みがな付き)が後ろに出たまま選ぶ
sc(18,2,'cn_capital');
ask(18,'q2','cn_capital','左の足あとに 立つのは？',['スノピ','ビリトラ'],1);   // 手がかり=「牙に雷　爪に雪」・左は銅のみぞ。解くとビリトラが左に立つ
sc(18,3,'cn_capital'); sc(18,4,'cn_capital'); fn(18,'j','cn_capital',async()=>{ cnJoin(2083); }); sc(18,5,'cn_capital');   // ビャクガの融合の仕方を覚える(いらなければ fn を外す)
go(19,'g',CA,BA,'in_front',{via:[KU,FR]});
// 第19話 ロア
sc(19,1,BA,'村の広場',{nm:'四川の村',obj:'四川の村の広場へ'}); sc(19,2,BA,'草の原',{obj:'草の原へ'}); sc(19,3,BA); fn(19,'j',BA,async()=>{ cnJoin(1073); }); sc(19,4,BA);   // 第19話 ロア。ロアが仲間に(ピリポンもヤマトがあずかる)
// 第20話 北の城
sc(20,1,BA); sc(20,2,BA);   // 第20話 北の城(エリー・アレク・ノア)
ask(20,'q1',BA,'まん中に 入れる石は？',['一','五','九'],1);   // 手がかり=どの列も十五・まん中は大きすぎても小さすぎてもだめ。解くと こうらが かたむいて止まる
sc(20,3,BA);
ask(20,'q2',BA,'二と 九と、あと一つは？',['三','四','六'],1);   // 2＋9＋4＝15。解くと門が上がる
sc(20,4,BA); sc(20,5,BA); sc(20,6,BA); sc(20,7,BA);
// 第21話 六つの星
sc(21,1,BA);   // 第21話 六つの星
ask(21,'q1',BA,'「南のひしゃく」は どれ？',['北の 七つの星','南の 六つの星','まるい月'],1);   // 手がかり=エリーが指さす南の低い空の六つ星。解くと星が線でつながる
sc(21,2,BA);
ask(21,'q2',BA,'六つ目の石は どうふむ？',['アレクが とぶ','エリーが とぶ','二人で 同時に'],2);   // 手がかり=二つならんだ石・一人の足ではとどかない。解くと星の光が門に集まり、城が立ち上がる
sc(21,3,BA); sc(21,4,BA);
go(22,'g',BA,KU,'in_front');
// 第22話 追いつけない馬
sc(22,1,KU,'北辰便の倉',{nm:'雪の山',obj:'雪の山をのぼる'}); bt(22,2,KU); sc(22,3,KU,'氷河',{nm:'雪のとうげ',obj:'雪のとうげへ'});
// 第23話 風のうら
sc(23,1,KU,'ふぶきの谷',{obj:'ふぶきの谷へ'}); bt(23,2,KU); sc(23,3,KU,'谷の出口',{obj:'谷の出口へ'}); sc(23,4,KU);
go(24,'g',KU,SE,'in_outer',{via:[PIL,PS,GO,OU]});
// 第24話 口の大きな川
sc(24,1,SE,'港の防波堤',{obj:'港の防波堤へ'}); bt(24,2,SE,{tod:'noon'}); sc(24,3,SE,'こわれたさんばし',{obj:'こわれたさんばしへ'});
// 第25話 空の歌
sc(25,1,SE); sc(25,3,SE); ask(25,'q1',SE,'四文字のかぎは？',['アルマド','スコルン','パオッコ','ドミニク'],1); sc(25,4,SE); sc(25,5,SE); bt(25,2,SE); sc(25,6,SE);
// 第26話 船のいない海
sc(26,1,SE,'沖の船',{obj:'沖の船へ'}); bt(26,2,SE); sc(26,3,SE);
go(27,'g',SE,KA,'in_factory',{via:[OU,FA]});
// 第27話 二回動く耳
sc(27,1,KA,'砂の道',{obj:'南へ、砂の道を行く'}); sc(27,3,KA,'がけのかげ',{obj:'がけのかげへ'}); sc(27,4,KA,'砂の道',{obj:'もう一度、砂の道へ'}); bt(27,2,KA); sc(27,5,KA);
// 第28話 まっ暗な部屋
sc(28,1,KA); ask(28,'q1',KA,'門の中に、耳。何の字？',['開く','聞く','問う','閉じる'],1);
sc(28,3,KA); ask(28,'q2',KA,'とりは、……つづきは？',['ねむる','うたう','かえる','とける'],2);
sc(28,4,KA); ask(28,'q3',KA,'影をなくすには？',['火をふやす','門をしめる','かがみをふく','火をぜんぶ消す'],3);
sc(28,5,KA); bt(28,2,KA); sc(28,6,KA);
// 第29話 なべの中
sc(29,1,KA); ask(29,'q1',KA,'鳥が帰るのは、どこ？',['ひかりの、へや','みずの、へや','かげのない、へや','ほしの、へや'],2);
sc(29,3,KA); bt(29,2,KA); sc(29,4,KA); sc(29,5,KA,'*',{post:()=>cnJoin(2004)});
go(30,'g',KA,BY,'in_fleet',{via:[FL]});
// 第30話 見すてない
sc(30,1,BY); sc(30,3,BY); sc(30,4,BY); sc(30,5,BY,'巨大な穴',{nm:'要塞の地下道',obj:'要塞の地下道へ'}); bt(30,2,BY); sc(30,6,BY);
// 第31話 大きすぎるいす
sc(31,1,BY); sc(31,3,BY); sc(31,4,BY,'せき止め',{nm:'ダムの上',obj:'ダムの上へ'}); bt(31,2,BY); sc(31,5,BY);
// 第32話 四人と一人
sc(32,1,BY,'ろう屋の門',{obj:'ろう屋の門へ'}); bt(32,2,BY); sc(32,3,BY); sc(32,4,BY); sc(32,5,BY);
// 第33話 もう、おうちに帰っていいよ
sc(33,1,BY); bt(33,2,BY); sc(33,3,BY); ask(33,'q1',BY,'水の形に、するには？',['つなぐ・つなぐ・つなぐ','つなぐ・切る・つなぐ','切る・つなぐ・切る','切る・切る・つなぐ'],2); sc(33,4,BY); sc(33,5,BY);   // ask の番号は0から数えて2(cnAsk の返す値)
go(34,'g',BY,NO,'in_baiyun');
// 第34話 砂の海
sc(34,1,NO,'干からびた川',{nm:'平原',obj:'平原を南へ'}); bt(34,2,NO); sc(34,3,NO); sc(34,4,NO);
go(35,'g',NO,FL,'in_baiyun',{via:[BY]});
// 第35話 持ち上がる海
sc(35,1,FL,'冷たい水の船着き場',{nm:'川口の町',obj:'川口の町へ'}); bt(35,2,FL,{tod:'morning'}); sc(35,3,FL);
// 第36話 つないだ船
sc(36,1,FL); ask(36,'q1',FL,'いちばん上の字を、横に読むと？',['ひによわい','ひをつけろ','にげられる','いそいでね'],0); sc(36,3,FL); bt(36,2,FL,{tod:'morning'}); sc(36,4,FL);   // 並びに注意: 暗号と夜の場面(3)が勝負(2)より先
// 第37話 かさの人
sc(37,1,FL,'川岸の砂地',{obj:'川岸の砂地へ'}); bt(37,2,FL); sc(37,3,FL);
// 第38話 星のない夜
sc(38,1,FL); sc(38,2,FL,'古い線路の駅',{nm:'がけの上',obj:'がけの上へ'}); sc(38,3,FL); sc(38,4,FL,'冷たい水の船着き場',{nm:'船着き場',obj:'船着き場へ'}); sc(38,5,FL);
// 第39話 黄色い空
sc(39,1,FL,'古い線路の駅',{nm:'旗の前',obj:'がけの下の、旗の前へ'}); bt(39,2,FL); sc(39,3,FL,'渡し板',{nm:'川岸',obj:'川岸へ'}); bt(39,4,FL); sc(39,5,FL);
// 第40話 朝までの話
sc(40,1,FL); sc(40,2,FL); sc(40,3,FL); sc(40,4,FL); sc(40,5,FL); sc(40,6,FL); ask(40,'q1',FL,'いちばん上の字を、横に読むと？',['ありがとうね','またあいましよう','さようなら','もうあいません'],1); sc(40,7,FL);
go(40,'g9',FL,SE,'in_outer',{auto:1});
fn(40,'z',SE,()=>{ flag('cn_dragon'); flag('c30'); });   // c30=北欧編の始まり
/*CN41S_END*/
{ let t=null; CN_STEPS.forEach((s,i)=>{ const n=CN_STEPS[i+1]; s.last=!n||n.ep!==s.ep; if(s.kind==='go') t=s.tod||t; else if(s.tod) t=s.tod; s.todE=t; }); }   // todE=その段の時刻(前の段から引きつぐ)
}

const CN_LEARN_SC={};   /* 2026-12-23 7話の洞穴の場面では覚えない(2戦目の中のひらめき) */   // 2026-12-22 場面で覚える融合(その場面を過ぎたセーブは、読みこんだ時に覚える=本体の fuseLearnMigrate)
const CN_INB_FUSE={c40_07_4:1};   // 2026-12-22 勝負の中の台詞の はじめの区切り(m1「行くぜ、ファイアレクス！」)を、こちらが融合した時に出す勝負(前は1番目の番=まだ融合していないのに出ていた)
// ---- 仲間に入る(7話 ファイアレクスの融合の仕方)。もう持っていれば足さない ----
function cnJoin(mid,quiet){ const Pg=window.Progress; if(!(Pg&&Pg.state&&Pg.state())) return; const to=CN_ELDER[mid]||mid, m=Pg.mon&&Pg.mon(to); if(!m) return;
  try{ if(m.role==='fusion'){ grLearn(to); } else if(!(Pg.hasLine(to)&&Pg.knowsForm(to))){ const L=Pg.leader&&Pg.leader(); Pg.obtain(to,(L&&L.lv)||cnLv(1),'story'); } if(SAVE&&Pg.lineOf){ SAVE.evoFx=SAVE.evoFx||{}; for(const id of Pg.lineOf(to)) SAVE.evoFx[id]=1; } if(Pg.save) Pg.save(); }catch(e){ console.warn('cnJoin',e&&e.message); }
  followersSet(); if(!quiet) toast(m.role==='fusion'?((Pg.fuseTag&&Pg.fuseTag(to))||(monName(to)+'の融合を覚えた！')):(monName(mid)+'が仲間になった！')); }   // 2026-12-21 融合の子は仲間に入らない(融合の仕方を覚えるだけ)
// 2026-12-19 オーナー「ピリポンとクロッコを中国編に戻す」: 中国編の物語の間は、地図で連れの子のうしろに エリーのピリポン(70)・アレクのクロッコ(1011)もついて歩く。勝負では、その場面にいる話だけ 表(CN_F の me)に入れてある(2026-12-19 5対5)
const CN_PALS=[1011];   /* 2026-12-19 オーナー「ピリポンはエリーの肩の上、クロッコはそれで」: ピリポンはエリーの肩にいるので地図では歩かせない。クロッコは今までどおり列について歩く */
const cnPalsOn=()=>{ try{ return cnOn()&&!GF()[CN_END]; }catch(e){ return false; } };
{ const _ps=partnerSet; partnerSet=function(ids){ if(!cnPalsOn()) return _ps(ids); if(!Array.isArray(ids)) ids=ids?[ids]:[]; const Pg=window.Progress, base=id=>(Pg&&Pg.baseOf)?+Pg.baseOf(+id):+id;
    ids=ids.slice(0,3).filter(Boolean).filter(id=>!CN_PALS.includes(base(id))).concat(CN_PALS); if(ids.join()===FOL.map(f=>f.id).join()) return;
    for(const f of FOL){ f.dead=true; if(f.inst){ if(f.inst.root.parent) scene.remove(f.inst.root); skFree(f.inst.root); } } FOL.length=0;
    ids.forEach((id,i)=>{ const f={id,i,inst:null,x:HERO.x,z:HERO.z,yaw:HERO.yaw,ph:0}; FOL.push(f); monProto(id).then(g=>{ if(f.dead) return; f.inst=monMake(g); f.inst.root.scale.setScalar(0.62); scene.add(f.inst.root); partnerPlace(); }).catch(e=>console.warn('partner',e&&e.message)); }); }; }
function cnParty5(){ const Pg=window.Progress; if(!(Pg&&Pg.state&&Pg.state()&&Pg.partyMax()<5)) return; Pg.setPartyMax(5); for(const c of Pg.ranch().slice().sort((a,b)=>(b.lv||1)-(a.lv||1))){ if(Pg.party().length>=5) break; Pg.toParty(c.uid); } }   // 連れて歩けるのが5体に。2026-12-25 オーナー「相手五体やのにこっち4体しか選べない」: どこからも呼ばれておらず ずっと4体だった → 中国編に入ったら5体(空いた所は控えのLvの高い子)

// ---- 選ぶ窓(北欧編の謎が使う。まちがえても選び直せる) ----
function cnAsk(label,opts){ return new Promise(res=>{ const w=document.createElement('div'); w.id='cnAsk';
  w.style.cssText='position:fixed;left:50%;bottom:calc(150px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:30;display:flex;flex-direction:column;gap:10px;width:min(88vw,420px);pointer-events:auto';
  const h=document.createElement('div'); h.textContent=label; h.style.cssText='align-self:center;padding:6px 18px;border-radius:999px;background:#2c3e66;color:#fff;font-weight:800;font-size:15px'; w.appendChild(h);
  opts.forEach((t,i)=>{ const b=document.createElement('button'); b.textContent=t; b.dataset.i=i; b.className='cnAskB';
    b.style.cssText='padding:13px 16px;border-radius:14px;border:2px solid #fff;background:rgba(255,250,240,.96);color:#2c3e66;font:inherit;font-size:16px;font-weight:800;text-align:left';
    b.onclick=e=>{ e.stopPropagation(); w.remove(); res(i); }; w.appendChild(b); });
  document.body.appendChild(w); }); }

// ---- 段を進める ----
function cnFill(f){ let last=-1; CN_STEPS.forEach((s,i)=>{ if(f[s.id]) last=i; }); for(let i=0;i<last;i++){ const s=CN_STEPS[i]; if(!f[s.id]&&(s.kind==='go'||s.kind==='tp')) f[s.id]=1; } }   // あとから足した「地図を移る」段は、先の段が済んでいれば済みにする(途中のセーブを前へ戻さない)
function cnCur(){ const f=GF(); if(!cnOn()) return null; for(const s of CN_STEPS) if(!f[s.id]) return s; return null; }
function cnHere(s){ if(!s) return false; if(s.kind==='go'&&!s.auto) return MAP===s.to; if(s.map!==MAP) return false; if(s.near) return Math.hypot(HERO.x-s.near[0],HERO.z-s.near[1])<s.near[2]; if(!s.at||s.at==='*') return true; return (Array.isArray(s.at)?s.at:[s.at]).includes(AREA); }
let CN_RUN=false, CN_RETRY=false;
async function cnRun(){ if(CN_RUN) return; CN_RUN=true;
  try{ for(let g=0;g<400;g++){ const s=cnCur(); if(!s||!cnHere(s)||STORY||TRANS||ENC) break; const ok=await cnStep(s); cnTrials(); if(!ok) break; } }
  catch(e){ console.error('cn story',e); }
  finally{ CN_RUN=false; objUpdate(); } }
// 場面: 本物の絵(CN_ART)があれば全画面でその絵(行ごとに替える)・無ければ仮の絵(s.bg)か地図の上
async function cnScene(k,s){ const L0=SC[k]; if(!L0||!L0.length) return; const A=cnArt(k);
  if(A.length){ const L=L0.slice(); let first=null; for(const a of A){ const i=a.at==null?(a===A[0]?0:-1):(typeof a.at==='number'?a.at:L.findIndex(x=>x&&typeof x.t==='string'&&x.t.startsWith(a.at))); if(i<0||i>=L.length) continue; const b=a.use||a.k; L[i]=Object.assign({},L[i],{bg:b,bgF:1}); if(i===0) first=b; }
    await runScene(L,{bg:first||A[0].use||A[0].k}); return; }
  if(s&&s.bg) await runScene(L0,{bg:s.bg}); else await storyField(k); }
async function cnStep(s){ const f=GF(); if(!f.cn40Mig) f.cn40Mig=1; if(!f.cn41Mig) f.cn41Mig=1; if(f.cn41Give){ const n=+f.cn41Give; delete f.cn41Give; for(const [e,m] of [[3,2072],[6,2073],[7,1040],[7,2036],[8,2079],[15,1063],[15,2082],[18,2083],[19,1073],[22,2085],[29,2004],[29,2087],[33,2086],[39,2074]]) if(e<=n) cnJoin(m,true); }   /* 前の版から引きついだ人: とばした話で仲間になる子と融合を受け取る */   // 40話版で始めた印(古いセーブの移しかえ cnMigrate をかけない)
  if(s.todE&&s.kind!=='go'&&TODN!==s.todE&&TOD[s.todE]) setTime(s.todE,true);
  if(s.kind==='scene'){ await cnScene(s.key,s); }
  else if(s.kind==='go'){ if(MAP!==s.to){ if(!s.auto) return false; await goMap(s.to,s.toAt); if(MAP!==s.to) return false; } if(s.tod&&TOD[s.tod]) setTime(s.tod,true); }   // 2026-12-20 歩いて着いた時に済みにする(auto の段だけ前のようにすぐ移る)
  else if(s.kind==='tp'){ await cnTp(s.x,s.z,s.yaw); }
  else if(s.kind==='fn'){ await s.f(); }
  else if(s.kind==='battle'){ const b=f[s.id+'_b'];
    if(!b){ CN_RETRY=false; if(s.pre) await s.pre(); await cnFight(s); return false; }
    const win=b===2; await cnInbLeft(s.key);   // 勝負が早く終わって出なかった勝負中の台詞を先に流す(続けて戦う勝負は 1戦ごと)
    if(win&&s.F.rounds){ const r=(f[s.id+'_r']||0)+1; if(r<s.F.rounds.length){ f[s.id+'_r']=r; delete f[s.id+'_b']; saveGame(); CN_RETRY=false; await cnFight(s); return false; } }   // 続けて戦う勝負: 次の戦いへ
    await cnScene(s.key+((win&&SC[s.key+'w'])?'w':'l'),s);   // 負けて進む勝負(勝った時の場面が無い)は、勝っても負けの場面で先へ
    if(!win&&s.F.must){ delete f[s.id+'_b']; f['cnL_'+s.id]=Math.min(9,(+f['cnL_'+s.id]||0)+1); CN_RETRY=true; saveGame(); objUpdate(); return false; } }   // 勝つまで: その場の「もう一度勝負」のボタンから(ギリシャ編と同じ)
  if(s.post) await s.post();
  flag(s.id); if(s.last) flag('c40_'+pad2(s.ep)); saveGame(); followersSet(); return true; }
async function cnTp(x,z,yaw){ TRANS=true; fadeEl.classList.add('on'); await sleep(260);
  HERO.x=x; HERO.z=z; if(yaw!=null) HERO.yaw=yaw; HERO.speed=0; HERO.dir=null; CAM.tx=x; CAM.tz=z; HERO.y=groundAt(x,z); CAM.ty=HERO.y; partnerPlace();
  await settleMap(2500); LAST=performance.now(); fadeEl.classList.remove('on'); await sleep(260); TRANS=false; AREA=zoneAt(HERO.x,HERO.z)||D.name; saveGame(); }
// 勝負を始める(人=仮の相手を今の場所に・古代=仮の古代を今の場所に)。隊と相手は表(CN_F)どおり=ギリシャ編の grFightOpt が組む
async function cnFight(s){ const F=cnFNow(s);
  GR_TEAM=await grPickTeam({F});
  const stop=cnInb(s.key,F.m);
  try{
    if(F.anc){ const o={id:F.anc.mid, ancient:1, tier:F.anc.tier, lv:F.lv, h:1.6, size:9, flag:'cn40_w_'+s.id, x:HERO.x, z:HERO.z-3}; await startEncounter({type:'wild', m:{o, x:o.x, z:o.z, wild:true, stub:1}, gr:{s,F}, cn:s}); }
    else { const n=stubFoe({n:F.foe.n, trainer:1, party:F.foe.party.map(x=>Object.assign({lv:F.lv},x))}); await startEncounter({type:'trainer', n, gr:{s,F}, cn:s}); }
  } finally{ stop(); } }
// 勝負の中の台詞(場面 key+'m1','m2',…)。ギリシャ編の吹き出し(grInbStart: 盤の上の側・さわれない・1.5〜3秒で消える)で、区切りごとに出す。
//  はじめの区切り=1番目の番 / 間の区切り=3番目の番から(2つある時は 3・5番目) / 終わりの区切り=相手の体力が4割を切った時(か 7番目の番)
const CN_INB_T={};
//  勝負が終わった時に、まだ画面に出ていない m の行があれば、勝ち/負けの場面の前に順に流す(全部の勝負に効く)
async function cnInbLeft(key){ const T=CN_INB_T[key]; delete CN_INB_T[key]; if(!T) return; const left=T.C.flat().filter(L=>L&&!T.shown.has(L)); if(left.length) await runScene(left,cnPrevArt(key)); }
// 2026-12-24 オーナー「アニメ画像実装されてなさすぎ」: 勝負の前後に流す台詞も、直前の場面の最後の絵の上で(前は絵なしで地図の上)
function cnPrevArt(key){ const i=CN_STEPS.findIndex(s=>s.kind==='battle'&&s.key===key); for(let j=i-1;j>=0&&j>i-6;j--){ const t=CN_STEPS[j]; if(t.kind!=='scene'&&t.kind!=='battle') continue; const A=t.kind==='scene'?cnArt(t.key):cnArt(t.key+'w').concat(cnArt(t.key+'l')); if(A.length){ const a=A[A.length-1]; return {bg:a.use||a.k}; } } return {field:true}; }
// 2026-12-20 勝負はフォルン(一段目)から始まる(オーナー「毎回フォルンスタート」)ので、勝負の中の台詞の「フォルコン、頼む！」などは、盤にいる今の姿の名前に置きかえて出す(進化したらその名前)。ノクトライガのような別の名の一部は変えない
function cnNameNow(L){ try{ if(!L||typeof L.t!=='string') return L; if(L.t0==null) L.t0=L.t; let t=L.t0; const st=window.MonBattle&&MonBattle._dbg&&MonBattle._dbg.state; if(!st||!st.units) { L.t=t; return L; }
    const back={}; for(const k in MEVO){ if(MEVO[k]) back[MEVO[k]]=+k; }
    for(const u of Object.values(st.units)){ if(!u||u.owner!==0||!u.mid||!(u.hp>0)) continue; let b=+u.mid; while(back[b]) b=back[b]; const chain=[]; for(let m=b, g=0; m&&g<5; m=MEVO[m], g++) chain.push(m);
      const now=MNAME[u.mid]; if(!now) continue; for(const m of chain){ const nm=MNAME[m]; if(!nm||nm===now) continue; t=t.replace(new RegExp('(^|[^ァ-ヶー])'+nm+'(?![ァ-ヶー])','g'),(x,a)=>a+now); } }
    L.t=t; }catch(e){} return L; }
function cnInb(key,one){ const C=[]; for(let i=1;i<=9&&SC[key+'m'+i];i++) if(!one||one===i) C.push(SC[key+'m'+i]); if(!C.length||!storyOn()) return ()=>{};
  C.forEach(A=>A.forEach(cnNameNow));
  const fw=!!CN_INB_FUSE[key]; let fz=false; const mid=[fw?[]:C[0]]; GR_BT[key]={mid}; const stop=grInbStart(key); let ci=1, hp0=0;
  const T=CN_INB_T[key]={C,shown:new Set()};   // 画面に見えた行を覚える(勝負が早く終わって出なかった行は、勝ち/負けの場面の前に流す=cnInbLeft)
  const iv=setInterval(()=>{ try{ const el=document.getElementById('grInb'); if(el&&el.style.display!=='none'&&el.style.opacity!=='0'){ const tx=(el.lastChild&&el.lastChild.textContent)||''; if(tx) for(const L of C.flat()) if(L&&typeof L.t==='string'&&L.t.includes(tx)) T.shown.add(L); } }catch(e){}
    try{ const st=window.MonBattle&&MonBattle._dbg&&MonBattle._dbg.state; if(fw&&!fz&&st&&st.phase==='battle'){ const q=(st.stats&&st.stats.fuse)||[0,0]; if(+q[0]>0){ fz=true; C[0].forEach(cnNameNow); mid.push(C[0]); } }
      if(!st||st.phase!=='battle'||ci>=C.length) return;
      const foes=Object.values(st.units||{}).filter(u=>u&&u.owner===1), hp=foes.reduce((a,u)=>a+Math.max(0,+u.hp||0),0), mx=foes.reduce((a,u)=>a+(+u.maxhp||0),0); hp0=Math.max(hp0,mx);
      const last=ci===C.length-1, k=ci-1;   // k=間の区切りの何番目か
      if(last?(st.turn>=3||(hp0>0&&hp/hp0<0.4)):(st.turn>=3+2*k)) { C[ci].forEach(cnNameNow); mid.push(C[ci++]); } }catch(e){} },400);
  return ()=>{ clearInterval(iv); stop(); delete GR_BT[key]; if(fw&&!fz) for(const L of C[0]) T.shown.add(L);   /* 融合しないまま終わった時は、融合の台詞をあとから流さない */ }; }
// 古代テリオンの「試し」(物語で勝った青龍・朱雀は、そのあと地図に残る): 地図の wild[].trial の旗のあとは、近づいても始まらず「再戦」のボタンから
function cnTrials(){ if(!cnOn()||!MONS) return; const f=GF(); for(const m of MONS){ if(m.o.trial&&f[m.o.trial]) m.rematch=true; } }

// ---- 2026-12-20 オーナー「バトル終わったら勝手にマップ移動せずに、その場に留まり、自分で移動するように」 ----
//  地図を移る段(kind:'go')は、ギリシャ編(2026-11-17)と同じに、ヤマトが自分で歩いて出口を通る。遠い地図へは、出口のつながり(CN_LINKS・regions/cn_*.json の exits と同じ)をたどった次の地図への出口を目的にする。
//  道すじの出口は、物語の旗(need:c40_40)がまだでも通れる(本体の grExitOk が grGoStep・grNextHop を見る=cnInit でつなぐ)。出口の上の黄色の印も本体の grGoMarkTick。
//  歩く道の無い所(海をこえる)は ride: 乗り場(場所の名前)まで歩くと「乗る」のボタンが出て、押した時だけ移る。壁の内の町 cn_bund・古い都 cn_capital・壁の上の柵の向こう(広東の港↔防潮堤)は道すじに入れない
//  2026-12-28 オーナー「車の移動が多すぎ。マップを基本的に自分たちで歩いて進まないと」: 乗り場(ride)の段は使わない=どの移動も歩いて出口を通る(ride のしかけは残してある)。遠い地図へは go の via=[通る地図…] で道すじを決める。
//   足した出口: 火山↔四川のダム・四川のダム↔成都の城 cn_capital・成都の城↔雪の山。場面の at='場所の名前'=そこまで歩いた時に始まる(nm=行き先の札に出す呼び名)。歩いて行く先の小さな場所は regions/make_china40.py の AREAS41
const CN_LINKS={cn_bamboo:['cn_border','cn_front'], cn_border:['cn_bamboo','cn_oasis'], cn_oasis:['cn_border','cn_plateau'], cn_plateau:['cn_oasis','cn_deepwood'], cn_deepwood:['cn_plateau','cn_thunder'], cn_thunder:['cn_deepwood','cn_lake','cn_volcano'], cn_volcano:['cn_thunder','cn_north','cn_gorges'],   /* 2026-12-21 ダーインシャン火山(雷の岩場の東と 北の荒野の東)。2026-12-28 物語の13〜15話の地図。南の出口から四川のダムへ(16話) */
  cn_lake:['cn_thunder','cn_fossil'], cn_fossil:['cn_lake','cn_front'],
  cn_front:['cn_fossil','cn_bamboo','cn_kunlun'], cn_kunlun:['cn_front','cn_pillars','cn_capital'], cn_pillars:['cn_kunlun','cn_pass'], cn_pass:['cn_pillars','cn_gorges'], cn_gorges:['cn_pass','cn_outer','cn_north','cn_volcano','cn_capital'], cn_capital:['cn_gorges','cn_kunlun'], cn_outer:['cn_gorges','cn_sea','cn_factory','cn_wall'], cn_sea:['cn_outer'],
  cn_factory:['cn_outer','cn_karst'], cn_karst:['cn_factory','cn_fleet'], cn_north:['cn_gorges','cn_baiyun','cn_volcano'], cn_baiyun:['cn_north','cn_fleet'], cn_fleet:['cn_baiyun','cn_karst'], cn_wall:['cn_outer']};
const CN_SIDEMAP=['cn_volcano'];   // 寄り道でも入れる地図(出口に旗なし・物語がよそで進んでいる時に入っても物語の地図へ戻されない)。2026-12-28 から 13〜15話の地図でもある
const CN_NOTHRU=['cn_volcano','cn_capital'];   // 道すじさがし(cnRoute)が通りぬけない地図(雷の岩場→火山→北の荒野・雪の山→成都→ダム の近道を道すじにしない)。通る話は go の via で道すじを決める
// 寄り道の地図の出口(地図の exits[].side): 出た先が「物語で今いるはずの地図」でない時は通さない(出ると すぐ物語の地図へ戻されてしまうので)。物語が終わったあと・試しの遊びは どちらへも出られる。どの出口も通れない時(古いセーブ)は全部通す
function cnSideExitOk(e){ try{ if(TESTMODE||!cnOn()||!SAVE||SAVE.flags.c40_40) return true; const s=cnCur(); if(!s||s===CN_STEPS[0]) return true;
  const walk=s.kind==='go'&&!s.auto&&!s.ride; if(!walk&&s.map===MAP) return false;   // 2026-12-28 物語がこの地図で進んでいる間(13〜15話)は、どこへも出ない(前は全部通れて、出るとすぐ戻されていた)
  const ok=to=>{ if(walk){ const R=cnRoute(MAP,s.to)||cnRoute(s.map,s.to); return !!(R&&(R[0]===MAP?R[1]===to:R.includes(to))); } return s.map===to||(s.kind==='go'&&s.to===to); };
  return ok(e.to)||!(D.exits||[]).some(x=>ok(x.to)); }catch(err){ return true; } }
function cnRoute(from,to){ if(!from||!to||!CN_LINKS[from]) return null;
  try{ const s=cnOn()?cnCur():null; if(s&&s.kind==='go'&&s.via&&s.to===to){ const V=[s.map].concat(s.via,[s.to]), i=V.indexOf(from); if(i>=0) return V.slice(i); } }catch(e){}   // 2026-12-28 今の段が通る地図を決めている時(go の via)は その順に
  const prev={[from]:from}, q=[from];
  while(q.length){ const c=q.shift(); if(c===to) break; for(const n of CN_LINKS[c]||[]) if(!(n in prev)&&(n===to||!CN_NOTHRU.includes(n))){ prev[n]=c; q.push(n); } }
  if(!(to in prev)) return null; const R=[to]; while(R[0]!==from) R.unshift(prev[R[0]]); return R; }   // [from, …, to]
function cnNextHop(from,to){ if(from===to) return null; const R=cnRoute(from,to); return R?R[1]:null; }
function cnGoStep(){ const s=cnOn()?cnCur():null; return s&&s.kind==='go'&&!s.auto&&!s.ride&&MAP!==s.to?s:null; }   // 歩いて地図を移る段(今ここ)
function cnRideStep(){ const s=cnOn()?cnCur():null; return s&&s.kind==='go'&&s.ride&&MAP===s.map?s:null; }   // 乗り場から移る段(今その地図にいる)
function cnRideHere(s){ return !!s&&(s.ride.at==='*'||(Array.isArray(s.ride.at)?s.ride.at:[s.ride.at]).includes(zoneAt(HERO.x,HERO.z))); }
async function cnRide(){ const s=cnRideStep(); if(!s||!cnRideHere(s)||TRANS||ENC||STORY) return; await goMap(s.to,s.toAt); }   // 着いたら grArrive→cnRun が段を済みにする
// 今の行き先の地点 {x,z,t,exit}(地図の赤い印・黄色の印)。出口へ向かう段は出口のまん中
function cnTarget(){ try{ const s=cnOn()?cnCur():null; if(!s||!D) return null;
  const g=cnGoStep(); if(g){ const e=grExitTo(g.to); if(!e) return null; const r=e.r; return {x:(r[0]+r[2])/2,z:(r[1]+r[3])/2,t:(CN_MAPJ[e.to]||e.to)+'へ',exit:r}; }
  if(s.map!==MAP) return null;
  const pt=n=>{ const p=grAreaPt(n); if(p) return p; const a=(D.areas||[]).find(a=>a.n===n); return a&&(a.pt||a.c||(a.r&&[(a.r[0]+a.r[2])/2,(a.r[1]+a.r[3])/2]))||null; };
  if(s.kind==='go'){ if(!s.ride) return null; const n=Array.isArray(s.ride.at)?s.ride.at[0]:s.ride.at, p=pt(n); return p?{x:p[0],z:p[1],t:s.ride.n,ride:1}:null; }
  if(s.near) return {x:s.near[0],z:s.near[1],t:s.nm||'ここ',r:s.near[2]};
  if(s.at&&s.at!=='*'){ const n=Array.isArray(s.at)?s.at[0]:s.at, p=pt(n); return p?{x:p[0],z:p[1],t:s.nm||n}:null; }
  return null; }catch(e){ return null; } }
// 歩いて行く先(乗り場・その点・その場所)の上の黄色の印(出口の印は本体の grGoMarkTick)。着いたら消える
// ---- 地図に立っている相手・恐竜たち(2026-12-24 オーナー「ドミニクの手下とかいって姿ない。グリザウルスの姿もなかったし、マップ上にいないこと多すぎる」) ----
//   今の段から先の、同じ話・同じ地図の勝負の相手(表 CN_F の隊)を、勝負が始まる所の先に立たせる。人は 3D のある人だけ(ドミニク・隊長・ルーカス・ジュリア)、ロボット兵は形を作る。勝ったら、人とロボットは引きあげ、野生の恐竜はその地図に残る。
//   CN_HERD=物語でその土地にいる恐竜たち(8話で前線の谷へ来た群れ)
const CN_BIGH={2025:5,2039:3.2,2032:3.2,2031:6,2035:5,2053:3.4,2084:6,2008:6.5,2076:5.2,2009:3.8,2043:3.4,2007:2.6,1005:2.3,1006:3.2,2070:4.6,2056:3,1044:3.8,3291:7,2004:5.5,2030:7,2065:3,2077:3.4,2041:2.8,2013:6.5,2046:2.8,1061:2.8,2063:3,2051:2.6,2044:3.4,2005:3.6,1038:2.2,1024:2.2,2048:5.5,2038:2.8,1040:1.6,1037:1.4,1041:2.2,1060:1.7,1070:3,1043:2};
const CN_MAN={'ドミニク':['glb:cn_dominic2',1.7],'ドミニクの隊長':['glb:grunt',1.7],'ドミニクの本隊':['glb:grunt',1.7],'北辰の隊長':['glb:grunt',1.7],'ルーカス':['glb:stavros',1.7],'ジュリア':['glb:cn_julia',1.62]};
const CN_ROBO={};   // 2026-12-27 オーナー「ロボットをそんなに出す必然性がない」: 勝負の前の地図に立つロボットはなし(相手はテリオンと人だけ)
const CN_HERD=[{map:'cn_front',from:'c40_09_1',until:'c40_13_g',L:[[2076,22,-44],[2008,-22,-42],[2009,-16,-30],[2043,24,-32],[1042,14,-48]]}];   // 2026-12-28 道(まん中の南北の道・東西の切り通し)と着く所からはなして谷の底に(前は東の切り通しの道のわきと崖の坂で、道をふさぐ・ヤマトをかくす事があった)
let CN_CAST={key:null,map:null,L:[]};
const cnHgt=id=>{ if(CN_BIGH[id]) return CN_BIGH[id]; const st=(MSTAGE_OF(id)); return st===3?2:(st===2?1.3:0.8); };
function MSTAGE_OF(id){ let n=1; try{ const back={}; for(const k in MEVO) if(MEVO[k]) back[MEVO[k]]=+k; let b=+id; while(back[b]&&n<3){ b=back[b]; n++; } if(+id>=2000) n=3; }catch(e){} return n; }
function cnRobo(){ const B=new Builder(); CUR={B,cols:[],dyn:[],extra:[]}; const W=0xf1efea, N=0x26335f, K=0x1b1d24, G=0x8d93a0;   // 2026-12-27 オーナー「ロボットの絵も昔の絵になってる」: 公安仕様 H-80(白いまるい大きな体・紺の板・黒い顔・頭の横に青と赤の灯り・市松の帯)。前の黒い体と金のふちはやめた
  const chk=(x,y,z,w,n)=>{ for(let i=0;i<n;i++) for(let k=0;k<2;k++) P_(rbox(w/n*0.96,0.045,0.02,0.004,1),(i+k)&1?N:W,T(x-w/2+w/n*(i+0.5),y+k*0.046,z)); };
  P_(rbox(1.06,0.74,0.72,0.26,3),W,T(0,1.66,0)); P_(rbox(0.7,0.2,0.1,0.05,2),N,T(0,1.93,0.33)); P_(rbox(0.4,0.12,0.06,0.03,1),W,T(0,1.76,0.36)); chk(0,1.5,0.365,0.62,10); P_(rbox(0.74,0.36,0.1,0.06,2),N,T(0,1.72,-0.35)); P_(rbox(0.62,0.3,0.5,0.12,2),K,T(0,1.24,0)); P_(rbox(0.7,0.24,0.56,0.1,2),W,T(0,1.08,0)); P_(rbox(0.22,0.16,0.08,0.03,1),N,T(0,1.08,0.28));
  P_(rbox(0.3,0.14,0.3,0.05,1),K,T(0,2.06,0.02)); P_(sph(0.23,16,12),W,T(0,2.26,0)); P_(rbox(0.38,0.24,0.2,0.09,3),K,T(0,2.25,0.13));
  for(const s of [-1,1]){ B.add(sph(0.06,8,6),MAT.glow,T(s*0.235,2.28,0.02),{col:s<0?0xff4a30:0x2f8cff});
    P_(sph(0.31,14,10),W,T(s*0.7,1.82,0)); P_(sph(0.16,10,8),N,T(s*0.9,1.84,0.02)); P_(cyl(0.12,0.12,0.26,10),K,T(s*0.78,1.5,0)); P_(rbox(0.36,0.5,0.4,0.15,3),W,T(s*0.82,1.18,0.05)); chk(s*0.82,1.24,0.26,0.24,4); P_(rbox(0.2,0.2,0.06,0.04,1),N,T(s*0.82,1.06,0.25)); P_(rbox(0.26,0.24,0.28,0.09,2),K,T(s*0.82,0.82,0.08));
    P_(rbox(0.38,0.42,0.42,0.15,3),W,T(s*0.29,0.84,0)); P_(rbox(0.2,0.24,0.06,0.05,1),N,T(s*0.31,0.86,0.21)); P_(sph(0.15,10,8),K,T(s*0.3,0.6,0.04)); P_(rbox(0.38,0.42,0.42,0.13,3),W,T(s*0.31,0.36,0)); P_(rbox(0.16,0.1,0.05,0.03,1),N,T(s*0.31,0.4,0.21)); P_(rbox(0.42,0.18,0.56,0.07,2),N,T(s*0.31,0.09,0.06)); P_(rbox(0.36,0.05,0.44,0.02,1),G,T(s*0.31,0.19,0.03)); }
  CUR=null; const g=new THREE.Group(); B.build(g); return g; }
function cnCastWant(){ const s=cnOn()?cnCur():null; if(!s||!MAP||!MAP.startsWith('cn_')) return null; const i0=CN_STEPS.indexOf(s); if(s.kind==='go'&&s.to!==MAP&&s.map===MAP){ for(let j=i0-1;j>=0&&CN_STEPS[j].ep===s.ep-1||(j>=0&&CN_STEPS[j].ep===s.ep);j--){ const t=CN_STEPS[j]; if(t.map!==MAP) break; if(t.kind==='battle') return {key:'after_'+t.id,s:t,calm:1}; } return null; }
  let at=null; for(let j=i0;j<CN_STEPS.length;j++){ const t=CN_STEPS[j]; if(t.ep!==s.ep) break; if(t.kind==='go'){ if(t.to===MAP&&j===i0) continue; break; } if(t.map!==MAP) break; if(!at&&t.at&&t.at!=='*') at=Array.isArray(t.at)?t.at[0]:t.at; if(!at&&t.near) at=t.near; if(t.kind==='battle') return {key:t.id,s:t,at}; }
  for(let j=i0-1;j>=0;j--){ const t=CN_STEPS[j]; if(t.ep!==s.ep||t.map!==MAP) break; if(t.kind==='battle') return {key:'after_'+t.id,s:t,calm:1}; }
  return null; }
function cnCastClear(){ for(const a of CN_CAST.L){ cnCastKill(a); } CN_CAST={key:null,map:MAP,L:[]}; }
function cnCastKill(a){ if(a.m){ a.m.dead=true; if(a.m.inst){ if(a.m.inst.root.parent) scene.remove(a.m.inst.root); skFree(a.m.inst.root); } const i=MONS.indexOf(a.m); if(i>=0) MONS.splice(i,1); a.m=null; }
  if(a.n){ a.n.dead=true; scene.remove(a.n.g); skFree(a.n.g); a.n.lbl.remove(); if(a.n.rig){ const i=C3.indexOf(a.n.rig); if(i>=0) C3.splice(i,1); } const i=NPCS.indexOf(a.n); if(i>=0) NPCS.splice(i,1); a.n=null; }
  if(a.g){ scene.remove(a.g); a.g=null; } }
// 勝負の隊 → 立たせる物 [横,奥](前の列から)
function cnCastList(w){ const F=cnFNow(w.s)||w.s.F, L=[]; if(!F) return L; const ids=F.anc?[F.anc.mid].concat((F.anc.minions||[]).slice(0,2)):F.foe.party.map(x=>+(x.mid||x)); const man=!F.anc&&CN_MAN[F.foe.n], wild=!F.anc&&w.s.ep<=8;   // 勝負のあとも残るのは 野生の恐竜だけ(四神などは去る)
  if(w.calm&&!wild) return L; const h0=cnHgt(ids[0]);
  L.push({id:ids[0],h:h0,u:man?-1.2-h0*0.5:0,v:h0*0.4}); if(man) L.push({man:F.foe.n,u:1.1,v:0});
  if(!w.calm){ const nr=CN_ROBO[w.s.key]||0; for(let i=0;i<nr;i++) L.push({robo:1,u:(i-(nr-1)/2)*1.7+0.6,v:3.2+h0*0.3}); let side=1, off=h0*0.5+1.4; ids.slice(1,nr?3:5).forEach((id,i)=>{ const h=cnHgt(id); L.push({id,h,u:side*(off+h*0.3),v:0.8+(i>>1)*1.6}); if(side<0) off+=h*0.6+1; side=-side; }); }
  return L; }
const CN_FLY={2004:3.2,2030:3.2,3291:2.2};   // 浮いている子は 歩けない所の上でもよい
function cnCastFree(x,z,h,ids){ const r=Math.min(1.6,0.3+h*0.18); if(!(ids&&CN_FLY[+ids.id])&&(!walkOK(x,z)||!colFree(x,z,r))) return false; if(Math.hypot(x-HERO.x,z-HERO.z)<2.4+h*0.4) return false;
  { const m=3+h*0.45; for(const k in (D.arrive||{})){ const a=D.arrive[k]; if(Math.hypot(x-a[0],z-a[1])<6+m) return false; } for(const e of (D.exits||[])){ const q=e.r; if(x>q[0]-m-2&&x<q[2]+m+2&&z>q[1]-m-2&&z<q[3]+m+2) return false; }
    const G=CN_CAST.lane; if(G){ const ax=G[0],az=G[1],bx=G[2]-ax,bz=G[3]-az,L=bx*bx+bz*bz, t=L?Math.max(0,Math.min(1,((x-ax)*bx+(z-az)*bz)/L)):0; if(Math.hypot(x-ax-bx*t,z-az-bz*t)<m+1.5) return false; } }   // 2026-12-28 着く所・出口・今から歩く道すじ(lane=ヤマト→行き先)の上には立たせない(着いた所や道のまん中に立ってヤマトをかくす・ふさぐ事があった)
  for(const a of CN_CAST.L){ if(a.x!=null&&a!==ids&&Math.hypot(a.x-x,a.z-z)<(a.h+h)*0.3+0.5) return false; } return true; }
function cnCastSpawn(a,yaw){ const y=groundAt(a.x,a.z); if(a.robo){ a.g=cnRobo(); a.g.position.set(a.x,y,a.z); a.g.rotation.y=yaw; scene.add(a.g); }
  else if(a.man){ const M=CN_MAN[a.man], o={n:a.man.replace(/^ドミニクの本隊$/,'ドミニクの隊長'),m:M[0],h:M[1],x:a.x,z:a.z,rot:yaw/DEG,line:'',cast:1,night:1}, g=new THREE.Group(); g.position.set(a.x,y,a.z); g.rotation.y=yaw; scene.add(g); a.n={o,g,x:a.x,z:a.z,r:0.36,yaw,lbl:makeLabel(o.n),ph:Math.random()*6,pi:0,wait:0}; NPCS.push(a.n); }
  else { a.m={o:{id:a.id,h:a.h,r:0,x:a.x,z:a.z,cast:1,see:70,fly:CN_FLY[+a.id]||0},x:a.x,z:a.z,yaw,st:'still',t:0,tx:a.x,tz:a.z,inst:null,want:false,wild:false,rematch:false,r:(CN_CAST.w&&CN_CAST.w.calm)?0.35:Math.min(1.8,0.25+a.h*0.2)}; MONS.push(a.m); } }
let CN_CAST_T=0;
function cnCastTick(){ const now=performance.now(); if(now-CN_CAST_T<300) return; CN_CAST_T=now; if(!ENC&&cnOn()) cnParty5(); if(!D||TRANS||ENC||BRIEF) return; if(typeof HERO.x!=='number') return;
  if(CN_CAST.map!==MAP){ CN_CAST={key:null,map:MAP,L:[],t0:now}; }   // 地図が変わった時、前の地図の子は本体が片づけている
  const w=cnCastWant(), f=GF(); const herd=cnOn()?CN_HERD.filter(h=>h.map===MAP&&!f[h.until]&&(f[h.from]||(cnCur()&&cnCur().id===h.from&&STORY))):[]; const key=(w?w.key:'')+(w&&w.s.F.rounds?'_'+(f[w.s.id+'_r']||0):'')+'|'+herd.map(h=>h.from).join();
  if(key!==CN_CAST.key){ cnCastClear(); CN_CAST.key=key; CN_CAST.t0=now; CN_CAST.w=w; CN_CAST.base=null; if(w) CN_CAST.L=cnCastList(w); for(const h of herd) for(const [id,x,z] of h.L){ if(CN_CAST.L.some(a=>a.id===id)) continue; CN_CAST.L.push({id,h:cnHgt(id),fx:x,fz:z}); } }
  if(!CN_CAST.L.some(a=>a.x==null&&!a.no)) return;
  if(!CN_CAST.base&&w){ let P=null; if(Array.isArray(w.at)) P=[w.at[0],w.at[1]]; else if(w.at){ P=grAreaPt(w.at); if(!P){ const z=(D.areas||[]).find(q=>q.n===w.at); P=z&&(z.pt||z.c||(z.r&&[(z.r[0]+z.r[2])/2,(z.r[1]+z.r[3])/2]))||null; } }   // 遠くて まだ地面ができていない時は 場所のまん中で決める
    let dx=Math.sin(HERO.yaw), dz=Math.cos(HERO.yaw), ex=HERO.x, ez=HERO.z; if(P){ const d=Math.hypot(P[0]-HERO.x,P[1]-HERO.z); if(d>1){ dx=(P[0]-HERO.x)/d; dz=(P[1]-HERO.z)/d; ex=P[0]; ez=P[1]; if(typeof w.at==='string') for(let k=0;k<=d;k++){ const x=HERO.x+dx*k, z=HERO.z+dz*k; if(zoneAt(x,z)===w.at){ ex=x; ez=z; break; } } } }
    CN_CAST.base={x:ex,z:ez,dx,dz}; }
  { const T=cnTarget(); CN_CAST.lane=T?[HERO.x,HERO.z,T.x,T.z]:null; if(w&&w.calm&&T&&CN_CAST.base&&!CN_CAST.base.side){ const d=Math.hypot(T.x-HERO.x,T.z-HERO.z)||1; CN_CAST.base.dx=(T.x-HERO.x)/d; CN_CAST.base.dz=(T.z-HERO.z)/d; } }
  const B=CN_CAST.base; for(const a of CN_CAST.L){ if(a.x!=null||a.no) continue; let cx,cz,yaw; if(a.fx!=null){ cx=a.fx; cz=a.fz; yaw=Math.atan2(HERO.x-cx,HERO.z-cz); } else if(w&&w.calm){ const h0=a.h||1, off=7+h0*0.8; if(!B.side){ B.side=1; for(const sd of [1,-1]){ const x=B.x-B.dz*off*sd-B.dx*2, z=B.z+B.dx*off*sd-B.dz*2; if(walkOK(x,z)&&cnCastFree(x,z,h0,a)){ B.side=sd; break; } } } cx=B.x-B.dz*off*B.side-B.dx*2; cz=B.z+B.dx*off*B.side-B.dz*2; yaw=Math.atan2(HERO.x-cx,HERO.z-cz); }   // 勝ったあと残る恐竜は、ヤマトの横(行き先への道の外)に
    else { const h0=CN_CAST.L[0].h||1, fwd=4.2+h0*0.62+a.v; cx=B.x+B.dx*fwd-B.dz*a.u; cz=B.z+B.dz*fwd+B.dx*a.u; yaw=Math.atan2(-B.dx,-B.dz); }
    const c=chunkAt(cx,cz); if(!c||c.state!==2) continue; if(!a.t0) a.t0=now; /* 近くの地面ができるまで待つ */ let ok=null; for(let r=0;r<=14&&!ok;r+=0.8) for(let i=0;i<(r?14:1);i++){ const q=i/14*6.283, x=cx+Math.cos(q)*r, z=cz+Math.sin(q)*r; if(cnCastFree(x,z,a.h||1.7,a)){ ok=[x,z]; break; } }
    if(!ok){ if(now-a.t0>9000) a.no=1; continue; } a.x=ok[0]; a.z=ok[1]; a.h=a.h||1.7; cnCastSpawn(a,yaw); } }
let CN_MK=null, CN_IDLE=0;
function cnWalkTick(){ try{ cnCastTick(); }catch(e){ if(!cnWalkTick.w){ cnWalkTick.w=1; console.warn('cnCast',e&&e.message); } } try{ if(!SAVE||!HERO||!D) return; const s=cnOn()?cnCur():null;
  const t=(s&&!ENC&&!CN_RETRY&&!cnGoStep()&&!(s.kind!=='go'&&cnHere(s)))?cnTarget():null;
  if(!t||t.exit){ if(CN_MK){ scene.remove(CN_MK.mk); CN_MK=null; } }
  else { if(!CN_MK){ const mk=grMark(); mk.scale.set(0.9,0.9,1); CN_MK={mk}; } const y=groundAt(t.x,t.z); CN_MK.mk.position.set(t.x,y+2.2+Math.sin(performance.now()/260)*0.12,t.z); CN_MK.mk.visible=!STORY&&!TRANS; }
  // 今の段がここで始まるはずなのに何も起きていない時は、必ず始める(その点のそばまで歩いて来た時 near・歩いて地図に着いた時)。負けて「もう一度勝負」を待っている間は始めない
  const idle=s&&!STORY&&!TRANS&&!ENC&&!CN_RUN&&!CN_RETRY&&!PAUSED&&!BRIEF&&!EVOFX&&!SPOT_BUSY&&cnHere(s)&&!document.getElementById('fuseFx');
  if(!idle) CN_IDLE=0; else if(!CN_IDLE) CN_IDLE=performance.now(); else if(performance.now()-CN_IDLE>(s.near?250:1500)){ CN_IDLE=0; cnRun(); } }catch(e){ console.warn('cnWalk',e&&e.message); } }

// ---- 目的の表示 ----
const CN_MAPJ={cn_bamboo:'四川の村',cn_border:'四川の村はずれ',cn_oasis:'霧の湿地',cn_plateau:'空の群れの谷',cn_deepwood:'角の森',cn_thunder:'雷の岩場',cn_volcano:'ダーインシャン火山',cn_lake:'霧の湖',cn_fossil:'王の谷',cn_front:'剣門関の谷',cn_kunlun:'雪の山',cn_pillars:'吊り橋の谷',cn_pass:'山の道',cn_gorges:'四川のダム',
  cn_outer:'海の町のはずれ',cn_bund:'上海の町',cn_sea:'海の町の港',cn_factory:'工場の森',cn_karst:'南の岩山',cn_north:'北の平原',cn_baiyun:'北の要塞',cn_fleet:'赤いがけの川',cn_wall:'海のかべの上',cn_capital:'成都の城'};
// 2026-12-27 新しい話に合わせて、地図を開いた時に名前と人を直す(regions の json は変えない)
const CN_AREAJ={'禁区への切り通し':'森への切り通し','毒の泥の池':'泥の池','研究所の跡':'霧の湖','崩れた研究所':'くずれた建物','ジュリアの屋敷の中庭':'岩山の中庭','ワンの本陣':'かべの西','かまきり拳の道場':'道場','白雲の鉱山':'北の要塞','鉱山の事務所':'要塞の小屋','巨大な穴':'大きな穴','グリザウルスの谷':'王の谷','前線の谷':'剣門関の谷','都の通り':'城の通り','宮殿':'城の奥','海門の港':'海の町の港','南嶺':'南の岩山','北の荒野':'北の平原','艦隊の海':'赤いがけの川','凍った山道':'雪の山'};
window.cnMapName=function(id,d){ if(!CN_MAPJ[id]||d._cn41) return; d._cn41=1; d.name=CN_MAPJ[id]; if(d.intro&&d.intro.n) d.intro.n=d.name;
  d.npcs=(d.npcs||[]).filter(n=>!/^(トマ|リュウの祖母|母親|鉱山の年寄り)$/.test(n.n)); for(const n of d.npcs) if(n.c40) n.need=(n.n==='ルーカス'||n.n==='アーサー')?'c40_18':'c40_40'; };
const cnAreaJ=n=>(MAP&&MAP.startsWith('cn_')&&CN_AREAJ[n])||n;

function cnObjText(f){ const s=cnCur(); if(!s) return null; if(CN_RETRY&&s.kind==='battle') return 'もう一度、勝負する';
  if(s.kind==='go'&&!s.auto&&!(s.ride&&MAP!==s.map)){ if(s.ride) return s.obj||(CN_MAPJ[s.to]+'へ'); const h=cnNextHop(MAP,s.to), t=s.obj||(CN_MAPJ[s.to]+'へ'); return (h&&h!==s.to)?(CN_MAPJ[s.to]+'へ（'+CN_MAPJ[h]+'を通って）'):t; }
  if(MAP!==s.map) return s.objAway||(CN_MAPJ[s.map]+'へ'); return s.obj||''; }
const CN_OLD=['cn_bund','cn_bamboo','cn_dojo','cn_plateau','guard_w','cn_fossil','cn_kagu','cn_karst','guard_s','cn_pillars','cn_gorges','guard_n','cn_thunder','cn_nue','cn_sajin','cn_capital','cn_champ','cn_kunlun','cn_setsu','cn_sea','cn_ransom','cn_dragon'];   // 本体の古い中国の並び(目的の表示)を飛ばすための旗

// ---- 古いセーブ(30話版・24話版の中国編を進めていた人): 一度だけ(旗 cn40Mig) ----
//  途中だった人(前の版の段の旗あり・c30 なし)=新しい1話の頭から(中国の地図にいたら四川の村へ移す)。手持ち・Lv・図鑑・お金はそのまま
//  終わっていた人(c30 あり)=新しい中国編は「済み」(40話の旗を全部立てる)。先(北欧)はそのまま
function cnMigrate(sv){ const f=sv&&sv.flags; if(!f) return;
  // 2026-12-27 新しい40話(案10)への移しかえ: 済んだ話は済みのまま、途中の話はその話の頭から
  if(!f.cn41Mig){ f.cn41Mig=1; if(f.ep30&&f.cn40Mig&&!f.c30){ let n=0; for(let e=1;e<=40;e++) if(f['c40_'+pad2(e)]) n=e; for(const k of Object.keys(f)) if(/^c40_/.test(k)) delete f[k];
      let first=null; for(const s of CN_STEPS){ if(s.ep>n){ first=s; break; } f[s.id]=1; if(s.kind==='battle') f[s.id+'_b']=2; if(s.last) f['c40_'+pad2(s.ep)]=1; } if(first&&typeof sv.map==='string'&&sv.map.startsWith('cn_')){ sv.map=first.map; sv.x=sv.z=null; } if(n) f.cn41Give=n; }
    else if(f.c30) for(const s of CN_STEPS){ f[s.id]=1; if(s.kind==='battle') f[s.id+'_b']=2; if(s.last) f['c40_'+pad2(s.ep)]=1; } }
  if(f.cn40Mig) return; f.cn40Mig=1; if(!f.ep30) return;
  const old=Object.keys(f).some(k=>/^c(0[1-9]|[12]\d|30)_[0-9a-z]+$/.test(k)||/^c24_\d\d(_|$)/.test(k));   // 前の版の段の旗
  if(f.cn_dragon&&!f.c30) f.c30=1;
  if(f.c30){ for(const s of CN_STEPS){ f[s.id]=1; if(s.kind==='battle') f[s.id+'_b']=2; if(s.last) f['c40_'+pad2(s.ep)]=1; } return; }
  if(old){ for(const k of Object.keys(f)) if(/^c24_/.test(k)) delete f[k]; if(typeof sv.map==='string'&&sv.map.startsWith('cn_')){ sv.map='cn_bamboo'; sv.x=sv.z=null; } } }
function cnMigGive(){}

// ---- 地図に置いた人(regions の c40:1 の人)に話しかけた時の一言。台本(台本_中国編_40話版)の本人の台詞をそのまま。[今の話, 台詞]=今の話がその数以上の時に出る(下ほど後・41=40話が終わったあと) ----
//  地図は物語が終わるまで自由に歩けないので、物語の途中で話せるのは「歩いて行く場面の前」と「負けてもう一度の前」だけ(四川の村=10話・南嶺=22〜23話・白雲の鉱山=26〜33話)。ほかは40話のあと
const CN_TALK={
  'ルーカス':[[19,'気をつけて行くんだぞ。みんなの町は、わたしたちが守る。'],[22,'リュウを、たのんだよ。'],[41,'いつでも帰ってきなさい。ここは、みんなの家だ。']],
  'アーサー':[[19,'道中、お気をつけて。'],[41,'お帰りなさい。みなさん、お元気そうで何よりです。']],
  'ショーン':[[41,'……ありがとう。やっと、海がしずかになったよ。']],
  'メイ':[[41,'わたしは、救助隊の仕事にもどるね。']],
  'ジュリア':[[41,'……べつに、さみしくなんか、ありませんから。']],
  'ゲイリー':[[41,'わしの船は、いつでも空いとるぞ。']],
  'タオ':[[41,'今度は、ぜったい爆発しないやつを作ります！']],
  'ドミニク':[[41,'ガハハハ！ 飯なら、いつでも食わせてやるぞ！']] };
const cnEpNow=()=>{ const f=GF(); let n=0; for(let e=1;e<=40;e++) if(f['c40_'+pad2(e)]) n=e; return n+1; };   // 今の話(済んだ話のいちばん後＋1)
function cnTalkLine(o){ if(!o||!o.c40) return null; const two=o.n==='鉱山の年寄り'&&/folk9|petra/.test(o.m||''); const T=CN_TALK[o.n+(two?'#2':'')]; if(!T) return null; const ep=cnEpNow(); let t=null; for(const [e,x] of T) if(ep>=e) t=x; return t; }

// ---- 確かめ用: 中国編の第 ep 話の頭から、物語つきで始める(test=1 の「全部ためす」→ワープの一番下。ふつうの記録とは別の鍵に書く) ----
const CN_JUMP_KEY='w2_save_cn40_v1';
async function cnJump(ep,o){ o=o||{}; ep=Math.max(1,Math.min(40,+ep||1)); const sv=await testSaveNew(); delete sv.test;   // o={step:'段の id', map, pos:[x,z,yaw]}=その段から・その地図のその場所で(歩く段の確かめ用・2026-12-28)
  const f=sv.flags={arrived:1,king:1,ep30:1,cn40Mig:1,cn41Mig:1,cn_bund:1,cn_bamboo:1}; let first=null;
  for(const s of CN_STEPS){ if(o.step?(first||s.id===o.step):s.ep>=ep){ if(!o.step&&!first&&s.kind==='go'){ f[s.id]=1; continue; }   /* 話選び: 前の話の地図から移る段はとばして、その話の場面から */ first=first||s; continue; } f[s.id]=1; if(s.kind==='battle') f[s.id+'_b']=2; if(s.last) f['c40_'+pad2(s.ep)]=1; }
  sv.prog.arc='china'; sv.prog.partyMax=5; sv.map=o.map||first.map; sv.x=sv.z=sv.yaw=null; if(o.pos){ sv.x=o.pos[0]; sv.z=o.pos[1]; sv.yaw=o.pos[2]||0; } else if(first.map==='cn_wall'){ sv.x=-16; sv.z=0; sv.yaw=-1.5708; }   /* 壁の上の話(39・40話)は、前の話の勝負の場所(柵の東)から */ sv.tod=first.todE||'noon';
  { const L={3:2072,5:2078,6:2073,7:2036,8:FREX,15:2082,18:BYAK,22:2085,29:2087,33:2086,39:2074}, fu=sv.prog.fusions=sv.prog.fusions||{}; for(const e in L) if((o.step?first.ep:ep)>+e) fu[L[e]]=1; }
  $('warp').classList.remove('on'); PAUSED=true; TESTMODE=false; SKEY=CN_JUMP_KEY; NOSAVE=true; testHud(); CN_RETRY=false;   // 読みこみが終わるまで記録しない(今の地図の場所で上書きされないように)
  try{ localStorage.setItem(CN_JUMP_KEY,JSON.stringify(sv)); }catch(e){}
  try{ await contGame(sv); } finally{ NOSAVE=false; } }

// ---- 本体とギリシャのしかけにつなぐ(ここで包む。本体の html は直さない) ----
function cnInit(){ for(const k in CN_SC) for(const L of CN_SC[k]) if(L&&L.w==null) L.keep=1;   // 語りは全部出す(名前の入る語りを消す仕組み narDrop は、まとめた文にはかけない)
  fetch('intro/cn41_art.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).then(j=>{ for(const k in j){ const v=j[k]; if(!v) continue; CN_ART[k]=v; if(v.use) continue; if(v.v) BG_VER[k]=v.v; if(v.has!=null) IMG_HAS[k]=String(v.has); } }).catch(()=>{});
  Object.assign(SC,CN_SC); cnSteps(); toastEl.style.zIndex=40; Object.assign(WHO,{hao:'リュウ'});
  GR_BOARD_T.i='ice'; for(const k in CN_BOARDS) GR_BOARDS[k]=CN_BOARDS[k];
  for(const k in CN_F){ const F=CN_F[k]; GR_SCRIPT[F._ep]={head:1, nohead:((F.gim&&F.gim.ally)||[]).concat([1040,1063,1074,RAPT].filter(m=>F.me.includes(m)))}; }   // 2026-12-20 オーナー「フォルコンスタートじゃなくて毎回フォルンスタートにして」: ギリシャ編と同じ決まり(grFightOpt の head:1)=表の隊は一段目(フォルン・ティラチ・ビリトラ・スノピ…)で出て、勝負の中でふつうに進化する(表の姿までは進化できる・頭の「進化！」の演出はなし)。自分で動く助っ人(gim.ally のホエリオス)は表の姿のまま。融合の子(ビャクガ・恐竜)は一段目が無いのでそのまま。ファイアレクスは フォルン→フォルコン・ティラチ→ラプント に進化してから融合
  for(const k in CN_BG) BG_ALIAS[k]=CN_BG[k];
  const _grBg=grBg; grBg=function(b){ const a=CN_BG[b]; if(a){ if(ST&&ST.bg) ST.bg.style.filter=CN_FILT[a[1]]||''; return a[0]; } return _grBg(b); };
  // 場所に入った時: 中国の地図はどこでも、今の段がここなら流す
  for(const m of Object.keys(CN_MAPJ)){ AREA_RULE[m+':*']=f=>{ const s=cnCur(); return (s&&cnHere(s)&&!CN_RETRY)?cnRun:null; };
    MAP_TOD_RULE[m]=f=>{ const s=cnCur(); if(!s) return null; if(s.kind==='go') return (s.to===m&&TOD[s.tod])?s.tod:null; return (s.map===m&&s.todE&&TOD[s.todE])?s.todE:null; }; }   // 地図の時刻は今の段から
  // 負けた勝負のやり直し: その場の「もう一度勝負」のボタン(ギリシャ編の調べる場所 gr_retry を借りる)
  const _gs=grSpots; grSpots=function(best,bd){ if(storyOn()&&CN_RETRY&&!STORY&&!ENC&&!TRANS&&cnHere(cnCur())){ GR_RETRY_SPOT.x=HERO.x; GR_RETRY_SPOT.z=HERO.z; return {best:{n:'もう一度勝負', spot:GR_RETRY_SPOT}, bd:0}; }
    if(storyOn()&&!CN_RETRY&&!STORY&&!ENC&&!TRANS){ const s=cnRideStep(); if(s&&cnRideHere(s)){ GR_RETRY_SPOT.x=HERO.x; GR_RETRY_SPOT.z=HERO.z; return {best:{n:s.ride.n, spot:GR_RETRY_SPOT}, bd:0}; } }   /* 乗り場: 「船に乗る」のボタン(同じ調べる場所を借りる=そばに人がいても出る) */ return _gs(best,bd); };
  const _rr=SPOT_RULE.gr_retry; SPOT_RULE.gr_retry=f=>_rr(f)||(CN_RETRY?(()=>{ CN_RETRY=false; return cnRun(); }):null)||((cnRideStep()&&cnRideHere(cnRideStep()))?(()=>cnRide()):null);
  // 2026-12-20 歩いて地図を移る: 本体(ギリシャ編)の「道すじの出口は通れる・出口の上の黄色の印・地図の赤い印」を中国編の段にもつなぐ
  const _ggs=grGoStep; grGoStep=function(){ return _ggs()||cnGoStep(); };
  const _gnh=grNextHop; grNextHop=function(a,b){ return _gnh(a,b)||cnNextHop(a,b); };
  const _oT=objTarget; objTarget=function(){ return _oT()||cnTarget(); };
  setInterval(cnWalkTick,50);
  // 2026-12-28 着く所から8m以内に野生は入らない(四川の村の東の入口で、着いた瞬間に勝負になっていた)。ヤマトがその中にいる間は寄ってこない。古代・ボス・物語で立っている子はそのまま
  { const R=8, safe=(x,z)=>{ if(!D||!D.arrive||!MAP||!MAP.startsWith('cn_')) return null; for(const k in D.arrive){ const a=D.arrive[k]; if(Math.hypot(x-a[0],z-a[1])<R) return a; } return null; }, calm=m=>{ if(m.st==='chase'||m.st==='walk'){ m.st='idle'; m.t=1.5; } if(m.bang&&m.bang.parent) scene.remove(m.bang); };
    const _wc=wildChaseTick; wildChaseTick=function(m,dh,dt){ if(safe(HERO.x,HERO.z)){ if(m.st==='chase') calm(m); return false; } return _wc(m,dh,dt); };
    const _mu=monUpdate; monUpdate=function(m,dt,now){ const px=m.x, pz=m.z; _mu(m,dt,now); if(!m.wild||m.swim||m.gone||m.o.ancient||m.o.boss||m.o.cast) return; const a=safe(m.x,m.z); if(!a) return;
      if(!safe(px,pz)){ m.x=px; m.z=pz; } else { const d=Math.hypot(m.x-a[0],m.z-a[1])||1, nx=a[0]+(m.x-a[0])/d*(R+0.4), nz=a[1]+(m.z-a[1])/d*(R+0.4); if(walkOK(nx,nz)){ m.x=nx; m.z=nz; } } calm(m); }; }
  // 勝負の盤・風・専用の決まり(隊と相手は grFightOpt が表から組んだあと)
  const _bo=grBattleOpt; grBattleOpt=function(e,opt){ _bo(e,opt); if(!storyOn()) return; const s=cnStepOf(e);
    if(s&&s.F){ const F=(e.gr&&e.gr.F)||s.F; if(F.wind) opt.wind=typeof F.wind==='object'?Object.assign({},F.wind):true; if(F.maxTurn){ opt.maxTurn=F.maxTurn; opt.quietTL=true; if(F.draw) opt.cutDraw=true; }   /* 打ち切りの番は画面に出さない(残りの番・決戦・時間切れの字)。draw=打ち切りは引き分け(22話) */ if(F.gim){ opt.gim=Object.assign({},F.gim); if(F.gim.phase) opt.gim.phase=Object.assign({},F.gim.phase,{grid:F.gim.phase.grid.map(r=>r.split('').map(c=>GR_BOARD_T[c]||'plain'))}); } if(F.special) opt.special=Object.assign({},F.special); if(F.size) opt.size=F.size;
      { const n=F.must?(+GF()['cnL_'+s.id]||0):0; if(n&&opt.enemy){ const k=Math.max(0.6,Math.pow(0.9,n)), A=opt.enemy.ancient; if(A&&A.tune) A.tune=Object.assign({},A.tune,{hp:A.tune.hp*k,atk:A.tune.atk*k}); else if(opt.enemy.ai) opt.enemy.ai=Object.assign({},opt.enemy.ai,{hpX:(opt.enemy.ai.hpX||1)*k,atkX:(opt.enemy.ai.atkX||1)*k}); } }   /* 2026-12-28 勝負を強くした(オーナー「つよくする」)ので、勝つまでの勝負は 負けるたびに相手の体力と攻撃を1割ずつ下げる(元の6割まで)。ギリシャ編の _b_L と同じ考え */
      if(F.big) opt.bigMids=Object.assign({},F.big);   // こちらの大きい子(ビャクガ)
      if(opt.player){ const Pg=window.Progress, fk=(Pg&&Pg.fusionKnownList)?Pg.fusionKnownList().slice():[];   /* 2026-12-22 オーナー「融合は覚えた融合だけ。覚えたら 素材の2体(2段目以上)が盤にいればいつでも」「覚えていなくてもその勝負では使える、は意味がわからん」: できる融合=覚えた融合(全部)。表の fuse(ファイアレクス)は7話の洞穴の場面で覚える(CN_LEARN_SC)。そこを通らずに来た時は 勝負の中の「ひらめき」(本体の grFlashOf=grFightOpt が opt.fuseFlash に入れる)。前=表の fuse は覚えていなくても その勝負だけ使えた */
        opt.player.fusionKnown=fk; opt.fusionUnlocked=!!fk.length; }
      if(F.hold===false) opt.bossHold=false;
      if(F.anc&&opt.enemy&&opt.enemy.ancient&&(F.anc.minions||[]).length){ const A=opt.enemy.ancient; A.tune=Object.assign({},A.tune,{escort:F.anc.minions.length, escortMids:F.anc.minions.slice(), escortSt:1, escortX:F.anc.escX||0.5, minions:0}); A.minions=[]; } }   // 2026-12-19 5対5: 古代の minions は始めからそばに並べる(battle.js の escort。表の姿のまま=escortSt:1・体力と攻撃は escX 倍)。目覚めで呼び足しはしない(minions:0)
      // hold:false=古代が奥で待たずに始めから攻めてくる(19話)
    if(e.m&&!e.m.stub&&CN_ELDER[+e.m.o.id]){ const to=CN_ELDER[+e.m.o.id]; opt.recruit=l=>Progress.learnBoss(Object.assign({},l,{mid:to})); } };   // 地図に残った青龍の再戦: 倒すとふつうの姿で覚える
  const _ab=grAfterBattle; grAfterBattle=function(e,win){ const s=storyOn()&&cnStepOf(e); if(s){ SAVE.flags[s.id+'_b']=win?2:1; return {after:null,next:()=>cnRun(),keep:true}; } return _ab(e,win); };
  // 着いた時: 再戦の印・地図を移る段は道すじの出口を歩いて通る(2026-12-20)。道すじの外にいる時・ほかの段で地図がずれている時だけ、今の段の地図へ移す
  const _ar=grArrive; grArrive=function(){ cnTrials(); if(MAP&&MAP.startsWith('cn_')) encCool=Math.max(encCool,3);   /* 2026-12-28 着いて3秒は野生と勝負にならない(野生が寄ってくるのは その2秒あとから) */ _ar();
    if(CN_SIDEMAP.includes(MAP)&&!(cnCur()&&(cnCur().map===MAP||cnCur().to===MAP))) return;   // 2026-12-21 寄り道の地図(ダーインシャン火山)にいる間は、物語の地図へ移さない(自分で歩いて戻る)
    if(cnOn()&&!TESTMODE&&MAP&&MAP.startsWith('cn_')){ const s=cnCur(); if(!s||s===CN_STEPS[0]) return;
      if(s.kind==='go'&&!s.auto&&!s.ride){ if(MAP===s.to){ setTimeout(()=>cnRun(),50); return; } const R=cnRoute(s.map,s.to); if(R&&R.includes(MAP)&&grExitTo(s.to)) return;   /* 道すじの上=歩いて行く */
        setTimeout(()=>{ if(!STORY&&!ENC&&!TRANS&&cnCur()===s&&MAP!==s.to) goMap(s.to,s.toAt).then(()=>cnRun()); },600); return; }   // 道すじの外にいる(古いセーブ)時だけ、前のように移す
      if(s.kind==='go'&&s.ride&&MAP===s.to){ setTimeout(()=>cnRun(),50); return; }
      if(s.map!==MAP&&!STORY&&!ENC) setTimeout(()=>{ if(!STORY&&!ENC&&!TRANS&&cnCur()===s&&MAP!==s.map) goMap(s.map).then(()=>cnRun()); },600); } };
  // 中国に着いた時(入口は四川の村): 本体の「中国に着いた」旗 cn_bund も立てる(編を中国へ・融合の全面解禁は本体がこの旗で)
  const _of=onFlag; onFlag=function(k){ _of(k); if(k==='cn_bamboo'&&SAVE&&!SAVE.flags.cn_bund) flag('cn_bund'); };
  const _ot=objText; objText=function(){ const f=SAVE?SAVE.flags:{}; if(!f.arrived||TESTMODE||!f.ep30||!storyOn()) return _ot();
    if(!f.c30){ const t=cnObjText(f); if(t!=null) return t; }
    const real=SAVE.flags, fake=Object.assign({},real); for(const k of CN_OLD) fake[k]=1; SAVE.flags=fake; try{ return _ot(); } finally{ SAVE.flags=real; } };   // 中国編のあと: 本体の古い中国の並びを飛ばして、北欧編の目的へ
  const _ep=enterPlace; enterPlace=function(n){ if(n==='上海の研究所') n='アーク研究所';
    if(n==='道しるべ'&&MAP&&MAP.startsWith('cn_')){ toast(GF()[CN_END]?'この先へ行ける':'今は、先にやることがある'); return; }
    return _ep(n); };
  const _cg=contGame; contGame=async function(sv){ if(sv&&sv.flags){ cnMigrate(sv); cnFill(sv.flags); } return _cg(sv); };
  // 地図に置いた40話版の人: 話しかけたら、台本の本人の台詞(CN_TALK)。まだ言う事が無い時は、今までどおり(道案内とこつ)
  const _nt=npcTalk; npcTalk=function(n){ if(n&&n.o&&n.o.c40&&!n.o.brief&&!(trainerLive(n)&&!ENC&&!TRANS)){ const t=cnTalkLine(n.o); if(t){ talkTo(n,t); return; } } return _nt(n); };
  // 確かめ用のワープ(全部ためす)の一番下に、中国編の各話の頭から物語つきで始めるボタン
  const _wo=warpOpen; warpOpen=async function(){ await _wo(); const el=$('wpList'); if(!el||!$('warp').classList.contains('on')) return;
    const h=document.createElement('h3'); h.textContent='中国編40話(物語)'; el.appendChild(h); const g=document.createElement('div'); g.className='wg'; el.appendChild(g);
    for(let ep=1;ep<=40;ep++){ const b=document.createElement('button'); b.textContent='第'+ep+'話'; b.onclick=()=>{ cnJump(ep).catch(e=>console.error(e)); }; g.appendChild(b); } };
  window.CN_DBG={ goMap:(m,a)=>goMap(m,a||(cnCur()&&cnCur().toAt)), cast:()=>({key:CN_CAST.key,L:CN_CAST.L.map(a=>({id:a.id||a.man||'robo',x:a.x,z:a.z,no:a.no||0,in:!!(a.g||(a.m&&a.m.inst)||(a.n&&a.n.rig))}))}), simOpt:(k,ri)=>{ const F0=CN_F[k], s=CN_STEPS.find(x=>x.F===F0), F=(F0.rounds||[F0])[ri||0]; let e, enemy; if(F.anc){ const o={id:F.anc.mid, ancient:1, tier:F.anc.tier, lv:F.lv, h:1.6, size:9}; e={type:'wild', m:{o,stub:1}, gr:{s,F}, cn:s}; enemy={party:[{mid:o.id,lv:F.lv,fixed:true}], ancient:{tier:o.tier,minions:[]}}; } else { e={type:'trainer', n:{o:{n:F.foe.n}}, gr:{s,F}, cn:s}; enemy={name:F.foe.n, party:F.foe.party.map(x=>Object.assign({lv:F.lv},x))}; } const opt={kind:F.anc?'ancient':'trainer', size:9, terrainTheme:'plain', backdrop:'olive', player:{items:{}}, enemy}; Progress.prepare(opt,{area:MAP}); opt.fusionUnlocked=true; grBattleOpt(e,opt); return opt; }, loadBt:()=>window.startBattle?Promise.resolve():loadScript('../battle/battle.js?v=20261228a'),   /* 確かめ用(shots/_tool/sim5.py): 表の勝負の opt を組むだけ(AI同士のシム用) */ cur:()=>{ const s=cnCur(); return s&&{id:s.id,ep:s.ep,map:s.map,at:s.at,kind:s.kind,must:s.F?s.F.must:null,to:s.to,near:s.near,ride:s.ride,auto:s.auto}; }, goal:()=>{ const t=cnTarget(), s=cnCur(); return t&&Object.assign({hop:s&&s.kind==='go'?cnNextHop(MAP,s.to):null},t); }, route:cnRoute, rideHere:()=>{ const s=cnRideStep(); return !!(s&&cnRideHere(s)); }, steps:CN_STEPS, run:()=>cnRun(), here:()=>cnHere(cnCur()), obj:()=>cnObjText(GF()), retry:()=>CN_RETRY, fights:CN_F, art:CN_ART, join:cnJoin, jump:cnJump, talk:cnTalkLine, epNow:cnEpNow, npcs:()=>NPCS.map(n=>({n:n.o.n,m:n.o.m,x:n.x,z:n.z,c40:n.o.c40,vis:npcShown(n),rig:!!n.rig,line:cnTalkLine(n.o)})),
    st:()=>({TRANS:!!TRANS,STORY:!!STORY,ENC:!!ENC,PAUSED:!!PAUSED,RUN:CN_RUN,RETRY:CN_RETRY,map:MAP,area:AREA,tod:TODN,hero:[+HERO.x.toFixed(1),+HERO.z.toFixed(1)]}), areas:()=>(D.areas||[]), zone:(x,z)=>zoneAt(x,z) };
  Object.assign(window.CN_DBG,{ reach:(x,z)=>[reachLost(x,z)?1:0,reachNear(x,z)?1:0], encCool:()=>encCool, exitOk:i=>{ const e=D.exits[i]; return !(e.todo||(e.need&&!TESTMODE&&!(SAVE&&SAVE.flags[e.need])&&!grExitOk(e))||(e.side&&!cnSideExitOk(e))); }, viewQ:()=>camQ(), flags:()=>GF() }); }   // 確かめ用(歩いて進む・2026-12-28)
function cnStepOf(e){ if(!e) return null; if(e.cn) return e.cn; return null; }

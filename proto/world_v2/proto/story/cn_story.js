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
  cnDam:  ["wwwwwwwww", "wwwwwwwww", "wwwwwwwww", ".........", "..r...r..", ".........", "....r....", ".........", ".r.....r.", ".........", "...r.r...", ".........", "........."],   // ダムの上(上が湖=ゲンブ)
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
  c40_04_2:{ep:4, tod:'night', foe:{n:'野生のティラノス', party:[cnHd1(1070),...cnSub(1,1036,1039,198,1034)]}, me:[FALC,SNOP,BIRI,PIRI,KROK], own:[1047], fuse:[], board:'cnRock', look:'desert', ai:{hpX:1.9,atkX:0.75}},   // 骨の道の子(アルマド・コクワッコ・リュッコ・ヘラツノ)
  c40_05_2:{ep:5, tod:'morning', foe:{n:'プラテノの親分', party:[cnHd1(2007),...cnSub(1,1033,1034,198,1065)]}, me:[FALC,BIRI,SNOP,PIRI,KROK], own:[1024,1047], fuse:[], board:'cnSky', look:'desert', ai:{hpX:1.55,atkX:0.67}},   // フレアホークは もう一体(ディーグル1031)がいないので 勝負の中では融合させず、絵と語りだけ。谷の子(カブッコ・ヘラツノ・リュッコ・コモリン)
  c40_06_2:{ep:6, tod:'evening', foe:{n:'野生のトリケラス', party:[cnHd1(2009),...cnSub(1,179,178,1034,1033)]}, me:[FALC,KROK,TIRA,BIRI,SNOP], own:[RAPT], fuse:[2073], board:'cnWood', look:'grove', ai:{hpX:2.1,atkX:0.84}},   // グレンダイル=フォルコン+クロベク。森の子(ベルクマ・クマッパ・ヘラツノ・カブッコ)
  c40_07_2:{ep:7, tod:'noon', foe:{n:'野生のリノケロス', party:[cnHd1(2043),...cnSub(1,1027,1026,1037,1036)]}, me:[1040,PIRI,KROK,BIRI,SNOP], own:[1013], fuse:[2036], board:'cnRock', look:'desert', gim:{cut:{turn:3,atkX:0.55,msg:'角が まっ暗になった！'}}, ai:{hpX:2,atkX:0.85}},   // フォルンは けがで休み(出さない)。ボルトディア=ギラクワ+ピリムサ。岩場の子(トールジン・トールキッド・アルマガネ・アルマド)
  c40_08_2:{ep:8, tod:'noon', foe:{n:'恐竜の王グリザウルス', party:[cnHd1(2076),...cnSub(1,1017,198,179,1036)]}, me:[FALC,TIRA,BIRI,SNOP,KROK], own:[RAPT], fuse:[FREX], board:'cnVal', look:'grove', ai:{hpX:2.75,atkX:1}},   // ファイアレクス=フォルコン+ラプント。谷の子(アロピコ・リュッコ・ベルクマ・アルマド)
  c40_09_2:{ep:9, foe:{n:'ドミニク', party:[cnHd(2013),...cnSub(1,1004,1036,1042,1037)]}, me:[FALC,KROK,PIRI,SNOP,BIRI], own:[1003,1013,1047], fuse:[], must:0, maxTurn:7, gim:{crush:{turn:6,msg:'大きなきばに おし切られた…'}}, board:'cnGate', look:'desert', ai:{hpX:1,atkX:0.6}},   // 負けて進む(勝った時の場面 2w は無い=どちらでも 2l へ)。隊長の子(スコルン・アルマド・パオッコ・アルマガネ)
  // なし(レオンに一秒で負けるのは 場面2の絵で),
  // なし,
  c40_12_2:{ep:12, foe:{n:'ドミニク', party:[cnHd1(2013),...cnSub(1,1004,1036,1042,1037)]}, me:[FALC,KROK,SNOP,BIRI,PIRI], own:[1003,1013,1047], fuse:[], board:'cnPond', look:'grove', ai:{hpX:1.75,atkX:0.82}},   // レイドパルドの氷・フォルレオンとクロコディアの合体攻撃。盤は上に水。隊長の子(スコルン・アルマド・パオッコ・アルマガネ)
  c40_13_2:{ep:13, tod:'noon', foe:{n:'野生のカザンガメ', party:[cnHd1(2025),...cnSub(1,1007,1008,1036,1037)]}, me:[FALC,KROK,BIRI,SNOP,PIRI], own:[1003,1013], fuse:[], board:'cnRock', look:'desert', ai:{hpX:1.55,atkX:0.71}},   // 甲羅に引っこんだ所へ フォルレオン＋クロコディアの合体攻撃スチームヴァイト
  c40_14_2:{ep:14, foe:{n:'スルヴァ', party:[cnHd1(2070),...cnSub(1,1007,1008,1065,1066)]}, me:[FALC,KROK,BIRI,SNOP,PIRI], must:0, maxTurn:7, gim:{crush:{turn:6,msg:'大きな足に おし切られた…'}}, own:[1003,1013], fuse:[], board:'cnRuin', look:'desert', tod:'night', ai:{hpX:1,atkX:0.7}},
  c40_15_2:{ep:15, foe:{n:'スルヴァ', party:[cnHd1(2070),...cnSub(1,1007,1008,1065,1066)]}, me:[KROK,1063,FALC,SNOP,PIRI], own:[1012], fuse:[2082], board:'cnRuin', look:'desert', tod:'night', ai:{hpX:3.2,atkX:1.12}},   // クロコアウル=クロベク1012＋ヨルフク1063(図鑑の組み合わせ)。1063 は一段目(フクピィ)に下げないこと
  // 勝負なし,
  // 勝負なし,
  c40_18_6:{ep:18, foe:{n:'ビャクガ', party:[cnHd1(2083),...cnSub(1,1026,1048,1027,1051)]}, me:[BIRI,SNOP,FALC,KROK,PIRI], fuse:[], ban:[2083], board:'cnRuin', look:'agora', tod:'night', ai:{hpX:0.95,atkX:0.68}},   // 石の虎=ビャクガが、リュウたちを ためす(強さは仮)。取り巻き=雷と雪の子(トールキッド・ペンギー・トールジン・キバラシ)。勝つと二体が光って一つに→融合を覚える。こちらはビャクガになれない(ban)
  // 勝負なし,
  // 12/28 オーナー「アレクとエリーに別れてから何回かバトルもしたい。最後はバトルに負けて捕らわれる設定に」。こちら=アレクとエリーの子＋一つ目の後からついて来る ペンギー1048・ポチャラシ16
c40_20_11:{ep:20, foe:{n:'野生のフォケオン', party:[cnHd1(1052),...cnSub(1,1051,1049,178)]}, me:[KROK,PIRI,TIRA], own:[1013,1025,RAPT], fuse:[], ban:[2074], look:'snow', board:'cnSnow', tod:'morning', ai:{hpX:1.05,atkX:0.72}},   // 氷の湖。キバがささった時に雷
c40_20_9:{ep:20, foe:{n:'門の番人オベリオン', party:[cnHd1(2012),...cnSub(1,1037,1049,1036,1051)]}, me:[KROK,PIRI,TIRA,1048,16], own:[1013,1025,RAPT], fuse:[], ban:[2074], look:'agora', board:'cnRuin', tod:'morning', ai:{hpX:1.25,atkX:0.8}},   // 門の番人。水を入れて凍らせる
  c40_21_10:{ep:21, foe:{n:'ドミニクの隊長', party:[cnHd1(1038),...cnSub(1,1004,1036,1042,1039)]}, me:[KROK,PIRI,TIRA,1048,16], own:[1013,1025,RAPT], fuse:[], ban:[2074], look:'snow', board:'cnSnow', tod:'evening', ai:{hpX:3.4,atkX:1.45}},   // 門をこわしに来た隊長のアルマディオ
c40_21_9:{ep:21, foe:{n:'ドミニク', party:[cnHd(2013),...cnSub(1,1004,1036,1042,1037)]}, me:[KROK,PIRI,TIRA,1048,16], own:[1013,1025,RAPT], fuse:[], ban:[2074], look:'snow', must:0, maxTurn:7, gim:{crush:{turn:6,msg:'大きなきばに おし切られた…'}}, board:'cnSnow', tod:'night', ai:{hpX:1.2,atkX:0.8}},   // 負けてつかまる(勝った時の場面 9w は無い=どちらでも 9l へ)
  c40_22_2:{ep:22, foe:{n:'フロストディア', party:[cnHd1(2039),...cnSub(1,16,1048,1051,178)]}, me:[FALC,1073,BIRI,SNOP,1040], own:[1074,1003], fuse:[], ban:[2085], board:'cnSnow', look:'snow', ai:{hpX:1.8,atkX:0.82}},   // ロアがロアノに育つ。12/31 セキエンはまだ覚えない(27話でレオンに勝って覚える)=フォルレオンとロアノの2体で
  c40_23_2:{ep:23, foe:{n:'ヒョウガイア', party:[cnHd1(2053),...cnSub(1,1048,1049,16,1036)]}, me:[FALC,1074,BIRI,SNOP,1063], own:[1003], fuse:[], ban:[2085], board:'cnSnow', look:'snow', tod:'evening', ai:{hpX:1.85,atkX:0.83}},   // ロアノは22話で育ったまま
  c40_24_2:{ep:24, tod:'morning', foe:{n:'ケイン', party:[cnHd1(2032),...cnSub(1,111,26,1036,1039)]}, me:[BIRI,1040,1063,FALC,SNOP], own:[1024,1041], fuse:[], board:'cnPort', look:'aegean', ai:{hpX:2.2,atkX:0.87}},   // ギラクワ→ギラファノ、ビリトラ→ボルケン。12/28 オーナー「ピリポンはエリーと一緒」で ボルトディアをやめた
  c40_25_2:{ep:25, foe:{n:'セラホエル', party:[cnHd1(2031),...cnSub(1,1014,26,1033,166)]}, me:[BIRI,1040,1074,FALC,1063], own:[1024], fuse:[], board:'cnSea', look:'aegean', tod:'evening', ai:{hpX:2.1,atkX:0.85}},   // ビリトラ→ボルケンが 水の柱に雷(12/28 ピリポンはエリーと北へ)
  c40_26_2:{ep:26, foe:{n:'クラーク', party:[cnHd1(2035),...cnSub(1,111,1014,1065,1048)]}, me:[BIRI,SNOP,FALC,1074,1063], fuse:[BYAK], big:CN_BIG_BYAK, board:'cnDeck', look:'aegean', tod:'night', ai:{hpX:3.6,atkX:1.22}},   // ビリトラ＋スノピ=ビャクガ
  c40_27_2:{ep:27, foe:{n:'レオン', party:[cnHd1(2077),cnFx(2085,{hpX:0.5,atkX:0.7}),...cnSub(1,1026,1005,1037)]}, me:[1074,FALC,1040,1063,SNOP], own:[1075], ban:[2085], board:'cnVal', look:'desert', tod:'morning', ai:{hpX:2.5,atkX:0.98}},   // ロアノ→ハクバオー。リュウは手を出さない=ヤマトの子だけ
  c40_28_2:{ep:28, anc:{mid:2004, tier:4, tune:{hp:3,atk:2.4}, minions:[1007,1008,1033,1034]}, me:[BIRI,SNOP], fuse:[BYAK], big:CN_BIG_BYAK, must:0, maxTurn:5, gim:{crush:{turn:4,msg:'炎の羽ばたきに 飛ばされた…'}}, noPick:1, board:'cnSeal', look:'agora', tod:'night'},   // 負けて進む。部屋にはリュウだけ=2体
  c40_29_2:{ep:29, anc:{mid:2004, tier:4, tune:{hp:8.5,atk:4.2}, minions:[1007,1008,1033,1034], escX:0.8}, me:[BIRI,SNOP,1074,FALC,1063], fuse:[BYAK,2087], big:CN_BIG_BYAK, board:'cnSeal', look:'agora', tod:'night'},   // ビャクガとボルティン(どちらもビリトラを使うので順番に)。勝つとフェニク2004が仲間になる
  c40_30_2:{ep:30, foe:{n:'デスカマキリ', party:[cnHd1(2063),...cnSub(1,1020,1065,1059,1036)]}, me:[FALC,1074,BIRI,SNOP,1040], own:[1003], board:'cnMine', look:'desert', tod:'night', gim:{low:{mid:2063, r0:9, turn:3, atkX:0.6, hint:'広い所では かまが とどく。低い道(青い印の4行)へ さがって さそいこもう！', msg:'かまが 天井に ささった！ 今だ！'}}, ai:{hpX:3.8,atkX:1.3}},   // フォルレオンだけで勝つ=融合なし。gim.low は前の33話のしかけ(天井の低い道へさがる)
  c40_31_2:{ep:31, foe:{n:'ヤタクロウ', party:[cnHd1(2051),...cnSub(1,1031,1062,1065,1034)]}, me:[BIRI,SNOP,FALC,1074,1063], own:[1024], board:'cnBrdg', look:'desert', tod:'night', ai:{hpX:2.8,atkX:1.07}},   // 明かりを消した夜。ビリトラ→ボルケン
  c40_32_2:{ep:32, foe:{n:'ディアボーグ', party:[cnHd1(1061),...cnSub(1,1060,1059,1066,1065)]}, me:[FALC,BIRI,SNOP,1063,1074], own:[1003,1024], fuse:[2083], big:CN_BIG_BYAK, board:'cnRuin', look:'agora', tod:'night', ai:{hpX:4.4,atkX:2.2}},   // ろう屋の門。ヤマト(フォルン・ヨルフク・ロアノ)とリュウだけ=エリーのティラチ・アレクのクロッコはろう屋の中
  c40_33_2:{ep:33, foe:{n:'レオン', party:[cnHd1(2046),...cnSub(1,1061,1066,1063,1027)]}, me:[FALC,1074,1063,PIRI,KROK], own:[1003], fuse:[2086], board:'cnSnow', look:'snow', tod:'night', ai:{hpX:1.3,atkX:1.05}},   // 屋上のノクトライガ。ヨルフク1063＋ロアノでクロシェイド
  c40_33_6:{ep:33, anc:{mid:GENBU, tier:4, tune:{hp:8,atk:3.4}, minions:[1048,1051,1037,1034], escX:1.1}, me:[BIRI,SNOP,KROK,FALC,PIRI], own:[1013,1003], fuse:[2083], big:CN_BIG_BYAK, board:'cnDam', look:'snow', tod:'dawn'},   // 2027-01-02 ゲンブ。四人がそろった勝負。ビャクガの氷で足を止め、クロコディアの水
  c40_34_2:{ep:34, anc:{mid:2048, tier:3, tune:{hp:11,atk:3.4}, minions:[1005,1008,1037,1034], escX:1.35}, me:[FALC,KROK,1063,PIRI,BIRI], own:[1013], fuse:[2082], board:'cnDune', look:'desert', wind:{dir:1}},   // サジンノオロチ(前の28話の表と同じ強さ・砂あらし=横風)。クロコアウル=クロッコ＋ヨルフク
  c40_35_2:{ep:35, tod:'evening', anc:{mid:3291, tier:4, tune:{hp:16,atk:6.2}, minions:[26,111,1051,1049], escX:1.6}, me:[BIRI,SNOP,FALC,PIRI,KROK], own:[1024,1047], fuse:[2083], big:CN_BIG_BYAK, board:'cnPort', look:'aegean', gim:{float:[3291]}},   // セイリュウ。頭はリュウの二体=ビャクガの最後の勝負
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
// ============================================================================
// 暗号を自分の手で解く(2026-12-28 オーナー「全部暗号も会話にするんじゃなくて、自分で解くようにして」)
//  pz(話,段,地図) の段で cnPz が窓を出す。中身は CN_PZ[段の id]。手で動かして解く。まちがい=赤く光ってゆれる＋罰(最初から・入口へ戻る など)。
//  右上: 「絵」(前の場面の絵を見直す)・「読む」(詩や碑文)・「ヒント」(1回目=弱い／3回まちがえた後=強い。答えそのものは出さない)。音が無くても解ける。
// ============================================================================
const kk=(ep,id,map,who,need,o)=>S(Object.assign({id:cnKey(ep,id),ep,kind:'kiki',map,at:'*',who,need},o||{}));   // 聞きこみ: who の手がかりを need こ聞くまで
const cnKkNum=s=>s.who.filter(c=>GF()['ck_'+c]).length;
const pz=(ep,id,map,o)=>fn(ep,id,map,()=>cnPz(cnKey(ep,id)),o);
const CN_PZ_CSS='.cnPz{position:fixed;inset:0;z-index:29;background:#0d1424;color:#fff;display:flex;flex-direction:column;box-sizing:border-box;padding:calc(6px + env(safe-area-inset-top)) calc(8px + env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) calc(8px + env(safe-area-inset-left));user-select:none;-webkit-user-select:none;touch-action:manipulation;font-weight:800}'
+'.cnPz .pzBg{position:absolute;inset:0;background-size:cover;background-position:center;opacity:.16;filter:blur(3px);pointer-events:none}'
+'.cnPz .pzTop{position:relative;display:flex;align-items:center;gap:8px;min-height:40px;flex:0 0 auto}.cnPz .pzTop h4{margin:0;flex:1 1 auto;font-size:17px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
+'.cnPz .pzB{border:0;border-radius:999px;background:#fffaf0;color:#2c3e66;font:inherit;font-size:14px;font-weight:800;padding:8px 14px;cursor:pointer;flex:0 0 auto}.cnPz .pzB.hot{box-shadow:0 0 0 3px #e0b040}.cnPz .pzB.go{background:#2c3e66;color:#fff;border:2px solid #fffaf0;font-size:16px;padding:11px 20px}.cnPz .pzB:disabled{opacity:.45}'
+'.cnPz .pzMain{position:relative;flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:8px;align-items:center;justify-content:center}'
+'.cnPz .pzBoard{position:relative;flex:1 1 auto;min-height:0;min-width:0;align-self:stretch;display:flex;align-items:center;justify-content:center;border-radius:12px;transition:box-shadow .15s}'
+'.cnPz .pzSide:empty{display:none}.cnPz .pzSide{position:relative;flex:0 0 auto;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;max-width:100%}'
+'@media(orientation:landscape){.cnPz .pzMain{flex-direction:row;gap:12px}.cnPz .pzSide{flex-direction:column;flex-wrap:nowrap;width:min(30vw,250px);max-height:100%}.cnPz .pzSide.wrapL{flex-direction:row;flex-wrap:wrap}}'
+'.cnPz .ng{animation:pzNg .45s}.cnPz .pzBoard.ng{box-shadow:0 0 0 4px #c8423a inset,0 0 26px #c8423a}@keyframes pzNg{0%,100%{transform:translateX(0)}20%{transform:translateX(-9px)}40%{transform:translateX(8px)}60%{transform:translateX(-6px)}80%{transform:translateX(4px)}}'
+'.cnPz .pzTip{position:absolute;right:0;top:44px;z-index:5;max-width:min(86vw,360px);background:#fffaf0;color:#2c3e66;border-radius:12px;padding:10px 14px;font-size:15px;line-height:1.5;box-shadow:0 4px 18px rgba(0,0,0,.5)}'
+'.cnPz .pzOv{position:absolute;inset:0;z-index:6;background:rgba(8,12,22,.94);display:flex;align-items:center;justify-content:center;padding:8px}.cnPz .pzOv img{max-width:100%;max-height:100%;border-radius:10px}.cnPz .pzOv .txt{background:#f5efdc;color:#2a2622;border-radius:10px;padding:16px 20px;font-size:19px;line-height:1.9;font-family:"Yu Mincho","Hiragino Mincho ProN",serif;max-height:100%;overflow:auto}.cnPz ruby rt{font-size:.5em}'
+'.cnPz .pzKiki{font-family:inherit;font-size:16px;line-height:1.6;max-width:520px}.cnPz .pzKiki b{display:block;color:#8a5a3a;font-size:13px}.cnPz .pzKiki p{margin:0 0 12px}.cnPz .pzKiki p:last-child{margin:0}'
+'.cnPz .pzSlots{display:flex;gap:5px;flex-wrap:wrap;justify-content:center}.cnPz .pzSlot{min-width:34px;height:40px;padding:0 6px;border-radius:9px;border:2px dashed #8fa0c8;display:flex;align-items:center;justify-content:center;font-size:19px;box-sizing:border-box;background:rgba(255,255,255,.05)}.cnPz .pzSlot.on{border:2px solid #fffaf0;background:#2c3e66}.cnPz .pzSlot.ok{background:#2e8b57;border-color:#bfe8cf}.cnPz .pzSlot.bad{background:#c8423a}'
+'.cnPz .pzChip{border:2px solid transparent;border-radius:12px;background:#fffaf0;color:#2c3e66;font:inherit;font-size:16px;font-weight:800;padding:9px 13px;cursor:pointer;min-width:44px;min-height:44px;box-sizing:border-box}.cnPz .pzChip.sel{border-color:#e0b040;box-shadow:0 0 0 3px #2c3e66,0 0 0 5px #e0b040}.cnPz .pzChip.used{opacity:.25;pointer-events:none}.cnPz .pzChip img{display:block;width:46px;height:46px;object-fit:contain;margin:0 auto}.cnPz .pzChip.mon{padding:4px 6px;font-size:11px;text-align:center}'
// 詩(たて書き・右から左)
+'.cnPz .pzPoem{display:flex;flex-direction:row-reverse;justify-content:center;background:#f5efdc;color:#2a2622;border-radius:8px;padding:.45em .7em;font-family:"Yu Mincho","Hiragino Mincho ProN","Noto Serif JP",serif;box-shadow:0 6px 22px rgba(0,0,0,.5)}.cnPz .pzPoem .ln{display:flex;flex-direction:column;align-items:center;width:1.86em}.cnPz .pzPoem .tk{position:relative;width:1.5em;height:1.14em;line-height:1.14em;text-align:center;border:0;background:none;color:inherit;font:inherit;padding:0;cursor:pointer;border-radius:.2em}.cnPz .pzPoem .tk.sel{background:#2c3e66;color:#fff}.cnPz .pzPoem .tk.ok{background:#2e8b57;color:#fff}.cnPz .pzPoem .tk.bad{background:#c8423a;color:#fff}.cnPz .pzPoem .rb{position:absolute;left:92%;top:0;font-size:.4em;line-height:1.05;writing-mode:vertical-rl;color:#8a5a3a;pointer-events:none;white-space:nowrap}.cnPz .pzPoem .sp{height:.62em}'
// 盤(正方形)
+'.cnPz .pzSq{position:relative;width:min(100%,var(--s,60vh));aspect-ratio:1/1;max-height:100%;flex:0 0 auto}@media(orientation:landscape){.cnPz .pzSq{width:min(100%,calc(100vh - 66px),62vw)}}.cnPz svg{display:block;width:100%;height:100%;overflow:visible}.cnPz .hz{cursor:pointer}'
+'@keyframes pzGlow{0%{opacity:0}30%{opacity:1}100%{opacity:1}}@keyframes pzDrop{to{transform:translateY(120%) rotate(8deg);opacity:0}}@keyframes pzRing{0%{r:6;opacity:.9}100%{r:120;opacity:0}}@keyframes pzFire{0%{opacity:0;transform:translateY(30%)}30%{opacity:.95}100%{opacity:0;transform:translateY(-10%)}}@keyframes pzFlood{0%{height:0}100%{height:100%}}@keyframes pzPulse{0%,100%{opacity:.35}50%{opacity:1}}';
const cnEl=(tag,cls,txt,par)=>{ const e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; if(par) par.appendChild(e); return e; };
const cnSvg=(tag,at,par)=>{ const e=document.createElementNS('http://www.w3.org/2000/svg',tag); for(const k in at) e.setAttribute(k,at[k]); if(par) par.appendChild(e); return e; };
function cnPzArt(sid){ const i0=CN_STEPS.findIndex(s=>s.id===sid); for(let j=i0-1;j>=0&&j>i0-6;j--){ const t=CN_STEPS[j]; if(t.kind!=='scene') continue; const A=cnArt(t.key); if(A.length){ const a=A[A.length-1]; return a.use||a.k; } } return null; }
const cnRuby=s=>s.replace(/\{([^|}]+)\|([^}]+)\}/g,'<ruby>$1<rt>$2</rt></ruby>');
// 窓の わく。o={label,hint:[弱い,強い],read:html,art:絵の名前|false}
function cnPzOpen(sid,o){ const w=cnEl('div','cnPz'); w.id='cnPz'; w.dataset.sid=sid; cnEl('style',null,CN_PZ_CSS,w); const art=o.art===false?null:(o.art||cnPzArt(sid));
  if(art){ const b=cnEl('div','pzBg',null,w); b.style.backgroundImage='url('+bgUrl(art)+')'; }
  const top=cnEl('div','pzTop',null,w); cnEl('h4',null,o.label||'',top); const P={w,sid,n:o._n||0,o,off:[]};   /* まちがいの数は、窓を出し直しても その場で遊んでいる間は覚えておく(虎の顔=まちがうと窓がとじる) */
  const ov=(build)=>{ const v=cnEl('div','pzOv',null,w); build(v); v.onclick=()=>v.remove(); };
  if(art&&!o.noArtBtn){ const b=cnEl('button','pzB','絵',top); b.dataset.k='art'; b.onclick=()=>ov(v=>{ const im=new Image(); im.src=bgUrl(art); im.alt=''; v.appendChild(im); }); }
  if(o.read){ const b=cnEl('button','pzB','読む',top); b.dataset.k='read'; b.onclick=()=>ov(v=>{ const t=cnEl('div','txt',null,v); t.innerHTML=cnRuby(o.read); }); }
  { const KL=o.kiki?cnKikiL(o.kiki):[]; if(KL.length){ const b=cnEl('button','pzB','聞いた話',top); b.dataset.k='kiki'; b.onclick=()=>ov(v=>{ const t=cnEl('div','txt pzKiki',null,v); for(const [n,x] of KL){ cnEl('b',null,n,t); cnEl('p',null,x,t); } }); } }
  if(o.hint){ const b=cnEl('button','pzB','ヒント',top); b.dataset.k='hint'; P.hintB=b; b.onclick=()=>{ const old=w.querySelector('.pzTip'); if(old){ old.remove(); return; } const t=cnEl('div','pzTip',(P.n>=3&&o.hint[1])?o.hint[1]:o.hint[0],top); t.dataset.lv=(P.n>=3&&o.hint[1])?2:1; t.onclick=()=>t.remove(); P.hinted=(P.hinted||0)+1; }; }
  const main=cnEl('div','pzMain',null,w); P.board=cnEl('div','pzBoard',null,main); P.side=cnEl('div','pzSide',null,main);
  P.miss=()=>{ P.n++; o._n=P.n; w.dataset.miss=P.n; for(const e of [P.board]){ e.classList.remove('ng'); void e.offsetWidth; e.classList.add('ng'); setTimeout(()=>e.classList.remove('ng'),700); } if(P.n>=3&&P.hintB) P.hintB.classList.add('hot'); const t=w.querySelector('.pzTip'); if(t) t.remove(); return P.n; };
  if(P.n>=3&&P.hintB) P.hintB.classList.add('hot'); w.dataset.miss=P.n;
  P.close=()=>{ for(const f of P.off) try{ f(); }catch(e){} w.remove(); };
  document.body.appendChild(w); return P; }
async function cnPz(sid){ const c=CN_PZ[sid]; if(!c) return; STORY=true; let P=null, r;
  try{ P=cnPzOpen(sid,c); window.CN_PZNOW=P; r=await CN_PZ_KIND[c.kind](P,c); if(r!==false){ P.w.dataset.done=1; await sleep(c.outMs||500); } }
  catch(e){ console.error('cnPz',sid,e); r=true; }
  finally{ if(P) P.close(); window.CN_PZNOW=null; STORY=false; }
  if(r===false&&c.fail) await c.fail(); return r; }
const CN_PZ_KIND={};
// ---- 虎の顔(16話): 石の顔のどこかを押す ----
CN_PZ_KIND.tiger=(P,c)=>new Promise(res=>{ const q=cnEl('div','pzSq',null,P.board); q.style.setProperty('--s','min(78vh,92vw)'); const s=cnSvg('svg',{viewBox:'0 0 400 400'},q); s.style.overflow='hidden'; s.style.borderRadius='14px'; let busy=false;   /* 2026-12-28 絵は 16話の石の虎(16_2)の顔の所。押せる所は見えない形で重ねる */
  cnSvg('image',{href:'intro/pz_tiger.webp?v=20261228c',x:0,y:0,width:400,height:400},s);
  const Z=(k,at,tag)=>{ const el=cnSvg(tag||'ellipse',Object.assign({fill:'#fff','fill-opacity':0},at),s); el.classList.add('hz'); el.dataset.k=k; el.style.transition='fill-opacity .15s'; el.addEventListener('click',()=>hit(k,el)); return el; };
  Z('brow',{points:'120,6 210,2 268,60 262,100 225,78 180,40 120,40'},'polygon'); Z('eye',{cx:227,cy:89,rx:32,ry:28}); Z('whisker',{points:'150,120 205,112 268,140 262,190 235,186 160,158'},'polygon');
  Z('fang',{points:'206,192 246,196 240,250 212,262 200,222'},'polygon'); Z('fang',{points:'262,206 300,218 280,272 256,300 246,250'},'polygon'); Z('chin',{points:'150,276 262,268 262,330 200,332 146,310'},'polygon'); Z('mane',{cx:62,cy:215,rx:58,ry:74});
  const nose=Z('nose',{points:'262,146 300,150 328,186 322,214 290,212 262,190'},'polygon');
  for(const [d,w] of [['M120 60 C150 110 90 150 104 210 S86 300 112 398',7],['M196 40 C214 80 196 104 176 132 S150 190 170 262 S214 340 236 398',6],['M262 70 C276 104 262 120 274 140 S290 160 293 172',7],['M236 128 C258 138 276 150 291 172',5]]){ const e=cnSvg('path',{d,fill:'none',stroke:'#c4283c','stroke-width':w,'stroke-linecap':'round','stroke-opacity':.62},s); e.style.pointerEvents='none'; e.setAttribute('stroke-dasharray','26 12'); e.animate&&e.animate([{strokeDashoffset:38},{strokeDashoffset:0}],{duration:1500,iterations:Infinity}); }   /* いちごのシロップの赤い水。下へ流れるすじの中で、鼻の所だけ 中へ吸いこまれる */
  const seam=cnSvg('rect',{x:197,y:0,width:6,height:0,fill:'#ffe9a8'},s), L=cnSvg('rect',{x:-200,y:0,width:200,height:400,fill:'#12101a'},s), R=cnSvg('rect',{x:400,y:0,width:200,height:400,fill:'#12101a'},s);
  for(const e of [L,R,seam]) e.style.transition='all .5s ease-in';
  function hit(k,el){ if(busy) return; busy=true; const ok=k===c.ok; el.setAttribute('fill',ok?'#ffe9a8':'#e0382e'); el.setAttribute('fill-opacity',ok?.55:.6); el.style.filter='blur(3px)';
    if(ok){ setTimeout(()=>{ seam.setAttribute('height',400); seam.style.filter='drop-shadow(0 0 14px #ffe9a8)'; },350); setTimeout(()=>{ q.style.transition='opacity .6s'; q.style.opacity=0; },950); setTimeout(()=>res(true),1550); }
    else { P.miss(); setTimeout(()=>{ L.setAttribute('x',0); R.setAttribute('x',200); },450); setTimeout(()=>res(false),1300); } } });
// ---- 詩の頭の字(18・36・40話): 字を順に押して言葉を作る ----
CN_PZ_KIND.acro=(P,c)=>new Promise(res=>{ const poem=cnEl('div','pzPoem',null,P.board), slots=cnEl('div','pzSlots',null,P.side), S=[], got=[]; let busy=false, maxLen=0;
  for(let i=0;i<c.ans.length;i++) S.push(cnEl('div','pzSlot','',slots));
  const del=cnEl('button','pzB','けす',P.side); del.dataset.k='del'; del.onclick=()=>{ if(busy) return; clear(); };
  c.lines.forEach((ln,li)=>{ const col=cnEl('div','ln',null,poem); let n=0; const re=/\{([^|}]+)\|([^}]+)\}|(\s)|(.)/g; let m; while((m=re.exec(ln))){ if(m[3]){ cnEl('div','sp',null,col); n+=0.6; continue; } const ch=m[1]||m[4], yomi=m[2]||m[4]; const b=cnEl('button','tk',ch,col); b.dataset.y=yomi[0]; b.dataset.li=li; b.dataset.i=col.querySelectorAll('.tk').length-1; if(m[2]) cnEl('span','rb',m[2],b); b.onclick=()=>tap(b); n++; } maxLen=Math.max(maxLen,n); });
  const fit=()=>{ const bw=P.board.clientWidth-10, bh=P.board.clientHeight-10; const fs=Math.max(12,Math.min(46,bw/(c.lines.length*1.86+1.5),bh/(maxLen*1.14+1.0))); poem.style.fontSize=fs.toFixed(1)+'px'; }; fit(); requestAnimationFrame(fit); addEventListener('resize',fit); P.off.push(()=>removeEventListener('resize',fit));
  const clear=()=>{ got.length=0; S.forEach(s=>{ s.textContent=''; s.className='pzSlot'; }); poem.querySelectorAll('.tk').forEach(b=>b.classList.remove('sel','bad')); };
  function tap(b){ if(busy) return; const k=got.length; if(b.classList.contains('sel')) return; b.classList.add('sel'); got.push(b); S[k].textContent=b.dataset.y; S[k].classList.add('on');
    if(b.dataset.y!==c.ans[k]){ busy=true; b.classList.add('bad'); S[k].classList.add('bad'); P.miss(); setTimeout(()=>{ clear(); busy=false; },750); return; }
    if(got.length===c.ans.length){ busy=true; S.forEach(s=>s.classList.add('ok')); poem.querySelectorAll('.tk').forEach(x=>{ if(+x.dataset.i===0){ x.classList.remove('sel'); x.classList.add('ok'); } else x.style.opacity=.28; }); setTimeout(()=>res(true),1500); } } });
// ---- 足あとに二体を置く(18話) ----
CN_PZ_KIND.place=(P,c)=>new Promise(res=>{ const q=cnEl('div',null,null,P.board); q.style.cssText='width:min(94%,118vh);aspect-ratio:1000/396;margin:auto;position:relative'; const s=cnSvg('svg',{viewBox:'0 0 1000 396'},q); s.style.cssText='width:100%;height:100%;display:block;border-radius:14px'; let sel=null, busy=false; const at=[null,null];   /* 2026-12-28 絵は 18話の広間の床(b17_3)の足あと */
  cnSvg('rect',{x:0,y:0,width:1000,height:396,fill:'#0b2030'},s); cnSvg('image',{href:'intro/pz_paws.webp?v=20261228c',x:0,y:180,width:1000,height:216},s); const g0=cnSvg('linearGradient',{id:'pzPg',x1:0,y1:0,x2:0,y2:1},s); cnSvg('stop',{offset:0,'stop-color':'#0b2030'},g0); cnSvg('stop',{offset:1,'stop-color':'#0b2030','stop-opacity':0},g0); cnSvg('rect',{x:0,y:178,width:1000,height:60,fill:'url(#pzPg)'},s);
  const cp=cnSvg('clipPath',{id:'pzPc'},s); cnSvg('ellipse',{cx:500,cy:84,rx:150,ry:78},cp); cnSvg('image',{href:'intro/pz_stone.webp?v=20261228c',x:350,y:-6,width:300,height:300,'clip-path':'url(#pzPc)'},s); cnSvg('ellipse',{cx:500,cy:84,rx:150,ry:78,fill:'none',stroke:'#1d4a5e','stroke-width':6},s);
  const gv=[cnSvg('path',{d:'M165 300 C190 200 300 210 400 140',fill:'none',stroke:'#a8683a','stroke-width':12,'stroke-linecap':'round'},s), cnSvg('path',{d:'M780 290 C750 200 690 200 600 140',fill:'none',stroke:'#3f9fc4','stroke-width':12,'stroke-linecap':'round'},s)]; gv.forEach(g=>g.style.transition='stroke .2s');
  const paw=(cx,cy,rx,i)=>{ const g=cnSvg('g',{class:'hz'},s); g.dataset.k='paw'+i; cnSvg('ellipse',{cx,cy,rx,ry:78,fill:'#fff','fill-opacity':0},g); const im=cnSvg('image',{x:cx-75,y:cy-86,width:150,height:150},g); im.style.pointerEvents='none'; g.addEventListener('click',()=>put(i)); return im; };
  const IM=[paw(165,318,170,0),paw(780,312,185,1)]; const chips={};
  for(const [id,n] of c.mons){ const b=cnEl('button','pzChip mon',null,P.side); const im=new Image(); im.src=monImg(id); im.alt=''; b.appendChild(im); cnEl('div',null,n,b); b.dataset.k='m'+id; chips[id]=b; b.onclick=()=>{ if(busy) return; if(sel) chips[sel].classList.remove('sel'); sel=(sel===id)?null:id; if(sel) b.classList.add('sel'); }; }
  P.side.classList.add('wrapL');
  const draw=()=>{ for(let i=0;i<2;i++){ if(at[i]) IM[i].setAttribute('href',monImg(at[i])); else IM[i].removeAttribute('href'); } for(const id in chips) chips[id].classList.toggle('used',at.includes(+id)); };
  function put(i){ if(busy) return; if(!sel){ if(at[i]){ at[i]=null; draw(); } return; } const j=at.indexOf(sel); if(j>=0) at[j]=null; at[i]=sel; chips[sel].classList.remove('sel'); sel=null; draw();
    if(at[0]&&at[1]){ busy=true; const ok=at[0]===c.ok[0]&&at[1]===c.ok[1]; setTimeout(()=>{ gv[0].setAttribute('stroke',ok?'#ffc45e':'#e0382e'); gv[1].setAttribute('stroke',ok?'#a6ecff':'#e0382e'); gv.forEach(g=>g.style.filter='drop-shadow(0 0 10px '+(ok?'#fff':'#e0382e')+')');
        if(ok) setTimeout(()=>res(true),1300); else { P.miss(); setTimeout(()=>{ gv[0].setAttribute('stroke','#a8683a'); gv[1].setAttribute('stroke','#3f9fc4'); gv.forEach(g=>g.style.filter=''); at[0]=at[1]=null; draw(); busy=false; },900); } },450); } } });
// ---- 二体が同時にほえる(18話): 二つのボタンを1秒のうちに ----
CN_PZ_KIND.roar=(P,c)=>new Promise(res=>{ const q=cnEl('div','pzSq',null,P.board); q.style.setProperty('--s','min(62vh,92vw)'); const s=cnSvg('svg',{viewBox:'0 0 400 400'},q); s.style.overflow='hidden'; s.style.borderRadius='14px'; let done=false; const t=[0,0], tm=[0,0];   /* 2026-12-28 絵は 18話の石の虎(b17_3)の顔 */
  cnSvg('image',{href:'intro/pz_stone.webp?v=20261228c',x:0,y:0,width:400,height:400},s);
  const eye=[cnSvg('ellipse',{cx:246,cy:69,rx:25,ry:11,fill:'#06222e',transform:'rotate(-8 246 69)'},s), cnSvg('ellipse',{cx:106,cy:97,rx:17,ry:10,fill:'#06222e',transform:'rotate(-14 106 97)'},s)]; eye.forEach(e=>{ e.style.transition='all .2s'; e.style.opacity=.0; e.style.filter='blur(2px) drop-shadow(0 0 10px #fff)'; });
  const flash=cnSvg('rect',{x:6,y:6,width:388,height:388,rx:16,fill:'#fff',opacity:0},s); flash.style.transition='opacity .25s'; flash.style.pointerEvents='none';
  P.side.classList.add('wrapL'); c.mons.forEach(([id,n],i)=>{ const b=cnEl('button','pzChip mon',null,P.side); b.dataset.k='roar'+i; const im=new Image(); im.src=monImg(id); im.alt=''; b.appendChild(im); cnEl('div',null,'ほえる',b); b.style.minWidth='96px'; im.style.width=im.style.height='64px';
    b.addEventListener('pointerdown',ev=>{ ev.preventDefault(); if(done) return; const now=performance.now(); t[i]=now; eye[i].setAttribute('fill',i?'#8fe4ff':'#ffb347'); eye[i].style.opacity=.95; b.classList.add('sel'); clearTimeout(tm[i]);
      if(t[1-i]&&now-t[1-i]<1000){ done=true; clearTimeout(tm[1-i]); eye.forEach(e=>{ e.setAttribute('fill','#fff'); e.style.opacity=1; e.style.filter='drop-shadow(0 0 16px #fff)'; }); setTimeout(()=>flash.setAttribute('opacity',.9),350); setTimeout(()=>res(true),1300); return; }
      tm[i]=setTimeout(()=>{ if(done) return; eye[i].style.opacity=0; b.classList.remove('sel'); t[i]=0; P.miss(); },1000); }); }); });
// ---- 三×三の石(20話): たて・よこ・ななめが同じ重さ ----
CN_PZ_KIND.msq=(P,c)=>new Promise(res=>{ const q=cnEl('div','pzSq',null,P.board); q.style.width='min(100%,80vw,calc(85vh - 60px),calc(100vh - 300px + 40vw))'; q.style.transition='transform .5s'   /* かたむく分のよゆうを取る */; q.style.background='#3d4a44'; q.style.borderRadius='26% / 22%'; q.style.boxShadow='inset 0 0 0 6px #26302c,0 8px 26px rgba(0,0,0,.5)';
  const KJ='一二三四五六七八九', g=cnEl('div',null,null,q); g.style.cssText='position:absolute;inset:11%;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:5%'; const cell=[], val=c.fix.slice(); let sel=0, busy=false; const chips={};
  const stone=(n,el)=>{ el.textContent=''; if(!n) return; const d=cnEl('div',null,KJ[n-1],el); d.style.cssText='width:82%;height:82%;border-radius:50%;background:radial-gradient(circle at 35% 30%,#d9d5cc,#8e8a84);color:#26221e;display:flex;align-items:center;justify-content:center;font-size:clamp(20px,6vmin,40px);box-shadow:0 3px 6px rgba(0,0,0,.5)'; };
  for(let i=0;i<9;i++){ const b=cnEl('button',null,null,g); b.dataset.k='c'+i; b.style.cssText='border:0;border-radius:18%;background:#1d2623;display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer;font:inherit;transition:box-shadow .2s'; cell.push(b); b.onclick=()=>tapCell(i); }
  P.side.classList.add('wrapL'); for(let n=1;n<=9;n++){ if(c.fix.includes(n)) continue; const b=cnEl('button','pzChip',KJ[n-1],P.side); b.dataset.k='n'+n; b.style.fontSize='20px'; chips[n]=b; b.onclick=()=>{ if(busy) return; if(sel) chips[sel].classList.remove('sel'); sel=(sel===n)?0:n; if(sel) b.classList.add('sel'); }; }
  const LN=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const draw=()=>{ let good=0; const lit=new Set(); for(const L of LN){ if(L.every(i=>val[i])&&L.reduce((a,i)=>a+val[i],0)===15){ good++; L.forEach(i=>lit.add(i)); } } for(let i=0;i<9;i++){ stone(val[i],cell[i]); cell[i].style.boxShadow=lit.has(i)?'0 0 0 3px #2e8b57,0 0 12px #2e8b57':(c.fix[i]?'0 0 0 2px #59605c':''); } for(const n in chips) chips[n].classList.toggle('used',val.includes(+n)); q.style.transform='rotate('+((8-good)*1.4).toFixed(1)+'deg)'; q.dataset.good=good; return good; };
  function tapCell(i){ if(busy||c.fix[i]) return; if(val[i]&&!sel){ val[i]=0; draw(); return; } if(!sel) return; const j=val.indexOf(sel); if(j>=0) val[j]=0; val[i]=sel; chips[sel].classList.remove('sel'); sel=0; const good=draw();
    if(val.every(v=>v)){ busy=true; if(good===8) setTimeout(()=>res(true),1400); else { P.miss(); setTimeout(()=>{ for(let k=0;k<9;k++) if(!c.fix[k]&&val[k]){ const d=cell[k].firstChild; if(d) d.style.animation='pzDrop .6s forwards'; } },300); setTimeout(()=>{ for(let k=0;k<9;k++) if(!c.fix[k]) val[k]=0; draw(); busy=false; },950); } } }
  draw(); });
// ---- 星をつなぐ(21話) ----
const CN_STARS={ dip:[[70,150],[110,170],[150,195],[160,240],[215,245],[225,200]], dec:[[40,232],[96,258],[128,128],[192,150],[262,162],[292,218],[332,182],[346,252],[266,274],[58,196],[302,124],[366,142]] };
CN_PZ_KIND.stars=(P,c)=>new Promise(res=>{ const q=cnEl('div','pzSq',null,P.board); q.style.setProperty('--s','min(62vh,92vw)'); const s=cnSvg('svg',{viewBox:'0 0 400 400'},q); let busy=false; const got=[];
  cnSvg('rect',{x:4,y:4,width:392,height:392,rx:16,fill:'#0b1230'},s); cnSvg('path',{d:'M4 330 Q110 300 200 322 T396 310 V380 Q396 396 380 396 H20 Q4 396 4 380 Z',fill:'#dfe7f2'},s);
  const N=[[36,84],[66,70],[94,80],[122,94],[128,122],[166,128],[170,98]]; cnSvg('rect',{x:16,y:44,width:176,height:104,rx:10,fill:'#111a40',stroke:'#3d4a86','stroke-width':2},s); cnSvg('polyline',{points:N.concat([N[3]]).map(p=>p.join(',')).join(' '),fill:'none',stroke:'#ffe9a8','stroke-width':2.5},s); for(const p of N) cnSvg('circle',{cx:p[0],cy:p[1],r:4.5,fill:'#fff6cf'},s);
  const lab=(t,x,y)=>{ const e=cnSvg('text',{x,y,fill:'#8fa0c8','font-size':17,'font-weight':800},s); e.textContent=t; }; lab('北',26,36); lab('南',356,378);
  const line=cnSvg('polyline',{points:'',fill:'none',stroke:'#8fe4ff','stroke-width':3.5,'stroke-linejoin':'round'},s); const all=CN_STARS.dip.map((p,i)=>[p,'d'+i]).concat(CN_STARS.dec.map((p,i)=>[p,'x'+i])), dot={};
  for(const [p,k] of all){ const g=cnSvg('g',{class:'hz'},s); g.dataset.k=k; const y=p[1]+60; cnSvg('circle',{cx:p[0],cy:y,r:19,fill:'transparent'},g); dot[k]=cnSvg('circle',{cx:p[0],cy:y,r:k[0]==='d'?4.2:(3.2+(+k.slice(1)%3)*0.7),fill:'#fff6cf'},g); g.addEventListener('click',()=>{ if(busy) return; const i=got.indexOf(k); if(i>=0) got.splice(i); else got.push(k); draw(); }); }
  const pos=k=>{ const p=(k[0]==='d'?CN_STARS.dip:CN_STARS.dec)[+k.slice(1)]; return p[0]+','+(p[1]+60); };
  const draw=(col)=>{ line.setAttribute('points',got.map(pos).join(' ')); line.setAttribute('stroke',col||'#8fe4ff'); for(const k in dot){ dot[k].setAttribute('fill',got.includes(k)?(col||'#8fe4ff'):'#fff6cf'); dot[k].setAttribute('r',got.includes(k)?6.5:(k[0]==='d'?4.2:(3.2+(+k.slice(1)%3)*0.7))); } go.disabled=got.length<2; };
  const del=cnEl('button','pzB','けす',P.side); del.dataset.k='del'; del.onclick=()=>{ if(busy) return; got.length=0; draw(); }; const go=cnEl('button','pzB go','むすぶ',P.side); go.dataset.k='go';
  go.onclick=()=>{ if(busy||got.length<2) return; busy=true; const a=got.join(','), f='d0,d1,d2,d3,d4,d5'; if(a===f||a===f.split(',').reverse().join(',')){ draw('#ffe9a8'); line.style.filter='drop-shadow(0 0 8px #ffe9a8)'; setTimeout(()=>res(true),1400); } else { draw('#c8423a'); P.miss(); setTimeout(()=>{ got.length=0; draw(); busy=false; },850); } };
  draw(); });
// ---- 星の石をふむ(21話): 空と同じ ならびを順に。六つ目は二つの石を1秒のうちに ----
CN_PZ_KIND.stones=(P,c)=>new Promise(res=>{ const q=cnEl('div','pzSq',null,P.board); q.style.setProperty('--s','min(66vh,92vw)'); const s=cnSvg('svg',{viewBox:'0 0 400 400'},q); let k=0, busy=false, t6=0, tm=0, first=null; const el={};
  cnSvg('rect',{x:4,y:4,width:392,height:392,rx:16,fill:'#2b3140'},s); const G0=cnSvg('g',{transform:'translate(200,200) scale(1.0) translate(-201,-256)'},s), G=cnSvg('g',{},G0);
  const star=(cx,cy,r)=>{ let d=''; for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, rr=i%2?r*0.45:r; d+=(i?'L':'M')+(cx+Math.cos(a)*rr).toFixed(1)+' '+(cy+Math.sin(a)*rr).toFixed(1); } return d+'Z'; };
  const D=CN_STARS.dip, L=D.slice(0,5).map((p,i)=>[p,'d'+i]).concat([[[D[5][0]-11,D[5][1]],'d5a'],[[D[5][0]+17,D[5][1]],'d5b']]).concat(CN_STARS.dec.map((p,i)=>[p,'x'+i])).concat([[[30,120],'x12'],[[236,116],'x13'],[[180,288],'x14'],[[120,296],'x15'],[[372,206],'x16'],[[316,292],'x17']]);
  for(const [p,key] of L){ const g=cnSvg('g',{class:'hz'},G); g.dataset.k=key; const y=p[1]+50; cnSvg('circle',{cx:p[0],cy:y,r:13.5,fill:'#454d62',stroke:'#1c212d','stroke-width':2.5},g); const st=cnSvg('path',{d:star(p[0],y,8.5),fill:'#8a93ab'},g); el[key]={g,st}; g.addEventListener('pointerdown',ev=>{ ev.preventDefault(); step(key); }); }
  const lit=(key,col)=>{ el[key].st.setAttribute('fill',col); el[key].g.firstChild.setAttribute('stroke',col); };
  const fall=()=>{ busy=true; clearTimeout(tm); P.miss(); G.style.animation='pzDrop .7s forwards'; setTimeout(()=>{ G.style.animation=''; for(const key in el) lit(key,'#8a93ab'), el[key].g.firstChild.setAttribute('stroke','#1c212d'); k=0; first=null; busy=false; },1100); };
  function step(key){ if(busy) return; if(k<5){ if(key==='d'+k){ lit(key,'#8fe4ff'); k++; } else { if(key[0]==='d'&&+key[1]<k) return; lit(key,'#c8423a'); fall(); } return; }
    if(key!=='d5a'&&key!=='d5b'){ if(key[0]==='d') return; lit(key,'#c8423a'); fall(); return; } if(first===key) return;
    if(!first){ first=key; lit(key,'#8fe4ff'); t6=performance.now(); tm=setTimeout(()=>{ lit(first,'#c8423a'); fall(); },1000); return; }
    clearTimeout(tm); busy=true; for(const kk in el) if(kk[0]==='d') lit(kk,'#ffe9a8'); G.style.filter='drop-shadow(0 0 8px #ffe9a8)'; setTimeout(()=>res(true),1400); } });
// ---- 文字の輪(25話) ----
CN_PZ_KIND.rings=(P,c)=>new Promise(res=>{ const box=cnEl('div',null,null,P.board); box.style.cssText='display:flex;gap:10px;padding:16px 14px;border-radius:16px;background:linear-gradient(#c9a044,#8f6a22);box-shadow:inset 0 0 0 4px #5e4414,0 8px 26px rgba(0,0,0,.5)'; const pos=(c.init||[0,0,0,0]).slice(), lab=[]; let busy=false;
  const tri=(up)=>{ const d=cnEl('span'); d.style.cssText='display:block;width:0;height:0;margin:0 auto;border-left:11px solid transparent;border-right:11px solid transparent;'+(up?'border-bottom:14px solid #2c3e66':'border-top:14px solid #2c3e66'); return d; };
  c.rings.forEach((r,i)=>{ const col=cnEl('div',null,null,box); col.style.cssText='display:flex;flex-direction:column;align-items:center;gap:6px'; const mk=(up)=>{ const b=cnEl('button','pzB',null,col); b.dataset.k=(up?'u':'d')+i; b.style.cssText='padding:10px 14px;border-radius:12px'; b.appendChild(tri(up)); b.onclick=()=>{ if(busy) return; pos[i]=(pos[i]+(up?-1:1)+r.length)%r.length; draw(); }; };
    mk(true); const w=cnEl('div',null,null,col); w.style.cssText='width:clamp(50px,15vmin,78px);height:clamp(56px,17vmin,86px);border-radius:10px;background:#f5efdc;color:#2a2622;display:flex;align-items:center;justify-content:center;font-size:clamp(26px,8vmin,42px);box-shadow:inset 0 0 0 3px #5e4414'; w.dataset.k='w'+i; lab.push(w); mk(false); });
  const draw=()=>lab.forEach((w,i)=>{ w.textContent=c.rings[i][pos[i]]; }); draw();
  const go=cnEl('button','pzB go','あける',P.side); go.dataset.k='go'; go.onclick=()=>{ if(busy) return; busy=true; const a=lab.map(w=>w.textContent).join(''); if(a===c.ans){ lab.forEach(w=>{ w.style.background='#2e8b57'; w.style.color='#fff'; }); box.style.transition='transform .6s .5s,opacity .6s .5s'; box.style.transform='translateX(60%)'; box.style.opacity=0; setTimeout(()=>res(true),1300); } else { lab.forEach(w=>{ w.style.background='#c8423a'; w.style.color='#fff'; }); P.miss(); setTimeout(()=>{ c.rings.forEach((r,i)=>{ pos[i]=(pos[i]+2+i+P.n)%r.length; }); if(lab.map((w,i)=>c.rings[i][pos[i]]).join('')===c.ans) pos[0]=(pos[0]+1)%c.rings[0].length; lab.forEach(w=>{ w.style.background='#f5efdc'; w.style.color='#2a2622'; }); draw(); busy=false; },800); } }; });
// ---- 門の中に字を入れる→その字のとおりにする(28話): 「聞」= 8秒 さわらずに待つ ----
CN_PZ_KIND.kanji=(P,c)=>new Promise(res=>{ const q=cnEl('div','pzSq',null,P.board); q.style.setProperty('--s','min(58vh,92vw)'); const s=cnSvg('svg',{viewBox:'0 0 400 400'},q); let cur=null, t0=0, done=false, timer=0; const chips={};
  cnSvg('rect',{x:6,y:6,width:388,height:388,rx:14,fill:'#7c2a22'},s); const gate=cnSvg('g',{fill:'none',stroke:'#e2b64a','stroke-width':17,'stroke-linejoin':'miter','stroke-linecap':'square'},s);
  cnSvg('path',{d:'M70 372 V56 H174 V168 H70 M70 112 H174',},gate); cnSvg('path',{d:'M330 372 V56 H226 V168 H330 M226 112 H330'},gate); cnSvg('path',{d:'M330 372 h-18'},gate);
  const hole=cnSvg('rect',{x:120,y:196,width:160,height:170,rx:12,fill:'rgba(0,0,0,.22)',stroke:'#e2b64a','stroke-width':2,'stroke-dasharray':'8 8',class:'hz'},s); hole.dataset.k='hole'; const tx=cnSvg('text',{x:200,y:336,'text-anchor':'middle','font-size':150,'font-weight':900,fill:'#fff6e0','font-family':'"Yu Mincho","Hiragino Mincho ProN",serif'},s); tx.style.pointerEvents='none';
  const rings=[0,1,2].map(i=>{ const r=cnSvg('circle',{cx:310,cy:330,r:10+i*22,fill:'none',stroke:'#8fe4ff','stroke-width':4,opacity:0},s); r.style.pointerEvents='none'; return r; });
  P.side.classList.add('wrapL'); for(const k of c.parts){ const b=cnEl('button','pzChip',k,P.side); b.dataset.k='p'+k; b.style.fontSize='24px'; b.style.fontFamily='"Yu Mincho","Hiragino Mincho ProN",serif'; chips[k]=b; b.onclick=()=>{ if(done) return; set(cur===k?null:k); }; }
  const set=k=>{ cur=k; tx.textContent=k||''; for(const x in chips) chips[x].classList.toggle('sel',x===k); t0=performance.now(); P.w.dataset.kanji=k||''; };
  hole.addEventListener('click',()=>{ if(!done&&cur) set(null); });
  const touch=()=>{ t0=performance.now(); }; P.w.addEventListener('pointerdown',touch,true); P.off.push(()=>{ clearInterval(timer); });
  timer=setInterval(()=>{ if(done) return; const dt=cur?(performance.now()-t0)/1000:0; P.w.dataset.wait=dt.toFixed(1); const ok=cur===c.ok;
    rings.forEach((r,i)=>{ const a=ok?Math.max(0,Math.min(1,(dt-1.5-i*1.4)/3)):0; r.setAttribute('opacity',(a*(0.55+0.45*Math.sin(performance.now()/260-i))).toFixed(2)); r.setAttribute('r',10+i*22+((performance.now()/40)%22)); });
    if(ok&&dt>=c.wait){ done=true; rings.forEach(r=>{ r.setAttribute('opacity',1); r.setAttribute('stroke','#ffe9a8'); }); setTimeout(()=>res(true),1300); }
    else if(!ok&&cur&&dt>=c.wait+1){ tx.setAttribute('fill','#c8423a'); P.miss(); const k0=cur; cur=null; setTimeout(()=>{ tx.setAttribute('fill','#fff6e0'); if(!cur) set(null); },700); } },100); });
// ---- 言葉の札をならべる(28話=水にうつる字・29話=思い出す) ----
CN_PZ_KIND.tiles=(P,c)=>new Promise(res=>{ let busy=false; const got=[];
  if(c.mirror){ const rock=cnEl('div',null,null,P.board); rock.style.cssText='background:#55564c;border-radius:14px;padding:6% 7%;box-shadow:inset 0 0 0 5px #3c3d35,0 8px 22px rgba(0,0,0,.5);max-width:100%;box-sizing:border-box'; const t=cnEl('div',null,null,rock); t.dataset.k='mirror'; t.style.cssText='transform:scaleY(-1);font-family:"Yu Mincho","Hiragino Mincho ProN",serif;font-weight:900;font-size:clamp(22px,7.4vmin,46px);line-height:1.7;color:#22231d;letter-spacing:.08em;white-space:nowrap;text-align:center'; for(const ln of c.mirror) cnEl('div',null,ln,t); }
  else { const im=new Image(); const a=cnPzArt(P.sid); if(a) im.src=bgUrl(a); im.alt=''; im.style.cssText='max-width:100%;max-height:100%;border-radius:10px;min-height:0'; P.board.appendChild(im); }
  const fire=cnEl('div',null,null,P.board); fire.style.cssText='position:absolute;inset:0;border-radius:12px;pointer-events:none;opacity:0;background:linear-gradient(0deg,#ff7a1a 0%,#ffcf4a 45%,rgba(255,120,30,0) 85%)';
  const box=cnEl('div',null,null,P.side); box.style.cssText='display:flex;flex-direction:column;gap:8px;align-items:center;max-width:100%'; const slots=cnEl('div','pzSlots',null,box), S=[], tray=cnEl('div',null,null,box); tray.style.cssText='display:flex;flex-wrap:wrap;gap:6px;justify-content:center'; const chips=[];
  for(let i=0;i<c.ans.length;i++){ const d=cnEl('div','pzSlot','',slots); d.style.minWidth='64px'; d.style.fontSize='15px'; d.dataset.k='s'+i; S.push(d); d.onclick=()=>{ if(busy||i>=got.length) return; got.splice(i); draw(); }; }
  c.words.forEach((t,i)=>{ const b=cnEl('button','pzChip',t,tray); b.dataset.k='w'+i; b.style.fontSize='15px'; b.style.padding='8px 10px'; chips.push(b); b.onclick=()=>{ if(busy||got.includes(i)||got.length>=c.ans.length) return; got.push(i); draw(); if(got.length===c.ans.length) check(); }; });
  const draw=()=>{ S.forEach((d,i)=>{ d.textContent=got[i]!=null?c.words[got[i]]:''; d.className='pzSlot'+(got[i]!=null?' on':''); }); chips.forEach((b,i)=>b.classList.toggle('used',got.includes(i))); };
  function check(){ busy=true; const ok=got.every((g,i)=>c.words[g]===c.ans[i]); setTimeout(()=>{ if(ok){ S.forEach(d=>d.classList.add('ok')); setTimeout(()=>res(true),1300); } else { S.forEach(d=>d.classList.add('bad')); P.miss(); if(c.fire){ fire.style.animation='none'; void fire.offsetWidth; fire.style.animation='pzFire 1.1s'; } setTimeout(()=>{ got.length=0; draw(); busy=false; },c.fire?1200:800); } },350); } });
// ---- ろうそく(28話): 火の数=影の数。ぜんぶ消す ----
CN_PZ_KIND.candles=(P,c)=>new Promise(res=>{ const q=cnEl('div','pzSq',null,P.board); q.style.setProperty('--s','min(66vh,94vw)'); q.style.touchAction='none'; const s=cnSvg('svg',{viewBox:'0 0 400 400'},q); let done=false, last=null, down=false; const C=[];
  cnSvg('circle',{cx:200,cy:200,r:194,fill:'#3a2c2a',stroke:'#1e1615','stroke-width':6},s); const glow=cnSvg('circle',{cx:200,cy:200,r:188,fill:'#ffb347',opacity:.25},s); const SH=cnSvg('g',{},s); const N=c.n;
  for(let i=0;i<N;i++){ const ring=i<N*0.6?0:1, m=ring?N-Math.round(N*0.6):Math.round(N*0.6), j=ring?i-Math.round(N*0.6):i, a=(j+(ring?0.5:0))/m*Math.PI*2-Math.PI/2, r=ring?118:168, x=200+Math.cos(a)*r, y=200+Math.sin(a)*r;
    const sh=cnSvg('path',{d:'M200 200 L'+(200-Math.cos(a-0.09)*150).toFixed(1)+' '+(200-Math.sin(a-0.09)*150).toFixed(1)+' L'+(200-Math.cos(a+0.09)*150).toFixed(1)+' '+(200-Math.sin(a+0.09)*150).toFixed(1)+' Z',fill:'#120c0c',opacity:.55},SH);
    const g=cnSvg('g',{class:'hz'},s); g.dataset.k='k'+i; cnSvg('circle',{cx:x,cy:y,r:17,fill:'transparent'},g); cnSvg('rect',{x:x-4,y:y-2,width:8,height:14,rx:2,fill:'#f1e6cf'},g); const f=cnSvg('path',{d:'M'+x+' '+(y-16)+' q7 8 0 14 q-7 -6 0 -14 Z',fill:'#ffcf4a'},g); f.style.filter='drop-shadow(0 0 5px #ff9a2a)'; C.push({g,f,sh,on:true}); }
  cnSvg('circle',{cx:200,cy:190,r:11,fill:'#2c3e66'},s); cnSvg('path',{d:'M186 222 Q200 196 214 222 Z',fill:'#2c3e66'},s); const star=cnSvg('path',{d:'M200 0 L200 0',stroke:'#ff5a4a','stroke-width':5,'stroke-linecap':'round',opacity:0},s); star.style.transition='all .8s';
  const draw=()=>{ let n=0; for(const k of C){ k.f.style.display=k.on?'':'none'; k.sh.style.display=k.on?'':'none'; if(k.on) n++; } glow.setAttribute('opacity',(0.25*n/N).toFixed(3)); P.w.dataset.lit=n; if(!n&&!done){ done=true; q.style.transition='filter .6s'; setTimeout(()=>{ star.setAttribute('d','M200 8 L200 196'); star.setAttribute('opacity',1); },500); setTimeout(()=>res(true),1700); } };
  const idx=el=>{ const g=el&&el.closest&&el.closest('g.hz'); return g&&g.dataset.k?+g.dataset.k.slice(1):-1; };
  q.addEventListener('pointerdown',ev=>{ if(done) return; down=true; const i=idx(ev.target); last=i; if(i>=0){ C[i].on=!C[i].on; draw(); if(C[i].on) P.miss(); }   /* 火をつけ直す=影がふえる(まちがい) */ try{ q.releasePointerCapture(ev.pointerId); }catch(e){} });
  q.addEventListener('pointermove',ev=>{ if(done||!down) return; const i=idx(document.elementFromPoint(ev.clientX,ev.clientY)); if(i>=0&&i!==last){ last=i; if(C[i].on){ C[i].on=false; draw(); } } });
  const up=()=>{ down=false; last=null; }; addEventListener('pointerup',up); addEventListener('pointercancel',up); P.off.push(()=>{ removeEventListener('pointerup',up); removeEventListener('pointercancel',up); }); draw(); });
// ---- ダムの爆弾(33話) 2027-01-02 オーナー「もっと暗号をたくさん調べて」→「いいんじゃない？」(たたむ手紙＋水の中で爆発させて衝撃をやわらげる二段構え)----
const cnClk=(P,host,from)=>{ const d=cnEl('div','bxClk',null,host); const set=()=>{ const m=Math.max(10,from-10*P.n); d.textContent='日の出まで '+m+'分'; d.classList.toggle('red',m<=20); }; set(); return set; };
// 1 たたむ手紙: 紙を 折り目どおりに たたむと、左右の ふちかざりが 合わさって、四けたの番号になる。p=0 ひらいた紙・1 たたんだ紙
CN_PZ_KIND.fold=(P,c)=>new Promise(res=>{ cnEl('style',null,CN_BX_CSS,P.w); let busy=false, p=0, raf=0; const got=[], INK='#7a4a2c';
  const bx=cnEl('div','bxF',null,P.board), clk=cnClk(P,bx,30), s=cnSvg('svg',{viewBox:'0 0 360 420',class:'bxP hz'},bx); s.dataset.k='fold'; s.style.touchAction='none';
  const id='fd'+Date.now(), df=cnSvg('defs',{},s); const clip=(n,x)=>{ const k=cnSvg('clipPath',{id:id+n},df); cnSvg('rect',{x,y:0,width:120,height:420},k); }; clip('l',0); clip('r',240);
  const all=cnSvg('g',{},s), gL=cnSvg('g',{},all), g1=cnSvg('g',{},all), g2=cnSvg('g',{},all), gR=cnSvg('g',{},all); const sheet=(g,x,w)=>cnSvg('rect',{x,y:6,width:w,height:408,fill:'#f4ead0'},g); sheet(gL,0,120.5); sheet(g1,120,60.5); sheet(g2,180,60.5); sheet(gR,240,120);
  const NP=[], Y=i=>70+i*94, NUM={1:['M-12 -24 C-6 -28 0 -32 2 -38 V38'],3:['M-22 -26 C-14 -44 24 -44 21 -20 C19 -6 6 -3 -4 -3 C12 -3 28 2 25 20 C21 44 -16 43 -25 24'],6:['M16 -36 C-8 -34 -27 -6 -25 16 C-23 45 25 45 25 14 C25 -12 -16 -12 -24 10'],8:['M0 -2 C-28 -8 -24 -39 0 -39 C24 -39 28 -8 0 -2 C-34 5 -30 39 0 39 C30 39 34 5 0 -2'],9:['M-16 36 C8 34 27 6 25 -16 C23 -45 -25 -45 -25 -14 C-25 12 16 12 24 -10']};
  const side=(g,cx,n,m)=>{ const q=cnSvg('g',{'clip-path':'url(#'+id+n+')',fill:'none',stroke:INK,'stroke-width':6.5,'stroke-linecap':'round','stroke-linejoin':'round'},g), X=d=>cx+m*d, lf=(dx,y,r)=>cnSvg('ellipse',{cx:X(dx),cy:y,rx:9,ry:4.2,fill:INK,stroke:'none',transform:`rotate(${r*m} ${X(dx)} ${y})`},q);
    [...c.ans].forEach((ch,i)=>{ for(const d of NUM[ch]) NP.push(cnSvg('path',{d,transform:`translate(${cx} ${Y(i)})`},q)); });
    /* ふちかざり: 数字の半分と 同じ太さ・同じ巻き方の つる草。たたむまでは 飾りにしか見えない */
    cnSvg('path',{d:`M${X(100)} 16 `+[0,1,2,3].map(i=>`C${X(84)} ${Y(i)-34} ${X(116)} ${Y(i)-8} ${X(100)} ${Y(i)+47}`).join(' ')},q);
    for(let i=0;i<4;i++){ const y=Y(i); cnSvg('path',{d:`M${X(98)} ${y+34} C${X(80)} ${y+40} ${X(58)} ${y+26} ${X(64)} ${y+8} C${X(70)} ${y-6} ${X(88)} ${y+4} ${X(78)} ${y+15}`},q); cnSvg('path',{d:`M${X(103)} ${y-14} C${X(92)} ${y-40} ${X(62)} ${y-42} ${X(58)} ${y-24} C${X(56)} ${y-10} ${X(76)} ${y-10} ${X(74)} ${y-22}`},q); cnSvg('path',{d:`M${X(60)} ${y+30} C${X(50)} ${y+44} ${X(44)} ${y+48} ${X(38)} ${y+47}`},q); lf(46,y-2,20); lf(112,y+20,-50); lf(44,y-36,-30); if(i<3) lf(20,y+47,0); } };
  side(gL,120,'l',-1); side(gR,240,'r',1);
  const tx=(g,x,y,str)=>{ [...str].forEach((ch,i)=>{ const e=cnSvg('text',{x,y:y+i*21,'text-anchor':'middle','font-size':18,'font-weight':700,fill:'#2a2622','font-family':'"Yu Mincho","Hiragino Mincho ProN",serif'},g); e.textContent=ch; if(ch==='、'||ch==='。'){ e.setAttribute('dx',8); e.setAttribute('dy',-9); } }); };
  const C=c.text; tx(g2,226,62,C[0]); tx(g2,196,80,C[1]); tx(g1,164,80,C[2]); tx(g1,136,80,C[3]);
  const d1=cnSvg('rect',{x:120,y:6,width:60.5,height:408,fill:'#3a2a18',opacity:0},g1), d2=cnSvg('rect',{x:180,y:6,width:60.5,height:408,fill:'#3a2a18',opacity:0},g2);
  const cr=(g,x)=>{ cnSvg('path',{d:`M${x} 6 V414`,stroke:'#b9a67c','stroke-width':1.6},g); cnSvg('path',{d:`M${x+1.6} 6 V414`,stroke:'#fffaf0','stroke-width':1.4},g); }; cr(gL,118.5); cr(g1,178.5);
  const draw=()=>{ const q=1-p; g1.setAttribute('transform',`translate(${120*(1-q)} 0) scale(${Math.max(q,0.0001)} 1)`); g2.setAttribute('transform',`translate(${120+60*q-180*q} 0) scale(${Math.max(q,0.0001)} 1)`); gR.setAttribute('transform',`translate(${-120*p} 0)`); all.setAttribute('transform',`translate(${60*p} 0)`); d1.setAttribute('opacity',(p*0.5).toFixed(3)); d2.setAttribute('opacity',(p*0.28).toFixed(3)); P.w.dataset.fold=p.toFixed(2); const on=p>0.985; if(on!==draw.on){ draw.on=on; for(const e of NP){ e.style.transition='stroke .35s,stroke-width .35s'; e.style.stroke=on?'#c8321e':''; e.style.strokeWidth=on?'9':''; } } };
  const to=v=>{ cancelAnimationFrame(raf); const st=()=>{ p+=(v-p)*0.22; if(Math.abs(v-p)<0.01) p=v; draw(); if(p!==v) raf=requestAnimationFrame(st); }; st(); };
  let d0=null; s.addEventListener('pointerdown',e=>{ const r=s.getBoundingClientRect(); d0={x:e.clientX,p,k:360/r.width,m:e.clientX>r.left+r.width/2?-1:1}; cancelAnimationFrame(raf); try{ s.setPointerCapture(e.pointerId); }catch(_){} }); s.addEventListener('pointermove',e=>{ if(!d0) return; p=Math.max(0,Math.min(1,d0.p+(e.clientX-d0.x)*d0.k*d0.m/120)); draw(); }); const up=()=>{ if(!d0) return; const was=d0.p; d0=null; to(was<0.5?(p>0.35?1:0):(p<0.65?0:1)); }; s.addEventListener('pointerup',up); s.addEventListener('pointercancel',up);
  const pad=cnEl('div','bxPad',null,P.side), K=[], sl=cnEl('div','pzSlots',null,pad), S=[0,1,2,3].map(i=>{ const d=cnEl('div','pzSlot','',sl); d.dataset.k='s'+i; d.onclick=()=>{ if(!busy){ got.splice(i); pd(); } }; return d; });
  const ks=cnEl('div','bxKs',null,pad); for(let i=1;i<=9;i++){ const b=cnEl('button','pzChip',String(i),ks); b.dataset.k='n'+i; K.push(b); b.onclick=()=>{ if(busy||got.length>3) return; got.push(String(i)); pd(); }; }
  const go=cnEl('button','pzB go','開ける',pad); go.dataset.k='go'; go.onclick=()=>{ if(busy||got.length<4) return; busy=true; const ok=got.join('')===c.ans; S.forEach(d=>d.classList.add(ok?'ok':'bad')); if(ok){ setTimeout(()=>res(true),1200); return; } P.miss(); clk(); setTimeout(()=>{ got.length=0; pd(); busy=false; },900); };
  const pd=()=>{ S.forEach((d,i)=>{ d.textContent=got[i]||''; if(!got[i]) d.className='pzSlot'; else d.classList.add('on'); }); go.disabled=got.length<4; }; pd(); draw(); });
// 2 泡の壁: 衝撃の波は 爆弾から まっすぐ 広がる。泡は三つだけ=波が まだ 広がっていない 爆弾の近くに ならべれば ダムを ぜんぶ 守れる
CN_PZ_KIND.foam=(P,c)=>new Promise(res=>{ cnEl('style',null,CN_BX_CSS,P.w); let busy=false; const on=new Set(), B=[200,52], W=390, H=20;
  const q=cnEl('div','pzSq',null,P.board); q.style.setProperty('--s','min(64vh,94vw)'); const s=cnSvg('svg',{viewBox:'0 0 400 440'},q); s.style.overflow='hidden'; s.style.borderRadius='14px'; q.style.aspectRatio='400/440'; const g0=cnSvg('linearGradient',{id:'fmW',x1:0,y1:0,x2:0,y2:1},s); cnSvg('stop',{offset:0,'stop-color':'#123a63'},g0); cnSvg('stop',{offset:1,'stop-color':'#2c78a8'},g0); cnSvg('rect',{x:0,y:0,width:400,height:W,fill:'url(#fmW)'},s);
  for(let i=0;i<9;i++) cnSvg('path',{d:`M${(i*97)%360} ${30+i*41} q10 -6 20 0 t20 0`,fill:'none',stroke:'#8fc4e6','stroke-width':2,opacity:.35},s);
  const wall=cnSvg('rect',{x:0,y:W,width:400,height:50,fill:'#8d95a6'},s); for(let x=0;x<400;x+=40) cnSvg('path',{d:`M${x} ${W} v50 M${x-20} ${W+25} h40`,stroke:'#6d7588','stroke-width':2},s); const wt=cnSvg('text',{x:200,y:W+33,'text-anchor':'middle','font-size':22,'font-weight':900,fill:'#fff'},s); wt.textContent='ダム';
  const rays=cnSvg('g',{},s); rays.style.pointerEvents='none'; const R=[]; c.rows.forEach(([y,n],r)=>{ for(let i=0;i<n;i++) R.push({k:r+'_'+i,x:200+(i-(n-1)/2)*40,y}); });
  const G=R.map(o=>{ const g=cnSvg('g',{class:'hz'},s); g.dataset.k='f'+o.k; cnSvg('rect',{x:o.x-20,y:o.y-30,width:40,height:60,fill:'transparent'},g); const d=cnSvg('rect',{x:o.x-17,y:o.y-14,width:34,height:28,rx:9,fill:'rgba(255,255,255,.07)',stroke:'#bfe3f7','stroke-width':2,'stroke-dasharray':'5 5'},g), f=cnSvg('g',{},g); for(const [a,b,e] of [[-12,5,8],[0,-6,9],[12,4,8],[-4,10,7],[8,-10,6],[-12,-8,6]]){ cnSvg('circle',{cx:o.x+a,cy:o.y+b,r:e,fill:'#e9f8ff',stroke:'#8fd0ee','stroke-width':1.5},f); }
    g.addEventListener('click',()=>{ if(busy) return; if(on.has(o.k)) on.delete(o.k); else { if(on.size>=c.max) return; on.add(o.k); } draw(); }); return {o,d,f}; });
  const bomb=cnSvg('g',{},s); cnSvg('rect',{x:B[0]-22,y:B[1]-17,width:44,height:34,rx:5,fill:'#4a5063',stroke:'#1a1e2a','stroke-width':3},bomb); const lamp=cnSvg('circle',{cx:B[0],cy:B[1],r:8,fill:'#ff4a3a'},bomb); lamp.style.animation='pzPulse .7s infinite';
  const cnt=cnEl('div','bxClk red','',P.side), go=cnEl('button','pzB go','泡を出す',P.side); go.dataset.k='go'; const draw=()=>{ G.forEach(v=>{ const t=on.has(v.o.k); v.f.style.display=t?'':'none'; v.d.style.opacity=t?0:1; }); cnt.textContent='のこり '+(c.max-on.size); go.disabled=on.size<c.max; };
  go.onclick=async()=>{ if(busy||on.size<c.max) return; busy=true; let bad=0; const L=[]; for(let i=0;i<=36;i++){ const tx=H+i*10; let e=[tx,W], hit=null; for(const o of R) if(on.has(o.k)){ const k=(o.y-B[1])/(W-B[1]), x=B[0]+(tx-B[0])*k; if(Math.abs(x-o.x)<=20.01&&(!hit||o.y<hit.y)) hit={x,y:o.y-10}; } if(hit) e=[hit.x,hit.y]; else bad++; const l=Math.hypot(e[0]-B[0],e[1]-B[1]), ln=cnSvg('path',{d:`M${B[0]} ${B[1]} L${e[0]} ${e[1]}`,stroke:hit?'#ffe27a':'#ff6a4a','stroke-width':3.5,'stroke-linecap':'round','stroke-dasharray':l,'stroke-dashoffset':l,fill:'none'},rays); ln.style.transition=`stroke-dashoffset ${(l/340*0.8).toFixed(2)}s linear`; L.push(ln); if(!hit) setTimeout(()=>cnSvg('path',{d:`M${tx} ${W} l-5 14 l8 10 l-4 14`,stroke:'#c8231a','stroke-width':3,fill:'none'},rays),820); }
    void s.getBoundingClientRect(); requestAnimationFrame(()=>L.forEach(l=>l.setAttribute('stroke-dashoffset',0))); await sleep(950); P.w.dataset.bad=bad; if(!bad){ wall.setAttribute('fill','#5fae86'); await sleep(900); res(true); return; } P.miss(); await sleep(1100); rays.textContent=''; on.clear(); draw(); busy=false; }; draw(); });
const CN_BX_CSS='.bx{width:min(100%,560px);max-height:100%;box-sizing:border-box;display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:14px;background:#252a35;box-shadow:inset 0 0 0 4px #59607a}.bxClk{align-self:center;background:#0a0d14;color:#ffcf4a;border-radius:8px;padding:5px 16px;font-size:20px;font-variant-numeric:tabular-nums}.bxClk.red{color:#ff6a5a}.bxLg{display:flex;justify-content:center;align-items:center;gap:6px;font-size:13px}.bxLg i:nth-of-type(2){margin-left:12px}.bx i{display:inline-block;width:15px;height:15px;border-radius:50%;background:#10141d;box-shadow:inset 0 0 0 2px #59607a;flex:none}.bx i.g{background:#3ddc78;box-shadow:0 0 7px #3ddc78}.bx i.y{background:#ffc93a;border-radius:3px;box-shadow:0 0 7px #ffc93a}.bxLog{overflow-y:auto;display:flex;flex-direction:column;gap:6px;min-height:0}.bxRow{display:flex;justify-content:center;align-items:center;gap:7px;flex:none}.bxRow span{width:40px;height:40px;line-height:40px;text-align:center;font-size:24px;border-radius:7px;background:#f1e8cf;color:#22231d;position:relative;cursor:pointer}.bxRow.me span{background:#cfe0f5}.bxRow span.x{opacity:.38}.bxRow span.x:after,.bxKs .x:after{content:"";position:absolute;left:12%;right:12%;top:47%;height:4px;background:#c8423a;transform:rotate(-38deg)}.bxL{display:flex;gap:6px;margin-left:8px}.bxPad{display:flex;flex-direction:column;align-items:center;gap:8px}.bxKs{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;max-width:300px}.bxKs .pzChip{position:relative;width:50px;height:44px;padding:0;font-size:21px}.bxKs .x{opacity:.5}.bxRu{display:flex;flex-direction:column;gap:5px}.bxRu div{background:#f1e8cf;color:#22231d;border-radius:7px;padding:7px 10px;font-size:16px;line-height:1.35}.bxRu div.bad{background:#c8423a;color:#fff}.cnPz svg.bxW{width:100%;height:auto;flex:0 1 auto;min-height:0;max-height:38vh}@media(orientation:landscape){.bxRu{display:grid;grid-template-columns:1fr 1fr}.bxRu div{font-size:14px}.bx{gap:5px;padding:9px}.bxRow span{width:34px;height:34px;line-height:34px;font-size:21px}.cnPz svg.bxW{max-height:48vh}}.cnPz .go:disabled{opacity:.4}.bxF{height:100%;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:0}.cnPz svg.bxP{flex:1 1 0;min-height:0;width:100%;max-height:520px;filter:drop-shadow(0 8px 16px rgba(0,0,0,.55));cursor:grab}';
// ---- 読むだけ(迷路の碑文) ----
CN_PZ_KIND.readonly=(P,c)=>new Promise(res=>{ const t=cnEl('div',null,null,P.board); t.style.cssText='background:#55564c;color:#f1e8cf;border-radius:14px;padding:7% 9%;box-shadow:inset 0 0 0 5px #3c3d35;font-family:"Yu Mincho","Hiragino Mincho ProN",serif;font-size:clamp(26px,8vmin,50px);line-height:1.8;text-align:center;letter-spacing:.12em'; t.innerHTML=cnRuby(c.text).replace(/\n/g,'<br>'); const b=cnEl('button','pzB go','とじる',P.side); b.dataset.k='go'; b.onclick=()=>res(true); });
// 暗号ごとの中身
const CN_PZ={
  c40_16_q1:{kiki:["c1","c2","c3"], kind:'tiger', label:'石の門　虎の顔', ok:'nose', hint:['赤い水は、どこへ 吸いこまれた？','顔の先。においを かぐ所。'], fail:async()=>{ await cnTp(0,-14,Math.PI); toast('石の門が とじた'); }},
  c40_18_q1:{kiki:["c4","s6"], kind:'acro', label:'詩の紙', art:false, ans:'にひきでほえろ', hint:['紙を、横にして 見る。','行の いちばん上の字だけを、右から 順に。'],
    lines:['{西|にし}の{門|もん}は かたくとじ','ひとりでは {開|ひら}かない','{牙|きば}に{雷|かみなり} {爪|つめ}に{雪|ゆき}','{伝|でん}{説|せつ}の{虎|とら}は ねむる','{星|ほし}が{消|き}える その{前|まえ}に','えいと{力|ちから}で {押|お}すなかれ','{牢|ろう}{屋|や}のかぎは {声|こえ}にあり']},
  c40_18_q2:{kiki:["c6"], kind:'place', label:'二つの 足あと', ok:[BIRI,SNOP], mons:[[1001,'フォルン'],[SNOP,'スノピ'],[KROK,'クロッコ'],[BIRI,'ビリトラ'],[PIRI,'ピリポン'],[1063,'ヨルフク'],[TIRA,'ティラチ']], hint:['「牙に雷　爪に雪」。','左のみぞは 銅。右のみぞは 水。雷の子と、雪の子は だれ？'],
    read:'{西|にし}の{門|もん}は　かたくとじ<br>ひとりでは　{開|ひら}かない<br>{牙|きば}に{雷|かみなり}　{爪|つめ}に{雪|ゆき}<br>{伝説|でんせつ}の{虎|とら}は　ねむる<br>{星|ほし}が{消|き}える　その{前|まえ}に<br>えいと{力|ちから}で　{押|お}すなかれ<br>{牢屋|ろうや}のかぎは　{声|こえ}にあり'},
  c40_18_q3:{kiki:["c5"], kind:'roar', label:'石の虎の 前', mons:[[BIRI,'ビリトラ'],[SNOP,'スノピ']], hint:['かぎは、声にあり。','二つを、同時に。指を 二本つかう。']},
  c40_20_q1:{kiki:["g1","g2","g3"], kind:'msq', label:'亀のこうら　九つの部屋', fix:[2,9,0,0,0,0,0,0,0], hint:['どの列も、同じ重さ。','ぜんぶ足して、三つの列に分ける。まん中の石は、四つの列に入る。'], read:'{亀|かめ}の{背中|せなか}の、{九|ここの}つの{部屋|へや}。<br>たても、よこも、ななめも、<br>{同|おな}じ{重|おも}さ。'},
  c40_21_q1:{kiki:["g4"], kind:'stars', label:'南の ひしゃく', hint:['北の ひしゃくと、同じ形。','南の 低い空。北より 小さくて、星が 一つ少ない。'], read:'{北|きた}の{門|もん}は、<br>{南|みなみ}のひしゃくで{開|ひら}く。'},
  c40_21_q2:{kiki:["g4"], kind:'stones', label:'星の石の 床', hint:['空の星と、同じ ならび。','ひしゃくの 柄の先から。二つならんだ石が さいご。二人で、同時に。'], read:'{北|きた}の{門|もん}は、<br>{南|みなみ}のひしゃくで{開|ひら}く。'},
  c40_25_q1:{kiki:["s5"], kind:'rings', label:'金の扉　文字の輪', ans:'スコルン', rings:['アスパドギク','ルコオミラワ','マルッニクン','ドンコクワス'], init:[3,4,0,2], hint:['隊長が、いつも だいている子。','赤くて、しっぽに 火がある子。']},
  c40_28_q1:{kiki:["n1"], kind:'kanji', label:'赤い門', ok:'耳', wait:8, parts:['口','日','耳','木','人','音'], hint:['門に ほってある字を、よく見る。','その字の とおりにする。手をはなして、しずかに 待つ。']},
  c40_28_q2:{kiki:["n2"], kind:'tiles', label:'岩の字', art:false, mirror:['かげのない　へやに','とりは　かえる']   /* 上下さかさにすると行の順も入れかわる=岩では上が「とりは かえる」(絵 b28_2 と同じ) */, ans:['かげのない','へやに','とりは','かえる'], words:['ねむる','とりは','ひかりの','かえる','へやに','みずの','かげのない','うたう'], hint:['水に、うつしてみる。','さかさまの字。上の行が、あとに来る。']},
  c40_28_q3:{kiki:["n3"], kind:'candles', label:'丸い部屋', art:false, n:30, hint:['影が 一枚、消えた時。何が 起きた？','明かりが あるから、影が できる。']},
  c40_29_q1:{kind:'tiles', label:'しまった門', fire:1, ans:['かげのない','へやに','とりは','かえる'], words:['ほしの','とりは','ひかりの','そらに','かえる','さかなは','へやに','みずの','にわに','かげのない','ねむる','うたう'], hint:['水たまりの、あの字。','「……のない、へやに、……は、かえる」。']},
  c40_33_q1:{kiki:["y1"], kind:'fold', label:'工事の人の 手紙', ans:'6839', art:false, text:['ハナへ','絵を かいたよ。','いつものように、','たたんで おいてね。'], hint:['紙に、折り目が 二本 のこっている。','紙の 右はしを、左へ たたむ。ふちかざりが、合わさる。']},
  c40_33_q2:{kind:'foam', label:'ダムの 沖', max:3, rows:[[140,3],[235,6],[335,8]], sol:['0_0','0_1','0_2'], hint:['衝撃の波は、爆弾から 広がっていく。','爆弾に 近いほど、波は まだ せまい。']},
  c40_36_q1:{kiki:["s6","c4"], kind:'acro', label:'計算帳', art:false, ans:'ひによわい', hint:['ふつうに 読むだけでは、わからない。','行の いちばん上の字だけを、右から 順に。'],
    lines:['{一|ひと}せきずつでは しずむ','{二|に}{重|じゅう}に{綱|つな}で つなぐこと','{横|よこ}にびっしり すき{間|ま}なく','{忘|わす}れず{板|いた}を わたすこと','{急|いそ}いでやれば {間|ま}に{合|あ}う']},
  c40_40_q1:{kiki:["s6","c4"], kind:'acro', label:'手紙', art:false, ans:'またあいましよう', hint:['計算帳の時と、同じ手。','行の いちばん上の字だけを、右から 順に。'],
    lines:['まだ{寒|さむ}い{日|ひ}が {続|つづ}きますね','たのしい{旅|たび}を していますか','あなたの{計|けい}{算|さん}は みごとでした','{一|いち}{度|ど}だけ ほめてあげます','まちがいは {一|ひと}つもなし','しばらく {北|きた}へ{行|い}きます','よい{子|こ}は まねをしないこと','{後|うし}ろに {気|き}をつけて']},
  cn_stele:{kind:'readonly', label:'石の字', art:false, text:'{日|ひ}は\n{京|みやこ}の {上|うえ}に\nのぼる'} };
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
go(4,'g',OA,PL,'in_oasis',{obj:'王の谷へつづく、骨の道へ'});
// 第4話 音を立てるな
sc(4,1,PL,'骨の道',{obj:'骨の道を進む'}); bt(4,2,PL,{tod:'night'}); sc(4,3,PL);
// 第5話 谷の空中戦
sc(5,1,PL,'群れの頭の岩',{nm:'赤い谷のつり橋',obj:'赤い谷の、つり橋へ'}); bt(5,2,PL,{tod:'morning'}); sc(5,3,PL); sc(5,4,PL,'上流の森への道',{nm:'上流の森',obj:'上流の森へ'});
go(6,'g',PL,DW,'in_plateau',{obj:'王の谷をめざして、深い森へ'});
// 第6話 はぐれた小さな恐竜
sc(6,1,DW,'森の奥',{obj:'森の奥へ'}); bt(6,2,DW,{tod:'evening'}); sc(6,3,DW);
go(7,'g',DW,TH,'in_deepwood',{obj:'雷の岩場をこえて、王の谷へ'});
// 第7話 三つ数えろ
sc(7,1,TH,'岩場の入口',{nm:'雷の岩場',obj:'雷の岩場の奥へ'}); bt(7,2,TH,{tod:'noon'}); sc(7,3,TH,'*',{post:()=>cnJoin(1040)});   // 7話の終わりに ギラクワ(1040)が仲間に入る
go(8,'g',TH,FO,'in_lake',{obj:'恐竜の王に会いに、谷へ'});
// 第8話 王の谷
sc(8,1,FO,'群れの広場',{nm:'王の谷',obj:'王の谷のまん中へ'}); bt(8,2,FO,{tod:'noon'}); sc(8,3,FO); sc(8,4,FO);
go(9,'g',FO,FR,'in_fossil',{obj:'門がもたない。急いで四川へ'});
// 第9話 動く山
sc(9,1,FR,'守りの柵',{nm:'剣門関',obj:'剣門関の門へ'}); bt(9,2,FR); sc(9,3,FR); sc(9,4,FR,'谷の広場',{nm:'石の橋',obj:'石の橋へ'}); sc(9,5,FR);
// 第10話 世界一の男
sc(10,1,FR); sc(10,2,FR,'川の岩',{obj:'山のふもとの、陣地の明かりへ'}); sc(10,3,FR); sc(10,4,FR); sc(10,5,FR);
go(11,'g',FR,BA,'in_front',{obj:'動く山の、止め方をさがす'});
// 第11話 一人じゃ勝てない
sc(11,1,BA); sc(11,2,BA,'棚田',{obj:'棚田へ'}); sc(11,3,BA,'かまきり拳の道場',{nm:'棚田の上の小屋',obj:'せまい谷の川へ'}); sc(11,4,BA,'動く山の通った道',{obj:'村の広場へもどる'}); sc(11,5,BA); sc(11,6,BA);
go(12,'g',BA,FR,'in_bamboo',{obj:'せまい谷で、待ちぶせする'});
// 第12話 せまい谷
sc(12,1,FR,'谷の広場',{nm:'せまい谷',obj:'せまい谷へ'}); bt(12,2,FR); sc(12,3,FR,'守りの柵',{nm:'谷のおく',obj:'谷のおくへ'}); sc(12,4,FR); sc(12,5,FR); sc(12,6,FR);
go(13,'g',FR,VO,'in_thunder',{via:[FO,LK,TH],obj:'森の火を止めに、火山へ'});
// 第13話 こげた翼
sc(13,1,'cn_volcano','溶岩の池',{nm:'火山の山道',obj:'火山の山道をのぼる'}); bt(13,2,'cn_volcano',{tod:'noon'}); sc(13,3,'cn_volcano');   // 第13話 こげた翼
// 第14話 ほら穴の足音
sc(14,1,'cn_volcano','火口',{nm:'火山のほら穴',obj:'火山のほら穴へ'}); bt(14,2,'cn_volcano'); sc(14,3,'cn_volcano');   // 第14話 ほら穴の足音(負けて進む。勝った時の場面 2w は無し=いつも 2l)
// 第15話 足を止めろ
sc(15,1,'cn_volcano'); bt(15,2,'cn_volcano'); fn(15,'j','cn_volcano',async()=>{ cnJoin(1063); }); sc(15,3,'cn_volcano','ふもとの森',{obj:'ふもとの森へ'}); sc(15,4,'cn_volcano');   // 第15話 足を止めろ。勝ったあと ヨルフクが仲間に
go(16,'g',VO,CA,'in_gorges',{via:[GO],obj:'江南の人の話を聞きに、成都の城へ'});
// 第16話 成都の城
sc(16,1,'cn_capital'); sc(16,2,'cn_capital','宮殿',{obj:'城の庭へ'});   // 第16話 成都の城(広場の話のあと、歩いて城の庭へ)
kk(16,'k','cn_capital',['c1','c2','c3'],3,{obj:'城の人に、石の虎のことを聞く'});
pz(16,'q1','cn_capital',{near:[6,-28.4,1.5],obj:'庭のおくの、石の門へ'});   // 虎の顔のどこかを押す(手がかり=赤い水が 一か所だけ 吸いこまれる)。ちがう所を押すと石がとじて、庭の手前へ戻される
sc(16,5,'cn_capital'); sc(16,3,'cn_capital');
go(16,'g2','cn_capital','cn_gates','from_capital',{obj:'覆面を追って、石の門の かいだんへ'});   // 門が開く→歩いて地下へ
sc(16,4,'cn_gates');
// 第17話 動く石の迷路
sc(17,1,'cn_gates');   // 第17話 動く石の迷路(本物の迷路を歩く。ちがう門に入ると入口へ戻る=cn_story.js「石の迷路」)
sc(17,2,'cn_gates','生の門の先',{hide:1,obj:'字の門を えらんで、先へ'});   // 一の間: 八つの門。ざらざら ゆれる石の門(生)
sc(17,5,'cn_gates','三の間',{hide:1,obj:'分かれ道を、三つ ぬける'});   // 二の間: 右・左・まっすぐ(石のゆれ)
sc(17,6,'cn_gates','景の門の先',{hide:1,obj:'石の字を読んで、出口の門へ'});   // 三の間: 碑文「日は京の上にのぼる」=景。足あとは「死」の門へ(わな)
sc(17,3,'cn_gates','石の虎の広間',{obj:'いちばんおくの広間へ'});
// 第18話 いなずまと雪
sc(18,1,'cn_gates','石の虎の広間');   // 第18話 いなずまと雪
pz(18,'q1','cn_gates',{at:'石の虎の広間'});   // 詩の頭の字を順に押す=にひきでほえろ
sc(18,2,'cn_gates','石の虎の広間');
pz(18,'q2','cn_gates',{at:'石の虎の広間'});   // 足あと二つに、ビリトラ(左=銅)とスノピ(右=水)を置く
sc(18,3,'cn_gates','石の虎の広間');
pz(18,'q3','cn_gates',{at:'石の虎の広間'});   // 二体が同時にほえる(二つのボタンを1秒のうちに)
sc(18,7,'cn_gates','石の虎の広間'); sc(18,4,'cn_gates','石の虎の広間');
bt(18,6,'cn_gates',{at:'石の虎の広間'});   // 石の虎=ビャクガが目をあけて、ためす。勝つと融合を覚える
sc(18,8,'cn_gates','石の虎の広間'); fn(18,'j','cn_gates',async()=>{ cnJoin(2083); },{at:'石の虎の広間'}); sc(18,5,'cn_gates','石の虎の広間');
go(18,'g9','cn_gates','cn_capital','from_gates',{auto:1});   // 滝から外へ(成都の城の庭にもどる)
go(19,'g',CA,BA,'in_front',{via:[FR],obj:'旅のしたくをしに、四川の村へ'});
// 第19話 ロア
sc(19,1,BA,'村の広場',{nm:'四川の村',obj:'四川の村の広場へ'}); sc(19,2,BA,'草の原',{obj:'草の原へ'}); sc(19,3,BA); fn(19,'j',BA,async()=>{ cnJoin(1073); }); sc(19,4,BA);   // 第19話 ロア。ロアが仲間に(ピリポンもヤマトがあずかる)
go(20,'g0',BA,'cn_genbu','station',{auto:1});
// 第20話 北の城
sc(20,1,'cn_genbu'); sc(20,8,'cn_genbu','氷の湖のほとり',{nm:'氷の湖',obj:'白い城へ。雪の原を、北へ歩く'}); bt(20,11,'cn_genbu'); sc(20,2,'cn_genbu','城の庭',{nm:'城の庭',obj:'氷の湖をわたって、白い城の庭へ'});   // 第20話 北の城(エリー・アレク・ノア)。地図は北の城 cn_genbu(駅→雪の原→氷の湖→雪の坂→城)
kk(20,'k','cn_genbu',['g1','g2','g3'],3,{obj:'古いロボットに、亀の門のことを聞く'});
pz(20,'q1','cn_genbu',{at:'一つ目の門',nm:'黒い石の門',obj:'しまった黒い石の門を、しらべる'});   // 三×三の石を自分で置く(二と九だけ置いてある)。そろうと こうらが平らになって門が上がる(門の とびらが開く=cn_story.js「北の城」)
sc(20,4,'cn_genbu'); sc(20,5,'cn_genbu','火のある部屋',{obj:'開いた門の おくへ'}); sc(20,6,'cn_genbu','星の床',{nm:'二つ目の門',obj:'通路をぬけて、おくの門へ'}); bt(20,9,'cn_genbu',{nocast:1}); sc(20,10,'cn_genbu'); sc(20,7,'cn_genbu','火のある部屋',{obj:'火のある部屋で、休む'});
// 第21話 六つの星
sc(21,8,'cn_genbu','星の床',{nm:'二つ目の門',obj:'城の門の前で、北の軍を止める'}); bt(21,10,'cn_genbu'); sc(21,1,'cn_genbu');   // 第21話 六つの星
pz(21,'q1','cn_genbu');   // 南の空の星をつないで ひしゃくを作る
sc(21,2,'cn_genbu');
pz(21,'q2','cn_genbu');   // 星の石を空と同じ ならびでふむ。六つ目は二つの石を同時に(とけると 亀と蛇の門が開く)
sc(21,3,'cn_genbu');
go(21,'g1','cn_genbu','cn_genbu2','outside',{auto:1});   // ゲンブが立ち上がる=城のあった所は大きなあな(同じ土地の別の形 cn_genbu2)。門の外の雪の坂の上から
sc(21,4,'cn_genbu2'); bt(21,9,'cn_genbu2'); sc(21,5,'cn_genbu2');
go(22,'g0','cn_genbu2',BA,'in_front',{auto:1,tod:'morning'});
go(22,'g',BA,KU,'in_front',{obj:'だれも通らない、雪の山をこえる'});
// 第22話 追いつけない馬
sc(22,1,KU,'北辰便の倉',{nm:'雪の山',obj:'雪の山をのぼる'}); bt(22,2,KU); sc(22,3,KU,'氷河',{nm:'雪のとうげ',obj:'雪のとうげへ'});
// 第23話 風のうら
sc(23,1,KU,'ふぶきの谷',{obj:'ふぶきの谷へ'}); bt(23,2,KU); sc(23,3,KU,'谷の出口',{obj:'谷の出口へ'}); sc(23,4,KU);
go(24,'g',KU,SE,'in_outer',{via:[PIL,PS,GO,OU],obj:'四川を助けてもらいに、江南の町、上海へ'});
// 第24話 口の大きな川
sc(24,1,SE,'港の防波堤',{obj:'港の防波堤へ'}); bt(24,2,SE,{tod:'morning'}); sc(24,3,SE,'こわれたさんばし',{obj:'こわれたさんばしへ'});
// 第25話 空の歌
sc(25,1,SE); sc(25,3,SE); pz(25,'q1',SE); sc(25,4,SE); sc(25,5,SE); bt(25,2,SE); sc(25,6,SE);
// 第26話 船のいない海
sc(26,1,SE,'沖の船',{obj:'水門を開けてもらいに、港へ'}); bt(26,2,SE); sc(26,3,SE);
go(27,'g',SE,KA,'in_factory',{via:[FA],obj:'海は通れない。砂の道で、南の城へ'});
// 第27話 二回動く耳
kk(27,'k',KA,['n1','n2','n3'],3,{tod:'noon',obj:'町の人に、南の城のことを聞く'});
sc(27,1,KA,'砂の道',{obj:'南へ、砂の道を行く'}); sc(27,3,KA,'がけのかげ',{obj:'がけのかげへ'}); sc(27,4,KA,'砂の道',{obj:'もう一度、砂の道へ'}); bt(27,2,KA); sc(27,5,KA,'*',{post:()=>cnJoin(2085)});
// 第28話 まっ暗な部屋
sc(28,1,KA); pz(28,'q1',KA);
sc(28,3,KA); pz(28,'q2',KA);
sc(28,4,KA); pz(28,'q3',KA);
sc(28,5,KA); bt(28,2,KA); sc(28,6,KA);
// 第29話 なべの中
sc(29,1,KA); pz(29,'q1',KA);
sc(29,3,KA); bt(29,2,KA); sc(29,4,KA); sc(29,5,KA,'*',{post:()=>cnJoin(2004)});
// 第30話 見すてない
sc(30,1,KA); sc(30,3,KA); go(30,'g',KA,BY,'in_fleet',{ride:{at:'古い桟橋',n:'船に乗る'},obj:'いちばん速い船で、華北の要塞へ'}); sc(30,4,BY); sc(30,5,BY,'巨大な穴',{nm:'要塞の地下道',obj:'要塞の地下道へ'}); bt(30,2,BY); sc(30,6,BY);
// 第31話 大きすぎるいす
sc(31,1,BY); sc(31,3,BY); sc(31,4,BY,'せき止め',{nm:'ダムの上',obj:'ダムの上へ'}); bt(31,2,BY); sc(31,5,BY);
// 第32話 四人と一人
sc(32,1,BY,'ろう屋の門',{obj:'ろう屋の門へ'}); bt(32,2,BY); sc(32,3,BY); sc(32,4,BY); sc(32,5,BY);
// 第33話 もう、おうちに帰っていいよ
sc(33,1,BY); bt(33,2,BY); sc(33,3,BY); pz(33,'q1',BY); sc(33,7,BY); pz(33,'q2',BY); sc(33,4,BY); bt(33,6,BY); sc(33,5,BY);   // ask の番号は0から数えて2(cnAsk の返す値)
go(34,'g',BY,NO,'in_baiyun',{obj:'龍を起こすのを止めに、都へ'});
// 第34話 砂の海
sc(34,1,NO,'干からびた川',{nm:'平原',obj:'砂の平原をぬけて、都へ'}); bt(34,2,NO); sc(34,3,NO); sc(34,4,NO);
go(35,'g',NO,FL,'in_baiyun',{via:[BY],obj:'からっぽの町を守りに、川口へもどる'});
// 第35話 持ち上がる海
sc(35,1,FL,'冷たい水の船着き場',{nm:'川口の町',obj:'川口の町へ'}); bt(35,2,FL,{tod:'evening'}); sc(35,3,FL);
// 第36話 つないだ船
sc(36,1,FL); pz(36,'q1',FL); sc(36,3,FL); bt(36,2,FL,{tod:'morning'}); sc(36,4,FL);   // 並びに注意: 暗号と夜の場面(3)が勝負(2)より先
// 第37話 かさの人
sc(37,1,FL,'川岸の砂地',{obj:'川岸の砂地へ'}); bt(37,2,FL); sc(37,3,FL);
// 第38話 星のない夜
sc(38,1,FL); sc(38,2,FL,'古い線路の駅',{nm:'がけの上',obj:'がけの上へ'}); sc(38,3,FL); sc(38,4,FL,'冷たい水の船着き場',{nm:'船着き場',obj:'船着き場へ'}); sc(38,5,FL);
// 第39話 黄色い空
sc(39,1,FL,'古い線路の駅',{nm:'旗の前',obj:'がけの下の、旗の前へ'}); bt(39,2,FL); sc(39,3,FL,'渡し板',{nm:'川岸',obj:'川岸へ'}); bt(39,4,FL); sc(39,5,FL);
// 第40話 朝までの話
sc(40,1,FL); sc(40,2,FL); sc(40,3,FL); sc(40,4,FL); sc(40,5,FL); sc(40,6,FL); pz(40,'q1',FL); sc(40,7,FL);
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
function cnFill(f){ let last=-1; CN_STEPS.forEach((s,i)=>{ if(f[s.id]) last=i; }); for(let i=0;i<last;i++){ const s=CN_STEPS[i]; if(!f[s.id]&&(s.kind==='go'||s.kind==='tp'||s.kind==='kiki')) f[s.id]=1; } }   // あとから足した「地図を移る」段は、先の段が済んでいれば済みにする(途中のセーブを前へ戻さない)
function cnCur(){ const f=GF(); if(!cnOn()) return null; for(const s of CN_STEPS) if(!f[s.id]) return s; return null; }
function cnHere(s){ if(!s) return false; if(s.kind==='go'&&!s.auto) return MAP===s.to; if(s.map!==MAP) return false; if(s.kind==='kiki') return cnKkNum(s)>=s.need&&!TALK; if(s.near) return Math.hypot(HERO.x-s.near[0],HERO.z-s.near[1])<s.near[2]; if(!s.at||s.at==='*') return true; return (Array.isArray(s.at)?s.at:[s.at]).includes(AREA); }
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
async function cnStep(s){ const f=GF(); try{ if(s.key&&s.kind==='scene') cnPreArt(s.key); }catch(e){} await cnPwStep(s); if(!f.cn40Mig) f.cn40Mig=1; if(!f.cn41Mig) f.cn41Mig=1; if(f.cn41Give){ const n=+f.cn41Give; delete f.cn41Give; for(const [e,m] of [[3,2072],[6,2073],[7,1040],[7,2036],[8,2079],[15,1063],[15,2082],[18,2083],[19,1073],[27,2085],[29,2004],[29,2087],[33,2086],[39,2074]]) if(e<=n) cnJoin(m,true); }   /* 前の版から引きついだ人: とばした話で仲間になる子と融合を受け取る */   // 40話版で始めた印(古いセーブの移しかえ cnMigrate をかけない)
  if(s.todE&&s.kind!=='go'&&TODN!==s.todE&&TOD[s.todE]) setTime(s.todE,true);
  if(s.kind==='scene'){ await cnScene(s.key,s); }
  else if(s.kind==='go'){ if(MAP!==s.to){ if(!s.auto) return false; await goMap(s.to,s.toAt); if(MAP!==s.to) return false; } if(s.tod&&TOD[s.tod]) setTime(s.tod,true); }   // 2026-12-20 歩いて着いた時に済みにする(auto の段だけ前のようにすぐ移る)
  else if(s.kind==='tp'){ await cnTp(s.x,s.z,s.yaw); }
  else if(s.kind==='fn'){ if((await s.f())===false){ saveGame(); return false; } }   /* 2026-12-28 暗号をまちがえて戻された時(虎の顔)は、段を済みにしない */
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
function cnPreArt(key){ const i=CN_STEPS.findIndex(t=>t.key===key); const K=[key,key+'w',key+'l']; for(let j=i+1;j<i+3&&j<CN_STEPS.length;j++) if(CN_STEPS[j].key) K.push(CN_STEPS[j].key); for(const k of K) for(const a of cnArt(k).slice(0,3)) bgLoad(a.use||a.k,1); }   // 次の場面の絵を先に読む
async function cnFight(s){ const F=cnFNow(s); cnPreArt(s.key);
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
async function cnInbLeft(key){ delete CN_INB_T[key]; }   // 2026-12-28 オーナー「セリフが全然絵とあってない」: 勝負が早く終わって出なかった戦い中の台詞は、終わったあとに流さない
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
  cn_front:['cn_fossil','cn_bamboo','cn_kunlun','cn_capital'], cn_kunlun:['cn_front','cn_pillars'], cn_pillars:['cn_kunlun','cn_pass'], cn_pass:['cn_pillars','cn_gorges'], cn_gorges:['cn_pass','cn_outer','cn_north','cn_volcano','cn_capital'], cn_capital:['cn_gorges','cn_front'],   /* 2026-12-28 雪の山は成都のとなりではない(剣門関の谷の北の奥)。成都の西門 ↔ 剣門関の谷の東の切り通し */ cn_outer:['cn_gorges','cn_sea','cn_factory','cn_wall'], cn_sea:['cn_outer','cn_factory'],
  cn_factory:['cn_outer','cn_karst'], cn_karst:['cn_factory','cn_fleet'], cn_north:['cn_gorges','cn_baiyun','cn_volcano'], cn_baiyun:['cn_north','cn_fleet'], cn_fleet:['cn_baiyun','cn_karst'], cn_wall:['cn_outer']};
// ---- 画面の向き(2026-12-30 オーナー「南へとか行ってるのに左に行くのは違和感ある」): 話ごとに、その地図へ入った時の画面の向きを決める(0=北が上 1=東が下 2=南が上 3=西が下。CN_VIEW[話][地図])。
//  雲南・南の城・平原=下 / 剣門関・雪の山=上 / 上海=右。12/24 の「出た向きのまま次の地図へ入る」も守る組み合わせを計算で選んだ。表に無い時は前の決まり(出た向き)
const CN_VIEW={1:{cn_bamboo:1,cn_border:2,cn_oasis:2},4:{cn_plateau:3},6:{cn_deepwood:3},7:{cn_thunder:0},8:{cn_lake:0,cn_fossil:0},9:{cn_front:0},11:{cn_bamboo:1},12:{cn_front:0},13:{cn_fossil:0,cn_lake:0,cn_thunder:0,cn_volcano:0},16:{cn_gorges:2,cn_capital:0},19:{cn_front:0,cn_bamboo:1},22:{cn_front:0,cn_kunlun:0},24:{cn_pillars:1,cn_pass:1,cn_gorges:0,cn_outer:2,cn_sea:0},27:{cn_factory:0,cn_karst:1},30:{cn_baiyun:0},34:{cn_north:0},35:{cn_baiyun:0,cn_fleet:3}};
function cnViewOf(m){ const s=cnOn()?cnCur():null; if(!s||(SAVE&&SAVE.flags&&SAVE.flags.c40_40)) return null; let q=null; for(const e in CN_VIEW) if(+e<=s.ep&&CN_VIEW[e][m]!=null) q=CN_VIEW[e][m]; return q; }
{ const _vq=viewQSet; viewQSet=function(to,at){ _vq(to,at); try{ const q=cnViewOf(to); if(q!=null&&SAVE&&SAVE.viewQ) SAVE.viewQ[to]=q; }catch(e){} };
  const _cq=camQ; camQ=function(){ const q=_cq(); if(q!=null) return q; try{ return (typeof D!=='undefined'&&D&&String(MAP).startsWith('cn_')&&!(SAVE&&SAVE.viewFlip&&SAVE.viewFlip[MAP]))?cnViewOf(MAP):null; }catch(e){ return null; } }; }
const CN_SIDEMAP=['cn_volcano'];   // 寄り道でも入れる地図(出口に旗なし・物語がよそで進んでいる時に入っても物語の地図へ戻されない)。2026-12-28 から 13〜15話の地図でもある
const CN_NOTHRU=['cn_volcano','cn_capital'];   // 道すじさがし(cnRoute)が通りぬけない地図(雷の岩場→火山→北の荒野・剣門関の谷→成都→ダム の近道を道すじにしない)。通る話は go の via で道すじを決める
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
  if(s.kind==='kiki'){ const n=cnKkLeft(s)[0]; return n?{x:n.x,z:n.z,t:n.o.n,kiki:1}:null; }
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
function cnRobo(){ const c0=CUR, B=new Builder(); CUR={B,cols:[],dyn:[],extra:[]}; const W=0xf1efea, N=0x26335f, K=0x1b1d24, G=0x8d93a0;   // 2026-12-27 オーナー「ロボットの絵も昔の絵になってる」: 公安仕様 H-80(白いまるい大きな体・紺の板・黒い顔・頭の横に青と赤の灯り・市松の帯)。前の黒い体と金のふちはやめた
  const chk=(x,y,z,w,n)=>{ for(let i=0;i<n;i++) for(let k=0;k<2;k++) P_(rbox(w/n*0.96,0.045,0.02,0.004,1),(i+k)&1?N:W,T(x-w/2+w/n*(i+0.5),y+k*0.046,z)); };
  P_(rbox(1.06,0.74,0.72,0.26,3),W,T(0,1.66,0)); P_(rbox(0.7,0.2,0.1,0.05,2),N,T(0,1.93,0.33)); P_(rbox(0.4,0.12,0.06,0.03,1),W,T(0,1.76,0.36)); chk(0,1.5,0.365,0.62,10); P_(rbox(0.74,0.36,0.1,0.06,2),N,T(0,1.72,-0.35)); P_(rbox(0.62,0.3,0.5,0.12,2),K,T(0,1.24,0)); P_(rbox(0.7,0.24,0.56,0.1,2),W,T(0,1.08,0)); P_(rbox(0.22,0.16,0.08,0.03,1),N,T(0,1.08,0.28));
  P_(rbox(0.3,0.14,0.3,0.05,1),K,T(0,2.06,0.02)); P_(sph(0.23,16,12),W,T(0,2.26,0)); P_(rbox(0.38,0.24,0.2,0.09,3),K,T(0,2.25,0.13));
  for(const s of [-1,1]){ B.add(sph(0.06,8,6),MAT.glow,T(s*0.235,2.28,0.02),{col:s<0?0xff4a30:0x2f8cff});
    P_(sph(0.31,14,10),W,T(s*0.7,1.82,0)); P_(sph(0.16,10,8),N,T(s*0.9,1.84,0.02)); P_(cyl(0.12,0.12,0.26,10),K,T(s*0.78,1.5,0)); P_(rbox(0.36,0.5,0.4,0.15,3),W,T(s*0.82,1.18,0.05)); chk(s*0.82,1.24,0.26,0.24,4); P_(rbox(0.2,0.2,0.06,0.04,1),N,T(s*0.82,1.06,0.25)); P_(rbox(0.26,0.24,0.28,0.09,2),K,T(s*0.82,0.82,0.08));
    P_(rbox(0.38,0.42,0.42,0.15,3),W,T(s*0.29,0.84,0)); P_(rbox(0.2,0.24,0.06,0.05,1),N,T(s*0.31,0.86,0.21)); P_(sph(0.15,10,8),K,T(s*0.3,0.6,0.04)); P_(rbox(0.38,0.42,0.42,0.13,3),W,T(s*0.31,0.36,0)); P_(rbox(0.16,0.1,0.05,0.03,1),N,T(s*0.31,0.4,0.21)); P_(rbox(0.42,0.18,0.56,0.07,2),N,T(s*0.31,0.09,0.06)); P_(rbox(0.36,0.05,0.44,0.02,1),G,T(s*0.31,0.19,0.03)); }
  CUR=c0; const g=new THREE.Group(); B.build(g); return g; }
function cnCastWant(){ const s=cnOn()?cnCur():null; if(!s||!MAP||!MAP.startsWith('cn_')) return null; const i0=CN_STEPS.indexOf(s); if(s.kind==='go'&&s.to!==MAP&&s.map===MAP){ for(let j=i0-1;j>=0&&CN_STEPS[j].ep===s.ep-1||(j>=0&&CN_STEPS[j].ep===s.ep);j--){ const t=CN_STEPS[j]; if(t.map!==MAP) break; if(t.kind==='battle') return {key:'after_'+t.id,s:t,calm:1}; } return null; }
  let at=null; for(let j=i0;j<CN_STEPS.length;j++){ const t=CN_STEPS[j]; if(t.ep!==s.ep) break; if(t.kind==='go'){ if(t.to===MAP&&j===i0) continue; break; } if(t.map!==MAP) break; if(t.at&&t.at!=='*'){ const a1=Array.isArray(t.at)?t.at[0]:t.at; if(!at) at=a1; else if(a1!==at&&cnGbMap()) return null; }   /* 2026-12-28 北の城: 勝負の場所が 今の行き先より先(べつの場所)の時は、まだ立たせない(庭に門の番人が立っていた) */ if(!at&&t.near) at=t.near; if(t.kind==='battle') return (t.nocast&&j>i0&&!GF()[CN_STEPS[j-1].id])?null:{key:t.id,s:t,at}; }   /* nocast=前の場面が終わるまで立たせない(床の下から出てくる門の番人) */
  for(let j=i0-1;j>=0;j--){ const t=CN_STEPS[j]; if(t.ep!==s.ep||t.map!==MAP) break; if(t.kind==='battle') return {key:'after_'+t.id,s:t,calm:1}; }
  return null; }
function cnCastClear(){ for(const a of CN_CAST.L){ cnCastKill(a); } CN_CAST={key:null,map:MAP,L:[]}; }
function cnCastKill(a){ if(a.m){ a.m.dead=true; if(a.m.inst){ if(a.m.inst.root.parent) scene.remove(a.m.inst.root); skFree(a.m.inst.root); } const i=MONS.indexOf(a.m); if(i>=0) MONS.splice(i,1); a.m=null; }
  if(a.n){ a.n.dead=true; scene.remove(a.n.g); skFree(a.n.g); a.n.lbl.remove(); if(a.n.rig){ const i=C3.indexOf(a.n.rig); if(i>=0) C3.splice(i,1); } const i=NPCS.indexOf(a.n); if(i>=0) NPCS.splice(i,1); a.n=null; }
  if(a.g){ scene.remove(a.g); a.g=null; } }
// 勝負の隊 → 立たせる物 [横,奥](前の列から)
function cnCastList(w){ const F=cnFNow(w.s)||w.s.F, L=[]; if(!F) return L; const ids=F.anc?[F.anc.mid].concat((F.anc.minions||[]).slice(0,2)):F.foe.party.map(x=>+(x.mid||x)); const man=!F.anc&&CN_MAN[F.foe.n], wild=!F.anc&&w.s.ep<=8;   // 勝負のあとも残るのは 野生の恐竜だけ(四神などは去る)
  if(w.calm&&!wild) return L; const h0=cnHgt(ids[0]);
  const sm=!F.anc&&!man&&MONS.find(m=>m.o&&m.o.stand&&+m.o.id===ids[0]);   /* 2026-12-28 地図に立っている子(雪の山のフロストディア・ヒョウガイア)が頭の勝負: 頭はもう一体出さず、取り巻きをその子の前に */
  if(sm){ const a0=(sm.o.rot||0)*DEG+Math.PI; ids.slice(1,5).forEach((id,i)=>{ const h=cnHgt(id), a=a0+(i-1.5)*0.62, d=sm.o.h*0.9+2.2+(i%2)*1.2;   /* 取り巻きは、立っている子のうしろ(道の反対がわ=rot の逆)に */ L.push({id,h,fx:sm.x+Math.sin(a)*d,fz:sm.z+Math.cos(a)*d}); }); return L; }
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
  cn_outer:'上海の町はずれ',cn_bund:'上海の町',cn_sea:'上海の港',cn_factory:'工場の森',cn_karst:'江南の岩山',cn_north:'華北の平原',cn_baiyun:'華北の要塞',cn_fleet:'赤いがけの川',cn_wall:'海のかべの上',cn_capital:'成都の城'};
// 2026-12-27 新しい話に合わせて、地図を開いた時に名前と人を直す(regions の json は変えない)
const CN_AREAJ={'禁区への切り通し':'森への切り通し','毒の泥の池':'泥の池','研究所の跡':'霧の湖','崩れた研究所':'くずれた建物','ジュリアの屋敷の中庭':'岩山の中庭','ワンの本陣':'かべの西','かまきり拳の道場':'道場','白雲の鉱山':'華北の要塞','鉱山の事務所':'要塞の小屋','巨大な穴':'大きな穴','グリザウルスの谷':'王の谷','前線の谷':'剣門関の谷','都の通り':'城の通り','宮殿':'城の奥','海門の港':'上海の港','南嶺':'江南の岩山','北の荒野':'華北の平原','北辰便の倉':'華北の倉','海門・壁の内の町':'上海の町','海門・壁の外の町':'上海の町はずれ','海門・防潮堤の上':'海のかべの上','南嶺・無人の工場の森':'工場の森','南嶺・冷たい水の池':'江南の岩山','艦隊の海':'赤いがけの川','凍った山道':'雪の山'};
// ---- ワンの部下(2026-12-31 オーナー「ヴィンセントの部下が少な過ぎるからもっといるよ」): ハリソン・マーカス・マックス(立ち絵 v3/portraits。顔は1つなので どの表情も同じ絵)
WHO.jonathan='エドガー';   // 2026-12-31 オーナー「女っぽい名前やから変えて」
{ const F6=['normal','smile','surprised','serious','sad','angry']; for(const [k,n,z] of [['harrison','ハリソン',[35,25]],['marcus','マーカス',[29,23]],['max','マックス',[36,28]]]){ WHO[k]=n; FACES[k]=F6; PSZ[k]=z; PVER[k]='20261231'; } }
// ---- 町を歩く人型ロボット(2026-12-30 オーナー「街に人が全くいない。街には人型ロボットが歩いてるでも良いが」「3Dで作らなあかんな」) ----
//  兵士の H-80(cnRobo)とは別の、丸くて小さい町用。国ごとに色(江南=青・成漢=緑・華北=紺と赤)、役目ごとに持ち物(荷物・ほうき・店番のおぼん・麦わら帽とかご)。手足を動かして道を歩く。npcs と同じ仕組みに乗せる(m:'robo:国:役目')
const CN_TR_COL={kou:[0xf4f6f8,0x2f6fd0,0x9fc4f2],sei:[0xf6efdd,0x2f8f4e,0xbfe08a],hoku:[0xe9ebf0,0x26335f,0xc8342c]};
const CN_TR_G={};
function cnTownRobo(nat,job){ const [W,A,L]=CN_TR_COL[nat]||CN_TR_COL.kou, K=0x1b1d24, G=0x9aa3b2, key=nat+job; let S=CN_TR_G[key];
  if(!S){ const part=f=>{ const c0=CUR, B=new Builder(); CUR={B,cols:[],dyn:[],extra:[]}; try{ f(B); }finally{ CUR=c0; }   /* 地図の区画を作っている途中でもよばれるので、作りかけの CUR を必ずもどす */ const g=new THREE.Group(); B.build(g); return g; }; S=CN_TR_G[key]={
    body:part(B=>{ P_(rbox(0.46,0.46,0.34,0.15,4),W,T(0,0.2,0)); P_(rbox(0.3,0.1,0.05,0.025,2),A,T(0,0.3,0.165)); P_(sph(0.045,10,8),L,T(0,0.17,0.172)); P_(rbox(0.36,0.16,0.28,0.07,3),K,T(0,-0.03,0)); P_(rbox(0.4,0.13,0.31,0.06,3),A,T(0,-0.1,0)); P_(cyl(0.07,0.08,0.09,12),G,T(0,0.46,0)); P_(rbox(0.3,0.28,0.12,0.05,2),A,T(0,0.22,-0.19));
      if(job==='shop'){ P_(rbox(0.36,0.46,0.03,0.015,1),0xfff6e2,T(0,-0.02,0.185)); P_(rbox(0.2,0.12,0.02,0.01,1),A,T(0,-0.06,0.205)); }
      if(job==='farm'){ P_(cyl(0.2,0.15,0.3,14),0xc89a58,T(0,0.22,-0.31)); P_(cyl(0.21,0.21,0.04,14),0xa87a3e,T(0,0.36,-0.31)); for(let i=0;i<5;i++) P_(sph(0.075,8,6),i%2?0x7fb84a:0xe08a3a,T(Math.cos(i*1.26)*0.1,0.41,-0.31+Math.sin(i*1.26)*0.1)); } }),
    head:part(B=>{ P_(rbox(0.44,0.38,0.38,0.17,5),W,T(0,0.2,0)); P_(rbox(0.36,0.23,0.08,0.09,4),K,T(0,0.19,0.165)); for(const s of [-1,1]){ B.add(sph(0.042,10,8),MAT.glow,T(s*0.085,0.2,0.2,0,1,1.35,0.5),{col:0x8fe9ff}); P_(cyl(0.075,0.075,0.05,14),A,T(s*0.225,0.2,0,0,1,1,1,0,Math.PI/2)); }
      if(job==='farm'){ P_(cyl(0.4,0.4,0.03,20),0xe6cc8a,T(0,0.36,0)); P_(sph(0.2,14,8,0,Math.PI*2,0,Math.PI/2),0xe6cc8a,T(0,0.36,0)); P_(cyl(0.205,0.205,0.045,16),A,T(0,0.39,0)); }
      else if(job==='shop'){ P_(sph(0.2,14,8,0,Math.PI*2,0,Math.PI/2),0xfff6e2,T(0,0.32,-0.01,0,1.05,0.7,1.05)); P_(cyl(0.228,0.232,0.05,20),A,T(0,0.345,-0.01)); }
      else { P_(cyl(0.012,0.012,0.13,6),G,T(0,0.44,0)); B.add(sph(0.032,8,6),MAT.glow,T(0,0.52,0),{col:nat==='hoku'?0xff6a4a:0xffe28a}); } }),
    arm:part(B=>{ P_(sph(0.085,12,8),A,T(0,0,0)); P_(cyl(0.05,0.055,0.2,10),K,T(0,-0.12,0)); P_(rbox(0.13,0.22,0.14,0.055,3),W,T(0,-0.27,0.005)); P_(sph(0.07,10,8),K,T(0,-0.41,0.01)); }),
    leg:part(B=>{ P_(sph(0.08,10,8),K,T(0,0,0)); P_(rbox(0.16,0.2,0.17,0.06,3),W,T(0,-0.12,0)); P_(rbox(0.17,0.2,0.18,0.06,3),W,T(0,-0.33,0)); P_(sph(0.06,8,6),K,T(0,-0.225,0.03)); P_(rbox(0.2,0.11,0.3,0.05,3),A,T(0,-0.455,0.04)); }),
    prop:part(B=>{ if(job==='carry'){ P_(rbox(0.46,0.34,0.36,0.03,2),0xd2a568,T(0,0.14,0.42)); P_(rbox(0.47,0.05,0.37,0.01,1),0xf2e3c0,T(0,0.16,0.42)); P_(rbox(0.3,0.2,0.26,0.02,1),0xe8c48a,T(0.03,0.41,0.42)); }
      if(job==='shop'){ P_(cyl(0.2,0.2,0.025,18),0x8a5a34,T(0,0.12,0.44)); for(const [x,z] of [[-0.08,0.4],[0.08,0.4],[0,0.52]]) P_(sph(0.065,10,8),0xfffaf0,T(x,0.17,z,0,1,0.8,1)); }
      if(job==='sweep'){ P_(cyl(0.018,0.018,1.0,8),0xb98a52,T(0.2,0.02,0.4,0,1,1,1,-0.22,0)); P_(cyl(0.04,0.14,0.22,10),0xe0c070,T(0.2,-0.54,0.52,0,1,1,1,-0.22,0)); } }) }; }
  const root=new THREE.Group(), up=new THREE.Group(), q=(g,x,y,z,p)=>{ const c=g.clone(); c.position.set(x,y,z); (p||up).add(c); return c; }; root.add(up); up.position.y=0.66;
  const o={root,up,body:q(S.body,0,0,0),head:q(S.head,0,0.44,0),aL:q(S.arm,-0.3,0.33,0),aR:q(S.arm,0.3,0.33,0),lL:q(S.leg,-0.115,0.51,0,root),lR:q(S.leg,0.115,0.51,0,root),prop:q(S.prop,0,0,0)}; const hold=job==='carry'||job==='shop', sw=job==='sweep';
  if(hold){ o.aL.rotation.set(-1.25,0,0.1); o.aR.rotation.set(-1.25,0,-0.1); } else if(sw){ o.aL.rotation.set(-1.15,0.55,0.35); o.aR.rotation.set(-1.0,0.1,0.05); }
  let ph=Math.random()*6, k=0, look=null; const hd=o.head;
  return {wrap:root,v3:true,acts:{},hv:{ play(){}, cur:()=>'Idle', speed:{}, lookAt(p){ look=p?p.clone():null; }, update(dt,spd){ k+=((spd?1:0)-k)*Math.min(1,dt*8); ph+=dt*(2.2+k*5.4); const s=Math.sin(ph)*k;
    o.lL.rotation.x=s*0.62; o.lR.rotation.x=-s*0.62; up.position.y=0.66+Math.abs(Math.cos(ph))*0.03*k+Math.sin(ph*0.9)*0.006*(1-k); up.rotation.z=s*0.035; if(!hold&&!sw){ o.aL.rotation.x=-s*0.6; o.aR.rotation.x=s*0.6; o.aL.rotation.z=-0.1; o.aR.rotation.z=0.1; if(k<0.2&&look){ o.aR.rotation.x=-2.5; o.aR.rotation.z=0.35+Math.sin(ph*3)*0.3; } } if(sw&&k<0.5){ o.prop.rotation.y=Math.sin(ph*1.2)*0.35; o.aL.rotation.y=0.55+Math.sin(ph*1.2)*0.2; o.aR.rotation.y=0.1+Math.sin(ph*1.2)*0.2; }
    hd.rotation.z=Math.sin(ph*0.5)*0.05*(1-k); hd.rotation.y+=((look?0:Math.sin(ph*0.31)*0.4*(1-k))-hd.rotation.y)*Math.min(1,dt*4); hd.rotation.x=look?0.1:0; } }}; }
//  [役目, 道([x,z,止まる秒]…), ことば]
const CN_TOWN={
  cn_bamboo:['sei',[['farm',[[-38,0],[-8,0],[-8,2],[-38,2,4]],'お茶、いいかおりに、そだっています。'],['carry',[[-1,-32],[-1,-10],[1,-10],[1,-32,3]],'お米を、道場へ、はこびます。'],['sweep',[[-7,7,5],[9,7,5]],'落ち葉は、もうすこしで、おわりです。'],['walk',[[-7.5,9],[2,9],[2,11],[-7.5,11,3]],'おかえりなさい。']]],
  cn_capital:['sei',[['walk',[[-41,0],[-18,0],[-18,2],[-41,2,3]],'成漢の都へ、ようこそ。'],['carry',[[18,0],[41,0],[41,2],[18,2,3]],'お城へ、とどける荷物です。'],['shop',[[-50,21,4],[-34,21,4]],'まんじゅう、ふかしたてです。'],['sweep',[[31,-28,4],[31,27,4]],'石だたみを、ぴかぴかにします。'],['farm',[[0,16],[0,34],[2,34],[2,16,3]],'畑のやさいを、市場へ、はこびます。'],['walk',[[26,21,3],[44,21,3]],'お城は、北のほうです。']]],
  cn_bund:['kou',[['shop',[[-24,5,5],[-10,5,5]],'小籠包、あつあつです。おひとつ、どうぞ。'],['carry',[[-66,4],[11,4],[11,6],[-66,6,2]],'船の荷物を、店の通りへ、はこびます。'],['walk',[[36,-8],[36,31],[38,31],[38,-8,3]],'川の風が、きもちいいですね。'],['sweep',[[-17,-15,4],[11,-15,4]],'きょうも、町は、ぴかぴかです。'],['walk',[[-5,8],[-5,26],[-3,26],[-3,8,3]],'江南へ、ようこそ。'],['carry',[[-52.6,26],[-52.6,52],[-51,52],[-51,26,3]],'重いものは、おまかせください。'],['shop',[[0,34,5],[11,34,5]],'お茶は、いかがですか。']]],
  cn_outer:['kou',[['carry',[[20,-24],[20,18],[22,18],[22,-24,3]],'貨物の駅へ、はこびます。'],['walk',[[-30,-20],[8,-20],[8,-18],[-30,-18,3]],'上海の町は、門のむこうです。'],['sweep',[[28,-5,4],[48,-5,4]],'海の砂は、すぐ、たまります。'],['shop',[[-20,-5,5],[-6,-5,5]],'焼きたての、もちです。'],['walk',[[30,-21,3],[54,-21,3]],'船は、港から、出ています。']]],
  cn_sea:['kou',[['carry',[[-28,52],[-8,52],[-8,54],[-28,54,3]],'船につむ、荷物です。'],['walk',[[2,46,3],[2,58,3]],'足もとに、気をつけてください。'],['sweep',[[10,54,4],[24,54,4]],'港を、そうじしています。'],['shop',[[-20,54,6],[-14,54,6]],'海の町の、焼きイカです。']]],
  cn_factory:['kou',[['carry',[[0,-70],[0,-8],[2,-8],[2,-70,2]],'部品を、はこびます。'],['carry',[[-54,0],[-26,0],[-26,2],[-54,2,2]],'この森の工場は、夜も、動いています。'],['walk',[[0,10],[0,50],[2,50],[2,10,3]],'南の出口は、この先です。'],['sweep',[[20,2,4],[48,2,4]],'油を、ふいています。'],['walk',[[-48,-44,3],[-20,-44,3]],'みまわり中です。']]],
  cn_karst:['kou',[['walk',[[-52,27],[-24,27],[-24,29],[-52,29,3]],'江南の、いちばん南の町です。'],['shop',[[-43,20,5],[-43,26,5]],'冷たい水は、いかがですか。'],['farm',[[-43,22,4],[-43,38,4]],'くだものを、とってきました。']]],
  cn_gorges:['sei',[['walk',[[-50,-1],[-10,-1],[-10,0.8],[-50,0.8,3]],'川の水は、きょうも、きれいです。'],['carry',[[10,-1],[34,-1],[34,0.8],[10,0.8,3]],'駅へ、はこびます。']]],
  cn_baiyun:['hoku',[['carry',[[40,52],[72,52],[72,54],[40,54,3]],'要塞へ、荷物を、はこびます。'],['sweep',[[4,55,4],[14,55,4]],'雪を、かいています。']]] };
function cnTownNpcs(id){ const T=CN_TOWN[id]; if(!T) return []; return T[1].map(([job,path,line],i)=>({n:({carry:'荷物ロボ',shop:'店番ロボ',sweep:'そうじロボ',farm:'畑ロボ',walk:'案内ロボ'})[job],m:'robo:'+T[0]+':'+job,h:1.5,x:path[0][0],z:path[0][1],rot:0,line:line,robo:line,night:1,path})); }
{ const _nl=npcLoad; npcLoad=function(n){ if(!String(n.o.m).startsWith('robo:')) return _nl(n); n.want=true; const p=n.o.m.split(':'); n.rig=cnTownRobo(p[1],p[2]); n.g.add(n.rig.wrap); }; const _nt=npcTip; npcTip=function(n){ return n&&n.o&&n.o.robo?n.o.robo:_nt(n); }; }
// ---- 町の人とロボットの話(2026-12-31 オーナー「三国に分かれてる経緯とか 物語の細かい設定とかも 戦った相手から聞いたり 街にいる人から聞いたりしてわかるように」「誰が敵とか悪とかじゃなく それぞれの正義をかけて三国が戦う」) ----
//  国ごと(sei=成漢 kou=江南 hoku=華北)に [話の始め, 話の終わり, ことば]。今の話に合う物だけを順に話す(先の事は出さない)。今ある国や地域の争いにつながる話は入れない
const CN_KUNI={cn_bamboo:'sei',cn_border:'sei',cn_front:'sei',cn_capital:'sei',cn_gorges:'sei',cn_kunlun:'sei',cn_pillars:'sei',cn_pass:'sei',cn_outer:'kou',cn_bund:'kou',cn_sea:'kou',cn_factory:'kou',cn_karst:'kou',cn_north:'hoku',cn_baiyun:'hoku'};
const CN_HANASHI={
 sei:[[1,41,'昔はね、中国は一つの大きな国だったんだよ。北の役人と、海ぞいの商売人のけんかが長くつづいて、分かれてしまったんだ。'],
  [1,41,'国が分かれた時、山の村のことは、だれも見てくれなかった。でも、山でレアアースがとれるようになって、三つ目の国、成漢になったのさ。'],
  [1,41,'あの棚田は、二十年かけて作ったんだ。初めの年は、大雨で、なえがぜんぶ流れてね。それでも、みんなで、また植えたよ。'],
  [1,41,'成漢は、みんなで話し合って決める国だよ。争いのない、平和な国にしたいんだ。時間は、かかるけどね。'],
  [9,15,'ドミニクのねらいは、うちの鉱山だよ。ロボットも空飛ぶ車も、あの石がないと作れない。世界中が、ほしがってるんだ。'],
  [13,18,'恐竜たちが、北の国境を見はってくれているんだってね。おかげで、よくねむれるよ。'],
  [16,24,'江南の市長が、謝りに来たんだってね。ゆるせない人もいるけど、わたしは、来ただけえらいと思うよ。'],
  [19,33,'ルーカスさんは、わかいころ、華北で役人をしていたんだよ。その時の友だちの話は、あまり、したがらないね。'],
  [30,41,'華北は、大きくなることばかり急いで、小さな村を、後回しにしたそうだよ。昔の、ここと同じだね。'],
  [41,41,'四川の水が、華北までとどくんだって。もっと早く、言ってくれたらよかったのにねえ。']],
 kou:[[1,41,'江南は、船と機械の商売で大きくなった国だよ。三つの国の中で、いちばん豊かなんだ。'],
  [1,41,'国が分かれる前は、かせいだお金を、ほとんど北に送っていたんだよ。それがいやで、べつの国になったんだ。'],
  [1,41,'豊かだと、かえってこわいのさ。今のくらしが変わるのがね。だから、よその国がこまっていても、見ないふりをしてしまった。'],
  [1,41,'この町のロボットは、みんな江南で作ったんだ。成漢の畑でも、華北の町でも、同じ仲間がはたらいているよ。'],
  [16,29,'海の大きなかげは、町を五つもおそったんだ。にげてきた人で、船着き場は、いっぱいだよ。'],
  [24,29,'ケインっていう人は、戦いを、陣取りゲームみたいに思ってるんだ。こっちは、町がかかってるのにね。'],
  [27,34,'市長さん、変わったね。前は、何も決められなかったのに。門を開けろって言った時は、びっくりしたよ。'],
  [24,41,'南の城の鳥は、大昔の戦争で、むりやり火を使わされたんだって。だから、だれにも起こせないように、かくしたそうだよ。'],
  [36,41,'華北の兵隊さんを、うちの救助船が助けたんだよ。話してみたら、ふつうの、やさしい若い人だったよ。'],
  [41,41,'今度は、うちの船が、華北の村へ水を運ぶんだ。船は、こういうことに使うのが、いちばんいいね。']],
 hoku:[[1,41,'華北は、三つの国で、いちばん強いんだ。大事なことは、上の人たちが、ぜんぶ決めてくれる。その方が、早いからね。'],
  [1,41,'都は、どんどん大きくなるけど、わたしの村は、後回しさ。言っても、しかたないけどね。'],
  [26,41,'ばらばらのままじゃ、中国は世界に負ける。一つになって強くなれば、最後は、みんなが豊かになるんだってさ。'],
  [26,36,'ドミニク様の町は、一回、人がいなくなったんだ。だから、鉱山を買って、町を作りなおしたのさ。声は大きいけど、腹のへった人には、だれにでも飯をくれるんだ。よその国の子どもにもね。'],
  [26,36,'「あの方」は、だれの名前も、ぜんぶおぼえているんだ。やさしい人だよ。……でも、だれも、さからえないんだ。'],
  [33,41,'ダムがこわれなくて、本当によかった。下の町には、わたしの家族がいたんだよ。'],
  [41,41,'もうすぐ、四川から水が来るんだって。子どもたちに、畑の作り方を教えなくちゃね。']] };
const CN_HANASHI_R={   // ロボットの話(ていねいな言葉・ロボットの目で見た事)
 sei:[[1,41,'昔、中国は一つの国でした。北の役人と、海ぞいの商売人のけんかがつづいて、分かれたのです。'],
  [1,41,'成漢は、三つの国で、いちばん新しい国です。山の鉱山でとれるレアアースで、村の人の仕事ができました。'],
  [1,41,'村の人は、大事なことを、みんなで話し合います。きのうは、朝まで話していました。'],
  [9,15,'わたしの体にも、鉱山のレアアースが入っています。ドミニクさんは、その石が、もっとほしいのです。'],
  [30,41,'成漢の人は、争いのない国を作りたいそうです。だから、だれかが怒っても、まず、話を聞きます。']],
 kou:[[1,41,'わたしは、江南で作られました。江南は、船と機械を作る、いちばん豊かな国です。'],
  [1,41,'江南は、お金持ちの大きな家が、いくつか集まって、動かしています。北へお金を送るのがいやで、べつの国になりました。'],
  [1,41,'江南の人は、今のくらしが変わるのを、こわがっています。だから、よその国を、助けられませんでした。'],
  [16,29,'海の大きなかげが、町を五つ、おそいました。にげてきた人に、毛布をくばっています。'],
  [24,41,'ケインさんは、港を取るのを、ゲームだと言います。でも、港の人は、泣いていました。ゲームでは、だれも泣きません。'],
  [24,41,'南の城の鳥は、大昔、むりやり戦争に使われました。だから、だれにも起こせないように、かくされたのです。'],
  [36,41,'川で助けた華北の人に、お茶を出しました。「ありがとう」の言い方は、どの国も、同じでした。']],
 hoku:[[1,41,'華北は、三つの国で、いちばん強い国です。何でも、上の人たちが決めます。わたしの仕事も、そうです。'],
  [26,41,'都は、きらきらしています。でも、遠い村の道は、こわれたままです。よその国の人には、言わないきまりです。……あ。'],
  [26,41,'国が一つになれば、もっと強く、もっと豊かになれます。華北の人は、そう信じて、戦っています。'],
  [26,36,'ドミニク様は、おなかのすいた人に、かならず、ごはんを出します。わたしにも、くれます。食べられません。'],
  [33,41,'ダムがこわれなくて、よかったです。下の町の人が、みんな、無事でした。']] };
function cnHanashi(n){ if(!n||!n.o||n.o.cast) return null; const k=CN_KUNI[MAP]; if(!k||typeof MAP!=='string') return null; const e=cnEpNow(), L=(n.o.robo?CN_HANASHI_R:CN_HANASHI)[k].filter(x=>e>=x[0]&&e<=x[1]).map(x=>x[2]); if(!L.length) return null;
  const i=Math.max(0,NPCS.indexOf(n)); n._hn=(n._hn||0)+1; if(n.o.robo&&n._hn%3===1) return n.o.robo; return L[(i*3+n._hn)%L.length]; }   // 人ごとに ちがう話から始まる
{ const _nt=npcTip; npcTip=function(n){ try{ if(cnOn()||(SAVE&&SAVE.flags&&SAVE.flags.c40_40)){ if(!(n._tk=(n._tk||0))&&!n.o.robo){ n._tk=1; const h=grHintLine(); if(h) return h; } const t=cnHanashi(n); if(t) return t; } }catch(e){} return _nt(n); }; }
// ---- 通行人と聞きこみ(2027-01-01 オーナー「通行人とか増やして、会話で入れきれなかった設定やストーリーの補完」「暗号の手がかりも通行人に聞き込みで分かるような仕掛け」) ----
//  地図ごとに [名前, 体, 高さ, x, z, 歩く道|0, 夜も出す, [[始めの話, 終わりの話, ことば, 手がかりの印|0]…]]。ことばは Gemini(元=C:/work/cn_naosi/gem/hito_kotoba.txt)。今の話に言う事がある人だけ出る
//  手がかりは SAVE.flags['ck_印'] に残り、暗号の窓の「聞いた話」で読み返せる(CN_PZ の kiki)。kk(話,段,地図,[印…],いくつ) の段は、その数だけ聞くまで先へ進まない。ほかの人は「だれが知っているか」を教える
const CN_HITO={
 cn_bamboo:[
  ["井戸ばたのおばさん","glb:folk3",1.55,-20,16,0,0,[[10,18,"ルーカスさんは村を一つずつ回って話を聞いてて、家に帰れないんだって。リュウくんがさみしそうで心配だよ。",0],[19,21,"江南の市長さんをゆるすか、村の話し合いは長くつづいたよ。でも、みんなで決めたことだからなっとくしたんだ。",0],[22,29,"雪の城へ行った子たち、さむくないかねえ。井戸に集まるたびに、村のみんなで心配してるんだよ。",0],[41,41,"リュウくんのお姉さんが帰ってきたよ。ルーカスさんも、やっと夕飯の時間に家にいるようになったんだって。",0]]],
  ["元役人のおじいさん","glb:folk4",1.55,-25,14,[[-25,14,4],[-20,14,4]],0,[[10,18,"ルーカスは若いころ、北の都で働いていたんだよ。「村は、それまで待てない」と言って、やめて帰ってきたんだ。",0],[19,35,"ルーカスには、北の都に今も忘れられない友だちがいるらしい。名前を聞いても、だまって空を見るだけなんだ。",0]]],
  ["村の女の子","glb:folk8",1.15,10,21,[[10,21,4],[10,27,4]],0,[[1,40,"リュウくんのお姉ちゃん、南の会社へ行ったまま国の線が閉じて帰れないの。髪をむすんでもらったの、うれしかったな。",0]]],
  ["鉱山ではたらく人","glb:folk2",1.66,-39,7,[[-39,7,4],[-32,7,4]],0,[[1,18,"石がとれるようになって、やっと村に仕事ができたんだ。ドミニクに取られたら、また村を出て行くしかないよ。",0],[19,40,"ドミニクの町も、むかし人がいなくなった鉱山の町なんだってな。気もちが分かるから、よけいにくやしいよ。",0]]]],
 cn_front:[
  ["見はりの若い人","glb:folk5",1.66,8,38,[[8,38,4],[8,30,4]],0,[[9,15,"あの華北の隊長さん、じつは四川の村の生まれなんだって。弟さんは今も、この近くに住んでるらしいよ。",0],[16,40,"恐竜たちが北の国境を見はってくれるようになってから、夜に来る人がいなくなったよ。おかげで助かってる。",0]]],
  ["荷物を運ぶ人","glb:folk2",1.66,-20,14,[[-20,14,4],[-12,14,4]],0,[[11,40,"荷物を運ぶときに見たけど、レオンって人は勝ってもよろこばないんだ。ずっと腕の通信機ばかり見てたよ。",0]]]],
 cn_capital:[
  ["庭師のおじさん","glb:folk4",1.66,-10,-20,0,0,[[16,40,"庭のそうじのついでに、石の虎の大きな口へ水を入れてみたことがあるんだ。でも、なんにも起きなかったよ。","c1"]]],
  ["門番の男の人","glb:folk7",1.7,13,-20,0,0,[[16,40,"まえに、石の虎の目をさわった人がいたんだ。そしたら、門がもっとかたくとじただけだったよ。","c2"]]],
  ["お茶の店のおばあさん","glb:folk9",1.5,-16,2,0,0,[[16,40,"子どものころ、おばあさんから聞いたよ。「あの石の虎は、赤い水のにおいで目をさます」ってね。","c3"]]],
  ["わらべ歌の女の子","glb:folk8",1.15,3,10,[[3,10,4],[8,10,4]],0,[[16,40,"「横に読んだら虎はねる、頭をたてに読めば起きる」って歌、おばあちゃんに教わったの。","c4"],[16,40,"「一匹ずつの声じゃ、石の虎はねたまま。二匹いっしょにほえたら、やっと目をさます」って歌もあるよ。","c5"]]],
  ["そうじの男の人","glb:folk2",1.64,26,2,[[26,2,4],[26,10,4]],0,[[16,40,"そうじしてて見つけた古い石の足あと、左のみぞは銅でびりびり、右は水でひんやりするって昔の人が言ってたよ。","c6"]]],
  ["役場の女の人","glb:folk1",1.58,-3,16,[[-3,16,4],[-3,22,4]],0,[[16,18,"江南の市長さんをゆるせる人と、ゆるせない人が、ちょうど半分ずつなの。どちらの話も、さいごまで聞いてるわ。",0]]],
  ["市場の商人","glb:folk0",1.68,-30,2,0,0,[[1,18,"国の線が閉じてから、海の塩や魚が高くなったよ。江南でも、四川の石が買えなくて工場が止まってるらしいね。",0],[19,19,"このあいだの夜、庭の門が光って、地面がゆれたんだよ。心配したけど、朝にはみんな元気にもどって来たな。",0],[20,40,"国の線が閉じてから、海の塩や魚が高くなったよ。江南でも、四川の石が買えなくて工場が止まってるらしいね。",0]]]],
 cn_gorges:[
  ["ダムの番のおじいさん","glb:folk4",1.55,10,23,[[10,23,4],[10,29,4]],0,[[1,18,"国が一つだったころは、上の村と下の村で水を分ける日を決めてたんだ。川の水には、国の線なんかないからね。",0],[19,40,"国が分かれてから、水を分ける約束のノートは棚にしまったままだよ。いつかまた、使える日が来るといいな。",0],[41,41,"水を分ける日を決めるノートを、また棚から出したよ。今度は、三つの国の字で書いてあるんだ。",0]]],
  ["貨物列車の運転手","glb:folk7",1.68,65,11,0,0,[[1,40,"国の線が閉じてから、列車はいつも線路の途中で引き返してるんだ。線路は、むこうまでつながっているのにね。",0]]]],
 cn_pass:[
  ["鉱山ではたらく女の人","glb:folk3",1.58,1,29,[[1,29,4],[1,37,4]],0,[[1,40,"ロボットにも空飛ぶ車にも、ここの石が少しずつ入ってるの。だから、どの国もずっとこの山を見てるのよ。",0]]]],
 cn_kunlun:[
  ["山の案内人","glb:folk2",1.68,-2,44,0,0,[[1,40,"馬のテリオンはね、人が選ぶんじゃないんだ。馬の方が乗せる人を選ぶんだよ。むりに乗ると走ってくれないよ。",0]]],
  ["山小屋の男の人","glb:folk4",1.68,-14,29,0,0,[[1,40,"冬にこの雪の山をこえる人なんていないよ。でもね、三つの国の線が、ここにだけは引かれていないんだ。",0]]]],
 cn_genbu:[
  ["古いそうじロボ","robo:hoku:sweep",1.5,-16,-112,[[-16,-112,4],[-6,-112,4]],1,[[20,21,"石の点は、ぜんぶたすと四十五個です。三つの列に、同じ数ずつ分けるしくみになっています。","g1"],[20,21,"この城には五十年間、だれも来ていません。国が一つだったころは、三つの所から人が来て雪かきをしました。",0]]],
  ["古い荷物ロボ","robo:hoku:carry",1.5,16,-116,0,1,[[20,21,"まん中の石は、点が五つです。むかし運んでいるときに落としたことがあるので、おぼえています。","g2"]]],
  ["古い案内ロボ","robo:hoku:walk",1.5,4,-108,0,1,[[20,21,"門の四つのかどに置く石は、どれも二で割れる数になっています。","g3"],[20,21,"南の低い空に、小さなひしゃくの形の星が見えます。星の数は六つです。北の大きなひしゃくは七つです。","g4"]]]],
 cn_outer:[
  ["にげてきたお父さん","glb:folk2",1.66,-9,-8,0,0,[[1,40,"海の大きなかげのせいで、ぼくたちの町に住めなくなってね。ここまで逃げたら、上海の人が毛布をくれたんだ。",0]]],
  ["工場ではたらく人","glb:folk0",1.68,30,7,[[30,7,4],[37,7,4]],0,[[1,40,"四川の石が来なくなって、工場の半分が止まったよ。国の線を閉じたのはこっちも同じだから、文句も言えないな。",0]]]],
 cn_sea:[
  ["水門の係の人","glb:folk7",1.68,8,47,0,0,[[24,26,"大きな水門は、市長が町を守るために閉めたんだ。でも、外に船がのこってるのが、ずっと気になっててね。",0]]],
  ["救助隊の若い人","glb:folk1",1.58,-10,52,0,0,[[24,40,"メイは九歳で海に流された時、ロボットがあきらめたのを知らないおじさんに助けられたんだ。だから救助隊に入ったんだよ。",0]]],
  ["市長の家の運転手","glb:folk4",1.6,16,48,[[16,48,4],[21,48,4]],0,[[24,40,"ショーンさまは、何でもできるお兄さんが火星へ行って急に市長になったんです。今も夜中まであかりがついてます。",0]]],
  ["華北からにげてきた人","glb:folk5",1.66,-4,62,0,0,[[24,40,"華北の隊長はね、何の合言葉にも、いつもだいてる相棒の名前を使うんだよ。部下はみんな知ってるんだ。","s5"]]],
  ["手紙を書いている男の子","glb:folk5",1.15,-18,47,0,0,[[24,40,"友だちに、ひみつの手紙を書いてるんだ。行のいちばん上の字だけを読むと、ひみつの言葉になるんだよ。","s6"],[41,41,"国の線が開いて、ひみつの手紙を書いてた友だちに、やっと会えたんだ！すごくうれしかったよ。",0]]]],
 cn_factory:[
  ["見まわりの女の人","glb:folk6",1.6,4,-56,[[4,-56,4],[4,-48,4]],0,[[1,40,"ここはロボットが働くから、人間は十人だけなの。機械の音でにぎやかなのに、話し相手がいなくてさみしいわ。",0]]]],
 cn_karst:[
  ["川の漁師","glb:folk2",1.66,-54,27,0,0,[[27,40,"最初の石の門には「門」の字があるんだ。門の中でしずかに耳をすました人だけ通れるって、おじいさんが言ってたよ。","n1"]]],
  ["灯ろう屋の女の人","glb:folk3",1.58,-39,29,0,0,[[27,28,"城の天井の字は、見上げても読めないんだって。昔の人は下を向いて読んだって、この町に言い伝えがあるのよ。","n2"],[29,41,"この前、空を大きな火の鳥が飛んだよ。昔、むりやり戦いに使われた鳥だから、自由に飛べてよかったね。",0]]],
  ["お寺のおばあさん","glb:folk9",1.5,-34,29,0,0,[[27,40,"お寺の古い話なんだけどね、城のいちばんおくの丸い部屋では、明かりをふやすほど鳥がにげるんだって。","n3"]]],
  ["石を運ぶ男の人","glb:folk5",1.68,-46,45,[[-46,45,4],[-39,45,4]],0,[[27,40,"むかし、南の城の門をむりにこわそうとした人がいてね。天井の石がくずれて、たいへんな目にあったらしいよ。",0]]],
  ["ジュリアの店の人","glb:folk0",1.58,-36,45,0,0,[[27,40,"ジュリア社長は二十二で社長になったんだ。初めて会う人には話し方がきついけど、ほんとは人見知りなだけさ。",0]]]],
 cn_baiyun:[
  ["夜の工事の人","glb:folk2",1.68,6,40,0,1,[[30,40,"下の町に家族がいる仲間がいてね。娘への手紙が上手なんだ。紙をたたむと、かくれた絵が出てくるんだよ。今ごろ、また書いてるのかな。","y1"]]],
  ["食堂のおばさん","glb:folk3",1.56,-9,48,0,1,[[30,40,"ドミニクさんはね、はらのへった人にはだれでも飯を出すんだよ。レオンの虎の分まで、うちの店で作らせたくらいさ。",0]]],
  ["門の若い兵隊","glb:folk7",1.68,18,28,0,1,[[30,33,"レオンさんは、お金じゃなく、子どもの薬のために戦ってるんだ。腕の通信機が鳴ると、試合の前でもすぐ外へ出るよ。",0]]]],
 cn_north:[
  ["村にのこったおじいさん","glb:folk4",1.55,4,42,0,0,[[1,40,"井戸がかれて、若い人はみんな都へ行ったよ。都へ手紙を出したけど、返事は「順番に」だけだったんだ。",0],[41,41,"うれしいことに、井戸に水がもどったよ。きのうは都から、若い人が三人も帰ってきたんだ。",0]]],
  ["水を運ぶ女の人","glb:folk3",1.58,-5,22,[[-5,22,4],[-5,13,4]],0,[[1,40,"となりの村の井戸まで、毎朝歩いて二時間かかるの。国どうしのけんかなんかより、あたしたちは水がほしいわ。",0]]]],
 cn_fleet:[
  ["船をなおす漁師","glb:folk2",1.66,20,-44,0,0,[[35,36,"町のみんなはにげたよ。でも、にげる人を運ぶ船がこわれたままじゃこまるから、おれはのこってなおしてるんだ。",0]]],
  ["わらの人形の男の子","glb:folk5",1.15,6,-60,0,0,[[35,36,"おじいちゃんたちと、わらの人形を作るのを手伝ったんだ。ちゃんと見ててね、顔はぼくがかいたんだよ！",0]]],
  ["華北の若い兵隊","glb:folk7",1.68,-19,-51,0,0,[[37,40,"負けたのに、救助隊の人が温かいお茶をくれたよ。じつは、おれの村も井戸がかれてるんだ。",0]]],
  ["石をかぞえるおじいさん","glb:folk4",1.55,-30,-58,0,0,[[37,40,"この川は四川の山から、華北のそばを通って江南の海へ出るんだ。ほら、川には国の線なんかないんだよ。",0]]]] };
const CN_HITO_L=(o,e)=>o.hito.filter(x=>e>=x[0]&&e<=x[1]);
function cnHitoNpcs(id){ return (CN_HITO[id]||[]).map(([n,m,h,x,z,path,night,L],i)=>Object.assign({n,m,h,x,z,rot:(i*137)%360,line:'',hito:L,night},path?{path}:{})); }
{ const _gs=grShown; grShown=function(o){ if(o&&o.hito){ if(!(cnOn()||(SAVE&&SAVE.flags&&SAVE.flags.c40_40))) return false; if(!CN_HITO_L(o,cnEpNow()).length) return false; } return _gs(o); }; }
const cnCkOf=n=>n&&n.o&&n.o.hito?CN_HITO_L(n.o,cnEpNow()).filter(x=>x[3]):[];
const cnKkLeft=s=>NPCS.filter(n=>npcShown(n)&&cnCkOf(n).some(x=>s.who.includes(x[3])&&!GF()['ck_'+x[3]])).sort((a,b)=>Math.hypot(a.x-HERO.x,a.z-HERO.z)-Math.hypot(b.x-HERO.x,b.z-HERO.z));
function cnDirTo(x,z){ const yw=camYawNow(), wx=x-HERO.x, wz=z-HERO.z, dx=wx*Math.cos(yw)-wz*Math.sin(yw), dz=wx*Math.sin(yw)+wz*Math.cos(yw); return Math.hypot(dx,dz)<7?'すぐそこ':Math.abs(dz)>=Math.abs(dx)?(dz<0?'奥の方':'手前の方'):(dx>0?'右の方':'左の方'); }
function cnKkSay(n,s){ const L=cnKkLeft(s).filter(m=>m!==n); if(!L.length) return ''; const m=L[0], d=cnDirTo(m.x,m.z); return n.o.robo||String(n.o.m).startsWith('robo:')?(m.o.n+'も、くわしいです。'+d+'に、います。'):(m.o.n+'にも聞いてごらん。'+d+'にいるよ。'); }
function cnHitoTip(n){ const s=cnOn()?cnCur():null, K=s&&s.kind==='kiki'&&s.map===MAP?s:null, f=GF(), e=cnEpNow();
  if(n.o.hito){ const L=CN_HITO_L(n.o,e); if(!L.length) return null; const w=K&&L.find(x=>x[3]&&K.who.includes(x[3])); n._hi=(n._hi==null?-1:n._hi)+1; const x=(w&&!f['ck_'+w[3]])?w:(L.find(x=>x[3]&&!f['ck_'+x[3]])||(w&&n._hi%2===0?w:L[n._hi%L.length]));
    if(x[3]&&!f['ck_'+x[3]]){ flag('ck_'+x[3]); saveGame(); objUpdate(); } return x[2]+(K&&cnKkNum(K)<K.need?cnKkSay(n,K):''); }
  if(K&&!n.o.cast&&cnKkNum(K)<K.need){ n._kk=(n._kk||0)+1; if(n._kk%2===1){ const t=cnKkSay(n,K); if(t) return t; } } return null; }
{ const _nt=npcTip; npcTip=function(n){ try{ const t=n&&n.o?cnHitoTip(n):null; if(t) return t; }catch(e){ console.warn('hito',e&&e.message); } return _nt(n); }; }
function cnKikiL(ids){ const f=SAVE&&SAVE.flags||{}, R=[]; for(const m in CN_HITO) for(const a of CN_HITO[m]) for(const x of a[7]) if(x[3]&&ids.includes(x[3])&&f['ck_'+x[3]]) R.push([a[0],x[2]]); return R; }   // 聞いた話=[だれ, ことば]
window.cnMapName=function(id,d){ if(!CN_MAPJ[id]||d._cn41) return; d._cn41=1; d.name=CN_MAPJ[id]; if(d.intro&&d.intro.n) d.intro.n=d.name;
  d.npcs=(d.npcs||[]).filter(n=>!/^(トマ|リュウの祖母|母親|鉱山の年寄り)$/.test(n.n)); for(const n of d.npcs) if(n.n==='西街の人') n.n='江南の人'; for(const n of d.npcs) if(n.c40) n.need=(n.n==='ルーカス'||n.n==='アーサー')?'c40_18':'c40_40';  d.npcs=d.npcs.concat(cnTownNpcs(id),cnHitoNpcs(id)); };
const cnAreaJ=n=>(MAP&&MAP.startsWith('cn_')&&CN_AREAJ[n])||n;

function cnObjText(f){ const s=cnCur(); if(!s) return null; if(CN_RETRY&&s.kind==='battle') return 'もう一度、勝負する';
  if(s.kind==='go'&&!s.auto&&!(s.ride&&MAP!==s.map)){ if(s.ride) return s.obj||(CN_MAPJ[s.to]+'へ'); const h=cnNextHop(MAP,s.to), t=s.obj||(CN_MAPJ[s.to]+'へ'); return (h&&h!==s.to)?(t+'（'+CN_MAPJ[h]+'を通って）'):t; }
  if(MAP!==s.map) return s.objAway||(CN_MAPJ[s.map]+'へ'); if(s.kind==='kiki') return s.obj+'（'+Math.min(s.need,cnKkNum(s))+'/'+s.need+'）'; return s.obj||''; }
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
  { const L={3:2072,5:2078,6:2073,7:2036,8:FREX,15:2082,18:BYAK,27:2085,29:2087,33:2086,39:2074}, fu=sv.prog.fusions=sv.prog.fusions||{}; for(const e in L) if((o.step?first.ep:ep)>+e) fu[L[e]]=1; }
  $('warp').classList.remove('on'); PAUSED=true; TESTMODE=false; SKEY=CN_JUMP_KEY; NOSAVE=true; testHud(); CN_RETRY=false;   // 読みこみが終わるまで記録しない(今の地図の場所で上書きされないように)
  try{ localStorage.setItem(CN_JUMP_KEY,JSON.stringify(sv)); }catch(e){}
  try{ await contGame(sv); } finally{ NOSAVE=false; } }

// ---- 勢力図(2026-12-30 オーナー「勢力図というか地図が新しい都市に行くたびに出ないと 誰が誰でどこのやつかわからない」「味方なのか敵なのか」) ----
//  新しい土地の話(CN_PW_EP)の頭で一度だけ出す(旗 pw_NN)。地図の窓の「勢力図」からいつでも見られる。先の事は出さない: 人は from の話から to の前の話まで
const CN_PW_EP=[1,10,13,20,24,28,30,34,38,40];
//  2026-12-30 オーナー: 敵・味方・中立とは書かない(ヤマトはどの国の人でもない)。攻められてから同盟を結ぶ。国名は 華北・成漢・江南(今ある国や地域の争いにつながる名前と説明は入れない)。 → 国は3つ・色は国の色・攻めている矢印と「同盟」の線
const CN_PW_C=[
  {id:'hoku',n:'華北',y0:'かほく',s:'北の都',k:'#c8342c',x:38,y:5.5,p:['0,0 100,0 100,27 78,31 66,24 55,30 38,29 22,18 0,16']},
  {id:'sei',n:'成漢',y0:'せいかん',s:'四川',k:'#2f8f4e',mw:60,x:25,y:33.5,p:['0,17 21,19 38,30 52,40 46,54 36,60 18,58 0,56']},
  {id:'kai',n:'江南',y0:'こうなん',s:'上海・広東',k:'#2f6fd0',mw:50,x:67,y:58,p:['62,33 78,32 100,29 90,34 80,42 94,46 98,51 80,58 82,64 92,66 98,76 88,82 78,84 82,92 58,97 36,95 12,98 0,94 0,84 22,74 36,62 50,60 56,52 60,42']} ];
//  c=今いる国 / k=生まれの国(ふちの色)
const CN_PW_P=[ {w:'dominic',c:'hoku',from:10,to:34}, {w:'leon',c:'hoku',from:10,to:34}, {w:'kane',c:'hoku',from:25}, {w:'wang',c:'hoku',from:38},
  {w:'lucas',c:'sei',from:1}, {w:'arthur',c:'sei',from:1}, {w:'noa',c:'sei',from:2,to:22}, {w:'noa',c:'hoku',from:22}, {w:'dominic',c:'sei',k:'hoku',from:34},
  {w:'shawn',c:'kai',from:17}, {w:'mei',c:'kai',from:17}, {w:'julian',c:'kai',from:25}, {w:'gary',c:'kai',from:25}, {w:'leon',c:'kai',k:'hoku',from:34} ];
//  矢印(攻めている) [始めの話,終わりの話,道]  / 同盟 [始めの話]
const CN_PW_ATK=[[1,40,'M50 38 Q46 44 45 53'],[17,40,'M84 40 Q80 58 78 80']], CN_PW_ALLY=17;
const CN_PW_AT=[[1,[['hero','elly','alek','hao'],19,65]],[20,[['elly','alek'],84,16.5],[['hero','hao'],19,65]],[24,[['hero','hao'],88,52],[['elly','alek'],84,16.5]],[28,[['hero','hao'],24,82],[['elly','alek'],84,16.5]],[30,[['hero','hao'],22,84],[['elly','alek'],84,16.5]],[31,[['hero','elly','alek','hao'],79,15.5]],[34,[['hero','elly','alek','hao'],19,65]]];
const cnPwLast=(L,ep)=>{ let r=L[0]; for(const q of L) if(q[0]<=ep) r=q; return r; };
const CN_PW_CSS='#cnPw{position:fixed;inset:0;z-index:28;background:#10192c;display:flex;align-items:center;justify-content:center;gap:14px;box-sizing:border-box;padding:calc(6px + env(safe-area-inset-top)) 6px calc(74px + env(safe-area-inset-bottom));color:#fff}'
+'#cnPw .m{position:relative;aspect-ratio:2/3;height:100%;max-width:100%;container-type:inline-size;border-radius:14px;overflow:hidden;background:url(intro/cn_power.webp) center/100% 100%;box-shadow:0 6px 24px rgba(0,0,0,.5)}@media (max-aspect-ratio:3/4){#cnPw .m{height:auto;width:100%}}'
+'#cnPw svg{position:absolute;inset:0;width:100%;height:100%}'
+'#cnPw .c{position:absolute;width:max-content;transform:translate(-50%,0);display:flex;flex-direction:column;align-items:center;gap:1.4cqw}#cnPw .c h5{margin:0;display:flex;align-items:center;gap:1.6cqw;padding:.9cqw 2.6cqw;border-radius:99px;background:rgba(16,25,44,.9);border:.7cqw solid var(--k);font-size:6.6cqw;font-weight:800;line-height:1.25;white-space:nowrap}#cnPw h5 small{line-height:1.25;font-size:3.3cqw;opacity:.85}#cnPw h5 ruby{ruby-position:over}#cnPw h5 rt{font-size:2.7cqw;font-weight:700;letter-spacing:0}#cnPw .al{position:absolute;transform:translate(-50%,-50%);padding:.7cqw 2.6cqw;border-radius:99px;background:#fffaf0;color:#2c3e66;font-size:3.9cqw;font-weight:800;box-shadow:0 .6cqw 1.8cqw rgba(0,0,0,.45)}'
+'#cnPw .r{display:flex;flex-wrap:wrap;justify-content:center;gap:1.2cqw;max-width:var(--mw)}#cnPw .f{display:flex;flex-direction:column;align-items:center;gap:.6cqw}#cnPw .f b{width:12.4cqw;height:12.4cqw;border-radius:50%;border:1cqw solid var(--k);background-color:#efe7d8;background-repeat:no-repeat;box-sizing:border-box;box-shadow:0 .6cqw 1.6cqw rgba(0,0,0,.5)}#cnPw .f u{text-decoration:none;font-size:3.1cqw;font-weight:800;padding:.2cqw 1.6cqw;border-radius:99px;background:var(--k);white-space:nowrap}'
+'#cnPw .h{position:absolute;transform:translate(-50%,-100%);display:flex;padding:.8cqw;border-radius:99px;background:#fff;box-shadow:0 .8cqw 2cqw rgba(0,0,0,.55);animation:cnPwB 1.3s ease-in-out infinite}#cnPw .h:after{content:"";position:absolute;left:50%;bottom:-2.6cqw;transform:translateX(-50%);border:1.6cqw solid transparent;border-top-color:#fff;border-bottom:0}#cnPw .h b{width:9cqw;height:9cqw;border-radius:50%;background-color:#efe7d8;background-repeat:no-repeat;margin-left:-1.6cqw;border:.5cqw solid #fff;box-sizing:border-box}#cnPw .h b:first-child{margin-left:0}@keyframes cnPwB{50%{transform:translate(-50%,-112%)}}'
+'#cnPw .go{position:absolute;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);border:0;border-radius:999px;padding:13px 46px;background:#fffaf0;color:#2c3e66;font:inherit;font-size:17px;font-weight:800;cursor:pointer}'
+'#cnPw .l{display:none}@media (min-aspect-ratio:1/1){#cnPw{padding-bottom:calc(8px + env(safe-area-inset-bottom))}#cnPw .m .c .r{display:none}#cnPw .l{display:grid;grid-template-columns:1fr;gap:8px;align-content:center;container-type:inline-size;width:min(50vw,560px);padding-bottom:58px}#cnPw .l .c{position:static;transform:none;flex-direction:row;gap:10px}#cnPw .l .c h5{font-size:16px;gap:6px;padding:3px 10px;border-width:2px;min-width:132px;box-sizing:border-box}#cnPw .l h5 small{font-size:11px}#cnPw .l h5 rt{font-size:9px}#cnPw .l .r{justify-content:flex-start;gap:6px;max-width:none}#cnPw .l .f{gap:1px}#cnPw .l .f b{width:42px;height:42px;border-width:3px}#cnPw .l .f u{font-size:10px;padding:0 6px}#cnPw .go{left:auto;right:calc(24px + env(safe-area-inset-right));transform:none}}';
function cnPwFace(w){ const src=pSrc(w,'normal'); if(!src) return ''; const k=w==='hero'?'hero_m':w, [cx,cy,z]=({hero:[158,122,175],hao:[152,112,165],elly:/_(cn|dx)/.test(src)?[147,124,178]:[155,80,125],alek:[154,130,190],dominic:[160,86,150],leon:[160,84,150],kane:[160,84,150],wang:[160,80,150],lucas:[160,84,150],arthur:[160,84,150],noa:[160,90,92],shawn:[160,84,150],mei:[160,84,150],julian:[160,84,150],gary:[160,84,150]})[w]||FC[k]||[160,100,180]; return `background-image:url(${src});background-size:${32000/z}%;background-position:${(cx-z/2)/(320-z)*100}% ${(cy-z/2)/(320-z)*100}%`; }
function cnPwEp(){ const s=cnCur(); return s?s.ep:40; }
async function cnPower(ep){ if(document.getElementById('cnPw')) return; const w=document.createElement('div'); w.id='cnPw';
  const KC={}; for(const c of CN_PW_C) KC[c.id]=c.k; const box=c=>{ const P=CN_PW_P.filter(p=>p.c===c.id&&p.from<=ep&&!(p.to&&p.to<=ep)); return `<div class="c" style="--k:${c.k};left:${c.x}%;top:${c.y}%"><h5><ruby>${c.n}<rt>${c.y0}</rt></ruby><small>${c.s}</small></h5><div class="r" style="--mw:${c.mw||86}cqw">${P.map(p=>`<span class="f" style="--k:${KC[p.k||p.c]}"><b style="${cnPwFace(p.w)}"></b><u>${WHO[p.w]||''}</u></span>`).join('')}</div></div>`; };
  const at=cnPwLast(CN_PW_AT,ep).slice(1), sy=s=>s.split(' ').map(q=>{ const [x,y]=q.split(','); return x+','+y*1.5; }).join(' '), ally=ep>=CN_PW_ALLY;
  w.innerHTML=`<style>${CN_PW_CSS}</style><div class="m"><svg viewBox="0 0 100 150"><defs><marker id="cnPwA" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3" markerHeight="3" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c8342c"/></marker></defs>${CN_PW_C.map(c=>c.p.map(q=>`<polygon points="${sy(q)}" fill="${c.k}" fill-opacity=".34" stroke="${c.k}" stroke-width=".9" stroke-linejoin="round"/>`).join('')).join('')}${CN_PW_ATK.filter(a=>a[0]<=ep&&ep<a[1]).map(a=>`<path d="${a[2]}" fill="none" stroke="#fff" stroke-width="4.4" stroke-linecap="round"/><path d="${a[2]}" fill="none" stroke="#c8342c" stroke-width="2.8" marker-end="url(#cnPwA)"/>`).join('')}${ally?'<path d="M36 88.2 L56 88.2" stroke="#fffaf0" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="3 3.4"/>':''}</svg>${ally?'<span class="al" style="left:44%;top:58.8%">同盟</span>':''}${CN_PW_C.map(box).join('')}${at.map(([L,x,y])=>`<div class="h" style="left:${x}%;top:${y}%">${L.map(q=>`<b style="${cnPwFace(q)}"></b>`).join('')}</div>`).join('')}</div><div class="l">${CN_PW_C.map(box).join('')}</div><button class="go">とじる</button>`;
  document.body.appendChild(w); await new Promise(res=>{ w.querySelector('.go').onclick=e=>{ e.stopPropagation(); res(); }; }); w.remove(); }
async function cnPwStep(s){ if(!s||s.kind!=='scene'||!CN_PW_EP.includes(s.ep)) return; const f=GF(), k='pw_'+pad2(s.ep); if(f[k]||f['c40_'+pad2(s.ep)]) return; if(CN_STEPS.some(t=>t.ep===s.ep&&t.kind==='scene'&&f[t.id])){ f[k]=1; return; }   // 話の途中から続けた人には出さない
  const s0=STORY, p0=PAUSED; STORY=true; PAUSED=true; try{ await cnPower(s.ep); f[k]=1; saveGame(); }finally{ STORY=s0; PAUSED=p0; } }

async function grJump(ep){ ep=Math.max(1,+ep||1); const sv=await testSaveNew(); delete sv.test; const f=sv.flags={arrived:1,g22:1,g22b:1,g22c:1,gr_bond:1}; let first=null;   // ギリシャ編の第 ep 話(画面に出す番号)の頭から(確かめ用)
  for(const s of GR_STEPS){ if(grDisp(s.ep)>=ep){ first=s; break; } f[s.id]=1; if(s.last) f['a'+pad2g(s.ep)]=1; }
  if(!first) return; sv.map=first.map; sv.x=sv.z=sv.yaw=null; sv.tod=first.tod||'noon'; sv.prog.arc='greece'; sv.prog.partyMax=5;
  $('warp').classList.remove('on'); PAUSED=true; TESTMODE=false; SKEY=CN_JUMP_KEY; NOSAVE=true; testHud(); try{ localStorage.setItem(CN_JUMP_KEY,JSON.stringify(sv)); }catch(e){}
  try{ await contGame(sv); } finally{ NOSAVE=false; } }

// ---- 本体とギリシャのしかけにつなぐ(ここで包む。本体の html は直さない) ----
function cnInit(){ for(const k in CN_SC) for(const L of CN_SC[k]) if(L&&L.w==null) L.keep=1;   // 語りは全部出す(名前の入る語りを消す仕組み narDrop は、まとめた文にはかけない)
  fetch('intro/cn41_art.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).then(j=>{ for(const k in j){ const v=j[k]; if(!v) continue; CN_ART[k]=v; if(v.use) continue; if(v.v) BG_VER[k]=v.v; if(v.p) BG_TATE[k]=v.p; if(v.has!=null) IMG_HAS[k]=String(v.has); } }).catch(()=>{});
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
        if(F.ban) for(let i=fk.length-1;i>=0;i--) if(F.ban.includes(+fk[i])) fk.splice(i,1);   /* 2026-12-31 出さない子(ban)は融合でも出ない(22・23話のセキエン=27話でレオンに勝って覚えるまで) */ opt.player.fusionKnown=fk; opt.fusionUnlocked=!!fk.length; }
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
  window.CN_DBG={ viewq:()=>camQ(), townRobo:cnTownRobo, town:()=>CN_TOWN, jumpGr:grJump, power:cnPower, goMap:(m,a)=>goMap(m,a||(cnCur()&&cnCur().toAt)), cast:()=>({key:CN_CAST.key,L:CN_CAST.L.map(a=>({id:a.id||a.man||'robo',x:a.x,z:a.z,no:a.no||0,in:!!(a.g||(a.m&&a.m.inst)||(a.n&&a.n.rig))}))}), simOpt:(k,ri)=>{ const F0=CN_F[k], s=CN_STEPS.find(x=>x.F===F0), F=(F0.rounds||[F0])[ri||0]; let e, enemy; if(F.anc){ const o={id:F.anc.mid, ancient:1, tier:F.anc.tier, lv:F.lv, h:1.6, size:9}; e={type:'wild', m:{o,stub:1}, gr:{s,F}, cn:s}; enemy={party:[{mid:o.id,lv:F.lv,fixed:true}], ancient:{tier:o.tier,minions:[]}}; } else { e={type:'trainer', n:{o:{n:F.foe.n}}, gr:{s,F}, cn:s}; enemy={name:F.foe.n, party:F.foe.party.map(x=>Object.assign({lv:F.lv},x))}; } const opt={kind:F.anc?'ancient':'trainer', size:9, terrainTheme:'plain', backdrop:'olive', player:{items:{}}, enemy}; Progress.prepare(opt,{area:MAP}); opt.fusionUnlocked=true; grBattleOpt(e,opt); return opt; }, loadBt:()=>window.startBattle?Promise.resolve():loadScript('../battle/battle.js?v=20270101a'),   /* 確かめ用(shots/_tool/sim5.py): 表の勝負の opt を組むだけ(AI同士のシム用) */ cur:()=>{ const s=cnCur(); return s&&{id:s.id,ep:s.ep,map:s.map,at:s.at,kind:s.kind,must:s.F?s.F.must:null,to:s.to,near:s.near,ride:s.ride,auto:s.auto}; }, goal:()=>{ const t=cnTarget(), s=cnCur(); return t&&Object.assign({hop:s&&s.kind==='go'?cnNextHop(MAP,s.to):null},t); }, route:cnRoute, rideHere:()=>{ const s=cnRideStep(); return !!(s&&cnRideHere(s)); }, steps:CN_STEPS, run:()=>cnRun(), here:()=>cnHere(cnCur()), obj:()=>cnObjText(GF()), retry:()=>CN_RETRY, fights:CN_F, art:CN_ART, join:cnJoin, jump:cnJump, talk:cnTalkLine, epNow:cnEpNow, npcs:()=>NPCS.map(n=>({n:n.o.n,m:n.o.m,x:n.x,z:n.z,c40:n.o.c40,vis:npcShown(n),rig:!!n.rig,line:cnTalkLine(n.o)})),
    st:()=>({TRANS:!!TRANS,STORY:!!STORY,ENC:!!ENC,PAUSED:!!PAUSED,RUN:CN_RUN,RETRY:CN_RETRY,map:MAP,area:AREA,tod:TODN,hero:[+HERO.x.toFixed(1),+HERO.z.toFixed(1)]}), areas:()=>(D.areas||[]), zone:(x,z)=>zoneAt(x,z) };
  Object.assign(window.CN_DBG,{ reach:(x,z)=>[reachLost(x,z)?1:0,reachNear(x,z)?1:0], encCool:()=>encCool, exitOk:i=>{ const e=D.exits[i]; return !(e.todo||(e.need&&!TESTMODE&&!(SAVE&&SAVE.flags[e.need])&&!grExitOk(e))||(e.side&&!cnSideExitOk(e))); }, viewQ:()=>camQ(), flags:()=>GF() }); }   // 確かめ用(歩いて進む・2026-12-28)
function cnStepOf(e){ if(!e) return null; if(e.cn) return e.cn; return null; }

// ============================================================================
// 城の地下・石の迷路 cn_gates(17〜18話。2026-12-28 オーナー「八卦の陣は実際に迷路を作って。正解の門以外は振り出しに戻るようなギミック」)
//  地図の gates(regions/make_cn_gates.py): ちがう門(trap の四角)に入ると、暗くなって いちばん初めの入口へ戻る。正しい門(shake)は、近づくと石がゆれて砂がこぼれる(目で見て分かる)。
//   shake 'z'=ざらざら(一の間) / 1=とん / 2=ととん(二の間の分かれ道)。三の間はどの石も動かない(碑文で解く)。同じ間で3回戻されると、仲間が一言(強い手がかり)。
// ============================================================================
CN_MAPJ.cn_gates='城の地下・石の迷路'; BGM_MAP.cn_gates=['map_hill_maze'];
CN_LINKS.cn_gates=['cn_capital']; CN_LINKS.cn_capital=(CN_LINKS.cn_capital||[]).concat(['cn_gates']);   // 成都の城の庭 ↔ 地下の迷路(歩いて入る)
const CN_GT={D:null,grp:null,live:[],busy:false,fails:{},n:0};
const CN_GATE_HINT={1:{w:'hao',t:'……ざらざら鳴ってる石が、どこかにあるよ。そばまで行って、よく見て。'}, 2:{w:'hao',t:'分かれ道のたびに、石が鳴るよ。ゆれてる方を、見て。'}, 3:{w:'alek',t:'まん中の石の字を読め。日が、京の上。……二つの字を、かさねるのか？'}};
const CN_GATE_ROT={N:0,S:180,E:270,W:90};
function cnGatesBuild(){ cnGatesClear(); CN_GT.D=D; const grp=CN_GT.grp=new THREE.Group(); scene.add(grp); CN_GT.live=[];
  for(const g of (D.gates||[])){ if(!g.shake) continue; const B=new Builder(), sv=CUR; CUR={B,cols:[],dyn:[],extra:[]}; try{ cnGateParts(T(0,0,0),5,3.2,0); } finally{ CUR=sv; } const m=new THREE.Group(); B.build(m); const y=groundAt(g.x,g.z); m.position.set(g.x,y,g.z); m.rotation.y=CN_GATE_ROT[g.d]*DEG; grp.add(m);
    const fl=cnGateFloor(g.ch), fx=g.x+Math.sin(CN_GATE_ROT[g.d]*DEG)*2.6, fz=g.z+Math.cos(CN_GATE_ROT[g.d]*DEG)*2.6; fl.position.set(fx,y+0.07,fz); grp.add(fl);
    const N=170, pos=new Float32Array(N*3), ph=[]; for(let i=0;i<N;i++) ph.push([Math.random(),Math.random(),Math.random()]); const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3)); const pts=new THREE.Points(geo,new THREE.PointsMaterial({color:0xffedb8,size:0.34,transparent:true,opacity:0.95,depthWrite:false})); pts.frustumCulled=false; pts.visible=false; grp.add(pts);
    CN_GT.live.push({g,m,y,pts,pos,ph,N,fl,fx,fz,rot:CN_GATE_ROT[g.d]*DEG,a:0}); } }
function cnGatesClear(){ if(CN_GT.grp){ scene.remove(CN_GT.grp); CN_GT.grp.traverse(o=>{ if(o.geometry&&!o.geometry._cached) o.geometry.dispose(); }); } CN_GT.grp=null; CN_GT.D=null; CN_GT.live=[]; }
function cnGatesFrame(now){ requestAnimationFrame(cnGatesFrame); try{
  if(typeof MAP==='undefined'||MAP!=='cn_gates'||!D||!D.gates||typeof HERO.x!=='number'){ if(CN_GT.grp) cnGatesClear(); return; }
  if(!CN_GT.grp||CN_GT.D!==D) cnGatesBuild();
  if(TODN!=='cave'&&TOD.cave&&!TRANS&&!ENC) setTime('cave',true);
  const t=now/1000;
  for(const L of CN_GT.live){ const g=L.g, d=Math.hypot(HERO.x-g.x,HERO.z-g.z), want=(d<(g.room===1?11:8.5)&&!TRANS)?1:0; L.a+=(want-L.a)*0.12; let k=0, puff=0;
    if(g.shake==='z') k=0.6+0.4*Math.sin(t*5.1), puff=1;
    else { const T2=1.7, u=t%T2; for(const b of (g.shake===2?[0.1,0.45]:[0.1])){ if(u>=b){ const e=Math.exp(-(u-b)*3.6); k=Math.max(k,e*1.9); } } puff=1; }
    const a=L.a*k, sx=Math.sin(t*61)*0.2*a, sz=Math.cos(t*47)*0.2*a; L.m.position.set(g.x+sx,L.y+Math.abs(Math.sin(t*53))*0.12*a,g.z+sz); L.m.rotation.set(Math.sin(t*39)*0.035*a,L.rot+Math.sin(t*43)*0.04*a,Math.cos(t*31)*0.035*a); L.k=a;
    L.fl.position.set(L.fx+Math.sin(t*57)*0.16*a,L.y+0.07+Math.abs(Math.sin(t*49))*0.22*a,L.fz+Math.cos(t*51)*0.16*a); L.fl.rotation.set(-Math.PI/2+Math.sin(t*37)*0.07*a,0,Math.sin(t*45)*0.09*a);   // 床の字の石も はねる(いちばん目につく)
    const on=L.a>0.05; L.pts.visible=on; if(on){ const cs=Math.cos(L.rot), sn=Math.sin(L.rot); for(let i=0;i<L.N;i++){ const p=L.ph[i], life=(t*(0.55+p[2]*0.5)+p[1])%1, third=i%3===2, lx=third?(p[0]-0.5)*3.0:(p[0]-0.5)*5.6, ly=third?(0.15+Math.sin(life*Math.PI)*0.9):(3.3*(1-life*life)+0.05), lz=third?(2.6+(p[2]-0.5)*3.0):(0.95*(i%2?1:-1)+(p[2]-0.5)*0.3),   /* 3つに1つは、床の字の石の上で はねる砂 */ vis=(g.shake==='z'||puff>0.12+p[1]*0.5)?1:0; L.pos[i*3]=g.x+lx*cs+lz*sn; L.pos[i*3+1]=vis?L.y+ly:L.y-5; L.pos[i*3+2]=g.z-lx*sn+lz*cs; } L.pts.geometry.attributes.position.needsUpdate=true; } }
  if(STORY||TRANS||ENC||CN_GT.busy||CN_RUN||PAUSED||BRIEF) return;
  for(const g of D.gates){ const r=g.trap; if(r&&HERO.x>r[0]&&HERO.x<r[2]&&HERO.z>r[1]&&HERO.z<r[3]){ cnGateFail(g); return; } }
  const s=cnOn()?cnCur():null; if(s&&s.map==='cn_gates'&&s.at==='石の虎の広間'&&(s.ep===18||GF().c40_17_q2)&&zoneAt(HERO.x,HERO.z)!=='石の虎の広間'){ CN_GT.busy=true; const p=D.arrive.hall; cnTp(p[0],p[1],p[2]).then(()=>{ CN_GT.busy=false; cnRun(); },()=>{ CN_GT.busy=false; }); }   // 18話は奥の広間で(話選び・前の版の途中の記録)
 }catch(e){ if(!cnGatesFrame.w){ cnGatesFrame.w=1; console.warn('cnGates',e&&e.message); } } }
async function cnGateFail(g){ CN_GT.busy=true; STORY=true; try{ const n=CN_GT.fails[g.room]=(CN_GT.fails[g.room]||0)+1; CN_GT.n++; CN_GT.last=g.id; AUTO=null; const p=D.start||D.spawn;
    STORY=false; await cnTp(p[0],p[1],p[2]); const L=[{w:null,t:g.kind==='slide'?'「休」の道は、すべり台。ころん。……さいしょの、かいだんの下だ。':'ゴゴゴ。石がすべって、道がとじた。……さいしょの、かいだんの下だ。',keep:1}]; if(n>=3&&CN_GATE_HINT[g.room]) L.push(CN_GATE_HINT[g.room]);
    await runScene(L,{field:true}); }catch(e){ console.warn('cnGateFail',e&&e.message); } finally{ STORY=false; CN_GT.busy=false; } }
SPOT_RULE.cn_stele=f=>(()=>cnPz('cn_stele'));
{ const _t=cnTarget; cnTarget=function(){ const s=cnOn()?cnCur():null; if(s&&s.hide&&s.map===MAP) return null; return _t(); }; }   // 迷路の中は、行き先の印を出さない(答えになってしまう)
// 前の版(暗号が選ぶ窓・迷路が会話だけ)の途中の記録を引きつぐ(一度だけ・旗 cn42Mig): 前の版で済んだ所にあたる新しい段は済みにする
// 2026-12-28 20・21話に北の勝負を足した分の引きつぎ。何度動いてもよい(済んだ所より前に足した段だけを済みにする)
function cnKitaMig(sv){ const f=sv&&sv.flags; if(!f||!f.ep30) return; const ok=(...k)=>k.forEach(x=>{ if(!f[x]){ f[x]=1; if(/b$/.test(x)) f[x+'_b']=2; } });
  if(f.c40_20) ok('c40_20_8','c40_20_11b','c40_20_9b','c40_20_10'); if(f.c40_21) ok('c40_21_8','c40_21_10b','c40_21_9b','c40_21_5');
  if(f.c40_20_2) ok('c40_20_8','c40_20_11b'); if(f.c40_20_7) ok('c40_20_9b','c40_20_10');
  if(f.c40_21_1) ok('c40_21_8','c40_21_10b');
  if((f.c40_33||f.c40_33_4)&&!f.c40_33_7) ok('c40_33_7','c40_33_q2','c40_33_6b'); }   // 2027-01-02 33話に線の謎とゲンブの勝負を足した分
function cnWalkMig(sv){ const f=sv&&sv.flags; if(!f||f.cn42Mig) return; f.cn42Mig=1; if(!f.ep30) return;
  for(const t of CN_STEPS) if(f['c40_'+pad2(t.ep)]&&!f[t.id]){ f[t.id]=1; if(t.kind==='battle') f[t.id+'_b']=2; }   // 終わった話は、あとから足した段も済みに(足りないと その段まで戻される)
  if(f.c40_16_q1&&f.c40_16_3) f.c40_16_5=1; if(f.c40_16_4){ f.c40_16_5=1; f.c40_16_g2=1; }   // 16話: 前は 夜の場面3のあとに門の暗号・地下の場面4
  if(f.c40_17_2){ f.c40_17_5=1; f.c40_17_6=1; }   // 前の場面2=分かれ道と覆面を助ける所まで
  if(f.c40_18_3){ f.c40_18_q3=1; f.c40_18_7=1; }   // 前の場面3=二体がほえて鐘が鳴る所まで
  if(f.c40_18_4){ f.c40_18_6b=1; f.c40_18_6b_b=2; f.c40_18_8=1; }   // 前の場面4=融合する所まで(ビャクガの勝負は無かった)
  if(f.c40_18_5&&!f.c40_18) f.c40_18_g9=1; }
{ const _mg=cnMigrate; cnMigrate=function(sv){ _mg(sv); try{ cnWalkMig(sv); }catch(e){} try{ cnKitaMig(sv); }catch(e){} }; const _st=cnStep; cnStep=async function(s){ const f=GF(); if(!f.cn42Mig) f.cn42Mig=1; return _st(s); }; }
requestAnimationFrame(cnGatesFrame);
window.CN_GT=CN_GT; window.CN_PZ=CN_PZ; CN_GT.save=()=>{ saveGame(); return localStorage.getItem(SKEY); }; CN_GT.load=sv=>{ SKEY=CN_JUMP_KEY; TESTMODE=false; NOSAVE=false; return contGame(JSON.parse(sv)); };   // 確かめ用
// ============================================================================
// 北の城 cn_genbu(20〜21話)・列車の旅・雪の山の子(2026-12-28 オーナー「ヒョウガイアとかトナカイのやつがマップにいない。あと普通に中国広いから飛行機か新幹線でゲンブのマップに行ったりしないと、南西というか左下に雪山があるの変」)
//  地図: regions/make_cn_genbu.py(北の城 cn_genbu・城のあと cn_genbu2)。置き物: story/cn_maps.js の「北の城の置き物」。雪の山の出口の直し: regions/patch_cn_snowroute.py。
//  ・20〜21話の間、北の城では動かす人がエリー(chars/elly.glb)。アレクが後ろを歩く。連れの子=ティラチ・クロッコ(湖の勝負のあとは ペンギー・ポチャラシも)。22話でヤマトに戻る
//  ・門(D.doors)と通れない所(D.blocks): 暗号をとくと とびらが上がって通れる。まちがえた星の床は落ちて あな(D.floorhole)
//  ・旅の場面 cnTravel: 国の形の地図の上を、線がのびて乗り物の印が走る(3〜4秒・押せば早送り)。CN_TRIP に「行き先・乗り物・通る点」を足せば、ほかの旅にも使える
//  ・地図に立っている子(wild の stand): 物語の間は立っているだけ(さわっても勝負にならない)・旗 trial のあとは「再戦」
// ============================================================================
CN_MAPJ.cn_genbu='北の城'; CN_MAPJ.cn_genbu2='北の城あと'; BGM_MAP.cn_genbu=BGM_MAP.cn_genbu2=['map_cloud_road']; CN_LINKS.cn_genbu=[]; CN_LINKS.cn_genbu2=[];
const cnGbMap=()=>typeof MAP==='string'&&MAP.startsWith('cn_genbu');
// ---- 動かす人をエリーに(ヤマトのモデルの代わり。持ち物・記録・勝負はそのまま) ----
const CN_HERO={cur:'hero',busy:false,h0:1.2};
function cnHeroWant(){ try{ if(!cnOn()||TESTMODE||!cnGbMap()) return 'hero'; const s=cnCur(); return (s&&(s.ep===20||s.ep===21))?'elly':'hero'; }catch(e){ return 'hero'; } }
async function cnHeroSync(){ if(CN_HERO.busy||!READY.hero) return; const w=cnHeroWant(); if(w===CN_HERO.cur) return; CN_HERO.busy=true;
  try{ if(w==='elly'){ CN_HERO.h0=CFG.hero.height; CFG.hero.height=1.24; HERO.hv=null; HERO.mixer=null; HERO.rig=null; HERO.cur=''; await loadHero(['../chars/elly.glb']); HERO.elly=1; }
    else { CFG.hero.height=CN_HERO.h0||1.2; HERO.hv=null; HERO.mixer=null; HERO.rig=null; HERO.cur=''; HERO.elly=0; await loadHero(CFG.hero.urls); }
    CN_HERO.cur=w; followersSet(); }
  catch(e){ console.warn('cnHero',e&&e.message); } finally{ CN_HERO.busy=false; } }
{ const _hg=heroGo; heroGo=function(g){ CN_HERO.cur='hero'; HERO.elly=0; CFG.hero.height=CN_HERO.h0||1.2; return _hg(g); };   // 記録を読みこんだ時はヤマトから(北の城にいれば、すぐあとでエリーに)
  const _lm=loadMap; loadMap=async function(id,at,pos){ const r=await _lm(id,at,pos); try{ cnStandInit(); await cnHeroSync(); cnAlekTick(true); }catch(e){} return r; };
  const _pu=partnerUpdate; partnerUpdate=function(dt){ _pu(dt); if(HERO.elly&&HERO.mixer&&HERO.model){ const s=HERO.realSpeed||0, a=HERO.act||{}; if(a.walk&&HERO.cur==='walk') a.walk.timeScale=clamp(s/1.2,0.7,2.4); if(a.run&&HERO.cur==='run') a.run.timeScale=clamp(s/2.6,0.9,2.0);
      if(HERO.ellyHead===undefined||HERO.ellyHeadM!==HERO.model){ HERO.ellyHeadM=HERO.model; HERO.ellyHead=null; HERO.model.traverse(o=>{ if(o.isBone&&/Head$/.test(o.name)&&!HERO.ellyHead) HERO.ellyHead=o; }); }
      const hd=HERO.ellyHead; if(hd){ hd.scale.setScalar(1.12); const q=GR_GUIDE_ART.elly.pose; if(q){ hd.rotateX(q[0]); hd.rotateZ(q[1]); } } } };
  const _ps=partnerSet; partnerSet=function(ids){ if(cnHeroWant()==='elly') ids=[TIRA].concat(GF().c40_20_11b?[1048,16]:[]); return _ps(ids); }; }   // 連れの子=エリーのティラチ＋アレクのクロッコ(CN_PALS)。湖のあとは ペンギー・ポチャラシも
// 北の城の野生との勝負: 出るのは ここにいる二人の子(ティラチ・ピリポン・クロッコ。湖のあとは ペンギー・ポチャラシも)。ヤマトの隊は四川にいるので出ない
{ const _bo=grBattleOpt; grBattleOpt=function(e,opt){ _bo(e,opt); try{ if(storyOn()&&e&&!e.gr&&e.type==='wild'&&cnHeroWant()==='elly'&&opt&&opt.player){ const lv=cnLv(20), mids=[TIRA,PIRI,KROK].concat(GF().c40_20_11b?[1048,16]:[]); opt.player.party=mids.map(m=>({mid:m,lv,guest:1})); opt.player.owned=mids.concat([1013,1025,RAPT]); } }catch(err){ console.warn('cnEllyWild',err&&err.message); } }; }
// ---- うしろを歩くアレク(北の城の間だけ) ----
let CN_ALEK=null;
function cnAlekTick(snap){ const on=cnHeroWant()==='elly'&&CN_HERO.cur==='elly'&&D&&typeof HERO.x==='number';
  if(!on||(CN_ALEK&&CN_ALEK.map!==MAP)){ if(CN_ALEK){ grSpriteDrop(CN_ALEK); CN_ALEK=null; } if(!on) return; }
  const a=HERO.yaw||0, tx=HERO.x-Math.sin(a)*1.7-Math.cos(a)*1.0, tz=HERO.z-Math.cos(a)*1.7+Math.sin(a)*1.0;
  if(!CN_ALEK){ CN_ALEK=grSprite('alek'); CN_ALEK.map=MAP; grPlace(CN_ALEK,tx,tz); CN_ALEK.lbl.style.display='none'; }
  const e=CN_ALEK, d=Math.hypot(tx-e.x,tz-e.z);
  if(snap||d>13){ grPlace(e,tx,tz); e.vx=e.x; e.vz=e.z; }
  else if(d>0.4&&!STORY&&!ENC){ const st=Math.min(d,Math.max(0.05,d*0.22)); let nx=e.x+(tx-e.x)/d*st, nz=e.z+(tz-e.z)/d*st; const q=pushOut(nx,nz,0.25); nx=q[0]; nz=q[1]; if(walkOK(nx,nz)){ e.x=nx; e.z=nz; } }
  e.lbl.style.display='none'; e.grp.visible=!ENC; }
// ---- 地図に立っている子(雪の山のフロストディア・ヒョウガイア) ----
function cnStandInit(){ if(!MONS) return; for(const m of MONS){ const o=m.o; if(!o||!o.stand||m._st) continue; m._st=1; m.yaw=(o.rot||0)*DEG; m.r=Math.min(1.6,0.3+o.h*0.3); } cnStandTick(); }
function cnStandTick(){ if(!MONS||!D) return; const st=storyOn(), f=GF();
  for(const m of MONS){ const o=m.o; if(!o||!o.stand) continue; if(!m._st){ m._st=1; m.yaw=(o.rot||0)*DEG; m.r=Math.min(1.6,0.3+o.h*0.3); }
    if(o.side){ if(o.x0==null){ o.x0=o.x; o.z0=o.z; } const sd=st&&!!f[o.side[2]], wx=sd?o.side[0]:o.x0, wz=sd?o.side[1]:o.z0; if(o.x!==wx||o.z!==wz){ o.x=wx; o.z=wz; m.x=m.tx=wx; m.z=m.tz=wz; } }   /* 勝ったあとは 道の横へどく */
    if(!st) continue;   // 試しの遊び: ふつうの古代テリオンと同じ(さわると勝負)
    if(f[o.trial]){ if(!m.wild){ m.wild=true; m.st='idle'; m.t=1; } m.rematch=true; }
    else { m.wild=false; m.rematch=false; m.st='still'; if(m.inst&&typeof HERO.x==='number'){ const d=Math.hypot(HERO.x-m.x,HERO.z-m.z); if(d<60&&d>3.2) m.yaw+=angD(Math.atan2(HERO.x-m.x,HERO.z-m.z),m.yaw)*0.12; } } } }
// ---- 雪の地図(地図の snowLook: 北の城・城あと・雪の山)の光と粉雪 ----
//  地面の雪の色は本体の地面の影つけ(uSnowG)。ここは 時刻の光を青白く(朝・夕方の だいだい色で雪が砂に見えるのを直す。白とびしないよう明るさは少し下げる)。ほかの地図は変えない
const cnMixHex=(a,b,k)=>'#'+col3(a).lerp(col3(b),k).getHexString();
{ const _tv=todVals; todVals=function(p){ try{ if(typeof D!=='undefined'&&D&&D.snowLook&&p&&p.gain){ const dark=(p.sunI||1)<0.6;   /* 夜・夜明け */
      p=Object.assign({},p,{sunC:cnMixHex(p.sunC,'#f6f8ff',dark?0.3:0.55),hS:cnMixHex(p.hS,dark?'#8ea4d6':'#eef3fb',0.6),hG:cnMixHex(p.hG,dark?'#5a6e9c':'#bccbe2',0.8),fog:cnMixHex(p.fog,dark?'#2a3a5c':'#e6eef7',0.6),hor:cnMixHex(p.hor,'#e8f0f8',dark?0.1:0.55),
        hI:(p.hI||0.46)*(dark?1.25:1.06),expo:(p.expo||1)*(dark?1.12:(p.expo>1?0.72:((p.hazeK||0.3)<0.3?1.04:0.95))),win:(p.win||0)*0.12,gain:[Math.min(p.gain[0],1.0)*0.99,Math.min(p.gain[1],1.0),Math.max(p.gain[2],1.0)*1.01],sat:(p.sat||1)*0.9,bloom:(p.bloom||0.2)*0.6}); } }catch(e){} return _tv(p); }; }
let CN_SNOW=null;
function cnSnowFrame(){ requestAnimationFrame(cnSnowFrame); try{ const on=typeof D!=='undefined'&&D&&D.snowLook&&typeof HERO.x==='number';
  if(!on){ if(CN_SNOW&&CN_SNOW.visible) CN_SNOW.visible=false; return; }
  if(!CN_SNOW){ CN_SNOW=makePoints(IS_MOBILE?90:170,0,{box:[34,11,34],size:0.085,map:TEX.mote,alpha:0.9,c:['#ffffff','#eef4fb','#ffffff']}); CN_SNOW.material.uniforms.uWind.value.set(0.35,0,0.18); CN_SNOW.frustumCulled=false; CN_SNOW.renderOrder=6; scene.add(CN_SNOW); }
  CN_SNOW.visible=true; if(PETALS){ CN_SNOW.material.uniforms.uScale.value=PETALS.material.uniforms.uScale.value; PETALS.visible=false; }
  CN_SNOW.material.uniforms.uCen.value.set(CAM.tx,HERO.y+3.5,CAM.tz); }catch(e){} }
requestAnimationFrame(cnSnowFrame);
// ---- 立っている子に近づいたら、カメラを少し引く(縦の画面は横幅が約8mしか写らないので、大きな子が画面に入るように) ----
const CN_WIDE={k:1};
{ const _cd=camDist; camDist=function(){ return _cd()*CN_WIDE.k; }; }
function cnWideTick(){ let want=1; try{ if(MONS&&D&&typeof HERO.x==='number'&&!ENC){ for(const m of MONS){ if(!m.o||!m.o.stand||!m.inst) continue; const d=Math.hypot(HERO.x-m.x,HERO.z-m.z); if(d<17) want=Math.max(want,1+(camera.aspect<1?0.6:0.22)*Math.min(1,(17-d)/6)); } } }catch(e){}
  CN_WIDE.k+=(want-CN_WIDE.k)*0.12; if(Math.abs(CN_WIDE.k-1)<0.004&&want===1) CN_WIDE.k=1; }
setInterval(cnWideTick,50);
// ---- 門のとびら・通れない所・落ちた床 ----
const CN_GB={D:null,grp:null,doors:[],hole:null,last:null,tt:0};
function cnGbOpenAll(){ return !storyOn(); }
function cnGbBuild(){ cnGbClear(); CN_GB.D=D; const grp=CN_GB.grp=new THREE.Group(); scene.add(grp); CN_GB.doors=[]; CN_GB.hole=null; CN_GB.last=null;
  const mk=(fn)=>{ const B=new Builder(), sv=CUR; CUR={B,cols:[],dyn:[],extra:[]}; try{ fn(); } finally{ CUR=sv; } const m=new THREE.Group(); B.build(m); m.traverse(o=>{ if(o.isMesh) o.frustumCulled=false; }); return m; };
  for(const d of (D.doors||[])){ const w=d.w, h=d.h;
    const m=mk(()=>{ CUR.B.add(rbox(w,h,0.5,0.06,1),MAT.stone,T(0,h/2,0),{col:0x2c2e38,vary:0.05}); CUR.B.add(rbox(w-0.5,h-0.5,0.56,0.04,1),MAT.stone,T(0,h/2,0),{col:0x3a3d49,vary:0.04});
      if(d.id==='g1'){ for(const s of [-1,1]){ CUR.B.add(U1(),MAT.glow,T(s*(w-1.2)/6,h/2,0.3,0,0.05,h-1.3,0.05),{col:0x7fe0c0,shadow:false}); CUR.B.add(U1(),MAT.glow,T(0,h/2+s*(h-1.3)/6,0.3,0,w-1.2,0.05,0.05),{col:0x7fe0c0,shadow:false}); } }
      else { for(let i=0;i<3;i++) CUR.B.add(cached('gbhex'+i,()=>new THREE.TorusGeometry(0.6+i*0.55,0.035,5,6)),MAT.glow,T(0,h/2,0.3),{col:0x7fe0c0,shadow:false}); } });
    const y=groundAt(d.x,d.z); m.position.set(d.x,y,d.z); grp.add(m); const open=cnGbOpenAll()||!!GF()[d.open]; CN_GB.doors.push({d,m,y,k:open?1:0}); m.position.y=y+(open?h+0.15:0); }
  const fh=D.floorhole; if(fh){ const R=rng(77), m=mk(()=>{ CUR.B.add(cyl(fh.r,fh.r,0.05,22),MAT.glow,T(0,0.13,0),{col:0x08090c,shadow:false}); CUR.B.add(cyl(fh.r*0.6,fh.r*0.6,0.06,18),MAT.glow,T(0.2,0.135,-0.1),{col:0x020203,shadow:false});
      for(let i=0;i<18;i++){ const a=i/18*6.283+R()*0.2, s=0.3+R()*0.45; P_(blob(i,0.3,7,5),[0x8f98a6,0xa3abb8,0x7d8795][i%3],T(Math.cos(a)*(fh.r+0.1),0.1,Math.sin(a)*(fh.r+0.1),R()*6,s*1.4,s*0.5,s),{vary:0.06}); } });
    m.position.set(fh.x,groundAt(fh.x,fh.z),fh.z); m.visible=false; grp.add(m); CN_GB.hole={fh,m}; } }
function cnGbClear(){ if(CN_GB.grp){ scene.remove(CN_GB.grp); CN_GB.grp.traverse(o=>{ if(o.geometry&&!o.geometry._cached&&o.geometry.dispose&&!GEO_HAS(o.geometry)) o.geometry.dispose(); }); } CN_GB.grp=null; CN_GB.D=null; CN_GB.doors=[]; CN_GB.hole=null; CN_GB.last=null; }
function GEO_HAS(g){ try{ for(const v of GEO.values()) if(v===g) return true; }catch(e){} return false; }
function cnGbBlocked(x,z){ const f=GF(); for(const b of (D.blocks||[])){ const on=b.until?!f[b.until]:!!f[b.from]; if(!on) continue; if(b.r?(x>b.r[0]&&x<b.r[2]&&z>b.r[1]&&z<b.r[3]):Math.hypot(x-b.c[0],z-b.c[1])<b.c[2]) return b; } return null; }
function cnGbFrame(now){ requestAnimationFrame(cnGbFrame); try{
  if(!cnGbMap()||!D||typeof HERO.x!=='number'){ if(CN_GB.grp) cnGbClear(); return; }
  if(!CN_GB.grp||CN_GB.D!==D) cnGbBuild();
  const f=GF(), all=cnGbOpenAll();
  for(const L of CN_GB.doors){ const want=(all||f[L.d.open])?1:0; if(L.k!==want){ L.k+=Math.sign(want-L.k)*Math.min(Math.abs(want-L.k),0.012); L.m.position.y=L.y+L.k*(L.d.h+0.15); if(L.k>0&&L.k<1) L.m.position.x=L.d.x+Math.sin(now*0.05)*0.015; } }
  if(CN_GB.hole) CN_GB.hole.m.visible=!all&&!!f[CN_GB.hole.fh.from];
  if(all||TRANS) return;
  const b=cnGbBlocked(HERO.x,HERO.z);
  if(!b){ CN_GB.last=[HERO.x,HERO.z]; }
  else { if(CN_GB.last){ HERO.x=CN_GB.last[0]; HERO.z=CN_GB.last[1]; } else { const c=b.r?[(b.r[0]+b.r[2])/2,b.r[3]+0.4]:[b.c[0]+b.c[2]+0.4,b.c[1]]; HERO.x=c[0]; HERO.z=c[1]; } HERO.speed=0; if(b.lock&&now-CN_GB.tt>2600&&!STORY){ CN_GB.tt=now; toast(b.lock); } }
  }catch(e){ if(!cnGbFrame.w){ cnGbFrame.w=1; console.warn('cnGb',e&&e.message); } } }
requestAnimationFrame(cnGbFrame);
setInterval(()=>{ try{ cnAlekTick(); }catch(e){} },50);
setInterval(()=>{ try{ cnStandTick(); if(!TRANS) cnHeroSync(); }catch(e){} },300);
// ---- 旅の場面(国の形の地図・線・乗り物の印) ----
//  地図の絵は自作(海岸線と国の形が分かる程度・上が北)。点は [東経,北緯]。画面の字は地名だけ。
const CN_GEO={
  sea:[   // 海(陸の色の上に ぬる)
   [[43.3,12.6],[45,12.8],[48.7,14],[52.2,16],[55.2,17.6],[57.8,19],[59.8,22.5],[58.6,23.6],[56.4,24.9],[57,25.7],[58.5,25.5],[61.5,25.2],[66.5,25.4],[68.2,23.6],[70.3,20.9],[72.7,21.1],[72.8,19],[73.5,16],[74.8,12.8],[76.3,9.9],[77.5,8.1],[78.2,8.9],[79.9,10.3],[80.3,13.2],[80.2,15.8],[82.3,16.7],[85,19.6],[87,21.5],[89,21.9],[91.8,22.4],[92.4,20.6],[94.3,18.5],[94.4,16],[95.4,15.8],[97.6,16.5],[98.6,12],[98.4,8],[100.4,7],[99.3,9.3],[100,13.4],[100.9,13.3],[102.6,12.1],[103.5,10.5],[105,8.7],[106.8,10.5],[109.2,12],[109.3,13.9],[108.2,16],[106.6,18],[105.7,19.9],[106.7,20.7],[108,21.6],[109.7,21.2],[110.4,20.4],[110.7,21.4],[113.6,22.2],[116.7,23.3],[118.2,24.5],[119.6,25.8],[120.4,27.3],[121.6,29],[121.9,30.9],[120.9,32.5],[119.3,34.9],[120.3,36.1],[122.5,37],[121,37.6],[119,37.3],[117.8,38.8],[119.5,39.9],[121.2,40.9],[122.2,40.4],[121.4,39],[124.2,39.9],[125.3,39.4],[125,37.8],[126.3,36.9],[126.5,34.4],[129.3,35.3],[129.4,37],[127.6,39.6],[129.6,40.9],[130.7,42.3],[132.5,43],[135,43.3],[138.5,47],[140.5,51.5],[141.3,53.3],[139,54.2],[137,54],[140,58.5],[150,59.5],[170,59.5],[170,-5],[41,-5],[42,-1.5],[46,2.2],[48,4.5],[49.8,8],[50.9,10.4],[51.2,11.8],[48.9,11.3],[45,10.5],[43.5,11.3]],
   [[15,40.2],[18.5,40.3],[19.5,41],[22.8,40.6],[24.4,40.9],[26,40.6],[26.2,39.3],[27,38.4],[27.3,37],[28.2,36.7],[29.6,36.2],[30.6,36.8],[32.6,36.1],[34.6,36.7],[36,36.6],[35.9,35.4],[35.5,33.5],[34.8,32],[34.2,31.3],[32.3,31.2],[30,31.5],[27.3,31.3],[25.2,31.6],[23.1,32.6],[21.5,32.8],[20,31.6],[19,30.4],[17,31],[15,32.4],[5,33],[5,40.2]],
   [[28,41.3],[29.2,41.2],[31.4,41.2],[33.5,42],[35.2,42],[36.6,41.3],[38.5,40.9],[41.5,41.5],[41.6,42.6],[39.5,43.7],[37.6,44.7],[36.6,45.3],[35.2,44.7],[33.6,44.5],[33.6,46],[31.6,46.5],[30.2,45.8],[29.6,45],[28.7,44],[28,43]],
   [[47.5,45.5],[49.5,46.5],[51.5,46.8],[53,45.3],[51.2,44.5],[50.3,42.7],[52.5,41.5],[53.8,40],[53.5,37.3],[51.5,36.7],[50,37.4],[49,38.4],[49.6,40.3],[48.6,41.8],[47.5,43]],
   [[58.5,46.5],[61,46.5],[61.5,44.5],[59,43.6],[58.3,45]],
   [[32.6,29.9],[33.6,27.8],[35.4,24.2],[37.2,21],[38.6,18],[40,15.2],[42.6,12.9],[43.3,12.6],[42.8,14.9],[41,18.5],[39,21.5],[37.2,25],[35,28],[34.8,29.5],[34.4,28],[33.6,28.6]],
   [[48,30.2],[49.6,30.1],[50.8,29],[51.5,27.8],[54.2,26.6],[56.2,27],[56.4,26.2],[54.5,25.2],[54.3,24.2],[51.6,24.2],[51.3,26],[50.2,26.6],[50.1,25.6],[48.9,27.7],[48,29.5]],
   [[15,54.3],[18.5,54.8],[21,55.3],[21,57.5],[24.4,57.2],[24,59.3],[28.5,59.9],[30,60],[26,60.5],[22.5,59.9],[21.5,61],[21.5,64],[17,64],[18.8,60],[16.6,57],[15,56],[9,56],[9,54.3]]],
  land:[   // 海の上の陸(島・半島)
   [[19.6,41.2],[19.4,40.3],[20.2,39.4],[21.1,38.4],[21.3,37.6],[21.7,36.8],[22.5,36.5],[23,36.6],[23.1,37.4],[24,37.7],[24.1,38.2],[23.3,38.9],[22.9,39.5],[23.4,40.2],[22.8,41]],
   [[23.6,35.5],[24.6,35.1],[26.3,35.1],[26.2,35.3],[24.8,35.5]],
   [[14,40.6],[15.7,40],[16.2,39],[15.7,38],[16.1,37.9],[17.1,39],[16.6,39.7],[18.4,39.9],[18.4,40.4],[17,41],[14,41.8]],
   [[32.3,35],[33,34.6],[34.5,35.6],[33.4,35.3]],
   [[108.7,19.2],[109.6,18.3],[110.5,18.8],[111,19.8],[110.3,20.1],[109,19.9]],
   [[121,25.2],[122,25],[120.9,22],[120.1,23]],
   [[130,33.2],[130.9,31.3],[131.7,31.6],[132,33.4],[134.7,33.9],[135.8,33.5],[136.9,34.5],[138.8,34.7],[140.9,35.7],[141.6,38.3],[141.5,40.6],[140,41.3],[139.8,39.3],[138.6,37.4],[137,37],[136,35.7],[133,35.5],[131,34.4]],
   [[140,41.6],[141.2,43.2],[141.7,45.4],[145.3,43.6],[143.3,42]],
   [[142,46],[142.2,49],[143.2,52.5],[142.6,54.2],[143.4,49.5],[143.4,46.8]],
   [[79.8,9.6],[81.2,8.5],[81.8,7],[80.6,6],[79.8,7.2]]],
  china:[[123,53.5],[120.5,52.5],[119.5,50],[117.5,49.5],[116,48],[119.5,46.7],[115.5,45.4],[111.8,43.7],[108,42.4],[104,41.8],[100,42.6],[96.4,42.7],[95,44.2],[91,45.2],[90.5,47.5],[87.8,49.1],[85.5,47.2],[83,47],[82.3,45.2],[80.2,44.8],[80.3,42.2],[76.9,41],[73.7,39.6],[74.9,37.2],[78,35.5],[79,32.5],[81.5,30.3],[85.5,28.2],[88.8,27.5],[92,27],[95.5,28.8],[97.5,28.3],[98.5,25],[97.7,24],[99.2,22.1],[101.5,21.2],[102.2,22.6],[105.5,23.1],[106.7,22],[108,21.6],[109.7,21.2],[110.4,20.4],[110.7,21.4],[113.6,22.2],[116.7,23.3],[118.2,24.5],[119.6,25.8],[120.4,27.3],[121.6,29],[121.9,30.9],[120.9,32.5],[119.3,34.9],[120.3,36.1],[122.5,37],[121,37.6],[119,37.3],[117.8,38.8],[119.5,39.9],[121.2,40.9],[122.2,40.4],[121.4,39],[124.2,39.9],[126,41.7],[128.2,41.5],[130.6,42.6],[131.2,44.8],[133.1,45.1],[134.8,48.3],[131,47.7],[130.5,48.9],[127.5,49.8],[126,52.5]],
  hainan:[[108.7,19.2],[109.6,18.3],[110.5,18.8],[111,19.8],[110.3,20.1],[109,19.9]] };
// 旅の表: view=[西,南,東,北](横長の画面)・viewP=たて長の画面・ride='train'|'ship'・pts=通る点・from/to=地名
const CN_TRIP={
  north:{view:[72,16,137,56],viewP:[77,9,137,62],ride:'train',from:'四川',to:'北の城',pts:[[104.1,30.7],[106.5,32.4],[108.9,34.3],[110.8,35.4],[112.5,37.9],[114.5,38.1],[116.4,39.9],[119.6,40.2],[123.4,41.8],[125.3,43.9],[126.6,45.8],[125,47.4],[124.5,50.2],[122.5,52.9]]},
  north2:{view:[72,16,137,56],viewP:[77,9,137,62],ride:'train',from:'華北の要塞',to:'北の城',pts:[[110.5,41.2],[113.6,41],[116.4,39.9],[119.6,40.2],[123.4,41.8],[125.3,43.9],[126.6,45.8],[125,47.4],[124.5,50.2],[122.5,52.9]]},
  greece:{view:[12,8,128,60],viewP:[12,2,128,64],ride:'ship',from:'ギリシャ',to:'四川',china:1,pts:[[23.7,38],[30,39.6],[38,40.2],[46,40.6],[54,41],[62,41.2],[70,40.8],[78,39.6],[86,37.8],[93,35.6],[99,33],[104.1,30.7]]} };
// 30話 南の町→北の要塞(オーナー12/29「了解」): 海ぞいを北へ、大きな川をのぼってダムの下へ
CN_TRIP.south=({view:[72,14,137,54],viewP:[84,11,134,56],ride:'ship',from:'江南の町',to:'華北の要塞',pts:[[112.6,21.2],[116.8,22.3],[120,25.2],[122.6,28.6],[122.8,32],[123.2,36.4],[121.2,38.2],[118.9,37.8],[116.2,36.3],[113.4,34.9],[110.5,35],[110.8,38],[110.5,41.2]]});
CN_TRIP.north2r=Object.assign({},CN_TRIP.north2,{from:'北の城',to:'華北の要塞',pts:CN_TRIP.north2.pts.slice().reverse()});
let CN_TRAVEL_ON=false;
function cnTravel(tr,o){ o=o||{}; return new Promise(res=>{ if(!tr||CN_TRAVEL_ON){ res(null); return; } CN_TRAVEL_ON=true;
  const port=innerHeight>innerWidth, V=(port&&tr.viewP)||tr.view, lat0=(V[1]+V[3])/2, kx=Math.cos(lat0*DEG), W=(V[2]-V[0])*kx, H=V[3]-V[1];
  const px=p=>[(p[0]-V[0])*kx,(V[3]-p[1])], path=a=>a.map((p,i)=>{ const q=px(p); return (i?'L':'M')+q[0].toFixed(2)+' '+q[1].toFixed(2); }).join('')+'Z';
  const el=document.createElement('div'); el.id='cnTravel'; el.style.cssText='position:fixed;inset:0;z-index:60;background:#0d1424;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .25s;touch-action:none;';
  const pad=port?6:10, cw=Math.min(innerWidth-pad*2,(innerHeight-pad*2)*W/H), ch=cw*H/W;
  const sv=cnSvg('svg',{viewBox:`0 0 ${W.toFixed(2)} ${H.toFixed(2)}`,width:cw.toFixed(0),height:ch.toFixed(0),preserveAspectRatio:'xMidYMid meet'},el); sv.style.cssText='display:block;border-radius:10px;background:#1b2a4a;overflow:hidden;box-shadow:0 0 0 2px #33456f';
  const u=H/100;   // 線の太さの もと(地図の高さの 1/100)
  for(const a of CN_GEO.sea) cnSvg('path',{d:path(a),fill:'#0f1a33',stroke:'#3d5286','stroke-width':(u*0.35).toFixed(3),'stroke-linejoin':'round'},sv);
  for(const a of CN_GEO.land) cnSvg('path',{d:path(a),fill:'#1b2a4a',stroke:'#3d5286','stroke-width':(u*0.35).toFixed(3),'stroke-linejoin':'round'},sv);
  cnSvg('path',{d:path(CN_GEO.china),fill:'#2f4576',stroke:'#c9d6f2','stroke-width':(u*0.55).toFixed(3),'stroke-linejoin':'round'},sv); cnSvg('path',{d:path(CN_GEO.hainan),fill:'#2f4576',stroke:'#c9d6f2','stroke-width':(u*0.4).toFixed(3)},sv);
  for(let g=Math.ceil(V[0]/10)*10;g<V[2];g+=10){ const q=px([g,0]); cnSvg('line',{x1:q[0],y1:0,x2:q[0],y2:H,stroke:'#ffffff','stroke-opacity':0.05,'stroke-width':(u*0.2).toFixed(3)},sv); }
  for(let g=Math.ceil(V[1]/10)*10;g<V[3];g+=10){ const q=px([0,g]); cnSvg('line',{x1:0,y1:q[1],x2:W,y2:q[1],stroke:'#ffffff','stroke-opacity':0.05,'stroke-width':(u*0.2).toFixed(3)},sv); }
  // 道すじ(なめらかに: 点の間を細かく)
  const P0=tr.pts.map(px), P=[]; for(let i=0;i<P0.length-1;i++){ const a=P0[Math.max(0,i-1)], b=P0[i], c=P0[i+1], d=P0[Math.min(P0.length-1,i+2)]; for(let k=0;k<10;k++){ const t=k/10, t2=t*t, t3=t2*t; P.push([0.5*((2*b[0])+(-a[0]+c[0])*t+(2*a[0]-5*b[0]+4*c[0]-d[0])*t2+(-a[0]+3*b[0]-3*c[0]+d[0])*t3),0.5*((2*b[1])+(-a[1]+c[1])*t+(2*a[1]-5*b[1]+4*c[1]-d[1])*t2+(-a[1]+3*b[1]-3*c[1]+d[1])*t3)]); } } P.push(P0[P0.length-1]);
  const cum=[0]; for(let i=1;i<P.length;i++) cum.push(cum[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])); const LEN=cum[cum.length-1];
  const dstr=P.map((q,i)=>(i?'L':'M')+q[0].toFixed(2)+' '+q[1].toFixed(2)).join('');
  const train=tr.ride==='train';
  cnSvg('path',{d:dstr,fill:'none',stroke:'#8fa3cf','stroke-opacity':0.35,'stroke-width':(u*0.5).toFixed(3),'stroke-dasharray':train?`${(u*0.5).toFixed(2)} ${(u*1.1).toFixed(2)}`:`${(u*0.2).toFixed(2)} ${(u*1.4).toFixed(2)}`,'stroke-linecap':'round'},sv);
  const done=cnSvg('path',{d:dstr,fill:'none',stroke:train?'#ffffff':'#bfe6ff','stroke-width':(u*(train?0.9:0.6)).toFixed(3),'stroke-linecap':'round','stroke-linejoin':'round','stroke-dasharray':`${LEN.toFixed(2)} ${LEN.toFixed(2)}`,'stroke-dashoffset':LEN.toFixed(2)},sv);
  const tie=train?cnSvg('path',{d:dstr,fill:'none',stroke:'#1b2a4a','stroke-width':(u*0.9).toFixed(3),'stroke-dasharray':`${(u*0.28).toFixed(2)} ${(u*1.0).toFixed(2)}`,'stroke-dashoffset':0},sv):null; if(tie) tie.style.opacity=0.55;
  const place=(q,name,end)=>{ cnSvg('circle',{cx:q[0],cy:q[1],r:(u*1.5).toFixed(2),fill:end?'#ffd23a':'#ffffff',stroke:'#0d1424','stroke-width':(u*0.4).toFixed(3)},sv); const left=q[0]>W*0.72, t=cnSvg('text',{x:(q[0]+(left?-u*2.4:u*2.4)).toFixed(2),y:(q[1]+u*1.5).toFixed(2),fill:'#ffffff','font-size':(u*(port?5.2:4.6)).toFixed(2),'font-weight':'bold','text-anchor':left?'end':'start',stroke:'#0d1424','stroke-width':(u*0.9).toFixed(3),'paint-order':'stroke','font-family':'sans-serif'},sv); t.textContent=name; return t; };
  place(P[0],tr.from,false); const endT=place(P[P.length-1],tr.to,true); endT.style.opacity=0.45;
  // 乗り物の印
  const g=cnSvg('g',{},sv), s=u*(port?1.25:1.0);
  if(train){ for(let i=0;i<3;i++) cnSvg('rect',{x:(-5.2+i*3.6)*s,y:-1.3*s,width:3.2*s,height:2.6*s,rx:0.6*s,fill:i===2?'#ffd23a':'#f1f4f7',stroke:'#0d1424','stroke-width':(0.35*s).toFixed(3)},g); }
  else { cnSvg('ellipse',{cx:0,cy:0,rx:4.6*s,ry:1.9*s,fill:'#f1f4f7',stroke:'#0d1424','stroke-width':(0.35*s).toFixed(3)},g); cnSvg('path',{d:`M${-4.2*s} 0 L${-6.4*s} ${-2.2*s} L${-5.6*s} 0 L${-6.4*s} ${2.2*s}Z`,fill:'#ffd23a',stroke:'#0d1424','stroke-width':(0.3*s).toFixed(3)},g); cnSvg('rect',{x:-1.4*s,y:-0.6*s,width:3.4*s,height:1.2*s,rx:0.5*s,fill:'#7fd8ff'},g); }
  document.body.appendChild(el); requestAnimationFrame(()=>{ el.style.opacity=1; });
  const T0=o.ms||3600; let t0=performance.now()+260, fast=false, tSkip=0, kSkip=0, end=false;
  const sk=()=>{ if(!fast){ fast=true; tSkip=performance.now(); kSkip=Math.max(0,Math.min(1,(tSkip-t0)/T0)); } }; el.addEventListener('pointerdown',sk); const kd=()=>sk(); addEventListener('keydown',kd,true);
  window.CN_TRAVEL_SKIP=sk;
  const at=d=>{ let i=1; while(i<cum.length-1&&cum[i]<d) i++; const a=P[i-1], b=P[i], t=(d-cum[i-1])/Math.max(1e-6,cum[i]-cum[i-1]); return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,Math.atan2(b[1]-a[1],b[0]-a[0])]; };
  const finish=()=>{ if(end) return; end=true; removeEventListener('keydown',kd,true); window.CN_TRAVEL_SKIP=null; res({el,close:()=>{ el.style.opacity=0; setTimeout(()=>{ el.remove(); CN_TRAVEL_ON=false; },260); }}); };
  const tick=()=>{ if(end) return; const now=performance.now(); let k=fast?Math.min(1,kSkip+(now-tSkip)/350*(1-kSkip)):Math.max(0,Math.min(1,(now-t0)/T0)); const e=fast?k:(k<0.5?2*k*k:1-Math.pow(-2*k+2,2)/2), d=LEN*e, q=at(d);
    done.setAttribute('stroke-dashoffset',(LEN-d).toFixed(2)); const deg=q[2]/DEG, flip=Math.abs(deg)>90; g.setAttribute('transform',`translate(${q[0].toFixed(2)} ${q[1].toFixed(2)}) rotate(${(flip?deg+180:deg).toFixed(1)}) scale(${flip?-1:1} 1)`); endT.style.opacity=k>0.9?1:0.45;
    if(k>=1){ setTimeout(finish,fast?120:520); return; } requestAnimationFrame(tick); };
  requestAnimationFrame(tick); setTimeout(finish,T0+2500); }); }
function cnTripFor(to,at){ if(!cnOn()&&!(to==='cn_bamboo'&&at==='from_greece')) return null; if(to==='cn_genbu'&&at==='station') return CN_TRIP.north; if(to==='cn_bamboo'&&at==='from_greece'&&MAP&&!MAP.startsWith('cn_')) return CN_TRIP.greece; if(to==='cn_baiyun'&&at==='in_fleet'&&MAP==='cn_karst') return CN_TRIP.south; if(to==='cn_genbu2'&&at==='station') return CN_TRIP.north2; if(to==='cn_baiyun'&&at==='from_genbu') return CN_TRIP.north2r; return null; }
{ const _gm=goMap; goMap=async function(to,at){ let tr=null; try{ tr=cnTripFor(to,at); }catch(e){} if(!tr||TRANS) return _gm(to,at);
    TRANS=true; AUTO=null; let h=null; try{ h=await cnTravel(tr); }catch(e){} TRANS=false; const p=_gm(to,at); if(h) setTimeout(h.close,330); return p; }; }
// ---- 話選び: 21話は火のある部屋から(20話の終わりの場所) ----
{ const _cj=cnJump; cnJump=function(ep,o){ if(+ep===21&&!(o&&(o.step||o.pos))) o=Object.assign({},o,{pos:[-10,-137,Math.PI]}); return _cj(ep,o); }; }
// ---- 前の版の記録の引きつぎ(何度動いてもよい): 20・21話が四川の村の地図のまま流れていた版・19話が雪の山を通っていた版 ----
const CN_GB_POS={c40_20_1:[2,74],c40_20_8:[2,74],c40_20_11b:[-10,27],c40_20_2:[-10,22],c40_20_q1:[8,-106],c40_20_4:[-10,-121.5],c40_20_5:[-10,-121.5],c40_20_6:[-10,-137],c40_20_9b:[20,-158],c40_20_10:[20,-158],c40_20_7:[20,-158],
  c40_21_8:[-10,-137],c40_21_10b:[20,-158],c40_21_1:[20,-158],c40_21_q1:[20,-158],c40_21_2:[20,-158],c40_21_q2:[20,-158],c40_21_3:[20,-158],c40_21_g1:[20,-158],c40_21_4:[10,-82],c40_21_9b:[10,-82],c40_21_5:[10,-82]};
function cnGenbuMig(sv){ const f=sv&&sv.flags; if(!f||!f.ep30||f.c40_40) return;
  for(const id of ['c40_21_g1','c40_22_g0']){ const i=CN_STEPS.findIndex(s=>s.id===id); if(i<1) continue; const g=CN_STEPS[i], p=CN_STEPS[i-1]; if(f[p.id]&&!f[g.id]&&sv.map!==g.map) f[g.id]=1; }   // 前の版で その先まで進んでいた記録(四川の村にいる)
  if(f.c40_29&&!f.c40_30_3&&sv.map!=='cn_karst'){ delete f.c40_30_g; sv.map='cn_karst'; sv.x=0; sv.z=-74; sv.yaw=0; if(sv.viewQ) delete sv.viewQ.cn_karst; }   // 30話の頭は南の町(前の版は 先に北の要塞へ移っていた)
  let cur=null; for(const s of CN_STEPS) if(!f[s.id]){ cur=s; break; }
  if(cur&&(cur.ep===20||cur.ep===21)&&cur.id!=='c40_20_g0'&&String(cur.map).startsWith('cn_genbu')&&sv.map!==cur.map){ const p=CN_GB_POS[cur.id]||[2,74]; sv.map=cur.map; sv.x=p[0]; sv.z=p[1]; sv.yaw=Math.PI; if(sv.viewQ) delete sv.viewQ[cur.map]; } }
{ const _mg=cnMigrate; cnMigrate=function(sv){ _mg(sv); try{ cnFill(sv.flags); cnGenbuMig(sv); }catch(e){ console.warn('cnGenbuMig',e&&e.message); } }; }
window.CN_GBDBG={ tod:t=>setTime(t,true), wide:()=>CN_WIDE.k, snow:()=>!!(CN_SNOW&&CN_SNOW.visible), flag:k=>{ flag(k); }, hero:()=>CN_HERO.cur, alek:()=>CN_ALEK&&[+CN_ALEK.x.toFixed(1),+CN_ALEK.z.toFixed(1),!!CN_ALEK.rig], doors:()=>CN_GB.doors.map(L=>[L.d.id,+L.k.toFixed(2)]), hole:()=>!!(CN_GB.hole&&CN_GB.hole.m.visible), blocked:(x,z)=>!!cnGbBlocked(x,z), travel:(k,o)=>cnTravel(CN_TRIP[k],o).then(h=>{ if(h&&!(o&&o.keep)) h.close(); return !!h; }), trips:CN_TRIP,
  stand:()=>MONS.filter(m=>m.o&&m.o.stand).map(m=>({id:m.o.id,x:m.x,z:m.z,wild:m.wild,re:!!m.rematch,in:!!(m.inst&&m.inst.root.parent)})), fol:()=>FOL.map(f=>f.id) };

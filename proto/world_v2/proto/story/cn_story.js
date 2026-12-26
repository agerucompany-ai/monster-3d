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
function cnArt(k){ const base='anime_cn40_'+k.slice(4), out=[]; for(const a in CN_ART){ if(a===base||(a.length===base.length+1&&a.startsWith(base)&&!SC['c40_'+a.slice(11)])) out.push(Object.assign({k:a},CN_ART[a])); } return out.sort((x,y)=>x.k<y.k?-1:1); }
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
  // === 段1 禁区(1〜8話) ===
  c40_01_2:{ep:1,  foe:{n:'ドミニクの隊長', party:[cnHd(1004),...cnSub(1,1039,1036,1059,1042)]}, me:[FALC,BIRI,SNOP,PIRI,KROK], board:'cnVil', look:'grove', ai:{hpX:0.75,atkX:0.6}},   // 隊長(スコルン)とロボット兵(コクワッコ【仮】)・アルマド・オバケロ・パオッコ=台本「相手は五体だぞ」。リュウのビリトラとスノピ・エリーのピリポン・アレクのクロッコが並ぶ
  c40_02_2:{ep:2,  foe:{n:'野生のブラキオ', party:[cnHd1(2008),...cnSub(1,111,26,1017,1065)]}, me:[FALC,BIRI,SNOP,PIRI,KROK], board:'cnMud', look:'grove', ai:{hpX:0.42,atkX:0.26}},   // 浅い泥の岸。沼の子(ラッコン・プカッコ・アロピコ・コモリン)
  c40_03_2:{ep:3,  foe:{n:'プラテノの群れ', party:[cnHd(2007),cnFx(2007),...cnSub(1,1031,1030,1065)]}, me:[FALC,TIRA,BIRI,SNOP,KROK], board:'cnSky', look:'desert', gim:{watch:[2007],watchRun:1}, ai:{hpX:0.46,atkX:0.26}},   // 群れの頭と勝負(もう1体のプラテノは飛びまわるだけ)。谷に残った空の子(ディーグル・ピーグル・コモリン)は向かってくる
  c40_04_2:{ep:4,  foe:{n:'野生のトリケラス', party:[cnHd1(2009),...cnSub(1,179,178,1034,1033)]}, me:[FALC,TIRA,BIRI,SNOP,KROK], own:[RAPT], board:'cnWood', look:'grove', ai:{hpX:0.5,atkX:0.28}},   // ティラチがラプントに育つ。角の森の子(ベルクマ・クマッパ・ヘラツノ・カブッコ)
  c40_05_2:{ep:5,  foe:{n:'野生のリノケロス', party:[cnHd1(2043),...cnSub(1,1027,1026,1037,1036)]}, me:[FALC,RAPT,BIRI,SNOP,KROK], must:0, board:'cnRock', look:'desert', ai:{hpX:1,atkX:0.6}},   // 1回目(一行を読まずに突っこんで負ける)。雷の岩場の子(トールジン・トールキッド・アルマガネ・アルマド)
  c40_05_4:{ep:5,  foe:{n:'野生のリノケロス', party:[cnHd1(2043),...cnSub(1,1027,1026,1037,1036)]}, me:[FALC,RAPT,BIRI,SNOP,KROK], board:'cnRock', look:'desert', gim:{cut:{turn:3,atkX:0.55,msg:'雷が 止んだ！'}}, ai:{hpX:0.6,atkX:0.42}},   // 2回目(3番目の番に雷が止む=相手の攻撃が落ちる)
  c40_06_2:{ep:6,  foe:{n:'ヨルフクの群れ', party:[cnHd(1063),...cnSub(1,1062,1062,1065,1066)]}, me:[FALC,RAPT,BIRI,SNOP,KROK], board:'cnRuin', look:'grove', ai:{hpX:0.8,atkX:0.7}},   // 研究所の跡の夜(小さな勝負)。フクピィ2体・コモリン・コモリーナ
  c40_07_2:{ep:7,  foe:{n:'恐竜の王グリザウルス', party:[cnHd(2076),cnFx(RAPT),cnFx(RAPT),...cnSub(1,1070,2007)]}, me:[FALC,RAPT,BIRI,SNOP,KROK], must:0, board:'cnVal', look:'desert', gim:{watch:[RAPT]}, ai:{hpX:1,atkX:0.7}},   // 1回目(負ける)。ラプント2体は見ているだけ・王のそばの ティラノスとプラテノは向かってくる
  c40_07_4:{ep:7,  foe:{n:'恐竜の王グリザウルス', party:[cnHd(2076),cnFx(RAPT),cnFx(RAPT),...cnSub(1,1070,2007)]}, me:[FALC,RAPT,BIRI,SNOP], ban:[KROK], fuse:[FREX], board:'cnVal', look:'desert', gim:{watch:[RAPT]}, ai:{hpX:0.85,atkX:0.5}},   // 2回目。2026-12-23 オーナー「フォルコン、ラプントスタートで最初から融合できてしまう」「アレクは一度グリザウルスに負けた後ブラキオに援軍を頼みにいくので、クロッコいない設定で」: フォルンとティラチは(どの勝負とも同じく)一段目で出て、この戦いの中で フォルコン・ラプントに進化 → 2体が近づくと「ファイアレクスの融合をひらめいた！」→ 融合。アレクのクロッコは隊に入れず、仲間の窓からも選べない(ban)
  // === 段2 四川(9〜16話) ===
  c40_09_2:{ep:9,  foe:{n:'ドミニクの隊長', party:[cnHd(1005),...cnSub(1,1004,1040,1039,1037)]}, me:[FALC,RAPT,BIRI,SNOP,2009], fuse:[FREX], board:'cnVal', look:'desert', gim:{ally:[2009]}, ai:{hpX:0.9,atkX:0.75}},   // 隊長のスコルピオ・スコルン・ロボット兵(ギラクワ・コクワッコ【仮】)・アルマガネ。恐竜(トリケラス)が押し返す=自分で動く
  c40_10_2:{ep:10, foe:{n:'警備ロボット', party:[cnHd(1040),...cnSub(1,1039,1037,1036,1034)]}, me:[FALC,RAPT,BIRI,SNOP,KROK], board:'cnVil', look:'agora', ai:{hpX:0.8,atkX:0.7}},   // 配給トラックの前(小さな勝負)。警備ロボット【仮】=ギラクワ・コクワッコ・アルマガネ・アルマド・ヘラツノ
  c40_11_2:{ep:11, foe:{n:'野生のゲンシマンモ', party:[cnHd1(2013),...cnSub(1,1063,1062,1065,1066)]}, me:[FALC,BIRI,SNOP,TOMA], own:[LEPA], board:'cnSnow', look:'snow', tod:'night', ai:{hpX:0.52,atkX:0.4}},   // スノピがレパルドに育つ。夜の雪山はヤマトとリュウとトマ(エリーとアレクは村の看病)=こちらはトマのカマコロを入れて4体・相手は夜の山の子(ヨルフク・フクピィ・コモリン・コモリーナ)
  c40_13_2:{ep:13, foe:{n:'ドミニクの本隊', party:[cnHd(2038),...cnSub(1,1005,1040,1037,1060)]}, me:[FALC,RAPT,BIRI,LEPA,2008], fuse:[FREX], board:'cnPond', look:'desert', gim:{ally:[2008]}, ai:{hpX:0.8,atkX:0.6}},   // 毒の池の堤(ブラキオが自分で動く)。モスノシシ・スコルピオ・ギラクワ・アルマガネ・ボロウル
  c40_14_2:{ep:14, foe:{n:'ドミニクの隊長', party:[cnHd(1037),...cnSub(1,1036,1040,1039,1005)]}, me:[FALC,RAPT,BIRI,LEPA,KROK], own:[RAIGA], board:'cnBrdg', look:'desert', ai:{hpX:1,atkX:0.8}},   // 吊り橋(重い守り)。ビリトラがライガに育つ。アルマガネ・アルマド・ロボット兵(ギラクワ・コクワッコ【仮】)・スコルピオ
  c40_15_2:{ep:15, foe:{n:'ルーカス', party:[cnHd1(1044),...cnSub(1,179,167,1054,1034)]}, me:[FALC,RAIGA,LEPA,RAPT,KROK], board:'cnSeal', look:'agora', ai:{hpX:0.75,atkX:0.6}, rounds:[{m:1},{m:2,me:[FALC,BYAK,RAPT,KROK,PIRI],big:CN_BIG_BYAK,ai:{hpX:0.5,atkX:0.6}}]},   // 父と子(続けて2戦: 2戦目は封印がとけてビャクガ)。オーナー12/19「一騎打ちとかもいらんよ」=ルーカスは マンモガイア・ベルクマ・イリュネ・グリフォ・ヘラツノ、こちらも5体
  c40_16_2:{ep:16, foe:{n:'ドミニク', party:[cnHd(2070),...cnSub(1,1005,1037,1040,1060)]}, me:[FALC,RAPT,BYAK,2076,KROK], fuse:[FREX], big:CN_BIG_BYAK, board:'cnMine', look:'desert', gim:{ally:[2076]}, ai:{hpX:1.1,atkX:0.9}},   // 鉱山(段2の頂点。ビャクガと恐竜=台本16話「グリザウルスを先頭に」。グリザウルスが自分で動く)
  // === 段3 海門・南嶺(17〜24話) ===
  c40_17_2:{ep:17, foe:{n:'野生のアルマディオ', party:[cnHd1(1038),...cnSub(1,1037,1036,1008,1007)]}, me:CN_T5, fuse:[FREX], board:'cnRail', look:'desert', gim:{stay:1}, ai:{hpX:0.9,atkX:0.8}},   // 線路の上で丸まって動かない。日なたのレールにいる子(アルマガネ・アルマド・オキヤモ・スミヤモ)
  c40_18_2:{ep:18, foe:{n:'パオッコの群れ', party:[cnHd(1043),cnFx(1042),cnFx(1042),cnFx(26),cnFx(1030)]}, me:CN_T5, fuse:[FREX], board:'cnPort', look:'aegean', gim:{chain:1}, ai:{hpX:1.2,atkX:1,winAll:true}},   // 港の荷をあさる群れ(合図を出す頭を倒すと、残りが1回止まる)。パオドン・パオッコ2体・プカッコ・ピーグル
  c40_19_2:{ep:19, anc:{mid:3291, tier:4, tune:{hp:2.6,atk:0.9}, minions:[26,111,1051,1049]}, me:CN_T5, fuse:[FREX], must:0, hold:false, board:'cnWall', look:'aegean', wind:{axis:'v',dir:1}, gim:{float:[3291], wall:{mid:3291,rows:13,x:0.1,free:1}}},   // 青龍1回目(歯が立たない。壁の上の勝負なので、どこにいても攻撃と状態異常が払われる・奥で待たずに攻めてくる)。海の子(プカッコ・ラッコン・キバラシ・グレイスペン。青龍と同じ系統の子は置かない)
  c40_20_2:{ep:20, anc:{mid:3291, tier:4, tune:{hp:2.2,atk:0.8}, minions:[26,111,1051,1049], escX:1}, me:[FALC,RAPT,RAIGA,LEPA,HOEL], fuse:[FREX], board:'cnSea', look:'aegean', wind:{axis:'v',dir:-1}, gim:{ally:[HOEL], float:[3291], wall:{mid:3291,rows:4,x:0.2,msg:'セイリュウは 壁のそば(奥の4行)では 攻撃を払う。近づかずに 沖へ さそい出せ！',out:'セイリュウが 壁から はなれた！ 今だ！'}}},   // 青龍2回目(壁を守ることしか見ていない: 奥の4行にいる間は攻撃が払われ、当てる相手が遠い時だけ沖へ出てくる=引きはがして勝つ)。メイのホエリオスが自分で動く(台本「ホエリオス、そのまま沖へ押してくれる？」)
  c40_21_2:{ep:21, foe:{n:'森の主メテオラ', party:[cnHd1(1006),...cnSub(1,1004,1008,1020,1034)]}, me:CN_T5, fuse:[FREX], board:'cnFact', look:'agora', ai:{hpX:1.6,atkX:0.95}},   // 冷たい水の取り合い。工場の森の子(スコルン・オキヤモ・カマケン・ヘラツノ)
  c40_22_2:{ep:22, foe:{n:'ジュリア', party:[cnHd1(2046),...cnSub(1,167,1066,1027,1054)]}, me:CN_T5, fuse:[FREX], must:0, maxTurn:4, draw:1, board:'cnYard', look:'agora', ai:{hpX:1.3,atkX:0.9}},   // ジュリアのノクトライガ(4番でフェニクが割りこむ=勝負がつかない)。屋敷の子(イリュネ・コモリーナ・トールジン・グリフォ)
  c40_22_4:{ep:22, anc:{mid:2004, tier:4, tune:{hp:2.6,atk:1}, minions:[1034,1005,1063,1020]}, me:CN_T5, fuse:[FREX], must:0, maxTurn:4, board:'cnYard', look:'agora', wind:{axis:'v',dir:1}},   // 朱雀1回目(ひと羽ばたきで払われる)。熱い風に集まった子(ヘラツノ・スコルピオ・ヨルフク・カマケン)
  c40_23_2:{ep:23, foe:{n:'ジュリア', party:[cnHd1(2046),...cnSub(0.8,167,1066,1027,1054)]}, me:CN_T5, fuse:[FREX], board:'cnYard', look:'agora', ai:{hpX:1.2,atkX:0.85}},   // ノクトライガに勝ち直す
  c40_23_4:{ep:23, anc:{mid:2004, tier:4, tune:{hp:2.3,atk:0.85}, minions:[1034,1005,1063,1020]}, me:CN_T5, fuse:[FREX], board:'cnSky', look:'desert', wind:{axis:'v',dir:-1}},   // 朱雀2回目(池から遠い高い空。段3の頂点)
  c40_24_2:{ep:24, foe:{n:'ケイレブ', party:[cnHd(1060),...cnSub(1,1059,1062,1065,1063)]}, me:CN_T5, fuse:[FREX], board:'cnFact', look:'agora', ai:{hpX:1.5,atkX:1.1}},   // ダムの倉(部品を取り返す)。影の子(オバケロ・フクピィ・コモリン・ヨルフク)
  // === 段4 北(25〜32話) ===
  c40_25_2:{ep:25, foe:{n:'野生のボルケン', party:[cnHd1(1024),...cnSub(0.7,1027,1026,1008,1036)]}, me:CN_T5, fuse:[FREX], board:'cnDune', look:'desert', gim:{limit:{turns:10,msg:'送電線が 切れそうだ…'}}, ai:{hpX:1.5,atkX:0.95}},   // 送電線(10番までに勝つ=線を傷つけない)。荒野の子(トールジン・トールキッド・オキヤモ・アルマド)
  c40_26_2:{ep:26, foe:{n:'ドミニク', party:[cnHd1(2065),...cnSub(1,1005,1040,1037,1060)]}, me:CN_T5, fuse:[FREX], must:0, board:'cnPit', look:'desert', ai:{hpX:1,atkX:1}},   // スレイプニア(歯が立たず退く)
  c40_27_2:{ep:27, foe:{n:'レオン', party:[cnHd1(2077),...cnSub(1,1005,1040,1037,1060)]}, me:[BYAK,FALC,RAPT,KROK,PIRI], big:CN_BIG_BYAK, must:0, board:'cnPit', look:'desert', ai:{hpX:1,atkX:1.3}},   // リュウとビャクガの完敗(頭はビャクガ)。オーナー12/19「一騎打ちとかもいらんよ」=レオンの虎にドミニクの隊(スコルピオ・ギラクワ・アルマガネ・ボロウル)、こちらも5体
  c40_28_2:{ep:28, anc:{mid:2048, tier:3, tune:{hp:2.2,atk:0.85}, minions:[1005,1008,1040,1034], escX:0.8}, me:CN_T5, fuse:[FREX], board:'cnDune', look:'desert', wind:{dir:1}},   // 古代サジンノオロチ(砂嵐=横風)。砂の子(スコルピオ・オキヤモ・ギラクワ・ヘラツノ)
  c40_29_2:{ep:29, foe:{n:'ドミニク', party:[cnHd(2070),cnFx(2056),...cnSub(1.3,1040,1037,1060)]}, me:CN_T5, fuse:[FREX], board:'cnPit', look:'desert', gim:{dry:{key:2056, boss:2070, keyAtkX:0.6, keyX:1.3, x:3, atkX:0.5, hint:'水の道は 止まった。氷を作れない ユニフォーンを 先に たおせ！', msg:'スルヴァに 熱が こもった！ 動きが にぶい！'}}, ai:{hpX:1.1,atkX:0.9}},   // スルヴァとユニフォーン(2026-12-26 クリスユニから改名。水の道を押さえて勝つ=gim.dry: ユニフォーンは氷を作れず弱っている。先に倒すとスルヴァに熱がこもる。スルヴァからまっすぐ攻めると苦しい)。精錬所のロボット兵(ギラクワ・アルマガネ【仮】)とボロウル
  c40_30_2:{ep:30, anc:{mid:GENBU, tier:4, tune:{hp:2.8,atk:1}, minions:[1051,1049,179,111]}, me:CN_T5, fuse:[FREX], must:0, maxTurn:4, board:'cnPit', look:'desert'},   // 玄武1回目(攻撃が全部消える)。北の土地の子(キバラシ・グレイスペン・ベルクマ・ラッコン)
  c40_30_4:{ep:30, anc:{mid:GENBU, tier:4, tune:{hp:3.2,atk:0.85}, minions:[1051,1049,179,111]}, me:[FALC,RAPT,BYAK,KROK,PIRI], fuse:[FREX], big:CN_BIG_BYAK, board:'cnPit', look:'desert'},   // 玄武2回目(ファイアレクスとビャクガ)
  c40_31_2:{ep:31, foe:{n:'ドミニク', party:[cnHd(1061),...cnSub(1,1060,1059,1066,1063)]}, me:CN_T5, fuse:[FREX], board:'cnGate', look:'desert', ai:{hpX:1.5,atkX:1.05}},   // 切り札ディアボーグ(段4の頂点)。ボロウル・オバケロ・コモリーナ・ヨルフク
  // === 段5 決戦(33〜40話) ===
  c40_33_2:{ep:33, foe:{n:'北辰の隊長', party:[cnHd(2063),...cnSub(0.8,1020,1040,1037,1066)]}, me:CN_T5, fuse:[FREX], board:'cnMine', look:'desert', gim:{low:{mid:2063, r0:9, turn:3, start:[7,8], atkX:0.6, hint:'広い部屋では 大鎌が とどく。全員で 手前の 低い坑道(青い印の4行)へ さがって さそいこめ！', msg:'大鎌が 天井の梁に ひっかかった！ 今だ！'}}, ai:{hpX:1.3,atkX:1}},   // 古い坑道(せまい所へさそう=gim.low: 3番目の番からあと、全員が手前の4行(天井の低い坑道)にさがっていると、デスカマキリが追ってきて大鎌が梁にひっかかる。広い部屋で攻め合うと苦しい)
  c40_34_2:{ep:34, foe:{n:'ケイン', party:[cnHd(2051),...cnSub(1,1031,1030,1063,1034)]}, me:CN_T5, fuse:[FREX], board:'cnPort', look:'aegean', ai:{hpX:1.3,atkX:1}},   // 空から艦隊を見張るヤタクロウ。空の子(ディーグル・ピーグル・ヨルフク・ヘラツノ)
  c40_35_2:{ep:35, foe:{n:'北辰の軍', party:[cnHd(2044),...cnSub(1,1040,1039,1037,1049)]}, me:CN_T5, fuse:[FREX], board:'cnLink', look:'aegean', gim:{ice:1, fuseFree:1, sway:{mid:FREX, r0:5,r1:7,c0:3,c1:5, fall:[1039,1040,1037], x:1.5, atkX:0.7, hint:'ファイアレクスで まん中の つなぎ目を ふめば 甲板が ゆれる', msg:'甲板が 大きく ゆれた！'}}, ai:{hpX:1.3,atkX:1}},   // つないだ船の上(オーロフの氷で海が凍る・ロボット兵【仮】=ギラクワ・コクワッコ・アルマガネは ゆれで海へ落ちる・グレイスペンは残る)
  c40_36_2:{ep:36, foe:{n:'ワンのボディガード', party:[cnHd1(2005),...cnSub(1,1020,179,1040,1066)]}, me:CN_T5, fuse:[FREX], board:'cnDeck', look:'aegean', wind:{axis:'v',dir:-1}, ai:{hpX:1.9,atkX:1.1}},   // 燃える旗艦(フェニクの追い風=こちら→向こう)。ラドーグ・カマケン・ベルクマ・ギラクワ・コモリーナ
  c40_37_2:{ep:37, foe:{n:'レオン', party:[cnHd1(2077),...cnSub(1,1040,1039,1037,1020)]}, me:[BYAK,KROK,TOMA], noPick:1, big:CN_BIG_BYAK, board:'cnPort', look:'aegean', gim:{cut:{turn:3,atkX:0.6,msg:'虎が せきこんだ…'}}, ai:{hpX:0.9,atkX:0.95}},   // 白虎対雷虎(3番目の番に虎がせきこむ)。オーナー12/19「一騎打ちとかもいらんよ」=レオンの虎に北辰の兵(ギラクワ・コクワッコ・アルマガネ・カマケン)、こちらは ビャクガ(頭)・クロッコ・トマのカマコロの3体(ヤマトとエリーは先に行く=フォルコン・ラプント・ピリポンはいない)
  c40_37_4:{ep:37, foe:{n:'北辰の陸の軍', party:[cnHd(1041),...cnSub(1,1040,1039,1037,1005)]}, me:[FALC,RAPT,KROK,PIRI,HOEL], fuse:[FREX], board:'cnWall', look:'aegean', gim:{fuseFree:1,ally:[HOEL]}, ai:{hpX:1,atkX:0.9}},   // 壁の前(ロボット兵【仮】)。リュウは1戦目でレオンを止めている=フォルコン・ラプントに クロッコ・ピリポン・メイのホエリオス(自分で動く)。始めから融合できる
  c40_38_2:{ep:38, anc:{mid:2030, tier:5, tune:{hp:3.2,atk:1.8}, minions:[199,1027,1040,1066]}, me:[FALC,RAPT,KROK,PIRI], fuse:[FREX], noPick:1, must:0, maxTurn:7, board:'cnTop', look:'aegean', wind:{axis:'v',dir:1}, gim:{crush:{turn:6,msg:'激しい雷に 押し切られた…'}}},   // テンリュウ1回目(完敗)。リュウは壁の下(台本)=こちら4体。ワンの軍の子(リュバーン・トールジン・ギラクワ・コモリーナ)
  c40_39_2:{ep:39, anc:{mid:2030, tier:5, tune:{hp:3.0,atk:1}, minions:[199,1027,1040,1066]}, me:[FALC,RAPT,BYAK,KROK,PIRI], fuse:[FREX], big:CN_BIG_BYAK, board:'cnTop', look:'aegean', gim:{cut:{turn:4,atkX:0.6,msg:'水しぶき！ 首の傷が 見えた！'}} } };   // テンリュウ再戦(2026-12-24 オーナー「恐竜は上海までは来ない」=助っ人の恐竜をなくし 旅の隊の5体で・4番目の番にセイリュウの水しぶき=首の古傷があらわに。中国編でいちばん強い)
// 始めから融合できる勝負(gim.fuseFree): 台本でファイアレクスが出る話。17話からは隊が進化済みの姿で出るので、ふつうの決まり(戦いの中で進化した子がいる か 味方が1体倒れた)では融合のボタンが出ない。台本で出ない話(17・18・21・24・27・34)はそのまま
const CN_FUSE_FREE=[19,20,22,23,25,26,28,29,30,31,33,35,36,37,38,39];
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
const bt=(ep,n,map,o)=>{ const key=cnKey(ep,n); return S(Object.assign({id:key+'b',ep,kind:'battle',key,map,at:'*',F:CN_F[key]},o||{})); };
const go=(ep,id,map,to,at,o)=>S(Object.assign({id:cnKey(ep,id),ep,kind:'go',map,to,toAt:at,at:'*'},o||{}));
const tp=(ep,id,map,x,z,yaw,o)=>S(Object.assign({id:cnKey(ep,id),ep,kind:'tp',map,x,z,yaw,at:'*'},o||{}));
const fn=(ep,id,map,f,o)=>S(Object.assign({id:cnKey(ep,id),ep,kind:'fn',map,f,at:'*'},o||{}));
const BA='cn_bamboo', BD='cn_border', OA='cn_oasis', PL='cn_plateau', DW='cn_deepwood', TH='cn_thunder', LK='cn_lake', FO='cn_fossil', FR='cn_front', KU='cn_kunlun', PIL='cn_pillars', PS='cn_pass', GO='cn_gorges',
  OU='cn_outer', B='cn_bund', SE='cn_sea', FA='cn_factory', KA='cn_karst', NO='cn_north', BY='cn_baiyun', FL='cn_fleet', WA='cn_wall';
function cnSteps(){   // CN_TOD(場面ごとの時刻・cn_scenes.js)を読んでから組む(cnInit から)
// === 禁区(1〜8話) ===
go(1,'g',BA,BD,'in_bamboo',{auto:1,objAway:'丘の空の船乗り場から、中国の四川へ'});   // 第1話 見捨てられた土地(入口=四川の村に着く→すぐ村はずれへ→勝負→村の広場)
sc(1,1,BD);
bt(1,2,BD);
go(1,'g2',BD,BA,'in_border',{obj:'リュウと一緒に、四川の村へ'});
sc(1,3,BA,'村の広場',{obj:'リュウと一緒に、村の広場へ'});
go(2,'g',BA,OA,'in_border');   // 第2話 湿地の首(霧の湿地)
sc(2,1,OA,'泥の岸',{obj:'足あとを追って、泥の岸へ'});
bt(2,2,OA); sc(2,3,OA);
go(3,'g',OA,PL,'in_oasis');   // 第3話 空の群れ(空の群れの谷)
sc(3,1,PL);
bt(3,2,PL,{at:'谷の道',obj:'群れの頭のいる、谷の道へ'});
sc(3,3,PL);
go(4,'g',PL,DW,'in_plateau');   // 第4話 森の角(角の森)
sc(4,1,DW,'爪あとの道',{obj:'森の中の、爪あとの道へ'});
bt(4,2,DW); sc(4,3,DW);
go(5,'g',DW,TH,'in_deepwood');   // 第5話 雷の岩場
sc(5,1,TH);
bt(5,2,TH,{at:'黒い岩の原',obj:'雷の鳴る、黒い岩の原へ'});
sc(5,3,TH);
bt(5,4,TH); sc(5,5,TH);
go(6,'g',TH,LK,'in_thunder');   // 第6話 研究所の跡
sc(6,1,LK,'湖の入口',{obj:'霧の向こうの、崩れた建物へ'});
bt(6,2,LK); sc(6,3,LK);
go(7,'g',LK,FO,'in_lake');   // 第7話 群れの王(グリザウルスの谷)
sc(7,1,FO,'赤い崖',{obj:'谷の奥へ'});
bt(7,2,FO); sc(7,3,FO);   /* 2026-12-23 オーナー: 洞穴の場面で覚える(12/22)のをやめた。ファイアレクスの融合は 2戦目の中で、フォルンとティラチが進化して近づいた時にひらめく(battle.js の fuseFlash)。 */   /* 2026-12-22 オーナー「負けて、何か解読してこれで挑もうってなるもんよ」: ファイアレクスの融合は、1戦目に負けたあとの洞穴の場面(「一体じゃ、届かねえ」)で覚える(「ファイアレクスの融合を覚えた！」)。前は2戦目の直前にだまって覚えていた */
bt(7,4,FO); sc(7,5,FO);   // pre=洞穴の場面をもう過ぎていたセーブ用(もう覚えていれば何もしない)
go(8,'g',FO,FR,'in_fossil');   // 第8話 前線へ(前線の谷・勝負なし)
sc(8,1,FR); sc(8,2,FR);
// === 四川(9〜16話) ===
sc(9,1,FR);   // 第9話 谷の守り
bt(9,2,FR,{at:'守りの柵',obj:'谷の北の、守りの柵へ'});
sc(9,3,FR);
go(10,'g',FR,BA,'in_front');   // 第10話 ノー(四川の村の広場)
sc(10,1,BA,'村の広場',{obj:'村の広場へ'});
bt(10,2,BA); sc(10,3,BA);
go(11,'g',BA,KU,'in_front');   // 第11話 止められた配給(凍った山道)
sc(11,1,KU);
bt(11,2,KU); sc(11,3,KU);
go(12,'g',KU,BA,'in_front');   // 第12話 昔の机(四川の村・勝負なし)
sc(12,1,BA); sc(12,2,BA);
go(13,'g',BA,FR,'in_bamboo');   // 第13話 毒の水(前線の谷の毒の泥の池)
sc(13,1,FR);
bt(13,2,FR); sc(13,3,FR);
go(14,'g',FR,PIL,'in_kunlun');   // 第14話 橋(吊り橋)
sc(14,1,PIL,'吊り橋',{obj:'谷を南へ下って、吊り橋へ'});
bt(14,2,PIL); sc(14,3,PIL);
// 第15話 父と子(封印の岩)。吊り橋から歩いて戻る
sc(15,1,PIL,'封印の岩',{obj:'光っている、封印の岩へ'});
bt(15,2,PIL); sc(15,3,PIL);
go(16,'g',PIL,PS,'in_pillars');   // 第16話 鉱山を取る(四川の鉱山)
sc(16,1,PS);
bt(16,2,PS,{at:'峠',obj:'峠を越えて、鉱山へ'});
sc(16,3,PS);
// === 海門・南嶺(17〜24話) ===
go(17,'g',PS,GO,'in_pass');   // 第17話 真っ暗な四川(四川のダム→貨物の線路)
sc(17,1,GO);
bt(17,2,GO,{at:'貨物の駅',obj:'川の岸を東へ、貨物の駅へ'});
sc(17,3,GO);
go(18,'g',GO,OU,'in_gorges');   // 第18話 壁の内と外(壁の外の町→海門の港)
sc(18,1,OU);
go(18,'g2',OU,SE,'in_outer');
bt(18,2,SE); sc(18,3,SE);
go(19,'g',SE,OU,'in_sea');   // 第19話 台風(壁の外の町・古い水門)
sc(19,1,OU,['古い水門','壁の上への階段'],{obj:'町の西のはしの、古い水門へ'});
bt(19,2,OU); sc(19,3,OU);
go(20,'g',OU,SE,'in_outer');   // 第20話 青龍(海門の港と防波堤)
sc(20,1,SE,'防波堤',{obj:'港の先の、防波堤へ'});
bt(20,2,SE); sc(20,3,SE);
go(21,'g',SE,FA,'in_outer');   // 第21話 無人の森(南嶺・無人の工場の森)
sc(21,1,FA);
bt(21,2,FA,{at:'大通り',obj:'工場の森の、大通りへ'});
sc(21,3,FA);
go(22,'g',FA,KA,'in_factory');   // 第22話 朱雀(ジュリアの屋敷の中庭)
sc(22,1,KA,'ジュリアの屋敷の中庭',{obj:'南嶺を抜けて、ジュリアの屋敷へ'});
bt(22,2,KA); sc(22,3,KA);
bt(22,4,KA); sc(22,5,KA);
sc(23,1,KA);   // 第23話 現場統括
bt(23,2,KA); sc(23,3,KA);
bt(23,4,KA); sc(23,5,KA);
go(24,'g',KA,GO,'in_outer');   // 第24話 なかなおりの約束(四川のダム)
sc(24,1,GO);
bt(24,2,GO,{at:'ダム',obj:'ダムの倉へ'});
sc(24,3,GO);
// === 北(25〜32話) ===
go(25,'g',GO,NO,'in_gorges');   // 第25話 線をたどって(北の荒野・送電線の道)
sc(25,1,NO);
bt(25,2,NO,{at:'干からびた川',obj:'送電線をたどって、北へ'});
sc(25,3,NO);
go(26,'g',NO,BY,'in_north');   // 第26話 白雲の鉱山
sc(26,1,BY);
bt(26,2,BY); sc(26,3,BY);
sc(27,1,BY);   // 第27話 完敗
bt(27,2,BY); sc(27,3,BY);
go(28,'g',BY,NO,'in_baiyun');   // 第28話 虎のせき(北の荒野の砂嵐)
sc(28,1,NO);
bt(28,2,NO); sc(28,3,NO);
go(29,'g',NO,BY,'in_north');   // 第29話 水の道(精錬所)
sc(29,1,BY);
bt(29,2,BY); sc(29,3,BY);
sc(30,1,BY);   // 第30話 玄武と川
bt(30,2,BY); sc(30,3,BY);
bt(30,4,BY); sc(30,5,BY);
go(31,'g',BY,NO,'in_baiyun');   // 第31話 北の門
sc(31,1,NO);
bt(31,2,NO,{at:'北の門',obj:'南へ下って、北の門へ'});
sc(31,3,NO);
go(32,'g',NO,BY,'in_north');   // 第32話 レオンの裏切り(鉱山の事務所・勝負なし)
sc(32,1,BY); sc(32,2,BY);
// === 決戦(33〜40話) ===
sc(33,1,BY);   // 第33話 落ちる南嶺(古い坑道)
bt(33,2,BY); sc(33,3,BY);
go(34,'g',BY,FL,'in_baiyun');   // 第34話 港の艦隊(広東の港)
sc(34,1,FL);
bt(34,2,FL,{at:'港の岸壁',obj:'古い線路の駅から、港の岸壁へ'});
sc(34,3,FL);
// 第35話 囮と朱雀の風(岸壁から歩いて、渡し板→つないだ船)
sc(35,1,FL,['つないだ船','渡し板'],{obj:'渡し板を渡って、つないだ船へ'});
bt(35,2,FL); sc(35,3,FL);
sc(36,1,FL);   // 第36話 紅蓮の海、壁の上の本陣(旗艦)
bt(36,2,FL); sc(36,3,FL);
go(37,'g',FL,OU,'in_sea',{ride:{at:'冷たい水の船着き場',n:'船に乗る'},obj:'港の船着き場から、船で海門へ'});   // 第37話(海をこえるので、船着き場で「船に乗る」) 白虎対雷虎／壁をのぼる(壁の外の町)
sc(37,1,OU);
bt(37,2,OU); sc(37,3,OU);
bt(37,4,OU,{at:'壁の上への階段',obj:'町の西の、壁の上への階段へ'}); sc(37,5,OU);
go(38,'g',OU,WA,'in_outer');   // 第38話 真の切り札(防潮堤の上)
sc(38,1,WA,'*',{near:[-16,0,7],obj:'壁の上を西へ、古い水門の上へ'});   // 古い水門の手前(壁の上は x=-24 の柵から西=ワンの本陣へは入れない)
bt(38,2,WA); sc(38,3,WA);
sc(39,1,WA);   // 第39話 夜明けまで
bt(39,2,WA); sc(39,3,WA);
sc(40,1,WA);   // 第40話 ひとつになる大地(壁の上→歩いて海門の港へ。防波堤の先の船で北欧へ)
go(40,'g2',WA,SE,'in_outer',{obj:'壁を下りて、海門の港へ'});
sc(40,2,SE,'*',{post:()=>{ flag('cn_dragon'); flag('c30'); }});   // c30=北欧編の始まり(本体の onFlag が egSkip で北欧へつなぐ)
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
async function cnStep(s){ const f=GF(); if(!f.cn40Mig) f.cn40Mig=1;   // 40話版で始めた印(古いセーブの移しかえ cnMigrate をかけない)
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
    if(!win&&s.F.must){ delete f[s.id+'_b']; CN_RETRY=true; saveGame(); objUpdate(); return false; } }   // 勝つまで: その場の「もう一度勝負」のボタンから(ギリシャ編と同じ)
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
      const now=MNAME[u.mid]; if(!now) continue; for(const m of chain){ const nm=MNAME[m]; if(!nm||nm===now) continue; t=t.replace(new RegExp('(^|[^ァ-ヶー])'+nm,'g'),(x,a)=>a+now); } }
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
const CN_LINKS={cn_bamboo:['cn_border','cn_front'], cn_border:['cn_bamboo','cn_oasis'], cn_oasis:['cn_border','cn_plateau'], cn_plateau:['cn_oasis','cn_deepwood'], cn_deepwood:['cn_plateau','cn_thunder'], cn_thunder:['cn_deepwood','cn_lake','cn_volcano'], cn_volcano:['cn_thunder','cn_north'],   /* 2026-12-21 ダーインシャン火山(前の名前=黒い火山。雷の岩場の東と 北の荒野の東・寄り道。物語では通らない) */
  cn_lake:['cn_thunder','cn_fossil'], cn_fossil:['cn_lake','cn_front'],
  cn_front:['cn_fossil','cn_bamboo','cn_kunlun'], cn_kunlun:['cn_front','cn_pillars'], cn_pillars:['cn_kunlun','cn_pass'], cn_pass:['cn_pillars','cn_gorges'], cn_gorges:['cn_pass','cn_outer','cn_north'], cn_outer:['cn_gorges','cn_sea','cn_factory','cn_wall'], cn_sea:['cn_outer'],
  cn_factory:['cn_outer','cn_karst'], cn_karst:['cn_factory','cn_fleet'], cn_north:['cn_gorges','cn_baiyun','cn_volcano'], cn_baiyun:['cn_north','cn_fleet'], cn_fleet:['cn_baiyun','cn_karst'], cn_wall:['cn_outer']};
const CN_SIDEMAP=['cn_volcano'];   // 寄り道の地図(物語では通らない。出口に旗なし・入っても物語の地図へ戻されない)。物語の道すじ(cnRoute)は寄り道の地図を通りぬけない(雷の岩場→火山→北の荒野 の近道を道すじにしない)
// 寄り道の地図の出口(地図の exits[].side): 出た先が「物語で今いるはずの地図」でない時は通さない(出ると すぐ物語の地図へ戻されてしまうので)。物語が終わったあと・試しの遊びは どちらへも出られる。どの出口も通れない時(古いセーブ)は全部通す
function cnSideExitOk(e){ try{ if(TESTMODE||!cnOn()||!SAVE||SAVE.flags.c40_40) return true; const s=cnCur(); if(!s||s===CN_STEPS[0]) return true;
  const ok=to=>{ if(s.kind==='go'&&!s.auto&&!s.ride){ const R=cnRoute(s.map,s.to); return !!(R&&R.includes(to)); } return s.map===to||(s.kind==='go'&&s.to===to); };
  return ok(e.to)||!(D.exits||[]).some(x=>ok(x.to)); }catch(err){ return true; } }
function cnRoute(from,to){ if(!from||!to||!CN_LINKS[from]) return null; const prev={[from]:from}, q=[from];
  while(q.length){ const c=q.shift(); if(c===to) break; for(const n of CN_LINKS[c]||[]) if(!(n in prev)&&(n===to||!CN_SIDEMAP.includes(n))){ prev[n]=c; q.push(n); } }
  if(!(to in prev)) return null; const R=[to]; while(R[0]!==from) R.unshift(prev[R[0]]); return R; }   // [from, …, to]
function cnNextHop(from,to){ if(from===to) return null; const R=cnRoute(from,to); return R?R[1]:null; }
function cnGoStep(){ const s=cnOn()?cnCur():null; return s&&s.kind==='go'&&!s.auto&&!s.ride&&MAP!==s.to?s:null; }   // 歩いて地図を移る段(今ここ)
function cnRideStep(){ const s=cnOn()?cnCur():null; return s&&s.kind==='go'&&s.ride&&MAP===s.map?s:null; }   // 乗り場から移る段(今その地図にいる)
function cnRideHere(s){ return !!s&&(Array.isArray(s.ride.at)?s.ride.at:[s.ride.at]).includes(zoneAt(HERO.x,HERO.z)); }
async function cnRide(){ const s=cnRideStep(); if(!s||!cnRideHere(s)||TRANS||ENC||STORY) return; await goMap(s.to,s.toAt); }   // 着いたら grArrive→cnRun が段を済みにする
// 今の行き先の地点 {x,z,t,exit}(地図の赤い印・黄色の印)。出口へ向かう段は出口のまん中
function cnTarget(){ try{ const s=cnOn()?cnCur():null; if(!s||!D) return null;
  const g=cnGoStep(); if(g){ const e=grExitTo(g.to); if(!e) return null; const r=e.r; return {x:(r[0]+r[2])/2,z:(r[1]+r[3])/2,t:(CN_MAPJ[e.to]||e.to)+'へ',exit:r}; }
  if(s.map!==MAP) return null;
  const pt=n=>{ const p=grAreaPt(n); if(p) return p; const a=(D.areas||[]).find(a=>a.n===n); return a&&(a.pt||a.c||(a.r&&[(a.r[0]+a.r[2])/2,(a.r[1]+a.r[3])/2]))||null; };
  if(s.kind==='go'){ if(!s.ride) return null; const n=Array.isArray(s.ride.at)?s.ride.at[0]:s.ride.at, p=pt(n); return p?{x:p[0],z:p[1],t:s.ride.n,ride:1}:null; }
  if(s.near) return {x:s.near[0],z:s.near[1],t:'ここ',r:s.near[2]};
  if(s.at&&s.at!=='*'){ const n=Array.isArray(s.at)?s.at[0]:s.at, p=pt(n); return p?{x:p[0],z:p[1],t:n}:null; }
  return null; }catch(e){ return null; } }
// 歩いて行く先(乗り場・その点・その場所)の上の黄色の印(出口の印は本体の grGoMarkTick)。着いたら消える
// ---- 地図に立っている相手・恐竜たち(2026-12-24 オーナー「ドミニクの手下とかいって姿ない。グリザウルスの姿もなかったし、マップ上にいないこと多すぎる」) ----
//   今の段から先の、同じ話・同じ地図の勝負の相手(表 CN_F の隊)を、勝負が始まる所の先に立たせる。人は 3D のある人だけ(ドミニク・隊長・ルーカス・ジュリア)、ロボット兵は形を作る。勝ったら、人とロボットは引きあげ、野生の恐竜はその地図に残る。
//   CN_HERD=物語でその土地にいる恐竜たち(8話で前線の谷へ来た群れ)
const CN_BIGH={2084:6,2008:6.5,2076:5.2,2009:3.8,2043:3.4,2007:2.6,1005:2.3,1006:3.2,2070:4.6,2056:3,1044:3.8,3291:7,2004:5.5,2030:7,2065:3,2077:3.4,2041:2.8,2013:3.6,2046:2.8,1061:2.8,2063:3,2051:2.6,2044:3.4,2005:3.6,1038:2.2,1024:2.2,2048:5.5,2038:2.8,1040:1.6,1037:1.4,1041:2.2,1060:1.7,1070:3,1043:2};
const CN_MAN={'ドミニク':['glb:cn_dominic2',1.7],'ドミニクの隊長':['glb:grunt',1.7],'ドミニクの本隊':['glb:grunt',1.7],'北辰の隊長':['glb:grunt',1.7],'ルーカス':['glb:stavros',1.7],'ジュリア':['glb:cn_julia',1.62]};
const CN_ROBO={c40_01_2:4,c40_09_2:4,c40_13_2:3,c40_14_2:4,c40_16_2:3,c40_29_2:3,c40_31_2:4,c40_33_2:2,c40_35_2:4,c40_37_4:4};
const CN_HERD=[{map:'cn_front',from:'c40_08_1',until:'c40_16_1',L:[[2076,28,-30],[2008,44,-44],[2009,38,-12],[2043,20,-44],[1042,40,-34]]}];
let CN_CAST={key:null,map:null,L:[]};
const cnHgt=id=>{ if(CN_BIGH[id]) return CN_BIGH[id]; const st=(MSTAGE_OF(id)); return st===3?2:(st===2?1.3:0.8); };
function MSTAGE_OF(id){ let n=1; try{ const back={}; for(const k in MEVO) if(MEVO[k]) back[MEVO[k]]=+k; let b=+id; while(back[b]&&n<3){ b=back[b]; n++; } if(+id>=2000) n=3; }catch(e){} return n; }
function cnRobo(){ const B=new Builder(); CUR={B,cols:[],dyn:[],extra:[]}; const K=0x24262c, K2=0x3a3d46, G=0xc9a23a;   // 黒い体・金のふち・赤い目(場面の絵のロボット兵の形)
  P_(rbox(0.92,0.7,0.56,0.09,1),K,T(0,1.32,0)); P_(rbox(0.96,0.06,0.6,0.03,1),G,T(0,1.62,0)); P_(rbox(0.5,0.3,0.42,0.06,1),K2,T(0,0.9,0)); P_(rbox(0.36,0.34,0.36,0.08,1),K,T(0,1.86,0.02)); B.add(rbox(0.28,0.06,0.04,0.01,1),MAT.glow,T(0,1.88,0.2),{col:0xff3020});
  for(const s of [-1,1]){ P_(rbox(0.36,0.4,0.44,0.09,1),K2,T(s*0.62,1.5,0)); P_(rbox(0.38,0.05,0.46,0.02,1),G,T(s*0.62,1.36,0)); P_(rbox(0.22,0.44,0.24,0.05,1),K,T(s*0.66,1.08,0.02)); P_(rbox(0.28,0.42,0.32,0.06,1),K2,T(s*0.66,0.72,0.06)); P_(rbox(0.24,0.4,0.28,0.05,1),K,T(s*0.24,0.62,0)); P_(rbox(0.32,0.42,0.4,0.06,1),K2,T(s*0.25,0.23,0.03)); P_(rbox(0.34,0.05,0.42,0.02,1),G,T(s*0.25,0.42,0.03)); }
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
function cnCastList(w){ const F=cnFNow(w.s)||w.s.F, L=[]; if(!F) return L; const ids=F.anc?[F.anc.mid].concat((F.anc.minions||[]).slice(0,2)):F.foe.party.map(x=>+(x.mid||x)); const man=!F.anc&&CN_MAN[F.foe.n], wild=!F.anc&&(w.s.ep<=7||w.s.ep===17)&&/野生|群れ|王|主/.test(F.foe.n);   // 勝負のあとも残るのは 野生の恐竜だけ(四神などは去る)
  if(w.calm&&!wild) return L; const h0=cnHgt(ids[0]);
  L.push({id:ids[0],h:h0,u:man?-1.2-h0*0.5:0,v:h0*0.4}); if(man) L.push({man:F.foe.n,u:1.1,v:0});
  if(!w.calm){ const nr=CN_ROBO[w.s.key]||0; for(let i=0;i<nr;i++) L.push({robo:1,u:(i-(nr-1)/2)*1.7+0.6,v:3.2+h0*0.3}); let side=1, off=h0*0.5+1.4; ids.slice(1,nr?3:5).forEach((id,i)=>{ const h=cnHgt(id); L.push({id,h,u:side*(off+h*0.3),v:0.8+(i>>1)*1.6}); if(side<0) off+=h*0.6+1; side=-side; }); }
  return L; }
const CN_FLY={2004:3.2,2030:3.2,3291:2.2};   // 浮いている子は 歩けない所の上でもよい
function cnCastFree(x,z,h,ids){ const r=Math.min(1.6,0.3+h*0.18); if(!(ids&&CN_FLY[+ids.id])&&(!walkOK(x,z)||!colFree(x,z,r))) return false; if(Math.hypot(x-HERO.x,z-HERO.z)<2.4+h*0.4) return false; for(const a of CN_CAST.L){ if(a.x!=null&&a!==ids&&Math.hypot(a.x-x,a.z-z)<(a.h+h)*0.3+0.5) return false; } return true; }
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
  const B=CN_CAST.base; for(const a of CN_CAST.L){ if(a.x!=null||a.no) continue; let cx,cz,yaw; if(a.fx!=null){ cx=a.fx; cz=a.fz; yaw=Math.atan2(HERO.x-cx,HERO.z-cz); } else { const h0=CN_CAST.L[0].h||1, fwd=4.2+h0*0.62+a.v; cx=B.x+B.dx*fwd-B.dz*a.u; cz=B.z+B.dz*fwd+B.dx*a.u; yaw=Math.atan2(-B.dx,-B.dz); }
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
const CN_MAPJ={cn_bamboo:'四川の村',cn_border:'四川の村はずれ',cn_oasis:'霧の湿地',cn_plateau:'空の群れの谷',cn_deepwood:'角の森',cn_thunder:'雷の岩場',cn_volcano:'ダーインシャン火山',cn_lake:'研究所の跡',cn_fossil:'グリザウルスの谷',cn_front:'前線の谷',cn_kunlun:'凍った山道',cn_pillars:'吊り橋と封印の岩',cn_pass:'四川の鉱山',cn_gorges:'四川のダム',
  cn_outer:'海門・壁の外の町',cn_bund:'海門・壁の内の町',cn_sea:'海門の港',cn_factory:'南嶺・無人の工場の森',cn_karst:'南嶺',cn_north:'北の荒野',cn_baiyun:'白雲の鉱山',cn_fleet:'広東の港',cn_wall:'海門・防潮堤の上',cn_capital:'古い都'};
function cnObjText(f){ const s=cnCur(); if(!s) return null; if(CN_RETRY&&s.kind==='battle') return 'もう一度、勝負する';
  if(s.kind==='go'&&!s.auto&&!(s.ride&&MAP!==s.map)){ if(s.ride) return s.obj||(CN_MAPJ[s.to]+'へ'); const h=cnNextHop(MAP,s.to), t=s.obj||(CN_MAPJ[s.to]+'へ'); return (h&&h!==s.to)?(CN_MAPJ[s.to]+'へ（'+CN_MAPJ[h]+'を通って）'):t; }
  if(MAP!==s.map) return s.objAway||(CN_MAPJ[s.map]+'へ'); return s.obj||''; }
const CN_OLD=['cn_bund','cn_bamboo','cn_dojo','cn_plateau','guard_w','cn_fossil','cn_kagu','cn_karst','guard_s','cn_pillars','cn_gorges','guard_n','cn_thunder','cn_nue','cn_sajin','cn_capital','cn_champ','cn_kunlun','cn_setsu','cn_sea','cn_ransom','cn_dragon'];   // 本体の古い中国の並び(目的の表示)を飛ばすための旗

// ---- 古いセーブ(30話版・24話版の中国編を進めていた人): 一度だけ(旗 cn40Mig) ----
//  途中だった人(前の版の段の旗あり・c30 なし)=新しい1話の頭から(中国の地図にいたら四川の村へ移す)。手持ち・Lv・図鑑・お金はそのまま
//  終わっていた人(c30 あり)=新しい中国編は「済み」(40話の旗を全部立てる)。先(北欧)はそのまま
function cnMigrate(sv){ const f=sv&&sv.flags; if(!f) return;
  if(f.cn40Mig) return; f.cn40Mig=1; if(!f.ep30) return;
  const old=Object.keys(f).some(k=>/^c(0[1-9]|[12]\d|30)_[0-9a-z]+$/.test(k)||/^c24_\d\d(_|$)/.test(k));   // 前の版の段の旗
  if(f.cn_dragon&&!f.c30) f.c30=1;
  if(f.c30){ for(const s of CN_STEPS){ f[s.id]=1; if(s.kind==='battle') f[s.id+'_b']=2; if(s.last) f['c40_'+pad2(s.ep)]=1; } return; }
  if(old){ for(const k of Object.keys(f)) if(/^c24_/.test(k)) delete f[k]; if(typeof sv.map==='string'&&sv.map.startsWith('cn_')){ sv.map='cn_bamboo'; sv.x=sv.z=null; } } }
function cnMigGive(){}

// ---- 地図に置いた人(regions の c40:1 の人)に話しかけた時の一言。台本(台本_中国編_40話版)の本人の台詞をそのまま。[今の話, 台詞]=今の話がその数以上の時に出る(下ほど後・41=40話が終わったあと) ----
//  地図は物語が終わるまで自由に歩けないので、物語の途中で話せるのは「歩いて行く場面の前」と「負けてもう一度の前」だけ(四川の村=10話・南嶺=22〜23話・白雲の鉱山=26〜33話)。ほかは40話のあと
const CN_TALK={
  'ルーカス':[[11,'ヤマトさん、リュウ。ありがとうございました。'],[13,'村のことは、村のみんなで決める。薬は、ありがたく受け取るよ。'],[17,'ヤマトさん、リュウ、みなさん。鉱山を守ってくださって、ありがとうございます。'],[25,'……ありがとう、タオさん。みなさん。'],[41,'いつでも戻ってきてください、ヤマトさん。この土地は、みなさんの居場所でもあります。']],
  'アーサー':[[10,'北の動きには、これまで以上に気をつけます。'],[15,'……村は守れました。橋は、またいつか架け直せばいいのです。'],[41,'道中、お気をつけて。']],
  'トマ':[[2,'いっぱい食べて、早く元気になろうね、カマコロ。'],[10,'やったあ！ 追い返したよ！'],[11,'やったあ！ これでみんな食べられるね！'],[14,'やったあ！ 村を守ったよ！'],[25,'カマコロ、ついたよ！ 電気が戻ったよ！'],[41,'ヤマト、これ持ってってよ！ うちで作った干し芋、ぜんぶ詰めたんだ！']],
  'ショーン':[[41,'……これからは、壁の内も外もなく、やり直しましょう。']],
  'メイ':[[41,'兄さんが自分で決めたことだよ。わたしは、救助隊の仕事に戻る。']],
  'ジュリア':[[22,'勝負で示しなさい。私に勝てたら、話を聞きます。'],[23,'ヤマトくん。きのう負けたばかりで、もう一度とは。'],[24,'部品と技術者の件、明日、工場へ来なさい。'],[41,'私も、南嶺の代表を降ります。次の形は、みなさんと一緒に決めます。']],
  'ゲイリー':[[23,'坊主、無茶をするな！ あの鳥は、だれの手にも負えんのだ！'],[24,'……ほう。あの鳥を、空で押し返したか。'],[41,'運ぶ段取りなら、わしが港の連中と組んで見とこう。']],
  'タオ':[[22,'すっごい！ ジュリアさんのノクトライガ、今日の出力も完璧だ！ 数値がぜんぜんぶれてない！'],[23,'すごい速さだ……！ さすがジュリアさんのノクトライガです！'],[24,'はいっ、ジュリアさん！ 今すぐ開けます！'],[41,'川の水をきれいにする装置、ぼくが図面を引きます！ すっごいのを作りますよ！']],
  '鉱山の年寄り':[[26,'さあ、奥へおいで。ここはドミニクの番犬も入ってこないからね。'],[28,'入口の鉄の板も、半分だけふさいで帰っていったよ。人が通れるくらいは、あいてる。'],[29,'精錬所を止めるなら、これが役に立つかもしれん！'],[31,'……冷たい……。ほんとに、川の水が戻ってきたんだね……。'],[32,'ありがとな、若いのたち。おかげで外へ出られたよ。'],[34,'そうだ。この土地は、おれたちが守るよ。'],[41,'わしは賛成だ。これで、川も工場も残る。']],
  '鉱山の年寄り#2':[[26,'こっちだ、ついておいで！'],[29,'男の子は、痛い時は笑うもんだよ。'],[31,'初めてさわったよ……きれいな水だ……。']],   // 二人目(年寄りのばあさん・年寄りＢ)
  'ドミニク':[[41,'……ふん。おれの工場が動くなら、乗ってやる。']] };
const cnEpNow=()=>{ const f=GF(); let n=0; for(let e=1;e<=40;e++) if(f['c40_'+pad2(e)]) n=e; return n+1; };   // 今の話(済んだ話のいちばん後＋1)
function cnTalkLine(o){ if(!o||!o.c40) return null; const two=o.n==='鉱山の年寄り'&&/folk9|petra/.test(o.m||''); const T=CN_TALK[o.n+(two?'#2':'')]; if(!T) return null; const ep=cnEpNow(); let t=null; for(const [e,x] of T) if(ep>=e) t=x; return t; }

// ---- 確かめ用: 中国編の第 ep 話の頭から、物語つきで始める(test=1 の「全部ためす」→ワープの一番下。ふつうの記録とは別の鍵に書く) ----
const CN_JUMP_KEY='w2_save_cn40_v1';
async function cnJump(ep){ ep=Math.max(1,Math.min(40,+ep||1)); const sv=await testSaveNew(); delete sv.test;
  const f=sv.flags={arrived:1,king:1,ep30:1,cn40Mig:1,cn_bund:1,cn_bamboo:1}; let first=null;
  for(const s of CN_STEPS){ if(s.ep>=ep){ first=first||s; continue; } f[s.id]=1; if(s.kind==='battle') f[s.id+'_b']=2; if(s.last) f['c40_'+pad2(s.ep)]=1; }
  sv.prog.arc='china'; sv.prog.partyMax=5; sv.map=first.map; sv.x=sv.z=sv.yaw=null; if(first.map==='cn_wall'){ sv.x=-16; sv.z=0; sv.yaw=-1.5708; }   /* 壁の上の話(39・40話)は、前の話の勝負の場所(柵の東)から */ sv.tod=first.todE||'noon';
  if(ep>7) sv.prog.fusions=Object.assign(sv.prog.fusions||{},{[FREX]:1});
  $('warp').classList.remove('on'); PAUSED=true; TESTMODE=false; SKEY=CN_JUMP_KEY; NOSAVE=true; testHud(); CN_RETRY=false;   // 読みこみが終わるまで記録しない(今の地図の場所で上書きされないように)
  try{ localStorage.setItem(CN_JUMP_KEY,JSON.stringify(sv)); }catch(e){}
  try{ await contGame(sv); } finally{ NOSAVE=false; } }

// ---- 本体とギリシャのしかけにつなぐ(ここで包む。本体の html は直さない) ----
function cnInit(){ for(const k in CN_SC) for(const L of CN_SC[k]) if(L&&L.w==null) L.keep=1;   // 語りは全部出す(名前の入る語りを消す仕組み narDrop は、まとめた文にはかけない)
  fetch('intro/cn40_art.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).then(j=>{ for(const k in j){ const v=j[k]; if(!v) continue; CN_ART[k]=v; if(v.use) continue; if(v.v) BG_VER[k]=v.v; if(v.has!=null) IMG_HAS[k]=String(v.has); } }).catch(()=>{});
  Object.assign(SC,CN_SC); cnSteps(); toastEl.style.zIndex=40; Object.assign(WHO,{hao:'リュウ'});
  GR_BOARD_T.i='ice'; for(const k in CN_BOARDS) GR_BOARDS[k]=CN_BOARDS[k];
  for(const k in CN_F){ const F=CN_F[k]; GR_SCRIPT[F._ep]={head:1, nohead:((F.gim&&F.gim.ally)||[]).slice()}; }   // 2026-12-20 オーナー「フォルコンスタートじゃなくて毎回フォルンスタートにして」: ギリシャ編と同じ決まり(grFightOpt の head:1)=表の隊は一段目(フォルン・ティラチ・ビリトラ・スノピ…)で出て、勝負の中でふつうに進化する(表の姿までは進化できる・頭の「進化！」の演出はなし)。自分で動く助っ人(gim.ally のホエリオス)は表の姿のまま。融合の子(ビャクガ・恐竜)は一段目が無いのでそのまま。ファイアレクスは フォルン→フォルコン・ティラチ→ラプント に進化してから融合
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
  // 勝負の盤・風・専用の決まり(隊と相手は grFightOpt が表から組んだあと)
  const _bo=grBattleOpt; grBattleOpt=function(e,opt){ _bo(e,opt); if(!storyOn()) return; const s=cnStepOf(e);
    if(s&&s.F){ const F=(e.gr&&e.gr.F)||s.F; if(F.wind) opt.wind=typeof F.wind==='object'?Object.assign({},F.wind):true; if(F.maxTurn){ opt.maxTurn=F.maxTurn; opt.quietTL=true; if(F.draw) opt.cutDraw=true; }   /* 打ち切りの番は画面に出さない(残りの番・決戦・時間切れの字)。draw=打ち切りは引き分け(22話) */ if(F.gim){ opt.gim=Object.assign({},F.gim); if(F.gim.phase) opt.gim.phase=Object.assign({},F.gim.phase,{grid:F.gim.phase.grid.map(r=>r.split('').map(c=>GR_BOARD_T[c]||'plain'))}); } if(F.special) opt.special=Object.assign({},F.special); if(F.size) opt.size=F.size;
      if(F.big) opt.bigMids=Object.assign({},F.big);   // こちらの大きい子(ビャクガ)
      if(opt.player){ const Pg=window.Progress, fk=(Pg&&Pg.fusionKnownList)?Pg.fusionKnownList().slice():[];   /* 2026-12-22 オーナー「融合は覚えた融合だけ。覚えたら 素材の2体(2段目以上)が盤にいればいつでも」「覚えていなくてもその勝負では使える、は意味がわからん」: できる融合=覚えた融合(全部)。表の fuse(ファイアレクス)は7話の洞穴の場面で覚える(CN_LEARN_SC)。そこを通らずに来た時は 勝負の中の「ひらめき」(本体の grFlashOf=grFightOpt が opt.fuseFlash に入れる)。前=表の fuse は覚えていなくても その勝負だけ使えた */
        opt.player.fusionKnown=fk; opt.fusionUnlocked=!!fk.length; }
      if(F.hold===false) opt.bossHold=false;
      if(F.anc&&opt.enemy&&opt.enemy.ancient&&(F.anc.minions||[]).length){ const A=opt.enemy.ancient; A.tune=Object.assign({},A.tune,{escort:F.anc.minions.length, escortMids:F.anc.minions.slice(), escortSt:1, escortX:F.anc.escX||0.5, minions:0}); A.minions=[]; } }   // 2026-12-19 5対5: 古代の minions は始めからそばに並べる(battle.js の escort。表の姿のまま=escortSt:1・体力と攻撃は escX 倍)。目覚めで呼び足しはしない(minions:0)
      // hold:false=古代が奥で待たずに始めから攻めてくる(19話)
    if(e.m&&!e.m.stub&&CN_ELDER[+e.m.o.id]){ const to=CN_ELDER[+e.m.o.id]; opt.recruit=l=>Progress.learnBoss(Object.assign({},l,{mid:to})); } };   // 地図に残った青龍の再戦: 倒すとふつうの姿で覚える
  const _ab=grAfterBattle; grAfterBattle=function(e,win){ const s=storyOn()&&cnStepOf(e); if(s){ SAVE.flags[s.id+'_b']=win?2:1; return {after:null,next:()=>cnRun(),keep:true}; } return _ab(e,win); };
  // 着いた時: 再戦の印・地図を移る段は道すじの出口を歩いて通る(2026-12-20)。道すじの外にいる時・ほかの段で地図がずれている時だけ、今の段の地図へ移す
  const _ar=grArrive; grArrive=function(){ cnTrials(); _ar();
    if(CN_SIDEMAP.includes(MAP)) return;   // 2026-12-21 寄り道の地図(ダーインシャン火山)にいる間は、物語の地図へ移さない(自分で歩いて戻る)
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
  window.CN_DBG={ cast:()=>({key:CN_CAST.key,L:CN_CAST.L.map(a=>({id:a.id||a.man||'robo',x:a.x,z:a.z,no:a.no||0,in:!!(a.g||(a.m&&a.m.inst)||(a.n&&a.n.rig))}))}), simOpt:(k,ri)=>{ const F0=CN_F[k], s=CN_STEPS.find(x=>x.F===F0), F=(F0.rounds||[F0])[ri||0]; let e, enemy; if(F.anc){ const o={id:F.anc.mid, ancient:1, tier:F.anc.tier, lv:F.lv, h:1.6, size:9}; e={type:'wild', m:{o,stub:1}, gr:{s,F}, cn:s}; enemy={party:[{mid:o.id,lv:F.lv,fixed:true}], ancient:{tier:o.tier,minions:[]}}; } else { e={type:'trainer', n:{o:{n:F.foe.n}}, gr:{s,F}, cn:s}; enemy={name:F.foe.n, party:F.foe.party.map(x=>Object.assign({lv:F.lv},x))}; } const opt={kind:F.anc?'ancient':'trainer', size:9, terrainTheme:'plain', backdrop:'olive', player:{items:{}}, enemy}; Progress.prepare(opt,{area:MAP}); opt.fusionUnlocked=true; grBattleOpt(e,opt); return opt; }, loadBt:()=>window.startBattle?Promise.resolve():loadScript('../battle/battle.js?v=20261227a'),   /* 確かめ用(shots/_tool/sim5.py): 表の勝負の opt を組むだけ(AI同士のシム用) */ cur:()=>{ const s=cnCur(); return s&&{id:s.id,ep:s.ep,map:s.map,at:s.at,kind:s.kind,must:s.F?s.F.must:null,to:s.to,near:s.near,ride:s.ride,auto:s.auto}; }, goal:()=>{ const t=cnTarget(), s=cnCur(); return t&&Object.assign({hop:s&&s.kind==='go'?cnNextHop(MAP,s.to):null},t); }, route:cnRoute, rideHere:()=>{ const s=cnRideStep(); return !!(s&&cnRideHere(s)); }, steps:CN_STEPS, run:()=>cnRun(), here:()=>cnHere(cnCur()), obj:()=>cnObjText(GF()), retry:()=>CN_RETRY, fights:CN_F, art:CN_ART, join:cnJoin, jump:cnJump, talk:cnTalkLine, epNow:cnEpNow, npcs:()=>NPCS.map(n=>({n:n.o.n,m:n.o.m,x:n.x,z:n.z,c40:n.o.c40,vis:npcShown(n),rig:!!n.rig,line:cnTalkLine(n.o)})),
    st:()=>({TRANS:!!TRANS,STORY:!!STORY,ENC:!!ENC,PAUSED:!!PAUSED,RUN:CN_RUN,RETRY:CN_RETRY,map:MAP,area:AREA,tod:TODN,hero:[+HERO.x.toFixed(1),+HERO.z.toFixed(1)]}), areas:()=>(D.areas||[]), zone:(x,z)=>zoneAt(x,z) }; }
function cnStepOf(e){ if(!e) return null; if(e.cn) return e.cn; return null; }

// STEPS
sc(39,1,FL,'古い線路の駅',{nm:'旗の前',obj:'がけの下の、旗の前へ'}); bt(39,2,FL); sc(39,3,FL,'渡し板',{nm:'川岸',obj:'川岸へ'}); bt(39,4,FL); sc(39,5,FL);
// FIGHT
c40_39_2:{ep:39, foe:{n:'モスノシシの群れ', party:[cnHd1(2038),cnFx(2038,{hpX:0.4,atkX:0.6}),...cnSub(1,1043,1037,1036)]}, me:[KROK,PIRI,TIRA,1042,1004], own:[1013,71], fuse:[2074], ban:[FALC,1001,1003,1073,1074,BIRI,RAIGA,1024,SNOP,LEPA,1047,2083], board:'cnMud', look:'grove', ai:{hpX:0.8,atkX:0.74}},   // 地上。アレクとエリーの子＋隊長のパオッコとスコルン。フォルン・ロアノは空の勝負にとっておく。同じ種類は2体まで=モスノシシ2頭と、土の子3体
c40_39_4:{ep:39, anc:{mid:2030, tier:5, tune:{hp:16,atk:2.3}, minions:[199,1027,1066,1028], escX:1.1}, me:[FALC,TIRA,1074,1063,2004], own:[1003,RAPT], fuse:[2079,2086,2072], ban:[BIRI,RAIGA,1024,SNOP,LEPA,1047,2083], board:'cnTop', look:'aegean', wind:{axis:'v',dir:-1}},   // 決着。風はこちらから向こう(東南の風)。5体までなので、エルレオンはピリポンを入れかえた時だけ(台本でもピリムサは地上へ行ったあと)

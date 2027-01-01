// STEPS
sc(27,1,KA,'砂の道',{obj:'南へ、砂の道を行く'}); sc(27,3,KA,'がけのかげ',{obj:'がけのかげへ'}); sc(27,4,KA,'砂の道',{obj:'もう一度、砂の道へ'}); bt(27,2,KA); sc(27,5,KA);
// FIGHT
c40_27_2:{ep:27, foe:{n:'レオン', party:[cnHd1(2077),cnFx(2085,{hpX:0.5,atkX:0.7}),...cnSub(1,1026,1005,1037)]}, me:[1074,FALC,1040,1063,SNOP], own:[1075], ban:[2085], board:'cnVal', look:'desert', tod:'morning', ai:{hpX:2.5,atkX:0.98}},   // ロアノ→ハクバオー。リュウは手を出さない=ヤマトの子だけ

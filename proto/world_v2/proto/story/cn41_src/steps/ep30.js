// STEPS
sc(30,1,KA); sc(30,3,KA); go(30,'g',KA,BY,'in_fleet',{ride:{at:'古い桟橋',n:'船に乗る'},obj:'いちばん速い船で、北華の要塞へ'}); sc(30,4,BY); sc(30,5,BY,'巨大な穴',{nm:'要塞の地下道',obj:'要塞の地下道へ'}); bt(30,2,BY); sc(30,6,BY);
// FIGHT
c40_30_2:{ep:30, foe:{n:'デスカマキリ', party:[cnHd1(2063),...cnSub(1,1020,1065,1059,1036)]}, me:[FALC,1074,BIRI,SNOP,1040], own:[1003], board:'cnMine', look:'desert', tod:'night', gim:{low:{mid:2063, r0:9, turn:3, start:[7,8], atkX:0.6, hint:'広い所では かまが とどく。低い道(青い印の4行)へ さがって さそいこもう！', msg:'かまが 天井に ささった！ 今だ！'}}, ai:{hpX:3.8,atkX:1.3}},   // フォルレオンだけで勝つ=融合なし。gim.low は前の33話のしかけ(天井の低い道へさがる)

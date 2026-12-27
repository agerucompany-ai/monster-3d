// STEPS
sc(28,1,KA); ask(28,'q1',KA,'門の中に、耳。何の字？',['開く','聞く','問う','閉じる'],1);
sc(28,3,KA); ask(28,'q2',KA,'とりは、……つづきは？',['ねむる','うたう','かえる','とける'],2);
sc(28,4,KA); ask(28,'q3',KA,'影をなくすには？',['火をふやす','門をしめる','かがみをふく','火をぜんぶ消す'],3);
sc(28,5,KA); bt(28,2,KA); sc(28,6,KA);
// FIGHT
c40_28_2:{ep:28, anc:{mid:2004, tier:4, tune:{hp:3,atk:2.4}, minions:[1007,1008,1033,1034]}, me:[BIRI,SNOP], fuse:[BYAK], big:CN_BIG_BYAK, must:0, maxTurn:5, gim:{crush:{turn:4,msg:'炎の羽ばたきに 飛ばされた…'}}, noPick:1, board:'cnSeal', look:'agora', tod:'night'},   // 負けて進む。部屋にはリュウだけ=2体

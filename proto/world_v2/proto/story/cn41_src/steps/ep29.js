// STEPS
sc(29,1,KA); ask(29,'q1',KA,'鳥が帰るのは、どこ？',['ひかりの、へや','みずの、へや','かげのない、へや','ほしの、へや'],2);
sc(29,3,KA); bt(29,2,KA); sc(29,4,KA); sc(29,5,KA);
// FIGHT
c40_29_2:{ep:29, anc:{mid:2004, tier:4, tune:{hp:11,atk:5}, minions:[1007,1008,1033,1034], escX:1}, me:[BIRI,SNOP,1074,FALC,PIRI], fuse:[BYAK,2087], big:CN_BIG_BYAK, board:'cnSeal', look:'agora', tod:'night'},   // ビャクガとボルティン(どちらもビリトラを使うので順番に)。勝つとフェニク2004が仲間になる

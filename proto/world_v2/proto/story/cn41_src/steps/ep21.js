// STEPS
sc(21,8,BA); bt(21,10,BA); sc(21,1,BA);   // 第21話 六つの星
pz(21,'q1',BA);   // 南の空の星をつないで ひしゃくを作る
sc(21,2,BA);
pz(21,'q2',BA);   // 星の石を空と同じ ならびでふむ。六つ目は二つの石を同時に
sc(21,3,BA); sc(21,4,BA); bt(21,9,BA); sc(21,5,BA);
// FIGHT
c40_21_10:{ep:21, foe:{n:'ドミニクの隊長', party:[cnHd1(1038),...cnSub(1,1004,1036,1042,1039)]}, me:[KROK,PIRI,TIRA,1048,16], own:[1013,1025,RAPT], fuse:[], ban:[2074], look:'snow', board:'cnSnow', tod:'evening', ai:{hpX:3.4,atkX:1.45}},   // 門をこわしに来た隊長のアルマディオ
c40_21_9:{ep:21, foe:{n:'ドミニク', party:[cnHd(2013),...cnSub(1,1004,1036,1042,1037)]}, me:[KROK,PIRI,TIRA,1048,16], own:[1013,1025,RAPT], fuse:[], ban:[2074], look:'snow', must:0, maxTurn:7, gim:{crush:{turn:6,msg:'大きなきばに おし切られた…'}}, board:'cnSnow', tod:'night', ai:{hpX:1.2,atkX:0.8}},   // 負けてつかまる(勝った時の場面 9w は無い=どちらでも 9l へ)

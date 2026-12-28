// STEPS
sc(21,8,'cn_genbu','星の床',{nm:'二つ目の門',obj:'ほる機械が来る前に、二つ目の門へ'}); bt(21,10,'cn_genbu'); sc(21,1,'cn_genbu');   // 第21話 六つの星
pz(21,'q1','cn_genbu');   // 南の空の星をつないで ひしゃくを作る
sc(21,2,'cn_genbu');
pz(21,'q2','cn_genbu');   // 星の石を空と同じ ならびでふむ。六つ目は二つの石を同時に(とけると 亀と蛇の門が開く)
sc(21,3,'cn_genbu');
go(21,'g1','cn_genbu','cn_genbu2','outside',{auto:1});   // ゲンブが立ち上がる=城のあった所は大きなあな(同じ土地の別の形 cn_genbu2)。門の外の雪の坂の上から
sc(21,4,'cn_genbu2'); bt(21,9,'cn_genbu2'); sc(21,5,'cn_genbu2');
// FIGHT
c40_21_10:{ep:21, foe:{n:'ドミニクの隊長', party:[cnHd1(1038),...cnSub(1,1004,1036,1042,1039)]}, me:[KROK,PIRI,TIRA,1048,16], own:[1013,1025,RAPT], fuse:[], ban:[2074], look:'snow', board:'cnSnow', tod:'evening', ai:{hpX:3.4,atkX:1.45}},   // 門をこわしに来た隊長のアルマディオ
c40_21_9:{ep:21, foe:{n:'ドミニク', party:[cnHd(2013),...cnSub(1,1004,1036,1042,1037)]}, me:[KROK,PIRI,TIRA,1048,16], own:[1013,1025,RAPT], fuse:[], ban:[2074], look:'snow', must:0, maxTurn:7, gim:{crush:{turn:6,msg:'大きなきばに おし切られた…'}}, board:'cnSnow', tod:'night', ai:{hpX:1.2,atkX:0.8}},   // 負けてつかまる(勝った時の場面 9w は無い=どちらでも 9l へ)

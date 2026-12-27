// STEPS
sc(16,1,'cn_capital'); sc(16,2,'cn_capital','宮殿',{obj:'城の庭へ'}); sc(16,3,'cn_capital','宮殿');   // 第16話 成都の城(広場の話のあと、歩いて城の庭へ)
pz(16,'q1','cn_capital',{near:[6,-30.4,1.8],obj:'庭のおくの、石の門へ'});   // 虎の顔のどこかを押す(手がかり=場面2のノア)。ちがう所を押すと石がとじて、庭の手前へ戻される
go(16,'g2','cn_capital','cn_gates','from_capital',{obj:'石の門の かいだんを下りる'});   // 門が開く→歩いて地下へ
sc(16,4,'cn_gates');
// FIGHT
// 勝負なし

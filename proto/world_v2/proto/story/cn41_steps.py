# 中国編40話の段と勝負の表を組む。 story/cn41_src/steps/epNN.js(「// STEPS」の後=段、「// FIGHT」の後=勝負の表)と、下の GO(話の頭・終わりの地図の移動)から
#  cn_story.js の「/*CN41F*/〜/*CN41F_END*/」(勝負) と「/*CN41S*/〜/*CN41S_END*/」(段) の間を書きかえる。 python story/cn41_steps.py
#  2026-12-28 オーナー「普通に中国広いから飛行機か新幹線でゲンブのマップに行ったりしないと、南西というか左下に雪山があるの変」: 20話の頭=四川の村から列車で北の城 cn_genbu へ(旅の場面は cn_story.js の cnTravel)・22話の頭=北の城あとから四川の村へ場面が切りかわるだけ・19話は成都→剣門関の谷→四川の村
#  2026-12-28 オーナー「車の移動が多すぎ。マップを基本的に自分たちで歩いて進まないと」: 乗り物(ride)の段をやめ、どの移動も歩いて出口を通る。via=通る地図の順(道すじを決める)
import re,os,sys
if '--yes' not in sys.argv: sys.exit('2027-01-01 から 段と勝負の表は cn_story.js を直接なおしている(目的の文・時こく・聞きこみの段)。これを流すと消える')
sys.stdout.reconfigure(encoding='utf-8')
H=os.path.dirname(os.path.abspath(__file__));N=40
GO={1:"go(1,'g',BA,BD,'in_bamboo',{auto:1,objAway:'丘の空の船乗り場から、中国の四川へ'});",4:"go(4,'g',OA,PL,'in_oasis',{obj:'一晩で着く、骨の道へ'});",6:"go(6,'g',PL,DW,'in_plateau',{obj:'王さまの山をさがして、深い森へ'});",7:"go(7,'g',DW,TH,'in_deepwood',{obj:'ティラチについて、王さまの山へ'});",8:"go(8,'g',TH,FO,'in_lake',{obj:'恐竜の王に会いに、谷へ'});",9:"go(9,'g',FO,FR,'in_fossil',{obj:'門がもたない。急いで四川へ'});",
11:"go(11,'g',FR,BA,'in_front',{obj:'動く山の、止め方をさがす'});",12:"go(12,'g',BA,FR,'in_bamboo',{obj:'せまい谷で、待ちぶせする'});",13:"go(13,'g',FR,VO,'in_thunder',{via:[FO,LK,TH],obj:'森の火を止めに、火山へ'});",16:"go(16,'g',VO,CA,'in_gorges',{via:[GO],obj:'上海から来た船を見に、成都へ'});",
19:"go(19,'g',CA,BA,'in_front',{via:[FR],obj:'次の守り神の相談に、四川の村へ'});",20:"go(20,'g0',BA,'cn_genbu','station',{auto:1});",22:"go(22,'g0','cn_genbu2',BA,'in_front',{auto:1,tod:'morning'});\ngo(22,'g',BA,KU,'in_front',{obj:'だれも通らない、雪の山をこえる'});",24:"go(24,'g',KU,SE,'in_outer',{via:[PIL,PS,GO,OU],obj:'南へ行く船をかりに、江南の町、上海へ'});",27:"go(27,'g',SE,KA,'in_factory',{via:[FA],obj:'海は通れない。砂の道で、南の城へ'});",
34:"go(34,'g',BY,NO,'in_baiyun',{obj:'龍を起こすのを止めに、都へ'});",35:"go(35,'g',NO,FL,'in_baiyun',{via:[BY],obj:'からっぽの町を守りに、川口へもどる'});"}
POST={(7,'last'):'cnJoin(1040)',(27,'last'):'cnJoin(2085)',(29,'last'):'cnJoin(2004)'}
S='';F='';n=0
for e in range(1,N+1):
    p=f'{H}/cn41_src/steps/ep{e:02}.js'
    if not os.path.exists(p): break
    t=open(p,encoding='utf-8').read().replace('\r','')
    a,_,b=t.partition('// FIGHT');a=a.partition('// STEPS')[2].strip('\n')
    b='\n'.join(x for x in b.split('\n') if x.strip() and not x.strip().startswith('```'))
    m=re.search(r'題字：(.+)',open(f'C:/work/cn_ep3/new/{e:02}.txt',encoding='utf-8').read()) if os.path.exists(f'C:/work/cn_ep3/new/{e:02}.txt') else None
    if e in GO:S+=GO[e]+'\n'
    if (e,'last') in POST:
        i=a.rindex('sc(');j=a.index(');',i);s=a[i:j]
        s=s[:-1]+(',' if s.rstrip().endswith('}') and not s.rstrip().endswith('{}') else '')+f"post:()=>{POST[(e,'last')]}"+'}' if s.rstrip().endswith('}') else (s+("" if s.count(',')>=3 else ",'*'")+f",{{post:()=>{POST[(e,'last')]}}}")
        a=a[:i]+s+a[j:]
    S+=f"// 第{e}話 {m[1].strip() if m else ''}\n"+a+'\n';F+='  '+b.strip()+('' if b.strip().endswith(',') or not b.strip() or re.search(r',\s*//[^\n]*$',b.strip()) else ',')+'\n';n=e
if n==40:
    S+="go(40,'g9',FL,SE,'in_outer',{auto:1});\nfn(40,'z',SE,()=>{ flag('cn_dragon'); flag('c30'); });   // c30=北欧編の始まり\n"
else:S+=f"fn({n+1},'z',CN_STEPS[CN_STEPS.length-1].map,async()=>{{ toast('ここから先の話は、いま作っています。'); await new Promise(()=>{{}}); }});   // 試し用: ここまで\n"
p=H+'/cn_story.js';s=open(p,encoding='utf-8',newline='').read();nl='\r\n' if '\r\n' in s else '\n'
for a,b,x in(('/*CN41F*/','/*CN41F_END*/',F),('/*CN41S*/','/*CN41S_END*/',S)):
    i=s.index(a)+len(a);j=s.index(b);s=s[:i]+nl+x.replace('\n',nl)+s[j:]
open(p,'w',encoding='utf-8',newline='').write(s);print('話',n,'段',S.count('\n'))

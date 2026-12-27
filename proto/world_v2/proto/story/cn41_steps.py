# 中国編40話の段と勝負の表を組む。 story/cn41_src/steps/epNN.js(「// STEPS」の後=段、「// FIGHT」の後=勝負の表)と、下の GO(話の頭・終わりの地図の移動)から
#  cn_story.js の「/*CN41F*/〜/*CN41F_END*/」(勝負) と「/*CN41S*/〜/*CN41S_END*/」(段) の間を書きかえる。 python story/cn41_steps.py
import re,os,sys
sys.stdout.reconfigure(encoding='utf-8')
H=os.path.dirname(os.path.abspath(__file__));N=40
GO={1:"go(1,'g',BA,BD,'in_bamboo',{auto:1,objAway:'丘の空の船乗り場から、中国の四川へ'});",4:"go(4,'g',OA,PL,'in_oasis',{obj:'一晩で着く、骨の道へ'});",6:"go(6,'g',PL,DW,'in_plateau',{obj:'王さまの山をさがして、深い森へ'});",7:"go(7,'g',DW,TH,'in_deepwood',{obj:'ティラチについて、王さまの山へ'});",8:"go(8,'g',TH,FO,'in_lake',{obj:'恐竜の王に会いに、谷へ'});",9:"go(9,'g',FO,FR,'in_fossil',{obj:'門がもたない。急いで四川へ'});",
11:"go(11,'g',FR,BA,'in_front',{obj:'動く山の、止め方をさがす'});",12:"go(12,'g',BA,FR,'in_bamboo',{obj:'せまい谷で、待ちぶせする'});",13:"go(13,'g',FR,VO,'in_thunder',{ride:{at:'*',n:'車に乗る'},obj:'森の火を止めに、車で火山へ'});",16:"go(16,'g',VO,CA,'from_thunder',{ride:{at:'*',n:'車に乗る'},obj:'上海から来た船を見に、成都へ'});",
19:"go(19,'g',CA,BA,'in_front',{ride:{at:'*',n:'車に乗る'},obj:'次の守り神の相談に、四川の村へ'});",22:"go(22,'g',BA,KU,'in_front',{obj:'だれも通らない、雪の山をこえる'});",24:"go(24,'g',KU,SE,'in_outer',{ride:{at:'*',n:'船に乗る'},obj:'南へ行く船をかりに、海の町へ'});",27:"go(27,'g',SE,KA,'in_fleet',{ride:{at:'*',n:'ロアノに乗る'},obj:'海は通れない。砂の道で、南の城へ'});",
30:"go(30,'g',KA,BY,'in_fleet',{ride:{at:'*',n:'船に乗る'},obj:'エリーとアレクをむかえに、北の要塞へ'});",34:"go(34,'g',BY,NO,'in_baiyun',{obj:'龍を起こすのを止めに、都へ'});",35:"go(35,'g',NO,FL,'in_karst',{ride:{at:'*',n:'ロアノに乗る'},obj:'からっぽの町を守りに、川口へもどる'});"}
POST={(7,'last'):'cnJoin(1040)',(29,'last'):'cnJoin(2004)'}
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

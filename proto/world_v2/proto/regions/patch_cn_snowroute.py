# 雪の山の位置の直し(2026-12-28 オーナー「南西というか左下に雪山があるの変」)。 python regions/patch_cn_snowroute.py
#  今の地図の json を直接直す(make_china40.py を流し直すと ほかの直しが消えるので使わない)。何度流しても同じ結果。
#  ・成都の城 cn_capital ↔ 雪の山 cn_kunlun の出口をなくす。成都の城の西門 ↔ 剣門関の谷 cn_front の東の切り通し をつなぐ
#  ・剣門関の谷から雪の山への出口は、谷の北の奥(守りの柵の丸太の門をぬけた先)。雪の山の南の入口に着く
#  ・雪の山に、フロストディア(22話)とヒョウガイア(23話)を立たせる(stand=物語の間は立っているだけ・23話のあとは再戦)。成都の城・北の平原のフロストディアは外す
#  ・北の要塞 cn_baiyun の古い線路の列車から、北の城のあと cn_genbu2 へ(物語が終わったあと)
import json,os,math
H=os.path.dirname(os.path.abspath(__file__))
NEED='c40_40'; LOCK='今は、先にやることがある'; PI=3.14159; HPI=1.5708
def load(i): return json.load(open(f'{H}/{i}.json',encoding='utf-8'))
def save(d): open(f'{H}/{d["id"]}.json','w',encoding='utf-8',newline='').write(json.dumps(d,ensure_ascii=False,indent=1))
def ex(r,to,at,**k):
    e={'r':r,'to':to,'at':at,'need':NEED,'lock':LOCK}; e.update(k); return e
RC={'h':7,'th':3,'nopost':True,'cols':['#8d8a84','#9a9790','#7f7c76','#a4a19a'],'cap':'#a9a69f'}

# ---- 成都の城: 北の出口(雪の山)をなくし、西門から剣門関の谷へ ----
d=load('cn_capital')
d['exits']=[e for e in d['exits'] if e['to'] not in('cn_kunlun','cn_front')]+[ex([-94,-3,-87.5,3],'cn_front','in_capital')]
d['arrive'].pop('from_kunlun',None); d['arrive']['from_front']=[-82,0,HPI]
d['wild']=[w for w in d['wild'] if not(w.get('ancient') and w['id']==2039)]
O=[o for o in d['objects'] if not(o.get('g28') and o['t']!='rampart')]   # 何度流しても同じ: 門のために切った壁(g28 の rampart)は残し、ほかの足した物は作り直す
out=[]
for o in O:
    if o['t']=='rampart' and o['pts'][0][0]==-60 and o['pts'][1][0]==-60 and max(o['pts'][0][1],o['pts'][1][1])>0>min(o['pts'][0][1],o['pts'][1][1]):
        a,b=o['pts'][0][1],o['pts'][1][1]; hi,lo=max(a,b),min(a,b)   # 西の壁のまん中を門の幅だけあける
        out.append(dict(RC,t='rampart',pts=[[-60.0,hi],[-60.0,4.0]],g28=1)); out.append(dict(RC,t='rampart',pts=[[-60.0,-4.0],[-60.0,lo]],g28=1)); continue
    if o['t']=='signpost' and o['z']<-80: continue   # 北の道しるべ(雪の山へ)
    out.append(o)
out+=[{'t':'gatetower','x':-60,'z':0,'rot':90,'w':22,'d':9,'h':7,'g28':1},{'t':'signpost','x':-84,'z':3.2,'rot':75,'g28':1},
      {'t':'lion','x':-70,'z':-5,'rot':-90,'g28':1},{'t':'lion','x':-70,'z':5,'rot':-90,'g28':1}]
d['objects']=out
d['entrances']=[e for e in d['entrances'] if not(e['n']=='道しるべ' and (e.get('z',0)<-80 or e.get('x',0)<-80))]+[{'n':'道しるべ','x':-84,'z':3.2,'icon':'book'}]
d['lanes']=[l for l in d['lanes'] if l['p']!=[[0,68],[0,-90]] and l['p'][0]!=[-92,0] and l['p']!=[[0,68],[0,-66]]]+[{'p':[[0,68],[0,-66]],'w':2.2},{'p':[[-92,0],[-56,0]],'w':2.2}]
for p in d['paths']['stone']:
    if p['p'][0]==[0,66]: p['p']=[[0,66],[0,44],[0,36],[0,0],[0,-20],[0,-56],[0,-68]]
d['paths']['stone']=[p for p in d['paths']['stone'] if p['p'][0]!=[-92,0]]+[{'p':[[-92,0],[-56,0]],'w':2.6}]
P=[p for p in d['terrain']['pads'] if not p.get('g28')]
for p in P:
    if p['t']=='rect' and p['x0']==-10 and p['z0']==-92: p['z0']=-72   # 北門の外の道は門の前まで
d['terrain']['pads']=P+[{'t':'rect','x0':-94,'x1':-58,'z0':-8,'z1':8,'softx':4,'softz':6,'h':4.0,'g28':1}]
d['areas']=[a for a in d['areas'] if a['n']!='西門']
d['areas'].insert(next(i for i,a in enumerate(d['areas']) if a['n']=='都の通り'),{'n':'西門','r':[-72,-12,-56,12]})
for s in d['scatter']:
    s['avoid']=[a for a in s.get('avoid',[]) if a[:2]!=[-76,0]]+[[-76,0,12]]
d['note']=d['note'].split(' ／2026-12-28')[0]+' ／2026-12-28 雪の山への北の出口をなくし、西門(-60,0)から剣門関の谷へ(regions/patch_cn_snowroute.py)。フロストディアは雪の山へ移した。'
save(d)

# ---- 剣門関の谷: 東の切り通し=成都の城へ・北の奥=雪の山へ ----
d=load('cn_front')
d['exits']=[e for e in d['exits'] if e['to'] not in('cn_kunlun','cn_capital')]+[ex([63.5,-23,70,-17],'cn_capital','from_front'),ex([-3,-94,3,-87.5],'cn_kunlun','in_front')]
d['arrive'].update({'in_capital':[60,-20,-HPI],'in_kunlun':[0,-84,0]})
for p in d['terrain']['pads']:
    if p['t']=='road' and p['pts'][0][:2]==[0,70]: p['pts']=[[0,70,4.0],[0,30,4.0],[0,0,4.0],[0,-40,4.2],[0,-66,4.4],[0,-80,4.6],[0,-96,5.0]]
for p in d['paths']['dirt']:
    if p['p'][0]==[0,68]: p['p']=[[0,68],[0,30],[0,0],[0,-40],[0,-66],[0,-92]]
for l in d['lanes']:
    if l['p'][0]==[0,68]: l['p']=[[0,68],[0,-92]]
for a in d['areas']:
    if a['n'] in('山への切り通し','成都への切り通し'): a['n']='成都への切り通し'
d['areas']=[a for a in d['areas'] if a['n']!='雪の山への道']
d['areas'].insert(next(i for i,a in enumerate(d['areas']) if a['n']=='柵の向こう'),{'n':'雪の山への道','r':[-12,-96,12,-80]})
d['objects']=[o for o in d['objects'] if not o.get('g28')]+[{'t':'signpost','x':3.4,'z':-82,'rot':-15,'g28':1},{'t':'signpost','x':56,'z':-16.4,'rot':70,'g28':1}]
d['entrances']=[e for e in d['entrances'] if e['n']!='道しるべ']+[{'n':'道しるべ','x':3.4,'z':-82,'icon':'book'},{'n':'道しるべ','x':56,'z':-16.4,'icon':'book'}]
d['wild']=[w for w in d['wild'] if not(w['id']==1030 and w['x'] in(13,24) and abs(w['z']+87)<1)]+[{'id':1030,'x':24,'z':-87,'r':5,'h':0.72}]   # 北の出口のまん前にいた野生を横へ
d['note']=d['note'].split(' ／2026-12-28')[0]+' ／2026-12-28 東の切り通し=成都の城の西門へ。北の奥(丸太の門の先)=雪の山へ(regions/patch_cn_snowroute.py)。'
save(d)

# ---- 雪の山: 西の出口(成都の城)をなくす・フロストディアとヒョウガイアを立たせる ----
d=load('cn_kunlun')
d['exits']=[e for e in d['exits'] if e['to']!='cn_capital']
d['arrive'].pop('in_capital',None); d['arrive'].pop('from_capital',None)
d['lanes']=[l for l in d['lanes'] if l['p'][0]!=[-70,-6]]
d['paths']['dirt']=[p for p in d['paths']['dirt'] if p['p'][0]!=[-68,-6]]
for w in d['wild']:
    if w['id']==1046 and [w['x'],w['z']] in([4,20],[24,40]): w['x'],w['z']=24,40   # 道のわきのフロストディアの所にいた野生を、家の東の雪の原へ
d['wild']=[w for w in d['wild'] if not w.get('stand')]+[
 # 歩いて行く先の点の「向こう側」(進む向きの4〜5m先)に立つ=近づくと画面のまん中に見える。フロストディアは勝ったあと 広場の西へどく(side)
 {'id':2039,'x':0,'z':2.8,'r':0,'h':3.2,'ancient':1,'stand':1,'see':150,'rot':0,'side':[-9,5.5,'c40_22_2b'],'scene':None,'after':None,'flag':'cn_kirin','trial':'c40_23','lv':46,'tier':5,'tune':{'hp':3.8,'atk':1.5}},
 {'id':2053,'x':-37.9,'z':-10.1,'r':0,'h':3.6,'ancient':1,'stand':1,'see':150,'rot':135,'scene':None,'after':None,'flag':'cn_hyoga','trial':'c40_23','lv':46,'tier':5,'tune':{'hp':3.9,'atk':1.5}}]
d['snowLook']=1; d['terrain']['rockTint']=[1.12,1.18,1.3,1]
for a in d['areas']:
    if a['n']=='北辰便の倉': a['c']=[6,3,11]; a['pt']=[0,7.5]   # 道(x=0)をまっすぐ上って入る。行き先の点は広場の南のはし・その4〜5m先にフロストディア
d['objects']=[o for o in d['objects'] if not(o['t']=='pillar' and o.get('c24') and math.hypot(o['x']+37.9,o['z']+10.1)<3.2)]   # ヒョウガイアの足もとの旗の棒
for s in d['scatter']:
    if s.get('t')=='cpine': s['t']='spruce'; s['s']=[0.8,1.2]   # 緑の丸い木 → 雪をかぶった針葉樹
for s in d['scatter']:
    s['avoid']=[a for a in s.get('avoid',[]) if a[:2] not in([9,-15],[-45,-28],[6.5,-9.5],[-39.5,-21.2],[-9.5,9],[-34.5,-22.5],[5.6,17],[4.2,17],[-4.6,16.6],[-34.5,-21.2],[-34.5,-20],[-9,5.5],[-37.9,-10.1])]+[[-9,5.5,5],[-37.9,-10.1,5]]
d['note']=d['note'].split(' ／2026-12-28')[0]+' ／2026-12-28 西の出口(成都の城)をなくした。入口は南(剣門関の谷の北の奥から)。フロストディア(0,2.8・勝ったあと -9,5.5)とヒョウガイア(-37.9,-10.1)が立っている(stand・23話のあと再戦)。regions/patch_cn_snowroute.py'
save(d)

# ---- 北の平原: フロストディアを外す ----
d=load('cn_north')
d['wild']=[w for w in d['wild'] if not(w.get('ancient') and w['id']==2039)]
save(d)

# ---- 北の要塞: 古い線路の列車から、北の城のあとへ(物語のあと) ----
d=load('cn_baiyun')
d['exits']=[e for e in d['exits'] if e['to']!='cn_genbu2']+[ex([44,45.2,50,48.2],'cn_genbu2','station',lock='列車は、まだ動かない')]
d['arrive']['from_genbu']=[47,43,PI]
d['entrances']=[e for e in d['entrances'] if e['n']!='北の城あとへ']+[{'n':'北の城あとへ','x':47,'z':46,'icon':'book'}]
save(d)
print('ok')

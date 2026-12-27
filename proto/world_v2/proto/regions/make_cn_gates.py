# 城の地下・石の迷路 cn_gates.json を作る(中国編17〜18話)。 python regions/make_cn_gates.py
#  座標はメートル(+X=東・-Z=北)。入口(0,82)から北へ。歩ける所=下の FREE の四角の集まり。壁はそのふちに自動で立てる(12mごとに切る)。
#  門(gates): ch=字 / kind ok=正しい門・ng=ちがう門(入ると入口へ戻る)・slide=すべり台(休) / room=間の番号 / shake=石のゆれ方(1=とん・2=ととん)
#  しかけの本体は story/cn_story.js の「石の迷路」。門の形は story/cn_maps.js の OB.cngate。
import json,os,math
H=os.path.dirname(os.path.abspath(__file__))
FREE=[]; GATES=[]
def R(x0,z0,x1,z1): FREE.append((x0,z0,x1,z1))
def gate(ch,kind,room,x,z,d,shake=0,deep=6):
    # d=門の向き(部屋から見て奥の向き) 'W','E','N','S'。門のまん中=(x,z)。ちがう門は奥に小部屋(幅5・奥行 deep)を作る
    dx,dz={'W':(-1,0),'E':(1,0),'N':(0,-1),'S':(0,1)}[d]
    g={'ch':ch,'kind':kind,'room':room,'x':x,'z':z,'d':d}
    if shake: g['shake']=shake
    if kind!='ok':
        if dx: R(min(x,x+dx*deep),z-2.5,max(x,x+dx*deep),z+2.5); g['trap']=[min(x+dx*2.4,x+dx*deep),z-2.5,max(x+dx*2.4,x+dx*deep),z+2.5]
        else: R(x-2.5,min(z,z+dz*deep),x+2.5,max(z,z+dz*deep)); g['trap']=[x-2.5,min(z+dz*2.4,z+dz*deep),x+2.5,max(z+dz*2.4,z+dz*deep)]
    GATES.append(g)
# 入口の広間と一の間
R(-7,72,7,88); R(-2,88,2,91); R(-2.5,56,2.5,72)
R(-22,20,22,56)
gate('傷','ng',1,-22,28,'W'); gate('杜','ng',1,-22,38,'W'); gate('休','slide',1,-22,48,'W')
gate('死','ng',1,-10,20,'N'); gate('驚','ng',1,10,20,'N')
gate('開','ng',1,22,28,'E'); gate('生','ok',1,22,38,'E',shake=1); gate('景','ng',1,22,48,'E')
R(22,35.5,39,40.5); R(34,4,39,35.5)
# 二の間: 分かれ道が三つ(右・左・まっすぐ)
R(31,-6,42,4)
gate('傷','ng',2,31,-1,'W'); gate('杜','ng',2,36.5,-6,'N'); gate('開','ok',2,42,-1,'E',shake=1)
R(42,-3.5,57,1.5); R(52,-22,57,-3.5)
R(49,-32,60,-22)
gate('驚','ok',2,49,-27,'W',shake=1); gate('休','slide',2,54.5,-32,'N'); gate('傷','ng',2,60,-27,'E')
R(39,-29.5,49,-24.5); R(39,-50,44,-29.5)
R(36,-60,47,-50)
gate('杜','ng',2,36,-55,'W'); gate('驚','ok',2,41.5,-60,'N',shake=2); gate('開','ng',2,47,-55,'E')
R(39,-74,44,-60)
# 三の間: 碑文と足あと
R(24,-104,60,-74)
gate('休','slide',3,24,-82,'W'); gate('開','ng',3,24,-96,'W'); gate('死','ng',3,34,-104,'N'); gate('驚','ng',3,50,-104,'N'); gate('景','ok',3,60,-90,'E')
R(60,-92.5,72,-87.5); R(67,-137,72,-92.5)
# いちばん奥の広間(石の虎)
R(56.5,-163,82.5,-137)
X0,Z0,X1,Z1=-48,-192,96,96
S=0.5
nx=int((X1-X0)/S); nz=int((Z1-Z0)/S)
free=[[False]*nz for _ in range(nx)]
for (a,b,c,d) in FREE:
    for i in range(int(round((a-X0)/S)),int(round((c-X0)/S))):
        for j in range(int(round((b-Z0)/S)),int(round((d-Z0)/S))): free[i][j]=True
# ふちの線(たて=x 一定・よこ=z 一定)をつなぐ
def runs(vert):
    out=[]
    if vert:
        for i in range(1,nx):
            j=0
            while j<nz:
                if free[i-1][j]!=free[i][j]:
                    j0=j
                    while j<nz and free[i-1][j]!=free[i][j]: j+=1
                    out.append((X0+i*S,Z0+j0*S,X0+i*S,Z0+j*S))
                else: j+=1
    else:
        for j in range(1,nz):
            i=0
            while i<nx:
                if free[i][j-1]!=free[i][j]:
                    i0=i
                    while i<nx and free[i][j-1]!=free[i][j]: i+=1
                    out.append((X0+i0*S,Z0+j*S,X0+i*S,Z0+j*S))
                else: i+=1
    return out
objs=[]
TH=1.2; WH=3.2
for (ax,az,bx,bz) in runs(True)+runs(False):
    L=math.hypot(bx-ax,bz-az); ux,uz=(bx-ax)/L,(bz-az)/L
    ax-=ux*TH/2; az-=uz*TH/2; bx+=ux*TH/2; bz+=uz*TH/2; L+=TH
    n=max(1,math.ceil(L/12))
    for k in range(n):
        p=[round(ax+ux*L*k/n,2),round(az+uz*L*k/n,2)]; q=[round(ax+ux*L*(k+1)/n,2),round(az+uz*L*(k+1)/n,2)]
        objs.append({'t':'mazewall','pts':[p,q],'h':WH,'th':TH,'nopost':True})
# 入口の門(外=成都の城の庭)
objs.append({'t':'mazegate','x':0,'z':89.4,'rot':180,'w':3.2,'h':4.0})
ROT={'N':0,'S':180,'E':270,'W':90}   # 門の字の板が部屋の方を向く向き(OB.cngate: rot=0 で南向き)
for i,g in enumerate(GATES):
    g['id']='g%d'%i
    objs.append({'t':'cngate','x':g['x'],'z':g['z'],'rot':ROT[g['d']],'ch':g['ch'],'w':5,'h':WH,'live':1 if g.get('shake') else 0})
    dx,dz={'W':(-1,0),'E':(1,0),'N':(0,-1),'S':(0,1)}[g['d']]
    for s in (-1,1): objs.append({'t':'torch','x':round(g['x']-dx*0.9+(-dz)*s*4.0,2),'z':round(g['z']-dz*0.9+dx*s*4.0,2),'col':'#ffb066'})
# 通路のたいまつ
for (x,z) in [(-6,86),(6,86),(-6,74),(6,74),(-1.6,64),(1.6,60),(-21,22),(21,54),(-21,54),(0,21.2),(30,36.3),(35,28),(38,20),(35,12),
              (47,-2.7),(53,-10),(56,-16),(44,-28.7),(40,-36),(43,-44),(40,-66),(43,-70),(25.2,-89),(42,-103),(59,-76),(25.2,-76),(59,-102.8),
              (65,-88.3),(68,-100),(71,-110),(68,-120),(71,-130),(58,-138.5),(81,-138.5),(58,-161.5),(81,-161.5),(57.6,-150),(81.4,-150)]:
    objs.append({'t':'torch','x':x,'z':z,'col':'#ffb066'})
# 三の間の碑文の石と、小さな足あと(わな=「死」の門へ)
objs.append({'t':'cnstele','x':42,'z':-88,'rot':0})
objs.append({'t':'cnprints','pts':[[41.5,-52],[41.5,-62],[41.5,-72],[41,-78],[37.5,-84],[38.5,-92],[35,-98],[34,-103],[34,-108.5]]})
# 石の虎と足あとのくぼみ(18話)
objs.append({'t':'dais','x':69.5,'z':-153,'r':5.2})
objs.append({'t':'cntiger','x':69.5,'z':-154,'rot':0})
for (x,z) in [(61.5,-142),(77.5,-142),(61.5,-158),(77.5,-158),(59,-150),(80,-150)]: objs.append({'t':'pillar','x':x,'z':z,'h':4.4})
areas=[{'n':'石の虎の広間','r':[56.5,-163,82.5,-137],'pt':[69.5,-141]},
       {'n':'景の門の先','r':[62.6,-92.5,72,-87.5],'pt':[66,-90]},
       {'n':'三の間','r':[24,-104,60,-74],'pt':[41.5,-78]},
       {'n':'二の間','r':[25,-74,66,4],'pt':[36.5,1]},
       {'n':'生の門の先','r':[24.6,35.5,39,40.5],'pt':[30,38]},
       {'n':'一の間','r':[-22,20,22,56],'pt':[0,50]},
       {'n':'迷路の入口','r':[-7,56,7,91],'pt':[0,82]},
       {'n':'城の地下・石の迷路','r':[X0,Z0,X1,Z1]}]
D={'id':'cn_gates','name':'城の地下・石の迷路',
 'note':'成都の城の地下の石の迷路(中国編17〜18話。regions/make_cn_gates.py が作る=ここは直接直さない)。座標はメートル(+X=東・-Z=北)。入口(0,82)→一の間(八つの門・正しいのは東の「生」)→二の間(分かれ道が三つ=右・左・まっすぐ)→三の間(碑文「日は京の上にのぼる」=「景」)→いちばん奥の広間(石の虎・まん中 (69.5,-150))。ちがう門(gates の trap)に入ると入口へ戻る(story/cn_story.js)。',
 'chunk':48,'bounds':[X0,Z0,X1,Z1],'origin':[X0,Z0],'farRing':1,'walk':[X0+4,Z0+6,X1-4,Z1-3],
 'spawn':[0,82,3.14159],'arrive':{'from_capital':[0,82,3.14159],'hall':[69.5,-142,3.14159]},
 'exits':[{'r':[-1.5,89.6,1.5,92.5],'to':'cn_capital','at':'from_gates','need':'c40_18','lock':'石のかべで、ふさがっている'}],
 'nature':True,'lv':[41,42],'startStage':3,'grass':{'tall':[],'flowers':[]},'npcs':[],
 'entrances':[{'n':'城の庭へ','x':0,'z':88,'icon':'leaf'},{'n':'石の虎','x':69.5,'z':-150,'icon':'bowl'}],
 'helpers':[],'wild':[],'drones':[],'islands':[],'lanes':[],
 'terrain':{'base':{'h':2.0,'amp':0.0,'freq':0.03},'coast':[],'hills':[],
   'edges':[{'axis':'x','from':X1-6,'to':X1-1,'h':12},{'axis':'x','from':X0+6,'to':X0+1,'h':12},{'axis':'z','from':Z1-4,'to':Z1+1,'h':12},{'axis':'z','from':Z0+6,'to':Z0+1,'h':12}],
   'pads':[],'streams':[],'bridges':[],'tint':[0.5,0.5,0.56]},
 'paths':{'stone':[],'dirt':[],'stoneCircles':[[69.5,-150,12]],'stoneRects':[],'townPaved':[X0,Z0,X1,Z1]},
 'areas':areas,'quiet':[[X0,Z0,X1,Z1]],'battle':{'default':{'terrainTheme':'maze','backdrop':'agora'}},
 'tod':'cave','noGrass':True,'monCol':True,'noSea':True,
 'gates':GATES,'start':[0,82,3.14159],
 'spots':[{'id':'cn_stele','n':'石の字','x':42,'z':-86.6,'r':2.4}],
 'objects':objs,'scatter':[]}
json.dump(D,open(H+'/cn_gates.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
# 見取り図(2m=1字)
rows=[]
for j in range(0,nz,4):
    r=''
    for i in range(0,nx,2):
        x=X0+(i+1)*S; z=Z0+(j+2)*S; c='.' if free[i][j] else ' '
        for g in GATES:
            if abs(g['x']-x)<1.1 and abs(g['z']-z)<1.1: c=g['ch']
        r+=c
    if r.strip(): rows.append(r.rstrip())
open(H+'/cn_gates_plan.txt','w',encoding='utf-8').write('\n'.join(rows)+'\n')
print('壁',sum(1 for o in objs if o['t']=='mazewall'),'門',len(GATES),'物',len(objs))

# 中国編40話版の地図を作る(2026-12-17)。 python regions/make_china40.py
#   正本: テリオンアニメ/あらすじ_中国編40話_全話_v13_20261216.md ・ 設定_中国編_国と組織と人物_v1案_20261216.md
#   作法は make_china_arc.py と同じ(座標はメートル・+X=東・-Z=北・建物の正面は南=カメラ側)。台詞・旗・物語の段はここでは触らない(地図だけ)。
#   使い回す15枚: 24話版の地図(コミット af8ac68 の中身)を読んで、名前・場所の名前・置物・野生・出入り口・レベルの帯を直して書き出す(何度流しても同じ結果)。
#   新しい7枚: cn_front 前線の谷 / cn_outer 海門・壁の外の町 / cn_factory 南嶺・無人の工場の森 / cn_north 北の荒野と北の門 / cn_baiyun 白雲の鉱山 / cn_fleet 広東の港・艦隊の海 / cn_wall 海門・防潮堤の上
#   2026-12-21 足した1枚: cn_volcano ダーインシャン火山(前の名前=黒い火山。雷の岩場の東の出口と、北の荒野の東の出口から入る寄り道。物語では通らない。いつも噴火している)。研究所の跡の湖に泳ぐ子(swim)。
#   新しい形(powerline/rail/ftrain/toxicpond/cablepile/warship/chain)は story/cn_maps.js の終わりに足した(node story/cn24_build.js で greece_town.html に貼りこむ)。
#   旅の順とレベルの帯(中国 30〜52・帯の下が Lv40 以上の地図は startStage 3):
#     四川の村 → 村はずれ → [禁区] 霧の湿地 → 空の群れの谷 → 角の森 → 雷の岩場 → 研究所の跡 → グリザウルスの谷 → 前線の谷 → 凍った山道 → 吊り橋と封印の岩 → 四川の鉱山 → 四川のダム
#     → 海門・壁の外の町 ⇄ 壁の内の町 ⇄ 海門の港 → 南嶺・無人の工場の森 → 南嶺・冷たい水の池 / ダム → 北の荒野と北の門 → 白雲の鉱山 → 広東の港・艦隊の海 → 海門・防潮堤の上 → 壁の外の町 → 海門の港と防波堤 → 北欧
#   (2026-12-17 40話の物語をつないだ: 出口の旗は c40_40。人と古代の置き直しは下の story40) 前の書きつけ: 出口の旗は今までどおり c24_24(物語が終わるまで閉じる。試しのワープでは条件なし)。40話の台本をつなぐ時に、ここの NEED を新しい旗に変える。
#   立てない所に置いた野生は、node regions/check_china40.js --moves が china40_moves.json に動かし先を書き、次に流した時にここで読む。
import json,os,math,subprocess,copy
HERE=os.path.dirname(os.path.abspath(__file__))
PI=3.14159; HPI=1.5708
BASE='af8ac68'   # 使い回す地図の元(24話版の最後)
NEED='c40_40'; LOCK='今は、先にやることがある'
try: MOVES=json.load(open(os.path.join(HERE,'china40_moves.json'),encoding='utf-8'))
except Exception: MOVES={}
def old(id_):
    s=subprocess.check_output(['git','show','%s:proto/world_v2/proto/regions/%s.json'%(BASE,id_)],cwd=HERE)
    return json.loads(s.decode('utf-8'))
OLD={}
def O(id_):
    if id_ not in OLD: OLD[id_]=old(id_)
    return copy.deepcopy(OLD[id_])
OLDIDS=['cn_bamboo','cn_border','cn_bund','cn_capital','cn_deepwood','cn_fossil','cn_gorges','cn_karst','cn_kunlun','cn_lake','cn_oasis','cn_pass','cn_pillars','cn_plateau','cn_sea','cn_thunder']
# 野生の子の高さと、古代テリオンの書きつけ(旗・強さ)は、今の地図にある物をそのまま使う
WH={}; ANC={}
for i in OLDIDS:
    for w_ in O(i)['wild']:
        if w_.get('ancient'): ANC[w_['id']]=w_
        else: WH[w_['id']]=w_['h']
OUT={}
# ---- 40話版の物語に合わせた、人と古代テリオンの置き直し(2026-12-17。dump の中で全部の地図にかける) ----
#   旧24話の守り神(四川の村の白虎ボルケン 3024・凍った山道の玄武ヒョウガイア 2053)は外す(40話版の白虎=ビャクガはリュウの二体の融合・玄武=ゲンブは北の毒の池の底)。
#   青龍(海門の防波堤の先)と朱雀(南嶺の池)は物語で勝ったあと土地に残る=再戦の旗を40話版に。旧24話の人(凍った山道のドミニク・トマ・荷の車の父)は外し、40話版の人を土地ごとに置く(3Dは仮の体・台詞は空)。
def _npc(n,m,x,z,rot=0,h=1.55,**kw):
    d={'n':n,'m':m,'h':h,'x':x,'z':z,'rot':rot,'line':'','c40':1}; d.update(kw); return d
# 体は今ある部品の中で設定画にいちばん近い物(2026-12-17。本人の3Dはまだ無い): ルーカス=緑と茶の上着の黒髪の男(chars/stavros)／アーサー=暗い色の隊員服(grunt)／トマ=男の子(v3 dimi)／ショーン=背広の若い男(folk0)／メイ=動きやすい上着とズボンの女(folk6)
#   ジュリア=黒髪の仕事着の女(folk1)／ゲイリー=年配の男(folk4)／タオ=上着の若い男(folk5)／鉱山の年寄り=年配の男と女(folk4・folk9)／ドミニク=がっしりした黒い服の男(zeno)。話しかけた時の台詞は story/cn_story.js の CN_TALK(台本の本人の台詞・物語の進みで変わる)。need=物語で初めて会ったあとから出す(ルーカス10話・アーサー9話・トマ1話・ゲイリー22話のあと)
STORY_NPC={
 'cn_bamboo':[_npc('ルーカス','glb:stavros',5,2,-90,h=1.6,need='c40_10'),_npc('アーサー','glb:cn_arthur2',-6,1,90,h=1.62,need='c40_09'),_npc('トマ','v3:toma',3,9,180,h=1.2,need='c40_01')],
 'cn_bund':[_npc('ショーン','glb:cn_shawn2',-4,4,180,h=1.58),_npc('メイ','glb:cn_mei2',-9,4,180,h=1.52)],
 'cn_karst':[_npc('ジュリア','glb:cn_julia',10,-74,0,h=1.5),_npc('ゲイリー','glb:cn_gary',15,-73,0,h=1.58,need='c40_22'),_npc('タオ','glb:cn_tao2',-10,-73,0,h=1.54)],
 'cn_baiyun':[_npc('鉱山の年寄り','glb:folk4',-60,46,90,h=1.5),_npc('鉱山の年寄り','glb:folk9',-64,42,90,h=1.42)],
 'cn_north':[_npc('ドミニク','glb:cn_dominic2',4,-56,180,h=1.7,need=NEED)],
}
def story40(d):
    i=d['id']
    for w_ in d['wild']:
        if w_.get('need')=='c24_24': w_['need']=NEED
        if w_.get('ancient') and w_.get('trial'):
            w_['trial']={3291:'c40_20',2004:'c40_23'}.get(w_['id'],NEED)
    if i=='cn_bamboo': d['wild']=[w_ for w_ in d['wild'] if w_['id']!=3024]
    if i=='cn_kunlun':
        d['wild']=[w_ for w_ in d['wild'] if w_['id']!=2053]
        d['npcs']=[n for n in d['npcs'] if n['n'] not in ('ドミニク・ヤン','トマ','荷の車の父')]
    for n in d['npcs']:
        if n.get('need')=='c24_24': n['need']=NEED
    for e in d['exits']:
        if e.get('need')=='c24_24': e['need']=NEED
    have=set(n['n'] for n in d['npcs'])
    for n in STORY_NPC.get(i,[]):
        if n['n'] not in have or n['n']=='鉱山の年寄り': d['npcs'].append(dict(n))
# ---- ギリシャの1段目を中国にも(オーナー 12/17「トールキッド、コグリフ以外のギリシャの1段目は中国でも出して良いよ」)
#   足す子: スミヤモ1007(炎)・クマッパ178(森・山)・カブッコ1033(風)・ニジッコ166(光)・フクピィ1062(闇・夜の森)・コモリン1065(闇・洞くつや坑道)。ホエマル1014・コクワッコ1039・ピーグル1030・アルマド・パオッコ・スコルンは前からいる。
#   コグリフ1053(とその進化グリフォ1054)は中国に出さない → GSWAP の子に置きかえる。禁区は密林の子(森・闇・竜・風)を中心に、町(村・壁の内)は町らしい子に。
#   GADD の子は、今いる野生のそば(東へ7m・南へ5m)に置き、立てない所は check_china40.js --moves が動かす。
for f_ in sorted(os.listdir(HERE)):
    if f_.endswith('.json') and not f_.startswith(('cn_','china40')):
        try:
            for w_ in json.load(open(os.path.join(HERE,f_),encoding='utf-8')).get('wild',[]):
                if not w_.get('ancient') and w_['id'] not in WH: WH[w_['id']]=w_['h']
        except Exception: pass
GSWAP={'cn_bamboo':{1053:166},'cn_plateau':{1053:1030},'cn_thunder':{1053:1065,1054:1060},'cn_fossil':{1053:1007},'cn_pillars':{1053:166},'cn_gorges':{1053:166},'cn_outer':{1053:166},'cn_bund':{1053:166},
       'cn_factory':{1053:166,1054:1060},'cn_karst':{1053:166},'cn_fleet':{1054:1031},'cn_wall':{1054:1031}}
GADD={'cn_bamboo':[1033,178],'cn_border':[178,1062],'cn_oasis':[1062,1033],'cn_plateau':[1033,178],'cn_deepwood':[178,1062,1033],'cn_thunder':[1007,1065],'cn_lake':[1062,1065],'cn_fossil':[1007,1065],
      'cn_front':[178,1033],'cn_kunlun':[178],'cn_pillars':[1065],'cn_pass':[1065,1007],'cn_gorges':[178],'cn_outer':[1065],'cn_bund':[1033],'cn_sea':[166],'cn_factory':[1007],'cn_karst':[1033,178],
      'cn_north':[1007],'cn_baiyun':[1065,1007],'cn_fleet':[166],'cn_wall':[166]}
def greek(d):
    sw=GSWAP.get(d['id'],{}); nw=[w_ for w_ in d['wild'] if not w_.get('ancient')]
    for w_ in nw:
        if w_['id'] in (1053,1054):
            w_['id']=sw.get(w_['id'],1030 if w_['id']==1053 else 1031); w_['h']=WH.get(w_['id'],0.72)
    for n in d['npcs']:   # 使い手の隊のコグリフも中国に出さない(4c059c2 で地図だけ直していた分。ここに無いと流し直すたびに戻る)
        for q in n.get('party') or []:
            if q.get('mid')==1053: q['mid']=166
    for i,id_ in enumerate(GADD.get(d['id'],[])):
        b=nw[(i*2+1)%len(nw)]
        d['wild'].append({'id':id_,'x':round(b['x']+7,2),'z':round(b['z']+5,2),'r':b['r'],'h':WH.get(id_,0.72),'g40':1})
# ---- 野生の子の置き場所と種類(2026-12-20 オーナー「野生が全く出ないマップがある。ゴースト系は恐竜ゾーンに出さず、色んな恐竜を野生に出してよ。」)
#   node regions/place_wild40.js が china40_wild.json に書いた表で、古代でない野生を丸ごと置きかえる(物語で歩く道のわきと、歩ける所にまんべんなく。種類の表は place_wild40.js の POOL)。
#   禁区と村はずれは闇タイプなし・恐竜の系統(ティラチ・ラプント・ティラノス)を中心に。融合の姿と 3D の体の無い子は出さない。表が無い地図は上の wild_・GSWAP・GADD のまま。
try: WILD40=json.load(open(os.path.join(HERE,'china40_wild.json'),encoding='utf-8'))
except Exception: WILD40={}
def wild40(d):
    L=WILD40.get(d['id'])
    if L: d['wild']=[dict(o) for o in L]+[w_ for w_ in d['wild'] if w_.get('ancient')]
# ---- 2026-12-28 物語で歩いて行く先の場所(半径5mの小さな円=地図の札には出ない。段の at で使う。座標はできあがりの地図の物)
AREAS41={'cn_plateau': [{'n': '骨の道', 'c': [6, -4, 5]}, {'n': '上流の森への道', 'c': [0, -100, 5]}],
 'cn_deepwood': [{'n': '森の奥', 'c': [12, 22, 5]}],
 'cn_front': [{'n': '川の岩', 'c': [0, 46, 5]}],
 'cn_bamboo': [{'n': '棚田', 'c': [-46, 34, 5]}, {'n': '動く山の通った道', 'c': [26, 18, 5]}, {'n': '草の原', 'c': [40, 30, 5]}],
 'cn_volcano': [{'n': 'ふもとの森', 'c': [-22, 12, 5]}],
 'cn_kunlun': [{'n': 'ふぶきの谷', 'c': [-34, -14, 5]}, {'n': '谷の出口', 'c': [34, -34, 5]}],
 'cn_sea': [{'n': '港の防波堤', 'c': [0, 8, 5]}, {'n': 'こわれたさんばし', 'c': [-28, 52, 5]}, {'n': '沖の船', 'c': [0, -30, 5]}],
 'cn_karst': [{'n': '砂の道', 'c': [-22, 30, 5]}, {'n': 'がけのかげ', 'c': [38, 22, 5]}],
 'cn_baiyun': [{'n': 'ろう屋の門', 'c': [-56, -36, 5]}],
 'cn_fleet': [{'n': '川岸の砂地', 'c': [-45, -42, 5]}]}
def dump(d,name,indent=1):
    w=d['walk']
    if d['id'] in AREAS41: d['areas']=[dict(q) for q in AREAS41[d['id']]]+[q for q in d['areas'] if q['n'] not in [x['n'] for x in AREAS41[d['id']]]]
    for e in d['exits']:
        r=e['r']
        if r[0]>=w[2]-1: r[0]=w[2]-2.5
        if r[2]<=w[0]+1: r[2]=w[0]+2.5
        if r[1]>=w[3]-1: r[1]=w[3]-2.5
        if r[3]<=w[1]+1: r[3]=w[1]+2.5
    story40(d)
    greek(d)
    mv=MOVES.get(d['id'],{})
    for o in d['wild']:
        k='%s@%s,%s'%(o['id'],repr(float(o['x'])).rstrip('0').rstrip('.'),repr(float(o['z'])).rstrip('0').rstrip('.'))
        if k in mv: o['x'],o['z']=mv[k]
    wild40(d)
    s=json.dumps(d,ensure_ascii=False,indent=indent)
    open(os.path.join(HERE,name),'w',encoding='utf-8',newline='').write(s.replace('\n','\r\n'))
    OUT[d['id']]=d
    print(name,d['name'],'Lv',d['lv'],'objects',len(d['objects']),'scatter',len(d['scatter']),'npcs',len(d['npcs']),'wild',len(d['wild']))
OBT=('bush','rock','pine','bamboo','cpine','karst','spillar','ice','stupa','lion','jtree','fern','treefern','banyan','karstrock','bigleaf')
class Reg:
    def __init__(self): self.O=[]; self.S=[]
    def m(self,k,x,z,sz,rot=0,**kw): d={'t':'m','k':k,'x':x,'z':z,'s':sz,'rot':rot}; d.update(kw); self.O.append(d)
    def o(self,t,**kw): d={'t':t}; d.update(kw); self.O.append(d)
    def sc(self,k,rect,n=None,seed=1,sz=(1,1),**kw):
        d={('t' if k in OBT else 'k'):k,'rect':rect,'seed':seed}
        if k not in ('bush','rock','pine','stupa','lion'): d['s']=list(sz)
        if n: d['n']=n
        d.update(kw); self.S.append(d)
    def seg(self,t,pts,step=12.0,**kw):   # 長い物は短い区切りに分ける(当たりは区画ごとなので)
        n_=0
        for k in range(len(pts)-1):
            (ax,az),(bx,bz)=pts[k],pts[k+1]; L=math.hypot(bx-ax,bz-az); n=max(1,math.ceil(L/step))
            for i in range(n):
                t0=i/n; t1=(i+1)/n
                d={'t':t,'pts':[[round(ax+(bx-ax)*t0,2),round(az+(bz-az)*t0,2)],[round(ax+(bx-ax)*t1,2),round(az+(bz-az)*t1,2)]]}
                d.update(kw); self.O.append(d); n_+=1
        return n_
    def wall(self,pts,h=7,th=3,cols=None,cap=None):
        self.seg('rampart',pts,12.0,h=h,th=th,nopost=True,cols=cols or WALLC,cap=cap or '#c9ccce')
    def power(self,pts,h=16):   # 送電線: 点ごとに鉄塔・最後の点にも鉄塔
        for k in range(len(pts)-1):
            d={'t':'powerline','pts':[list(pts[k]),list(pts[k+1])],'h':h}
            if k==len(pts)-2: d['end']=1
            self.O.append(d)
    def rail(self,pts,**kw): self.seg('rail',pts,24.0,**kw)
WALLC=['#b4b7ba','#a9adb1','#bfc2c5','#9fa3a7']; WALLOLD=['#8d8a84','#7f7c76','#9a9790','#86837d']
def base(id_,name,note,bounds,walk,arrive,exits,lv):
    return {'id':id_,'name':name,'note':note,'chunk':48,'bounds':bounds,'origin':[bounds[0],bounds[1]],'farRing':1,'walk':walk,
            'spawn':list(arrive.values())[0],'arrive':arrive,'exits':exits,'nature':True,'lv':lv,'startStage':3 if lv[0]>=40 else 2,
            'grass':{'tall':[],'flowers':[]},'npcs':[],'entrances':[],'helpers':[],'wild':[],'drones':[],'islands':[],'lanes':[]}
def ex(r,to,at): return {'r':r,'to':to,'at':at,'need':NEED,'lock':LOCK}
def wild(D,lst):
    for id_,x,z,r in lst: D['wild'].append({'id':id_,'x':x,'z':z,'r':r,'h':WH.get(id_,0.72)})
def ancient(D,id_,x,z,lv):
    d=copy.deepcopy(ANC[id_]); d['x']=x; d['z']=z; d['lv']=lv; d['need']=NEED; D['wild'].append(d)

# =====================================================================================================
# 使い回す地図(15枚): 消さずに直す。前の名前と前の書きつけは note に残す。着く場所の前の名前(from_…)も残す(24話版の段が使う)。新しいつなぎは in_<相手の地図> で足す。
# =====================================================================================================
def reuse(id_,name,note,lv,areas=None,add_areas=None,drop=None,add=None,keep_npc=None,wild_=None,anc=None,exits=None,arrive=None,spawn=None,entr=None,indent=None,post=None,big=None):
    d=O(id_); on=d['name']
    d['note']=note+' ／前の名前(24話版まで): 「'+on+'」。前の書きつけ: '+d['note']
    d['name']=name; d['lv']=lv; d['startStage']=3 if lv[0]>=40 else 2
    if areas is not None:
        A=[]
        for a in d['areas']:
            if a['n'] in areas:
                if areas[a['n']] is None: continue
                a=dict(a); a['n']=areas[a['n']]
            A.append(a)
        if add_areas: A=A[:-1]+add_areas+A[-1:]
        d['areas']=A
        b=d.get('battle',{}).get('byArea')
        if b:
            nb={}
            for k,v in b.items():
                k2=areas.get(k,k)
                if k2: nb[k2]=v
            d['battle']['byArea']=nb
    if drop: d['objects']=[o for i,o in enumerate(d['objects']) if not drop(i,o)]
    if add: d['objects']+=add
    if keep_npc is not None: d['npcs']=[n for n in d['npcs'] if keep_npc(n)]
    if entr is not None: d['entrances']=[e for e in d['entrances'] if entr(e)]
    if wild_ is not None:
        d['wild']=[]; wild(d,wild_)
    else: d['wild']=[w_ for w_ in d['wild'] if not w_.get('ancient')]
    for a in (anc or []): ancient(d,*a)
    if exits is not None: d['exits']=exits
    if arrive: d['arrive'].update(arrive)
    if spawn: d['spawn']=list(d['arrive'][spawn])
    if post: post(d)
    if big: scale_map(d); big(d)
    dump(d,id_+'.json',indent)

# =====================================================================================================
# 禁区(2〜7話)を大きくする(オーナー 12/17「恐竜のいるエリアは圧巻なスケールにしてよ」)
#   今ある一番大きい地図は greece_oliva の 192×240m(bounds)。禁区の6枚は 192×224m(ほかの中国の地図 144×168m の 4/3倍・広さ 1.78倍)に引きのばす。
#   引きのばすのは場所だけ(岩・泥・巣・霧・木は大きさも)。そのうえで grand() が、高い崖と遠くの山なみ(farRing 2)・何十mの巨木・つるの幕・滝・大きな骨・霧の向こうの影を足す。
# =====================================================================================================
K=4.0/3.0
def _r(v): return round(v*K,2)
def scale_map(d):
    for k in ('bounds','origin','walk'): d[k]=[_r(v) for v in d[k]]
    d['spawn']=[_r(d['spawn'][0]),_r(d['spawn'][1]),d['spawn'][2]]
    for a in d['arrive']: v=d['arrive'][a]; d['arrive'][a]=[_r(v[0]),_r(v[1]),v[2]]
    for e in d['exits']: e['r']=[_r(v) for v in e['r']]
    g=d.get('grass',{})
    for k in ('tall','flowers'): g[k]=[[_r(v) for v in q] for q in g.get(k,[])]
    for o in d['npcs']+d['wild']+d.get('helpers',[]):
        o['x']=_r(o['x']); o['z']=_r(o['z'])
        if o.get('r'): o['r']=round(o['r']*K,1)
    for l in d.get('lanes',[]): l['p']=[[_r(a),_r(b)] for a,b in l['p']]; l['w']=round(l['w']*K*1.3,2)
    t=d['terrain']; t['base']['freq']=round(t['base']['freq']/K,4)
    t['hills']=[[_r(h[0]),_r(h[1]),_r(h[2]),round(h[3]*1.7,1)] for h in t.get('hills',[])]
    for e in t.get('edges',[]): e['from']=_r(e['from']); e['to']=_r(e['to']); e['h']=round(e['h']*1.8,1)
    for c in t.get('coast',[]): c['at']=_r(c['at'])
    for p in t['pads']:
        for k in ('x0','x1','z0','z1','x','z','r','soft','softx','softz','w'):
            if k in p: p[k]=_r(p[k])
        if 'pts' in p: p['pts']=[[_r(q[0]),_r(q[1])]+list(q[2:]) for q in p['pts']]
    for s_ in t.get('streams',[]):
        s_['pts']=[[_r(a),_r(b)] for a,b in s_['pts']]
        for k in ('w','bank'):
            if k in s_: s_[k]=_r(s_[k])
    for b in t.get('bridges',[]):
        for k in ('x0','x1','z0','z1'): b[k]=_r(b[k])
    P=d['paths']
    for k in ('stone','dirt'):
        for q in P.get(k,[]): q['p']=[[_r(a),_r(b)] for a,b in q['p']]; q['w']=round(q['w']*K*(1.5 if k=='dirt' else 1),2)   # 恐竜が通ってできた広い踏み跡
    for k in ('stoneCircles','stoneRects','sandRects'):
        if P.get(k): P[k]=[[_r(v) for v in q] for q in P[k]]
    for a in d['areas']:
        for k in ('r','c'):
            if k in a: a[k]=[_r(v) for v in a[k]]
        if 'seg' in a: a['seg']=[[_r(x),_r(z)] for x,z in a['seg']]; a['w']=_r(a['w'])
    d['quiet']=[[_r(v) for v in q] for q in d.get('quiet',[])]
    SZ={'boulder':('r','h'),'mud':('rx','rz'),'pebbles':('rx','rz'),'nest':('r',),'mist':('r',),'pond':('r',),'spillar':('w','d','h'),'bones':('L',),'crater':('r',),'tracks':('step',),'stepstones':('r',),'jtree':('s',),'treefern':('s',),'fern':('s',)}
    for o in d['objects']:
        for k in ('x','z','x0','x1','z0','z1'):
            if k in o: o[k]=_r(o[k])
        if 'pts' in o: o['pts']=[[_r(a),_r(b)] for a,b in o['pts']]
        for k in SZ.get(o['t'],()):
            if k in o: o[k]=round(o[k]*K,2)
        if o['t']=='ashband' and 'smoke' in o: o['smoke']=[_r(v) for v in o['smoke']]
    for s_ in d['scatter']:
        s_['rect']=[_r(v) for v in s_['rect']]
        if 'avoid' in s_: s_['avoid']=[[_r(v) for v in q] for q in s_['avoid']]
        if 'n' in s_ and s_.get('t')!='jtree': s_['n']=int(round(s_['n']*K*K))   # 木は本数を増やさない(引いたカメラで、葉が主人公をかくさないように。広くなった分まばらになる)
        if s_.get('t') in ('jtree','treefern') and 's' in s_: s_['s']=[round(v*1.3,2) for v in s_['s']]
def grand(d,seed,trees=0,cliff=34,north=44,fall=None,bones=(),vines=(),shadow=True,avoid=(),intro=None,karst=10,near=()):
    t=d['terrain']; d['farRing']=2; w=d['walk']
    # カメラを引く(ふつうは 縦27m・横32m・45度。禁区は 1.75倍に引いて、22度まで低く構え、画角も広げて、遠くの崖・山・巨木・滝を画面に入れる)。勝負は別の画面なので今のまま
    # 2026-12-19 オーナー「マップが斜めになってたり、やりにくい」(スマホ): 22度の低いカメラは地面が奥へ傾いて見え、主人公が点になっていた → カメラはギリシャ編と同じ(d['cam'] を置かない)
    d['loadR']=240; d['unloadR']=270   # 見せ場と引いたカメラで地図のはしまで見えるように、区画を全部組んでおく(禁区は実の区画 20)
    if intro: d['intro']={'from':intro[0],'look':[intro[0][0]]+list(intro[1][1:]),'hold':0.8,'t':2.4}   # 見る先の東西は from とそろえる(斜めに振らない 12/19)   # 初めて入った時の見せ場(本体 mapIntro): 南の空の高い所から地図全体を見下ろし、主人公へ寄る
    d['objects']=[o for o in d['objects'] if o['t'] not in ('ringcart','campfire','metalsign','holoboard','landsign','wbench')]   # 人の物は置かない(研究所の跡だけ例外)
    t['hills']=t.get('hills',[])+[[-158,-60,52,48],[160,-30,56,54],[10,-205,76,62],[-70,-196,50,44],[-128,134,52,30],[138,140,52,34]]   # 遠くの山なみ
    t['edges']=t.get('edges',[])+[{'axis':'x','from':w[2]+2,'to':w[2]+30,'h':cliff},{'axis':'x','from':w[0]-2,'to':w[0]-30,'h':cliff},{'axis':'z','from':w[1]-2,'to':w[1]-30,'h':north}]   # 歩ける所のすぐ外に、見上げる崖
    av=[list(a) for a in avoid]+[[10,w[3],60]]+[[v[0],v[1],9] for v in d['arrive'].values()]+[[o['x'],o['z'],8] for o in d['wild'] if o.get('ancient')]
    W4=[w[0]+4,w[1]+4,w[2]-4,w[3]-4]
    if trees:   # 絞め殺しのイチジクの巨木(30〜50m)。数は少なく、1本を大きく。南のはしは空ける(見せ場のカメラ)
        d['scatter']+=[{'t':'banyan','rect':W4,'seed':seed,'s':[0.85,1.35],'n':trees,'lane':15.0,'avoid':av,'c40':1},
                       {'t':'banyan','rect':[w[0]-26,w[1]-26,w[2]+26,w[3]-16],'seed':seed+1,'s':[0.9,1.4],'n':trees,'lane':40.0,'avoid':[[0,-16,104]],'c40':1}]
        d['scatter']+=[{'t':'bigleaf','rect':W4,'seed':seed+2,'s':[0.9,1.5],'n':46,'lane':4.0,'avoid':av,'c40':1},{'t':'bamboo','rect':W4,'seed':seed+3,'s':[1.2,1.8],'n':60,'lane':5.0,'avoid':av,'c40':1},
                       {'t':'fern','rect':W4,'seed':seed+4,'s':[1.8,2.8],'n':70,'lane':3.0,'avoid':av,'c40':1}]   # 下草: 大きな葉・タケのやぶ・大きなシダ
    d['scatter']+=[{'t':'karstrock','rect':W4,'seed':seed+5,'s':[0.8,1.7],'n':karst,'lane':7.0,'avoid':av,'c40':1}]   # 石灰岩のカルストの大岩
    for k_,(mx,mz) in enumerate([(-40,-50),(30,-30),(-20,20),(44,40),(0,-80)]): d['objects'].append({'t':'mist','x':mx,'z':mz,'r':24,'y':1.4,'op':0.35,'c40':1})   # 谷の底にたまる霧
    O_=d['objects']
    for x,z0,z1 in vines:   # つるの幕(東西の崖ぞい)
        zz=z0
        while zz<z1: O_.append({'t':'vines','pts':[[x,zz],[x,min(z1,zz+12)]],'h':20,'c40':1}); zz+=12
    if fall:   # 北の崖を何段にも落ちる太い滝と、滝つぼ・しぶきの霧
        x,zt,zb,wd=fall
        O_.append({'t':'falls','x':x,'z':zb+3,'z0':zt,'z1':zb,'w':wd,'tiers':3,'c40':1})   # z=置く区画を決める点(地図の中)
        for dz,r_ in [(6,wd*2.0),(-8,wd*1.6)]: O_.append({'t':'mist','x':x,'z':zb+dz,'r':r_,'y':1.6,'op':0.55,'c40':1})
        for s_ in d['scatter']:
            if s_.get('c40'): s_['avoid']=s_.get('avoid',[])+[[x,zb+wd,wd*2.4]]
    for x,z in near: O_.append({'t':'banyan','x':x,'z':z,'s':1.0,'h':30,'c40':1})   # 入口の近くの巨木(入った直後に密林が見えるように手で置く。道と見せ場のカメラの前はあける)
    for x,z,rot,L in bones: O_.append({'t':'bones','x':x,'z':z,'rot':rot,'L':L,'c40':1})
    if shadow:   # 霧の向こうの大きな影(遠くの霧)
        for x,z,r in [(-60,w[1]-22,34),(0,w[1]-30,40),(62,w[1]-24,36),(w[0]-24,-40,30),(w[2]+24,20,30)]: O_.append({'t':'mist','x':x,'z':z,'r':r,'y':9.0,'op':0.45,'c40':1})
    d['note']+=' ／12/17 オーナー「恐竜のいるエリアは圧巻なスケールに」: 192×224m に引きのばした(ほかの中国の地図は 144×168m)。高い崖・遠くの山なみ・巨木・つる・滝・大きな骨を足した。'
def T_(*ts): return lambda i,o: o['t'] in ts
def oldwild(id_,swap=None,drop=()):   # 今の野生の置き場所をそのまま使い、子だけ入れかえる。swap={(x,z):新しいid}
    L=[]
    for w_ in O(id_)['wild']:
        if w_.get('ancient'): continue
        k=(w_['x'],w_['z'])
        if k in drop: continue
        L.append(((swap or {}).get(k,w_['id']),w_['x'],w_['z'],w_['r']))
    return L
def oldexit(id_,to): return [e for e in O(id_)['exits'] if e['to']==to][0]

# ---- 四川の村(1・10・24・39・40話): 前の竹海の村。村の広場(配給の箱)・かまきり拳の道場・茶の段々
reuse('cn_bamboo','四川の村','四川の村(40話版 1・10・24・39・40話)。内陸(四川)の見捨てられた土地の村。竹の小道(東・村はずれへ)→小川→村の広場(配給の箱が足りない・10話でルーカスが「ノー」と言う・24話で明かりが戻る)→北のかまきり拳の道場(リュウ)。西の出口は前線の谷へ。',[30,32],
  areas={'竹海の村':'村の広場','丘の塔':'丘','竹の小道':'村はずれへの道','竹海':'四川の村'},
  add=[{'t':'mboxes','x':9,'z':3,'n':6,'c40':1},{'t':'mboxes','x':-9,'z':7,'n':4,'c40':1}],
  anc=[(3024,-44,-30.5,34),(2063,30,-50,36)],
  exits=[ex([63.5,27,70,33],'cn_border','in_bamboo'),ex([-70,-3,-63.5,3],'cn_front','in_bamboo')],
  arrive={'in_border':[62,30,-HPI],'in_front':[-60,0,HPI],'from_greece':[62,30,-HPI]},indent=1)
# ---- 四川の村はずれ(1話): 前の国境の村。焼かれた村はずれ・毒の泥の池・直してもらえない道・禁区の入口(霧の湿地の入口に足あと)
reuse('cn_border','四川の村はずれ','四川の村はずれと禁区の入口(40話版 1話)。南の土の道(村から)→石段→石段の上の家(ドミニクの兵に焼かれた村はずれ・東に焼けあとの帯)→裏の石段→背の高い草の原(東のはしに毒の泥の池・沼・三本指の大きな足あと)→森→北東の出口(禁区・霧の湿地へ)。海は無い。',[30,31],
  areas={'石段の上':'村はずれの家','国境の村':'村はずれ','足あとの道':'禁区への道','秘境の入口':'禁区の入口','村への道':'四川の村はずれ'},
  add=[{'t':'toxicpond','x':52,'z':-10,'rx':7,'rz':5,'c40':1},{'t':'ashband','pts':[[27,60],[31,48],[36,38]],'w':6,'c40':1},{'t':'mboxes','x':8,'z':16,'n':5,'c40':1}],
  wild_=oldwild('cn_border',{(-22,-40):1019,(-44,-24):1039,(-36,-52):1017}),
  exits=[ex([-3,64.5,3,68],'cn_bamboo','in_border'),ex([36,-90,44,-87],'cn_oasis','in_border')],
  arrive={'in_bamboo':[0,63,PI],'in_oasis':[40,-83,0]},spawn='in_bamboo')
# ---- 霧の湿地(2話 ブラキオ): 前の秘境の水場。浅い沼と泥の岸・霧
MIST=[{'t':'mist','x':x,'z':z,'r':r,'y':0.8,'op':0.7,'c40':1} for x,z,r in [(-30,-18,11),(-12,-20,10),(6,-16,11),(24,-20,10),(-22,-28,9),(14,-27,9),(36,-12,9),(-38,-10,9)]]
reuse('cn_oasis','霧の湿地','禁区・霧の湿地(40話版 2話 湿地の首)。ミャンマーと中国の国境の、人が入らない湿地。南の足あとの道→こちら岸の泥の岸(浅い泥の岸に誘って勝つ)→浅い沼(まん中に飛び石・霧)→向こう岸→草を分けた道が北へ(空の群れの谷へ)。海は無い(水は沼まで)。',[31,33],
  areas={'水場のほとり':'泥の岸','水場':'浅い沼','足あとの道':'霧の湿地'},
  add=MIST+[{'t':'mud','x':-2,'z':-3,'rx':6,'rz':3.2,'c40':1},{'t':'mud','x':-30,'z':-4,'rx':5,'rz':3,'c40':1}],
  wild_=oldwild('cn_oasis',{(2,-40):1011,(36,8):1011,(-52,-10):1017}),anc=[(2005,44,-70,37)],
  exits=[ex([-3,64.5,3,68],'cn_border','in_oasis'),ex([31,-90,37,-87],'cn_plateau','in_oasis')],
  arrive={'in_border':[0,62,PI],'in_plateau':[34,-83,0]},spawn='in_border',
  big=lambda d: grand(d,4601,trees=7,cliff=26,intro=([0,72,128],[-10,4,-70]),near=[(-24,64),(26,56)],fall=(-52,-146,-118,13),bones=[(52,40,30,20)],vines=[(-90,-100,-20),(90,-60,40)],avoid=[[0,-24,60]]))
# ---- 空の群れの谷(3話 プラテノ): 前の西の高原。人の作った物(観測所・白い柱・灯り・道しるべ)は外す。群れの頭の岩に巣
reuse('cn_plateau','空の群れの谷','禁区・空の群れの谷(40話版 3話 空の群れ)。空の広い高い谷。東の入口(霧の湿地から)→谷の道→谷の湖(西・白い岸)→群れの頭の岩(北東の高み・巣)。北の出口(角の森へ)。人が入らない場所なので、人の作った物は無い。海は無い(水は湖まで)。',[32,34],
  areas={'白虎の岩':'群れの頭の岩','鏡の湖':'谷の湖','塩の岸':'白い岸','観測所':None,'高原の道':'谷の道','西の高原':'空の群れの谷'},
  drop=T_('fbld','pylon','lightline','dais','slab','pillar','torch','signpost','railing','m'),
  add=[{'t':'nest','x':38,'z':-70,'r':3.6,'c40':1},{'t':'nest','x':30,'z':-62,'r':2.8,'c40':1},{'t':'nest','x':46,'z':-62,'r':2.8,'c40':1},{'t':'boulder','x':38,'z':-80,'r':4.6,'h':3.6,'c40':1},{'t':'boulder','x':27,'z':-74,'r':2.6,'h':2.2,'c40':1},{'t':'boulder','x':49,'z':-74,'r':2.8,'h':2.4,'c40':1}],
  keep_npc=lambda n:False,entr=lambda e:False,
  wild_=oldwild('cn_plateau',{(-16,-44):1030,(20,-80):1030,(46,-24):1053,(50,-44):1031,(-30,-70):1042,(-20,-84):1031,(56,40):1053}),anc=[(2038,16,-74,37)],
  exits=[ex([63.5,-3,70,3],'cn_oasis','in_plateau'),ex([-3,-92,3,-88],'cn_deepwood','in_plateau')],
  arrive={'in_oasis':[62,0,-HPI],'in_deepwood':[0,-84,0]},spawn='in_oasis',indent=1,
  post=lambda d: d.__setitem__('quiet',[]),
  big=lambda d: grand(d,4611,intro=([20,80,120],[-10,8,-70]),trees=0,cliff=46,north=56,fall=(-40,-146,-118,15),bones=[(40,50,-20,22),(-20,70,60,18)],vines=[(90,-110,-40),(-90,60,84)]))
def dw_thin(d):   # 角の森: 爪あとの道のまわりの森をまばらに(引いたカメラが、木をよけて真上に起きないように)
    k=[0]
    def keep(o):
        if o['t']!='jtree': return True
        k[0]+=1; return (k[0]-1)%3==0   # 爪あと・えぐれの木10本 → 4本(爪あと2・えぐれ2・右左たがいちがい)
    d['objects']=[o for o in d['objects'] if keep(o)]
    for s_ in d['scatter']:
        if s_.get('t')=='jtree' and s_.get('n',0)>=100: s_['n']=56; s_['lane']=8.0
        if s_.get('t')=='treefern': s_['n']=60; s_['lane']=5.0
def dw_keep(d):   # 2026-12-26 に古代(タイガーベア)を外した時、地図の木のよけ場所 [69.33,-18.67,8] は残してある(木の並びを変えないため)。ここでも同じに
    for s_ in d['scatter']:
        if s_.get('c40') and len(s_.get('avoid',[]))>2: s_['avoid'].insert(len(s_['avoid'])-1,[69.33,-18.67,8])
# ---- 角の森(4話 トリケラス): 前の深い森と原。24話版の密猟の箱・網・焼けあとは外す。木の爪あとはそのまま
reuse('cn_deepwood','角の森','禁区・角の森(40話版 4話 森の角)。南から境の細い道(右の木に巨大な爪あと)→森の中(西のはしは崖・東は谷の口)→低い草と岩ばかりの原→原のまん中の小さな流れ。西の出口(雷の岩場へ)。人が入らない場所。海は無い。',[33,35],
  areas={'境の道':'爪あとの道','深い森':'角の森'},
  drop=lambda i,o: o['t'] in ('hidebox','net','ashband') or (o['t']=='jtree' and not o.get('claw') and not o.get('gouge')),
  wild_=oldwild('cn_deepwood')+[(185,26,0,5)],anc=[],   # 2026-12-26 タイガーベア2041は廃止(古代を外す)
  exits=[ex([7,64.5,13,68],'cn_plateau','in_deepwood'),ex([-68,-47,-64.5,-41],'cn_thunder','in_deepwood')],
  arrive={'in_plateau':[10,62,PI],'in_thunder':[-60,-44,HPI]},spawn='in_plateau',   # 2026-12-28 in_thunder の向きを内向き(東)に
  big=lambda d: (dw_thin(d),grand(d,4621,intro=([10,88,134],[10,4,-60]),trees=8,cliff=30,near=[(-12,68),(40,60)],fall=(40,-146,-118,12),bones=[(30,-40,40,18)],vines=[(-90,-80,60),(90,-100,-10)]),dw_keep(d)))
# ---- 雷の岩場(5話 リノケロス): 前の東の島。海をなくして(coast なし)岩場にする。村・社・船着き場は外す。雷の嵐はそのまま
def th_post(d):
    t=d['terrain']; t['coast']=[]; t['bridges']=[]; t['tint']=[0.9,0.9,0.96]; t['rockAll']=0.85
    t['hills']=t['hills']+[[-74,-60,24,14],[74,-50,24,14],[-74,44,22,10],[74,44,22,10],[0,-112,34,16]]
    d['noSea']=True; d['noGrass']=True; d['grass']={'tall':[],'flowers':[]}; d['quiet']=[]
    d['scatter']=[s for s in d['scatter'] if s.get('t')!='bamboo' and s.get('k')!='flowers']
    d['scatter']+=[{'k':'rocks','rect':[-64,-88,64,64],'seed':4051,'s':[1.6,3.4],'n':110,'lane':1.8,'avoid':[[0,4,8],[0,-52,10],[-44,-26,7]]},
                   {'t':'spillar','rect':[-64,-88,64,64],'seed':4052,'s':[1,1],'n':14,'w':3,'h':9,'lane':5,'avoid':[[0,4,16],[0,-52,16],[-44,-26,10],[0,-20,12],[0,30,12]]}]
    d['battle']={'default':{'terrainTheme':'rocky','backdrop':'mountain'}}
    d['paths']['stone']=[]; d['paths']['stoneCircles']=[]
    d['paths']['dirt']=d['paths'].get('dirt',[])+[{'p':[[0,64],[0,30],[0,0],[0,-30],[0,-44]],'w':1.6},{'p':[[0,-50],[-12,-58],[-14,-70],[-4,-78],[0,-88]],'w':1.4}]
def th_straight(d):   # 2026-12-28 着いた先1mが岩・急な段で、まっすぐ歩けなかった(座標は引きのばしたあとの物)
    t=d['terrain']
    t['pads']+=[{'t':'rect','x0':-3.6,'x1':3.6,'z0':-122,'z1':-88,'softx':4,'softz':2,'h':8.0,'c41':1},   # 北の入口から雷の岩の頂まで、尾根を切り通す(前は西へ回る細い道だけ)
                {'t':'road','pts':[[94,-26.67,19.6],[86,-26.67,17.4],[78,-26.67,14.2],[70,-26.67,11.2],[62,-26.67,9.2],[52,-26.67,7.1]],'w':3.2,'soft':4,'c41':1}]   # 東の入口(火山から)の段々をならす
    d['paths']['dirt']+=[{'p':[[0,-88],[0,-118]],'w':2.8},{'p':[[88,-26.67],[52,-26.67]],'w':2.4}]
    d['lanes']=d.get('lanes',[])+[{'p':[[0,-86],[0,-122]],'w':3.4},{'p':[[92,-26.67],[50,-26.67]],'w':3.0}]
    for o in d['objects']:   # 灰の帯は坂の上に置かない(1.5mごとの平らな板が坂で 0.6m の段になり、歩けなかった)。平らな所だけに
        if o['t']=='ashband' and o['pts'][0][0]>50: o['pts']=[[53.33,-25.33],[62,-26.2]]
TH_ADD=[{'t':'spillar','x':x,'z':z,'w':w_,'d':w_,'h':h,'c40':1} for x,z,w_,h in [(-16,-40,4,13),(16,-44,4,15),(-10,-64,5,17),(12,-62,4,14),(-56,-22,5,12),(-36,-40,4,10),(26,14,4,11),(-24,18,4,10),(40,-36,5,14),(-48,34,5,12),(50,34,5,13)]]
TH_ADD+=[{'t':'boulder','x':x,'z':z,'r':r,'h':h,'c40':1} for x,z,r,h in [(8,-50,2.6,2.4),(-8,-54,2.2,1.8),(-40,-20,2.4,1.8),(-50,-30,2.0,1.6),(14,6,2.2,1.6),(-12,8,2.4,1.8),(18,-20,2.6,2.0),(-20,-26,2.0,1.6),(8,40,2.2,1.6),(-10,44,2.0,1.5)]]
# 2026-12-21 東の出口=ダーインシャン火山(cn_volcano)へ(寄り道・物語では通らない・旗なしでいつでも通れる)。出口の手前に、焼けた灰の帯・赤く光る黒い岩・湯気
TH_ADD+=[{'t':'ashband','pts':[[40,-19],[52,-20],[64,-20]],'w':5,'c40':1},{'t':'lavarock','x':56,'z':-27,'r':2.2,'h':4.2,'glow':1,'c40':1},{'t':'lavarock','x':58,'z':-13,'r':1.8,'h':3.4,'glow':1,'c40':1},{'t':'steamvent','x':47,'z':-25,'s':1.0,'c40':1},{'t':'steamvent','x':50,'z':-14,'s':0.8,'c40':1}]
reuse('cn_thunder','雷の岩場','禁区・雷の岩場(40話版 5話 雷の岩場)。雷の嵐がやまない、黒い岩と岩の柱ばかりの荒野。南の入口(角の森から)→岩場の入口→西の黒い岩の原→北の雷の岩の頂(雷の止む一瞬をねらう所)→北の出口(研究所の跡へ)。海・浜・船着き場は無い(前は島だった)。',[34,36],
  areas={'雷の社':'雷の岩の頂','夜の竹の森':'黒い岩の原','島の森':'岩場の入口','南の船着き場':None,'北の船着き場':None,'東の島':'雷の岩場'},add_areas=[{'n':'火山への道','r':[36,-30,72,-10]}],
  drop=T_('chouse','m','lanterns','pylon','fbld','dais','torch','paifang','pillar','lightline','jetty','skyboat','signpost','breakwater'),add=TH_ADD,
  keep_npc=lambda n:False,entr=lambda e:False,
  wild_=oldwild('cn_thunder',{(-28,10):1036,(-56,-44):1039,(-30,-60):1037},drop={(30,30)}),anc=[(2048,0,-52,39)],
  exits=[ex([-3,64,3,68],'cn_deepwood','in_thunder'),ex([-3,-90,3,-86],'cn_lake','in_thunder'),{'r':[63.5,-23,70,-17],'to':'cn_volcano','at':'in_thunder'}],
  arrive={'in_deepwood':[0,56,PI],'in_lake':[0,-80,0],'in_volcano':[60,-20,-HPI]},spawn='in_deepwood',indent=1,post=th_post,
  big=lambda d: (grand(d,4631,karst=22,intro=([0,70,126],[0,10,-70]),trees=0,cliff=50,north=60,bones=[(-50,50,20,24),(46,-90,-60,20)],vines=[]),th_straight(d)))
# 2026-12-21 オーナー「恐竜マップででかい湖あるからそこにホエリオス、ラクドリス、ブラキオも泳がせてよ。湖沿いまで行ったらバトルできるように。」
#   禁区でいちばん大きい湖は研究所の跡(霧の湖・192m×100m あまり)。swim=水の上を泳ぎ回る子(本体 swimUpdate。岸に来た主人公へ寄ってきて、7.5m まで近づくと野生の勝負)。座標は引きのばしたあとの物。
#   ブラキオ(融合の姿)は「湖のぬし」: 体が大きく・深い所をゆっくり・倒すと2分は出ない・仲間には入らず 勝つと融合を覚える(fuse)。swimPack=泳ぐ子の群れに混ざる水の子(ホエマル・クロッコ)
def lake_swim(d):
    d['swim']=[{'id':1016,'x':32,'z':-30,'r':17,'h':3.0,'sink':0.2},{'id':1010,'x':-30,'z':-30,'r':15,'h':2.4,'sink':0.2},
               {'id':2008,'x':4,'z':-46,'r':24,'h':4.6,'sink':0.24,'deep':1.3,'sp':0.8,'hit':10.5,'fuse':1,'respawn':120000}]   # 岸(南の岸 z≒-12・まん中の岬 5,-20)から 15〜30m の所を泳ぎ回る
    d['swimPack']=[1014,1011]
def lake_mist(d):   # 湖の北の霧を薄く(見せ場で、北の崖の滝が見えるように)
    for o in d['objects']:
        if o['t']=='mist' and o['z']<-40 and o.get('y',1)<5: o['op']=min(o.get('op',0.6),0.32)
# ---- 研究所の跡(6話): 前の霧の湖。霧の向こうの崩れた研究所・禁区の泉
reuse('cn_lake','研究所の跡','禁区・研究所の跡(40話版 6話)。恐竜テリオンを作った研究所が、恐竜に壊されて残った所。南東から草の中の道→湖の入口→湖のほとり(霧)→南の草の中に崩れた研究所(割れた空のカプセル・設計図)→西の岸の泉(禁区の泉の水)→北西の出口(グリザウルスの谷へ)。海は無い(水は湖と泉まで)。',[35,37],
  areas={'西の岸':'泉のほとり','湖への道':'研究所の跡'},add_areas=[{'n':'崩れた研究所','c':[4,44,13]}],
  add=[{'t':'labruin','x':4,'z':46,'rot':0,'name':'崩れた研究所','c40':1},{'t':'m','k':'ruin','x':-12,'z':42,'s':2.6,'rot':30,'sit':'low','c40':1},{'t':'m','k':'ruin','x':20,'z':40,'s':2.4,'rot':-40,'sit':'low','c40':1},
       {'t':'pond','x':-58,'z':-20,'r':3.2,'sx':1.2,'c40':1},{'t':'boulder','x':-62,'z':-25,'r':2.2,'h':1.8,'c40':1}],
  wild_=[(1011,10,6,4),(1059,26,30,4),(1063,-60,-44,4),(1059,-28,44,4),(1017,-30,30,4),(1060,40,44,4),(1068,56,20,4)],
  exits=[ex([45,64.5,51,68],'cn_thunder','in_lake'),ex([-61,-90,-55,-87],'cn_fossil','in_lake')],
  arrive={'in_thunder':[48,62,PI],'in_fossil':[-58,-83,0]},spawn='in_thunder',
  big=lambda d: (grand(d,4641,intro=([20,86,134],[-10,2,-60]),trees=6,cliff=30,near=[(40,64),(84,56)],fall=None,   # 北は湖が地図の外まで続き崖が無いので、滝は置かない
      bones=[(60,60,10,18)],vines=[(90,-40,60)],avoid=[[5,61,24]]),lake_mist(d),lake_swim(d)))
def fossil_view(d):
    t=d['terrain']; t['rockAll']=0.6   # 荒野(草の色を出さない)
    t['pads']+= [{'t':'circle','x':0,'z':86,'r':13,'soft':6,'h':19.0},{'t':'road','pts':[[0,96,19.0],[0,82,19.0],[10,70,15.0],[14,58,10.5],[6,48,6.5],[0,40,3.4]],'w':4.2,'soft':5}]
    d['areas']=[{'n':'見晴らしの岩','c':[0,86,15]}]+d['areas']
    d['objects']+= [{'t':'boulder','x':-10,'z':80,'r':4.6,'h':4.0,'c40':1},{'t':'boulder','x':11,'z':90,'r':4.0,'h':3.4,'c40':1}]
    d['paths']['dirt']=d['paths'].get('dirt',[])+[{'p':[[0,84],[10,70],[14,58],[6,48],[0,40]],'w':2.6}]; d['lanes']=d.get('lanes',[])+[{'p':[[0,86],[10,70],[14,58],[6,48],[0,38]],'w':3.0}]   # 2026-12-28 見晴らしの岩へ上る坂に、土の道を見せる(13話 剣門関の谷→王の谷→霧の湖 で、東から来ると坂の上り口が分からなかった)
# ---- グリザウルスの谷(7話 群れの王・ファイアレクス): 前の化石の谷。人の作った物(足場・小屋・灯り)は外す。溶岩の光はそのまま
reuse('cn_fossil','グリザウルスの谷','禁区・グリザウルスの谷(40話版 7話 群れの王)。赤い崖にはさまれた荒野の谷。南の入口(研究所の跡から)→赤い崖の谷(大きな骨)→群れの広場→火の山の坂→火口。東の出口は四川の前線の谷へ(8話 帰り道)。人が入らない場所。海は無い。',[36,38],
  areas={'骨の広場':'群れの広場','炎の崖':'赤い崖','化石の谷':'グリザウルスの谷'},
  drop=lambda i,o: o['t'] in ('scaffold','fbld','pylon','torch','railing','dais','signpost') or i==19,
  keep_npc=lambda n:False,entr=lambda e:False,
  wild_=oldwild('cn_fossil'),anc=[(2028,0,-54,40)],   # 2026-12-21 オーナー「スルヴァ消しといて」: スルヴァはダーインシャン火山のボスだけ
  exits=[ex([-3,63.5,3,70],'cn_lake','in_fossil'),ex([63.5,17,70,23],'cn_front','in_fossil')],
  arrive={'in_lake':[0,62,PI],'in_front':[60,20,-HPI]},spawn='in_lake',indent=1,
  big=lambda d: (grand(d,4651,intro=([0,46,122],[0,6,-60]),trees=0,cliff=30,north=40,bones=[(-30,20,70,30),(36,-6,-40,26),(-44,60,10,22)],vines=[(-66,-30,60),(66,-30,10)]),fossil_view(d)))
# ---- 凍った山道(11話 止められた配給): 前の雪の高原。観測所=北辰便の倉(四川の分の薬が山積み)
def ku_post(d):
    d['paths']['dirt']+=[{'p':[[-68,-6],[-52,-6]],'w':1.6}]; d['lanes']=d.get('lanes',[])+[{'p':[[-70,-6],[-50,-6]],'w':2.2}]   # 成都への西の出口の道
    for o in d['objects']:
        if o['t']=='fbld' and o['x']==16: o['name']='北辰便の倉'
    for e in d['entrances']:
        if e['n']=='観測所': e['n']='北辰便の倉'
reuse('cn_kunlun','凍った山道','四川・凍った山道(40話版 11話 止められた配給)。薬を探して山を越える道。南の入口(前線の谷から)→山あいの家→雪原→北辰便の倉(中央・四川の分の薬が山積み)→氷の湖(西)→氷河の段→氷河の奥。北東の出口(吊り橋の谷へ)。',[38,40],
  areas={'観測所':'北辰便の倉','雪原':'凍った山道'},
  add=[{'t':'mboxes','x':25,'z':3,'n':9,'c40':1},{'t':'mboxes','x':23,'z':-7,'n':7,'c40':1}],
  anc=[(2058,-2,-80,42),(2053,-34,-14,41),(2044,55,-6,42)],
  exits=[ex([-3,63.5,3,70],'cn_front','in_kunlun'),ex([54,-74,58,-68],'cn_pillars','in_kunlun'),ex([-70,-9,-63.5,-3],'cn_capital','from_kunlun')],   # 2026-12-28 西の出口=成都の城の北門へ(19話 成都→雪の山→剣門関→四川の村)
  arrive={'in_front':[0,62,PI],'in_pillars':[52.5,-63.5,0],'in_capital':[-58,-6,HPI]},spawn='in_front',indent=1,post=ku_post)   # in_pillars は向きを内向き(南)に・柱と倉をよけて 2.5m 東へ(前は北=出口の方を向いていて、南へ歩くと 1.5m で柱)
# ---- 吊り橋と封印の岩(14・15話): 前の石の柱の谷。石の陣=じいちゃんの封印の岩
reuse('cn_pillars','吊り橋と封印の岩','四川・吊り橋と封印の岩(40話版 14話 橋・15話 父と子)。南の谷への道→谷の入口→谷の底の石の床(同じ高さの石の柱14本と、根もとをつなぐ細いみぞ=じいちゃんの封印の岩。守り手に勝った者が来た時にとける)→北の谷川にかかる細い吊り橋(14話 ロボット兵ごと落とす橋)→向こう岸(鉱山へ)。',[39,41],
  areas={'石の陣':'封印の岩','つり橋':'吊り橋','竹の道':'谷への道','石の柱の谷':'吊り橋の谷'},
  anc=[(2051,20,-78,45)],
  exits=[ex([-4,64.5,4,68],'cn_kunlun','in_pillars'),ex([-4,-91,4,-88],'cn_pass','in_pillars')],
  arrive={'in_kunlun':[0,60,PI],'in_pass':[0,-84,0]},spawn='in_kunlun')
# ---- 四川の鉱山(9話の引き・16話 鉱山を取る・12話 昔の机): 前の鉱山の村。測量の杭・毒の泥の池・貨物の線路
STAKE=[{'t':'pillar','x':x,'z':z,'h':1.7,'r':0.06,'col':'#f2f3f5','col2':'#d83a2e','c40':1} for x,z in [(2.6,60),(-2.4,52),(2.6,45),(-2.6,37),(2.4,29),(-2.2,21)]]
PS=Reg(); PS.rail([[-66,-72],[66,-72]]); PS.o('ftrain',x=48,z=-72,rot=0,n=2,flat=1,c40=1); PS.o('toxicpond',x=46,z=-48,rx=7,rz=4.5,c40=1)
reuse('cn_pass','四川の鉱山','四川の鉱山(40話版 9話の引き・12話 昔の机・16話 鉱山を取る・24話 レアアースの箱を貨物列車へ)。南から崖にはさまれた細い運び道(ドミニクの兵の測量の杭が続く)→峠→坂の多い鉱山の村(坂のいちばん上=坑道の入口の番小屋・石の水場)→東のはずれに毒の泥の池→北の広い道と貨物の線路(レアアースの箱を積む無人の貨物列車)。北の出口(ダムへ)。',[40,42],
  areas={'村の入口':'貨物の線路','鉱山の山':'四川の鉱山'},add_areas=[{'n':'毒の泥の池','c':[46,-48,9]}],
  add=STAKE+PS.O,
  wild_=[(1039,-30,46,4),(1040,-44,30,4),(1037,36,44,4),(1059,48,30,4)],
  exits=[ex([-3,64.5,3,68],'cn_pillars','in_pass'),ex([22,-90,30,-87],'cn_gorges','in_pass')],
  arrive={'in_pillars':[0,62,PI],'in_gorges':[26,-80,0]},spawn='in_pillars')
# ---- 四川のダム(16話の引き・17・24話): 前の北の大河。船着き場=貨物の駅(海門へ)。西の岸の道の先=北へ行く送電線の道
GO=Reg(); GO.rail([[66,9.2],[98,9.2]]); GO.o('ftrain',x=84,z=9.2,rot=0,n=2,c40=1); GO.power([[58,16],[30,20],[0,20],[-30,20],[-60,20],[-94,18]],h=15)
for o in GO.O: o['c40']=1
def go_post(d):
    d['helpers']=[]
    for n in d['npcs']:
        if n['n']=='船頭': n['n']='貨物の駅の人'
    for e in d['entrances']:
        if e['n']=='水の見張り所': e['n']='ダムの見張り所'
    t=d['terrain']; t['bridges']=[b for b in t['bridges'] if b.get('kind')!='pier']
    d['quiet']=[[72,-8,96,6],[-10,-2,10,10]]
    d['paths']['dirt']+=[{'p':[[-50,68],[-50,34],[-40,4]],'w':1.8},{'p':[[40,68],[40,34],[32,4]],'w':1.8}]; d['lanes']=d.get('lanes',[])+[{'p':[[-50,70],[-50,34],[-40,2]],'w':2.2},{'p':[[40,70],[40,34],[32,2]],'w':2.2}]   # 火山・成都への道
reuse('cn_gorges','四川のダム','四川のダム(40話版 16話の引き・17話・24話 なかなおりの約束)。大きな川は z -32〜-6 を東西に流れる(歩けない)。南の岸を歩く。東にダム(機械に北辰の制御箱・24話で南の部品に取りかえる)と、貨物の駅(無人の貨物列車で海門へ)。岸ぞいに送電線。西の岸の道の先は、線をたどって北へ(25話)。南の入口(鉱山から)。',[41,43],
  areas={'玄武の岩':'川の中の岩','三峡のダム':'ダム','船着き場':'貨物の駅','大河の岸':'川の岸','大河':'大きな川','北の大河':'四川のダム'},
  drop=lambda i,o: o['t'] in ('skyboat','jetty','arch','dais','torch','pillar') or (o['t']=='lightline' and o['pts'][0][0]<0),
  add=GO.O,
  exits=[ex([-3,63.5,3,70],'cn_pass','in_gorges'),ex([84,-1,90,5],'cn_outer','in_gorges'),ex([-92,-3,-86.5,3],'cn_north','in_gorges'),
         ex([-53,63.5,-47,70],'cn_volcano','in_gorges'),ex([37,63.5,43,70],'cn_capital','in_gorges')],   # 2026-12-28 南西=ダーインシャン火山へ・南東=成都の城へ(16話 火山→ダム→成都。34話まで北の荒野を通らない)
  arrive={'in_pass':[0,62,PI],'in_outer':[80,1,-HPI],'in_north':[-82,1,HPI],'in_volcano':[-50,57,PI],'in_capital':[40,57,PI]},spawn='in_pass',indent=1,post=go_post)
# ---- 海門・壁の内の町(18話): 前の上海。高い防潮堤の内の、金持ちの年寄りの静かな町。西のはしに防潮堤(遠景)と門
BU=Reg(); BU.wall([[-79,-64],[-79,-2]],h=12,th=4); BU.wall([[-79,10],[-79,70]],h=12,th=4)
for o in BU.O: o['c40']=1
reuse('cn_bund','海門・壁の内の町','海門(上海)・壁の内の町(40話版 18話 壁の内と外)。高い防潮堤に守られた、清潔で静かな金持ちの年寄りの町。西のはしが防潮堤と門(壁の外の町へ)。店の通り(z≈4 を西へ)・川ぞいの遊歩道(x 30〜44)・裏通り(南西・野生)・研究所(北西)・空の港(南東)・船着き場(北東・港へ)。川の向こうは高い塔の町(歩けない遠景)。',[42,44],
  areas={'外灘の船着き場':'船着き場','外灘':'川ぞいの遊歩道','南京路':'店の通り','黄浦江':'内の川','浦東':'高い塔の町','上海':'海門・壁の内の町'},
  add=BU.O,
  exits=[oldexit('cn_bund','oliva_hill'),ex([-72,1,-68,7],'cn_outer','in_bund'),ex([40,-50,46,-46],'cn_sea','from_bund')],
  arrive={'in_outer':[-62,4,HPI]},indent=1)
# ---- 海門の港と防波堤(18話 港の荷・20話 青龍・40話のあと北欧へ): 前の港の防波堤。港の倉の前に鎖とケーブルの山
reuse('cn_sea','海門の港と防波堤','海門(上海)の港と防波堤(40話版 18話 港の荷をあさる群れ・倉の鎖とケーブルの山／20話 青龍／40話のあと北欧へ)。南の岸壁(港の倉・荷・太い鎖とケーブルの山)→根もと→まっすぐ沖へのびる石の防波堤→先の丸い広場(壁から遠い沖・セイリュウ)→小さな桟橋と白い船(北欧へ)。',[43,45],
  areas={'岸壁':'港の岸壁','東の海':'海門の港'},
  add=[{'t':'cablepile','x':40.5,'z':51.5,'n':6,'c40':1},{'t':'cablepile','x':-41,'z':52,'n':5,'c40':1},{'t':'crates','x':36,'z':55,'c40':1},{'t':'crane','x':-43,'z':60,'rot':0,'h':11,'c40':1}],
  anc=[(3291,0,-60,53)],
  exits=[ex([-4,64.5,4,68],'cn_outer','in_sea'),oldexit('cn_sea','nr_oslo')],
  arrive={'in_outer':[0,58,PI]})
# ---- 南嶺・冷たい水の池(21〜23話): 前の南の山。月の峰=町が地下からくみ上げる冷たい水の池(フェニク)・西街=海ぞいの住まい・北=ジュリアの屋敷の中庭
def ka_post(d):
    d['objects']=[o for o in d['objects'] if not (o['t']=='dais' and o['x']==50)]
    d['quiet']=[[-62,14,-30,46],[-32,-92,32,-68]]
    d['terrain']['pads'].append({'t':'rect','x0':-4,'x1':4.4,'z0':26.2,'z1':33.8,'softx':0.4,'softz':0.5,'h':3.6,'c41':1})   # 2026-12-28 入り江の橋の西のたもと: 入り江のくぼみが岸(x 2〜4)まで食いこんで、岸と橋の床の間が谷(高さ -0.5)になり渡れなかった → 橋の床の下まで岸をのばす
reuse('cn_karst','南嶺・冷たい水の池','南嶺(広東)・冷たい水の池(40話版 21話 無人の森・22話 朱雀・23話 番頭)。西の入口(無人の工場の森から)→冷房のきいた海ぞいの住まい(金持ちの住まい)→入り江の橋(東へ)→峰の小道→冷たい水の池(東の高み・町が地下からくみ上げる冷たい水。フェニクが体を冷やす)→北のジュリアの屋敷の中庭(22・23話の勝負)。入り江は南北に蛇行(歩けない)。北の出口は広東の港へ。',[45,47],
  areas={'月の峰':'冷たい水の池','漓江の橋':'入り江の橋','陽朔の西街':'海ぞいの住まい','漓江':'入り江','南の山':'南嶺'},add_areas=[{'n':'ジュリアの屋敷の中庭','r':[-32,-92,32,-68]}],
  add=[{'t':'pool','x':50,'z':-50,'r':4.6,'c40':1},{'t':'pipeline','pts':[[56,-46],[60,-30],[62,-10]],'c40':1},{'t':'villa','x':18,'z':-84,'rot':0,'w':16,'d':8,'c40':1},{'t':'pool','x':-12,'z':-80,'r':2.6,'c40':1}],
  anc=[(2004,43,-54,49)],
  exits=[ex([-70,27,-63.5,33],'cn_factory','in_karst'),ex([-3,-85,3,-80],'cn_fleet','in_karst')],
  arrive={'in_factory':[-62,30,HPI],'in_fleet':[0,-76,0]},spawn='in_factory',indent=1,post=ka_post)

# =====================================================================================================
# 前線の谷(8・9・13話): 四川の、崖にはさまれた谷。8話で禁区の恐竜が並ぶ。谷の北の柵の向こうにドミニクの旗。西の崖の上に毒の泥の池(13話 崩して村へ流す作戦)
# =====================================================================================================
R=Reg()
D=base('cn_front','前線の谷','四川・前線の谷(40話版 8話 前線へ・9話 谷の守り・13話 毒の水)。座標はメートル(+X=東・-Z=北)。東西を崖にはさまれた南北の谷。西の切り通し(禁区・グリザウルスの谷から帰る道)→谷の広場(8話 恐竜が並ぶ)→北の守りの柵と丸太の門(その向こうにドミニクの旗)。北西の崖の上に毒の泥の池(13話)。南の出口=四川の村。東の切り通し=山へ(凍った山道)。',
       [-72,-96,72,72],[-66,-90,66,66],{'in_fossil':[-60,20,HPI],'in_bamboo':[0,62,PI],'in_kunlun':[60,-20,-HPI]},
       [ex([-70,17,-63.5,23],'cn_fossil','in_front'),ex([-3,64.5,3,68],'cn_bamboo','in_front'),ex([63.5,-23,70,-17],'cn_kunlun','in_front')],[37,39])
D['terrain']={'base':{'h':4.0,'amp':1.6,'freq':0.04},'coast':[],'hills':[[-72,62,20,6],[72,62,20,6],[0,-124,44,16]],
  'edges':[{'axis':'x','from':36,'to':50,'h':13},{'axis':'x','from':-36,'to':-50,'h':13}],
  'pads':[{'t':'circle','x':-52,'z':-58,'r':12,'soft':4,'h':17.6},
          {'t':'road','pts':[[-70,20,4.0],[-50,20,4.0],[-30,18,4.0],[-10,10,4.0]],'w':2.6,'soft':5},
          {'t':'road','pts':[[70,-20,4.2],[50,-20,4.2],[30,-18,4.0],[8,-10,4.0]],'w':2.6,'soft':5},
          {'t':'road','pts':[[0,70,4.0],[0,30,4.0],[0,0,4.0],[0,-40,4.2],[0,-66,4.4]],'w':2.8,'soft':4},
          {'t':'circle','x':0,'z':-8,'r':18,'soft':8,'h':4.0},{'t':'rect','x0':-30,'x1':30,'z0':-76,'z1':-62,'softx':4,'softz':4,'h':4.4}],
  'streams':[],'bridges':[]}
D['paths']={'stone':[],'dirt':[{'p':[[0,68],[0,30],[0,0],[0,-40],[0,-66]],'w':2.0},{'p':[[-68,20],[-50,20],[-30,18],[-10,10]],'w':1.8},{'p':[[68,-20],[50,-20],[30,-18],[8,-10]],'w':1.8}],'stoneCircles':[],'stoneRects':[]}
D['areas']=[{'n':'守りの柵','r':[-34,-80,34,-58]},{'n':'毒の泥の池','c':[-52,-58,15]},{'n':'谷の広場','c':[0,-8,22]},{'n':'禁区への切り通し','r':[-72,8,-30,32]},{'n':'山への切り通し','r':[30,-32,72,-8]},{'n':'村への道','r':[-14,36,14,72]},{'n':'柵の向こう','r':[-72,-96,72,-80]},{'n':'前線の谷','r':[-72,-96,72,72]}]
D['quiet']=[]; D['noSea']=True
D['battle']={'default':{'terrainTheme':'rocky','backdrop':'mountain'},'byArea':{'村への道':{'terrainTheme':'forest','backdrop':'grove'}}}
D['grass']={'tall':[[-20,42,8,6],[20,38,8,6],[18,-40,8,6],[-20,-36,7,5]],'flowers':[]}
R.o('toxicpond',x=-52,z=-58,rx=8.5,rz=6.5)
R.o('swall',pts=[[-44,-50],[-42,-56],[-43,-63]],h=1.3); R.o('swall',pts=[[-58,-48],[-50,-47],[-44,-50]],h=1.3)
R.o('wfence',pts=[[-32,-70],[-24,-69.4],[-14,-70.4],[-4.2,-70]]); R.o('wfence',pts=[[4.2,-70],[14,-70.4],[24,-69.4],[32,-70]])
R.o('loggate',x=0,z=-70,rot=0,w=6.4); R.o('mboxes',x=10,z=-64,n=7); R.o('mboxes',x=-12,z=-65,n=5); R.o('campfire',x=-9,z=-22); R.o('campfire',x=13,z=-30); R.o('log',x=-12,z=-19,rot=40,L=2.6); R.o('log',x=16,z=-27,rot=-30,L=2.4)
R.o('tracks',pts=[[-62,20],[-44,20],[-28,17],[-12,8],[-4,-2]],kind='foot3',step=3.6); R.o('tracks',pts=[[6,-2],[10,-16],[4,-34],[8,-50]],kind='foot3',step=3.6)
for x,z,r,h in [(-33,40,3.4,2.8),(34,30,3.0,2.6),(-32,-10,3.2,2.6),(33,-44,3.4,3.0),(-30,-44,2.8,2.2),(32,4,2.6,2.0),(-34,2,2.4,1.8),(22,-58,2.2,1.6),(-22,-56,2.4,1.8),(-8,-84,2.6,2.0),(10,-86,2.4,1.8)]: R.o('boulder',x=x,z=z,r=r,h=h)
AVF=[[0,-8,16],[0,-68,10],[-52,-58,13]]
R.sc('bamboo',[-34,22,34,66],n=70,seed=4101,sz=(0.9,1.3),lane=2.4,avoid=AVF)
R.sc('jtree',[-66,-90,66,66],n=46,seed=4102,sz=(1.0,1.5),lane=3.2,avoid=AVF+[[0,-30,14]])
R.sc('rocks',[-66,-90,66,66],n=90,seed=4103,sz=(1.6,3.2),lane=1.8,avoid=AVF)
R.sc('fern',[-40,-60,40,66],n=90,seed=4104,sz=(0.9,1.4),lane=1.6,avoid=AVF)
R.sc('bush',[-66,-90,66,66],n=40,seed=4105,lane=1.8,avoid=AVF)
D['objects']=R.O; D['scatter']=R.S
D['lanes']=[{'p':[[0,68],[0,-66]],'w':2.2},{'p':[[-68,20],[-50,20],[-30,18],[-10,10]],'w':2.0},{'p':[[68,-20],[50,-20],[30,-18],[8,-10]],'w':2.0}]
wild(D,[(1019,-18,44,4),(1020,20,40,4),(1039,-22,-30,4),(1040,22,-8,4),(1036,-20,2,4),(1030,18,-46,4),(1022,-16,-50,4)])
dump(D,'cn_front.json')

# =====================================================================================================
# 海門・壁の外の町(17話の引き・18・19・36話): あらすじ「しくみ 9c 上海の地図」のとおり。防潮堤(z=-40 を東西)の外側=海側の低い土地に、入れてもらえない人の町。
#   古い区画(西)だけは、壁のすそがじかに水門の水路(海)。古い水門は壁の中を通る門で、扉の前に点検の足場(歩ける)。貨物の線路と駅(東・17話 線路の上のアルマディオ)。海は南。
# =====================================================================================================
R=Reg()
D=base('cn_outer','海門・壁の外の町','海門(上海)・壁の外の町(40話版 17話の引き・18話 壁の内と外・19話 台風・36話 水門を開けて人を入れる)。座標はメートル(+X=東・-Z=北)。高い防潮堤が z=-40 を東西に走る(北=壁の内)。壁の外=海側の低い土地に、入れてもらえない人の町(白い小さな家の列)。西の古い区画は、壁のすそがじかに水門の水路(海)。古い水門(x=-58)は壁の中を通る門で、扉の前に点検の足場。東に貨物の駅と線路(内陸へ・南へ)。南は浜と海(港への桟橋)。壁の門(x=20)から壁の内へ。古い区画の階段から壁の上へ。',
       [-96,-96,96,72],[-90,-90,90,66],{'in_gorges':[80,17,-HPI],'in_bund':[20,-31,0],'in_sea':[63,38,PI],'in_factory':[80,27.5,-HPI],'in_wall':[-37,-30,0]},
       [ex([86.5,13,92,19],'cn_gorges','in_outer'),ex([17.8,-39.5,22.2,-36],'cn_bund','in_outer'),ex([60,46,66,51],'cn_sea','in_outer'),ex([86.5,26,92,32],'cn_factory','in_outer'),ex([-39.5,-37.4,-34.5,-32.4],'cn_wall','in_outer')],[42,44])
D['terrain']={'base':{'h':2.4,'amp':0.5,'freq':0.04},'coast':[{'axis':'z','at':52,'dir':-1,'noise':2}],'hills':[],'edges':[],
  'pads':[{'t':'rect','x0':-44,'x1':100,'z0':-36,'z1':44,'softx':3,'softz':4,'h':2.4},
          {'t':'rect','x0':-100,'x1':100,'z0':-100,'z1':-44,'softx':2,'softz':2,'h':3.2},
          {'t':'rect','x0':-82,'x1':-46,'z0':-37.5,'z1':-22,'softx':1.2,'softz':1.0,'h':-3.4},
          {'t':'rect','x0':-74,'x1':-54,'z0':-22,'z1':90,'softx':1.2,'softz':1.0,'h':-3.4}],
  'streams':[],'bridges':[{'kind':'pier','x0':-64,'x1':-44.4,'z0':-36.6,'z1':-32,'h':3.0},{'kind':'pier','x0':58,'x1':68,'z0':40,'z1':53,'h':2.6}]}
D['paths']={'stone':[{'p':[[20,-36],[20,-20],[20,-6],[20,10],[20,24]],'w':2.2},{'p':[[-40,-20],[60,-20]],'w':1.6},{'p':[[-40,-6],[60,-6]],'w':1.6},{'p':[[-36,-33],[-36,-20]],'w':1.4}],
  'dirt':[{'p':[[20,24],[40,34],[63,40]],'w':1.8},{'p':[[-40,10],[60,10]],'w':1.6}],'stoneCircles':[],'stoneRects':[[0,24.5,52,29.5]]}
D['areas']=[{'n':'古い水門','r':[-66,-40,-44,-30]},{'n':'水門の水路','r':[-84,-40,-46,72]},{'n':'壁の上への階段','r':[-44,-40,-30,-28]},{'n':'壁の門','r':[12,-44,28,-30]},{'n':'貨物の駅','r':[0,18,54,32]},{'n':'貨物の線路','r':[54,12,96,38]},{'n':'浜の桟橋','r':[56,36,70,56]},{'n':'壁の外の町','r':[-44,-36,62,14]},{'n':'浜','r':[-44,14,96,62]},{'n':'防潮堤の内','r':[-96,-96,96,-42]},{'n':'海門・壁の外の町','r':[-96,-96,96,72]}]
D['quiet']=[[-44,-36,62,12],[0,23,54,31]]
D['battle']={'default':{'terrainTheme':'castle','backdrop':'castle'},'byArea':{'浜':{'terrainTheme':'seaside','backdrop':'coast'},'貨物の線路':{'terrainTheme':'seaside','backdrop':'coast'}}}
# 防潮堤(古い区画は色が暗い)・門・古い水門
R.wall([[-96,-40],[-44,-40]],h=11,th=4,cols=WALLOLD,cap='#a9a69f'); R.wall([[-44,-40],[16,-40]],h=11,th=4); R.wall([[24,-40],[96,-40]],h=11,th=4)
R.o('gatetower',x=20,z=-40,rot=0,w=22,d=8,h=11); R.o('blockline',pts=[[15,-43.6],[25,-43.6]])
R.o('slab',x=-58,z=-38.6,w=9,d=0.8,h=8.5,col='#4f5a63'); R.o('pillar',x=-63.2,z=-38.2,h=10,r=0.55,col='#7f7c76',col2='#6f6c66'); R.o('pillar',x=-52.8,z=-38.2,h=10,r=0.55,col='#7f7c76',col2='#6f6c66')
R.o('jetty',x0=-64,x1=-44.4,z0=-36.6,z1=-32,h=3.0)
for x in (-64.4,-57.8,-51.2): R.o('pillar',x=x,z=-31.6,h=6.3,r=0.16,col='#b9c0c8',col2='#7d858f')   # 足場の脚(歩く床の外・水の中から立つ)
R.o('stairs',x0=-39.4,x1=-34.6,z0=-38,z1=-33.4,h0=8.6,h1=2.5); R.o('lamp',x=-33,z=-33,rot=0)
# 壁の内(遠景): 高い塔
for k,x,z,w_,h in [('glass',-70,-70,9,34),('slab',-44,-80,10,44),('glass',-16,-66,8,28),('spiral',10,-84,11,56),('glass',40,-68,9,36),('jinmao',64,-82,10,46),('glass',86,-66,8,30),('glass',-88,-86,8,26)]: R.o('tower',x=x,z=z,w=w_,d=w_,h=h,kind=k,rot=0)
# 壁の外の町: 白い小さな家の列(石積みの土台の上)。通りは z≈-20・-6・10
KIND=['hut','shutter','glass','hut','two','shutter','barn']
for j,z in enumerate([-27,-13,2]):
    for i,x in enumerate([-36,-24,-12,0,32,44,56]):
        if z==-27 and x==-36: continue   # 階段の前は空ける
        R.o('whouse',x=x,z=z,rot=0,w=7 if (i+j)%3 else 8,d=5,h=3.0,kind=KIND[(i+j*3)%7])
for pts in [[[-30,-21.6],[-25,-21.6]],[[-6,-7.6],[-1,-7.6]],[[38,-21.6],[43,-21.6]],[[50,-7.6],[55,-7.6]]]: R.o('washline',pts=pts)
for x,z in [(-18,-20),(6,-20),(50,-20),(-30,-6),(38,-6),(12,10),(-20,10)]: R.o('lamp',x=x,z=z-2.6,rot=0)
R.o('stall',x=8,z=12.5,rot=0,awn='#3c8f9a'); R.o('stall',x=-6,z=12.5,rot=0,awn='#d9604f'); R.o('stall',x=34,z=12.5,rot=0,awn='#d9a83c')
R.o('crates',x=-14,z=13); R.o('barrels',x=26,z=13); R.o('wbench',x=14,z=-4,rot=0); R.o('wbench',x=-18,z=-4,rot=0); R.o('trough',x=26,z=-18,rot=0,foot=[3.2,2]); R.o('mboxes',x=14,z=-30,n=5)
# 貨物の駅と線路(東へ=内陸・南東へ=南嶺)
R.rail([[96,22],[-38,22]]); R.rail([[44,22],[66,29.5],[96,34]]); R.o('ftrain',x=26,z=22,rot=0,n=3); R.o('landsign',x=3,z=27,rot=0,lit=1); R.o('mboxes',x=46,z=27,n=8); R.o('crates',x=10,z=27.5); R.o('lamp',x=20,z=28.6,rot=0); R.o('lamp',x=40,z=28.6,rot=0)
# 浜の桟橋(港へ)
R.o('jetty',x0=58,x1=68,z0=40,z1=53,h=2.6); R.o('wboat',x=72.5,z=50,rot=0,s=1.0); R.o('lamp',x=57,z=40,rot=0)
R.o('breakwater',pts=[[-40,47],[-10,48.5]]); R.o('breakwater',pts=[[0,48.5],[40,47.5]])
R.sc('rocks',[-44,30,56,48],n=26,seed=4201,sz=(1.2,2.2),lane=1.6,avoid=[[63,44,8]])
R.sc('bush',[-44,12,96,46],n=22,seed=4202,lane=1.8,avoid=[[26,24,30],[63,44,8]])
D['objects']=R.O; D['scatter']=R.S
D['lanes']=[{'p':[[20,-36],[20,24]],'w':2.2},{'p':[[-40,-20],[60,-20]],'w':1.6},{'p':[[-40,-6],[60,-6]],'w':1.6},{'p':[[-40,10],[60,10]],'w':1.6},{'p':[[20,24],[40,34],[63,40],[63,52]],'w':1.8},{'p':[[-36,-33],[-36,-20]],'w':1.4},{'p':[[52,17],[90,17]],'w':1.6}]
wild(D,[(1038,66,19,3),(1037,74,8,4),(1059,-30,32,4),(1060,-10,38,4),(1022,40,40,4),(1053,8,40,4)])
dump(D,'cn_outer.json')

# =====================================================================================================
# 海門・防潮堤の上(36〜39話): 古い区画の壁の上(幅14m・高さ11m)。西のはしにワンの本陣。古い水門の真上から、扉の前の点検の足場へ下りる階段。
#   南(海側): 西半分は壁のすそがじかに水門の水路(海)・東半分は壁の外の町(遠景)。北は壁の内(遠景)。壁から落ちないように両側に手すり。
# =====================================================================================================
R=Reg(); WH_=11.0
D=base('cn_wall','海門・防潮堤の上','海門(上海)・防潮堤の上(40話版 36話 壁の上の本陣・37話 壁をのぼる・38話 真の切り札・39話 夜明けまで)。座標はメートル(+X=東・-Z=北)。歩けるのは壁の上(z -7〜7・高さ11m)と、古い水門の扉の前の点検の足場(階段で下りる)。北=壁の内(海門のまま)。南の西半分=水門の水路(海。テンリュウは壁のふちより下、壁の面にはりつくように海の上を飛ぶ)・南の東半分=壁の外の町。西のはし=ワンの本陣と、艦隊の海から着く船の階段。東のはし=壁の外の町へ下りる階段。',
       [-72,-96,72,72],[-66,-90,66,66],{'in_fleet':[-60,0,HPI],'in_outer':[60,0,-HPI]},
       [ex([-70,-3,-63.5,3],'cn_fleet','in_wall'),ex([63.5,-3,70,3],'cn_outer','in_wall')],[50,52])
D['terrain']={'base':{'h':2.6,'amp':0.4,'freq':0.04},'coast':[{'axis':'z','at':58,'dir':-1,'noise':2}],'hills':[],'edges':[],
  'pads':[{'t':'rect','x0':-100,'x1':100,'z0':-100,'z1':-9,'softx':1,'softz':1,'h':3.2},
          {'t':'rect','x0':-8,'x1':100,'z0':9,'z1':50,'softx':2,'softz':3,'h':2.4},
          {'t':'rect','x0':-100,'x1':-12,'z0':8.4,'z1':100,'softx':1.5,'softz':0.4,'h':-3.4},
          {'t':'rect','x0':-100,'x1':100,'z0':-7,'z1':7,'softx':0,'softz':0.5,'h':WH_},
          {'t':'ramp','x0':-31,'x1':-27,'z0':7,'z1':13,'h0':WH_,'h1':3.0}],
  'streams':[],'bridges':[{'kind':'pier','x0':-42,'x1':-27,'z0':13,'z1':17.6,'h':3.0}]}
D['paths']={'stone':[],'dirt':[],'stoneCircles':[],'stoneRects':[[-100,-7,100,7]]}
D['areas']=[{'n':'ワンの本陣','r':[-66,-7.6,-44,7.6]},{'n':'古い水門の上','r':[-44,-7.6,-24,7.6]},{'n':'水門の足場','r':[-43,7.6,-26,18.5]},{'n':'壁の上','r':[-72,-7.6,72,7.6]},{'n':'水門の水路','r':[-72,7.6,-10,72]},{'n':'壁の外の町','r':[-10,7.6,72,72]},{'n':'壁の内','r':[-72,-96,72,-7.6]},{'n':'海門・防潮堤の上','r':[-72,-96,72,72]}]
D['quiet']=[]
D['battle']={'default':{'terrainTheme':'castle','backdrop':'coast'}}
# 手すり(落ちない)と見えない壁
for pts in [[[-70,-6.6],[70,-6.6]],[[-70,6.6],[-31.3,6.6]],[[-26.7,6.6],[70,6.6]]]:
    R.seg('railing',pts,12.0,col='#cfe8ff'); R.seg('blockline',[[pts[0][0],pts[0][1]*1.09],[pts[1][0],pts[1][1]*1.09]],12.0)
R.o('blockline',pts=[[-31.4,7.2],[-31.4,13]]); R.o('blockline',pts=[[-26.6,7.2],[-26.6,13]])
R.o('stairs',x0=-31,x1=-27,z0=7,z1=13,h0=WH_,h1=3.0); R.o('jetty',x0=-42,x1=-27,z0=13,z1=17.6,h=3.0)
for x in (-42.4,-37.2,-32,-26.6): R.o('pillar',x=x,z=18.0,h=6.3,r=0.16,col='#b9c0c8',col2='#7d858f')   # 足場の脚(歩く床の外・水の中から立つ)
R.o('slab',x=-36,z=9.2,w=9,d=0.9,h=8.6,col='#4f5a63')
# 古い水門の真上: 扉を上げ下げする機械
R.o('slab',x=-36,z=-4.6,w=7,d=2.2,h=1.7,col='#59636c'); R.o('crane',x=-41,z=-4.4,rot=90,h=7); R.o('lamp',x=-30,z=-5.4,rot=0)
# ワンの本陣(西のはし): 幕・箱・灯り
R.o('tarp',x=-56,z=-4.2,w=6,d=3.2,rot=0); R.o('mboxes',x=-49,z=-4.4,n=7); R.o('mboxes',x=-52,z=4.6,n=5); R.o('crates',x=-58,z=4.8)
for x in (-62,-46): R.o('pylon',x=x,z=-5.6,rot=0)
R.o('lightline',pts=[[-64,5.9],[-46,5.9]],col='#ff9a60')
for x in range(-20,66,14): R.o('lamp',x=x,z=-5.6 if (x//14)%2 else 5.6,rot=0)
R.o('lightline',pts=[[-24,-6.1],[64,-6.1]]); R.o('wbench',x=20,z=-5.2,rot=0); R.o('wbench',x=48,z=5.2,rot=180)
# 遠景: 壁の内の高い塔(北)・壁の外の町の家(南東)・水路の白い船
for k,x,z,w_,h in [('glass',-58,-40,9,34),('slab',-34,-56,10,46),('spiral',-6,-44,11,58),('glass',18,-62,9,32),('jinmao',40,-42,10,48),('glass',60,-60,8,30),('pearl',-20,-80,10,50),('glass',50,-84,9,38)]: R.o('tower',x=x,z=z,w=w_,d=w_,h=h,kind=k,rot=0)
for i,(x,z) in enumerate([(4,16),(16,16),(28,16),(40,16),(52,16),(64,16),(10,30),(22,30),(34,30),(46,30),(58,30)]): R.o('whouse',x=x,z=z,rot=0,w=7,d=5,h=3.0,kind=KIND[i%7])
R.o('wboat',x=-56,z=30,rot=20,s=1.2); R.o('wboat',x=-68,z=10,rot=90,s=1.6)
D['objects']=R.O; D['scatter']=R.S
D['lanes']=[{'p':[[-66,0],[66,0]],'w':3.0},{'p':[[-29,6],[-29,13],[-34,15.3]],'w':1.6}]
wild(D,[(1031,30,0,3),(1054,8,-1,3),(1060,46,1,3)])
dump(D,'cn_wall.json')

# =====================================================================================================
# 南嶺・無人の工場の森(21話): 広東。人が一人も入らない、無人の工場が森のように並ぶ所。内陸からの送電線(命づな)と、荷下ろしの貨物の線路。働くのはロボットだけ
# =====================================================================================================
R=Reg()
D=base('cn_factory','南嶺・無人の工場の森','南嶺(広東)・無人の工場の森(40話版 21話 無人の森)。座標はメートル(+X=東・-Z=北)。碁盤の通りの両側に、窓の少ない白い工場が森のように並ぶ。人はいない(働くのは四本足のロボットと仕分けのロボット)。西寄りに内陸からの送電線(x=-37・南北)。東寄りに荷下ろしの貨物の線路(x=37・南北)。北の入口(海門から貨物列車で)→大通り→南の出口(冷房のきいた海ぞいの住まいへ)。',
       [-72,-96,72,72],[-66,-90,66,66],{'in_outer':[0,-84,0],'in_karst':[0,62,PI]},
       [ex([-3,-92,3,-87.5],'cn_outer','in_factory'),ex([-3,64.5,3,68],'cn_karst','in_factory')],[44,46])
D['terrain']={'base':{'h':3.0,'amp':0.3,'freq':0.04},'coast':[],'hills':[],'edges':[],'pads':[{'t':'rect','x0':-80,'x1':80,'z0':-100,'z1':80,'softx':2,'softz':2,'h':3.0}],'streams':[],'bridges':[],'tint':[1.05,1.0,0.93]}
D['paths']={'stone':[{'p':[[0,-92],[0,68]],'w':4.4},{'p':[[-68,0],[68,0]],'w':4.4},{'p':[[-68,-45],[68,-45]],'w':3.4},{'p':[[-68,43],[68,43]],'w':3.4}],'dirt':[],'stoneCircles':[],'stoneRects':[],'sandRects':[[-80,-100,80,80]]}   # 全部舗装(通りは石・ほかはなめらかな舗装)
D['areas']=[{'n':'北の搬入口','r':[-12,-92,12,-66]},{'n':'送電線の下','r':[-42,-92,-32,68]},{'n':'荷下ろしの線路','r':[32,-92,42,68]},{'n':'大通り','r':[-66,-6,66,6]},{'n':'南の出口','r':[-12,50,12,70]},{'n':'南嶺・無人の工場の森','r':[-72,-96,72,72]}]
D['quiet']=[]; D['noSea']=True; D['noGrass']=True
D['battle']={'default':{'terrainTheme':'castle','backdrop':'castle'}}
ACC=['#3c8f9a','#5a6a7a','#3f74b0','#8d8a84']
k=0
for z,d_,rows in [(-68,14,1),(-23,12,1),(22,12,1),(56,10,1)]:
    for x in (-50,-22,22,50):
        k+=1
        if z==56 and x==50: R.o('solarfarm',x=52,z=57,rot=0,nx=5,nz=3); continue
        if z==56 and x==-50: R.o('racks',x=-50,z=52,rot=0,L=12,n=3,gap=3.4); continue
        R.o('fbld',x=x,z=z,w=18 if abs(x)==50 else 16,d=d_,n=3+(k*7)%4,fh=3.6,sign=0,acc=ACC[k%4],wall='#e9ebed',glass='#5a6a7a')
R.power([[-37,70],[-37,58],[-37,32],[-37,12],[-37,-12],[-37,-32],[-37,-58],[-37,-84],[-37,-100]],h=17)
R.rail([[37,-96],[37,72]]); R.o('ftrain',x=37,z=22,rot=90,n=2,flat=1); R.o('ftrain',x=37,z=-66,rot=90,n=2)
for x,z,r in [(-10,-44,70),(8,-46,250),(12,2,90),(-14,-2,270),(-8,42,80),(10,44,260)]: R.o('qbot',x=x,z=z,rot=r,carry=1)
R.o('sortbot',x=30,z=-45,rot=200); R.o('sortbot',x=30,z=43,rot=20); R.o('sortbot',x=-28,z=0,rot=90); R.o('guidebot',x=3.4,z=-60,rot=180); R.o('guidebot',x=-3.4,z=20,rot=0)
for x,z in [(-6,-50),(6,-40),(-6,-6),(6,6),(-6,38),(6,48)]: R.o('pylon',x=x,z=z,rot=0)
R.o('lightline',pts=[[-4.6,-90],[-4.6,-49]]); R.o('lightline',pts=[[4.6,-41],[4.6,-5]]); R.o('lightline',pts=[[-4.6,5],[-4.6,39]]); R.o('lightline',pts=[[4.6,47],[4.6,66]])
R.o('lightline',pts=[[-64,-4.6],[-6,-4.6]],col='#ffd36b'); R.o('lightline',pts=[[6,4.6],[64,4.6]],col='#ffd36b')
R.o('mboxes',x=14,z=-44,n=8); R.o('mboxes',x=-16,z=44,n=8); R.o('crates',x=28,z=4)
R.sc('bush',[-66,-90,66,66],n=30,seed=4301,lane=2.0,avoid=[[0,0,8]])
D['objects']=R.O; D['scatter']=R.S
D['lanes']=[{'p':[[0,-90],[0,66]],'w':3.0},{'p':[[-64,0],[64,0]],'w':3.0},{'p':[[-64,-45],[64,-45]],'w':2.4},{'p':[[-64,43],[64,43]],'w':2.4}]
wild(D,[(1022,-14,-45,4),(1022,16,43,4),(1053,-60,0,4),(1054,60,-45,4),(1037,0,-22,4),(1040,60,43,4),(1060,-62,43,4)])
ancient(D,2046,58,0,47)   # 南嶺の電気の子ノクトライガ(前は東の島)
dump(D,'cn_factory.json')


# =====================================================================================================
# 北のモンゴルの砂漠(オーナー 12/17「エジプトのマップはモンゴルの砂漠のとこに使ってもいいね。そこにドミニクのレアアースがある感じで」)
#   エジプトの地図(今は使っていない・元のファイルは残す)から、砂漠の地形(地面の色・起伏・岩山・北の崖)と岩の散らし方だけを写して、新しい id で作る。
#   ピラミッド・神殿・ナイル・ヤシ・エジプトの名前と人と野生は写さない。その上にモンゴルの物(送電線・貨物の線路・北の門・露天掘りの穴・毒の泥の池・ゲル)を置く。
#     cn_north  ← eg_valley 王家の谷(砂漠の谷と北の崖。崖の切れ目を北の門にする)
#     cn_baiyun ← eg_giza   ギザの台地(砂漠の台地。ピラミッドのあった台地に、逆に巨大な穴を掘る)
# =====================================================================================================
def egypt(D,egid,h=None,avoid=()):
    E=json.load(open(os.path.join(HERE,egid+'.json'),encoding='utf-8')); t=E['terrain']
    b=dict(t['base'])
    if h is not None: b['h']=h
    T={'base':b,'coast':[],'hills':[list(x) for x in t.get('hills',[])],'edges':[dict(x) for x in t.get('edges',[])],'tint':t.get('tint') or [1.14,1.04,0.84],'rockAll':t.get('rockAll',0.72)}   # rockAll=地面を砂と岩の色に
    S=[]
    for s_ in E['scatter']:
        if (s_.get('t') or s_.get('k')) in ('rocks','rock','bush','chalk'):
            s_=copy.deepcopy(s_); s_['avoid']=[list(a) for a in avoid]; s_['from']=egid; S.append(s_)
    D['noGrass']=True; D['noSea']=True
    D['note']+=' ／地形の元: エジプトの地図 '+egid+'「'+E['name']+'」(砂漠の起伏・岩山・地面の色・岩の散らし方だけを写した。エジプトの建物・名前・人・野生は写していない。元のファイルはそのまま)。'
    return T,S
# =====================================================================================================
# 北の荒野と北の門(25話 線をたどって・30話 玄武と川・31話 北の門): 北のモンゴル。送電線と無人の貨物列車の線路ぞいに北へ。干からびた川。北の門の関所
# =====================================================================================================
R=Reg()
D=base('cn_north','北の荒野と北の門','北のモンゴル・北の荒野と北の門(40話版 25話 線をたどって・30話 干からびた荒野に川がもどる・31話 北の門)。座標はメートル(+X=東・-Z=北)。南の入口(四川から)→送電線(x=14)と貨物の線路(x=-14)にはさまれた道を北へ→干からびた川(東西・30話で水がもどる所。今は石と砂)→北の門(z=-60 の壁と関所。白雲の鉱山から南へ下る道をふさぐ。ここを押さえた者が北のレアアースの行き先を決める)→門の向こう→北の出口(白雲の鉱山へ)。ゴビの砂丘と岩山の砂漠。川のあとの溝を入れてある。海は無い。',
       [-96,-96,72,72],[-90,-90,66,66],{'in_gorges':[0,62,PI],'in_baiyun':[0,-84,0],'in_volcano':[58,-9,-HPI]},
       [ex([-3,64.5,3,68],'cn_gorges','in_north'),ex([-3,-92,3,-87.5],'cn_baiyun','in_north'),{'r':[63.5,-12.5,70,-5.5],'to':'cn_volcano','at':'in_north'}],[46,48])   # 2026-12-21 東の出口=ダーインシャン火山へ(干からびた川をさかのぼった先。寄り道・旗なしでいつでも通れる)
EGT,EGS=egypt(D,'eg_valley',h=4.0,avoid=[[0,-56,18],[14,0,4],[-14,10,6]])
DUNES=[[-46,44,16,4.5],[-58,14,14,3.5],[40,52,17,5.0],[48,18,13,3.6],[-44,-30,13,3.2],[46,-36,14,3.8],[30,-80,14,3.5],[-36,-82,15,4.0]]   # ゴビの砂丘
D['terrain']={'base':EGT['base'],'coast':[],'hills':EGT['hills']+DUNES,'edges':EGT['edges'],
  'pads':[{'t':'road','pts':[[0,70,4.0],[0,30,4.0],[0,-30,4.0],[0,-60,4.4],[0,-96,4.6]],'w':3.0,'soft':5},
          {'t':'rect','x0':-17,'x1':-11,'z0':-46,'z1':72,'softx':3,'softz':3,'h':4.0},
          {'t':'rect','x0':-98,'x1':70,'z0':-63,'z1':-57,'softx':2,'softz':3,'h':4.4},
          {'t':'road','pts':[[-100,-4,2.2],[-40,-10,2.2],[0,-6,2.2],[40,-12,2.2],[84,-6,2.2]],'w':6,'soft':5}],   # 川のあとの溝(30話で水がもどる所)
  'streams':[],'bridges':[],'tint':EGT['tint'],'rockAll':EGT['rockAll']}
D['paths']={'stone':[{'p':[[0,-44],[0,-76]],'w':2.2}],'dirt':[{'p':[[0,68],[0,30],[0,-30],[0,-44]],'w':2.2},{'p':[[0,-76],[0,-90]],'w':2.2}],'stoneCircles':[],'stoneRects':[],'sandRects':[]}
D['areas']=[{'n':'火山への道','r':[46,-20,72,2]},{'n':'北の門','r':[-30,-72,30,-44]},{'n':'干からびた川','r':[-96,-22,72,4]},{'n':'送電線の道','r':[-24,4,24,72]},{'n':'遊牧のゲル','c':[-46,39,12]},{'n':'門の向こう','r':[-96,-96,72,-64]},{'n':'北の荒野','r':[-96,-96,72,72]}]
D['quiet']=[[-20,-64,20,-44]]
D['battle']={'default':{'terrainTheme':'desert','backdrop':'desert'},'byArea':{'北の門':{'terrainTheme':'castle','backdrop':'mountain'}}}
R.power([[14,76],[14,60],[14,34],[14,10],[14,-18],[14,-44],[14,-74],[14,-100]],h=17)
R.rail([[-14,72],[-14,-44]]); R.o('ftrain',x=-14,z=24,rot=90,n=3,flat=1)
R.wall([[-96,-60],[-4,-60]],h=6,th=2.4,cols=WALLOLD,cap='#a9a69f'); R.wall([[4,-60],[70,-60]],h=6,th=2.4,cols=WALLOLD,cap='#a9a69f')
R.o('gatetower',x=0,z=-60,rot=0,w=20,d=7,h=6); R.o('loggate',x=0,z=-52,rot=0,w=6.4); R.o('fbld',x=-17,z=-51,w=8,d=6,n=1,sign=0,acc='#8d8a84',name='関所の番所')
R.o('mboxes',x=9,z=-50,n=7); R.o('mboxes',x=-8,z=-67,n=6)
for x,z,r in [(-5,-47,160),(6,-46,200),(12,-55,270)]: R.o('qbot',x=x,z=z,rot=r)   # ロボットの番犬(25話の引き)
for x in (-7,7): R.o('pylon',x=x,z=-56,rot=0)
R.o('lightline',pts=[[-3.4,-56.4],[-3.4,-63.6]],col='#ff7a60'); R.o('lightline',pts=[[3.4,-56.4],[3.4,-63.6]],col='#ff7a60')
for i,(x,z) in enumerate([(-60,-6),(-44,-9),(-28,-9),(-10,-7),(10,-7),(26,-10),(42,-11),(60,-9)]): R.o('pebbles',x=x,z=z,rx=6,rz=2.6,n=22,seed=4400+i,big=0.4)
for x,z,r,h in [(-36,-14,2.6,1.8),(30,-4,2.4,1.6),(52,-16,3.0,2.2),(-52,-2,2.4,1.6),(-30,40,3.0,2.4),(34,48,3.2,2.6),(40,-36,2.8,2.2),(-42,-34,2.6,2.0),(-40,-80,3.0,2.4),(36,-82,3.2,2.6)]: R.o('boulder',x=x,z=z,r=r,h=h)
AVN=[[0,-56,16],[14,0,4]]
for x,z,r in [(-50,36,0),(-42,42,20),(40,30,-10)]: R.o('whouse',x=x,z=z,rot=r,w=5,d=5,h=2.6,kind='round')   # 遊牧のゲル(丸い白い家)
R.o('campfire',x=-45,z=34); R.o('trough',x=-52,z=44,rot=20,foot=[3.2,2])
R.o('ashband',pts=[[44,-11],[54,-10],[65,-9]],w=5); R.o('lavarock',x=57,z=-17,r=2.2,h=4.2,glow=1); R.o('lavarock',x=59,z=-1.5,r=1.8,h=3.4,glow=1); R.o('steamvent',x=49,z=-16.5,s=1.0); R.o('steamvent',x=51,z=-2.5,s=0.8)   # 2026-12-21 ダーインシャン火山への東の出口の手前(焼けた灰の帯・赤く光る黒い岩・湯気)
D['objects']=R.O; D['scatter']=EGS
D['lanes']=[{'p':[[0,68],[0,-90]],'w':2.6},{'p':[[-14,70],[-14,-44]],'w':2.2},{'p':[[-60,-7],[60,-9]],'w':3.0}]
wild(D,[(1005,-40,30,4),(1006,40,40,4),(1037,-36,-30,4),(1038,44,-30,4),(1022,26,20,4),(1031,-50,-78,4),(1043,50,-78,4)])
ancient(D,2039,-50,-44,49)   # 氷の鹿フロストディア(前は古い都の南門の外)
dump(D,'cn_north.json')

# =====================================================================================================
# 白雲の鉱山(26〜29・32・33話): 北の境。人のいない巨大な穴・毒の泥の池(深い池の底にゲンブが眠る・29話で堤が崩される)・精錬の工場・鉱山の事務所・家のない年寄りの小屋・古い坑道・せき止め・古い線路
# =====================================================================================================
R=Reg(); MH=12.0; PX,PZ=-24,-18
D=base('cn_baiyun','白雲の鉱山','北のモンゴル・白雲の鉱山(40話版 26話 白雲の鉱山・27話 完敗・28話 虎のせき・29話 水の道・32話 レオンの裏切り・33話 古い坑道)。座標はメートル(+X=東・-Z=北)。南の入口(北の門から)→送電線ぞいの道→人のいない巨大な穴(段々に掘り下げた露天掘り・坂道で底まで)。北東に毒の泥の池(堤は南がわ・29話で崩される・底にゲンブ)と精錬の工場。東に鉱山の事務所(32話 リュウとドミニクが閉じこめられる)。南西に家のない年寄りの小屋。西に古い坑道の口(33話)。北にせき止め(30話 壊して川へ水を返す)。東のはしに使われていない古い線路(33話 南へ)。砂漠の中の巨大な穴=ドミニクのレアアース。川のあとの溝を入れてある。海は無い。',
       [-96,-96,96,72],[-90,-90,90,66],{'in_north':[0,62,PI],'in_fleet':[80,50,-HPI]},
       [ex([-3,64.5,3,68],'cn_north','in_baiyun'),ex([86.5,47,92,53],'cn_fleet','in_baiyun')],[47,49])
AVB=[[PX,PZ,43],[58,-52,24],[52,18,13],[-62,44,14],[72,-12,13],[-10,-84,20]]
EGT,EGS=egypt(D,'eg_giza',h=MH,avoid=AVB)
D['terrain']={'base':EGT['base'],'coast':[],'hills':EGT['hills']+[[-84,-124,40,14],[44,-128,44,16],[108,-60,26,10],[-110,30,26,8]],'edges':EGT['edges'],
  'pads':[{'t':'rect','x0':-100,'x1':100,'z0':-100,'z1':80,'softx':4,'softz':4,'h':MH},{'t':'circle','x':PX,'z':PZ,'r':40,'soft':3,'h':9.5},{'t':'circle','x':PX,'z':PZ,'r':31,'soft':2.5,'h':7.0},{'t':'circle','x':PX,'z':PZ,'r':22,'soft':2.5,'h':4.5},{'t':'circle','x':PX,'z':PZ,'r':13,'soft':2,'h':2.0},
          {'t':'road','pts':[[22,-18,MH],[14,-18,9.5],[5,-18,7.0],[-4,-18,4.5],[-13,-18,2.0]],'w':2.2,'soft':1.5},
          {'t':'circle','x':58,'z':-52,'r':21,'soft':4,'h':10.8},
          {'t':'road','pts':[[0,70,MH],[0,40,MH],[8,20,MH],[20,0,MH],[24,-18,MH]],'w':2.8,'soft':4},
          {'t':'circle','x':52,'z':18,'r':13,'soft':5,'h':MH},{'t':'circle','x':-62,'z':44,'r':13,'soft':5,'h':MH},
          {'t':'road','pts':[[20,36,MH],[40,50,MH],[98,50,MH]],'w':3.0,'soft':3},
          {'t':'road','pts':[[-10,-80,MH-1.6],[-12,-68,MH-1.6],[-16,-60,MH-1.6]],'w':4,'soft':4},{'t':'road','pts':[[-54,12,MH-1.6],[-40,30,MH-1.6],[-30,52,MH-1.6],[-28,76,MH-1.6]],'w':4,'soft':4}],   # 川のあとの溝(せき止め→穴に切られる→南の荒野へ)
  'streams':[],'bridges':[],'tint':EGT['tint'],'rockAll':EGT['rockAll']}
D['paths']={'stone':[],'dirt':[{'p':[[0,68],[0,40],[8,20],[20,0],[24,-18]],'w':2.2},{'p':[[22,-18],[14,-18],[5,-18],[-4,-18],[-13,-18]],'w':1.8},{'p':[[20,0],[40,12],[52,24]],'w':1.6},{'p':[[0,40],[-30,44],[-52,44]],'w':1.4}],'stoneCircles':[],'stoneRects':[]}
D['areas']=[{'n':'毒の泥の池','c':[58,-52,24]},{'n':'巨大な穴','c':[PX,PZ,43]},{'n':'鉱山の事務所','c':[52,18,13]},{'n':'精錬の工場','c':[72,-12,13]},{'n':'年寄りの小屋','c':[-62,44,14]},{'n':'古い坑道','c':[-78,8,10]},{'n':'せき止め','r':[-36,-96,18,-70]},{'n':'古い線路','r':[36,42,96,58]},{'n':'白雲の鉱山','r':[-96,-96,96,72]}]
D['quiet']=[[-76,32,-48,58],[42,8,62,30]]
D['battle']={'default':{'terrainTheme':'rocky','backdrop':'mountain'},'byArea':{'巨大な穴':{'terrainTheme':'desert','backdrop':'desert'}}}
R.o('toxicpond',x=58,z=-52,rx=17,rz=12)
R.o('swall',pts=[[38,-42],[46,-37],[56,-35.4]],h=1.5); R.o('swall',pts=[[56,-35.4],[68,-36.4],[78,-41]],h=1.5)
R.o('fbld',x=72,z=-12,w=16,d=10,n=3,fh=3.6,sign=0,acc='#8d8a84',wall='#d9d6cf',glass='#5a6a7a',name='精錬の工場'); R.o('pipeline',pts=[[66,-34],[68,-26],[70,-18.5]])
R.o('fbld',x=52,z=14,w=9,d=7,n=2,sign=0,acc='#5a6a7a',name='鉱山の事務所'); R.o('qbot',x=47,z=21,rot=200); R.o('qbot',x=57,z=21.5,rot=160); R.o('landsign',x=44,z=24,rot=0,lit=1)
for x,z,r in [(-68,40,10),(-60,35.5,0),(-54,43,-15),(-65,50,5)]: R.o('whouse',x=x,z=z,rot=r,w=5,d=5,h=2.6,kind='round')   # 家のない年寄りのゲル
R.o('campfire',x=-60,z=44.5); R.o('washline',pts=[[-70,46],[-66,49]]); R.o('trough',x=-55,z=50,rot=10,foot=[3.2,2]); R.o('wbench',x=-58,z=41,rot=180)
R.o('adit',x=-80,z=8,rot=90); R.o('boulder',x=-80,z=1.5,r=3.0,h=2.6); R.o('boulder',x=-81,z=14.5,r=3.2,h=2.8)
R.o('dam',x=-10,z=-85,rot=0,w=36,h=6.5,d=4.5,y=MH-0.6)
for i,(x,z) in enumerate([(-10,-74),(-8,-64),(-12,-56),(-48,20),(-36,40),(-29,58)]): R.o('pebbles',x=x,z=z,rx=5,rz=3,n=20,seed=4500+i,big=0.4)
R.rail([[38,50],[98,50]],old=1); R.o('ftrain',x=58,z=50,rot=0,n=2,old=1)
R.power([[12,72],[13,44],[30,30],[42,24]],h=16)
R.o('crane',x=24,z=-30,rot=200,h=11); R.o('qbot',x=-10,z=-16,rot=90,carry=1); R.o('qbot',x=-26,z=-9,rot=210,carry=1); R.o('qbot',x=-30,z=-26,rot=20,carry=1); R.o('mboxes',x=28,z=-10,n=8)
for x,z,r,h in [(-66,-40,3.2,2.6),(-60,-58,3.0,2.4),(20,-60,2.8,2.2),(-30,34,2.8,2.2),(30,54,2.6,2.0),(-84,-20,3.0,2.4),(84,24,2.8,2.2)]: R.o('boulder',x=x,z=z,r=r,h=h)
R.sc('rocks',[PX-38,PZ-38,PX+38,PZ+38],n=40,seed=4502,sz=(1.2,2.2),lane=1.8,avoid=[[PX,PZ,10]])
D['objects']=R.O; D['scatter']=EGS+R.S
D['lanes']=[{'p':[[0,68],[0,40],[8,20],[20,0],[24,-18]],'w':2.4},{'p':[[24,-18],[-13,-18]],'w':2.2},{'p':[[20,0],[40,12],[52,24]],'w':1.8},{'p':[[0,40],[-30,44],[-52,44]],'w':1.6},{'p':[[20,36],[40,50],[90,50]],'w':2.2}]
wild(D,[(1005,-60,-64,4),(1006,-72,-30,4),(1040,22,46,4),(1038,-30,44,4),(1060,30,-62,4),(1059,PX,PZ-4,4),(1063,10,-52,4)])
dump(D,'cn_baiyun.json')

# =====================================================================================================
# 広東の港・艦隊の海(34〜36話): 北=港の岸壁(z<-26)。南の海に、鎖とケーブルでつないで大きな床にした船(6せき・歩ける)。南のまん中が旗艦。岸壁に古い線路の駅と、冷たい水を管で送った船着き場
# =====================================================================================================
R=Reg(); DK=2.6
D=base('cn_fleet','広東の港・艦隊の海','南嶺(広東)の港・艦隊の海(40話版 34話 港の艦隊・35話 囮と朱雀の風・36話 紅蓮の海)。座標はメートル(+X=東・-Z=北)。北=港の岸壁(倉・クレーン・18話の鎖とケーブル・冷たい水を管で送った船着き場・使われていない古い線路の駅)。南の海に、北辰の艦隊と取り上げた南嶺の船。鎖とケーブルでつないで大きな床にしてある(船6せき・渡し板と鎖・甲板は歩ける。揺れる床でロボット兵は倒れる)。南のまん中が旗艦(ワン)。旗艦の南のはしから速い船で上海の壁へ。',
       [-96,-96,96,72],[-90,-90,90,66],{'in_baiyun':[0,-84,0],'in_karst':[-80,-49,HPI],'in_wall':[0,44,PI]},
       [ex([-3,-92,3,-87.5],'cn_baiyun','in_fleet'),ex([-92,-52,-86.5,-46],'cn_karst','in_fleet'),ex([-3,47,3,51],'cn_wall','in_fleet')],[49,51])
SHIPS=[(-34,2,0,-1),(0,2,0,1),(34,2,0,1),(-34,38,0,-1),(0,38,1,1),(34,38,0,1)]; SW,SL=22,26
BR=[{'kind':'pier','x0':-2.5,'x1':2.5,'z0':-26.6,'z1':-11,'h':DK}]
for x,z,f,tw in SHIPS: BR.append({'kind':'pier','x0':x-SW/2,'x1':x+SW/2,'z0':z-SL/2,'z1':z+SL/2,'h':DK})
for z in (2,38):
    for x0,x1 in [(-23,-11),(11,23)]: BR.append({'kind':'pier','x0':x0,'x1':x1,'z0':z-2,'z1':z+2,'h':DK})
for x in (-34,0,34): BR.append({'kind':'pier','x0':x-2,'x1':x+2,'z0':15,'z1':25,'h':DK})
D['terrain']={'base':{'h':3.0,'amp':0.4,'freq':0.04},'coast':[{'axis':'z','at':-25,'dir':-1,'noise':0}],'hills':[],'edges':[],
  'pads':[{'t':'quay','x0':-110,'x1':110,'z0':-110,'z1':-26,'h':3.0,'dir':-1,'soft':2}],'streams':[],'bridges':BR}
D['paths']={'stone':[{'p':[[0,-86],[0,-30]],'w':2.4},{'p':[[-84,-49],[60,-49]],'w':2.0}],'dirt':[],'stoneCircles':[],'stoneRects':[[-96,-40,96,-26]],'sandRects':[[-100,-100,100,-40]]}   # 岸壁は全部舗装(草は生やさない)
D['noGrass']=True
D['areas']=[{'n':'旗艦','r':[-11.5,24.5,11.5,52]},{'n':'渡し板','r':[-4,-27,4,-11]},{'n':'つないだ船','r':[-46,-17,46,52]},{'n':'冷たい水の船着き場','c':[44,-33,9]},{'n':'古い線路の駅','r':[-40,-96,40,-72]},{'n':'港の岸壁','r':[-96,-96,96,-25]},{'n':'艦隊の海','r':[-96,-25,96,72]}]
D['quiet']=[]
D['battle']={'default':{'terrainTheme':'seaside','backdrop':'coast'}}
R.o('quaywall',x0=-96,x1=96,z=-26,h=3.0,dir=-1)
for x,z,f,tw in SHIPS: R.o('warship',x=x,z=z,w=SW,L=SL,h=DK,flag=f,tw=tw)
R.o('jetty',x0=-2.5,x1=2.5,z0=-26.6,z1=-11,h=DK)
for z in (2,38):
    for x0,x1 in [(-23,-11),(11,23)]:
        R.o('jetty',x0=x0,x1=x1,z0=z-2,z1=z+2,h=DK)
        for dz in (-9,9): R.o('chain',pts=[[x0,z+dz],[x1,z+dz]],y=DK+0.5)
for x in (-34,0,34):
    R.o('jetty',x0=x-2,x1=x+2,z0=15,z1=25,h=DK)
    for dx in (-8,8): R.o('chain',pts=[[x+dx,15],[x+dx,25]],y=DK+0.5)
for x,z in [(-34,-4),(34,-4),(-34,44),(34,44),(-6,30)]: R.o('mboxes',x=x,z=z,n=6)
R.o('wboat',x=0,z=57,rot=0,s=1.3)   # 旗艦の南の速い船
# 港の岸壁
for x in (-52,22,66): R.o('crane',x=x,z=-33,rot=0,h=12)
R.o('fbld',x=-58,z=-64,w=18,d=10,n=2,fh=3.6,sign=0,acc='#5a6a7a'); R.o('fbld',x=34,z=-64,w=18,d=10,n=2,fh=3.6,sign=0,acc='#3c8f9a'); R.o('fbld',x=70,z=-66,w=12,d=9,n=3,sign=0,acc='#8d8a84')
R.o('cablepile',x=-22,z=-36,n=6); R.o('cablepile',x=-28,z=-41,n=5); R.o('cablepile',x=-16,z=-41.5,n=4)
R.o('crates',x=-40,z=-38); R.o('crates',x=10,z=-38); R.o('barrels',x=-8,z=-40); R.o('mboxes',x=56,z=-44,n=8); R.o('mboxes',x=-70,z=-38,n=7)
R.o('pool',x=44,z=-33,r=3.4); R.o('pipeline',pts=[[48.5,-34],[60,-40],[78,-44],[96,-46]])
for x in range(-80,90,20): R.o('lamp',x=x,z=-28.6,rot=0)
R.rail([[-98,-80],[98,-80]],old=1); R.o('ftrain',x=-44,z=-80,rot=0,n=2,old=1); R.o('landsign',x=6,z=-76,rot=0,lit=1)
D['objects']=R.O; D['scatter']=R.S
D['lanes']=[{'p':[[0,-86],[0,-11]],'w':2.4},{'p':[[-84,-49],[60,-49]],'w':2.2},{'p':[[-34,2],[34,2]],'w':3.0},{'p':[[-34,38],[34,38]],'w':3.0},{'p':[[0,2],[0,48]],'w':3.0}]
wild(D,[(1015,62,-54,4),(1015,80,-36,4),(1014,-72,-60,4),(1031,20,-52,4),(1054,-34,-56,4)])
dump(D,'cn_fleet.json')

# =====================================================================================================
# ダーインシャン火山(前の名前=黒い火山。2026-12-21 オーナー「火山のマップもつくってメテオラ、マグマヤモラもだしてよ。」): 雷の岩場の東の出口から入る寄り道の地図(物語では通らない・出口に旗なし)。
#   同じ日 オーナー「アシクレ火山が常に噴火している状態にしよ！そこでメテオラ、まぐまやもら、スルヴァとか出るようにしよう！恐竜編じゃなくてもよい」:
#   そのあとオーナーの決定: 名前は本物の火山の名前に。恐竜のいる禁区は雲南(禄豊のあたり)・火山は雲南 騰衝の火山群の「打鷹山(だようざん)」(最後の噴火は1609年ごろ。400年ねむっていたが、物語の2100年には目をさまして いつも噴火している)。
#   さらにオーナー「漢字はむずかしい」: 画面に出す名前は、現地の読み＋火山で「ダーインシャン火山」(地図の名前・目的・出口・知らせ。漢字のダーインシャン火山とふりがなは画面に出さない)。
#   名前をダーインシャン火山に・火口がいつも噴火(D['erupt'] → story/cn_maps.js の eruptInit/eruptTick)・火口のふちに ボスのスルヴァ(下の VBOSS)・東の出口を北の荒野(25〜32話の土地)へもつなぐ(禁区の話でなくても入れる)。
#   出口の side:1 = 寄り道の地図から、物語で今いるはずの地図でない方へは出られない(出ると物語の地図へ戻されてしまうので。story/cn_story.js の cnSideExitOk)。
#   西の入口 → 黒い岩の原(湯気の吹き出し口・溶岩の小さな池) → 火の山の坂(西がわを回って上る) → 火口。火口の東から溶岩の流れが南東へ下り、溶岩の池にたまる。池の南を回ると東の岩場へ。
#   溶岩・湯気・黒い岩は story/cn_maps.js の lavapool/lavaflow/steamvent/lavarock。空は灰の空(本体 TOD.ash)。勝負の盤は溶岩の盤(volcanic → 3Dの場は火口)。
#   野生は炎タイプだけ(サソリの系統 スコルン/スコルピオ/メテオラ・ヤモリの系統 スミヤモ/オキヤモ/マグヤモラ)(regions/place_wild40.js の POOL)。レベルの帯はとなりの雷の岩場〜研究所の跡と同じ 35〜37。
# =====================================================================================================
R=Reg()
D=base('cn_volcano','ダーインシャン火山','ダーインシャン火山(雲南・騰衝の火山群。前の名前=黒い火山。400年ねむっていたが2100年には目をさまして いつも噴火している。2026-12-21 寄り道の地図・物語では通らない。西は禁区の雷の岩場・東は北の荒野へ)。座標はメートル(+X=東・-Z=北)。西の入口(雷の岩場から)→黒い岩の原(湯気・溶岩の小さな池)→火の山の坂(西がわを回って上る)→火口(北)。火口の東から溶岩の流れが南東へ下り、溶岩の池にたまる。池の南を回ると東の岩場(東の出口=北の荒野へ)。火口のふちに ボスのスルヴァ。人が入らない場所。海は無い。',
       [-72,-96,72,72],[-66,-90,66,66],{'in_thunder':[-60,20,HPI],'in_north':[60,10,-HPI]},
       [{'r':[-70,17,-63.5,23],'to':'cn_thunder','at':'in_volcano','side':1,'lock':'今は、こちらへは進めない'},{'r':[63.5,7,70,13],'to':'cn_north','at':'in_volcano','side':1,'lock':'今は、こちらへは進めない'},
        {'r':[11,63.5,17,70],'to':'cn_gorges','at':'in_volcano','side':1,'lock':'今は、こちらへは進めない'}],[35,37])   # 2026-12-28 南の出口=四川のダムへ(16話)
D['arrive']['in_gorges']=[14,57,PI]
VC=(14,-48)   # 火口のまん中
VROAD=[[-70,20,4.0],[-44,19,4.0],[-22,12,4.0],[-20,-10,5.4],[-22,-30,8.6],[-12,-50,12.2],[-2,-60,14.6],[6,-56,15.0]]   # 入口 → 黒い岩の原 → 坂 → 火口のふち
VROAD2=[[-22,12,4.0],[-4,30,4.0],[14,46,4.0],[40,50,4.0],[56,36,4.2],[58,10,4.4],[70,10,4.4]]   # 黒い岩の原 → 溶岩の池の南 → 東の岩場
D['terrain']={'base':{'h':4.0,'amp':1.6,'freq':0.045},'coast':[],'hills':[[-78,-66,24,12],[78,-60,26,16],[-80,70,24,8],[84,74,26,10],[10,-150,60,40],[-120,-20,44,30],[124,0,46,34]],
  'edges':[{'axis':'x','from':68,'to':90,'h':24},{'axis':'x','from':-68,'to':-90,'h':24},{'axis':'z','from':-92,'to':-116,'h':30}],
  'pads':[{'t':'circle','x':VC[0],'z':VC[1],'r':22,'soft':22,'h':13.6,'mode':'max'},{'t':'circle','x':VC[0],'z':VC[1],'r':13,'soft':5,'h':15.0},{'t':'circle','x':VC[0],'z':VC[1],'r':7.6,'soft':2,'h':12.6},
          {'t':'circle','x':42,'z':22,'r':17,'soft':7,'h':3.4},{'t':'circle','x':-34,'z':46,'r':11,'soft':5,'h':3.6},{'t':'circle','x':-6,'z':2,'r':7,'soft':4,'h':3.8},
          {'t':'road','pts':VROAD,'w':3.0,'soft':5},{'t':'road','pts':VROAD2,'w':2.8,'soft':5},{'t':'circle','x':-22,'z':12,'r':12,'soft':6,'h':4.0},{'t':'road','pts':[[14,46,4.0],[14,58,4.2],[14,72,4.2]],'w':2.8,'soft':4}],
  'streams':[],'bridges':[],'tint':[0.8,0.72,0.7],'rockAll':1.0,'rockTint':[0.44,0.4,0.4,1]}
D['paths']={'stone':[{'p':[[q[0],q[1]] for q in VROAD],'w':1.5},{'p':[[q[0],q[1]] for q in VROAD2],'w':1.3}],'dirt':[],'stoneCircles':[],'stoneRects':[]}   # 土の道は地面の色味で だいだい色になり溶岩に見えたので、石の道(灰色)にする
D['areas']=[{'n':'火口','c':[VC[0],VC[1],15]},{'n':'溶岩の池','c':[42,22,21]},{'n':'火の山の坂','c':[VC[0],VC[1],40]},{'n':'東の岩場','r':[36,-20,72,72]},{'n':'黒い岩の原','r':[-72,-14,36,72]},{'n':'ダーインシャン火山','r':[-72,-96,72,72]}]
D['quiet']=[]; D['noSea']=True; D['noGrass']=True; D['tod']='ash'
D['erupt']={'x':VC[0],'z':VC[1],'r':7.6}   # いつも噴火している(火口の溶岩の噴き上げ・煙・降ってくる火の粉・8〜15秒ごとの大きな噴き上げ。story/cn_maps.js)
D['battle']={'default':{'terrainTheme':'volcanic','backdrop':'volcano'}}
R.o('crater',x=VC[0],z=VC[1],r=7.6)
VFLOW=[[20,-42],[27,-33],[33,-20],[36,-6],[39,6]]; R.o('lavaflow',pts=VFLOW,w=3.2)                       # 火口の東から南東へ下る流れ
R.o('lavaflow',pts=[[8,-41],[2,-30],[-3,-16],[-6,-3]],w=2.0)                                          # 南へ下る細い流れ(黒い岩の原の小さな池へ)
VPOOL=[(42,22,13,9),(-34,46,7.5,5),(-6,2,4.2,3.2)]
for x,z,rx,rz in VPOOL: R.o('lavapool',x=x,z=z,rx=rx,rz=rz)
VVENT=[(-46,6,1.0),(-36,30,1.2),(-10,22,0.9),(6,36,1.1),(24,58,1.0),(-50,-22,1.0),(-34,-46,0.9),(52,-8,1.1),(56,52,0.9),(-14,58,1.0),(26,4,0.8)]
for x,z,s_ in VVENT: R.o('steamvent',x=x,z=z,s=s_)
for x,z,r_,y_ in [(42,22,16,4.6),(-34,46,10,4.6),(VC[0],VC[1],12,16.4)]: R.o('mist',x=x,z=z,r=r_,y=y_,op=0.25,col='#ffb27a')   # 溶岩の上の赤い照り返しのもや
for x,z,r_,y_ in [(VC[0]+6,-104,30,30),(-70,-104,30,22),(76,-40,30,24),(0,-104,40,26),(-84,30,26,18),(88,40,28,18)]: R.o('mist',x=x,z=z,r=r_,y=y_,op=0.6,col='#3a3232')   # 地図の外の遠くの灰の雲(地図の上には置かない: 上から見るカメラの前をふさぐ)
# 黒い溶岩の岩と黒い大岩(道・池・流れ・火口・入口をよける。何度流しても同じ置き場所)
def _segd(x,z,ax,az,bx,bz):
    dx,dz=bx-ax,bz-az; L=dx*dx+dz*dz; t=0 if L==0 else max(0,min(1,((x-ax)*dx+(z-az)*dz)/L)); return math.hypot(x-ax-dx*t,z-az-dz*t)
def _vfree(x,z,m):
    for P_ in (VROAD,VROAD2):
        for k in range(len(P_)-1):
            if _segd(x,z,P_[k][0],P_[k][1],P_[k+1][0],P_[k+1][1])<4.2+m: return False
    for P_,w_ in ((VFLOW,3.2),([[8,-41],[2,-30],[-3,-16],[-6,-3]],2.0)):
        for k in range(len(P_)-1):
            if _segd(x,z,P_[k][0],P_[k][1],P_[k+1][0],P_[k+1][1])<w_+1.5+m: return False
    for px,pz,rx,rz in VPOOL:
        if math.hypot((x-px)/(rx+3+m),(z-pz)/(rz+3+m))<1: return False
    for vx,vz,s_ in VVENT:
        if math.hypot(x-vx,z-vz)<3.5+m: return False
    if math.hypot(x-VC[0],z-VC[1])<17+m: return False
    if math.hypot(x+60,z-20)<12 or math.hypot(x-60,z-10)<12: return False
    return True
import random as _rnd
_rg=_rnd.Random(4701); VROCK=[]
while len(VROCK)<64:
    x=round(_rg.uniform(-64,64),1); z=round(_rg.uniform(-88,64),1); big_=len(VROCK)<26; r_=round(_rg.uniform(1.6,3.0) if big_ else _rg.uniform(1.0,2.2),1)
    if not _vfree(x,z,r_) or any(math.hypot(x-a,z-b)<c+r_+3.5 for a,b,c in VROCK): continue
    VROCK.append((x,z,r_))
    if big_: R.o('lavarock',x=x,z=z,r=r_,h=round(r_*_rg.uniform(1.5,2.6),1),glow=1 if _rg.random()<0.45 else 0)
    else: R.o('boulder',x=x,z=z,r=r_,h=round(r_*0.8,1),dark=1,moss=0)
R.o('bones',x=-30,z=-2,rot=30,L=14); R.o('bones',x=30,z=60,rot=-50,L=12)
R.o('ashband',pts=[[-62,26],[-48,27],[-34,22]],w=6); R.o('ashband',pts=[[-10,40],[4,50],[20,54]],w=6); R.o('ashband',pts=[[52,-30],[56,-18],[60,-4]],w=6)
D['objects']=R.O; D['scatter']=R.S
D['lanes']=[{'p':[[q[0],q[1]] for q in VROAD],'w':2.2},{'p':[[q[0],q[1]] for q in VROAD2],'w':2.0},{'p':[[14,46],[14,70]],'w':2.0}]
D['paths']['stone'].append({'p':[[14,46],[14,68]],'w':1.3})
D['objects']=[o for o in D['objects'] if not(o['t'] in ('lavarock','boulder') and abs(o['x']-14)<o['r']+3.2 and o['z']>46)]   # 南の出口の道の上の岩はどける
wild(D,[(1007,-40,12,5),(1008,-14,-20,5),(1004,-2,24,5),(1005,20,48,5),(1006,54,30,5),(1009,-4,-58,5),(1007,52,-2,5),(1004,-40,-40,5)])   # 仮の置き場所(このあと place_wild40.js の表 china40_wild.json で置きかえる)
# ボスのスルヴァ(オーナー12/21「スルヴァは恐竜マップにしなくてもいいよ。ボスキャラにしても」): 野生としては出さず、火口のふちに いつもいるボス(ほかの地図の古代テリオンと同じ形 ancient)。
#   近づくとボスの勝負(スルヴァ＋炎の子4体=メテオラ・マグヤモラ・スコルピオ・オキヤモ。まわりの野生より強い Lv42)。勝つとスルヴァの融合を覚える(融合の姿なので仲間には入らない)。勝ったあとも同じ所に残り「再戦」で何度でも。
#   物語の旗(need)は付けない(寄り道の地図なので いつでも会える)。旗は この地図だけの cn_dy_surva(グリザウルスの谷のスルヴァ cn_surtr とは別)。
VBOSS={'id':2070,'x':4,'z':-57,'r':0,'h':2.4,'ancient':1,'need':'c40_15','scene':None,'after':None,'flag':'cn_dy_surva','lv':42,'tier':3,'tune':{'hp':2.5,'atk':1.6,'escort':4,'escortMids':[1006,1009,1005,1008],'escortSt':1,'escortX':0.6,'minions':0},
       'bossName':'火山のボス スルヴァ','toast':'火山のボス・スルヴァが、火口から現れた！'}
D['wild'].append(VBOSS)
dump(D,'cn_volcano.json')

# ---- つなぎの確かめ(出口の行き先と着く場所)と、場所の表
bad=0
for id_,d in OUT.items():
    for e in d['exits']:
        t=OUT.get(e['to'])
        if t is None:
            try: t=json.load(open(os.path.join(HERE,e['to']+'.json'),encoding='utf-8'))
            except Exception: t=None
        if not t or e['at'] not in t['arrive']: bad+=1; print('×',id_,'→',e['to'],e['at'],'が無い')
print('地図',len(OUT),'枚','つなぎの問題',bad,'件')

# 中国編40話版: 地図に置く人の体を、今ある体(Tripo の chars/*.glb)の複製から作る(2026-12-17・課金なし)。  python make_cn40_bodies.py [名前...]
#   元の glb は書きかえない。足した髪(ドミニク)は体の面に足す(光とふち取りが体と同じ)。絵は骨ごとの場所(頭・胴・腕・腰・足)で色を替え、髪・かざりは頭の骨の子として足す。出力 chars/cn_<名前>.glb
import sys,os,colorsys,math,numpy as np
from PIL import Image,ImageDraw,ImageFilter
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from glbkit import Glb
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
GRP={'head':['Head','Neck','HeadTop_End'],'torso':['Spine','Spine1','Spine2','LeftShoulder','RightShoulder'],'arm':['LeftArm','RightArm','LeftForeArm','RightForeArm'],'hips':['Hips'],'leg':['LeftUpLeg','RightUpLeg','LeftLeg','RightLeg'],'foot':['LeftFoot','RightFoot','LeftToeBase','RightToeBase','LeftToe_End','RightToe_End']}
def groups(g):
    p=g.prim(); names,ibm,joints=g.skin(); dom=p['jo'][np.arange(len(p['jo'])),p['we'].argmax(1)]; gname=np.array(['hand']*len(names),dtype=object)
    for k,v in GRP.items():
        for n in v:
            if n in names: gname[names.index(n)]=k
    return p,names,ibm,joints,gname[dom]
def masks(p,vg,size):
    out={}; tri=p['idx']; uv=p['uv']%1.0
    tg=vg[tri]  # 三角ごとに多い方
    for k in list(GRP)+['hand']:
        im=Image.new('L',(size,size),0); d=ImageDraw.Draw(im)
        sel=((tg==k).sum(1)>=2)
        for t in tri[sel]:
            d.polygon([(uv[i][0]*size,uv[i][1]*size) for i in t],fill=255,outline=255)
        out[k]=im
    raw={k:np.asarray(v)>0 for k,v in out.items()}; res={}
    for k,v in out.items():   # ふちを少し広げる(絵のつぎ目)。ただし、ほかの場所の絵には入らない
        oth=np.zeros_like(raw[k])
        for q in raw:
            if q!=k: oth|=raw[q]
        res[k]=(np.asarray(v.filter(ImageFilter.MaxFilter(7)))>0)&~(oth&~raw[k])
    return res
def hsv(a):
    r,g,b=[a[...,i]/255.0 for i in range(3)]; mx=np.max(a,-1)/255.0; mn=np.min(a,-1)/255.0; d=mx-mn; s=np.where(mx>0,d/np.maximum(mx,1e-6),0)
    h=np.zeros_like(mx); dd=np.maximum(d,1e-6)
    h=np.where(mx==r,((g-b)/dd)%6,np.where(mx==g,(b-r)/dd+2,(r-g)/dd+4))*60; h=np.where(d<1e-6,0,h); return h,s,mx
def skin(a):
    h,s,v=hsv(a); return ((h<45)|(h>345))&(s>0.18)&(s<0.75)&(v>0.45)
def paint(a,sel,rgb,ref=None,lo=0.25,hi=1.35,gain=1.0):
    # えらんだ所を rgb に。元の明るさのむら(しわ・影)は残す
    if not sel.any(): return
    L=(a[...,0]*0.3+a[...,1]*0.59+a[...,2]*0.11); r=ref if ref else max(8.0,float(np.median(L[sel]))); k=np.clip((L/r)**gain,lo,hi)[...,None]
    a[sel]=np.clip(np.array(rgb,dtype=float)[None,:]*k[sel],0,255)
# ---- 形 ----
def ellipsoid(c,r,n=14,m=10,rot=None,lat0=-90):
    P=[];N=[];I=[]
    for i in range(m+1):
        la=math.radians(lat0+(90-lat0)*i/m)
        for j in range(n):
            lo=2*math.pi*j/n; v=np.array([math.cos(la)*math.cos(lo),math.sin(la),math.cos(la)*math.sin(lo)]); P.append(v*r); N.append(v/np.array(r))
    for i in range(m):
        for j in range(n):
            a=i*n+j; b=i*n+(j+1)%n; c2=a+n; d=b+n; I+=[[a,c2,b],[b,c2,d]]
    P=np.array(P); N=np.array(N); N/=np.linalg.norm(N,axis=1)[:,None]
    if rot is not None: P=P@rot.T; N=N@rot.T
    return P+np.array(c),N,np.array(I)
def cone(base,tip,rad,n=7):
    base=np.array(base,float); tip=np.array(tip,float); ax=tip-base; L=np.linalg.norm(ax); ax/=L; t=np.cross(ax,[0,1,0.3]); t/=np.linalg.norm(t); b=np.cross(ax,t)
    P=[];N=[];I=[]
    for j in range(n):
        an=2*math.pi*j/n; d=t*math.cos(an)+b*math.sin(an); P.append(base+d*rad); N.append(d*0.8+ax*0.2)
    P.append(tip); N.append(ax)
    for j in range(n): I.append([j,n,(j+1)%n])
    N=np.array(N); N/=np.linalg.norm(N,axis=1)[:,None]; return np.array(P),N,np.array(I)
def rotz(deg):
    a=math.radians(deg); return np.array([[math.cos(a),-math.sin(a),0],[math.sin(a),math.cos(a),0],[0,0,1]])
def join(parts):
    P=[];N=[];I=[];o=0
    for p,n,i in parts: P.append(p); N.append(n); I.append(i+o); o+=len(p)
    return np.vstack(P),np.vstack(N),np.vstack(I)
VER='2'   # 作り直したら上げる(同じ名前で中身だけ変えると、古い覚えをつかむ)
class Body:
    def __init__(s,src,neck=None,legfix=False):
        s.g=Glb(os.path.join(D,src+'.glb')); s.p,s.names,s.ibm,s.joints,s.vg=groups(s.g)
        if legfix:   # 手のそばのズボンの面は腕の骨が主でも、足・腰の骨にも付いている → 足として扱う(そでは足の骨に付かない)
            lj=[i for i,n in enumerate(s.names) if n in GRP['leg']+GRP['hips']]; lw=(s.p['we']*np.isin(s.p['jo'],lj)).sum(1); s.vg[np.isin(s.vg,['arm','hand'])&(lw>0.12)]='leg'
        if neck: s.vg[(s.vg=='head')&(s.p['pos'][:,1]<s.p['pos'][:,1].max()-neck)]='torso'   # 頭の骨に付いたえり・フードは胴として色を替える
        s.im=np.asarray(s.g.image().convert('RGB')).astype(float).copy(); s.M=masks(s.p,s.vg,s.im.shape[0])
        pos=s.p['pos']; dom=s.p['jo'][np.arange(len(pos)),s.p['we'].argmax(1)]; J=lambda *n: pos[np.isin(dom,[s.names.index(x) for x in n if x in s.names])]; toe=J('LeftToeBase','RightToeBase','LeftToe_End','RightToe_End'); an=J('LeftFoot','RightFoot'); s.fw=1.0 if toe[:,0].mean()>an[:,0].mean() else -1.0; print('   前=',s.fw)   # 前は ±x
        hd=pos[(s.vg=='head')&(pos[:,1]>pos[:,1].max()-0.115)]; s.top=pos[:,1].max(); s.hc=np.array([(hd[:,0].min()+hd[:,0].max())/2,s.top-0.062,(hd[:,2].min()+hd[:,2].max())/2]); s.hr=np.array([(hd[:,0].max()-hd[:,0].min())/2,0.062,(hd[:,2].max()-hd[:,2].min())/2])
        s.hi=s.names.index('Head')
    def split(s,hem,grp=('torso','hips','leg')):
        # 胴・腰・足の面を高さ hem で上(上着)と下(ズボン)に分ける。骨の境目だとすそがぎざぎざになるので、高さでまっすぐ切る
        sz=s.im.shape[0]; tri=s.p['idx']; uv=s.p['uv']%1.0; tg=s.vg[tri]; cy=s.p['pos'][tri][:,:,1].mean(1); ok=np.isin(tg,grp).sum(1)>=2; out=[]
        for sel in (ok&(cy>=hem),ok&(cy<hem)):
            im=Image.new('L',(sz,sz),0); d=ImageDraw.Draw(im)
            for t in tri[sel]: d.polygon([(uv[i][0]*sz,uv[i][1]*sz) for i in t],fill=255,outline=255)
            out.append(im)
        ru,rl=[np.asarray(x)>0 for x in out]; du,dl=[np.asarray(x.filter(ImageFilter.MaxFilter(7)))>0 for x in out]; oth=s.M['head']|s.M['hand']|s.M['foot']|s.M['arm']
        return du&~rl&~(oth&~ru), dl&~ru&~(oth&~rl)
    def patch(s,rgb,n=20):
        # 絵のうち、どの面も使っていない所に単色を塗って、その真ん中の uv を返す(足した髪の色)
        sz=s.im.shape[0]; im=Image.new('L',(sz,sz),0); d=ImageDraw.Draw(im); uv=s.p['uv']%1.0
        for t in s.p['idx']: d.polygon([(uv[i][0]*sz,uv[i][1]*sz) for i in t],fill=255,outline=255)
        use=np.asarray(im.filter(ImageFilter.MaxFilter(9)))>0
        for y in range(2,sz-n-2,4):
            for x in range(2,sz-n-2,4):
                if not use[y:y+n,x:x+n].any():
                    s.im[y:y+n,x:x+n]=rgb; return np.array([(x+n/2)/sz,(y+n/2)/sz])
        raise Exception('空きが無い')
    def add_skin(s,parts,uv):
        P,N,I=join(parts); s.g.append_skinned(P,N,np.tile(uv,(len(P),1)),s.hi,I)
    def F(s,f,u,side): return s.hc+np.array([s.fw*f,u,side])     # 頭の中心から 前f・上u・横side
    def add(s,parts,color,name,emis=None):
        P,N,I=join(parts); m=s.ibm[s.hi]; Pl=(np.c_[P,np.ones(len(P))]@m.T)[:,:3]; Nl=N@m[:3,:3].T; Nl/=np.linalg.norm(Nl,axis=1)[:,None]
        s.g.add_mesh(Pl,Nl,I.astype(int),color,s.joints[s.hi],name,emis)
    def save(s,name):
        s.g.set_image(Image.fromarray(np.clip(s.im,0,255).astype(np.uint8))); out=os.path.join(D,'cn_'+name+VER+'.glb'); s.g.save(out); print('  ->',out,os.path.getsize(out))
def ponytail(b,high=0.03,length=0.26,thick=0.017,color=(0.035,0.03,0.04),tie=None):
    # 後ろ頭の高い所で結んで、後ろ下へ流す
    root=b.F(-b.hr[0]*0.92,high,0); parts=[ellipsoid(root,(0.02,0.02,0.02),10,6)]; n=16
    for i in range(n):
        t=(i+0.5)/n; c=root+np.array([-b.fw*(0.02+0.045*math.sin(t*2.4)),0.012-length*t,0.004*math.sin(i*1.3)]); r=thick*(1.15-0.8*t)+0.003
        parts.append(ellipsoid(c,(r,r*2.2,r),10,6))
    b.add(parts,color,'hair_tail')
    if tie: b.add([ellipsoid(root+np.array([-b.fw*0.012,0,0]),(0.014,0.026,0.026),10,6)],tie,'hair_tie')
def hair_on_scalp(b,rgb=(30,28,32),seed=5):
    # 坊主頭に髪: 頭の皮の面を外へ少し押し出した面を地の髪にし、その上に短い毛の束を立てる。生えぎわは前髪の束でかくす。面は体の面に足すので、光もふち取りも体と同じ
    rng=np.random.RandomState(seed); uv=b.patch(rgb); pos=b.p['pos']; nor=b.p['nor']; c=b.hc; r=b.hr
    f=(pos[:,0]-c[0])*b.fw/r[0]; u=(pos[:,1]-c[1])/r[1]; T=np.interp(f,[-1,-0.5,-0.25,0.2,0.5,1],[-0.9,-0.9,0.28,0.3,0.5,0.52]); zone=(b.vg=='head')&(u>=T)
    tri=b.p['idx']; tsel=tri[zone[tri].all(1)]; ids=np.unique(tsel); mp=-np.ones(len(pos),int); mp[ids]=np.arange(len(ids)); P=pos[ids]+nor[ids]*0.0055; N=nor[ids]; parts=[(P,N,mp[tsel])]
    fi=f[ids]; ui=u[ids]; Ti=T[ids]
    for k in rng.permutation(len(ids))[:150]:      # 立った短い毛
        up=np.array([b.fw*(0.25+0.45*max(0,fi[k])),0.75,0.0]); d=N[k]*0.9+up; d/=np.linalg.norm(d); L=rng.uniform(0.016,0.03)*(1.0+0.5*max(0,ui[k]-0.5)); parts.append(cone(P[k]-N[k]*0.004,P[k]+d*L,rng.uniform(0.011,0.016),6))
    rim=np.where((ui<Ti+0.14)&(fi>0.3))[0]
    for k in rim[::2]:                             # 前髪(生えぎわをかくす)
        d=N[k]*0.55+np.array([b.fw*0.35,-0.5,rng.uniform(-0.15,0.15)]); d/=np.linalg.norm(d); parts.append(cone(P[k]-N[k]*0.004+np.array([0,0.006,0]),P[k]+d*rng.uniform(0.016,0.026),0.011,6))
    rim=np.where((ui<Ti+0.12)&(fi<-0.55))[0]
    for k in rim[::3]:                             # えりあし
        d=N[k]*0.5+np.array([0,-0.7,0]); d/=np.linalg.norm(d); parts.append(cone(P[k]-N[k]*0.004,P[k]+d*rng.uniform(0.01,0.018),0.009,5))
    b.add_skin(parts,uv)
HEM={}
def make(name):
    if name=='dominic':   # ゼノ(坊主頭)→黒い立った髪・黒い服・金のえり
        b=Body('zeno',neck=0.15); a=b.im; sk=skin(a); h,s,v=hsv(a); body=(b.M['torso']|b.M['arm']|b.M['hips']|b.M['leg'])&~sk
        scarf=(b.M['torso']|b.M['head'])&~sk&(s<0.22)&(v>0.27); paint(a,body&~scarf,(34,33,38),ref=42,hi=1.6); paint(a,body&(h>8)&(h<45)&(s>0.45),(34,33,38),ref=120); paint(a,scarf,(146,114,54),ref=None,lo=0.6,hi=1.2,gain=0.7); paint(a,b.M['head']&~sk&~scarf&(v<0.62),(30,27,28),ref=70)
        hair_on_scalp(b); b.save(name)
    elif name=='arthur':  # 手下(黒いつなぎ)→深い緑の上着・長い髪を後ろで結ぶ
        b=Body('grunt'); a=b.im; sk=skin(a); h,s,v=hsv(a); up=(b.M['torso']|b.M['arm'])&~sk; lo=(b.M['hips']|b.M['leg'])&~sk
        paint(a,up,(38,92,70),ref=52); paint(a,lo,(30,34,36),ref=52); paint(a,b.M['torso']&(h<50)&(s>0.25),(38,92,70),ref=150,lo=0.5,hi=0.9)
        b.save(name)
    elif name=='shawn':   # 灰色の背広→白い上着と青緑
        b=Body('folk0',legfix=True); a=b.im; sk=skin(a); h,s,v=hsv(a); U,L=b.split(HEM.get('shawn',0.5)); up=(U|b.M['arm'])&~sk; lo=L&~sk
        paint(a,up&(v>0.33)&(v<0.86)&(s<0.3),(238,241,243),ref=150,lo=0.55,hi=1.05); paint(a,lo&(v>0.25),(28,104,116),ref=150)
        b.save(name)
    elif name=='mei':     # 銀のボブ・紺の上着→黒い髪を高く結ぶ・白と青緑
        b=Body('folk6'); a=b.im; sk=skin(a); h,s,v=hsv(a); near=np.asarray(Image.fromarray((sk*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(13)))>0; hair=b.M['head']&~sk&(s<0.25)&(v>0.3)&~((v>0.9)&near); paint(a,hair,(44,38,46),ref=170,hi=1.25)
        up=~b.M['head']&~b.M['foot']&~sk&(h>190)&(h<270)&(s>0.15)&(v<0.7); paint(a,up,(34,158,168),ref=45,hi=1.5)
        b.save(name)
    elif name=='julia':   # 紺のスカート→橙・金の髪かざり
        b=Body('folk1'); a=b.im; sk=skin(a); h,s,v=hsv(a); nv=(b.M['torso']|b.M['hips']|b.M['leg']|b.M['arm'])&~sk&(h>195)&(h<265)&(s>0.3); paint(a,nv,(236,112,34),ref=48,hi=1.5)
        c=b.F(0.012,0.03,b.hr[2]*0.93); parts=[ellipsoid(c,(0.014,0.009,0.006),10,6)]
        for k,(df,du) in enumerate([(-0.012,0.022),(-0.024,0.01),(-0.02,-0.008)]): parts.append(cone(c,c+np.array([b.fw*df,du,0.004]),0.005))
        parts.append(cone(c,c+np.array([0,-0.03,0.003]),0.003)); b.add(parts,(0.8,0.58,0.15),'hair_pin',emis=(0.12,0.08,0.01)); b.save(name)
    elif name=='gary':    # ノモス(灰のつなぎ)→茶のベスト・生成りのシャツ・こげ茶のズボン
        b=Body('nomos',neck=0.13); a=b.im; sk=skin(a); to=b.M['torso']&~sk; ar=b.M['arm']&~sk; lo=(b.M['hips']|b.M['leg'])&~sk
        h,s,v=hsv(a); og=(h>8)&(h<40)&(s>0.55); to=to|ar; og=(h<50)&(s>0.4); paint(a,to&~og,(104,72,52),ref=105,hi=1.25); paint(a,to&og,(104,72,52),ref=170,lo=0.6,hi=0.95); paint(a,lo&og,(66,54,50),ref=170); paint(a,lo,(66,54,50),ref=105)
        b.save(name)
    elif name=='tao':     # 黒い上着→橙の作業着・頭にゴーグル
        b=Body('folk5',neck=0.15,legfix=True); a=b.im; sk=skin(a); h,s,v=hsv(a); body=~b.M['head']&~b.M['foot']&~sk; jeans=body&(h>185)&(h<235)&(s>0.2)&(v>0.08)&(v<0.5); up=body&(v<0.4)&~jeans&~b.M['leg']; paint(a,up,(238,108,30),ref=36,hi=1.5); paint(a,jeans|(body&b.M['leg']&(v<0.4)),(70,72,80),ref=40,hi=1.5)   # 上着(黒・色みなし)とズボン(青み)を元の色で分ける(骨の境目で分けるとすそがぎざぎざになる)
        y=0.008; band=[]; n=40
        for i in range(n):
            an=2*math.pi*i/n; band.append(ellipsoid(b.hc+np.array([math.cos(an)*(b.hr[0]*1.0),y+0.02*math.cos(an)*b.fw,math.sin(an)*(b.hr[2]*1.0)]),(0.012,0.008,0.012),6,4))
        b.add(band,(0.16,0.15,0.17),'goggle_band'); fr=[];ln=[]
        for sd in (-1,1):
            c=b.hc+np.array([b.fw*(b.hr[0]*0.97),y+0.024,sd*0.026]); fr.append(ellipsoid(c,(0.014,0.02,0.025),10,6)); ln.append(ellipsoid(c+np.array([b.fw*0.006,0,0]),(0.011,0.015,0.02),10,6))
        b.add(fr,(0.9,0.42,0.1),'goggle_frame'); b.add(ln,(0.35,0.8,0.9),'goggle_lens',emis=(0.05,0.15,0.18)); b.save(name)
    elif name=='lucas':   # ヤニス(緑の上着)→茶の上着に緑の肩
        b=Body('stavros'); a=b.im; sk=skin(a); h,s,v=hsv(a); to=(b.M['torso'])&~sk&(h>60)&(h<170)&(s>0.12); paint(a,to,(150,112,74),ref=None,hi=1.3)
        b.save(name)
def toma():   # 町の男の子(v3 dimi: 白と青の上着・濃い肌)→青緑の上着・明るい肌
    g=Glb(os.path.join(D,'..','v3','chars','dimi.glb'))
    for i in range(4):
        im=g.image(i); al=im.getchannel('A') if im.mode=='RGBA' else None; a=np.asarray(im.convert('RGB')).astype(float).copy(); h,s,v=hsv(a)
        sk=(h>12)&(h<42)&(s>0.35)&(v>0.35); paint(a,sk,(244,196,160),ref=None,lo=0.45,hi=1.12)
        if i<2:
            paint(a,(s<0.16)&(v>0.75),(44,132,138),ref=245,lo=0.6,hi=1.05); paint(a,(h>185)&(h<235)&(s>0.3)&(v>0.3),(24,84,92),ref=None,hi=1.3); paint(a,(h>42)&(h<70)&(s>0.5),(150,226,214),ref=None)
        o=Image.fromarray(np.clip(a,0,255).astype(np.uint8))
        if al is not None: o.putalpha(al)
        g.set_image(o,q=92,i=i)
    out=os.path.join(D,'..','v3','chars','toma.glb'); g.save(out); print('  ->',out,os.path.getsize(out))
if __name__=='__main__':
    if not sys.argv[1:] or 'toma' in sys.argv[1:]: print('toma'); toma()
    for n in ([x for x in sys.argv[1:] if x!='toma'] if sys.argv[1:] else ['dominic','arthur','shawn','mei','julia','gary','tao']): print(n); make(n)

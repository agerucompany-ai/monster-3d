# 中国編(12/27 の新しい台本)をゲームに入れる。 python story/cn41_build.py [--art]
#  story/cn41_src/epNN.txt → cn_scenes.js(CN_SC・CN_TOD) と intro/cn41_art.json。--art で 場面の絵を intro/anime_cn41_*.webp に書き出す
#  書き方: 「@場面番号 場所 時刻」= 場面の頭(@2m1 のように勝負の中は番号だけ) / 「*絵の名前 語り」= ここで絵を替える(語りは無くてもよい) / 「-語り」 / 「名前:表情 台詞」(表情なし=normal)
import re,json,os,sys,glob
sys.stdout.reconfigure(encoding='utf-8')
H=os.path.dirname(os.path.abspath(__file__));P=os.path.dirname(H)
WHO={'ヤマト':'hero','エリー':'elly','アレク':'alek','リュウ':'hao','ルーカス':'lucas','ノア':'noa','ワン':'wang','ドミニク':'dominic','ジュリア':'julian','ゲイリー':'gary','ショーン':'shawn','レオン':'leon','ケイン':'kane','エドガー':'jonathan','アーサー':'arthur','トマ':'toma','ケイレブ':'caleb','メイ':'mei','タオ':'tao','ハリソン':'harrison','マーカス':'marcus','マックス':'max'}
FACE='normal smile surprised serious sad angry worry'.split();TODS='morning noon evening night dawn'.split()
BAN=re.compile('三国志|赤壁|軍師|テロアーノ|スチームバイト|ピーグル|コグリフ|トマ')
# 絵の中に描かれている人(2026-12-30)。いない人が話す時は立ち絵を出す(オーナー「会話に人が出てこなくなった」)
WIN=json.load(open(H+'/cn41_who.json',encoding='utf-8'))
GV='20270101a'   # 2027-01-01 Geminiの台本に合わせて描き直した絵(gNN_SS)の版
SC={};TOD={};ART={};SRC={};n=0;V='20261229b';EPN='22 23 27 29 30 31 34 39'.split();VX={}   # VX=絵の番号がずれた話だけ版を上げる
for f in sorted(glob.glob(H+'/cn41_src/ep*.txt')):
    ep=os.path.basename(f)[2:4];k=None
    for ln,x in enumerate(open(f,encoding='utf-8').read().split('\n'),1):
        x=x.strip()
        if not x: continue
        err=lambda m:sys.exit(f'{f}:{ln} {m}: {x}')
        if x[0]=='@':
            p=x[1:].split();k=f'c40_{ep}_{p[0]}'
            if not re.fullmatch(r'\d+(m\d|w|l)?',p[0]) or k in SC:err('場面の番号')
            SC[k]=[];L=SC[k]
            if len(p)>1:
                if p[-1] not in TODS:err('時刻')
                TOD[k]=p[-1]
            nart=0;continue
        art=None;who=None;face=None
        if x[0]=='*':
            m=re.match(r'\*(\S+)\s*(.*)',x);art,t=m[1],m[2]
        elif x[0]=='-':t=x[1:].strip()
        else:
            m=re.match(r'([^\s:]+)(?::(\w+))?\s+(.+)$',x)
            if not m:err('行の形')
            who,face,t=m[1],m[2],m[3]
            if face and face not in FACE:err('表情')
        if BAN.search(t):err('使わない言葉')
        if len(t)>66:print('長い',k,len(t),t)
        if art:
            a=f"anime_cn41_{k[4:]}{'abcdefghijkmnopqrstuvxyz'[nart]}";nart+=1;SRC[a]=art
            ART[a]={'at':len(L),'has':','.join(sorted({WHO[n] for n in WIN.get(art) or WIN.get(re.sub('^h_','',art),[]) if n in WHO})),'v':GV if re.match(r'g\d\d_',art) else '20261231a' if art.startswith('y10_02') else '20261230e' if art.startswith('h_') else '20261231c' if ep in EPN else VX.get(ep,V)}
            if not t:continue   # 語りなし=次の台詞からこの絵(負けた時の場面)
        o=({'w':WHO[who]} if who in WHO else {'w':'x','n':who}) if who else {'w':None}
        o['t']=t
        if face and face!='normal' and who in WHO:o['f']=face
        L.append(o);n+=1
J=lambda v:re.sub(r'"(w|n|t|f)":',r'\1:',json.dumps(v,ensure_ascii=False))
key=lambda k:(lambda m:(int(m[1]),int(m[2]),m[3]))(re.match(r'c40_(\d\d)_(\d+)(.*)$',k))
out=['// 中国編の会話の場面(2026-12-27 の台本。story/cn41_build.py が cn41_src/epNN.txt から作る。ここは直接直さない)','const CN_SC={}, CN_DIR={}, CN_TOD='+json.dumps(TOD)+';']+[f'CN_SC.{k}={J(SC[k])};' for k in sorted(SC,key=key)]
open(H+'/cn_scenes.js','w',encoding='utf-8',newline='').write('\r\n'.join(out)+'\r\n')
# 2026-12-29 縦の画面用の縦長の絵: C:/work/cn_new_art/img/t_<もとの絵の名前>.png があれば intro/anime_cn41p_*.webp に書き出し、一覧に p(版)を付ける
VP='20261229p1';VPX=set('c27_01 c27_02 c27_03 q27_06 c27_06 q27_09 c27_09 q27_12 yb30_09 c31_04 c32_11 q12_09 r10_1 r22_1 r27_1 c27_07 c23_07 q23_15 y28_01 c33_02b y23_01 y10_02 y10_02b'.split())   # VPX=12/30 に縦の絵を直した物(版を上げて読み直させる)
for a,s in SRC.items():
    q=f'C:/work/cn_new_art/img/t_{re.sub('^h_','',s)}.png';d=f"{P}/intro/{a.replace('anime_cn41_','anime_cn41p_')}.webp"
    if '--art' in sys.argv and os.path.exists(q):
        from PIL import Image
        im=Image.open(q).convert('RGB').resize((864,1296),Image.LANCZOS);im.save(d,quality=78,method=6)
    if os.path.exists(d): ART[a]['p']=GV if re.match(r'g\d\d_',s) else '20261231p7' if a[11:13] in EPN else '20261230p5' if re.sub('^h_','',s) in VPX else VP
json.dump(ART,open(P+'/intro/cn41_art.json','w',encoding='utf-8'),ensure_ascii=False,indent=0)
if '--art' in sys.argv:
    from PIL import Image
    c=0
    for a,s in SRC.items():
        d=f'{P}/intro/{a}.webp';q=next((p for p in(f'C:/work/cn_new_art/img/{s}.png',f'C:/work/cn_ep/img/{s}.webp',f'I:/マイドライブ/テリオンアニメ/中国編40話_場面絵/{s}.webp') if os.path.exists(p)),None)
        if not q:sys.exit('絵が無い '+s)
        im=Image.open(q).convert('RGB');im=im.resize((1280,round(im.height*1280/im.width)),Image.LANCZOS);im.save(d,quality=80,method=6);c+=os.path.getsize(d)
    print('絵',len(SRC),c//1000,'KB')
# greece_town.html に貼りこむ(前の cn40_build.js と同じ場所)
hp=P+'/greece_town.html';h=open(hp,encoding='utf-8',newline='').read();eol='\r\n' if '\r\n' in h else '\n';L=re.split(r'\r?\n',h)
a=next(i for i,x in enumerate(L) if x.startswith('// 中国編の物語のしかけ'));b=next(i for i,x in enumerate(L) if x.startswith('// エジプト編の会話の場面'));assert L[a-1].startswith('// ====')
def rd(f):
    r=re.split(r'\r?\n',open(f'{H}/{f}',encoding='utf-8',newline='').read())
    return r[:-1] if r[-1]=='' else r
L[a-1:b]=rd('cn_story.js')+['']+rd('cn_maps.js')+['']+rd('cn_scenes.js')+['']
open(hp,'w',encoding='utf-8',newline='').write(eol.join(L))
print('場面',len(SC),'行',n,'絵',len(ART))

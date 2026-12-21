# 演出の点検表(2026-12-21): 勝負に出る子(monsters.json の model3d:true)ごとに、技・進化・融合の演出が何で決まるかを fx_audit.tsv に書く
#   python proto/world_v2/battle/tools/fx_audit.py   (置き場: リポジトリの一番上の fx_audit.tsv)
import json,re,os,sys,io
sys.stdout.reconfigure(encoding='utf-8')
H=os.path.dirname(os.path.abspath(__file__)); W=os.path.normpath(os.path.join(H,'..','..')); ROOT=os.path.normpath(os.path.join(W,'..','..'))
J=lambda f: json.load(open(os.path.join(W,'battle','data',f),encoding='utf-8'))
MON=J('monsters.json'); MV=J('moves.json')['moves']; ST=J('stats_v2.json')['creatures']; SER=[s for s in J('series.json')['series'] if not s.get('off')]
fx=open(os.path.join(W,'battle3d','fx.js'),encoding='utf-8').read(); bj=open(os.path.join(W,'battle','battle.js'),encoding='utf-8').read(); gt=open(os.path.join(W,'proto','greece_town.html'),encoding='utf-8').read()
TY=set(re.findall(r"'(.)':\{ c:0x",fx))
SIG=dict(re.findall(r"(\w+):'(\w+)'",fx.split('const SIG_M={')[1].split('};')[0])); COMBO=dict(re.findall(r"(\w+):'(\w+)'",fx.split('const COMBO_M={')[1].split('}')[0])); ENTRY=dict(re.findall(r"(\d+):'(\w+)'",fx.split('const ENTRY={')[1].split('}')[0]))
OLD={'sig_thor':'雷のつち(トールガ専用・前からある)','starter_enou':'炎の鷹(前からある)','forest_sun':'太陽の光線(前からある)'}
MOVIE=set(re.findall(r"(\d+):'intro/evo_",gt.split('const FORM_MOVIE={')[1].split('}')[0])); FSIGCUE=set(re.findall(r"(\d+):'cue_fsig_",gt)); COMBOCUE=set(re.findall(r"(\w+):'cue_combo_",gt))
MID={m['id']:m for m in MON}
def base(mid):
    m=MID[mid]
    while m.get('evolves_from'): m=MID[m['evolves_from']]
    return m['id']
def series_of(m):
    out=[]
    for s in SER:
        ok=(m['role']=='fusion' and m['id'] in (s.get('fusions') or [])) or (m['role']!='fusion' and base(m['id']) in (s.get('lines') or [])) or any(t in (s.get('types') or []) for t in (m['type'],m.get('type2')))
        if ok: out.append(s)
    return out
rows=[]; cnt=dict(n=0,atk_ok=0,no_moves=0,sig_new=0,sig_none=0,fus=0,fus_nosig=0,evo=0,evo_movie=0,mv_total=0)
allsig=set()
for m in MON:
    if not m.get('model3d'): continue
    mid=m['id']; cnt['n']+=1; L=(ST.get(str(mid)) or ST.get(str(m.get('elder_of'))) or {}).get('learnset') or []   # 古代の年寄り(elder_of)は 元の子の技
    ids=[]; [ids.append(e['move']) for e in L if e['move'] in MV and MV[e['move']].get('enabled')!=False and e['move'] not in ids]
    if not ids: cnt['no_moves']+=1
    cells=[]; bad=[]; sigs=[]
    for i in ids:
        v=MV[i]; t1=v.get('type'); t2=v.get('type2'); cat=v.get('category')
        if cat=='attack':
            ok=t1 in TY and (not t2 or t2 in TY)
            if not ok: bad.append(i)
            k='タイプ:'+t1+('+'+t2 if t2 else '')
            if i in SIG: k+=' / 型:'+SIG[i]
            elif i in OLD: k+=' / 専用:'+OLD[i]
        else: k='支えの技('+cat+')の光'
        cells.append('%s[%s]=%s'%(v['name'],v.get('role'),k))
        if str(v.get('role','')).startswith('sig'): sigs.append(i); allsig.add(i)
    cnt['mv_total']+=len(ids)
    if not bad and ids: cnt['atk_ok']+=1
    sig_txt='; '.join('%s(%s)=%s'%(MV[i]['name'],i,('型 '+SIG[i]+'(12/21追加)') if i in SIG else (OLD.get(i) or 'タイプの演出だけ')) for i in sigs) or 'なし'
    fus=m['role']=='fusion'
    evo=''
    if m.get('evolves_from'):
        cnt['evo']+=1; mv=str(mid) in MOVIE; cnt['evo_movie']+=mv
        evo='盤: 金の光＋%sタイプの粒(12/21追加) / 曲: cue_evo%d / 初めての全画面: %s'%(m['type'],3 if m['level']>=3 else 2,'動画 evo_%d.mp4'%mid if mv else '絵の演出 formShow(動画なし)')
    elif not fus: evo='(一段目・進化で出てこない)'
    fe=fs=fc=''
    if fus:
        cnt['fus']+=1; rc=m.get('recipe3') or m.get('recipe') or m.get('fusion_from') or []
        fe=('特別: '+ENTRY[str(mid)]+'(12/21追加)') if str(mid) in ENTRY else ('共通(2色のうず→光の柱)' if rc else '(融合の作り方なし・敵/古代として出る)')
        f=[i for i in sigs if MV[i]['role'] in('sig_fusion','sig_boss')]
        if not f: cnt['fus_nosig']+=1
        fs='; '.join('%s=%s'%(MV[i]['name'],'型 '+SIG[i] if i in SIG else 'タイプの演出だけ') for i in f) or 'なし'
        fc='あり' if str(mid) in FSIGCUE else '共通の音だけ'
    cb='; '.join('%s:%s'%(s['name'],'・'.join(c['name']+('(型 '+COMBO[c['id']]+')' if c['id'] in COMBO else '') for c in s['combos'])) for s in series_of(m))
    glb=os.path.exists(os.path.join(ROOT,'proto','design_v2','models','n%d.glb'%mid))
    rows.append([mid,m['name'],m['type'],m.get('type2') or '',('融合' if fus else '%d段目'%m['level']),m.get('line') or '','あり' if glb else 'なし',len(ids),'全部あり' if (ids and not bad) else ('技なし' if not ids else '演出なし: '+','.join(bad)),sig_txt,evo,fe,fs,fc,cb or 'なし',' | '.join(cells)])
hd=['id','名前','タイプ','タイプ2','段','系統','3Dモデル','技の数','攻撃の演出(タイプ)','必殺技と演出','進化の演出','融合の登場','融合の必殺技','融合の必殺技の曲','合体攻撃(シリーズ)','技ごとの演出の決まり方']
with io.open(os.path.join(ROOT,'fx_audit.tsv'),'w',encoding='utf-8-sig',newline='\r\n') as f:
    f.write('# 演出の決まり方: 攻撃=技のタイプ(2D: battle.js TFX_T / 3D: battle3d/fx.js TY・2つめのタイプも色に出る)＋必殺技は技のidごとの型(fx.js SIG_M)。進化=共通の光＋その子のタイプ(fx.js FX.evolve)。融合=共通(FX.fusion)＋特別な登場(fx.js ENTRY)。合体攻撃=参加した子の技の演出＋型(fx.js COMBO_M)\n')
    f.write('\t'.join(hd)+'\n')
    for r in rows: f.write('\t'.join(str(x) for x in r)+'\n')
sig_all=[i for i,v in MV.items() if str(v.get('role','')).startswith('sig')]
print(cnt); print('必殺技',len(sig_all),'型あり',sum(i in SIG for i in sig_all),'前から専用',[i for i in sig_all if i in OLD],'型なし',[i for i in sig_all if i not in SIG and i not in OLD])
print('SIG_M にあって moves に無い',[i for i in SIG if i not in MV]); print('だれも覚えない必殺技',[i for i in sig_all if i not in allsig])
print('進化の動画なし',[ '%d%s'%(m['id'],m['name']) for m in MON if m.get('model3d') and m.get('evolves_from') and str(m['id']) not in MOVIE])
print('技なし',[ '%d%s'%(m['id'],m['name']) for m in MON if m.get('model3d') and not ((ST.get(str(m['id'])) or ST.get(str(m.get('elder_of'))) or {}).get('learnset'))])
print('融合で必殺技なし',[r[:2] for r in rows if r[4]=='融合' and r[12]=='なし']); print('3Dモデルなし',[r[:2] for r in rows if r[6]=='なし'])

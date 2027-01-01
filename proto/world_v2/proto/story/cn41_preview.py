# 試し用ページ greece_town_cn41.html を作る(本番の greece_town.html・本番のセーブには触らない)。 python story/cn41_preview.py <何話まで>
import os,re,sys
P=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));N=int(sys.argv[1])
h=open(P+'/greece_town.html',encoding='utf-8',newline='').read()
for a in("w2_save_v1","w2_save_test_v1","w2_save_cn40_v1","'w2_slot'"):
    assert a in h,a
    h=h.replace(a,a.replace('w2_','w2cn41_'))
# 2026-12-28 本番とちがう地図・絵の番号は、試し用の置き場(regions_t/・intro/cn41t_art.json・anime_cn41t_*.webp)から読む=本番のゲームは変わらない
import json,shutil,subprocess,hashlib,glob
def prod(rel): r=subprocess.run(['git','show','origin/master:proto/world_v2/proto/'+rel],cwd=P,capture_output=True); return r.stdout if r.returncode==0 else None
shutil.rmtree(P+'/regions_t',ignore_errors=True); shutil.copytree(P+'/regions',P+'/regions_t',ignore=shutil.ignore_patterns('*.py','*.js','*.txt','china40_*'))
for f in glob.glob(P+'/intro/anime_cn41t_*.webp')+glob.glob(P+'/intro/anime_cn41tp_*.webp'): os.remove(f)
A=json.load(open(P+'/intro/cn41_art.json',encoding='utf-8')); add={}; nt=0
for k,v in A.items():
    if v.get('use'): continue
    b=open(f'{P}/intro/{k}.webp','rb').read()
    pk=k.replace('anime_cn41_','anime_cn41p_')
    if prod(f'intro/{k}.webp')==b and prod(f'intro/{pk}.webp')==open(f'{P}/intro/{pk}.webp','rb').read(): continue   # 縦だけ直した絵も
    t=k.replace('anime_cn41_','anime_cn41t_'); q=f"{P}/intro/{k.replace('anime_cn41_','anime_cn41p_')}.webp"; shutil.copy(q,q.replace('cn41p_','cn41tp_')); open(f'{P}/intro/{t}.webp','wb').write(b); add[t]=dict(v); v['use']=t; nt+=1
A.update(add); json.dump(A,open(P+'/intro/cn41t_art.json','w',encoding='utf-8'),ensure_ascii=False,indent=0); print('試し用の絵',nt)
assert 'intro/cn41_art.json' in h and "'regions/'" in h
h=h.replace('intro/cn41_art.json','intro/cn41t_art.json').replace("'regions/'","'regions_t/'"); assert 'regions/\'+' not in h
# 2026-12-30 縦の絵も、試し用だけの物は anime_cn41tp_* から読む(本番の anime_cn41p_* を変えない)
for a,b in ((".replace(/^anime_cn41t?_/,'anime_cn41p_')",".replace(/^anime_cn41t_/,'anime_cn41tp_').replace(/^anime_cn41_/,'anime_cn41p_')"),("/^anime_cn41[pt]?_(.+)$/","/^anime_cn41(?:tp|p|t)?_(.+)$/"),("/^anime_(cn41p|tp|th)_/","/^anime_(cn41p|cn41tp|tp|th)_/"),(':is([style*="anime_cn41p_"],',':is([style*="anime_cn41p_"],[style*="anime_cn41tp_"],')):
    assert h.count(a)==1,a
    h=h.replace(a,b)
h=h.replace('<head>','<head><meta name="robots" content="noindex">',1)
btn=''.join(f'<button data-ep="{i}">第{i}話から</button>' for i in range(1,N+1))
gbtn=''.join(f'<button data-gr="{i}">第{i}話から</button>' for i in range(1,24))
h=h.replace('</body>','''<div id="cn41St" style="position:fixed;inset:0;z-index:99999;background:#17263f;color:#fff;display:flex;flex-direction:column;align-items:center;gap:12px;overflow:auto;padding:28px 16px;font:700 18px/1.5 sans-serif"><div style="font-size:22px">試し遊び</div><div id="cn41B" style="display:none;width:min(92vw,560px)"><div class="h">ギリシャ編</div><div class="g">'''+gbtn+'''</div><div class="h">中国編</div><div class="g">'''+btn+'''</div></div><div id="cn41W">読みこみ中…</div></div>
<style>#cn41B .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}#cn41B .h{font-size:20px;margin:18px 0 10px}#cn41B button{padding:16px 8px;border-radius:14px;border:0;background:#f2b13c;color:#17263f;font:inherit}</style>
<script>(()=>{ const S=document.getElementById('cn41St'),B=document.getElementById('cn41B'),W=document.getElementById('cn41W'); const iv=setInterval(()=>{ if(window.CN_DBG&&CN_DBG.jump&&window.Progress&&Progress.state){ clearInterval(iv); setTimeout(()=>{ W.style.display='none'; B.style.display='block'; },1500); } },300);
B.onclick=async e=>{ const n=+e.target.dataset.ep, gr=+e.target.dataset.gr; if(!n&&!gr) return; B.style.display='none'; W.style.display=''; try{ const t=document.querySelector('#title,.title'); await (gr?CN_DBG.jumpGr(gr):CN_DBG.jump(n)); }catch(err){ W.textContent='始められませんでした '+err.message; return; } S.remove(); }; })();</script></body>''',1)
open(P+'/greece_town_cn41.html','w',encoding='utf-8',newline='').write(h);print(len(h))

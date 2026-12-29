# ギリシャ編の縦の画面用の絵と、直した横の絵を書き出す。 python story/gr_tate.py
#  C:/work/cn_new_art/img/t_gr_<名前>.png → intro/anime_tp_<名前>.webp / h_gr_<名前>.png → intro/anime_th_<名前>.webp / 一覧 intro/gr_tate.json
import os,json,glob,re
from PIL import Image
P=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));A='C:/work/cn_new_art/img/';J={'p':{},'h':{}};n=0
def put(src,dst,size):
    global n
    if not os.path.exists(dst) or os.path.getmtime(dst)<os.path.getmtime(src): Image.open(src).convert('RGB').resize(size,Image.LANCZOS).save(dst,quality=78,method=6);n+=1
VP='20261230g1'
for f in sorted(glob.glob(A+'t_gr_*.png')): k=os.path.basename(f)[5:-4];put(f,f'{P}/intro/anime_tp_{k}.webp',(864,1296));J['p']['anime_'+k]=VP
for f in sorted(glob.glob(A+'h_gr_*.png')): k=os.path.basename(f)[5:-4];put(f,f'{P}/intro/anime_th_{k}.webp',(1280,720));J['h']['anime_'+k]=VP
json.dump(J,open(P+'/intro/gr_tate.json','w',encoding='utf-8'),ensure_ascii=False,indent=0);print('縦',len(J['p']),'横',len(J['h']),'書き出し',n)

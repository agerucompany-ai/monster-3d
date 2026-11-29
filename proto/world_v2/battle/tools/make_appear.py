#!/usr/bin/env python3
# 2026-11-29 オーナー「図鑑のテリオン表が登場するとこぐちゃぐちゃ」: 図鑑の「出る所」をゲームの本物のデータから作る。
# 読む: ../proto/greece_town.html の WARP_ARCS(いま使っている地図。試作は除く)・GR_FIGHTS(物語の勝負)、../proto/regions/<地図>.json の wild(野生・古代)と npcs[].party(人との勝負)
# 書く: ../data/appear.json  {id: {編: [野生|古代|人|物語]}}
# 地図や勝負の相手を変えたら、もう一度これを回す:  python3 battle/tools/make_appear.py
import json, re, os, collections
H = os.path.dirname(os.path.abspath(__file__)); P = os.path.join(H, '..', '..', 'proto')
src = open(os.path.join(P, 'greece_town.html'), encoding='utf-8').read()
W = re.search(r"const WARP_ARCS=\[(.*?)\['試作'", src, re.S).group(1)
ARC = {'ギリシャ': 'greece', '中国': 'china', 'エジプト': 'egypt', '北欧': 'norse'}
app = collections.defaultdict(lambda: collections.defaultdict(set))
for jp, lst in re.findall(r"\['(\S+?)',\[(.*?)\]\]", W):
    for mp in re.findall(r"'(\w+)'", lst):
        d = json.load(open(os.path.join(P, 'regions', mp + '.json'), encoding='utf-8'))
        for o in d.get('wild', []): app[o['id']][ARC[jp]].add('古代' if (o.get('ancient') or o.get('boss')) else '野生')
        for n in d.get('npcs', []):
            for p in n.get('party') or []: app[p['mid']][ARC[jp]].add('人')
F = src[src.index('const GR_FIGHTS={'):]; F = F[:F.index('\n};')]
for mid in re.findall(r"mid:(\d+)", F): app[int(mid)]['greece'].add('物語')   # 物語の勝負は今ぜんぶギリシャ編(1〜22話)
K = ['野生', '古代', '人', '物語']
out = {str(i): {a: sorted(v, key=K.index) for a, v in d.items()} for i, d in sorted(app.items())}
json.dump(out, open(os.path.join(H, '..', 'data', 'appear.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'ids')

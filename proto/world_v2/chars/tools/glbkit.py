# glb(Tripo・骨つき・絵1枚)を読んで、絵の色替えと、頭の骨に付く部品(髪・かざり)を足した複製を書くための小道具。元の glb は書きかえない。
import json,struct,io,numpy as np
from PIL import Image
CT={5120:'b',5121:'B',5122:'h',5123:'H',5125:'I',5126:'f'}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class Glb:
    def __init__(s,path):
        b=open(path,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; s.j=json.loads(b[20:20+n]); o=20+n; m=struct.unpack('<I',b[o:o+4])[0]; s.bin=bytearray(b[o+8:o+8+m])
    def acc(s,i):
        a=s.j['accessors'][i]; bv=s.j['bufferViews'][a['bufferView']]; t=np.dtype('<'+CT[a['componentType']]); n=NC[a['type']]
        off=bv.get('byteOffset',0)+a.get('byteOffset',0); st=bv.get('byteStride',0)
        if st and st!=t.itemsize*n:
            raw=np.frombuffer(bytes(s.bin),dtype=np.uint8,count=st*(a['count']-1)+t.itemsize*n,offset=off); idx=(np.arange(a['count'])[:,None]*st+np.arange(t.itemsize*n)[None,:]).ravel(); arr=np.frombuffer(raw[idx].tobytes(),dtype=t)
        else: arr=np.frombuffer(bytes(s.bin),dtype=t,count=a['count']*n,offset=off)
        arr=arr.reshape(a['count'],n).astype(np.float64 if t.kind=='f' else np.int64)
        if a.get('normalized'): arr=arr/{'B':255.0,'H':65535.0,'b':127.0,'h':32767.0}[CT[a['componentType']]]
        return arr
    def prim(s):
        p=s.j['meshes'][0]['primitives'][0]; A=p['attributes']
        return dict(pos=s.acc(A['POSITION']),nor=s.acc(A['NORMAL']),uv=s.acc(A['TEXCOORD_0']),jo=s.acc(A['JOINTS_0']).astype(int),we=s.acc(A['WEIGHTS_0']),idx=s.acc(p['indices']).astype(int).reshape(-1,3))
    def skin(s):
        k=s.j['skins'][0]; names=[s.j['nodes'][i].get('name','').replace('mixamorig:','') for i in k['joints']]; ibm=s.acc(k['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)  # 列優先→行列
        return names,ibm,k['joints']
    def image(s,i=0):
        bv=s.j['bufferViews'][s.j['images'][i]['bufferView']]; o=bv.get('byteOffset',0); return Image.open(io.BytesIO(bytes(s.bin[o:o+bv['byteLength']])))
    def set_image(s,im,q=90,i=0):
        f=io.BytesIO(); im.save(f,'WEBP',quality=q,method=6); d=f.getvalue(); s.j['images'][i]['bufferView']=s._add(d); s.j['images'][i]['mimeType']='image/webp'   # 古い絵のバイトは下の pack で落とす
    def _add(s,data,target=None):
        while len(s.bin)%4: s.bin.append(0)
        bv={'buffer':0,'byteOffset':len(s.bin),'byteLength':len(data)}
        if target: bv['target']=target
        s.bin+=data; s.j['bufferViews'].append(bv); return len(s.j['bufferViews'])-1
    def add_mesh(s,pos,nor,idx,color,parent_node,name,emis=None):
        pos=np.asarray(pos,dtype='<f4'); nor=np.asarray(nor,dtype='<f4'); idx=np.asarray(idx,dtype='<u2' if len(pos)<65535 else '<u4')
        A=s.j['accessors']; bp=s._add(pos.tobytes(),34962); A.append({'bufferView':bp,'componentType':5126,'count':len(pos),'type':'VEC3','min':pos.min(0).tolist(),'max':pos.max(0).tolist()}); ip=len(A)-1
        bn=s._add(nor.tobytes(),34962); A.append({'bufferView':bn,'componentType':5126,'count':len(nor),'type':'VEC3'}); inn=len(A)-1
        bi=s._add(idx.tobytes(),34963); A.append({'bufferView':bi,'componentType':5123 if idx.dtype.itemsize==2 else 5125,'count':idx.size,'type':'SCALAR'}); ii=len(A)-1
        m={'name':name,'pbrMetallicRoughness':{'baseColorFactor':list(color)+[1],'metallicFactor':0,'roughnessFactor':0.85}}
        if emis: m['emissiveFactor']=list(emis)
        s.j['materials'].append(m)
        s.j['meshes'].append({'name':name,'primitives':[{'attributes':{'POSITION':ip,'NORMAL':inn},'indices':ii,'material':len(s.j['materials'])-1}]})
        s.j['nodes'].append({'name':name,'mesh':len(s.j['meshes'])-1}); ni=len(s.j['nodes'])-1; s.j['nodes'][parent_node].setdefault('children',[]).append(ni)
    def append_skinned(s,pos,nor,uv,joint,idx):
        # 体の面そのものに足す(1本の骨に付く)。体と同じ絵・同じ光・同じふち取りになる
        p=s.j['meshes'][0]['primitives'][0]; A=p['attributes']; o=s.prim(); n0=len(o['pos']); n=len(pos)
        P=np.vstack([o['pos'],pos]).astype('<f4'); N=np.vstack([o['nor'],nor]).astype('<f4'); U=np.vstack([o['uv'],uv]).astype('<f4')
        J=np.vstack([o['jo'],np.tile([joint,0,0,0],(n,1))]).astype('<u2'); W=np.vstack([o['we'],np.tile([1,0,0,0],(n,1))]).astype('<f4'); I=np.vstack([o['idx'],np.asarray(idx)+n0]).astype('<u4')
        def put(arr,ct,ty,target,mm=False):
            bv=s._add(arr.tobytes(),target); a={'bufferView':bv,'componentType':ct,'count':arr.shape[0] if ty!='SCALAR' else arr.size,'type':ty}
            if mm: a['min']=arr.min(0).tolist(); a['max']=arr.max(0).tolist()
            s.j['accessors'].append(a); return len(s.j['accessors'])-1
        A['POSITION']=put(P,5126,'VEC3',34962,True); A['NORMAL']=put(N,5126,'VEC3',34962); A['TEXCOORD_0']=put(U,5126,'VEC2',34962); A['JOINTS_0']=put(J,5123,'VEC4',34962); A['WEIGHTS_0']=put(W,5126,'VEC4',34962); p['indices']=put(I.reshape(-1),5125,'SCALAR',34963)
    def save(s,path):
        # 使っていない bufferView(古い絵)を落として詰め直す
        ua=set()
        for m in s.j['meshes']:
            for q in m['primitives']: ua.update(q['attributes'].values()); ua.add(q['indices'])
        for k in s.j.get('skins',[]): ua.add(k['inverseBindMatrices'])
        for an in s.j.get('animations',[]):
            for sm in an['samplers']: ua.add(sm['input']); ua.add(sm['output'])
        used=set(s.j['accessors'][i]['bufferView'] for i in ua)
        for i in s.j.get('images',[]): used.add(i['bufferView'])
        nb=bytearray(); mp={}; nv=[]
        for i,bv in enumerate(s.j['bufferViews']):
            if i not in used: continue
            while len(nb)%4: nb.append(0)
            o=bv.get('byteOffset',0); d=dict(bv); d['byteOffset']=len(nb); nb+=s.bin[o:o+bv['byteLength']]; mp[i]=len(nv); nv.append(d)
        for i,a in enumerate(s.j['accessors']): a['bufferView']=mp.get(a['bufferView'],0) if i in ua else 0
        for i in s.j.get('images',[]): i['bufferView']=mp[i['bufferView']]
        s.j['bufferViews']=nv
        while len(nb)%4: nb.append(0)
        s.j['buffers']=[{'byteLength':len(nb)}]; js=json.dumps(s.j,ensure_ascii=False,separators=(',',':')).encode()
        while len(js)%4: js+=b' '
        tot=12+8+len(js)+8+len(nb); open(path,'wb').write(b'glTF'+struct.pack('<II',2,tot)+struct.pack('<I',len(js))+b'JSON'+js+struct.pack('<I',len(nb))+b'BIN\x00'+bytes(nb))

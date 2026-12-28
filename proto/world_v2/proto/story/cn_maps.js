// ============================================================================
// 中国編24話版の地図の置き物(2026-12-14 Windows)。story/cn24_build.js が cn_story.js のあとに貼りこむ(ここを直して node story/cn24_build.js)。
//  新しい地図5枚: 国境の村と秘境の入口 cn_border／秘境の水場 cn_oasis／霧の湖 cn_lake／深い森と原 cn_deepwood／峠と鉱山の村 cn_pass
//  見た目の決まり(絵の決まり_まとめ.md 2A章): 古いのは石段と石積みの土台だけ・その上は2100年に建て直した白い家(角の丸い白い壁・うすい一枚板の濃い灰色の屋根・大きなガラスの引き戸・軒の下の光の帯・戸口の白い箱に青い灯)。
//   石段の片がわに白い手すりと光の線。荷車は軸のない わっかの車輪と青白い光の輪。秘境は自然のまま(人の作った物は持ちこんだ物だけ)。読める字は書かない。
// ============================================================================
const C24={ stone:['#9c97a6','#8f8a99','#a7a2b0','#86818f','#b0abb8'], stoneD:['#6f6a78','#7a7583','#655f6d'], wall:['#f3efe6','#f0ece2','#f6f2ea'], roof:0x484b53, band:0xffd9a0, blue:0x7fd8ff, glass:0x5f7f98, shut:0xb7bac0,
  leaf:['#8a9a45','#7d9040','#95a24c','#6f8a3e','#869742'], leafD:['#4f7440','#456a3c','#5a7d45'], fern:['#6fa04a','#7fb054','#5f9042','#8dbb5c'], bark:['#8b8984','#7f7d79','#96938d'], moss:['#9ab24a','#88a544','#a8bd55'],
  rockW:['#c9c4d0','#bdb8c6','#d4d0da','#b3aebc','#dcd8e0'], rockB:['#3d3a44','#47434e','#35323b','#514c58'], mud:['#4a3b40','#523f42','#43363c'], ash:['#3b3631','#433d37','#322e2a','#4a433b','#2c2926'], ashL:['#57524c','#5f5a53','#4f4b46'] };
const c24=(a,R,k)=>{ const c=col3(a[(R()*a.length)|0]); if(k) c.multiplyScalar(k); return c.getHex(); };
const U1=()=>cached('c24u',()=>new THREE.BoxGeometry(1,1,1));
// 2100年の白い家(石積みの土台の上)。{t:'whouse',x,z,rot,w,d,h,kind:'glass'|'shutter'|'round'|'two'|'deck'|'barn'|'hut',base}  rot=0 で正面が南(+Z)
OB.whouse=(o)=>{ const R=rng(((o.x*41+o.z*23)|0)+701), rot=(o.rot||0)*DEG, w=o.w||6, d=o.d||5, h=o.h||3, kind=o.kind||'glass', base=o.base!=null?o.base:0.5, y0=footY(o.x,o.z,w,d,rot), M=T(o.x,y0,o.z,rot), wc=c24(C24.wall,R);
  // 石積みの土台(斜面に深く下ろす)と、石の目地
  P_(rbox(w+0.7,base+3.2,d+0.7,0.08,1),c24(C24.stone,R),local(M,0,base-(base+3.2)/2,0),{ao:y0-1,vary:0.1});
  for(let r=0;r<2;r++){ const n=Math.max(3,Math.round(w/1.3)); for(let i=0;i<n;i++){ if(R()<0.25) continue; const bx=-w/2+(i+0.5+(r%2)*0.5)*w/n; if(Math.abs(bx)>w/2-0.3) continue; P_(U1(),c24(C24.stone,R,0.9+R()*0.2),local(M,bx,base-0.22-r*0.42,d/2+0.36,0,w/n-0.08,0.36,0.06)); } }
  P_(rbox(w+0.9,0.12,d+0.9,0.04,1),c24(C24.stone,R,1.08),local(M,0,base+0.02,0));
  const front=(yy,ww,hh,zz,wd)=>{   // 正面: ガラスの引き戸 か シャッター
    if(kind==='shutter'||kind==='barn'){ const sw=Math.min(ww*0.55,3.2), sh=hh*0.72; P_(rbox(sw+0.2,sh+0.14,0.1,0.03,1),0xe4e1da,local(M,0,yy+sh/2+0.05,zz)); P_(U1(),C24.shut,local(M,0,yy+sh/2+0.02,zz+0.04,0,sw,sh,0.08)); for(let i=1;i<7;i++) P_(U1(),0x9a9da4,local(M,0,yy+0.02+i*sh/7,zz+0.09,0,sw,0.03,0.02)); }
    else { const gw=ww*(wd||0.62), gh=hh*0.7; P_(rbox(gw+0.16,gh+0.14,0.1,0.03,1),0x3c4048,local(M,0,yy+gh/2+0.05,zz)); CUR.B.add(U1(),MAT.win,local(M,0,yy+gh/2+0.05,zz+0.04,0,gw,gh,0.06),{col:C24.glass}); for(const s of [-0.33,0,0.33]) P_(U1(),0x3c4048,local(M,s*gw,yy+gh/2+0.05,zz+0.08,0,0.05,gh,0.03)); }
    P_(rbox(0.24,0.32,0.12,0.04,1),0xf7f5f0,local(M,ww/2-0.45,yy+1.35,zz+0.03)); CUR.B.add(U1(),MAT.glow,local(M,ww/2-0.45,yy+1.3,zz+0.1,0,0.08,0.08,0.03),{col:C24.blue,shadow:false}); };   // 戸口の白い箱と青い灯
  const roofBand=(yy,ww,dd,ox,oz)=>{ P_(rbox(ww+1.0,0.14,dd+1.0,0.05,1),C24.roof,local(M,ox,yy+0.1,oz),{vary:0.03}); CUR.B.add(U1(),MAT.glow,local(M,ox,yy-0.04,oz+dd/2+0.3,0,ww+0.4,0.06,0.08),{col:C24.band,shadow:false}); for(const s of [-1,1]) CUR.B.add(U1(),MAT.glow,local(M,ox+s*(ww/2+0.3),yy-0.04,oz,0,0.08,0.06,dd+0.4),{col:C24.band,shadow:false}); };
  if(kind==='round'){ const r=Math.min(w,d)/2; P_(cyl(r,r,h,22),wc,local(M,0,base+h/2,0),{ao:y0+base,vary:0.03}); P_(cyl(r+0.45,r+0.45,0.14,22),C24.roof,local(M,0,base+h+0.1,0)); CUR.B.add(cached('c24ring'+r.toFixed(1),()=>new THREE.TorusGeometry(r+0.12,0.045,6,28)),MAT.glow,local(M,0,base+h-0.05,0,0,1,1,1,Math.PI/2),{col:C24.band,shadow:false});
    P_(rbox(1.7,2.0,0.1,0.03,1),0xe4e1da,local(M,0,base+1.0,r-0.02)); P_(U1(),C24.shut,local(M,0,base+0.98,r+0.03,0,1.5,1.86,0.06)); for(let i=1;i<6;i++) P_(U1(),0x9a9da4,local(M,0,base+i*0.31,r+0.07,0,1.5,0.03,0.02));
    P_(cyl(0.42,0.42,0.1,16),0x3c4048,local(M,0,base+h-0.75,r-0.02,0,1,1,1,Math.PI/2)); CUR.B.add(cyl(0.34,0.34,0.12,16),MAT.win,local(M,0,base+h-0.75,r,0,1,1,1,Math.PI/2),{col:C24.glass}); }
  else { const stone=kind==='hut'?h*0.5:0;
    P_(rbox(w,h,d,0.28,2),wc,local(M,0,base+h/2,0),{ao:y0+base,vary:0.03});
    if(stone){ P_(rbox(w+0.12,stone,d+0.12,0.06,1),c24(C24.stone,R),local(M,0,base+stone/2,0),{vary:0.12}); }
    if(kind==='barn'){ P_(rbox(w+1.0,0.16,d+1.2,0.05,1),C24.roof,local(M,0,base+h+0.35,0,0,1,1,1,0.16,0)); P_(rbox(w,0.7,d*0.5,0.1,1),wc,local(M,0,base+h+0.2,-d*0.22)); CUR.B.add(U1(),MAT.glow,local(M,0,base+h-0.3,d/2+0.12,0,w-0.4,0.06,0.06),{col:C24.band,shadow:false}); }
    else roofBand(base+h,w,d,0,0);
    front(base,w,Math.min(h,3),d/2-0.02,kind==='glass'?0.72:0.5);
    for(const s of [-1,1]){ CUR.B.add(U1(),MAT.win,local(M,s*(w/2-0.02),base+h*0.62,-d*0.08,0,0.06,0.55,d*0.5),{col:C24.glass}); }   // 横長の窓
    if(kind==='two'){ const w2=w*0.62, d2=d*0.7, h2=2.5, ox=w*0.14, oz=d*0.2; P_(rbox(w2,h2,d2,0.26,2),c24(C24.wall,R),local(M,ox,base+h+0.2+h2/2,oz),{vary:0.03}); roofBand(base+h+0.2+h2,w2,d2,ox,oz); CUR.B.add(U1(),MAT.win,local(M,ox-w2*0.12,base+h+0.2+h2*0.58,oz+d2/2,0,w2*0.5,0.9,0.06),{col:C24.glass}); }
    if(kind==='deck'){ P_(rbox(w,0.14,1.7,0.04,1),0xa9825c,local(M,0,base+0.02,d/2+0.85)); for(let i=0;i<=4;i++) P_(U1(),0x8c6a48,local(M,-w/2+i*w/4,base+0.5,d/2+1.65,0,0.08,0.95,0.08)); P_(U1(),0x8c6a48,local(M,0,base+0.95,d/2+1.65,0,w,0.07,0.08)); P_(U1(),0x8c6a48,local(M,0,base+0.55,d/2+1.65,0,w,0.05,0.05)); } }
  // 土台を這うツタ
  for(let i=0;i<5;i++){ const s=0.22+R()*0.2; P_(blob(i,0.28,8,6),c24(C24.fern,R),local(M,(R()-0.5)*w,base-0.1-R()*0.5,d/2+0.4,0,s*1.4,s,s*0.5),{leaf:1,sway:0.2}); }
  addCol({t:'b',x:o.x,z:o.z,hw:w/2+0.4,hd:d/2+(kind==='deck'?1.3:0.4),rot,top:y0+base+h+1}); };
// 古い石積みの壁(土どめ)。{t:'swall',pts,h,th,top}  top=てっぺんの高さ(決めると水平)・無ければ地面から h
OB.swall=(o)=>{ const R=rng(((o.pts[0][0]*17+o.pts[0][1]*29)|0)+733), th=o.th||0.8;
  for(let k=0;k<o.pts.length-1;k++){ const [ax,az]=o.pts[k],[bx,bz]=o.pts[k+1], L=Math.hypot(bx-ax,bz-az), n=Math.max(1,Math.ceil(L/1.6)), ry=Math.atan2(-(bz-az),bx-ax), sl=L/n;
    for(let i=0;i<n;i++){ const t=(i+0.5)/n, x=lerp(ax,bx,t), z=lerp(az,bz,t), g=Math.min(G(x,z),G(x+Math.sin(ry)*th,z+Math.cos(ry)*th),G(x-Math.sin(ry)*th,z-Math.cos(ry)*th)), top=o.top!=null?o.top:G(x,z)+(o.h||1.2), H=top-g+1.0; if(H<0.5) continue;
      const rows=Math.max(1,Math.round(H/0.55)); for(let r=0;r<rows;r++) P_(rbox(1,1,1,0.07,1),c24(C24.stone,R,0.9+R()*0.2),T(x+(r%2?0.12:-0.1),top-(r+0.5)*H/rows,z,ry,sl+0.06,H/rows+0.03,th*(0.92+R()*0.14)),{vary:0.1});
      if(o.ivy!==0&&R()<0.4){ const s=0.25+R()*0.25, sd=R()<0.5?1:-1; P_(blob(i,0.28,8,6),c24(C24.fern,R),T(x+sd*Math.sin(ry)*th*0.55,top-0.2-R()*0.5,z+sd*Math.cos(ry)*th*0.55,ry,s*1.5,s,s*0.5),{leaf:1,sway:0.2}); }
      addCol({t:'b',x,z,hw:sl/2+0.08,hd:th/2+0.12,rot:ry,top:top+0.5}); } } };
// 丸太の門(13〜16話 関所のわき。皮をはいだ太い丸太を二本立てて上に一本わたす・霜・柱の内がわに青白い読み取りの光の線)。{t:'loggate',x,z,rot,w}  rot=0 で門は東西にまたがり、南北に通る
OB.loggate=(o)=>{ const y=G(o.x,o.z), rot=(o.rot||0)*DEG, w=o.w||5, M=T(o.x,y,o.z,rot), R=rng(((o.x*5+o.z*3)|0)+907); for(const s of [-1,1]){ P_(cyl(0.3,0.34,4.2,10),0xb9a58a,local(M,s*w/2,2.1,0),{vary:0.06,ao:y}); P_(cyl(0.31,0.31,0.5,10),0xeef2f6,local(M,s*w/2,4.0,0)); CUR.B.add(U1(),MAT.glow,local(M,s*(w/2-0.33),1.4,0,0,0.04,2.2,0.04),{col:C24.blue,shadow:false}); addCol({t:'c',x:o.x+Math.cos(rot)*s*w/2,z:o.z-Math.sin(rot)*s*w/2,r:0.4}); }
  P_(cyl(0.26,0.3,w+1.0,10),0xb3a084,local(M,0,4.05,0,0,1,1,1,0,Math.PI/2),{vary:0.06}); P_(U1(),0xf1f4f7,local(M,0,4.33,0,0,w+0.9,0.07,0.45)); };
// 白い成形の柵(関所の横の虎の柵。白い柱・横の棒二本・上に光の線)。{t:'wfence',pts}
OB.wfence=(o)=>{ for(let k=0;k<o.pts.length-1;k++){ const [ax,az]=o.pts[k],[bx,bz]=o.pts[k+1], L=Math.hypot(bx-ax,bz-az), n=Math.max(1,Math.ceil(L/1.8)), ry=Math.atan2(-(bz-az),bx-ax);
  for(let i=0;i<=n;i++){ const t=i/n, x=lerp(ax,bx,t), z=lerp(az,bz,t), y=G(x,z); P_(rbox(0.16,1.7,0.16,0.04,1),0xeef0f2,T(x,y+0.85,z,ry),{ao:y});
    if(i<n){ const t2=(i+0.5)/n, x2=lerp(ax,bx,t2), z2=lerp(az,bz,t2), y2=G(x2,z2); for(const hh of [0.6,1.25]) P_(rbox(L/n+0.05,0.08,0.06,0.02,1),0xdfe3e7,T(x2,y2+hh,z2,ry)); CUR.B.add(U1(),MAT.glow,T(x2,y2+1.66,z2,ry,L/n,0.03,0.03),{col:C24.blue,shadow:false}); addCol({t:'b',x:x2,z:z2,hw:L/n/2,hd:0.15,rot:ry,top:y2+1.8}); } } } };
// 角の丸い成形の箱の山(白・灰・うすい緑・大きさばらばら・小さな白い札)。{t:'mboxes',x,z,n}
OB.mboxes=(o)=>{ const R=rng(((o.x*11+o.z*13)|0)+911), y=G(o.x,o.z), n=o.n||6, cs=[0xf1f2f3,0xc9cdd2,0xcfe3d6,0xe4e7ea]; for(let i=0;i<n;i++){ const a=R()*6.28, r=R()*1.3, x=o.x+Math.cos(a)*r, z=o.z+Math.sin(a)*r, w=0.6+R()*0.5, h=0.45+R()*0.35, top=i>=n-2?0.55:0; P_(rbox(1,1,1,0.08,2),cs[(R()*cs.length)|0],T(x,y+top+h/2,z,R()*1.2,w,h,w*0.8),{ao:y}); P_(U1(),0xffffff,T(x,y+top+h*0.6,z,0,0.18,0.12,w*0.8+0.01)); } addCol({t:'c',x:o.x,z:o.z,r:1.5}); };
// 古い石段。{t:'sstairs',x0,z0,x1,z1,w,rail}  (x0,z0)=下の はし・(x1,z1)=上の はし。地面の坂(terrain.pads の road)の上に段を重ねる。一段の高さは 0.3m まで。坂は 10m で 5m 上るくらいまで(急だと向き入れっぱなしで止まる)。段の箱は見た目だけで、歩く床は「地面の坂+0.13」のなめらかな面(floorBake の ramps)。箱の上面を床にすると、段と地面でのこぎりの歯の高さになり、向き入れっぱなしで止まった(2026-12-15)。rail=1/-1 で進む向きの右/左に白い手すりと光の線
OB.sstairs=(o)=>{ const R=rng(((o.x0*13+o.z0*7)|0)+751), dx=o.x1-o.x0, dz=o.z1-o.z0, L=Math.hypot(dx,dz), ry=Math.atan2(dx,dz), w=o.w||4, h0=G(o.x0,o.z0), h1=G(o.x1,o.z1), n=Math.max(2,Math.round(L/0.62),Math.ceil(Math.abs(h1-h0)/0.3)), dep=L/n, ux=dx/L, uz=dz/L, px=Math.cos(ry), pz=-Math.sin(ry); (CUR.B.ramps=CUR.B.ramps||[]).push({x0:o.x0,z0:o.z0,ux,uz,L,hw:w/2+0.1,up:0.13});
  for(let i=0;i<n;i++){ const t=(i+0.5)/n, x=o.x0+dx*t, z=o.z0+dz*t, top=G(x,z)+0.12, bot=Math.min(G(o.x0+dx*i/n,o.z0+dz*i/n),G(x+px*w/2,z+pz*w/2),G(x-px*w/2,z-pz*w/2))-0.5, H=top-bot;
    const m=2+((R()*2)|0); let a=-w/2; for(let q=0;q<m;q++){ const ww=q===m-1?w/2-a:(w/m)*(0.8+R()*0.4); P_(rbox(1,1,1,0.05,1),c24(C24.stone,R,0.92+R()*0.2),T(x+px*(a+ww/2),top-H/2,z+pz*(a+ww/2),ry,ww-0.03,H,dep+0.05),{vary:0.07,ao:bot+0.4}); a+=ww; } }
  for(const s of [-1,1]){ const m=Math.max(1,Math.ceil(L/1.8)); for(let i=0;i<m;i++){ const t=(i+0.5)/m, x=o.x0+dx*t+px*s*(w/2+0.3), z=o.z0+dz*t+pz*s*(w/2+0.3), g=G(x,z), top=Math.max(G(x-px*s*0.6,z-pz*s*0.6),g)+0.45; P_(rbox(1,1,1,0.07,1),c24(C24.stone,R),T(x,top-0.9,z,ry,0.55,1.8,L/m+0.05),{vary:0.1}); addCol({t:'b',x,z,hw:0.3,hd:L/m/2+0.05,rot:ry,top:top+1}); }
    if(o.rail===s){ const m2=Math.max(2,Math.round(L/2.2)); for(let i=0;i<=m2;i++){ const t=i/m2, x=o.x0+dx*t+px*s*(w/2-0.12), z=o.z0+dz*t+pz*s*(w/2-0.12), y=lerp(h0,h1,t)+0.1; P_(U1(),0xf2f3f5,T(x,y+0.5,z,ry,0.07,1.0,0.07));
        if(i<m2){ const t2=(i+0.5)/m2, x2=o.x0+dx*t2+px*s*(w/2-0.12), z2=o.z0+dz*t2+pz*s*(w/2-0.12), y2=lerp(h0,h1,t2)+0.1, sl=Math.hypot(L/m2,(h1-h0)/m2), pit=-Math.atan2((h1-h0)/m2,L/m2); P_(U1(),0xf2f3f5,T(x2,y2+1.0,z2,ry,0.07,0.07,sl,pit)); CUR.B.add(U1(),MAT.glow,T(x2,y2+0.86,z2,ry,0.04,0.04,sl,pit),{col:C24.band,shadow:false}); } } } } };
// 水の上の霧(透ける)。{t:'mist',x,z,r,y,op} まるい うすい白い霧を3枚ずらして重ねる。歩きの当たり・床にはならない
function mistTex(){ if(mistTex.t) return mistTex.t; const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d'), R=rng(4711); for(let i=0;i<26;i++){ const a=R()*6.283, d=Math.sqrt(R())*34, px=64+Math.cos(a)*d, py=64+Math.sin(a)*d, r=16+R()*14, g=x.createRadialGradient(px,py,0,px,py,r); g.addColorStop(0,'rgba(255,255,255,0.22)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,128,128); } return mistTex.t=new THREE.CanvasTexture(c); }
OB.mist=(o)=>{ const R=rng(((o.x*11+o.z*5)|0)+997), op=Math.round((o.op||0.6)*20)/20, ms=mistTex.m||(mistTex.m={}), mk=op+(o.col||''), mt=ms[mk]||(ms[mk]=new THREE.MeshBasicMaterial({map:mistTex(),transparent:true,opacity:op,depthWrite:false,color:o.col?col3(o.col).getHex():0xf4f8fb}));   /* col=霧の色(火山の灰の煙 2026-12-21) */
  for(let i=0;i<3;i++){ const m=new THREE.Mesh(cached('mistpl',()=>new THREE.PlaneGeometry(2,2)),mt), k=0.75+R()*0.4; m.rotation.set(-Math.PI/2,0,R()*6.283); m.position.set(o.x+(R()-0.5)*o.r*0.7,(o.y||1)+i*0.35,o.z+(R()-0.5)*o.r*0.5); m.scale.set(o.r*k,o.r*k*0.8,1); m.renderOrder=4; m.castShadow=m.receiveShadow=false; CUR.extra.push(m); } };
// 空中の板(字なし・うすい水色)。{t:'holoboard',x,z,rot,w,h,y}
OB.holoboard=(o)=>{ const y=G(o.x,o.z)+(o.y||1.5), M=T(o.x,y,o.z,(o.rot||0)*DEG), w=o.w||1.8, h=o.h||1.1; CUR.B.add(U1(),MAT.holo,local(M,0,0,0,0,w,h,0.03),{col:0x8fe4ff,shadow:false}); for(const s of [-1,1]){ CUR.B.add(U1(),MAT.glow,local(M,0,s*h/2,0,0,w,0.03,0.03),{col:0xbdf0ff,shadow:false}); CUR.B.add(U1(),MAT.glow,local(M,s*w/2,0,0,0,0.03,h,0.03),{col:0xbdf0ff,shadow:false}); } };
// 「土地を買い取ります」の札(背の高い白い板・細い白い足一本・右下に紺の盾の印。字は書かない)。{t:'landsign',x,z,rot,lit}
OB.landsign=(o)=>{ const y=G(o.x,o.z), M=T(o.x,y,o.z,(o.rot||0)*DEG); P_(cyl(0.05,0.06,1.5,8),0xf2f3f5,local(M,0,0.75,0),{ao:y}); P_(rbox(1.25,1.9,0.07,0.03,1),0xf6f6f4,local(M,0,2.4,0));
  if(o.lit) CUR.B.add(U1(),MAT.glow,local(M,0,2.4,0.04,0,1.15,1.8,0.02),{col:0xf4fbff,shadow:false}); else for(let i=0;i<3;i++) P_(U1(),0xd9dcdf,local(M,-0.1,2.95-i*0.3,0.04,0,0.8-i*0.12,0.07,0.01));
  P_(U1(),0x1f2f5a,local(M,0.4,1.75,0.045,0,0.26,0.26,0.01)); P_(U1(),0x1f2f5a,local(M,0.4,1.6,0.045,Math.PI/4*0,0.18,0.12,0.01,0,Math.PI/4)); addCol({t:'c',x:o.x,z:o.z,r:0.25}); };
// 新しい金属の札(銀色の細い柱に横長の板・彫った線3段・足もとに新しい土)。{t:'metalsign',x,z,rot}
OB.metalsign=(o)=>{ const y=G(o.x,o.z), M=T(o.x,y,o.z,(o.rot||0)*DEG); P_(blob(3,0.25,9,6),0x7a5f48,local(M,0,0.02,0,0,0.75,0.16,0.7),{vary:0.08}); P_(cyl(0.035,0.035,1.3,8),0xc6ccd2,local(M,0,0.65,0),{ao:y}); P_(rbox(0.75,0.42,0.04,0.02,1),0xd3d8dd,local(M,0,1.25,0.03)); for(let i=0;i<3;i++) P_(U1(),0x9aa1a8,local(M,0,1.36-i*0.11,0.055,0,0.56,0.025,0.01)); addCol({t:'c',x:o.x,z:o.z,r:0.3}); };
// リュウの荷車(白い荷台・軸のない わっかの車輪二つ・内がわに青白い光の輪・白い箱と灰色の袋・緑のロープ・引き手の棒)。{t:'ringcart',x,z,rot,empty}
OB.ringcart=(o)=>{ const y=G(o.x,o.z), rot=(o.rot||0)*DEG, M=T(o.x,y,o.z,rot), TOR=cached('c24wh',()=>new THREE.TorusGeometry(0.72,0.1,8,28)), TG=cached('c24whg',()=>new THREE.TorusGeometry(0.6,0.03,6,28));
  P_(rbox(1.5,0.5,2.3,0.14,2),0xf3f3f0,local(M,0,0.85,0),{ao:y,aoH:0.8}); P_(rbox(1.56,0.1,2.36,0.04,1),0xcfd3d6,local(M,0,0.6,0));
  for(const s of [-1,1]){ P_(TOR,0xeceeee,local(M,s*0.9,0.82,0.1,Math.PI/2)); CUR.B.add(TG,MAT.glow,local(M,s*0.9,0.82,0.1,Math.PI/2),{col:0xa9ecff,shadow:false}); P_(rbox(0.16,0.5,0.9,0.06,1),0xdfe2e4,local(M,s*0.78,0.5,0.1)); }
  if(!o.empty){ P_(rbox(1.2,0.5,0.9,0.08,1),0xfafaf8,local(M,0,1.36,-0.55)); P_(rbox(1.0,0.4,0.8,0.08,1),0xf0f1f0,local(M,0.05,1.8,-0.55)); CUR.B.add(U1(),MAT.glow,local(M,-0.35,1.36,-0.09,0,0.14,0.06,0.02),{col:C24.blue,shadow:false});
    P_(blob(2,0.18,10,7),0x5b5f66,local(M,0,1.38,0.55,0,0.62,0.3,0.5)); P_(blob(5,0.18,10,7),0x666a72,local(M,0.1,1.78,0.5,0.4,0.52,0.26,0.44));
    for(const zz of [-0.55,0.5]){ P_(U1(),0x4f8a3c,local(M,0,1.62,zz,0,1.36,0.035,0.035)); for(const s of [-1,1]) P_(U1(),0x4f8a3c,local(M,s*0.68,1.3,zz,0,0.035,0.7,0.035)); } }
  P_(cyl(0.035,0.035,1.5,6),0xc9cdd1,local(M,0,0.7,1.85,0,1,1,1,Math.PI/2-0.28,0)); P_(U1(),0xc9cdd1,local(M,0,0.5,2.55,0,0.5,0.05,0.05));
  addCol({t:'b',x:o.x,z:o.z,hw:1.15,hd:1.5,rot,top:y+2.1}); };
// 大きなシダ。{t:'fern',x,z,s}
OB.fern=(o)=>{ const R=rng(((o.x*31+o.z*13)|0)+761), s=(o.s||1)*(0.8+R()*0.5), y=G(o.x,o.z)-0.03, M=T(o.x,y,o.z,R()*6.28,s), n=IS_MOBILE?6:8; _v.set(0,0.6,0).applyMatrix4(M); const nc=[_v.x,_v.y,_v.z,1.4];
  for(let i=0;i<n;i++){ const a=i/n*6.283+R()*0.4, tl=0.5+R()*0.35, c=c24(C24.fern,R); P_(rbox(0.34,0.03,1.5,0.015,1),c,MM(M,T(Math.sin(a)*0.62,0.42+tl*0.2,Math.cos(a)*0.62,a,1,1,1,-tl,0)),{leaf:1,sway:0.45,nc}); P_(rbox(0.2,0.03,0.7,0.015,1),c,MM(M,T(Math.sin(a)*1.4,0.3+tl*0.3,Math.cos(a)*1.4,a,1,1,1,0.25,0)),{leaf:1,sway:0.6,nc}); } };
// 秘境の高い広葉の木(幹は灰色・葉は にぶい黄緑の大きなかたまり)。{t:'jtree',x,z,s,claw,gouge,dark}  claw=大人の頭より高い所に爪あと・gouge=根もとが角でえぐれている
OB.jtree=(o)=>{ const R=rng(((o.x*19+o.z*37)|0)+773), s=(o.s||1)*(0.85+R()*0.35), y=G(o.x,o.z)-0.1, ry=R()*6.28, M=T(o.x,y,o.z,ry,s), H=4.8+R()*1.8, bk=c24(C24.bark,R), LF=o.dark?C24.leafD:C24.leaf;
  P_(cyl(0.24,0.42,H,9,3),bk,MM(M,T(0,H/2,0,0,1,1,1,(R()-0.5)*0.08,(R()-0.5)*0.08)),{ao:y,aoH:1.5,vary:0.08}); for(let i=0;i<4;i++){ const a=i/4*6.28+R(); P_(cyl(0.08,0.3,1.4,6),bk,MM(M,T(Math.cos(a)*0.5,0.5,Math.sin(a)*0.5,-a,1,1,1,0,-0.45)),{vary:0.08}); }
  _v.set(0,H+0.5,0).applyMatrix4(M); const nc=[_v.x,_v.y,_v.z,1.2]; const nb=IS_MOBILE?4:6;
  for(let i=0;i<nb;i++){ const a=i/nb*6.28+R(), rr=i?1.1+R()*0.8:0, r=1.45+R()*0.7; P_(blob(i+((o.x*3)|0),0.3,10,7),c24(LF,R,0.92+R()*0.2),MM(M,T(Math.cos(a)*rr,H+(i?R()*0.8-0.3:0.7),Math.sin(a)*rr,R()*6,r,r*0.62,r)),{leaf:1,sway:0.3,nc}); }
  for(let i=0;i<3;i++){ const a=i/3*6.28+R(), hy=H*0.55+R()*H*0.25; P_(cyl(0.06,0.14,2.6,5),bk,MM(M,T(Math.cos(a)*1.0,hy,Math.sin(a)*1.0,-a,1,1,1,0,Math.PI/2-0.5))); }
  if(o.claw){ const a=(o.claw===true?0:o.claw*DEG)-ry; for(let i=0;i<4;i++) P_(U1(),0x8a3f2c,MM(M,T(Math.sin(a)*0.43+Math.cos(a)*(i-1.5)*0.13,(2.25+i*0.03)/s,Math.cos(a)*0.43-Math.sin(a)*(i-1.5)*0.13,a,0.05,0.75/s,0.06,0,0.22))); }
  if(o.gouge){ const a=(o.gouge===true?0:o.gouge*DEG)-ry; P_(blob(4,0.3,8,6),0xd9c8a4,MM(M,T(Math.sin(a)*0.42,0.75/s,Math.cos(a)*0.42,a,0.3,0.34/s,0.14))); P_(blob(6,0.3,8,6),0xc4b08a,MM(M,T(Math.sin(a)*0.44,0.55/s,Math.cos(a)*0.44,a,0.2,0.2/s,0.1))); }
  addCol({t:'c',x:o.x,z:o.z,r:0.5*s,top:y+H*s,tree:1,cr:2.0*s}); };
// 木生シダ(幹の上にシダの葉)。{t:'treefern',x,z,s}
OB.treefern=(o)=>{ const R=rng(((o.x*29+o.z*11)|0)+787), s=(o.s||1)*(0.85+R()*0.3), y=G(o.x,o.z)-0.05, M=T(o.x,y,o.z,R()*6.28,s), H=2.6+R()*1.6; P_(cyl(0.16,0.22,H,7,2),0x5f4a3a,MM(M,T(0,H/2,0)),{ao:y,vary:0.1});
  _v.set(0,H,0).applyMatrix4(M); const nc=[_v.x,_v.y,_v.z,1.5], n=IS_MOBILE?7:9; for(let i=0;i<n;i++){ const a=i/n*6.283+R()*0.3, tl=0.3+R()*0.4; P_(rbox(0.4,0.04,2.4,0.02,1),c24(C24.fern,R),MM(M,T(Math.sin(a)*1.05,H+0.15-tl*0.5,Math.cos(a)*1.05,a,1,1,1,tl-0.75,0)),{leaf:1,sway:0.5,nc}); }
  addCol({t:'c',x:o.x,z:o.z,r:0.28*s,top:y+H*s,tree:1,cr:1.6*s}); };
// 苔の大きな岩。{t:'boulder',x,z,r,hk,dark,moss,flat}  flat=上が平らな一枚岩(6話 草原のまん中の大岩)
OB.boulder=(o)=>{ const R=rng(((o.x*23+o.z*41)|0)+797), r=o.r||1.6, hk=o.hk||0.7, y=G(o.x,o.z), CL=o.dark?C24.rockB:(o.cols||C24.rockW), ry=R()*6.28;
  if(o.flat){ const H=o.h||3.4; P_(cyl(0.94,1.06,1,11,2),c24(CL,R),T(o.x,y+H/2-0.2,o.z,ry,r,H+0.4,r*0.82),{vary:0.07,ao:y,aoH:1.6}); for(let i=0;i<7;i++){ const a=i/7*6.28+R(), s=r*(0.3+R()*0.2); P_(blob(i,0.35,9,7),c24(CL,R,0.92),T(o.x+Math.cos(a+ry)*r*0.95,y+s*0.4,o.z+Math.sin(a+ry)*r*0.78,R()*6,s,s*(0.8+R()*0.8),s),{vary:0.1,ao:y}); } addCol({t:'c',x:o.x,z:o.z,r:r*0.98,top:y+H}); addCol({t:'c',x:o.x+Math.cos(ry)*r*0.3,z:o.z-Math.sin(ry)*r*0.3,r:r*0.9,top:y+H}); return; }
  P_(blob(((o.x*3+o.z)|0),0.36,12,9),c24(CL,R),T(o.x,y+r*hk*0.38,o.z,ry,r,r*hk,r*(0.8+R()*0.3)),{vary:0.1,ao:y,aoH:r*0.5}); if(r>1.2) P_(blob(((o.x+o.z*5)|0)+2,0.36,10,7),c24(CL,R,0.93),T(o.x+Math.cos(ry)*r*0.75,y+r*0.2,o.z+Math.sin(ry)*r*0.6,R()*6,r*0.5,r*0.42,r*0.55),{vary:0.1,ao:y});
  if(o.moss!==0){ const n=Math.round(2+r*2); for(let i=0;i<n;i++){ const a=R()*6.28, d=R()*r*0.55, s=r*(0.22+R()*0.2); P_(blob(i+3,0.3,8,6),c24(C24.moss,R),T(o.x+Math.cos(a)*d,y+r*hk*(1.1-0.5*(d/r)),o.z+Math.sin(a)*d,R()*6,s,s*0.3,s),{vary:0.05}); } }
  if(o.ferns) for(let i=0;i<o.ferns;i++){ const a=R()*6.28; OB.fern({x:o.x+Math.cos(a)*(r+0.5),z:o.z+Math.sin(a)*(r+0.5),s:0.7}); }
  addCol({t:'c',x:o.x,z:o.z,r:r*0.92,top:y+r*hk*1.3}); };
// 河原の白い丸い石(大小を混ぜる・等間隔にしない)。{t:'pebbles',x,z,rx,rz,n,seed,big}  水の中の石は底に置く
OB.pebbles=(o)=>{ const R=rng((o.seed||0)*131+((o.x*7+o.z*3)|0)+809), n=o.n||40; for(let i=0;i<n;i++){ const a=R()*6.283, rr=Math.sqrt(R()), x=o.x+Math.cos(a)*rr*o.rx, z=o.z+Math.sin(a)*rr*(o.rz||o.rx), g=G(x,z); if(g<-0.75) continue; const q=R(), s=q<0.62?0.12+R()*0.14:(q<0.92?0.26+R()*0.2:(o.big||0.55)+R()*0.3);
    P_(blob(i,0.22,8,6),c24(C24.rockW,R,g<0.05?0.82:1),T(x,g+s*0.22,z,R()*6,s,s*(0.45+R()*0.2),s*(0.75+R()*0.4)),{vary:0.07,shadow:s>0.3}); if(s>0.62&&g>0.2){ addCol({t:'c',x,z,r:s*0.8}); if(R()<0.6) P_(blob(i+2,0.3,7,5),c24(C24.moss,R),T(x,g+s*0.5,z,R()*6,s*0.5,s*0.14,s*0.5)); } } };
// 水ぎわの黒い泥(水たまりと草の株)。{t:'mud',x,z,rx,rz}
OB.mud=(o)=>{ const R=rng(((o.x*11+o.z*17)|0)+811), rx=o.rx||4, rz=o.rz||3; for(let i=0;i<9;i++){ const a=R()*6.28, d=i?Math.sqrt(R())*0.6:0, x=o.x+Math.cos(a)*d*rx, z=o.z+Math.sin(a)*d*rz, s=i?0.35+R()*0.3:0.75; P_(cyl(1,1,0.06,18),c24(C24.mud,R),T(x,G(x,z)+0.03+i*0.004,z,R()*6,rx*s,1,rz*s),{shadow:false,vary:0.04}); }
  for(let i=0;i<4;i++){ const a=R()*6.28, d=R()*0.5, x=o.x+Math.cos(a)*d*rx, z=o.z+Math.sin(a)*d*rz; P_(cyl(1,1,0.02,14),0x55677a,T(x,G(x,z)+0.085,z,R()*6,0.5+R()*0.5,1,0.3+R()*0.3),{shadow:false}); }
  for(let i=0;i<6;i++){ const a=R()*6.28, x=o.x+Math.cos(a)*rx*0.95, z=o.z+Math.sin(a)*rz*0.95; for(let q=0;q<3;q++) P_(blob(q+i,0.3,6,5),c24(C24.fern,R),T(x+(R()-0.5)*0.3,G(x,z)+0.3,z+(R()-0.5)*0.3,R()*6,0.08,0.34+R()*0.2,0.08),{leaf:1,sway:0.5}); } };
// 足あと・車輪のあと・すべりあと。{t:'tracks',pts,kind:'foot3'|'wheel'|'slide',step,size}  foot3=三本指の大きな足あと(長さ=リュウの背丈 1.8m・一歩はヤマトの五歩)
OB.tracks=(o)=>{ const R=rng(((o.pts[0][0]*7+o.pts[0][1]*5)|0)+821), kind=o.kind||'foot3', sz=o.size||1.8, dk=0x5b3f33, dk2=0x4a3229; let side=1;
  for(let k=0;k<o.pts.length-1;k++){ const [ax,az]=o.pts[k],[bx,bz]=o.pts[k+1], L=Math.hypot(bx-ax,bz-az), ry=Math.atan2(bx-ax,bz-az), px=Math.cos(ry), pz=-Math.sin(ry);
    if(kind==='foot3'){ const st=o.step||3.6, n=Math.max(1,Math.round(L/st)); for(let i=0;i<n;i++){ const t=(i+0.5)/n, x=lerp(ax,bx,t)+px*side*sz*0.45, z=lerp(az,bz,t)+pz*side*sz*0.45, y=G(x,z)+0.035, M=T(x,y,z,ry+(R()-0.5)*0.15); side=-side;
        P_(cyl(1,1,0.05,12),dk,local(M,0,0,-sz*0.14,0,sz*0.26,1,sz*0.3),{shadow:false}); for(const q of [-1,0,1]) P_(cyl(1,1,0.05,10),q?dk:dk2,local(M,q*sz*0.2,0.004,sz*0.2+(q?0:sz*0.06),q*0.4,sz*0.085,1,sz*0.24),{shadow:false}); } }
    else if(kind==='wheel'){ const n=Math.max(1,Math.ceil(L/3)); for(let i=0;i<n;i++){ const t=(i+0.5)/n, x=lerp(ax,bx,t), z=lerp(az,bz,t); for(const s of [-1,1]) P_(U1(),dk2,T(x+px*s*1.1,G(x+px*s*1.1,z+pz*s*1.1)+0.03,z+pz*s*1.1,ry,0.5,0.05,L/n+0.05),{shadow:false}); } }
    else { const n=Math.max(1,Math.ceil(L/2)); for(let i=0;i<n;i++){ const t=(i+0.5)/n, x=lerp(ax,bx,t), z=lerp(az,bz,t); P_(cyl(1,1,0.05,12),i%2?dk:dk2,T(x,G(x,z)+0.04,z,ry,sz*0.34,1,L/n*0.62),{shadow:false}); } P_(blob(5,0.3,9,6),0x6a5038,T(bx,G(bx,bz)+0.02,bz,ry,sz*0.75,0.12,sz*0.45),{vary:0.08}); }   /* すべった先の土の盛りあがり(低く・地面の色に近く。高いと岩に見えた) */ } };
// 焼け跡の黒い帯(平らな黒い灰の地面・ふちは うす茶の草とまじる)。{t:'ashband',pts,w,smoke}
OB.ashband=(o)=>{ const R=rng(((o.pts[0][0]*3+o.pts[0][1]*11)|0)+823), w=o.w||7;
  for(let k=0;k<o.pts.length-1;k++){ const [ax,az]=o.pts[k],[bx,bz]=o.pts[k+1], L=Math.hypot(bx-ax,bz-az), ry=Math.atan2(bx-ax,bz-az), px=Math.cos(ry), pz=-Math.sin(ry), n=Math.max(1,Math.ceil(L/1.5));
    for(let i=0;i<n;i++){ const t=(i+0.5)/n, x=lerp(ax,bx,t), z=lerp(az,bz,t); for(let q=0;q<6;q++){ const u=(q+0.5)/6-0.5, xx=x+px*u*w, zz=z+pz*u*w; P_(U1(),c24(C24.ash,R),T(xx+(R()-0.5)*0.3,G(xx,zz)+0.04+R()*0.01,zz+(R()-0.5)*0.3,ry+(R()-0.5)*0.6,w/6*(1.0+R()*0.4),0.05,L/n*(0.9+R()*0.4)),{shadow:false}); }
      /* 2026-12-15 黒い一色の四角の並びに見えた → 色をこげ茶の灰色に・ます目をずらし、白っぽい灰のまだらと、焼け残りの短い茎を散らす */
      for(let q=0;q<2;q++){ if(R()<0.5) continue; const u=(R()-0.5)*0.8*w, xx=x+px*u, zz=z+pz*u, r=0.2+R()*0.3; P_(cyl(1,1,0.04,9),c24(C24.ashL,R),T(xx,G(xx,zz)+0.07,zz,R()*6,r,1,r*(0.5+R()*0.6)),{shadow:false}); }
      for(let q=0;q<5;q++){ const u=(R()-0.5)*0.9*w, xx=x+px*u+(R()-0.5)*0.8, zz=z+pz*u+(R()-0.5)*0.8; P_(cyl(0.012,0.02,1,4),0x1a1816,T(xx,G(xx,zz)+0.08,zz,R()*6,1,0.1+R()*0.18,1),{shadow:false}); }
      for(const s of [-1,1]){ if(R()<0.75){ const e=w/2+R()*0.5, xx=x+px*s*e, zz=z+pz*s*e, r=0.5+R()*0.6; P_(cyl(1,1,0.05,10),c24(C24.ash,R),T(xx,G(xx,zz)+0.04,zz,R()*6,r,1,r*(0.6+R()*0.5)),{shadow:false}); }
        if(R()<0.3){ const e=w/2+0.5+R()*0.6, xx=x+px*s*e, zz=z+pz*s*e; for(let q=0;q<3;q++) P_(blob(q,0.3,6,5),0xb9a468,T(xx+(R()-0.5)*0.3,G(xx,zz)+0.25,zz+(R()-0.5)*0.3,R()*6,0.07,0.3+R()*0.15,0.07),{leaf:1,sway:0.5}); } } } }
  if(o.smoke){ const [sx,sz]=o.smoke, y=G(sx,sz); for(let i=0;i<5;i++) CUR.B.add(sph(1,8,6),MAT.holo,T(sx+i*0.25,y+0.6+i*0.7,sz,0,0.25+i*0.1,0.45,0.25+i*0.1),{col:0x9aa0a6,shadow:false}); } };
// たき火のあと(石の囲いと白い灰)。{t:'campfire',x,z,lit}
OB.campfire=(o)=>{ const R=rng(((o.x*5+o.z*9)|0)+827), y=G(o.x,o.z); P_(cyl(0.6,0.62,0.06,14),0xe6e3de,T(o.x,y+0.04,o.z),{shadow:false}); P_(cyl(0.3,0.32,0.08,10),0x3a3836,T(o.x,y+0.06,o.z),{shadow:false});
  for(let i=0;i<9;i++){ const a=i/9*6.28+R()*0.2, s=0.2+R()*0.1; P_(blob(i,0.25,8,6),c24(C24.rockW,R,0.85),T(o.x+Math.cos(a)*0.72,y+s*0.4,o.z+Math.sin(a)*0.72,R()*6,s,s*0.7,s),{vary:0.08}); }
  if(o.lit){ CUR.B.add(sph(1,8,6),MAT.glow,T(o.x,y+0.3,o.z,0,0.22,0.36,0.22),{col:0xffb45a,shadow:false}); CUR.B.add(sph(1,8,6),MAT.holo,T(o.x,y+0.4,o.z,0,0.55,0.7,0.55),{col:0xff9a40,shadow:false}); } addCol({t:'c',x:o.x,z:o.z,r:0.8}); };
// 倒れた木・折れた若い木。{t:'log',x,z,rot,L}／{t:'sapling',x,z,rot}
OB.log=(o)=>{ const y=G(o.x,o.z), rot=(o.rot||0)*DEG, L=o.L||5, M=T(o.x,y,o.z,rot); P_(cyl(0.3,0.36,1,9),0x7d756c,local(M,0,0.32,0,0,1,L,1,0,Math.PI/2),{vary:0.08,ao:y}); for(let i=0;i<4;i++) P_(blob(i,0.3,8,6),c24(C24.moss,rng(i+((o.x*3)|0))),local(M,-L/2+0.6+i*L/4.5,0.62,0,0,0.5,0.1,0.26)); addCol({t:'b',x:o.x,z:o.z,hw:L/2,hd:0.4,rot,top:y+0.8}); };
OB.sapling=(o)=>{ const y=G(o.x,o.z), rot=(o.rot||0)*DEG, M=T(o.x,y,o.z,rot), R=rng(((o.x+o.z)|0)+829); P_(cyl(0.09,0.12,0.9,7),0x9a8f80,local(M,0,0.45,0),{ao:y}); P_(cyl(0.02,0.1,0.3,5),0xd9c8a4,local(M,0.03,0.98,0)); P_(cyl(0.06,0.09,3.2,6),0x9a8f80,local(M,1.6,0.25,0.2,0,1,1,1,0,Math.PI/2-0.1)); for(let i=0;i<4;i++) P_(blob(i,0.3,8,6),c24(C24.leaf,R),local(M,2.6+R()*0.9,0.4,0.2+(R()-0.5)*1.0,R()*6,0.55,0.3,0.5),{leaf:1,sway:0.2}); addCol({t:'c',x:o.x,z:o.z,r:0.25}); };
// 崖の上の、岩の色に塗った金属の箱(合わせ目と青い灯)。{t:'hidebox',x,z,rot}
OB.hidebox=(o)=>{ const R=rng(((o.x*3+o.z*7)|0)+839), y=G(o.x,o.z), M=T(o.x,y,o.z,(o.rot||0)*DEG+R()*0.5), w=1.2+R()*0.5; P_(rbox(1,1,1,0.18,2),c24(C24.rockW,R,0.82),local(M,0,0.4,0,0,w,0.8,0.9),{vary:0.14,ao:y}); P_(U1(),0x77727f,local(M,0,0.5,0.455,0,w*0.8,0.02,0.01)); CUR.B.add(U1(),MAT.glow,local(M,w*0.3,0.62,0.46,0,0.06,0.06,0.02),{col:C24.blue,shadow:false}); addCol({t:'c',x:o.x,z:o.z,r:0.8}); };
// 木と木のあいだに張った銀色の網(通れない)。{t:'net',pts,h}
OB.net=(o)=>{ const [a,b]=o.pts, L=Math.hypot(b[0]-a[0],b[1]-a[1]), ry=Math.atan2(-(b[1]-a[1]),b[0]-a[0]), h=o.h||3.2, cx=(a[0]+b[0])/2, cz=(a[1]+b[1])/2, y=Math.min(G(a[0],a[1]),G(b[0],b[1])), M=T(cx,y,cz,ry);
  for(let i=0;i<=Math.round(L/0.6);i++) P_(U1(),0xcfd6dc,local(M,-L/2+i*0.6,h/2+0.1,0,0,0.025,h,0.025),{shadow:false}); for(let j=0;j<=Math.round(h/0.5);j++) P_(U1(),0xcfd6dc,local(M,0,0.1+j*0.5,0,0,L,0.025,0.025),{shadow:false}); for(const s of [-1,1]) P_(cyl(0.05,0.05,h+0.4,6),0xaeb6bd,local(M,s*L/2,h/2+0.1,0)); addCol({t:'b',x:cx,z:cz,hw:L/2+0.2,hd:0.5,rot:ry,top:y+h}); };
// 村の石の水場(古い大きな石をくりぬいた ひざの高さの長い水槽・水の出る口は細い白い管と青い灯)。{t:'trough',x,z,rot}
OB.trough=(o)=>{ const y=G(o.x,o.z), rot=(o.rot||0)*DEG, M=T(o.x,y,o.z,rot), R=rng(((o.x*7+o.z)|0)+853); P_(rbox(4.0,0.6,1.5,0.14,2),c24(C24.stone,R),local(M,0,0.3,0),{vary:0.1,ao:y}); P_(U1(),c24(C24.stoneD,R),local(M,0,0.56,0,0,3.5,0.1,1.05)); CUR.B.add(U1(),MAT.win,local(M,0,0.585,0,0,3.44,0.06,1.0),{col:0x5f9fc0,shadow:false});
  P_(rbox(5.6,0.1,3.0,0.04,1),c24(C24.stone,R,1.06),local(M,0,0.03,0),{vary:0.08,shadow:false}); P_(cyl(0.035,0.035,1.1,6),0xf2f3f5,local(M,-1.85,0.55,-0.6)); P_(cyl(0.035,0.035,0.5,6),0xf2f3f5,local(M,-1.85,1.08,-0.38,0,1,1,1,Math.PI/2,0)); CUR.B.add(U1(),MAT.glow,local(M,-1.85,0.9,-0.56,0,0.07,0.07,0.03),{col:C24.blue,shadow:false}); addCol({t:'b',x:o.x,z:o.z,hw:2.1,hd:0.85,rot,top:y+0.7}); };
// 会社の四本足のロボット(腰の高さの白い胴)。{t:'qbot',x,z,rot,carry}
OB.qbot=(o)=>{ const y=G(o.x,o.z), rot=(o.rot||0)*DEG, M=T(o.x,y,o.z,rot); P_(rbox(0.6,0.4,1.15,0.14,2),0xf4f5f6,local(M,0,0.82,0),{ao:y,aoH:0.8}); for(const sx of [-1,1]) for(const sz of [-1,1]){ P_(U1(),0xdfe2e5,local(M,sx*0.3,0.62,sz*0.42,0,0.09,0.42,0.09,sz*0.3,0)); P_(U1(),0xc9cdd1,local(M,sx*0.3,0.22,sz*0.5,0,0.07,0.44,0.07,-sz*0.25,0)); }
  CUR.B.add(U1(),MAT.glow,local(M,0,0.86,0.58,0,0.3,0.06,0.02),{col:C24.blue,shadow:false}); if(o.carry){ P_(U1(),0xf2f3f5,local(M,0,1.1,0,0,0.07,0.07,2.0)); } addCol({t:'c',x:o.x,z:o.z,r:0.55}); };
// 鉱山の口(山の斜面の石の枠・中は暗い・白い柵で閉じてある)。{t:'adit',x,z,rot}
OB.adit=(o)=>{ const y=G(o.x,o.z), rot=(o.rot||0)*DEG, M=T(o.x,y,o.z,rot), R=rng(((o.x*9+o.z*5)|0)+857); for(const s of [-1,1]) for(let i=0;i<4;i++) P_(rbox(1,1,1,0.08,1),c24(C24.stone,R),local(M,s*1.75,0.4+i*0.75,0,0,0.9,0.78,1.4),{vary:0.1,ao:y});
  for(let i=0;i<5;i++){ const a=(i+0.5)/5*Math.PI; P_(rbox(1,1,1,0.08,1),c24(C24.stone,R),local(M,-Math.cos(a)*1.75,3.0+Math.sin(a)*1.2,0,0,1.05,0.8,1.4,0,-(a-Math.PI/2)),{vary:0.1}); }
  P_(U1(),0x15141a,local(M,0,1.7,-0.3,0,3.0,3.6,0.6),{shadow:false}); P_(blob(3,0.3,10,7),c24(C24.stone,R,0.9),local(M,0,2.2,-2.6,0,4.5,3.6,2.6),{vary:0.1}); for(let i=0;i<5;i++) P_(U1(),0xf2f3f5,local(M,-1.1+i*0.55,1.0,0.5,0,0.06,2.0,0.06)); for(const yy of [0.7,1.5]) CUR.B.add(U1(),MAT.glow,local(M,0,yy,0.5,0,2.4,0.04,0.04),{col:C24.band,shadow:false});
  addCol({t:'b',x:o.x,z:o.z,hw:2.6,hd:1.4,rot,top:y+4}); };
// 腰かけ(白い曲面の長いす)。{t:'wbench',x,z,rot}
OB.wbench=(o)=>{ const y=G(o.x,o.z), rot=(o.rot||0)*DEG, M=T(o.x,y,o.z,rot); P_(rbox(1.9,0.14,0.55,0.07,2),0xf6f5f1,local(M,0,0.46,0),{ao:y,aoH:0.5}); for(const s of [-1,1]) P_(rbox(0.16,0.42,0.5,0.07,1),0xecebe6,local(M,s*0.75,0.22,0)); P_(rbox(1.9,0.5,0.1,0.05,1),0xf6f5f1,local(M,0,0.8,-0.26,0,1,1,1,-0.15,0)); addCol({t:'b',x:o.x,z:o.z,hw:1.0,hd:0.35,rot,top:y+0.9}); };
// 物干しの棒と洗濯物(鉱山の村)。{t:'washline',pts}
OB.washline=(o)=>{ const [a,b]=o.pts, L=Math.hypot(b[0]-a[0],b[1]-a[1]), ry=Math.atan2(-(b[1]-a[1]),b[0]-a[0]), cx=(a[0]+b[0])/2, cz=(a[1]+b[1])/2, y=Math.max(G(a[0],a[1]),G(b[0],b[1])), M=T(cx,y,cz,ry), R=rng(((cx*5+cz)|0)+859); for(const s of [-1,1]){ P_(U1(),0xf2f3f5,local(M,s*L/2,0.95,0,0,0.06,1.9,0.06)); addCol({t:'c',x:s<0?a[0]:b[0],z:s<0?a[1]:b[1],r:0.15}); } P_(U1(),0xf2f3f5,local(M,0,1.85,0,0,L,0.04,0.04)); const n=Math.round(L/0.8); for(let i=0;i<n;i++){ if(R()<0.3) continue; P_(U1(),c24(['#eef0f2','#cfe0ea','#e9dcc8','#d9e6d2'],R),local(M,-L/2+0.5+i*(L-1)/n,1.45,0,0,0.5+R()*0.2,0.7+R()*0.2,0.03),{sway:0.3}); } };
// 水場の飛び石(大きな平たい石)。{t:'stepstones',pts,r}  地形の細い浅瀬(terrain.pads の road)の上に並べる
OB.stepstones=(o)=>{ const R=rng(((o.pts[0][0]*7+o.pts[0][1])|0)+863), r=o.r||0.95; for(let k=0;k<o.pts.length-1;k++){ const [ax,az]=o.pts[k],[bx,bz]=o.pts[k+1], L=Math.hypot(bx-ax,bz-az), n=Math.max(1,Math.round(L/(r*1.75))); for(let i=0;i<n;i++){ const t=(i+0.5)/n, x=lerp(ax,bx,t)+(R()-0.5)*0.3, z=lerp(az,bz,t)+(R()-0.5)*0.2, s=r*(0.85+R()*0.3); P_(blob(i,0.16,12,7),c24(C24.rockW,R,0.95),T(x,G(x,z)-0.12,z,R()*6,s,0.2,s*(0.8+R()*0.3)),{vary:0.06,shadow:false}); } } };
// 古い石の塔(屋敷のわき。石は何百年も前の物・てっぺんに うすい灰色の板の屋根と光の帯)。{t:'stower',x,z,r,h}
OB.stower=(o)=>{ const R=rng(((o.x*13+o.z*31)|0)+881), y=G(o.x,o.z), r=o.r||2.3, h=o.h||10, n=Math.round(h/0.8);
  for(let i=0;i<n;i++){ const k=1-i/n*0.12; P_(cyl(r*k*0.99,r*k,h/n+0.02,14),c24(C24.stone,R,0.9+R()*0.2),T(o.x,y-0.4+(i+0.5)*h/n,o.z,i*0.37),{vary:0.1,ao:i<3?y:undefined,aoH:2}); }
  P_(cyl(r*0.9+0.5,r*0.9+0.5,0.16,18),C24.roof,T(o.x,y+h-0.3,o.z)); CUR.B.add(cached('c24st'+r.toFixed(1),()=>new THREE.TorusGeometry(r*0.9+0.1,0.05,6,28)),MAT.glow,T(o.x,y+h-0.5,o.z,0,1,1,1,Math.PI/2),{col:C24.band,shadow:false});
  for(let i=0;i<4;i++){ const a=i*1.571+0.6, yy=y+h*(0.42+0.13*i); P_(U1(),0x23252b,T(o.x+Math.sin(a)*r*0.93,yy,o.z+Math.cos(a)*r*0.93,a,0.5,0.9,0.16),{shadow:false}); }
  P_(rbox(1.3,2.1,0.2,0.04,1),0x3c4048,T(o.x,y+1.0,o.z+r*0.98)); for(let i=0;i<7;i++){ const a=R()*6.28, s=0.25+R()*0.25; P_(blob(i,0.28,8,6),c24(C24.fern,R),T(o.x+Math.sin(a)*r,y+R()*h*0.5,o.z+Math.cos(a)*r,a,s*1.5,s,s*0.5),{leaf:1,sway:0.2}); }
  addCol({t:'c',x:o.x,z:o.z,r:r+0.15,top:y+h}); };
// 古い木の桟橋(色のぬけた板・くい・片がわだけ残った低い手すり)。{t:'oldpier',x0,z0,x1,z1,w,h}  下に細い地形(terrain.pads の rect)を敷くと歩ける
OB.oldpier=(o)=>{ const R=rng(((o.x0*7+o.z0*3)|0)+883), dx=o.x1-o.x0, dz=o.z1-o.z0, L=Math.hypot(dx,dz), ry=Math.atan2(dx,dz), w=o.w||2.6, h=o.h, n=Math.round(L/0.42), px=Math.cos(ry), pz=-Math.sin(ry), WD=['#9a8f80','#a3988a','#8c8173','#ada294','#958a7b'];
  for(let i=0;i<n;i++){ if(i>3&&R()<0.05) continue; const t=(i+0.5)/n; P_(U1(),c24(WD,R,0.9+R()*0.2),T(o.x0+dx*t,h+0.06,o.z0+dz*t,ry+(R()-0.5)*0.05,w+R()*0.2,0.08,L/n-0.04),{vary:0.06}); }
  for(const s of [-1,1]){ P_(U1(),0x7d7366,T(o.x0+dx/2+px*s*(w/2-0.2),h-0.06,o.z0+dz/2+pz*s*(w/2-0.2),ry,0.14,0.16,L)); const m=Math.max(2,Math.round(L/2.6)); for(let i=0;i<=m;i++){ const t=i/m, x=o.x0+dx*t+px*s*(w/2-0.05), z=o.z0+dz*t+pz*s*(w/2-0.05), top=(s>0&&i%3!==2)?0.9:0.25; P_(cyl(0.1,0.12,3.4+top,7),0x7d7366,T(x,h-1.7+top/2,z),{vary:0.08}); }
    if(s>0) P_(U1(),0x8c8173,T(o.x0+dx*0.36+px*s*(w/2-0.05),h+0.8,o.z0+dz*0.36+pz*s*(w/2-0.05),ry,0.07,0.07,L*0.66)); }
  P_(cyl(0.16,0.18,0.9,8),0x6f665b,T(o.x1-px*(w/2-0.3),h+0.45,o.z1-pz*(w/2-0.3))); };
// 草が丸く押しつぶされた空き地(寝床のあと)。{t:'nest',x,z,r}
OB.nest=(o)=>{ const R=rng(((o.x*3+o.z*13)|0)+877), r=o.r||4; for(let i=0;i<26;i++){ const a=i/26*6.283+R()*0.2, rr=r*(0.5+R()*0.5); P_(rbox(0.16,0.03,1.3,0.012,1),c24(['#b9b26a','#a9a85e','#c4bb74'],R),T(o.x+Math.cos(a)*rr,G(o.x+Math.cos(a)*rr,o.z+Math.sin(a)*rr)+0.05,o.z+Math.sin(a)*rr,-a+0.4,1,1,1),{shadow:false}); } };
// 石の陣の柱(大人の背より高い・太さも高さも同じ)。{t:'stonecol',x,z,r,h}／柱の根もとをつなぐ細いみぞ。{t:'groove',x0,z0,x1,z1}
OB.stonecol=(o)=>{ const R=rng(((o.x*17+o.z*29)|0)+911), y=G(o.x,o.z), r=o.r||0.75, h=o.h||3.6; P_(cyl(r*1.16,r*1.2,0.24,16),c24(C24.stoneD,R),T(o.x,y+0.1,o.z),{vary:0.06}); P_(cyl(r*0.94,r,h,16),c24(C24.stone,R),T(o.x,y+h/2,o.z,R()*6),{vary:0.1,ao:y,aoH:1.6}); P_(cyl(r*1.1,r*1.04,0.3,16),c24(C24.stone,R,1.05),T(o.x,y+h+0.1,o.z),{vary:0.06}); for(let i=0;i<2;i++){ const a=R()*6.28; P_(blob(i,0.3,8,6),c24(C24.moss,R),T(o.x+Math.sin(a)*r*0.9,y+0.2+R()*0.5,o.z+Math.cos(a)*r*0.9,a,0.34,0.22,0.12)); } addCol({t:'c',x:o.x,z:o.z,r:r+0.08,top:y+h}); };
OB.groove=(o)=>{ const dx=o.x1-o.x0, dz=o.z1-o.z0, L=Math.hypot(dx,dz), ry=Math.atan2(dx,dz), n=Math.ceil(L/3); for(let i=0;i<n;i++){ const t=(i+0.5)/n, x=o.x0+dx*t, z=o.z0+dz*t; P_(U1(),0x5a5560,T(x,G(x,z)+0.02,z,ry,0.16,0.04,L/n),{shadow:false}); } };
// 古いつり橋(細い板・両側の綱・両岸の杭)。地形の bridges(kind:'pier') と同じ矩形に置く。{t:'ropebridge',x0,x1,z0,z1,h}
OB.ropebridge=(o)=>{ const R=rng(919), w=o.x1-o.x0, L=o.z1-o.z0, cx=(o.x0+o.x1)/2, n=Math.round(L/0.46), WD=['#8f8476','#9a8f80','#83786a','#a3988a']; for(let i=0;i<n;i++) P_(U1(),c24(WD,R,0.9+R()*0.2),T(cx,o.h+0.0,o.z0+(i+0.5)*L/n,(R()-0.5)*0.06,w,0.08,L/n-0.07),{vary:0.06});
  for(const s of [-1,1]){ const x=cx+s*(w/2+0.02), m=12; const yy=t=>o.h+1.75-Math.sin(t*Math.PI)*0.85; for(let i=0;i<m;i++){ const a=i/m, b=(i+1)/m, ya=yy(a), yb=yy(b), l=L/m; P_(U1(),0x6f5f4a,T(x,(ya+yb)/2,o.z0+(a+b)/2*L,0,0.08,0.08,Math.hypot(l,yb-ya)+0.03,-Math.atan2(yb-ya,l))); P_(U1(),0x6f5f4a,T(x,(o.h+ya)/2,o.z0+a*L,0,0.05,ya-o.h,0.05)); } P_(U1(),0x6f5f4a,T(x,o.h-0.06,o.z0+L/2,0,0.1,0.1,L));
    for(const z of [o.z0-0.2,o.z1+0.2]){ const y=G(x+s*0.25,z); P_(cyl(0.17,0.21,2.5,9),0x6f665b,T(x+s*0.25,y+1.1,z),{vary:0.08,ao:y}); addCol({t:'c',x:x+s*0.25,z,r:0.25,top:y+2.3}); } addCol({t:'b',x:x+s*0.12,z:o.z0+L/2,hw:0.1,hd:L/2,rot:0,top:o.h+1}); } };
// 2100年の白い船(海に浮く・ガラスの操縦室)。{t:'wboat',x,z,rot,s}
OB.wboat=(o)=>{ const s=o.s||1, M=T(o.x,0,o.z,(o.rot||0)*DEG,s); P_(rbox(2.6,1.2,7.6,0.5,2),0xf4f5f6,local(M,0,0.45,0)); P_(rbox(2.7,0.18,7.7,0.08,1),0x39424e,local(M,0,0.2,0)); P_(rbox(2.0,1.1,2.8,0.3,1),0xf4f5f6,local(M,0,1.5,0.5)); CUR.B.add(rbox(2.04,0.5,2.6,0.16,1),MAT.win,local(M,0,1.66,0.45),{col:0x5f7f98}); P_(cyl(0.04,0.04,1.5,6),0xdfe2e5,local(M,0,2.7,1.2)); addCol({t:'b',x:o.x,z:o.z,hw:1.4*s,hd:3.9*s,rot:(o.rot||0)*DEG,top:2}); };
// ============================================================================
// 中国編40話版の地図の置き物(2026-12-17)。regions/make_china40.py が作る地図で使う(送電線・貨物の線路と列車・毒の泥の池・鎖とケーブルの山・つないだ船)。
//  2100年の中国: 国じゅうを、人の乗らない貨物列車と送電線がつないでいる。読める字は書かない。
// ============================================================================
const C40={ steel:0xb9c0c8, steelD:0x7d858f, wire:0x3a3f46, hull:0x8e969e, hullD:0x5c646d, deck:0xb7bcc2, cont:[0xc9cdd2,0xa9b4bd,0x8fa3ad,0xd7d3c8,0x9aa0a6,0xb3a58c], tox:['#b9b36a','#a7a85e','#c7bd7a','#9c9a58'], toxD:['#6f6a3e','#7a7446','#646038'], crust:['#d9d4bc','#cfc9ae','#e2ddc8'] };
// 送電線(1スパン)。{t:'powerline',pts:[[ax,az],[bx,bz]],h,end}  a に鉄塔を立て、b へ線を6本たるませて張る。end:1 の時は b にも鉄塔
OB.powerline=(o)=>{ const [ax,az]=o.pts[0], [bx,bz]=o.pts[1], h=o.h||16, L=Math.hypot(bx-ax,bz-az)||1, px=-(bz-az)/L, pz=(bx-ax)/L, ry=Math.atan2(-pz,px), ARM=[[0.6,3.6],[0.79,2.9],[0.97,2.1]];
  const tower=(x,z)=>{ const y=G(x,z); for(const s of [-1,1]) for(const q of [-1,1]){ P_(cyl(1,1,1,5),C40.steel,segMat(x+s*1.7,y-0.2,z+q*1.7,x+s*0.35,y+h,z+q*0.35,0.1),{ao:y,aoH:2}); P_(cyl(1,1,1,4),C40.steelD,segMat(x+s*1.7,y+0.2,z+q*1.7,x-s*1.0,y+h*0.45,z+q*1.0,0.05)); }
    for(const k of [0.22,0.45,0.7]){ const r=1.7-(1.7-0.35)*k; for(const s of [-1,1]){ P_(U1(),C40.steelD,T(x,y+h*k,z+s*r,0,r*2,0.1,0.1)); P_(U1(),C40.steelD,T(x+s*r,y+h*k,z,0,0.1,0.1,r*2)); } }
    for(const [k,w] of ARM){ P_(U1(),C40.steel,T(x,y+h*k,z,ry,w*2,0.16,0.2)); for(const s of [-1,1]) P_(cyl(0.07,0.07,0.5,6),0xeef2f6,T(x+px*s*w,y+h*k-0.3,z+pz*s*w)); }
    addCol({t:'c',x,z,r:2.0}); return y; };
  const ya=tower(ax,az), yb=o.end?tower(bx,bz):G(bx,bz);
  for(const [k,w] of ARM) for(const s of [-1,1]){ const x0=ax+px*s*w, z0=az+pz*s*w, x1=bx+px*s*w, z1=bz+pz*s*w, y0=ya+h*k-0.55, y1=yb+h*k-0.55, n=6, sag=Math.min(2.2,L*0.045);
      for(let i=0;i<n;i++){ const a=i/n, b=(i+1)/n, f=t=>-Math.sin(t*Math.PI)*sag; P_(cyl(1,1,1,4),C40.wire,segMat(lerp(x0,x1,a),lerp(y0,y1,a)+f(a),lerp(z0,z1,a),lerp(x0,x1,b),lerp(y0,y1,b)+f(b),lerp(z0,z1,b),0.035),{shadow:false}); } } };
// 貨物の線路(地面の上・まくら木と2本のレール)。{t:'rail',pts:[[ax,az],[bx,bz]],old}  old:1=使われていない古い線路(さび色・草むす)
OB.rail=(o)=>{ const [ax,az]=o.pts[0], [bx,bz]=o.pts[1], L=Math.hypot(bx-ax,bz-az)||1, ux=(bx-ax)/L, uz=(bz-az)/L, px=-uz, pz=ux, ry=Math.atan2(-uz,ux), n=Math.max(1,Math.round(L/4)), rc=o.old?0x8a5a3c:0xaeb4ba, bc=o.old?0x8d8676:0x9a9c9e;
  for(let i=0;i<n;i++){ const a=i/n, b=(i+1)/n, x0=lerp(ax,bx,a), z0=lerp(az,bz,a), x1=lerp(ax,bx,b), z1=lerp(az,bz,b), y0=Math.max(0.1,G(x0,z0)), y1=Math.max(0.1,G(x1,z1)), sl=L/n;
    P_(U1(),bc,T((x0+x1)/2,(y0+y1)/2+0.04,(z0+z1)/2,ry,sl+0.05,0.12,3.0),{vary:0.05,shadow:false});
    for(const s of [-1,1]) P_(cyl(1,1,1,4),rc,segMat(x0+px*s*0.75,y0+0.2,z0+pz*s*0.75,x1+px*s*0.75,y1+0.2,z1+pz*s*0.75,0.07));
    for(let j=0;j<4;j++){ const t=(j+0.5)/4, x=lerp(x0,x1,t), z=lerp(z0,z1,t); P_(U1(),o.old?0x6f6659:0x6b6f74,T(x,lerp(y0,y1,t)+0.12,z,ry,0.26,0.1,2.3)); } } };
// 人の乗らない貨物列車(運転席なし・箱の車両)。{t:'ftrain',x,z,rot,n,old}  線路は x 軸(rot で回す)
OB.ftrain=(o)=>{ const R=rng(((o.x*23+o.z*31)|0)+941), rot=(o.rot||0)*DEG, n=o.n||3, CL=11, y=Math.max(0.1,G(o.x,o.z))+0.26, M=T(o.x,y,o.z,rot), tot=n*CL+(n-1)*1.0;
  for(let i=0;i<n;i++){ const cx=-tot/2+CL/2+i*(CL+1.0), cc=C40.cont[(R()*C40.cont.length)|0];
    P_(rbox(CL,0.45,2.5,0.1,1),0x4b5058,local(M,cx,0.72,0)); for(const sx of [-1,1]) for(const sz of [-1,1]) P_(cyl(0.38,0.38,0.24,12),0x2f3338,local(M,cx+sx*(CL/2-1.6),0.4,sz*0.95,0,1,1,1,Math.PI/2));
    if(o.flat&&i%2){ for(const q of [-1,1]) P_(rbox(4.2,1.3,2.2,0.08,1),C40.cont[(R()*C40.cont.length)|0],local(M,cx+q*2.4,1.6,0),{vary:0.04}); }
    else { P_(rbox(CL-0.5,2.5,2.4,0.14,1),o.old?0x9b8f7d:cc,local(M,cx,2.2,0),{vary:0.04}); for(const sz of [-1,1]) P_(U1(),0xffffff,local(M,cx,2.6,sz*1.21,0,CL-1.4,0.14,0.02)); }
    if(i<n-1) P_(U1(),0x3a3f46,local(M,cx+CL/2+0.5,0.8,0,0,1.0,0.2,0.3)); }
  if(!o.old){ CUR.B.add(rbox(0.06,0.5,2.0,0.02,1),MAT.glow,local(M,-tot/2-0.02,2.1,0),{col:0x8fe4ff,shadow:false}); CUR.B.add(rbox(0.06,0.5,2.0,0.02,1),MAT.glow,local(M,tot/2+0.02,2.1,0),{col:0xff7a60,shadow:false}); }
  addCol({t:'b',x:o.x,z:o.z,hw:tot/2+0.2,hd:1.5,rot,top:y+4}); };
// 毒の泥の池(レアアースの精錬の残りかす。白っぽいふちと、黄みどりの泥)。{t:'toxicpond',x,z,rx,rz}  平らな所に置く。中へは入れない
OB.toxicpond=(o)=>{ const R=rng(((o.x*13+o.z*19)|0)+953), rx=o.rx||8, rz=o.rz||6, y=G(o.x,o.z)+0.04;
  P_(cyl(1,1,0.05,28),c24(C40.crust,R),T(o.x,y,o.z,0,rx*1.1,1,rz*1.1),{shadow:false,vary:0.05}); P_(cyl(1,1,0.05,28),c24(C40.toxD,R),T(o.x,y+0.02,o.z,0,rx*1.0,1,rz*1.0),{shadow:false,vary:0.04});
  for(let i=0;i<10;i++){ const a=R()*6.28, d=i?Math.sqrt(R())*0.55:0, s=i?0.3+R()*0.3:0.8; P_(cyl(1,1,0.05,18),c24(C40.tox,R),T(o.x+Math.cos(a)*d*rx,y+0.04+i*0.004,o.z+Math.sin(a)*d*rz,R()*6,rx*s,1,rz*s),{shadow:false,vary:0.05}); }
  for(let i=0;i<7;i++){ const a=R()*6.28, x=o.x+Math.cos(a)*rx*1.02, z=o.z+Math.sin(a)*rz*1.02; P_(rbox(1,1,1,0.2,1),c24(C40.crust,R,0.9),T(x,G(x,z)+0.15,z,R()*6,0.8+R()*0.9,0.35+R()*0.3,0.7+R()*0.7),{vary:0.06}); }
  const m=Math.max(1,Math.ceil(Math.max(rx,rz)/Math.min(rx,rz))), rr=Math.min(rx,rz)*0.92; for(let i=0;i<m*2-1;i++){ const t=m>1?(i/(m*2-2))*2-1:0, dl=Math.max(rx,rz)-rr; addCol({t:'c',x:o.x+(rx>=rz?t*dl:0),z:o.z+(rx>=rz?0:t*dl),r:rr}); } };
// 太い鎖とケーブルの山(港の倉の前)。{t:'cablepile',x,z,n}
OB.cablepile=(o)=>{ const R=rng(((o.x*7+o.z*11)|0)+967), y=G(o.x,o.z), n=o.n||5, tor=cached('c40tor',()=>new THREE.TorusGeometry(1,0.2,6,16));
  for(let i=0;i<n;i++){ const k=i%3, lv=(i/3)|0, a=k*2.1+lv, r=lv?0.5:1.25, s=1.0-lv*0.12+R()*0.1; P_(tor,i%2?0x2f3338:0x4a4f58,T(o.x+Math.cos(a)*r,y+0.22+lv*0.42,o.z+Math.sin(a)*r,R()*6,s,s,1.1,Math.PI/2),{ao:y}); }
  for(let i=0;i<8;i++){ const a=R()*6.28, r=1.6+R()*0.9; P_(rbox(0.5,0.22,0.3,0.1,1),0x3a3f46,T(o.x+Math.cos(a)*r,y+0.12,o.z+Math.sin(a)*r,R()*6)); }
  addCol({t:'c',x:o.x,z:o.z,r:2.3}); };
// 灰色の大きな船(甲板は歩く床 terrain.bridges と同じ高さ h)。{t:'warship',x,z,w,L,h,flag,tw}  向きは北(-z)がへさき。flag:1=旗艦(高い塔)。tw=塔の左右(-1/1)
OB.warship=(o)=>{ const w=o.w||22, L=o.L||26, h=o.h||2.6, tw=o.tw||1, M=T(o.x,0,o.z,0), th=o.flag?9:5;
  P_(rbox(w,h+1.6,L,0.5,2),C40.hull,local(M,0,(h-1.6)/2-0.08,0),{vary:0.03}); P_(rbox(w+0.1,0.5,L+0.1,0.1,1),C40.hullD,local(M,0,0.15,0));
  P_(rbox(w*0.7,h+1.4,5,0.5,2),C40.hull,local(M,0,(h-1.4)/2-0.1,-L/2-1.6)); P_(rbox(w*0.38,h+1.2,4,0.5,2),C40.hull,local(M,0,(h-1.2)/2-0.12,-L/2-4.4));
  P_(rbox(w-0.5,0.1,L-0.5,0.04,1),C40.deck,local(M,0,h-0.05,0),{vary:0.03,shadow:false});
  for(const s of [-1,1]) CUR.B.add(rbox(0.06,0.05,L-1.2,0.02,1),MAT.glow,local(M,s*(w/2-0.35),h+0.03,0),{col:o.flag?0xff9a60:0x8fe4ff,shadow:false});
  const tx=tw*(w/2-2.6), tz=L/2-4.6; P_(rbox(3.6,th,6.4,0.3,1),0xa3abb3,local(M,tx,h+th/2,tz),{vary:0.03}); P_(rbox(3.9,0.9,6.7,0.2,1),0x39424e,local(M,tx,h+th-1.2,tz)); P_(cyl(0.09,0.12,4.5,6),0xdfe2e5,local(M,tx,h+th+2.2,tz)); P_(rbox(2.4,0.12,0.12,0.03,1),0xdfe2e5,local(M,tx,h+th+3.2,tz));
  if(o.flag){ P_(rbox(5.2,2.2,4.2,0.3,1),0xb3bac1,local(M,tx-tw*0.6,h+th+0.9,tz)); CUR.B.add(rbox(5.3,0.14,4.3,0.04,1),MAT.glow,local(M,tx-tw*0.6,h+th+0.4,tz),{col:0xffd36b,shadow:false}); }
  addCol({t:'b',x:o.x+tx,z:o.z+tz,hw:2.0,hd:3.4,rot:0,top:h+th}); };
// 船と船をつなぐ太い鎖(たるむ)。{t:'chain',pts:[[ax,az],[bx,bz]],y}
OB.chain=(o)=>{ const [ax,az]=o.pts[0], [bx,bz]=o.pts[1], y=o.y!=null?o.y:2.6, n=5, sag=o.sag!=null?o.sag:0.6; for(let i=0;i<n;i++){ const a=i/n, b=(i+1)/n, f=t=>y-Math.sin(t*Math.PI)*sag; P_(cyl(1,1,1,6),0x30343a,segMat(lerp(ax,bx,a),f(a),lerp(az,bz,a),lerp(ax,bx,b),f(b),lerp(az,bz,b),0.13)); } };
// 崖から垂れるつるの幕(禁区)。{t:'vines',pts:[[ax,az],[bx,bz]],h,n}  線にそって、高さ h から地面近くまで細い緑の帯を垂らす
OB.vines=(o)=>{ const [ax,az]=o.pts[0], [bx,bz]=o.pts[1], L=Math.hypot(bx-ax,bz-az)||1, n=o.n||Math.max(4,Math.round(L/1.1)), h=o.h||14, R=rng(((ax*17+az*29)|0)+983), ry=Math.atan2(-(bz-az),bx-ax);
  for(let i=0;i<n;i++){ const t=(i+R()*0.8)/n, x=lerp(ax,bx,t)+(R()-0.5)*1.2, z=lerp(az,bz,t)+(R()-0.5)*1.2, y=G(x,z), len=h*(0.45+R()*0.55), top=y+h*(0.8+R()*0.25), w=0.12+R()*0.22;
    P_(U1(),c24(R()<0.6?C24.leafD:C24.leaf,R,0.85+R()*0.2),T(x,top-len/2,z,ry+(R()-0.5)*0.6,w,len,0.06,(R()-0.5)*0.08,(R()-0.5)*0.08),{shadow:false,vary:0.08});
    if(R()<0.35) P_(blob(i%5,0.3,8,6),c24(C24.leaf,R),T(x,top-len+0.2,z,R()*6,0.7+R()*0.5,0.5,0.7+R()*0.5),{shadow:false}); } };
// ---- 禁区=中国の奥の熱帯の密林(雲南・シーサンパンナ。オーナー 12/17「実際の中国の奥の密林がテーマ」) ----
// 絞め殺しのイチジク/ガジュマルの巨木(高さ30〜50m)。太い幹の束・板のように張り出した根(板根)・枝から地面に届く気根・幹にからむつる・層になって重なる葉。{t:'banyan',x,z,s,h}  h=高さ(既定36m)×s
OB.banyan=(o)=>{ const R=rng(((o.x*23+o.z*41)|0)+1009), H=(o.h||36)*(o.s||1)*(0.9+R()*0.2), rt=H*0.062, y=G(o.x,o.z)-0.3, x=o.x, z=o.z, bk=c24(C24.bark,R,0.82), bk2=c24(C24.bark,R,0.68), nc=[x,y+H*0.8,z,H*0.42];
  P_(cyl(0.6,1.05,1,11,3),bk,T(x,y+H*0.33,z,R()*6,rt,H*0.66,rt),{ao:y,aoH:4,vary:0.08});
  for(let i=0;i<6;i++){ const a=i/6*6.28+R()*0.5, r=rt*(0.75+R()*0.3), hh=H*(0.36+R()*0.26), rr=rt*(0.34+R()*0.2); P_(cyl(0.55,1,1,7,2),i%2?bk:bk2,T(x+Math.cos(a)*r,y+hh/2,z+Math.sin(a)*r,R()*6,rr,hh,rr,(R()-0.5)*0.1,(R()-0.5)*0.1),{ao:y,aoH:3,vary:0.1}); }
  for(let i=0;i<7;i++){ const a=i/7*6.28+R()*0.4, L=rt*(1.9+R()*1.3), hh=H*(0.13+R()*0.09), cx=x+Math.cos(a)*(rt*0.7+L/2), cz=z+Math.sin(a)*(rt*0.7+L/2); P_(cyl(0.03,1,1,4),i%2?bk2:bk,T(cx,G(cx,cz)+hh/2-0.3,cz,-a+0.785,L*0.72,hh,0.34),{ao:y,aoH:2,vary:0.1}); }   // 板根
  const B=[]; for(let i=0;i<6;i++){ const a=i/6*6.28+R()*0.6, L=H*(0.2+R()*0.14), y0=y+H*(0.5+R()*0.1), ex=x+Math.cos(a)*L, ez=z+Math.sin(a)*L, ey=y0+H*(0.1+R()*0.08); P_(cyl(0.62,1,1,7),bk,segMat(x,y0,z,ex,ey,ez,rt*0.36),{vary:0.08}); B.push([ex,ey,ez,a,L]); }
  for(let i=0;i<(IS_MOBILE?9:16);i++){ const b=B[i%B.length], t=0.35+R()*0.6, px=lerp(x,b[0],t)+(R()-0.5)*1.2, pz=lerp(z,b[2],t)+(R()-0.5)*1.2, top=lerp(y+H*0.52,b[1],t), gy=G(px,pz), long=R()<0.6, bot=long?gy-0.2:top-H*(0.12+R()*0.2), rr=long?0.1+R()*0.16:0.05;
    P_(cyl(1,1.25,1,5),long?bk2:0x6f7a4a,T(px,(top+bot)/2,pz,0,rr,top-bot,rr),{vary:0.1}); if(long&&R()<0.5) addCol({t:'c',x:px,z:pz,r:rr+0.15}); }   // 気根
  for(let i=0;i<5;i++){ const a0=R()*6.28, n=5; for(let k=0;k<n;k++){ const a=a0+k*0.55, b=a0+(k+1)*0.55, ya=y+H*0.08+k*H*0.1, yb=ya+H*0.1, ra=rt*(1.0-0.07*k), rb=rt*(1.0-0.07*(k+1)); P_(cyl(1,1,1,4),c24(C24.leafD,R,0.8),segMat(x+Math.cos(a)*ra,ya,z+Math.sin(a)*ra,x+Math.cos(b)*rb,yb,z+Math.sin(b)*rb,0.09),{shadow:false}); } }   // 幹のつる
  const TIER=[[0.62,0.42,7],[0.76,0.34,6],[0.9,0.22,4],[1.0,0.1,1]]; let bi=0;
  for(const [ky,kr,n] of TIER) for(let i=0;i<n;i++){ const a=i/n*6.28+R()*0.7, rr=n>1?H*kr*(0.55+R()*0.4):0, r=H*(0.13+R()*0.06); P_(blob((bi++)+((x*3)|0),0.3,10,7),c24(R()<0.5?C24.leaf:C24.leafD,R,0.9+R()*0.22),T(x+Math.cos(a)*rr,y+H*ky+(R()-0.5)*H*0.04,z+Math.sin(a)*rr,R()*6,r,r*0.34,r),{leaf:1,sway:0.25,nc}); }
  for(let i=0;i<6;i++){ const b=B[i], r=H*0.09; P_(blob(i+3,0.3,8,6),c24(C24.leafD,R),T(b[0],b[1]-H*0.03,b[2],R()*6,r,r*0.4,r),{leaf:1,sway:0.25,nc}); }
  addCol({t:'c',x,z,r:rt*1.25,top:y+H,tree:1,cr:H*0.42}); };
// 何段にも落ちる太い滝(北の崖の斜面にそって)。{t:'falls',x,z,z0,z1,w,tiers}  z0=上(崖の上)・z1=下。段ごとに棚と岩、下に滝つぼ。
//  水は流れて見える: 半透明の面を2枚重ね、模様を時間で下へ流す(MAT.fall)。縁に白い泡。滝つぼは輪が広がる水面(MAT.fount)と、わき上がる半透明のしぶき(MAT.spray)。粒は使わない(粒の上限 800/1500 に数えない)
const FALL_F=`uniform float uT; uniform sampler2D uNoi; uniform vec3 uFoam,uSky; varying vec3 vW; varying vec2 vUv;
#include <fog_pars_fragment>
void main(){ float e=abs(vUv.x-0.5)*2.0; float n1=texture2D(uNoi,vec2(vUv.x*1.7,vUv.y*0.55+uT*0.62)).r, n2=texture2D(uNoi,vec2(vUv.x*4.3+0.37,vUv.y*1.3+uT*1.05)).g, n3=texture2D(uNoi,vec2(vUv.x*0.6+0.11,vUv.y*0.22+uT*0.3)).r;
  float st=smoothstep(0.38,0.78,n1*0.6+n2*0.4); vec3 col=mix(vec3(0.60,0.80,0.88),vec3(0.97,0.99,1.0),st); col=mix(col,vec3(0.48,0.70,0.80),smoothstep(0.62,0.3,n3)*0.35);
  float foam=smoothstep(0.72,1.0,e+(n2-0.5)*0.35)+smoothstep(0.12,0.0,vUv.y)*0.8+smoothstep(0.9,1.0,vUv.y)*0.5; col=mix(col,vec3(1.0),clamp(foam,0.0,1.0));
  float a=(0.62+st*0.3)*(1.0-smoothstep(0.9,1.0,e+(n1-0.5)*0.12)); a=max(a,clamp(foam,0.0,1.0)*0.85*(1.0-smoothstep(0.96,1.0,e))); gl_FragColor=vec4(col,a);
#include <fog_fragment>
}`;
const SPRAY_F=`uniform float uT; uniform sampler2D uNoi; varying vec3 vW; varying vec2 vUv;
#include <fog_pars_fragment>
void main(){ vec2 c=vUv-vec2(0.5,0.0); float n=texture2D(uNoi,vec2(vUv.x*0.9,vUv.y*0.7-uT*0.22)).r, n2=texture2D(uNoi,vec2(vUv.x*2.1+0.5,vUv.y*1.6-uT*0.4)).g;
  float sh=(1.0-smoothstep(0.15,0.5,abs(c.x)))*(1.0-smoothstep(0.25,1.0,vUv.y))*smoothstep(0.0,0.08,vUv.y); float a=sh*smoothstep(0.3,0.75,n*0.6+n2*0.5)*0.75; gl_FragColor=vec4(vec3(0.97,0.99,1.0),a);
#include <fog_fragment>
}`;
MAT.fall=liqMat(FALL_F); MAT.fall.side=THREE.DoubleSide; MAT.spray=liqMat(SPRAY_F); MAT.spray.side=THREE.DoubleSide;
OB.falls=(o)=>{ const R=rng(((o.x*7+o.z0*3)|0)+1013), x=o.x, w=o.w||8, n=o.tiers||3, rk=['#8f9498','#7f8589','#9da2a6','#73797d'];
  const sheet=(mat,ww,L,px,py,pz,rx,ry)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(ww,L,1,1),mat); m.position.set(px,py,pz); m.rotation.set(rx,ry||0,0,'YXZ'); m.renderOrder=3; CUR.extra.push(m); };
  for(let i=0;i<n;i++){ const za=lerp(o.z0,o.z1,i/n), zb=lerp(o.z0,o.z1,(i+0.82)/n), zc=lerp(o.z0,o.z1,(i+1)/n), ya=G(x,za)+1.0, yb=Math.max(0.3,G(x,zb))+0.5, ww=w*(0.75+0.25*i/Math.max(1,n-1)), L=Math.hypot(zb-za,ya-yb), a=Math.atan2(ya-yb,zb-za);
    P_(rbox(ww*0.92,0.4,L,0.15,1),0x6f9fb0,T(x,(ya+yb)/2+0.3,(za+zb)/2,0,1,1,1,a),{shadow:false,vary:0.04});   // 水の下の暗い岩はだ
    sheet(MAT.fall,ww,L+0.6,x,(ya+yb)/2+0.62,(za+zb)/2,a-Math.PI/2); sheet(MAT.fall,ww*0.7,L+0.2,x+ww*0.06,(ya+yb)/2+0.86,(za+zb)/2,a-Math.PI/2);
    { const m=new THREE.Mesh(new THREE.CircleGeometry(1,24),MAT.fount); m.rotation.x=-Math.PI/2; m.scale.set(ww*0.6,(zc-zb)*0.7+1.2,1); m.position.set(x,yb+0.34,(zb+zc)/2); m.renderOrder=2; CUR.extra.push(m); }
    P_(cyl(1,1.1,0.5,14),0x8fb8c6,T(x,yb+0.05,(zb+zc)/2,0,ww*0.62,1,(zc-zb)*0.7+1.2),{shadow:false}); sheet(MAT.spray,ww*1.5,5.5,x,yb+2.9,zb+0.4,0); sheet(MAT.spray,ww*1.2,4.5,x,yb+2.4,zb+1.2,0,0.5);
    for(const s of [-1,1]) for(let k=0;k<3;k++){ const zz=lerp(za,zc,(k+0.5)/3), xx=x+s*(ww/2+0.8+R()*1.6), r=1.6+R()*2.2; P_(blob(k+i*3,0.3,8,6),c24(rk,R),T(xx,G(xx,zz)+r*0.3,zz,R()*6,r,r*(0.8+R()*0.5),r),{ao:G(xx,zz),vary:0.08}); if(R()<0.5) P_(blob(k+2,0.3,8,6),c24(C24.moss,R),T(xx,G(xx,zz)+r*0.95,zz,R()*6,r*0.7,r*0.2,r*0.7),{shadow:false}); } }
  const yp=Math.max(0.3,G(x,o.z1+w*0.9))+0.12, zp=o.z1+w*0.9; P_(cyl(1,1,0.1,24),0x6fb4c8,T(x,yp,zp,0,w*1.5,1,w*1.15),{shadow:false});
  { const m=new THREE.Mesh(new THREE.CircleGeometry(1,32),MAT.fount); m.rotation.x=-Math.PI/2; m.scale.set(w*1.46,w*1.11,1); m.position.set(x,yp+0.1,zp); m.renderOrder=2; CUR.extra.push(m); }
  sheet(MAT.spray,w*2.2,9,x,yp+4.6,o.z1+1.0,0); sheet(MAT.spray,w*1.7,7,x,yp+3.6,o.z1+2.6,0,0.6); sheet(MAT.spray,w*1.7,7,x,yp+3.6,o.z1+2.6,0,-0.6);
  for(let k=0;k<9;k++){ const a=k/9*6.28, xx=x+Math.cos(a)*w*1.6, zz=zp+Math.sin(a)*w*1.25; if(zz<o.z1) continue; const r=0.9+R()*1.3; P_(blob(k,0.3,8,6),c24(rk,R),T(xx,G(xx,zz)+r*0.3,zz,R()*6,r,r*0.7,r),{vary:0.08}); }
  for(let k=0;k<4;k++){ const a=k*1.57+0.4; addCol({t:'c',x:x+Math.cos(a)*w*0.55,z:zp+Math.sin(a)*w*0.4,r:w*0.5}); } };
// 石灰岩のカルストの大岩(縦に溝の入った灰色の岩の束・上に苔・すそにシダ)。{t:'karstrock',x,z,s,r,h}
OB.karstrock=(o)=>{ const R=rng(((o.x*29+o.z*17)|0)+1019), s=o.s||1, r=(o.r||3.2)*s, h=(o.h||7)*s, y=G(o.x,o.z)-0.4, GR=['#9a9ea2','#8b9094','#a8acb0','#7d8286','#b3b7ba'], n=4+((R()*3)|0);
  for(let i=0;i<n;i++){ const a=i/n*6.28+R(), d=i?r*(0.35+R()*0.35):0, rr=r*(i?0.36+R()*0.26:0.62), hh=h*(i?0.45+R()*0.45:1), px=o.x+Math.cos(a)*d, pz=o.z+Math.sin(a)*d;
    P_(cyl(0.55,1,1,7,2),c24(GR,R),T(px,y+hh/2,pz,R()*6,rr,hh,rr,(R()-0.5)*0.12,(R()-0.5)*0.12),{ao:y,aoH:2,vary:0.08});
    for(let k=0;k<5;k++){ const b=R()*6.28; P_(U1(),0x5f6468,T(px+Math.cos(b)*rr*0.8,y+hh*0.5,pz+Math.sin(b)*rr*0.8,-b,0.14,hh*0.8,0.3),{shadow:false}); }   // 縦の溝
    P_(blob(i,0.3,8,6),c24(C24.moss,R),T(px,y+hh*0.99,pz,R()*6,rr*0.72,rr*0.22,rr*0.72),{shadow:false}); }
  for(let i=0;i<3;i++){ const a=R()*6.28; OB.fern({x:o.x+Math.cos(a)*r*1.05,z:o.z+Math.sin(a)*r*1.05,s:1.2+R()*0.8}); }
  addCol({t:'c',x:o.x,z:o.z,r:r*0.95}); };
// バナナのような大きな葉の株。{t:'bigleaf',x,z,s}
OB.bigleaf=(o)=>{ const R=rng(((o.x*37+o.z*11)|0)+1021), s=(o.s||1)*(0.85+R()*0.4), y=G(o.x,o.z)-0.05, M=T(o.x,y,o.z,R()*6.28,s), n=IS_MOBILE?5:7, LG=['#5fa043','#6fb04c','#4f9040','#7dba55']; _v.set(0,2,0).applyMatrix4(M); const nc=[_v.x,_v.y,_v.z,2.6*s];
  P_(cyl(0.16,0.24,2.2,7),0x8a9a52,MM(M,T(0,1.1,0)),{ao:y,vary:0.08});
  for(let i=0;i<n;i++){ const a=i/n*6.283+R()*0.5, up=0.5+R()*0.5, c=c24(LG,R); P_(rbox(0.95,0.04,2.7,0.02,1),c,MM(M,T(Math.sin(a)*0.9,2.4+up*0.5,Math.cos(a)*0.9,a,1,1,1,-up,0)),{leaf:1,sway:0.4,nc}); P_(rbox(0.7,0.04,1.3,0.02,1),c,MM(M,T(Math.sin(a)*2.4,2.2+up*1.1,Math.cos(a)*2.4,a,1,1,1,0.5,0)),{leaf:1,sway:0.6,nc}); } };
// ============================================================================
// ダーインシャン火山(前の名前=黒い火山。cn_volcano 2026-12-21 オーナー「火山のマップもつくってメテオラ、マグマヤモラもだしてよ」)の置き物: 溶岩の池・溶岩の流れ・湯気の吹き出し口・黒い溶岩の岩
//  溶岩は光る面(MAT.glow)を 赤→だいだい→黄 と重ね、ふちに黒い岩。池と流れは入れない(当たりあり)。
// ============================================================================
const CVO={ rock:['#3d3836','#4a4340','#35302e','#564c46','#2e2a29'], rockL:['#6a625c','#5e5650','#746c64'], edge:0xb8320f, hot:0xff6a28, core:0xffc040 };
// 溶岩の池。{t:'lavapool',x,z,rx,rz}
OB.lavapool=(o)=>{ const R=rng(((o.x*13+o.z*19)|0)+1151), rx=o.rx||8, rz=o.rz||6, y=G(o.x,o.z)+0.05;
  P_(cyl(1,1,0.06,30),c24(CVO.rock,R),T(o.x,y-0.02,o.z,0,rx*1.14,1,rz*1.14),{shadow:false,vary:0.06});
  CUR.B.add(cyl(1,1,0.06,30),MAT.glow,T(o.x,y+0.02,o.z,0,rx,1,rz),{col:CVO.edge,shadow:false});
  CUR.B.add(cyl(1,1,0.06,26),MAT.glow,T(o.x+rx*0.04,y+0.04,o.z-rz*0.03,0,rx*0.82,1,rz*0.82),{col:CVO.hot,shadow:false});
  CUR.B.add(cyl(1,1,0.06,20),MAT.glow,T(o.x-rx*0.08,y+0.06,o.z+rz*0.05,0,rx*0.46,1,rz*0.46),{col:CVO.core,shadow:false});
  CUR.extra.push(lavaDisc(o.x,y+0.1,o.z,rx*0.8,rz*0.8));   // 光るもようが ゆっくり回る(lavaTick)
  for(let i=0;i<8;i++){ const a=R()*6.28, d=0.25+R()*0.6, s=0.5+R()*0.9; P_(cyl(1,1,0.05,7),c24(CVO.rock,R),T(o.x+Math.cos(a)*d*rx,y+0.09,o.z+Math.sin(a)*d*rz,R()*6,s,1,s*(0.5+R()*0.4)),{shadow:false,vary:0.08}); }   // 冷えて固まった黒い皮
  const n=Math.round((rx+rz)*1.2); for(let i=0;i<n;i++){ const a=i/n*6.283+R()*0.2, k=1.02+R()*0.14, x=o.x+Math.cos(a)*rx*k, z=o.z+Math.sin(a)*rz*k, s=0.7+R()*1.1; P_(blob(i,0.35,9,6),c24(CVO.rock,R),T(x,G(x,z)+s*0.22,z,R()*6,s,s*0.65,s*0.9),{vary:0.12,ao:y}); }   // ふちの黒い岩
  const m=Math.max(1,Math.ceil(Math.max(rx,rz)/Math.min(rx,rz))), rr=Math.min(rx,rz)*0.96; for(let i=0;i<m*2-1;i++){ const t=m>1?(i/(m*2-2))*2-1:0, dl=Math.max(rx,rz)-rr; addCol({t:'c',x:o.x+(rx>=rz?t*dl:0),z:o.z+(rx>=rz?0:t*dl),r:rr}); } };
// 溶岩の流れ(斜面をくだる光る帯)。{t:'lavaflow',pts,w}
OB.lavaflow=(o)=>{ const R=rng(((o.pts[0][0]*7+o.pts[0][1]*13)|0)+1153), w=o.w||3; const RV=[], RU=[], RI=[]; let acc=0;   // RV/RU/RI=光るもようの帯(流れの上に重ねる・もようが下へ流れる lavaTick)
  for(let k=0;k<o.pts.length-1;k++){ const [ax,az]=o.pts[k],[bx,bz]=o.pts[k+1], L=Math.hypot(bx-ax,bz-az), ry=Math.atan2(bx-ax,bz-az), px=Math.cos(ry), pz=-Math.sin(ry), n=Math.max(1,Math.ceil(L/1.6)), sl=L/n;
    for(let i=0;i<n;i++){ const t=(i+0.5)/n, x=lerp(ax,bx,t), z=lerp(az,bz,t), h0=G(lerp(ax,bx,i/n),lerp(az,bz,i/n)), h1=G(lerp(ax,bx,(i+1)/n),lerp(az,bz,(i+1)/n)), y=Math.max(G(x,z),(h0+h1)/2)+0.05, pit=-Math.atan2(h1-h0,sl), len=Math.hypot(sl,h1-h0)+0.25, ww=w*(0.85+R()*0.3);
      P_(U1(),c24(CVO.rock,R),T(x,y-0.03,z,ry,ww*1.3,0.08,len,pit),{shadow:false,vary:0.06});
      CUR.B.add(U1(),MAT.glow,T(x,y+0.02,z,ry,ww,0.08,len,pit),{col:CVO.edge,shadow:false});
      CUR.B.add(U1(),MAT.glow,T(x+px*(R()-0.5)*ww*0.15,y+0.04,z+pz*(R()-0.5)*ww*0.15,ry,ww*0.62,0.08,len,pit),{col:CVO.hot,shadow:false});
      CUR.B.add(U1(),MAT.glow,T(x,y+0.06,z,ry,ww*0.24,0.08,len,pit),{col:CVO.core,shadow:false});
      { const sx=Math.sin(ry)*sl/2, sz=Math.cos(ry)*sl/2, hw=ww*0.4, dy=(h1-h0)/2, b=RV.length/3, u0=acc/6, u1=(acc+sl)/6; RV.push(x-sx-px*hw,y+0.13-dy,z-sz-pz*hw, x-sx+px*hw,y+0.13-dy,z-sz+pz*hw, x+sx-px*hw,y+0.13+dy,z+sz-pz*hw, x+sx+px*hw,y+0.13+dy,z+sz+pz*hw); RU.push(0,-u0,1,-u0,0,-u1,1,-u1); RI.push(b,b+1,b+2,b+1,b+3,b+2); acc+=sl; }
      for(const s of [-1,1]){ if(R()<0.8){ const e=ww*0.62+R()*0.4, xx=x+px*s*e, zz=z+pz*s*e, q=0.45+R()*0.7; P_(blob(i+k,0.35,8,6),c24(CVO.rock,R),T(xx,G(xx,zz)+q*0.2,zz,R()*6,q,q*0.6,q*0.9),{vary:0.12}); } }
      addCol({t:'b',x,z,hw:ww/2+0.15,hd:sl/2+0.15,rot:ry,top:y+1.2}); } }
  { const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(RV,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(RU,2)); g.setIndex(RI); const m=new THREE.Mesh(g,lavaMat(0)); m.renderOrder=2; m.castShadow=m.receiveShadow=false; CUR.extra.push(m); } };
// 湯気の吹き出し口(黒い岩の輪・底の赤い光・立ちのぼる白い湯気。湯気は強くなったり弱くなったりする)。{t:'steamvent',x,z,s}
OB.steamvent=(o)=>{ const R=rng(((o.x*17+o.z*7)|0)+1157), s=o.s||1, y=G(o.x,o.z);
  for(let i=0;i<7;i++){ const a=i/7*6.283+R()*0.4, q=(0.35+R()*0.3)*s; P_(blob(i,0.35,8,6),c24(CVO.rock,R),T(o.x+Math.cos(a)*0.9*s,y+q*0.25,o.z+Math.sin(a)*0.9*s,R()*6,q,q*0.7,q),{vary:0.12,ao:y}); }
  CUR.B.add(cyl(1,1,0.05,12),MAT.glow,T(o.x,y+0.06,o.z,0,0.6*s,1,0.6*s),{col:CVO.hot,shadow:false});
  for(let i=0;i<3;i++) CUR.B.add(sph(1,8,6),MAT.holo,T(o.x+(R()-0.5)*0.3,y+0.5+i*0.55,o.z+(R()-0.5)*0.3,0,(0.4+i*0.16)*s,0.5*s,(0.4+i*0.16)*s),{col:0x9aa0a4,shadow:false});
  const B=new Builder(), save=CUR.B; CUR.B=B; for(let i=0;i<6;i++) B.add(sph(1,10,8),MAT.holo,T((R()-0.5)*0.5+i*0.18,0.6+i*0.8,(R()-0.5)*0.5,0,(0.4+i*0.18)*s,0.55*s,(0.4+i*0.18)*s),{col:0x9aa0a4,shadow:false});
  CUR.B=save; const g=new THREE.Group(); B.build(g); g.position.set(o.x,y+1.4,o.z); CUR.extra.push(g); CUR.dyn.push({k:'steam',g,ph:(o.x*0.37+o.z*0.11)}); addCol({t:'c',x:o.x,z:o.z,r:1.0*s}); };
// 黒い溶岩の岩(とがった岩。glow=1 で割れ目が赤く光る)。{t:'lavarock',x,z,r,h,glow}
OB.lavarock=(o)=>{ const R=rng(((o.x*23+o.z*31)|0)+1163), r=o.r||2, h=o.h||r*1.6, y=G(o.x,o.z)-0.3, ry=R()*6.28, n=3+((R()*3)|0);
  for(let i=0;i<n;i++){ const a=i/n*6.283+R(), d=i?r*(0.3+R()*0.35):0, rr=r*(i?0.4+R()*0.25:0.7), hh=h*(i?0.4+R()*0.45:1), x=o.x+Math.cos(a)*d, z=o.z+Math.sin(a)*d;
    P_(cyl(0.35,1,1,6,2),c24(i%2?CVO.rock:CVO.rockL,R,i%2?1:0.8),T(x,y+hh/2,z,ry+R(),rr,hh,rr*(0.8+R()*0.3),(R()-0.5)*0.2,(R()-0.5)*0.2),{ao:y,aoH:2,vary:0.1});
    if(o.glow&&i<2) CUR.B.add(U1(),MAT.glow,T(x+Math.cos(a+1)*rr*0.5,y+hh*0.3,z+Math.sin(a+1)*rr*0.5,-a,0.08,hh*0.5,0.14,0,(R()-0.5)*0.5),{col:CVO.hot,shadow:false}); }
  for(let i=0;i<4;i++){ const a=R()*6.28, q=r*(0.2+R()*0.18); P_(blob(i,0.35,8,6),c24(CVO.rock,R),T(o.x+Math.cos(a)*r*0.95,G(o.x+Math.cos(a)*r*0.95,o.z+Math.sin(a)*r*0.95)+q*0.3,o.z+Math.sin(a)*r*0.95,R()*6,q,q*0.7,q),{vary:0.12}); }
  addCol({t:'c',x:o.x,z:o.z,r:r*0.85,top:y+h}); };
// ============================================================================
// ダーインシャン火山の噴火(2026-12-21 オーナー「アシクレ火山が常に噴火している状態にしよ！」)。地図の erupt={x,z,r}(火口のまん中と半径)がある地図で、いつも噴火している。
//  ・火口: 溶岩の噴き上げ(光る粒と光の柱)・立ちのぼる煙・火口の上の赤い照り返し。8〜15秒ごとに大きく噴く(低い地鳴り=曲と同じ音量のつまみ。新しい音のファイルは無し)
//  ・火の粉と火山弾: 火口から飛んで山のまわりに落ち、地面で光って消える。地図のどこにいても、大きく噴いた時は主人公のまわりにも降ってくる(見た目だけ・当たらない・痛くない)
//  ・画面の赤い照り返し: 上から見るカメラで空は映らないので、火口のある向きの画面のふちを赤くする(大きく噴いた時に強く)
//  ・溶岩の流れと池: 光るもようが流れる・ゆっくり明るくなったり暗くなったりする(lavaMat・lavaTick)
//  カメラは動かさない(ゆらさない)。スマホは粒と煙を少なくする。区画の読みこみと別(地図ごとに1つ・eruptInit/eruptClear/eruptTick は本体の loadMap・clearMap・毎コマから)
// ============================================================================
let ERUPT=null;
function eruptDotTex(){ if(eruptDotTex.t) return eruptDotTex.t; const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d'), g=x.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(0.3,'rgba(255,255,255,0.75)'); g.addColorStop(0.65,'rgba(255,255,255,0.18)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,64,64); return eruptDotTex.t=new THREE.CanvasTexture(c); }
// 溶岩の光るもよう(たてに つながる。黒い所は足されない=下の溶岩の色のまま)
function lavaTex(){ if(lavaTex.t) return lavaTex.t; const c=document.createElement('canvas'); c.width=64; c.height=256; const x=c.getContext('2d'), R=rng(5309); x.fillStyle='#000'; x.fillRect(0,0,64,256);
  for(let i=0;i<34;i++){ const px=8+R()*48, py=R()*256, rw=3+R()*7, rh=14+R()*34, a=0.35+R()*0.5; for(const oy of [-256,0,256]){ const g=x.createRadialGradient(px,py+oy,0,px,py+oy,rh); g.addColorStop(0,'rgba(255,'+((190+R()*50)|0)+',90,'+a.toFixed(2)+')'); g.addColorStop(1,'rgba(255,120,30,0)'); x.save(); x.translate(px,py+oy); x.scale(rw/rh,1); x.translate(-px,-(py+oy)); x.fillStyle=g; x.fillRect(px-rh,py+oy-rh,rh*2,rh*2); x.restore(); } }
  const e=x.createLinearGradient(0,0,64,0); e.addColorStop(0,'rgba(0,0,0,1)'); e.addColorStop(0.22,'rgba(0,0,0,0)'); e.addColorStop(0.78,'rgba(0,0,0,0)'); e.addColorStop(1,'rgba(0,0,0,1)'); x.fillStyle=e; x.fillRect(0,0,64,256);
  const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; return lavaTex.t=t; }
// k=0 流れ(もようが下へ流れる)・k=1 池と火口(もようが ゆっくり回る)。どの区画も同じ材料を使う(区画を消す時に捨てない)
function lavaMat(k){ const M=lavaMat.m||(lavaMat.m=[]); if(M[k]) return M[k]; let t=lavaTex(); if(k){ t=t.clone(); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.center.set(0.5,0.5); t.repeat.set(2.2,0.55); t.needsUpdate=true; }
  return M[k]=new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:0.7,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}); }
function lavaDisc(x,y,z,rx,rz){ const g=cached('lavadisc',()=>new THREE.CircleGeometry(1,28)), m=new THREE.Mesh(g,lavaMat(1)); m.rotation.x=-Math.PI/2; m.position.set(x,y,z); m.scale.set(rx,rz,1); m.renderOrder=2; m.castShadow=m.receiveShadow=false; return m; }
function lavaTick(now,b){ const M=lavaMat.m; if(!M) return; if(M[0]){ M[0].map.offset.y=(now*0.00014)%1; M[0].opacity=Math.min(1,0.62+0.2*Math.sin(now*0.0021)+b*0.3); } if(M[1]){ M[1].map.rotation=now*0.00005; M[1].map.offset.set(Math.sin(now*0.00021)*0.08,Math.cos(now*0.00017)*0.08); M[1].opacity=Math.min(1,0.5+0.2*Math.sin(now*0.0016+1)+b*0.35); } }
function eruptPts(n,size){ const pos=new Float32Array(n*3), col=new Float32Array(n*3); for(let i=0;i<n;i++) pos[i*3+1]=-999; const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('color',new THREE.BufferAttribute(col,3));
  const m=new THREE.Points(g,new THREE.PointsMaterial({size,map:eruptDotTex(),vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:true,fog:false})); m.frustumCulled=false; m.renderOrder=6;
  return {m,g,pos,col,n,v:new Float32Array(n*3),life:new Float32Array(n),max:new Float32Array(n),st:new Uint8Array(n),i:0}; }
function eruptPut(P,x,y,z,vx,vy,vz,st,max){ let i=-1; for(let k=0;k<P.n;k++){ const j=(P.i+k)%P.n; if(!P.st[j]){ i=j; break; } } if(i<0) return; P.i=(i+1)%P.n; P.pos[i*3]=x; P.pos[i*3+1]=y; P.pos[i*3+2]=z; P.v[i*3]=vx; P.v[i*3+1]=vy; P.v[i*3+2]=vz; P.st[i]=st; P.life[i]=0; P.max[i]=max; }
function eruptClear(){ if(!ERUPT) return; const E=ERUPT; ERUPT=null; scene.remove(E.g); for(const P of [E.F,E.B]){ P.g.dispose(); P.m.material.dispose(); } for(const s of E.sm.concat(E.jet,[E.glow])) s.material.dispose(); if(E.el&&E.el.parentNode) E.el.parentNode.removeChild(E.el); }
function eruptInit(){ eruptClear(); const e=D&&D.erupt; if(!e) return; const cx=e.x, cz=e.z, r=e.r||7.6, y0=groundAt(cx,cz)-0.2, g=new THREE.Group(), mob=IS_MOBILE;
  const F=eruptPts(mob?70:130,1.2), B=eruptPts(mob?80:130,1.35); g.add(F.m); g.add(B.m);
  const sp=(col,op,add)=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:add?eruptDotTex():mistTex(),color:col,transparent:true,opacity:op,depthWrite:false,fog:!add,blending:add?THREE.AdditiveBlending:THREE.NormalBlending})); s.renderOrder=add?5:4; g.add(s); return s; };
  const jet=[sp(0xff7a20,0.6,1),sp(0xffd890,0.5,1)]; for(const s of jet){ s.center.set(0.5,0.1); s.position.set(cx,y0,cz); }
  const glow=sp(0xff4a18,0.3,1); glow.position.set(cx,y0+5,cz); glow.scale.set(r*6,r*4.4,1);
  const sm=[]; for(let i=0,n=mob?6:9;i<n;i++){ const s=sp(0x3a3232,0,0); s.material.rotation=i*2.4; s.userData.ph=i/n; s.userData.w=((i*7)%5-2)*0.6; sm.push(s); }
  g.add(lavaDisc(cx,y0+0.03,cz,r*0.8,r*0.8));
  const el=document.createElement('div'); el.id='eruptGlow'; el.style.cssText='position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:1;opacity:0;'; document.body.appendChild(el);
  scene.add(g); ERUPT={g,F,B,jet,glow,sm,el,cx,cz,r,y0,burst:0,nb:0,next:performance.now()+3500+Math.random()*3000,af:0,ac:0,ar:0,qc:0,qr:0,fr:0,bg:'',mob};
  if(window.WORLD){ WORLD.eruptSt=()=>ERUPT&&{burst:+ERUPT.burst.toFixed(2),n:ERUPT.nb,f:ERUPT.F.st.reduce((a,b)=>a+(b?1:0),0),b:ERUPT.B.st.reduce((a,b)=>a+(b?1:0),0),land:ERUPT.B.st.reduce((a,b)=>a+(b===2?1:0),0)}; WORLD.eruptNow=()=>{ if(ERUPT) ERUPT.next=0; }; } }
// 地鳴り(大きく噴いた時)。曲の音の出口(BGM.ctx)で、作った低い雑音を鳴らす。音量は「曲」のつまみと同じ(なし=鳴らない)
function eruptRumble(v){ try{ const C=BGM.ctx; if(!C||!BGM.unlocked||C.state!=='running'||document.hidden) return; const vol=BGM_VOL[BGM.k]*BGM_MASTER*v; if(!(vol>0.005)) return;
  if(!eruptRumble.b){ const n=Math.floor(C.sampleRate*2.6), b=C.createBuffer(1,n,C.sampleRate), d=b.getChannelData(0); let l=0; for(let i=0;i<n;i++){ l=(l+0.03*(Math.random()*2-1))/1.03; d[i]=l*9; } eruptRumble.b=b; }
  const s=C.createBufferSource(); s.buffer=eruptRumble.b; s.playbackRate.value=0.8+Math.random()*0.3; const f=C.createBiquadFilter(); f.type='lowpass'; f.frequency.value=340; const gn=C.createGain(), t=C.currentTime;
  gn.gain.setValueAtTime(0.0001,t); gn.gain.linearRampToValueAtTime(vol,t+0.15); gn.gain.exponentialRampToValueAtTime(0.0008,t+2.4); s.connect(f); f.connect(gn); gn.connect(C.destination); s.start(t); s.stop(t+2.5); }catch(err){} }
function eruptTick(dt,now){ lavaTick(now,ERUPT?ERUPT.burst:0); const E=ERUPT; if(!E) return; dt=Math.min(dt,0.05); E.fr++;
  const hd=Math.hypot(HERO.x-E.cx,HERO.z-E.cz), quiet=!!(ENC||TRANS);
  if(now>=E.next){ E.next=now+8000+Math.random()*7000; E.burst=1; E.nb++; E.qc+=E.mob?20:36; E.qr+=E.mob?12:20; if(!quiet&&!STORY&&!PAUSED) eruptRumble(Math.max(0.3,Math.min(1,1.2-hd/110))); }
  E.burst=Math.max(0,E.burst-dt/2.6); const b=E.burst, G9=9.5, R=Math.random;
  // 溶岩の噴き上げ(火口の中から上がって落ちる)
  { const P=E.F; E.af+=dt*(P.n/2.3)*(1+b*0.8); while(E.af>=1){ E.af-=1; const a=R()*6.283, d=R()*E.r*0.3, vh=0.4+R()*1.6+b*1.4, vy=(8.5+R()*5.5)*(1+b*0.75); eruptPut(P,E.cx+Math.cos(a)*d,E.y0,E.cz+Math.sin(a)*d,Math.cos(a)*vh,vy,Math.sin(a)*vh,1,2*vy/G9); }
    for(let i=0;i<P.n;i++){ if(!P.st[i]) continue; const j=i*3; P.v[j+1]-=G9*dt; P.pos[j]+=P.v[j]*dt; P.pos[j+1]+=P.v[j+1]*dt; P.pos[j+2]+=P.v[j+2]*dt; P.life[i]+=dt; const k=P.life[i]/P.max[i];
      if(k>=1||P.pos[j+1]<E.y0-0.4){ P.st[i]=0; P.pos[j+1]=-999; P.col[j]=P.col[j+1]=P.col[j+2]=0; continue; } const h=k<0.5?1:1-(k-0.5)*1.2; P.col[j]=h; P.col[j+1]=(0.8-k*0.62)*h; P.col[j+2]=(0.4-k*0.6>0?0.4-k*0.6:0)*h; }
    P.g.attributes.position.needsUpdate=true; P.g.attributes.color.needsUpdate=true; }
  // 火の粉と火山弾(st 1=火口から飛ぶ・3=主人公のまわりへ降ってくる・2=地面で光って消える)
  { const P=E.B; E.ac+=dt/(E.mob?0.32:0.2); E.ar+=dt/(E.mob?0.45:0.28); const rel=Math.min(E.qc,Math.ceil(dt*30)); E.qc-=rel; E.ac+=rel; const rr=Math.min(E.qr,Math.ceil(dt*8)); E.qr-=rr; E.ar+=rr;
    while(E.ac>=1){ E.ac-=1; const a=R()*6.283, vh=2.5+R()*6+b*3, vy=10+R()*7+b*5; eruptPut(P,E.cx,E.y0+0.5,E.cz,Math.cos(a)*vh,vy,Math.sin(a)*vh,1,0); }
    while(E.ar>=1){ E.ar-=1; if(hd<26||quiet) continue; const tx=HERO.x+(R()-0.5)*38, tz=HERO.z-18+R()*30; if(Math.hypot(tx-HERO.x,tz-HERO.z)<2.5) continue; const dx=tx-E.cx, dz=tz-E.cz, L=Math.hypot(dx,dz)||1, vy=-(12+R()*6), H=24+R()*8, t=H/-vy, vx=dx/L*4, vz=dz/L*4; eruptPut(P,tx-vx*t,groundAt(tx,tz)+H,tz-vz*t,vx,vy,vz,3,0); }
    for(let i=0;i<P.n;i++){ const s=P.st[i]; if(!s) continue; const j=i*3; P.life[i]+=dt;
      if(s===2){ const k=P.life[i]/P.max[i]; if(k>=1){ P.st[i]=0; P.pos[j+1]=-999; P.col[j]=P.col[j+1]=P.col[j+2]=0; } else { const h=1-k*k*k; P.col[j]=h; P.col[j+1]=0.42*h; P.col[j+2]=0.08*h; } continue; }
      if(s===1) P.v[j+1]-=G9*dt; P.pos[j]+=P.v[j]*dt; P.pos[j+1]+=P.v[j+1]*dt; P.pos[j+2]+=P.v[j+2]*dt; P.col[j]=1; P.col[j+1]=0.62; P.col[j+2]=0.2;
      if(P.life[i]>14){ P.st[i]=0; P.pos[j+1]=-999; P.col[j]=P.col[j+1]=P.col[j+2]=0; continue; }
      if(P.v[j+1]<0&&((i+E.fr)&1)){ const gy=groundAt(P.pos[j],P.pos[j+2]); if(P.pos[j+1]<=gy+0.15){ P.pos[j+1]=gy+0.15; P.st[i]=2; P.life[i]=0; P.max[i]=3+R()*2; } } }
    P.g.attributes.position.needsUpdate=true; P.g.attributes.color.needsUpdate=true; }
  // 光の柱・照り返し・煙
  { const fl=0.9+0.12*Math.sin(now*0.013)+0.08*Math.sin(now*0.031); E.jet[0].scale.set(E.r*(0.9+b*0.3),(11+b*13)*fl,1); E.jet[1].scale.set(E.r*(0.36+b*0.12),(7+b*9)*fl,1); E.glow.material.opacity=0.22+0.05*Math.sin(now*0.004)+b*0.2; const gs=1+b*0.5; E.glow.scale.set(E.r*6*gs,E.r*4.4*gs,1);
    for(const s of E.sm){ const t=(now/9500+s.userData.ph)%1, w=s.userData.w, sc=5+t*17, q=t<0.12?t/0.12:(t>0.5?Math.max(0,1-(t-0.5)/0.5):1), c=Math.min(1,t*3.2); s.position.set(E.cx+t*t*17+w*(0.5+t*3),E.y0+2.5+t*30,E.cz-t*t*11+w*t*2); s.scale.set(sc,sc,1); s.material.opacity=0.5*q; s.material.color.setRGB(0.78-c*0.55+b*0.2*(1-c),0.36-c*0.16+b*0.1*(1-c),0.2-c*0.0); } }
  // 画面のふちの赤い照り返し(火口のある向き)
  { const el=E.el; if(quiet){ if(el.style.display!=='none') el.style.display='none'; } else { if(el.style.display==='none') el.style.display=''; _v.set(E.cx,E.y0+9,E.cz).project(camera); let sx=_v.x, sy=_v.y; if(_v.z>1){ sx=-sx; sy=-sy; } const m=Math.max(Math.abs(sx)/1.15,Math.abs(sy)/1.15,1); sx/=m; sy/=m;
      const bg='radial-gradient(circle at '+Math.round((sx*0.5+0.5)*100)+'% '+Math.round((-sy*0.5+0.5)*100)+'%, rgba(255,96,32,0.7) 0%, rgba(255,64,20,0.3) 24%, rgba(255,40,10,0) 60%)'; if(bg!==E.bg){ E.bg=bg; el.style.background=bg; }
      el.style.opacity=((0.42+0.06*Math.sin(now*0.003)+b*0.5)*Math.max(0.6,Math.min(1,1.25-hd/130))).toFixed(3); } } }
// ============================================================================
// 城の地下・石の迷路 cn_gates の置き物(2026-12-28 オーナー「八卦の陣は実際に迷路を作って。正解の門以外は振り出しに戻る」)。地図は regions/make_cn_gates.py が作る。しかけ(入口へ戻る・石のゆれ)は cn_story.js。
// ============================================================================
const CN_GLYPH={};
function cnGlyphMat(ch,floor){ const k=ch+(floor?'f':''); if(CN_GLYPH[k]) return CN_GLYPH[k]; const [c,x]=canvas(256,256); x.fillStyle=floor?'#2b2a33':'#3b3944'; x.fillRect(0,0,256,256); x.strokeStyle=floor?'#6d6878':'#8a8494'; x.lineWidth=10; x.strokeRect(9,9,238,238);
  x.fillStyle=floor?'#d9c58c':'#f6e4b0'; x.font='900 '+(ch.length>1?64:190)+'px "Yu Mincho","Hiragino Mincho ProN","Noto Serif JP",serif'; x.textAlign='center'; x.textBaseline='middle'; const L=ch.split('\n'); L.forEach((t,i)=>x.fillText(t,128,L.length>1?(128+(i-(L.length-1)/2)*74):140));
  const t=new THREE.CanvasTexture(c); t.anisotropy=4; return CN_GLYPH[k]=new THREE.MeshBasicMaterial({map:t,color:floor?0x9a958c:0xd8d2c4}); }
// 門の石(両わきの柱と、上の横石)。正しい門(live)は、ゆらすために cn_story.js が別に作る
function cnGateParts(M,w,h,y){ for(const s of [-1,1]) CUR.B.add(rbox(1.0,h+0.1,1.7,0.1,1),MAT.stone,local(M,s*(w/2-0.1),(h+0.1)/2,0),{col:0x77717f,ao:y,vary:0.1,wob:0.03}); CUR.B.add(rbox(w+1.6,0.9,1.8,0.1,1),MAT.stone,local(M,0,h+0.45,0),{col:0x625d6b,vary:0.1,wob:0.02}); }
// 字の付いた門。{t:'cngate',x,z,rot,ch,w,h,live}  rot=0 で字の板が南(+Z)を向く。門の前の床にも同じ字(どの向きからでも読める)
OB.cngate=(o)=>{ const y=G(o.x,o.z), rot=(o.rot||0)*DEG, M=T(o.x,y,o.z,rot), w=o.w||5, h=o.h||3.2; if(!o.live) cnGateParts(M,w,h,y);
  P_(rbox(3.1,3.1,0.5,0.08,1),0x4a4654,local(M,0,h+0.9+1.55,-0.2),{vary:0.06});
  const pl=new THREE.Mesh(cached('cnGl25',()=>{ const g=new THREE.PlaneGeometry(2.6,2.6); g._cached=true; return g; }),cnGlyphMat(o.ch)); _v.set(0,h+0.9+1.55,0.07).applyMatrix4(M); pl.position.copy(_v); pl.rotation.y=rot; CUR.extra.push(pl);
  if(!o.live){ const fl=cnGateFloor(o.ch); _v.set(0,0.07,2.6).applyMatrix4(M); fl.position.copy(_v); CUR.extra.push(fl); } };   // 正しい門(live)の床の字は、ゆらすために cn_story.js が置く
function cnGateFloor(ch){ const fl=new THREE.Mesh(cached('cnGl26',()=>{ const g=new THREE.PlaneGeometry(2.6,2.6); g._cached=true; return g; }),cnGlyphMat(ch,1)); fl.rotation.x=-Math.PI/2; return fl; }
// 碑文の石(三の間)。{t:'cnstele',x,z,rot}
OB.cnstele=(o)=>{ const y=G(o.x,o.z), rot=(o.rot||0)*DEG, M=T(o.x,y,o.z,rot); P_(rbox(5.0,0.5,1.6,0.08,1),0x5a5664,local(M,0,0.25,0)); P_(rbox(4.4,4.0,0.7,0.1,1),0x4a4654,local(M,0,2.5,0),{vary:0.06,ao:y});
  const pl=new THREE.Mesh(cached('cnGl40',()=>{ const g=new THREE.PlaneGeometry(4.0,3.6); g._cached=true; return g; }),cnGlyphMat('日は\n京の 上に\nのぼる')); _v.set(0,2.55,0.37).applyMatrix4(M); pl.position.copy(_v); pl.rotation.y=rot; CUR.extra.push(pl); addCol({t:'b',x:o.x,z:o.z,hw:2.5,hd:0.8,rot,top:y+4.5}); };
// 小さな足あと(覆面のくつ)。{t:'cnprints',pts}
OB.cnprints=(o)=>{ let side=1; for(let k=0;k<o.pts.length-1;k++){ const [ax,az]=o.pts[k],[bx,bz]=o.pts[k+1], L=Math.hypot(bx-ax,bz-az), ry=Math.atan2(bx-ax,bz-az), n=Math.max(1,Math.round(L/0.9)); for(let i=0;i<n;i++){ const t=(i+0.5)/n, x=lerp(ax,bx,t)+Math.cos(ry)*side*0.16, z=lerp(az,bz,t)-Math.sin(ry)*side*0.16; side=-side; CUR.B.add(cyl(0.5,0.5,0.03,10),MAT.glow,T(x,G(x,z)+0.05,z,ry,0.22,1,0.5),{col:0x8fa6c4,shadow:false}); } } };
// 石の虎(いちばん奥の広間)と、足あとのくぼみ二つ(左=銅のみぞ・右=水のみぞ)。{t:'cntiger',x,z,rot}
OB.cntiger=(o)=>{ const y=G(o.x,o.z)+0.9, M=T(o.x,y,o.z,(o.rot||0)*DEG,2.4), st=0x9a96a2, st2=0x7f7b88;
  P_(rbox(1.5,0.5,2.6,0.08,1),st2,local(M,0,0.25,0),{ao:y}); P_(rbox(1.0,1.0,2.0,0.3,1),st,local(M,0,1.05,-0.15),{vary:0.05}); P_(sph(0.5,12,10),st,local(M,0,1.75,0.85)); P_(rbox(0.5,0.3,0.4,0.1,1),st,local(M,0,1.6,1.25));
  for(const s of [-1,1]){ P_(prism(0.26,0.3,0.14),st2,local(M,s*0.3,2.22,0.8)); P_(sph(0.07,6,5),0x2a2630,local(M,s*0.2,1.86,1.26)); P_(rbox(0.3,0.9,0.34,0.1,1),st,local(M,s*0.36,0.75,0.7)); P_(rbox(0.3,0.8,0.4,0.1,1),st,local(M,s*0.36,0.7,-0.9)); for(let i=0;i<4;i++) P_(rbox(0.06,0.5,0.32,0.02,1),st2,local(M,s*0.5,1.1,-0.8+i*0.42)); }
  P_(cyl(0.09,0.05,1.5,8),st,local(M,0.2,1.2,-1.5,0,1,1,1,0.9)); addCol({t:'b',x:o.x,z:o.z,hw:2.0,hd:3.4,rot:(o.rot||0)*DEG,top:y+6});
  for(const s of [-1,1]){ const px=o.x+s*2.6, pz=o.z+7.6, gy=G(px,pz); P_(cyl(1.15,1.15,0.06,18),0x15171f,T(px,gy+0.04,pz)); for(const [dx,dz] of [[-0.8,-1.25],[-0.28,-1.55],[0.28,-1.55],[0.8,-1.25]]) P_(cyl(0.3,0.3,0.06,10),0x15171f,T(px+dx,gy+0.04,pz+dz));
    for(let i=0;i<6;i++){ const t=i/6, x=px+s*(-0.2+Math.sin(t*3)*0.5)-s*t*1.6, z=pz-1.9-t*3.6; CUR.B.add(rbox(0.22,0.05,0.75,0.02,1),MAT.glow,T(x,gy+0.05,z,s*0.3),{col:s<0?0xc77b3a:0x4fb3d9,shadow:false}); } } };
// ============================================================================
// 北の城 cn_genbu・城のあと cn_genbu2 の置き物(2026-12-28 オーナー「普通に中国広いから飛行機か新幹線でゲンブのマップに行ったりしないと」)。地図は regions/make_cn_genbu.py が作る。
//  城は白い石・雪・とう(城はゲンブの背中の上)。門のとびら・落ちた床は story/cn_story.js の「北の城」が別に作る(開く・落ちる)。読める字は書かない。
// ============================================================================
const GBP={ wall:['#eceff2','#e3e7eb','#f2f4f6','#d9dee4'], snow:0xf8fbfd, snow2:0xe6eef5, roof:0x5d7388, roof2:0x4d6276, blk:0x2c2e38, blk2:0x3a3d49, jade:0x7fe0c0, ice:0xbfe3f4, win:0x35455a };
// 白い石の城のかべ(石積みの線・上に のこぎりの形のかべと雪・細いまど)。{t:'gbwall',pts,h,th,low}  low=部屋の仕切り(低い・のこぎりなし)
OB.gbwall=(o)=>{ const R=rng(((o.pts[0][0]*5+o.pts[0][1]*11)|0)+1301), h=o.h||6, th=o.th||2.4, low=!!o.low;
  for(let k=0;k<o.pts.length-1;k++){ const [ax,az]=o.pts[k],[bx,bz]=o.pts[k+1], L=Math.hypot(bx-ax,bz-az), n=Math.max(1,Math.round(L/2.4)), ry=Math.atan2(-(bz-az),bx-ax), sl=L/n, cs=Math.cos(ry), sn=Math.sin(ry);
    for(let i=0;i<n;i++){ const t=(i+0.5)/n, x=lerp(ax,bx,t), z=lerp(az,bz,t), y=G(x,z), c=c24(GBP.wall,R);
      P_(rbox(sl+0.04,h+0.6,th,0.07,1),c,T(x,y+h/2-0.3,z,ry),{ao:y,aoH:low?1.2:2.2,vary:0.03});
      for(let b=1;b<(low?2:4);b++) P_(U1(),0xc9d1da,T(x,y+h*b/(low?2:4),z,ry,sl+0.06,0.06,th+0.05),{shadow:false});   // 石積みの よこの線
      P_(U1(),0xc9d1da,T(x+cs*sl*(R()*0.6-0.3),y+h*(low?0.25:0.375),z-sn*sl*(R()*0.6-0.3),ry,0.06,h*(low?0.5:0.25),th+0.05),{shadow:false}); P_(U1(),0xc9d1da,T(x+cs*sl*(R()*0.6-0.3),y+h*(low?0.75:0.625),z-sn*sl*(R()*0.6-0.3),ry,0.06,h*(low?0.5:0.25),th+0.05),{shadow:false});
      P_(rbox(sl+0.1,0.26,th+0.2,0.05,1),0xf4f7f9,T(x,y+h+0.02,z,ry));
      if(!low){ for(let m=0;m<2;m++){ const off=(m-0.5)*sl*0.5; P_(rbox(sl*0.3,0.6,th*0.36,0.05,1),c,T(x+cs*off,y+h+0.42,z-sn*off,ry)); P_(rbox(sl*0.34,0.14,th*0.42,0.05,1),GBP.snow,T(x+cs*off,y+h+0.76,z-sn*off,ry),{shadow:false}); }
        if((i+k)%3===1){ P_(U1(),GBP.win,T(x,y+h*0.6,z,ry,0.36,1.2,th+0.08),{shadow:false}); } }
      else if(R()<0.3) P_(blob(i+k,0.22,8,5),GBP.snow,T(x,y+h+0.2,z,ry,sl*0.4,0.14,th*0.5),{vary:0.02,shadow:false});
      addCol({t:'b',x,z,hw:sl/2+0.02,hd:th/2,rot:ry,top:y+h}); } } };
// 白い石の丸いとう(とんがり屋根に雪)。{t:'gbtower',x,z,r,h,keep}  keep=大きなとう(まどの段が多い・上に小さなとう)
OB.gbtower=(o)=>{ const R=rng(((o.x*13+o.z*29)|0)+1311), y=G(o.x,o.z)-0.4, r=o.r||3, h=o.h||12, n=Math.max(3,Math.round(h/2.2)), M=T(o.x,y,o.z,R()*6.28);
  for(let i=0;i<n;i++){ const k=1-i/n*0.1; P_(cyl(r*k*0.985,r*k,h/n+0.02,16),c24(GBP.wall,R),local(M,0,(i+0.5)*h/n,0,i*0.4),{vary:0.05,ao:i<2?y:undefined,aoH:2.5}); }
  P_(cyl(r*0.9+0.45,r*0.9+0.3,0.5,16),0xe3e7eb,local(M,0,h+0.2,0)); for(let i=0;i<10;i++){ const a=i/10*6.283; P_(U1(),0xeceff2,local(M,Math.sin(a)*(r*0.9+0.3),h+0.75,Math.cos(a)*(r*0.9+0.3),a,0.55,0.6,0.4)); }
  const rh=r*1.7+1.2; P_(cyl(0,r*0.9+0.25,rh,14),GBP.roof,local(M,0,h+0.45+rh/2,0),{vary:0.05}); P_(cyl(0,(r*0.9+0.25)*0.62,rh*0.62,14),GBP.snow,local(M,0,h+0.45+rh*0.7,0),{vary:0.02}); P_(cyl(0.05,0.08,1.4,6),0xc9d2da,local(M,0,h+0.45+rh+0.6,0));
  const nw=o.keep?4:2; for(let j=0;j<nw;j++) for(let i=0;i<4;i++){ const a=i*1.571+0.4+j*0.5, yy=h*(0.34+0.5*j/nw); P_(U1(),GBP.win,local(M,Math.sin(a)*r*0.95,yy,Math.cos(a)*r*0.95,a,0.55,1.25,0.18),{shadow:false}); CUR.B.add(U1(),MAT.glow,local(M,Math.sin(a)*r*0.96,yy,Math.cos(a)*r*0.96,a,0.3,0.9,0.16),{col:0xffd9a0,shadow:false}); }
  if(o.keep){ for(let i=0;i<3;i++){ const a=i*2.094+0.5; P_(cyl(0.7,0.8,4.6,10),c24(GBP.wall,R),local(M,Math.sin(a)*r*0.86,h-1.2,Math.cos(a)*r*0.86)); P_(cyl(0,1.0,2.4,10),GBP.roof2,local(M,Math.sin(a)*r*0.86,h+2.3,Math.cos(a)*r*0.86)); P_(cyl(0,0.62,1.4,10),GBP.snow,local(M,Math.sin(a)*r*0.86,h+2.9,Math.cos(a)*r*0.86)); } }
  for(let i=0;i<5;i++){ const a=R()*6.28, s=0.5+R()*0.5; P_(blob(i,0.25,8,5),GBP.snow,local(M,Math.sin(a)*(r+0.3),0.55,Math.cos(a)*(r+0.3),a,s*1.5,s*0.55,s),{vary:0.02,shadow:false}); }
  addCol({t:'c',x:o.x,z:o.z,r:r+0.1,top:y+h+rh}); };
// 城の南の門(白い石の柱と、上のはり・小さな屋根)。{t:'gbgate',x,z,rot,w,h}  rot=0 で南北に通る
OB.gbgate=(o)=>{ const y=G(o.x,o.z), rot=(o.rot||0)*DEG, M=T(o.x,y,o.z,rot), w=o.w||4.8, h=o.h||5.4, R=rng(((o.x*3+o.z*7)|0)+1321);
  for(const s of [-1,1]){ P_(rbox(2.4,h+1.6,3.6,0.14,1),c24(GBP.wall,R),local(M,s*(w/2+1.2),(h+1.6)/2-0.3,0),{ao:y,aoH:2,vary:0.04}); for(let b=1;b<4;b++) P_(U1(),0xc9d1da,local(M,s*(w/2+1.2),(h+1.6)*b/4-0.3,0,0,2.46,0.06,3.66),{shadow:false}); _v.set(s*(w/2+1.2),0,0).applyMatrix4(M); addCol({t:'b',x:_v.x,z:_v.z,hw:1.25,hd:1.85,rot,top:y+h+9});
    P_(cyl(0,1.5,2.6,8),GBP.roof,local(M,s*(w/2+1.2),h+2.6,0)); P_(cyl(0,0.95,1.6,8),GBP.snow,local(M,s*(w/2+1.2),h+3.2,0)); CUR.B.add(sph(0.2,8,6),MAT.glow,local(M,s*(w/2-0.15),2.6,1.95),{col:0xffd9a0,shadow:false}); FX.lamps.push([_v.x,y+2.6,_v.z]); }
  P_(rbox(w+0.5,1.3,3.2,0.1,1),0xe3e7eb,local(M,0,h+0.65,0),{vary:0.04}); P_(rbox(w+1.2,0.4,3.6,0.08,1),0xf2f4f6,local(M,0,h+1.5,0)); P_(blob(3,0.2,8,5),GBP.snow,local(M,0,h+1.95,0,0,w*0.5,0.32,1.5),{shadow:false});
  P_(lathe('gbemb',[[0,0],[0.9,0.02],[0.82,0.2],[0.5,0.34],[0,0.4]],6),0x5d7388,local(M,0,h+0.6,1.64,0,1,1,1,Math.PI/2)); };
// 黒い石の亀の門(とびらは cn_story.js が別に作る=開く)。{t:'genbugate',x,z,rot,w,h,kind}  kind 1=亀のこうら(九つの部屋) / 2=亀と蛇
OB.genbugate=(o)=>{ const y=G(o.x,o.z), rot=(o.rot||0)*DEG, M=T(o.x,y,o.z,rot), w=o.w||4.6, h=o.h||4.4;
  for(const s of [-1,1]){ CUR.B.add(rbox(1.7,h+0.2,2.2,0.12,1),MAT.stone,local(M,s*(w/2+0.85),(h+0.2)/2-0.1,0),{col:GBP.blk2,ao:y,aoH:1.5,vary:0.06}); _v.set(s*(w/2+0.85),0,0).applyMatrix4(M); addCol({t:'b',x:_v.x,z:_v.z,hw:0.9,hd:1.15,rot,top:y+h+6});
    CUR.B.add(U1(),MAT.glow,local(M,s*(w/2+0.02),h*0.5,1.12,0,0.07,h*0.7,0.07),{col:GBP.jade,shadow:false}); }
  CUR.B.add(rbox(w+3.6,1.1,2.4,0.1,1),MAT.stone,local(M,0,h+0.55,0),{col:GBP.blk,vary:0.05}); P_(rbox(w+4.2,0.35,2.7,0.06,1),GBP.blk2,local(M,0,h+1.25,0)); P_(blob(5,0.2,8,5),GBP.snow,local(M,0,h+1.6,-0.2,0,w*0.62,0.26,1.0),{shadow:false});
  // 上のかざり: 亀のこうら(六角のもよう)。kind 2 は蛇がまきつく
  const cy=h+2.5; CUR.B.add(lathe('gbshell',[[0,0],[1.5,0.04],[1.42,0.3],[1.0,0.62],[0.4,0.8],[0,0.84]],6),MAT.stone,local(M,0,cy,0.4,0,1,1,1,Math.PI/2),{col:0x23252e,vary:0.04});
  for(let i=0;i<7;i++){ const a=i===0?0:(i-1)/6*6.283, d=i===0?0:0.82; CUR.B.add(cyl(0.3,0.3,0.06,6),MAT.glow,local(M,Math.sin(a)*d,cy+Math.cos(a)*d,1.2-(i?0.34:0.0),0,1,1,1,Math.PI/2),{col:GBP.jade,shadow:false}); }
  P_(sph(0.36,8,6),0x23252e,local(M,0,cy+1.7,0.55)); for(const s of [-1,1]){ CUR.B.add(sph(0.07,6,5),MAT.glow,local(M,s*0.16,cy+1.78,0.86),{col:GBP.jade,shadow:false}); P_(rbox(0.5,0.3,0.3,0.1,1),0x23252e,local(M,s*1.5,cy+0.9,0.4)); P_(rbox(0.5,0.3,0.3,0.1,1),0x23252e,local(M,s*1.5,cy-0.9,0.4)); }
  if(o.kind===2){ CUR.B.add(cached('gbsnake',()=>new THREE.TorusGeometry(1.75,0.17,7,26,5.2)),MAT.stone,local(M,0,cy,0.75,0,1,1,1,0,0.6),{col:0x4a5a52}); P_(sph(0.26,8,6),0x4a5a52,local(M,1.52,cy+0.95,0.8)); CUR.B.add(sph(0.06,6,5),MAT.glow,local(M,1.6,cy+1.05,1.02),{col:0xffd36b,shadow:false}); } };
// 氷の湖の氷(平らな氷の板・白いひび・雪のたまり)。{t:'icesheet',x,z,r,y}
OB.icesheet=(o)=>{ const R=rng(1337), r=o.r||26, y=(o.y!=null?o.y:G(o.x,o.z))+0.005;
  CUR.B.add(cyl(r,r,0.06,56),MAT.win,T(o.x,y,o.z),{col:GBP.ice,shadow:false}); CUR.B.add(cyl(r*0.72,r*0.72,0.07,40),MAT.win,T(o.x+r*0.06,y+0.004,o.z-r*0.04),{col:0xa9d6ee,shadow:false}); CUR.B.add(cyl(r*0.36,r*0.36,0.08,28),MAT.win,T(o.x-r*0.1,y+0.008,o.z+r*0.08),{col:0x9acbe8,shadow:false});
  for(let i=0;i<26;i++){ let a=R()*6.283, d=R()*r*0.8, x=o.x+Math.cos(a)*d, z=o.z+Math.sin(a)*d, dir=R()*6.283; for(let k=0;k<5;k++){ const L=1.6+R()*3.2, nx=x+Math.cos(dir)*L, nz=z+Math.sin(dir)*L; if(Math.hypot(nx-o.x,nz-o.z)>r-1) break; P_(U1(),0xf4fbff,T((x+nx)/2,y+0.05,(z+nz)/2,Math.atan2(-(nz-z),nx-x),L,0.02,0.07+R()*0.05),{shadow:false}); x=nx; z=nz; dir+=(R()-0.5)*1.5; } }
  for(let i=0;i<22;i++){ const a=R()*6.283, d=Math.sqrt(R())*(r-2), s=0.8+R()*1.8; P_(blob(i,0.25,8,5),GBP.snow,T(o.x+Math.cos(a)*d,y+0.04,o.z+Math.sin(a)*d,R()*6,s*1.5,0.08,s),{vary:0.02,shadow:false}); }
  for(let i=0;i<34;i++){ const a=i/34*6.283+R()*0.1, s=1.2+R()*1.4; P_(blob(i,0.25,8,5),GBP.snow,T(o.x+Math.cos(a)*(r-0.3),y+0.1,o.z+Math.sin(a)*(r-0.3),a,s*1.6,0.3,s),{vary:0.02,shadow:false}); } };
// 小さな駅(白い乗り場・細い柱の屋根・灯り・腰かけ・字のない札)。{t:'gbstation',x,z,w,d}  線路は北がわ(-Z)ではなく南がわ(+Z)
OB.gbstation=(o)=>{ const w=o.w||22, d=o.d||3.4, y=G(o.x,o.z), M=T(o.x,y,o.z,0);
  P_(rbox(w,0.5,d,0.08,1),0xe9edf1,local(M,0,0.2,0),{vary:0.03,ao:y}); CUR.B.add(U1(),MAT.glow,local(M,0,0.47,d/2-0.18,0,w-0.6,0.03,0.12),{col:0xffd36b,shadow:false});
  const rw=w*0.46; for(const s of [-1,1]) for(const q of [-1,1]) P_(cyl(0.09,0.11,3.0,8),0xdfe4e9,local(M,-w*0.2+s*rw/2,1.9,q*(d/2-0.5)));
  P_(rbox(rw+1.2,0.16,d+0.9,0.06,1),0x5d7388,local(M,-w*0.2,3.45,0,0,1,1,1,0.06)); P_(rbox(rw+0.7,0.2,d+0.3,0.09,1),GBP.snow,local(M,-w*0.2,3.6,0.05,0,1,1,1,0.06),{shadow:false});
  CUR.B.add(U1(),MAT.glow,local(M,-w*0.2,3.3,0,0,rw*0.7,0.05,0.1),{col:0x8fe4ff,shadow:false}); FX.lamps.push([o.x-w*0.2,y+3.2,o.z]);
  P_(rbox(2.2,0.12,0.6,0.05,1),0xf1f4f7,local(M,-w*0.2,0.95,-0.9)); for(const s of [-1,1]) P_(rbox(0.12,0.5,0.5,0.03,1),0xcfd6dd,local(M,-w*0.2+s*0.9,0.7,-0.9));
  P_(cyl(0.06,0.07,2.4,8),0xdfe4e9,local(M,w*0.3,1.6,-d/2+0.4)); P_(rbox(2.4,0.9,0.1,0.04,1),0xf4f6f8,local(M,w*0.3,2.6,-d/2+0.4)); P_(rbox(2.4,0.14,0.12,0.03,1),0x26335f,local(M,w*0.3,2.24,-d/2+0.4));
  for(let i=0;i<3;i++) P_(rbox(1.0,0.7+i*0.15,0.9,0.1,1),[0xc9cdd2,0x8fa3ad,0xd7d3c8][i],local(M,w*0.42-i*1.2,0.85+i*0.07,0.3,i*0.3),{vary:0.04});
  addCol({t:'b',x:o.x-w*0.2,z:o.z-0.9,hw:1.2,hd:0.4,rot:0,top:y+1.2}); };
// 石だたみのすき間から上がる白い湯気(あたたかい庭)。{t:'gbsteam',x,z,s}
OB.gbsteam=(o)=>{ const R=rng(((o.x*17+o.z*7)|0)+1341), s=o.s||1, y=G(o.x,o.z);
  P_(cyl(0.9*s,0.9*s,0.03,10),0x5a6470,T(o.x,y+0.03,o.z,R()*6),{shadow:false}); for(let i=0;i<3;i++) P_(U1(),0x39414c,T(o.x+(R()-0.5)*0.6*s,y+0.05,o.z+(R()-0.5)*0.6*s,R()*3,1.2*s,0.02,0.07),{shadow:false});
  const B=new Builder(), save=CUR.B; CUR.B=B; for(let i=0;i<6;i++) B.add(sph(1,10,8),MAT.holo,T((R()-0.5)*0.5+i*0.14,0.3+i*0.62,(R()-0.5)*0.5,0,(0.34+i*0.15)*s,0.5*s,(0.34+i*0.15)*s),{col:0xb9c4cc,shadow:false});
  CUR.B=save; const g=new THREE.Group(); B.build(g); g.position.set(o.x,y+0.2,o.z); CUR.extra.push(g); CUR.dyn.push({k:'steam',g,ph:(o.x*0.37+o.z*0.11)}); };
// 雪のたまり。{t:'gbsnowpile',x,z,s}
OB.gbsnowpile=(o)=>{ const R=rng(((o.x*7+o.z*3)|0)+1351), s=o.s||1, y=G(o.x,o.z); for(let i=0;i<4;i++){ const q=s*(0.6+R()*0.7); P_(blob(i,0.25,9,6),i%2?GBP.snow2:GBP.snow,T(o.x+(R()-0.5)*1.6*s,y+q*0.25,o.z+(R()-0.5)*1.2*s,R()*6,q*1.4,q*0.55,q*1.1),{vary:0.02}); } addCol({t:'c',x:o.x,z:o.z,r:0.9*s}); };
// 雪だるま(亀の形=かめだるま)。{t:'gbsnowman',x,z,flat}  flat=ふまれてつぶれた
OB.gbsnowman=(o)=>{ const y=G(o.x,o.z), M=T(o.x,y,o.z,0.5); if(o.flat){ P_(blob(2,0.3,9,6),GBP.snow,local(M,0,0.08,0,0,1.1,0.14,0.9),{shadow:false}); P_(blob(4,0.3,8,5),GBP.snow2,local(M,0.5,0.1,0.3,0,0.4,0.12,0.36),{shadow:false}); CUR.B.add(cyl(0.34,0.36,0.02,10),MAT.v,local(M,-0.1,0.2,0.05),{col:0xcfd9e2,shadow:false}); return; }
  P_(blob(2,0.12,10,7),GBP.snow,local(M,0,0.36,0,0,0.9,0.5,0.75)); P_(sph(0.3,10,8),GBP.snow,local(M,0,0.45,0.82)); for(const s of [-1,1]){ P_(sph(0.045,6,5),0x23252e,local(M,s*0.12,0.54,1.08)); P_(blob(1,0.1,7,5),GBP.snow2,local(M,s*0.72,0.14,0.42,0,0.26,0.14,0.2)); P_(blob(1,0.1,7,5),GBP.snow2,local(M,s*0.72,0.14,-0.4,0,0.26,0.14,0.2)); }
  addCol({t:'c',x:o.x,z:o.z,r:0.8}); };
// すてられた布(雪の上)。{t:'gbcloth',x,z}
OB.gbcloth=(o)=>{ const y=G(o.x,o.z); P_(rbox(0.9,0.04,0.22,0.02,1),0xf1ead8,T(o.x,y+0.05,o.z,0.7),{shadow:false}); P_(rbox(0.5,0.04,0.2,0.02,1),0xe6dcc4,T(o.x+0.4,y+0.06,o.z+0.3,-0.4),{shadow:false}); };
// 火のまわりの ねどこ(毛布・低い台と湯のみ・石とりの板)。{t:'gbcamp',x,z}
OB.gbcamp=(o)=>{ const y=G(o.x,o.z), R=rng(1361); const mats=[[-3.2,1.2,0.3,0x8a5a4a],[2.9,1.6,-0.3,0x4a6a8a],[0.4,3.4,1.5,0x6a7a56]];
  for(const [dx,dz,ry,c] of mats){ const M=T(o.x+dx,y,o.z+dz,ry); P_(rbox(1.1,0.1,2.2,0.05,1),0xe9e4da,local(M,0,0.06,0),{shadow:false}); P_(rbox(1.1,0.16,1.5,0.07,1),c,local(M,0,0.15,0.3),{vary:0.05,shadow:false}); P_(rbox(0.8,0.16,0.4,0.07,1),0xf4f1ea,local(M,0,0.14,-0.85),{shadow:false}); }
  { const M=T(o.x-2.2,y,o.z-2.6,0.3); P_(rbox(1.3,0.34,0.9,0.05,1),0x8a6a46,local(M,0,0.17,0)); for(let i=0;i<3;i++){ P_(cyl(0.09,0.07,0.14,10),0xf1ede6,local(M,-0.4+i*0.4,0.41,0.1*(i%2))); } addCol({t:'b',x:o.x-2.2,z:o.z-2.6,hw:0.7,hd:0.5,rot:0.3,top:y+0.5}); }
  { const M=T(o.x+2.6,y,o.z-2.4,-0.4); P_(rbox(1.0,0.2,1.0,0.04,1),0xb99a66,local(M,0,0.1,0)); for(let i=0;i<14;i++){ const a=(R()-0.5)*0.8, b=(R()-0.5)*0.8; P_(cyl(0.055,0.055,0.03,8),i%2?0x1c1d22:0xf6f6f2,local(M,Math.round(a*8)/8,0.22,Math.round(b*8)/8),{shadow:false}); } addCol({t:'b',x:o.x+2.6,z:o.z-2.4,hw:0.5,hd:0.5,rot:-0.4,top:y+0.4}); } };
// 星の形の石の床(何百もの星の石。いくつかは うすく光る)。{t:'starfloor',x0,z0,x1,z1,n,seed}
function gbStarGeo(){ return cached('gbstar',()=>{ const s=new THREE.Shape(); for(let i=0;i<10;i++){ const a=i/10*6.283-1.5708, r=i%2?0.42:1; if(i) s.lineTo(Math.cos(a)*r,Math.sin(a)*r); else s.moveTo(Math.cos(a)*r,Math.sin(a)*r); } s.closePath(); const g=new THREE.ExtrudeGeometry(s,{depth:0.05,bevelEnabled:false}); g.rotateX(-Math.PI/2); return g; }); }
OB.starfloor=(o)=>{ const R=rng(o.seed||21), g=gbStarGeo(), n=o.n||200, w=o.x1-o.x0, d=o.z1-o.z0, nx=Math.round(Math.sqrt(n*w/d)), nz=Math.round(n/nx);
  for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const x=o.x0+(i+0.5+(j%2)*0.5-0.25)*w/nx+(R()-0.5)*0.25, z=o.z0+(j+0.5)*d/nz+(R()-0.5)*0.25, y=G(x,z), s=0.42+R()*0.14, lit=R()<0.12;
    if(lit) CUR.B.add(g,MAT.glow,T(x,y+0.03,z,R()*6.28,s,1,s),{col:0xcfe9ff,shadow:false}); else P_(g,[0x8f98a6,0xa3abb8,0x7d8795,0xb4bcc8][(R()*4)|0],T(x,y+0.02,z,R()*6.28,s,1,s),{vary:0.05,shadow:false}); } };
// 大きなあな(ゲンブが立ち上がったあと)の底と、ふちの岩。{t:'gbpit',x,z,r}
OB.gbpit=(o)=>{ const R=rng(1371), r=o.r||43; P_(cyl(r-3,r-3,0.1,48),0x1b1e26,T(o.x,-8.6,o.z),{shadow:false}); P_(cyl(r*0.6,r*0.6,0.12,40),0x12141a,T(o.x,-8.55,o.z),{shadow:false});
  for(let i=0;i<46;i++){ const a=i/46*6.283+R()*0.1, d=r+0.6+R()*2.2, x=o.x+Math.cos(a)*d, z=o.z+Math.sin(a)*d, y=G(x,z), s=0.7+R()*1.5; if(Math.hypot(x-10,z+84)<8) continue; P_(blob(i,0.3,8,6),R()<0.5?GBP.snow:0x9aa3ad,T(x,y+s*0.3,z,R()*6,s*1.3,s*0.7,s),{vary:0.06}); if(s>1.3) addCol({t:'c',x,z,r:s*0.9}); }
  for(let i=0;i<30;i++){ const a=R()*6.283, d=(r-9)*Math.sqrt(R()), s=1.5+R()*3; P_(blob(i,0.3,8,6),0x3a3f4a,T(o.x+Math.cos(a)*d,-8.4,o.z+Math.sin(a)*d,R()*6,s,s*0.5,s),{vary:0.08,shadow:false}); } };
// ---- 雪の地図(snowLook)では、家の屋根・岩・倉の上に雪をのせる(雪の山 cn_kunlun の家と岩は ほかの地図と同じ部品なので、ここで足す) ----
{ const SN=0xf6f9fc, on=()=>typeof D!=='undefined'&&D&&D.snowLook;
  const _wh=OB.whouse; OB.whouse=(o)=>{ _wh(o); if(!on()) return; const rot=(o.rot||0)*DEG, w=o.w||6, d=o.d||5, h=o.h||3, kind=o.kind||'glass', base=o.base!=null?o.base:0.5, y0=footY(o.x,o.z,w,d,rot), M=T(o.x,y0,o.z,rot);
    if(kind==='round'){ const r=Math.min(w,d)/2; P_(cyl(r+0.3,r+0.42,0.2,22),SN,local(M,0,base+h+0.27,0),{shadow:false}); return; } if(kind==='barn') return;
    if(kind==='two'){ const w2=w*0.62, d2=d*0.7, ox=w*0.14, oz=d*0.2; P_(rbox(w2+0.8,0.2,d2+0.8,0.09,1),SN,local(M,ox,base+h+0.2+2.5+0.27,oz),{shadow:false}); P_(rbox(w*0.3,0.16,d+0.6,0.07,1),SN,local(M,-w*0.36,base+h+0.25,0),{shadow:false}); return; }
    P_(rbox(w+0.8,0.2,d+0.8,0.09,1),SN,local(M,0,base+h+0.27,0),{shadow:false}); for(let i=0;i<3;i++) P_(blob(i,0.25,8,5),0xe9f0f7,local(M,(i-1)*w*0.3,base+h+0.36,(i%2-0.5)*d*0.4,i,w*0.16,0.09,d*0.2),{shadow:false}); };
  const _fb=OB.fbld; OB.fbld=(o)=>{ _fb(o); if(!on()||o.taper) return; const rot=(o.rot||0)*DEG, w=o.w||8, d=o.d||8, n=o.n||3, fh=o.fh||3.2, h=n*fh+0.35, y0=footY(o.x,o.z,w,d,rot), M=T(o.x,y0,o.z,rot); P_(rbox(w+0.3,0.22,d+0.3,0.1,1),SN,local(M,0,h+0.16,0),{shadow:false}); };
  const _rk=OB.rock; OB.rock=(o)=>{ _rk(o); if(!on()) return; const R=rng(((o.x*23+o.z*19)|0)+5), y=G(o.x,o.z), s=(0.4+R()*0.9)*(o.s||1); if(s<0.5) return; P_(blob(((o.x*3)|0)+1,0.25,8,5),SN,T(o.x,y+s*0.18+s*0.4,o.z,R()*6,s*0.74,s*0.26,s*0.66),{vary:0.02,shadow:false}); };
  const _bd=OB.boulder; OB.boulder=(o)=>{ _bd(o); if(!on()||o.flat) return; const r=o.r||1.6, hk=o.hk||0.7, y=G(o.x,o.z); P_(blob(((o.x*3+o.z)|0)+4,0.25,9,6),SN,T(o.x,y+r*hk*0.38+r*hk*0.66,o.z,0.4,r*0.72,r*hk*0.3,r*0.66),{vary:0.02,shadow:false}); }; }

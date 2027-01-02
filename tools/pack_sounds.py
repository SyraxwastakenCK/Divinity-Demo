"""The recordings as real mp3 files: assets_N.js (what tools/cinema makes) -> sounds_N.mp3, the recordings one after another, and sounds_N.json,
   where each begins and how long it is. Not a byte of a recording changes; text (base64) took a third more room.
   python3 tools/pack_sounds.py <dist folder> [N ...]   the assets_N.js are taken away after every recording has been compared"""
import sys,os,re,json,base64
D=sys.argv[1]
for n in(sys.argv[2:] or ['10','11','18','23','26','32','37']):
    f='%s/assets_%s.js'%(D,n)
    if not os.path.exists(f):continue
    t=open(f).read();i=t.index('window.CINE_AUDIO={')+18 if 'window.CINE_AUDIO={' in t else t.index(',B={')+3
    J=json.JSONDecoder().raw_decode(t[i:])[0];b=bytearray();a={}
    for k,v in J['a'].items():r=base64.b64decode(v);a[k]=[len(b),len(r)];b+=r
    open('%s/sounds_%s.mp3'%(D,n),'wb').write(b);J['a']=a;open('%s/sounds_%s.json'%(D,n),'w').write(json.dumps(J,separators=(',',':'),ensure_ascii=False))
    B=open('%s/sounds_%s.mp3'%(D,n),'rb').read();O=json.JSONDecoder().raw_decode(t[i:])[0]['a'];Q=json.load(open('%s/sounds_%s.json'%(D,n)))['a']
    assert list(O)==list(Q) and all(base64.b64encode(B[p:p+l]).decode()==O[k] for k,(p,l) in Q.items()),n
    os.remove(f);print(n,len(a),'recordings',len(t),'->',len(B))

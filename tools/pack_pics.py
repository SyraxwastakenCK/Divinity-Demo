"""The largest files of pictures as bytes: dist/assets_N.js (what the picture tools make, and what stays in the sources) -> dist/pics_N.webp, the pictures one after
   another, and dist/pics_N.json, where each begins, how long it is, its type if it is not webp, and its size in points. Not a byte of a picture changes (compared at
   the end); as text (base64) they take a third more room and a longer way to the phone. Which files: window.dvPics in src/shell_head.html. Run by build.py."""
import os,re,json,base64,struct
def size(r):
    if r[:4]==b"RIFF":
        c=r[12:16]
        if c==b'VP8X':return 1+int.from_bytes(r[24:27],'little'),1+int.from_bytes(r[27:30],'little')
        if c==b'VP8L':v=int.from_bytes(r[21:25],'little');return(v&16383)+1,(v>>14&16383)+1
        return struct.unpack('<H',r[26:28])[0]&16383,struct.unpack('<H',r[28:30])[0]&16383
    if r[:4]==b'\x89PNG':return struct.unpack('>II',r[16:24])
    return 0,0
def nums(head):return re.search(r"window\.dvPics=\[([\d,_']*)\]",head).group(1).replace("'",'').split(',')
def pack(D,N):
    for n in N:
        f=f'{D}/assets_{n}.js';o=f'{D}/pics_{n}.webp';j=f'{D}/pics_{n}.json'
        if os.path.exists(o) and os.path.exists(j) and min(os.path.getmtime(o),os.path.getmtime(j))>=os.path.getmtime(f):continue
        t=open(f).read();i=t.index('||{},{')+5;J=json.JSONDecoder().raw_decode(t[i:])[0];L=list(J.items())
        k=next(k for k,(_,v) in enumerate(L) if v.startswith("data:image/webp") and len(v)>99);L.insert(0,L.pop(k))   # the file begins as a webp picture (an empty one is only a mark)
        b=bytearray();a={}
        for q,v in L:
            h,c=v.split(',',1);m=h[5:h.index(';')];r=base64.b64decode(c);w=size(r);assert not r or w[0]and w[1],(n,q);a[q]=[len(b),len(r),*w]+([m] if m!='image/webp' else []);b+=r
        open(o,'wb').write(b);json.dump(a,open(j,'w'),separators=(',',':'))
        B=open(o,'rb').read();Q=json.load(open(j));assert set(Q)==set(J) and all(f"data:{(x+['image/webp'])[4]};base64,"+base64.b64encode(B[x[0]:x[0]+x[1]]).decode()==J[k] for k,x in Q.items()),n
        print(o,len(a),'pictures',len(t),'->',len(B))

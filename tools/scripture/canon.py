# tools/scripture/canon.txt -> src/content/scripture_canon.js, src/lang/tr/z_canon.txt
import json,os,re
R=os.path.dirname(os.path.abspath(__file__));T=os.path.join(R,'..','..');K={};tr=[];k=None
def gap(e,t):
    N=[];[N.append(x) for x in re.findall(r'\{(\w)\}',e)]
    return re.sub(r'\{\w\}','§',e),re.sub(r'\{(\w)(\^\w+)?\}',lambda m:'§'+str(N.index(m[1])+1)+(m[2] or ''),t)
for n,l in enumerate(open(os.path.join(R,'canon.txt'),encoding='utf8'),1):
    l=l.strip()
    if not l or l[0]=='#':continue
    if l[0]=='[':k=K.setdefault(l[1:-1],{});continue
    q,x=l[0],l[2:].split(' | ');assert len(x)==2,(n,l)
    a,b=[p.split(' / ') for p in x];assert len(a)==len(b),(n,len(a),len(b),l)
    if q=='n':k.setdefault('n',[]).append(a[0])
    elif q=='s':k.setdefault('s',[]).append(a[0])
    elif q=='a':k.setdefault('a',[]).append(a)
    else:k.setdefault('f',[]).append([q]+a)
    for e,t in zip(a,b):
        assert set(re.findall(r'\{(\w)',e))==set(re.findall(r'\{(\w)',t)),(n,e)
        m=lambda s:re.search(r'[.,;:!?]?$',s)[0]
        if m(e)!=m(t):print('ending',n,repr(e[-34:]),repr(t[-34:]))
        tr.append(gap(e,t))
H='/* ---- src/content/scripture_canon.js ---- */\n/* made by tools/scripture/canon.py from tools/scripture/canon.txt. n: the names a chapter is opened in; f: forms, [which (h q p b c d v y), title, lines]; s: verses for the ends of the Parts; a: letters */\n'
open(os.path.join(T,'src/content/scripture_canon.js'),'w',encoding='utf8').write(H+'const SCR_CANON='+json.dumps(K,ensure_ascii=False,separators=(',',':')).replace('},"','},\n "')+';\n')
tr+=[('The Numbered Sayings','Sayılı Sözler'),('Prayers of the Hours','Vakit Duaları'),('Riddles of the Threshold','Eşik Bilmeceleri'),('Blessings and Woes','Müjdeler ve Uyarılar'),('A Letter','Mektup')]
seen={l.split(' ⇒ ')[0]:l.split(' ⇒ ')[1] for l in open(os.path.join(T,'src/lang/tr/z_lit.txt'),encoding='utf8').read().split('\n') if ' ⇒ ' in l};out=[]
for e,t in tr:
    if e in seen:assert seen[e]==t,(e,t,seen[e]);continue
    seen[e]=t;out.append(e+' ⇒ '+t)
open(os.path.join(T,'src/lang/tr/z_canon.txt'),'w',encoding='utf8').write('\n'.join(out)+'\n');print(len(out),{q:{x:len(v) for x,v in d.items()} for q,d in K.items()})

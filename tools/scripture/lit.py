# tools/scripture/liturgy.txt, liturgy2.txt -> src/content/scripture_lit.js, src/lang/tr/z_lit.txt
import json,os,re
R=os.path.dirname(os.path.abspath(__file__));T=os.path.join(R,'..','..');K={};tr=[];k=None
def gap(e,t):
    """{a} {w} {n} -> § in the order of the English line; '{a^in}' -> '§1^in'"""
    N=[];[N.append(x) for x in re.findall(r'\{(\w)\}',e)];q=re.sub(r'\{\w\}','§',e)
    f=lambda m:'§'+str(N.index(m[1])+1)+(m[2] or '')
    return q,re.sub(r'\{(\w)(\^\w+)?\}',f,t)
for F in('liturgy.txt','liturgy2.txt'):
  for n,l in enumerate(open(os.path.join(R,F),encoding='utf8'),1):
    l=l.strip()
    if not l or l[0]=='#':continue
    if l[0]=='[':k=K.setdefault(l[1:-1],{});continue
    q,x=l[0],l[2:].split(' | ');assert len(x)==2,(F,n,l)
    a,b=[p.split(' / ') for p in x];assert len(a)==len(b),(F,n,len(a),len(b),l)
    k.setdefault(q,[]).append(a if q in'oak' else a[0])
    for e,t in zip(a,b):
        assert set(re.findall(r'\{(\w)',e))==set(re.findall(r'\{(\w)',t)) or not '{' in t,(F,n,e)
        tr.append(' ⇒ '.join(gap(e,t)))
for d in K.values():
    for q in'orsak':d.setdefault(q,[])
H='/* ---- src/content/scripture_lit.js ---- */\n/* made by tools/scripture/lit.py from tools/scripture/liturgy*.txt. o: how a chapter of the kind opens, r: the line that comes back in it, s: proverbs, a: what is said to those it\n   tells of ({a}: their name), k: parables (title and lines). weave: the threads between verses (g years gone by, u v x y the seasons, z who ruled, m what befell elsewhere that year) */\n'
open(os.path.join(T,'src/content/scripture_lit.js'),'w',encoding='utf8').write(H+'const SCR_LIT='+json.dumps(K,ensure_ascii=False,separators=(',',':')).replace('],"','],\n  "')+';\nconst SCR_WEAVE=SCR_LIT.weave;delete SCR_LIT.weave;\n')
tr+=['In the name of the Maker, whose name is not spoken ⇒ Adı anılmayan Yaradan’ın adıyla','Proverbs ⇒ Meseller','A Parable ⇒ Kıssa']
seen={};out=[]
for l in tr:
    e,t=l.split(' ⇒ ')
    if e in seen:assert seen[e]==t,(e,t,seen[e]);continue
    seen[e]=t;out.append(l)
open(os.path.join(T,'src/lang/tr/z_lit.txt'),'w',encoding='utf8').write('\n'.join(out)+'\n');print(len(out),{q:{x:len(v) for x,v in d.items()} for q,d in K.items()})

#!/usr/bin/env python3
"""src/lang/<l>/*.txt -> dist/lang_<l>.js : the sentences of the game in another language.
A line is 'English ⇒ words', gaps are §, a line break inside a sentence is ⏎, lines that begin with # are notes."""
import sys,os,re,json,html,glob
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def pct(v):
    v=re.sub(r"§(\d?)%['’](?:s)?[iıuü]n[iıuü]n\b",r'%§\1^sinin',v)
    v=re.sub(r"§(\d?)%['’](?:s)?[iıuü]n[iıuü]\b",r'%§\1^sini',v)
    v=re.sub(r"§(\d?)%['’](?:s)?[iıuü]n[ea]\b",r'%§\1^sine',v)
    v=re.sub(r"§(\d?)%['’](?:s)?[iıuü]\b",r'%§\1^si',v)
    return re.sub(r'§(\d?)%(?!\w)',r'%§\1',v)
def number(v,g):
    """a bare § takes the next gap that has no number of its own in the line: '§2^den § geldi' -> '§2^den §1 geldi'"""
    own={int(x) for x in re.findall(r'§(\d)',v)}
    if not own:return v
    free=[i for i in range(1,g+1) if i not in own]
    return re.sub(r'§(?!\d)',lambda m:'§%d'%free.pop(0) if free else '',v) if g<10 else v
def load(l):
    D={}
    for f in sorted(glob.glob(os.path.join(root,'src','lang',l,'*.txt'))):
        for n,line in enumerate(open(f,encoding='utf8'),1):
            line=line.rstrip('\n')
            if not line.strip() or line.startswith('# '):continue
            if ' ⇒ ' not in line:print('no ⇒',f,n,line[:80]);continue
            k,v=line.split(' ⇒ ',1);k,v=(html.unescape(x.replace('⏎','\n')) for x in (k,v))
            if re.search(r'§\d',k):k=re.sub(r'§\d','§',k);v=re.sub(r'§1','§',v)   # '§1' in an English line is the source's own x+1
            k=re.sub(r'\s+',' ',k).strip() if '\n' not in k else k;g=k.count('§')
            if g and max([int(x) if x else 0 for x in re.findall(r'§(\d?)',v)]+[0])>g:print('gap number',f,n,line[:90]);continue
            if len(re.findall(r'§(?!\d)',v))>g:print('too many gaps',f,n,line[:90]);continue
            v=number(v,g)
            a=re.search(r'[.:,;]$',k);b=re.search(r'[.:,;]$',v)
            if f.endswith(('z_lit.txt','z_canon.txt')) and (a and a[0])!=(b and b[0]) and k not in D:D[k]=pct(v) if l=='tr' else v   # the lines of a verse end as they do in their own tongue
            if len(k)>1 and a and not k.endswith('..'):
                k=k[:-1].rstrip()
                if b:v=v[:-1].rstrip()
            if l=='tr':v=pct(v)
            if k and k not in D:D[k]=v
    return D
if __name__=='__main__':
    out=os.environ.get('DV_DIST') or os.path.join(root,'dist')
    for l in sys.argv[1:] or ['tr']:
        D=load(l);p=os.path.join(out,'lang_%s.js'%l)
        open(p,'w',encoding='utf8').write('window.DV_LANG_%s='%l+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';\n')
        print(p,len(D),'sentences',os.path.getsize(p),'bytes')

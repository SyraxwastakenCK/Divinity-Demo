"""A file of pictures in parts: claude.ai cannot review a file with several hundred pictures inside, and a page with such a file opens for nobody but its
   owner. assets_N.js -> assets_N.js, assets_N_2.js ... with at most MAX pictures each; not a letter of a picture is changed (compared at the end).
   python3 tools/split_assets.py <dist folder> N ...   prints the line for dvParts in src/shell_head.html"""
import sys,json,os
D,MAX=sys.argv[1],110;P={}
HEAD='window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},'
for n in sys.argv[2:]:
    f='%s/assets_%s.js'%(D,n);s=open(f).read().strip();assert s.startswith(HEAD) and s.endswith(');'),n
    A=json.loads(s[len(HEAD):-2]);K=list(A);m=-(-len(K)//MAX);tot=sum(map(len,A.values()));parts=[{}];w=0
    for k in K:
        if len(parts)<m and (w>=tot/m*len(parts) or len(parts[-1])>=MAX):parts.append({})
        if len(parts[-1])>=MAX:parts.append({})
        parts[-1][k]=A[k];w+=len(A[k])
    B={}
    for i,p in enumerate(parts):
        g=f if not i else '%s/assets_%s_%d.js'%(D,n,i+1);open(g,'w').write(HEAD+json.dumps(p,separators=(',',':'))+');')
        B.update(json.loads(open(g).read()[len(HEAD):-2]));print(os.path.basename(g),len(p),os.path.getsize(g))
    assert B==A and list(B)==K,n;P[int(n)]=len(parts)
print('window.dvParts='+json.dumps(P,separators=(',',':')).replace('"','')+';')

#!/usr/bin/env python3
"""The game as an app for the home screen: site/ = dist/ + app/. python3 tools/app.py   (put site/ on any https address)
   index.html is the porch (how to add it, the one download, updates), play.html the game itself, files.json what belongs to this edition."""
import os,json,hashlib,shutil
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
R=lambda p:open(p,encoding='utf-8').read();head=R('app/head.html');O='site'
os.makedirs(O,exist_ok=True)
want={}
for d,_,F in os.walk('dist'):
    for f in F:
        p=os.path.join(d,f);want[os.path.relpath(p,'dist')]=p
want.pop('index.html')
import sys;sys.path.insert(0,'tools');import pack_pics
for n in pack_pics.nums(R('src/shell_head.html')):   # these go as bytes (pics_N), not as text
    want.pop(f'assets_{n}.js',None);q=f'{O}/assets_{n}.js'
    if os.path.exists(q):os.remove(q)
for r,p in want.items():
    q=os.path.join(O,r);os.makedirs(os.path.dirname(q),exist_ok=True)
    if not os.path.exists(q) or os.path.getmtime(q)<os.path.getmtime(p) or os.path.getsize(q)!=os.path.getsize(p):shutil.copy2(p,q)
g=R('dist/index.html');a='<title>Divinity: The First Creation</title>';assert g.count(a)==1
open(O+'/play.html','w',encoding='utf-8').write(g.replace(a,a+'\n'+head))
open(O+'/index.html','w',encoding='utf-8').write(R('app/index.html').replace('<!--HEAD-->',head))
for f in os.listdir('app'):
    if f not in('head.html','index.html'):shutil.copy2('app/'+f,O+'/'+f)
open(O+'/.nojekyll','w').close()
L=[]
for d,_,F in os.walk(O):
    for f in F:
        r=os.path.relpath(os.path.join(d,f),O)
        if r in('files.json','sw.js','.nojekyll') or r.startswith('.git'):continue
        b=open(os.path.join(O,r),'rb').read();L.append([r.replace(os.sep,'/'),hashlib.sha256(b).hexdigest()[:12],len(b)])
L.sort();v=hashlib.sha256(json.dumps(L).encode()).hexdigest()[:10]
json.dump({'v':v,'files':L},open(O+'/files.json','w'),separators=(',',':'))
print('site/',len(L),'files',round(sum(a[2] for a in L)/1048576),'MB, edition',v,'largest',max(L,key=lambda a:a[2])[0::2])

#!/usr/bin/env python3
"""Join src/ (order: src/manifest.json) into dist/index.html. No minifying: what you edit is what ships."""
import json,re,sys,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
m=json.load(open('src/manifest.json'))
R=lambda p:open(p,encoding='utf-8').read()
head=R('src/shell_head.html').replace('/*THEME*/',R('src/ui/theme_art.css')+R('src/ui/theme.css'))   # the look: materials made by tools/ui_art.py, then the rules
out=head+m['pre']+''.join(R('src/'+n) for n in m['files'])+R('src/shell_tail.html')
os.makedirs('dist',exist_ok=True);open('dist/index.html','w',encoding='utf-8').write(out)
sys.path.insert(0,'tools');import pack_pics;pack_pics.pack('dist',pack_pics.nums(head))   # the largest files of pictures as bytes
print('dist/index.html',len(out.encode()),'bytes',len(m['files']),'modules')

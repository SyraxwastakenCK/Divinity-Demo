"""the later sheets of the player (src2/n1.png: the third, singing and swimming; src2/n2.png: the second, waiting and swimming) -> new/*.png, cut as cut.py does"""
import sys,re
s=open(__file__.replace('cut_later','cut')).read()
s=s.replace("S+f'src/{k}{j}_raw.png'","S+'src2/'+dict(c='n1',b='n2')[k]+'.png'").replace("S+f'cells/","S+f'new/").replace("S+'cells'","S+'new'").replace("[(k,j) for k in 'abc' for j in(1,2,3)]","[('c',1),('b',1)]")
exec(compile(s,'cutn','exec'))

"""The king and the queen of the desert: a walk built from the player's drawings (tools/desertfolk/rig.py does the legs, the robe and the staff).
   They are drawn looking to the left; here all of it is turned round, as everything in the game looks to the right."""
import os,sys
os.environ['DESERTFOLK']=os.environ.get('ROYAL','/tmp/claude-0/s/365600678939/scratchpad/royal')
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','desertfolk'))
import importlib.util
_s=importlib.util.spec_from_file_location('folkrig',os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','desertfolk','rig.py'));folk=importlib.util.module_from_spec(_s);_s.loader.exec_module(folk)
from walk import *
Strider,T_,bodyf=folk.Strider,folk.T_,folk.bodyf
W0=2687;F=lambda P:[(W0-x,y) for x,y in P]
def king():
    f,b,_=cells(4)[1];f=f[:,::-1].copy()
    return Strider(f,F([(1320,722),(1212,722),(1204,704),(1198,711),(1187,723),(1172,737),(1160,743),(1140,751),(1100,754),(1060,749),(1020,742),(1004,738),(994,722)]),
      F([(1018,746),(1052,751),(1053,775),(1045,781),(1010,787),(985,784),(977,767),(985,763),(1000,769),(1015,757)]),
      F([(1070,545),(1062,655),(1036,751),(986,778)]),hips=(F([(1118,547)])[0],F([(1070,545)])[0]),drop=9,up=56,
      prop=([F([(900,300),(964,300),(962,380),(956,450),(956,456),(928,457),(922,400),(900,365)]),F([(941,494),(958,494),(966,550),(981,640),(992,700),(998,738),(1002,745),(1002,768),(986,768),(985,742),(978,700),(966,640),(950,550)])],F([(945,476)])[0],F([(1000,768)])[0],38,.52,(.2,.5,.74),7,[(F([(941,440)])[0],F([(951,512)])[0])]),sway=13,waist=520)
def queen():
    f,b,_=cells(7)[0];f=f[:,::-1].copy()
    return Strider(f,F([(900,764),(776,764),(765,766),(720,777),(680,781),(655,776),(630,779),(600,776),(576,767),(557,770),(533,758),(522,744)]),
      F([(578,767),(600,774),(618,775),(618,783),(600,791),(575,796),(550,793),(548,777)]),
      F([(612,545),(610,660),(604,773),(558,788)]),hips=(F([(654,547)])[0],F([(612,545)])[0]),drop=8,up=50,sway=15,waist=490,
      arms=[(F([(452,322),(584,322),(584,424),(545,440),(566,470),(556,486),(500,500),(452,366)]),F([(562,474)])[0],F([(506,404)])[0],5,.25)])
G=dict(king=dict(duty=.68,s=42,lift=13,heel=10,toe=T_(22,20),body=bodyf(3,.6,2,2)),queen=dict(duty=.7,s=33,lift=8,heel=7,toe=T_(18,14),body=bodyf(2.2,.6,2,2)))
K=dict(king=.385,queen=.36)
ORG=dict(king=(1370,232),queen=(1782,214))
W1,H1=236,236
if __name__=='__main__':
    n=8
    for w in sys.argv[1:] or list(G):
        r=globals()[w]();show([r.frame(i/n,G[w],W1,H1,K[w],ORG[w]) for i in range(n)],D+'w_'+w+'.png',8,s=1)

"""parts -> dist/assets_19.js, src/content/soldier_art.js"""
import pickle,json,os
D=os.environ.get('SOLDIERS','/tmp/claude-0/s/365600678939/scratchpad/sol')+'/parts/';R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
N=dict(sco='dss',spe='dsp',swo='dsw',chi='dsc');M=['idle','walk','run','sitdown','sit','liedown','sleep','eat','attack','attack2','shoot','defend','hurt','die'];P={};G={}
for w,s in N.items():
    for q in M:
        f=D+w+'_'+q+'.pkl'
        if os.path.exists(f):A,d=pickle.load(open(f,'rb'));A.pop('hit',None);P['beast_%s_%s'%(s,q)]=d;G.setdefault(s,{})[q]=A
open(R+'/dist/assets_19.js','w').write('window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},'+json.dumps(P,separators=(',',':'))+');\n');print(len(P),sum(map(len,P.values()))//1024,'KB',{k:len(v) for k,v in G.items()})
J=lambda v:json.dumps(v,separators=(',',':'),default=lambda z:z.item())
open(R+'/src/content/soldier_art.js','w').write("""/* ---- src/content/soldier_art.js ---- */
/* Written by tools/soldierart/join.py from the fifteen sheets of the player of this world: the medieval soldiers of the desert.
   dss: scout and bowman, dsp: spearman, dsw: swordsman, dsc: chieftain. n frames in c columns of w x h, ax/ay the standing point, go: ground covered in one
   round of the walk, o: the order of the frames, once: plays once, hit: the drawn pose of the blow. */
const SOLDIER_ANIMS={
"""+',\n'.join(' '+a+':{\n'+',\n'.join('  '+q+':'+J(v) for q,v in m.items())+'}' for a,m in G.items())+'};\n;\n')

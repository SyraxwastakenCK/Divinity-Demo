"""parts -> dist/assets_15.js, src/content/desertfolk_art.js"""
import pickle,json,os,glob,base64
import palette as C
D=os.environ.get('DESERTFOLK','/tmp/claude-0/s/365600678939/scratchpad/ds')+'/parts/';S={};P={}
for n in('dnm','dnw','dpm','dpw','dpe'):s,p=pickle.load(open(D+n+'.pkl','rb'));S.update(s);P.update(p)
for f in sorted(glob.glob(D+'mask_*.png')):P[os.path.basename(f)[:-4]]='data:image/png;base64,'+base64.b64encode(open(f,'rb').read()).decode()
M,p=pickle.load(open(D+'mansions.pkl','rb'));P.update(p)
assert all('mask_'+k in P for k in S),[k for k in S if 'mask_'+k not in P]
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
open(R+'/dist/assets_15.js','w').write('window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},'+json.dumps(P,separators=(',',':'))+');\n');print(len(P),sum(map(len,P.values()))//1024,'KB')
r=lambda v:round(v,1) if isinstance(v,float) else v
J=lambda v:json.dumps(v,separators=(',',':'),default=lambda z:r(z.item()) if getattr(z,'ndim',0)==0 else [int(round(float(q))) for q in z])
G={}
for k,v in S.items():a,q=k.split('_',1);G.setdefault(a,{})[q]=v
DOOR=dict(a=(460,335),b=(430,355),c=(450,300),d=(461,320),e=(560,450));YARD=dict(a=(510,375),b=(490,385),c=(500,335),d=(510,360),e=(640,520))
out="""/* ---- src/content/desertfolk_art.js ---- */
/* Written by tools/desertfolk/join.py from the fifteen sheets of the player of this world: the medieval people of the desert.
   dnm, dnw: the nobles (they never run, there is no such picture); dpm, dpw: the common people; dpe: the old man with the staff.
   n frames in c columns of w x h, ax/ay the standing point, go: how much ground one round covers (0 fps), o: the order of the frames, once: plays once.
   All of them look to the viewer's right. DESERT_CLOTH: the colour of the drawing (B) and the cloths that may stand in its place (T), by the marks in
   mask_*: 1 skin, 2 beard, 3 head cloth, 4 coat, dress or the whole clothing (from dark to light), 5 light cloth, 6 tunic or sash. */
const DESERT_ANIMS={
"""+',\n'.join(' '+a+':{\n'+',\n'.join('  '+q+':'+J(v) for q,v in m.items())+'}' for a,m in G.items())+'};\n'
out+='const DESERT_CLOTH={B:'+J({s:{str(k):v for k,v in b.items()} for s,b in C.BASE.items()})+',\n T:'+J({s:[{str(k):v for k,v in L.items()} for L in V] for s,V in C.table().items()})+',\n SKIN:'+J(C.SKIN)+'};\n'
out+='/* the five mansions; yard: the paved court before the door, in parts of the picture */\nObject.assign(CIV_SPRITES,{'+',\n '.join("%s:{k:'b',w:%d,h:%d,ax:.5,ay:.95,door:[%.3f,%.3f],yard:[%.3f,%.3f]}"%(k,v['w'],v['h'],DOOR[k[-1]][0]/v['w'],DOOR[k[-1]][1]/v['h'],YARD[k[-1]][0]/v['w'],YARD[k[-1]][1]/v['h']) for k,v in M.items())+'});\n'
out+="const MANSIONS=['mansion_a','mansion_b','mansion_c','mansion_d','mansion_e'].filter(k=>{if(window.TREE_ASSETS&&TREE_ASSETS['b_'+k])return true;delete CIV_SPRITES[k];return false});\n;\n"
open(R+'/src/content/desertfolk_art.js','w').write(out);print('desertfolk_art.js',len(out))

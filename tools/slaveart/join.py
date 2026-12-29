"""parts -> dist/assets_14.js, src/content/slavers_art.js"""
import pickle,json,os
D=os.environ.get('SLAVEART','/tmp/claude-0/s/365600678939/scratchpad/sl')+'/parts/';S={};P={}
for n in('slf','slm','smf','smh','light'):s,p=pickle.load(open(D+n+'.pkl','rb'));S.update(s);P.update(p)
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
open(R+'/dist/assets_14.js','w').write('window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},'+json.dumps(P,separators=(',',':'))+');\n')
open('/tmp/claude-0/s/365600678939/scratchpad/sl/anims.json','w').write(json.dumps(S,separators=(',',':'),default=lambda v:v.item()));print(len(P),sum(map(len,P.values()))//1024,'KB')
# the numbers for the game: one line for each set of movements
H="/* ---- src/content/slavers_art.js ---- */\n/* Written by tools/slaveart/join.py: the unfree (slm, slf), the slave master on foot (smf) and on the horse (smh). Drawn by the player of this\n   world. n frames in c columns of w x h, ax/ay the standing point, go: how much ground one round covers (0 fps), o: the order of the frames,\n   once: plays once, hand: where the hand with the chain is, from the standing point. All of them look to the viewer's right. */\n"
G={}
for k,v in S.items():
    if k[:3] in('slf','slm','smf','smh') and k[3]=='_':G.setdefault(k[:3],{})[k[4:]]=v
def r(v):return round(v,1) if isinstance(v,float) else v
J=lambda v:json.dumps(v,separators=(',',':'),default=lambda z:r(z.item()))
out=H+'const SLAVE_ANIMS={\n'+',\n'.join(' '+a+':{\n'+',\n'.join('  '+q+':'+J(v) for q,v in m.items())+'}' for a,m in G.items())+'};\n'
out+="""Object.assign(CIV_SPRITES,{lighthouse:{k:'b',w:409,h:626,ax:.4956,ay:.9009},lighthouse_d:{k:'b',w:460,h:643,ax:.5033,ay:.8782}});
/* where the lamp and the chimney are, in parts of the picture */
const LIGHTHOUSE_LIVE={lighthouse:{lamp:[.4956,.2265],smoke:[.7441,.6001]},lighthouse_d:{lamp:[.5033,.2208],smoke:[.7245,.585]}};
if(!(window.TREE_ASSETS&&TREE_ASSETS.b_lighthouse)){delete CIV_SPRITES.lighthouse;delete CIV_SPRITES.lighthouse_d}
;
"""
open(R+'/src/content/slavers_art.js','w').write(out);print('slavers_art.js',len(out))

"""parts -> dist/assets_17.js, src/content/royal_art.js"""
import pickle,json,os
import palette as C
D=os.environ.get('ROYAL','/tmp/claude-0/s/365600678939/scratchpad/royal')+'/parts/';S={};P={}
for n in('drk','drq','drg'):s,p=pickle.load(open(D+n+'.pkl','rb'));S.update(s);P.update(p)
A,p=pickle.load(open(D+'places.pkl','rb'));P.update(p)
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
open(R+'/dist/assets_17.js','w').write('window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},'+json.dumps(P,separators=(',',':'))+');\n');print(len(P),sum(map(len,P.values()))//1024,'KB')
J=lambda v:json.dumps(v,separators=(',',':'),default=lambda z:z.item())
G={}
for k,v in S.items():a,q=k.split('_',1);G.setdefault(a,{})[q]=v
# in parts of the picture: the gate, the ground before it, flames and lamps at night [x, y, how big], smoke
X=dict(palace_sand=dict(ay=.965,door=[.272,.75],yard=[.215,.86],light=[[.187,.775,.7],[.226,.757,.8],[.312,.805,.8],[.273,.835,.7],[.71,.80,.8],[.748,.815,.7],[.797,.75,.8],[.825,.77,.7]]),
 palace_grand=dict(ay=.965,door=[.262,.735],yard=[.185,.85],light=[[.203,.745,.8],[.299,.805,.8],[.703,.80,.8],[.756,.81,.7],[.789,.74,.8],[.817,.765,.7]]),
 yard_small=dict(ay=.955,door=[.70,.78],light=[[.043,.565,.7],[.585,.285,.7]]),yard_mid=dict(ay=.955,door=[.72,.80],light=[[.062,.57,.7],[.56,.20,.7],[.73,.29,1.]],smoke=[[.845,.03,.8]]),
 yard_dry=dict(ay=.955,door=[.70,.78],light=[[.06,.53,.7],[.60,.235,.7],[.2,.13,1.2]]),yard_great=dict(ay=.955,door=[.43,.66],light=[[.18,.44,1.1],[.33,.31,1.]],smoke=[[.137,.13,.9],[.275,.09,1.]]),yard_dry_great=dict(ay=.955,door=[.43,.66],light=[[.18,.44,1.1],[.325,.31,1.]]))
out="""/* ---- src/content/royal_art.js ---- */
/* Written by tools/royal/join.py from the fourteen sheets of the player of this world: the king and the queen of the desert, their two palaces, five shipyards.
   drk, drq, and drg, their guard (six more sheets, tools/royal/guard2.py): n frames in c columns of w x h, ax/ay the standing point, go: ground covered in one round of the walk, o: the order of the frames, once: plays once.
   ROYAL_CLOTH: G groups of cloth by their hue [from, to, soft edge below, above]; T the looks: new hue, how much of the saturation, how much of the light. */
const ROYAL_ANIMS={
"""+',\n'.join(' '+a+':{\n'+',\n'.join('  '+q+':'+J(v) for q,v in m.items())+'}' for a,m in G.items())+'};\n'
out+='const ROYAL_CLOTH={G:'+J(C.GROUP)+',\n T:'+J(C.LOOK)+'};\n'
out+='Object.assign(CIV_SPRITES,{'+',\n '.join("%s:{k:'b',w:%d,h:%d,ax:.5,%s}"%(k,w,h,','.join(q+':'+J(v) for q,v in X[k].items())) for k,(w,h) in A.items())+'});\n'
out+="for(const k of['palace_sand','palace_grand','yard_small','yard_mid','yard_great','yard_dry','yard_dry_great'])if(!(window.TREE_ASSETS&&TREE_ASSETS['b_'+k]))delete CIV_SPRITES[k];\n;\n"
open(R+'/src/content/royal_art.js','w').write(out);print('royal_art.js',len(out))

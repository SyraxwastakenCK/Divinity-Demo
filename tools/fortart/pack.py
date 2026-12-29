"""Everything of the fifteen sheets into one asset file and its numbers.
   python3 -I tools/fortart/pack.py <work>  ->  dist/assets_12.js, src/content/great_walls.js, src/content/holy_anims.js"""
import sys,pickle,json,re
M=sys.argv[1];W,SP,FT=pickle.load(open(M+'/wall.pkl','rb'));EA,EN=pickle.load(open(M+'/engines.pkl','rb'));HO,HA=pickle.load(open(M+'/holy.pkl','rb'))
A=dict(W);A.update(EA);A.update({k.replace('holy_wolf_','beast_hwolf_').replace('holy_stag_','beast_hstag_'):v for k,v in HA.items()})
# later sheets: the six watchtowers (towers.py) and the death of the Night Wolf (tools/holytool/wolfdeath.py)
import base64
TA,TS,TL=pickle.load(open(M+'/towers.pkl','rb'));A.update(TA);SP.update(TS);A['beast_hwolf_death']=base64.b64encode(open(M+'/wolfdeath.webp','rb').read()).decode();HO['wolf']['seq']['death']=json.load(open(M+'/wolfdeath.json'))
J=lambda o:json.dumps(o,separators=(',',':'))
open('dist/assets_12.js','w').write('window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},{'+',\n'.join(J(k)+':"'+(v if v.startswith('data:') else 'data:image/webp;base64,'+v)+'"' for k,v in A.items())+'});\n')
open('src/content/great_walls.js','w').write("""/* ---- src/content/great_walls.js ----  made by tools/fortart/pack.py: do not edit by hand
   The high and wide walls (sandstone, grey stone): size of each picture and where its foot stands, in widths of the picture;
   ENGINE_ART: the siege engines in parts: p {part:[x,y,w,h on the sheet, x,y on the engine]}, s pixels to a tile, o the middle of
   its ground, face the way it looks on the picture (-1 left), and the points of what turns and pulls. */
'use strict';
Object.assign(CIV_SPRITES,"""+J(SP)+""");
const GREAT_FEET="""+J(FT)+""";
const ENGINE_ART="""+J(EN)+""";
/* the watchtowers: where on the picture their fires burn and their flags fly: [x, y, size as a share of the height] */
const TOWER_LIVE="""+J(TL)+""";
""")
open('src/content/holy_anims.js','w').write("""/* ---- src/content/holy_anims.js ----  made by tools/fortart/pack.py: do not edit by hand
   The White Stag and the Night Wolf: every movement as a strip of pictures (n in all, c to a row, w x h each, ax,ay the feet,
   fps, loop, e the eyes that glow in the dark). tall: pixels from the feet to the back; stride: pixels one step of walk and run covers. */
'use strict';
const HOLY_ANIMS="""+J(HO)+""";
""")
print(len(A),sum(map(len,A.values()))/1e6,'MB');print(J({k:{'tall':v['tall'],'stride':v['stride'],'walk':{a:(b if a!='e' else b[:2]) for a,b in v['seq']['walk'].items()}} for k,v in HO.items()}));print(list(HA)[:3])

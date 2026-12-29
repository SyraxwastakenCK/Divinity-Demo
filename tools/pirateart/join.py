"""parts -> dist/assets_22.js, src/content/pirate_art.js"""
import pickle,json,os
D=os.environ.get('S','/tmp/claude-0/s/365600678939/scratchpad')+'/pir/parts/';R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
N=dict(capf='pcf',capm='pcm',cref='pwf',crem='pwm',stro='pws',whip='pwc');M=['idle','walk','run','sit','sleep','eat','attack','attack2','shoot','hurt','die','drag','haul'];P={};G={}
for w,s in N.items():
    for q in M:
        f=D+w+'_'+q+'.pkl'
        if os.path.exists(f):A,d=pickle.load(open(f,'rb'));P['beast_%s_%s'%(s,q)]=d;G.setdefault(s,{})[q]=A
S,Q=pickle.load(open(D+'ship.pkl','rb'));P.update(Q)
open(R+'/dist/assets_22.js','w').write('window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},'+json.dumps(P,separators=(',',':'))+');\n');print(len(P),sum(map(len,P.values()))//1024,'KB',{k:len(v) for k,v in G.items()})
J=lambda v:json.dumps(v,separators=(',',':'),default=lambda z:z.item())
open(R+'/src/content/pirate_art.js','w').write("""/* ---- src/content/pirate_art.js ---- */
/* Written by tools/pirateart/join.py from the twenty-five sheets and two ship pictures of the player of this world.
   pcf, pcm: the captains; pwf, pwm: the crew; pws: the strong man; pwc: the man with the whip and the chain. n frames in c columns of w x h, ax/ay the
   standing point, go: ground covered in one round of the walk, o: the order of the frames, once: plays once, hit: the drawn pose of the blow.
   PIRATE_SHIP: the hull, its sails and flags as pictures of their own (x, y, fw, fh: where they hang, in shares of the hull's picture), the water line,
   the lantern, the guns, and the places where the wreck burns. */
const PIRATE_ANIMS={
"""+',\n'.join(' '+a+':{\n'+',\n'.join('  '+q+':'+J(v) for q,v in m.items())+'}' for a,m in G.items())+'};\nconst PIRATE_SHIP='+J(S)+';\n;\n')

"""the dark crew (seventeen sheets, a picture of its ship) -> dist/assets_24.js; the three bases -> dist/assets_25.js; numbers -> src/content/pirate_dark.js"""
P={};G={};M+=['guard']
for w in('pdf','pdm','pdh','pdk','pdt','pcv'):
    for q in M:
        f=D+w+'_'+q+'.pkl'
        if os.path.exists(f):A,d=pickle.load(open(f,'rb'));P['beast_%s_%s'%(w,q)]=d;G.setdefault(w,{})[q]=A
S2,Q=pickle.load(open(D+'dship.pkl','rb'));P.update(Q);B,BP=pickle.load(open(D+'base.pkl','rb'))
W=lambda n,P:open(R+'/dist/assets_%d.js'%n,'w').write('window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},'+json.dumps(P,separators=(',',':'))+');\n')
W(24,P);W(25,BP);print(len(P),sum(map(len,P.values()))//1024,'KB dark;',sum(map(len,BP.values()))//1024,'KB bases',{k:list(v) for k,v in G.items()})
open(R+'/src/content/pirate_dark.js','w').write("""/* ---- src/content/pirate_dark.js ---- */
/* Written by tools/pirateart/join.py from the pictures the player of this world drew for the dark crew: pdf the captain, pdm and pdk (two daggers) the men,
   pdh the woman with the hook, pdt the fat man who drags the captives, pcv a captive dragged over the ground; PIRATE_SHIP_DARK their ship (like PIRATE_SHIP).
   PIRATE_BASES: the three bases (pb3 is theirs). ax/ay: the middle of the front edge; flag: x, y, w, h; light and fire: x, y, strength (shares of the picture). */
Object.assign(PIRATE_ANIMS,{
"""+',\n'.join(' '+a+':{\n'+',\n'.join('  '+q+':'+J(v) for q,v in m.items())+'}' for a,m in G.items())+'});\nconst PIRATE_SHIP_DARK='+J(S2)+';\nconst PIRATE_BASES='+J(B)+';\n;\n')

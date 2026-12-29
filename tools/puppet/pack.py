"""The cut parts into the game: python3 -I tools/puppet/pack.py cutdir -> dist/assets_27.js (pictures) and src/content/puppet_rig.js (joints)."""
import sys,json,base64,os
D=sys.argv[1];os.chdir(os.path.dirname(os.path.abspath(__file__))+'/../..');R=json.load(open(D+'/rig.json'))
A={'pu_'+k:'data:image/webp;base64,'+base64.b64encode(open(f'{D}/{k}.webp','rb').read()).decode() for k in R}
open('dist/assets_27.js','w').write('window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},'+json.dumps(A,separators=(',',':'))+');\n')
open('src/content/puppet_rig.js','w').write("/* ---- src/content/puppet_rig.js ---- */\n/* Written by tools/puppet/pack.py from tools/puppet/joints.txt: where the joints of the people drawn as one picture are, and where their parts lie on the sheets of dist/assets_27.js.\n   k how they strike; w,h the picture; n neck; p part: [x,y,w,h on the sheet, x,y in the picture]; a,b the two arms: shoulder, elbow, hand; l,r the legs: hip, knee, ankle; g the hem, s the waist and sole of a robe;\n   m the arm that strikes, i the line of what it holds, t which way that points (0 down, 90 ahead, 180 up), sh the arm with a shield, M the picture was turned to look left */\nconst PUPPET_RIG="+json.dumps(R,separators=(',',':')).replace('.0,',',').replace('.0]',']')+";\n")
print(len(R),os.path.getsize('dist/assets_27.js')//1024,'KB')

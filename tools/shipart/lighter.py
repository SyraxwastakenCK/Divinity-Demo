"""The transport ship from the player's sheet: the painted sea is cut away (the game draws its own water and foam), the rest kept as it is.
   python3 -I tools/shipart/lighter.py <sheet.png>  ->  dist/assets_13.js; prints the numbers for src/content/lighters_art.js"""
import sys,io,base64,json
from PIL import Image,ImageDraw,ImageFilter,ImageChops
im=Image.open(sys.argv[1]).convert('RGBA')
KEEP=[(0,0),(2688,0),(2688,1060),(2125,1070),(2100,1115),(2078,1160),(2050,1192),(2010,1210),(1960,1232),(1880,1253),(1760,1270),(1500,1279),(1200,1278),(1000,1268),(850,1256),(720,1243),(660,1232),(618,1226),(590,1204),(563,1200),(557,1150),(553,1172),(524,1244),(456,1244),(506,1156),(540,1126),(532,1090),(505,1062),(440,1045),(0,1045)]
m=Image.new('L',im.size,0);ImageDraw.Draw(m).polygon(KEEP,fill=255);m=m.filter(ImageFilter.GaussianBlur(1.2))
im.putalpha(ImageChops.multiply(im.getchannel('A'),m))
box=im.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox();im=im.crop(box);w,h=im.size
W=460;H=round(h*W/w)
# premultiplied, so that no dark rim comes in from what is transparent
p=im.convert('RGBa').resize((W,H),Image.LANCZOS).convert('RGBA');p=p.filter(ImageFilter.UnsharpMask(.8,60,2))
b=io.BytesIO();p.save(b,'WEBP',quality=90,method=6,alpha_quality=95)
open('dist/assets_13.js','w').write('window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},{"b_sh_lighter":"data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()+'"});\n')
f=lambda x,y:[round((x-box[0])/w,4),round((y-box[1])/h,4)]
print(json.dumps({'w':W,'h':H,'u':round(w/(2305-440),4),'c':f(1290,1262),'wl':[f(*q) for q in[(456,1236),(620,1220),(850,1250),(1300,1272),(1800,1262),(2050,1188)]],
 'lamp':[f(494,790)+[.6],f(692,660)+[.6],f(850,980)+[.5]],'crew':[f(1000,1010),f(1480,1000),f(1620,980),f(1820,900),f(620,900),f(1180,1010)]}),len(b.getvalue()))
p.save('/tmp/claude-0/s/365600678939/scratchpad/lighter.png')

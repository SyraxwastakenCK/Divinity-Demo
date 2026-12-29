"""The standing poses of the game's dragon show a third wing behind the back although both arms already are wings. It is taken away here:
   python3 onewing.py <dir with bow.png and perch.png>, after wyvern.py."""
import sys
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
P={'bow':((180,80),[(120,60),(240,75),(340,130),(482,322),(470,342),(440,340),(402,303),(392,303),(400,345),(345,352),(328,325),(322,330),(330,356),(284,350),(262,290),(180,225)]),
'perch':((430,60),[(80,30),(200,60),(270,90),(388,246),(376,258),(345,232),(338,234),(338,262),(292,264),(280,235),(272,237),(274,268),(212,268),(195,190),(130,165)])}
for k,(o,p) in P.items():
    f=sys.argv[1]+'/'+k+'.png';a=Image.open(f).convert('RGB');b=a.resize((a.width*3,a.height*3),3)
    ImageDraw.Draw(b).polygon([((x/2.5+o[0])*3,(y/2.5+o[1])*3) for x,y in p],fill='white')
    a=np.array(b.resize(a.size,1));m=(a.min(2)<200);l,n=nd.label(m);s=nd.sum(m,l,range(1,n+1));keep=nd.binary_dilation(l==1+int(np.argmax(s)),iterations=3)
    a[~keep]=255;Image.fromarray(a).save(f)

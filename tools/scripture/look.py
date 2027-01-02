"""The painted things the Holy Book is bound with (src/ui/scripture_look.js): the gilded sun of the cover, the leather, the chapel behind it and the
   roundels of the chapters.   draw:  <openvino python> look.py draw <model folder> <folder>     make the files of the game:  python3 look.py make <folder>
   Drawn from these words alone by the same open model as the drawings (draw.py)."""
import sys,os,time
from PIL import Image,ImageFilter,ImageDraw
R="A round medallion from a medieval illuminated manuscript, seen straight on and centred: a broad ring of burnished gold leaf with fine punched dots and thin red lines, inside it a deep lapis blue ground with delicate golden filigree tendrils, and in the middle {}. Painted by hand in egg tempera and gold leaf, crisp clean outlines, a simple bold shape that reads at small size, slight age. The medallion stands alone on plain flat white. No text, no letters."
Q={'begin':("the sun and the crescent moon above calm waves, with a few golden stars",3),'people':("three small cloaked figures seen from behind standing around a camp fire",4),'crown':("one golden crown with red stones",5),
'sword':("two crossed steel swords with golden hilts, points upward",6),'scale':("a red dragon curled into a ring, with folded wings, in heraldic manner",7),'holy':("a white stag with golden antlers standing in profile",8),
'sorrow':("a bare withered white tree with its last red leaves falling",9),'chain':("an iron chain with one broken link in the middle",10),'sign':("one great golden comet star with a long curved tail",11),
'altar':("a small stone altar with a tall golden flame upon it",12),'water':("a small medieval sailing ship with a white sail upon curling waves",13),'oath':("a rolled parchment closed with a red wax seal and a ribbon",14),
'wisdom':("an antique golden oil lamp with a bright flame",15),'name':("a white goose quill standing in a dark ink pot",16),'hand':("a beam of golden light falling from a break in white curling clouds",17)}
J=[('emblem',"An emblem tooled and gilded into old dark oxblood leather, seen straight on and centred: a great radiant sun of burnished gold with many fine straight and wavy rays, its heart an empty dark circle, a thin ring of small stars around it, everything perfectly symmetrical, deep relief, worn antique gold, candle light from above left. Plain dark oxblood leather all around to every edge. No text, no letters.",1024,1024,21),
('leather',"Flat even surface of very old dark oxblood red goatskin leather of a book binding, seen straight on, fine natural grain, subtle worn patches, evenly lit, no seams, no ornament, no objects, no text.",1024,1024,22),
('room',"An empty dark stone chapel at night, seen from a reading desk: two beeswax candles burning far left and far right, soft warm light on old stone, deep shadow in the middle, shelves with old books lost in the dark, painted by hand in oil, quiet, nobody there, no text.",1536,960,23)]
J+=[('s_'+k,R.format(v[0]),768,768,v[1]) for k,v in Q.items()]
ORDER='begin people crown sword scale holy sorrow chain sign altar water oath wisdom name hand'.split()
def draw(M,O):
    import openvino_genai as g
    L=[j for j in J if not os.path.exists(f'{O}/{j[0]}.png')];P=g.Text2ImagePipeline(M,'CPU')
    for n,p,w,h,s in L:
        t=time.time();im=P.generate(p,width=w,height=h,num_inference_steps=4,rng_seed=s);Image.fromarray(im.data[0]).save(f'{O}/{n}.png');print(n,'%.0f s'%(time.time()-t),flush=True)
def make(O,D='dist/book'):
    import numpy as np
    sm=lambda x,a,b:np.clip((x-a)/(b-a),0,1)
    # the sun alone, without the leather it was pressed into: gold is where red stands far above blue
    im=Image.open(O+'/emblem.png').convert('RGB');h=im.crop((0,0,508,1024));im=Image.new('RGB',(1016,1024));im.paste(h,(0,0));im.paste(h.transpose(Image.FLIP_LEFT_RIGHT),(508,0))   # its better half, and the mirror image of that
    a=np.asarray(im).astype(float);y,x=np.mgrid[0:1024,0:1016];r=np.hypot(x-508,y-475);g=np.maximum(sm(a[...,0]-a[...,2],30,64),sm(a.min(2),120,170))*(r<392)
    m=Image.fromarray((g*255).astype('uint8')).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(11)).filter(ImageFilter.GaussianBlur(.9))
    im=Image.fromarray(np.clip(a*[1.22,1.14,1.0]+[10,6,0],0,255).astype('uint8'));im.putalpha(m);im.crop((118,98,898,878)).resize((640,640),Image.LANCZOS).save(D+'/b_emblem.webp',quality=86,method=6)
    # leather without a seam: laid with its mirror images
    t=Image.open(O+'/leather.png').convert('L').crop((212,212,812,812)).resize((400,400),Image.LANCZOS);v=np.asarray(t).astype(float);f=np.clip((v-np.asarray(t.filter(ImageFilter.GaussianBlur(14))).astype(float))*1.9,-26,7)   # the grain alone, without spots and scratches
    t=Image.fromarray(np.clip(np.array([104,30,24])*(1+f[...,None]/60),0,255).astype('uint8'));q=Image.new('RGB',(800,800))
    for i in(0,1):
        for j in(0,1):
            u=t.transpose(Image.FLIP_LEFT_RIGHT) if i else t;q.paste(u.transpose(Image.FLIP_TOP_BOTTOM) if j else u,(i*400,j*400))
    q.save(D+'/b_leather.webp',quality=70,method=6)
    im=Image.open(O+'/room.png').convert('RGB').resize((1280,800),Image.LANCZOS);m=Image.new('L',(80,80),0);ImageDraw.Draw(m).ellipse((12,12,68,68),fill=255);im.paste(im.crop((676,138,756,218)),(586,138),m.filter(ImageFilter.GaussianBlur(6)))   # a pale disc that hangs in the dark goes
    im.save(D+'/b_room.webp',quality=68,method=6)
    s=Image.new('RGBA',(1000,600),(0,0,0,0))
    for i,k in enumerate(ORDER):
        # the blue field gives the middle; the same breadth of gold is left round every one
        im=Image.open(f'{O}/s_{k}.png').convert('RGB');b=np.asarray(im.filter(ImageFilter.GaussianBlur(2))).astype(int);w=(b[...,2]-b[...,0]>28)&(b.max(2)<215);c=np.where(w.mean(0)>.02)[0];r=np.where(w.mean(1)>.02)[0];cx,cy=(c[0]+c[-1])/2,(r[0]+r[-1])/2
        rx,ry=(c[-1]-c[0])/2*1.25,(r[-1]-r[0])/2*1.25;cx,cy,rx,ry=(384,384,280,280) if k=='hand' else (cx,cy,rx,ry);   # clouds lie over the edge of that blue
        print(k,round(cx),round(cy),round(rx),round(ry))
        v=im.crop((round(cx-rx),round(cy-ry),round(cx+rx),round(cy+ry))).resize((776,776),Image.LANCZOS);mk=Image.new('L',(776,776),0);ImageDraw.Draw(mk).ellipse((5,5,770,770),fill=255);v.putalpha(mk);s.paste(v.resize((194,194),Image.LANCZOS),(i%5*200+3,i//5*200+3))
    s.save(D+'/b_signs.webp',quality=84,method=6)
    for k in('emblem','leather','room','signs'):print(k,os.path.getsize(f'{D}/b_{k}.webp'))
if __name__=='__main__':(draw if sys.argv[1]=='draw' else make)(*sys.argv[2:])

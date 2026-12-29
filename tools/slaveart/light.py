"""The two lighthouses: the painted beams and smoke go (the game turns its own light at night and lets real smoke rise); the rest is kept."""
from cells import *
import pickle,base64,io
from PIL import Image
def one(n,name):
    im=cv2.imread(D+'in/%02d.png'%n,-1).astype(np.float32)/255;a=im[...,3].copy();h,w=a.shape;yy,xx=np.mgrid[0:h,0:w]
    def wipe(m,lim=.93):
        solid=cv2.dilate((a>lim).astype(np.uint8),np.ones((3,3),np.uint8))>0;L,N=None,None;a[m&~solid]=0
        # small crumbs that count as solid inside the light
        n_,l,s,_=cv2.connectedComponentsWithStats(((a>0)&m).astype(np.uint8))
        for i in range(1,n_):
            if s[i,4]<160:a[l==i]=0
    wipe((yy>380)&(yy<760)&((xx<700)|(xx>1022)));wipe((yy>1090)&(yy<1352)&(xx>1165))
    # the light that lies on the first bars beside the glass
    f=im.copy();f[...,3]=a;f[...,:3]*=a[...,None];ys=np.where((a>.05).sum(1)>2)[0];xs=np.where((a>.05).sum(0)>2)[0];x0,x1,y0,y1=xs[0]-2,xs[-1]+3,ys[0]-2,ys[-1]+3;c=f[y0:y1,x0:x1];S=.3;W,H=round((x1-x0)*S),round((y1-y0)*S)
    r=cv2.resize(c,(W,H),interpolation=cv2.INTER_AREA);A=r[...,3:];rgb=np.where(A>.004,r[...,:3]/np.maximum(A,.004),0);bl=cv2.GaussianBlur(r[...,:3],(0,0),.8);rgb=np.clip(rgb+(r[...,:3]-bl)*.45,0,1)
    b=io.BytesIO();Image.fromarray((np.dstack([rgb[...,::-1],A.clip(0,1)])*255+.5).astype(np.uint8),'RGBA').save(b,'WEBP',quality=90,alpha_quality=95,method=6)
    q=lambda x,y:[round((x-x0)/(x1-x0),4),round((y-y0)/(y1-y0),4)];corner=q(863,2190);print(name,W,H,'lamp',q(863,582),'chimney',q(1202,1362),'corner',corner,'base',q(208,1800),q(1528,1800),q(863,1990),len(b.getvalue())//1024,'KB');return W,H,b.getvalue()
if __name__=='__main__':
    P={}
    for n,k in((14,'lighthouse_d'),(15,'lighthouse')):w,h,b=one(n,k);P['b_'+k]='data:image/webp;base64,'+base64.b64encode(b).decode();open(D+k+'.webp','wb').write(b)
    os.makedirs(D+'parts',exist_ok=True);pickle.dump(({},P),open(D+'parts/light.pkl','wb'))
    I=[Image.open(D+k+'.webp') for k in('lighthouse_d','lighthouse')];o=Image.new('RGB',(I[0].width+I[1].width,I[0].height),(70,95,120));x=0
    for i in I:o.paste(i,(x,0),i);x+=i.width
    o.save(D+'lh2.png')

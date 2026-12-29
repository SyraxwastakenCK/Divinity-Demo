"""All movements of the four soldiers -> parts/<who>.pkl (join.py writes the assets file).   export.py sco|spe|swo|chi [movement ...]"""
from gait import *
import poses,pickle,io,base64
from poses import lay,loop,breathe,crop
from PIL import Image
CW,CH=576,352;AX,AY=250,292
B=dict(sco={2:.635,3:.49},spe={5:.55},swo={8:.5,10:.5},chi={12:.5,14:.506})
T4=(.2,.4,.6,.8);T3=(.25,.5,.75);T2=(.3,.7);TW=(.12,.88);TX=(.08,.92)
WHO_=[None]
def scale(n):return SC[WHO_[0]]*B[WHO_[0]].get(n,1)
ERASE={(1,2):[[(1446,428),(1474,428),(1474,462),(1466,472),(1446,466)]],(1,3):[[(1833,427),(1857,427),(1857,470),(1833,470)]],(1,4):[[(2206,437),(2225,437),(2225,479),(2206,479)]],(1,5):[[(704,741),(728,741),(728,784),(704,784)]],(1,6):[[(1081,731),(1107,731),(1107,779),(1081,779)]],(1,7):[[(1447,742),(1470,742),(1470,785),(1447,785)]],(1,8):[[(1827,740),(1852,740),(1852,788),(1827,788)]],(1,10):[[(701,1031),(725,1031),(725,1090),(701,1090)]],(1,11):[[(1095,1077),(1121,1077),(1117,1102),(1095,1102)]],(1,12):[[(1475,1067),(1495,1067),(1492,1080),(1490,1091),(1475,1091)]],(1,14):[[(2211,1039),(2233,1039),(2233,1083),(2211,1083)]],(1,19):[[(2080,1430),(2520,1430),(2520,1512),(2080,1512)],[(2362,1413),(2440,1413),(2440,1445),(2362,1445)]],(6,18):[[(1835,1405),(1960,1405),(1960,1430),(1835,1430)],[(1832,1387),(1860,1395),(1860,1410),(1834,1410)]]}   # hands and smears the drawings have too many of
def fig(n,i):
    g,b=sc.cut(n)[i]
    if (n,i) in ERASE:
        g=g.copy()
        for P in ERASE[n,i]:g*=1-poly(g.shape,P,.7)
    return g,b
def place(n,i,ax,ay):
    g,b=fig(n,i);k=scale(n);g=cv2.GaussianBlur(g,(0,0),.36/k) if k<.9 else g;return cv2.warpAffine(g,np.float32([[k,0,AX-ax*k],[0,k,AY-ay*k]]),(CW,CH),flags=cv2.INTER_LINEAR)
def ground(n,i):
    g,b=fig(n,i);x,y,w,h=b;a=g[y:y+h,x:x+w,3]>.9;return y+np.where(a.sum(1)>5)[0].max()+1
def stance(n,i,q=.05):
    """between the two feet"""
    g,b=fig(n,i);y1=ground(n,i);u=np.unique(np.where(g[y1-int(b[3]*q)-3:y1-2,:,3]>.9)[1]);d=np.where(np.diff(u)>16)[0]
    if not len(d):return u.mean(),y1
    j=d[np.argmax(np.diff(u)[d])];return (u[:j+1].mean()+u[j+1:].mean())/2,y1
def rear(n,i,to):
    """the rear foot stands still: its place in the first drawing"""
    g,b=fig(n,i);y1=ground(n,i);u=np.unique(np.where(g[y1-22:y1-2,:,3]>.9)[1]);d=np.where(np.diff(u)>16)[0];r=u[:d[0]+1] if len(d) else u;return r.mean()+to/scale(n),y1
def row(n,idx,mode='stance',to=0,dx=None,low=0):
    F=[]
    for j,i in enumerate(idx):
        g,b=fig(n,i)
        if mode=='stance':ax,ay=stance(n,i)
        elif mode=='rear':ax,ay=rear(n,i,to)
        else:ax,ay=b[0]+b[2]*(mode[j] if isinstance(mode,(list,tuple)) else mode),b[1]+b[3]
        ax-=(dx[j] if dx else 0)/scale(n);lo=low[j] if isinstance(low,(list,tuple)) else low;F.append(place(n,i,ax,ay-lo/scale(n)))
    return F
def seq(L,at,hold):
    a=at+[len(L)];o=[]
    for i,h in enumerate(hold):o+=[at[i]]*h+(list(range(at[i]+1,a[i+1])) if i<len(at) else [])
    return [int(v) for v in o]
def mk(F,mid,tag,hold,fps,once=False,**k):
    L,at=loop({i:f for i,f in enumerate(F)},list(range(len(F))),mid if not once else mid+[None],WHO_[0]+tag,not once);o=dict(fps=fps,o=seq(L,at,hold),**k)
    if once:o['once']=1
    return L,AX,AY,o
def breath(f,n,top,bot,fps=5,amp=1.6,wide=.014,nod=0):L=breathe(f,n,top,bot,amp,wide,nod);return L,AX,AY,dict(fps=fps,o=list(range(n)))
def two(n,a,b):   # the light of a blow stays only in its own picture
    return a
def hit(o,i):o[3]['hit']=i;return o
def common(w):
    G={}
    G['walk']=lambda:gait(w,'walk');G['run']=lambda:gait(w,'run');return G
def sco():
    G=common('sco')
    G['idle']=lambda:mk([f for a in row(0,[0,3]) for f in breathe(a,4,110,230,1.4,.012)[:3]],[T2]*6,'i',[2,2,2,2,2,2],6)
    G['sitdown']=lambda:mk(row(0,[0,14,15],['x'] and [.42,.5,.45]),[TX,TW],'sd',[2,3,2],9,True)
    G['sit']=lambda:breath(row(0,[15],.45)[0],10,160,280,5,1.6,.016,1.5)
    G['liedown']=lambda:mk(row(2,[0,1],[.45,.5],low=[0,0]),[TW],'ld',[8,2],8,True)
    G['sleep']=lambda:mk([f for a in row(2,[2],[.5]) for f in breathe(a,6,215,285,2.,.012)],[(.5,)]*6,'s',[2]*6,5)
    G['eat']=lambda:mk(row(3,range(5),.46),[TW,TW,TW,TW,TW],'e',[6,7,8,9,6],7)
    G['attack']=lambda:mk(row(1,range(5),'rear',46),[TW,TX,TX,TX,TW],'a',[2,4,3,3,3],16,hit=2)
    G['shoot']=lambda:mk(row(1,range(5,10),'stance'),[TW,TW,(),TX,TW],'b',[4,5,8,4,3],12)
    G['hurt']=lambda:mk(row(1,range(10,15),'rear',40),[TX,TX,T2,T2,TW],'h',[1,4,4,3,2],13)
    G['die']=lambda:mk(row(1,range(15,20),[.45,.5,.5,.5,.5],low=[0,0,0,0,0]),[TX,T2,TX,TW],'d',[3,4,4,3,2],9,True)
    return G
def spe():
    G=common('spe')
    G['idle']=lambda:mk([f for a in row(4,[0,2]) for f in breathe(a,4,110,230,1.4,.012)[:3]],[T2]*6,'i',[2]*6,6)
    G['sitdown']=lambda:mk(row(4,[0,15,18],[.5,.5,.5]),[TX,TW],'sd',[2,3,2],9,True)
    G['sit']=lambda:breath(row(4,[18],.5)[0],10,170,280,5,1.6,.016,1.5)
    G['liedown']=lambda:mk(row(5,[0,1],[.45,.5]),[TW],'ld',[8,2],8,True)
    G['sleep']=lambda:mk([f for a in row(5,[3],[.5]) for f in breathe(a,6,215,285,2.,.012)],[(.5,)]*6,'s',[2]*6,5)
    G['eat']=lambda:mk(row(5,range(5,10),[.5,.46,.46,.46,.46]),[TX,TW,TW,TW,TX],'e',[6,7,8,9,6],7)
    G['attack']=lambda:mk(row(6,range(5),'rear',44),[TW,TX,TX,TW,T2],'a',[2,4,3,3,2],16,hit=2)
    G['attack2']=lambda:mk(row(6,range(5,10),'rear',44),[TX,TX,TX,TX,TX],'a2',[2,5,3,3,2],15,hit=2)
    G['defend']=lambda:mk(row(4,[15])and row(6,[0,13,14],'rear',44),[TX,T2,TX],'p',[3,8,3],10)
    G['hurt']=lambda:mk(row(6,range(10,15),'rear',42),[TW,TX,TW,TW,TX],'h',[1,4,4,3,2],13)
    G['die']=lambda:mk(row(6,range(15,20),[.5,.45,.5,.5,.5]),[TX,TX,TW,TX],'d',[3,4,4,3,2],9,True)
    return G
def swo():
    G=common('swo')
    G['idle']=lambda:mk([f for a in row(7,[0,2]) for f in breathe(a,4,110,230,1.4,.012)[:3]],[T2]*6,'i',[2]*6,6)
    G['sitdown']=lambda:mk(row(7,[0,15,18],[.5,.4,.55]),[TX,TX],'sd',[2,3,2],9,True)
    G['sit']=lambda:breath(row(7,[18],.55)[0],10,170,280,5,1.6,.016,1.5)
    G['liedown']=lambda:mk(row(8,[0,1,2],[.45,.45,.5]),[TW,TX],'ld',[5,4,2],8,True)
    G['sleep']=lambda:mk([f for a in row(8,[3],[.5]) for f in breathe(a,6,215,285,2.,.012)],[(.5,)]*6,'s',[2]*6,5)
    G['eat']=lambda:mk(row(8,range(5,10),[.52,.46,.46,.46,.46]),[TX,T2,TW,TW,TX],'e',[6,7,8,9,6],7)
    G['attack']=lambda:mk(row(9,range(5),'rear',46),[TX,TX,TX,TX,TX],'a',[2,4,3,3,2],16,hit=2)
    G['attack2']=lambda:mk(row(9,range(5,10),'rear',46),[TW,TX,TX,TX,TX],'a2',[2,4,3,3,2],16,hit=2)
    G['defend']=lambda:mk(row(10,range(5),'rear',50),[TX,TW,TW,T2,TX],'p',[2,3,4,4,3],11)
    G['hurt']=lambda:mk(row(9,range(10,15),'rear',42),[TX,TX,T2,TX,TX],'h',[1,4,4,3,2],13)
    G['die']=lambda:mk(row(9,range(15,20),[.5,.45,.5,.5,.5]),[TX,T2,TW,TX],'d',[3,4,4,3,2],9,True)
    return G
def chi():
    G=common('chi')
    G['idle']=lambda:mk([f for a in row(11,[0,2]) for f in breathe(a,4,110,230,1.4,.012)[:3]],[T2]*6,'i',[2]*6,6)
    G['sitdown']=lambda:mk(row(11,[0,15,16],[.5,.42,.45]),[TX,TX],'sd',[2,3,2],9,True)
    G['sit']=lambda:breath(row(11,[16],.45)[0],10,170,280,5,1.6,.016,1.5)
    G['liedown']=lambda:mk(row(12,[0,1],[.45,.5]),[TX],'ld',[8,2],8,True)
    G['sleep']=lambda:mk([f for a in row(12,[3],[.5]) for f in breathe(a,6,205,285,2.,.012)],[(.5,)]*6,'s',[2]*6,5)
    G['eat']=lambda:mk(row(12,range(5,10),.46),[TW,T2,TW,TW,TW],'e',[6,7,8,9,6],7)
    G['attack']=lambda:mk(row(13,range(5),'rear',46),[TX,TX,TX,TX,TX],'a',[2,4,3,4,2],16,hit=2)
    G['attack2']=lambda:mk(row(13,range(5,10),'rear',46),[TX,TX,TX,TX,TX],'a2',[2,4,3,4,2],16,hit=2)
    G['defend']=lambda:mk(row(14,range(5),'rear',50),[TX,TW,TW,TX,TX],'p',[2,3,4,4,3],11)
    G['hurt']=lambda:mk(row(13,range(10,15),'rear',42),[TX,TX,TW,TX,TX],'h',[1,4,4,3,2],13)
    G['die']=lambda:mk(row(13,range(15,20),[.45,.5,.5,.5,.5]),[TX,TW,TX,TW],'d',[3,4,4,3,2],9,True)
    return G
def pack(name,k,v):
    L,ax,ay,o=v;L,x,y=crop(L,ax,ay);h,w=L[0].shape[:2];n=len(L);c=max(1,min(n,int(round((n*h/w)**.5))))
    while w*c>2040:c-=1
    r=-(-n//c);sh=np.zeros((r*h,c*w,4),np.float32)
    for i,f in enumerate(L):sh[i//c*h:i//c*h+h,i%c*w:i%c*w+w]=f
    a=sh[...,3:].clip(0,1);a[a<.012]=0;rgb=np.where(a>0,sh[...,:3]/np.maximum(a,.004),0).clip(0,1);im=Image.fromarray((np.dstack([rgb[...,::-1],a])*255+.5).astype(np.uint8),'RGBA');b=io.BytesIO();im.save(b,'WEBP',quality=82,alpha_quality=88,method=5)
    A=dict(n=n,c=c,w=w,h=h,ax=round(float(x),1),ay=round(float(y),1));o=dict(o)
    if 'go' in o:o['go']=round(float(o['go']),1)
    if 'hit' in o:o['hit']=int(o['hit'])
    A.update(o);return A,'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode(),L
if __name__=='__main__':
    w=sys.argv[1];WHO_[0]=w;G=globals()[w]();P=D+'parts/';os.makedirs(P,exist_ok=True)
    for q in sys.argv[2:] or G:
        A,s,L=pack(w,q,G[q]());pickle.dump((A,s),open(P+w+'_'+q+'.pkl','wb'));sc.view([L[i] for i in np.linspace(0,len(L)-1,min(len(L),8)).astype(int)],P+w+'_'+q+'.png',8,s=.6);print(w,q,A['n'],A['w'],A['h'],len(s)//1024,'KB',flush=True)

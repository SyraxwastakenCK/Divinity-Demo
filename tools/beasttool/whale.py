from mposes import *
N=None
WHL={
'wh_swim1':[(474,127),(350,142),(390,94),(219,90),(147,70),(72,32),(180,14),(307,167),(222,254),(327,207),(334,254),(297,98),(172,152)],
'wh_swim2':[(494,177),(374,157),(424,122),(256,64),(169,82),(72,102),(161,130),(319,172),(218,224),(369,209),(329,247),(324,100),(224,142)],
'wh_swim3':[(491,107),(368,119),(411,74),(216,82),(144,182),(73,240),(170,240),(324,142),(246,234),(336,182),(336,227),(296,76),(176,172)],
'wh_swim4':[(497,187),(380,156),(434,124),(240,74),(140,134),(72,180),(167,190),(332,160),(220,212),(382,204),(317,224),(332,84),(192,154)],
'wh_idle1':[(506,161),(369,173),(411,121),(229,108),(153,75),(71,35),(191,25),(323,198),(221,293),(346,243),(351,298),(316,121),(181,168)],
'wh_idle2':[(497,151),(367,158),(405,101),(225,100),(150,66),(70,28),(190,18),(320,186),(225,286),(345,234),(352,291),(312,112),(180,156)],
'wh_beach1':[(431,48),(324,87),(363,43),(206,71),(132,43),(69,39),(161,14),(298,116),(210,180),(331,153),(371,161),(274,71),(153,124)],
'wh_beach4':[(440,144),(336,122),(383,94),(208,68),(128,128),(71,166),(91,131),(293,131),(208,176),(333,158),N,(293,74),(153,138)]}
WX=430
def foot(n,L):
    if 'beach' in n:return 400-300,WX-(183 if n[-1]=='1' else 180)
    return 430-(L[1][0]*.6+L[7][0]*.4),WX-6-(L[1][1]*.5+L[7][1]*.5)
F=Fig(WHL,'wh_idle1',lambda n:.93 if 'idle' in n else 1.16 if 'beach' in n else 1,foot)
F.foot=lambda n,L:foot(n,L) if 'beach' not in n else (330-L[7][0]+40,WX-(183 if n[-1]=='1' else 180)*1.16)
from sea import water,chain,lin
def paddle(ph,a=1):
    def d(L):
        for i,k in((0,.5),(1,.3),(2,.3),(3,-.3),(11,0)):L[i]+=(0,3.2*k*SI(ph)*a)
        L[4]+=(0,-5*SI(ph)*a);L[5]+=(0,-9*SI(ph-.08)*a);L[6]+=(0,-9*SI(ph-.08)*a);L[8]+=(6*SI(ph+.2)*a,5*SI(ph+.2)*a);
        if not np.isnan(L[10,0]):L[10]+=(5*SI(ph+.4)*a,3*SI(ph+.4)*a)
        return L
    return d
W_=lambda o:water(o,WX,130,.40)
def swim(i,n=44):
    K=['wh_swim1','wh_swim2','wh_swim3','wh_swim4'];u=i/n*4;k=int(u);t=u-k;o=F.mix(K[k],K[(k+1)%4],t,tt=lambda t:sharp(t));b=6*SI(i/n+.1);return W_(cv2.warpAffine(o,np.float32([[1,0,0],[0,1,b]]),(W,H)))
def lie(ph,a=1):
    def d(L):
        b=(1-CO(ph))/2*a;L[11]+=(0,-3*b);L[3]+=(0,-1.6*b);L[2]+=(0,-1.6*b);L[9]+=(1.4*b,0);L[5]+=(0,-1.5*SI(ph));return L
    return d
CL={'swim':(swim,44,1,0),'idle':(lambda i:W_(F.move('wh_idle1',paddle(i/44))),44,1,12)}
def seq(K,wet=True):
    J=chain(K)
    def f(i):
        a,b,t=J[i];o=F.move(a,paddle(i/20.,.4) if wet else lie(i/20.)) if a==b else F.mix(a,b,t);return W_(o) if wet else o
    return f,len(J)
f,n=seq([('wh_idle1',0,0),('wh_idle2',12,sm),('wh_idle2',14,lin),('wh_idle1',14,sm)]);CL['call']=(f,n,0,14)
CL['lie']=(lambda i:F.move('wh_beach4',lie(i/36)),36,1,9)
f,n=seq([('wh_beach4',0,0),('wh_beach1',9,sm),('wh_beach1',3,lin),('wh_beach4',6,lambda t:t**1.7)],False);CL['flop']=(f,n,0,15)
NAME='whale'
def one(q):
    n,i=q;r=CL[n][0](i);r[...,3]=np.where(r[...,3]<.015,0,r[...,3]);return r
def run(names):
    from concurrent.futures import ProcessPoolExecutor
    import time;t0=time.time()
    for n in names or CL:
        with ProcessPoolExecutor(4) as X:R=list(X.map(one,[(n,i) for i in range(CL[n][1])]))
        np.save(M+f'c_{NAME}_{n}.npy',np.stack([un(r) for r in R]));print(n,len(R),round(time.time()-t0,1),flush=True)
if __name__=='__main__':run(sys.argv[1:])

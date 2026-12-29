from bod import *
def clean(im):
    n,L,S,_=cv2.connectedComponentsWithStats((im[...,3]>.3).astype(np.uint8));k=1+np.argmax(S[1:,4]);m=cv2.dilate((L==k).astype(np.uint8),np.ones((5,5),np.uint8));return im*m[...,None]
g=B['T2'];q=un(g)[...,:3].astype(int);bad=(q.max(2)-q.min(2)<26)&(q.max(2)>120);bad[:246]=False;bad|=(g[...,3]<.6)&(np.arange(g.shape[0])[:,None]>246);B['T2']=g*(1-bad.astype(np.uint8)[...,None])
for k in B:B[k]=clean(B[k])
def meanc(im):
    g=(im[...,3]>.98)&(im[...,:3].sum(2)>.9)&(im[...,2]>im[...,0]*1.5);return im[g][:,:3].mean(0)
def tone(im,g):
    o=im.copy();c=np.where(im[...,3:]>.01,im[...,:3]/np.maximum(im[...,3:],.01),0);c=1-(1-c)**g if 0 else (c*g);o[...,:3]=np.minimum(c,1)*im[...,3:];return o
gH=(meanc(B['U'])/meanc(B['H5'])).astype(np.float32);gG=(meanc(B['T2'])/meanc(B['G5'])).astype(np.float32);print('tone',gH,gG)
for k in('H1','H2','H5'):B[k]=tone(B[k],gH)
for k in('G1','G2','G5'):B[k]=tone(B[k],gG)
CW,CH=780,760
GND=np.array((330.,560.));AIR=GND+(100,-138);ANC=(390,560)
I_SH,I_NF=22,7
_d=(LD-SD)-(LU-SU);ARC=np.vstack([_d[:21],_d[15:16],_d[21:23]])
def off(k):return (AIR-Lm[k][I_SH]) if k in('U','H1','H2','H5') else (GND-Lm[k][I_NF])
OFF={k:off(k) for k in Lm}
SHX={k:(np.array(WS[k][0],float)+OFF[k],np.array(WS[k][1],float)+OFF[k],WS[k][2]) for k in WS}
def geo(w):return sum(Lm[k]*0+(Lm[k]+OFF[k])*v for k,v in w.items())
def sharpen(w):
    if len(w)<2:return w
    k=sorted(w,key=lambda q:-w[q]);a=w[k[0]]/(w[k[0]]+w[k[1]]);t=sm((a-.5)/.36+.5);return{k[0]:t,k[1]:1-t}
def swayit(P,tail=(0,0),head=(0,0),dist=None):
    P=P.copy();
    for i,u in((0,1),(1,.72),(2,.45),(3,.2),(4,.06)):P[i]+=np.array(tail)*u
    for i in range(12,22):P[i]+=np.array(head)*(.35 if i in(12,13) else .7 if i==14 else 1)
    return P
def bodydraw(P,w):
    out=0;ks=[k for k in sorted(w,key=lambda q:-w[q]) if w[k]>0]
    if len(ks)>1:
        a,b=ks[:2];t=w[b]/(w[a]+w[b]);t=sm((t-.5)/.7+.5)
        if .04<t<.96:
            A,C=[splat(B[k],Lm[k],P,CW,CH,.003) for k in(a,b)];ys,xs=np.where(np.maximum(A[...,3],C[...,3])>.01);y0=max(0,ys.min()-24);x0=max(0,xs.min()-24);h=(ys.max()+24-y0+31)//32*32;ww=(xs.max()+24-x0+31)//32*32;y0=min(y0,CH-h);x0=min(x0,CW-ww)
            import threading;r=rife(A[y0:y0+h,x0:x0+ww],C[y0:y0+h,x0:x0+ww],[round(t,3)],'m%d_%d'%(os.getpid(),threading.get_ident()%99991))[0];o=np.zeros((CH,CW,4),np.float32);o[y0:y0+h,x0:x0+ww]=r;return o
        w={a if t<=.5 else b:1}
    for k,v in sharpen(w).items():
        if v>.01:out=out+v*splat(B[k],Lm[k],P,CW,CH,.003)
    return out
def wingset(P0,s,pos,scale,xk=1):
    global W_,H_
    fly.W_,fly.H_=CW,CH
    return P0
def cwing(T,s,lag,pos,sc,rot=0):
    up,dn=T['up'][1],T['dn'][1];cu,cd=np.array(up['S'],float),np.array(dn['S'],float);P=[]
    for n in up:
        v=s(lag.get(n,0));a=np.array(up[n],float)-cu;b=np.array(dn[n],float)-cd
        if 'mid' in T:
            m=T['mid'][1];c=np.array(m[n],float)-np.array(m['S'],float);x=a[0]*(1-v)+b[0]*v+((c[0]-a[0]*.74-b[0]*.26)*np.sin(np.pi*min(1,v/.52)) if v<.52 else 0)
        else:x=a[0]*(1-v)+b[0]*v+14*np.sin(np.pi*v)*(n not in('S','A','R','V3R'))
        P.append((x,a[1]*(1-v)+b[1]*v))
    P=np.array(P)*sc;c,q=np.cos(rot),np.sin(rot);P=P@np.array([[c,q],[-q,c]]);return P+pos,s(lag.get('F1',0))
def wdraw(T,dst,v):
    out=0;w=sm((v-.44)/.1)
    for k,wt in(('up',1-w),('dn',w)):
        if wt>.002:im,L=T[k];out=out+wt*splat(im,np.array([L[n] for n in T['up'][1]],float),dst,CW,CH,.004)
    return out
def pose(w,ph=None,s=None,tail=(0,0),head=(0,0),mv=(0,0),parts=0,rot=0,arc=0):
    """w: which drawn bodies, how much of each; ph: where the wings are in their beat"""
    P=swayit(geo(w),tail,head)+np.array(mv)+arc*ARC;ns=sum(SHX[k][0]*v for k,v in w.items())+np.array(mv);fs=sum(SHX[k][1]*v for k,v in w.items())+np.array(mv);sc=sum(SHX[k][2]*v for k,v in w.items())
    f=s if s else (lambda lag=0:cyc(ph-lag/6.283))
    n,vn=cwing(nw,f,LAG,ns,sc,rot);r,vr=cwing(fw,f,LAG,fs,sc,rot)
    b=bodydraw(P,w);N=wdraw(nw,n,vn);F=wdraw(fw,r,vr)
    # by the shoulder the skin of the wing runs into the skin of the back
    if parts:return N,b,F
    return over(N,over(b,F))
if __name__=='__main__':
    L=[pose({'U':1},0),pose({'H5':1},.0),pose({'H1':1},.2),pose({'H2':1},.4),pose({'H2':1},.6),pose({'U':.5,'H1':.5},.0),
       pose({'T2':1},.12),pose({'G1':1},.1),pose({'G2':1},.12),pose({'G5':1},.0),pose({'G1':.5,'G2':.5},.1),pose({'T2':.5,'U':.5},.3)]
    sheet(L,D+'../c1.png',4,s=.62)

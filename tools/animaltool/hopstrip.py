"""Rabbit and hare: the old strip holds four good drawings of a hop (sit, rise, leap, gather), cut off above the feet. The feet are given back (from the
   sitting drawing, or drawn on), and the pictures between them are made with RIFE. at(name) -> 20 frames of a hop on the canvas of quad.py"""
import os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../dragontool')
from quad import *
from dlib import rife
Z=4;CW,CH,GR=448,352,300     # frames are worked at four times the strip; GR: the ground
def strip(n):
    a=pic(n+'_walk');w=a.shape[1]//15;return [a[:,i*w:i*w+w] for i in range(15)]
def pre(a):a=a.copy();a[...,:3]*=a[...,3:];return a
def fit(n,f):
    """the sitting drawing laid on a frame of the strip: scale and place (strip pixels) by its upper half"""
    st=pre(fringe(pic(n+'_stand'),5));F=pre(f);best=(1e9,)
    for k in np.arange(.24,.44,.01):
        s=cv2.resize(st,None,fx=k,fy=k,interpolation=cv2.INTER_AREA);h=int(s.shape[0]*.72);t=s[:h]
        P=cv2.copyMakeBorder(F,16,40,24,24,cv2.BORDER_CONSTANT);
        if t.shape[1]>P.shape[1] or t.shape[0]>P.shape[0]:continue
        r=cv2.matchTemplate(P,t,cv2.TM_SQDIFF)/t[...,3].sum();v,_,p,_=cv2.minMaxLoc(r)
        if v<best[0]:best=(v,k,p[0]-24,p[1]-16)
    return best
def toes(p,y,x0,x1,L):
    """legs cut at row y are drawn on: every run of the cut edge between x0 and x1 goes down L pixels, narrowing to a rounded paw"""
    a=p[y-2,:,3]>.5;p=p.copy();x=x0
    while x<x1:
        if not a[x]:x+=1;continue
        e=x
        while e<x1 and a[e]:e+=1
        w=e-x
        if w>5:
            for d in range(L):
                t=d/L;s=1-.35*t-.65*max(0,(t-.6)/.4)**2;c=(x+e)/2-t*6;hw=w/2*s
                for X in range(int(c-hw),int(c+hw)):
                    if 0<=X<p.shape[1]:
                        u=(X-(c-hw))/max(1,2*hw);sx=int(np.clip(x+u*w,x+1,e-2));col=p[y-2-int(d*.25)%6,sx]/max(.05,p[y-2-int(d*.25)%6,sx,3]);edge=min(1,(X-(c-hw)+.5)/1.5,((c+hw)-X)/1.5);q=np.append(col[:3]*(1-.3*t)*(.55+.45*min(1,min(X-(c-hw),(c+hw)-X)/3)),1)*edge;p[y-2+d,X]=q+p[y-2+d,X]*(1-edge)
        x=e+1
    return p
CFG=dict(rabbit=dict(F=(9,10,11,12),lift=(0,3,12,2),legs={3:4}),hare=dict(F=(9,10,14,11,12),lift=(0,3,14,8,2),legs={3:12,4:4}))
def keys(n):
    S_=strip(n);c=CFG[n];v,k,x,y=fit(n,S_[c['F'][0]]);h0=S_[0].shape[0];print(n,'fit',round(v,3),round(k,3),x,y);st=pre(fringe(pic(n+'_stand'),5));st=cv2.resize(st,None,fx=k*Z,fy=k*Z,interpolation=cv2.INTER_CUBIC).clip(0,1)
    foot=int((y+A[n]['nf'][4][1]*k)*Z)            # where the front paw stands, strip pixels*Z
    def cv(im,dx,dy):return cv2.warpAffine(im,np.float32([[1,0,60+dx],[0,1,GR-foot+dy]]),(CW,CH))
    def fr(i):f=cv2.resize(pre(S_[i]),None,fx=Z,fy=Z,interpolation=cv2.INTER_CUBIC).clip(0,1);f[...,:3]=np.minimum(f[...,:3],f[...,3:]);return cv(f,0,0)
    cut=GR-foot+h0*Z;sit=cv(st,x*Z,y*Z);O=[sit];nf,nh=[int(60+(x+A[n][q][3][0]*k)*Z) for q in('nf','nh')]
    r=fr(c['F'][1]);yy=np.arange(CH)[:,None];xx=np.arange(CW)[None];mid=(nf+nh)//2-6
    m=(np.clip((yy-cut+7)/4,0,1)*np.clip((xx-mid)/6,0,1))[...,None].astype(np.float32)
    # rise: the hind feet still stand where they stood
    d=np.roll(sit,(0,0),(0,1));q=toes(r,cut,0,mid,10);O.append(q*(1-m)+d*m)
    fx=np.where((sit[cut-1,:,3]>.5)&(np.arange(CW)<mid))[0];fm=(fx[0]+fx[-1])/2;pm=(np.clip((yy-cut+5)/4,0,1)*np.clip((mid+2-xx)/6,0,1))[...,None].astype(np.float32);paw=sit*pm
    for i in range(2,len(c['F'])):
        g=fr(c['F'][i])
        if i in c['legs']:   # the fore feet have come down: the sitting drawing's own, under the chest
            run=np.where((g[cut-3,:,3]>.5)&(np.arange(CW)<mid+26))[0];p_=cv2.warpAffine(paw,np.float32([[1,0,(run[0]*.62+run[-1]*.38)-fm+c['legs'][i]*.3],[0,1,0]]),(CW,CH));g=toes(g,cut,int(run[-1]),CW,min(22,GR-cut));g=g*(1-p_[...,3:])+p_
        else:g=toes(g,cut,0,CW,16)
        O.append(g)
    return [cv2.warpAffine(f,np.float32([[1,0,0],[0,1,-l]]),(CW,CH)) for f,l in zip(O,c['lift'])],k*Z,(60+(x+0)*Z,GR)
def at(n):
    K,k,_=keys(n);O=[]
    N=len(K);m=20//N
    for i in range(N):O.append(K[i]);O+=rife(K[i],K[(i+1)%N],[j/m for j in range(1,m)],'hp%s%d'%(n,i))
    return O,k
if __name__=='__main__':
    for n in sys.argv[1:]:O,k=at(n);show([cv2.resize(f[60:],None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA) for f in O],S+'v_'+n+'.png',10,s=1)

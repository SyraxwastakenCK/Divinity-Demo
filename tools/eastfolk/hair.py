"""Where the head is in every picture of the common people and the children, and which of its points are topknot and buns, so that the game can give each
   of them hair of their own.   hair.py <set> -> parts/<set>.hair.pkl {movement: ([[x, y, angle, size]...], [marks...])}     hair.py show <set> <picture>
   The head of the first standing picture is laid over every other one (all angles, a few sizes, every place) where hair lies on hair and skin on skin.
   Marks (in the place of 1 skin, 2 hair, 3 head band): 7 what stands off the skull (knot, buns, pins), 11 and 12 the points next to where it does, inside and outside.
   The line of the skull (off) is in src/render/eastfolk_art.js too: EAST_HEAD."""
import os,sys,pickle,numpy as np,cv2
D=os.environ.get('EASTFOLK','/tmp/claude-0/s/365600678939/scratchpad/ea')+'/parts/'
# on the first standing picture: the back of the skull and the middle the head turns about; what stands off
H={'epm':dict(c=(39,23),r=17,off=[[(38,7.2),(34,8.6),(31,10.8),(28.8,13.6),(27,17),(20,17),(20,-6),(40,-6),(40,7)]]),
 'epw':dict(c=(38,24),r=18,off=[[(42,6.8),(37,7.6),(32.5,8.8),(29,11),(26.2,14),(24.6,18),(24.2,22),(10,26),(10,-6),(52,-6),(48,7)]]),
 'ebm':dict(c=(30,24),r=20,off=[[(29,7.4),(24,9),(20.5,11),(17.6,14),(15.6,18),(15,26),(2,28),(2,-6),(30,-6)]]),
 'egf':dict(c=(31,23),r=20,off=[[(27,3.6),(22,6),(18.6,9.4),(16.6,13.5),(15.8,20.5),(2,20.5),(2,-6),(27,-6)],[(33.5,2.6),(38,4.4),(42,7),(45,10.5),(47,14.5),(56,14),(56,-6),(33,-6)]])}
N=128
def mend(k,f,t):
    """fringe and temples of the children that were taken for skin are hair: dark, and joined to it"""
    if k not in('ebm','egf'):return t
    n,l,st,ce=cv2.connectedComponentsWithStats((t==2).astype(np.uint8))
    if n<2:return t
    j=1+int(np.argmax(st[1:,4]));Y,X=np.mgrid[0:t.shape[0],0:t.shape[1]];c=f[...,:3]/np.maximum(f[...,3:],.05);v=c@np.float32([.15,.55,.3]);dark=(t==1)&(v<.40)&(f[...,3]>.5)&(np.hypot(X-ce[j][0],Y-ce[j][1])<34)
    m=cv2.morphologyEx((dark|(t==2)).astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8));n,l,st,ce=cv2.connectedComponentsWithStats(m);j=l[t==2];j=np.bincount(j[j>0]).argmax();t=t.copy();t[dark&(l==j)]=2;return t
def classes(f,t):
    h=((t==2)|(t==3)).astype(np.float32);s=(t==1).astype(np.float32);return h,s
def rot(c,a,z):
    M=cv2.getRotationMatrix2D(c,-a,z);M[:,2]+=N/2-np.array(c);return M   # a: clockwise on the screen
def track(k,G):
    for q in G:G[q]=(G[q][0],[mend(k,f,t) for f,t in zip(*G[q][:2])],*G[q][2:])
    f0,t0=G['idle'][0][0],G['idle'][1][0];h0,s0=classes(f0,t0);yy,xx=np.mgrid[0:t0.shape[0],0:t0.shape[1]];hd=H[k];c=hd['c'];near=np.hypot(xx-c[0],yy-c[1])<hd['r']+4;neck=yy>(41 if k=='epm' else 42);h0=h0*near;s0=s0*(near&~neck)
    l0=(f0[...,:3].mean(2)*(near&~neck)).astype(np.float32);R={}
    for a in range(-135,136,9):
        for z in(.92,1,1.1,1.22):
            M=rot(c,a,z);R[a,z]=[np.fft.rfft2(cv2.warpAffine(p,M,(N,N),flags=cv2.INTER_AREA)) for p in(h0,s0)]
    out={}
    for q,(L,T,*_) in G.items():
        P=[]
        for f,t in zip(L,T):
            # only the head of the picture: where the hair is
            n,l,st,ce=cv2.connectedComponentsWithStats((t==2).astype(np.uint8));j=1+int(np.argmax(st[1:,4]));cx,cy=ce[j];x0,y0=int(cx-N/2),int(cy-N/2);h,s=classes(f,t);Y,X=np.mgrid[0:t.shape[0],0:t.shape[1]];m=np.hypot(X-cx,Y-cy)<44
            pad=lambda p:np.pad(p,N)[y0+N:y0+2*N,x0+N:x0+2*N];h=pad(h*m);s=pad(s*m);A=np.fft.rfft2(h-.55*s);B=np.fft.rfft2(s*.8-.6*h);E=np.fft.rfft2((1-h-s)*-.35);best=None
            def score(Fh,Fs):
                c=np.fft.fftshift(np.fft.irfft2(A*np.conj(Fh)+B*np.conj(Fs)+E*np.conj(Fh+Fs),s=(N,N)));i=np.unravel_index(np.argmax(c),c.shape);return c[i],i
            ps=P[-1] if P else None
            for (a,z),(Fh,Fs) in R.items():
                v,i=score(Fh,Fs);v/=z*z
                if ps is not None:v-=abs(a-ps[2])*.35+abs(z-ps[3])*60
                if best is None or v>best[0]:best=(v,a,z,i)
            _,a0,z0,_=best
            for a in np.arange(a0-8,a0+8.1,2):
                for z in(z0*.96,z0,z0*1.05):
                    M=rot(c,a,z);v,i=score(*[np.fft.rfft2(cv2.warpAffine(p,M,(N,N),flags=cv2.INTER_AREA)) for p in(h0,s0)]);v/=z*z
                    if ps is not None:v-=abs(a-ps[2])*.35+abs(z-ps[3])*60
                    if v>best[0]:best=(v,a,z,i)
            v,a,z,i=best
            if i is None:i=(N//2,N//2)
            P.append([x0+i[1],y0+i[0],float(a),float(z)])
        out[q]=P
    return out
def to(P,k,pts):
    """points of the first standing head, in this picture"""
    x,y,a,z=P;c=H[k]['c'];r=np.deg2rad(a);C,S=np.cos(r)*z,np.sin(r)*z;return np.float32([[x+(u-c[0])*C-(w-c[1])*S,y+(u-c[0])*S+(w-c[1])*C] for u,w in pts])
def line(P,k,f,t):
    """men and boys: their hair stays as drawn and only takes another colour; the dark points between hair and band, and the line round the hair, get mark 9: its colour, and as dark as they were"""
    o=t.copy();h,w=t.shape;Y,X=np.mgrid[0:h,0:w];v=(f[...,:3]/np.maximum(f[...,3:],.05)).max(2);hr=(t==2)&(np.hypot(X-P[0],Y-P[1])<H[k]['r']*P[3]*2.2)
    near=lambda n:cv2.dilate(hr.astype(np.uint8),np.ones((n,n),np.uint8))>0;o[near(5)&(t==0)&(f[...,3]>.05)&(v<.36)|near(3)&(t==3)&(v<.3)]=9;return o
def marks(P,k,f,t):
    o=t.copy();h,w=t.shape;S=8   # polygons are drawn eight times as large, so that the edge is right to a part of a point
    def poly(L):
        m=np.zeros((h*4,w*4),np.uint8);[cv2.fillPoly(m,[np.round(to(P,k,q)*4+1.5).astype(np.int32)],1) for q in L];return cv2.resize(m.astype(np.float32),(w,h),interpolation=cv2.INTER_AREA)>.5
    hd=H[k];v=(f[...,:3]/np.maximum(f[...,3:],.05)).mean(2);off=poly(hd['off'])&(f[...,3]>0)&~np.isin(t,(4,5,6))
    if k=='egf':off&=(t==2)|(v<.3)|(f[...,3]<.6)
    hr=(t==2)&~off;e=cv2.getStructuringElement(cv2.MORPH_CROSS,(3,3));near=cv2.dilate(off.astype(np.uint8),np.ones((3,3),np.uint8))>0;skull=cv2.dilate(hr.astype(np.uint8),e)>0
    o[off]=7;o[off&skull]=12;o[hr&near]=11
    # tips that would be left in the air go with the knot
    n,l,st,ce=cv2.connectedComponentsWithStats(((f[...,3]>.02)&(o!=7)).astype(np.uint8),connectivity=4);Y,X=np.mgrid[0:h,0:w];b=1+int(np.argmax(st[1:,4]))
    o[(l>0)&(l!=b)&(np.hypot(X-P[0],Y-P[1])<hd['r']*P[3]*2.6)]=7
    return o
def back(P,k,shape,f,t,size=(56,56),o=(8,-4)):
    """this picture's head, turned upright"""
    x,y,a,z=P;c=H[k]['c'];r=np.deg2rad(a);M=np.float32([[np.cos(r)*z,-np.sin(r)*z,0],[np.sin(r)*z,np.cos(r)*z,0]]);M[:,2]=np.float32([x,y])-M[:,:2]@np.float32([c[0]-o[0],c[1]-o[1]]);return cv2.warpAffine(f,M,size,flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP)
if __name__=='__main__':
    k=sys.argv[1];G=pickle.load(open(D+k+'.pkl','rb'));R=track(k,G);pickle.dump(R,open(D+k+'.hair.pkl','wb'));rows=[]
    for q in G:
        L,T=G[q][0],G[q][1];I=np.linspace(0,len(L)-1,14).round().astype(int);r=[]
        for i in I:z=back(R[q][i],k,None,L[i],None);im=((z[...,:3]+(1-z[...,3:])*.62)*255).clip(0,255).astype(np.uint8);r.append(cv2.copyMakeBorder(cv2.resize(im,None,fx=2.4,fy=2.4,interpolation=cv2.INTER_CUBIC),1,1,1,1,cv2.BORDER_CONSTANT))
        rows.append(np.hstack(r))
    cv2.imwrite(D+'../v/track_'+k+'.jpg',np.vstack(rows),[1,82]);print(k,{q:(min(p[2] for p in v),max(p[2] for p in v)) for q,v in R.items()})

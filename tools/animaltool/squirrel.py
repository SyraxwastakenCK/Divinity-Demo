"""The squirrel bounds along with its nut: body, feet and the big tail are bones of one skin; the tail follows a little late."""
from quad import *
from hop import cur
B_=dict(head=((24,70),(46,46)),nut=((22,92),(32,98)),chest=((52,66),(48,100)),hip=((86,76),(84,108)),knee=((70,112),(84,124)),foot=((60,136),(84,128)),far=((34,128),(56,124)),t1=((96,112),(106,82)),t2=((104,78),(92,40)),t3=((94,34),(112,14)),t4=((116,14),(134,42)))
PI=cur([(0,8),(.2,16),(.42,10),(.6,20),(.78,26),(.9,16)]);UP=cur([(0,5),(.2,-6),(.42,-17),(.62,-9),(.78,2),(.9,6)]);ST=cur([(0,-.07),(.2,.08),(.42,.05),(.62,.02),(.78,-.05),(.9,-.09)])
FX=cur([(0,-5),(.2,8),(.4,16),(.6,4),(.8,-9),(.92,-7)]);FY=cur([(0,0),(.2,0),(.4,-12),(.6,-14),(.8,-3),(.92,0)]);T=cur([(0,-14),(.2,-4),(.42,16),(.62,22),(.8,4),(.92,-12)])
def at(im,sk,u,k):
    piv=np.array(U((76,118)));N={}
    def mv(p,part):
        p=np.array(p,float);up=2*float(UP(u))*k;s=1+float(ST(u))*k;p=piv+(p-piv)*[1/np.sqrt(s),s]
        if part[0]=='t' and part[1].isdigit():
            for i in(4,3,2,1):
                if int(part[1])>=i:p=rot(p,piv+(np.array(U(B_['t%d'%i][0]))-piv)*[1/np.sqrt(s),s],float(T((u-.05*i)%1))*k*(.5 if i>1 else .7))
        if part=='head':p=rot(p,np.array(U((52,72))),float(PI(u))*k*.7)
        return rot(p,piv,-float(PI(u))*k)+(0,up)
    for b,(p,q) in B_.items():
        if b in('foot','far'):
            o=.06 if b=='far' else 0;d=np.array([2*float(FX((u-o)%1))*k,2*float(FY((u-o)%1))*k]);r=max(0,-float(FY((u-o)%1)))*2.4*k;c=np.array(U(q));N[b]=(rot(U(p),c,-r)+d,c+d)
        else:N[b]=(mv(U(p),b),mv(U(q),b))
    return sk.put([N[b] for b in B_])
def frames(n,k):
    im=big(fringe(pic('squirrel_stand'),5));im[...,:3]=np.minimum(im[...,:3],im[...,3:]);sk=Skin(im.astype(np.float32),[(U(p),U(q)) for p,q in B_.values()],4,[1.3,.8,1.4,1.4,1,1,1,1,1,1,1]);return [at(im,sk,i/n,k) for i in range(n)]
if __name__=='__main__':show([cv2.resize(tidy(f)[40:350],None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA) for f in frames(8,.6)+frames(8,1)],S+'v_squirrel.png',8,s=1)

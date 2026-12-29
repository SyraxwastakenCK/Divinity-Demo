"""Rabbit and hare: a real hop. The hind legs push together, the body stretches through the air, the fore feet land one after the other, and the hind feet swing past them."""
import numpy as np
from scipy.interpolate import CubicSpline
def cur(K):
    t=[k[0] for k in K];v=np.array([k[1] for k in K],float);return CubicSpline(t+[t[0]+1],np.concatenate([v,v[:1]]),bc_type='periodic')
#             0 hind feet land   .2 push           .42 stretched in the air      .6 fore feet land    .8 gather
PI=cur([(0,-2),(.2,13),(.4,9),(.58,-7),(.74,-14),(.88,-9)]);UP=cur([(0,2),(.2,-3),(.4,-13),(.58,-9),(.75,-3),(.9,1)]);FL=cur([(0,9),(.2,-3),(.4,-11),(.6,-5),(.8,9)])
HX=cur([(0,-13),(.15,-1),(.3,13),(.42,24),(.6,18),(.8,-6)]);HY=cur([(0,0),(.15,0),(.3,-1),(.42,-9),(.6,-15),(.8,-10)]);HP=cur([(0,0),(.15,14),(.3,62),(.42,92),(.6,70),(.8,18)])
FX=cur([(0,7),(.15,4),(.35,-8),(.52,-17),(.62,-10),(.76,6),(.88,13)]);FY=cur([(0,-6),(.15,-10),(.35,-15),(.52,-4),(.62,0),(.76,0),(.88,-3)]);FP=cur([(0,34),(.15,40),(.35,8),(.52,-26),(.62,-14),(.76,14),(.88,40)])
EA=cur([(0,-4),(.2,10),(.4,16),(.6,4),(.8,-10)])
def at(s,u,q):
    k=1. if q=='run' else .62;B=s.B;from_=s.bo;p=lambda f,o=0:float(f((u+o)%1))
    rot=lambda p,c,a:np.array(c)+np.array([[np.cos(np.deg2rad(a)),-np.sin(np.deg2rad(a))],[np.sin(np.deg2rad(a)),np.cos(np.deg2rad(a))]])@(np.array(p,float)-c)
    piv=s.piv;eb=np.array(from_['ears'][0]);nk=np.array(from_['neck'][1])
    def mv(part,q_):
        q_=np.array(q_,float);pi=p(PI)*k
        if part=='ears':q_=rot(q_,eb,p(EA)*k*1.4)
        if part in('ears','head','neck'):q_=rot(q_,nk,-pi*-.55)
        if part in('ears','head','neck','fore','chest'):q_=rot(q_,piv,-p(FL)*k)
        if part in('hind','rump','tail'):q_=rot(q_,piv,p(FL)*k)
        return rot(q_,piv,pi)+(0,2*p(UP)*k)
    legs={}
    for l in('nf','ff','nh','fh'):
        f=l[1]=='f';J=B.J[l];o={'nf':0,'ff':.07,'nh':0,'fh':.03}[l];r=np.degrees(np.arctan2(J[3][0]-J[2][0],J[3][1]-J[2][1]));top=mv('fore' if f else 'hind',J[0])
        x,y,a=(p(FX,-o),p(FY,-o),p(FP,-o)) if f else (p(HX,-o),p(HY,-o),p(HP,-o));sl=s.sl
        legs[l]=B.leg(l,top,(J[3][0]+2*x*k,J[3][1]+2*min(0,y)*k-2*x*k*sl*.5),r+a*k,(20 if f else 30)*k*max(0,-y/15))
    part=dict(ears='ears',head='head',neck='neck',breast='chest',chest='chest',back='back',belly='back',rump='rump',tail='tail')
    return B.frame({b:tuple(mv(part[b],e) for e in B.body[b]) for b in B.names},legs)

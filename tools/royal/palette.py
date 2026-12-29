"""Other cloths for the king and the queen. The drawings keep their colours apart by hue: the king's coat is the only blue, his cape and the cushions the
   only crimson; the queen's robe is crimson, her sash purple. Each look says for a group: new hue, how much of the saturation, how much of the light.
   The game does the same in src/render/royal_art.js; run this file for a picture of all of them."""
import numpy as np,cv2,os,sys
# group: hue from, to (degrees, may go past 360), width of the soft edge below and above
GROUP=dict(drk=dict(coat=(196,252,8,8),cape=(326,362,8,5)),drq=dict(robe=(341,372,5,5),sash=(262,337,8,4)))
LOOK=dict(drk=[{},dict(coat=(168,.95,.92)),dict(coat=(284,.72,.92),cape=(232,.75,.9)),dict(coat=(38,.42,1.75)),dict(coat=(352,1.1,.95),cape=(218,.85,.95)),dict(coat=(31,1.12,1.3),cape=(152,.75,.85)),dict(coat=(228,.28,.62),cape=(27,1.05,1.35)),dict(coat=(196,1.05,1.1),cape=(262,.7,.95))],
 drq=[{},dict(robe=(184,.95,.98),sash=(352,1.5,1.05)),dict(robe=(154,.85,.85),sash=(24,1.7,1.1)),dict(robe=(222,.85,1.),sash=(350,1.5,1.05)),dict(robe=(298,.62,.92),sash=(178,1.5,1.)),dict(robe=(27,1.15,1.5),sash=(214,1.4,1.)),dict(robe=(338,.72,1.3)),dict(robe=(40,.36,1.85),sash=(352,1.6,1.1))])
def wt(h,g):
    a,b,e,f=g;h=np.where(h<a-e-1,h+360,h);return np.clip((h-(a-e))/e,0,1)*np.clip(((b+f)-h)/f,0,1)
def paint(who,im,L):
    """im: BGR float 0..1"""
    H=cv2.cvtColor(im.astype(np.float32),cv2.COLOR_BGR2HSV);h,s,v=H[...,0],H[...,1],H[...,2];o=im.copy();lum=im@np.float32([.15,.55,.3])
    for k,(nh,ks,kv) in L.items():
        w=wt(h,GROUP[who][k])*np.clip((s-.18)/.14,0,1);w=w[...,None];n=np.dstack([np.full_like(h,nh),np.clip(s*ks,0,1),np.clip(v*kv,0,1)]).astype(np.float32);n=cv2.cvtColor(n,cv2.COLOR_HSV2BGR)
        nl=n@np.float32([.15,.55,.3]);t=np.minimum(lum*(kv**.8)*1.0,.8);q=np.clip(t/np.maximum(nl,.02),0,2.2)[...,None];n=n*(1+(q-1)*.7);o=o*(1-w)+n.clip(0,1)*w
    return o
if __name__=='__main__':
    D=os.environ.get('ROYAL','/tmp/claude-0/s/365600678939/scratchpad/royal')+'/';R=[]
    for who,q in(('drk','idle'),('drk','fed'),('drq','idle'),('drq','fed')):
        import pickle;A=pickle.load(open(D+'parts/'+who+'.pkl','rb'))[0][who+'_'+q];im=cv2.imread(D+'parts/%s_%s.webp'%(who,q),-1).astype(np.float32)/255;w,h,c=A['w'],A['h'],A['c'];f=im[:h,:w];r=[]
        for L in LOOK[who]:g=paint(who,f[...,:3],L)*f[...,3:]+(1-f[...,3:])*np.float32((.62,.78,.82));r.append(cv2.copyMakeBorder(g,0,232-h,0,236-w,cv2.BORDER_CONSTANT,value=(.62,.78,.82)))
        R.append(np.hstack(r))
    cv2.imwrite(D+'looks.png',(np.vstack(R)*255).clip(0,255).astype(np.uint8))

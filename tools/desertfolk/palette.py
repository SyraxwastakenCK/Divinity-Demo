"""The colours of the desert people: what the drawing had (BASE, by the labels of labels.py), the cloths that may stand in their place (LOOK), and
how far each may go from the drawing (norm: about as light as the drawing, never loud). join.py writes the finished numbers for the game;
python3 palette.py out.png paints every look once."""
import numpy as np
lum=lambda c:float(np.dot(np.float32(c),(.3,.55,.15)))
H=lambda h:np.float32([int(h[i:i+2],16) for i in(1,3,5)])
BASE=dict(dnm={3:(152,123,90),4:(88,39,31),6:(51,55,66)},dnw={3:(160,130,101),4:(97,37,32)},dpm={1:(162,111,82),2:(72,41,24),3:(137,107,77),4:((90,64,41),(158,129,97))},dpw={1:(138,84,56),3:(172,137,101),4:(120,72,46),5:(166,129,92),6:(146,96,54)},dpe={4:((96,68,43),(158,129,97))})
W=dict(white='#cdbfa6',cream='#c0a47c',ochre='#b98a4a',saffron='#b8772c',rust='#93512f',brick='#8a4632',terra='#a5623e',sand='#b39568',olive='#77704a',sage='#8a8a68',indigo='#4b5872',fade='#73828e',teal='#4f706e',plum='#6a4148',umber='#5c4430',brown='#71523a',rose='#a0725c',wine='#6d2f33',madder='#7e3029',gold='#a37a34',dusk='#54505a',ivory='#c9b58f',char='#4a423c')
LOOK=dict(
 dnm=[{},{4:'saffron',6:'umber',3:'cream'},{4:'indigo',6:'madder',3:'ivory'},{4:'olive',6:'brown',3:'cream'},{4:'plum',6:'dusk',3:'sand'},{4:'brown',6:'teal',3:'ivory'},{4:'teal',6:'umber',3:'cream'},{4:'terra',6:'char',3:'ochre'},{4:'char',6:'wine',3:'ivory'}],
 dnw=[{},{4:'saffron',3:'ivory'},{4:'indigo',3:'cream'},{4:'olive',3:'cream'},{4:'plum',3:'rose'},{4:'teal',3:'ivory'},{4:'terra',3:'sand'},{4:'brown',3:'cream'},{4:'dusk',3:'ochre'}],
 dpm=[{},{4:('olive','sand'),3:'ivory'},{4:('char','cream'),3:'fade'},{4:('rust','sand'),3:'ochre'},{4:('umber','ivory'),3:'rust'},{4:('dusk','cream'),3:'cream'},{4:('brown','ivory'),3:'sand'},{4:('brick','cream'),3:'ivory'},{4:('olive','ivory'),3:'brown'}],
 dpw=[{},{4:'olive',5:'ivory',3:'ochre',6:'rust'},{4:'fade',5:'cream',3:'ivory',6:'ochre'},{4:'ochre',5:'ivory',3:'rust',6:'umber'},{4:'plum',5:'cream',3:'sand',6:'umber'},{4:'umber',5:'sand',3:'fade',6:'terra'},{4:'brown',5:'ivory',3:'cream',6:'olive'},{4:'terra',5:'cream',3:'sand',6:'umber'},{4:'sage',5:'ivory',3:'cream',6:'brown'}],
 dpe=[{},{4:('char','sand')},{4:('olive','cream')},{4:('umber','ivory')},{4:('brown','sand')},{4:('dusk','cream')}])
SKIN=[None,(138,84,56),(172,122,88),(112,70,46),(86,54,37),(196,142,108),(125,80,52),(98,62,42)]
def norm(b,t,lo,hi,sat):
    r=np.clip(lum(t)/lum(b),lo,hi)*lum(b);q=np.float32(t)/lum(t)*r;return r+(q-r)*sat
def target(s,k,t):
    b=BASE[s][k];c=lambda n:H(W[n])
    if isinstance(b[0],tuple):return [norm(b[0],c(t[0]),.8,1.2,.72),norm(b[1],c(t[1])*.7+c(t[0])*.3,.85,1.18,.72)]
    t=c(t);cool=t[2]>t[0];return norm(b,t,.78,1.16 if k>3 else 1.12,(.5 if s[1]=='n' else .3) if cool else .78)
def table():return {s:[{k:target(s,k,t) for k,t in L.items()} for L in V] for s,V in LOOK.items()}
def paint(s,im,m,L,res=.3):
    o=im.copy();l=(im[...,:3]*np.float32((.3,.55,.15))).sum(-1)
    for k,t in L.items():
        q=m==k;b=BASE[s][k]
        if isinstance(b[0],tuple):
            u=np.clip((l-88)/40,0,1)[...,None];u=u*u*(3-2*u);b0,b1=map(np.float32,b);S=(b0/lum(b0)*(1-u)+b1/lum(b1)*u)*l[...,None];T=(np.float32(t[0])/lum(b0)*(1-u)+np.float32(t[1])/lum(b1)*u)*l[...,None]
        else:S=np.float32(b)/lum(b)*l[...,None];T=np.float32(t)/lum(b)*l[...,None]
        c=T+(im[...,:3]-S)*res;ex=np.maximum(0,(c*np.float32((.3,.55,.15))).sum(-1)-190)[...,None];o[...,:3][q]=(c-ex*.45).clip(0,255)[q]
    return o
if __name__=='__main__':
    import sys,os,pickle,base64,io;from PIL import Image
    D=os.environ.get('DESERTFOLK','/tmp/claude-0/s/365600678939/scratchpad/ds')+'/parts/';R=[]
    for s,f in(('dnm',2),('dnw',2),('dpm',3),('dpw',3),('dpe',1)):
        A,P=pickle.load(open(D+s+'.pkl','rb'));Q=A[s+'_walk'];O=lambda q:np.array(Image.open(io.BytesIO(base64.b64decode(q.split(',')[1]))).convert('RGBA')).astype(np.float32)
        im=O(P['beast_'+s+'_walk']);m=np.array(Image.open(D+'mask_'+s+'_walk.png').convert('L'));m=np.round(m/20).astype(int);c=Q.get('c',1);y,x=f//c*Q['h'],f%c*Q['w'];im=im[y:y+Q['h'],x:x+Q['w']];m=m[y:y+Q['h'],x:x+Q['w']];r=[]
        for i,L in enumerate(table()[s]):
            L=dict(L)
            if s in('dpm','dpw') and SKIN[i%8]:L[1]=SKIN[i%8]
            o=paint(s,im,m,L);a=o[...,3:]/255;r.append(o[...,:3]*a+(1-a)*np.float32([214,190,150]))
        R.append(np.hstack(r))
    w=max(r.shape[1] for r in R);Image.fromarray(np.vstack([np.pad(r,((0,2),(0,w-r.shape[1]),(0,0))) for r in R]).clip(0,255).astype(np.uint8)).save(sys.argv[1])

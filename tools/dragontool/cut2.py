import cv2,numpy as np,pickle
U='/root/.claude/uploads/dc1f5f50-63fe-5e18-b888-5c4a26326808/'
F=['738d1a52','b80ec419','d9f04acd','491fadee','fe3cb432']
N={0:[('idle',750),('walk',1),('sleep',2)],1:['takeoff','fly','land'],2:['gfire','afire'],3:['die'],4:['crash']}
rows={0:['idle','walk','sleep'],1:['takeoff','fly','land'],2:['gfire','afire'],3:['die'],4:['crash']}
split={0:[650,1100],1:[650,1100],2:[800],3:[],4:[]}
K={}
for i,f in enumerate(F):
    im=cv2.imread(U+f+'-image.png',-1);a=im[...,3]
    n,L,S,C=cv2.connectedComponentsWithStats((a>200).astype(np.uint8),connectivity=4)
    for r,nm in enumerate(rows[i]):
        lo=([0]+split[i])[r];hi=(split[i]+[1512])[r]
        ids=[k for k in range(1,n) if S[k][4]>25000 and lo<=S[k][1]<hi]
        ids.sort(key=lambda k:S[k][0]+S[k][2]/2*0)
        for j,k in enumerate(ids):
            m=(L==k).astype(np.uint8)
            m=cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))
            o=im.copy();o[...,3]=np.where(m>0,a,0)
            # other components never bleed in
            oth=((L>0)&(L!=k)&(np.isin(L,ids)));o[oth]=0
            x,y,w,h=S[k][:4];p=12
            c=o[max(0,y-p):y+h+p,max(0,x-p):x+w+p]
            cv2.imwrite(f'dk/{nm}{j+1}.png',c);K[f'{nm}{j+1}']=(x-p,y-p,w+2*p,h+2*p)
pickle.dump(K,open('dk/k.pkl','wb'));print(len(K))

from dlib import *
import sys
def grid(names,out,s=2,crop=None):
    T=[]
    for n in names:
        im=rd(n);h,w=im.shape[:2]
        if crop:x0,y0,x1,y1=crop
        else:x0,y0,x1,y1=0,0,w,h
        im=im[y0:y1,x0:x1];b=im[...,:3]+(1-im[...,3:])*np.array([.55,.75,.6]);b=cv2.resize((b*255).clip(0,255).astype(np.uint8),None,fx=s,fy=s,interpolation=cv2.INTER_CUBIC)
        b=np.ascontiguousarray(b);H,W=b.shape[:2]
        for x in range((x0+24)//25*25,x1,25):
            X=(x-x0)*s;o=b.copy();cv2.line(o,(X,0),(X,H),(255,60,0) if x%100==0 else (255,255,255),1);b=cv2.addWeighted(o,.5 if x%50==0 else .22,b,.5 if x%50==0 else .78,0)
            if x%50==0:cv2.putText(b,str(x),(X+2,10),0,.38,(0,0,255),1)
        for y in range((y0+24)//25*25,y1,25):
            Y=(y-y0)*s;o=b.copy();cv2.line(o,(0,Y),(W,Y),(255,60,0) if y%100==0 else (255,255,255),1);b=cv2.addWeighted(o,.5 if y%50==0 else .22,b,.5 if y%50==0 else .78,0)
            if y%50==0:cv2.putText(b,str(y),(1,Y-2),0,.38,(0,0,255),1)
        cv2.putText(b,n,(W-90,H-8),0,.6,(0,0,0),2);T.append(b)
    H=max(t.shape[0] for t in T);T=[cv2.copyMakeBorder(t,0,H-t.shape[0],0,8,cv2.BORDER_CONSTANT) for t in T];cv2.imwrite(D+'../'+out,np.hstack(T))
if __name__=='__main__':
    grid(['fly1','fly5'],'g1.png');grid(['fly2','takeoff2'],'g2.png');grid(['idle1','walk1'],'g3.png');grid(['afire5','gfire5'],'g4.png');grid(['gfire1','land4'],'g5.png');grid(['walk5','walk4'],'g6.png')

import sys;W=sys.argv[1];out=sys.argv[2];names=sys.argv[3].split(',');cols=int(sys.argv[4]);y0=int(sys.argv[5]);y1=int(sys.argv[6])
sys.path.insert(0,__file__.rsplit('/',1)[0]);from morph import *
T=[];X0=int(sys.argv[7]) if len(sys.argv)>7 else 90
for n in names:
    f=pose(n);b=f[...,:3]*1.0+(1-f[...,3:])*np.float32([.8,.88,.82]);b=(b*.75+.25)[y0:y1,X0:X0+340];s=2.4;b=cv2.resize(b,None,fx=s,fy=s,interpolation=cv2.INTER_CUBIC).clip(0,1);b=(b[...,::-1]*255).astype(np.uint8).copy()
    for v in range((X0+9)//10*10,X0+340,10):
        X=int((v-X0)*s);cv2.line(b,(X,0),(X,b.shape[0]),(0,0,255) if v%50==0 else (190,130,70),1)
        if v%50==0:cv2.putText(b,str(v),(X+2,12),0,.45,(0,0,200),1)
    for v in range((y0+9)//10*10,y1,10):
        Y=int((v-y0)*s);cv2.line(b,(0,Y),(b.shape[1],Y),(0,0,255) if v%50==0 else (190,130,70),1)
        if v%50==0:cv2.putText(b,str(v),(1,Y-2),0,.45,(0,0,200),1)
    cv2.putText(b,n,(300,14),0,.55,(0,0,0),2);T.append(b)
R=[np.hstack(T[i:i+cols]) for i in range(0,len(T),cols)];cv2.imwrite(out,np.vstack(R))

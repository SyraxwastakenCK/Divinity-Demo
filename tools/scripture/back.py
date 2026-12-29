import cv2,numpy as np
P='/tmp/claude-0/s/365600678939/scratchpad/ov/pics/days_1.png';a=cv2.imread(P)
k=np.array([(1151,731),(1152,716),(1157,701),(1169,692),(1184,689),(1200,690),(1216,690)],float);t=np.linspace(0,6,64);x=np.interp(t,range(7),k[:,0]);y=np.interp(t,range(7),k[:,1])
r=np.convolve(np.pad(x,4,'edge'),np.ones(9)/9,'valid');s=np.convolve(np.pad(y,4,'edge'),np.ones(9)/9,'valid')+np.sin(np.arange(64)*1.05)*1.3
m=np.zeros((960*4,1536*4),np.uint8);cv2.polylines(m,[np.stack([r*4,s*4],1).astype(np.int32)],False,255,9);m=cv2.resize(m,(1536,960),interpolation=cv2.INTER_AREA)[...,None]/255*.88
a=(a*(1-m)+np.array([22,24,28])*m).astype(np.uint8);cv2.imwrite(P,a);cv2.imwrite(P.replace('pics/days_1','t/r'),cv2.resize(a[620:860,1060:1400],None,fx=3,fy=3))

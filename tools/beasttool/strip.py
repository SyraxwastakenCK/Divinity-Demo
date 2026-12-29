import sys;from mon import *
# strip.py out cols scale name:clip[:from:to:step] ...
L=[]
for a in sys.argv[4:]:
    n,c,*r=a.split(':');A=np.load(M+f'c_{n}_{c}.npy',mmap_mode='r');r=[int(x) for x in r]+[0,len(A),1][len(r):]
    for i in range(*r):
        f=A[i].astype(np.float32)/255;f[...,:3]*=f[...,3:];L.append(f)
a=np.max([l[...,3] for l in L],0);ys,xs=np.where(a>.05);s=np.s_[max(0,ys.min()-6):ys.max()+6,max(0,xs.min()-6):xs.max()+6];look([l[s] for l in L],sys.argv[1],int(sys.argv[2]),float(sys.argv[3]))

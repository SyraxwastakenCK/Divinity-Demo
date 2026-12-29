"""The White Stag and the Night Wolf: cuts the ten sheets into poses, all on one canvas with the ground at the same height.
   python3 -I tools/holytool/cut.py <work folder with s04.png .. s14.png>"""
import sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
M=sys.argv[1]
SH={'st_idle':'s04','st_walk':'s05','st_sleep':'s06','st_feed':'s07','st_rise':'s08','wo_idle':'s09','wo_walk':'s10','wo_run':'s11','wo_leap':'s12','wo_bite':'s13','wo_sleep':'s14','wo_feed':'s15'}
K=1.344;COL=[(0,664),(650,1310),(1310,2000)];G=(541,1019)   # the ground of the two rows (in sheet units)
OUT={}
W,H=1000,760;GY=700
def main():
    for n,f in SH.items():
        A=np.array(Image.open(f'{M}/{f}.png'))
        for r in(0,1):
            y0,y1=int((135 if r==0 else 612)*K),int((551 if r==0 else 1029)*K)
            band=A[y0:y1].copy();L,k=nd.label(band[...,3]>40);ob=nd.find_objects(L);sz=np.bincount(L.ravel())
            big=sorted([i for i in range(1,k+1) if sz[i]>30000],key=lambda i:ob[i-1][1].start)
            assert len(big)==3,(n,r,[(sz[i],ob[i-1]) for i in big])
            cx=[(ob[i-1][1].start+ob[i-1][1].stop)/2 for i in big]
            lim=[0,(ob[big[0]-1][1].stop+ob[big[1]-1][1].start)//2,(ob[big[1]-1][1].stop+ob[big[2]-1][1].start)//2,A.shape[1]]
            for c in range(3):
                q=band[:,lim[c]:lim[c+1]].copy();l=L[:,lim[c]:lim[c+1]]
                # captions of the row above or below that reach into the band: thin dark pieces that touch its edge
                for i in np.unique(l):
                    if i==0 or i in big:continue
                    o=ob[i-1][0]
                    if o.start<=2 or o.stop>=band.shape[0]-2 or (o.start<(24 if r else 0)*K):q[l==i]=0
                e=q[...,3]>0;near=nd.binary_dilation(l>0,iterations=14);q[~near]=0
                b=ob[big[c]-1][1];mx=int(cx[c]-lim[c])
                can=np.zeros((H,W,4),np.uint8);g=int(G[r]*K)-y0;oy=GY-g;ox=W//2-mx
                ys0,ys1=max(0,-oy),min(q.shape[0],H-oy);xs0,xs1=max(0,-ox),min(q.shape[1],W-ox)
                can[ys0+oy:ys1+oy,xs0+ox:xs1+ox]=q[ys0:ys1,xs0:xs1];OUT[f'{n}{r*3+c+1}']=can
    np.savez_compressed(f'{M}/poses.npz',**OUT);print(len(OUT))
    names=list(OUT);im=Image.new('RGB',(6*360,12*274),(92,122,80))
    for i,n in enumerate(names):
        c=Image.fromarray(OUT[n]).resize((360,274),Image.LANCZOS);im.paste(c,((i%6)*360,(i//6)*274),c)
    im.save(f'{M}/poses.png')
main()

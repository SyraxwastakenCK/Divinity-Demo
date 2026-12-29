"""The twenty-eight houses of the first ages: cut out of the player's four sheets, the loose bones, racks and firewood kept with their house -> webp + json
   PREHOUSE=<dir with 01.png..04.png> python3 -I tools/prehouse/cut.py"""
import os,cv2,numpy as np,io,base64,json
from PIL import Image
D=os.environ['PREHOUSE']+'/'
NAMES=[['pr_ridge','pr_tusk','pr_pole'],['pr_cone','pr_rib','pr_hide','pr_bough','pr_birch','pr_clay','pr_stilt','pr_mammoth','pr_awning','pr_moss'],
 ['pd_cone','pd_stonedome','pd_mat','pd_wicker','pd_stone','pd_reed','pd_stilt','pd_skull','pd_hide','pd_grass'],['pr_mound','pr_fence','pr_earth','pd_yard','pr_corner']]
P={};A={}
for n,names in enumerate(NAMES):
    im=cv2.imread(D+'%02d.png'%(n+1),-1);H,W=im.shape[:2];a=im[...,3].copy();a[a<30]=0;sc=[.55,.62,.72,.58][n]
    N,L,s,c=cv2.connectedComponentsWithStats((a>90).astype(np.uint8),connectivity=8);big=[i for i in range(1,N) if s[i,4]>60000];assert len(big)==len(names),(n,len(big),[int(s[i,4]) for i in range(1,N) if s[i,4]>9000])
    big.sort(key=lambda i:(c[i][1]>H*.5,c[i][0]));own={i:k for k,i in enumerate(big)};dist=[cv2.distanceTransform((L!=i).astype(np.uint8),cv2.DIST_L2,5) for i in big]
    M=np.full(N,-1)
    for i in range(1,N):
        if i in own:M[i]=own[i];continue
        if s[i,4]<30:continue
        x,y,w,h=s[i,:4];d=[q[y:y+h,x:x+w][L[y:y+h,x:x+w]==i].min() for q in dist];j=int(np.argmin(d))
        if d[j]<130:M[i]=j
    lab=M[L]
    for j,name in enumerate(names):
        m=cv2.dilate((lab==j).astype(np.uint8),np.ones((7,7),np.uint8));m=m*(a>0)*((lab==j)|(lab==-1));ys,xs=np.nonzero(m);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
        f=im[y0:y1,x0:x1].astype(np.float32)/255;f[...,3]=a[y0:y1,x0:x1]/255.*m[y0:y1,x0:x1];f[...,:3]*=f[...,3:]
        w,h=x1-x0,y1-y0;g=cv2.resize(cv2.GaussianBlur(f,(0,0),.38/sc),(round(w*sc),round(h*sc)),interpolation=cv2.INTER_AREA);b=np.where(g[...,3:]>.004,g[...,:3]/np.maximum(g[...,3:],.004),0).clip(0,1)
        q=Image.fromarray((np.dstack([b[...,::-1],g[...,3]])*255+.5).astype(np.uint8),'RGBA');o=io.BytesIO();q.save(o,'WEBP',quality=88,alpha_quality=92,method=6);P['b_'+name]='data:image/webp;base64,'+base64.b64encode(o.getvalue()).decode();A[name]=[q.width,q.height];q.save(D+'out/'+name+'.png')
        print(name,q.size,len(o.getvalue()))
open(D+'out/assets.js','w').write('window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},'+json.dumps(P,separators=(',',':'))+');\n');json.dump(A,open(D+'out/sizes.json','w'))

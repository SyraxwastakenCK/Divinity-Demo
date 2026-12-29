"""The five mansions of the desert nobles: cut out of the player's two sheets, their paper cleaned, set to a common scale -> parts/mansions.pkl"""
import os,cv2,numpy as np,io,base64,pickle
from PIL import Image
D=os.environ.get('DESERTFOLK','/tmp/claude-0/s/365600678939/scratchpad/ds')+'/'
def run():
    P={};A={}
    for n,sc in((13,.6),(14,.42)):
        im=cv2.imread(D+'in/%02d.png'%n,-1);a=im[...,3];N,L,s,_=cv2.connectedComponentsWithStats(cv2.dilate((a>40).astype(np.uint8),np.ones((9,9),np.uint8)));B=sorted([(int(s[i,1])//700,int(s[i,0]),i) for i in range(1,N) if s[i,4]>90000])
        for r,x,i in B:
            x,y,w,h=[int(v) for v in s[i,:4]];f=im[y:y+h,x:x+w].astype(np.float32)/255*(L[y:y+h,x:x+w]==i)[...,None];f[...,:3]*=f[...,3:];g=cv2.resize(cv2.GaussianBlur(f,(0,0),.42/sc),(round(w*sc),round(h*sc)),interpolation=cv2.INTER_AREA);b=np.where(g[...,3:]>.004,g[...,:3]/np.maximum(g[...,3:],.004),0).clip(0,1)
            k='mansion_%s'%'dabcde'[len(P)+1];q=Image.fromarray((np.dstack([b[...,::-1],g[...,3]])*255+.5).astype(np.uint8),'RGBA');o=io.BytesIO();q.save(o,'WEBP',quality=88,alpha_quality=92,method=6);P['b_'+k]='data:image/webp;base64,'+base64.b64encode(o.getvalue()).decode();A[k]=dict(w=q.width,h=q.height);q.save(D+'parts/'+k+'.webp','WEBP',quality=88);print(k,q.size,len(o.getvalue())//1024,'KB')
    pickle.dump((A,P),open(D+'parts/mansions.pkl','wb'))
run()

"""where the colours of the four drawings lie: turban, skin, leather ...   (for the cloths, soldier_art.js)"""
import pickle,io,base64,cv2,numpy as np,os
D=os.environ.get('SOLDIERS','/tmp/claude-0/s/365600678939/scratchpad/sol')+'/parts/'
def frame(w,q,i=0):
    A,s=pickle.load(open(D+w+'_'+q+'.pkl','rb'));im=cv2.imdecode(np.frombuffer(base64.b64decode(s.split(',')[1]),np.uint8),-1).astype(np.float32)/255;x,y=i%A['c']*A['w'],i//A['c']*A['h'];return im[y:y+A['h'],x:x+A['w']],A
if __name__=='__main__':
    for w in('sco','spe','swo','chi'):
        f,A=frame(w,'idle');H=cv2.cvtColor(f[...,:3],cv2.COLOR_BGR2HSV);a=f[...,3]>.9;h,s,v=[H[...,i][a] for i in range(3)];ok=v>.25;h,s,v=h[ok],s[ok],v[ok];print(w,A['w'],A['h'],A['ax'],A['ay'])
        for lo,hi in((0,10),(10,18),(18,24),(24,28),(28,32),(32,36),(36,42),(42,60),(60,190),(190,260),(260,345),(345,360)):
            m=(h>=lo)&(h<hi)
            if m.sum()>60:print('  h%d-%d n=%d s %s v %s'%(lo,hi,m.sum(),np.percentile(s[m],[10,50,90]).round(2),np.percentile(v[m],[10,50,90]).round(2)))
        ax,ay=int(A['ax']),int(A['ay']);H2=H[:60,:];T=[('turban',(0,28)),('face',(28,48))]
        for n,(y0,y1) in T:
            r=H[y0+max(0,ay-200):y1+max(0,ay-200),ax-14:ax+16].reshape(-1,3);print('   ',n,np.percentile(r,[10,50,90],axis=0).round(2).tolist())

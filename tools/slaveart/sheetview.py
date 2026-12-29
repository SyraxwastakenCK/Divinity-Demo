import pickle,base64,io,sys,numpy as np,os
from PIL import Image
D=os.environ.get('SLAVEART','/tmp/claude-0/s/365600678939/scratchpad/sl')+'/'
def view(name,keys,out,s=.8,cols=12):
    S,P=pickle.load(open(D+'parts/'+name+'.pkl','rb'));R=[];
    for k in keys or [q.split('_',1)[1] for q in S]:
        A=S[name+'_'+k];im=Image.open(io.BytesIO(base64.b64decode(P['beast_'+name+'_'+k].split(',')[1]))).convert('RGBA');F=[im.crop((i%A['c']*A['w'],i//A['c']*A['h'],(i%A['c']+1)*A['w'],(i//A['c']+1)*A['h'])) for i in range(A['n'])]
        for r in range(0,len(F),cols):R.append(F[r:r+cols])
    W=max(sum(int(f.width*s) for f in r) for r in R);H=sum(int(r[0].height*s) for r in R);o=Image.new('RGB',(W,H),(120,140,100));y=0
    for r in R:
        x=0
        for f in r:q=f.resize((int(f.width*s),int(f.height*s)),Image.LANCZOS);o.paste(q,(x,y),q);x+=q.width
        y+=int(r[0].height*s)
    o.save(out);print(o.size)
if __name__=='__main__':view(sys.argv[1],sys.argv[2].split(',') if sys.argv[2]!='-' else None,D+sys.argv[3],float(sys.argv[4]),int(sys.argv[5]))

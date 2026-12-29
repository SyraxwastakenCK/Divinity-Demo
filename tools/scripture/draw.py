"""Draws the scenes of the Holy Book: python3 draw.py <scenes.json> <folder> <model folder> [folder of sketches]
   An open image model (FLUX.2 klein 4B, Apache 2.0, OpenVINO int4 build) runs on this computer's own processor: about three minutes a drawing, 11 GB of memory.
   The scenes are drawn at 1536 x 960: at a smaller size the faces and hands of people in the middle distance are poor.
   A drawing that is already there is not made again: throw a faulty one away, change its words or its seed in scenes.py and start again."""
import sys,json,os,time,numpy as np
import openvino as ov,openvino_genai as g
from PIL import Image
J=json.load(open(sys.argv[1]));O,M=sys.argv[2:4];R=sys.argv[4] if len(sys.argv)>4 else '';os.makedirs(O,exist_ok=True)
for refs in(1,0):
    K=[k for k,q in J.items() if ('r' in q)==bool(refs) and not os.path.exists(f'{O}/{k}.png')]
    if not K:continue
    P=(g.Image2ImagePipeline if refs else g.Text2ImagePipeline)(M,'CPU')
    for k in K:
        q=J[k];t=time.time();a=[q['p']]+([ov.Tensor(np.array(Image.open(f"{R}/{q['r']}.png").convert('RGB'),dtype=np.uint8)[None])] if refs else [])
        im=P.generate(*a,width=1024 if refs else 1536,height=640 if refs else 960,num_inference_steps=4,rng_seed=q['s']);Image.fromarray(im.data[0]).save(f'{O}/{k}.tmp','PNG');os.rename(f'{O}/{k}.tmp',f'{O}/{k}.png');print(k,'%.0f s'%(time.time()-t),flush=True)
    del P

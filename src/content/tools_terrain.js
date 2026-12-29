/* ---- src/content/tools_terrain.js ---- */
'use strict';
/* Terrain tools. A tool is either
     cell(i,x,y,f)  a brush: called for every cell under the brush, f = 1 at the centre fading to 0 at the edge
     click(c,r)     a one-shot action at the tapped cell c=[x,y]; return [x0,y0,x1,y1] of the changed area
   Whatever changes, touch() redraws it and tells vegetation to regrow (DV 'terrainChanged'). */
DV.addTool('Terrain',{id:'hand',label:'Inspect',hint:DV.INSPECT_HINT,inspect:true});
DV.addTool('Terrain',{id:'raise',label:'Raise',hint:'Drag over the world to lift land.',cell(i,x,y,f){W.H[i]=Math.min(1,W.H[i]+.014*f)}});
DV.addTool('Terrain',{id:'lower',label:'Lower',hint:'Drag to sink land beneath the sea.',cell(i,x,y,f){W.H[i]=Math.max(0,W.H[i]-.014*f)}});
DV.addTool('Terrain',{id:'smooth',label:'Smooth',hint:'Drag to soften rough ground.',cell(i,x,y,f){const{N,H}=W,n=N*N,a=(H[Math.max(0,i-1)]+H[Math.min(n-1,i+1)]+H[Math.max(0,i-N)]+H[Math.min(n-1,i+N)])/4;H[i]+=(a-H[i])*.5*f}});
DV.addTool('Terrain',{id:'volcano',label:'Volcano',hint:'Tap to raise a volcano.',click(c,r){const q=r+2;W.vol.push([c[0],c[1],q,'active']);cone(W.H,W.Vo,W.N,c[0],c[1],q,W.mtn);return[c[0]-q,c[1]-q,c[0]+q,c[1]+q]}});

;

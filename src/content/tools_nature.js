/* ---- src/content/tools_nature.js ---- */
'use strict';
/* Nature tools: pull the climate (moisture m, temperature t) of land under the brush toward a target. The biome, and so the trees, follow. */
const climateTool=(id,label,hint,m,t)=>DV.addTool('Nature',{id,label,hint,cell(i,x,y,f){if(W.H[i]>W.sea){W.M[i]+=(m-W.M[i])*.5*f;W.T[i]+=(t-W.T[i])*.5*f}}});
DV.addTool('Nature',{id:'hand',label:'Inspect',hint:DV.INSPECT_HINT,inspect:true});
climateTool('forest','Forest','Drag to grow forest.',.85,.5);
climateTool('grass','Grassland','Drag to spread meadows.',.5,.5);
climateTool('desert','Desert','Drag to parch the land.',.08,.85);
climateTool('frost','Frost','Drag to freeze the land.',.5,.06);

;

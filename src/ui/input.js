/* ---- src/ui/input.js ---- */
'use strict';
/* ===== Input: camera pan/zoom, hover/inspect, and applying the active tool (a DV tool object, see src/content/tools_*.js) ===== */
const P=new Map();let pinch=0,paint=false,moved=0;
const cellAt=(sx,sy)=>{const[fx,fy]=Iso.cell(sx,sy),x=Math.floor(fx),y=Math.floor(fy);return x>=0&&y>=0&&x<W.N&&y<W.N?[x,y]:null};   /* through the isometric projection (Iso in render/scene.js) */
function zoomAt(sx,sy,f){const z0=cam.tz,z1=cl(z0*f,Math.min(vw,vh)/W.S*.5,20),[ax,ay]=Iso.delta(sx-vw/2,sy-vh/2,z0),[bx,by]=Iso.delta(sx-vw/2,sy-vh/2,z1);cam.tz=z1;cam.tx=cl(cam.tx+ax-bx,0,W.S);cam.ty=cl(cam.ty+ay-by,0,W.S)}   /* the map point under the cursor stays put */
const pan=(dx,dy)=>{const[mx,my]=Iso.delta(dx,dy,cam.tz);cam.tx=cl(cam.tx-mx,0,W.S);cam.ty=cl(cam.ty-my,0,W.S)};   /* a screen drag moves the map along the screen */
function info(c){
  const{N,H,T,M,R,Vo,O,Bi,sea}=W,i=c[1]*N+c[0],w=H[i]<sea,v=w?null:Veg.describe(c[0],c[1]);
  $('#inf').innerHTML='<b>'+(w?(O[i]?'Ocean':'Lake'):BN[Bi[i]])+'</b> <span>'+c[0]+', '+c[1]+'</span><br>'+(w?'Depth ':'Elevation ')+Math.round(Math.abs(H[i]-sea)/(1-sea)*6000)+' m, '+Math.round(T[i]*45-15)+' C, moisture '+Math.round(M[i]*100)+'%'+
    (R[i]&&!w?'<br><span>River</span>':'')+(Vo[i]>.15?'<br><span>Volcanic region</span>':'')+
    Strategic.info(c)+(v&&v.zone?'<br><span>'+v.zone+(v.trees?': '+v.trees:'')+'</span>':'')+(v&&v.props?'<br><span>'+v.props+'</span>':'');
}
function paintAt(sx,sy,first){
  const c=cellAt(sx,sy);if(!c)return;hov=c;info(c);const r=brush,T=tool;
  if(T.click){if(!first)return;const q=T.click(c,r);if(q)touch(...q);return}
  if(!T.cell)return;
  const N=W.N;
  for(let y=Math.max(0,c[1]-r);y<=Math.min(N-1,c[1]+r);y++)for(let x=Math.max(0,c[0]-r);x<=Math.min(N-1,c[0]+r);x++){
    const d=Math.hypot(x-c[0],y-c[1]);if(d>r+.5)continue;T.cell(y*N+x,x,y,1-d/(r+1));
  }
  touch(c[0]-r,c[1]-r,c[0]+r,c[1]+r);
}
cv.onpointerdown=e=>{if(!W)return;cv.setPointerCapture(e.pointerId);P.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;
 if(P.size===2){const[a,b]=[...P.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y);paint=false}else{paint=!!tool&&e.button===0;if(paint)paintAt(e.clientX,e.clientY,true)}};
cv.onpointermove=e=>{if(!W)return;const p=P.get(e.pointerId);
 if(!p){if(e.pointerType==='mouse'){hov=cellAt(e.clientX,e.clientY);if(hov)info(hov)}return}
 const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);
 if(P.size===2){const[a,b]=[...P.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch)zoomAt((a.x+b.x)/2,(a.y+b.y)/2,d/pinch);pinch=d;pan(dx/2,dy/2)}
 else if(paint)paintAt(e.clientX,e.clientY,false);else pan(dx,dy)};
cv.onpointerup=cv.onpointercancel=e=>{if(!P.delete(e.pointerId))return;
 if(!P.size&&!paint&&moved<8&&e.type==='pointerup'&&e.button===0){const dr=typeof WyrmUI!=='undefined'&&WyrmUI.pick(e.clientX,e.clientY);if(dr){PeopleUI.close();LifeUI.close();WyrmUI.open(dr);pinch=0;return}if(typeof WyrmUI!=='undefined')WyrmUI.close();const hu=PeopleArt.pick(e.clientX,e.clientY);if(hu){PeopleUI.open(hu);pinch=0;return}const sh=SeaArt.pick(e.clientX,e.clientY);if(sh){PeopleUI.ship(sh);pinch=0;return}const se=typeof MilUI!=='undefined'&&MilUI.sPick?MilUI.sPick(e.clientX,e.clientY):null;if(se){PeopleUI.close();MilUI.siege(se.S.id);pinch=0;return}const wk=typeof MilUI!=='undefined'&&MilUI.wPick?MilUI.wPick(e.clientX,e.clientY):null;if(wk){PeopleUI.close();MilUI.work(wk.id);pinch=0;return}const bu=BuildArt.pick(e.clientX,e.clientY);if(bu){PeopleUI.building(bu);pinch=0;return}const an=Animals.pick(e.clientX,e.clientY);if(an){PeopleUI.close();LifeUI.open(an);pinch=0;return}sel=hov=cellAt(e.clientX,e.clientY);if(sel)info(sel)}pinch=0};
cv.onwheel=e=>{e.preventDefault();if(W)zoomAt(e.clientX,e.clientY,Math.exp(-e.deltaY*.0015*Settings.v.zoom*(Settings.v.invert?-1:1)))};
cv.oncontextmenu=e=>e.preventDefault();
addEventListener('keydown',e=>{if(!W||e.target.tagName==='INPUT'||typeof Menu!=='undefined'&&Menu.on)return;const k=e.key,s=70/cam.tz*Settings.v.pan;
 if(k===' '){speed=speed?0:1;spd()}else if(k==='+'||k==='=')zoomAt(vw/2,vh/2,1.25);else if(k==='-')zoomAt(vw/2,vh/2,.8);
 else if(k==='ArrowLeft')pan(s,0);else if(k==='ArrowRight')pan(-s,0);else if(k==='ArrowUp')pan(0,s);else if(k==='ArrowDown')pan(0,-s)});

;

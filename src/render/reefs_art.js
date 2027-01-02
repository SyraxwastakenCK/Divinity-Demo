/* ---- src/render/reefs_art.js ---- */
'use strict';
/* ===== Rocks in the sea, drawn ===== (the rocks drawn for the game on 2 January 2027, cut out by tools/reefart/sheets.py; kept like every other sheet, so that they are let go when nobody looks) */
const ReefArt={
  A:{},
  num(k){return this.A[k]||(this.A[k]={c:1,w:REEF_ART[k].w,h:REEF_ART[k].h,ax:REEF_ART[k].w/2,ay:REEF_ART[k].h*.93})},
  collect(vis){const pc=W.K*cam.z*dpr;if(pc<1.5)return;for(const r of Reefs.list){const q=r.w*pc;r.sx=Iso.sx(r.x,r.y);r.sy=Iso.sy(r.x,r.y);if(r.sx<-q||r.sx>cv.width+q||r.sy<-q||r.sy>cv.height+q)continue;r.boat=3;r.dk=r.x+r.y;vis.push(r)}},
  draw(g,r,pc){const A=this.num(r.k),B=REEF_ART[r.k],w=r.w*pc,k=w/A.w,x=r.sx,y=r.sy;if(!Sheets.need(r.k))return;g.setTransform(1,0,0,1,0,0);g.save();g.translate(x,y);if(r.f)g.scale(-1,1);
    /* the dark of the stone under the water */
    if(pc>6)for(const p of B.p){const X=(p[0]-.5)*w,Y=(p[1]-.93)*A.h*k,R=p[2]*w*.5;g.fillStyle='rgba(8,40,52,.30)';g.beginPath();g.ellipse(X,Y+R*.10,R*1.07,R*.30,0,0,6.283);g.fill();g.fillStyle='rgba(8,40,52,.22)';g.beginPath();g.ellipse(X,Y+R*.16,R*1.2,R*.38,0,0,6.283);g.fill()}
    Sheets.put(g,r.k,A,0,k,1);g.globalAlpha=1;
    /* the sea breaks on it: it climbs and falls back, white along the line */
    if(pc>6){const st=typeof Ocean!=='undefined'?Ocean.ws:0;B.p.forEach((p,i)=>{const X=(p[0]-.5)*w,Y=(p[1]-.93)*A.h*k,R=p[2]*w*.5,up=(.5+.5*Math.sin(vt*.9+r.ph+i*1.7))*pc*(.05+.05*st),pt=[];for(let n=0;n<=14;n++){const u=n/14*2-1;pt.push([X+u*R*1.02,Y-Math.pow(Math.abs(u),2.4)*R*.26*(A.h/A.w)*1.5-up+Math.sin(u*9+vt*1.6+i)*pc*.012])}
        g.beginPath();pt.forEach((q,n)=>n?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));for(let n=14;n>=0;n--)g.lineTo(pt[n][0]*1+0,pt[n][1]+up+pc*.05);g.closePath();g.fillStyle='rgba(206,236,240,.34)';g.fill();SeaArt.foam(g,pt,R*2.1,.95,r.ph+i,1.5)});
      if(speed>0&&typeof FX!=='undefined'&&pc>14&&Math.random()<.010+.05*st&&Math.sin(vt*.9+r.ph)>.6)FX.splash(r.x+(Math.random()-.5)*r.w*.6,r.y+.4,1+st*1.4)}
    g.restore();g.globalAlpha=1},
};
{const C0=SeaArt.collect;SeaArt.collect=function(vis){const r=C0.apply(this,arguments);ReefArt.collect(vis);return r};
 const D0=SeaArt.draw;SeaArt.draw=function(g,s,pc){if(s.boat===3){ReefArt.draw(g,s,pc);return}return D0.apply(this,arguments)}}

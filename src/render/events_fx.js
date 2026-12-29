/* ---- src/render/events_fx.js ---- */
'use strict';
/* ===== Phase 4.3: what the world events look like, beyond what the 4.2 disaster pictures already draw =====
   - A locust swarm: a dark, shifting cloud of insects over the place it is eating (drawn in the world, its size the
     swarm's real reach).
   - The sky (screen space, after the omens): falling stars streaking at night during a meteor shower; green curtains
     of light over the cold lands during an aurora, seen only when the view is over them; a solar eclipse darkens the
     sky only when the view is inside its band of totality (elsewhere the sun only dims a little). */
const EventsFX={
  swarms(pc){const S=WorldEvents.swarms;if(!S||!S.length)return;const X=ctx;X.setTransform(1,0,0,1,0,0);
    for(const s of S){if(!Iso.on(s.x,s.y,pc*s.r*2+100))continue;const cx=Iso.sx(s.x,s.y),cy=Iso.sy(s.x,s.y),Rx=s.r*Math.SQRT2*ISO_C*pc,Ry=Rx/2,n=Math.min(1400,Math.round(Rx*Ry/30)),z=Math.max(1.6*dpr,pc*.09);
      X.fillStyle='rgba(40,34,20,.2)';X.beginPath();X.ellipse(cx,cy-Ry*.6,Rx*.95,Ry*1.1,0,0,6.283);X.fill();
      X.fillStyle='rgba(38,32,14,.85)';for(let k=0;k<n;k++){const r1=((k*92821)%1000)/1000,r2=((k*68917)%1000)/1000,r3=((k*37199)%1000)/1000,a=r1*6.283+vt*(.6+r3)*(k&1?1:-1),rr=Math.sqrt(r2);
        const x=cx+Math.cos(a)*Rx*rr,y=cy-Ry*.6+Math.sin(a)*Ry*rr*1.1+Math.sin(vt*7+k)*z*2;X.fillRect(x,y,z*(1+r3),z*.6)}}},
  sky(){if(!W||!WorldEvents.list.length)return;const X=ctx,Wd=cv.width,Hd=cv.height,dark=typeof Light!=='undefined'?Light.dark||0:0;X.setTransform(1,0,0,1,0,0);
    for(const E of WorldEvents.live()){
      if(E.type==='meteor_shower'&&dark>.25){const n=E.sev>=2?6:3;X.lineCap='round';for(let k=0;k<n;k++){const T=vt*.55+k*1.37,u=T%1,seed=Math.floor(T),r1=((seed*92821+k*31)%997)/997,r2=((seed*68917+k*17)%991)/991;if(u>.35)continue;const v=u/.35;
          const x0=Wd*(.1+r1*.8),y0=Hd*(.05+r2*.3),L=Wd*.16,x=x0+L*v,y=y0+L*.45*v,g=X.createLinearGradient(x-L*.3,y-L*.135,x,y);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(255,250,230,'+Math.min(1,dark*1.3*(1-v*.8))+')');
          X.strokeStyle=g;X.lineWidth=2.6*dpr;X.beginPath();X.moveTo(x-L*.3,y-L*.135);X.lineTo(x,y);X.stroke()}}
      if(E.type==='aurora'&&dark>.3){const cx=cam.x/W.K,cy=cam.y/W.K,inside=Math.hypot(cx-E.x,cy-E.y)<E.r;if(!inside)continue;const a=dark*.55;
        for(let b=0;b<3;b++){const y0=Hd*(.06+b*.07),g=X.createLinearGradient(0,y0,0,y0+Hd*.22);g.addColorStop(0,'rgba(80,255,170,0)');g.addColorStop(.35,'rgba(90,255,170,'+(a*(.5-b*.12))+')');g.addColorStop(1,'rgba(60,140,255,0)');X.fillStyle=g;
          X.beginPath();X.moveTo(0,y0);for(let x=0;x<=Wd;x+=Wd/24)X.lineTo(x,y0+Math.sin(x/Wd*9+vt*.4+b*2)*Hd*.03+Math.sin(x/Wd*23-vt*.7)*Hd*.012);X.lineTo(Wd,y0+Hd*.22);X.lineTo(0,y0+Hd*.22);X.fill()}}}},
};
/* the eclipse of the sun is only total inside its band */
{const D0=Omens.draw;Omens.draw=function(){const O=this.on;if(O&&O.band&&W){const cx=cam.x/W.K,cy=cam.y/W.K;if(!WorldEvents.inBand(O.band,cx,cy)){const X=ctx;X.setTransform(1,0,0,1,0,0);const u=(W.time-O.t0)/(O.until-O.t0),env=Math.min(1,5*Math.min(cl(u),1-cl(u)));X.fillStyle='rgba(8,10,24,'+(.12*env)+')';X.fillRect(0,0,cv.width,cv.height);EventsFX.sky();return}}
  const r=D0.apply(this,arguments);EventsFX.sky();return r}}
{const D0=DisasterFX.draw;DisasterFX.draw=function(pc){const r=D0.apply(this,arguments);try{EventsFX.swarms(pc);if(typeof Miracles!=='undefined')Miracles.drawSprings(pc);if(typeof MemFX!=='undefined')MemFX.draw(pc)}catch(e){}return r}}

;

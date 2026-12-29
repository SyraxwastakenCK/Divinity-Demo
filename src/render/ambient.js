/* ---- src/render/ambient.js ---- */
'use strict';
/* ===== Ambient life: small animations that follow the season, the hour and the weather =====
   birds        flocks crossing the sky by day (wing beats, ground shadows); they stay away in storms and at night
   butterflies  over grass and flowers on warm days
   leaves       falling from trees in autumn and drifting on the wind
   fish         jumping in lakes, rivers and along the coast, with splash rings
   fireflies    glowing over meadows and forest edges on spring and summer nights (drawn after the night tint)
   Everything is drawn only near the camera and capped, so it costs almost nothing. Turn it off with the World Law
   "Ambient life". */
const Ambient={
  birds:[],flies:[],leaves:[],fish:[],bugs:[],lt:0,
  view(){const K=W.K,z=cam.z,IV=Iso.view();return{K,z,pc:K*z*dpr,hw:IV.hw,hh:IV.hh,cx:IV.cx,cy:IV.cy}},
  
  land(x,y){const N=W.N;if(x<0||y<0||x>=N||y>=N)return-1;const i=(y|0)*N+(x|0);return W.H[i]>=W.sea?i:-1},
  draw(){
    if(typeof laws!=='undefined'&&laws.ambient===0||!W||!W.H)return;
    const dt=Math.min(.1,Math.max(0,vt-(this.lt||vt)));this.lt=vt;const V=this.view(),hr=hourAt(),s=seasonAt(),wx=Env.weather?Env.weather():{},day=hr>6&&hr<19.5,calm=!wx.shelter&&wx.name!=='Snow';
    ctx.setTransform(1,0,0,1,0,0);
    /* --- birds --- */
    if(day&&calm&&this.birds.length<3&&Math.random()<dt*.06){const n=4+Math.floor(Math.random()*6),dir=Math.random()<.5?1:-1,y=V.cy+(Math.random()-.5)*V.hh*1.6,x=V.cx-dir*(V.hw+4);
      const f={x,y,vx:dir*(1.6+Math.random()),vy:(Math.random()-.5)*.4,m:[]};for(let k=0;k<n;k++)f.m.push({dx:-dir*(k%2?1:.6)*Math.ceil(k/2)*.7,dy:(k%2?-1:1)*Math.ceil(k/2)*.45,ph:Math.random()*6});this.birds.push(f)}
    for(let i=this.birds.length-1;i>=0;i--){const f=this.birds[i];f.x+=f.vx*dt*(speed?1:.3);f.y+=f.vy*dt;if(Math.abs(f.x-V.cx)>V.hw+8){this.birds.splice(i,1);continue}
      for(const b of f.m){const x=Iso.sx(f.x+b.dx,f.y+b.dy),y=Iso.sy(f.x+b.dx,f.y+b.dy),w=Math.max(2,V.pc*.16),flap=Math.sin(vt*9+b.ph);
        EA.bird(ctx,x+V.pc*.8,y+V.pc*2.2,w*1.15,f.vx,f.vy,flap*.4,'#000',.13);    // shadow on the ground
        EA.bird(ctx,x,y,w*1.3,f.vx,f.vy,vt%11<3+b.ph*.3&&Math.sin(b.ph*3)>0?.35:flap,'#2a2622')}}   // some glide for a while
    if(V.pc<14){this.leaves.length=0;this.fish.length=0;this.bugs.length=0;return}     // the small things only when close enough to see them
    /* --- butterflies --- */
    if(day&&calm&&(s===0||s===1)&&this.bugs.length<10&&Math.random()<dt*2){const x=V.cx+(Math.random()-.5)*V.hw*2,y=V.cy+(Math.random()-.5)*V.hh*2,i=this.land(x,y);
      if(i>=0){const h=HAB[Env.hk[i]];if(h==='grass'||h==='steppe'||h==='forest'||h==='savanna'||h==='wetland')this.bugs.push({x,y,t:0,life:6+Math.random()*8,c:['#f3d36b','#ffffff','#e98a3c','#8ab8ff'][Math.random()*4|0],ph:Math.random()*6})}}
    for(let i=this.bugs.length-1;i>=0;i--){const b=this.bugs[i];b.t+=dt;if(b.t>b.life){this.bugs.splice(i,1);continue}b.x+=Math.sin(vt*.9+b.ph)*dt*.5;b.y+=Math.cos(vt*.7+b.ph*1.3)*dt*.35;
      const x=Iso.sx(b.x,b.y),y=Iso.sy(b.x,b.y)-V.pc*(.6+.15*Math.sin(vt*3+b.ph)),rest=Math.sin(vt*.5+b.ph*2)>.8;EA.butterfly(ctx,x,y,Math.max(2.4,V.pc*.105),Math.sin(vt*.9+b.ph)*.5,Math.cos(vt*.7+b.ph*1.3)*.35,rest?1.1+.2*Math.sin(vt*3):.45+.95*Math.sin(vt*17+b.ph),(b.ph*7|0),Math.min(1,b.t,b.life-b.t))}
    /* --- falling leaves --- */
    if(s===2&&Trees.vis&&Trees.vis.length&&this.leaves.length<60&&Math.random()<dt*14){const t=Trees.vis[Math.random()*Trees.vis.length|0];
      if(t&&!t.ani&&!t.hum&&!t.fire&&!DV.trees[t.d]?.prop)this.leaves.push({x:t.x+(Math.random()-.5)*1.2,y:t.y,h:1.2+Math.random()*1.6,t:0,ph:Math.random()*6,c:['#d9792e','#c4502a','#e3b54a','#a8662c'][Math.random()*4|0]})}
    const wind=wx.shelter?1.6:.5;
    for(let i=this.leaves.length-1;i>=0;i--){const l=this.leaves[i];l.t+=dt;if(l.h>0){l.h-=dt*.45;l.x+=dt*wind*.4+Math.sin(vt*2+l.ph)*dt*.3}else if(l.t>9){this.leaves.splice(i,1);continue}
      const x=Iso.sx(l.x,l.y),y=Iso.sy(l.x,l.y)-Math.max(0,l.h)*V.pc,r=Math.max(1,V.pc*.05);ctx.globalAlpha=l.h>0?1:Math.max(0,1-(l.t-5)/4);ctx.fillStyle=l.c;
      EA.leaf(ctx,x,y,r*1.5,l.c,l.h>0?vt*2.2+l.ph:l.ph,l.h>0?vt*3.4+l.ph:0);ctx.globalAlpha=1}
    /* --- jumping fish --- */
    if(calm&&this.fish.length<4&&Math.random()<dt*1.2){const x=V.cx+(Math.random()-.5)*V.hw*2,y=V.cy+(Math.random()-.5)*V.hh*2,N=W.N;
      if(x>0&&y>0&&x<N&&y<N){const i=(y|0)*N+(x|0),water=W.H[i]<W.sea||(Eco.Wet&&Eco.Wet[i]);if(water&&!(typeof PirBase!=='undefined'&&PirBase.over2(x,y,.5))&&!(typeof EA!=='undefined'&&EA.hidden(x,y)))this.fish.push({x,y,t:0,dir:Math.random()<.5?1:-1})}}
    for(let i=this.fish.length-1;i>=0;i--){const f=this.fish[i];f.t+=dt;if(f.t>1.6){this.fish.splice(i,1);continue}const x=Iso.sx(f.x,f.y),y=Iso.sy(f.x,f.y),u=f.t/.6;
      if(u<1){const fx=x+f.dir*(u-.5)*V.pc*.7,fy=y-Math.sin(u*Math.PI)*V.pc*.45,w=Math.max(2,V.pc*.14);EA.fish(ctx,fx,fy,w*1.15,f.dir,f.dir*(u-.5)*2,f.t);if(!f.sp){f.sp=1;FX.splash(f.x,f.y,.6)}}else if(f.sp===1){f.sp=2;FX.splash(f.x,f.y,.9)}
      for(const[k,o]of[[0,-.5],[1,.5]]){const v=(f.t-(k?.6:0))/1;if(v<0||v>1)continue;ctx.strokeStyle='rgba(235,245,255,'+(.6*(1-v))+')';ctx.lineWidth=Math.max(1,V.pc*.025);ctx.beginPath();ctx.ellipse(x+f.dir*o*V.pc*.35,y,V.pc*(.1+v*.4),V.pc*(.04+v*.15),0,0,6.283);ctx.stroke()}}
  },
  /* fireflies glow, so they are drawn after the night tint */
  glow(){
    if(typeof laws!=='undefined'&&laws.ambient===0||!W||!W.H)return;const V=this.view(),hr=hourAt(),s=seasonAt(),night=hr>20.5||hr<4.5,wx=Env.weather?Env.weather():{};
    const dt=Math.min(.1,Math.max(0,vt-(this.gt||vt)));this.gt=vt;if(!night||(s!==0&&s!==1)||wx.shelter||V.pc<10){this.flies.length=0;return}
    if(this.flies.length<45&&Math.random()<dt*30){const x=V.cx+(Math.random()-.5)*V.hw*2,y=V.cy+(Math.random()-.5)*V.hh*2,i=this.land(x,y);if(i>=0){const h=HAB[Env.hk[i]];if(h==='grass'||h==='forest'||h==='wetland')this.flies.push({x,y,ph:Math.random()*6,t:0})}}
    ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='lighter';
    for(let i=this.flies.length-1;i>=0;i--){const f=this.flies[i];f.t+=dt;if(f.t>14){this.flies.splice(i,1);continue}f.x+=Math.sin(vt*.6+f.ph)*.004;f.y+=Math.cos(vt*.5+f.ph)*.003;
      const a=Math.max(0,Math.sin(vt*2.2+f.ph))*Math.min(1,f.t,14-f.t),x=Iso.sx(f.x,f.y),y=Iso.sy(f.x,f.y)-V.pc*.5,R=V.pc*.35;if(a<.05)continue;
      ctx.globalAlpha=a*.8;ctx.drawImage(Light.glowSprite('#d8ff7a'),x-R,y-R,R*2,R*2);ctx.globalAlpha=a;const q=Math.max(1.5,V.pc*.07);ctx.drawImage(FX.spark('#e8ff9a'),x-q,y-q,q*2,q*2)}
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
};

;

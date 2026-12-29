/* ---- src/render/atmosphere.js ---- */
'use strict';
/* ===== Atmosphere: wind, mist, golden light, the moon =====
   Everything follows the simulation: the wind of the place you look at (Sky, Env), the hour, the season, the wet of the
   ground. Strength is Settings.v.atmos (0 turns it off, and then nothing here is drawn).
     wind    gusts travel over the land as waves: trees and plants bend as one passes (trees.js asks gust())
     sheen   the passing gust shows on grass as a faint band of light
     mist    lies on water, marsh and wet valleys from before dawn until the sun burns it off, thicker after rain
     sun     low light from the side of the sun at morning and evening, glitter on open water
     moon    waxes and wanes in 8 nights (one year holds one moon): full nights are brighter, and it glitters on the sea
     haze    the far side of a wide view fades a little into the air */
const Atmos={
  w:.5,dir:[1,.3],lt:0,S:null,
  on(){return typeof Settings==='undefined'?1:Settings.v.atmos},
  /* 0 new moon .. 1 full moon */
  moon(){return .5-.5*Math.cos(W.time/YEAR*6.2832)},
  update(){const dt=Math.min(.1,Math.max(0,vt-this.lt));this.lt=vt;if(!W||!Env.G||!laws.weather)return;const k=Env.wx,t=k==='storm'?1.9:k==='rain'?1:k==='snow'?.7:k==='heatwave'||k==='drought'?.3:.55;this.w+=(t-this.w)*Math.min(1,dt*.4);const a=vt*.011;this.dir=[Math.cos(a),Math.sin(a)]},
  /* how hard the wind blows at a spot this moment: long slow waves running with the wind */
  gust(x,y){const u=(x*this.dir[0]+y*this.dir[1])*.16-vt*(.55+this.w*.35);return this.w*(.45+.55*Math.max(0,Math.sin(u)+.45*Math.sin(u*2.3+y*.07)))},
  /* the shear of a tree at this moment */
  sway(t){if(typeof Settings!=='undefined'&&!Settings.v.sway)return 0;const g=this.gust(t.x,t.y);return((Math.sin(vt*1.5+t.ph)*.65+Math.sin(vt*.63+t.ph*1.7)*.45)*(.5+g*.7)+g*.9*(this.dir[0]-this.dir[1]>0?1:-1))*.011},
  puff(){if(this.S)return this.S;const c=el('canvas');c.width=128;c.height=64;const g=c.getContext('2d'),r=rng(77);for(let i=0;i<16;i++){const x=34+r()*60,y=26+r()*14,R=14+r()*18,q=g.createRadialGradient(x,y,0,x,y,R);q.addColorStop(0,'rgba(226,234,242,.16)');q.addColorStop(1,'rgba(226,234,242,0)');g.fillStyle=q;g.fillRect(0,0,128,64)}return this.S=c},
  h(a,b){let x=Math.imul(a*374761393+b*668265263,1103515245);x^=x>>>15;return((Math.imul(x,2246822519)>>>8)&65535)/65535},
  /* over the ground and what stands on it, before the light */
  draw(pc){const K=this.on();if(!K||!Env.G)return;this.update();const V=Iso.view(2),N=W.N,h=hourAt(),lens=typeof Lens!=='undefined'&&Lens.on;if(lens)return;ctx.setTransform(1,0,0,1,0,0);
    /* the gust on the grass */
    if(pc>=9&&this.w>.35&&Light.dark<.5){const S=5,G=this.puff();ctx.globalCompositeOperation='screen';let n=0;for(let j=Math.floor(V.y0/S);j<=V.y1/S&&n<90;j++)for(let i=Math.floor(V.x0/S);i<=V.x1/S;i++){const x=(i+this.h(i,j))*S,y=(j+this.h(j,i+9))*S;if(x<0||y<0||x>=N||y>=N)continue;const g=this.gust(x,y)-this.w*.72;if(g<=0)continue;const c=(y|0)*N+(x|0),b=HAB[Env.hk[c]];if(W.H[c]<W.sea||b!=='grass'&&b!=='steppe'&&b!=='savanna'&&b!=='wetland'&&b!=='tundra')continue;ctx.globalAlpha=Math.min(.3,g*.55)*K;const w=pc*5.4;ctx.drawImage(G,Iso.sx(x,y)-w/2,Iso.sy(x,y)-w*.25,w,w*.5);n++}ctx.globalCompositeOperation='source-over'}
    /* mist */
    const dawn=h>3.5&&h<9.5?Math.min(1,(h-3.5)/1.6)*Math.min(1,(9.5-h)/2.6):h>21?.25*(h-21)/3:h<=3.5?.25:0,still=cl(1.35-this.w);
    if(dawn>.02&&still>.05&&pc>=5&&laws.weather){const S=pc<10?8:5,G=this.puff();let n=0;for(let j=Math.floor(V.y0/S)-1;j<=V.y1/S+1&&n<150;j++)for(let i=Math.floor(V.x0/S)-1;i<=V.x1/S+1;i++){const q=this.h(i+5,j+3);const x=(i+q)*S+Math.sin(vt*.05+q*9)*1.6,y=(j+this.h(j+2,i))*S+Math.cos(vt*.04+q*7)*1.2;if(x<1||y<1||x>=N-1||y>=N-1)continue;const c=(y|0)*N+(x|0),sea=W.H[c]<W.sea,wet=sea?(W.sea-W.H[c]<.09?.75:.25):HAB[Env.hk[c]]==='wetland'?1:(Env.Wd?cl(1.05-Env.Wd[c]/7):0)*.7+(Sky.ready?cl(Sky.at(Sky.m,x,y)-.55)*.9:0);if(wet<.15||W.T[c]+W.so<.2)continue;
        ctx.globalAlpha=Math.min(.95,dawn*still*wet*(.55+.45*q)*K*1.5);const w=pc*S*(1.7+q*.8);ctx.drawImage(G,Iso.sx(x,y)-w/2,Iso.sy(x,y)-w*.3,w,w*.5);n++}}
    /* glitter on the sea: the sun by day, the moon by night */
    const night=Light.dark>.5,br=night?this.moon()*.8:Math.max(0,Math.sin((h-6)/12*Math.PI));if(pc>=6&&br>.12&&!/storm|rain|snow/.test(Env.wx)){const cx=cv.width*(night?.5:cl(.5+Light.sx*.42,.08,.92)),wd=cv.width*(night?.13:.2)*(1.3-br*.4);ctx.globalCompositeOperation='lighter';ctx.fillStyle=night?'#cfe0ff':h<8||h>16.5?'#ffd9a0':'#fffbe8';const m=night?80:130,T=Math.floor(vt*2.2);for(let k=0;k<m;k++){const f=(vt*2.2+k*.37)%1,s=T-(k*.37+(vt*2.2%1)>=1?0:1),r1=this.h(k,s+k*7),r2=this.h(k+99,s+k*3),r3=this.h(k+7,s),sx=cx+(r1+r3-1)*wd*(1+r2),sy=r2*cv.height,c=Iso.cell?Iso.cell(sx/dpr,sy/dpr):null;if(!c||c[0]<0||c[1]<0||c[0]>=N||c[1]>=N)continue;const i=(c[1]|0)*N+(c[0]|0);if(W.H[i]>=W.sea-.012)continue;const a=Math.sin(f*Math.PI)*br*K*.75,l=(2+r3*5)*dpr;ctx.globalAlpha=a;ctx.fillRect(sx-l/2,sy,l,Math.max(1,dpr*.9))}ctx.globalCompositeOperation='source-over'}
    /* the air between: the far side of a wide view */
    const far=cl((15-pc)/11);if(far>.05){const g=ctx.createLinearGradient(0,0,0,cv.height*.5);g.addColorStop(0,'rgba(188,208,226,'+(.2*far*K).toFixed(3)+')');g.addColorStop(1,'rgba(188,208,226,0)');ctx.globalAlpha=1;ctx.fillStyle=g;ctx.fillRect(0,0,cv.width,cv.height*.5)}
    ctx.globalAlpha=1},
  /* light added on top: the low sun, and moonlight */
  lit(){const h=hourAt(),K=this.on();if(!K||!laws.dn||/storm|rain|snow/.test(Env.wx||''))return 0;const m=h>5.2&&h<9?1-Math.abs(h-6.9)/2.1:h>15.6&&h<19.4?1-Math.abs(h-17.6)/1.9:0;return m>0?m*K:0},
  moonlit(){return laws.dn&&Light.dark>.35?this.moon()*this.on()*(Light.dark-.35):0},
  glow(){const a=this.lit(),b=this.moonlit(),w=cv.width,h=cv.height;ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='lighter';if(a>.02){const L=hourAt()<12,x=L?w*1.02:-w*.02,g=ctx.createRadialGradient(x,-h*.1,0,x,-h*.1,Math.hypot(w,h));g.addColorStop(0,'rgba(255,176,84,'+(.34*a).toFixed(3)+')');g.addColorStop(.45,'rgba(255,138,64,'+(.1*a).toFixed(3)+')');g.addColorStop(1,'rgba(255,120,60,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      /* shafts */ctx.save();ctx.translate(x,-h*.1);for(let k=0;k<5;k++){const q=(L?1:-1)*(.62+k*.17+Math.sin(vt*.06+k*2)*.03),r=Math.hypot(w,h),al=a*(.035+.02*Math.sin(vt*.2+k*1.7));if(al<=0)continue;ctx.save();ctx.rotate(q);const s=ctx.createLinearGradient(0,0,0,r);s.addColorStop(0,'rgba(255,206,130,'+al.toFixed(3)+')');s.addColorStop(1,'rgba(255,206,130,0)');ctx.fillStyle=s;ctx.beginPath();ctx.moveTo(-3,0);ctx.lineTo(3,0);ctx.lineTo(r*.05,r);ctx.lineTo(-r*.05,r);ctx.fill();ctx.restore()}ctx.restore()}
    if(b>.02){const g=ctx.createRadialGradient(w*.5,h*.1,0,w*.5,h*.3,Math.hypot(w,h)*.7);g.addColorStop(0,'rgba(120,160,235,'+(.2*b).toFixed(3)+')');g.addColorStop(1,'rgba(70,100,180,'+(.03*b).toFixed(3)+')');ctx.fillStyle=g;ctx.fillRect(0,0,w,h)}ctx.globalCompositeOperation='source-over'},
};
/* a full moon lifts the night, a new moon deepens it */
{const U=Light.update;Light.update=function(){U.call(this);if(!W||!laws.dn||this.dark<.4)return;const k=(Atmos.moon()-.45)*Atmos.on()*34*(this.dark-.4);this.tint=[this.tint[0]+k*.7,this.tint[1]+k*.9,this.tint[2]+k].map(v=>Math.max(38,Math.min(255,v|0)))}}

;

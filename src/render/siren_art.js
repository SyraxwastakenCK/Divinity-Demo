/* ---- src/render/siren_art.js ---- */
'use strict';
/* ===== Sirens, those in the water, and those at the rail, drawn =====
   Her picture is cut at the water line: above it she is clear, below it the tail is seen through the water; she rises and sinks (S.sink). When she
   grabs or drags somebody down the picture holds the sailor already, and the real one is not drawn. */
const SirenArt={
  drawn:[],
  anim(S){const k=S.st;if(k==='grab'||k==='drag')return k;if(k==='lunge')return'attack';if(k==='rush'||k==='carry'||S.mv&&S.song<.3)return'swim';if(S.song>.12){const s=S.tgt&&Sea.get(S.tgt);return s&&S.nat!=='curious'&&Math.hypot(s.x-S.x,s.y-S.y)<4.6?'cry':'song'}return S.mv?'swim':'idle'},
  frame(S,A){return A.loop?Math.floor((vt+S.ph)*A.fps)%A.n:Math.min(A.n-1,Math.floor(S.t*A.fps))},
  U(pc){return HUMAN.h*pc*ANIMAL_SCALE*1.0},
  key(S,a){const q='siren_'+S.k+'_'+a,v=S.v||0;if(!v||!SIREN_HUES[S.k][v])return q;const z=q+'~'+v,A=window.TREE_ASSETS;if(A&&!A[z]&&A[q])A[z]=A[q];return z},
  /* ---------- her colours: the picture is dyed once, when it is first drawn in that size ---------- */
  ramp(C){const T=new Float32Array(768),p=C.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)));for(let i=0;i<256;i++){const y=i/255,u=y<.5?y*2:y*2-1,a=p[y<.5?0:1],b=p[y<.5?1:2];for(let k=0;k<3;k++)T[i*3+k]=a[k]+(b[k]-a[k])*u}return T},
  tint(im,k,v,a){const H=SIREN_HUES[k][v],c=el('canvas'),w=c.width=im.width,h=c.height=im.height,g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const I=g.getImageData(0,0,w,h),d=I.data,B=this.ramp(H.b),F=H.h?this.ramp([H.h[1],H.h[2],H.h[4]]):null,G=[1,3,5].map(i=>parseInt(H.g.slice(i,i+2),16)),s=(a,b,x)=>{x=(x-a)/(b-a);return x<=0?0:x>=1?1:x*x*(3-2*x)},Q=SIREN_ANIMS[k][a],fw=w/(Q.c||1),fh=Q.h*fw/Q.w,
      /* where the sailor is in her arms (part of a frame): there only what is cold is hers */M=a==='grab'?k==='c'?[.4,.2,1,.66]:[.4,.12,1,.95]:a==='drag'?k==='c'?[0,.7,1,1]:[0,.52,1,1]:null,
      /* her middle tones are laid a little deeper, and something of the first colours is left in them, that she is not of one dye */Y=new Uint8Array(256),D=k==='a'?1.3:k==='c'?1.18:1;for(let n=0;n<256;n++)Y[n]=255*Math.pow(Math.min(1,n/255*(k==='b'?1.45:1.02)),D);
    for(let i=0;i<d.length;i+=4){if(d[i+3]<3)continue;const r=d[i],e=d[i+1],b=d[i+2],l=r*.3+e*.55+b*.15,y=Y[l|0]*3,n=i>>2,fx=M?n%w/fw%1:0,fy=M?(n/w|0)/fh%1:0,m=M&&fx>M[0]&&fy>M[1]&&fx<M[2]&&fy<M[3]&&!(k==='c'&&fx>.67&&fy>.47&&M[1]<.5);let wb,wf=0,wg=0;
      /* what is warm and not hers (the skin and the clothes of a sailor) is left as it is */
      if(k==='a'){wb=1-(m?s(1.04,1.14,(r+8)/(b+8)):s(1.14,1.32,(r+8)/(b+8)));wg=s(1.25,1.6,(b+10)/(r+10))*s(90,150,b)}
      else if(k==='b'){wf=s(1.08,1.3,(r+6)/(e+6))*(m?s(.98,1.1,(b+6)/(e+6)):s(.72,.95,(b+6)/(e+6)));if(r>110&&b<e*.95)wf=0;wb=(1-wf)*(1-(m?s(1.02,1.14,(r+8)/(b+8)):s(1.12,1.34,(r+8)/(b+8))))}
      else{const q=(r+8)/(b+8);if(m){wf=s(1.5,1.72,(r+6)/(e+6))*s(105,150,r);wb=(1-wf)*Math.max(1-s(1.05,1.16,q),s(128,152,l)*(1-s(1.24,1.38,q)))}else{wf=s(1.3,1.52,(r+6)/(e+6));wb=(1-wf)*(1-s(1.3,1.62,q))}}
      wb*=1-wg;const o=1-wb-wf-wg;for(let n=0;n<3;n++)d[i+n]=d[i+n]*o+(wb?(B[y+n]+(d[i+n]-l)*.45)*wb:0)+(wf?(F||B)[y+n]*wf:0)+(wg?G[n]*wg*(.55+.45*b/255):0)}
    g.putImageData(I,0,0);c.dy=1;return c},
  /* the map of her parts for one movement: null while it is on its way, 0 if there is none */
  maps:{},
  map(k,a){const q='sirmap_'+k+'_'+a,M=this.maps;if(M[q]!==undefined)return M[q];const src=window.TREE_ASSETS&&TREE_ASSETS[q];if(!src)return M[q]=0;M[q]=null;Lean.img(src).then(im=>Lean.real(im)).then(im=>{M[q]=im},()=>{M[q]=0});return null},
  /* skin, tail and hair each in a colour of their own */
  paint(im,mp,k,v){const H=SIREN_HUES[k][v],w=im.width,h=im.height,mk=()=>{const c=el('canvas');c.width=w;c.height=h;return c},m=mk(),mg=m.getContext('2d',{willReadFrequently:true});mg.imageSmoothingEnabled=true;mg.drawImage(mp,0,0,w,h);const D=mg.getImageData(0,0,w,h).data;m.width=m.height=1;
    const c=mk(),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const I=g.getImageData(0,0,w,h),d=I.data,G=[1,3,5].map(i=>parseInt(H.g.slice(i,i+2),16)),sm=(a,b,x)=>{x=(x-a)/(b-a);return x<=0?0:x>=1?1:x*x*(3-2*x)};
    /* light of the drawing -> colour, part by part: TONE says between what black, middle and white that part was drawn, so that each slide is used from end to end */
    const R=[H.s,H.t,H.h].map((C,n)=>this.slide(C,SIREN_TONE[k][n]));
    for(let i=0;i<d.length;i+=4){if(d[i+3]<3)continue;let a=D[i]/255,t=D[i+1]/255,f=D[i+2]/255;const z=a+t+f;if(z<.02)continue;if(z>1){a/=z;t/=z;f/=z}const r=d[i],e=d[i+1],b=d[i+2],l=r*.3+e*.55+b*.15,y=(l|0)*3,wg=k==='a'?sm(1.25,1.6,(b+10)/(r+10))*sm(90,150,b):0,u=1-wg,o=Math.max(0,1-z)*u;
      /* a little of the drawing's own play of colour stays in it */
      for(let n=0;n<3;n++){const x=d[i+n],q=(x-l)*.34;d[i+n]=x*o+((R[0][y+n]+q)*a+(R[1][y+n]+q)*t+(R[2][y+n]+q*.12)*f)*u+(wg?G[n]*wg*(.55+.45*b/255):0)}}
    g.putImageData(I,0,0);c.dy=1;return c},
  /* a slide of five colours, from the deepest shade to the wet light, over the tones a part was drawn in (T: black, middle, white) */
  slide(C,T){const o=new Float32Array(768),p=C.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16))),e=p.length-1;for(let i=0;i<256;i++){const v=Math.max(0,Math.min(1,i<T[1]?(i-T[0])/(T[1]-T[0])*.5:.5+(i-T[1])/(T[2]-T[1])*.5))*e,j=Math.min(e-1,v|0),u=v-j,k=i<T[0]?.35+.65*i/T[0]:1;for(let n=0;n<3;n++)o[i*3+n]=(p[j][n]+(p[j+1][n]-p[j][n])*u)*k}return o},
  /* in which colours she is, once the map is there; false: wait a moment, she is not shown in the wrong ones */
  ready(S,a){return!S.v||!SIREN_HUES[S.k][S.v]||this.map(S.k,a)!==null},
  dye(S,q,k){if(!S.v||q.indexOf('~')<0)return;const s=Sheets.S[q];if(!s||!s.L)return;let l=Sheets.lvl(s,k);if(!s.L[l])l=1;const im=s.L[l];if(!im||im.dy)return;try{const a=q.split('~')[0].slice(8),v=+q.split('~')[1],mp=this.map(S.k,a);s.L[l]=mp?this.paint(im,mp,S.k,v):this.tint(im,S.k,v,a);if(typeof Lean!=='undefined'&&Lean.shut&&LEAN)Lean.shut(im);else if(im.close)im.close()}catch(e){im.dy=1}},
  collect(vis){this.drawn.length=0;const pc=W.K*cam.z*dpr;if(pc<3)return;const see=o=>{o.sx=Iso.sx(o.x,o.y);o.sy=Iso.sy(o.x,o.y);const m=pc*4;return o.sx>-m&&o.sx<cv.width+m&&o.sy>-m&&o.sy<cv.height+m};
    for(const S of Sirens.list)if(S.sink<.985&&see(S)){S.boat=4;S.dk=S.x+S.y+.1;vis.push(S)}
    for(const w of Sirens.wat)if(!(w.held&&!this.carried(w))&&see(w)){w.boat=5;w.dk=w.x+w.y;vis.push(w)}},
  carried(w){const S=Sirens.get(w.held);return S&&S.st==='carry'},
  rings(g,r,n,a){for(let k=0;k<n;k++){const u=(vt*.28+k/n)%1;g.globalAlpha=a*(1-u)*Math.min(1,u*5);g.strokeStyle='#e6f6f8';g.lineWidth=Math.max(.7,r*.035);g.beginPath();g.ellipse(0,0,r*(.45+u*.9),r*(.45+u*.9)*.36,0,0,6.283);g.stroke()}g.globalAlpha=1},
  siren(g,S,pc){const a=this.anim(S),A=SIREN_ANIMS[S.k][a],B=Sheets.need(this.key(S,a))&&this.ready(S,a)?a:Sheets.has(this.key(S,S.an0||'idle'))?S.an0:null;if(a!=='song'){Sheets.need(this.key(S,'song'),1);if(S.v)this.map(S.k,'song')}if(!B)return;S.an0=B;const Q=B===a?A:SIREN_ANIMS[S.k][B],k=this.U(pc)/97,f=this.frame(S,Q),flip=(S.f>0?1:-1)!==Q.f,st=typeof Ocean!=='undefined'?Ocean.ws:0,bob=Math.sin(vt*1.5+S.ph)*pc*(.035+.07*st),dn=S.sink*118*k+bob,X=S.sx,Y=S.sy;
    g.setTransform(1,0,0,1,0,0);g.save();g.translate(X,Y);this.rings(g,46*k*(1-S.sink*.7),3,.5);
    const half=(y0,h,al)=>{g.save();g.beginPath();g.rect(-200*k,y0,400*k,h);g.clip();g.translate(0,dn);if(flip)g.scale(-1,1);Sheets.put(g,this.key(S,B),Q,f,k,al);g.restore()};
    this.dye(S,this.key(S,B),k);half(0,300*k,.34);g.globalAlpha=1;half(-320*k,320*k,1);g.globalAlpha=1;
    /* the line of the water about her */if(S.sink<.8){const w=(B==='swim'?78:34)*k;g.strokeStyle='rgba(232,248,250,.75)';g.lineWidth=Math.max(.8,k*2.4);g.beginPath();for(let n=0;n<=12;n++){const u=n/12*2-1,y=Math.sqrt(1-u*u)*w*.22+Math.sin(u*7+vt*3)*k*1.6;n?g.lineTo(u*w,y):g.moveTo(u*w,y)}g.stroke()}
    /* the song goes over the water: gold far off, sick and violet close by */
    if(S.song>.15&&pc>8){const s=S.tgt&&Sea.get(S.tgt),d=s?Math.hypot(s.x-S.x,s.y-S.y):12,bad=S.nat==='curious'?0:cl((7-d)/5),hy=(Q.hy||-97)*k+dn;for(let n=0;n<4;n++){const u=(vt*.22+n/4)%1,R=pc*(.5+u*5.2),j=bad*Math.sin(vt*17+n*2)*pc*.05;g.globalAlpha=S.song*(.20+.08*bad)*(1-u)*Math.min(1,u*4);g.strokeStyle=bad>.5?'#b690e6':bad>.15?'#ecd0e4':'#fbeec2';g.lineWidth=Math.max(.8,pc*.03);g.beginPath();g.ellipse(j,hy*(1-u),R,R*.42,0,0,6.283);g.stroke()}g.globalAlpha=1}
    if(S.hurtAt&&vt-S.hurtAt<.5){g.globalAlpha=.4;g.fillStyle='#8a1d1d';g.beginPath();g.ellipse(0,0,40*k,14*k,0,0,6.283);g.fill();g.globalAlpha=1}
    g.restore();const w=(B==='swim'?90:52)*k,h=(1-S.sink)*118*k;this.drawn.push([S,(X-w)/dpr,(Y-h)/dpr,(X+w)/dpr,(Y+20*k)/dpr]);
    if(speed>0&&typeof FX!=='undefined'&&FX.near(S.x,S.y)&&(B==='attack'||B==='drag')&&Math.random()<.3)FX.splash(S.x+(Math.random()-.5)*.6,S.y,1.5);else if(speed>0&&B==='swim'&&S.sink<.8&&Math.random()<.05&&FX.near(S.x,S.y))FX.splash(S.x,S.y,.6)},
  /* somebody in the water: the head, the shoulders and an arm */
  person(g,w,pc){const p=Folk.byId.get(w.id);if(!p)return;const M=PeopleArt.spr[p.spr],H=HUMAN.h*PeopleArt.scale(p)*pc*ANIMAL_SCALE;if(!M||pc<6)return;let l=M.length-1;while(l>0&&M[l].height<H)l--;const im=M[l],iw=H*im.width/im.height,low=Math.min(.35,Math.max(0,w.t-8)*.02),b=Math.sin(vt*2.4+p.id)*H*.05+low*H*.3;g.setTransform(1,0,0,1,0,0);g.save();g.translate(w.sx,w.sy);this.rings(g,H*.34,2,.55);
    g.save();g.beginPath();g.rect(-iw*2,-H*1.4,iw*4,H*1.4);g.clip();g.translate(0,H*.66+b);g.rotate(Math.sin(vt*1.9+p.id)*.12);if(w.f<0)g.scale(-1,1);g.drawImage(im,-iw/2,-H,iw,H);g.restore();
    g.strokeStyle='rgba(232,248,250,.8)';g.lineWidth=Math.max(.8,H*.02);g.beginPath();g.ellipse(0,0,H*.17,H*.05,0,0,3.1416);g.stroke();g.restore();if(speed>0&&typeof FX!=='undefined'&&Math.random()<.05&&FX.near(w.x,w.y))FX.splash(w.x,w.y,.6)},
  /* those who have left their work and stand at the rail, on the side where she is */
  rail(g,s,pc){const m=s.sir;if(!m||m.over||pc<12||s.st==='sink'||s.st==='kraken')return;const S=Sirens.get(m.id),K=Sea.K(s);if(!S||SeaArt.CREW[K.art])return;const A=SEA_ART[K.art],D=CIV_SPRITES[K.art];if(!A||!D)return;const L=Sea.people(s).filter(p=>p.aboard&&(p.sng||0)>.45).slice(0,5);if(!L.length)return;const w=K.len*SHIP_BIG*pc*A.u,side=(S.x-s.x)-(S.y-s.y)>0?1:-1,bob=Math.sin(vt*1.1+(s.ph||0))*pc*.05;
    L.forEach((p,n)=>{const M=PeopleArt.spr[p.spr];if(!M)return;const H=HUMAN.h*PeopleArt.scale(p)*pc*ANIMAL_SCALE*.86;let l=M.length-1;while(l>0&&M[l].height<H)l--;const im=M[l],iw=H*im.width/im.height,sw=p.sng>.8?Math.sin(vt*5+p.id)*.14:Math.sin(vt*1.1+p.id)*.05,x=(.05+n*.072)*w*side,y=-w*.135+bob;g.setTransform(1,0,0,1,0,0);g.save();g.translate(s.sx+x,s.sy+y);g.rotate(side*.14+sw);if(side<0)g.scale(-1,1);g.beginPath();g.rect(-iw,-H,iw*2,H*.6);g.clip();g.drawImage(im,-iw/2,-H,iw,H);g.restore()})},
  /* over the night: a cold light about her head and on the water while she sings */
  glows(pc){if(!(Light.dark>.1))return;const g=ctx;for(const S of Sirens.list){if(S.sink>.7||pc<4)continue;const x=Iso.sx(S.x,S.y),y=Iso.sy(S.x,S.y);if(x<-200||y<-200||x>cv.width+200||y>cv.height+200)continue;const k=this.U(pc)/97,a=(1-S.sink)*(.16+.3*S.song)*(.9+.1*Math.sin(vt*3+S.ph)),c=(SIREN_HUES[S.k][S.v||0]||SIREN_HUES[S.k][0]).g,a0=g.globalAlpha;g.globalAlpha=Math.min(1,a0*a);const R=120*k;g.drawImage(Light.glowSprite(c),x-R,y-60*k-R,R*2,R*2);g.globalAlpha=Math.min(1,a0*a*.7);g.drawImage(Light.glowSprite(c),x-R*1.3,y-R*.45,R*2.6,R*.9);g.globalAlpha=a0}},
  pick(sx,sy){for(let i=this.drawn.length-1;i>=0;i--){const[S,a,b,c,d]=this.drawn[i];if(sx>=a&&sx<=c&&sy>=b&&sy<=d)return S}return null},
};
{const C0=SeaArt.collect;SeaArt.collect=function(vis){const r=C0.apply(this,arguments);if(Sirens.list.length||Sirens.wat.length)SirenArt.collect(vis);return r};
 const D0=SeaArt.draw;SeaArt.draw=function(g,s,pc){if(s.boat===4){SirenArt.siren(g,s,pc);return}if(s.boat===5){SirenArt.person(g,s,pc);return}D0.apply(this,arguments);if(s.sir&&s.boat===1)SirenArt.rail(g,s,pc)};
 const G=BuildArt.glows;BuildArt.glows=function(pc){G.apply(this,arguments);if(Sirens.list.length)SirenArt.glows(pc)}}

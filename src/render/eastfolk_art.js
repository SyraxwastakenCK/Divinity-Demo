/* ---- src/render/eastfolk_art.js ---- */
'use strict';
/* ===== The medieval people of the east =====
   Drawn by the player of this world (fourteen sheets); tools/eastfolk/ made 57 movements of them (dist/assets_33.js, numbers in content/eastfolk_art.js).
   They are worn by the peoples of the east (East.is, sim/easthouse.js) from the Early Medieval age on, and are drawn by DesertFolk like the people of the desert.
   - epm, epw: the common people; ebm, egf: boys and girls; enm, enw: the ruling house and the nobles (society.js: p.cl); enq: the queen, a woman who rules or the
     wife of the man who does. The king wears the noble's robe in the red of the drawing, which nobody else has.
   - Not drawn yet, so in their older clothes: soldiers in service, shamans and priests. A set of theirs is added in EastFolk.set (and its movements in EAST_ANIMS).
   - EastLook: everybody has cloths of their own for life. A man's tunic, trousers, head band and collar are dyed each by itself, a woman's dress, apron and trousers
     too: 32 ways of dressing for each, 20 for the children and the nobles, 8 for the queen, over four shades of skin. The dyes are those of plants: indigo, madder,
     ochre, walnut, moss. The marks are in mask_*; light and shade and the gold of the embroidery stay as drawn. The hair of the old is grey.
   Without assets_33.js, and until the pictures are there, everybody is drawn as before. */
const EAST_CLOTH={
  MAIN:{hemp:[170,150,120],ochre:[172,130,70],rust:[154,88,56],madder:[148,64,54],brick:[168,104,88],persimmon:[180,110,66],moss:[112,116,72],pine:[72,98,80],celadon:[134,152,130],indigo:[60,78,112],sky:[106,132,154],slate:[94,104,116],plum:[106,70,90],walnut:[108,78,58],tea:[142,114,84],ash:[84,80,82],bleached:[196,186,166],mustard:[166,140,74],teal:[70,106,110],lilac:[134,118,136]},
  LEG:[null,[72,70,72],[62,72,94],[140,126,104],[88,92,68],[96,62,60],[116,100,82]],
  BAND:[null,[200,190,170],[132,128,124],[78,92,118],[166,132,84],[148,84,70],[100,112,84],[92,70,58]],
  APRON:[null,[208,200,184],[150,164,174],[192,164,118],[168,178,156],[192,154,142],[172,150,122],[128,124,122]],
  COLLAR:[null,[66,76,104],[110,80,58],[104,58,56],[86,92,68],[186,174,150],[62,60,62]],
  SKIN:[null,[220,170,134],[194,138,98],[176,122,86]],GREY:[150,148,145],
  /* robe, sash, under-robe */
  SILK:[[null,null,null],[[58,76,116],[150,116,62],[206,192,160]],[[62,98,82],[136,92,50],[204,182,138]],[[104,64,96],[78,88,110],[206,178,142]],[[168,122,58],[92,54,48],[206,190,156]],[[64,104,112],[110,62,58],[208,186,146]],[[92,62,48],[74,98,86],[194,158,104]],[[78,76,82],[146,62,54],[200,186,162]],[[164,92,64],[70,82,108],[208,188,152]],[[120,128,84],[104,64,58],[206,188,148]],
    [[110,134,154],[74,78,100],[212,204,184]],[[152,92,104],[84,98,88],[212,190,164]],[[132,118,138],[82,70,96],[208,196,176]],[[136,152,132],[104,86,60],[210,198,166]],[[54,62,92],[150,70,58],[188,160,112]],[[186,168,132],[112,62,54],[204,176,124]],[[122,54,66],[72,86,82],[198,170,126]],[[74,86,64],[140,112,62],[200,184,146]],[[96,108,120],[132,72,58],[206,194,168]],[[150,128,98],[66,84,104],[208,190,156]]],
  /* hair: as drawn, blue-black, black, dark brown, brown, chestnut */HAIR:[null,[37,37,43],[36,32,32],[76,54,42],[98,70,50],[104,62,44]],QUEEN:[null,[54,72,118],[108,58,98],[58,98,84],[60,102,114],[168,116,54],[146,72,86],[66,62,88]]};
/* Ways of wearing the hair of the villagers. no: without the knot or the buns that were drawn, bare: without a head band, long: how far it hangs down the back, lock: a lock
   over the shoulder, braid: how long, low: a bun at the nape. What is taken away or dyed is marked in mask_* (7-12), what is added is painted at the place, angle
   and size of the head in every picture (hd). */
/* men and boys keep their hair as it was drawn, only its colour differs: that is how the player wants it. Women and girls wear it in more ways */
const EAST_HAIR={epm:[{}],epw:[{},{no:1,low:1},{no:1,long:34,lock:1},{no:1,braid:30},{long:30},{no:1,long:13},{braid:27}],
  ebm:[{}],egf:[{},{no:1,long:13},{no:1,braid:22},{no:1,long:24,lock:1},{long:22}]};
/* on the head as first drawn: c the middle it turns about, k the back of the skull, n the nape, e behind the ear, j the chin; off: the skull where the knot or a bun stands on it,
   the same as in tools/eastfolk/hair.py */
const EAST_HEAD={epw:{c:[38,24],k:[24.6,18],n:[27.5,33],e:[35,37],off:[[42,6.8],[37,7.6],[32.5,8.8],[29,11],[26.2,14],[24.6,18],[24.2,22]]},egf:{c:[31,23],k:[16,21],n:[19,37],e:[28,41],off:[[47,14.5],[45,10.5],[42,7],[38,4.4],[33.5,2.6],[27,3.6],[22,6],[18.6,9.4],[16.6,13.5],[15.8,20.5]]}};
const EastLook=typeof EAST_BASE==='undefined'?null:Object.assign(Object.create(SlaveLook),{on:true,L:new WeakMap(),T:{},M:new Map(),V:new Map(),px:0,n:0,at:-1,tT:0,c0:null,g0:null,
  /* the peoples of the desert and of the east share the room for painted frames */
  get CAP(){const C=DesertLook.CAP;return Math.max(C*.4,C-DesertLook.px)},
  N:{epm:32,epw:32,ebm:20,egf:20,enm:20,enw:20,enq:8},
  /* way number c of dressing: the colours go round with steps that never meet, so each of the 32 differs in more than one piece */
  way(s,c){const k=s+c;if(this.T[k])return this.T[k];const C=EAST_CLOTH,K=Object.keys(C.MAIN),o={};if(s==='enq')return this.T[k]={4:C.QUEEN[c]};if(s[1]==='n'){const q=C.SILK[c];return this.T[k]={4:q[0],5:q[1],3:q[2]}}if(!c)return this.T[k]=o;
    const main=C.MAIN[K[(c*7+(s==='epw'?3:s==='egf'?11:s==='ebm'?5:0))%K.length]],near=q=>q&&Math.abs(q[0]-main[0])+Math.abs(q[1]-main[1])+Math.abs(q[2]-main[2])<74,pick=(L,i)=>{i%=L.length;while(near(L[i]))i=(i+1)%L.length;return L[i]};
    o[4]=main;if(s!=='egf')o[5]=pick(C.LEG,c*3+(c>>3));if(s==='epm'){o[3]=pick(C.BAND,c*5+(c>>2));o[6]=pick(C.COLLAR,c*2+(c>>3))}else if(s==='epw')o[3]=pick(C.APRON,c*3+(c>>3));else if(s==='egf')o[3]=pick(C.APRON,c);return this.T[k]=o},
  of(p,s){const id=p.id||p.bid||1,old=s[1]!=='b'&&s[1]!=='g'&&p.age>=53+this.rnd(id,69)*10?1:0,king=s==='enm'&&EastFolk.rules(p)?1:0,Z=this.L.get(p);if(Z&&Z.s===s&&Z.old===old&&(Z.king===king||p.body))return Z;
    const r=k=>this.rnd(id,k+60),n=this.N[s],c=s==='enq'?Math.floor(r(1)*n):s[1]==='n'?king?0:1+Math.floor(r(1)*(n-1)):Math.floor(r(1)*n),k=s==='enq'||s==='enw'?r(3)<.6?0:1:[0,0,1,2,2,3,0,1][Math.floor(r(3)*8)],child=s==='ebm'||s==='egf';
    /* hair of their own for the villagers: how it is worn and its colour */
    const W=EAST_HAIR[s],hs=W?Math.floor(r(11)*W.length):0,hc=W?[0,1,1,2,2,3,3,4,5,0][Math.floor(r(12)*10)]:0;
    const q={s,old,c,k,king,hs,hc,east:1,h:(.965+r(4)*.07)*(s==='epw'||s==='enw'?.965:1),w:.97+r(5)*.06,key:s+c+'-'+k+(old?'g':'')+(W?'h'+hs+(old?'':hc):'')};q.plain=!c&&!k&&!old&&!hs&&!hc;
    /* a child was drawn 145 points tall, and is as tall as its age says */if(child){q.H=145;q.fine=Object.assign({},q,{h:1});q.h*=200/145}this.L.set(p,q);return q},
  /* for each mark: a what was drawn, b what it becomes (both at light 1), f how much lighter or darker */
  dyes(s,L){const k='d'+L.key;if(this.T[k])return this.T[k];const B=EAST_BASE[s],W=this.way(L.s,L.c),o=[],lum=c=>c[0]*.3+c[1]*.55+c[2]*.15,set=(m,t,lo,hi,R,gold)=>{const b=B[m];if(!b||!t)return;const x=lum(b),y=lum(t);o[m]={l:m===2?0:x,t:m===6?.56:.34,hair:m===2?1:0,a:b.map(v=>v/x),b:t.map(v=>v/y),f:Math.max(lo,Math.min(hi,y/x)),R,gold:gold?1:0}},n=s[1]==='n';
    for(const m in W)set(+m,W[m],.55,1.75,.3,n&&+m===4);set(1,EAST_CLOTH.SKIN[L.k],.75,1.15,.6);const hair=L.old?EAST_CLOTH.GREY:EAST_CLOTH.HAIR[L.hc||0];if(hair)set(2,hair,.5,2.9,L.old?.4:.25);
    const H=EAST_HAIR[s]&&EAST_HAIR[s][L.hs||0];if(H){const to=hair||B[2];for(const m of[7,11,12])o[m]=o[2];if(o[2])o[9]=Object.assign({},o[2],{f:Math.min(L.old?1.7:1,o[2].f)});}
    return this.T[k]=o},
  bake(im,m,s,q,Q,f,L){const w=Q.w,h=Q.h,c=Q.c||1,X=f%c*w,Y=(f/c|0)*h,cv0=this.c0||(this.c0=el('canvas'));if(cv0.width<w)cv0.width=w;if(cv0.height<h)cv0.height=h;const g=this.g0||(this.g0=cv0.getContext('2d',{willReadFrequently:true}));g.clearRect(0,0,cv0.width,cv0.height);g.drawImage(im,X,Y,w,h,0,0,w,h);
    const I=g.getImageData(0,0,w,h),D=I.data,M=m.d,O=this.dyes(s,L),HW=EAST_HAIR[s]&&EAST_HAIR[s][L.hs||0],no=HW&&HW.no;let HD=null;const hd=HW&&Q.hd;if(hd&&f*4<hd.length){const t=hd[f*4+2]*Math.PI/180,z=hd[f*4+3]/100,E=EAST_HEAD[s];HD={X:hd[f*4],Y:hd[f*4+1],z,z2:z*z,C:Math.cos(t)*z,N:Math.sin(t)*z,c:E.c,off:E.off}}
    for(let y=0;y<h;y++)for(let x=0,j=(Y+y)*m.w+X,i=y*w*4;x<w;x++,j++,i+=4){const mk=M[j];let hc=0;
      if(no&&mk>6&&HD){const ux=x+.5-HD.X,uy=y+.5-HD.Y,hx=(ux*HD.C+uy*HD.N)/HD.z2+HD.c[0],hy=(uy*HD.C-ux*HD.N)/HD.z2+HD.c[1];
        const e=this.edge(HD.off,hx,hy)*HD.z;if(e>.5){D[i+3]=0;continue}hc=e>-1.7?1-Math.max(0,-e-.9)/.8:0;if(e>-.5)D[i+3]*=.5-e}
      const d=O[mk];if(!D[i+3]||!d&&!hc)continue;const r=D[i],a=D[i+1],b=D[i+2],l=r*.3+a*.55+b*.15;let o0=r,o1=a,o2=b;if(d){if(l<3)continue;const A=d.a,E=d.b,R=d.R;let F=d.f;/* dark lines stay dark, however pale the cloth becomes */if(F>1&&d.l){const k=(l/d.l-d.t)/.32;F=1+(F-1)*(k<0?0:k>1?1:k)}let l2=l*F;if(l2>185)l2=185+(l2-185)*.45;if(d.hair&&l2>135)l2=135+(l2-135)*.2;
      o0=E[0]*l2+(r-A[0]*l)*R;o1=E[1]*l2+(a-A[1]*l)*R;o2=E[2]*l2+(b-A[2]*l)*R;
      /* gold thread in the silk stays gold */if(d.gold&&l>46){let k=(a/l-A[1]-.17)/.16;k=k<0?0:k>1?1:k;if(k){o0+=(r-o0)*k;o1+=(a-o1)*k;o2+=(b-o2)*k}}}
      /* what is as light as skin or linen is no hair */if(d&&d.hair&&l>105){const k=Math.min(1,(l-105)/30);o0+=(r-o0)*k;o1+=(a-o1)*k;o2+=(b-o2)*k}
      if(hc){const k=1-hc*.72;o0*=k;o1*=k;o2*=k}
      D[i]=o0;D[i+1]=o1;D[i+2]=o2}
    g.putImageData(I,0,0);if(HW&&Q.hd&&f*4<Q.hd.length)this.hair(g,s,q,Q,f,L,HW);return cv0},
  /* the colour of someone's hair, a little above its middle */
  hue(s,L){return L.old?[134,131,127]:EAST_CLOTH.HAIR[L.hc]||EAST_BASE[s][2]},
  /* how far a point is outside the skull (E.off runs along it from the front to the nape) */
  edge(P,x,y){let b=1e9,v=0;for(let i=1;i<P.length;i++){const a=P[i-1],c=P[i],dx=c[0]-a[0],dy=c[1]-a[1],u=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy))),ex=x-a[0]-u*dx,ey=y-a[1]-u*dy,q=ex*ex+ey*ey;if(q<b){b=q;v=dx*(y-a[1])-dy*(x-a[0])}}return Math.sqrt(b)*(v<0?-1:1)},
  /* what hangs down, in the head's own points: behind the figure, or over the shoulder */
  hair(g,s,q,Q,f,L,W){if(!W.long&&!W.braid&&!W.low)return;const E=EAST_HEAD[s],hd=Q.hd,a=hd[f*4+2]*Math.PI/180,z=hd[f*4+3]/100,C=Math.cos(a)*z,N=Math.sin(a)*z,X=hd[f*4],Y=hd[f*4+1],kid=s==='ebm'||s==='egf';
    const b=this.hue(s,L),T=m=>'rgb('+b.map(v=>Math.min(235,v*m)|0)+')',line=L.old?'#4a4643':'#1d1816';
    /* it hangs to the ground; on who lies it lies along the back */const lie=Math.abs(hd[f*4+2])>50,go=q==='run'?1:q==='walk'?.35:0,w=go?Math.sin(f/Q.n*6.283*(q==='run'?2:1)):0;let dx=Math.sin(a),dy=Math.cos(a);if(lie){dx=dx*.2-.12;dy=dy*.2+.8}else dx-=go*.34+w*go*.1;{const l=Math.hypot(dx,dy);dx/=l;dy/=l}
    g.save();g.setTransform(C,N,-N,C,X-(E.c[0]*C-E.c[1]*N),Y-(E.c[0]*N+E.c[1]*C));g.lineJoin=g.lineCap='round';const P=(p,l,o)=>[p[0]+dx*l-dy*(o||0),p[1]+dy*l+dx*(o||0)];
    if(W.long){const K=E.k,e=E.e,n=E.n,l=W.long,A=P(n,l*.5,l>20?5.5:5),t1=P(n,l,l>20?4:3.4),t2=P(n,l*1.06,.6),t3=P(n,l*.96,-3),B2=P(n,l*.5,-5);g.globalCompositeOperation='destination-over';
      const body=()=>{g.beginPath();g.moveTo(K[0]+3,K[1]-3);g.quadraticCurveTo(K[0]-1.6,K[1]+5,(K[0]+A[0])/2-1,(K[1]+A[1])/2);g.quadraticCurveTo(A[0],A[1],t1[0],t1[1]);g.lineTo(t2[0],t2[1]);g.lineTo(t3[0],t3[1]);g.quadraticCurveTo(B2[0],B2[1],e[0],e[1]-4);g.closePath()};
      /* behind: what is painted first lies on top */g.lineWidth=.55;for(let i=0;i<4;i++){const u=i/3*6.4-2.6,p=P(n,l*.5,u*1.05),t=P(n,l*(.97-i%2*.07),u*.8);g.strokeStyle=i%2?T(1.45):T(.55);g.beginPath();g.moveTo(K[0]+3+i*1.5,K[1]+4+i*2);g.quadraticCurveTo(p[0],p[1],t[0],t[1]);g.stroke()}body();g.fillStyle=T(.82);g.fill();g.strokeStyle=line;g.lineWidth=1.9;g.stroke()}
    if(W.low){const o=[E.n[0]-3.6,E.n[1]-3.2],r=5.6;g.globalCompositeOperation='destination-over';g.strokeStyle='#a8763e';g.lineWidth=.1;g.strokeStyle=T(1.4);g.lineWidth=.6;g.beginPath();g.arc(o[0]-.4,o[1]-.2,r*.58,2.4,5.4);g.stroke();g.strokeStyle=T(.5);g.beginPath();g.arc(o[0],o[1]+.4,r*.34,0,4);g.stroke();
      g.fillStyle=T(.9);g.beginPath();g.ellipse(o[0],o[1],r,r*.92,-.5,0,6.283);g.fill();g.strokeStyle=line;g.lineWidth=1.9;g.stroke();g.strokeStyle='#7a4f2c';g.lineWidth=1.3;g.beginPath();g.moveTo(o[0]-r-3.4,o[1]-2.6);g.lineTo(o[0]+r,o[1]+2);g.stroke()}
    g.globalCompositeOperation='source-over';
    if(W.lock&&!lie){const n=[E.n[0]+1.6,E.n[1]-3],l=W.long*.82,m=P(n,l*.45,1.2),t=P(n,l,-1.4),m2=P(n,l*.5,-2.6);g.beginPath();g.moveTo(n[0]-1.6,n[1]-2);g.quadraticCurveTo(m[0],m[1],t[0],t[1]);g.quadraticCurveTo(m2[0],m2[1],n[0]+2.6,n[1]);g.closePath();g.strokeStyle=line;g.lineWidth=1.1;g.stroke();g.fillStyle=T(.95);g.fill();g.strokeStyle=T(1.5);g.lineWidth=.5;g.beginPath();g.moveTo(n[0]+.4,n[1]);const c=P(n,l*.5,-.7);g.quadraticCurveTo(c[0],c[1],t[0],t[1]);g.stroke()}
    if(W.braid){const n=[E.n[0]-.4,E.n[1]-2.4],l=W.braid*(lie?.8:1),k=7;for(let i=k-1;i>=0;i--){const u=i/k,p=P(n,l*u,1.2*Math.sin(u*2.4)+(i%2?.7:-.7)),r=3.1-u*1.3,t=Math.atan2(dy,dx)+(i%2?.55:-.55);g.beginPath();g.ellipse(p[0],p[1],r*1.12,r*.86,t,0,6.283);g.strokeStyle=line;g.lineWidth=1.1;g.stroke();g.fillStyle=T(i%2?.82:1.05);g.fill();g.strokeStyle=T(1.55);g.lineWidth=.45;g.beginPath();g.ellipse(p[0],p[1],r*.62,r*.34,t,3.4,5.8);g.stroke()}
      const p=P(n,l*.93,.7),t=P(n,l*1.1,.4),W3=this.way(L.s,L.c)[3]||EAST_BASE[s][3]||[190,90,70];g.strokeStyle=line;g.lineWidth=2.6;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(t[0],t[1]);g.stroke();g.strokeStyle=T(.9);g.lineWidth=1.5;g.stroke();g.fillStyle=kid?'#c2504a':'rgb('+W3+')';g.beginPath();g.arc(p[0],p[1],1.7,0,6.283);g.fill();g.strokeStyle=line;g.lineWidth=.5;g.stroke()}
    g.restore()},
  put(g,s,q,Q,f,k,al,L){return SlaveLook.put.call(this,g,s,q,Q,f,k,al,L.fine||L)}});
const EastFolk={on:!!(EastLook&&DesertFolk.on&&window.TREE_ASSETS&&TREE_ASSETS.beast_epm_walk),
  land(t){return!!t&&(t.era||1)>=3&&East.is(t)},
  /* the ruler, and whoever is married to the ruler */
  rules(p){const t=Folk.tribes.get(p.tribe);return!!t&&p.id===t.chief},
  consort(p,t){const c=Folk.byId.get(t.chief);return!!c&&!c.dead&&c.partner===p.id&&c.tribe===p.tribe&&c.sex!==p.sex},
  /* '' = the older clothes */
  set(p){if(!this.on||p.fire||p.body||p.slv||p.chain||p.thrall||p.ride||p.risen||p.vamp||p.role==='infant'||p.war&&p.war.side!=='hide')return'';const t=Folk.tribes.get(p.tribe);if(!this.land(t))return'';
    if(p.age<14)return p.sex==='F'?'egf':'ebm';if(p.sol&&(p.sol.full||p.away||/^(drill|guard|patrol|post|relieved)$/.test(p.state)))return'';const rule=p.id===t.chief;
    if(!rule&&(p.id===t.shaman||p.novice||p.role==='shaman'||p.role==='priest'||p.cl==='cleric'))return'';
    if(rule||this.consort(p,t))return p.sex==='F'?'enq':'enm';if(p.cl==='ruler'||p.cl==='noble')return p.sex==='F'?'enw':'enm';return p.sex==='F'?'epw':'epm'},
  want(p,s){const st=p.state,A=DesertFolk.A[s],kid=s==='ebm'||s==='egf',n=s[1]==='n';if(st==='sleep')return'sleep';if(p.moving)return p.run&&A.run?'run':'walk';if(p.wade)return'idle';if(st==='eat'||st==='nobsit'&&p.meal)return A.meal?'meal':'eat';
    if(kid)return DesertFolk.SIT.test(st)&&!/^(play|games?)$/.test(st)?'sit':'idle';if(DesertFolk.GATHER.test(st))return n?'sit':'gather';if(DesertFolk.WORK.test(st))return n?'idle':'work';return DesertFolk.SIT.test(st)?'sit':'idle'},
  /* Standing, kneeling (common people only), sitting and lying are four places, and the two films go through them: sitdown F-N-S, liedown F-N-L (for nobles and
     children F-S and F-S-L). Whoever wants to be somewhere else runs the film there, forwards or backwards, and may turn round on the way: nothing is skipped. */
  place:(s,q)=>q==='sleep'?'L':q==='gather'?'N':q==='sit'||q==='eat'?'S':'F',
  at(Q,n){const e=Q.o.length-1;return n==='F'?0:n==='N'&&Q.atN!=null?Q.atN:n==='S'&&Q.atS!=null?Q.atS:n==='L'&&Q.L||n==='S'&&!Q.L?e:-1},
  ready(Z,q){const k=DesertFolk.key(Z.s,q);if(Sheets.has(k))return true;Sheets.need(k);return false},
  step(Z,w,A){const film=Z.q==='sitdown'||Z.q==='liedown',now=vt,dt=Math.min(.1,Math.max(0,now-(Z.ft||now)));Z.ft=now;if(!film&&w===Z.q)return;
    const go=(q,fade)=>{Z.pq=Z.q;Z.pf=Z.f||0;Z.pt=fade?now:-9;Z.q=q;Z.r=0;Z.t=now;Z.o0=0;const st=A[q].st;if(st!=null&&!/walk|run/.test(Z.pq))Z.ph=(st+.5)/A[q].n},joint=A.gather?'N':'S',to=this.place(Z.s,w),Q0=A.liedown;Q0.L=1;
    if(!film){const from=this.place(Z.s,Z.q);if(from===to)return go(w,1);const q=from==='L'||to==='L'&&from!=='S'||to==='L'&&joint==='S'?'liedown':'sitdown';
      if(!this.ready(Z,q)){if(now-(Z.wt||(Z.wt=now))<(/walk|run/.test(w)?.3:1.5))return;Z.wt=0;return go(w,1)}Z.wt=0;go(q,from==='F'&&Z.q!=='idle');Z.pos=Math.max(0,this.at(A[q],from))}
    for(let i=0,left=dt;i<3;i++){const Q=A[Z.q];let g=this.at(Q,to),end=g>=0;if(!end)g=this.at(Q,joint);const v=Q.fps*(speed>1?Math.min(2.2,.7+speed*.3):1)*(w==='walk'||w==='run'?2.1:1),d=g-Z.pos;if(Math.abs(d)>v*left+1e-6){Z.pos+=Math.sign(d)*v*left;return}
      left-=Math.abs(d)/v;Z.pos=g;if(end){go(w,to==='F'&&w!=='idle');if(Z.pt>0){Z.pq='idle';Z.pf=0}return}const q=Z.q==='sitdown'?'liedown':'sitdown';if(!this.ready(Z,q))return;Z.q=q;Z.t=now;Z.pos=this.at(A[q],joint)}},
  /* the one picture goes over into the other head on head, and the old one goes when the new one is whole */
  over(Z,B,q,f,u,put){const P=B[Z.pq],Q=B[q],a=Math.min(Z.pf,P.n-1),e=u*u*(3-2*u),up=Q.film&&B.idle;/* a film begins with the first picture of standing */if(!P.hx||!Q.hx&&!up){put(Z.pq,a,Math.min(1,2.4*(1-u)));return put(q,f,Math.min(1,Math.max(.04,u*1.9)))}
    const qx=up?up.hx[0]:Q.hx[f],qy=up?up.hy[0]:Q.hy[f],x=P.hx[a]+(qx-P.hx[a])*e,y=P.hy[a]+(qy-P.hy[a])*e,T=(hx,hy)=>[1,y/hy,0,(x-hx)/hy];put(Z.pq,a,Math.min(1,2.4*(1-u)),T(P.hx[a],P.hy[a]));return put(q,f,Math.min(1,Math.max(.04,u*1.9)),T(qx,qy))},
  MOVES:s=>s[1]==='n'?['walk','idle','sitdown','sit','meal']:s[1]==='p'?['walk','idle','run','sitdown','sit','gather','work','meal']:['walk','idle','run','sit','eat']};
if(EastFolk.on){Object.assign(DesertFolk.A,EAST_ANIMS);const mine=s=>!!s&&s[0]==='e';
 {const F=DesertFolk.set;DesertFolk.set=function(p){return F.apply(this,arguments)||(this.on?EastFolk.set(p):'')}}
 {const F=DesertFolk.want;DesertFolk.want=function(p,s){return mine(s)?EastFolk.want(p,s):F.apply(this,arguments)}}
 {const F=DesertFolk.step;DesertFolk.step=function(Z,w,A){return mine(Z.s)&&A.liedown?EastFolk.step(Z,w,A):F.apply(this,arguments)}}
 {const F=DesertFolk.over;DesertFolk.over=function(Z){return(mine(Z.s)?EastFolk:{over:F}).over.apply(mine(Z.s)?EastFolk:this,arguments)}}
 /* who kneels has the basket beside him on the ground, in reach of his hands */
 {const F=DesertFolk.load;DesertFolk.load=function(g,p,X,Y,H,fx,q){const Z=this.Z.get(p);if(Z&&mine(Z.s)&&/^(gather|sitdown|liedown)$/.test(q))return PeopleArt.bundle(g,p,X-fx*H*.5,Y-H*.02,H);return F.apply(this,arguments)}}
 {const F=DesertFolk.frame;DesertFolk.frame=function(Z,Q,p){if(!mine(Z.s)||Q.go)return F.apply(this,arguments);const L=Q.o,n=L?L.length:Q.n;if(Q.film)return L[Math.max(0,Math.min(n-1,Math.round(Z.pos||0)))];if(Z.o0==null)Z.o0=(p.id%7)*3;
   const f=Math.floor((vt-Z.t)*Q.fps*(speed>1?Math.min(2.2,.7+speed*.3):1)+Z.o0)%n;return L?L[f]:f}}
 {const F=DesertFolk.sheet;DesertFolk.sheet=function(s,q){return mine(s)?s:F.apply(this,arguments)}}
 {const F=DesertLook.of;DesertLook.of=function(p,s){return mine(s)?EastLook.of(p,s):F.apply(this,arguments)}}
 {const F=DesertFolk.put;DesertFolk.put=function(g,s,q,Q,f,k,al,L){if(!L.east)return F.apply(this,arguments);return!L.plain&&EastLook.put(g,s,q,Q,f,k,al,L)||Sheets.put(g,this.key(s,q),Q,f,k,al,0)}}
 {const F=DesertFolk.paint;DesertFolk.paint=function(g,p,pc,s){if(mine(s)){(this.eastSeen||(this.eastSeen=new Set())).add(s);if(this.seen)this.seen.delete(s)}return F.apply(this,arguments)}}
 /* what will be needed soon is fetched before it is needed; two at a time */
 {const F=DesertFolk.tend;DesertFolk.tend=function(){const was=this.tT||0;F.apply(this,arguments);EastLook.tend();if(was>vt||!this.eastSeen)return;let n=0;const S=this.eastSeen;this.eastSeen=null;for(const s of S)for(const q of EastFolk.MOVES(s)){const k=this.key(s,q),z=Sheets.S[k];if(z)z.u=rt;else if(n<2){Sheets.need(k,1);n++}}}}
 DV.on('worldReset',()=>{DesertFolk.eastSeen=null});
}
;

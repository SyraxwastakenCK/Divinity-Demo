/* ---- src/render/smooth.js ---- */
'use strict';
/* ===== Flowing movement for every creature =====
   Many animals and people of the older sets had two to eight drawings to a movement, sixteen animals had one drawing and a rough strip, and the people of
   the northern ages were one picture whose legs were cut off and swung. This file lays the finer pictures over all of them:
     Smooth       the sheets of tools/animaltool/ (dist/assets_20.js): walk, run, standing, grazing, drinking and sleeping of sixteen animals with real
                  footfalls, and two or three new pictures between every two old ones for the other sets. Where one movement gives way to the next the two are
                  laid over each other for a moment; slow movements are blended from picture to picture; legs keep step with the ground really covered.
     SoftPeople   for the people drawn as one picture: their walk, run and breathing are worked out once from the picture itself (hips, knees and feet,
                  or the sway of a long robe; content/people_rig.js) and kept as a small sheet
   While a sheet is not there yet (or its file is missing) the old drawing is used, so nothing depends on it. */
const Smooth={
  A:SMOOTH_ART,got:{},fp:{},V:{},
  /* two files, each fetched when the first picture out of it is wanted: 20 the animals, 21 the people of the first ages. The menu and the opening do not wait for them */
  load(f){if(this.fp[f])return;this.fp[f]=1;const pre=f===21?'sm_a_':'sm_';for(const k in TREE_ASSETS)if(k.startsWith(pre)&&(f===21||!k.startsWith('sm_a_'))){this.got[f]=1;return}dvLoad(f).then(ok=>{if(ok)this.got[f]=1;else(this.er||(this.er={}))[f]=1})},
  need(k){const c=k[0];if(c==='~')return SoftPeople.sheet(k);if(c==='=')return this.V[k]||null;if(!this.A[k])return null;const f=k.startsWith('a_')?21:20;if(!this.got[f]){this.load(f);return null}return Sheets.need('sm_'+k)},
  art(k){return k[0]==='~'?SoftPeople.A[k]:k[0]==='='?(this.V[k]||{}).A:this.A[k]},
  /* an old strip used as a sheet: L its sizes, q its numbers (ax, ay as shares) */
  strip(k,L,n,w,h,q){k='='+k;if(!this.V[k])this.V[k]={L,A:{n,c:n,w,h,ax:q.ax*w,ay:q.ay*h,m:1,z:1,loop:1}};else if(LEAN)this.V[k].L=L;return k},
  /* seen from afar, the full-size pictures only fill the memory: they are let go, and fetched again when somebody comes near */
  slim(){let O;for(const q in Sheets.S){if(!LEAN&&q[0]!=='~'&&!q.startsWith('sm_'))continue;const s=Sheets.S[q];if(!s.L||s.L.length<2)continue;
    if(s.re&&!s.L[0]){s.re=0;if(q[0]==='~')delete Sheets.S[q];else if(LEAN)Sheets.again(q,s);else if((O=Sheets.side(asset(q,''))))O.then(im=>{if(Sheets.S[q]===s&&s.L&&!s.L[0]){s.L[0]=im;s.n=0}else im.close()},()=>{});else{const im=new Image();im.onload=()=>{const go=()=>{if(Sheets.S[q]===s&&!s.L[0]){s.L[0]=im;s.n=0}};im.decode?im.decode().then(go,go):go()};im.src=asset(q,'')}}
    else if(s.L[0]&&s.top>=1&&s.old){const c=s.L[0];s.L[0]=null;s.n=0;if(c.close)c.close();else if(c.getContext)c.width=c.height=0;else{c.onload=null;c.src=''}}s.old=1;s.top=9}},
  state(o){return o._sm&&o._sm.k!==undefined?o._sm:(o._sm={k:'',f:0,u:0,t:-9,vt:-9,p:null,ph:((o.ph||0)*.159)%1,x:o.x,y:o.y})},
  /* how far through its round of steps: ground covered since the last picture over the length of a stride (both in heights of the animal), never faster than legs can go */
  step(o,stride,cap){const S=this.state(o),dt=Math.min(.1,Math.max(0,vt-(S.st||vt)));S.st=vt;const d=Math.hypot(o.x-S.x,o.y-S.y)*ISO_C*1.414;S.x=o.x;S.y=o.y;if(d<2.5&&stride>0)S.ph=(S.ph+Math.min(d/stride,dt*(cap||2.6)))%1;return S.ph},
  one(g,s,A,f,k,al,cut,br){const c=A.c||1;let l=Sheets.lvl(s,k);if(!(s.top<=l))s.top=l;if(l===0&&s.L.w0&&(s.L[0],!Lean.full(s.L)))l=1;if(!s.L[l]){Sheets.soon(s);l=1}const d=1<<l,w=A.w/d,h=A.h/d,fx=f%c*w,fy=(f/c|0)*h;g.globalAlpha=al;
    if(cut>0){const up=Math.max(1,A.ay-cut)/A.h;g.drawImage(s.L[l],fx,fy,w,h*up,-A.ax*k,-(A.ay-cut)*k,A.w*k,A.h*k*up)}   /* standing in water */
    else if(br)g.drawImage(s.L[l],fx,fy,w,h,-A.ax*k*(1-br*.5),-A.ay*k*(1+br),A.w*k*(1-br*.5),A.h*k*(1+br));
    else g.drawImage(s.L[l],fx,fy,w,h,-A.ax*k,-A.ay*k,A.w*k,A.h*k)},
  /* f: the place in the movement, with its fraction; k: screen pixels to a picture pixel; the context stands on the ground point, mirrored already.
     blend: slow movement, two neighbouring pictures are mixed; loop: the last picture leads to the first */
  put(g,o,key,f,k,o2){const s=this.need(key);if(!s)return false;const A=this.art(key),S=this.state(o),al=o2&&o2.al!=null?o2.al:1,cut=o2&&o2.cut||0,br=o2&&o2.br||0,n=A.n,D=o2&&o2.d||.2;
    if(S.k!==key&&S.k&&(S.k==='='+key||key==='='+S.k)){if(S.p)S.p.r*=S.u/k;S.k=key}   /* the finer pictures of the same movement have come */
    if(S.k!==key){if(S.k&&vt-S.vt<.3&&vt>=S.vt)S.p={k:S.k,f:S.f,r:S.u/k};else S.p=null;S.k=key;S.t=vt}
    const u=S.p?Math.min(1,(vt-S.t)/D):1;if(u>=1||u<0)S.p=null;
    f=((f%n)+n)%n;const i=f|0,q=f-i;
    if(S.p){const s1=this.need(S.p.k),A1=this.art(S.p.k);if(s1&&A1)this.one(g,s1,A1,(S.p.f|0)%A1.n,S.p.r*k,al*Math.min(1,2-2*u),cut/k*(1/(S.p.r)),0);else S.p=null}
    const a=S.p?al*Math.min(1,2*u):al;this.one(g,s,A,i,k,a,cut/k,br);
    if(o2&&o2.blend&&q>.04&&!S.p&&(i+1<n||o2.loop))this.one(g,s,A,(i+1)%n,k,a*q,cut/k,br);
    S.f=i;S.u=k;S.vt=vt;g.globalAlpha=al;return true},
  /* ---------- the sixteen animals that had one drawing ---------- */
  want(a){const p=Animals.pose(a),st=a.state;if(p==='walk'||a.vm&&WADDLE[a.spId])return a.run2?'run':'walk';if(p==='eat')return st==='drink'?'drink':'eat';if(p==='sleep')return'sleep';return'idle'},
  sprite(g,a,pc,sid,sc){const sp=a.sp;if(a.ani===2||!this.A[sid+'_walk'])return false;    let q=this.want(a);if(!this.A[sid+'_'+q])q=q==='run'?'walk':q==='drink'?'eat':'idle';const key=sid+'_'+q,A=this.A[key],D=ANIMAL_SPRITES[sid],h=beastH(sp)*(sid!==sp.id&&ANIMAL_SPRITES[sp.id]?D.ph/ANIMAL_SPRITES[sp.id].ph:1)*sc,H=h*pc*ANIMAL_SCALE;if(H<2.5)return true;
    const S=this.state(a);if(!this.need(key)){if(!(S.k&&vt-S.vt<.6&&this.A[S.k]&&this.need(S.k)))return false;   /* the first moment of a movement not seen yet: it holds the last one */
      return this.lay(g,a,S.k,S.f,H/this.A[S.k].px,H,pc)}
    const juv=Eco.juv(a);let f;if(A.st){const slow=a.wade?.8:1;f=this.step(a,A.st*h*slow,a.run2?3.3:2.5)*A.n}else{this.step(a,0);f=(vt*A.fps*(juv?1.2:1)+(a.ph||0)*7)%A.n}
    if(q==='walk'&&this.A[sid+'_run'])this.need(sid+'_run');if(q==='idle')this.need(sid+'_walk');
    return this.lay(g,a,key,f,H/A.px,H,pc,!a.run2)},
  lay(g,a,key,f,k,H,pc,blend){const A=this.A[key],w=A.w*k,flip=a.face>0?-1:1,juv=Eco.juv(a);let sx=a.sx,sy=a.sy,lift=0,rot=0;
    if((a.state==='flee'||a.state==='protect')&&a.stT<.4)lift+=Math.sin(a.stT/.4*Math.PI)*H*.14;if(juv&&!a.vm&&(a.state==='idle'||a.state==='follow')){const c=(vt*.5+a.ph)%3;if(c<.5)lift+=Math.sin(c/.5*Math.PI)*H*.12}
    if(a.vm&&a.hp<.45)rot=Math.sin(this.state(a).ph*6.283)*.03;if(a.state==='climb')sy-=H*.5;if(a.lunge>0){sx+=-flip*Math.sin(a.lunge/.3*Math.PI)*w*.12;rot+=-flip*Math.sin(a.lunge/.3*Math.PI)*.1}if(a.hit>0)sx+=Math.sin(vt*70)*w*.025*a.hit/.35;
    if(a.vm&&a.run2&&!a.wade&&Math.random()<.35*Math.min(1,a.sp.mass))Animals.puff(a,0);if(a.wade&&a.vm&&Math.random()<.3)Animals.puff(a,1);
    g.setTransform(1,0,0,1,0,0);if(!a.wade&&!a._air){const W0=H*(A.w/A.px)*.72,[sw,sh2,ox]=Light.shadowBox(W0*(1-lift/H*.8),0);g.globalAlpha=Light.alpha*(1-lift/H);g.drawImage(TreeSprites.shadow,sx-sw/2+ox,sy-sh2*.3,sw,sh2*.5)}
    g.globalAlpha=1;if(Eco.sel===a.id){g.strokeStyle='#e6bb62';g.lineWidth=Math.max(1.5,H*.03);g.beginPath();g.ellipse(sx,sy,w*.45,w*.13,0,0,6.283);g.stroke()}
    const c=Math.cos(rot),s2=Math.sin(rot);g.setTransform(flip*c,flip*s2,-s2,c,sx,sy-lift);const ok=this.put(g,a,key,f,k,{blend,loop:1,cut:a.wade?H*.3:0,d:key.endsWith('_sleep')?.5:.24});
    g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;if(!ok)return false;
    if(a.wade){const rr=w*.36,ph=(vt*1.6+a.ph)%1;g.strokeStyle='rgba(225,240,250,'+(.55*(1-ph))+')';g.lineWidth=Math.max(1,H*.025);g.beginPath();g.ellipse(sx,sy-lift,rr*(.8+ph*.4),rr*.22*(.8+ph*.4),0,0,6.283);g.stroke();g.strokeStyle='rgba(235,246,255,.6)';g.beginPath();g.ellipse(sx,sy-lift,rr*.75,rr*.16,0,0,6.283);g.stroke()}
    Animals.drawn.push([a,(sx-w/2)/dpr,(sy-lift-H)/dpr,(sx+w/2)/dpr,sy/dpr]);return true}
};
/* ---------- the sets with a few drawings to a movement: camels, lions, deer, desert animals, birds ---------- */
for(const id in ANIMAL_ANIMS)if(!ANIMAL_ANIMS[id].frames&&!ANIMAL_ANIMS[id].id)Object.defineProperty(ANIMAL_ANIMS[id],'id',{value:id,enumerable:false});
/* Animals.drawAnim (animals.js) asks here for its living picture: Q the movement and since when, q its numbers, k screen pixels to a picture pixel */
Smooth.fine=function(g,a,A,Q,q,k){let key=A.id+'_'+Q.seq,Z=this.A[key];const L=Animals.anim[A.id];
  if(!Z||!this.need(key)){const l=L&&(L[Q.seq]||L.idle);if(!l||!l[0])return false;key=this.strip(key,l,q.n,l[0].width/q.n,l[0].height,q);Z=this.V[key].A;if(!Z)return false}   /* no finer pictures (or not yet): the old ones, mixed */
  const nx=Q.seq==='idle'?'lower':Q.seq==='graze'||Q.seq==='drink'||Q.seq==='eat'?'raise':'';if(nx&&this.A[A.id+'_'+nx])this.need(A.id+'_'+nx);   /* the movement that comes next is fetched before it is wanted */
  const m=Z.m,gait=Q.seq==='walk'||Q.seq==='run'||Q.seq==='fly',old=m===1;let f,br=0;
  if(Q.seq==='walk'||Q.seq==='run'){const run=Q.seq==='run',h=a.sp.h*(A.hm||1)*(Eco.juv(a)?Eco.growth(a):1);f=this.step(a,(run?1.55:.78)*h,run?3.1:2.2)*Z.n}   /* the feet keep to the ground: a stride is so many heights long */
  else if(this.step(a,0)<0);
  else if(Q.seq==='idle'){const t=(vt+a.ph*4)%6,T=q.n/q.fps;f=t<T?Math.min(1,t/T)*Z.n%Z.n:0;br=.007*(1+Math.sin(vt*1.9+a.ph))}
  else if(q.loop){f=(vt-Q.t)*q.fps*m+a.ph*3;if(Q.seq==='sleep')br=.006*(1+Math.sin(vt*1.2+a.ph))}
  else{f=Math.min(Z.n-1,(vt-Q.t)*q.fps*m);if(Q.rev)f=Z.n-1-f}
  return this.put(g,a,key,f,k/Z.z,{blend:Q.seq==='fly'?!old:gait?!old&&!a.run2:old?q.fps<6:q.fps*m<16,loop:q.loop,br,d:Q.seq==='fly'||Q.seq==='glide'?.14:.2})};
/* the same for the tribes' people (PeopleArt.frame): fi with its fraction, L the old strip in its sizes */
Smooth.folk=function(g,p,ak,A,fi,k,cut,L){let key='a_'+p.spr+'_'+ak,Z=this.A[key];
  if(!Z||!this.need(key)){if(!L||!L.length||L.wait)return false;key=this.strip(key,L,A.n,A.fw,A.fh,A);Z=this.V[key].A}
  const m=Z.m,slow=ak==='sleep'||ak==='sit',tribe=p.spr.startsWith('tribe');let f=fi*m,loop=slow?1:A.loop||Z.loop&&m>1;
  if(slow&&tribe){const lo=1,hi=A.n-2,T=(hi-lo)/(ak==='sit'?.9:.5);f=(lo+(hi-lo)*(.5-.5*Math.cos((vt/T+(p.ph||0))*3.1416)))*m}   /* the first and the last drawing of these are cut at the edge: it goes to and fro between the others, as one breathes */
  else if(!loop&&ak!=='walk'&&ak!=='run')f=Math.min(Z.n-1,Math.max(0,f));
  const gait=ak==='walk'||ak==='run';return this.put(g,p,key,f,k/Z.z,{blend:gait?m>1&&!p.run:m>1||slow||ak==='idle'||ak==='eat',loop:loop||gait,cut,br:slow||ak==='idle'?.006*(1+Math.sin(vt*1.7+p.ph)):0,d:.18})};
/* ---------- people drawn as one picture ---------- */
const SoftPeople={
  A:{},made:0,mt:-1,H:typeof LEAN!=='undefined'&&LEAN?112:150,
  ok(spr){return!!PEOPLE_RIG[spr]},
  key(spr,q){return'~'+spr+'_'+q},
  sheet(k){const s=Sheets.S[k];if(s){s.u=rt;return s.L?s:null}if(this.mt!==vt){this.mt=vt;this.made=0}if(this.made>=1||Sheets.px>Sheets.TOP*1.1)return null;this.made++;const i=k.lastIndexOf('_');return this.bake(k,k.slice(1,i),k.slice(i+1))},
  /* patches of white paper left between the legs, the staff and the coat when the picture was cut out */
  clean(im,R){const w=im.width,h=im.height,c=el('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);let I;try{I=g.getImageData(0,0,w,h)}catch(e){return im}const d=I.data,y0=h*(R[0]===1?.42:.8)|0,W=new Uint8Array(w*h),st=[];let any=0;
    for(let i=y0*w;i<w*h;i++){const j=i*4,low=i>w*h*.9;if(d[j+3]>40&&Math.min(d[j],d[j+1],d[j+2])>(low?206:232)&&!W[i]){const C=[];st.push(i);W[i]=1;while(st.length){const k=st.pop();C.push(k);const x=k%w;for(const n of[x?k-1:-1,x<w-1?k+1:-1,k-w,k+w])if(n>=y0*w&&n<w*h&&!W[n]&&d[n*4+3]>40&&Math.min(d[n*4],d[n*4+1],d[n*4+2])>214){W[n]=1;st.push(n)}}
      if(C.length>w*h*.0004+(low?1:5)&&(!low||C.length<w*h*.012)){any=1;for(const k of C)d[k*4+3]=0}}}
    for(let i=(h*.88|0)*w;i<w*h;i++){const j=i*4,a=Math.min(d[j],d[j+1],d[j+2]);if(d[j+3]&&d[j+3]<215&&a>150&&Math.max(d[j],d[j+1],d[j+2])-a<30){d[j+3]=0;any=1}}   /* the paper's shadow on the ground */
    if(any)g.putImageData(I,0,0);return any?c:im},
  /* phase u of a walk: where the foot is (-1 ahead .. 1 behind) and how high */
  foot(u,duty){u=((u%1)+1)%1;if(u<duty)return[2*u/duty-1,0];const q=(u-duty)/(1-duty),e=q*q*(3-2*q);return[1-2*e,Math.sin(Math.PI*q)]},
  bake(key,spr,q){const M=PeopleArt.spr[spr],D=CIV_SPRITES[spr],R=PEOPLE_RIG[spr];if(!M||!D||!R||M.wait)return null;let l=0;while(l<M.length-1&&M[l+1].height>=this.H)l++;if(l===0&&M[0]&&!Lean.full(M))return null;const im=this.clean(M[l],R),r=im.height/D.h,H=this.H,s=H/D.h,run=q==='run',n=q==='idle'?12:run?12:16;
    const pad=Math.ceil((run?.2:.13)*H),w=Math.ceil((D.w*s+pad*2)/4)*4,h=Math.ceil(H*1.12/4)*4,c=q==='idle'?4:4,rows=Math.ceil(n/c),cv2=el('canvas');cv2.width=w*c;cv2.height=h*rows;const g=cv2.getContext('2d');g.imageSmoothingQuality='high';
    const y0=h-H-4,strip=(X,Y,sx,sw,sy,sh,dx,dy,dw,dh)=>{if(sw>0&&sh>0)g.drawImage(im,sx*r,sy*r,sw*r,sh*r,X+pad+dx*s,Y+y0+dy*s,dw*s,dh*s)};
    for(let i=0;i<n;i++){const u=i/n,X=(i%c)*w,Y=(i/c|0)*h,sn=Math.sin(6.283*u),s2=Math.sin(12.566*u);g.save();g.beginPath();g.rect(X,Y,w,h);g.clip();const dy=1/s;   /* one row of the sheet at a time */
      if(q==='idle'){const b=.5-.5*Math.cos(6.283*u),waist=D.h*.5;for(let y=0;y<D.h;y+=dy){const t=Math.max(0,1-y/D.h),up=Math.min(1,t*1.7),ch=Math.exp(-Math.pow((y-D.h*.34)/(D.h*.13),2));strip(X,Y,0,D.w,y,dy*1.6,(Math.sin(6.283*u+.6)*.55)*up*up-ch*b*.7,y-b*1.5*up,D.w+ch*b*1.4,dy*1.6)}}
      else{const A=D.h*(run?.17:.115),duty=run?.42:.6,lean=run?.085:.02,bob=(run?-D.h*.022*(1+Math.cos(12.566*(u-.2)))/2*1.6:-D.h*.008*(1-Math.cos(12.566*(u-.05)))/2*1.6);
        if(R[0]===1){const[,hem,sx,xl,xr,f0,f1]=R,hip=hem-D.h*.12,near=f0>=f1?0:1,legs=near?[0,1]:[1,0];
          for(const L of legs){const x0=L?sx:xl,x1=L?xr:sx,fy=L?f1:f0,[p,up]=this.foot(u+(L?.5:0),duty),kn=hip+(fy-hip)*.52,len=fy-hip,fx=p*A,bend=up*D.h*(run?.09:.055),top=hem-4;
            for(let y=top;y<Math.min(D.h,fy+3);y+=dy){const t=(y-hip)/len,k=y<kn?(y-hip)/(kn-hip):1-(y-kn)/(fy-kn+.01);const x=fx*Math.min(1.05,t)-bend*Math.max(0,k)*.9,rise=up*D.h*(run?.075:.04)*Math.max(0,t);strip(X,Y,x0,x1-x0,y,dy*1.7,x0+x,y-rise+(L===near?0:-.4),x1-x0,dy*1.7)}}
          /* the trunk over the hips, down to the hem; what hangs beside the legs (a staff, a cape, a basket) goes with it */
          for(let y=0;y<D.h;y+=dy){const t=1-y/D.h,dx=-lean*D.h*t*t*1.4+sn*.9*t,b=bob*(y<hem?1:Math.max(.0,1-(y-hem)/(D.h-hem)*.6));if(y<hem)strip(X,Y,0,D.w,y,dy*1.7,dx+Math.max(0,(y-hem+14)/14)*sn*-1.1,y+b,D.w,dy*1.7);else{strip(X,Y,0,Math.max(0,xl),y,dy*1.7,dx,y+b,Math.max(0,xl),dy*1.7);strip(X,Y,xr,D.w-xr,y,dy*1.7,dx,y+b,D.w-xr,dy*1.7)}}}
        else{const y1=R[1],fy=R[2],[p0,u0]=this.foot(u,duty),[p1,u1]=this.foot(u+.5,duty),fr=Math.min(p0,p1)*A*.62,bk=Math.max(p0,p1)*A*.5;   /* a robe: its front goes out over the foot that steps, its back trails */
          for(let y=0;y<D.h;y+=dy){const t=1-y/D.h,dx=-lean*D.h*t*t*1.4+sn*.9*t,v=Math.max(0,(y-y1)/(fy-y1)),v2=v*v,e=v2*Math.sin(6.283*(u*2-.18+v*.25))*D.h*.006;strip(X,Y,0,D.w,y,dy*1.7,dx+fr*v2+e,y+bob*(1-v*.75),D.w+(bk-fr)*v2*.8,dy*1.7)}}}
      g.restore()}
    const small=k=>{const e=el('canvas');e.width=Math.max(1,Math.ceil(cv2.width/k));e.height=Math.max(1,Math.ceil(cv2.height/k));const x=e.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(cv2,0,0,e.width,e.height);return e},a2=small(2);
    this.A[key]={n,c,w,h,ax:pad+D.ax*D.w*s,ay:y0+D.ay*H,px:H,st:q==='walk'?.115*2/.6*1.02:.17*2/.42*1.02};return Sheets.S[key]={u:rt,L:[cv2,a2,small(4)]}},
  /* one person: true when drawn here. sx,sy the ground point; H the height on the screen */
  draw(g,p,H,flip,sx,sy,wade){const mv=p.moving&&!(p.lunge>0),q=mv?(p.run?'run':'walk'):'idle',key=this.key(p.spr,q);if(!this.sheet(key))return false;const A=this.A[key],S=Smooth.state(p);let f;
    if(mv){f=Smooth.step(p,A.st*HUMAN.h*1.1*PeopleArt.scale(p),p.run?3.3:2.4)*A.n}else{Smooth.step(p,0);f=(vt*3.2+(p.ph||0)*5)%A.n}
    g.setTransform(flip,0,0,1,sx,sy);const ok=Smooth.put(g,p,key,f,H/A.px,{blend:!p.run,loop:1,cut:wade*H,d:.2});g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;return ok}
};

;

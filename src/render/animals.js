/* ---- src/render/animals.js ---- */
'use strict';
/* ===== Animal rendering =====
   Poses: stand (idle, gentle breathing), walk (15-frame cycle from the walk GIF, faster when running), eat (grazing,
   eating, drinking, fishing), sleep (sleeping, resting, hibernating) and death (the sleeping pose, desaturated, fading).
   Sprites face left; they are mirrored when walking right. Every pose comes from a mip chain, so nothing is stretched. */
/* How tall the animals are drawn beside people (HUMAN.h, .78 cells for about 1.7 m) and doors: sp.h in the content is the measure the simulation reckons with and stays as it is */
const BEAST_K={horse_saddled:.94,horse_spotted:.94,bison:.84,cow:.76,camel:.77,deer:.78,sheep:.72,goat:.68,pig:.76,wolf:.74,arctic_wolf:.74,brown_bear:.82,black_bear:.76,lion:.7,boar:.78,dog:.74,rabbit:.72,hare:.72,squirrel:.74,eagle:.8,vulture:.8},beastH=sp=>sp.h*(BEAST_K[sp.id]||.76);
const ANIMAL_SCALE=1.0,NEST_SCALE=.84;   // NEST_SCALE: the plain nest's width in cell heights           // drawn size relative to the species height in src/content/animals.js
const HOP={rabbit:1,hare:1,squirrel:1},WADDLE={hedgehog:1};   // movement styles drawn on top of the sprite poses
const asset=(key,src)=>(window.TREE_ASSETS&&TREE_ASSETS[key])||src;
const Animals={
  spr:{},drawn:[],far:[],
  async load(){
    const img=src=>Lean.img(src,'Missing animal image: ');
    await Promise.all(Object.keys(ANIMAL_SPRITES).map(async id=>{
      const S={},src=ANIMAL_SPRITES[id].src||id,tn=ANIMAL_SPRITES[id].tint||null;for(const p of['stand','eat','sleep','walk']){const key=src+'_'+p;S[p]=await img(asset(key,'assets/animals/'+key+'.png'))}
      for(const p of['stand','eat','sleep'])TreeSprites.lazy(S,p+'M',()=>TreeSprites.mips(S[p],tn));
      if(typeof DRINK_MUZZLE!=='undefined'&&DRINK_MUZZLE[src]){const key=src+'_drink';const dim=await img(asset(key,'assets/animals/'+key+'.png'));TreeSprites.lazy(S,'drinkM',()=>TreeSprites.mips(dim,tn))}   /* the eating pose without its food, over a pool (tools/drinktool.py) */
      TreeSprites.lazy(S,'deadM',()=>TreeSprites.mips(S.sleep,{c:'#8c8a86',a:.75}));
      TreeSprites.lazy(S,'walkM',()=>{if(LEAN)return Lean.chain(S.walk,tn&&(b=>TreeSprites.tinted(b,tn)),40);const w=TreeSprites.tinted(S.walk,tn),L=[w];let c=w;while(c.height>=40){const n=el('canvas');n.width=Math.max(1,c.width>>1);n.height=Math.max(1,c.height>>1);const g=n.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,n.width,n.height);L.push(n);c=n}return L});
      this.spr[id]=S;}));
    /* frame-by-frame animals (src/content/animal_anims.js): every sequence strip and carcass stage with its mip chain */
    if(typeof ANIMAL_ANIMS!=='undefined')await Promise.all(Object.keys(ANIMAL_ANIMS).map(async id=>{const A=ANIMAL_ANIMS[id],S={};if(A.frames){this.anim[id]=await this.loadBeast(id,A,img);return}
      const chain=im=>{if(LEAN)return Lean.chain(im,null,40);const L=[TreeSprites.tinted(im,null)];let c=L[0];while(c.height>=40){const n=el('canvas');n.width=Math.max(1,c.width>>1);n.height=Math.max(1,c.height>>1);const g=n.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,n.width,n.height);L.push(n);c=n}return L};
      for(const q in A.seq){const k=id+'_'+q,im=await img(asset(k,'assets/animals/'+k+'.png'));TreeSprites.lazy(S,q,()=>chain(im))}
      for(const c of A.carcass){const k=id+'_'+c.id,im=await img(asset(k,'assets/animals/'+k+'.png'));TreeSprites.lazy(S,'c_'+c.id,()=>chain(im))}
      this.anim[id]=S}));
    /* nests (src/content/nest_art.js) and the egg */
    this.nestArt={};if(typeof NEST_ART!=='undefined')for(const id in NEST_ART){const N=NEST_ART[id],S={n:[],egg:null};
      const chain=im=>{if(LEAN)return Lean.chain(im,null,40);const L=[TreeSprites.tinted(im,null)];let c=L[0];while(c.height>=40){const n=el('canvas');n.width=Math.max(1,c.width>>1);n.height=Math.max(1,c.height>>1);const g=n.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,n.width,n.height);L.push(n);c=n}return L};
      for(let k=0;k<N.nests.length;k++){const key=id+'_nest_'+k;S.n.push(chain(await Lean.real(await img(asset(key,'assets/animals/'+key+'.png')))))}
      const ek=id+'_egg';S.egg=chain(await Lean.real(await img(asset(ek,'assets/animals/'+ek+'.png'))));this.nestArt[id]=S}
    /* blood: a pool spreading under a carcass (6 frames), splatters and drops for wounds and trails */
    this.bl={pool:[],splat:[]};for(const k of['pool','splat'])for(let i=0;i<6;i++){const n='blood_'+k+'_'+i;this.bl[k].push(TreeSprites.tinted(await Lean.real(await img(asset(n,'assets/animals/'+n+'.png'))),null))}
  },
  anim:{},
  /* which sequence a frame-by-frame animal plays. Loops: idle, walk, run, sleep, graze, feed, drink. Transitions play once,
     in full, between them: standing -> settle -> sleep -> wake (or settle played backwards) -> standing;
     standing -> lower -> graze -> raise -> standing. An attack (pounce, claw swipe; a cub's play) plays once, then back. */
  /* a bird: take-off and landing play once, in full; in the air it flaps (heading somewhere, climbing) or glides; a lunge
     at a rival is the ground attack or, in the air, the aerial one; sleeping and sitting on the nest settle down */
  seqBird(a,A){const Q=A.seq,st=a.state,S=a._an||(a._an={seq:'idle',t:vt,rev:0}),go=(q,r)=>{if(S.seq!==q||S.rev!==(r?1:0)){S.seq=q;S.t=vt;S.rev=r?1:0}},done=q=>(vt-S.t)*Q[q].fps>=Q[q].n;
    if(st==='takeoff'){go('takeoff');return S}
    if(st==='landing'){go('landing');return S}
    if(a.alt>.02){if(S.seq==='aattack'&&!done('aattack'))return S;if(a.lunge>0&&Q.aattack){S.seq='aattack';S.t=vt;S.rev=0;return S}go(a.flap||a.flapNow?'fly':'glide');return S}
    if(S.seq==='attack'&&!done('attack'))return S;
    if(a.lunge>0&&Q.attack){S.seq='attack';S.t=vt;S.rev=0;return S}
    if(st==='sleep'||st==='nest'||st==='rest'||st==='dead'){if(S.seq==='settle'&&!S.rev&&done('settle'))go('sleep');else if(S.seq!=='sleep'&&!(S.seq==='settle'&&!S.rev))go('settle');return S}
    if(S.seq==='sleep'){go('settle',1);return S}
    if(S.seq==='settle'&&S.rev&&!done('settle'))return S;
    if(st==='feed'||st==='drink'){go(st==='feed'&&a.ph>3.1?'perchfeed':'feed');return S}
    go(a.vm?'walk':'idle');return S},
  seqOf(a,A){if(a.sp.fly)return this.seqBird(a,A);const Q=A.seq,p=this.pose(a),st=a.state;
    let want=p==='sleep'?'sleep':p==='eat'?(st==='drink'&&Q.drink?'drink':Q.graze&&a.sp.diet!=='carnivore'?'graze':Q.feed?'feed':Q.graze?'graze':'idle'):p==='walk'?(a.run2&&Q.run?'run':'walk'):'idle';
    const S=a._an||(a._an={seq:want,t:vt,rev:0}),go=(q,rev)=>{S.seq=q;S.t=vt;S.rev=rev?1:0};
    const wake=()=>Q.wake?go('wake'):Q.settle?go('settle',1):go(want);
    if(a.lunge>0&&(Q.attack||Q.play)&&S.seq!=='attack'&&S.seq!=='attack2'&&S.seq!=='play'){go(Q.play&&!Q.attack?'play':Q.attack2&&Math.random()<.5?'attack2':'attack');return S}
    if(!Q.attack&&Q.play&&want==='idle'&&a.ani!==2&&Eco.juv(a)&&(vt*.12+a.ph)%1<.06&&S.seq==='idle')go('play');   /* cubs pounce on each other at play */
    for(let k=0;k<3;k++){const q=Q[S.seq];if(q&&!q.loop&&(vt-S.t)*q.fps>=q.n){   /* a transition has played out: on to what comes next */
        if(S.seq==='settle'&&!S.rev)go('sleep');else if(S.seq==='lower')go(want==='drink'&&Q.drink?'drink':'graze');
        else go(want==='sleep'&&Q.settle?'settle':want==='graze'&&Q.lower?'lower':want)}else break}
    const c=S.seq,q=Q[c],trans=q&&!q.loop,asleep=c==='sleep'||c==='settle'&&!S.rev,grazing=c==='graze'||c==='lower'||c==='drink'&&!!Q.lower;   /* head down: grazing, or drinking for sets with a lowering sequence */
    if(trans&&(c==='attack'||c==='attack2'||c==='play'||c==='wake'||c==='raise'||c==='lower'||c==='settle'))return S;   /* let it play out */
    if(want==='sleep'){if(!asleep)grazing&&Q.raise?go('raise'):go(Q.settle?'settle':'sleep')}
    else if(asleep)wake();
    else if(want==='graze'){if(!grazing)go(Q.lower?'lower':'graze');else if(c==='drink')go('graze')}
    else if(want==='drink'&&Q.lower){if(c==='graze')go('drink');else if(c!=='drink'&&c!=='lower')go('lower')}   /* down to the water the same way as to the grass, and up again after */
    else if(grazing)go(Q.raise?'raise':want);
    else if(c!==want)S.seq=want;
    return S},
  drawAnim(g,a,pc,A,S,sc){if(A.frames)return this.drawBeast(g,a,pc,A,S,sc);
    const sp=a.sp,corpse=a.ani===2,H=beastH(sp)*(A.hm||1)*sc*pc*ANIMAL_SCALE;if(H<2.5)return;const flip=a.face>0?1:-1;   /* these sprites face right */
    let L,fx=0,fw,ax,ay,al=1;
    if(corpse&&A.carcass.length){const f=a.m0?a.meat/a.m0:0,st=f>.7&&a.t<DAY*.8?0:f>.15?1:f>0?2:3,C=A.carcass[Math.min(st,A.carcass.length-1)];   /* by the meat left on it */
      L=S['c_'+C.id];ax=C.ax;ay=C.ay;al=a.bt!=null&&a.t-a.bt>DAY*2?Math.max(0,1-(a.t-a.bt-DAY*2)/DAY):1}   /* fresh, torn open, a skeleton, bleached bones */
    else if(corpse){const qk=A.seq.sleep?'sleep':A.seq.idle?'idle':Object.keys(A.seq)[0],q=A.seq[qk];if(!q||!S[qk])return;   /* a set with no sleeping drawing lies still in another pose */
      L=S.sleepD||(S.sleepD=S[qk].map(c=>TreeSprites.tinted(c,{c:'#8c8a86',a:.6})));ax=q.ax;ay=q.ay;a._f=0;a._q=q;al=Math.max(.15,Math.min(1,.25+(a.m0?a.meat/a.m0:0)))}   /* no carcass drawings: lies still, greying, fading */
    else{const Q=this.seqOf(a,A),q=A.seq[Q.seq]||A.seq.idle;L=S[Q.seq]||S.idle;if(!q||!L)return;ax=q.ax;ay=q.ay;let f;
      if(Q.seq==='walk'||Q.seq==='run')f=Math.floor(a.anim*(Q.seq==='run'?.42:.55));   /* the stride follows the ground covered */
      else if(Q.seq==='idle'){const t=(vt+a.ph*4)%6;f=t<1.25?Math.floor(t*q.fps):0}   /* stands still, now and then looks round and chews */
      else if(q.loop)f=Math.floor((vt-Q.t)*q.fps+a.ph*3);
      else{f=Math.min(q.n-1,Math.floor((vt-Q.t)*q.fps));if(Q.rev)f=q.n-1-f}
      a._f=((f%q.n)+q.n)%q.n;a._q=q}
    const k0=H/A.px;let l=L.length-1;const full=L.w0?{width:L.w0,height:L.h0}:L[0];while(l>0&&L[l].height<full.height*k0)l--;const im=L[l],r=im.width/full.width;
    let w,h;if(corpse&&A.carcass.length){fw=im.width;w=fw/r*k0*1.25;h=im.height/r*k0*1.25}else{fw=im.width/a._q.n;fx=a._f*fw;w=fw/r*k0;h=im.height/r*k0}
    g.setTransform(1,0,0,1,0,0);
    if(A.gs&&!corpse&&!a._air){const[sw,sh2,ox]=Light.shadowBox(w*.55,0);g.globalAlpha=Light.alpha*.85;g.drawImage(TreeSprites.shadow,a.sx-sw/2+ox,a.sy-sh2*.3,sw,sh2*.5)}   /* frames drawn without a ground shadow get the game's own, like the sprite animals */
    g.globalAlpha=al;
    if(Eco.sel===a.id&&!corpse){g.strokeStyle='#e6bb62';g.lineWidth=Math.max(1.5,H*.03);g.beginPath();g.ellipse(a.sx,a.sy,w*.4,w*.12,0,0,6.283);g.stroke()}
    g.setTransform(flip,0,0,1,a.sx,a.sy);if(corpse||!Smooth.fine(g,a,A,a._an,a._q,k0))g.drawImage(im,fx,0,fw,im.height,-ax*w,-ay*h,w,h);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
    if(corpse&&a.bloody&&A.carcass.length&&a.t<DAY*1.6&&this.bl){   /* the carcass picture has its own patch of ground: its blood is drawn over it, spreading out in front */
      const f=Math.min(5,Math.floor(a.t/(DAY*.05))),bi=this.bl.pool[f],bw=w*.62*bi.width/this.bl.pool[5].width,bh=bw*bi.height/bi.width;
      g.globalAlpha=Math.max(0,Math.min(1,1.8-a.t/(DAY*.9)))*.9;g.drawImage(bi,a.sx-bw/2+flip*w*.04,a.sy-bh*(f<2?.7:.35)+h*.04,bw,bh);g.globalAlpha=1}
    if(!corpse){
      if(a.vm&&a.run2&&Math.random()<.4)this.puff(a,0);this.drawn.push([a,(a.sx-w/2)/dpr,(a.sy-H)/dpr,(a.sx+w/2)/dpr,a.sy/dpr])}
  },
  pose(a){
    if(a.ani===2)return'dead';const st=a.state;
    if(st==='rest'&&a.sp.restStand&&!(Folk.ctx&&Folk.ctx.night))return'stand';   /* by day a camel rests on its feet */
    if(st==='sleep'||st==='hibernate'||st==='rest'||st==='down'||st==='wallow'||st==='freeze'||st==='curl')return'sleep';
    if((st==='graze'||st==='eat')&&a.vm&&!WADDLE[a.spId])return'walk';   /* a step on to the next tuft */
    if(st==='graze'||st==='eat'||st==='feed'||st==='drink'||st==='fish'){
      if((st==='graze'||st==='eat')&&a.sp.diet!=='carnivore'){const c=(vt*.16+a.ph*.159)%1;if(c>.8)return'stand'}   // lifts its head now and then: chewing, watching for danger
      return'eat'}
    if(a.vm&&WADDLE[a.spId])return'stand';                                  // no usable walk cycle: waddles in its standing pose
    return a.vm?'walk':'stand';
  },
  draw(g,a,pc){
    if(a.hid)return;   /* down its burrow */
    if(a.ani===3){this.drawNest(g,a,pc);return}
    if(a.sp&&a.sp.fly&&a.ani!==2&&(a.state==='nest'||a.nestId)&&typeof Birds!=='undefined'){const n=Birds.myNest(a)||Birds.nest(a),B=n&&this.nestBox(n,pc);   /* sitting in the nest: up in its cup */
      if(B&&Math.hypot(n.x-a.x,n.y-a.y)<.9){const s0=a.sy,x0=a.sx;this.screen(n);a.sx=n.sx+B.cx;a.sy=n.sy+B.cy+B.h*.08;a.dk=n.dk+.1;a._air=1;this.drawOne(g,a,pc);a._air=0;a.sx=x0;a.sy=s0;return}}
    if(a.alt>.02&&a.ani!==2){const s0=a.sy,w=beastH(a.sp)*pc*ANIMAL_SCALE*1.5,f=1/(1+a.alt*.35);   /* a bird in the air: its shadow on the ground below, the bird lifted */
      g.setTransform(1,0,0,1,0,0);const[sw,sh2,ox]=Light.shadowBox(w*f,0);g.globalAlpha=Light.alpha*.75*f;g.drawImage(TreeSprites.shadow,a.sx-sw/2+ox,s0-sh2*.3,sw,sh2*.5);g.globalAlpha=1;
      a.sy=s0-a.alt*pc*ANIMAL_SCALE;a._air=1;this.drawOne(g,a,pc);a.sy=s0;a._air=0;return}
    this.drawOne(g,a,pc)},
  /* a nest: its picture (the plain one, or one on a rock ledge) and the egg in its cup; nestBox gives the cup's place */
  nestBox(n,pc){const N=NEST_ART[n.spId];if(!N)return null;const v=Math.min(n.v,N.nests.length-1),art=N.nests[v],w=art.w/N.nests[0].w*NEST_SCALE*pc*ANIMAL_SCALE,h=w*art.h/art.w;
    return{art,v,w,h,cx:(art.cup[0]-art.ax)*w,cy:(art.cup[1]-art.ay)*h,w0:N.nests[0].w/art.w*w}},
  drawNest(g,n,pc){const N=NEST_ART[n.spId],S=this.nestArt&&this.nestArt[n.spId],B=S&&this.nestBox(n,pc);if(!B)return;const{art,v,w,h}=B,L=S.n[v];if(h<2)return;
    let l=L.length-1;while(l>0&&L[l].height<h)l--;
    g.setTransform(1,0,0,1,0,0);const x0=n.sx-art.ax*w,y0=n.sy-art.ay*h;g.drawImage(L[l],x0,y0,w,h);
    if(n.egg){const E=S.egg,ew=B.w0*.17,eh=ew*N.egg.h/N.egg.w;let k=E.length-1;while(k>0&&E[k].height<eh)k--;g.drawImage(E[k],n.sx+B.cx-ew/2,n.sy+B.cy-eh*.7,ew,eh)}},
  drawAir(g,pc){for(const a of this.air)this.draw(g,a,pc)},
  drawOne(g,a,pc){
    {const jv=a.ani===2?a.juv:Eco.juv(a),an=a.breed&&a.sp.breeds&&a.sp.breeds[a.breed]||a.sp.anims,id=an?(jv&&an.juv?an.juv:a.sex==='F'&&an.F?an.F:an.M):a.sp.id,   /* a set per sex and for the young (lion, lioness, cub) */
       A0=typeof ANIMAL_ANIMS!=='undefined'&&ANIMAL_ANIMS[id],aid=a.ani===2&&A0&&!A0.carcass.length&&an&&ANIMAL_ANIMS[a.sex==='F'&&an.F?an.F:an.M]&&ANIMAL_ANIMS[a.sex==='F'&&an.F?an.F:an.M].carcass.length?(a.sex==='F'&&an.F?an.F:an.M):id,   /* a young one's carcass: the grown set's, smaller */
       A=A0&&ANIMAL_ANIMS[aid],S2=A&&this.anim[aid];
     if(S2){this.drawAnim(g,a,pc,A,S2,(jv?(an&&an.juv?.4+.5*Math.min(1,a.age/a.sp.mature):.55+.45*Math.min(1,a.age/a.sp.mature)):1)*Math.sqrt(a.g.size));return}}
    const sp=a.sp,corpse=a.ani===2,juv=corpse?a.juv:Eco.juv(a),sid=juv&&sp.juvenile?sp.juvenile:sp.id,D=ANIMAL_SPRITES[sid],S=this.spr[sid];if(!S)return;
    const sc=sid!==sp.id?.75+.35*Math.min(1,a.age/sp.mature):(juv?Eco.growth(a):1)*Math.sqrt(a.g.size);
    if(!corpse&&Smooth.sprite(g,a,pc,sid,sc))return;   /* drawn frame by frame (smooth.js) */
    const pose=this.pose(a),R=pose==='walk'?D.walkR:pose==='dead'?D.sleepR:D[pose+'R'];
    const H=beastH(sp)*(sid!==sp.id?D.ph/ANIMAL_SPRITES[sp.id].ph:1)*sc*pc*ANIMAL_SCALE*R;if(H<2.5)return;
    let sx=a.sx,sy=a.sy,lift=0,rot=0;const flip=a.face>0?-1:1;let im,fx=0,fw,ax,ay;
    if(pose==='walk'){const L=S.walkM,n=D.walk[4];let l=L.length-1;while(l>0&&L[l].height<H)l--;im=L[l];fw=im.width/n;fx=(Math.floor(a.anim)%n)*fw;ax=D.walk[0];ay=D.walk[1]}
    else{const L=pose==='eat'&&a.state==='drink'&&S.drinkM?S.drinkM:S[(pose==='dead'?'dead':pose)+'M'];let l=L.length-1;while(l>0&&L[l].height<H)l--;im=L[l];fw=im.width;const an=D[pose==='dead'?'sleep':pose];ax=an[0];ay=an[1]}
    const k=H/im.height,w=fw*k,live=!corpse;
    /* ---- procedural animation on top of the sprite poses ---- */
    if(live){
      if(pose==='stand'&&!a.vm)sy+=Math.sin(vt*2.2+a.ph)*H*.006;                 // breathing
      if(pose==='sleep')sy+=Math.sin(vt*1.1+a.ph)*H*.004;
      if(a.vm&&HOP[a.spId]){const h=Math.abs(Math.sin(a.anim*.42));lift=h*H*(a.run2?.26:.13)}           // rabbits, hares, squirrels bound along
      else if(a.vm&&WADDLE[a.spId]){lift=Math.abs(Math.sin(a.anim*1.3))*H*.05;rot=Math.sin(a.anim*1.3)*.07}
      else if(a.vm&&a.hp<.45)lift=Math.abs(Math.sin(a.anim*.9))*H*.035;            // limping when hurt
      if((a.state==='flee'||a.state==='protect')&&a.stT<.4)lift+=Math.sin(a.stT/.4*Math.PI)*H*.14;   // startled jump as it bolts
      if(juv&&!a.vm&&(a.state==='idle'||a.state==='follow')){const c=(vt*.5+a.ph)%3;if(c<.5)lift+=Math.sin(c/.5*Math.PI)*H*.12}   // young ones frolic
      if(a.vm&&a.run2&&!a.wade&&!HOP[a.spId])rot=-flip*.035;                       // leaning into a sprint
      if(a.state==='climb')sy-=H*.5;
      if(a.lunge>0)sx+=-flip*Math.sin(a.lunge/.3*Math.PI)*w*.12;                       // bite lunge toward the prey
      if(a.hit>0)sx+=Math.sin(vt*70)*w*.025*a.hit/.35;                                 // flinch when wounded
      if(a.vm&&a.run2&&!a.wade&&Math.random()<.35*Math.min(1,sp.mass))this.puff(a,0);   // dust kicked up when running
      if(a.wade&&a.vm&&Math.random()<.3)this.puff(a,1);                                 // splashes when wading
    }
    const al=corpse?Math.max(.15,Math.min(1,.25+(a.m0?a.meat/a.m0:0))):1,wade=live&&a.wade?.3:0;
    g.setTransform(1,0,0,1,0,0);
    if(!wade){const[sw,sh2,ox]=Light.shadowBox(w*.72*(1-lift/H*.8),0);g.globalAlpha=al*Light.alpha*(1-lift/H);g.drawImage(TreeSprites.shadow,sx-sw/2+ox,sy-sh2*.3,sw,sh2*.5)}
    g.globalAlpha=al;
    if(Eco.sel===a.id&&live){g.strokeStyle='#e6bb62';g.lineWidth=Math.max(1.5,H*.03);g.beginPath();g.ellipse(sx,sy,w*.45,w*.13,0,0,6.283);g.stroke()}
    const c=Math.cos(rot),s2=Math.sin(rot);g.setTransform(k*flip*c,k*flip*s2,-k*s2,k*c,sx,sy-lift);
    if(wade){const cut=ay*im.height-im.height*ay*wade;g.drawImage(im,fx,0,fw,cut,-ax*fw,-ay*im.height+im.height*ay*wade,fw,cut);   // half under water
      g.setTransform(1,0,0,1,0,0);const rr=w*.42,ph=(vt*1.6+a.ph)%1;g.strokeStyle='rgba(225,240,250,'+(.55*(1-ph))+')';g.lineWidth=Math.max(1,H*.025);
      g.beginPath();g.ellipse(sx,sy-lift,rr*(.8+ph*.4),rr*.22*(.8+ph*.4),0,0,6.283);g.stroke();g.strokeStyle='rgba(235,246,255,.6)';g.beginPath();g.ellipse(sx,sy-lift,rr*.75,rr*.16,0,0,6.283);g.stroke()}
    else g.drawImage(im,fx,0,fw,im.height,-ax*fw,-ay*im.height,fw,im.height);
    g.globalAlpha=1;g.setTransform(1,0,0,1,0,0);
    if(live)this.drawn.push([a,(sx-w/2)/dpr,(sy-lift-H)/dpr,(sx+w/2)/dpr,sy/dpr]);
  },
  /* dust puffs and water splashes, in world space so they stay where they were kicked up */
  fx:[],
  /* calls: rings rising from the caller's head toward where it faces (alarm, contact, roar/howl, the rut's bellow, grief) */
  calls:[],CALLC:{alarm:[255,110,60],contact:[235,245,255],roar:[255,206,110],rut:[255,160,210],grief:[150,175,255]},
  call(a,kind){if(kind==='alarm')for(const c of this.calls)if(c.kind===kind&&c.g&&c.g===a.group)return;   /* one of the herd gives the alarm: the others follow it, they do not all shout */
    if(this.calls.length>120)this.calls.shift();this.calls.push({id:a.id,kind,t:0,g:a.group||0})},
  drawCalls(){const dt=Math.min(.1,Math.max(0,vt-(this.lc||vt)));this.lc=vt;const L=this.calls;if(!L.length)return;const pc=W.K*cam.z*dpr;ctx.setTransform(1,0,0,1,0,0);
    for(let i=L.length-1;i>=0;i--){const c=L[i];c.t+=dt;const a=Eco.byId.get(c.id);if(c.t>1.3||!a){L.splice(i,1);continue}
      const u=c.t/1.3,x=Iso.sx(a.x,a.y)+a.face*a.sp.h*pc*.35,y=Iso.sy(a.x,a.y)-a.sp.h*pc*.9,col=this.CALLC[c.kind]||this.CALLC.contact;
      const lw=Math.max(1.2,pc*.045);ctx.lineCap='round';
      for(let k=0;k<2;k++){const v=u-k*.24;if(v<0||v>1)continue;const r=(.16+v*.5)*pc*Math.max(.6,Math.min(1.4,a.sp.h)),al=(1-v)*.75;
        const arc=()=>{ctx.beginPath();if(c.kind==='alarm'||c.kind==='grief')ctx.arc(x,y,r,-Math.PI*.85,-Math.PI*.15);else ctx.arc(x,y,r,a.face>0?-.75:Math.PI-.75,a.face>0?.75:Math.PI+.75);ctx.stroke()};
        ctx.lineWidth=lw*1.9;ctx.strokeStyle='rgba(20,14,10,'+(.45*al)+')';arc();   /* a dark edge so the call reads on any ground */
        ctx.lineWidth=lw;ctx.strokeStyle='rgba('+col[0]+','+col[1]+','+col[2]+','+al+')';arc()}}},
  puff(a,wet){if(this.fx.length>400)return;const r=a.sp.h*(.18+Math.random()*.12);this.fx.push({x:a.x+a.face*-.25*a.sp.h+(Math.random()-.5)*.2,y:a.y+(Math.random()-.5)*.1,t:0,r,wet,vx:-a.face*.25,life:wet?.5:.9})},
  drawFx(){const dt=Math.min(.1,Math.max(0,vt-(this.lt||vt)));this.lt=vt;ctx.setTransform(1,0,0,1,0,0);const F=this.fx;if(!F.length)return;const K=W.K,z=cam.z;
    for(let i=F.length-1;i>=0;i--){const p=F[i];p.t+=dt;if(p.t>p.life){F[i]=F[F.length-1];F.pop();continue}p.x+=p.vx*dt;
      const u=p.t/p.life,x=Iso.sx(p.x,p.y),y=Iso.sy(p.x,p.y),r=p.r*K*z*dpr*(.6+u*1.4);if(r<.5)continue;
      if(p.wet){ctx.fillStyle='rgba(230,244,255,'+(.6*(1-u))+')';ctx.beginPath();ctx.arc(x,y-r*Math.sin(u*Math.PI)*1.2,r*.35,0,6.283);ctx.arc(x+r*.5,y-r*Math.sin(u*Math.PI)*.8,r*.25,0,6.283);ctx.fill()}
      else{ctx.fillStyle='rgba(176,156,120,'+(.32*(1-u))+')';ctx.beginPath();ctx.ellipse(x,y-r*.35,r,r*.6,0,0,6.283);ctx.fill()}}},
  /* blood on the ground: pools under the carcasses of the killed, splatters where a blow landed, drops along a
     wounded animal's trail; they darken and fade as they dry */
  blood(){if(typeof Snow!=='undefined')Snow.draw();   /* tracks in the snow */
    const K=W.K,z=cam.z,pc=K*z*dpr,BL=this.bl;if(!BL)return;ctx.setTransform(1,0,0,1,0,0);
    if(Eco.corpses)for(const c of Eco.corpses){if(!c.bloody||c.t>DAY*1.6||c.sp.bones)continue;const x=Iso.sx(c.x,c.y),y=Iso.sy(c.x,c.y);if(x<-200||y<-200||x>cv.width+200||y>cv.height+200)continue;
      const f=Math.min(5,Math.floor(c.t/(DAY*.05))),im=BL.pool[f],W0=(.7+.22*Math.sqrt(c.sp.mass))*pc*1.15,w=W0*im.width/BL.pool[5].width,h=w*im.height/im.width;
      ctx.globalAlpha=Math.max(0,Math.min(1,1.8-c.t/(DAY*.9)))*.95;ctx.drawImage(im,x-w/2,y-h*(f<2?.82:.55),w,h)}
    const B=Eco.blood;if(B&&B.length)for(const b of B){const x=Iso.sx(b.x,b.y),y=Iso.sy(b.x,b.y);if(x<-60||y<-60||x>cv.width+60||y>cv.height+60)continue;
      const r=b.s*pc*2.6;if(r<1.5)continue;const im=BL.splat[b.v||0],h=r*im.height/im.width,fl=b.r>3.14?-1:1;
      ctx.globalAlpha=Math.max(0,1-b.t/(DAY*.9))*(b.t<2?1:.85);ctx.setTransform(fl,0,0,1,x,y);ctx.drawImage(im,-r/2,-h/2,r,h);ctx.setTransform(1,0,0,1,0,0)}
    ctx.globalAlpha=1;
  },
  screen(a){a.sx=Iso.sx(a.x,a.y);a.sy=Iso.sy(a.x,a.y);a.dk=a.x+a.y},   /* ground-contact point and its isometric depth */
  /* animals and carcasses in view, appended to the tree list so they are depth-sorted together */
  air:[],
  collect(vis,x0,x1,y0,y1){this.drawn.length=0;this.air.length=0;if(!Eco.list)return;
    for(const a of Eco.list)if(a.x>x0-3&&a.x<x1+3&&a.y>y0-3&&a.y<y1+3){if(a.alt>.4){this.screen(a);this.air.push(a);continue}if(a.x>x0&&a.x<x1&&a.y>y0&&a.y<y1){this.screen(a);vis.push(a)}}   /* birds high up are drawn over everything (drawAir) */
    if(typeof Birds!=='undefined')for(const n of Birds.nests)if(n.x>x0&&n.x<x1&&n.y>y0&&n.y<y1){this.screen(n);n.dk-=.08;vis.push(n)}
    for(const c of Eco.corpses)if(c.x>x0&&c.x<x1&&c.y>y0&&c.y<y1){this.screen(c);vis.push(c)}},
  drawFar(pc){
    this.drawn.length=0;if(!Eco.list)return;const K=W.K,z=cam.z,IV=Iso.view(),hw=IV.hw+1,hh=IV.hh+1.5,cx=IV.cx,cy=IV.cy,L=this.far;L.length=0;
    for(const a of Eco.list)if(Math.abs(a.x-cx)<hw&&Math.abs(a.y-cy)<hh){this.screen(a);L.push(a)}
    for(const c of Eco.corpses)if(Math.abs(c.x-cx)<hw&&Math.abs(c.y-cy)<hh){this.screen(c);L.push(c)}
    if(typeof Birds!=='undefined')for(const n of Birds.nests)if(Math.abs(n.x-cx)<hw&&Math.abs(n.y-cy)<hh){this.screen(n);n.dk-=.08;L.push(n)}
    Trees.sift(L,pc);L.sort((a,b)=>a.dk-b.dk);for(const a of L)this.draw(ctx,a,pc);
  },
  pick(x,y){let best=null;for(const d of this.drawn){const[a,x0,y0,x1,y1]=d;const pad=Math.max(0,8-(x1-x0))/2;if(x>=x0-pad&&x<=x1+pad&&y>=y0-pad&&y<=y1+pad&&(!best||a.y>best.y))best=a}return best}
};
/* (weather on screen: WeatherFX in src/render/fx.js) */

;

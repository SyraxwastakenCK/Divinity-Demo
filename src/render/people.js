/* ---- src/render/people.js ---- */
'use strict';
/* ===== Drawing people and tribal camps =====
   People are the cut-out character sprites (assets/people, chosen through the asset registry) with procedural motion:
   walking bob and sway, running lean, crouching to gather, butcher or fish, lying down to sleep, spear throws (with a
   flying spear), flinching when hurt, wading, children at their size, infants carried by their mothers, and what they
   carry home (meat, a basket of plants, fish). Camps are drawn from the simulation: trampled ground, one hide bedroll
   per sleeping place, the stone-ringed fire with flames and smoke, a pennant in the tribe's colour, and firelight at night.
   Everything joins the same depth sort as trees and animals. */
const SIT_STATES={idle:1,eat:1,chat:1,tend:1,heal:1,teach:1,cook:1,story:1,listen:1,watch:1};   /* states drawn with the sitting animation (when a character has one) */
const PeopleArt={
  spr:{},anims:{},drawn:[],fx:[],
  async load(){
    const img=src=>Lean.img(src,'Missing person image: ');
    await Promise.all(Object.keys(CIV_SPRITES).filter(id=>CIV_SPRITES[id].k==='p').map(async id=>{
      const im=await img(asset('p_'+id,'assets/people/'+id+'.png'));TreeSprites.lazy(this.spr,id,()=>TreeSprites.mips(im,null))}));
    /* frame-by-frame animations (tools/civanim.py): walk, run, sleep, sit, attack */
    if(typeof CIV_ANIMS!=='undefined')await Promise.all(Object.keys(CIV_ANIMS).flatMap(id=>Object.keys(CIV_ANIMS[id]).map(async kind=>{
      const im=await img(asset('a_'+id+'_'+kind,'assets/people/anim/'+id+'_'+kind+'.png'));const A=this.anims[id]||(this.anims[id]={});A[kind]=CIV_ANIMS[id][kind];TreeSprites.lazy(A,kind+'M',()=>TreeSprites.mips(im,null),true)})));
  },
  scale(p){const a=p.age;return a<3?.36:a<14?.48+.5*a/14:a>62?.95:1},
  collect(vis,x0,x1,y0,y1){this.drawn.length=0;if(!Folk.list)return;
    for(const p of Folk.list)if(p.x>x0&&p.x<x1&&p.y>y0&&p.y<y1&&p.state!=='carried'&&!p.inside){Animals.screen(p);if(Eco.PR&&Eco.PR[(p.y|0)*W.N+(p.x|0)])SeaArt.onDeck(p);vis.push(p);
      if((p._dr=(p._dr||0)-1)<=0){p._dr=90+(p.id%30);const t=Folk.tribes.get(p.tribe);if(t||!p.tribe)Folk.dress(p,t||null)}}   /* now and then: a tribe that moved into the desert (or out of it) changes its dress */
    if(Folk.bodies){Folk.bodies=Folk.bodies.filter(b=>W.time-b.at<DAY*1.5);for(const b of Folk.bodies)if(b.x>x0&&b.x<x1&&b.y>y0&&b.y<y1){Animals.screen(b);b.dk-=.01;vis.push(b)}}
    for(const t of Folk.tribes.values()){const c=t.camp;if(c.x>x0-3&&c.x<x1+3&&c.y>y0-3&&c.y<y1+3){const f=t.fireObj||(t.fireObj={fire:1,t});f.x=c.x;f.y=c.y+.05;Animals.screen(f);vis.push(f)}}},
  /* the trampled ground round the hearth: lies on the ground itself (Ground's pass, map space), so it follows the relief */
  groundMap(){if(!Folk.tribes)return;const K=W.K,R0=Ground.pass?Ground.R:Iso.view(4);wt();
    for(const t of Folk.tribes.values()){const c=t.camp;if(c.x<R0.x0-8||c.x>R0.x1+8||c.y<R0.y0-8||c.y>R0.y1+8)continue;const R=(1.9+Math.min(2,Settle.of(t).length*.3))*K,x=c.x*K,y=(c.y+.1)*K;
      const g=ctx.createRadialGradient(x,y,0,x,y,R);g.addColorStop(0,'rgba(88,66,42,.38)');g.addColorStop(.55,'rgba(100,78,52,.2)');g.addColorStop(1,'rgba(100,78,52,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,R,0,6.283);ctx.fill()}},
  /* bedrolls, under everything */
  ground(pc){return;   /* bedrolls now lie on the ground itself (BuildArt.fieldsGround) */
    if(!Folk.tribes)return;const K=W.K,z=cam.z;ctx.setTransform(1,0,0,1,0,0);
    for(const t of Folk.tribes.values()){const c=t.camp,x=Iso.sx(c.x,c.y),y=Iso.sy(c.x,c.y),R=(2.6+Math.min(2.6,Settle.of(t).length*.45))*pc;if(x<-R||y<-R||x>cv.width+R||y>cv.height+R)continue;
      let k=0;for(const id of t.members){const p=Folk.byId.get(id);if(!p||p.age<3||p.home)continue;const sp=Folk.sleepSpot(p,t),bx=Iso.sx(sp[0],sp[1]),by=Iso.sy(sp[0],sp[1]);
        ctx.fillStyle=k++%2?'rgba(120,86,54,.85)':'rgba(146,108,70,.85)';ctx.beginPath();ctx.ellipse(bx,by,pc*.27,pc*.11,(sp[0]-c.x)*.25,0,6.283);ctx.fill();
        ctx.strokeStyle='rgba(60,40,24,.5)';ctx.lineWidth=Math.max(1,pc*.02);ctx.stroke()}}},
  drawFire(g,f,pc){
    const t=f.t,x=f.sx,y=f.sy,s=pc;g.setTransform(1,0,0,1,0,0);
    if(t.camp&&W.time-t.camp.since>DAY*6&&s>6){const L=t.layout,a0=(L?L.water:0)+Math.PI;   /* split logs to sit on, round a hearth people stay at */
      for(const o of[-1.1,0,1.1,2.4]){const a=a0+o,lx=x+Math.cos(a)*s*.78,ly=y+Math.sin(a)*s*.4,rot=a+Math.PI/2;g.save();g.translate(lx,ly);g.rotate(Math.atan2(Math.sin(rot)*.5,Math.cos(rot)));if(typeof EA!=='undefined'){EA.log(g,s*.23,s*.06,t.id+(o*10|0));g.restore();continue}
        g.fillStyle='#6b4a2c';g.beginPath();g.ellipse(0,0,s*.24,s*.06,0,0,6.283);g.fill();g.fillStyle='#8c6640';g.beginPath();g.ellipse(0,-s*.025,s*.22,s*.035,0,0,6.283);g.fill();
        g.fillStyle='#b38c5e';g.beginPath();g.ellipse(s*.22,-s*.005,s*.03,s*.05,0,0,6.283);g.fill();g.restore()}}
    const hr=typeof EA!=='undefined'&&s>9,hf=typeof CampLife!=='undefined'?CampLife.fire(t):1;if(hr)EA.hearth(g,x,y,s,t.id,0,hf);
    else{for(let k=0;k<9;k++){const a=k/9*6.283,sx=x+Math.cos(a)*s*.32,sy=y+Math.sin(a)*s*.16;g.fillStyle=k%2?'#8d8a84':'#a8a49c';g.beginPath();g.ellipse(sx,sy,s*.08,s*.055,0,0,6.283);g.fill()}
    g.strokeStyle='#4a3020';g.lineWidth=Math.max(1.5,s*.06);g.lineCap='round';g.beginPath();g.moveTo(x-s*.22,y+s*.04);g.lineTo(x+s*.2,y-s*.06);g.moveTo(x-s*.18,y-s*.07);g.lineTo(x+s*.22,y+s*.05);g.stroke()}
    const fu=typeof CampLife!=='undefined'?CampLife.fire(t):1,fl=(.85+.15*Math.sin(vt*11+t.id)+.08*Math.sin(vt*23))*(.25+.75*fu),wx=Env.weatherAt(Eco.idx(t.camp)),wet=(wx.shelter||wx.name==='Rain'?.75:1)*(fu<.04?0:1);   /* the fire burns as high as its fuel */
    /* the bed of embers, then tongues of flame that flicker each on its own, hot white-yellow at the core */
    if(fu>=.04){const eb=g.createRadialGradient(x,y,0,x,y,s*.3);eb.addColorStop(0,'rgba(255,170,60,'+(.75*Math.min(1,fl))+')');eb.addColorStop(.6,'rgba(170,40,10,.45)');eb.addColorStop(1,'rgba(60,10,0,0)');
      g.save();g.setTransform(1,0,0,.5,0,y*.5);g.fillStyle=eb;g.fillRect(x-s*.3,y-s*.3,s*.6,s*.6);g.restore()}
    const flame=(w,h,dx,ph,c0,c1)=>{if(h<1)return;const sw=Math.sin(vt*6.3+ph)*w*.6+Math.sin(vt*13.1+ph*2)*w*.25,gr=g.createLinearGradient(0,y,0,y-h);gr.addColorStop(0,c0);gr.addColorStop(.55,c0);gr.addColorStop(1,c1);g.fillStyle=gr;g.beginPath();
      g.moveTo(x+dx-w,y-s*.02);g.bezierCurveTo(x+dx-w*1.1,y-h*.4,x+dx+sw-w*.3,y-h*.72,x+dx+sw*1.3,y-h);g.bezierCurveTo(x+dx+sw+w*.25,y-h*.7,x+dx+w*1.1,y-h*.38,x+dx+w,y-s*.02);g.fill()};
    const H=s*fl*wet;if(hr&&H<=1)EA.hearth(g,x,y,s,t.id,1,hf);
    if(H>1&&typeof Flame!=='undefined'&&Flame.hearth(g,x,y+s*.03,H*.95,t.id)){if(hr)EA.hearth(g,x,y,s,t.id,1,hf)}   /* flame_art.js */
    else if(H>1){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.32*Math.min(1,fl);const R=s*.55;g.drawImage(Light.glowSprite('#ff9030'),x-R,y-R*1.1,R*2,R*1.6);g.restore();
      const T=[-.1,-.05,0,.05,.1];for(let k=0;k<5;k++){const hk=H*(.34+.16*Math.sin(vt*(4.6+k*1.7)+k*2.3)+(k===2?.22:k===1||k===3?.1:0));flame(s*.055,hk,T[k]*s,k*1.9,'rgba(222,74,22,.9)','rgba(240,90,20,0)')}
      g.save();g.globalCompositeOperation='lighter';for(let k=0;k<3;k++){const hk=H*(.3+.1*Math.sin(vt*(7+k*2.1)+k)+(k===1?.1:0));flame(s*.045,hk,(k-1)*s*.045,k*2.7+1,'rgba(255,150,40,.75)','rgba(255,120,30,0)')}
      flame(s*.035,H*.2*(.85+.15*Math.sin(vt*15)),0,5,'rgba(255,240,180,.9)','rgba(255,220,140,0)');g.restore()}
    /* smoke and sparks are particles (src/render/fx.js): they rise, lean with the wind and drift off the fire */
    if(typeof FX!=='undefined'){const dt=Math.min(.1,Math.max(0,vt-(f._lt||vt)));f._lt=vt;FX.fire(f.x,f.y,fl*(fu<.04?0:1),dt,wet<1)}
    /* pennant in the tribe colour */
    if(t.flag)return;                                                     /* the tribe has raised a real banner */
    const px=x+s*.9,py=y-s*.1;g.strokeStyle='#5a3c22';g.lineWidth=Math.max(1,s*.035);g.beginPath();g.moveTo(px,py);g.lineTo(px,py-s*1.25);g.stroke();
    g.fillStyle=t.color;g.beginPath();g.moveTo(px,py-s*1.25);g.lineTo(px+s*.42,py-s*1.12+Math.sin(vt*3+t.id)*s*.04);g.lineTo(px,py-s*.98);g.fill();
  },
  /* on a phone a picture is opened when it is first wanted: until it is there the person is drawn at the joints, not left out */
  waits(AN,k){return LEAN&&typeof Lean!=='undefined'&&AN[k+'M']===Lean.none},
  jointed:{idle:1,walk:1,run:1,shoot:1,melee:1},
  draw(g,p,pc){
    if(p.fire){this.drawFire(g,p,pc);return}
    if(p.body){this.drawBody(g,p,pc);return}
    const M=this.spr[p.spr],D=CIV_SPRITES[p.spr];if(!M||!D)return;
    const H=HUMAN.h*this.scale(p)*pc*ANIMAL_SCALE;if(H<2.5)return;
    if(p.trade&&p.trade.beast)this.packBeast(g,p,pc,H);   /* the trader's pack animal walks behind (trade.js) */
    let l=M.length-1;while(l>0&&M[l].height<H)l--;const im=M[l],k=H/im.height,w=im.width*k,flip=p.face>0?1:-1;   /* the drawn people face the viewer's left: mirrored when they go or look right (p.face<0) */
    let sx=p.sx,sy=p.sy,lift=0,rot=0,sqY=1;const st=p.state;
    /* which hand-drawn animation, and which frame of it */
    const AN=this.anims[p.spr];let ak=null,fi=0;
    const PU=typeof Puppet!=='undefined'&&Puppet.ok(p.spr),R27=typeof PUPPET_RIG!=='undefined'&&PUPPET_RIG[p.spr];
    if(AN&&AN.idle){const q=this.seq(p,AN);if(!(PU&&(this.jointed[q[0]]||this.waits(AN,q[0])))){this.frame(g,p,AN,q[0],q[1],H/D.h,flip,pc,H);return}}   /* sets with every pose (the desert tribe); they stand, walk, run and fight at their joints */
    /* the northern tribes: they walk, run and strike at their joints (puppet.js); the drawn sets, which look to the right, are for sleep and rest */
    if(AN&&AN.idle){}
    else if(AN&&R27){const busy=p.lunge>0||p.moving||p.hit>0;if(st==='sleep'&&AN.sleep){ak='sleep';fi=vt*2+p.ph*3}else if(!busy&&SIT_STATES[st]&&st!=='idle'&&st!=='chat'&&AN.sit&&!p.wade){ak='sit';fi=vt*1.1+p.ph*3}
      else if(!PU){if(p.lunge>0&&AN.attack){ak='attack';fi=(1-p.lunge/.35)*AN.attack.n}else if(p.moving){if(p.run&&AN.run){ak='run';fi=p.anim/1.15}else if(AN.walk){ak='walk';fi=p.anim/.72}else if(AN.run){ak='run';fi=p.anim/1.4}}}
      if(ak&&PU&&this.waits(AN,ak))ak=null;
      if(ak){if(ak==='sit'||ak==='sleep'){const n=AN[ak].n,m=n-3,q=((fi%(2*m))+2*m)%(2*m);fi=1+(q>m?2*m-q:q)}   /* the first and last picture of a row are cut off at the edge: to and fro between the whole ones */
        const left=ak==='sit'&&/chief|shaman|druid|frost|sun/.test(p.spr);this.frame(g,p,AN,ak,fi,H/D.h,left?flip:-flip,pc,H);return}}
    else if(AN){if(st==='sleep'&&AN.sleep){ak='sleep';fi=vt*2+p.ph*3}
      else if(p.lunge>0&&AN.attack){ak='attack';fi=(1-p.lunge/.35)*AN.attack.n}
      else if(p.moving){if(p.run&&AN.run){ak='run';fi=p.anim/1.15}else if(AN.walk){ak='walk';fi=p.anim/.72}else if(AN.run){ak='run';fi=p.anim/1.4}}
      else if(SIT_STATES[st]&&AN.sit&&!p.wade){ak='sit';fi=vt*2.4+p.ph*3}}
    if(ak){this.frame(g,p,AN,ak,fi,H/D.h,flip,pc,H);return}
    if(st==='sleep'&&!PU){this.lying(g,p,im,k,D,flip,pc);return}
    if(PU){   /* people that move at their joints (puppet.js) */
      const wd=p.wade&&st!=='sleep'?(p.moving?.3:.25):0,bed=st==='sleep'||p._pl?Puppet.bed(p,st==='sleep'):0,sf=Math.max(0,Math.min(1,(bed-.3)/.7));p._pq=sf>0?Puppet.tip(sf,flip,1):null;if(!bed&&p._pl)p._pl=null;
      g.setTransform(1,0,0,1,0,0);if(!wd){const[sw,sh2,ox0]=Light.shadowBox(w*.6*(1-sf)+H*.52*sf,0),ox=ox0+flip*H*.42*sf;g.globalAlpha=Light.alpha;g.drawImage(TreeSprites.shadow,sx-sw/2+ox,sy-sh2*.3,sw,sh2*.5);g.globalAlpha=1}
      if(Folk.sel===p.id){g.strokeStyle=Folk.tribes.get(p.tribe)?.color||'#e6bb62';g.lineWidth=Math.max(1.5,H*.025);g.beginPath();g.ellipse(sx,sy,w*.42,w*.14,0,0,6.283);g.stroke()}
      if(Puppet.draw(g,p,H,flip,sx,sy,wd)){if(sf>.5){this.drawn.push([p,(sx+(flip>0?0:-H))/dpr,(sy-H*.25)/dpr,(sx+(flip>0?H:0))/dpr,(sy+H*.15)/dpr]);return}this.extras(g,p,sx,sy,w,H,flip,0,1,wd);return}}
    if(st==='sleep'){this.lying(g,p,im,k,D,flip,pc);return}
    if(p.moving){const b=Math.abs(Math.sin(p.anim*1.15));lift=b*H*(p.run?.035:.018);rot=Math.sin(p.anim*1.15)*.02+(p.run?-flip*.07:0)}
    else if(st==='gather'||st==='butcher'||st==='fish'||st==='tend'||st==='eat'||st==='heal'){sqY=st==='eat'?.8:.86;rot=-flip*(st==='fish'?.04:.12)*(1+.3*Math.sin(vt*2.5+p.ph))}
    else if(st==='ritual'){rot=Math.sin(vt*2.2+p.ph)*.09;lift=Math.abs(Math.sin(vt*2.2+p.ph))*H*.04}
    else if(st==='play'){lift=Math.abs(Math.sin(vt*4+p.ph))*H*.08}
    else if(st==='chat'||st==='teach')rot=Math.sin(vt*1.7+p.ph)*.025;
    else sy+=Math.sin(vt*2+p.ph)*H*.004;
    if(p.lunge>0)rot+=-flip*.22*Math.sin(p.lunge/.35*Math.PI);
    if(p.hit>0)sx+=Math.sin(vt*70)*w*.03*p.hit/.35;
    const wade=p.wade&&!p.moving?.25:p.wade?.3:0;
    g.setTransform(1,0,0,1,0,0);
    if(!wade){const[sw,sh2,ox]=Light.shadowBox(w*.6,0);g.globalAlpha=Light.alpha*(1-lift/H);g.drawImage(TreeSprites.shadow,sx-sw/2+ox,sy-sh2*.3,sw,sh2*.5);g.globalAlpha=1}
    if(Folk.sel===p.id){g.strokeStyle=Folk.tribes.get(p.tribe)?.color||'#e6bb62';g.lineWidth=Math.max(1.5,H*.025);g.beginPath();g.ellipse(sx,sy,w*.42,w*.14,0,0,6.283);g.stroke()}
    /* gestures come and go gently */
    if(!p.moving){const E=p._ge||(p._ge={r:0,q:1,t:vt}),e=1-Math.exp(-9*Math.min(.2,Math.max(0,vt-E.t)));if(vt-E.t>.6||vt<E.t){E.r=rot;E.q=sqY}else{E.r+=(rot-E.r)*(p.lunge>0?Math.min(1,e*3):e);E.q+=(sqY-E.q)*e}E.t=vt;rot=E.r;sqY=E.q}
    const still=Math.abs(rot)<.012&&sqY>.985&&!(lift>.5)&&!(p.lunge>0);
    if(SoftPeople.ok(p.spr)&&(p.moving&&!(p.lunge>0)||still)&&SoftPeople.draw(g,p,H,flip,sx,p.moving?p.sy:sy-lift,wade)){lift=0;rot=0;sqY=1;this.extras(g,p,sx,sy,w,H,flip,lift,sqY,wade);return}
    const c=Math.cos(rot),s2=Math.sin(rot);g.setTransform(k*flip*c,k*flip*s2,-k*s2*sqY,k*c*sqY,sx,sy-lift);
    const ax=(flip>0?D.ax:D.ax)*im.width,ay=D.ay*im.height;
    if(wade){const cut=ay*(1-wade);g.drawImage(im,0,0,im.width,cut,-ax,-ay+ay*wade,im.width,cut)}
    else if(p.moving&&!p.lunge){                                                          // walk cycle: the legs are cut at the hip and swing in turn
      const hy=Math.round(ay-im.height*.33),ph=Math.sin(p.anim*1.15),sw=(p.run?.42:.3)*ph,lw=Math.round(ax);
      g.drawImage(im,0,0,im.width,hy+1,-ax,-ay,im.width,hy+1);
      const leg=(x0,w,sh,up)=>{g.save();g.transform(1,0,sh,1-up,-sh*(hy-ay),(hy-ay)*up);g.drawImage(im,x0,hy,w,im.height-hy,x0-ax,hy-ay,w,im.height-hy);g.restore()};
      leg(0,lw,sw,Math.max(0,ph)*.07);leg(lw,im.width-lw,-sw,Math.max(0,-ph)*.07)}
    else g.drawImage(im,-ax,-ay);
    this.extras(g,p,sx,sy,w,H,flip,lift,sqY,wade)},
  /* what is drawn over a person: rings in the water, what they carry, the child on the hip; and where they can be clicked */
  extras(g,p,sx,sy,w,H,flip,lift,sqY,wade){
    g.setTransform(1,0,0,1,0,0);
    if(wade){g.strokeStyle='rgba(225,240,250,.55)';g.lineWidth=Math.max(1,H*.02);g.beginPath();g.ellipse(sx,sy-lift,w*.32,w*.08,0,0,6.283);g.stroke()}
    if(p.carry>0)this.bundle(g,p,sx+(-flip)*w*.18,sy-lift-H*.55*sqY,H);
    /* an infant rides on the hip */
    if(p.kids.length&&p.sex==='F'){for(const id of p.kids){const b=Folk.byId.get(id);if(b&&b.state==='carried'){const M2=this.spr[b.spr];if(!M2)break;const h2=H*.34;let l2=M2.length-1;while(l2>0&&M2[l2].height<h2)l2--;const i2=M2[l2],k2=h2/i2.height,D2=CIV_SPRITES[b.spr];
      g.setTransform(k2*flip,0,0,k2,sx+(-flip)*w*.2,sy-lift-H*.3);g.drawImage(i2,-D2.ax*i2.width,-D2.ay*i2.height);g.setTransform(1,0,0,1,0,0);break}}}
    this.drawn.push([p,(sx-w/2)/dpr,(sy-lift-H)/dpr,(sx+w/2)/dpr,sy/dpr]);
  },
  /* which sequence and frame, for a set that has them all: idle, walk, run, sit (sitting down first, standing up after),
     eat (sitting), sleep. Transitions play once in full; loops run at their own pace; walking and running follow the
     ground covered, so the feet do not slide */
  seq(p,AN){const st=p.state,S=p._an||(p._an={k:'idle',t:vt,rev:0}),go=(k,r)=>{if(!AN[k])k='idle';if(S.k!==k||S.rev!==(r?1:0)){S.k=k;S.t=vt;S.rev=r?1:0}};if(!AN[S.k])go('idle');   /* a child grown up, a captive in other clothes: the new set of pictures may not have the pose it was in */
    if(p.moving||p.lunge>0)p._mvT=vt;let want='idle';if(st==='sleep'&&AN.sleep)want='sleep';else if(p.moving)want=p.run&&AN.run?'run':'walk';else if(st==='eat'&&AN.eat&&!p.wade)want='eat';
    /* the shamans' own gestures (Phase 3.5): healing (standing, then kneeling), chanting and blessing at rituals, rites and pilgrimages */
    else if(st==='heal'&&AN.heal){want=AN.channel&&((vt*.12+p.ph)%1>.5)?'channel':'heal';if(Math.random()<.12&&typeof FX!=='undefined')FX.hot(p.x+(Math.random()-.5)*.6,p.y+(Math.random()-.5)*.3,.3+Math.random()*.4,{vh:.5+Math.random()*.5,g:-.2,life:1.2,r:.035,col:'#a8ff8c',streak:0})}
    else if(AN.chant&&(st==='ritual'||st==='pray'||st==='rite'&&p.tribe&&(Folk.tribes.get(p.tribe)||{}).rite&&Folk.tribes.get(p.tribe).rite.lead===p.id))want=AN.cast&&((vt*.1+p.ph)%1>.62)?'cast':'chant';
    else if(st==='rite'&&!p.moving&&AN.sit&&((Folk.tribes.get(p.tribe)||{}).rite||{}).sit)want=(Folk.tribes.get(p.tribe).rite.mode==='feast'&&AN.eat)?'eat':'sit';   /* a vigil, a feast */
    else if(SIT_STATES[st]&&AN.sit&&!p.wade&&!(st==='idle'&&vt-p._mvT<1.6&&vt>=p._mvT))want='sit';   /* who stops for a moment stays on their feet */
    const seated=k=>k==='sit'||k==='eat',A=k=>AN[k],done=()=>(vt-S.t)*A(S.k).fps>=A(S.k).n;
    /* a shot (a bow, a throw) or a blow in a hunt plays once, in full, then on to what it is doing */
    const atk=S.k==='shoot'||S.k==='melee';
    if(!atk&&p.atkT!=null&&W.time-p.atkT<.4&&p.lunge>0&&(AN.shoot||AN.melee))go(p.atk==='melee'&&AN.melee?'melee':AN.shoot?'shoot':'melee');
    if((S.k==='shoot'||S.k==='melee')&&!done())return[S.k,(vt-S.t)*A(S.k).fps];
    if(S.k==='shoot'||S.k==='melee')go(want);
    if(S.k==='sitdown'&&!done())return[S.k,S.rev?A('sitdown').n-1-(vt-S.t)*A('sitdown').fps:(vt-S.t)*A('sitdown').fps];
    if(S.k==='sitdown'){if(S.rev)go(p.moving?want:want==='sit'||want==='eat'?want:want);else go(seated(want)?want:want)}
    if(seated(want)&&!seated(S.k)&&S.k!=='sitdown'&&AN.sitdown)go('sitdown');
    else if(!seated(want)&&seated(S.k)&&!p.moving&&want!=='sleep'&&AN.sitdown)go('sitdown',1);
    else if(S.k!=='sitdown')go(want);
    const q=A(S.k);let f;
    if(S.k==='sitdown')f=S.rev?q.n-1-(vt-S.t)*q.fps:(vt-S.t)*q.fps;
    else if(S.k==='walk')f=p.anim/.8;else if(S.k==='run')f=p.anim/1.2;
    else if(S.k==='idle'){const u=(vt+p.ph*4)%7;f=u<q.n/q.fps?u*q.fps:0}   /* stands still; now and then shifts, looks round */
    else f=(vt-S.t)*q.fps+p.ph*3;
    return[S.k,Math.max(0,f)]},
  /* the fallen: the death plays once (struck down by an animal, or sinking down), then the body lies, fading after a day */
  drawBody(g,b,pc){if(b.pu){Puppet.body(g,b,pc);return}const AN=this.anims[b.spr],D=CIV_SPRITES[b.spr];if(!AN||!D)return;const A=AN[b.kind],L=AN[b.kind+'M'];if(!A||!L)return;
    const H=HUMAN.h*(b.age<14?.48+.5*b.age/14:b.age>62?.95:1)*pc*ANIMAL_SCALE;if(H<2.5)return;const kk=H/D.h,fi=Math.min(A.n-1,Math.floor((vt-b.t0)*A.fps));
    let l=L.length-1;while(l>0&&L[l].height<A.fh*kk)l--;const img=L[l],f=img.height/A.fh,fw=A.fw*f,s=kk/f,flip=b.face>0?1:-1,age=(W.time-b.at)/DAY,al=age>1.2?Math.max(0,1-(age-1.2)/.3):1;
    g.setTransform(1,0,0,1,0,0);g.globalAlpha=Light.alpha*.6*al;const[sw,sh2,ox]=Light.shadowBox(A.fw*kk*.8,0);g.drawImage(TreeSprites.shadow,b.sx-sw/2+ox,b.sy-sh2*.3,sw,sh2*.5);
    g.globalAlpha=al;g.setTransform(s*flip,0,0,s,b.sx,b.sy);g.drawImage(img,fi*fw,0,fw,img.height,-A.ax*fw,-A.ay*img.height,fw,img.height);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1},
  /* one frame of a hand-drawn animation; the frames already carry the motion, so no procedural sway is added */
  frame(g,p,AN,ak,fi,kk,flip,pc,H){
    const A=AN[ak],L=AN[ak+'M'],n=A.n,f0=fi;fi=((Math.floor(fi+1e-6)%n)+n)%n;let l=L.length-1;while(l>0&&L[l].height<A.fh*kk)l--;
    const img=L[l],f=img.height/A.fh,fw=A.fw*f,s=kk/f,w=A.fw*kk*.62;let sx=p.sx,sy=p.sy;
    if(p.hit>0)sx+=Math.sin(vt*70)*w*.05*p.hit/.35;
    const wade=p.wade&&ak!=='sleep'?(p.moving?.3:.25):0,lying=ak==='sleep';
    g.setTransform(1,0,0,1,0,0);
    if(!wade){const[sw,sh2,ox]=Light.shadowBox(lying?A.fw*kk*.85:w,0);g.globalAlpha=Light.alpha*(lying?.6:1);g.drawImage(TreeSprites.shadow,sx-sw/2+ox,sy-sh2*.3,sw,sh2*.5);g.globalAlpha=1}
    if(Folk.sel===p.id){g.strokeStyle=Folk.tribes.get(p.tribe)?.color||'#e6bb62';g.lineWidth=Math.max(1.5,H*.025);g.beginPath();g.ellipse(sx,sy,w*(lying?.8:.6),w*.2,0,0,6.283);g.stroke()}
    g.setTransform(s*flip,0,0,s,sx,sy);const ax=A.ax*fw,ay=A.ay*img.height;
    if(g.setTransform(flip,0,0,1,sx,sy),Smooth.folk(g,p,ak,A,f0,kk,wade*A.fh*kk,L))g.globalAlpha=1;
    else if(g.setTransform(s*flip,0,0,s,sx,sy),wade){const cut=ay*(1-wade);g.drawImage(img,fi*fw,0,fw,cut,-ax,-ay+ay*wade,fw,cut)}else g.drawImage(img,fi*fw,0,fw,img.height,-ax,-ay,fw,img.height);
    g.setTransform(1,0,0,1,0,0);
    if(wade){g.strokeStyle='rgba(225,240,250,.55)';g.lineWidth=Math.max(1,H*.02);g.beginPath();g.ellipse(sx,sy,w*.5,w*.12,0,0,6.283);g.stroke()}
    const top=A.ay*A.fh*kk;
    if(p.carry>0&&!lying)this.bundle(g,p,sx+(-flip)*w*.3,sy-top*.55,H);
    if(p.kids.length&&p.sex==='F'&&!lying){for(const id of p.kids){const b=Folk.byId.get(id);if(b&&b.state==='carried'){const M2=this.spr[b.spr];if(!M2)break;const h2=H*.34;let l2=M2.length-1;while(l2>0&&M2[l2].height<h2)l2--;const i2=M2[l2],k2=h2/i2.height,D2=CIV_SPRITES[b.spr];
      g.setTransform(k2*flip,0,0,k2,sx+(-flip)*w*.35,sy-top*.3);g.drawImage(i2,-D2.ax*i2.width,-D2.ay*i2.height);g.setTransform(1,0,0,1,0,0);break}}}
    this.drawn.push([p,(sx-A.ax*A.fw*kk)/dpr,(sy-top)/dpr,(sx+(1-A.ax)*A.fw*kk)/dpr,sy/dpr]);
  },
  /* a pack donkey or camel on a lead behind the trader: it follows a step behind, walks when he walks, stands when he
     stops and lies down when he sleeps (frames from tools/desertart.py; the animals face right) */
  packBeast(g,p,pc,H){const T=p.trade,b=T.beast,now=vt,dt=Math.min(.2,Math.max(0,now-(p.pkT||now)));p.pkT=now;
    const f=p.face||1,n=Math.min(4,T.car||1);let X=p.x+f*.5,Y=p.y-f*.5+.12;if(!p.pk){p.pk={x:X,y:Y,mv:0};p.pkq=null}const Q=[p.pk];if(n>1){const L=p.pkq||(p.pkq=[]);while(L.length<n-1)L.push({x:X,y:Y,mv:0});for(let i=0;i<n-1;i++)Q.push(L[i])}
    /* a string of animals: each follows the one before it (routes.js: T.car, by the load) */
    const D=[];for(let i=0;i<Q.length;i++){const k=Q[i],ox=k.x,oy=k.y;if(i<1){const u=Math.min(1,dt*2.5);k.x+=(X-ox)*u;k.y+=(Y-oy)*u}else{const h=Q[i-1],gap=b==='camel'?1.15:.95,dx=h.x-ox,dy=h.y-oy,d=Math.hypot(dx,dy);if(d>9){k.x=h.x-f*gap;k.y=h.y}else if(d>gap){const u=Math.min(1,dt*4)*(d-gap)/d;k.x+=dx*u;k.y+=dy*u}else if(d<.35){k.x-=f*dt*.8}}
      const sp=Math.hypot(k.x-ox,k.y-oy)/Math.max(dt,1e-3);k.mv=k.mv*.85+(sp>.15?1:0)*.15;k.a=(k.a||i*1.7)+sp*dt*2.2;const st=p.state==='sleep'?'sleep':k.mv>.4?'walk':'idle',m=st==='walk'?6:4,fi=st==='walk'?Math.floor(k.a*1.6)%6:Math.floor(now*(st==='sleep'?.6:1.5)+p.id+i*1.37)%4;const fc=i<1?f:Math.abs(Q[i-1].x-k.x)>.15?(Q[i-1].x>k.x?1:-1):f;D.push([k,st,fi,fc])}
    D.sort((p,q)=>p[0].y-q[0].y);for(const[k,st,fi,fc]of D){const o={x:k.x,y:k.y};Animals.screen(o);const w=H*(b==='camel'?1.55:1.15)*(st==='sleep'?1.12:1);
      g.setTransform(1,0,0,1,0,0);const[sw,sh2,oxs]=Light.shadowBox(w*.7,0);g.globalAlpha=Light.alpha*.8;g.drawImage(TreeSprites.shadow,o.sx-sw/2+oxs,o.sy-sh2*.3,sw,sh2*.5);g.globalAlpha=1;
      BuildArt.spr(g,'pack_'+b+'_'+st+'_'+fi,o.sx,o.sy,w,fc>0?1:0)}g.setTransform(1,0,0,1,0,0)},
  lying(g,p,im,k,D,flip,pc){const sx=p.sx,sy=p.sy,H=im.height*k;
    g.setTransform(1,0,0,1,0,0);g.globalAlpha=Light.alpha*.7;g.drawImage(TreeSprites.shadow,sx-H*.55,sy-H*.12,H*1.1,H*.24);g.globalAlpha=1;
    g.setTransform(1,0,0,1,sx,sy);g.scale(1,.58);g.rotate(-flip*Math.PI/2);g.scale(k*flip,k);g.drawImage(im,-D.ax*im.width,-im.height*.92+Math.sin(vt*1.2+p.ph)*.6);
    g.setTransform(1,0,0,1,0,0);if(Folk.sel===p.id){g.strokeStyle='#e6bb62';g.lineWidth=1.5;g.beginPath();g.ellipse(sx,sy,H*.55,H*.18,0,0,6.283);g.stroke()}
    this.drawn.push([p,(sx-H*.5)/dpr,(sy-H*.3)/dpr,(sx+H*.5)/dpr,(sy+H*.1)/dpr])},
  /* the catch: one fish in the hand, or two or three on a string through the gills */
  FISH:[['#4f6b78','#e6ecea','#33474f'],['#6d7a4a','#efe9c8','#454f2c'],['#8a5a48','#f0d9c4','#5a3529'],['#566f8c','#eef2f2','#33455c']],
  fish(g,x,y,s,p){const n=p.carry>2.6?3:p.carry>1.3?2:1,L=s*(n>1?1.5:1.75),k=(p.id*7)%4;for(let i=0;i<n;i++){const c=this.FISH[(k+(i?i:0))%4],a=n>1?1.35+(i-(n-1)/2)*.38+Math.sin(vt*2.2+p.ph+i)*.05:.22;g.save();g.translate(x,y-(n>1?s*.25:0));g.rotate(a);if(n===1)g.translate(-L*.5,0);
      const G=g.createLinearGradient(0,-L*.2,0,L*.2);if(n>1&&Math.cos(a)<.0)G.addColorStop(0,c[1]);G.addColorStop(.02,c[0]);G.addColorStop(.48,c[0]);G.addColorStop(.72,c[1]);G.addColorStop(1,c[1]);
      g.fillStyle=c[2];g.beginPath();g.moveTo(L*.84,0);g.quadraticCurveTo(L*1.0,-L*.05,L*1.12,-L*.2);g.quadraticCurveTo(L*1.03,0,L*1.12,L*.2);g.quadraticCurveTo(L*1.0,L*.05,L*.84,0);g.fill();   /* tail */
      g.beginPath();g.moveTo(L*.34,-L*.15);g.quadraticCurveTo(L*.5,-L*.33,L*.66,-L*.1);g.fill();g.beginPath();g.moveTo(L*.44,L*.13);g.quadraticCurveTo(L*.56,L*.27,L*.62,L*.09);g.fill();   /* fins */
      g.fillStyle=G;g.strokeStyle=c[2];g.lineWidth=Math.max(.6,s*.07);g.beginPath();g.moveTo(0,L*.01);g.bezierCurveTo(L*.14,-L*.2,L*.5,-L*.24,L*.88,-L*.035);g.lineTo(L*.88,L*.035);g.bezierCurveTo(L*.5,L*.23,L*.14,L*.17,0,L*.01);g.closePath();g.fill();g.stroke();
      g.beginPath();g.arc(L*.12,0,L*.13,-.95,.95);g.stroke();g.fillStyle='#f6f2dc';g.beginPath();g.arc(L*.12,-L*.045,L*.04,0,6.283);g.fill();g.fillStyle='#15191c';g.beginPath();g.arc(L*.12,-L*.045,L*.022,0,6.283);g.fill();
      g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=Math.max(.5,s*.05);g.beginPath();g.moveTo(L*.28,-L*.1);g.quadraticCurveTo(L*.5,-L*.14,L*.74,-L*.05);g.stroke();g.restore()}
    if(n>1){g.strokeStyle='#b99a62';g.lineWidth=Math.max(.8,s*.1);g.beginPath();g.arc(x,y-s*.3,s*.2,0,6.283);g.stroke()}},
  bundle(g,p,x,y,H){const s=H*.13;
    /* food is carried home in a wooden bowl: meat, or fruit and what was gathered */
    const bowl=p.carryKind==='meat'?'bowl_meat':(p.carryKind==='plants'||!p.carryKind||p.carryKind==='fruit'||p.carryKind==='food')?'bowl_fruit':null;
    if(bowl&&BuildArt.img[bowl]){BuildArt.spr(g,bowl,x,y+s*.75,s*2.7,0);return}
    if(p.carryKind==='meat'){g.fillStyle='#8a2f24';g.beginPath();g.ellipse(x,y,s*1.3,s*.8,.3,0,6.283);g.fill();g.fillStyle='#e8dcc4';g.fillRect(x+s*.9,y-s*.2,s*.8,s*.3)}
    else if(p.carryKind==='fish'&&s>2.2){this.fish(g,x,y,s,p)}
    else if(p.carryKind==='fish'){g.fillStyle='#8aa0ae';g.beginPath();g.ellipse(x,y,s*1.2,s*.45,.2,0,6.283);g.fill();g.beginPath();g.moveTo(x+s*1.1,y);g.lineTo(x+s*1.7,y-s*.5);g.lineTo(x+s*1.7,y+s*.5);g.fill()}
    else if(p.carryKind==='wood'){g.lineCap='round';for(let k=0;k<3;k++){g.strokeStyle=k%2?'#7a5232':'#946a42';g.lineWidth=s*.45;g.beginPath();g.moveTo(x-s*1.4,y-k*s*.35+s*.2);g.lineTo(x+s*1.4,y-k*s*.35-s*.2);g.stroke()}}
    else if(p.carryKind==='stone'||p.carryKind==='ore'||p.carryKind==='gold'||p.carryKind==='clay'){for(let k=0;k<3;k++){g.fillStyle=p.carryKind==='gold'?(k%2?'#d9a62e':'#f3cf5a'):p.carryKind==='ore'?(k%2?'#7a5a48':'#a07860'):k%2?'#8e8a84':'#a8a49c';g.beginPath();g.ellipse(x-s*.5+k*s*.5,y-(k%2)*s*.3,s*.45,s*.35,0,0,6.283);g.fill()}}
    else if(p.carryKind==='grain'||p.carryKind==='thatch'){g.strokeStyle=p.carryKind==='grain'?'#d8b24a':'#b9a35e';g.lineWidth=Math.max(1,s*.12);g.beginPath();for(let k=-3;k<=3;k++){g.moveTo(x+k*s*.12,y+s*.7);g.lineTo(x+k*s*.3,y-s*.8)}g.stroke();g.strokeStyle='#8a6a3c';g.lineWidth=s*.2;g.beginPath();g.moveTo(x-s*.4,y+s*.1);g.lineTo(x+s*.4,y+s*.1);g.stroke()}
    else if(p.carryKind==='sticks'){g.strokeStyle='#6d5034';g.lineWidth=Math.max(1,s*.18);g.beginPath();for(let k=-2;k<=2;k++){g.moveTo(x-s*1.3,y+k*s*.12);g.lineTo(x+s*1.3,y-k*s*.1)}g.stroke()}
    else if(p.carryKind==='water'){g.fillStyle='#8a6440';g.beginPath();g.ellipse(x,y,s*.8,s*1,0,0,6.283);g.fill();g.fillStyle='#5e4228';g.fillRect(x-s*.2,y-s*1.25,s*.4,s*.35)}
    else if(p.carryKind==='wool'){g.fillStyle='#efe9dc';for(let k=0;k<4;k++){g.beginPath();g.arc(x-s*.5+k*s*.35,y-(k%2)*s*.25,s*.42,0,6.283);g.fill()}}
    else{g.fillStyle='#8a6a3c';g.beginPath();g.ellipse(x,y+s*.3,s*1.1,s*.8,0,0,3.15);g.fill();g.fillStyle='#4f8a3a';g.beginPath();g.ellipse(x,y,s*1,s*.4,0,0,6.283);g.fill();g.fillStyle='#b8323a';for(let k=0;k<3;k++){g.beginPath();g.arc(x-s*.5+k*s*.5,y-s*.1,s*.18,0,6.283);g.fill()}}},
  /* flying spears and other short effects */
  spear(x0,y0,x1,y1,hit,arrow){this.fx.push({x0,y0,x1,y1,t:arrow?-.22:0,life:arrow?.28:.35,hit,arrow})},   /* an arrow leaves the bow when the archer's shot reaches the loose */
  drawFx(){const dt=Math.min(.1,Math.max(0,vt-(this.lt||vt)));this.lt=vt;const F=this.fx;if(!F.length)return;const K=W.K,z=cam.z,pc=K*z*dpr;ctx.setTransform(1,0,0,1,0,0);
    for(let i=F.length-1;i>=0;i--){const f=F[i];f.t+=dt*(speed||.2)*1.5;if(f.t>f.life){if(!f.hit&&typeof FX!=='undefined')FX.hit(f.x1,f.y1);F[i]=F[F.length-1];F.pop();continue}if(f.t<0)continue;const u=f.t/f.life,x=f.x0+(f.x1-f.x0)*u,y=f.y0+(f.y1-f.y0)*u-Math.sin(u*Math.PI)*.8;
      const X=Iso.sx(x,y),Y=Iso.sy(x,y)-pc*.6,a=Math.atan2((f.y1-f.y0)-Math.cos(u*Math.PI)*.8*Math.PI*.3,f.x1-f.x0),L=pc*.55;
      if(f.arrow){const L2=pc*.4;ctx.strokeStyle='#6b4a2a';ctx.lineWidth=Math.max(1,pc*.018);ctx.beginPath();ctx.moveTo(X-Math.cos(a)*L2,Y-Math.sin(a)*L2);ctx.lineTo(X,Y);ctx.stroke();ctx.fillStyle='#e8e2d4';ctx.fillRect(X-Math.cos(a)*L2-pc*.03,Y-Math.sin(a)*L2-pc*.03,pc*.06,pc*.06);continue}ctx.strokeStyle='#5a3a20';ctx.lineWidth=Math.max(1,pc*.035);ctx.beginPath();ctx.moveTo(X-Math.cos(a)*L,Y-Math.sin(a)*L);ctx.lineTo(X,Y);ctx.stroke();ctx.fillStyle='#9a9690';ctx.beginPath();ctx.arc(X,Y,Math.max(1,pc*.04),0,6.283);ctx.fill()}},
  /* tribe names over camps when zoomed out, and the far view */
  labels(pc){if(!Folk.tribes||!Folk.tribes.size)return;const K=W.K,z=cam.z;ctx.setTransform(1,0,0,1,0,0);ctx.textAlign='center';
    const fs=Math.round(cl(pc*.45,11,15)*dpr);ctx.font=fs+'px DivTitle,Georgia,serif';
    /* the bigger people's name first; a name that would lie on another moves up a line, then down, and is else left to its dot */
    const put=[],hit=(x,y,w)=>put.some(q=>Math.abs(q[0]-x)<(q[2]+w)/2+3*dpr&&Math.abs(q[1]-y)<fs*1.6);
    for(const t of [...Folk.tribes.values()].sort((a,b)=>b.members.size-a.members.size||a.id-b.id)){const c=t.camp,x=Iso.sx(c.x,c.y),gy=Iso.sy(c.x,c.y);let y=gy-pc*2.2-fs;if(x<-200||x>cv.width+200||y<-40||y>cv.height+40)continue;
      const txt=t.name+'  '+t.members.size,wd=ctx.measureText(txt).width+fs;let ok=0;for(const k of[0,-1.65,1.65,-3.3,3.3])if(!hit(x,y+k*fs,wd)){y+=k*fs;ok=1;break}
      if(!ok){ctx.fillStyle='rgba(20,16,12,.7)';ctx.beginPath();ctx.arc(x,y,fs*.42,0,6.283);ctx.fill();ctx.fillStyle=t.color;ctx.beginPath();ctx.arc(x,y,fs*.28,0,6.283);ctx.fill();continue}
      put.push([x,y,wd]);ctx.fillStyle='rgba(20,16,12,.62)';ctx.beginPath();ctx.roundRect?ctx.roundRect(x-wd/2,y-fs*.95,wd,fs*1.45,fs*.5):ctx.rect(x-wd/2,y-fs*.95,wd,fs*1.45);ctx.fill();
      ctx.fillStyle=t.color;ctx.fillRect(x-wd/2+fs*.35,y-fs*.45,fs*.4,fs*.4);ctx.fillStyle='#f1e8d2';ctx.fillText(txt,x+fs*.25,y)}},
  drawFar(pc){if(!Folk.list)return;const K=W.K,z=cam.z,IV=Iso.view(),hw=IV.hw+1,hh=IV.hh+1.5,cx=IV.cx,cy=IV.cy;const L=[];
    for(const p of Folk.list)if(p.state!=='carried'&&!p.inside&&Math.abs(p.x-cx)<hw&&Math.abs(p.y-cy)<hh){Animals.screen(p);L.push(p)}
    for(const t of Folk.tribes.values())for(const q of(t.items?Object.values(t.items):[]).concat(t.fortItems||[]))if(Math.abs(q.x-cx)<hw&&Math.abs(q.y-cy)<hh){q.bld=1;Animals.screen(q);L.push(q)}
    for(const b of Settle.list)if(!SHELTER[b.kind].proc&&Math.abs(b.x-cx)<hw+2&&Math.abs(b.y-cy)<hh+2){b.bld=1;if(b.pier)BuildArt.place(b);else Animals.screen(b);L.push(b)}
    for(const t of Folk.tribes.values()){const f=t.fireObj||(t.fireObj={fire:1,t});f.x=t.camp.x;f.y=t.camp.y;if(Math.abs(f.x-cx)<hw&&Math.abs(f.y-cy)<hh){Animals.screen(f);L.push(f)}}
    SeaArt.far(L,cx,cy,hw,hh);Trees.sift(L,pc);L.sort((a,b)=>a.dk-b.dk);this.drawn.length=0;for(const p of L)Draw1(ctx,p,pc);if(typeof Polity!=='undefined')Polity.draw(pc);Strategic.draw(pc);this.labels(pc)},
  glows(pc){if(!Folk.tribes)return;const K=W.K,z=cam.z;for(const t of Folk.tribes.values()){const c=t.camp,fu=typeof CampLife!=='undefined'?CampLife.fire(t):1;if(fu<.04)continue;const x=Iso.sx(c.x,c.y),y=Iso.sy(c.x,c.y)-pc*.3,R=pc*(1.6+1.6*fu+.25*Math.sin(vt*9+t.id));
    if(x<-R||y<-R||x>cv.width+R||y>cv.height+R)continue;ctx.drawImage(Light.glowSprite('#ff9a3c'),x-R,y-R,R*2,R*2)}},
  pick(x,y){let best=null;for(const d of this.drawn){const[a,x0,y0,x1,y1]=d;const pad=Math.max(0,8-(x1-x0))/2;if(x>=x0-pad&&x<=x1+pad&&y>=y0-pad&&y<=y1+pad&&(!best||a.y>best.y))best=a}return best}
};

;

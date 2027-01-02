/* ---- src/render/beasts.js ---- */
'use strict';
/* ===== Beasts: the bison, the wolves and the dogs, drawn frame by frame =====
   Their pictures come from tools/beasttool.py: about 200 to 250 frames each, with real gaits. What makes them flow:
   - the stride is tied to the ground really covered (stride, in heights of the animal), so a planted foot stays planted
     at any speed; walk, trot and gallop are chosen by how fast the animal goes, as in life, by the cadence of the legs;
   - one posture leads to the next: standing, head lowered, grazing, head raised; standing, sitting or lying down, asleep;
   - where two sequences meet they are laid over each other for a moment (blend) and never jump;
   - it breathes, looks round, a dog wags its tail; the dying fall, and a bison's carcass goes through twelve stages. */
/* sets that wear another set's drawings: ops are canvas blends laid over them (s = saturation, d = colour dodge, m = multiply, c = colour) */
{const V={arctic_wolf:['wolf',[['saturation','#808080',.86],['color-dodge','#5b5f66',1],['multiply','#f4f4f2',1]]],arctic_wolf_cub:['wolf_cub',[['saturation','#808080',.86],['color-dodge','#62666c',1],['multiply','#f5f5f3',1]]],
  dog_pup:['wolf_cub',[['color','#c9813c',.8],['color-dodge','#33291c',1]]],hound_pup:['wolf_cub',[['color','#a9783f',.72],['color-dodge','#241d14',1]]]};
 for(const id in V)if(ANIMAL_ANIMS[V[id][0]])ANIMAL_ANIMS[id]=Object.assign({},ANIMAL_ANIMS[V[id][0]],{src:V[id][0],ops:V[id][1]})}
const LIE={sleep:1,settle:1},HEAD={lower:1,graze:1,feed:1,drink:1,raise:1},GAIT={walk:1,trot:1,run:1},ACT={attack:1,attack2:1,leap:1};
Object.assign(Animals,{
  async loadBeast(id,A,img){const S={},I=this.beastImg||(this.beastImg={}),src=A.src||id,get=q=>I[src+'_'+q]||(I[src+'_'+q]=img(asset(src+'_'+q,'assets/animals/'+src+'_'+q+'.png')));
    const paint=im=>{const c=el('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);for(const[o,f,a]of A.ops){g.globalCompositeOperation=o;g.globalAlpha=a;g.fillStyle=f;g.fillRect(0,0,c.width,c.height)}g.globalAlpha=1;g.globalCompositeOperation='destination-in';g.drawImage(im,0,0);return c};
    /* the full size is the picture itself (or its recoloured copy); only the smaller sizes are canvases. Cold: built when such an animal is first seen */
    const chain=im=>{if(LEAN)return Lean.chain(im,A.ops?paint:null,40);const L=[A.ops?paint(im):im];let c=L[0];while(c.height>=40){const n=el('canvas');n.width=Math.max(1,c.width>>1);n.height=Math.max(1,c.height>>1);const g=n.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,n.width,n.height);L.push(n);c=n}return L};
    const all=[...Object.keys(A.seq),...A.carcass.map(c=>c.id)];await Promise.all(all.map(async q=>{const im=await get(q);TreeSprites.lazy(S,q,()=>chain(im),true)}));
    const e=A.seq.death?'death':'sleep';TreeSprites.lazy(S,'grey',()=>LEAN?Lean.again(S[e],c=>TreeSprites.tinted(c,{c:'#8c8a86',a:.7})):S[e].map(c=>TreeSprites.tinted(c,{c:'#8c8a86',a:.7})),true);return S},
  /* which gait: the one whose legs go round at a natural pace; it keeps the one it is in until the speed is clearly another's */
  gait(S,A,u,fast){const Q=A.seq,c=S.seq,k=c==='walk'?1.12:c==='trot'?1:.9,w=Q.walk.stride*1.75*(c==='walk'?1.12:.92),t=Q.trot.stride*2.35*(c==='run'?.86:1.1)*(fast?.78:1);return u<w?'walk':u<t?'trot':'run'},
  seqBeast(a,A,H1){
    const Q=A.seq,st=a.state,p=this.pose(a),S=a._an&&a._an.b?a._an:(a._an={b:1,seq:'idle',t:vt,rev:0,ph:(a.ph||0)%1,look:vt+2+(a.ph||0)*2,rate:1,p:null}),juv=Eco.juv(a);
    const go=(q,rev,rate,bl)=>{if(S.seq===q&&S.rev===(rev?1:0)&&Q[q].loop)return;S.n=(S.n||0)+1;if(!(S.p&&vt-S.t<.09))S.p={seq:S.seq,t:S.t,rev:S.rev,rate:S.rate,t1:vt,d:bl||A.blend};S.seq=q;S.t=vt;S.rev=rev?1:0;S.rate=rate||1};
    const over=()=>{const q=Q[S.seq];return!q.loop&&(vt-S.t)*q.fps*S.rate>=q.n-1};
    /* how fast it goes, in its own heights a second (smoothed) */
    const v=a.vm?(a.v||0)/H1:0;S.u=S.u==null?v:S.u+(v-S.u)*Math.min(1,.16*(speed>5?3:1));
    if(a.lunge>0&&!S.lg&&!juv&&Q.attack){S.lg=1;go(a.vm&&(a.run2||S.seq==='run')?'leap':Math.random()<.5?'attack':'attack2',0,1,.09);return S}
    if(!(a.lunge>0))S.lg=0;
    if(ACT[S.seq]){if(!over())return S;go(a.vm?this.gait(S,A,S.u,a.run2):'idle',0,1,.2);return S}
    if(a.vm&&p==='walk'){const fast=a.run2||st==='flee';   /* up and away: from the ground in one quick movement, or straight into the stride */
      if((LIE[S.seq]||S.seq==='sit')&&!fast){go('sitdown',1,2.2,.12);return S}
      if(S.seq==='sitdown'&&S.rev&&!over()&&!fast)return S;
      const g=this.gait(S,A,S.u,a.run2);if(g!==S.seq)go(g,0,1,GAIT[S.seq]?.18:.2);return S}
    /* what it wants to do standing still */
    let want=p==='sleep'?(st==='rest'||st==='wallow'||st==='down'?'sit':'sleep'):p==='eat'?(st==='drink'?'drink':Q.graze?'graze':'feed'):'idle';
    if(want==='idle'&&!Q.graze&&(st==='idle'||st==='follow'||st==='nurse')&&(S.still||0)>3&&((a.id||0)*7+Math.floor(vt/24))%3<(a.sp.id==='dog'?2:1))want='sit';   /* wolves and dogs sit down when there is nothing to do */
    S.still=want==='idle'||want==='sit'&&p!=='sleep'?(S.still||0)+Math.min(.1,Math.max(0,vt-(S.vt||vt))):0;S.vt=vt;
    let c=S.seq;if(GAIT[c]){S.look=Math.max(S.look,vt+2);if(want==='idle'){go('idle',0,1,.22);return S}c='idle'}   /* stops: straight into what it stopped for */
    if(c===S.seq&&!Q[c].loop&&!over()){   /* a transition plays out, unless it is now going the wrong way */
      if(c==='sitdown'&&!S.rev&&want!=='sit'&&want!=='sleep'||c==='lower'&&!HEAD[want]){const n=Q[c].n-1,f=Math.min(n,(vt-S.t)*Q[c].fps*S.rate);if(c==='lower'){S.seq='raise';S.t=vt-(n-f)/Q.raise.fps;S.rate=1;S.rev=0;S.p=null}else{S.rev=1;S.t=vt-(n-f)/(Q[c].fps*S.rate)}}
      return S}
    if(want==='sleep'){if(c==='sleep')return S;if(c==='settle'&&!S.rev)go('sleep',0,1,.3);else if(c==='sit')go('settle',0,1,.3);else if(c==='sitdown'&&!S.rev)go('settle',0,1,.3);else if(HEAD[c]&&c!=='raise')go('raise',0,1,.1);else go('sitdown',0,1,.2);return S}
    if(want==='sit'){if(c==='sit')return S;if(c==='sitdown'&&!S.rev)go('sit',0,1,.15);else if(LIE[c])go('sit',0,1,.45);else if(HEAD[c]&&c!=='raise')go('raise',0,1,.1);else go('sitdown',0,1,.1);return S}
    if(LIE[c]){if(c==='settle'&&S.rev)go('sit',0,1,.3);else go('settle',1,1.2,.15);return S}   /* wakes: lifts its head, sits up, stands */
    if(c==='sit'){go('sitdown',1,1.1,.12);return S}
    if(HEAD[want]){if(c===want)return S;if(HEAD[c]&&c!=='raise')go(want,0,1,.15);else go('lower',0,1,.2);return S}
    if(HEAD[c]&&c!=='raise'){go('raise',0,1,.1);return S}
    if(c==='look'&&!over())return S;
    if(c!=='idle'){go('idle',0,1,.15);S.look=vt+4+((a.ph||0)*37%7);return S}
    if(vt>S.look&&st!=='alert'&&Q.look){S.look=vt+7+Math.random()*9;go('look',0,1,.1)}
    return S},
  frameAt(a,S,A,seq,t,rev,rate){const q=A.seq[seq];if(q.stride)return Math.floor(S.ph*q.n)%q.n;let f=(vt-t)*q.fps*(rate||1);if(q.loop){f+=(a.ph||0)*3;return((Math.floor(f)%q.n)+q.n)%q.n}f=Math.min(q.n-1,Math.floor(f));return rev?q.n-1-f:f},
  drawBeast(g,a,pc,A,S,sc){
    const sp=a.sp,H1=beastH(sp)*(A.hm||1)*sc,H=H1*pc*ANIMAL_SCALE,corpse=a.ani===2;if(H<2.5)return;if(!S.w){S.w=1;for(const q in A.seq)TreeSprites.warmQ.push(()=>S[q]);TreeSprites.warmGo()}
    const flip=a.face>0?1:-1,k0=H/A.px,put=(L,q,f,al)=>{if(!L||al<=0)return;let l=L.length-1;const full=L.w0?{width:L.w0,height:L.h0}:L[0];while(l>0&&L[l].height<full.height*k0*.98)l--;const im=L[l],r=im.width/full.width,fw=im.width/(q.n||1),w=fw/r*k0,h=im.height/r*k0;g.globalAlpha=al;
      if(a.wade&&!corpse){const cut=.2*H,sh=(ay=>Math.max(0,ay*h-cut))(q.ay);g.drawImage(im,f*fw,0,fw,sh/h*im.height,-q.ax*w,-q.ay*h+cut*.92,w,sh)}else g.drawImage(im,f*fw,0,fw,im.height,-q.ax*w,-q.ay*h,w,h)};
    const heavy=!!A.seq.graze,low=corpse||a._an&&(LIE[a._an.seq]||a._an.seq==='sit');
    if(!a.wade){const[sw,sh2,ox]=Light.shadowBox(H*(low?1.15:.95),0);g.setTransform(1,0,0,1,0,0);g.globalAlpha=Light.alpha*(corpse?.6:.85);g.drawImage(TreeSprites.shadow,a.sx-sw/2+ox,a.sy-sh2*.34,sw,sh2*.52);g.globalAlpha=1}
    if(corpse){this.carcassOf(g,a,A,S,put,flip,H,pc);return}
    const M=a._an&&a._an.b?a._an:null;
    /* the stride follows the ground covered since the last picture */
    if(M&&M.x!=null&&GAIT[M.seq]){const d=Math.hypot(a.x-M.x,a.y-M.y);if(d<3)M.ph=(M.ph+Math.min(.34,d/(A.seq[M.seq].stride*H1)))%1}
    const Z=this.seqBeast(a,A,H1);Z.x=a.x;Z.y=a.y;const q=A.seq[Z.seq],f=this.frameAt(a,Z,A,Z.seq,Z.t,Z.rev,Z.rate);
    if(Eco.sel===a.id){g.setTransform(1,0,0,1,0,0);g.strokeStyle='#e6bb62';g.lineWidth=Math.max(1.5,H*.03);g.beginPath();g.ellipse(a.sx,a.sy,H*.55,H*.17,0,0,6.283);g.stroke()}
    let dx=0;if(ACT[Z.seq]){const u=Math.min(1,(vt-Z.t)*q.fps/q.n);dx=flip*Math.sin(u*Math.PI)*H*(Z.seq==='attack2'?.10:.24)}if(a.hit>0)dx+=Math.sin(vt*70)*H*.03*a.hit/.35;
    /* turning round: a quick swing through the narrow side, not a mirror flip */
    if(Z.fl==null)Z.fl=flip;const dt=Math.min(.1,Math.max(0,vt-(Z.ft==null?vt:Z.ft)));Z.ft=vt;Z.fl+=Math.max(-dt*15,Math.min(dt*15,flip-Z.fl));const fx=(Z.fl<0?-1:1)*(.38+.62*Math.abs(Z.fl));
    g.setTransform(fx,0,0,1,a.sx+dx,a.sy);put(S[Z.seq],q,f,1);
    if(q.loop&&!q.stride&&q.fps<=16&&H>26){const u=(vt-Z.t)*q.fps*(Z.rate||1)+(a.ph||0)*3,r=u-Math.floor(u);if(r>.08)put(S[Z.seq],q,(f+1)%q.n,r)}   /* breathing, sitting, sleeping: the next picture grows out of this one */
    if(Z.p){const u=(vt-Z.p.t1)/Z.p.d;if(u>=1)Z.p=null;else put(S[Z.p.seq],A.seq[Z.p.seq],this.frameAt(a,Z,A,Z.p.seq,Z.p.t,Z.p.rev,Z.p.rate),(1-u)*(1-u*u))}   /* the last movement fades out over the new one */
    g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
    if(a.wade){const ph=(vt*1.4+(a.ph||0))%1,rr=H*.5;g.lineWidth=Math.max(1,H*.022);for(const[r,al]of[[rr*(.8+ph*.45),.5*(1-ph)],[rr*.78,.55]]){g.strokeStyle='rgba(230,243,252,'+al+')';g.beginPath();g.ellipse(a.sx,a.sy-H*.02,r,r*.24,0,0,6.283);g.stroke()}if(a.vm&&Math.random()<.25)this.puff(a,1)}
    else if(a.vm&&Z.seq==='run'&&Math.random()<(heavy?.5:.3))this.puff(a,0);
    this.drawn.push([a,(a.sx-H*.6)/dpr,(a.sy-H)/dpr,(a.sx+H*.6)/dpr,a.sy/dpr])},
  /* the fall, then what is left of it: a bison decays by its flesh and the days, with flies over it; a wolf greys and fades */
  carcassOf(g,a,A,S,put,flip,H,pc){
    const D=A.seq.death,C=A.carcass,f=a.m0?a.meat/a.m0:0,done=!D||a.t*D.fps>=D.n+4;g.setTransform(flip,0,0,1,a.sx,a.sy);
    if(!done){put(S.death,D,Math.min(D.n-1,Math.floor(a.t*D.fps)),1);g.setTransform(1,0,0,1,0,0);return}
    if(C.length){const M=a._an||(a._an={st:-1,o:-1,t:-9});let s=f>.72?(a.t<DAY*.12?-1:1+Math.min(2,Math.floor(a.t/(DAY*.3)))):f>.12?4+Math.min(3,Math.floor((.72-f)/.15)):f>0?8:9+Math.min(2,Math.floor((a.t-(a.bt||a.t))/(DAY*.9)));if(!D&&s<0)s=1;
      if(s!==M.st){M.o=M.first?M.st:s;M.first=1;M.st=s;M.t=vt}
      const al=a.bt!=null&&a.t-a.bt>DAY*2?Math.max(0,1-(a.t-a.bt-DAY*2)/DAY):1,one=(k,x)=>{if(k<0){if(D)put(S.death,D,D.n-1,x)}else{const c=C[Math.min(k,C.length-1)];put(S[c.id],c,0,x)}},u=(vt-M.t)/1.6;
      one(s,al);if(M.o!==s&&u<1)one(M.o,(1-u)*al);
      if(s>=2&&s<=8&&H>16){g.setTransform(1,0,0,1,a.sx,a.sy);g.globalAlpha=.8;g.fillStyle='#15120f';const n=s<4?2:s<8?6:3,r=Math.max(.7,H*.011);for(let i=0;i<n;i++){const t=vt*(1.1+i*.17)+i*2.4;g.beginPath();g.arc(Math.sin(t*1.7+i)*H*.42+Math.sin(t*7)*H*.03,-H*(.32+.22*Math.sin(t*1.1+i*1.9))+Math.cos(t*9)*H*.02,r,0,6.283);g.fill()}}}   /* flies */
    else{const e=D?'death':'sleep',q=A.seq[e],n=D?q.n-1:0,al=Math.max(0,Math.min(1,f*3));put(S[e],q,n,al);put(S.grey,q,n,al*Math.min(1,(1-f)*1.6))}
    g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
    if(a.bloody&&C.length&&a.t<DAY*1.6&&this.bl){const i=Math.min(5,Math.floor(a.t/(DAY*.05))),b=this.bl.pool[i],bw=H*1.0*b.width/this.bl.pool[5].width,bh=bw*b.height/b.width;g.globalCompositeOperation='multiply';g.globalAlpha=Math.max(0,Math.min(1,1.8-a.t/(DAY*.9)))*.55;g.drawImage(b,a.sx-bw/2+flip*H*.05,a.sy-bh*.45,bw,bh);g.globalCompositeOperation='source-over';g.globalAlpha=1}}
});

;

/* ---- src/sim/instinct.js ---- */
'use strict';
/* ===== Instinct: how a wild animal notices danger, and what it does about it =====
   Senses       An animal does not know what it cannot see, hear or smell.
     sight      far, but not behind it, not through trees, badly in the dark; a creeping hunter is hard to see, a
                running one is not; a grazer with its head down sees little, one that lifts its head sees much
     hearing    all round, asleep too; a walking body makes noise, a stalking one hardly any; rain and wind drown it
     smell      only downwind (the wind is the sky's own, sky.js), but then from far and at night as well
   Awareness    a.aw rises with every look that catches something and fades again. Half aware, an animal lifts its head
                and stares ('alert'); its neighbours see it do so and look up too. It does not bolt at the sight of a
                wolf: it lets it come to its flight distance, shifts away while it can, and runs when it must.
   Answers      flight as a herd (all one way, not each its own), zigzag of small game under the hunter's nose, down the
                burrow, up a tree, lying dead still (fawns), rolled up (hedgehogs), a ring of adults round the calves
                (bison), standing ground (the strong), or a charge.
   Fear of a place   Where an animal was killed, others will not graze for days (FP, hunters; FH, people): herds move on
                from a hunting ground, and people find that the game round an old camp has grown thin and shy.
   Learning     a.hum, what an animal thinks of people: shot at, or seeing its own fall, it grows shy (-1); fed by camp
                refuse or fields, or left in peace, it grows bold (+1). The young learn half of it from their mother. */
const NOSE={brown_bear:1.9,black_bear:1.8,wolf:1.6,arctic_wolf:1.6,boar:1.4,deer:1.3,red_fox:1.2,arctic_fox:1.3,badger:1.3,camel:1.1,fennec:1.1,vulture:.2,eagle:.2};
Object.assign(STATE_LABEL,{alert:'Alert, watching',shift:'Moving away from danger',bolt:'Running for its burrow',hide:'Hiding in its burrow',freeze:'Lying still, hoping not to be seen',curl:'Rolled up in its spines',ring:'Guarding the calves in a ring',
  pant:'Catching its breath',play:'Playing',wallow:'Rolling in the dust',dig:'Digging up a cache'});
Object.assign(Eco,{
  /* the wind at a cell: [x, y] the way it blows, and its strength 0..1 */
  wind(i){if(typeof Sky==='undefined'||!Sky.ready)return[.707,.707,.3];const k=Sky.ci[i],x=Sky.ux[k],y=Sky.uy[k],s=Math.hypot(x,y)||1;return[x/s,y/s,Math.min(1,s/140)]},
  /* one look: how much animal a makes out of h (an animal or a person) at distance d, 0..1 */
  perceive(a,h,d){
    const sp=a.sp,V=sp.vision*a.g.vision,st=a.state,asleep=st==='sleep'||st==='hibernate'||st==='hide',human=!h.ani,i=this.idx(a);
    const creep=human?!!h.stalk:h.state==='hunt'&&!h.charge||h.state==='manhunt'&&!h.charge||h.state==='raid',run=h.moving&&(human?h.run:h.run2&&!creep),mv=run?1.7:h.moving?creep?.42:1:.22;
    let g=0;if(d>V*1.75)return 0;
    if(!asleep){const hr=this.ctx?this.ctx.hr:12,dark=hr<5||hr>20.5,light=dark?(sp.act==='day'?.45:.85):1,j=this.idx(h),hb=HAB[Env.hk[j]];
      const cover=hb==='forest'||hb==='taiga'||hb==='wetland'?.7:hb==='savanna'||hb==='grass'||hb==='steppe'?.85:1,down=st==='graze'||st==='eat'||st==='drink'||st==='feed'||st==='rest'?.6:st==='alert'?1.35:1;
      let cone=1;if(a.mh!=null){const da=Math.abs(this.angDiff(Math.atan2(h.y-a.y,h.x-a.x),a.mh));cone=sp.hunts&&sp.diet==='carnivore'?(da>1.9?.25:1):da>2.65?.3:1}   /* a grazer's eyes stand at the sides of its head: only a narrow strip behind it is blind; a hunter looks ahead */
      const R=V*1.25*light*cover*down*cone*(.45+.55*Math.min(1.4,mv))*(human?1.1:Math.min(1.15,.75+(h.sp.h||.5)*.4))*(h.state==='freeze'?.2:1);if(d<R)g=(1-d/R)*1.5}
    const P=typeof Sky!=='undefined'&&Sky.ready?Sky.P[Sky.ci[i]]:0,w=this.wind(i);
    {const R=V*.8*mv*(P>.2?.55:1)*(1-.35*w[2]);if(d<R)g=Math.max(g,(1-d/R)*1.1)}
    {const nose=NOSE[sp.id]||1,R=V*.95*nose,dot=((a.x-h.x)*w[0]+(a.y-h.y)*w[1])/(d||1);if(dot>.4&&d<R)g=Math.max(g,(1-d/R)*dot*(P>.2?.6:1))}   /* the wind carries its smell this way */
    return asleep?g*.6:g},
  angDiff(a,b){let d=a-b;while(d>Math.PI)d-=6.2832;while(d<-Math.PI)d+=6.2832;return d},
  /* the distance at which this animal will not wait any longer */
  fid(a,b){const sp=a.sp;return(sp.wary||2+Math.sqrt(b.sp.mass||1)*.55+(b.sp.run||2)*.25)*(b.state==='hunt'||b.hunger>(b.sp.huntAt||.5)?1.15:.7)*(a.hunger>.85||a.thirst>.85?.55:1)*(a.vig>W.time?1.3:1)*(this.juv(a)?1.2:1)},
  threat(a){
    const sp=a.sp,V=sp.vision*a.g.vision,r=Math.max(sp.wary||0,Math.min(11,V)),dts=Math.min(2.2,Math.max(.2,W.time-(a.lkT==null?W.time-1:a.lkT)));
    a.lkT=W.time;a.eye=null;a.aw=(a.aw||0)*Math.exp(-dts*.3);let best=null,bd=1e9,eye=null,ed=1e9;
    if(this.hc){const GS=this.GS,gw=this.gw,x0=Math.max(0,((a.x-r)/GS)|0),x1=Math.min(gw-1,((a.x+r)/GS)|0),y0=Math.max(0,((a.y-r)/GS)|0),y1=Math.min(gw-1,((a.y+r)/GS)|0);let any=0;
      for(let gy=y0;gy<=y1&&!any;gy++)for(let gx=x0;gx<=x1;gx++)if(this.hc[gy*gw+gx]){any=1;break}
      if(any)this.near(a,r,(b,d2)=>{
        if(!b.sp.hunts||b.hid)return;const w=this.preyW(b,a),rival=sp.hunts&&b.sp!==sp&&b.sp.mass>sp.mass*1.8&&!b.sp.fly;if(!w&&!rival)return;const d=Math.sqrt(d2);
        if(b.sp.fly){if(b.state==='hunt'&&b.tgt===a.id&&(b.charge||d<V*.35)&&d2<bd){bd=d2;best=b}return}
        if((b.state==='sleep'||b.state==='rest')&&d>1.5)return;
        const ours=b.state==='hunt'&&(b.tgt===a.id||a.group&&this.byId.get(b.tgt)?.group===a.group),chase=ours&&b.charge;
        const g=this.perceive(a,b,d);a.aw=Math.min(1.6,a.aw+g*Math.min(1.1,.35+dts*.45));if(a.aw<.55&&!(chase&&g>.1))return;   /* not made out yet */
        if(chase||d<this.fid(a,b)&&(rival&&!w?d<3&&b.hunger>.5:this.mass(a)<this.mass(b)*2.4||ours&&sp.aggr>.5||this.canHunt(b,a)>0)){if(d2<bd){bd=d2;best=b}}else if(w&&d2<ed){ed=d2;eye=b}})}
    if(!best&&typeof Folk!=='undefined'){const h=Folk.scare(a);if(h){if(h.eye){if(!eye){eye=h;ed=0}}else best=h}}   /* people (src/sim/encounters.js) */
    if(!best)a.eye=eye;return best},
  /* ---------- something is there: stop, look, warn the others, edge away ---------- */
  alert(a){const e=a.eye;if(!e||a.owner||a.hunger>.88||a.thirst>.88||W.time<(a.calm||0)||a.state==='hunt'||a.state==='feed'&&a.sp.hunts)return false;
    const d=Math.hypot(e.x-a.x,e.y-a.y);a.face=(e.x-e.y)>(a.x-a.y)?1:-1;a.mh=Math.atan2(e.y-a.y,e.x-a.x);
    if(a.state!=='alert'){const fresh=!(a.alS>W.time-20);if(fresh)a.alS=W.time;this.set(a,'alert');a.eyeD=d;a.think=.5+Math.random()*.4;
      if(fresh&&a.group)this.near(a,6,b=>{if(b.group===a.group&&b.aw<.5){b.aw=.5;b.think=Math.min(b.think,.3+Math.random()*.5)}});return true}   /* one head goes up, then all of them */
    if(W.time-a.alS>7+a.ph*1.2&&!(e.state==='hunt')){a.calm=W.time+8+Math.random()*8;a.aw=.15;return false}   /* nothing came of it: back to grazing */
    if(d<(a.eyeD||99)-.35||d<4&&Math.random()<.4){const an=Math.atan2(a.y-e.y,a.x-e.x)+(Math.random()-.5)*.8,x=a.x+Math.cos(an)*3.2,y=a.y+Math.sin(an)*3.2;a.eyeD=d;if(this.walkable(x,y,a.sp)&&this.clear(a,x,y)){this.set(a,'shift',x,y,.35);a.think=1;return true}}
    a.eyeD=d;a.think=.5+Math.random()*.5;return true},
  /* ---------- danger: each kind in its own way ---------- */
  respond(a,th,i,juv,st){const sp=a.sp,d=Math.hypot(th.x-a.x,th.y-a.y),man=th.sp===HUMAN,chased=th.state==='hunt'&&th.charge;
    if(st==='hibernate'&&Math.random()<.5)return;
    if(sp.burrow&&a.home&&!sp.hibernate||sp.burrow&&a.home&&st!=='hibernate'){const dh=Math.hypot(a.home.x-a.x,a.home.y-a.y);
      if(dh<.8){this.hide(a);return}if(dh<9&&dh<Math.hypot(a.home.x-th.x,a.home.y-th.y)+.5){this.set(a,'bolt',a.home.x,a.home.y,1,th.id);a.think=.4;return}}
    if(sp.armor>.4&&d<3){this.set(a,'curl');a.think=2+Math.random()*2;return}
    if(juv&&this.lieLow(a,th))return;
    if(!man&&sp.social==='herd'&&sp.aggr>.5&&this.ring(a,th,juv))return;
    if(!juv&&!man&&sp.aggr>.5&&this.mass(a)*(1+a.hp)>this.mass(th)*1.1&&!(a.hp<.35)){
      if(d<2.5&&th.state==='hunt'){this.set(a,'defend',th.x,th.y,1,th.id);return}
      a.face=(th.x-th.y)>(a.x-a.y)?1:-1;this.set(a,'alert');a.think=.4;return}
    if(sp.climb&&(HAB[Env.hk[i]]==='forest'||HAB[Env.hk[i]]==='taiga')){this.set(a,'climb',a.x,a.y,0);a.climbT=8+Math.random()*10;return}
    this.flee(a,th);if(typeof Social!=='undefined')Social.alarm(a,th)},
  /* a very young fawn, calf or lamb does not run: it drops where it stands and does not stir */
  lieLow(a,th){const sp=a.sp;if(!(this.juv(a)&&sp.mass>=2&&sp.diet==='herbivore'&&sp.aggr<.5&&a.age<sp.mature*.35)||th.state==='hunt'&&th.charge&&th.tgt===a.id)return false;this.set(a,'freeze');a.think=1.6;return true},
  hide(a){this.set(a,'hide');a.hid=1;a.x=a.home.x+(a.id%5-2)*.06;a.y=a.home.y;a.think=6+Math.random()*10;a.aw=0},
  /* the adults shoulder to shoulder, facing out, the calves behind them */
  ring(a,th,juv){if(!a.group)return false;let n=0,cx=0,cy=0,m=0,rk=0;this.near(a,7,b=>{if(b.group!==a.group||b.state==='down')return;m++;cx+=b.x;cy+=b.y;if(!this.juv(b)){n++;if(b.id<a.id)rk++}});if(!juv)n++;if(n<3)return false;
    cx=(cx+a.x)/(m+1);cy=(cy+a.y)/(m+1);
    if(juv){this.set(a,'ring',cx+(Math.random()-.5)*.4,cy+(Math.random()-.5)*.4,1,th.id);a.think=.6;return true}
    const R=.6+.22*n,an=Math.atan2(th.y-cy,th.x-cx)+(rk%2?1:-1)*Math.ceil(rk/2)*Math.min(.65,3.1/n);this.set(a,'ring',cx+Math.cos(an)*R,cy+Math.sin(an)*R,1,th.id);a.rgA=an;a.think=.6;return true},
  flee(a,th){
    const dx=a.x-th.x,dy=a.y-th.y,d=Math.hypot(dx,dy)||1,G=a.group?this.groups.get(a.group):null,sm=a.sp.mass<=1.2;let an0=Math.atan2(dy,dx),r=6;
    /* a herd runs one way: whoever bolts first leads, the rest turn with it unless that is toward the danger */
    if(G&&G.fl&&W.time-G.fl.t<2.5&&!(sm&&d<1.8)){const df=this.angDiff(G.fl.a,an0);if(Math.abs(df)<1.25)an0+=df*.75}
    if(sm&&d<1.9&&th.sp!==HUMAN){an0+=(Math.random()<.5?1:-1)*(.8+Math.random()*.9);r=2.4;a.jink=W.time}   /* small game doubles back under the hunter's nose */
    let best=null,bs=-1e9,ba=an0;const FH=this.fearAt('FH',a.x,a.y);
    for(let k=0;k<7;k++){const an=an0+(k-3)*.35,x=a.x+Math.cos(an)*r,y=a.y+Math.sin(an)*r;if(!this.walkable(x,y,a.sp))continue;
      const j=(y|0)*W.N+(x|0),cover=(HAB[Env.hk[j]]==='forest'?.6:0)+(a.sp.climber&&this.Ac?Math.min(3,this.Ac[j])*.75:0),   /* the ibex runs for the rocks, where nothing with paws can follow */
        sc=-Math.abs(k-3)*.3+cover+this.suit(a.sp,j)*.3-Math.max(0,this.fearAt('FH',x,y)-FH)*.4-(this.walkable(a.x+Math.cos(an)*r*1.8,a.y+Math.sin(an)*r*1.8,a.sp)?0:.5);if(sc>bs){bs=sc;best=[x,y];ba=an}}   /* not into a corner */
    if(!best)best=[a.x+dx/d*3,a.y+dy/d*3];if(G&&!sm)G.fl={a:ba,t:W.time};
    const kid=a.kids.length?a.kids.map(id=>this.byId.get(id)).find(k=>k&&!k.dead&&this.juv(k)&&(k.x-a.x)**2+(k.y-a.y)**2<16):null;
    this.set(a,kid?'protect':'flee',best[0],best[1],1,th.id);a.fx=th.x;a.fy=th.y;a.keep=kid?kid.id:0;a.think=sm&&d<2?.25:.4},
  /* ---------- places of fear ---------- */
  FS:6,
  mark(k,x,y,v){const n=this.fn=Math.ceil(W.N/this.FS);let A=this[k];if(!A||A.length!==n*n)A=this[k]=new Float32Array(n*n);const gx=x/this.FS|0,gy=y/this.FS|0;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=gx+dx,Y=gy+dy;if(X<0||Y<0||X>=n||Y>=n)continue;const i=Y*n+X;A[i]=Math.min(3,A[i]+v*(dx||dy?.4:1))}},
  fearAt(k,x,y){const A=this[k];if(!A||x<0||y<0)return 0;return A[Math.min(this.fn-1,y/this.FS|0)*this.fn+Math.min(this.fn-1,x/this.FS|0)]||0},
  /* what a place is worth to a grazer that remembers: 1 where nothing ever happened */
  fearMul(a,x,y){if(a.owner||a.sp.hunts&&a.sp.mass>2)return 1;const k=a.hunger>.8?.12:a.hunger>.6?.4:1,h=a.hum||0;return 1/(1+k*(this.fearAt('FP',x,y)*.8+this.fearAt('FH',x,y)*(PREY[a.spId]?1:.4)*(1-h*.6)))},
  fadeFear(dt){this.fdT=(this.fdT||0)+dt;if(this.fdT<4)return;const q=this.fdT;this.fdT=0;for(const[k,h]of[['FP',DAY*1.5],['FH',DAY*5]]){const A=this[k];if(!A)continue;const m=Math.pow(.5,q/h);for(let i=0;i<A.length;i++)if(A[i]){A[i]*=m;if(A[i]<.01)A[i]=0}}},
  /* an animal's mind about people changes */
  regard(a,dv){a.hum=cl((a.hum||0)+dv,-1,1)},
});
{const R0=Eco.reset;Eco.reset=function(){this.FP=this.FH=null;return R0.apply(this,arguments)};
 const S0=Eco.step;Eco.step=function(dt,q){if(!q)this.fadeFear(dt);return S0.apply(this,arguments)};
 const N0=Eco.spawn;Eco.spawn=function(id,x,y,o){const a=N0.apply(this,arguments);if(a){a.bold=cl(.5+gauss()*.18,.05,.95);const m=o&&o.mother&&this.byId.get(o.mother);a.hum=m?(m.hum||0)*.5:PREY[a.spId]?-.05:0}return a}}
DV.on('animalDied',(a,cause)=>{if(!W||!a||a.owner)return;
  if(/hunted by humans|killed by humans/.test(cause)){Eco.mark('FH',a.x,a.y,.9);Eco.near(a,9,b=>{if(b.sp.kind===a.sp.kind){Eco.regard(b,-.3);b.vig=W.time+DAY*2}})}   /* the others saw who did it */
  else if(cause==='predation'||cause==='wounds from a predator')Eco.mark('FP',a.x,a.y,a.sp.mass>1?.8:.3)});

;

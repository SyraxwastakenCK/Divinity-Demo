/* ---- src/sim/warcamp.js ---- */
'use strict';
/* ===== The war camp (Phase 8) =====
   No band goes straight from the road into a battle. Short of the enemy's town it halts, looks for dry, level ground near
   water and out of reach of the walls, and raises a camp: tents, a fire with a cauldron, water skins, racks for the arms,
   a line of stakes towards the enemy.
     the needs   every man eats from the wagon at the cauldron (B.food, in days for the whole band), fetches water or
                 drinks from the skins, and sleeps by the tents until he is rested. A few stand sentry, in turns.
     forage      by day some go out for food; close to the enemy they take it from the enemy's own land and stores.
     the attack  comes at dawn, once the band is fed and has slept. A hungry band attacks in despair or turns home.
     the road    a band that night overtakes far from its goal sleeps by a small fire and goes on at first light.
     the siege   men who are tired or hungry go back from the gate to the camp and return rested; at night only a
                 guard stays by the gate. With food in the camp a siege lasts for days, and the town eats its store: when
                 that is gone and hunger has been long, it opens the gate.
     the sortie  brave defenders may come out by night to burn the supplies; the sentries must see them first.
   Battles the god is not near are still reckoned in one go (War.reckon), and the same things count there: water, food in
   the wagons, the lie of the land.  WarCamp.list keeps the camps, and for a day or two what is left of them. */
Object.assign(FOLK_STATE,{pitch:'Pitching the war camp',mess:'Going to the cooking fire',tobed:'Going to their tent',campwatch:'Standing sentry at the war camp',forage:'Foraging for the army',towater:'Fetching water for the camp',muster:'Mustering at the war camp',sortie:'On a night raid against the enemy camp'});
for(const k of['pitch','campwatch','forage','muster']){COMMIT[k]=300;WORK_STILL[k]=1}for(const k of['mess','tobed','towater','sortie'])COMMIT[k]=300;
{const F={w_wagon:1.9,w_tent_war:2.9,w_tent_round:2.3,w_tent_ridge:2.2,w_tent_noble:2.6,w_rack_swords:1.1,w_armor_stand:.75,w_supplies:1.35,w_archery:1.15,w_rack_spears:1.15,w_drums:1.05,w_standards:1.15,w_stakes:1.7,w_chest:.8,w_map_table:1.05,w_tent_patched:2.1,w_brazier:.85,w_tent_command:3,w_cauldron:1.75,w_tent_long:2.8,
  n_camel_rest:1.5,n_shade_rugs:2,n_waterskins:.95,n_tea_rug:1.3,t_lean_tent:1.8,t_tripod_pot:1,t_packs:.8,t_sacks:.8,t_barrels:.9,t_crates:1,t_parcel:.5,t_trough_wood:.9};for(const k in F)CAMP_ITEMS[k]=Object.assign(CAMP_ITEMS[k]||{},{foot:F[k]})}
const WarCamp={
  list:[],nid:1,stats:{camps:0,nights:0,meals:0,sorties:0,starved:0},
  reset(){this.list=[];this.nid=1;this.stats={camps:0,nights:0,meals:0,sorties:0,starved:0}},
  LIT:{w_cauldron:1,w_brazier:1,t_tripod_pot:1,n_tea_rug:1},
  /* ---------- where to camp ---------- */
  /* the way of the band as a list of points a cell apart */
  way(x0,y0,x1,y1){const P=Way.find(x0,y0,x1,y1)||[[x1,y1]],out=[];let x=x0,y=y0;for(const q of P){const d=Math.hypot(q[0]-x,q[1]-y),n=Math.max(1,Math.round(d));for(let k=1;k<=n;k++)out.push([x+(q[0]-x)*k/n,y+(q[1]-y)*k/n]);x=q[0];y=q[1]}return out},
  water(x,y,r){let best=null,bd=r*r;const N=W.N,R=Math.ceil(r);for(let b=-R;b<=R;b++)for(let a=-R;a<=R;a++){const d=a*a+b*b;if(d>=bd)continue;const X=(x|0)+a,Y=(y|0)+b;if(X<1||Y<1||X>=N-1||Y>=N-1)continue;const i=Y*N+X;if(Folk.ok(X+.5,Y+.5)&&Eco.atWater(i)){bd=d;best=[X+.5,Y+.5]}}return best},
  /* level, dry, open ground: how much of a circle can be camped on */
  room(x,y,r){let n=0,g=0;for(let k=0;k<21;k++){const q=k<1?0:k<9?r*.5:r,a=k*.785,X=x+Math.cos(a)*q,Y=y+Math.sin(a)*q;n++;if(!Folk.ok(X,Y))continue;const i=(Y|0)*W.N+(X|0);if(Eco.Wet[i]||Eco.Ac[i]>1||W.Vo[i]>.05)continue;g++}return g/n},
  score(x,y,r,att,def,C,ideal,need){const g=this.room(x,y,r);if(g<need)return-99;const i=(y|0)*W.N+(x|0),d=Math.hypot(x-C.x,y-C.y);let s=g*6-Math.abs(d-ideal)*.35;
    const w=this.water(x,y,8);if(w)s+=3-Math.hypot(w[0]-x,w[1]-y)*.25;else s-=1.5;s+=cl((W.H[i]-W.H[(C.y|0)*W.N+(C.x|0)])*9,-1.5,1.5);
    for(const S of Strategic.list){const q=Math.hypot(S.x-x,S.y-y);if(q<7&&STRAT_KINDS[S.k].land)s+=S.by===def.id?-2:S.k==='hill'||S.k==='oasis'||S.k==='ford'?2.2:.8}
    for(const o of Folk.tribes.values())if(o!==def&&o!==att&&Math.hypot(o.camp.x-x,o.camp.y-y)<9)return-99;
    for(const b of Settle.list)if(!b.gone&&Math.hypot(b.x-x,b.y-y)<r+1.2)return-99;
    for(const c of this.list)if(c.st!=='struck'&&Math.hypot(c.x-x,c.y-y)<r+4)return-99;
    if(W.oases&&W.oases.length){const z=oasisNear(x,y);if(z&&z.d<z.o.rs+r*.6)return-99}
    const v=W.veg&&W.veg.cell;if(v){let n=0;for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const q=v[((y|0)+b)*W.N+(x|0)+a];if(q)n+=q.filter(t=>!t.dead&&!DV.trees[t.d].prop).length}s-=n*.3}return s},
  site(att,def,x0,y0,n){const C=def.camp,G=typeof Fort!=='undefined'&&Fort.standing(def)?Fort.ring(def).box:null,wall=G?Math.max(G[2]-G[0],G[3]-G[1])*.5:3,P=this.way(x0,y0,C.x,C.y),L=P.length,ideal=Math.min(wall+11,Math.max(wall+8,L*.55)),r=n>16?4.8:n>10?4.3:n>6?3.8:3.1,reg=Eco.region(x0,y0);
    let base=P[0]||[x0,y0];for(const q of P){if(Math.hypot(q[0]-C.x,q[1]-C.y)<ideal)break;base=q}
    let best=null,bs=-50,rr=r;for(let k=0;k<260&&!(best&&(k===80||k===160));k++){if(k>=80)rr=2.5;const a=k*2.4,q=k?Math.sqrt(k)*1.05:0,x=base[0]+Math.cos(a)*q,y=base[1]+Math.sin(a)*q;if(x<5||y<5||x>W.N-5||y>W.N-5||Eco.region(x,y)!==reg||Math.hypot(x-C.x,y-C.y)<wall+(k<160?6:3))continue;const s=this.score(x,y,rr,att,def,C,ideal,k<80?.8:.6);if(s>bs){bs=s;best=[x,y]}}
    return best?{x:best[0],y:best[1],r:rr,s:bs}:null},
  /* ---------- what stands in it ---------- */
  desert(x,y){const h=HAB[Env.hk[(y|0)*W.N+(x|0)]];return h==='desert'||h==='oasis'||Veg.DD&&Veg.DD[(y|0)*W.N+(x|0)]<=9},
  layout(c,t,n){const L=[],e=t.era||1,face=Math.atan2(c.fy-c.y,c.fx-c.x),dry=this.desert(c.x,c.y),wheel=Tech.has(t,'wheel');
    const put=(mk,a,r,w)=>{const D=CAMP_ITEMS[mk];if(!D||!CIV_SPRITES[mk])return null;for(let k=0;k<27;k++){const q=a+(k%2?1:-1)*Math.ceil((k%9)/2)*.19,R=r+(k/9|0)*.55,x=c.x+Math.cos(q)*R,y=c.y+Math.sin(q)*R;const h=D.foot*.42;if([[0,0],[h,0],[-h,0],[0,h],[0,-h]].some(q=>!Folk.ok(x+q[0],y+q[1])||Eco.Wet[((y+q[1])|0)*W.N+((x+q[0])|0)]))continue;if(L.some(o=>Math.hypot(o.x-x,o.y-y)<(o.full+D.foot)*.44))continue;const o={kind:'t_parcel',mk,x,y,foot:.5,full:D.foot,item:1,t:t.id,prog:0,w:w||1};L.push(o);return o}return null};
    if(c.kind==='bivouac'){put('t_tripod_pot',face,.05,.4);put('t_lean_tent',face+3.1,2,.5);if(n>6)put('t_lean_tent',face+1.9,2.1,.5);put('t_packs',face-1.7,1.6,.2);return L}
    put(e>=2?'w_cauldron':'t_tripod_pot',0,.05,.6);
    const back=face+Math.PI,T=Math.max(1,Math.min(9,Math.ceil(n/3.2))),kinds=e>=4?['w_tent_round','w_tent_long','w_tent_ridge']:e>=3?['w_tent_round','w_tent_ridge','w_tent_patched']:e===2?['w_tent_patched','w_tent_ridge','t_lean_tent']:['w_tent_patched','t_lean_tent'];
    put(e>=5?'w_tent_war':e>=3?'w_tent_command':e===2?'w_tent_noble':'w_tent_patched',back,c.r*.86,1.3);
    for(let k=0;k<T-1;k++){const s=k%2?1:-1,q=(k>>1)+1;put(kinds[k%kinds.length],back+s*q*.74,c.r*(q>2?1.04:.92),1)}
    if(wheel)put('w_wagon',face+1.75,c.r*.7,.4);else put('t_packs',face+1.7,c.r*.6,.2);
    put(e>=3?'w_supplies':'t_sacks',face+2.1,c.r*.52,.3);put(dry?'n_waterskins':e>=3?'t_barrels':'n_waterskins',face-2.05,c.r*.5,.3);
    if(dry){put('n_camel_rest',face-1.6,c.r*.86,.1);put('n_tea_rug',face-.8,c.r*.5,.2);if(n>9)put('n_shade_rugs',face+.8,c.r*.62,.5)}
    put('w_rack_spears',face-.62,c.r*.72,.3);if(e>=3)put('w_rack_swords',face+.62,c.r*.72,.3);if(e>=4)put('w_armor_stand',back-.35,c.r*.5,.2);if(t.knows&&t.knows.bow)put('w_archery',face-1.25,c.r*.95,.3);
    put('w_standards',face,c.r*.66,.2);if(e>=2){put('w_drums',back+.62,c.r*.5,.2);put('w_brazier',face+.32,c.r*.95,.3)}if(e>=3){put('w_map_table',back+.05,c.r*.42,.2);put('w_brazier',face-.36,c.r*.98,.3)}if(e>=4)put('w_chest',back+.95,c.r*.55,.1);
    const S=e>=2?Math.min(5,2+(n>>3)):2;for(let k=0;k<S;k++)put('w_stakes',face+(k-(S-1)/2)*.42,c.r+1.15,.5);return L},
  make(B,kind,S,att,def,n){const c={id:this.nid++,kind,t:att.id,def:def.id,x:S.x,y:S.y,r:S.r,fx:def.camp.x,fy:def.camp.y,st:'to',at:W.time,since:0,meals:0,slept:0,foraged:0,burnt:0,alarm:-1e9,n,items:null};
    c.wat=this.water(S.x,S.y,9);c.skins=n*(this.desert(S.x,S.y)?2.4:1.8);c.own=Strategic.list.some(s=>s.by===att.id&&Math.hypot(s.x-c.x,s.y-c.y)<16)?1:0;c.items=this.layout(c,att,n);this.list.push(c);return c},
  /* the first moment of a march: where will they halt (0 = nowhere; the old way, straight at it) */
  plan(B,att,def,F){const L=F.find(p=>p.id===B.lead)||F[0];if(B.food==null)B.food=.55+1.35*(B.sup==null?1:B.sup);const S=this.site(att,def,L.x,L.y,F.length);if(!S){B.wc=0;return}B.wc=this.make(B,'siege',S,att,def,F.length);this.stats.camps++},
  seat(c,p,r){const a=(p.id*2.399)%6.283,q=r||1.05;return[c.x+Math.cos(a)*q*1.05,c.y+Math.sin(a)*q]},
  bed(c,p){const T=c.items.filter(o=>/tent|shade/.test(o.mk)&&o.prog>=1);if(!T.length)return this.seat(c,p,1.7);const o=T[p.id%T.length],k=(p.id/T.length|0)%4,d=Math.hypot(c.x-o.x,c.y-o.y)||1;return[o.x+(c.x-o.x)/d*(o.foot*.33+.25)+(k-1.5)*.42*(c.y-o.y)/d,o.y+(c.y-o.y)/d*(o.foot*.33+.25)-(k-1.5)*.42*(c.x-o.x)/d]},
  go(p,st,x,y,run){if(p.state!==st||Math.hypot(p.tx-x,p.ty-y)>.6){if(!Folk.ok(x,y)){x=(x+p.war.B.wc.x)/2;y=(y+p.war.B.wc.y)/2}Folk.set(p,st,x,y,run)}},
  night(){const h=hourAt();return h>=20.5||h<5},
  /* ---------- a day of one man in the camp ---------- */
  tend(p,B,c,att,F,k,dt){const h=hourAt(),night=this.night(),home=Math.hypot(p.x-c.x,p.y-c.y)<c.r+3,n=F.length,raid=c.raid&&c.raid.length?c.raid.map(i=>Folk.byId.get(i)).filter(q=>q&&!q.dead&&q.war&&q.war.side==='sortie'&&q.war.stage!=='flee'):null;
    if(home)p.warmth=Math.max(p.warmth,.62);
    /* the enemy is in the camp */
    if(raid&&raid.length&&(W.time-c.alarm<DAY*.12||p.state==='campwatch')){let nr=null,bd=81;for(const q of raid){const d=(q.x-p.x)**2+(q.y-p.y)**2;if(d<bd){bd=d;nr=q}}if(nr){if(p.state==='campwatch'&&bd<(p.trait.brave>.5?30:18)&&W.time-c.alarm>DAY*.12){c.alarm=W.time;c.caught=1}if(W.time-c.alarm<DAY*.12){War.fighter(p,B,raid,att,Folk.tribes.get(B.def),dt);return}}}
    if(p.state==='eat'){if(p.stT>2.2){const e=Math.min(p.hunger-.02,B.food*n);if(e>0){p.hunger-=e;B.food=Math.max(0,B.food-e/n*(c.own?.6:1));c.meals++;this.stats.meals++;if(p.kitF<.4)p.kitF=.4}Folk.done(p);p.state='idle';p.stT=0}return}
    if(p.state==='drink'){if(p.stT>1.4){p.thirst=0;p.kitW=2.4;Folk.done(p);p.state='idle';p.stT=0}return}
    if(p.state==='sleep'){if(p.energy>=.97||!night&&p.energy>.82&&h>5.2||p.thirst>.8||p.hunger>.85&&B.food>0){if(p.energy>.75)c.slept++;Folk.done(p);p.state='idle';p.stT=0}return}
    if(p.state==='mess'){if(Folk.arrived(p,.5)||p.stT>12){if(home)Folk.set(p,'eat');else this.go(p,'mess',...this.seat(c,p))}return}
    if(p.state==='towater'){if(Eco.atWater(Folk.idx(p))||Folk.arrived(p,.7)){Folk.set(p,'drink');c.skins=Math.min(n*2.4,c.skins+1.2)}else if(p.stT>22)Folk.done(p),p.state='idle';return}
    if(p.state==='tobed'){if(Folk.arrived(p,.45)||p.stT>10)Folk.set(p,'sleep');return}
    if(p.state==='forage'){if(!Folk.arrived(p,.7)&&p.stT<16)return;if(!p.fgT)p.fgT=W.time;if(W.time-p.fgT<4)return;p.fgT=0;const d=Folk.tribes.get(B.def),i=Folk.idx(p);let g=(Env.Gc[i]*.5+Env.Bc[i]*1.1+(Env.Fc?Env.Fc[i]:0)*.7)*(seasonAt()===3?.35:1)*(.6+p.skill.gather*.5||.8);if(d&&Math.hypot(p.x-d.camp.x,p.y-d.camp.y)<15){const s=Math.min(d.store*.02,.5);d.store-=s;Econ.flow(d,'food',-s);g+=s}g=cl(g,.05,1.2);B.food+=g/n;c.foraged+=g;Folk.done(p);p.state='idle';p.stT=0;return}
    if(p.thirst>.38){if(c.wat&&Eco.region(c.wat[0],c.wat[1])===Eco.region(p.x,p.y)){this.go(p,'towater',c.wat[0]+((p.id%5)-2)*.25,c.wat[1]+((p.id%3)-1)*.25);return}if(c.skins>0){const x=Math.min(c.skins,p.thirst);c.skins-=x;p.thirst-=x}else if(p.kitW>0){const x=Math.min(p.kitW,p.thirst);p.kitW-=x;p.thirst-=x}}
    if(p.hunger>.28&&B.food>0){this.go(p,'mess',...this.seat(c,p));return}
    const watch=c.kind!=='bivouac'||n>4?k%5===(Math.floor(W.time/DAY*4)%5):k===0;
    if(watch&&p.energy>.16){const a=Math.atan2(c.fy-c.y,c.fx-c.x)+((k/5|0)%4-1.5)*1.1;this.go(p,'campwatch',c.x+Math.cos(a)*(c.r+.6),c.y+Math.sin(a)*(c.r+.6));return}
    if(night&&p.energy<.95||p.energy<.42||h<6&&p.energy<.8){this.go(p,'tobed',...this.bed(c,p));return}
    if(!night&&h>6&&h<18&&k%3===1&&B.food<1.1&&p.hp>.5&&c.kind!=='bivouac'){const a=(p.id*1.7+W.time*.05)%6.283,r=c.r+3+(p.id%5),x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r,d=Folk.tribes.get(B.def);if(Folk.ok(x,y)&&(!d||Math.hypot(x-d.camp.x,y-d.camp.y)>6)){p.fgT=0;this.go(p,'forage',x,y);return}}
    const s=this.seat(c,p,1.5);if(Math.hypot(p.x-s[0],p.y-s[1])>.9&&p.state!=='muster')this.go(p,'muster',s[0],s[1]);else if(p.state!=='chat'){Folk.set(p,'chat');p.commit=99}},
  /* ---------- the camp as a whole ---------- */
  mean(F,k){let s=0;for(const p of F)s+=p[k];return s/Math.max(1,F.length)},
  /* the road of the band: found once, walked by all (next step for p on the way to x,y) */
  next(p,B,x,y){let R=B.rt;if(!R||Math.hypot(R.x-x,R.y-y)>3){const L=Folk.byId.get(B.lead),q=L&&!L.dead&&L.war&&L.war.B===B&&L.war.stage!=='flee'?L:p;R=B.rt={x,y,at:W.time,pts:this.way(q.x,q.y,x,y)}}
    if(Math.hypot(p.x-x,p.y-y)<7&&Way.clear(p.x,p.y,x,y))return[x,y];const P=R.pts;let b=0,bd=1e9;for(let k=0;k<P.length;k++){const d=(P[k][0]-p.x)**2+(P[k][1]-p.y)**2;if(d<=bd){bd=d;b=k}}
    {const O=p.ownW;if(O&&O.R===R&&W.time-O.at<14&&O.pts.length){while(O.pts.length&&Math.hypot(O.pts[0][0]-p.x,O.pts[0][1]-p.y)<.9)O.pts.shift();if(O.pts.length)return O.pts[0]}}
    for(const j of bd<9?[4,2,1,0]:[1,0]){const q=P[Math.min(P.length-1,b+j)];if(bd<144&&Math.hypot(q[0]-p.x,q[1]-p.y)>.6&&Way.clear(p.x,p.y,q[0],q[1]))return q}
    /* cut off from the others (a stream, a cliff, a thicket between): their own way round */
    const Q=this.way(p.x,p.y,x,y);while(Q.length>1&&Math.hypot(Q[0][0]-p.x,Q[0][1]-p.y)<.9)Q.shift();p.ownW={R,at:W.time,pts:Q};return Q[0]},
  /* bread from home: every half day a few carts, if there is a road and something to send. Whoever holds a pass, a ford or
     the heights on that road for the enemy takes most of it */
  supply(B,c,att,def,n){if(W.time-(c.supT||c.since||W.time)<DAY*.55||c.kind==='bivouac'||!(B.food<1.6))return;c.supT=W.time;if(!Way.joined(att.camp.x,att.camp.y,c.x,c.y))return;const x=Math.min(att.store-att.members.size*.45,n*.85);if(x<n*.12)return;att.store-=x;Econ.flow(att,'food',-x);
    const S=Strategic.between(att,def).find(s=>s.by===def.id&&(Military.guards(def,s)>.2||s.post&&s.post.prog>=1));if(S&&Math.random()<.75){const y=x*.7;def.store+=y;Econ.flow(def,'food',y);B.food+=(x-y)/n;if(!c.cut){c.cut=1;Folk.event2(def,att,'The men of the '+def.name+' at '+Strategic.title(S)+' stopped the carts that carried food to the camp of the '+att.name+'.','war')}return}
    B.food+=x/n;c.carts=(c.carts||0)+1;if(c.carts===1)War.ev(att,'The first carts with food from '+att.camp.name+' reached the camp before '+def.camp.name+'.')},
  marchTo(p,B,x0,y0,G){const[x,y]=this.next(p,B,x0,y0);if(p.kitB!==B.start){p.kitB=B.start;p.kitW=2.4;p.kitF=1.1*(B.sup==null?1:B.sup)}if(Eco.atWater(Folk.idx(p))){p.thirst=Math.min(p.thirst,.05);p.kitW=2.4}else if(p.thirst>.5&&p.kitW>0){const k=Math.min(p.kitW,p.thirst-.1);p.kitW-=k;p.thirst-=k}if(p.hunger>.55&&p.kitF>0){const k=Math.min(p.kitF,p.hunger-.15);p.kitF-=k;p.hunger-=k}
    this.aim(p,x,y,x===x0&&y===y0?1.5:0)},
  /* q = how far from the point each may keep; whoever has reached their step takes the next one at once */
  aim(p,x,y,q){const end=q>0;if(p.state==='march'&&p.blk<=9&&Math.hypot(p.tx-x,p.ty-y)<=(end?q+.4:.3)&&(end||Math.hypot(p.tx-p.x,p.ty-p.y)>.25))return;let X=x,Y=y;if(end){const a=(p.id*2.4)%6.283;X=x+Math.cos(a)*q;Y=y+Math.sin(a)*q*.8;if(!Way.clear(x,y,X,Y)){X=x;Y=y}}p.blk=p.blk>9?0:p.blk;Folk.set(p,'march',X,Y);p.run=0},
  /* returns true while the camp has the band (War.fight waits) */
  run(B,dt){const att=Folk.tribes.get(B.att),def=Folk.tribes.get(B.def),c=B.wc;if(!att||!def)return false;
    const F=B.F.map(id=>Folk.byId.get(id)).filter(p=>p&&!p.dead&&p.war&&p.war.B===B&&p.war.side==='att'),act=F.filter(p=>p.war.stage!=='flee');for(const p of F)if(p.war.stage==='flee')War.fighter(p,B,[],att,def,dt);
    this.sortie(B,c,def,dt);
    if(!act.length){War.finish(B,false);return true}
    const lead=act.find(p=>p.id===B.lead)||act[0];
    if(c.st==='to'){/* the enemy has moved on: another place, nearer to where they are now */if(c.kind!=='bivouac'&&Math.hypot(def.camp.x-c.fx,def.camp.y-c.fy)>5){this.strike(c);const S=this.site(att,def,lead.x,lead.y,act.length);if(!S){B.wc=0;return false}B.wc=this.make(B,'siege',S,att,def,act.length);return true}
      Campaign.road(B,dt);let near=0;for(const p of act){if(Math.hypot(p.x-c.x,p.y-c.y)<c.r+1.5)near++;this.marchTo(p,B,c.x,c.y)}
      if(near>=Math.max(1,act.length*.45)){c.st='pitch';c.since=W.time;if(c.kind!=='bivouac'){let w=0;for(const o of c.items){w++;Fort.clearAt(o,o.full*.5+.3)}Fort.clearAt(c,c.r*.8)}if(c.kind!=='bivouac'){War.ev(att,'The war band of the '+att.name+' halted '+Math.round(Math.hypot(c.x-def.camp.x,c.y-def.camp.y))*10+' paces from '+def.camp.name+' and began to pitch camp'+(c.wat?' near water.':'.'));if(this.seen(c,def)){c.known=1;War.ev(def,'Tents and fires were seen near '+def.camp.name+': the '+att.name+' are making camp.')}}return true}
      /* night on the road */
      const d=Math.hypot(lead.x-c.x,lead.y-c.y);if(c.kind!=='bivouac'&&this.night()&&d>13&&this.mean(act,'energy')<.75&&B.nights!==Math.floor((W.time+DAY*.25)/DAY)){B.nights=Math.floor((W.time+DAY*.25)/DAY);let S=null,bs=-1;for(let k=0;k<24;k++){const a=k*2.4,q=Math.sqrt(k)*.9,x=lead.x+Math.cos(a)*q,y=lead.y+Math.sin(a)*q;if(!Folk.ok(x,y))continue;const v=this.room(x,y,2.2)-q*.02;if(v>bs){bs=v;S={x,y,r:2.2}}}if(S){const m=c;B.wc=this.make(B,'bivouac',S,att,def,act.length);B.wc.next=m;Folk.note(lead,'Halted the war band for the night on the road to '+def.camp.name)}}
      if(W.time-B.start>DAY*(4+Math.min(4,(B.rt?B.rt.pts.length:0)/30))){B.wc=0;this.strike(c);War.finish(B,false,'turned back')}return true}
    if(c.st==='pitch'){const L=c.items.filter(o=>o.prog<1);if(!L.length||W.time-c.since>DAY*.45){for(const o of L)this.stand(o);c.st='rest';c.since=W.time;if(c.kind!=='bivouac')War.ev(att,'The camp before '+def.camp.name+' stands: '+c.items.filter(o=>/tent/.test(o.mk)).length+' tents round the cooking fire. The warriors of the '+att.name+' eat and rest before the fight.');return true}
      const busy=new Map();for(const p of act)if(p.state==='pitch'&&p.wcI!=null)busy.set(p.wcI,(busy.get(p.wcI)||0)+1);
      act.forEach(p=>{let o=p.state==='pitch'?c.items[p.wcI]:null;if(!o||o.prog>=1){/* the nearest thing still to be done that has the fewest hands */const N=c.items.reduce((a,o)=>a+(o.prog<1?1:0),0);if(!N)return;let bs=1e9;for(const q of c.items){if(q.prog>=1)continue;const s=Math.hypot(q.x-p.x,q.y-p.y)+(busy.get(c.items.indexOf(q))||0)*4;if(s<bs){bs=s;o=q}}p.wcI=c.items.indexOf(o);busy.set(p.wcI,(busy.get(p.wcI)||0)+1);const a=(p.id*2.4)%6.283;Folk.set(p,'pitch',o.x+Math.cos(a)*.6,o.y+Math.sin(a)*.5)}if(Folk.arrived(p,.8)||p.stT>9){o.prog=Math.min(1,o.prog+dt*.34/o.w);p.face=(o.x-o.y)<(p.x-p.y)?1:-1;if(p.stT%1.3<dt)p.lunge=.25;if(o.prog>=1)this.stand(o)}});return true}
    /* rest */
    this.supply(B,c,att,def,act.length);
    act.forEach((p,k)=>this.tend(p,B,c,att,act,k,dt));const T=W.time-c.since,h=hourAt(),en=this.mean(act,'energy'),hu=this.mean(act,'hunger'),th=this.mean(act,'thirst');c.en=en;c.hu=hu;
    if(c.kind==='bivouac'){if(h>=5&&h<20&&(en>.7||T>DAY*.45)){this.strike(c);this.stats.nights++;B.wc=c.next;for(const p of act)Folk.done(p),p.state='idle'}return true}
    if(this.night()&&!c.nt){c.nt=1;this.stats.nights++}
    const dawn=h>=5.1&&h<9.5,fit=en>.7&&hu<.42&&th<.5;
    if(dawn&&fit&&c.meals>0){this.out(B,c,att,def,act,'At dawn, fed and rested, the '+att.name+' formed up before their tents and moved on '+def.camp.name+'.');return false}
    if(B.food<=0&&hu>.72){const bold=lead.trait.brave>.55;if(bold||act.length<4){this.out(B,c,att,def,act,'With nothing left to eat, '+lead.name+' led the hungry warriors of the '+att.name+' against '+def.camp.name+'.');return false}this.strike(c);B.wc=0;War.finish(B,false,'turned back');return true}
    if(T>DAY*2.4){this.out(B,c,att,def,act,'The '+att.name+' left their camp and moved on '+def.camp.name+'.');return false}
    return true},
  stand(o){o.prog=1;o.kind=o.mk;o.foot=o.full},
  out(B,c,att,def,F,s){c.st='out';c.out=W.time;B.phase='march';B.start=W.time;B.wcm=c;B.rested=this.mean(F,'energy');for(const p of F){Folk.done(p);p.state='idle'}this.homeSortie(c);War.ev(att,s);War.ev(def,'The '+att.name+' are coming out of their camp towards '+def.camp.name+'!');if(typeof Siege!=='undefined')Siege.start(B,att,def,F,c)},
  strike(c,how){if(!c||c.st==='struck')return;c.st='struck';c.end=W.time;this.homeSortie(c);
    /* tents and arms go home; the ashes, a few stakes and broken things stay for a day or two */
    if(c.items){for(const o of c.items)if(o.prog<1)o.gone=1;c.items=c.items.filter(o=>!o.gone&&(how==='lost'?!/standards|chest|map|camel/.test(o.mk):/stakes|cauldron|tripod|sacks|crates/.test(o.mk)));for(const o of c.items)o.cold=1}},
  /* does the town know they are there? */
  seen(c,def){if(Math.hypot(c.x-def.camp.x,c.y-def.camp.y)<13)return true;if(Strategic.sees(def,c.x,c.y))return true;for(const id of def.members){const p=Folk.byId.get(id);if(p&&!p.dead&&Math.hypot(p.x-c.x,p.y-c.y)<9)return true}return false},
  /* ---------- the night raid of the defenders ---------- */
  sortie(B,c,def,dt){if(c.kind==='bivouac')return;const R=c.raid?c.raid.map(i=>Folk.byId.get(i)).filter(p=>p&&!p.dead&&p.war&&p.war.side==='sortie'&&p.war.B===B):null;
    if(!c.raid){if(c.st!=='rest'&&!(c.st==='out'&&B.phase==='siege')||!this.night()||c.tried===Math.floor((W.time+DAY*.25)/DAY)||hourAt()>21&&hourAt()<23.5)return;c.tried=Math.floor((W.time+DAY*.25)/DAY);if(!c.known&&!(c.known=this.seen(c,def)?1:0))return;
      const ch=Folk.byId.get(def.chief),L=Folk.member(def,p=>War.able(p,def)&&(!p.war||p.war.side==='def'&&p.war.B===B)&&p.energy>.3&&p.hp>.75&&(p.trait.brave>.5||p.sol)&&Math.hypot(p.x-def.camp.x,p.y-def.camp.y)<12).sort((a,b)=>b.trait.brave-a.trait.brave).slice(0,Math.min(5,Math.max(2,Math.round(def.members.size*.08))));
      if(L.length<2||Math.random()>.34+(ch&&!ch.dead?(ch.trait.brave-.5)*.7:0)+(def.sol?.1:0))return;c.raid=L.map(p=>p.id);this.stats.sorties++;for(const p of L){B.D.delete(p.id);p.war={B,side:'sortie',stage:'go'};Folk.done(p);p.inside=0}return}
    if(!R.length){if(!c.told){c.told=1;War.ev(def,'The night raid on the camp of the enemy failed: no one came back.')}return}
    const eng=B.sg&&B.sg.eng.find(e=>e.st==='build'&&e.prog>.2||e.st==='ready'),g=eng||c.items.find(o=>/wagon|supplies|sacks/.test(o.mk)&&!o.burnt)||{x:c.x,y:c.y},guards=B.F.map(i=>Folk.byId.get(i)).filter(p=>p&&!p.dead&&p.war&&p.war.B===B&&p.war.side==='att'&&p.war.stage!=='flee'&&p.state!=='sleep'&&Math.hypot(p.x-g.x,p.y-g.y)<8),att=Folk.tribes.get(B.att);
    for(const p of R){p.hunger=Math.min(p.hunger,.7);p.thirst=Math.min(p.thirst,.7);if(p.war.stage==='flee'){const C=def.camp;if(Math.hypot(p.x-C.x,p.y-C.y)<4){p.war=null;p.run=0;Folk.done(p)}else if(p.state!=='flee'){Folk.set(p,'flee',C.x,C.y);p.run=1}continue}
      const close=guards.filter(q=>Math.hypot(q.x-p.x,q.y-p.y)<2.6);if(close.length&&W.time-c.alarm<DAY*.12){War.fighter(p,B,close,def,att,dt);continue}
      if(p.hp<.45){p.war.stage='flee';continue}
      if(Math.hypot(p.x-g.x,p.y-g.y)<1.3){c.fireT=(c.fireT||0)+dt;p.tx=p.x;p.ty=p.y;if(p.stT%1<dt)p.lunge=.3;if(c.fireT>3.5&&!c.burnt){c.burnt=1;c.alarm=W.time;if(eng)Siege.burn(B.sg,eng);else{if(g.mk){g.burnt=W.time;g.cold=1}B.food*=.4}c.told=1;for(const q of R)q.war&&(q.war.stage='flee');Folk.event2(def,att,p.name+' and '+(R.length-1)+' others of the '+def.name+' crept into the camp of the '+att.name+' by night and set fire to '+(eng?SIEGE_ENGINES[eng.k].one:'their supplies')+'.','war');for(const q of guards)Folk.done(q);return}}
      else if(p.state!=='sortie'||Math.hypot(p.tx-g.x,p.ty-g.y)>.8){const a=p.id*2.4;Folk.set(p,'sortie',g.x+Math.cos(a)*.6,g.y+Math.sin(a)*.5);p.run=0}}
    if(c.caught&&!c.told){c.told=1;Folk.event2(att,def,'The sentries of the '+att.name+' caught raiders from '+def.camp.name+' at the edge of their camp by night.','war')}
    if(!this.night()&&!c.burnt)for(const p of R)if(p.war)p.war.stage='flee'},
  homeSortie(c){if(c&&c.raid)for(const i of c.raid){const p=Folk.byId.get(i);if(p&&p.war&&p.war.side==='sortie')p.war.stage='flee'}},
  /* ---------- during the siege: shifts between the gate and the camp, and hunger behind the wall ---------- */
  siege(B,att,def,F,active,dt){const c=B.wcm,night=this.night(),n=active.length;this.supply(B,c,att,def,Math.max(1,n));B.limit=B.food>0?DAY*5:0;let rest=0;
    if(B.food>0)B.limit=Math.max(DAY*1.4,Math.min(DAY*5,(W.time-(B.s0||W.time))+DAY));else B.limit=Math.max(DAY*1.4,B.limit);
    active.forEach((p,k)=>{const w=p.war;if(w.stage!=='rest'&&!(B.sg&&B.sg.ways&&B.sg.mode==='storm')&&(p.energy<.3||p.hunger>.54||p.thirst>.54||night&&k%4!==Math.floor(W.time/DAY)%4)){w.stage='rest';Folk.done(p);p.state='idle';p.stT=0}
      if(w.stage==='rest'){if(B.sg&&!B.sg.end&&!night&&p.energy>.58&&(p.state!=='sleep'||hourAt()>6.5)){/* a long siege: by day there is work, and bread and water are carried to those who do it */Siege.serve(p,B,active.length);if(p.hunger<.5&&p.thirst<.5){w.stage='';Folk.done(p);return}}if(!night&&p.energy>.78&&p.hunger<.4&&p.thirst<.5&&!/^(sleep|eat|drink|mess|towater|forage)$/.test(p.state)){w.stage='';Folk.done(p);return}rest++;if(Math.hypot(p.x-c.x,p.y-c.y)>c.r+9&&p.state!=='towater'&&p.state!=='forage'){this.go(p,'march',c.x+((p.id%7)-3)*.5,c.y+((p.id%5)-2)*.5)}else this.tend(p,B,c,att,active,k,dt)}});
    B.resting=rest;B.food=Math.max(0,B.food);
    /* the town: everyone eats from the store, and nobody fills it */
    const h=dt/DAY;let hungry=0,m=0;for(const S of[B.D,B.H])for(const id of S){const p=Folk.byId.get(id);if(!p||p.dead||!p.war||p.war.B!==B||p.war.stage==='flee')continue;m++;if(p.hunger>.5&&def.store>0){const k=Math.min(def.store,p.hunger-.1);def.store-=k;p.hunger-=k;Econ.flow(def,'food',-k)}p.thirst=Math.min(p.thirst,.6);if(night&&p.war.side==='hide'||night&&p.id%2)p.energy=Math.min(1,p.energy+h/.35);if(def.store<.5)hungry++}
    if(def.store<.5&&m){if(!B.famine){B.famine=1;War.ev(def,'The last grain in '+def.camp.name+' has been eaten, and the '+att.name+' are still at the gate.')}for(const id of B.D){const p=Folk.byId.get(id);if(p&&!p.dead)p.hp=Math.max(.36,p.hp-h*.18)}B.starve=(B.starve||0)+dt;if(B.starve>DAY*.9){this.stats.starved++;Folk.event2(att,def,'Starved behind their own wall, the '+def.name+' opened the gate of '+def.camp.name+' to the '+att.name+'.','war');B.starvedOut=1;B.w.how='hunger';War.finish(B,true);return}}},
  /* ---------- far from the god's eye ---------- */
  reckon(w,att,def,F){const L=F[0];if(!L)return;let q=1;const S=this.site(att,def,L.x,L.y,F.length);if(!S){w.camp=.95;return}const c=this.make({},'siege',S,att,def,F.length);c.items.forEach(o=>this.stand(o));c.st='out';c.far=W.time+DAY*(.7+Math.random()*.6);this.stats.camps++;
    const sup=w.sup==null?1:w.sup;q+=sup>.7?.05:-(.7-sup)*.2;q+=c.wat?.04:this.desert(c.x,c.y)?-.14:-.04;if(c.own)q+=.06;const f=Farm.fert(c.x,c.y)||0;q+=(f-.35)*.12;if(seasonAt()===3||Env.temp((c.y|0)*W.N+(c.x|0))<.25)q-=.06;if(this.seen(c,def))q-=.04;w.camp=cl(q,.7,1.18);
    const eat=Math.min(att.store*.15,F.length*.6);att.store-=eat;Econ.flow(att,'food',-eat);for(const p of F){p.energy=.55;p.hunger=Math.min(p.hunger,.35);p.thirst=Math.min(p.thirst,.35)}},
  /* ---------- the clock ---------- */
  step(){for(const c of this.list){if(c.far&&W.time>c.far&&c.st!=='struck')this.strike(c);if(c.st!=='struck'&&!c.far&&!War.battles.some(B=>B.wc===c||B.wcm===c||B.wc&&B.wc.next===c))this.strike(c);
      /* raiders of the night whose battle is over */
      if(c.raid&&c.st==='struck'){const d=Folk.tribes.get(c.def);for(const i of c.raid){const p=Folk.byId.get(i);if(p&&p.war&&p.war.side==='sortie'){p.war=null;p.run=0;Folk.done(p)}}c.raid=null}}
    this.list=this.list.filter(c=>c.st!=='struck'||W.time-c.end<DAY*1.8)},
  /* ---------- on the map ---------- */
  hot(){return this.list.some(c=>c.st!=='struck'&&c.st!=='to'&&Iso.on(c.x,c.y,200))},
  collect(vis,x0,x1,y0,y1){for(const c of this.list){if(c.st==='to'||c.x<x0-7||c.x>x1+7||c.y<y0-7||c.y>y1+9)continue;const old=c.st==='struck'?cl((W.time-c.end)/(DAY*1.8)):0;for(const o of c.items){if(o.prog<=0&&c.st==='pitch'||old>.45&&!/stakes|cauldron|tripod/.test(o.mk))continue;o.bld=1;Animals.screen(o);vis.push(o);
        if(this.LIT[o.kind]&&!o.cold&&typeof FX!=='undefined'){const d=Math.min(.1,Math.max(0,vt-(o._lt||vt)));o._lt=vt;FX.fire(o.x,o.y-.1,o.mk==='w_cauldron'?.8:.4,d,false)}if(o.burnt&&W.time-o.burnt<DAY*.4&&typeof FX!=='undefined'){const d=Math.min(.1,Math.max(0,vt-(o._lt||vt)));o._lt=vt;FX.fire(o.x,o.y,1.7,d,false)}}}},
  glows(pc){for(const c of this.list){if(c.st==='struck'||c.st==='to')continue;for(const o of c.items){if(!this.LIT[o.kind]||o.cold)continue;const x=Iso.sx(o.x,o.y),y=Iso.sy(o.x,o.y)-pc*.35,R=pc*(o.mk==='w_cauldron'?2.6:1.5)*(1+.07*Math.sin(vt*9+o.x*7));ctx.drawImage(Light.glowSprite('#ff9040'),x-R,y-R,R*2,R*2)}}},
  label(c){const t=Folk.tribes.get(c.t);return{bivouac:'Night camp',siege:'War camp'}[c.kind]+(t?' of the '+t.name:'')},
  doing(c){return c.st==='pitch'?'being pitched':c.st==='struck'?'abandoned':c.st==='out'?'the band is out fighting':this.night()?'asleep, sentries out':'resting and eating'},
  draw(pc){if(pc<6||pc>60||document.body.classList.contains('noui'))return;const g=ctx;g.save();g.setTransform(1,0,0,1,0,0);g.textAlign='center';const fs=Math.round(cl(pc*.34,10,14)*dpr);g.font=fs+'px DivTitle,Georgia,serif';for(const c of this.list){if(c.st==='to'||c.st==='struck')continue;const x=Iso.sx(c.x,c.y),y=Iso.sy(c.x,c.y)-pc*(c.r*.9+1.6);if(x<-150||y<-40||x>cv.width+150||y>cv.height+40)continue;const s=this.label(c);g.lineWidth=3*dpr;g.lineJoin='round';g.strokeStyle='rgba(18,10,6,.8)';g.strokeText(s,x,y);g.fillStyle='#ffb48a';g.fillText(s,x,y)}g.restore()},
  info(q){const c=this.list.find(c=>c.st!=='to'&&Math.hypot(c.x-q[0]-.5,c.y-q[1]-.5)<c.r+1);if(!c)return'';const B=War.battles.find(B=>B.wc===c||B.wcm===c);return'<br><b>'+this.label(c)+'</b> <span>'+this.doing(c)+(B&&c.st!=='struck'?', food for '+Math.max(0,B.food||0).toFixed(1)+' days, '+(c.wat?'water close by':'water in skins only')+(c.en!=null&&c.st==='rest'?', '+Math.round(c.en*100)+'% rested, '+Math.round((1-c.hu)*100)+'% fed':''):'')+(c.meals?', '+c.meals+' meals eaten':'')+'</span>'},
  panel(t){const L=this.list.filter(c=>(c.t===t.id||c.def===t.id)&&c.st!=='struck'&&c.st!=='to');if(!L.length)return'';return'<span>War camp</span><b>'+L.map(c=>{const o=Folk.tribes.get(c.t===t.id?c.def:c.t);return(c.t===t.id?'before '+(o?o.camp.name:'the enemy'):'of the '+(o?o.name:'enemy')+' near '+t.camp.name)+' <span class="dim">('+this.doing(c)+')</span>'}).join(', ')+'</b>'},
};
DV.on('worldReset',()=>WarCamp.reset());DV.on('simStep',sd=>{if(!W||!Folk.tribes||!WarCamp.list.length)return;WarCamp.acc=(WarCamp.acc||0)+sd;if(WarCamp.acc<2)return;WarCamp.acc=0;WarCamp.step()});
/* where it meets the war */
/* nobody goes to war over a road that is far longer than the enemy is near: round a mountain range or a gulf */
{/* how long the road between two towns is changes slowly: it is walked again once in a season, or when one of them has moved */
 const ROAD=new Map();DV.on('worldReset',()=>ROAD.clear());
 WarCamp.roadLen=function(a,b){const k=a.id+':'+b.id,q=ROAD.get(k),A=a.camp,B=b.camp;if(q&&W.time-q.at<DAY*2&&W.time>=q.at&&Math.abs(q.x-A.x)+Math.abs(q.y-A.y)+Math.abs(q.u-B.x)+Math.abs(q.v-B.y)<1)return q.n;const n=this.way(A.x,A.y,B.x,B.y).length;ROAD.set(k,{n,at:W.time-(a.id*7+b.id*13)%50*DAY*.01,x:A.x,y:A.y,u:B.x,v:B.y});if(ROAD.size>6000)ROAD.clear();return n};
 const M=War.motive;War.motive=function(a,b){const m=M.apply(this,arguments);if(!m||m.score<50||m.goal==='freedom'||!Way.joined(a.camp.x,a.camp.y,b.camp.x,b.camp.y))return m;/* the road is only walked for a war they want */const L=WarCamp.roadLen(a,b),d=this.dist(a,b);return L>Math.max(95,d*2.1)?null:m}}
{const F=War.fight;War.fight=function(B,dt){if(B.phase==='march'&&B.wc===undefined){const a=Folk.tribes.get(B.att),d=Folk.tribes.get(B.def),L=B.F.map(id=>Folk.byId.get(id)).filter(p=>p&&!p.dead&&p.war&&p.war.B===B);if(a&&d&&L.length)WarCamp.plan(B,a,d,L);else B.wc=0}
    if(B.phase==='march'&&B.wc&&B.wc.st!=='out'){if(WarCamp.run(B,dt))return;if(!this.battles.includes(B))return}
    if(B.wcm&&B.phase==='siege'){const d=Folk.tribes.get(B.def);if(d)WarCamp.sortie(B,B.wcm,d,dt)}
    if(B.phase==='fight')for(const id of B.F){const p=Folk.byId.get(id);if(p&&!p.dead&&p.war&&p.war.B===B&&p.war.stage==='rest'){p.war.stage='';Folk.done(p)}}
    return F.call(this,B,dt)};
 const S=War.siege;War.siege=function(B,att,def,F,active,dt){if(!B.wcm||B.wcm.st==='struck'){B.resting=0;return S.call(this,B,att,def,F,active,dt)}WarCamp.siege(B,att,def,F,active,dt);if(!this.battles.includes(B))return;return S.call(this,B,att,def,F,active.filter(p=>p.war&&p.war.stage!=='rest'),dt)};
 const E=War.finish;War.finish=function(B,win,how){const c=B.wcm||B.wc;for(const id of B.F){const p=Folk.byId.get(id);if(p&&p.war&&p.war.B===B&&p.war.stage==='rest')p.war.stage=''}E.call(this,B,win,how);if(c){const d=Folk.tribes.get(B.def),a=Folk.tribes.get(B.att);if(!win&&how!=='turned back'&&d&&a&&c.st==='out'&&B.dead.att>=2){const x=Math.max(0,(B.food||0)*B.F.length*.5);d.store+=x;Econ.flow(d,'food',x);WarCamp.strike(c,'lost');if(x>1)Folk.event(d,'The '+d.name+' plundered the abandoned camp of the '+a.name+' and carried home '+Math.round(x)+' meals.','war')}else{if(a&&B.food>0)a.store+=B.food*B.F.length*.5;WarCamp.strike(c)}if(B.wc&&B.wc!==c)WarCamp.strike(B.wc);if(B.wc&&B.wc.next)WarCamp.strike(B.wc.next)}};
 const R=War.reckon;War.reckon=function(w,att,def,F){w.camp=1;try{WarCamp.reckon(w,att,def,F)}catch(e){console.error('war camp: '+(e.stack||e))}return R.apply(this,arguments)};
 const K=Folk.work;Folk.work=function(p,dt){if(p.war&&/^(eat|sleep|drink|mess|tobed|towater|pitch|campwatch|forage|muster|sortie|chat)$/.test(p.state))return;return K.call(this,p,dt)};
 /* the lie of the land in a fight (strategic.js) */
 const K0=Military.blow;Military.blow=function(p,q,bow){const r=K0.call(this,p,q,bow),g=Strategic.ground(p,q);return[r[0]+g,r[1]*(1+g*.6)]};
 const V=Military.provision;Military.provision=function(t,F){const a=V.call(this,t,F),need=F.length*.9,x=Math.min(need,Math.max(0,t.store-t.members.size*.4));t.store-=x;Econ.flow(t,'food',-x);return cl(a*.7+x/Math.max(.1,need)*.3)}}

;

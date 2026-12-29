/* ---- src/sim/sanctum.js ---- */
'use strict';
/* ===== Phase 3.11: holy ground =====
   faith.js gives a people its gods and says what they want built; here their faith gets a place, people who keep it, and
   means of its own.
   The ground     when a settled people with a named god and a shaman has lived somewhere for a while, the shaman walks out
                  to the quiet side of the settlement and marks off a piece of ground: from then on it belongs to the gods.
                  Everything sacred is raised there, in a ring round its middle, not scattered between the houses. No tree
                  on it is felled (it becomes a sacred grove) and no blood may be spilled on it.
     holy ground      a marked circle where gifts are laid in a stone bowl
     shrine ground    the first shrine stands, carved posts mark the edge
     sanctuary        three sacred places or more, a gate of branches, the house of the keepers, a worn way to the square
     temple precinct  a temple; the way is laid with stones and lit by braziers
     great temple     the great temple or the pyramid of a town, known in all the land
   Its builders    the holy places are not in the queue of houses and granaries: they are raised by the faithful, a few at a
                  time, in the hours they can spare (more of them the more devout the people; none in a famine).
   The keepers    the shaman takes novices among the young with a gift for it. At dawn they hold a small service with whoever
                  comes. A novice learns for years; when the shaman dies the most learned novice takes the place and nothing
                  is lost. When there is nobody taught, songs and feasts die with the old shaman (unless they are written).
   Offerings      people come on their own with a reason: a woman with child, a parent of a sick child, a hunter after a kill,
                  a farmer after the harvest. What they bring fills the store of the temple. In hunger the keepers open it to
                  the poor; that is not forgotten.
   Holiness       a place grows holy by service, rites, offerings and years, and fades when nobody keeps it. A holy place
                  steadies the faith and helps the sick. Blood spilled on it, or its shrine thrown down, defiles it: nobody
                  prays there until the shaman has cleansed it in a rite.
   Its name       people of the same faith, and friends, walk to a well-known sanctuary for its festival. Peoples meet there:
                  gifts change hands, friendships are made, and now and then a young pilgrim does not go home again.
   The dead       lie by clans in the burial ground. Husbands, wives and children visit the graves in the first years. */
Object.assign(SHELTER,{
  priest_house:{name:'House of the keepers',cat:'shelter',cap:5,warm:.9,clergy:1,cost:{wood:6,thatch:3},work:38,foot:1.9,light:1,fn:'Beside the holy ground: the shaman and the novices live here and keep the sacred things.'},
});
SKIN_DEFAULT.priest_house='dome_lodge_painted';for(const k of['dome_lodge_painted','stone_hall'])if(!SKIN_ART.includes(k))SKIN_ART.push(k);
Object.assign(CAMP_ITEMS,{boundary_posts:{foot:1.25},branch_arch:{foot:1.5},bone_arch:{foot:1.6},item_brazier:{foot:.55},prop_brazier:{foot:.5},sky_platform:{foot:1.3},item_skull_post:{foot:.6},prop_bench:{foot:.7}});
Object.assign(FOLK_STATE,{offer:'Bringing an offering',serve:'At the morning service',mourn:'Visiting a grave',tendHoly:'Tending the holy ground'});
Object.assign(COMMIT,{offer:30,serve:14,mourn:24,tendHoly:18});
Object.assign(WORK_STILL,{offer:1,serve:1,mourn:1,tendHoly:1});
RITE_NAME.hallow='hallowing of the ground';RITE_NAME.cleanse='cleansing of the holy ground';
const HOLY_LEVEL=['Holy ground','Shrine ground','Sanctuary','Temple precinct','Great temple'];
const HOLY_SACRED=d=>d&&(d.cat==='culture'||d.cat==='temple');
const HOLY_FOLK=/^banner_|^totem_(?!circle)|^item_torches$|^bone_rack$|^skull_shelf|^straw_effigy$|^wicker_stag$|^feather_maypole$|^burial_mound$|^dolmen_offering$/;   /* stands in the camp, by the fields or by the graves */
const Sanctum={
  acc:0,
  reset(){this.acc=0},
  R(h){return[2.6,3.1,3.7,4.3,4.9][h.level]},
  has(t){return!!(t&&t.holy)},
  holds(kind){return HOLY_SACRED(SHELTER[kind])&&!HOLY_FOLK.test(kind)||kind==='priest_house'},
  mine(t){const h=t.holy;return h?Settle.of(t).filter(b=>this.holds(b.kind)&&Math.hypot(b.x-h.x,b.y-h.y)<this.R(h)+3.5):[]},
  inside(h,x,y,m){return Math.hypot(x-h.x,(y-h.y)*1.15)<this.R(h)+(m||0)},
  /* ---------- marking the ground ---------- */
  found(t){const F=t.faith,c=t.camp;if(t.holy||t.moving||!F||!F.gods.length||F.dev<.35)return;if(!/^(permanent|village|cave)$/.test(c.kind)||W.time-c.since<YEAR*.6||t.members.size<8)return;const sh=Folk.byId.get(t.shaman);if(!sh)return;
    const L=Layout.orient(t),old=Settle.of(t).find(b=>b.done&&this.holds(b.kind)&&b.kind!=='cave_temple'),reg=Eco.region(c.x,c.y),fr=(x,y)=>{let ok=0,n=0;for(let k=0;k<16;k++){const a=k/16*6.283,r=k%2?2.6:1.4,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;n++;if(Folk.ok(px,py)&&!Eco.Wet[Eco.idx({x:px,y:py})]&&Eco.region(px,py)===reg&&!(typeof Streets!=='undefined'&&Streets.on(px,py,.2))&&!(typeof Fort!=='undefined'&&Fort.blocks(px,py,.4)))ok++}
        for(const b of Settle.list){const d=Math.hypot(b.x-x,b.y-y);if(b.kind==='field'?d<4.2:d<3.1&&!this.holds(b.kind))ok-=2.5}for(const g of t.graves||[])if(Math.hypot(g.x-x,g.y-y)<2.5)ok-=1;return ok/n};
    let best=null,bs=.72;const T=old?[[old.x,old.y+.6],[old.x+1.2,old.y+1],[old.x-1.2,old.y+1]]:[];
    for(const r of[7,8.2,9.4,10.6])for(const o of[0,.35,-.35,.7,-.7,1.1,-1.1,1.6,-1.6])T.push(Layout.P(c,L.sacred+o,r));
    T.forEach((p,k)=>{if(!Folk.ok(p[0],p[1])||Math.hypot(p[0]-c.x,p[1]-c.y)<5.6)return;const s=fr(p[0],p[1])-(old&&k<3?0:k*.006)+(W.H[Eco.idx({x:p[0],y:p[1]})]-W.H[Eco.idx(c)])*.6;if(s>bs){bs=s;best=p}});
    if(!best){t.holyTry=W.time;return}
    const g=Faith.chief(t),w=Lang.join(Lang.lex(t.lang,'holy'),Lang.lex(t.lang,'grave').slice(0,2));
    t.holy={x:best[0],y:best[1],at:W.time,level:0,san:.25,store:0,name:cap(w.slice(0,9)),novices:[],offers:0,alms:0,serves:0,lastServe:0,way:0,items:[],defiled:0,god:g?g.name:'',col:g?g.col:'#c9a35a',crew:[],known:0};
    this.tidy(t);Folk.event(t,sh.name+' walked out from '+c.name+' and marked a circle on the ground: '+t.holy.name+', the holy ground of '+(g?g.name:'the spirits')+'. No tree there may be cut and no blood spilled.','faith');
    if(typeof History!=='undefined'&&!this.first){this.first=1;History.add(t,'The '+t.name+' hallowed the first holy ground in the world, '+t.holy.name+'.','faith')}
    Rites.start(t,'hallow',{x:best[0],y:best[1],subj:t.holy.name,god:g&&g.name,dur:DAY*.16,mode:'procession',quiet:1});if(t.rite)this.aim(t,t.rite)},
  aim(t,R){if(R.path){R.path[1]=[t.holy.x,t.holy.y+.6];R.x=t.holy.x;R.y=t.holy.y+.6}},
  /* the tribe leaves its camp: the place stays holy to those who remember it */
  left(t){const h=t.holy;if(!h)return;const F=t.faith;(F.places||(F.places=[])).length<6&&F.places.push({what:h.name+', their old holy ground',x:h.x,y:h.y});t.holy=null;t.holyPj=0;for(const p of Folk.member(t))p.novice=0},
  /* ---------- where things stand on it (Layout.candidates) ---------- */
  places(t,kind){const h=t.holy,c=t.camp,out=[],S=Layout.SPREAD,back=Math.atan2(h.y-c.y,h.x-c.x),d=SHELTER[kind],big=d.cat==='temple'||d.foot>=2.3;
    const add=(a,r)=>{const x=h.x+Math.cos(a)*r,y=h.y+Math.sin(a)*r;out.push([c.x+(x-c.x)/S,c.y+(y-c.y)/S])};
    if(kind==='priest_house'){for(const r of[4.3,4.9,5.6,6.3])for(const o of[1.35,-1.35,1.7,-1.7,1,-1,2.1,-2.1])add(back+Math.PI+o,r);return out}
    const near=/fire_circle|circle_drums|drum_circle/.test(kind);
    for(const r of big?[2.6,3.2,3.9,4.6]:near?[1.5,2,2.6,3.2]:[2.3,2.9,3.5,4.2,4.9])for(const o of big?[0,.45,-.45,.9,-.9]:near?[Math.PI,2.6,-2.6,0]:[.75,-.75,1.5,-1.5,0,2.1,-2.1,1.1,-1.1])add(back+o,r);return out},
  /* ---------- what is wanted next ---------- */
  want(t,ppl,mine){const h=t.holy,no=k=>t.noSite&&t.noSite[k]&&W.time-t.noSite[k]<YEAR,sacred=mine.filter(b=>this.holds(b.kind)&&b.kind!=='priest_house').length;
    if(sacred>=1&&ppl.length>=13&&t.shaman&&!mine.some(b=>b.kind==='priest_house')&&!no('priest_house'))return{kind:'priest_house',why:'the keepers of '+h.name+' should live beside it'};
    let m=mine;for(let k=0;k<6;k++){const w=Culture.need(t,ppl,m,1);if(!w||!SHELTER[w.kind])return null;if(this.holds(w.kind)&&!no(w.kind)&&w.kind!=='cave_temple')return w;m=m.concat([{kind:w.kind,done:1,fake:1,x:t.camp.x,y:t.camp.y,tribe:t.id,prog:1,got:{}}])}
    return null},
  /* the works of the faithful: a project of their own beside the village's (every quarter day) */
  works(t,ppl){const h=t.holy;let b=Settle.byId.get(t.holyPj);if(b&&(b.done||b.gone||b.tribe!==t.id)){t.holyPj=0;b=null}
    const days=Econ.days(t,ppl.length),F=t.faith;h.crew=[];
    if(!b&&days>1.1&&W.time-(h.planT||0)>DAY){h.planT=W.time;const w=this.want(t,ppl,Settle.of(t));
      if(w){const keep=t.project;b=Settle.start(t,w.kind,w.why,w);t.project=keep;if(b){t.holyPj=b.id;b.holy=1}else(t.noSite||(t.noSite={}))[w.kind]=W.time}}
    if(!b)return;Settle.turf(b,t);
    if(W.time-Math.max(b.lastWork||0,b.gotT||0,b.started||0)>DAY*14&&days>1.5){for(const k in b.got)t.res[k]=(t.res[k]||0)+b.got[k];(t.noSite||(t.noSite={}))[b.kind]=W.time;Settle.remove(b);t.holyPj=0;return}
    if(days<=.9)return;const n=Math.max(1,Math.min(5,Math.round(ppl.filter(p=>p.age>=14).length*.16*(.5+F.dev)*(days>3?1.4:1))));
    const L=ppl.filter(p=>p.age>=14&&p.age<66&&p.hp>.45&&!(p.preg>.6)&&!(t.builders&&t.builders.has(p.id))&&!/^(chief|smith|toolmaker|soldier)$/.test(p.role)&&!p.war&&!p.trade&&!p.away&&!p.ship&&!p.crew&&!p.pilgrim&&!p.refuge&&p.sick<.2&&!(p.role==='farmer'&&Farm.busy)).sort((a,c)=>(c.novice?3:0)+(c.id===t.shaman?1.5:0)+(c.trait.spirit||0)-(a.novice?3:0)-(a.id===t.shaman?1.5:0)-(a.trait.spirit||0));h.crew=L.slice(0,n).map(p=>p.id)},
  /* ---------- the people's part (Folk.decide) ---------- */
  spot(t,p,r){const h=t.holy,a=(p.id*2.399)%6.283;return[h.x+Math.cos(a)*(r||1.1),h.y+.35+Math.sin(a)*(r||1.1)*.7]},
  go(p,t,st,r){const s=this.spot(t,p,r);Folk.set(p,st,s[0],s[1]);return true},
  job(p,t,c){const h=t.holy;if(!h)return false;const day=Math.floor(W.time/DAY);
    /* the morning service: the shaman and the novices, and a few who like to come */
    if(!h.defiled&&c.hr>=6.5&&c.hr<8.6&&!c.storm&&p.age>=10&&p.hp>.4&&p.hunger<.75){const kp=p.id===t.shaman||p.novice;if((kp||((p.id*7+day*13)%17)<1.2+t.faith.dev*1.8)&&p.servD!==day&&Math.hypot(p.x-h.x,p.y-h.y)<20){p.servD=day;return this.go(p,t,'serve',kp?.7:1.7)}}
    if(p.novice&&c.hr>=8.6&&c.hr<17&&Math.random()<.22&&t.store>t.members.size*.5)return this.go(p,t,'tendHoly',2);
    /* a gift with a reason */
    if(!h.defiled&&p.age>=14&&c.hr>=9&&c.hr<17.5&&t.store>t.members.size*.9&&W.time-(p.offT||-1e9)>YEAR*.45&&Math.hypot(p.x-h.x,p.y-h.y)<16){const why=this.reason(p,t);if(why&&Math.random()<.3){p.offT=W.time;p.offY=why;return this.go(p,t,'offer',.9)}}
    /* a grave of one's own dead, in the first years */
    if(p.age>=8&&t.graves&&t.graves.length&&c.hr>=8&&c.hr<19&&W.time-(p.mourT||-1e9)>YEAR*.3&&Math.random()<.02){const g=t.graves.find(g=>g.pid&&W.time-g.at<YEAR*4&&(g.pid===p.lostK||g.pid===p.mother||g.pid===p.father||g.mo===p.id||g.fa===p.id));if(g){p.mourT=W.time;p.mourN=g.name;Folk.set(p,'mourn',g.x+.25,g.y+.35);return true}}
    if(h.crew.includes(p.id)&&t.holyPj){const b=Settle.byId.get(t.holyPj);if(b&&!b.done&&Settle.job(p,t,b))return true}
    return false},
  reason(p,t){if(p.preg>.15&&!p.offP)return'a safe birth';if(p.role!=='chief'&&p.kids)for(const id of p.kids){const k=Folk.byId.get(id);if(k&&k.age<14&&k.sick>.15)return'the life of '+k.name}
    if(p.role==='farmer'&&t.harvests&&seasonAt()===2)return'the harvest';if((p.role==='hunter')&&t.huntSpot&&Math.random()<.15)return'the spirits of the animals';const q=p.lostK&&Folk.past.get(p.lostK);if(q&&W.time-q.at<YEAR)return'the soul of '+q.name;if(p.id===t.chief&&Math.random()<.2)return'the good of the people';return Math.random()<.02*(p.trait.spirit||.5)?'good fortune':null},
  work(p,t,dt){const h=t&&t.holy;
    if(p.state==='mourn'){if(Folk.arrived(p,.6)&&p.stT>9){if(!p.lastMourn){p.lastMourn=1;Folk.note(p,'Sat by the grave of '+(p.mourN||'their dead'))}Folk.done(p)}else if(p.stT>45)Folk.done(p);return}
    if(!h){Folk.done(p);return}if(!Folk.arrived(p,.7)){if(p.stT>45)Folk.done(p);return}p.face=(h.x-h.y)<(p.x-p.y)?1:-1;
    if(p.state==='serve'){if(!p.servG){p.servG=1;h.san=Math.min(1,h.san+(p.id===t.shaman?.0035:p.novice?.0015:.0006));if(p.id===t.shaman||p.novice){p.holyL=Math.min(1,(p.holyL||0)+.012);if(h.lastServe!==Math.floor(W.time/DAY)){h.lastServe=Math.floor(W.time/DAY);h.serves++;t.faith.dev=Math.min(1,t.faith.dev+.004)}}}if(p.stT>11||hourAt()>9.2){p.servG=0;Folk.done(p)}}
    else if(p.state==='tendHoly'){if((p.stT%1.6)<dt)p.lunge=.2;if(p.stT>8){h.san=Math.min(1,h.san+.001);p.holyL=Math.min(1,(p.holyL||0)+.006);Folk.done(p)}}
    else if(p.state==='offer'&&p.stT>7){const k=Math.min(.6,t.store*.05);t.store-=k;h.store=Math.min(t.members.size*3.5+6,h.store+k);h.offers++;h.san=Math.min(1,h.san+.004);t.faith.dev=Math.min(1,t.faith.dev+.004);if(p.preg)p.offP=1;const g=Faith.chief(t);Folk.note(p,'Laid an offering before '+(g?g.name:'the spirits')+' for '+(p.offY||'good fortune'));
      if(h.offers===1)Folk.event(t,p.name+' laid the first offering in the stone bowl at '+h.name+', for '+(p.offY||'good fortune')+'.','faith');p.hallowed=W.time;Folk.done(p)}
    else if(p.stT>40)Folk.done(p)},
  /* ---------- the keepers ---------- */
  max(t){const h=t.holy;return Math.min(6,Math.max(t.members.size>=11?1:0,Math.floor(t.members.size/15)+(h.level>=3?1:0)))},
  keepers(t,ppl){const h=t.holy;h.novices=h.novices.filter(id=>{const p=Folk.byId.get(id);const ok=p&&!p.dead&&p.tribe===t.id&&id!==t.shaman;if(!ok&&p)p.novice=0;return ok});
    const sh=Folk.byId.get(t.shaman);if(!sh||h.novices.length>=this.max(t)||Math.random()>.2)return;
    const p=ppl.filter(p=>p.age>=11&&p.age<27&&!p.novice&&p.id!==t.chief&&!p.crew&&!p.pilgrim).sort((a,b)=>(b.trait.spirit||0)+(b.mother===sh.id||b.father===sh.id?.25:0)-(a.trait.spirit||0)-(a.mother===sh.id||a.father===sh.id?.25:0))[0];if(!p||(p.trait.spirit||0)<.2)return;
    p.novice=1;p.holyL=p.holyL||.05;h.novices.push(p.id);Folk.note(p,'Became a novice of the shaman '+sh.name+' at '+h.name);if(!h.nov1){h.nov1=1;Folk.event(t,sh.name+' the shaman took young '+p.name+' as a novice, to learn the songs and the names of the gods.','faith')}},
  /* who follows a dead shaman (people.js roles): the one who holds the office keeps it; then the most learned novice */
  shaman(t,ppl){const cur=Folk.byId.get(t.shaman);if(cur&&!cur.dead&&cur.tribe===t.id&&cur.id!==t.chief&&cur.age>=18)return cur;
    const h=t.holy,nov=h?h.novices.map(id=>Folk.byId.get(id)).filter(p=>p&&!p.dead&&p.tribe===t.id&&p.age>=17&&p.id!==t.chief).sort((a,b)=>(b.holyL||0)-(a.holyL||0))[0]:null;
    const n=nov||ppl.filter(p=>p.age>=25&&p.id!==t.chief).sort((a,b)=>b.trait.spirit-a.trait.spirit)[0]||null;if(n&&t.shamanWas&&t.shamanWas!==n.id)this.succeed(t,n,!!nov);if(n){t.shamanWas=n.id;if(n.novice){n.novice=0;if(h)h.novices=h.novices.filter(i=>i!==n.id)}}return n},
  succeed(t,n,taught){const old=Folk.past.get(t.shamanWas),F=t.faith;if(!old||!F)return;
    if(taught){Folk.event(t,n.name+', who had learned from '+old.name+' since childhood, took up the drum of the '+t.name+'. No song was lost.','faith');F.dev=Math.min(1,F.dev+.02);return}
    if(Tech.has(t,'writing')||F.org){Folk.event(t,n.name+' became the new keeper of the faith of the '+t.name+', and learned the rites from what '+old.name+' had written.','faith');return}
    F.dev*=.82;const L=F.cust.fests;if(L.length>=2&&Math.random()<.45){const f=L.splice(Math.floor(Math.random()*L.length),1)[0];(F.lostF||(F.lostF=[])).push(f.name);Folk.event(t,old.name+' the shaman had taught nobody. '+n.name+' took the drum, but the songs of '+f.name+' are forgotten and the feast is kept no more.','faith')}
    else Folk.event(t,old.name+' the shaman had taught nobody. '+n.name+' took the drum and had to learn everything anew; many doubt.','faith')},
  /* ---------- the temple's store ---------- */
  alms(t,ppl){const h=t.holy,n=ppl.length,days=Econ.days(t),hungry=ppl.filter(p=>p.hunger>.6).length;if(h.store<1.5||W.time-(h.almsT||-1e9)<DAY*.5||!(days<.6||hungry>n*.3))return;const k=h.store*.7;h.store-=k;t.store+=k;h.alms+=k;h.almsT=W.time;if(typeof Statecraft!=='undefined')Statecraft.mem(t,'commons',4);t.faith.dev=Math.min(1,t.faith.dev+.03);h.san=Math.min(1,h.san+.02);
    if(W.time-(h.almsE||-1e9)>YEAR*.5){h.almsE=W.time;Folk.event(t,'In the hunger the keepers of '+h.name+' opened the store of the gods and fed the people from it ('+Math.round(k)+' meals).','faith')}},
  tithe(t,y){const h=t.holy;if(!h||h.defiled)return 0;const k=y*.03*(.5+t.faith.dev);h.store=Math.min(t.members.size*3.5+6,h.store+k*2);return k},
  /* ---------- how holy ---------- */
  level(t){const h=t.holy,S=this.mine(t).filter(b=>b.done),sac=S.filter(b=>b.kind!=='priest_house');const temple=S.some(b=>SHELTER[b.kind].cat==='temple'),great=S.some(b=>/^(parish_church|desert_pyramid)$/.test(b.kind));
    return great?4:temple?3:sac.length>=3&&S.some(b=>b.kind==='priest_house')?2:sac.length>=1?1:0},
  defile(t,why){const h=t.holy;if(!h||h.defiled)return;h.defiled=W.time;h.san*=.55;t.faith.dev*=.93;h.why=why;Folk.event(t,h.name+', the holy ground of the '+t.name+', was defiled: '+why+'. Nobody will pray there until it is cleansed.','faith');Faith.feel(t,'death',.8,why)},
  cleanse(t){const h=t.holy;if(!h.defiled||W.time-h.defiled<DAY*1.5||!t.shaman||t.rite||t.moving)return;const hr=hourAt();if(hr<17||hr>20.5)return;const g=Faith.chief(t);Rites.start(t,'cleanse',{x:h.x,y:h.y+.4,subj:h.name,god:g&&g.name,fire:1,dur:DAY*.16,quiet:1});if(!t.rite)return;h.defiled=0;h.san=Math.min(1,h.san+.18);Folk.event(t,'With smoke and water the shaman cleansed '+h.name+'. The gods may come back to it.','faith')},
  /* ---------- its look: posts, gate, bowl, braziers (drawn as things lying in the world), a ring on the ground ---------- */
  tidy(t){const h=t.holy,c=t.camp,I=[],R=this.R(h),to=Math.atan2(c.y-h.y,c.x-h.x),put=(kind,x,y,o)=>{const D=CAMP_ITEMS[kind];if(!D||!CIV_SPRITES[kind])return;if(!Folk.ok(x,y)||Eco.Wet[Eco.idx({x,y})])return;for(const b of Settle.list)if(b.kind==='field'?Math.abs(b.x-x)<1.3+D.foot*.4&&y>b.y-1.8-D.foot*.2&&y<b.y+.2+D.foot*.3:Math.hypot(b.x-x,(b.y-y)*1.2)<Settle.def(b).foot*.5+D.foot*.35)return;I.push(Object.assign({kind,x,y,foot:D.foot,item:1,t:t.id,holyItem:1},o||{}))};
    put('item_brazier',h.x,h.y);
    if(h.level>=1)for(const o of[1.15,-1.15,1.95,-1.95].concat(h.level>=2?[2.75,-2.75]:[]))put('boundary_posts',h.x+Math.cos(to+o)*R,h.y+Math.sin(to+o)*R,{flip:Math.cos(to+o)-Math.sin(to+o)>0?1:0});
    if(h.level>=2)put((t.stats.kills&&(t.stats.kills.bison||0)>=2||(h.col&&t.id%3===0))?'bone_arch':'branch_arch',h.x+Math.cos(to)*(R+.2),h.y+Math.sin(to)*(R+.2),{flip:Math.cos(to)-Math.sin(to)>0?0:1});
    if(h.level>=1&&t.faith.cust.burial==='sky')put('sky_platform',h.x+Math.cos(to+Math.PI)*(R+1.3),h.y+Math.sin(to+Math.PI)*(R+1.3));
    if(h.level>=3)for(const o of[.32,-.32]){put('prop_brazier',h.x+Math.cos(to+o)*(R+.4),h.y+Math.sin(to+o)*(R+.4),{light:1})}
    h.items=I;W.brv=(W.brv||0)},
  way(t){const h=t.holy,c=t.camp;if(h.level<2)return;const paved=h.level>=3&&Tech.has(t,'masonry')?2:1;if(h.way>=paved)return;const P=Way.find(c.x,c.y+.8,h.x,h.y+.5,4000)||[[h.x,h.y+.5]];h.way=paved;Roads.stamp([[c.x,c.y+.8]].concat(P),paved===2);
    if(paved===2)Folk.event(t,'The way from the square of '+c.name+' to '+h.name+' was laid with stones, for the processions.','faith')},
  ground(vis){if(!Folk.tribes)return;const K=W.K;for(const t of Folk.tribes.values()){const h=t.holy;if(!h||!vis({x:h.x,y:h.y}))continue;const R=this.R(h),paved=h.level>=3;ctx.save();ctx.translate(h.x*K,h.y*K);
      const g=ctx.createRadialGradient(0,0,R*K*.15,0,0,R*K);const col=h.defiled?'70,40,36':paved?'150,143,130':'132,108,74';g.addColorStop(0,'rgba('+col+','+(paved?.62:.5)+')');g.addColorStop(.7,'rgba('+col+','+(paved?.5:.32)+')');g.addColorStop(1,'rgba('+col+',0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,R*K,0,6.283);ctx.fill();
      if(paved){ctx.strokeStyle='rgba(86,80,70,.35)';ctx.lineWidth=.035*K;for(let r=.55;r<R*.78;r+=.5){ctx.beginPath();ctx.arc(0,0,r*K,0,6.283);ctx.stroke();const n=Math.round(r*9);ctx.beginPath();for(let k=0;k<n;k++){const a=(k+(r*2%1)*.5)/n*6.283;ctx.moveTo(Math.cos(a)*r*K,Math.sin(a)*r*K);ctx.lineTo(Math.cos(a)*(r+.5)*K,Math.sin(a)*(r+.5)*K)}ctx.stroke()}}
      /* the ring of stones */
      const n=Math.round(R*(h.level?9:8)),to=Math.atan2(t.camp.y-h.y,t.camp.x-h.x);for(let k=0;k<n;k++){const a=k/n*6.283,da=Math.abs(Math.atan2(Math.sin(a-to),Math.cos(a-to)));if(da<.26)continue;const j=Math.sin(k*12.9+h.x*7.1),r=(R-.12+j*.06)*K,s=(.085+.045*Math.abs(Math.sin(k*5.3+h.y)))*K;
        ctx.fillStyle='rgba(30,26,20,.28)';ctx.beginPath();ctx.ellipse(Math.cos(a)*r+s*.3,Math.sin(a)*r+s*.3,s*1.15,s,a,0,6.283);ctx.fill();ctx.fillStyle=j>.3?'#b9b3a6':j>-.3?'#a29c8f':'#8d877b';ctx.beginPath();ctx.ellipse(Math.cos(a)*r,Math.sin(a)*r,s*1.1,s*.85,a+j,0,6.283);ctx.fill();ctx.fillStyle='rgba(255,250,235,.25)';ctx.beginPath();ctx.ellipse(Math.cos(a)*r-s*.25,Math.sin(a)*r-s*.25,s*.5,s*.35,a,0,6.283);ctx.fill()}
      ctx.restore()}},
  key(){let k=0;for(const t of Folk.tribes.values())if(t.holy)k=(k*31+t.id*7+t.holy.level*3+(t.holy.defiled?1:0)+Math.round(t.holy.x*10))|0;return k},
  /* ---------- the festival calls the neighbours ---------- */
  call(t){const h=t.holy;if(!h||h.level<2||h.san<.45||h.defiled||typeof Creed==='undefined'||W.time-(h.callT||-1e9)<YEAR*.6)return;h.callT=W.time;let n=0;
    for(const o of Folk.tribes.values()){if(o===t||n>=3)continue;const d=Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y);if(d>46||War.enemy(t,o)||Polity.feud(t,o))continue;const kin=Creed.sameFaith(t,o),r=Statecraft.rel(t,o);if(!kin&&r<12)continue;const s=Creed.sendPilgrims(o,t.id);if(s&&s.n)n++}
    if(n){h.known+=n;if(!h.called){h.called=1;Folk.event(t,'Word of the feast at '+h.name+' had gone out: pilgrims from '+n+' other people'+(n>1?'s':'')+' are on the road to it.','faith')}}},
  /* a pilgrim has prayed at another people's sanctuary (creed.js): peoples meet here */
  met(p,t,o){const h=o.holy;if(!h)return;h.san=Math.min(1,h.san+.01);h.store+=.4;h.pil=(h.pil||0)+1;if(p.partner||p.age<16||p.age>38||p.id===t.shaman||p.id===t.chief||Math.random()>.16)return;
    const q=Folk.member(o,q=>q.sex!==p.sex&&!q.partner&&q.age>=16&&q.age<42&&Math.abs(q.age-p.age)<12&&!Folk.kin(p,q)&&!q.war&&!q.trade)[0];if(!q)return;p.pilgrim=0;p.pstage='';p.pdest=null;Folk.join(p,o);p.home=0;Folk.pair(p,q);Folk.done(p);Folk.note(p,'Met '+q.name+' at the feast at '+h.name+' and stayed');
    Folk.event2(o,t,p.name+' of the '+t.name+' came to '+h.name+' as a pilgrim, met '+q.name+' of the '+o.name+' there, and did not go home again.','life');Migrate.rel(t,o,4);Migrate.rel(o,t,4)},
  /* ---------- the clock ---------- */
  tribe(t){const ppl=Folk.member(t);if(!t.holy){if(W.time-(t.holyTry||-1e9)>YEAR*.5)this.found(t);return}const h=t.holy,F=t.faith;
    if(Math.hypot(h.x-t.camp.x,h.y-t.camp.y)>24){this.left(t);return}
    this.works(t,ppl);this.keepers(t,ppl);this.alms(t,ppl);this.cleanse(t);h.store*=.9985;
    const l=this.level(t),B=this.mine(t).length;if(l!==h.level||h.nB!==B){const up=l>h.level;h.level=l;h.nB=B;this.tidy(t);if(up&&l>=1&&l>(h.top||0)){h.top=l;const S=['','The first shrine stands on '+h.name+', and carved posts mark its edge.',h.name+' had grown into a sanctuary, with its own keepers beside it and a gate of branches towards '+t.camp.name+'.',h.name+' had become a temple precinct.',h.name+' had become one of the great temples of the world.'][l];Folk.event(t,S,'faith');if(l>=3&&typeof History!=='undefined')History.add(t,S,'faith')}}
    this.way(t);
    const kept=t.shaman&&Math.floor(W.time/DAY)-h.lastServe<3,floor=[.1,.2,.35,.5,.6][h.level];h.san=cl(h.san+((kept?.0012:-.006)+(h.san<floor&&!h.defiled?.003:0)));
    /* a holy place steadies the faith */
    if(!h.defiled)F.dev=cl(F.dev+(h.san-.35)*.0025);
    if(!h.defiled&&h.san>.5&&!h.famed){h.famed=1;Folk.event(t,'People speak of '+h.name+' far beyond '+t.camp.name+': prayers are heard there, they say.','faith')}},
  tick(dt){this.acc+=dt;if(this.acc<DAY/4)return;this.acc=0;Turns.go('sanctum',[...Folk.tribes.values()],DAY/6,t=>{if(t.faith)this.tribe(t)})},
  heal(t){const h=t&&t.holy;return h&&!h.defiled?1+h.san*.25:1},
  /* a tree inside the ring, or by it, is left standing (Settle.tree) */
  grove(t,x,y){return!!(t.holy&&Math.hypot(x-t.holy.x,y-t.holy.y)<this.R(t.holy)+2.2)},
  panel(t){const h=t.holy;if(!h)return'';const bar=(v,c)=>'<span class="prog"><i style="width:'+Math.round(cl(v)*100)+'%;background:'+c+'"></i></span>',pj=Settle.byId.get(t.holyPj),nov=h.novices.map(id=>Folk.byId.get(id)).filter(Boolean);
    return'<span>Holy ground</span><b>'+h.name+': '+HOLY_LEVEL[h.level].toLowerCase()+' since year '+Folk.year(h.at)+(h.defiled?' <span style="color:#ff9f6a">(defiled: '+h.why+')</span>':'')+'</b><span>Holiness</span><b>'+bar(h.san,h.defiled?'#a0503c':'#d8b45a')+' '+(h.san>.75?'known far and wide':h.san>.5?'revered':h.san>.25?'honoured':'barely kept')+'</b>'+
      '<span>Keepers</span><b>'+(t.shaman?PeopleUI.who(t.shaman):'nobody')+(nov.length?' &middot; novice'+(nov.length>1?'s':'')+' '+nov.map(p=>'<a data-p="'+p.id+'">'+p.name+'</a>').join(', '):' &middot; no novice: the songs may die with the shaman')+'</b>'+
      (pj?'<span>The faithful build</span><b><a data-b="'+pj.id+'">'+SHELTER[pj.kind].name+'</a> <span class="prog"><i style="width:'+Math.round(pj.prog*100)+'%"></i></span> '+Math.round(pj.prog*100)+'%</b>':'')+
      '<span>Offerings</span><b>'+h.offers+' laid &middot; '+Math.round(h.store)+' meals in the store of the gods'+(h.alms>=1?' &middot; '+Math.round(h.alms)+' given to the hungry':'')+'</b>'+(h.pil?'<span>Pilgrims received</span><b>'+h.pil+'</b>':'')+(t.faith.lostF&&t.faith.lostF.length?'<span>Forgotten feasts</span><b>'+t.faith.lostF.join(', ')+'</b>':'')},
};
DV.on('worldBuilt',()=>{Sanctum.reset();Sanctum.first=0});
DV.on('simStep',sd=>{if(W&&Folk.tribes)Sanctum.tick(sd)});
/* blood on holy ground; the partner and the parents of the dead remember whose grave to visit */
DV.on('personDied',(p,cause)=>{const c=cause||'';if(p.partner){const q=Folk.byId.get(p.partner);if(q)q.lostK=p.id}
  if(/killed by (the|a )|murdered|put to death|struck down/.test(c)||/humans|rival/.test(c))for(const t of Folk.tribes.values()){const h=t.holy;if(h&&Sanctum.inside(h,p.x,p.y,.6)){Sanctum.defile(t,'the blood of '+p.name+' was spilled on it');break}}});
/* festivals are kept on the holy ground and call the neighbours */
{const S0=Faith.site;Faith.site=function(t){if(t.holy&&!t.holy.defiled)return[t.holy.x+.1,t.holy.y+.5];return S0.apply(this,arguments)};
 const R0=Rites.start;Rites.start=function(t,kind,o){const r=R0.apply(this,arguments);if(r&&t.holy){if(kind==='festival'){Sanctum.call(t);t.holy.san=Math.min(1,t.holy.san+.015)}else if(/offering|rain|chief|coming/.test(kind))t.holy.san=Math.min(1,t.holy.san+.008);if(r.mode==='procession'&&r.path&&!t.holy.defiled&&kind!=='funeral')Sanctum.aim(t,r)}return r};
 const L0=Settle.leave;Settle.leave=function(t){Sanctum.left(t);return L0.apply(this,arguments)};
 if(typeof Disaster!=='undefined'){const D0=Disaster.ruin;Disaster.ruin=function(b,how,R){const t=Folk.tribes.get(b.tribe),r=D0.apply(this,arguments);if(t&&t.holy&&Sanctum.holds(b.kind)&&Sanctum.inside(t.holy,b.x,b.y,2))Sanctum.defile(t,'its '+SHELTER[b.kind].name.toLowerCase()+' was thrown down');return r}}}
/* pilgrims: a well-kept sanctuary of another people is a holy place too (creed.js) */
{const H0=Creed.holyPlaces;Creed.holyPlaces=function(t){const L=H0.apply(this,arguments);for(const o of Folk.tribes.values()){const h=o.holy;if(o===t||!h||h.level<2||h.defiled||!(this.sameFaith(t,o)||Statecraft.rel(t,o)>=12))continue;const d=Math.hypot(h.x-t.camp.x,h.y-t.camp.y);if(d>4&&d<55&&this.reach(t.camp.x,t.camp.y,h.x,h.y))L.push({x:h.x,y:h.y+.5,what:h.name+', the sanctuary of the '+o.name,owner:o.id,holy:1})}return Sanctum.only?L.filter(q=>q.owner===Sanctum.only&&q.holy):L};
 const S0=Creed.sendPilgrims;Creed.sendPilgrims=function(t,force){if(typeof force==='number'){Sanctum.only=force;try{return S0.call(this,t,true)}finally{Sanctum.only=0}}return S0.apply(this,arguments)};
 const P0=Creed.prayed;if(P0)Creed.prayed=function(p,t){const D=p.pdest,r=P0.apply(this,arguments);const o=D&&D.owner&&D.owner!==t.id&&Folk.tribes.get(D.owner);if(o&&o.holy)Sanctum.met(p,t,o);return r}}

;

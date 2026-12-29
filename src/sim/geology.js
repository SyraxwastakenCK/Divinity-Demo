/* ---- src/sim/geology.js ---- */
'use strict';
/* ===== What lies in the ground =====
   Beside the iron-bearing hills and the gold (mining.js) the world has veins of copper, tin, coal, silver and salt, laid
   down where they belong: copper, tin and silver in the hills, coal under old woods and marshes near high ground, salt
   on dry coasts and in the heart of deserts. A vein is a real place with so much in it: people must find it (their own
   wanderings, or an expedition: explore.js), walk there, dig, and carry it home; it runs out.
   What it is good for: copper melts easily and saves ore; copper and tin make bronze; coal burns instead of wood in the
   smithy, and the engines of a later age eat nothing else; silver is coin; salt keeps meat and fish from rotting.
   What a people lacks it must trade for, and some veins are worth a war.
   Adding a mineral: DEPOSITS, a good (GOODS), a worth (market.js), a use (Geology.use). */
const DEPOSITS={
  copper:{name:'Copper',col:'#d08a5a',per:9500,at:(i,x,y)=>Mining.rocky(x,y)>=3,full:[70,190],need:'smelting',lens:[208,138,90]},
  tin:{name:'Tin',col:'#b9c4cc',per:22000,at:(i,x,y)=>Mining.rocky(x,y)>=4,full:[40,110],need:'smelting',lens:[185,196,204]},
  silver:{name:'Silver',col:'#dfe6f0',per:26000,at:(i,x,y)=>Mining.rocky(x,y)>=5,full:[25,80],need:'smelting',lens:[223,230,240]},
  coal:{name:'Coal',col:'#5a5a66',per:9000,at:(i,x,y)=>{const h=HAB[Env.hk[i]];return(h==='forest'||h==='taiga'||h==='wetland')&&(Mining.rocky(x,y)>=1||W.H[i]>W.sea+.05)},full:[160,480],need:'ironworking',lens:[120,120,140]},
  salt:{name:'Salt',col:'#f2efe6',per:9000,at:(i,x,y)=>{const h=HAB[Env.hk[i]];return h==='desert'||(h==='savanna'||h==='steppe')&&W.M[i]<.4||W.H[i]<W.sea+.02&&W.T[i]>.45},full:[140,360],need:'pottery',lens:[242,239,230]},
};
Object.assign(GOODS,{salt:'salt',copper:'copper',tin:'tin',silver:'silver',coal:'coal',cloth:'cloth',medicine:'medicine',luxury:'fine wares'});
Object.assign(MAT_NAME,{salt:'salt',copper:'copper',tin:'tin',silver:'silver',coal:'coal'});
Object.assign(FOLK_STATE,{delve:'Digging at the vein'});Object.assign(COMMIT,{delve:60});Object.assign(WORK_STILL,{delve:1});
const Geology={
  list:[],nid:1,acc:0,
  reset(){this.list=[];this.nid=1;this.acc=0;this.seed()},
  /* the same world has the same veins */
  seed(){const N=W.N;if(!Eco.Ac)return;const R=rng((hashStr('ore'+cfg.seed)>>>0)%1e9+N),rich=Cosmos.k('riches');
    for(const k in DEPOSITS){const D=DEPOSITS[k],want=Math.max(2,Math.round(N*N/D.per*rich));let made=0;
      for(let q=0;q<want*700&&made<want;q++){const x=4+R()*(N-8),y=4+R()*(N-8),u=R(),i=(y|0)*N+(x|0);if(!Mining.flat(x,y)||!D.at(i,x,y))continue;if(this.list.some(o=>Math.hypot(o.x-x,o.y-y)<(o.k===k?20:5)))continue;
        this.list.push({id:this.nid++,k,x,y,full:D.full[0]+u*u*(D.full[1]-D.full[0]),left:0,rich:u,found:{},by:0});const o=this.list[this.list.length-1];o.left=o.full;made++}}},
  get(id){return this.list.find(o=>o.id===id)},
  near(x,y,r,f){let b=null,bd=r;for(const o of this.list){if(o.left<=0||f&&!f(o))continue;const d=Math.hypot(o.x-x,o.y-y);if(d<bd){bd=d;b=o}}return b},
  known(t){return this.list.filter(o=>o.found[t.id])},
  /* a people learns of a vein */
  find(t,o,p,how){if(!o||o.found[t.id])return false;o.found[t.id]=W.time;const D=DEPOSITS[o.k],first=Object.keys(o.found).length===1,can=t.knows[D.need];
    if(can||o.k==='salt'){Folk.event(t,(p?p.name+' of the '+t.name:'The '+t.name)+(first?' found ':' came upon ')+(o.rich>.6?'a rich ':'a ')+D.name.toLowerCase()+(o.k==='salt'?' pan':' vein')+(how?' '+how:' near '+t.camp.name)+'.','economy');if(p&&typeof Psyche!=='undefined')Psyche.fame(p,.1,'finding '+D.name.toLowerCase())}return true},
  /* ---------- every day ---------- */
  daily(){for(const t of Folk.tribes.values()){if(t.moving)continue;const perm=t.camp.kind==='permanent'||t.camp.kind==='village';
      for(const o of this.list)if(!o.found[t.id]&&o.left>0&&Math.hypot(o.x-t.camp.x,o.y-t.camp.y)<15&&Math.random()<.05)this.find(t,o,Folk.member(t,p=>p.age>=14&&/^(gatherer|hunter|miner|woodcutter)$/.test(p.role))[0]);
      if(perm){this.choose(t);this.use(t)}else t.digs=null}},
  /* which vein is worth sending people to: what the people need or can sell, and how far it is */
  choose(t){const n=t.members.size;let best=null,bs=.35;if(n>=10&&Econ.days(t)>2.2)for(const o of this.list){if(!o.found[t.id]||o.left<=0||!t.knows[DEPOSITS[o.k].need])continue;const d=Math.hypot(o.x-t.camp.x,o.y-t.camp.y);if(d>26||!Way.joined(t.camp.x,t.camp.y,o.x,o.y))continue;
      const have=t.res[o.k]||0,need=Trade.need(t,o.k)+n*.12,s=(need/(have+1))*(Market.val(t,o.k)/3)/(1+d/14);if(s>bs){bs=s;best=o}}
    t.digs=best?best.id:0;t.digN=best?Math.min(3,1+Math.floor(n/28)):0},
  /* the diggers: a few of the free hands, chosen so that it is the same people from day to day */
  job(p,t){if(!t.digs||p.age<16||p.age>54||p.hp<.55||p.preg>.4||!/^(gatherer|hunter|miner|toolmaker)$/.test(p.role))return false;const o=this.get(t.digs);if(!o||o.left<=0)return false;
    if(t.digDay!==Math.floor(W.time/DAY*2)){t.digDay=Math.floor(W.time/DAY*2);t.digW=Folk.member(t,q=>q.age>=16&&q.age<=54&&q.hp>.55&&!(q.preg>.4)&&!q.trip&&!q.trade&&!q.ship&&!q.war&&/^(gatherer|hunter|miner)$/.test(q.role)).sort((a,b)=>(b.skill.dig||0)-(a.skill.dig||0)||a.id-b.id).slice(0,t.digN||1).map(q=>q.id)}
    if(!(t.digW||[]).includes(p.id))return false;const a=(p.id*2.1)%6.283;Folk.set(p,'delve',o.x+Math.cos(a)*.7,o.y+Math.sin(a)*.5);p.tgt=o.id;return true},
  work(p,t,dt){const o=this.get(p.tgt);if(!o||o.left<=0){Folk.done(p);return}if(!Folk.arrived(p,.8)){if(p.stT>70)Folk.done(p);return}if((p.stT%1.1)<dt)p.lunge=.3;p.mineT=(p.mineT||0)+dt;
    if(p.mineT>10/Econ.eff(t)/(.8+(p.skill.dig||0)*.6)){p.mineT=0;const v=Math.min(o.left,2+(p.skill.dig||0));o.left-=v;p.skill.dig=Math.min(1,(p.skill.dig||0)+.02);p.carry=v;p.carryKind=o.k;o.by=t.id;Folk.done(p);
      if(!(t.dug||(t.dug={}))[o.k]){t.dug[o.k]=1;Folk.event(t,p.name+' carried the first '+DEPOSITS[o.k].name.toLowerCase()+' home to '+t.camp.name+'.','economy')}
      if(o.left<=.05){o.left=0;Folk.event(t,'The '+DEPOSITS[o.k].name.toLowerCase()+' near '+t.camp.name+' is worked out.','economy')}}},
  /* what the minerals do for those who have them, once a day */
  use(t){const r=Econ.res(t),n=t.members.size,smithy=typeof Mining!=='undefined'&&Mining.lv(t),smith=smithy&&Folk.member(t).some(p=>p.role==='smith');
    /* salt in the smokehouse and the barrel */
    t.salted=0;if(r.salt>0){const u=Math.min(r.salt,n*.006);r.salt-=u;Econ.flow(t,'salt',-u);t.salted=1}
    if(smith){/* copper runs at a small fire; with tin it is bronze */
      if(r.copper>=1&&(r.metal||0)<n*.5){const c=Math.min(2,r.copper),k=t.knows.bronze&&r.tin>=c*.12?c*.12:0,fuel=r.coal>=.3?'coal':'wood';if(r[fuel]>=.3){r[fuel]-=.3;r.copper-=c;if(k){r.tin-=k;Econ.flow(t,'tin',-k)}const m=c*(k?1.15:.8);r.metal=(r.metal||0)+m;t.stats.metal=(t.stats.metal||0)+m;Econ.flow(t,'copper',-c);Econ.flow(t,'metal',m)}}
      /* coal spares the woods */
      if(r.coal>1&&r.wood<16){const c=Math.min(1.5,r.coal);r.coal-=c;r.wood+=c*1.4;Econ.flow(t,'coal',-c);Econ.flow(t,'wood',c*1.4)}}
    if(r.coal>0&&seasonAt()===3){const c=Math.min(r.coal,n*.01);r.coal-=c;t.warmHomes=c>0?W.time+DAY*1.2:0}},
  keep(t){return t.salted?.62:1},
};
DV.on('worldReset',()=>Geology.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;Geology.acc+=sd;if(Geology.acc>=DAY){Geology.acc=0;Geology.daily()}});

;

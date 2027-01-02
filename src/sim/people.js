/* ---- src/sim/people.js ---- */
'use strict';
const aAn=s=>(/^[aeiou]/i.test(s)?'an ':'a ')+s;
/* ===== Phase 3.1: human individuals and tribes (primitive age) =====
   Every person is a real entity with a body (health, hunger, thirst, energy, warmth), an age that runs on the world
   clock (1 year = YEAR seconds, the same years the animals live), a family (mother, father, partner, children, clan),
   skills that grow with practice, a role in the tribe and a current activity.
   A day:   wake at dawn > drink > work for the tribe (hunt, gather, fish, tend the fire, teach) > bring food to the shared
            store at the camp fire > eat > sleep around the fire at night. Storms and danger send people back to camp.
   Hunting uses the real ecosystem: hunters pick an actual animal, stalk, throw spears (Eco.wound), the wounded animal
   bleeds and flees with its own AI, the carcass is butchered and its meat carried home; other animals learn to avoid
   people (Eco.threat). Gathering eats down the same food fields the herbivores use; overhunting and overgathering
   empty the land around a camp, which pushes the tribe to move (nomadism).
   Wolves and bears can attack lone people, hunters defend each other; cold, hunger, thirst, wounds, sickness, childbirth
   and old age kill people. Couples form, children are born and grow up; tribes split when they grow too big, and the
   daughter tribe speaks a dialect of its mother tongue. Every event in a tribe's history comes from these outcomes.
   Scale: logic runs in fixed 0.25 s steps (like the ecosystem); people far from the camera think less often. */
const HUMAN={id:'human',name:'Human',h:1.12,mass:3.2,mature:1,reach:2,ford:1,climber:0,vision:8};   // also the 'species' used for terrain checks (Eco.walkable)
const HUMAN_SRC={sp:{name:'Human hunter'}};
const PREY={deer:1,boar:.75,rabbit:.45,hare:.45,bison:.9,goat:.6,sheep:.6,squirrel:.1,camel:.8};   // what tribes hunt, and how much they want it
const FOLK_STATE={warm:'Warming up',idle:'Resting at camp',sleep:'Sleeping',eat:'Eating',drink:'Drinking',seekWater:'Going to drink',gather:'Gathering plants',return:'Carrying food home',
  hunt:'Hunting',stalk:'Stalking prey',butcher:'Butchering a kill',haul:'Fetching meat',fish:'Fishing',tend:'Tending the fire',teach:'Teaching the young',play:'Playing',
  follow:'Following mother',carried:'Carried by mother',chat:'Talking',flee:'Fleeing',defend:'Defending the tribe',migrate:'Moving with the tribe',ritual:'Leading a ritual',rite:'At a ceremony',wonder:'Building a great sanctuary',pilgrim:'On pilgrimage',pray:'Praying at a holy place',
  scout:'Searching for game',heal:'Caring for the sick',dead:'Dead',roam:'Wandering',seek:'Looking for other people',join:'Asking to join a tribe',forage:'Foraging'};
const OUTWORK=/^(chop|quarry|mine|mineGold|pan|digClay|reeds)$/;   /* work that takes them out of the camp */
const ROLE_NAME={wanderer:'Wanderer',hunter:'Hunter',gatherer:'Gatherer',fisher:'Fisher',elder:'Elder',chief:'Chief',shaman:'Shaman',child:'Child',infant:'Infant'};
const TRIBE_COLORS=['#e0a04a','#6fb7e0','#d36a6a','#8fd07a','#c58be0','#e0d36a','#6ae0c4','#e07fb0','#a7a7ff','#c9a27a'];
/* how long (sim seconds) a person sticks to an activity before reconsidering; work() ends it earlier when it is done */
const COMMIT={warm:12,gather:45,fish:60,hunt:70,scout:30,haul:40,butcher:5,return:40,play:6,tend:8,teach:10,chat:7,ritual:10,rite:60,wonder:30,pilgrim:400,pray:4,heal:8,idle:2.5,follow:4,migrate:50,flee:3,defend:10,seekWater:35,drink:3,eat:3,sleep:999,carried:0};
/* building counts as such when the site lies well outside the camp: they take food and water along and sleep beside it */
const outJob=(p,t,st,x,y)=>OUTWORK.test(st)||st==='hunt'&&!!p.pty||st==='build'&&!!t&&!!t.camp&&Math.hypot(x-t.camp.x,y-t.camp.y)>7;
const CRAFTSMAN=/^(woodcutter|smith|toolmaker|potter|scribe)$/;   /* called to walls and roofs only after everyone else */
const FAR_WORK={build:1,chop:1,reeds:1,quarry:1,digClay:1,mine:1,till:1,sow:1,harvest:1,tendField:1,smelt:1,forge:1,pots:1};
const FOOD_SPOIL=.028;          // share of the stored food that spoils per day (no granaries yet)
const MEAT_UNITS=4;           // meals per unit of carcass meat
const GATHER_UNITS=14;         // meals per unit of plant food taken from the land

/* like the animals (ecosystem.js Beast): every person has all common fields from birth, in one order */
class Person{constructor(){this.id=0;this.emb=0;this.hum=0;this.tribe=0;this.band=0;this.age=0;this.x=0;this.y=0;this.tx=0;this.ty=0;this.face=0;this.ph=0;this.anim=0;this.moving=0;this.run=0;this.mother=0;this.father=0;this.partner=0;this.hp=0;this.hunger=0;this.thirst=0;this.energy=0;this.warmth=0;this.bleed=0;this.sick=0;this.preg=0;this.carry=0;this.stT=0;this.think=0;this.tgt=0;this.born=0;this.cool=0;this.hit=0;this.lunge=0;this.together=0;this.wade=0;this.blk=0;this.goHome=0;this.bedT=0;this.rough=0;this.fortW=0;this.douse=0;this.repB=0;this.novice=0;this.holyL=0;this.offT=-1e9;this.offP=0;this.servD=-1;this.servG=0;this.mourT=-1e9;this.lostK=0;this.trip=null;this.mood=null;this.bonds=null;this.mem=null;this.aim='';this.aimed=0;this.fame=0;this.cul=0;this.quar=0;this.quarT=0;this.trips=0;this.thief=0;this.fromT=0;this.trap=0;this.trapT=0;this.mineT=0;this.ship=0;this.aboard=0;this.shore=0;this.sailed=0;this.yardW=0;this.mc=0;this.prov=0;this.skin=0;this.biv=0;this.commit=0;this.inside=0;this.stalk=0;this.fledT=0;this.job=0;this.home=0;this.ride=0;this.goSleep=0;this.sx=0;this.sy=0;this.dk=0;this.desp=0;this.strand=0;this.strandAt=0;this.swim=0;this.huntT=0;this.blocked=0;this.chopT=0;this.pathAt=0;this.atkT=0;this.buildT=0;this.kills=0;this.noBr=0;this.lastBirth=0;this.riteA=0;this.limp=0;this.beT=0;this.pregTired=0;this.war=0;this.trade=0;this.away=0;this.sol=null;this.making='';this.crew=0;this.refuge=0;this.pilgrim=0;this.vow=0;this.plague=0;this.dead=0;this.lit=0;this.well=0;this.warmIn=0;this.shelterAt=0;this.hurtT=0;this.kids=null;this.skill=null;this.trait=null;this.life=null;this.xw=null;this.path=null;this.wayTo=null;this.pv=null;this.tree=null;this._an=null;this.route=null;this.sex='';this.name='';this.clan='';this.carryKind='';this.role='';this.state='';this.spr='';this.sprRole='';this.base='';this.atk='';this.hurtBy='';
  /* and what only some of them ever have (added later on, one by one, these made every person a thing of its own shape, which the
     browser then handles as a dictionary, many times slower). Not known = undefined, as before */
  this.lodA=undefined;this.xpe=undefined;this.mapk=undefined;this.pty=0;this.fldN=0;this.flN=0;this.fldX=null;this.fldY=0;this.cast=0;this.snT=undefined;this.atT=0;this.maps=undefined;this.penW=undefined;this.brn=undefined;this.brs=undefined;this.boss=undefined;this.mrT=undefined;this.post=undefined;this.dutyT=undefined;this.rnd=undefined;this.ltr=undefined;this.lrnBy=undefined;this.mst=undefined;this.pathT=undefined;this.edu=undefined;this.fld=undefined;this.trd=undefined;this.lsD=undefined;this.asT=undefined;this.noT=undefined;this.artist=undefined;this.artT=undefined;this.artQ=undefined;this.epi=undefined;this.namedFor=undefined;this.nrs=undefined;this.deed=undefined;this.lin=undefined;this.lg=undefined;this.lOc=undefined;this.rec=undefined;this.want=undefined;this.wantT=undefined;this.arT=undefined;this.dT=undefined;this.foul=undefined;this.cr=undefined;this.ca=undefined;this.wc=undefined;this.tgn=undefined;this.marks=undefined;this.fun=undefined;this.scT=undefined;this.mvA=undefined;this.metD=undefined;this.riteR=undefined;this.riteK=undefined;this._dr=undefined;this.imm=undefined;this._fxx=undefined;this._fxy=undefined;this.adult=undefined;this.fleeWhy=undefined;this.fortS=undefined;this.insp=undefined;this.apx=undefined;this.offY=undefined;this.calmT=undefined;this.tw=undefined;this.brk=undefined;this.pstage=undefined;this.pdest=undefined;this.prayEnd=undefined;this.beatD=undefined;this.happyMade=undefined;this.lover=undefined;this.bread=undefined;this.wtAt=undefined;this.kitW=undefined;this.pk=undefined;this.lowT=undefined;this.kitB=undefined;this.kitF=undefined;this.wcI=undefined;this.ownW=undefined;this.relic=undefined;this.wb=undefined;this.bt=undefined;this.pen=undefined;this.wchT=undefined;this.fireT=undefined;this.lastFoe=undefined;this.gangT=undefined;this.fleeG=undefined;this.pkT=undefined;this.stand=undefined;this.fgT=undefined;this.standT=undefined;this.opus=undefined;this.works=undefined;this.song=undefined;this.mourN=undefined;this.origin=undefined;this.wolfC=undefined;this.nb=undefined;this.couch=undefined;this.posse=undefined;this.slay=undefined;this.quest=undefined;this.found=undefined;this.capt=undefined;this.avenge=undefined;this.crewEnd=undefined;this.bitT=undefined;this.lastMourn=undefined;this.tiT=undefined;this.rg=undefined;this.rgj=undefined;this.rgs=undefined;this.rgf=undefined;this.rgm=undefined;this.nobW=undefined;this.robT=undefined;this.trades=undefined;this.shape=undefined;this.thrall=undefined;this.satT=undefined;this.meal=undefined;this.marriedFrom=undefined;this.sheltered=undefined;this.dealA=undefined;this.twT=undefined;this.jail=undefined;this.olaw=undefined;this.trialT=undefined;this.dealT=undefined;this.lost=undefined;this.got=undefined;this.toilN=undefined;this.toil=undefined;this.rdN=undefined;this.__how=undefined;this.__heir=undefined;this.__rival=undefined;this.__split=undefined;this.cl=undefined;this.hid=undefined;this.clT=undefined;this.clN=undefined;this.tradeAt=undefined;this.rank8=undefined;}}
/* a people, the same way */
class Tribe{constructor(){this.id=undefined;this.ec=undefined;this.arch=undefined;this.archAt=undefined;this.anc=undefined;this.soc=undefined;this.city=undefined;this.hs=undefined;this.hsg=undefined;this.lc=undefined;this.rgn=undefined;this.cmm=undefined;this.site=undefined;this.cmT=undefined;this.rid0=undefined;this.mob=undefined;this.inst=undefined;this.lrn=undefined;this.trad=undefined;this.civ=undefined;this.ord=undefined;this.hlt=undefined;this.cmn=undefined;this.gk=undefined;this.hp=null;this.ncr=0;this.splitNo=0;this.hst=undefined;this.sn=undefined;this.front=undefined;this.lndS=undefined;this.fc=undefined;this.gst=undefined;this.gab=undefined;this.gkc=undefined;this.gkh=undefined;this.gkW=undefined;this.lnd=undefined;this.xpl=undefined;this.crt=undefined;this.lnT=undefined;this.landed=undefined;this.mig=undefined;this.tng=undefined;this.xch=undefined;this.preT=undefined;this.preacher=undefined;this.pol=undefined;this.sph=undefined;this.buf=undefined;this.bufT=undefined;this.geoN=undefined;this.regp=undefined;this.duty=undefined;this.dutyT=undefined;this.dutyAt=undefined;this.comN=undefined;this.noex=undefined;this.prot=undefined;this.ecri=undefined;this.ecriT=undefined;this.low=undefined;this.cus=undefined;this.tpow=undefined;this.resv=undefined;this.lang=undefined;this.color=undefined;this.camp=undefined;this.store=undefined;this.members=undefined;this.chief=undefined;this.shaman=undefined;this.founded=undefined;this.history=undefined;this.rulers=undefined;this.clans=undefined;this.parent=undefined;this.culture=undefined;this.stats=undefined;this.think=undefined;this.lastMove=undefined;this.splitAt=undefined;this.knows=undefined;this.name=undefined;this.meaning=undefined;this.places=undefined;this.res=undefined;this.charFor=undefined;this.rulerTraits=undefined;this.reign=undefined;this.local=undefined;this.craftW=undefined;this.eras=undefined;this.map=undefined;this.contact=undefined;this.seen=undefined;this.ways=undefined;this.cul=undefined;this.culAt=undefined;this.firstCamp=undefined;this.fuel=undefined;this.spoil=undefined;this.tower=undefined;this.flag=undefined;this.homeAt=undefined;this.homeItems=undefined;this.items=undefined;this.layout=undefined;this.plansT=undefined;this.plans=undefined;this.builders=undefined;this.era=undefined;this.techMeta=undefined;this.prog=undefined;this.lore=undefined;this.inq=undefined;this.bank=undefined;this.moving=undefined;this.flows=undefined;this.inflow=undefined;this.supply=undefined;this.watching=undefined;this.faith=undefined;this.townT=undefined;this.polT=undefined;this.gov=undefined;this.govs=undefined;this.laws=undefined;this.taxRate=undefined;this.treasury=undefined;this.council=undefined;this.content=undefined;this.landMem=undefined;this.councilNoted=undefined;this.writtenFrom=undefined;this.urb=undefined;this.worn=undefined;this.trees=undefined;this.smL=undefined;this.craftPj=undefined;this.craftCrew=undefined;this.wkT=undefined;this.armC=undefined;this.creed=undefined;this.mil=undefined;this.morale=undefined;this.curious=undefined;this.digs=undefined;this.splitSeen=undefined;this.peak=undefined;this.period=undefined;this.periodAt=undefined;this.periods=undefined;this.weary=undefined;this.smog=undefined;this.watch=undefined;this.crime=undefined;this.homeless=undefined;this.life=undefined;this.land=undefined;this.yardCrew=undefined;this.shoreS=undefined;this.arms=undefined;this._lack=undefined;this.ball=undefined;this.trS=undefined;this.culMix=undefined;this.cen=undefined;this.rite=undefined;this.areas=undefined;this.ledger=undefined;this.deeds=undefined;this.fireObj=undefined;this.pierS=undefined;this.hist=undefined;this.pathBorn=undefined;this.netPicKey=undefined;this.cookAt=undefined;this.rel=undefined;this.shamanWas=undefined;this.famQ=undefined;this.facMem=undefined;this.project=undefined;this.settled=undefined;this.emigT=undefined;this.expN=undefined;this.hunt=undefined;this.graves=undefined;this.buried=undefined;this._lin=undefined;this._linT=undefined;this._linP=undefined;this.carcass=undefined;this.saidAt=undefined;this.deadHere=undefined;this.edicts=undefined;this.edictT=undefined;this.yard=undefined;this.waterAt=undefined;this.handsT=undefined;this.hands=undefined;this.waterTrips=undefined;this.decreeT=undefined;this.decrees=undefined;this.facActT=undefined;this.unrestAt=undefined;this.herdOut=undefined;this.firstSow=undefined;this.ties=undefined;this.goldAt=undefined;this.noSite=undefined;this.wrongs=undefined;this.refNext=undefined;this.harvests=undefined;this.mkt=undefined;this.digN=undefined;this.salted=undefined;this.med=undefined;this.clad=undefined;this.tradeNext=undefined;this.tradeOut=undefined;this.disT=undefined;this.storyTold=undefined;this.craftT=undefined;this.quar=undefined;this.sodAt=undefined;this.rituals=undefined;this.envoy=undefined;this.envN=undefined;this.potsMade=undefined;this.met=undefined;this.storyT=undefined;this.cropLossAt=undefined;this.holy=undefined;this.holyPj=undefined;this.plagueMem=undefined;this.tg=undefined;this.toolsMade=undefined;this.coppice=undefined;this.huntSpot=undefined;this.guilds=undefined;this.elected=undefined;this.fort=undefined;this.fortItems=undefined;this.truce=undefined;this.allies=undefined;this.horseT=undefined;this.penT=undefined;this.dynasty=undefined;this.dynasties=undefined;this.famineAt=undefined;this.raided=undefined;this.refused=undefined;this.navy=undefined;this.cross=undefined;this.edgeFear=undefined;this.watered=undefined;this.cooked=undefined;this.seaSeen=undefined;this.gamesT=undefined;this.gamesN=undefined;this.tour=undefined;this.relT=undefined;this.partings=undefined;this.plagueAt=undefined;this.lost=undefined;this.roamTry=undefined;this.roamFail=undefined;this.digDay=undefined;this.digW=undefined;this.chart=undefined;this.chSeen=undefined;this.desertItems=undefined;this.desertAt=undefined;this.desertCamp=undefined;this.taxRelief=undefined;this.bridgeAt=undefined;this.overlord=undefined;this.penPj=undefined;this.vassalAt=undefined;this.tribute=undefined;this.oreMined=undefined;this.herdStats=undefined;this.herdLost=undefined;this.herdLossAt=undefined;this.geo=undefined;this.yardT=undefined;this.memLeaveT=undefined;this.under=undefined;this.slidT=undefined;this.feud=undefined;this.street=undefined;this.cattle=undefined;this.stockT=undefined;this.pigs=undefined;this.frostAt=undefined;this.beastEv=undefined;this.shipsBuilt=undefined;this.timberT=undefined;this.execAt=undefined;this.seaTrips=undefined;this.seaFish=undefined;this.seaTradeT=undefined;this.bigCatch=undefined;this.colony=undefined;this.watchT=undefined;this.eraAt=undefined;this.yardObj=undefined;this.tolls=undefined;this.expT=undefined;this.voyages=undefined;this.lands=undefined;this.colT=undefined;this.stuck=undefined;this.grazedAt=undefined;this.holyTry=undefined;this.beastAt=undefined;this.rebuildAt=undefined;this.forgot=undefined;this.exps=undefined;this.wayT=undefined;this.explored=undefined;this.prospect=undefined;this.feedT=undefined;this.cols=undefined;this.townAt=undefined;this.kraken=undefined;this.overdue=undefined;this.worksUntil=undefined;this.hoardT=undefined;this.regency=undefined;this.savedAt=undefined;this.timberAt=undefined;this.milkDay=undefined;this.milked=undefined;this.harryT=undefined;this.marketDay=undefined;this.markets=undefined;this.raidLost=undefined;this.seaTrades=undefined;this.seaTo=undefined;this._posts=undefined;this.cruel=undefined;this.brawlT=undefined;this.wonder=undefined;this.siteItems=undefined;this.goldUse=undefined;this.foe=undefined;this.partyT=undefined;this.alarmT=undefined;this.brewed=undefined;this.tamed=undefined;this.tamedSp=undefined;this.slaughtered=undefined;this.tameTries=undefined;this.dug=undefined;this.seaWood=undefined;this.nob=undefined;this.roy=undefined;this.queued=undefined;this.sepT=undefined;this.taken=undefined;this.cameIn=undefined;this.strikeUntil=undefined;this.wallLossAt=undefined;this.pale=undefined;this.paleT=undefined;this.mineDead=undefined;this.classAt=undefined;this.fetchT=undefined;this.bloodOf=undefined;this.usurpedAt=undefined;this.sackT=undefined;this.dogs=undefined;this.pledge=undefined;}}
const STROLL=/^(idle|play|chat|follow|roam|tend|listen|story|rite|ritual|market|sell|teach|watch|pray)$/;   /* who has time to stroll */
const Folk={
  list:[],byId:new Map(),past:new Map(),tribes:new Map(),nid:1,ntid:1,acc:0,sel:0,follow:0,selTribe:0,cells:null,GS:4,stats:null,log:[],

  reset(){this.part=4;this.turn=0;this.bodies=[];this.list=[];this.byId=new Map();this.past=new Map();this.tribes=new Map();this.nid=1;this.ntid=1;this.acc=0;this.sel=0;this.follow=0;this.selTribe=0;
    this.gw=Math.ceil(W.N/this.GS);this.cells=Array.from({length:this.gw*this.gw},()=>[]);this.stats={born:0,died:0,cause:{},hist:[]};this.log=[];this.bands=new Map();this.nbid=1;this.wt=0;this.seed=(+W.cfg.seed||7)*131},
  year(t){return Math.floor((t==null?W.time:t)/YEAR+.125)+1},   /* the year turns at the start of spring */
  when(){return'Year '+this.year()+', '+SEASON_NAMES[seasonAt()]},
  idx(p){return Math.min(W.N-1,Math.max(0,p.y|0))*W.N+Math.min(W.N-1,Math.max(0,p.x|0))},
  adult(p){return p.age>=14},
  /* a name no other people bears or has borne: daughter tongues keep the words of the mother tongue, so the same few features gave the same name again and again */
  properName(L,opts,t){const used=new Set();for(const o of this.tribes.values())if(o!==t)used.add(o.name);for(const o of this.graveyard||[])used.add(o.name);const mix=A=>A.slice().sort(()=>Math.random()-.5),R=mix(opts).concat(mix(['river','hill','tree','stone','lake','deer','wolf','bear','bison','snow','bone','moon','star','storm','spring','fire','sun','red','white','black','strong','swift','high','deep','great','old']));
    let n=null;for(const f of R){n=Lang.tribeName(L,f);if(!used.has(n.name))return n}const c=t&&t.camp?t.camp.name:'';return{name:n.name+' of '+c,meaning:n.meaning}},
  event(t,text,kind){const e={t:W.time,when:this.when(),text,kind:kind||'life'};if(t){t.history.push(e);if(t.history.length>400)t.history.splice(0,t.history.length-400)}
    this.log.push(Object.assign({tribe:t?t.name:''},e));if(this.log.length>300)this.log.shift();DV.emit('historyEvent',t,e)},

  /* ---------- places ---------- */
  ok(x,y){return Eco.walkable(x,y,HUMAN)},
  /* how much there is to live on in the wider country (4 to 16 cells round a place): a green spot in the waste feeds nobody for long */
  wide(x,y){const N=W.N;let f=0,n=0;for(let k=0;k<30;k++){const a=k*2.4,r=4+k*.4,X=(x+Math.cos(a)*r)|0,Y=(y+Math.sin(a)*r)|0;if(X<0||Y<0||X>=N||Y>=N)continue;n++;const j=Y*N+X;f+=W.H[j]<W.sea?.12:Env.F[j]*1.4+Env.B[j]*.35+Env.I[j]*.3+Env.Fc[j]*.3+Env.R[j]*.6}return n?f/n:0},
  siteScore(x,y,self){
    const N=W.N;if(x<2||y<2||x>N-3||y>N-3||!this.ok(x,y))return-99;const i=(y|0)*N+(x|0);if(W.H[i]<W.sea)return-99;if(Eco.Wet&&Eco.Wet[i])return-99;if(Eco.Ac&&Eco.Ac[i]>1)return-99;if(W.Vo[i]>.08)return-99;
    if(W.oases&&W.oases.length){const oz=oasisNear(x,y);if(oz&&oz.d<oz.o.rs+1.3)return-99}   /* not on the oasis pool and its reeds: beside it, among the palms */
    let s=0;const wd=Eco.hwd?Eco.hwd()[i]:Env.Wd[i];if(wd>8)return-60-Math.min(30,wd*.1);s+=wd<=1?1.6:wd<=4?1.1:.3;   /* a camp needs fresh water within reach */                       // fresh water close by
    let food=0,rock=0,coast=0;for(let dy=-5;dy<=5;dy+=1)for(let dx=-5;dx<=5;dx+=1){const xx=(x|0)+dx,yy=(y|0)+dy;if(xx<0||yy<0||xx>=N||yy>=N)continue;const j=yy*N+xx;
      if(W.H[j]<W.sea){if(dx*dx+dy*dy<10)coast=1;continue}food+=Env.F[j]*1.4+Env.B[j]*.35+Env.I[j]*.3+Env.Fc[j]*.3+Env.R[j]*.6;if(Eco.Ac&&Eco.Ac[j]>=2&&dx*dx+dy*dy<=5)rock=1}
    s+=Math.min(2.4,food/14);if(W.veg&&W.veg.cell){let tr=0;for(let dy=-2;dy<=4;dy++)for(let dx=-3;dx<=3;dx++){const a=W.veg.cell[((y|0)+dy)*N+(x|0)+dx];if(a)tr+=a.length}s-=Math.min(1.2,tr*.06)}   /* open ground is easier to camp on */const t=Env.temp(i,true);s-=Math.abs(t-.55)*3+(t<.2?(.2-t)*22:0);   /* nobody chooses to live on the ice */
    if(typeof Relief!=='undefined'&&Relief.on)s-=Math.min(1.8,Relief.occ(x,y)*2.2);   /* not in the dead ground behind a ridge, where the god cannot see them */
    if(HAB[Env.hk[i]]==='desert')s-=2.4;   /* open desert (not an oasis): bands do not settle out in the sand */
    if(W.g3)s+=cl((this.wide(x,y)-.3)*4,-1.2,.8);
    if(rock)s+=.6;if(coast)s+=.35;if(Eco.Ac&&Eco.Ac[i]===1)s+=.15;                            // rock shelter, fishing shore, a little height
    let game=0;Eco.near({x,y},10,b=>{if(PREY[b.spId])game+=PREY[b.spId]});s+=Math.min(1.2,game*.08);
    for(const t2 of this.tribes.values())if(t2!==self){const d=Math.hypot(t2.camp.x-x,t2.camp.y-y);if(d<20)s-=(20-d)*.35+(d<14?(14-d)*.8:0);if(N>=400&&d<40)s-=(40-d)*.06}   /* and in a wide world there is no need to crowd: towns grow */   /* a people keeps its distance from the next village: its fields and woods are taken */
    s+=Settle.siteBonus(x,y,self);                                                          // a free cave or rock shelter
    return s},
  /* the land a people stands on: that of its fire, or (when that ground is broken) of most of those ashore */
  landOf(t,feet){const r=feet?-1:Eco.region(t.camp.x,t.camp.y);if(r>=0||!t.members)return r;const c={};let b=-1;for(const p of this.member(t,p=>!p.ship&&!p.war)){const q=Eco.region(p.x,p.y);if(q>=0&&(c[q]=(c[q]||0)+1)>(c[b]||0))b=q}return b},
  bestSite(cx,cy,r0,r1,self,land){let best=null,bs=-1e9;const rg=land!=null?land:self&&self.camp&&typeof Way!=='undefined'?this.landOf(self):-1;   /* a people looks only at land it can walk to */
    for(let k=0;k<110;k++){const a=Math.random()*6.283,r=r0+Math.random()*(r1-r0),x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r,s=this.siteScore(x,y,self);if(s>bs&&!(rg>=0&&Eco.region(x,y)!==rg)){bs=s;best={x:(x|0)+.5,y:(y|0)+.5,s}}}
    /* nothing fit to live in nearby: look much further before settling for a dry place */
    if(bs<-50)for(let k=0;k<420;k++){const a=Math.random()*6.283,r=r0+Math.random()*Math.max(r1*1.7,46),x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r,s=this.siteScore(x,y,self)-(r>r1?(r-r1)*.02:0);if(s>bs&&!(rg>=0&&Eco.region(x,y)!==rg)){bs=s;best={x:(x|0)+.5,y:(y|0)+.5,s}}}
    return best},
  /* where there is room in the world a new people goes well away from its mother and from everyone else: a town with its streets, fields,
     walls and a palace needs some twenty cells to every side. Only when no such land is left does it settle closer (bestSite) */
  APART:44,
  newLand(t){if(W.N<400)return null;const D=this.APART;let best=null;for(const[a,b]of[[D,72],[34,58]]){for(let k=0;k<3;k++){const s=this.bestSite(t.camp.x,t.camp.y,a,b,t);if(!s||s.s<.4||best&&s.s<=best.s)continue;let ok=1;for(const o of this.tribes.values())if(Math.hypot(o.camp.x-s.x,o.camp.y-s.y)<a*.86){ok=0;break}if(ok&&Way.joined(t.camp.x,t.camp.y,s.x,s.y))best=s}if(best)return best}return null},
  /* people clear the ground where they camp: trees and plants within a few steps of the fire are cut */
  clearCamp(c){const V=W.veg,N=W.N;if(!V||!V.cell)return;const hit=new Set();
    for(let y=Math.max(0,(c.y-3)|0);y<=Math.min(N-1,(c.y+5)|0);y++)for(let x=Math.max(0,(c.x-4)|0);x<=Math.min(N-1,(c.x+4)|0);x++){
      const i=y*N+x;for(const L of[V.cell,V.pcell]){const a=L[i];if(!a)continue;const keep=[];for(const t of a){const dy=t.y-c.y,r=(t.x-c.x)**2/3**2+dy*dy/(dy>0?4.6:2.2)**2,big=!DV.trees[t.d].prop;if(r<1&&(big||r<.45)){t.dead=1;hit.add(V.chunkOf(x,y))}else keep.push(t)}L[i]=keep.length?keep:null}}
    for(const ch of hit){ch.trees=ch.trees.filter(t=>!t.dead);ch.ver++;ch.sorted=false}Settle.crowns(c.x,c.y,2.5)},
  placeName(t,feat){t.places=t.places||new Set();let n='';for(let k=0;k<12;k++){n=Lang.place(t.lang,feat).name;if(!t.places.has(n))break}t.places.add(n);return n},
  feature(x,y){const N=W.N,i=(y|0)*N+(x|0);let water=0,river=0,forest=0,rock=0,snow=0;
    for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const xx=(x|0)+dx,yy=(y|0)+dy;if(xx<0||yy<0||xx>=N||yy>=N)continue;const j=yy*N+xx,h=HAB[Env.hk[j]];
      if(W.H[j]<W.sea)water++;if(Eco.Wet&&Eco.Wet[j])river++;if(h==='forest'||h==='taiga')forest++;if(Eco.Ac&&Eco.Ac[j]>=2)rock++;if(h==='snow'||h==='tundra')snow++}
    if(W.oases&&oasisNear(x,y))return'lake';   /* an oasis pool */
    return river>3?'river':water>14?(water>40?'sea':'lake'):rock>8?'mountain':snow>20?'snow':forest>30?'forest':'grass'},

  /* ---------- tribes ---------- */
  spawnTribe(x,y,size,parent,members,lang){
    /* those who go must be able to walk there (a band sent to an islet across the water starved to the last child on the shore) */
    const go=members&&members[0]&&!members[0].ship?Eco.region(members[0].x,members[0].y):-1,rs=go>=0&&Eco.region(x,y)!==go;
    const site=!rs&&this.siteScore(x,y)>-5?{x:(x|0)+.5,y:(y|0)+.5}:this.bestSite(x,y,0,10,null,go);if(!site||go>=0&&Eco.region(site.x,site.y)!==go||this.siteScore(site.x,site.y)<-50)return null;
    const id=this.ntid++,seed=this.seed+id*7919,feat=this.feature(site.x,site.y);
    const L=Tongue.settle(lang||(parent?Lang.derive(parent.lang,seed):Tongue.at(site.x,site.y,seed)),site.x,site.y,seed);   /* the land gives the speech */
    const temp=Env.temp(Eco.idx({x:site.x,y:site.y}),true);
    const t=Object.assign(new Tribe(),{id,lang:L,color:TRIBE_COLORS[(id-1)%TRIBE_COLORS.length],camp:{x:site.x,y:site.y,since:W.time,name:Lang.place(L,feat==='hill'?'camp':feat).name,feature:feat},
      store:0,members:new Set(),chief:0,shaman:0,founded:W.time,history:[],rulers:[],clans:[],parent:parent?parent.id:0,
      culture:{dress:temp<.32?'fur':temp>.72?'light':'hide',lineage:L.lineage,hereditary:Math.random()<.4},
      stats:{born:0,died:0,kills:{},meat:0,plants:0,fish:0},think:0,lastMove:W.time,splitAt:0,knows:{fire:1,stoneTools:1}});
    const tot={};Eco.near({x:site.x,y:site.y},12,b=>{if(['deer','wolf','bear','bison','boar','hare'].includes(b.sp.kind)||b.spId.includes('bear'))tot[b.spId.includes('bear')?'bear':b.spId]=(tot[b.spId.includes('bear')?'bear':b.spId]||0)+1});
    const totem=Object.keys(tot).sort((a,b)=>tot[b]-tot[a])[0],opts=[feat==='grass'||feat==='hill'?'sun':feat,totem||'stone',['sun','moon','star','storm','fire','spring'][rint(0,5)]];   /* named after the land, a totem animal, or the sky */
    const tn=this.properName(L,opts,t);t.name=tn.name;t.meaning=tn.meaning;
    if(members){const seen=new Set();for(const p of members){const b=this.bands.get(p.band);const c=b&&b.clans.find(c=>c.name===p.clan);if(c&&!seen.has(c.name)){seen.add(c.name);t.clans.push(c)}}}
    while(t.clans.length<3)t.clans.push(Lang.clanName(L));
    this.tribes.set(id,t);this.clearCamp(t.camp);t.places=new Set([t.camp.name]);t.camp.kind='camp';t.res={hides:0,wood:0,thatch:0};
    if(members){for(const p of members){this.join(p,t);p.band=0}}
    else{this.founders(t,size||rint(10,15));t.store=t.members.size*3}
    this.chooseChief(t,true);this.roles(t);
    this.event(t,parent?'The '+t.name+' broke away from the '+parent.name+' and made camp at '+t.camp.name+'.':members?members.filter(p=>p.age>=14).length+' wanderers ('+members.filter(p=>p.age>=14).slice(0,4).map(p=>p.name).join(', ')+(members.length>4?'...':'')+') stayed together, lit a fire at '+t.camp.name+' and became the '+t.name+' ('+t.meaning+').':'The '+t.name+' ('+t.meaning+') gathered around a fire at '+t.camp.name+'.','founding');
    Settle.claim(t);DV.emit('tribeFounded',t);return t},
  founders(t,n){
    const L=t.lang,mk=(sex,age,o)=>this.spawn(t,sex,age,o);
    const elders=[mk('M',rint(55,64)),mk('F',rint(54,62))];this.pair(elders[0],elders[1],true);
    let made=2;while(made<n){
      const a=mk('M',rint(18,42)),b=mk('F',rint(17,38));made+=2;this.pair(a,b,true);
      const kids=Math.min(n-made,rint(0,3));for(let k=0;k<kids;k++){const age=Math.max(0,Math.min(b.age-16,rint(0,13)));const c=mk(Math.random()<.5?'M':'F',age,{mother:b.id,father:a.id,clan:t.culture.lineage==='mother'?b.clan:a.clan});a.kids.push(c.id);b.kids.push(c.id);made++}}
  },
  /* the one who led has gone to live elsewhere: the seat is free, and is filled at the next council (tribeTick) */
  vacate(t){const R=t.rulers&&t.rulers[t.rulers.length-1];if(R&&!R.to)R.to=W.time;t.chief=0},
  join(p,t){const old=this.tribes.get(p.tribe);if(old&&old!==t){old.members.delete(p.id);if(old.chief===p.id)this.vacate(old)}p.tribe=t.id;t.members.add(p.id)},
  spawn(t,sex,age,o={}){
    const L=t?t.lang:this.bands.get(o.band).lang,cx=t?t.camp.x:o.x,cy=t?t.camp.y:o.y;
    /* a place round the fire to stand: never in the river, on a cliff or in the lake beside the camp */
    let sx=cx,sy=cy;for(let k=0;k<16;k++){const a=Math.random()*6.283,r=.6+Math.random()*(k<10?2:1),x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*.7;if(this.ok(x,y)&&!(Eco.Wet&&Eco.Wet[(y|0)*W.N+(x|0)])){sx=x;sy=y;break}}
    const p=Object.assign(new Person(),{id:this.nid++,hum:1,tribe:t?t.id:0,band:o.band||0,sex,age,x:sx,y:sy,tx:0,ty:0,face:Math.random()<.5?1:-1,ph:Math.random()*6.28,anim:0,moving:0,run:0,
      name:Lang.given(L,sex),clan:o.clan||(t?t.clans:this.bands.get(o.band).clans)[rint(0,2)].name,mother:o.mother||0,father:o.father||0,partner:0,kids:[],
      hp:1,hunger:Math.random()*.3,thirst:Math.random()*.3,energy:.7+Math.random()*.3,warmth:1,bleed:0,sick:0,preg:0,carry:0,carryKind:'',
      role:'',state:'idle',stT:0,think:Math.random(),tgt:0,born:W.time-age*YEAR,
      skill:{hunt:cl(.15+Math.random()*.35+(sex==='M'?.1:0)+Math.min(age,30)*.008),gather:cl(.2+Math.random()*.35+(sex==='F'?.1:0)+Math.min(age,30)*.008),fish:cl(.1+Math.random()*.3)},
      trait:{lead:cl(.5+gauss()*.2),spirit:cl(.5+gauss()*.2),brave:cl(.5+gauss()*.2),kind:cl(.5+gauss()*.2)},
      life:[],cool:0,spr:'',sprRole:''});
    this.list.push(p);this.byId.set(p.id,p);if(t)t.members.add(p.id);
    if(o.mother)this.note(p,'Born '+(t?'at '+t.camp.name:'in the wild')+' to '+(this.byId.get(o.mother)?.name||'a mother of the tribe'));else if(t)this.note(p,'One of the founders of the '+t.name);else this.note(p,'Came into the world, a wanderer with no tribe');
    return p},
  note(p,text){p.life.push(this.when()+': '+text);if(p.life.length>40)p.life.splice(1,1)},
  pair(a,b,quiet){for(const[p,q]of[[a,b],[b,a]]){const o=p.partner&&p.partner!==q.id&&this.byId.get(p.partner);if(o&&o.partner===p.id){o.partner=0;this.note(o,'Parted from '+p.name)}}   /* nobody is left bound to one who has another */
    a.partner=b.id;b.partner=a.id;if(!quiet){const t=this.tribes.get(a.tribe);this.note(a,'Became the partner of '+b.name);this.note(b,'Became the partner of '+a.name);
    if(t){this.event(t,a.name+' and '+b.name+' became partners.','family');if(typeof Rites!=='undefined'&&t.faith&&t.faith.cust.rites.includes('wedding')&&!(hourAt()>=21||hourAt()<5.5))Rites.start(t,'wedding',{subj:a.name+' and '+b.name,dance:1,dur:DAY*.12,quiet:1})}}},
  kin(a,b){if(a.mother&&(a.mother===b.mother||a.mother===b.id))return true;if(a.father&&(a.father===b.father||a.father===b.id))return true;if(b.mother===a.id||b.father===a.id)return true;return false},
  member(t,f){const out=[];for(const id of t.members){const p=this.byId.get(id);if(p&&(!f||f(p)))out.push(p)}return out},

  chooseChief(t,quiet,reelect){
    const R=t.rulers[t.rulers.length-1],old=this.byId.get(t.chief)||(R?{id:R.id,name:R.name,mother:R.m,father:R.f}:null);const cands=this.member(t,p=>p.age>=20&&p.age<68&&p.hp>.4);if(!cands.length)return;
    /* the government decides who may rule: an election, the heir of the dynasty, or a claimant (polity.js) */
    let best=typeof Polity!=='undefined'?Polity.choose(t,cands,old):null,bs=-1;if(!best)for(const p of cands){let s=p.trait.lead*1.4+p.skill.hunt*.4+Math.min(1,(p.age-18)/20)*.5-(p.age>58?.4:0);
      if(t.culture.hereditary&&old&&(p.father===old.id||p.mother===old.id))s+=.8;if(s>bs){bs=s;best=p}}
    if(!best)return;
    if(best.id===t.chief){if(best.__how==='re-elected'&&typeof Polity!=='undefined')Polity.crowned(t,best,old,quiet);delete best.__how;return}
    if(t.rulers.length&&!t.rulers[t.rulers.length-1].to)t.rulers[t.rulers.length-1].to=W.time;t.chief=best.id;t.rulers.push({id:best.id,name:best.name,clan:best.clan,from:W.time,to:0,m:best.mother,f:best.father,title:typeof Polity!=='undefined'?Polity.title(t,best):'chief',house:t.dynasty?t.dynasty.name:''});
    /* the reign that ended is remembered by an epithet; the new ruler's character is read (statecraft.js) */
    const ep=typeof Statecraft!=='undefined'?Statecraft.endReign(t,old):null;if(ep&&old&&!quiet)this.event(t,old.name+' will be remembered as '+old.name+' '+ep+'.','leader');if(typeof Statecraft!=='undefined')Statecraft.character(t,best);
    const said=typeof Polity!=='undefined'&&best.__how?Polity.crowned(t,best,old,quiet):null;if(t.dynasty)t.rulers[t.rulers.length-1].house=t.dynasty.name;
    this.note(best,'Became '+Lang.title(t.lang,'chief')+' ('+(typeof Polity!=='undefined'?Polity.title(t,best):'chief')+') of the '+t.name);
    if(!quiet&&typeof Rites!=='undefined'&&t.faith&&t.faith.cust.rites.includes('chief'))Rites.start(t,'chief',{subj:best.name,dur:DAY*.15});
    if(!quiet&&!said)this.event(t,best.name+' of the '+best.clan+' became '+(typeof Polity!=='undefined'?Polity.title(t,best):'chief')+(t.culture.hereditary&&old&&(best.father===old.id||best.mother===old.id)?', succeeding their parent':'')+'.','leader');
  },
  roles(t){
    const ppl=this.member(t);const adults=ppl.filter(p=>p.age>=14&&p.age<55);const s=seasonAt(),camp=t.camp,ci=Eco.idx(camp);
    let game=0;Eco.near({x:camp.x,y:camp.y},14,b=>{if(PREY[b.spId])game+=PREY[b.spId]});
    let plants=0;for(let dy=-7;dy<=7;dy++)for(let dx=-7;dx<=7;dx++){const xx=(camp.x|0)+dx,yy=(camp.y|0)+dy;if(xx<0||yy<0||xx>=W.N||yy>=W.N)continue;const j=yy*W.N+xx;plants+=Env.F[j]*1.4+Env.B[j]*.35+Env.I[j]*.3+Env.R[j]*.8}
    t.local={game,plants:+plants.toFixed(1)};
    const fH=cl(.32+(s===3?.2:0)+(plants<adults.length*1.5?.15:0)-(game<3?.2:0),.15,.7);
    const water=Env.Wd[ci]<=3,coast=typeof Sea!=='undefined'&&Sea.coast(t),nFish=(water||coast)&&adults.length>=4?Math.max(1,Math.round(adults.length*((s===3?.25:.12)+(coast?.05:0))),typeof Shorefolk!=='undefined'?Shorefolk.hands(t,adults.length):0):0;   /* those who live by the sea live off it */
    adults.sort((a,b)=>b.skill.hunt-a.skill.hunt);const nH=adults.length<8?Math.min(Math.round(adults.length*fH),game>8&&plants<adults.length*3?2:1):Math.round(adults.length*fH);   /* a small band can spare only one hunter */
    let shamanSet=false;const sham=typeof Sanctum!=='undefined'?Sanctum.shaman(t,ppl):ppl.filter(p=>p.age>=25&&p.id!==t.chief).sort((a,b)=>b.trait.spirit-a.trait.spirit)[0];   /* an office held for life, handed on to a novice (sanctum.js) */
    if(ppl.length>=8&&sham){t.shaman=sham.id;shamanSet=true}else t.shaman=0;
    let k=0,f=0;
    for(const p of ppl){
      let r;if(p.age<3)r='infant';else if(p.age<14)r='child';else if(p.id===t.shaman)r='shaman';else if(p.age>=55)r='elder';else if(p.id===t.chief)r='chief';else r='';
      if(!r){r=adults.indexOf(p)<nH?'hunter':(f<nFish&&(coast||p.skill.fish>.15||t.shf&&t.shf.sea)?(f++,'fisher'):'gatherer')}
      p.base=r}
    Econ.assign(t,ppl);                                                                     /* professions by the tribe's needs (economy.js) */
  },
  /* the desert tribe's people: the chief (also the elders and shamans of the men), warriors (the hunters), women, archers
     (the women who hunt), the other men, boys and girls - for a tribe whose camp is in or by the desert (a wanderer: where
     he stands), until the medieval ages */
  desertDress(p,t,role,era){if(t&&t.era>=3||typeof CIV_SPRITES==='undefined'||!CIV_SPRITES.desert_chief_m||!Veg.DD)return null;
    const c=t?t.camp:p,i=Math.min(W.N*W.N-1,((c.y|0)*W.N+(c.x|0)));if(!(Veg.DD[i]<=6))return null;
    if(p.age<14)return p.sex==='F'?'desert_girl_f':'desert_boy_m';
    if(role==='shaman'&&CIV_SPRITES.desert_shaman_m)return p.sex==='F'?'desert_shaman_f':'desert_shaman_m';   /* the desert shamans (Phase 3.5) */
    if(p.sex==='F')return role==='hunter'||role==='warrior'?'desert_archer_f':'desert_woman_f';
    return role==='chief'||role==='elder'||role==='shaman'?'desert_chief_m':role==='hunter'||role==='warrior'?'desert_warrior_m':'desert_man_m'},
  /* sprite from the asset registry: era, role, sex and the tribe's dress (cold peoples wear furs) */
  dress(p,t){let role=p.role==='infant'?'child':(p.role==='fisher'||p.role==='wanderer')&&!(t&&t.era>=3)?'gatherer':p.role;let era=t&&t.era>=2&&/^(farmer|herder|woodcutter|builder|toolmaker|potter|miner|smith|scribe)$/.test(role)?2:1;   /* village trades wear village clothes */
    if(t&&t.era>=3){era=Math.min(4,t.era);role=typeof Society!=='undefined'&&Society.dress(p,t,era)||Tech.dressRole(role,era,p.sex)}   /* in the medieval ages everyone dresses as the age does (tech.js) */
    else{if(era===1&&/^(farmer|herder|woodcutter|builder|toolmaker|potter|miner|smith|scribe)$/.test(role))role='gatherer';if(/^(toolmaker|smith|potter)$/.test(role))role='builder';if(role==='scribe')role='shaman'}
    /* the peoples of the desert and its edges (primitive ages) dress as the desert tribe does (tools/deserttribe.py) */
    const ds=this.desertDress(p,t,role,era);
    const key=role+(p.age<14?'c':'')+era+(ds?'d':'');if(p.sprRole===key&&p.spr)return;
    if(ds&&CIV_SPRITES[ds]){p.sprRole=key;p.spr=ds;return}
    p.sprRole=key;p.spr=civArt(role==='chief'&&p.sex==='F'?'chief':role,era,p.sex,t?t.culture.dress:(this.bands.get(p.band)?.dress||'hide'),p.id*7+(t?t.id:p.band))},

  /* ---------- the world clock ---------- */
  update(sd){if(!this.cells||!sd)return;this.acc+=sd;let n=0;if(Warp.on){this.finish();const S=.45;while(this.acc>=S&&n++<8){this.acc-=S;this.step(S)}}
    /* four times in a second everybody weighs what to do: not all in one picture, but a fifth of them at a time, in turn */
    else{const S=.25,Q=S/this.PARTS;while(this.acc>=Q&&n++<8*this.PARTS){this.acc-=Q;this.step(S,this.part=((this.part|0)+1)%this.PARTS)}}
    if(this.acc>1)this.acc=0;this.act(sd)},
  PARTS:5,part:4,
  finish(){while(this.part<this.PARTS-1)this.step(.25,++this.part)},   /* the round that was begun is brought to its end */
  /* one moment of thought (dt: the time since the last one). q: only this part of the people, the first with the common beginning, the
     last with the common end; without it everybody at once */
  step(dt,q){const all=q==null,P=this.PARTS;if(all||!q){
    Eco.camBox();const hr=hourAt(),s=seasonAt(),wx=Env.weather();this.ctx={hr,s,wx,night:hr>=21||hr<5.5,storm:!!wx.shelter};
    for(const c of this.cells)c.length=0;for(const p of this.list){const k=Math.min(this.gw-1,p.y/this.GS|0)*this.gw+Math.min(this.gw-1,p.x/this.GS|0);this.cells[k].push(p)}
    this.wt-=dt;if(this.wt<=0){this.wt=DAY/8;this.wanderers();Settle.decay();Trails.decay()}
    /* the peoples take their councils in turn: in a saved world a hundred of them used to come due in the same moment, for ever after, and
       the picture stood still for most of a second each time. Those who wait are taken in the next step */
    let turn=Math.max(2,Math.ceil(this.tribes.size*dt/(DAY/4)*1.7));this.turn=0;if(!all){this.turn=turn-1;turn=1}for(const t of this.tribes.values()){t.think-=dt;if(t.think<=0&&turn>0){turn--;t.think=DAY/4;this.tribeTick(t)}t.store=Math.max(0,t.store*(1-FOOD_SPOIL*(t.spoil||1)*dt/DAY))}
    this.lodN=(this.lodN||0)+1}
    if(q)this.councils();
    const L=this.list.slice();
    /* distant settlements (Phase 3.8): people well outside the god's view live in coarser steps (every third step,
       with three steps' time), so a world of thousands keeps its pace; those in view, at war or selected, every step */
    const bx=Eco.box,lodN=this.lodN,m=14,far=p=>!p.war&&(Warp.on||Eco.sel!==-p.id&&(p.x<bx[0]-m||p.x>bx[2]+m||p.y<bx[1]-m||p.y>bx[3]+m));
    for(const p of L){if(p.dead||!all&&p.id%P!==q)continue;let pd=dt;
      if(far(p)){p.lodA=(p.lodA||0)+dt;if((lodN+p.id)%3)continue;pd=p.lodA;p.lodA=0}else if(p.lodA){pd+=p.lodA;p.lodA=0}
      this.needs(p,pd);if(p.dead)continue;
      const near=p.x>bx[0]&&p.x<bx[2]&&p.y>bx[1]&&p.y<bx[3];p.think-=pd*(near?1:.45);if(p.think<=0){p.think=near?.6:1.4;this.decide(p)}this.work(p,pd)}
    if(!all&&q<P-1)return;this.spread(dt);this.predators(dt);if(typeof War!=='undefined')War.step(dt);   /* battles (war.js) */
    if(this.list.some(p=>p.dead))this.list=this.list.filter(p=>!p.dead);
    this.samp=(this.samp||0)+dt;if(this.samp>DAY/2){this.samp=0;const by={};for(const t of this.tribes.values())by[t.id]=t.members.size;this.stats.hist.push({t:W.time,n:this.list.length,by});if(this.stats.hist.length>400)this.stats.hist.shift()}
  },
  /* the councils still due, spread over the parts of the round */
  councils(){if(!(this.turn>0))return;let n=Math.ceil(this.turn/(this.PARTS-1));for(const t of this.tribes.values())if(n>0&&t.think<=0){n--;this.turn--;t.think=DAY/4;this.tribeTick(t)}if(n>0)this.turn=0},
  near(p,r,fn){const g=this.GS,x0=Math.max(0,(p.x-r)/g|0),x1=Math.min(this.gw-1,(p.x+r)/g|0),y0=Math.max(0,(p.y-r)/g|0),y1=Math.min(this.gw-1,(p.y+r)/g|0),r2=r*r;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)for(const q of this.cells[y*this.gw+x]){if(q===p||q.dead)continue;const d2=(q.x-p.x)**2+(q.y-p.y)**2;if(d2<r2)fn(q,d2)}},

  /* ---------- body ---------- */
  needs(p,dt){
    const d=dt/DAY,i=this.idx(p),c=this.lctx(i),t=this.tribes.get(p.tribe);
    p.age+=dt/YEAR;p.cool=Math.max(0,p.cool-dt);p.stT+=dt;
    const kid=p.age<14,sleeping=p.state==='sleep';
    if(p.role!=='infant'){p.hunger=Math.min(1,p.hunger+d/1.5*(kid?.7:1)*(p.warmth<.5?1.15:1));p.thirst=Math.min(1,p.thirst+d/1.6*c.wx.thirst*(Env.temp(i)>.8?1.4:1))}
    else{const m=this.byId.get(p.mother);if(!m||m.dead){p.hunger=Math.min(1,p.hunger+d/1.1)}else{p.hunger=m.hunger*.8;p.thirst=m.thirst*.8}}
    p.energy=cl(p.energy+(sleeping?d/.3:-d/1.1*(p.run?1.8:1)));
    /* warmth: the fire, clothing and the weather */
    const temp=Env.temp(i),atFire=t&&(p.x-t.camp.x)**2+(p.y-t.camp.y)**2<11&&CampLife.fire(t)>.1,dressK={fur:.55,hide:.3,light:0}[t?t.culture.dress:(this.bands.get(p.band)?.dress||'hide')]*(t?1:.8);
    const inB=p.inside&&Settle.byId.get(p.inside);
    /* on the road (moving camp, or caught out far from home): the band halts together round a small fire of carried
       embers. Whoever is within reach of companions does not chill below bearable */
    const halt=t&&!inB&&!atFire&&p.warmth<.5&&(t.moving||c.night||p.trip)&&(p.x-t.camp.x)**2+(p.y-t.camp.y)**2>30&&(p.trip||this.count(p,3.2,q=>q.tribe===p.tribe)>=2)||!inB&&!atFire&&p.warmth<.5&&Embers.lit(p,t,c);   /* envoys and scouts carry embers and tents of their own */
    if(inB)p.warmth=Math.min(1,p.warmth+d*5*(SHELTER[inB.kind].warm||.3)*(1-(inB.dmg||0)*.8));else if(atFire)p.warmth=Math.min(1,p.warmth+d*4);else if(halt)p.warmth=Math.min(.5,p.warmth+d*1.5);else if(temp<.32){p.warmth=Math.max(0,p.warmth-d*(.32-temp)*7*(1-dressK)*(c.wx.shelter?1.4:1)*(p.state==='carried'?.35:1)*(t&&t.moving?.4:1))   /* a band on the move travels wrapped up and carries embers for a fire at each halt */   /* a baby carried in its mother's furs keeps her warmth */}else p.warmth=Math.min(1,p.warmth+d*2);
    /* damage and healing */
    let harm=0,cause='';
    if(p.hunger>=1){harm+=d*.28;cause='starvation'}if(p.thirst>=1){harm+=d*.45;cause='thirst'}if(p.warmth<.12){harm+=d*.5;cause='cold'}
    if(p.bleed>0){harm+=p.bleed*dt*.03;p.bleed=Math.max(0,p.bleed-dt*.02);if(!cause)cause=p.hurtBy||'wounds'}
    if(p.sick>0){harm+=d*.12*(p.hunger>.6?1.6:1)*(p.plague?Plague.harm(p):1);p.sick-=d*(t&&this.healer(p,t)?.5:.28)*(t?Culture.healing(t):1);if(p.sick<=0){p.sick=0;if(p.plague)Plague.recover(p);this.note(p,'Recovered from a fever')}if(!cause)cause=p.plague?Plague.cause(p):'fever'}
    if(harm){p.hp-=harm;if(p.hp<=0){this.die(p,cause);return}}
    else if(p.hunger<.6&&p.thirst<.6&&p.warmth>.4)p.hp=Math.min(1,p.hp+d*(sleeping?.5:.25));
    /* sickness: worse when hungry or cold, spreads at the fire */
    if(!p.sick&&Math.random()<d*(.003+(p.hunger>.7?.01:0)+(p.warmth<.4?.01:0)+(p.age>60?.006:0)+(c.storm&&!inB?.008:0))*(p.home?.6:1)*(t?Faith.mod(t,'sick')*(typeof Urban!=='undefined'?Urban.sick(t):1):1)){p.sick=.4+Math.random()*.5;this.note(p,'Fell ill with a fever');if(t)t.stats.fevers=(t.stats.fevers||0)+1}
    if(p.sick&&Math.random()<d*.6)this.near(p,1.6,q=>{if(!q.sick&&Math.random()<.25){q.sick=.3+Math.random()*.4;this.note(q,'Caught a fever from '+p.name)}});
    /* old age (Gompertz-like), childhood risk */
    const yr=p.age/Cosmos.k('lifespan')/(p.chosen?1.25:1),risk=(.006+Math.exp((yr-63)/7)*.05+(yr<5?.02:0))*Ages.mort(t,yr);if(Math.random()<risk*dt/YEAR){this.die(p,yr>50?'old age':'illness');return}
    /* pregnancy */
    if(p.preg>0){p.preg+=dt/(YEAR*.75);if(p.preg>=1)this.birth(p)}
  },
  healer(p,t){const s=this.byId.get(t.shaman);return s&&!s.dead&&(s.x-p.x)**2+(s.y-p.y)**2<9&&Wonders.canHeal(s,t)},   /* a shaman who has never made the pilgrimage cannot heal */
  die(p,cause,killer){
    if(p.dead)return;if(p.plague&&typeof Plague!=='undefined')Plague.died(p,this.tribes.get(p.tribe));p.dead=1;p.state='dead';
    if(typeof PeopleArt!=='undefined'&&PeopleArt.anims[p.spr]&&PeopleArt.anims[p.spr].die&&cause!=='removed by a god'&&cause!=='divine will'){   /* a body that falls and lies a while */
      const ak=/killed by a |gored|predat|mauled/.test(cause)&&!/humans|rival/.test(cause)&&PeopleArt.anims[p.spr].adie?'adie':'die';
      (this.bodies||(this.bodies=[])).push({body:1,hum:1,x:p.x,y:p.y,spr:p.spr,face:p.face,kind:ak,t0:vt,at:W.time,age:p.age,name:p.name});if(this.bodies.length>60)this.bodies.shift()}
    else if(typeof Puppet!=='undefined'&&Puppet.R[p.spr]&&!p.inside&&!p.ship&&!p.fire&&p.x>0&&!/god|divine will|drown|sea|burn|fire|lava|lightning|meteor|swallow/.test(cause)){(this.bodies||(this.bodies=[])).push({body:1,hum:1,pu:1,n:p.id%97,x:p.x,y:p.y,spr:p.spr,face:p.face,kind:'die',t0:vt,at:W.time,age:p.age,name:p.name});if(this.bodies.length>60)this.bodies.shift()}
    const t=this.tribes.get(p.tribe);if(t)t.members.delete(p.id);this.byId.delete(p.id);
    this.stats.died++;this.stats.cause[cause]=(this.stats.cause[cause]||0)+1;
    const part=this.byId.get(p.partner);if(part&&part.partner===p.id){part.partner=0;this.note(part,'Lost their partner '+p.name+' ('+cause+')')}
    this.past.set(p.id,{id:p.id,name:p.name,clan:p.clan,sex:p.sex,age:p.age,cause,at:W.time,when:this.when(),tribe:t?t.name:'',role:p.role,life:p.life,mother:p.mother,father:p.father,kids:p.kids.slice()});
    if(this.past.size>6000)this.past.delete(this.past.keys().next().value);
    if(t){t.stats.died++;Culture.died(p,t);if(typeof Faith!=='undefined')Faith.died(p,t,cause);
      const notable=p.id===t.chief||p.id===t.shaman||p.age<1||cause!=='old age'&&p.age>=14;
      const txt=cause==='old age'?p.name+' died of old age at '+Math.floor(p.age)+'.':/^(killed|gored|put to death|murdered|burned|struck|swallowed|crushed|drowned|trampled|taken by|lost at sea|buried by|eaten|carried off|found|laid to rest|torn|mauled)/.test(cause)?p.name+' was '+cause+'.':
        p.name+' died of '+(cause==='cold'?'the cold':cause)+(p.age<14?' as a child':'')+'.';
      if(notable||t.members.size<30)this.event(t,txt,cause==='old age'?'death':'tragedy');
      if(p.id===t.chief){if(t.rulers.length)t.rulers[t.rulers.length-1].to=W.time;t.chief=0;if(!t.__noChoose)this.chooseChief(t)}
      if(!t.members.size)this.extinct(t)}
    else if(p.age>=14)this.event(null,p.name+', a wanderer, '+(/^(killed|gored|put to death|murdered|burned|struck|swallowed|crushed|drowned|trampled|taken by|lost at sea|buried by|eaten|carried off|found|laid to rest|torn|mauled)/.test(cause)?'was '+cause:'died of '+(cause==='cold'?'the cold':cause))+'.','tragedy');
    if(Eco.sel===-p.id)Eco.sel=0;DV.emit('personDied',p,cause);
  },
  extinct(t){Settle.leave(t);this.event(t,'The last of the '+t.name+' is gone. The fire at '+t.camp.name+' went cold.','collapse');t.gone=W.time;Settle.orphan(t);this.tribes.delete(t.id);this.graveyard=(this.graveyard||[]);this.graveyard.push(t)},
  birth(m){
    const t=this.tribes.get(m.tribe)||null,f=this.byId.get(m.partner)||this.past.get(m.partner);m.preg=0;m.lastBirth=W.time;
    const twins=Math.random()<.02?2:1;
    for(let k=0;k<twins;k++){
      const c=this.spawn(t,Math.random()<.5?'M':'F',0,{mother:m.id,father:f?f.id:0,band:m.band,x:m.x,y:m.y,clan:!t||t.culture.lineage==='mother'||!f?m.clan:f.clan});
      c.x=m.x;c.y=m.y;m.kids.push(c.id);if(f&&f.kids)f.kids.push(c.id);c.role='infant';this.dress(c,t);
      if(t)t.stats.born++;this.stats.born++;this.note(m,'Gave birth to '+c.name);DV.emit('personBorn',c,m);
      if(Math.random()<.025+(m.hunger>.6?.06:0)){this.die(c,'illness');if(t)this.event(t,'The newborn child of '+m.name+' did not survive.','tragedy')}
      else if(t&&t.members.size<40)this.event(t,m.name+(f?' and '+f.name:'')+' welcomed a '+(c.sex==='F'?'daughter':'son')+', '+c.name+'.','birth')}
    if(Math.random()<.012+(m.hunger>.6?.03:0)+(m.age>38?.02:0))this.die(m,'childbirth');
  },

  /* ---------- decisions ---------- */
  /* a deep river on the way: over a footbridge if there is one near the crossing; otherwise the walk ends on this
     bank, and the tribe remembers that people wanted to cross here (enough wishes and they build a bridge,
     Settle.bridgeStart) */
  drinkUp(p,t,i){if(Eco.atWater(i)){this.set(p,'drink');return}
    const wl=Settle.of(t).find(b=>(b.kind==='well'||b.kind==='second_well')&&b.done&&Math.hypot(b.x-p.x,b.y-p.y)<16);if(wl&&Math.hypot(wl.x-p.x,wl.y-p.y)<=Eco.hwd()[i]*(p.age<9||p.thirst>.75?1:1.7)+2){this.set(p,'seekWater',wl.x+.55,wl.y+.15,p.thirst>.85);p.well=1;return}   /* the village well, unless the brook is much nearer (small children set out for a well thirteen steps away past the water and died on the way) */
    const w=Eco.downhill(i,HUMAN);this.set(p,'seekWater',w[0],w[1],p.thirst>.85)},
  bank(p,tx,ty){if(!Eco.Deep)return null;const N=W.N,dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy),n=Math.ceil(d/.3);let lx=p.x,ly=p.y,hit=null;
    if(Eco.Deep[Folk.idx(p)])return null;
    for(let k=1;k<=n;k++){const x=p.x+dx*k/n,y=p.y+dy*k/n,i=(y|0)*N+(x|0);if(Eco.Deep[i]&&!Eco.BR[i]){hit=[x,y];break}lx=x;ly=y}
    if(!hit)return null;
    let br=null,bd=14;if(!(p.noBr>W.time))for(const b of Settle.list)if(b.kind==='bridge'&&b.done){const m=Math.hypot(b.x-hit[0],b.y-hit[1]);if(m<bd){bd=m;br=b}}
    if(br){const[e0,e1]=br.ends,near=Math.hypot(e0[0]-p.x,e0[1]-p.y)<=Math.hypot(e1[0]-p.x,e1[1]-p.y);return{wp:near?[e0.slice(),e1.slice()]:[e1.slice(),e0.slice()]}}
    const t=p.tribe&&this.tribes.get(p.tribe);
    if(t&&Math.hypot(lx-t.camp.x,ly-t.camp.y)<22){const k=(ly|0)*N+(lx|0);t.cross=t.cross||new Map();t.cross.set(k,(t.cross.get(k)||0)+1)}
    /* someone cut off from home on the far bank (or in real need) swims across, slowly */
    p.strand=p.strandAt&&W.time-p.strandAt<DAY*.5?(p.strand||0)+1:1;p.strandAt=W.time;
    if(t&&Math.hypot(tx-t.camp.x,ty-t.camp.y)<5&&(p.strand>=3||p.hunger>.75||p.thirst>.75||Folk.ctx&&Folk.ctx.night)||p.strand>=8){p.swim=W.time+DAY*.3;p.strand=0;return null}
    return{bank:[lx,ly]}},
  lctx(i){const w=Env.weatherAt(i),c=this.ctx;if(w===c.wx)return c;const M=c.by||(c.by=new Map());let o=M.get(w);if(!o){o=Object.assign({},c,{wx:w,storm:!!w.shelter});M.set(w,o)}return o},   /* the day as it is where they stand */
  set(p,st,tx,ty,run){if(tx!=null&&!(typeof tx==='number'&&isFinite(tx)&&isFinite(ty))){if(!this.badAim)console.error('a target that is no place: '+st+' '+tx+' '+ty);this.badAim=(this.badAim||0)+1;tx=p.x;ty=p.y}   /* never let a wrong target into the search for a way: it would search for ever */
    if(tx!=null&&!p.prov&&outJob(p,this.tribes.get(p.tribe),st,tx,ty)&&(tx-p.x)**2+(ty-p.y)**2>49){const t=this.tribes.get(p.tribe);if(t&&t.store>t.members.size*.8&&Math.hypot(p.x-t.camp.x,p.y-t.camp.y)<5){p.prov=Math.min(.7,t.store*.05);t.store-=p.prov;p.skin=.7}}p.goHome=0;p.fortW=0;p.douse=0;p.repB=0;let way=tx!=null&&typeof Way!=='undefined'?Way.plan(p,st,tx,ty):null;   /* a planned way round what lies between (ways.js) */if(tx!=null){const b=way?null:this.bank(p,tx,ty);p.xw=b&&b.wp||null;if(b&&b.bank){tx=b.bank[0];ty=b.bank[1]}if(!p.xw&&typeof Fort!=='undefined'&&st!=='fight'&&st!=='flee'&&!p.war&&!(p.noBr>W.time)){const v=Fort.via(p,tx,ty,way);/* to the gate they walk round what lies between, too: a cliff on the straight line to it held people fast until they died of thirst beside the river */if(v){const e=v[v.length-1];if(typeof Way==='undefined'||Way.clear(p.x,p.y,v[0][0],v[0][1]))p.xw=v;else{const g=Way.spent>32?null:Way.find(p.x,p.y,v[0][0],v[0][1],9000);if(g&&g.length)p.xw=g.concat(v[0][2]?v:v.slice(1));else if(!way)p.xw=v}
      if(p.xw&&way)way=Way.spent>32||Way.clear(e[0],e[1],tx,ty)?null:Way.find(e[0],e[1],tx,ty,30000)}}}
    if(p.state===st&&(tx==null||(p.tx-tx)**2+(p.ty-ty)**2<.3)){p.run=run?1:0;if(way&&!(p.path&&p.path.length))p.path=way;return}   /* already doing it: keep going */
    p.state=st;p.stT=0;p.commit=COMMIT[st]||0;p.inside=0;p.path=way;if(st!=='hunt'){p.stalk=0;p.fledT=0}   /* the creeping walk of a hunt ends with it */if(tx!=null){p.tx=cl(tx,.5,W.N-.5);p.ty=cl(ty,.5,W.N-.5);if(FAR_WORK[st])p.commit+=cl((Math.hypot(p.tx-p.x,p.ty-p.y)-5)*1.5,0,24)}p.run=run?1:0},   /* the way there does not count as work: whoever set out for a far site gave up half way, every day, and nothing far was ever built */
  done(p){p.commit=0;p.think=0},
  decide(p){
    if(p.war)return;   /* in a battle, the war decides (war.js) */
    const t=this.tribes.get(p.tribe);if(!t){this.wander(p);return}const i=this.idx(p),c=this.lctx(i),camp=t.camp,dc=Math.hypot(p.x-camp.x,p.y-camp.y);
    /* people finish what they are doing unless something urgent comes up */
    /* hunger as it will be by the time they are back at the fire: far out, a hungry person turns home in time */
    const hHome=p.hunger+Math.max(0,dc*.03-(p.prov||0)*1.2);   /* not so soon with food in the bag */
    /* far work: food and a skin of water taken along are eaten on the spot; what is left goes back on the pile */
    if(p.prov>0||p.skin>0){if(dc<2&&!outJob(p,t,p.state,p.tx,p.ty)){t.store+=p.prov;p.prov=0;p.skin=0}else if(dc>3){if(p.hunger>.4&&p.prov>0){const k=Math.min(p.prov,p.hunger);p.prov-=k;p.hunger-=k}if(p.thirst>.4&&p.skin>0){const k=Math.min(p.skin,p.thirst);p.skin-=k;p.thirst-=k}}}
    const th0=p.role!=='infant'?this.danger(p):null,urgent=th0&&p.state!=='defend'&&p.state!=='flee'||p.thirst>(p.state==='butcher'?.85:.62)&&p.state!=='seekWater'&&p.state!=='drink'||
      Math.max(p.hunger,hHome)>.85&&t.store>Math.max(.3,t.members.size*.04)&&p.state!=='eat'&&p.state!=='return'&&!(p.state==='idle'&&p.goHome)||p.warmth<.3&&p.age>=3&&p.state!=='warm'&&p.state!=='sleep'&&!p.inside||(c.night||c.storm)&&p.age>=3&&!/^(sleep|idle|return|eat|drink|seekWater|hunt|butcher|haul|defend|flee|migrate|carried|rite|wonder|pilgrim|pray|trade|dig)$/.test(p.state);
    /* caught by the evening far out at the felling place or the rocks: they sleep there and go on in the morning, instead
       of walking home and back again without having done a stroke */
    {const near=th0&&Math.hypot(th0.x-p.x,th0.y-p.y)<5;if(p.state==='sleep'&&p.biv){if(!near&&!c.storm&&c.night&&p.hunger<.75&&p.thirst<.65)return;p.biv=0}
      if(!near&&c.night&&!c.storm&&dc>6&&outJob(p,t,p.state,p.tx,p.ty)&&!(p.carry>0)&&p.hunger<.6&&p.thirst<.52&&Env.temp(i)>.33&&!t.moving&&p.age>=15&&!(p.preg>.5)){this.set(p,'sleep');p.biv=1;return}}
    /* the time for it is up: the drink is drunk and the meal eaten before anything new is decided (the hungry and thirsty began to drink over and over at the well, and died there) */
    if(p.state==='drink'&&p.stT>=1.6||p.state==='eat'&&p.stT>=1.3)this.work(p,0);
    if(p.state==='drink'&&p.stT<1.6&&!(th0&&Math.hypot(th0.x-p.x,th0.y-p.y)<2))return;   /* a drink is finished: hunger used to call them away from the well again and again until they died of thirst beside it */
    if(p.state==='eat'&&p.stT<1.3&&t.store>.05&&!(th0&&Math.hypot(th0.x-p.x,th0.y-p.y)<2))return;
    if(!urgent&&p.stT<(p.commit||0))return;
    /* 1. infants ride with their mother */
    if(p.role==='infant'){const m=this.byId.get(p.mother);if(m){this.set(p,'carried',m.x,m.y)}else{this.set(p,'idle',camp.x,camp.y);if(p.hunger>.4&&t.store>.3){const k=Math.min(t.store,p.hunger);t.store-=k;p.hunger-=k}}return}   /* an orphan is fed by the camp */
    /* 1b. out at the great sanctuary: a work crew, or a pilgrim, living on what they carried (wonders.js); a beast close by comes first */
    if((p.crew||p.pilgrim)&&!(th0&&Math.hypot(th0.x-p.x,th0.y-p.y)<2.5)&&Wonders.decide(p,t,c))return;
    if(p.refuge&&!(th0&&Math.hypot(th0.x-p.x,th0.y-p.y)<2.5)&&Migrate.decide(p,t,c))return;   /* a family fleeing hunger (roads.js) */
    if(p.away&&p.sol&&!(th0&&Math.hypot(th0.x-p.x,th0.y-p.y)<2.5)&&Military.duty(p,t,c))return;   /* a soldier on watch at a pass (military.js) */
    if(p.trip&&!(th0&&Math.hypot(th0.x-p.x,th0.y-p.y)<2.5)&&Journey.decide(p,t,c))return;   /* an explorer, an envoy, or someone leaving for good (explore.js) */
    if(p.trade&&!(th0&&Math.hypot(th0.x-p.x,th0.y-p.y)<2.5)&&Trade.decide(p,t,c))return;   /* a trader on the road to a neighbour (trade.js) */
    /* 2. a starving person eats first, unless a beast is right on top of them; but water first when thirst is the worse
       of the two (it kills sooner), and always at the water's edge */
    const thD=th0?Math.hypot(th0.x-p.x,th0.y-p.y):99;
    if(p.age>=3&&thD>1.3&&(p.thirst>.3&&Eco.atWater(i)||p.thirst>.55&&p.thirst>=p.hunger)){this.drinkUp(p,t,i);return}
    if(Math.max(p.hunger,hHome)>.8&&thD>1.3&&p.age>=3){if(p.carry>0&&p.hunger>.5){const k=Math.min(p.carry,p.hunger);p.carry-=k;p.hunger-=k;if(p.carry<.05)p.carry=0}
      else if(t.store>.3&&(typeof Society==='undefined'||Society.eats(p,t))){if(dc<1.8||p.hunger>.5&&(t.moving&&dc<30||dc<7.5&&p.state==='idle'&&p.goHome&&!p.moving)){this.set(p,'eat');return}   /* on the move the band eats from the food it carries; at the edge of camp, blocked by the huts, food is passed out */if(p.state==='idle'&&p.goHome&&p.moving&&p.stT<30)return;this.set(p,'idle',camp.x+(Math.random()-.5),camp.y+(Math.random()-.5)*.6,1);p.goHome=1;p.commit=0;return}}
    /* 2b. the store is empty: nobody sits down by the fire to starve. Everyone who can walk looks for something to eat
       around where they stand (berries, roots, leaves, shellfish), eats it there, and carries home what is left over */
    if(p.hunger>.5&&p.age>=5&&thD>1.6&&(t.store<=Math.max(.3,t.members.size*.04)||typeof Society!=='undefined'&&!Society.eats(p,t))&&p.thirst<.62&&!(c.night&&p.hunger<.8)&&!(p.war||p.trade||p.crew||p.pilgrim||p.refuge)){
      if(p.state==='gather'&&p.desp&&p.stT<45)return;if(this.forage(p,t))return}
    const th=thD<(p.age>=16&&p.role!=='elder'?1.6:3)||th0&&th0.tgtP===p.id?th0:null;
    if(th&&th.state==='bluff'){const dx=p.x-th.x,dy=p.y-th.y,d=Math.hypot(dx,dy)||1;this.drop(p);this.set(p,'flee',p.x+dx/d*5,p.y+dy/d*5,p.age<14?1:0);return}   /* it warns: step back, slowly */
    if(th){const allies=this.count(p,3,q=>q.age>=16&&q.role!=='elder'&&q.hp>.4);
      if(p.age>=16&&p.role!=='elder'&&p.hp>.45&&(allies>=1||th.hp<.5||p.trait.brave>.75)){this.set(p,'defend',th.x,th.y,1);p.tgt=th.id;return}
      const dx=p.x-th.x,dy=p.y-th.y,d=Math.hypot(dx,dy)||1;const tx=dc>3?camp.x:p.x+dx/d*5,ty=dc>3?camp.y:p.y+dy/d*5;this.drop(p);this.set(p,'flee',tx,ty,1);return}
    /* 3. thirst */
    if((p.thirst>.45||p.thirst>.2&&Eco.atWater(i))&&p.age>=3){this.drinkUp(p,t,i);return}
    /* 3b. cold: a chilled person goes in to warm up, into their house or to the fire, before going back to work
       (people did not work themselves to death in the snow) */
    if(p.age>=9&&CampLife.fire(t)<=.35&&dc<18&&!c.storm&&p.hp>.25&&p.state!=='sticks'&&!(p.carry>0)&&CampLife.busy(t,'sticks')<3&&(p.warmth<.7||Env.temp(i)<.32)){const s=CampLife.sticks(t);if(s){this.set(p,'sticks',s[0],s[1]);return}}   /* the fire is dying in the cold: wood before anything else */
    if(p.age>=3&&p.warmth<.38&&!p.inside&&p.state!=='warm'&&Env.temp(i)<.32){const hb=p.home&&Settle.byId.get(p.home);
      if(hb&&hb.done&&Math.hypot(hb.x-camp.x,hb.y-camp.y)<14){const d=Settle.door(hb);this.set(p,'warm',d[0],d[1]);p.warmIn=hb.id;return}
      if(CampLife.fire(t)>.1||dc>3){const a=Math.random()*6.283;this.set(p,'warm',camp.x+Math.cos(a)*1.3,camp.y+Math.sin(a)*.8);p.warmIn=0;return}}
    /* 4. carrying food home comes first */
    if(p.carry>0&&p.state!=='return'&&(p.carry>=1.4||p.carryKind!=='plants'||c.hr>=19||p.hunger>.6)){this.set(p,'return',camp.x+(Math.random()-.5)*1.2,camp.y+(Math.random()-.5)*.8);return}
    if(p.state==='return'&&dc>1.6)return;
    /* 5. eat from the shared store */
    if(p.hunger>.5&&t.store>.3&&(typeof Society==='undefined'||Society.eats(p,t))){if(dc<1.8){this.set(p,'eat');return}this.set(p,'idle',camp.x+(Math.random()-.5)*1.5,camp.y+(Math.random()-.5));return}
    /* 6. night, storms, exhaustion: back to the fire and sleep */
    /* 5b. a ceremony of the tribe: everyone near comes (faith.js) */
    if(t.rite&&p.age>=3&&!(c.night&&p.energy<.35&&p.id!==t.rite.by&&!/^(shaman|chief)$/.test(p.role))&&Rites.join(p,t,c))return;   /* the worn out go to bed, the feast goes on without them */
    if(c.night&&p.energy>.3&&CampLife.watch(p,t))return;                                    /* a night watch by the fire */
    if(p.sol&&!c.night&&!(p.carry>0)&&Military.fall(p,t,c))return;                            /* the horn: a muster day (military.js) */
    if((!c.night||p.energy<.3)&&!c.storm&&p.energy<(c.night?.3:.15)&&p.warmth>.55&&Env.temp(i)>.3&&!(p.carry>0)){   /* dead tired at night too: the long way home used to take the whole night, and they never slept */
      const hb0=p.home&&Settle.byId.get(p.home),hd=hb0&&hb0.done?Settle.door(hb0):[camp.x,camp.y];
      if(Math.hypot(hd[0]-p.x,hd[1]-p.y)>(c.night?6:3)){this.set(p,'sleep');return}}   /* worn out by day, far from home: a nap where they are */
    /* a bed that cannot be reached (somebody lies there, a wall, the far side of a ditch): after some three hours of trying they lie down where they are */
    if(p.rough){if(p.state==='sleep'&&p.energy<.85&&!c.storm&&(p.warmth>.4||Env.temp(i)>.3))return;p.rough=0}
    const bed=c.night||c.hr>=19.6&&p.energy<.42;   /* the tired go to bed with the sun */
    if((bed||p.energy<.15)&&p.energy<.6&&!c.storm&&p.age>=3&&(p.warmth>.45||Env.temp(i)>.3)&&!(p.carry>0)){if(!p.bedT||W.time-p.bedT>DAY*.5)p.bedT=W.time;else if(W.time-p.bedT>(p.energy<.35?2.2:4)){this.set(p,'sleep');p.rough=1;p.bedT=0;return}}
    if(bed||p.energy<.15||(c.storm&&p.age>=3)){const hb=p.home&&Settle.byId.get(p.home),sp=hb&&hb.done?Settle.door(hb):this.sleepSpot(p,t);if((p.x-sp[0])**2+(p.y-sp[1])**2>(hb&&hb.done?1:c.storm?.6:4.5)){this.set(p,'idle',sp[0],sp[1],c.storm);p.goSleep=1;return}   /* where many sleep round one fire, near enough is near enough: they shoved each other about half the night */
      this.set(p,bed||p.energy<.15?'sleep':'idle');p.bedT=0;if(hb&&hb.done)p.inside=hb.id;return}
    if(p.state==='sleep'&&p.energy<.85&&c.hr<7)return;
    /* 7. tribe moving */
    if(t.moving&&dc>2.5&&!(t.store<1&&p.hunger>.55&&p.age>=12)){this.set(p,'migrate',camp.x+(Math.random()-.5)*2,camp.y+(Math.random()-.5)*1.4);return}
    /* 8. children */
    if(p.age<14){if(CampLife.child(p,t))return;
      /* from ten on they work beside the grown-ups by day when there are many mouths and little in the store */
      if(p.age>=10&&c.hr>=8&&c.hr<17&&t.store<t.members.size*3.5&&p.hp>.5){this.goGather(p,t,9);p.commit=30;return}const m=this.byId.get(p.mother)||this.byId.get(p.father);
      if(p.age>=8&&m&&m.state==='gather'&&Math.random()<.5){this.set(p,'gather',m.x+(Math.random()-.5)*1.5,m.y+(Math.random()-.5));p.tgt=0;return}
      if(m&&Math.hypot(m.x-camp.x,m.y-camp.y)>8&&Math.random()<.4){this.set(p,'follow',m.x+(Math.random()-.5),m.y+(Math.random()-.5)*.6);return}
      const a=Math.random()*6.283,r=1+Math.random()*2.5;this.set(p,'play',camp.x+Math.cos(a)*r,camp.y+Math.sin(a)*r*.7,Math.random()<.4);return}
    /* 9. the sick rest by the fire (but not while they are starving next to an empty store) */
    if((p.sick>.2||p.hp<.35)&&!(p.hunger>.7&&t.store<=.3)){const sp=this.sleepSpot(p,t);this.set(p,'idle',sp[0],sp[1]);return}
    const dusk0=c.hr>=19.5;
    /* 9a. the ripe grain and the days of sowing do not wait for talk, building or water-carrying */
    if(p.role==='farmer'&&c.hr<19.5&&!p.brk&&!(p.carry>0)&&p.preg<.7&&Farm.now(p,t))return;
    if(p.role==='fisher'&&typeof Shorefolk!=='undefined'&&Shorefolk.morning(p,t,c))return;   /* those who live by the sea (shorefolk.js) */
    if(t.craftPj&&!dusk0&&t.craftCrew&&t.craftCrew.includes(p.id)&&!(p.carry>0)&&!p.brk&&Math.random()<.75&&Mining.build(p,t))return;   /* those set apart for the kiln or the forge go to it first */
    /* ore, wood and no tools: the smith's day begins at the forge, not on somebody's roof (villages with a smithy and a heap of ore had not one bar of metal in fifty years) */
    if(p.role==='smith'&&!dusk0&&!(p.carry>0)&&!p.brk&&((t.res.ore||0)>=2||(t.res.metal||0)>=.5)&&(t.res.tools||0)<Econ.workers(t)&&Math.random()<.7&&Tech.job(p,t))return;
    /* no wood, no tools: then the woodcutter and the toolmaker go to their own work first, before roofs, walls, errands and market days
       (in old worlds a hundred woodcutters brought in the wood of three, and nobody had an axe or a house) */
    if((p.role==='woodcutter'&&(t.res.wood||0)<12||p.role==='toolmaker'&&(t.res.tools||0)<Econ.workers(t)*.7)&&c.hr>=6&&!dusk0&&!(p.carry>0)&&!p.brk&&!p.away&&p.preg<.7&&Math.random()<.8&&Econ.job(p,t))return;
    /* people without a roof: those chosen to build go to the house before the drill, the market and the feast */
    if(t.builders&&t.builders.has(p.id)&&(t.homeless||0)>2&&!dusk0&&c.hr>=6&&!(p.carry>0)&&!p.brk&&!p.away&&p.preg<.7&&p.role!=='farmer'&&Math.random()<.8){const b=Settle.byId.get(t.project);if(b&&!b.done&&SHELTER[b.kind]&&SHELTER[b.kind].cat==='shelter'&&Settle.job(p,t))return}
    /* 9b. what moves the heart: mourning, a quarrel, a friend (psyche.js) */
    if(Psyche.decide(p,t,c))return;
    /* 10. work */
    const dusk=c.hr>=19.5;
    if(p.role==='shaman'&&Wonders.goPilgrim(p,t,c))return;   /* the moon's pilgrimage, or the fallen star (wonders.js) */
    if(p.role==='shaman'&&(dusk||t.members.size>6&&Math.random()<.25)){
      const sick=this.member(t,q=>q.sick>0&&!q.dead)[0];if(sick&&Math.random()<.6&&Wonders.canHeal(p,t)){this.set(p,'heal',sick.x+.6,sick.y);return}
      if(dusk&&dc<9){const rs=Culture.ritualSpot(t);this.set(p,'ritual',rs?rs[0]:camp.x+.9,rs?rs[1]:camp.y-.3);t.rituals=(t.rituals||0)+.25;return}}
    if(p.role==='elder'){if(CampLife.elder(p,t))return;const r=Math.random();if(r<.35){this.set(p,'tend',camp.x+(Math.random()-.5)*.8,camp.y+.6);return}
      if(r<.6){const kid=this.member(t,q=>q.role==='child'&&Math.hypot(q.x-camp.x,q.y-camp.y)<4)[0];if(kid){this.set(p,'teach',kid.x+.7,kid.y);p.tgt=kid.id;return}}
      if(p.age<68&&!dusk){this.goGather(p,t,4);return}this.set(p,'idle',camp.x+(Math.random()-.5)*2,camp.y+(Math.random()-.5)*1.4);return}
    if(dusk&&dc>3){this.set(p,'idle',camp.x+(Math.random()-.5)*2,camp.y+(Math.random()-.5)*1.4);return}
    if(dusk){if(p.age>=35&&CampLife.elder(p,t))return;if(Math.random()<.5){const q=this.closest(p,3,q=>q.age>=10&&q.state!=='sleep');if(q){this.set(p,'chat',q.x+(q.x<p.x?.7:-.7),q.y);p.tgt=q.id;return}}this.set(p,'idle');return}
    if(p.sol&&!dusk&&!(p.carry>0)&&Military.job(p,t,c))return;                             /* drill, guard, patrol, the making of arms (military.js) */
    if(p.pregTired=p.preg>.7){this.goGather(p,t,3);return}
    /* a carcass waiting to be carried home */
    if(t.carcass&&(p.role==='gatherer'||p.role==='hunter'||p.role==='chief')&&Math.random()<.6){const cc=Eco.corpses.find(k=>k.id===t.carcass);if(cc&&cc.meat>.08&&Math.hypot(cc.x-p.x,cc.y-p.y)<20){this.set(p,'haul',cc.x,cc.y);p.tgt=cc.id;return}t.carcass=0}
    if(!dusk&&CampLife.chore(p,t))return;                                                /* water, firewood, cooking */
    if((t.yard||t.mil&&t.mil.pj)&&!dusk&&Sea.job(p,t))return;                                                /* the shipwrights (sea.js) */
    if(typeof Town!=='undefined'&&Town.market(p,t,c))return;                              /* market day on the square (town.js) */
    if(t.holy&&!dusk&&Sanctum.job(p,t,c))return;                                          /* the holy ground: service, offerings, the works of the faithful (sanctum.js) */
    if(t.craftPj&&!dusk&&Mining.build(p,t))return;                                        /* the kiln, the smithy, the mill: built beside the houses (mining.js) */
    if(t.urb&&t.urb.own&&t.urb.own.length&&!(p.role==='farmer'&&(Farm.sowing(t)||seasonAt()===2))&&!(t.builders&&t.builders.has(p.id))&&!/^(smith|toolmaker)$/.test(p.role)&&Math.random()<.6&&Urban.job(p,t))return;   /* a family builds its own house (urban.js) */
    if(t.builders&&t.builders.has(p.id)&&!(p.role==='farmer'&&Settle.of(t).some(f=>f.kind==='field'&&f.done&&(f.stage==='ripe'||Farm.sowing(t)&&f.stage!=='growing'&&(t.res.seed||0)>=.4)))&&Settle.job(p,t))return;   /* the chosen builders (settlement.js) */                        /* building the camp */
    if(Econ.job(p,t))return;                                                             /* farmers, herders, woodcutters, toolmakers */
    if(p.role==='hunter'||p.role==='chief'){this.goHunt(p,t);return}
    if(p.role==='fisher'){const w=this.shore(p,t);if(w){this.set(p,'fish',w[0],w[1]);return}}
    this.goGather(p,t,12);
  },
  count(p,r,f){let n=0;this.near(p,r,q=>{if(f(q))n++});return n},
  closest(p,r,f){let b=null,bd=1e9;this.near(p,r,(q,d2)=>{if(d2<bd&&f(q)){bd=d2;b=q}});return b},
  drop(p){if(p.carry>0){const t=this.tribes.get(p.tribe);p.carry*=.6}},
  sleepSpot(p,t){const k=[...t.members].indexOf(p.id);let r=0,m=9,i=k;while(i>=m&&r<4){i-=m;r++;m=9+r*5}   /* rings round the fire, each with room for its sleepers */
    const a=i/m*6.283+t.id+r*.35,d=1.35+r*.72,N=W.N;let x=t.camp.x+Math.cos(a)*d,y=t.camp.y+Math.sin(a)*d*.8;
    /* nobody lays a hide in a stream or in the sea: turn round the fire, then farther out, to the first dry place */
    const wet=(x,y)=>{const j=(y|0)*N+(x|0);return x<1||y<1||x>=N-1||y>=N-1||W.H[j]<W.sea||Eco.Wet&&Eco.Wet[j]};const bad=(x,y)=>wet(x,y)||wet(x-.45,y)||wet(x+.45,y)||wet(x,y-.45)||wet(x,y+.45);if(bad(x,y))out:for(const g of[0,.7,1.4])for(const o of[.3,-.3,.65,-.65,1.05,-1.05,1.6,-1.6,2.3,-2.3,3.1]){const X=t.camp.x+Math.cos(a+o)*(d+g),Y=t.camp.y+Math.sin(a+o)*(d+g)*.8;if(!bad(X,Y)){x=X;y=Y;break out}}
    return[x,y]},
  /* nobody stands inside another: people at rest shuffle apart until each has their own place */
  STILL:/^(idle|chat|tend|listen|story|warm|teach|eat|heal|cook|watch)$/,
  spread(dt){const B=Eco.box;if(!B)return;for(const p of this.list){if(p.dead||p.inside||p.moving||!p.tribe||p.goSleep||p.goHome||p.x<B[0]||p.x>B[2]||p.y<B[1]||p.y>B[3]||!(this.STILL.test(p.state)||p.state==='sleep'))continue;let fx=0,fy=0,n=0;const R=p.state==='sleep'?.72:.92;
      this.near(p,R,(q,d2)=>{if(q.inside||q.state==='carried'||q.moving)return;const d=Math.sqrt(d2);let ux,uy;if(d<.02){const a=(p.id*2.399+q.id)%6.283;ux=Math.cos(a);uy=Math.sin(a)}else{ux=(p.x-q.x)/d;uy=(p.y-q.y)/d}const f=(R-d)/R;fx+=ux*f;fy+=uy*f;n++});
      if(!n)continue;const l=Math.hypot(fx,fy);if(l<.04)continue;const s=Math.min(.24,l*.3),nx=p.x+fx/l*s,ny=p.y+fy/l*s;if(!Eco.walkable(nx,ny,HUMAN)||(Eco.Wet&&Eco.Wet[(ny|0)*W.N+(nx|0)]))continue;
      if((nx-p.x)*(p.tx-p.x)+(ny-p.y)*(p.ty-p.y)>=0||(p.tx-p.x)**2+(p.ty-p.y)**2<4){p.x=nx;p.y=ny;p.tx=nx;p.ty=ny}}},
  /* danger, fear and attacks between people and animals: src/sim/encounters.js */
  shore(p,t){const N=W.N;let best=null,bd=1e9;for(let k=0;k<20;k++){const x=t.camp.x+(Math.random()-.5)*14,y=t.camp.y+(Math.random()-.5)*10,i=(y|0)*N+(x|0);
    if(i<0||i>=N*N||!this.ok(x,y)||(Eco.Wet&&Eco.Wet[i]))continue;if(!Eco.atWater(i))continue;const d=(x-t.camp.x)**2+(y-t.camp.y)**2;if(d<bd){bd=d;best=[x,y]}}return best},
  /* food for a starving person: what the land around them bears, nearest first; the shore if there is one */
  forage(p,t){const N=W.N;let best=null,bs=.05;const far=p.hp<.4?7:p.age<14?8:15,G=p.trip&&t&&(p.trip.stage==='back'?t.camp:p.trip),gd=G?Math.hypot(G.x-p.x,G.y-p.y):0;   /* a traveller looks for food along the way, not back where they came from */
    for(let k=0;k<46;k++){const a=Math.random()*6.283,d=Math.sqrt(Math.random())*(k<20?far*.5:far),x=p.x+Math.cos(a)*d,y=p.y+Math.sin(a)*d;if(!this.ok(x,y))continue;const i=(y|0)*N+(x|0);if(Eco.Wet&&Eco.Wet[i])continue;
      const s=Env.F[i]*1.4+Env.B[i]*.35+Env.I[i]*.3+Env.R[i]*.8-d*.012-(G?(Math.hypot(G.x-x,G.y-y)-gd)*.035:0);if(s>bs&&Eco.region(x,y)===Eco.region(p.x,p.y)){bs=s;best=[x,y]}}
    if(p.age>=12&&(!best||bs<.18)){for(let k=0;k<16;k++){const a=Math.random()*6.283,d=1+Math.random()*9,x=p.x+Math.cos(a)*d,y=p.y+Math.sin(a)*d,i=(y|0)*N+(x|0);if(x<1||y<1||x>N-2||y>N-2||!this.ok(x,y)||Eco.Wet&&Eco.Wet[i]||!Eco.atWater(i))continue;this.set(p,'fish',x,y);return true}}
    if(!best)return false;this.set(p,'gather',best[0],best[1]);p.desp=1;return true},
  goGather(p,t,R){
    if(Math.hypot(p.x-t.camp.x,p.y-t.camp.y)>R+6&&this.forage(p,t))return;   /* far from the camp (on the move, cut off): the land right here */
    const N=W.N;let best=null,bs=-1;if(R>=12&&t.supply!=null&&t.supply<.9)R=15;   /* when too little comes in, they range further */
    for(let k=0;k<24;k++){const x=t.camp.x+(Math.random()-.5)*2*R,y=t.camp.y+(Math.random()-.5)*2*R*.8;if(!this.ok(x,y))continue;const i=(y|0)*N+(x|0);if(Eco.Wet&&Eco.Wet[i])continue;
      const v=Env.F[i]*1.4+Env.B[i]*.35+Env.I[i]*.3+Env.R[i]*.8,s=v-Math.hypot(x-p.x,y-p.y)*.012;if(s>bs){bs=s;best=[x,y]}}
    if(!best||bs<.03){if(t.carcass)return;if(p.age>=16&&p.role!=='elder'&&Math.random()<.5){this.goHunt(p,t);return}this.set(p,'idle',t.camp.x+(Math.random()-.5)*2,t.camp.y+(Math.random()-.5)*1.4);return}
    this.set(p,'gather',best[0],best[1]);p.desp=0;Settle.mark(t,'gather',best[0],best[1])},
  /* is this animal fair game for this hunter? Not a herd animal of any tribe (nor, for herders, the young and the
     females of a domestic kind), on land the hunter can walk to (not across a deep river or on another island), and not
     one the tribe lost track of a little while ago (else the same rabbit is chased, lost and chased again all day). */
  fair(p,t,b){if(b.dead||b.ani!==1||b.owner)return false;if(t&&typeof Faith!=='undefined'&&(Faith.spares(t,b)||Faith.mod(t,'spareYoung')&&(Eco.juv(b)||b.sex==='F'&&b.kids&&b.kids.length)))return false;   /* a sacred animal; the kin of the beasts spare the young and the mothers */if(b.cls==='domestic'&&t&&t.knows&&t.knows.herding&&(Eco.juv(b)||b.sex==='F'))return false;
    const L=t?t.lost:p.lost;if(L&&L.get(b.id)>W.time)return false;const rg=Eco.region(b.x,b.y);return rg<0?false:rg===Eco.region(p.x,p.y)},
  /* a hunt that came to nothing: the prey is let go for a while, and the party breaks up with it */
  giveUp(p,t,b,why){const L=t?(t.lost||(t.lost=new Map())):(p.lost||(p.lost=new Map()));L.set(b.id,W.time+DAY*(why==='fled'?.35:.6));if(L.size>40)for(const[k,v]of L)if(v<W.time)L.delete(k);
    if(t&&t.hunt&&t.hunt.tgt===b.id)t.hunt=null;if(t)this.set(p,'idle',t.camp.x,t.camp.y);else this.set(p,'idle');p.think=1;p.huntT=0;p.fledT=0},
  goHunt(p,t){
    /* join an ongoing party first */
    const hb=t.hunt&&Eco.byId.get(t.hunt.tgt);
    if(hb&&W.time<t.hunt.until&&Math.hypot(hb.x-p.x,hb.y-p.y)<16&&this.fair(p,t,hb)){this.set(p,'hunt',hb.x,hb.y);p.tgt=hb.id;p.huntT=0;return}   /* a fresh start for the one who joins */
    let best=null,bs=0;
    Eco.near(p,HUMAN.vision+2,(b,d2)=>{const w=PREY[b.spId];if(!w||!this.fair(p,t,b))return;   /* herders spare the young and the females */
      const big=b.sp.mass>6;if(big&&this.count(p,10,q=>q.role==='hunter'||q.role==='chief')<2)return;      // bison only as a party
      const s=w*(b.hp<.6?1.6:1)*(Eco.juv(b)?.6:1)/(1+Math.sqrt(d2)*.12);if(s>bs){bs=s;best=b}});
    if(best){t.hunt={tgt:best.id,until:W.time+DAY*1.2,by:p.id};this.set(p,'hunt',best.x,best.y);p.tgt=best.id;p.huntT=0;
      /* big or dangerous game: call up the other hunters close by, so it is taken by a party and surrounded */
      if(best.sp.mass>3.5||best.sp.aggr>.5){let n=0;for(const q of this.member(t,q=>q!==p&&(q.role==='hunter'||q.role==='chief')&&q.age>=15&&q.hp>.6&&q.hunger<.8&&(q.state==='idle'||q.state==='scout'||q.state==='gather')&&Math.hypot(q.x-p.x,q.y-p.y)<20&&Eco.region(q.x,q.y)===Eco.region(best.x,best.y))){   /* not one carrying food home */
        this.set(q,'hunt',best.x,best.y);q.tgt=best.id;q.huntT=0;if(++n>=(best.sp.mass>6?3:2))break}}
      return}
    /* nothing in sight: search the hunting grounds, remembering where the last kill was */
    const h=t.huntSpot&&Math.random()<.6?t.huntSpot:null;const a=Math.random()*6.283,r=6+Math.random()*10;
    const x=h?h[0]+(Math.random()-.5)*6:t.camp.x+Math.cos(a)*r,y=h?h[1]+(Math.random()-.5)*5:t.camp.y+Math.sin(a)*r*.8;
    if(this.ok(x,y))this.set(p,'scout',x,y);else this.set(p,'idle',t.camp.x,t.camp.y)},

  /* ---------- doing things (logic step) ---------- */
  arrived(p,r){return(p.x-p.tx)**2+(p.y-p.ty)**2<(r||.35)**2},
  work(p,dt){
    const t=this.tribes.get(p.tribe)||null;const st=p.state,i=this.idx(p);
    switch(st){
      case'carried':{const m=this.byId.get(p.mother);if(m){p.x=m.x-.09*m.face;p.y=m.y+.09*m.face+.02;p.face=m.face}else this.done(p);break}
      case'drink':if(p.stT>1.5){p.thirst=0;this.done(p);p.state='idle'}break;
      case'seekWater':if(p.thirst>.8&&p.stT>16&&!p.well&&!(p.wtAt>W.time-20)){p.wtAt=W.time;const o=WarCamp.water(p.x,p.y,14);if(o&&Eco.region(o[0],o[1])===Eco.region(p.x,p.y)){this.set(p,'seekWater',o[0],o[1],1);const P=this.path(p,o[0],o[1]);if(P&&P.length)p.path=P;break}}   /* the way down leads nowhere: round to the nearest bank */
        if(p.well&&this.arrived(p,.6)){p.well=0;this.set(p,'drink');break}if(this.arrived(p,.6)||Eco.atWater(i)&&p.stT>.5){if(Eco.atWater(i)){this.set(p,'drink')}else{p.thirst=Math.max(0,p.thirst-.2);this.done(p)}}break;
      case'eat':if(!t){this.done(p);break}if(p.stT>1.2){const take=Math.min(t.store,p.hunger);t.store-=take;p.hunger-=take;this.done(p);p.state='idle'}break;
      case'return':if(!t){p.hunger=Math.max(0,p.hunger-p.carry);p.carry=0;this.done(p);break}if(this.arrived(p,.7)&&CampLife.deliver(p,t)){this.done(p);p.state='idle'}else if(this.arrived(p,.7)&&GOODS[p.carryKind]){Settle.deliver(p,t);this.done(p);p.state='idle'}else if(this.arrived(p,.7)){if(p.carryKind==='plants'&&(seasonAt()===1||seasonAt()===2)){const sd=Math.min(p.carry*.07,Math.max(0,6-Econ.res(t).seed));t.res.seed+=sd;Econ.flow(t,'seed',sd)}   /* wild grain among the gathered food */
        t.store+=p.carry;Econ.flow(t,'food',p.carry);if(typeof Shorefolk!=='undefined'&&!Shorefolk.off)Shorefolk.count(t,p.carry,p.carryKind==='fish'&&Shorefolk.by(t)?'shore':0);t.inflow=(t.inflow||0)+p.carry;t.stats[p.carryKind==='meat'?'meat':p.carryKind==='fish'?'fish':'plants']+=p.carry;p.carry=0;p.carryKind='';this.done(p);p.state='idle'}break;
      case'gather':if(this.arrived(p,.5)){
        const got=Env.eat(i,{fruit:1,browse:.3,insects:.25,grass:.04,roots:.7},.06*dt*(.6+p.skill.gather))*GATHER_UNITS*(p.age<14?.5:1);   /* berries, nuts and leaves, and the roots and tubers only people dig */
        if(got<.002*dt){this.done(p);p.stT=9;break}
        if(p.hunger>.65||!t||p.desp&&p.hunger>.3){p.hunger=Math.max(0,p.hunger-got);if(!t&&p.hunger<.04){this.done(p);p.stT=9}}else{p.carry+=got;p.carryKind='plants'}
        p.skill.gather=Math.min(1,p.skill.gather+dt*.0006);if(p.carry>=4.5*(p.age<14?.4:1)){this.done(p);p.stT=9}}break;   /* a full basket */
      case'fish':if(this.arrived(p,.6)){if(Math.random()<dt*.1*(.5+p.skill.fish)*(seasonAt()===3?.6:1)*(t&&t.knows&&t.knows.nets?1.5:1)*Math.max(Strategic.haul(p.x,p.y),t&&typeof Shorefolk!=='undefined'?Shorefolk.haul(p,t):0)){const v=.6+Math.random()*.6;p.carry+=v;if(t&&typeof Shorefolk!=='undefined')Shorefolk.took(p,t,v);p.carryKind='fish';p.skill.fish=Math.min(1,p.skill.fish+.01)}
        const sea=t&&typeof Shorefolk!=='undefined'&&Shorefolk.by(t);if(p.carry>=(sea?4:2)||p.stT>DAY*(sea?.4:.25)){this.done(p);p.stT=99}}break;
      case'haul':{const cc=Eco.corpses.find(k=>k.id===p.tgt);if(!cc||cc.meat<=.05){this.done(p);break}p.tx=cc.x+.4;p.ty=cc.y;if(this.arrived(p,.6)){this.set(p,'butcher');p.tgt=cc.id}break}
      case'butcher':{const cc=Eco.corpses.find(k=>k.id===p.tgt);if(!cc){this.done(p);p.state='idle';break}if(!this.arrived(p,.5)){p.stT=0;p.tx=cc.x+.3;p.ty=cc.y;break}
        if(p.stT>2.5&&!t){const take=Math.min(cc.meat,(p.hunger+.4)/MEAT_UNITS);cc.meat-=take;p.hunger=Math.max(0,p.hunger-take*MEAT_UNITS);for(const q of this.list)if(!q.tribe&&q!==p&&q.hunger>.3&&(q.x-p.x)**2+(q.y-p.y)**2<16){const k=Math.min(cc.meat,q.hunger/MEAT_UNITS);cc.meat-=k;q.hunger-=k*MEAT_UNITS}this.done(p);p.state='idle';break}   /* wanderers eat and share on the spot */
        if(p.stT>2.5){Settle.skin(t,cc);const take=Math.min(cc.meat,4.5/MEAT_UNITS);cc.meat-=take;p.carry+=take*MEAT_UNITS;p.carryKind='meat';if(cc.meat>.4)t.carcass=cc.id;else if(t.carcass===cc.id)t.carcass=0;this.done(p);p.state='idle'}break}
      case'hunt':case'scout':this.hunt(p,t,dt);break;
      case'defend':{const b=Eco.byId.get(p.tgt);if(!b||b.dead||Math.hypot(b.x-p.x,b.y-p.y)>7){this.done(p);break}p.tx=b.x;p.ty=b.y;
        if(Math.hypot(b.x-p.x,b.y-p.y)<1.2&&p.cool<=0){p.cool=1.4;p.lunge=.3;p.atk='melee';p.atkT=W.time;if(Math.random()<.45+p.skill.hunt*.3){Eco.wound(b,.1+p.skill.hunt*.12,HUMAN_SRC,'killed by humans');if(b.dead)this.trophy(p,t,b,'drove off and killed')}}break}
      case'join':{const tj=this.tribes.get(p.tgt);if(!tj){this.done(p);break}p.tx=tj.camp.x;p.ty=tj.camp.y+.6;if(this.arrived(p,1.6))this.admit(p,tj);break}
      case'seek':case'roam':if(this.arrived(p,.8)||p.stT>20)this.done(p);break
      case'teach':{const k=this.byId.get(p.tgt);if(k&&k.age<14){k.skill.hunt=Math.min(1,k.skill.hunt+dt*.0015);k.skill.gather=Math.min(1,k.skill.gather+dt*.0015)}if(p.stT>8)this.done(p);break}
      case'rite':Rites.tick(p,t,dt);break;
      case'wonder':Wonders.work(p,t,dt);break;
      case'pilgrim':if(this.arrived(p,.8))Wonders.arrive(p,t);break;
      case'trade':if(this.arrived(p,1))Trade.arrive(p,t);break;
      case'journey':Journey.work(p,t);break;case'delve':Geology.work(p,t,dt);break;
      case'grieve':case'brawl':case'visit':case'care':Psyche.work(p,t,dt);break;
      case'pray':if(this.arrived(p,.5)&&t&&t.faith){p.face=Math.sin(W.time*.3+p.id)>0?1:-1}break;
      case'offer':case'serve':case'mourn':case'tendHoly':Sanctum.work(p,t,dt);break;
      case'heal':case'ritual':case'tend':case'chat':case'play':if(p.stT>6+p.ph)this.done(p);break;
      case'warm':if(this.arrived(p,.6)){if(p.warmIn){const hb=Settle.byId.get(p.warmIn);if(hb&&hb.done)p.inside=hb.id}if(p.warmth>.85||p.stT>40){p.inside=0;this.done(p)}}else if(p.stT>40)this.done(p);break;
      case'sleep':{const c=this.lctx(this.idx(p));if(!c.night&&!c.storm&&(p.energy>.8||c.hr>=8&&c.hr<11&&p.energy>.35||p.energy>.6&&c.hr>=11))this.done(p);break}   // wake up at dawn
      case'idle':if(p.goSleep&&this.arrived(p,.5)){p.goSleep=0;const hb=p.home&&Settle.byId.get(p.home)||p.shelterAt&&Settle.byId.get(p.shelterAt);if(this.ctx.night)this.set(p,'sleep');if(hb&&hb.done&&Math.hypot(Settle.door(hb)[0]-p.x,Settle.door(hb)[1]-p.y)<.8)p.inside=hb.id}break;
      case'chop':case'reeds':case'build':if(t)Settle.work(p,t,dt);else this.done(p);break;
      case'fetchWater':case'sticks':case'cook':case'story':case'listen':case'watch':if(t)CampLife.work(p,t,dt);else this.done(p);break;
      case'till':case'sow':case'tendField':case'harvest':case'fence':case'quarry':case'craft':case'digClay':case'pots':case'mine':case'mineGold':case'pan':case'dig':case'trapped':case'arms':case'shipbuild':case'goldwork':case'smelt':case'forge':case'write':case'tame':case'lead':case'herd':case'drive':case'milk':case'shear':case'feed':case'slaughter':if(t)Econ.work(p,t,dt);else this.done(p);break;
    }
  },
  hunt(p,t,dt){
    p.huntT=(p.huntT||0)+dt;
    if(p.state==='scout'){if(this.arrived(p,.8)||p.stT>25){this.done(p)}else if(t&&p.stT>1.5&&(p.stT%2)<dt)this.goHuntLook(p,t);return}
    const b=Eco.byId.get(p.tgt);
    if(!b||b.dead){const cc=Eco.corpses.find(k=>k.of===p.tgt);if(cc&&cc.meat>.08){this.set(p,'butcher',cc.x,cc.y);p.tgt=cc.id;p.tx=cc.x+.3;p.ty=cc.y}else this.done(p);return}
    const d=Math.hypot(b.x-p.x,b.y-p.y);
    const foe=t&&t.foe&&t.foe.id===b.id;if(b.hid){this.giveUp(p,t,b,'lost');return}const trail=foe||b.bleed>.04||b.hp<.6;                                                      // a wounded animal leaves a blood trail to follow
    if(d>(foe?48:trail?26:14)||p.huntT>DAY*(trail?1.6:1.1)){this.giveUp(p,t,b,'lost');return}
    if(p.hunger>.92||p.thirst>.9||p.hp<.35){if(t){this.set(p,'idle',t.camp.x,t.camp.y);if(t.hunt&&t.hunt.tgt===b.id&&t.hunt.by===p.id)t.hunt=null}else this.set(p,'idle');p.think=1;return}
    /* an unhurt animal that has seen the hunter and outruns it is let go before long: no one runs down a hare */
    if(!trail&&b.state==='flee'&&d>(Eco.mass(b)<1?6:10)){p.fledT=(p.fledT||0)+dt;if(p.fledT>(Eco.mass(b)<1?3:8)){p.fledT=0;this.giveUp(p,t,b,'fled');return}}else p.fledT=0;
    const rb=Eco.region(b.x,b.y),rp=Eco.region(p.x,p.y);if(rb>=0&&rp>=0&&rb!==rp&&!(b.hp<.5&&d<4)){this.giveUp(p,t,b,'lost');return}   /* it crossed a deep river or swam away */
    const chase=b.state==='flee'||b.state==='down'||b.hp<.75;p.tx=b.x;p.ty=b.y;p.run=chase&&d>2?1:0;p.stalk=!chase;
    /* the animal's running speed (smoothed): a fleeing animal is cut off where it is going */
    const pv=p.pv&&p.pv.id===b.id?p.pv:(p.pv={id:b.id,x:b.x,y:b.y,vx:0,vy:0});if(dt>0){const k=Math.min(1,dt*3);pv.vx+=((b.x-pv.x)/dt-pv.vx)*k;pv.vy+=((b.y-pv.y)/dt-pv.vy)*k}pv.x=b.x;pv.y=b.y;
    if(chase&&d>2){const T=Math.min(1.5,d*.3),ix=b.x+pv.vx*T,iy=b.y+pv.vy*T;if(this.ok(ix,iy)){p.tx=ix;p.ty=iy}}
    /* a hunting party closes in from several sides: each hunter takes its own line, so the animal is surrounded */
    else if(!chase&&d>2.6&&t&&t.hunt&&t.hunt.tgt===b.id){const k=(p.id%3)-1;if(k){const ux=(p.x-b.x)/d,uy=(p.y-b.y)/d,f=Math.min(3,d*.45),fx=b.x-uy*k*f,fy=b.y+ux*k*f;if(this.ok(fx,fy)){p.tx=fx;p.ty=fy}}}   // creep up unseen; run only after wounded or fleeing prey
    const bow=t&&t.knows&&t.knows.bow,mg=t?Tech.grade(t):0;if(d<(bow?5.8:4.2)&&p.cool<=0){                                                   /* a bow reaches further than a spear */                                                                   // throw the spear
      p.cool=2+Math.random()*1.5;p.lunge=.35;p.atk='throw';p.atkT=W.time;p.face=(b.x-b.y)<(p.x-p.y)?1:-1;
      const hit=Math.random()<.5+p.skill.hunt*.35-d*(bow?.045:.07)+(bow?.08:0)-(b.moving&&b.run2?.12:0);Folk.stats.throws=(Folk.stats.throws||0)+1;if(hit)Folk.stats.hits=(Folk.stats.hits||0)+1;if(typeof PeopleArt!=='undefined')Eco.mark('FH',b.x,b.y,.2),PeopleArt.spear(p.x,p.y,b.x,b.y,hit,PeopleArt.anims[p.spr]&&PeopleArt.anims[p.spr].shoot?1:0);
      if(hit){const dmg=Eco.mass(b)<1?1.2:cl((.24+.24*p.skill.hunt)*(1+mg*.1)*2/Math.max(1,Math.sqrt(Eco.mass(b)))*(t?Faith.mod(t,'hunt')*(1+Polity.mod(t,'hunt')):1),.05,1.2);   /* a hit kills small game outright */Eco.wound(b,dmg,HUMAN_SRC,'hunted by humans');p.skill.hunt=Math.min(1,p.skill.hunt+.012);
        if(b.dead){this.trophy(p,t,b,'brought down');const cc=Eco.corpses.find(k=>k.of===b.id);if(cc){this.set(p,'butcher',cc.x+.3,cc.y);p.tgt=cc.id;if(t&&!t.carcass)t.carcass=cc.id}}}}
    /* dangerous prey fights back */
    if(d<1.1&&b.sp.aggr>.45&&b.hp<.9&&Math.random()<dt*.35*b.sp.aggr){const dm=.12*Math.sqrt(Eco.mass(b)/4);p.hp-=dm;p.bleed+=dm*.6;p.hurtBy=b.spId==='bison'?'gored by a bison':'gored by a '+b.sp.name.toLowerCase();p.hit=.35;
      if(p.hp<=0)this.die(p,p.hurtBy);else p.think=Math.min(p.think,.3)}
  },
  goHuntLook(p,t){let best=null,bs=0;Eco.near(p,HUMAN.vision,(b,d2)=>{const w=PREY[b.spId];if(!w||!this.fair(p,t,b))return;if(b.sp.mass>6&&this.count(p,10,q=>q.role==='hunter'||q.role==='chief')<2)return;const s=w/(1+Math.sqrt(d2)*.12);if(s>bs){bs=s;best=b}});
    if(best){t.hunt={tgt:best.id,until:W.time+DAY*1.2,by:p.id};this.set(p,'hunt',best.x,best.y);p.tgt=best.id;p.huntT=0}},
  trophy(p,t,b,verb){const k=b.sp.name;p.kills=(p.kills||0)+1;if(!t){this.note(p,'Killed '+aAn(k.toLowerCase()));return}
    if(verb!=='brought down'){t.stats.defended=t.stats.defended||{};t.stats.defended[b.spId]=(t.stats.defended[b.spId]||0)+1;this.note(p,'Killed '+aAn(k.toLowerCase())+' that threatened the tribe');
      if(t.stats.defended[b.spId]===1)this.event(t,p.name+' killed '+aAn(k.toLowerCase())+' that came too close to the camp.','hunt');return}t.stats.kills[b.spId]=(t.stats.kills[b.spId]||0)+1;t.huntSpot=[b.x,b.y];Settle.mark(t,'hunt',b.x,b.y);
    this.note(p,'Killed '+aAn(k.toLowerCase()));if(t.stats.kills[b.spId]===1)this.event(t,'For the first time the '+t.name+' '+verb+' '+aAn(k.toLowerCase())+' (hunter: '+p.name+').','hunt');
    else if(b.sp.mass>6&&t.stats.kills[b.spId]%5===0)this.event(t,'Another great hunt: '+p.name+' led the kill of '+aAn(k.toLowerCase())+'.','hunt');
    if(t.hunt&&t.hunt.tgt===b.id)t.hunt=null},
  /* ---------- per-frame movement ---------- */
  act(sd){
    if(!sd)return;const bx=Eco.box,step=sd,K=Math.max(1,Math.ceil(.3/step-1e-6)),N=this.actN=((this.actN|0)+1)%1e6;for(const p of this.list){if(p.dead)continue;sd=step;
      /* far from view the walk is taken in longer strides (see step), and nothing at all is asked in between */
      if(bx&&!p.war&&(p.x<bx[0]-14||p.x>bx[2]+14||p.y<bx[1]-14||p.y>bx[3]+14)){sd+=p.mvA||0;if(sd<.6&&(N+p.id)%K){p.mvA=sd;continue}p.mvA=0}   /* each in a picture of their own, not all in the same one */
      p.hit=Math.max(0,(p.hit||0)-sd);p.lunge=Math.max(0,(p.lunge||0)-sd);
      if(p.state==='carried'||p.state==='sleep'||p.state==='eat'||p.state==='drink'||(p.state==='butcher'&&this.arrived(p,.5))||p.state==='tend'||p.state==='ritual'||p.state==='heal'||p.state==='teach'||p.state==='chat'||(p.state==='fish'&&this.arrived(p,.6))||(p.state==='gather'&&this.arrived(p,.5))||((p.state==='chop'||p.state==='reeds'||p.state==='build'||WORK_STILL[p.state]||p.state==='cook'||p.state==='story'||p.state==='listen'||p.state==='watch'||p.state==='sticks')&&this.arrived(p,.5))){p.moving=0;
        if(p.state==='chat'||p.state==='teach'||p.state==='heal'){const q=this.byId.get(p.tgt)||Eco.byId.get(p.tgt);if(q)p.face=(q.x-q.y)<(p.x-p.y)?1:-1}continue}
      if(this.arrived(p,.12)){p.moving=0;continue}
      this.move(p,sd)}},
  /* a short grid search round whatever blocks the straight way (a cliff, a lake shore, a house): 8-neighbour BFS in a box
     round the two points over the cells a person may cross (Eco.walkable); returns cell centres, or the way to the
     reachable cell nearest the goal */
  path(p,tx,ty){if(!isFinite(tx)||!isFinite(ty)||!isFinite(p.x)||!isFinite(p.y))return[];const N=W.N,M=36,x0=Math.max(0,Math.floor(Math.min(p.x,tx))-M),y0=Math.max(0,Math.floor(Math.min(p.y,ty))-M),x1=Math.min(N-1,Math.floor(Math.max(p.x,tx))+M),y1=Math.min(N-1,Math.floor(Math.max(p.y,ty))+M);
    const w=x1-x0+1,h=y1-y0+1,prev=new Int32Array(w*h).fill(-1),q=new Int32Array(w*h),sw=p.swim>W.time,gx=(tx|0)-x0,gy=(ty|0)-y0,g=gy*w+gx,s0=((p.y|0)-y0)*w+((p.x|0)-x0);
    const ok=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&Eco.walkable(x0+x+.5,y0+y+.5,HUMAN,null,sw);
    prev[s0]=s0;let qh=0,qt=0,best=s0,bd=1e9;q[qt++]=s0;
    while(qh<qt&&qh<9000){const c=q[qh++];if(c===g){best=c;break}const cx=c%w,cy=c/w|0,dd=(cx-gx)**2+(cy-gy)**2;if(dd<bd){bd=dd;best=c}
      for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const nx=cx+dx,ny=cy+dy,k=ny*w+nx;if(nx<0||ny<0||nx>=w||ny>=h||prev[k]>=0||!ok(nx,ny))continue;if(dx&&dy&&(!ok(cx+dx,cy)||!ok(cx,cy+dy)))continue;prev[k]=c;q[qt++]=k}}
    if(best===s0)return null;const out=[];for(let c=best;c!==s0;c=prev[c])out.push([x0+c%w+.5,y0+(c/w|0)+.5]);out.reverse();
    if(best===g)out[out.length-1]=[tx,ty];return out},
  move(p,dt){
    if(p.xw&&p.xw.length&&Math.hypot(p.xw[0][0]-p.x,p.xw[0][1]-p.y)<.45){const q=p.xw.shift();if(q[2]){p.gtI=q[2];p.gtT=W.time}}   /* over the bridge: its two ends first */
    if(p.path&&p.path.length&&Math.hypot(p.path[0][0]-p.x,p.path[0][1]-p.y)<.45)p.path.shift();   /* round an obstacle (see path) */
    const via=p.xw&&p.xw.length?p.xw[0]:p.path&&p.path.length?p.path[0]:Trails.via(p),dx=(via?via[0]:p.tx)-p.x,dy=(via?via[1]:p.ty)-p.y,d=Math.hypot(dx,dy)||1,i=this.idx(p),wx=this.ctx?Env.weatherAt(i):{move:1};   /* along the paths when in camp */
    /* people on their way to work, water or home walk at a brisk pace; those with nothing to do stroll */
    let v=(p.run?1.18:STROLL.test(p.state)&&!p.goHome&&!p.goSleep&&!p.refuge&&!p.pilgrim?.55:.86)*(via?(p.route&&p.route.w&&p.route.w.length&&p.route.sp||1.12):1)*(p.ride?1.3:1)*(p.nin&&(p.nin.job||p.war)?EastWar.pace(p):p.sol&&(p.war||p.away)?Military.pace(p):p.rg?Royals.pace(p):1)*(p.stalk?.6:1)*wx.move*(Disaster.flood.size&&Disaster.flood.has(i)?.45:1)*(p.age<6?.7:p.age>65?.75:1)*(p.carry>0?.85:1)*(p.hp<.4?.6:1)*(p.limp>W.time?.68:1)*(typeof Snow!=='undefined'&&!via?1-.22*Snow.at(p.x,p.y):1);
    const lv=Eco.Ac?Eco.Ac[i]:0;if(lv>=2)v*=.65;if(Eco.Deep&&Eco.Deep[i]&&!Eco.BR[i])v*=.6;   /* swimming */if(Eco.Wet&&Eco.Wet[i]&&!(p.tribe&&Trails.onBridge(p.x,p.y,p.tribe))){v*=.5;p.wade=1}else p.wade=0;   /* a footbridge keeps feet dry */
    const step=Math.min(d,v*dt);
    for(let k=0;k<5;k++){const an=Math.atan2(dy,dx)+[0,.5,-.5,1.1,-1.1][k],nx=p.x+Math.cos(an)*step,ny=p.y+Math.sin(an)*step;
      if(Eco.walkable(nx,ny,HUMAN,i,p.swim>W.time)){p.x=nx;p.y=ny;p.moving=1;p.blk=0;p.anim+=step*7;if(p.tribe)Trails.step(p,step);if(Math.abs(dx-dy)>.02)p.face=dx-dy<0?1:-1;return}}   /* facing follows the screen (isometric) direction */
    if(!(p.xw&&p.xw.length)&&via&&p.route&&!p.route.off){p.route.off=1;p.route.w=[];p.moving=0;return}   /* a path waypoint that cannot be reached (a house, water): leave the path and go straight */
    p.blk=(p.blk||0)+1;
    /* standing where no one can stand (the shore flooded, the ground sank): wade out to the nearest dry cell */
    if(p.blk>=2&&(W.H[i]<W.sea||W.Vo[i]>=.5)){const N=W.N;outer:for(let r=1;r<=8;r++)for(let k=0;k<8*r;k++){const an=k/(8*r)*6.283,nx=p.x+Math.cos(an)*r,ny=p.y+Math.sin(an)*r;if(Eco.walkable(nx,ny,HUMAN,null,1)){p.x=nx;p.y=ny;p.blk=0;break outer}}}
    if(p.path&&p.path.length&&p.blk>=2)p.path=null;   /* the path itself is blocked (a house went up): search again */
    if(p.blk>=3&&!(p.path&&p.path.length)&&!(p.xw&&p.xw.length)&&!(p.pathAt>W.time-4)){p.pathAt=W.time;const P=this.path(p,p.tx,p.ty);if(P&&P.length){p.path=P;p.blk=0;p.moving=0;return}}
    /* stuck: a bridge end it cannot walk straight to is given up for half a day; someone in need (going home hungry,
       thirsty) swims; after that, a step aside to open ground, so nobody stands frozen until they starve */
    if(p.xw&&p.xw.length){p.xw=null;p.noBr=W.time+DAY*.5}
    else if(p.blk>6&&(p.hunger>.6||p.thirst>.6||p.goHome||p.blk>30)&&!(p.swim>W.time))p.swim=W.time+DAY*.3;
    else if(p.blk>14){for(let k=0;k<12;k++){const an=Math.random()*6.283,r=1+Math.random()*3,nx=p.x+Math.cos(an)*r,ny=p.y+Math.sin(an)*r;if(Eco.walkable(nx,ny,HUMAN,i,1)){p.x=p.x+Math.cos(an)*.3;p.y=p.y+Math.sin(an)*.3;if(!Eco.walkable(p.x,p.y,HUMAN,i,1)){p.x-=Math.cos(an)*.3;p.y-=Math.sin(an)*.3}break}}p.blk=0}
    p.moving=0;p.commit=0;p.think=Math.min(p.think,.3);p.tx=p.x;p.ty=p.y;p.blocked=(p.blocked||0)+1},

  /* ---------- the tribe as a whole ---------- */
  tribeTick(t){
    if(t.gone)return;const ppl=this.member(t);if(!ppl.length){this.extinct(t);return}
    /* a tribe of one or two adults cannot hold together: they go back to wandering */
    if(ppl.filter(p=>p.age>=14).length<2&&W.time-t.founded>DAY){const id=this.nbid++;this.bands.set(id,{id,lang:t.lang,clans:t.clans.slice(0,3),dress:t.culture.dress});
      Settle.leave(t);this.event(t,'Too few were left: the '+t.name+' scattered and the fire at '+t.camp.name+' went out.','collapse');
      for(const p of ppl){t.members.delete(p.id);p.tribe=0;p.band=id;p.role=p.age<3?'infant':p.age<14?'child':'wanderer';this.dress(p,null);this.done(p)}
      t.gone=W.time;Settle.orphan(t);this.tribes.delete(t.id);(this.graveyard=this.graveyard||[]).push(t);return}
    {const c=this.byId.get(t.chief);if(c&&c.tribe!==t.id)this.vacate(t);if(!c||!t.chief)this.chooseChief(t)}
    const ch=this.byId.get(t.chief);if(ch&&ch.age>70&&Math.random()<.3){this.note(ch,'Stepped down as chief');this.event(t,ch.name+' grew too old to lead.','leader');t.rulers[t.rulers.length-1].to=W.time;t.chief=0;this.chooseChief(t)}
    this.roles(t);Settle.tick(t,ppl);Econ.tick(t,ppl);
    /* couples form */
    for(const p of ppl)if(p.partner){const q=this.byId.get(p.partner);if(!q||q.partner!==p.id)p.partner=0}   /* a bond only one of the two still holds (older saves) */
    const single=ppl.filter(p=>p.age>=16&&p.age<50&&!p.partner);
    for(const a of single.filter(p=>p.sex==='F')){if(a.partner)continue;const m=Psyche.match(a,single);if(m&&Math.random()<.35)this.pair(a,m)}
    /* children, when the tribe can feed them */
    const days=Econ.days(t,ppl.length),fed=days>1.2||t.local&&t.local.plants>ppl.length*1.2,thin=days<2&&t.supply!=null&&t.supply<.7&&ppl.length>=16?.5:1,room=typeof Landfull!=='undefined'?Landfull.births(t):1;   /* when less comes in than is eaten, fewer children come */
    for(const w of ppl){if(w.sex!=='F'||w.preg||!w.partner||w.age<16||w.age>43||w.hunger>.6)continue;const youngest=Math.min(99,...w.kids.map(id=>{const k=this.byId.get(id);return k?k.age:99}));
      if(youngest<(ppl.length<16?1.4:1.8)+(room<1?3/room-3:0)||room<1&&!w.kids.length&&w.age<16+(1-room)*9)continue;   /* where the land is full (landfull.js): married later, and years between the children */   /* a child is carried and nursed before the next; a small band with wide land around it weans sooner */if(Math.random()<(fed?ppl.length<16?.24:.16:.015)*(ppl.length>(typeof Urban!=='undefined'?Math.max(34,Urban.limit(t,ppl)*.85):34)?.4:1)*thin*(t.ncr>2&&Settle.cap(t)<ppl.length*.4?.5:1)*Faith.mod(t,'fertility')){w.preg=.001;this.note(w,'Is expecting a child')}}
    /* famine */
    const starving=ppl.filter(p=>p.hunger>.85).length;if(starving>ppl.length*.4&&W.time-(t.famineAt||-1e9)>YEAR){t.famineAt=W.time;this.event(t,'Famine: the '+t.name+' are starving at '+t.camp.name+'.','famine')}
    const sick=ppl.filter(p=>p.sick).length;if(sick>=Math.max(4,ppl.length*.3)&&W.time-(t.plagueAt||-1e9)>YEAR&&!(typeof Plague!=='undefined'&&Plague.in(t))){t.plagueAt=W.time;this.event(t,'A fever spread through the camp: '+sick+' are ill.','epidemic')}
    /* move the camp when the land around it is spent, it is too cold, or the ground became unsafe */
    t.moving=t.moving&&ppl.some(p=>Math.hypot(p.x-t.camp.x,p.y-t.camp.y)>3)?t.moving:0;
    /* most of them stand on other land than their own fire (the ground broke, or the camp lies across the water): they are on the road, whatever they think */
    if(!t.moving&&W.time-t.lastMove>DAY*2&&ppl.length){const r=Eco.region(t.camp.x,t.camp.y),a=ppl.filter(p=>!p.ship&&!p.war&&!p.trip&&!p.trade);if(r>=0&&a.length>1&&a.filter(p=>{const q=Eco.region(p.x,p.y);return q>=0&&q!==r}).length>a.length*.6)t.moving=1}
    /* a move that cannot be finished (the new site lies past a cliff or water they cannot cross): after a day and a half
       on the road the band makes camp where it stands instead of starving on the way */
    if(t.moving&&W.time-t.lastMove>DAY*1.5&&ppl.length){const cx=ppl.reduce((a,p)=>a+p.x,0)/ppl.length,cy=ppl.reduce((a,p)=>a+p.y,0)/ppl.length;
      if(Math.hypot(cx-t.camp.x,cy-t.camp.y)>4){const st=this.bestSite(cx,cy,0,5,t,this.landOf(t,1)),site=st&&st.s>-50?st:{x:(cx|0)+.5,y:(cy|0)+.5};
        if(this.ok(site.x,site.y)){const old=t.camp.name;Settle.leave(t);const feat=this.feature(site.x,site.y);t.camp={x:site.x,y:site.y,since:W.time,name:this.placeName(t,feat==='hill'?'camp':feat),feature:feat,kind:'camp'};t.areas={};Settle.claim(t);this.clearCamp(t.camp);
          this.event(t,'The '+t.name+' could not reach '+old+' and made camp at '+t.camp.name+' instead.','migration');for(const p of ppl)this.done(p)}}
      t.moving=0}
    let ci=Eco.idx(t.camp),dryCamp=!t.moving&&Eco.hwd()[ci]>12&&!Settle.of(t).some(b=>/well$/.test(b.kind)&&b.done),unsafe=!this.ok(t.camp.x,t.camp.y)||(Eco.Wet&&Eco.Wet[ci])||W.Vo[ci]>.1||dryCamp;   /* no water within reach: nobody stays there */
    /* a village whose very heart a crack or a crater made unsafe moves its heart a few steps to sound ground, rather than leaving its houses (disaster.js) */
    if(unsafe&&(t.camp.kind==='permanent'||t.camp.kind==='village')&&typeof Disaster!=='undefined'&&Disaster.nudge(t)){ci=Eco.idx(t.camp);unsafe=false}
    const cold=Env.temp(ci,true)<.18;
    /* how well the camp feeds the tribe: food brought in over the last two days against what was eaten */
    t.flows=t.flows||[];t.flows.push([t.inflow||0,ppl.length*.67/4]);t.inflow=0;if(t.flows.length>8)t.flows.shift();
    const got=t.flows.reduce((a,f)=>a+f[0],0),need=t.flows.reduce((a,f)=>a+f[1],0);t.supply=need?got/need:1;
    const perm=t.camp.kind==='permanent'||t.camp.kind==='village',warm=Settle.cap(t)>=ppl.length*.8;          /* a permanent camp is left only in real need; good shelter keeps a tribe through the winter */
    const farms=Settle.of(t).some(b=>b.kind==='field'&&b.done);   /* a village with fields does not walk away from them lightly */
    const spent=t.flows.length>=8&&t.supply<.8&&days<2&&!farms&&!(perm&&seasonAt()===3)||starving>ppl.length*(farms?.6:perm?.45:.3);   /* a village does not walk away from its fields over one bad season */
    const freezing=Env.temp(ci,true)<.1&&!warm||ppl.filter(p=>p.warmth<.3).length>ppl.length*.4;   /* a camp no fire can make bearable: leave it in any season */
    const shut=typeof Siege!=='undefined'&&Siege.shut(t);   /* nobody leaves a town that is besieged */
    if(!shut&&!t.moving&&(unsafe||(W.time-t.lastMove>DAY*(freezing?.5:2.5)&&(seasonAt()!==3||Env.temp(ci,true)<.12&&!perm)&&!(perm&&typeof Disaster!=='undefined'&&Disaster.shaken(t))&&(spent||freezing||cold&&seasonAt()===3&&!warm&&!perm)))){
      let site=this.bestSite(t.camp.x,t.camp.y,unsafe?3:10,30,t);const cur=unsafe?-99:this.siteScore(t.camp.x,t.camp.y,t);
      if(spent&&W.g3&&!(site&&site.s>cur+.15)){const far=this.bestSite(t.camp.x,t.camp.y,28,62,t);if(far&&Way.joined(t.camp.x,t.camp.y,far.x,far.y))site=far}   /* hunger, and nothing better near by: the great trek to another country */
      if(site&&site.s>cur+.15){const feat=this.feature(site.x,site.y),nm=this.placeName(t,feat==='hill'?'camp':feat),why=dryCamp?'there was no water within reach':unsafe?'their camp was no longer safe':cold?'the cold drove them away':'the land around '+t.camp.name+' was exhausted';
        const pk=Settle.leave(t);this.event(t,'The '+t.name+' moved to '+nm+', because '+why+'.'+pk,'migration');t.camp={x:site.x,y:site.y,since:W.time,name:nm,feature:feat,kind:'camp'};t.areas={};Settle.claim(t);this.clearCamp(t.camp);t.lastMove=W.time;t.moving=1;t.store*=.8;t.carcass=0;t.hunt=null;
        for(const p of ppl){this.done(p)}}}
    /* the seasonal round: a band that has not settled moves on about once a year, in spring or autumn, to fresh land on
       its own side of the rivers (in spring, with the summer ahead to build in) when the land there is clearly richer than
       the land it has been living off. The food is carried (a little is lost), tents are packed, huts are left. When it
       finds nowhere better, it stays another year, still unsettled (three such springs: Settle.forced) */
    if(!Folk.noRoam&&!shut&&!perm&&!t.moving&&W.time-t.lastMove>YEAR*2&&seasonAt()===0&&W.time-(t.roamTry||0)>YEAR*.8&&ppl.length>=3&&!Settle.forced(t,ppl)){t.roamTry=W.time;
      const rg=Eco.region(t.camp.x,t.camp.y),cur=this.siteScore(t.camp.x,t.camp.y,t);let site=null;for(let k=0;k<3&&!site;k++){const s2=this.bestSite(t.camp.x,t.camp.y,8,26,t);if(s2&&Eco.region(s2.x,s2.y)===rg&&s2.s>cur+1)site=s2}   /* only when the land there is clearly richer: the old camp is wearing out */
      if(site){t.roamFail=0;const feat=this.feature(site.x,site.y),nm=this.placeName(t,feat==='hill'?'camp':feat);
        const pk=Settle.leave(t);this.event(t,'The season turned and the '+t.name+' moved on to '+nm+', as bands do, leaving '+t.camp.name+' to grow back.'+pk,'migration');t.camp={x:site.x,y:site.y,since:W.time,name:nm,feature:feat,kind:'camp'};t.areas={};Settle.claim(t);this.clearCamp(t.camp);t.lastMove=W.time;t.moving=1;t.store*=.93;t.carcass=0;t.hunt=null;
        for(const p of ppl){this.done(p)}}else t.roamFail=(t.roamFail||0)+1}
    /* a tribe that grows too large splits; the new band keeps a dialect of the old language */
    if(ppl.length>=(typeof Urban!=='undefined'?Urban.limit(t,ppl):30)&&W.time-t.founded>YEAR*2&&W.time-t.splitAt>YEAR*2&&Math.random()<.3)this.split(t,ppl);
  },
  split(t,ppl,lead,feud){
    const leader=lead||ppl.filter(p=>p.age>=22&&p.age<50&&p.id!==t.chief&&p.partner).sort((a,b)=>b.trait.lead-a.trait.lead)[0];if(!leader)return;
    const going=new Set();const add=p=>{if(!p||p.dead||going.has(p.id))return;going.add(p.id);for(const k of p.kids){const c=this.byId.get(k);if(c&&c.age<14)going.add(c.id)}};
    add(leader);add(this.byId.get(leader.partner));
    for(const p of ppl){if(going.size>=ppl.length*.42)break;if(p.partner&&p.age<45&&p.id!==t.chief&&p.id!==t.shaman&&Math.random()<.45){add(p);add(this.byId.get(p.partner))}}
    const site=Explore.site(t)||this.newLand(t)||this.bestSite(t.camp.x,t.camp.y,14,32,t);if(!site||going.size<6)return;
    t.splitAt=W.time;const movers=[...going].map(id=>this.byId.get(id)).filter(Boolean);
    const nt=this.spawnTribe(site.x,site.y,0,t,movers);if(!nt)return;
    nt.store=t.store*.35;t.store*=.65;if(nt.chief!==leader.id){nt.chief=leader.id;nt.rulers=[{id:leader.id,name:leader.name,clan:leader.clan,from:W.time,to:0}]}
    nt.clans=t.clans.slice();nt.culture=Object.assign({},t.culture,{hereditary:Math.random()<.5});
    for(const p of movers){this.done(p);this.dress(p,nt);this.note(p,'Left the '+t.name+' with '+leader.name+' to found the '+nt.name)}
    if(!lead)this.event(t,leader.name+' led '+movers.length+' people away to found the '+nt.name+'.','split');
    if(!feud&&typeof Polity!=='undefined')Polity.onSplit(t,nt);return nt
  },

  /* ---------- people without a tribe ----------
     The god places people one by one (in groups that share a way of speaking). Wanderers forage and hunt for
     themselves, drink, sleep where night finds them (cold without a fire), look for other people, pair up and have
     children. Three or more who stay together become a tribe: they pick a camp site, light a fire, choose a leader
     and their shared speech becomes the tribe's language. A wanderer who reaches a tribe's camp may be taken in. */
  placeHumans(x,y,n){
    if(!this.ok(x,y)){let f=null;for(let r=1;r<6&&!f;r++)for(let k=0;k<12&&!f;k++){const a=k/12*6.283,xx=x+Math.cos(a)*r,yy=y+Math.sin(a)*r;if(this.ok(xx,yy))f=[xx,yy]}if(!f)return[];x=f[0];y=f[1]}
    const id=this.nbid++,L=Tongue.at(x,y,this.seed+id*104729+(Math.random()*1e6|0)),temp=Env.temp(Eco.idx({x,y}),true);
    const band={id,lang:L,clans:[Lang.clanName(L),Lang.clanName(L),Lang.clanName(L)],dress:temp<.32?'fur':temp>.72?'light':'hide'};this.bands.set(id,band);
    const out=[];for(let k=0;k<n;k++){const sex=k%2?'F':'M';   /* as many men as women (it used to be three women to one man, and most never found a partner) */const p=this.spawn(null,sex,rint(16,34),{band:id,x,y,clan:band.clans[k%3].name});p.role='wanderer';this.dress(p,null);p.think=Math.random();out.push(p)}
    this.event(null,n+(n>1?' people':' person')+' came into the world, speaking '+L.name+'.','founding');return out},
  admit(p,t){if(t.members.size>=40){this.set(p,'roam');return}const from=p.band;this.join(p,t);p.band=0;
    for(const k of p.kids){const c=this.byId.get(k);if(c&&!c.tribe&&c.age<14){this.join(c,t);c.band=0}}
    this.note(p,'Was taken in by the '+t.name);this.event(t,p.name+', a wanderer, was taken in by the '+t.name+'.','family');this.roles(t);this.done(p)},
  wander(p){
    const c=this.ctx,i=this.idx(p),band=this.bands.get(p.band);
    if(p.role==='infant'){const m=this.byId.get(p.mother);if(m){this.set(p,'carried',m.x,m.y)}return}
    const th=p.role!=='infant'?this.danger(p):null;
    if(th){const dx=p.x-th.x,dy=p.y-th.y,d=Math.hypot(dx,dy)||1;this.set(p,'flee',p.x+dx/d*5,p.y+dy/d*5,1);return}
    if(!(p.stT>=(p.commit||0)||p.thirst>(p.state==='butcher'?.85:.62)&&p.state!=='seekWater'&&p.state!=='drink'||c.night&&p.state!=='sleep'))return;
    if((p.thirst>.45||p.thirst>.2&&Eco.atWater(i))&&p.age>=3){if(Eco.atWater(i)){this.set(p,'drink');return}const w=Eco.downhill(i,HUMAN);this.set(p,'seekWater',w[0],w[1],p.thirst>.85);return}
    if(p.age<14){const m=this.byId.get(p.mother)||this.byId.get(p.father);if(m){this.set(p,'follow',m.x+(Math.random()-.5),m.y+(Math.random()-.5)*.6)}else this.set(p,'idle');if(c.night)this.set(p,'sleep');return}
    /* night: huddle close to a companion, then sleep */
    if(c.night||c.storm){const sb=Settle.nightShelter(p);if(sb){const d=Settle.door(sb);if((p.x-d[0])**2+(p.y-d[1])**2>.5){this.set(p,'idle',d[0],d[1]);p.goSleep=1;p.shelterAt=sb.id;return}this.set(p,'sleep');p.inside=sb.id;if(!p.sheltered){p.sheltered=1;this.note(p,'Spent the night in a '+SHELTER[sb.kind].name.toLowerCase())}return}
      const q=this.closest(p,6,q=>!q.tribe&&q.age>=3);if(q&&(q.x-p.x)**2+(q.y-p.y)**2>1){this.set(p,'idle',q.x+(q.x<p.x?.7:-.7),q.y+.3);p.goSleep=1;return}this.set(p,'sleep');return}
    /* a tribe camp nearby: ask to be taken in */
    if(!p.olaw&&!p.brk)for(const t of this.tribes.values())if(t.members.size<40&&Math.hypot(t.camp.x-p.x,t.camp.y-p.y)<14){this.set(p,'join',t.camp.x,t.camp.y+.6);p.tgt=t.id;return}
    /* food */
    if(p.hunger>.35){
      let prey=null,bs=0;if(p.hunger>.5)Eco.near(p,7,(b,d2)=>{const w=PREY[b.spId];if(!w||!this.fair(p,null,b)||b.sp.mass>(this.count(p,6,q=>!q.tribe&&q.age>=16)>=2?6:1.6))return;const s=w/(1+Math.sqrt(d2)*.2);if(s>bs){bs=s;prey=b}});
      if(prey&&p.skill.hunt>.25){this.set(p,'hunt',prey.x,prey.y);p.tgt=prey.id;p.huntT=0;return}
      let best=null,bv=.02;for(let k=0;k<12;k++){const x=p.x+(Math.random()-.5)*12,y=p.y+(Math.random()-.5)*10;if(!this.ok(x,y))continue;const j=(y|0)*W.N+(x|0);if(Eco.Wet&&Eco.Wet[j])continue;const v=Env.F[j]*1.4+Env.B[j]*.35+Env.I[j]*.3-Math.hypot(x-p.x,y-p.y)*.01;if(v>bv){bv=v;best=[x,y]}}
      if(best){this.set(p,'gather',best[0],best[1]);return}}
    /* company: go towards the nearest other wanderer, or stay near the ones already here */
    const near=this.count(p,5,q=>!q.tribe&&q.age>=14);
    if(near<2&&p.hunger<.55&&p.thirst<.5){let q=null,bd=1e9;for(const o of this.list)if(o!==p&&!o.tribe&&o.age>=14&&!o.dead){const d=(o.x-p.x)**2+(o.y-p.y)**2;if(d<bd&&d<30*30&&d>4){bd=d;q=o}}
      if(q){this.set(p,'seek',q.x+(Math.random()-.5),q.y+(Math.random()-.5));return}}
    const a=Math.random()*6.283,r=near>=2?1.5:3+Math.random()*5,cx=near>=2?this.groupCenter(p):[p.x,p.y];let x=cx[0]+Math.cos(a)*r,y=cx[1]+Math.sin(a)*r*.8;
    if(!this.ok(x,y)){x=p.x;y=p.y}this.set(p,'roam',x,y)},
  groupCenter(p){let x=p.x,y=p.y,n=1;this.near(p,5,q=>{if(!q.tribe){x+=q.x;y+=q.y;n++}});return[x/n,y/n]},
  /* every few hours: wanderers pair up, have children, and groups that stay together found a tribe */
  wanderers(){
    const W0=this.list.filter(p=>!p.tribe&&!p.dead&&p.band&&!p.olaw&&!p.risen&&!p.slv&&!p.chain&&!p.wayto);if(!W0.length)return;
    for(const w of W0){const r=w.age<3?'infant':w.age<14?'child':'wanderer';if(w.role!==r){w.role=r;this.dress(w,null)}}
    for(const a of W0){if(a.sex!=='F'||a.partner||a.age<16||a.age>45)continue;const m=W0.find(b=>b.sex==='M'&&!b.partner&&b.age>=16&&!this.kin(a,b)&&(b.x-a.x)**2+(b.y-a.y)**2<25);if(m&&Math.random()<.4){this.pair(a,m);this.event(null,a.name+' and '+m.name+', two wanderers, became partners.','family')}}
    for(const w of W0)if(w.sex==='F'&&w.partner&&!w.preg&&w.age>=16&&w.age<=42&&w.hunger<.5&&W.time-(w.lastBirth||-1e9)>YEAR*2&&Math.random()<.05){w.preg=.001;this.note(w,'Is expecting a child')}
    /* clusters of wanderers who stay within reach of each other */
    const seen=new Set();
    for(const w of W0){if(seen.has(w.id))continue;const grp=[w];seen.add(w.id);
      for(let k=0;k<grp.length;k++){const g=grp[k];for(const o of W0)if(!seen.has(o.id)&&(o.x-g.x)**2+(o.y-g.y)**2<30){seen.add(o.id);grp.push(o)}}
      const adults=grp.filter(q=>q.age>=14);
      for(const q of grp)q.together=adults.length>=3?(q.together||0)+1:0;
      if(adults.length>=3&&Math.min(...adults.map(q=>q.together))>=3){
        const cx=grp.reduce((a,q)=>a+q.x,0)/grp.length,cy=grp.reduce((a,q)=>a+q.y,0)/grp.length,cnt={};for(const q of grp)cnt[q.band]=(cnt[q.band]||0)+1;
        const main=this.bands.get(+Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0]),mixed=Object.keys(cnt).length>1;
        const L=mixed?Lang.derive(main.lang,this.seed+this.ntid*7919):main.lang;
        const site=this.siteScore(cx,cy)>0?{x:cx,y:cy}:this.bestSite(cx,cy,0,8);if(!site)continue;
        const t=this.spawnTribe(site.x,site.y,0,null,grp,L);if(!t)continue;t.culture.dress=main.dress;t.store=adults.length*3;
        if(mixed)this.event(t,'Their speech grew out of '+Object.keys(cnt).map(b=>this.bands.get(+b).lang.name).join(' and ')+'.','founding');
        for(const q of grp){q.together=0;q.role='';this.done(q)}this.roles(t)}}
  },
  /* ---------- placing people from the god toolbar and at world creation ---------- */
  populate(){const n=cfg.opt&&cfg.opt.tribes||Math.max(2,Math.min(24,Math.round(W.N*W.N/(W.g3?14000:9000))));let made=0;
    for(let k=0,K=W.g3?120:30;k<n*K&&made<n;k++){const x=4+Math.random()*(W.N-8),y=4+Math.random()*(W.N-8),s=this.siteScore(x,y);if(W.g3&&k<n*70&&typeof Shorefolk!=='undefined'&&!Shorefolk.off&&Shorefolk.dist(x,y)>10&&Math.random()<.3)continue;   /* the first peoples followed the shores */
      if(s<2.4||W.g3&&k<n*80&&this.wide(x,y)<.27)continue;
      let far=true,by=1e9;for(const t of this.tribes.values()){const d=Math.hypot(t.camp.x-x,t.camp.y-y);by=Math.min(by,d);if(d<Math.min(120,W.N/Math.max(4.5,Math.sqrt(n)*2)))far=false}if(!far)continue;
      if(made&&by>190&&k<n*K*.75)continue;   /* in a great world the first peoples still wake within reach of one another: the rest of it is theirs to find */
      if(this.spawnTribe(x,y))made++}},
  removeAt(c,r){for(const p of this.list)if((p.x-c[0]-.5)**2+(p.y-c[1]-.5)**2<=(r+.5)**2)this.die(p,'divine will')}
};
DV.on('simStep',sd=>{if(W&&Folk.cells)Folk.update(sd)});

;

/* ---- src/sim/townplan.js ---- */
'use strict';
/* ===== How a town takes its shape =====
   streets.js lays the streets; this is what decides what stands on them, and where a town goes when its streets are full.
     Forces     what a place lives by, read from what is really there: roads and stalls, ships, workshops, fields, danger, altars, rule
                (City.forces). The strongest gives the town its kind: a harbour town, a market town, a fortress...
     Ground     what a plot is worth (City.val): near the market, the seat and the temple, behind the wall and uphill it is dear; beside
                tanneries, forges, pens and marsh it is cheap. Workshops that stink are pushed away from the good streets, whatever deals
                with goods goes to the side where the trade road comes in or to the pier.
     Families   buy and sell: a rich household in a poor place changes houses with a poor one in a good place and pays for it (flit).
                So rich and poor quarters are nobody's plan; they come about, and move when the market moves.
     Quarters   are not drawn beforehand. Once in a season the town is looked at as it stands (survey): cells with much of one thing that lie
                together are a quarter, with a name that stays for as long as the quarter does (t.city.D).
     Outside    where no ground is left, houses go up along the roads, at the pier and by the far fields: suburbs and hamlets, nearer in
                dangerous years.
     The poor   who cannot get timber build a shack of straw and clay with their own hands at the edge. It is cold, it burns, it
                stands close to the next one; but it is a roof. Craftspeople live behind their workshops. No house is pulled down for a
                better one while others sleep in the open.
   What fire, earthquakes, walls, crowns and years do to a town is in cityfate.js.
   State: t.city={at camp since, k kind, F:{force:0..1}, D:[{id,k,n name,at,x,y,c:[[i,j]..],h homes,p people,w wealth,o others}], H:[[time,text]], ...} */
Object.assign(SHELTER,{
  shack:{name:'Shack',cat:'shelter',cap:4,warm:.62,cost:{thatch:5},work:13,foot:1.62,big:1.3,fn:'Straw, clay and what else could be found: the poor build it themselves, in a few days and without timber. It is cold in winter and burns at a spark.'},
  turf_hut:{name:'Turf hut',cat:'shelter',cap:5,warm:.95,cost:{thatch:2},work:22,foot:1.9,big:1.3,fn:'Half dug into the ground and roofed with sods. It costs only sweat, and it keeps the cold out.'},
});
SKIN_DEFAULT.shack='thatch_lodge';SKIN_DEFAULT.turf_hut='pit_dwelling';for(const k of['thatch_lodge','pit_dwelling','d_adobe_hut'])if(!SKIN_ART.includes(k))SKIN_ART.push(k);
const CITY_KIND={
  sea:{name:'Harbour town',vil:'Harbour village',f:'The sea',col:'#5b93c4'},trade:{name:'Market town',vil:'Market village',f:'Trade',col:'#d9a441'},craft:{name:'Town of crafts',vil:'Village of crafts',f:'Crafts',col:'#b8693a'},
  farm:{name:'Farming town',vil:'Farming village',f:'The fields',col:'#7f9a4a'},war:{name:'Fortress town',vil:'Fortified village',f:'Danger',col:'#a04a42'},faith:{name:'Temple town',vil:'Temple village',f:'Faith',col:'#a98fce'},power:{name:'Seat of power',vil:'Seat of a lord',f:'Rule',col:'#c9b458'}};
const DISTRICT={
  square:{n:'The square',col:'#e8cf8a'},market:{n:'Market',col:'#d9a441'},harbour:{n:'Harbour',col:'#5b93c4'},craft:{n:'Craftspeople',col:'#b8693a'},rich:{n:'The rich',col:'#c9b458'},common:{n:'Common people',col:'#9a9a7a'},
  poor:{n:'The poor',col:'#8a6a5a'},faith:{n:'Temple',col:'#a98fce'},seat:{n:'Seat of rule',col:'#c0566a'},war:{n:'Garrison',col:'#7a8494'},suburb:{n:'Suburb',col:'#7fa8a0'},hamlet:{n:'Hamlet',col:'#7f9a4a'}};
/* names, [temperate, desert]; a quarter of streets.js that has the same work lends its own first */
const DISTRICT_NAMES={
  market:[['Cheapside','the Exchange','Merchants\' Row','the Corn Market'],['the Bazaar Quarter','the Caravan Quarter','Merchants\' Gate']],harbour:[['the Quays','Harbour Side','Netmakers\' End','the Strand'],['the Quays','the Boatmen\'s Quarter']],
  craft:[['Hammer End','the Craftsmen\'s Quarter','Anvil Side'],['the Coppersmiths\' Quarter','the Weavers\' Quarter']],rich:[['Lords\' Hill','the Garden Side','Goldsmiths\' End','the Fair Houses'],['the Palm Gardens','the White Courts','Governor\'s Side']],
  common:[['Middle End','Church End','Longacre','Old Town','Green End','Elm End'],['the Old Quarter','the Middle Quarter','the Lamp Quarter','the Well Quarter']],poor:[['Straw End','Mud Lane','the Rookery','Beggars\' Bush','Low End'],['the Mud Quarter','the Reed Quarter','Beggars\' Gate']],
  faith:[['Temple Side','the Cloister','Bell End'],['the Lamp Court','the Holy Quarter']],seat:[['the Court','King\'s Side'],['the Citadel Quarter','the Court']],war:[['the Barracks','Spear End'],['the Garrison','Guards\' Quarter']],
  suburb:[['Outgate','Newend','the Roadside','Wayside','Beyond the Walls'],['Outer Quarter','the Roadside','New Quarter']],hamlet:[['Upper','Nether','Little','Far','New'],['Upper','Little','Far','New']]};
const CITY_RX={trade:/^(market_stall|inn|inn_court|trading_post|bazaar|alehouse|bank_house|timber_warehouse|merchant_house|arcade_house)$/,sea:/^(pier|shipyard|naval_yard|harbour_tower|lighthouse)$/,stink:/^(tannery|smithy|kiln_house|smokehouse|midden|cooperage|cave_mine|gold_mine)$/,fire:/^(smithy|kiln_house|bakery)$/};
const City={
  off:0,D:0,stats:{shack:0,far:0,flit:0,quarters:0,held:0,clay:0},SHY:/^(shack|turf_hut)$/,LODGE:{workshop:4,guild:4,mill:3},
  reset(){this.D=0;this.stats={shack:0,far:0,flit:0,quarters:0,held:0,clay:0};this.CX=null},
  set(t){const k=t&&t.camp&&t.camp.kind;return(k==='village'||k==='permanent')&&!t.moving&&!t.gone},
  of(t){let C=t.city;if(!C||C.at!==t.camp.since)C=t.city={at:t.camp.since,k:'',F:{},D:[],nid:1,H:[],W:[],sT:0,fT:0};return C},
  log(t,text){const H=this.of(t).H;H.push([W.time,text]);if(H.length>16)H.splice(1,H.length-16)},
  say(t,text,kind){this.log(t,text);Folk.event(t,text,kind||'settlement')},
  /* ---------- what the place lives by ---------- */
  forces(t){const M=Settle.of(t).filter(b=>b.done&&!b.gone),n=Math.max(1,t.members.size),c=k=>{let q=0;for(const b of M)if(k(b))q++;return q},cat=(...a)=>c(b=>a.includes(SHELTER[b.kind].cat)),R=typeof Routes!=='undefined'?Routes.of(t).filter(r=>r.st!=='cut'):[],P=Sea.pier(t),sh=t.shf&&t.shf.lown>0?t.shf.last/t.shf.lown:0;
    const ro=k=>{let q=0;for(const p of Folk.member(t))if(k.test(p.role))q++;return q},wars=War.of(t).length,g=t.gov?t.gov.type:'',vas=Polity.vassals(t).length,m=t.mil&&t.mil.threat||0;
    const land=R.filter(r=>!r.sea),sea=R.filter(r=>r.sea),L=a=>a.reduce((s,r)=>s+(r.lv||1),0);
    const F={trade:L(land)*.09+c(b=>b.kind==='market_stall')*.1+c(b=>/^(inn|inn_court|trading_post|bazaar)$/.test(b.kind))*.12,sea:(P?.26+.08*(P.lv||1):0)+L(sea)*.11+Math.min(.4,sh*.8)+c(b=>/shipyard|naval_yard|lighthouse/.test(b.kind))*.14,
      craft:cat('workshop','guild')*.085+ro(/^(smith|potter|miner|weaver|carpenter)$/)/n*1.6,farm:Math.min(.75,c(b=>b.kind==='field')*3.6/n+ro(/^(farmer|herder)$/)/n*.7),war:m*.5+(wars?.25:0)+cat('military')*.06+(t.fort&&t.fort.done?.1:0),
      faith:cat('temple')*.2+c(b=>b.wonder)*.35+(g==='theocracy'?.4:0)+(t.faith?(t.faith.dev||0)*.2:0),power:(g==='kingdom'?.5:g==='lordship'?.22:0)+vas*.14+(cat('seat')?.08:0)-(t.overlord?.25:0)};
    for(const k in F)F[k]=+cl(F[k]).toFixed(2);return F},
  /* the kind changes only when another force is clearly stronger */
  kind(t){const C=this.of(t),F=C.F=this.forces(t);let b='',v=.18;for(const k in F)if(F[k]>v+(k===C.k?-.12:C.k?.05:0)){b=k;v=F[k]}if(b&&b!==C.k){const was=C.k;C.k=b;C.kT=W.time;if(was&&t.members.size>=30)this.log(t,'What had been '+Social.an(this.label(t,was).toLowerCase())+' had become '+Social.an(this.label(t,b).toLowerCase())+'.')}return C.k},
  label(t,k){const K=CITY_KIND[k||this.of(t).k];return K?(Town.is(t)?K.name:K.vil):''},
  /* ---------- the ground ---------- */
  ctx(t){const M=this.CX&&this.CX.W===W?this.CX:(this.CX={W,m:new Map()}),o=M.m.get(t.id);if(o&&o.at===t.camp.since&&W.time-o.t<DAY*.5&&W.time>=o.t)return o;const C=this.of(t),c=t.camp,x={t:W.time,at:c.since,mk:[],hi:[],bad:[],pier:null,road:null,box:t.fort&&t.fort.box,th:Math.max(t.mil&&t.mil.threat||0,War.of(t).length?.8:0),shun:C.shun||[]};
    for(const b of Settle.of(t)){if(b.gone||b.kind==='field'||b.kind==='bridge')continue;const k=SHELTER[b.kind].cat,p=[b.x,b.y];if(CITY_RX.trade.test(b.kind))x.mk.push(p);if(k==='seat'||k==='temple'||b.wonder||b.kind==='noble_house'||/^palace_/.test(b.skin||''))x.hi.push(p);if(CITY_RX.stink.test(b.kind)||k==='pen')x.bad.push([b.x,b.y,b.kind==='tannery'||b.kind==='midden'?1.3:1]);if(City.SHY.test(b.kind))x.bad.push([b.x,b.y,.35])}
    if(C.sq)x.mk.push([C.sq.x,C.sq.y],[C.sq.x,C.sq.y]);const P=Sea.pier(t);if(P&&Math.hypot(P.x-c.x,P.y-c.y)<36)x.pier=[P.x,P.y];
    let bl=0;if(typeof Routes!=='undefined')for(const r of Routes.of(t)){if(r.sea||!r.P||r.P.length<4||r.st==='cut'||(r.lv||1)<=bl)continue;const q=this.along(t,r,10);if(q){bl=r.lv||1;x.road=q;x.rid=r.id}}
    M.m.set(t.id,x);return x},
  /* the point of a trade road that lies d cells from the fire */
  along(t,r,d){const P=r.P,n=P.length/2,c=t.camp,D=i=>Math.hypot(P[i*2]/10-c.x,P[i*2+1]/10-c.y),up=D(0)<D(n-1);for(let q=0;q<n;q++){const i=up?q:n-1-q;if(D(i)>=d)return D(i)<d*1.6+4?[P[i*2]/10,P[i*2+1]/10]:null}return null},
  near(L,x,y){let d=1e9;for(const q of L){const e=Math.hypot(q[0]-x,q[1]-y);if(e<d)d=e}return d},
  /* what a plot is worth, 0..1 */
  val(t,x,y,X){X=X||this.ctx(t);const c=t.camp,r=Math.hypot(x-c.x,y-c.y),i=(y|0)*W.N+(x|0);let v=.42*Math.max(0,1-r/24)+.2*Math.exp(-this.near(X.mk,x,y)/6)+.24*Math.exp(-this.near(X.hi,x,y)/6);for(const b of X.bad){const d=Math.hypot(b[0]-x,b[1]-y);if(d>.3&&d<8)v-=.16*b[2]*Math.exp(-d/2.6)}
    const B=X.box;if(B)v+=x>B[0]&&x<B[2]&&y>B[1]&&y<B[3]?.1+.14*X.th:-.06-.1*X.th;if(Eco.Ac&&Eco.Ac[i]===1)v+=.05;if(Env.Wd&&Env.Wd[i]<1.6)v-=.06;for(const s of X.shun)if(Math.hypot(s.x-x,s.y-y)<s.r)v-=.2;return cl(v+.1)},
  /* what draws a building of this kind to a plot or keeps it off (lower is better; added to the distance in cells) */
  pull(t,kind,x,y,X){const d=SHELTER[kind];if(!d)return 0;const c=t.camp,C=this.of(t),v=this.val(t,x,y,X),r=Math.hypot(x-c.x,y-c.y);let s=0;for(const q of X.shun)if(Math.hypot(q.x-x,q.y-y)<q.r)s+=3;
    if(this.SHY.test(kind)){s+=v*13-r*.35;const B=X.box;if(C.fire&&B&&x>B[0]&&x<B[2]&&y>B[1]&&y<B[3])s+=7;return s-(X.pier?2*Math.exp(-this.near([X.pier],x,y)/5):0)}
    if(CITY_RX.trade.test(kind)||d.cat==='market'){if(C.sq)s-=5*Math.exp(-Math.hypot(C.sq.x-x,C.sq.y-y)/4);if(X.road)s-=3.6*Math.exp(-this.near([X.road],x,y)/5);if(X.pier&&(C.F.sea||0)>(C.F.trade||0)*.7)s-=5*Math.exp(-this.near([X.pier],x,y)/6);return s}
    if(/warehouse|smokehouse|cooperage|shipyard|net/.test(kind)&&X.pier)return s-6*Math.exp(-this.near([X.pier],x,y)/6);
    if(CITY_RX.stink.test(kind)||d.cat==='workshop'){s+=v*6;const w=Env.Wd?Env.Wd[(y|0)*W.N+(x|0)]:9;if(kind==='tannery'&&w<4)s-=2;if(C.fire&&CITY_RX.fire.test(kind)&&r<9)s+=5;return s}
    if(d.cat==='military')return X.box?s+2.5*Math.min(Math.abs(x-X.box[0]),Math.abs(x-X.box[2]),Math.abs(y-X.box[1]),Math.abs(y-X.box[3]))*.4-2:s;
    if(d.cat==='seat'||d.cat==='temple'||kind==='noble_house')return s-v*5;
    if(d.cat==='shelter')return s-v*(d.cap>=9||/mansion|courtyard|merchant|turret/.test(kind)?5:1.5);
    return s},
  /* ---------- where a house can still go ---------- */
  test(t,x,y,foot,reg,g){if(!Folk.ok(x,y)||x<4||y<4||x>W.N-5||y>W.N-5||Eco.region(x,y)!==reg&&Eco.region(x,y+.6)!==reg||!Settle.siteOk(x,y,foot))return false;if(t.holy&&Sanctum.inside(t.holy,x,y,foot*.5+.5)||(t.graves||[]).some(q=>Math.hypot(q.x-x,q.y-y)<foot*.5+.3)||typeof Fort!=='undefined'&&Fort.blocks(x,y,foot<2?foot*.45+.15:foot*.45+.8))return false;   /* huts lean against the wall */
    const O=Polity.own,o=O?O[(y|0)*W.N+(x|0)]:0;if(o&&o!==t.id)return false;const w=foot*1.3;for(const b of Settle.list){const dx=Math.abs(b.x-x),dy=Math.abs(b.y-y);if(dx>9||dy>9)continue;if(Math.hypot(dx,dy*1.3)<(Settle.def(b).foot+foot)*(g||.5)+.15)return false;if(b.kind==='field'&&dx<1.2+foot*.5&&y>b.y-2.1&&y<b.y+1.1)return false}return w>0},
  /* the places outside where a town goes on: along its trade roads, by the pier, at the far fields, at the mine */
  anchors(t,X){const c=t.camp,A=[],R=Streets.has(t)?Streets.R[t.street.stage]:9,far=X.th>.5?R+9:42,add=(k,p,w,id)=>{if(!p)return;const d=Math.hypot(p[0]-c.x,p[1]-c.y);if(d<far&&d>3)A.push({k,x:p[0],y:p[1],s:w-d*(.045+X.th*.08),id})};
    if(typeof Routes!=='undefined')for(const r of Routes.of(t)){if(r.sea||!r.P||r.P.length<4)continue;for(const d of[R*.8,R+4,R+10,R+17])add('road',this.along(t,r,d),1.6+(r.lv||1)*.35,r.id)}
    if(X.pier)add('pier',X.pier,2.6);for(const b of Settle.of(t)){if(!b.done||b.gone)continue;if(b.kind==='farmstead')add('field',[b.x,b.y],1.5);else if(b.lode||b.afar)add('mine',[b.x,b.y],1.4);else if(this.SHY.test(b.kind)&&Math.hypot(b.x-c.x,b.y-c.y)>R)add('more',[b.x,b.y],1.9)}
    const F=Settle.of(t).filter(b=>b.kind==='field'&&!b.gone&&Math.hypot(b.x-c.x,b.y-c.y)>7);if(F.length){const f=F.reduce((a,b)=>Math.hypot(b.x-c.x,b.y-c.y)>Math.hypot(a.x-c.x,a.y-c.y)?b:a);add('field',[f.x,f.y],1.5)}
    /* no road, no field: open country all round, the nearer the better */
    for(let k=0;k<8;k++){const a=k*.785+(t.id%8)*.1;for(const d of[R+4,R+11])add('open',[c.x+Math.cos(a)*d,c.y+Math.sin(a)*d],.7)}
    return A.sort((a,b)=>b.s-a.s)},
  far(t,foot){const C=this.of(t);if(C.farT>W.time)return null;const X=this.ctx(t),c=t.camp,reg=Eco.region(c.x,c.y),A=this.anchors(t,X),n0=(C.fi||0)%Math.max(1,A.length);let tries=0;const was=Settle.sk,lo=typeof Streets!=='undefined'?Streets.loose:0;Settle.sk=1.12;Streets.loose=1;
    try{for(let q=0;q<A.length&&tries<300;q++){const a=A[(n0+q)%A.length];C.fi=(n0+q)%A.length;if(Eco.region(a.x,a.y)!==reg&&a.k!=='pier')continue;for(let k=0;k<44;k++){tries++;const h=k*2.39996+t.id,r=1.6+Math.sqrt(k)*1.12,x=a.x+Math.cos(h)*r,y=a.y+Math.sin(h)*r*.86;if(!this.test(t,x,y,foot,reg,.47))continue;Streets.yield(x,y,foot);this.stats.far++;return[x,y,a]}}}finally{Settle.sk=was;Streets.loose=lo}
    if(!A.length||C.fi>=A.length-1){C.fi=0;C.farT=W.time+DAY*3}return null},
  /* ---------- what the poor can afford ---------- */
  cheap(t){const r=t.res||{},cold=Env.temp(Eco.idx(t.camp),true)<.34;return cold||(r.thatch||0)<5?'turf_hut':'shack'},
  /* is there timber for this house, or will it be soon? */
  poor(t,kind){const c=SHELTER[kind]&&SHELTER[kind].cost||{},r=t.res||{};for(const k of['wood','stone','clay','hides'])if((c[k]||0)>(r[k]||0)+.5)return true;return false},
  less(t){let n=0;for(const p of Folk.member(t))if(p.age>=3&&!p.home&&!p.trip&&!p.war&&!p.ship)n++;return n},
  /* families without a roof do not wait: each puts up its own hut, up to six at a time in a large town */
  build(t,B,ppl){const U=Urban.of(t),L=U.own||(U.own=[]);if(!this.set(t)||Econ.days(t)<.5)return;let going=0,room=0;for(const id of L){const b=Settle.byId.get(id);if(b&&!b.done&&!b.gone){going++;room+=Settle.def(b).cap||0}}const m=Settle.byId.get(t.project);if(m&&!m.done&&!m.gone)room+=Settle.def(m).cap||0;
    const less=this.less(t);for(let k=0;k<2;k++){if(less-room<3||going>=Math.min(6,1+Math.ceil(less/16)))return;const kind=this.cheap(t),keep=t.project,b=Settle.start(t,kind,'a family without a roof built what it could',{});t.project=keep;if(!b)return;b.own=1;L.push(b.id);going++;room+=SHELTER[kind].cap;this.stats.shack++}},
  /* how much may be built onto a house: where most of the ground is taken, houses are divided into rooms and grow upwards; it is close, dirty living (Urban.filthy) */
  floors(t){const e=t.era||1,full=(t.homeless||0)>t.members.size*.1;return full?(e>=4?3:e>=3?2:1):e>=3?1:.6},
  /* clay and straw will do for a room behind a house too, where there is no timber */
  clay(t){if((t.res.thatch||0)<26||W.time-(t.extT||-1e9)<DAY*2/(1+Math.min(4,(t.homeless||0)/15)))return null;const top=this.floors(t),b=Settle.of(t).filter(b=>b.done&&!b.abandoned&&!(b.dmg>.2)&&Housing.kind(b.kind)&&!b.low&&(b.ext||0)+2<=Math.max(2,SHELTER[b.kind].cap*top)).sort((a,b)=>(a.ext||0)-(b.ext||0))[0];if(!b)return null;t.res.thatch-=14;Econ.flow(t,'thatch',-14);t.extT=W.time;b.ext=(b.ext||0)+2;const d=Settle.def(b);b.bdef=Object.assign({},d,{cap:d.cap+2});this.stats.clay++;return b},
  /* ---------- living where one works ---------- */
  rooms(b){if(!b.done||b.gone||b.abandoned||b.afar||b.lode||b.pier||b.dmg>.5)return 0;const d=Settle.def(b);if(d.cap||d.natural)return 0;if(/^(inn|inn_court)$/.test(b.kind))return 5;if(/^(stone_barracks|soldiers_hall)$/.test(b.kind))return 8;if(/mine|wash_house/.test(b.kind))return 0;return this.LODGE[d.cat]||0},
  lodge(t,ppl,was){const L=Settle.of(t).filter(b=>this.rooms(b));if(!L.length)return 0;for(const b of L)b.res=[];const free=b=>this.rooms(b)-b.res.reduce((n,i)=>n+((Folk.byId.get(i)||{age:9}).age>=3?1:0),0),put=(p,b)=>{b.res.push(p.id);p.home=b.id;for(const k of p.sex==='F'?p.kids:[]){const q=Folk.byId.get(k);if(q&&!q.home&&q.tribe===t.id&&q.age<3){q.home=b.id;b.res.push(q.id)}}};let n=0;const O=ppl.filter(p=>!p.home&&p.age>=3&&!p.ship);
    for(const p of O){const b=L.find(b=>b.id===was.get(p.id));if(b&&free(b)>0&&(!/barracks|soldiers/.test(b.kind)||this.arms(p))){put(p,b);n++}}
    for(const p of O){if(p.home)continue;const q=Folk.byId.get(p.partner),h=q&&q.home&&L.find(b=>b.id===q.home),ar=this.arms(p),b=h&&free(h)>0?h:L.find(b=>free(b)>0&&(/barracks|soldiers/.test(b.kind)?ar:1));if(b){put(p,b);n++}}
    return n},
  arms(p){return!!(p.unit||p.mc||/warrior|guard|soldier/.test(p.role||''))},
  beds(t){let n=0;for(const b of Settle.of(t))n+=/barracks|soldiers/.test(b.kind)?(b.res||[]).length:this.rooms(b);return n},
  /* ---------- rich and poor change places ---------- */
  hood(b){return b.hh&&b.done&&!b.gone&&!b.abandoned&&SHELTER[b.kind].cat==='shelter'&&!SHELTER[b.kind].noble&&!SHELTER[b.kind].natural&&!/^(chief_lodge|priest_house|farmstead)$/.test(b.kind)&&!/^palace_/.test(b.skin||'')},
  worth(t,b,X){return this.val(t,b.x,b.y,X)+(this.SHY.test(b.kind)?-.3:0)+(SHELTER[b.kind].cost.stone>3?.1:0)+Math.min(.1,(SHELTER[b.kind].era||2)*.02)},
  flit(t){const X=this.ctx(t),L=Settle.of(t).filter(b=>this.hood(b));if(L.length<5)return 0;const n=L.length-1,rk=(a,f)=>{const m=new Map();a.slice().sort((p,q)=>f(p)-f(q)).forEach((b,i)=>m.set(b,i/n));return m},V=rk(L,b=>this.worth(t,b,X)),R=rk(L,b=>b.hh.w),big=b=>(b.res||[]).reduce((s,i)=>s+((Folk.byId.get(i)||{age:9}).age>=3?1:0),0);
    let A=null,B=null,bs=.7;for(const a of L){const up=R.get(a)-V.get(a);if(up<.25||a.hh.w<1.6)continue;for(const b of L){if(b===a)continue;const dn=V.get(b)-R.get(b);if(dn<.2||V.get(b)-V.get(a)<.25||up+dn<=bs||a.hh.w-b.hh.w<.9||big(a)>Settle.def(b).cap||big(b)>Settle.def(a).cap)continue;bs=up+dn;A=a;B=b}}
    if(!A)return 0;const pay=Math.min(1,(A.hh.w-B.hh.w)*.22),ha=A.hh,hb=B.hh,ra=A.res,rb=B.res;ha.w-=pay;hb.w+=pay;A.hh=hb;B.hh=ha;A.res=rb;B.res=ra;for(const i of ra){const p=Folk.byId.get(i);if(p){p.home=B.id;if(p.inside===A.id)p.inside=0}}for(const i of rb){const p=Folk.byId.get(i);if(p){p.home=A.id;if(p.inside===B.id)p.inside=0}}
    this.stats.flit++;const C=this.of(t);C.fl=(C.fl||0)+1;const p=Folk.byId.get(ha.head),q=Folk.byId.get(hb.head);if(p)Folk.note(p,'Bought a better house from '+(q?q.name:'a poorer family'));if(q)Folk.note(q,'Sold the house to '+(p?p.name:'a richer family')+' and moved to a cheaper street');
    Doings.say(t,'flit',YEAR*14,'At '+t.camp.name+' the rich have begun to buy the houses near the '+(X.hi.length?'seat and the temple':'market')+', and the poor move to where it stinks and costs little.','life');return 1},
  /* ---------- the quarters as they have come about ---------- */
  CELL:5,cell(t,x,y){return[Math.round((x-t.camp.x)/this.CELL),Math.round((y-t.camp.y)/this.CELL)]},
  sort(q,X,R,t){const c=t.camp,x=c.x+q.i*this.CELL,y=c.y+q.j*this.CELL,r=Math.hypot(x-c.x,y-c.y),out=X.box?q.out>q.n*.5:r>R+4;if(q.sea)return'harbour';if(r<2.5)return'square';if(q.seat)return'seat';if(q.trade>=2)return'market';if(out&&r>R+7&&q.h)return'hamlet';if(out&&q.h)return'suburb';if(q.faith&&q.h<3)return'faith';if(q.craft>=2||q.craft&&q.h<2)return'craft';if(q.war>=2&&q.h<2)return'war';if(q.trade&&q.h<2)return'market';if(!q.h)return'';
    if(q.sh>=q.h*.6||q.wn&&q.w<q.av*.62)return'poor';if(q.w>q.av*1.38&&q.w>2.2)return'rich';return'common'},
  survey(t){const C=this.of(t),X=this.ctx(t),M=new Map(),R=Streets.has(t)?Streets.R[t.street.stage]:9,at=(b)=>{const[i,j]=this.cell(t,b.x,b.y),k=i+','+j;let q=M.get(k);if(!q)M.set(k,q={i,j,n:0,h:0,p:0,ws:0,wn:0,sh:0,trade:0,craft:0,sea:0,seat:0,faith:0,war:0,out:0});return q},B=X.box;let ws=0,wn=0;C.sT=W.time;
    for(const b of Settle.of(t)){if(!b.done||b.gone||b.abandoned||b.kind==='field'||b.kind==='bridge'||SHELTER[b.kind].natural||b.item)continue;const q=at(b),d=SHELTER[b.kind],k=d.cat;q.n++;if(B&&(b.x<B[0]||b.x>B[2]||b.y<B[1]||b.y>B[3]))q.out++;
      if(CITY_RX.sea.test(b.kind))q.sea++;else if(CITY_RX.trade.test(b.kind)&&k!=='shelter')q.trade++;else if(k==='workshop'||k==='guild'||k==='mill')q.craft++;else if(k==='seat'||/^palace_/.test(b.skin||''))q.seat++;else if(k==='temple'||b.wonder)q.faith++;else if(k==='military')q.war++;
      if(k==='shelter'){q.h++;q.p+=(b.res||[]).length;if(this.SHY.test(b.kind))q.sh++;if(b.hh){q.ws+=b.hh.w;q.wn++;ws+=b.hh.w;wn++}}}
    const av=wn?ws/wn:1,G=[...M.values()];C.av=+av.toFixed(2);for(const q of G){q.w=q.wn?q.ws/q.wn:av*.6;q.av=av;q.k=this.sort(q,X,R,t)}
    /* cells of one kind that touch are one quarter */
    const T=[],seen=new Set();for(const s of G){if(!s.k||seen.has(s))continue;const Q=[s],a=[];seen.add(s);while(Q.length){const q=Q.pop();a.push(q);for(const o of G)if(!seen.has(o)&&o.k===s.k&&Math.abs(o.i-q.i)<2&&Math.abs(o.j-q.j)<2){seen.add(o);Q.push(o)}}const S=f=>a.reduce((n,q)=>n+f(q),0),n=S(q=>q.n);if(n<(/^(harbour|seat|square|faith)$/.test(s.k)?1:2))continue;
      const wn=S(q=>q.wn);T.push({k:s.k,x:+(t.camp.x+S(q=>q.i*q.n)/n*this.CELL).toFixed(1),y:+(t.camp.y+S(q=>q.j*q.n)/n*this.CELL).toFixed(1),c:a.map(q=>[q.i,q.j]),h:S(q=>q.h),p:S(q=>q.p),o:n-S(q=>q.h),w:wn?+(S(q=>q.ws)/wn).toFixed(2):0,sh:S(q=>q.sh)})}
    /* which of them was there before: most cells in common */
    const old=C.D.slice(),first=!C.D.length&&!C.seen;C.seen=1;C.D=T.sort((a,b)=>b.h+b.o-a.h-a.o).slice(0,14);for(const d of C.D){let b=null,bv=0;for(const o of old){if(o.k!==d.k&&!(/^(poor|common|rich)$/.test(o.k)&&/^(poor|common|rich)$/.test(d.k))||o.k===d.k&&d.k==='square')if(o.k!==d.k)continue;let v=0;for(const[i,j]of d.c)for(const[u,w]of o.c)if(i===u&&j===w)v++;v+=o.k===d.k?.5:0;if(v>=1&&v>bv){bv=v;b=o}}
      if(b){old.splice(old.indexOf(b),1);d.id=b.id;d.n=b.n;d.at=b.at;if(b.k!==d.k)this.turn(t,d,b)}else{d.id=C.nid++;d.at=W.time;d.n=this.name(t,d,C);if(!first&&d.k!=='square')this.born(t,d,X)}}
    this.stats.quarters=C.D.length;return C.D},
  h(t,k){const v=Math.sin((t.id+3)*91.7+(t.camp.x|0)*17.3+k*37.9)*43758.5453;return v-Math.floor(v)},
  name(t,d,C){const de=Streets.dry(t)?1:0,used=new Set(C.D.map(o=>o.n).filter(Boolean)),q=Streets.has(t)&&Streets.quarter(t,d.x,d.y);if(d.k==='square')return Streets.has(t)?t.street.sq[t.street.stage>1?1:0]:'the fire';
    if(q&&!used.has(q.name)&&({craft:'craft',harbour:'water',rich:'high',seat:'high',faith:'high'}[d.k]===q.role||d.k==='common'&&q.role!=='high'))return q.name;
    if(d.k==='hamlet'){const N=DISTRICT_NAMES.hamlet[de];for(let i=0;i<N.length;i++){const n=N[(d.id+i)%N.length]+' '+t.camp.name;if(!used.has(n))return n}}
    const N=DISTRICT_NAMES[d.k][de],i0=Math.floor(this.h(t,d.id)*N.length);for(let i=0;i<N.length;i++)if(!used.has(N[(i0+i)%N.length]))return N[(i0+i)%N.length];const r=C.roman=(C.roman||1)+1;return N[i0]+' '+r},
  /* why it is there */
  why(t,d,X){X=X||this.ctx(t);const c=t.camp,nr=(p,r)=>p&&Math.hypot(p[0]-d.x,p[1]-d.y)<r;switch(d.k){case'harbour':return'the ships are unloaded there';case'market':return nr(X.road,8)?'the trade road comes in there':nr(X.pier,9)?'the goods come up from the pier':'the stalls drew the inns and stores to them';case'craft':return'the smoke and the smell were kept away from the good streets';
      case'rich':return'the ground near the '+(this.near(X.hi,d.x,d.y)<8?'seat and the temple':'market')+' is dear, and only the rich can pay for it';case'poor':return this.near(X.bad.filter(b=>b[2]>.5),d.x,d.y)<6?'nobody else wants to live beside the forges and the pens':'the ground at the edge costs nothing';
      case'faith':return'the houses of the altar stand there';case'seat':return'whoever rules lives there, and whoever wants something from them';case'war':return'the soldiers live behind the wall they guard';
      case'suburb':return nr(X.road,12)?'inside there was no ground left, and the road brings work':nr(X.pier,10)?'inside there was no ground left, and there is work at the pier':'inside there was no ground left';case'hamlet':return Settle.of(t).some(b=>b.kind==='field'&&Math.hypot(b.x-d.x,b.y-d.y)<9)?'the far fields are a long walk from the town':'the town had no ground left for them'}
    return'families built next to those they knew'},
  born(t,d,X){if(t.members.size<18||d.h+d.o<2)return;const n=d.n;this.say(t,(d.k==='hamlet'?'A hamlet has grown up at '+n:d.k==='suburb'?'A suburb has grown up outside '+t.camp.name+', called '+n:'A new quarter has formed in '+t.camp.name+', '+n)+': '+this.why(t,d,X)+'.')},
  /* the same streets, other people */
  turn(t,d,b){if(d.h<3||W.time-(b.tT||-1e9)<YEAR*8)return;d.tT=W.time;const p={rich:3,common:2,poor:1};if(p[d.k]&&p[b.k])this.say(t,p[d.k]>p[b.k]?(d.k==='rich'?'The rich have moved to '+d.n+' in '+t.camp.name+'.':'Things have gone better for the people of '+d.n+' in '+t.camp.name+'.'):(d.k==='poor'?cap(d.n)+' in '+t.camp.name+' has become a quarter of the poor.':'The rich have left '+d.n+' in '+t.camp.name+'.'))},
  at(t,x,y){const C=t&&t.city;if(!C||C.at!==t.camp.since||!C.D.length)return null;const[i,j]=this.cell(t,x,y);return C.D.find(d=>d.c.some(q=>q[0]===i&&q[1]===j))||null},
  /* ---------- day by day ---------- */
  day(t){if(!this.set(t)||!t.members.size)return;const C=this.of(t);if(W.time-C.sT>YEAR*.25||W.time<C.sT){this.kind(t);this.survey(t)}if(W.time-C.fT>YEAR/12||W.time<C.fT){C.fT=W.time;this.flit(t)}if(typeof CityFate!=='undefined')CityFate.day(t,C)},
  mend(){const num=v=>typeof v==='number'&&isFinite(v),ar=Array.isArray;for(const t of Folk.tribes.values()){const C=t.city;if(C==null)continue;if(typeof C!=='object'||!num(C.at)){t.city=undefined;continue}C.F=C.F&&typeof C.F==='object'?C.F:{};C.D=ar(C.D)?C.D.filter(d=>d&&DISTRICT[d.k]&&num(d.x)&&num(d.y)&&ar(d.c)&&typeof d.n==='string'):[];C.H=ar(C.H)?C.H.filter(h=>ar(h)&&num(h[0])&&typeof h[1]==='string'):[];C.W=ar(C.W)?C.W.filter(w=>w&&ar(w.b)&&w.b.length===4&&w.b.every(num)):[];if(!num(C.nid))C.nid=1+C.D.length;if(!num(C.sT))C.sT=0;if(!num(C.fT))C.fT=0;if(!CITY_KIND[C.k])C.k='';if(C.sq&&!num(C.sq.x))C.sq=null;if(C.shun&&!ar(C.shun))C.shun=null;for(const k of['X','fire','id','re'])if(C[k]!=null&&typeof C[k]!=='object')C[k]=null}},
};
SAVE_MODS.City=[()=>City,'off CX LODGE SHY CELL D'];
DV.on('worldReset',()=>City.reset());
DV.on('simStep',()=>{if(City.off||!W||W.time-City.D<DAY&&W.time>=City.D)return;City.D=W.time;Turns.go('city',[...Folk.tribes.values()],DAY*.7,t=>City.day(t))});
{/* the plots of the streets are weighed by what a place is for */
 const P0=Streets.plots;Streets.plots=function(t,kind,foot){const L=P0.apply(this,arguments);if(City.off||!L.length)return L;const X=City.ctx(t);for(const q of L)q[2]+=City.pull(t,kind,q[0],q[1],X);return L.sort((a,b)=>a[2]-b[2])};
 /* the name of a grown quarter goes before the planned one */
 const A0=Streets.address;Streets.address=function(t,b){const a=A0.apply(this,arguments);if(!a||City.off)return a;const d=City.at(t,b.x,b.y);if(d&&a.q)a.q=Object.assign({},a.q,{name:d.n});return a};
 /* without timber the poor build poor; and no house comes down for a better one while people sleep in the open */
 const N0=Settle.need;Settle.need=function(t,ppl,mine,cap,beds){const w=N0.apply(this,arguments);if(City.off||!w||!SHELTER[w.kind]||SHELTER[w.kind].cat!=='shelter'||w.replace||SHELTER[w.kind].portable||!City.set(t))return w;return beds>cap+2&&City.poor(t,w.kind)?{kind:City.cheap(t),why:'there is no timber for a proper house, and people sleep in the open'}:w};
 const S0=Settle.start;Settle.start=function(t,kind,why,o){const d=SHELTER[kind];if(City.off||!d||d.cat!=='shelter'||!t.camp)return S0.apply(this,arguments);
  if(o&&o.replace&&!(typeof Renewal!=='undefined'&&Renewal.go)){const old=this.byId.get(o.replace);if(old&&!old.gone&&SHELTER[old.kind].cat==='shelter'&&(City.poor(t,kind)||(t.homeless||0)>t.members.size*.12)){old.stay=W.time;City.stats.held++;return null}}
  const r=S0.apply(this,arguments);if(r||!Housing.kind(kind)||o&&(o.xy||o.at||o.replace)||!City.set(t)||(t.homeless||0)<2&&Settle.cap(t)>t.members.size)return r;
  const p=City.far(t,d.foot)||!City.SHY.test(kind)&&City.far(t,SHELTER.shack.foot);if(!p){City.clay(t);return null}const k=d.foot>2.1&&!City.test(t,p[0],p[1],d.foot,Eco.region(t.camp.x,t.camp.y),.47)?City.cheap(t):kind,b=S0.call(this,t,k,why,{xy:[p[0],p[1]]});return b};
 const H0=Urban.homes;Urban.homes=function(t,B,ppl){const r=H0.apply(this,arguments);if(!City.off)City.build(t,B,ppl);return r};
 const C0=Settle.cap;Settle.cap=function(t){return C0.apply(this,arguments)+(City.off?0:City.beds(t))};
 const M0=Settle.homes;Settle.homes=function(t,ppl,mine){if(City.off||!City.set(t))return M0.apply(this,arguments);const was=new Map();for(const p of ppl)if(p.home)was.set(p.id,p.home);const r=M0.apply(this,arguments);const C=City.of(t);C.lodge=City.lodge(t,ppl,was);return r};
 /* straw and sticks */
 const F0=Disaster.flam;Disaster.flam=function(b){const v=F0.apply(this,arguments);return City.off?v:b.kind==='shack'?1.5:b.kind==='turf_hut'?.5:b.tile?v*.45:v};
 const Q0=Urban.filthy;Urban.filthy=function(t,B,ppl){Q0.apply(this,arguments);if(City.off)return;let n=0,x=0;for(const b of B){if(b.kind==='shack')n++;const c=SHELTER[b.kind].cap;if(b.ext>c)x+=b.ext-c}if(n||x)this.of(t).filth=cl(this.of(t).filth+Math.min(.014,n*.0012+x/Math.max(20,ppl.length)*.012))};
 /* in the desert a hut is of clay */
 const K0=Skins.pick;Skins.pick=function(b){if(b&&City.SHY.test(b.kind||'')){const t=Folk.tribes.get(b.tribe);return t&&Skins.desert(t)?'d_adobe_hut':SKIN_DEFAULT[b.kind]}return K0.apply(this,arguments)};
 const A1=Settle.add;Settle.add=function(o){if(o&&City.SHY.test(o.kind||'')&&!o.skin){const t=Folk.tribes.get(o.tribe);o=Object.assign({},o,{skin:t&&Skins.desert(t)?'d_adobe_hut':SKIN_DEFAULT[o.kind]})}return A1.call(this,o)}}

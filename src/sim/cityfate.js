/* ---- src/sim/cityfate.js ---- */
'use strict';
/* ===== What happens to a town over the generations =====
   townplan.js lets a town grow. This is what changes its shape for good:
     Walls        houses spread past the gate first; only when enough people live out there, and there is danger or stone to spare, is the wall
                  carried further out. The line of the old one is remembered and becomes a street.
     Inner fields a full town with bread in store gives up the fields inside its wall for houses.
     Fire         a town that lost a good part of itself to fire is not built up again as it was: the ruins are cleared, the main streets are laid
                  wider, roofs are of tile and clay where there are any, straw huts are kept outside the wall, forges and kilns are moved from the
                  middle. All of that slows the next fire (Disaster.flam).
     Earthquake   the ground where most houses fell is shunned for two generations, new houses are built low and braced (they take less from the
                  next one) and get no upper floors, and if the square itself lay there, the market moves.
     Abandoned    a town that is left keeps its street plan and its quarters in the ground (Sites, s.city). Good places draw people back: wells,
                  cut stone, open ground. Whoever settles there lights the fire on the old square and builds along the old streets.
     Capitals     where a ruler with lords under him sits for years, the town takes on a look of its own: the stone or timber of the land and the
                  taste of the house that rules. The same few kinds of houses, paved streets, a fountain on the square, old houses rebuilt to match.
                  When the seat is lost the look stays, but nothing is added to it.
   State: t.city.{W:[{b box,at,to,st}] old walls, X losses not yet reckoned, fire:{at,n}, wide, tile, shun:[{x,y,r,at}], sq:{x,y,at}, id:{at,y years as a capital,m stone|timber|brick|desert,
   lv,by}, re: laid on an older town} */
Object.assign(HIST_TYPES,{rebuilt:{n:'A town is built anew',g:'works',c:'#d5b06f'},refound:{n:'A lost town lives again',g:'rise',c:'#8fb8a0'},capital:{n:'A capital finds its face',g:'works',c:'#c9b458'},walled:{n:'The walls are carried further out',g:'works',c:'#a8a08c'}});
Object.assign(HIST_BASE,{rebuilt:16,refound:18,capital:18,walled:10});
const CITY_LOOK={
  stone:{name:'grey stone',k:{3:['stone_cottage'],4:['stone_house','hall_house','arcade_house']},tex:'stone',text:'houses of grey stone with slate roofs'},
  timber:{name:'timber frames',k:{3:['timber_house2','thatch_house'],4:['gable_house','tudor_house','corner_house']},tex:'cobble',text:'tall timber-framed houses with white walls'},
  brick:{name:'red roofs',k:{3:['thatch_house2','stone_cottage'],4:['brick_house','burgher_house','courtyard_house']},tex:'cobble',text:'brick walls and red tiled roofs'},
  desert:{name:'pale clay',k:{},tex:'stone',text:'pale clay walls round shaded courts'}};
const CityFate={
  LV:[0,4,16,40],
  day(t,C){if(C.X&&W.time-C.X.at>DAY*2.5&&!Settle.of(t).some(b=>b.blaze>0))this.reckon(t,C);
    const o=C.W[C.W.length-1];if(o&&!o.st&&t.fort&&t.fort.done&&!t.fort.prev){o.st=1;this.ringroad(t,C,o)}
    this.capital(t,C);if(Roofs.tight(t)||(t.homeless||0)>t.members.size*.25)this.infield(t,C);
    if(C.shun){C.shun=C.shun.filter(s=>W.time-s.at<YEAR*50);if(!C.shun.length)C.shun=null}},
  /* ---------- walls ---------- */
  outside(t){const f=t.fort,o={h:0,p:0,L:[]};if(!f||!f.box)return o;const[x0,y0,x1,y1]=f.box;for(const b of Settle.of(t)){if(b.kind==='field'||b.kind==='bridge'||b.abandoned||b.gone||!b.done||b.pier||b.kind==='farmstead')continue;const dx=Math.max(x0-b.x,b.x-x1,0),dy=Math.max(y0-b.y,b.y-y1,0);if(dx+dy>.3&&dx<12&&dy<12){o.h++;o.p+=(b.res||[]).length;o.L.push(b)}}return o},
  /* whether it is time: enough outside, and a reason to fear or the stone to spare */
  outgrown(t){const f=t.fort,o=this.outside(t);if(o.h<3)return false;const th=Math.max(t.mil&&t.mil.threat||0,War.of(t).length?.7:0,W.time-(t.sackT||-1e9)<YEAR*10?.6:0),y=(W.time-(f.at||f.since||0))/YEAR,S=FORT_STYLES[f.style];if(War.of(t).length&&(t.res[S.mat]||0)<S.cost*4)return false;
    return y>3&&th>.4||y>10&&o.p>=t.members.size*.2||y>10&&o.h>=6&&(t.res[S.mat]||0)>S.cost*6},
  area(b){return(b[2]-b[0])*(b[3]-b[1])},
  widened(t,old){const f=t.fort;if(!f||!f.box||!old||!old.box||!old.done)return;const C=City.of(t),a=this.area(old.box),b=this.area(f.box);if(b<a*1.12)return;C.W.push({b:old.box.map(v=>+v.toFixed(1)),at:old.since||old.at||0,to:W.time});if(C.W.length>4)C.W.shift();
    const inn=C.D.filter(d=>(d.k==='suburb'||d.k==='hamlet')&&d.x>f.box[0]&&d.x<f.box[2]&&d.y>f.box[1]&&d.y<f.box[3]).map(d=>d.n),o=this.outside(Object.assign({},{id:t.id,fort:old})),g=Math.round((b/a-1)*100),txt='The wall of '+t.camp.name+' is carried further out, round '+g+'% more ground'+(inn.length?', to take in '+(inn.length>1?inn.slice(0,-1).join(', ')+' and '+inn[inn.length-1]:inn[0]):'')+'.';City.log(t,txt);
    Historian.file('walled',{key:'walled:'+t.id+':'+Math.floor(W.time/DAY),P:[[t.id,'s']],t,k:'building',imp:2,x:t.camp.x,y:t.camp.y,text:txt,x0:Math.min(10,g*.1),Y:o.p?[['said',.8,1,0,o.p+(o.p===1?' person lived':' people lived')+' outside it']]:[]})},
  /* the old line, once the new wall stands: a street where the wall was */
  ringroad(t,C,w){const P=Streets.has(t)&&t.street;if(!P||P.stage<2||P.S.length>=26)return;const c=t.camp,B=[];for(const b of Settle.list){if(b.gone||b.item||b.kind==='bridge'||Math.abs(b.x-c.x)>30||Math.abs(b.y-c.y)>30)continue;const f=Settle.wide(b);B.push(b.kind==='field'?[b.x-1.4,b.x+1.4,b.y-1.9,b.y+.2]:[b.x-f*.36-.4,b.x+f*.36+.4,b.y-.3-f*.36-.4,b.y-.3+f*.36+.4])}
    const de=Streets.dry(t),nm=de?'Old Wall Street':'Wallgate';let n=0;for(const s of P.S.slice()){if(s.k==='lane'||n>=3)continue;const sd=s.d[1]>.5?0:s.d[0]>.5?1:s.d[1]<-.5?2:3,at=[w.b[3],w.b[2],w.b[1],w.b[0]][sd],i=s.ax==='y'?1:0,k=s.p.findIndex(p=>sd===0||sd===1?p[i]>=at-1:p[i]<=at+1);if(k<6)continue;const[x,y]=s.p[k];
      for(const e of[1,-1]){const ax=i?e:0,ay=i?0:e;if(Streets.near(t,x+ax*3,y+ay*3,2)&&Streets.near(t,x+ax*5,y+ay*5,2))continue;const p=Streets.run(t,x,y,ax,ay,11,B,.3,0,1);if(p.length<9)continue;P.S.push({id:P.S.length,k:'lane',name:nm,par:s.id,at:k,lv:P.stage,p,ax:i?'x':'y',d:[ax,ay]});n++}}
    if(n){P.rev++;City.say(t,'Where the old wall of '+t.camp.name+' had stood, a street was left: '+nm+'.','settlement')}},
  /* ---------- fields inside the wall ---------- */
  infield(t,C){if(W.time-(C.inT||-1e9)<YEAR*.35||Econ.days(t)<5||t.members.size<30)return;const F=Settle.of(t).filter(b=>b.kind==='field'&&!b.gone);if(F.length<3)return;C.inT=W.time;const c=t.camp,B=t.fort&&t.fort.box,f=F.filter(b=>B?b.x>B[0]&&b.x<B[2]&&b.y>B[1]&&b.y<B[3]:Math.hypot(b.x-c.x,b.y-c.y)<13).sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y))[0];if(!f||C.infl>=F.length+2)return;
    const x=f.x,y=f.y-.75,L=Settle.list;Settle.list=L.filter(b=>b!==f);Settle.rdM=null;Streets.loose=1;const sk=Settle.sk;Settle.sk=1.1;let k=null;try{const w=[(t.era||1)>=3&&!City.poor(t,Tech.house(t,Settle.of(t)))?Tech.house(t,Settle.of(t)):null,City.cheap(t),'shack'];for(const q of w)if(q&&City.test(t,x,y,SHELTER[q].foot,Eco.region(c.x,c.y),.46)){k=q;break}}finally{Settle.list=L;Settle.rdM=null;Settle.sk=sk;Streets.loose=0}if(!k)return;
    if(f.stage==='ripe'&&f.grow)t.res.grain=(t.res.grain||0)+1;Settle.remove(f);const keep=t.project,b=Settle.start(t,k,'the field inside the '+(B?'wall':'town')+' is needed for houses',{xy:[x,y]});t.project=keep;if(!b)return;const U=Urban.of(t);b.own=1;(U.own||(U.own=[])).push(b.id);C.infl=(C.infl||0)+1;
    Doings.say(t,'infield',YEAR*20,'There is no ground left in '+t.camp.name+'. The fields inside the '+(B?'wall':'town')+' are given up one after another, and houses are built on them.','settlement')},
  /* ---------- after a disaster ---------- */
  lost(t,b,how){if(!City.set(t)||b.kind==='field'||b.kind==='bridge'||!/^(fire|quake)$/.test(how))return;const C=City.of(t);let X=C.X;if(!X||X.how!==how){if(X)this.reckon(t,C);X=C.X={how,at:W.time,n:0,hs:Settle.of(t).filter(q=>q.done&&!q.gone&&q.kind!=='field'&&q.kind!=='bridge').length+1,P:[]}}X.at=W.time;X.n++;if(X.P.length<40)X.P.push([+b.x.toFixed(1),+b.y.toFixed(1),b.id])},
  reckon(t,C){const X=C.X;C.X=null;if(!X||!X.P.length)return;const share=X.n/Math.max(1,X.hs);if(X.n<3&&share<.2)return;if(X.how==='fire')this.fire(t,C,X,share);else this.quake(t,C,X,share)},
  /* burnt ruins inside the town are cleared; good stone is kept */
  clear(t,X){let n=0;for(const p of X.P){const b=Settle.byId.get(p[2]);if(!b||b.gone||b.tribe||!b.abandoned)continue;const c=Settle.def(b).cost||{};if(c.stone)t.res.stone=(t.res.stone||0)+c.stone*.35;Settle.remove(b);n++}if(t.hsg)t.hsg.full=t.hsg.k=0;if(t.city)t.city.farT=0;return n},
  fire(t,C,X,share){const again=C.fire?1:0,y0=C.fire&&C.fire.at;C.fire={at:W.time,n:X.n};C.wide=1;const st=(t.era||1)>=3&&(Tech.has(t,'masonry')||Tech.has(t,'pottery'));if(st)C.tile=1;this.clear(t,X);if(t.street)t.street.rev++;const L=['the main streets are laid wider'];if(st)L.push('new roofs are of tile and clay');if(t.fort&&t.fort.done)L.push('no straw hut may stand inside the wall');if((t.era||1)>=2)L.push('forges and kilns must keep away from the square');
    const txt=t.camp.name+' is built up again after the fire that took '+X.n+' of its '+X.hs+' buildings: '+(L.length>1?L.slice(0,-1).join(', ')+' and '+L[L.length-1]:L[0])+'.';City.log(t,txt);
    Historian.file('rebuilt',{key:'rebuilt:'+t.id+':'+Math.floor(W.time/DAY),P:[[t.id,'s']],t,k:'building',imp:3,x:t.camp.x,y:t.camp.y,text:txt,x0:Math.min(18,X.n*1.5+share*12),Y:again?[['said',.6,1,0,'it had burned before, in the year '+Folk.year(y0)]]:[]})},
  quake(t,C,X,share){let x=0,y=0;for(const p of X.P){x+=p[0];y+=p[1]}x/=X.P.length;y/=X.P.length;let r=0;for(const p of X.P)r+=Math.hypot(p[0]-x,p[1]-y);r=Math.max(3,Math.min(8,r/X.P.length*1.2+1));(C.shun||(C.shun=[])).push({x:+x.toFixed(1),y:+y.toFixed(1),r:+r.toFixed(1),at:W.time,n:X.n});if(C.shun.length>4)C.shun.shift();C.lowT=W.time+YEAR*45;this.clear(t,X);City.CX=null;const c=t.camp;let mv='';
    /* the square lay in it: the market goes to firmer ground */
    if(share>=.3&&Math.hypot(c.x-x,c.y-y)<r+2&&Streets.has(t)){const V=City.ctx(t);let b=null,bs=-1e9;for(const s of t.street.S)for(let i=10;i<Math.min(s.p.length,34);i+=2){const[u,v]=s.p[i],d=Math.hypot(u-x,v-y);if(d<r+1.5)continue;let room=0;for(let k=0;k<8;k++)if(Streets.ground(t,u+Math.cos(k*.785)*2,v+Math.sin(k*.785)*2))room++;const q=room*.25+City.val(t,u,v,V)*3-Math.hypot(u-c.x,v-c.y)*.12;if(q>bs){bs=q;b=[u,v,s.name]}}if(b){C.sq={x:b[0],y:b[1],at:W.time,n:b[2]};City.CX=null;mv=' The market is moved to '+b[2]+'.'}}
    const txt=t.camp.name+' is built up again after the earthquake that brought down '+X.n+' of its '+X.hs+' buildings: lower and braced with beams, and not where the ground broke.'+mv;City.log(t,txt);
    Historian.file('rebuilt',{key:'rebuilt:'+t.id+':'+Math.floor(W.time/DAY),P:[[t.id,'s']],t,k:'building',imp:3,x:t.camp.x,y:t.camp.y,text:txt,x0:Math.min(18,X.n*1.5+share*12),Y:[]})},
  /* what the rules make of a new house */
  rule(t,b){const C=t.city;if(!C||!b||!SHELTER[b.kind]||b.kind==='field'||City.SHY.test(b.kind)||SHELTER[b.kind].portable)return;if(C.lowT>W.time&&SHELTER[b.kind].cat==='shelter')b.low=1;
    if(C.tile&&!Disaster.stone(b)){b.tile=1;const d=Settle.def(b),c=Object.assign({},d.cost);if(c.thatch&&(t.res.stone||0)>=2){c.stone=(c.stone||0)+Math.min(2,Math.ceil(c.thatch*.4));delete c.thatch;b.bdef=Object.assign({},d,{cost:c})}}},
  /* ---------- left and found again ---------- */
  snap(t){const P=t.street,C=t.city;if(!P||P.at!==t.camp.since||P.stage<1||!P.S.length)return null;return{x:+t.camp.x.toFixed(2),y:+t.camp.y.toFixed(2),st:P.stage,sq:P.sq,Q:P.Q.map(q=>Object.assign({},q)),S:P.S.slice(0,26).map(s=>({k:s.k,n:s.name,lv:s.lv,par:s.par,at:s.at,ax:s.ax,d:s.d,p:s.p.flatMap(q=>[Math.round(q[0]*100),Math.round(q[1]*100)])})),k:C&&C.k||'',D:C?C.D.slice(0,8).map(d=>[d.k,d.n]):[],W:C?C.W.concat(t.fort&&t.fort.box&&t.fort.done?[{b:t.fort.box.map(v=>+v.toFixed(1)),at:t.fort.since||0,to:W.time}]:[]).slice(-3):[]}},
  keep(t){const s=Sites.of(t);if(!s||!(s.pk>=24)||!City.set(t)&&!(t.camp&&t.camp.kind==='village'))return;const q=this.snap(t);if(!q)return;s.city=q;const L=Sites.L.filter(z=>z.city&&z.end);if(L.length>26){L.sort((a,b)=>Sites.w(a)-Sites.w(b));L[0].city=null}
    if(s.pk>=40&&t.members.size>=1)City.log(t,t.camp.name+' was left standing empty.')},
  /* how much such a place draws (Folk.siteScore) */
  draw(x,y,self){let v=0;for(const s of Sites.L){const q=s.city;if(!q||!s.end||Math.abs(q.x-x)>5||Math.abs(q.y-y)>5)continue;const a=(W.time-s.end)/YEAR;if(a<2||/^(water|cold)$/.test(s.why)||a<12&&/^(hunger|sick|war)$/.test(s.why))continue;v=Math.max(v,(1.2+Math.min(1.1,s.pk*.012))*(1-Math.hypot(q.x-x,q.y-y)/7.1))}return v},
  /* the fire is lit on the old square, and the old streets are cleared */
  refound(t,s){const q=s.city,c=t.camp,C=City.of(t);if(!q||C.re||Math.hypot(q.x-c.x,q.y-c.y)>7)return;const y=Math.round((W.time-(s.H.length>1?s.H[s.H.length-2][4]||W.time:W.time))/YEAR);
    if(Math.hypot(q.x-c.x,q.y-c.y)>.1){if(!Folk.ok(q.x,q.y)||Eco.region(q.x,q.y)!==Eco.region(c.x,c.y)||Settle.of(t).some(b=>!b.natural&&b.prog>0))return;c.x=q.x;c.y=q.y;t.layout=null}
    C.re={at:W.time,y,st:q.st,lost:s.pk,from:s.H.length>1?s.H[s.H.length-2][1]:''};C.W=(q.W||[]).map(w=>Object.assign({},w,{st:1}));C.old=q;s.city=null;
    Historian.file('refound',{key:'refound:'+s.id+':'+t.id,P:[[t.id,'s']],t,k:'settlement',imp:3,x:c.x,y:c.y,text:'The '+t.name+' lit their fire on the old square of '+(s.n.length>1?s.n[s.n.length-2][0]:c.name)+', '+y+(y===1?' year':' years')+' after it had been left, and began to clear its streets.',x0:Math.min(14,s.pk*.12),Y:[['said',.7,1,0,'the wells and the cut stones of the old town were still there']]})},
  /* the plan of streets.js, taken from the ground instead of drawn new */
  streets(t){const C=t.city,q=C&&C.old;if(!q||C.at!==t.camp.since)return;C.old=null;const S=q.S.map((s,i)=>{const p=[];for(let k=0;k<s.p.length;k+=2)p.push([s.p[k]/100,s.p[k+1]/100]);let n=p.length;for(let k=0;k<n;k++)if(!Streets.ground(t,p[k][0],p[k][1])&&k>3){n=k;break}p.length=n;const o={id:i,k:s.k,name:s.n,lv:s.lv,p,ax:s.ax,d:s.d};if(s.par!=null){o.par=s.par;o.at=s.at}return o});if(S.some((s,i)=>s.p.length<2||s.par!=null&&!(S[s.par]&&s.at<S[s.par].p.length)))for(let i=S.length-1;i>=0;i--){const s=S[i];if(s.p.length<2||s.par!=null&&!(S[s.par]&&s.at<S[s.par].p.length))s.lv=99}
    t.street={at:t.camp.since,stage:0,S,Q:q.Q.map(z=>Object.assign({},z)),sq:q.sq,rev:1,re:1}},
  /* ---------- the face of a capital ---------- */
  isCap(t){if(!t.gov||t.overlord||t.camp.kind!=='village'||t.members.size<24)return false;const v=Polity.vassals(t).length;return v>=1||t.gov.type==='kingdom'||t.gov.type==='theocracy'&&t.members.size>=50},
  matter(t){if(Skins.desert(t))return'desert';const c=t.camp,N=W.N;let rock=0,wood=0,n=0;for(let j=-14;j<=14;j+=2)for(let i=-14;i<=14;i+=2){const x=(c.x+i)|0,y=(c.y+j)|0;if(x<0||y<0||x>=N||y>=N)continue;const k=y*N+x;if(W.H[k]<W.sea)continue;n++;if(Eco.Ac&&Eco.Ac[k]>=2)rock++;const v=W.veg&&W.veg.cell[k];if(v)wood+=Math.min(1,v.length*.6)}n=Math.max(1,n);const r=rock/n+Math.min(.15,(t.res.stone||0)*.004),w=wood/n+Math.min(.15,(t.res.wood||0)*.004);return r>.16&&r>w*.7?'stone':w>.3?'timber':'brick'},
  capital(t,C){const is=this.isCap(t);let I=C.id;if(!I){if(!is)return;I=C.id={at:W.time,y:0,m:this.matter(t),lv:0,by:t.dynasty?t.dynasty.name:'',T:W.time};return}const dt=Math.max(0,Math.min(2,(W.time-(I.T||W.time))/YEAR));I.T=W.time;I.on=is?1:0;if(!is)return;I.y+=dt;if(t.dynasty&&t.dynasty.name!==I.by&&!I.lv)I.by=t.dynasty.name;
    const lv=I.y>=this.LV[3]?3:I.y>=this.LV[2]?2:I.y>=this.LV[1]?1:0;if(lv>I.lv){I.lv=lv;if(t.street)t.street.rev++;const K=CITY_LOOK[I.m],txt=lv===1?t.camp.name+' begins to look like a capital: '+K.text+' are what the court wants to see along the main street.':lv===2?t.camp.name+' is known by its look: '+K.text+', paved streets and a fountain on the square'+(I.by?', the taste of the house of '+I.by:'')+'.':'Travellers know '+t.camp.name+' from far off: '+K.text+', '+Math.round(I.y)+' years of building for one court after another.';City.log(t,txt);
      Historian.file('capital',{key:'capital:'+t.id+':'+lv,P:[[t.id,'s']],t,k:'building',imp:lv>1?3:2,x:t.camp.x,y:t.camp.y,text:txt,x0:lv*4,Y:[['said',.7,1,0,'the '+t.name+' had ruled over others from there for '+Math.max(1,Math.round(I.y))+' years']]})}
    if(I.lv>=2&&W.time-(I.dT||-1e9)>YEAR*1.5&&(t.homeless||0)<t.members.size*.04&&!War.of(t).length&&Econ.days(t)>2.5)this.dress(t,C,I)},
  kinds(t){const I=t.city&&t.city.id;if(!I||!I.lv||I.m==='desert')return null;const K=CITY_LOOK[I.m].k,e=Math.min(4,t.era||1);return K[e]||null},
  /* an old house on the main street makes way for one of the kind the court wants */
  dress(t,C,I){const K=this.kinds(t);if(!K||!Streets.has(t))return;const pj=Settle.byId.get(t.project);if(pj&&!pj.done)return;const kind=K[Math.floor(City.h(t,C.fl||0)*K.length)];if(!SHELTER[kind]||City.poor(t,kind))return;const old=Settle.of(t).filter(b=>City.hood(b)&&!K.includes(b.kind)&&!b.wonder&&(()=>{const a=Streets.near(t,b.x,b.y-.3,Settle.wide(b)*.36+2);return a&&a.s.k!=='lane'})()).sort((a,b)=>Math.hypot(a.x-t.camp.x,a.y-t.camp.y)-Math.hypot(b.x-t.camp.x,b.y-t.camp.y))[0];I.dT=W.time;if(!old||!Roofs.fits(old,kind))return;Settle.start(t,kind,'the main street of the capital should look the part',{replace:old.id})},
};
{const safe=f=>{try{return f()}catch(e){if(!CityFate.said){CityFate.said=1;console.warn('CityFate',e)}}};
 const O0=Fort.outgrown;Fort.outgrown=function(t){if(City.off||!Streets.has(t)||t.street.stage<2||!t.fort||!t.fort.box)return O0.apply(this,arguments);return CityFate.outgrown(t)};
 const P0=Fort.plan;Fort.plan=function(t){const old=t.fort,r=P0.apply(this,arguments);if(!City.off&&old&&t.fort!==old)safe(()=>CityFate.widened(t,old));return r};
 const R0=Disaster.ruin;Disaster.ruin=function(b,how){const t=b&&b.tribe&&!b.abandoned?Folk.tribes.get(b.tribe):null;const r=R0.apply(this,arguments);if(t&&!City.off)safe(()=>CityFate.lost(t,b,how));return r};
 /* a braced, low house takes less from an earthquake */
 const D0=Disaster.damage;Disaster.damage=function(b,v,how){if(how==='quake'&&b&&b.low&&!City.off)arguments[1]=v*.55;return D0.apply(this,arguments)};
 const S0=Settle.start;Settle.start=function(t){const r=S0.apply(this,arguments);if(r&&!City.off&&t&&t.city&&!r.done)safe(()=>CityFate.rule(t,r));return r};
 const E0=Housing.extend;Housing.extend=function(t){if(!City.off&&t.city&&t.city.lowT>W.time&&!Roofs.tight(t))return null;return E0.apply(this,arguments)};
 /* wider main streets after a fire */
 const N0=Streets.on;Streets.on=function(x,y,foot){if(N0.apply(this,arguments))return true;if(City.off||this.loose)return false;for(const t of Folk.tribes.values()){if(!t.city||!t.city.wide||!this.has(t)||Math.abs(t.camp.x-x)>24||Math.abs(t.camp.y-y)>24)continue;const q=this.near(t,x,y-.3,foot*(foot>7?1:Settle.sk||1.32)*.36+this.HALF+.38);if(q&&q.s.k!=='lane'&&q.i>2&&q.i<this.R[t.street.stage]*2)return true}return false};
 const L0=Settle.leave;Settle.leave=function(t){if(!City.off)safe(()=>CityFate.keep(t));return L0.apply(this,arguments)};
 const C0=Sites.close;Sites.close=function(t){const c=Sites.of(t);if(!City.off&&c&&!c.city)safe(()=>CityFate.keep(t));return C0.apply(this,arguments)};
 const Q0=Sites.open;Sites.open=function(t){const c=t.camp,z=!City.off&&this.near(c.x,c.y),old=z&&z.end&&z.city?z:null,r=Q0.apply(this,arguments);if(old&&r===old)safe(()=>CityFate.refound(t,r));return r};
 const G0=Folk.siteScore;Folk.siteScore=function(x,y,self){const s=G0.apply(this,arguments);return City.off||s<-20?s:s+(safe(()=>CityFate.draw(x,y,self))||0)};
 const U0=Streets.plan;Streets.plan=function(t){if(!City.off&&t&&t.city&&t.city.old&&this.stage(t))safe(()=>CityFate.streets(t));return U0.apply(this,arguments)};
 const V0=Streets.widen;Streets.widen=function(t,P,lv,more){if(P&&P.re&&!more&&P.S.some(s=>s.lv===lv&&s.k!==''))return;return V0.apply(this,arguments)};
 /* the houses and streets of a capital */
 const T0=Tech.house;Tech.house=function(t,mine){const K=!City.off&&CityFate.kinds(t);if(K&&K.every(k=>SHELTER[k])&&(t.id+mine.length)%4!==3){const c=k=>mine.filter(b=>b.kind===k).length;return K.slice().sort((a,b)=>c(a)-c(b))[0]}return T0.apply(this,arguments)};
 const Y0=Trails.style;Trails.style=function(t,L){const s=Y0.apply(this,arguments),I=!City.off&&t.city&&t.city.id;const main=L.kind==='street';if(!main)return s;if(I&&I.lv&&(t.era||1)>=3)return{tex:CITY_LOOK[I.m].tex,w:.86+.07*I.lv,a:1};if(!City.off&&t.city&&t.city.wide)return Object.assign({},s,{w:s.w+.14});return s};
 const W0=Settle.need;Settle.need=function(t,ppl,mine,cap,beds){const w=W0.apply(this,arguments),I=!City.off&&t.city&&t.city.id;if(w||!I||I.lv<2||(t.era||1)<4||beds>cap+1||mine.some(b=>b.kind==='fountain')||t.noSite&&t.noSite.fountain&&W.time-t.noSite.fountain<YEAR*2)return w;return{kind:'fountain',why:'the square of a capital wants a fountain'}};
 const A0=Skins.pick;Skins.pick=function(b){const s=A0.apply(this,arguments);if(City.off||!s||!/^dm_|^d_/.test(s)||!SHELTER[b.kind]||SHELTER[b.kind].cat!=='shelter'||City.SHY.test(b.kind)||SHELTER[b.kind].noble||b.kind==='chief_lodge')return s;const t=Folk.tribes.get(b.tribe),I=t&&t.city&&t.city.id;if(!I||!I.lv)return s;const H=SKIN_HOUSES[Math.max(2,Math.min(4,t.era||2))];return H&&H.includes(s)?H[(t.id+(b.id%2?0:3))%H.length]:s};
 const M0=Sites.mend;Sites.mend=function(){const r=M0.apply(this,arguments);for(const s of this.L){const q=s.city;if(q&&(typeof q!=='object'||!Array.isArray(q.S)||!Array.isArray(q.Q)||!Number.isFinite(q.x+q.y)||q.S.some(z=>!z||!Array.isArray(z.p)||!Array.isArray(z.d)||z.p.some(v=>!Number.isFinite(v)))))s.city=null}safe(()=>City.mend());return r}}

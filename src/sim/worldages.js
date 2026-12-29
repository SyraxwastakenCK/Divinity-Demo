/* ---- src/sim/worldages.js ---- */
'use strict';
/* ===== Ages of the world =====
   From its twelfth year on the world passes through ages, each some years long and each with a character of its own. They do
   not decide anything: they tilt the ground a little, and what lives on it reacts. A god may turn the age. */
DV.addLaw({id:'wages',label:'Ages of the world',type:'toggle',value:1});
const WORLD_AGES={
  hope:{name:'Age of Hope',col:'#e8c86a',text:'Light hearts. Sickness passes sooner, and quarrels are laid down.',joy:.05,heal:.05,peace:1.2,beasts:.5,luck:1.3,w:2},
  sun:{name:'Age of Sun',col:'#f0a33c',text:'Long bright summers. Warmer everywhere, and the deserts grow.',dT:.06,rain:-.25,joy:.02,luck:1,w:1.3},
  tears:{name:'Age of Tears',col:'#6d9fd0',text:'It rains, and it rains. Green land, swollen rivers, landslides and fog.',dT:-.02,rain:.5,joy:-.015,luck:1,w:1.3},
  moon:{name:'Age of the Moon',col:'#a9a4e6',text:'The nights feel longer than they are. Dreams, seers, and things that walk under the moon.',spirit:.06,dark:2.2,beasts:1.3,tint:'rgba(70,70,170,.07)',luck:1.1,w:1},
  wonders:{name:'Age of Wonders',col:'#63c6b4',text:'Minds are awake. Things are invented, made and written that will outlast their makers.',lore:.5,make:2.5,joy:.02,luck:1.2,w:1.4},
  chaos:{name:'Age of Chaos',col:'#d3563f',text:'Tempers are short. Neighbours remember old wrongs, and the storyteller has no mercy.',anger:.07,peace:-1.6,story:1.7,beasts:1.6,luck:.8,w:1},
  ice:{name:'Age of Ice',col:'#b8dcee',text:'The cold comes down from the poles. Short summers, hungry springs, peoples on the move to the south.',dT:-.1,rain:-.05,beasts:.8,tint:'rgba(190,220,245,.06)',luck:.9,w:1},
  ash:{name:'Age of Ash',col:'#8b8078',text:'The mountains smoke. A grey veil lies over the sun, and little grows well.',dT:-.05,rain:-.1,joy:-.02,veil:1,tint:'rgba(90,80,70,.12)',luck:.85,w:.7},
  dark:{name:'Age of Darkness',col:'#5b4f78',text:'The old fears are awake. What should lie still does not.',dark:4,beasts:2,joy:-.02,tint:'rgba(30,20,50,.13)',luck:.8,w:.7},
  sorrow:{name:'Age of Sorrow',col:'#7a8791',text:'Everything seems heavier. People lose heart, or find out what they are made of.',joy:-.05,sick:.04,story:1.2,luck:.8,w:.6},
};
const WorldAges={
  id:'',since:0,until:0,past:[],dT:0,acc:0,by:'',
  reset(){this.id='';this.since=0;this.until=0;this.past=[];this.dT=0;this.acc=0;this.by=''},
  on(){return laws.wages!==0&&laws.wages!==false&&!!this.id},
  now(){return this.on()?WORLD_AGES[this.id]:null},
  v(k,d){const A=this.now();return A&&A[k]!=null?A[k]:d},
  turn(id,by){const A=WORLD_AGES[id];if(!A)return false;if(this.id)this.past.push({id:this.id,from:this.since,to:W.time,by:this.by});if(this.past.length>60)this.past.shift();this.id=id;this.since=W.time;this.until=W.time+YEAR*(5+Math.random()*6);this.by=by||'';if(A.beasts>1.2&&typeof Titans!=='undefined')Titans.next=Math.min(Titans.next||1e18,W.time+YEAR*(1+Math.random()*3));if(A.dark>1&&typeof Nightkin!=='undefined')Nightkin.next=Math.min(Nightkin.next||1e18,W.time+YEAR*(.5+Math.random()*2));
    Chronicle.add(null,(by?'By the will of a god the world turned: ':'The world turned: ')+'the '+A.name+' began. '+A.text,'divine',{imp:5});if(typeof HUD!=='undefined'&&HUD.toast&&!Warp.on)HUD.toast('The '+A.name,A.text,{long:1});return true},
  choose(){const last=this.past.slice(-3).map(p=>p.id).concat(this.id),S=typeof Storyteller!=='undefined'?Storyteller.woe:0;return Doings.weigh(Object.keys(WORLD_AGES).filter(k=>!last.includes(k)),k=>{const A=WORLD_AGES[k];return A.w*(A.luck>=1?1+S:1/(1+S))*(k==='ash'&&!(W.vol&&W.vol.length)?.2:1)})},
  daily(){if(!(laws.wages!==0&&laws.wages!==false)){this.dT*=.8;return}if(!this.id){if(Folk.year()>=12)this.turn(this.choose()||'hope');return}if(W.time>this.until)this.turn(this.choose()||'hope');const A=WORLD_AGES[this.id];this.dT+=((A.dT||0)-this.dT)*.06;
    /* what an age does to people, a little every day */
    for(const p of Folk.list){if(p.dead||p.risen||!p.mood)continue;if(A.joy)A.joy>0?Psyche.feel(p,'joy',A.joy*Math.random()):Math.random()<.4&&Psyche.feel(p,'grief',-A.joy*Math.random());if(A.anger&&Math.random()<.5)Psyche.feel(p,'anger',A.anger*Math.random());if(A.heal&&p.sick>0)p.sick=Math.max(0,p.sick-A.heal);if(A.sick&&Math.random()<.004)p.sick=Math.max(p.sick||0,.2)}
    if(A.peace)for(const a of Folk.tribes.values())for(const b of Folk.tribes.values())if(a.id<b.id&&Explore.met(a,b)){const r=Statecraft.rel(a,b);if(A.peace>0?r<25:r>-55)Migrate.rel(a,b,A.peace*.35)}
    if(A.rain&&typeof Sky!=='undefined'&&Sky.inject){for(let k=0;k<4;k++){const x=Math.random()*W.N,y=Math.random()*W.N;if(W.H[(y|0)*W.N+(x|0)]>W.sea)Sky.inject(x,y,18,A.rain*.5)}}
    if(A.lore)for(const t of Folk.tribes.values())if(t.prog&&t.inq&&t.prog[t.inq]!=null)t.prog[t.inq]+=A.lore*(.4+.02*t.members.size)*.6;
    if(A.veil){const N=W.N;for(let k=0;k<N*N/40;k++){const i=Math.random()*N*N|0;if(W.H[i]>W.sea){Env.G[i]*=.95;Env.F[i]*=.93}}}},
  tick(sd){this.acc+=sd;if(this.acc>=DAY){this.acc=0;this.daily()}},
};
{const T=Env.temp;Env.temp=function(i,n){return T.call(this,i,n)+WorldAges.dT}}
Divine.add({id:'turn_age',cat:'presence',name:'Turn the age',icon:'sun',target:'point',radius:false,intensity:[1,3,2],dom:'sky',awe:1.4,dur:.2,cost:o=>30,cool:6,desc:'The world passes into another age. Strength 1: a dark one. Strength 2: whatever comes. Strength 3: a bright one. (The Almanac shows them all.)',validate(T){return laws.wages?null:'The ages of the world are switched off in World Laws.'},
  apply(R,o,T){const L=Object.keys(WORLD_AGES).filter(k=>k!==WorldAges.id&&(o.intensity===2||(o.intensity===3?WORLD_AGES[k].luck>=1:WORLD_AGES[k].luck<1)));const k=Doings.pick(L);WorldAges.turn(k,1);Divine.note(R,'The '+WORLD_AGES[k].name+' began.');return{dur:.2,x:T.x,y:T.y,r:3}},end(E,R){}});
DIVINE_NATURE.turn_age={kind:'sign',u:.6};
DV.on('worldReset',()=>WorldAges.reset());
DV.on('simStep',sd=>{if(W&&Folk.tribes&&Env.G)WorldAges.tick(sd)});

;

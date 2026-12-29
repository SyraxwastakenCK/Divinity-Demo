/* ---- src/sim/justrule.js ---- */
'use strict';
/* ===== The right to rule, and hands in the treasury =====
   Legitimacy  t.rule.legit, 0..1: how far the people hold that this ruler has the right to sit there. Every day it moves a
               little towards the sum of its reasons (Rule.reasons): how the seat was won (heir, elected, set there by a
               conqueror, a coup), the years on it, an old house, the blessing of the priests, bread, wars won and lost, laws,
               the name the people has among its neighbours, and officials who steal.
               What follows: the factions think better or worse of the ruler (Statecraft.op), claims at a succession
               (Polity.mod 'dispute'), how readily taxes are paid (Statecraft.taxMul).
   Corruption  t.rule.graft, 0..1: what sticks to the fingers of those who hold offices. It grows with the size of the realm,
               its vassals and its treasure, under a greedy or weak ruler and with a greedy steward; written laws, a chancellor,
               a just ruler and a free town's council hold it down. What is stolen is real: it leaves the treasury and turns up
               as the wealth of the official's house. Now and then someone is found out, loses the office and stands before the
               judges (Intrigue.sentence, CRIMES.graft); a part comes back.
   t.rule {legit, graft, F reasons, stolen, caught, at}: saved with the people. Older worlds get it on the first day. */
if(typeof CRIMES!=='undefined')CRIMES.graft={name:'stealing from the treasury',sev:2};
const RULE_SEAT={heir:[.16,'the rightful heir'],upheld:[.12,'the elders upheld the heir'],'came of age':[.16,'the rightful heir'],elected:[.14,'chosen by the people'],'re-elected':[.18,'chosen again'],'new house':[-.02,'a new house'],regent:[-.04,'only a regent'],governor:[-.24,'set over them by strangers'],usurped:[-.24,'took the seat from the heir'],deposed:[-.02,'raised by the elders'],coup:[-.2,'came to the seat by the sword'],murder:[-.34,'there is blood on the seat'],seized:[-.1,'the temple took the seat']};
const Rule={
  stats:{caught:0,stolen:0},
  reset(){this.stats={caught:0,stolen:0}},
  of(t){let r=t.rule;if(!r||typeof r!=='object')r=t.rule={legit:.6,graft:0,F:[],stolen:0,caught:0,at:-1e9};if(!isFinite(r.legit)||r.legit==null)r.legit=.6;if(!isFinite(r.graft)||r.graft==null)r.graft=0;return r},
  reasons(t){const F=[],add=(v,s)=>{if(Math.abs(v)>=.01)F.push([Math.round(v*100)/100,s])},R=t.rulers&&t.rulers[t.rulers.length-1],yr=R?(W.time-R.from)/YEAR:0,G=Polity.gov(t),how=R&&R.how||(G.elective?'elected':t.rulers&&t.rulers.length>1&&G.hereditary?'heir':'');
    const S=RULE_SEAT[how];if(S)add(S[0]*(S[0]<0?Math.exp(-yr/7):1),S[1]);add(Math.min(.12,yr*.012),'the years on the seat');
    if(t.dynasty&&G.hereditary)add(Math.min(.1,(W.time-t.dynasty.since)/YEAR*.004),'an old house');
    if(t.faith&&t.faith.gods.length){const o=Statecraft.op0(t,'priests');add((o-50)/100*.3*Math.min(1,t.faith.dev*1.5),o>=50?'the priests bless the seat':'the priests speak against it')}
    const d=Econ.days(t);add(d<1.5?-.14:d>5?.05:0,d<1.5?'the people go hungry':'there is bread');
    let w=0;for(const x of Annals.wars)if(x.end&&W.time-x.end<YEAR*8&&(x.a===t.id||x.b===t.id)&&x.win)w+=(x.win===t.id?1:-1)*Math.exp(-(W.time-x.end)/YEAR/5);add(cl(w*.07,-.16,.12),w>0?'victories':'lost wars');
    const n=(t.laws||[]).length;add(Math.min(.06,n*.012),'laws that are kept');if(typeof Relate!=='undefined'&&!Relate.off)add(cl(Relate.fame(t)/100*.12,-.09,.05),'their name among the neighbours');
    if(t.under&&t.under.kind!=='vassal')add(-.12*(t.under.res||0)-.04,'strangers rule the land');const T=t.rulerTraits||[];add((T.includes('just')?.07:0)+(T.includes('wise')?.04:0)+(T.includes('generous')?.03:0)-(T.includes('cruel')?.08:0)-(T.includes('greedy')?.05:0),T.some(x=>/just|wise|generous/.test(x))?'the ruler is well loved':'the ruler is feared');
    const g=this.of(t).graft;if(g>.12)add(-(g-.12)*.35,'officials who steal');return F},
  /* what lets hands into the treasury */
  pull(t){const e=t.era||1;if(e<3)return 0;const n=t.members.size,T=t.rulerTraits||[],st=Statecraft.officer(t,'steward'),L=t.laws||[];let v=.04+Math.min(.2,n/600)+Math.min(.16,Polity.vassals(t).length*.04)+Math.min(.2,(t.treasury||0)/500);
    v+=(T.includes('greedy')?.18:0)-(T.includes('just')?.16:0)-(T.includes('wise')?.08:0)+(.55-this.of(t).legit)*.35;if(st){const g=Psyche.of(st).trait;v+=((g.greed==null?.5:g.greed)-.5)*.4-(st.trait.kind-.5)*.15}
    if(t.knows&&t.knows.writing)v-=.04;if(Statecraft.officer(t,'chancellor'))v-=.06;if(L.includes('town_charter')||L.includes('elders_judge'))v-=.04;const c=W.time-(this.of(t).purge||-1e9);if(c<YEAR*6)v-=.2*(1-c/YEAR/6);return cl(v,0,.85)},
  day(t){const r=this.of(t),n=t.members.size;if(!t.chief||n<6)return;const F=this.reasons(t);let g=.46;for(const f of F)g+=f[0];r.F=F;r.legit=r.at<0?cl(g,.02,1):cl(r.legit+(cl(g,.02,1)-r.legit)*.06,0,1);r.at=W.time;r.graft+=(this.pull(t)-r.graft)*.035;
    if((t.era||1)<3||r.graft<.05)return;
    /* what is taken, and by whom */
    const O=Object.values(t.council||{}).map(id=>Folk.byId.get(id)).filter(p=>p&&!p.dead&&p.tribe===t.id&&!p.jail);if(!O.length)return;const who=p=>{const k=Psyche.of(p).trait;return(k.greed==null?.5:k.greed)*1.2+.1-(p.trait.kind||.5)*.5};O.sort((a,b)=>who(b)-who(a));const p=O[0];if(who(p)<.18)return;
    const x=Math.min((t.treasury||0)*.012,1.2)*r.graft*2;if(x>.002){t.treasury-=x;r.stolen=(r.stolen||0)+x;this.stats.stolen+=x;p.graft=(p.graft||0)+x;const b=p.home&&Settle.byId.get(p.home);if(b&&b.hh)b.hh.w+=x*.5}
    /* found out */
    if((p.graft||0)>2+n*.02&&W.time-(r.caughtAt||-1e9)>YEAR*1.5&&Math.random()<(.25+(Statecraft.officer(t,'chancellor')?.25:0)+((t.rulerTraits||[]).includes('just')?.3:0))*DAY/YEAR*(1+p.graft/20))this.found(t,p,r)},
  found(t,p,r){const o=Object.keys(t.council||{}).find(k=>t.council[k]===p.id),O=o&&POLITY_OFFICES[o];if(!O)return;r.caughtAt=W.time;r.caught=(r.caught||0)+1;this.stats.caught++;const x=p.graft||0,b=p.home&&Settle.byId.get(p.home),back=Math.min(x*.6,b&&b.hh?b.hh.w*.6:x*.2);if(b&&b.hh)b.hh.w=Math.max(0,b.hh.w-back);t.treasury=(t.treasury||0)+back;
    const T=t.rulerTraits||[],ch=Statecraft.ruler(t),shut=ch&&T.includes('greedy')&&Math.random()<.55;p.graft=0;
    if(shut){Folk.event(t,'Everyone at '+t.camp.name+' knew that '+p.name+', '+O.name.toLowerCase()+' of the '+t.name+', had been stealing from the treasury. The '+Polity.title(t,ch)+' '+ch.name+' laughed, and nothing was done.','politics');r.legit=Math.max(0,r.legit-.08);Statecraft.mem(t,'commons',-8);return}
    t.council[o]=0;r.purge=W.time;Folk.event(t,'The books of the '+t.name+' did not agree. '+p.name+', their '+O.name.toLowerCase()+', had been taking from the treasury for himself.'.replace('for himself',p.sex==='F'?'for herself':'for himself'),'justice');Folk.note(p,'Lost the office of '+O.name.toLowerCase()+' for stealing from the treasury');Statecraft.mem(t,'commons',6);r.legit=Math.min(1,r.legit+.03);if(typeof Intrigue!=='undefined')Intrigue.sentence(p,t,'graft')},
  word(v){return v>.75?'beyond question':v>.58?'accepted':v>.42?'doubted':v>.25?'disputed':'hardly anyone accepts it'},
  gword(v){return v<.08?'clean hands':v<.2?'small gifts':v<.4?'much goes astray':v<.6?'everything has its price':'rotten through'}
};
SAVE_MODS.Rule=[()=>Rule,''];DV.on('worldReset',()=>Rule.reset());
{const O0=Statecraft.op;Statecraft.op0=O0;Statecraft.op=function(t,f){const v=O0.apply(this,arguments),r=t.rule;return r&&isFinite(r.legit)?cl(v+(r.legit-.55)*22-(f==='commons'||f==='merchants'?r.graft*14:0),0,100):v};
 const T0=Statecraft.taxMul;Statecraft.taxMul=function(t){const v=T0.apply(this,arguments),r=t.rule;return r&&isFinite(r.legit)?v*(.8+Math.min(.65,r.legit)*.36):v};
 const M0=Polity.mod;Polity.mod=function(t,k){const v=M0.apply(this,arguments),r=k==='dispute'&&t.rule;return r&&isFinite(r.legit)?v+(.55-r.legit)*.35:v};
 const K0=Polity.tick;Polity.tick=function(t){const at=t.polT,r=K0.apply(this,arguments);if(t.polT!==at)Rule.day(t);return r}}

;

/* ---- src/sim/realms.js ---- */
'use strict';
/* ===== How states change =====
   Beside the bands, chiefdoms, councils, lordships, temple rule, kingdoms and free towns of polity.js there are now
   empires (a crown over many vassals), oligarchies (a few rich families), republics and merchant republics,
   confederations (free peoples that act as one), military rule, constitutional monarchies and democracies.
   A form of rule is not chosen from a list by its age: it grows out of who is strong (the factions of statecraft.js), how
   the last ruler came to power, how wealth is spread, what people know and think, and what just went wrong. It changes
   when it no longer fits and something gives: a crisis, a coup, a war, a reform.
   Separatism   a minority of another culture, a vassal far from the crown, a hungry province: they may ask for freedom,
                and leave when they are not heard.
   Civil war    when a realm of some size is divided and its ruler weak, part of it takes up arms for the throne. */
Object.assign(POLITY_GOVS,{
  empire:{name:'Empire',title:'emperor',ftitle:'empress',era:3,hereditary:1,seat:['keep_square','castle_walled','castle_royal'],text:'One crown over many peoples.'},
  oligarchy:{name:'Oligarchy',title:'first councillor',era:3,elective:1,term:3,seat:['clock_hall'],text:'A few rich families decide for all.'},
  merchant_republic:{name:'Merchant republic',title:'doge',ftitle:'dogaressa',era:4,elective:1,term:4,seat:['clock_hall'],text:'Trade rules, and the guilds choose who speaks for it.'},
  republic:{name:'Republic',title:'consul',era:3,elective:1,term:2,seat:['clock_hall'],text:'The citizens choose their rulers and their laws.'},
  confederation:{name:'Confederation',title:'speaker',era:2,elective:1,term:2,seat:['council_lodge'],text:'Free peoples who act as one abroad and keep their own ways at home.'},
  military:{name:'Military rule',title:'general',era:3,seat:['fortified_manor','keep_square'],text:'The army holds the seat, and says it is only for a while.'},
  constitutional:{name:'Constitutional monarchy',title:'king',ftitle:'queen',era:6,hereditary:1,seat:['castle_royal'],text:'The crown reigns, a parliament rules.'},
  democracy:{name:'Democracy',title:'president',era:6,elective:1,term:4,seat:['clock_hall'],text:'Every grown person has a voice.'},
});
/* laws of the old forms are open to the new forms that are like them */
{const LIKE={kingdom:['empire','constitutional'],lordship:['military'],free_town:['oligarchy','merchant_republic','republic','democracy'],chiefdom:[]};
 for(const id in POLITY_LAWS){const g=POLITY_LAWS[id].gov;if(!g)continue;for(const k of g.slice())for(const q of LIKE[k]||[])if(!g.includes(q))g.push(q)}}
Object.assign(POLITY_LAWS,{
  law_code:{name:'The code of law',text:'The law is written and is the same for high and low.',era:2,w:t=>t.knows&&t.knows.lawcode?2.4:0,mod:{content:.04,dispute:-.1}},
  citizenship:{name:'Citizenship for all peoples',text:'Whoever lives under the law is a citizen, whatever their tongue.',era:3,gov:['empire','republic','confederation','democracy'],w:t=>Object.keys(t.culMix||{}).length>1?1.3:.2,mod:{content:.03}},
  standing_army:{name:'A standing army',text:'Soldiers are paid all year and answer to the ruler alone.',era:4,gov:['kingdom','empire','military','constitutional'],w:t=>.7+Ethnos.v(t,'martial'),mod:{content:-.02,guard:1}},
  free_press:{name:'Freedom of the press',text:'Anyone may print what they think.',era:6,gov:['republic','merchant_republic','constitutional','democracy'],w:t=>t.knows&&t.knows.printing?1.2:0,mod:{content:.03}},
  factory_acts:{name:'Factory acts',text:'No child works in the mills, and no one works more than ten hours.',era:7,w:t=>t.knows&&t.knows.factories?1.4:0,mod:{content:.07}},
  tariffs:{name:'Tariffs',text:'Foreign goods pay at the gate.',era:4,w:t=>.4+Ethnos.v(t,'mercantile')*.4,mod:{trade:-.08,tax:.03}},
  common_vote:{name:'The vote for all',text:'Every grown man and woman has a vote.',era:7,gov:['democracy','constitutional','republic'],w:t=>1.4,mod:{content:.06}},
});
Object.assign(LAW_FAC,{law_code:{commons:12,elders:6,merchants:8,warriors:-3},citizenship:{commons:8,elders:-5},standing_army:{warriors:18,commons:-8,merchants:-4},free_press:{commons:8,merchants:8,priests:-10,elders:-5},factory_acts:{commons:18,merchants:-14},tariffs:{merchants:6,commons:-6},common_vote:{commons:20,elders:-10}});
for(const id in LAW_FAC)if(POLITY_LAWS[id]&&!POLITY_LAWS[id].fac)POLITY_LAWS[id].fac=LAW_FAC[id];
const Realms={
  acc:0,wars:0,
  elder:['band','chiefdom','council'],
  /* the leagues: free peoples bound by a common danger */
  allies(t){return Object.keys(t.allies||{}).map(id=>Folk.tribes.get(+id)).filter(o=>o&&!o.overlord)},
  /* which form fits now: every form scores by what speaks for it */
  score(t){const e=t.era||1,P=typeof Statecraft!=='undefined'?Statecraft.power(t):{},her=t.culture&&t.culture.hereditary,vas=Polity.vassals(t).length,cur=t.gov?t.gov.type:'band',rec=t.rulers&&t.rulers[t.rulers.length-1],coup=rec&&/coup/.test(rec.how||'')&&W.time-rec.from<YEAR*8,
      gini=t.hist&&t.hist.length?t.hist[t.hist.length-1][10]:.2,merc=Ethnos.v(t,'mercantile'),mart=Ethnos.v(t,'martial'),K=t.knows,town=Town.is(t),n=t.members.size,S={};
    if(e<3&&this.allies(t).length>=2)S.confederation=1.1+(her?-.2:.3)-mart*.3;
    if(e>=3){if(this.allies(t).length>=3&&!vas)S.confederation=.9;if(vas>=2&&(her||cur==='kingdom'||cur==='empire'))S.empire=1.3+vas*.25+mart*.3;
      if(coup)S.military=2.2+mart*.5-(W.time-rec.from)/YEAR*.18;
      if(!her||cur==='republic')S.republic=.55+(K.philosophy?.45:0)+(K.lawcode?.25:0)+(P.commons||0)*.12+(K.rights?.6:0)-(vas>2?.6:0);
      if(town||n>=36)S.oligarchy=.35+gini*1.5+(P.elders||0)*.12+(P.merchants||0)*.08-(K.rights?.5:0)-(her?.4:0)}
    if(e>=4&&town)S.merchant_republic=.2+merc*.9+(P.merchants||0)*.16+(t.mkt&&t.mkt.coin>20?.25:0)-(her?.35:0);
    if(e>=6&&K.rights){S.democracy=(K.schooling?1.6:.9)+(P.commons||0)*.12-(cur==='kingdom'||cur==='empire'?.7:0);if(cur==='kingdom'||cur==='empire'||cur==='constitutional'||her)S.constitutional=1.3+(t.content>.5?.4:0)}
    return S},
  /* the new forms against the old rule of thumb (Polity.fit); the present form has the weight of habit */
  fit(t,base){const S=this.score(t),cur=t.gov&&t.gov.type;S[base]=Math.max(S[base]||0,base==='kingdom'?1.25:base==='theocracy'?1.7:1);if(cur&&POLITY_GOVS[cur].era<=(t.era||1)&&!this.elder.includes(cur))S[cur]=(S[cur]==null?(['kingdom','lordship','free_town'].includes(cur)?.9:.45):S[cur])+.45+Math.min(.3,(W.time-t.gov.since)/YEAR*.015)-(t.content<.4?.35:0);
    let b=base,s=-1;for(const k in S)if(S[k]>s){s=S[k];b=k}return b},
  /* ---------- once a day ---------- */
  daily(){for(const t of[...Folk.tribes.values()]){if(!Polity.settled(t)||t.moving||t.members.size<18||(t.era||1)<2)continue;this.separate(t);this.divide(t)}},
  /* a minority that wants to be its own master */
  separate(t){const M=t.culMix;if(!M||W.time-(t.sepT||0)<YEAR*3)return;let c=0,s=0;for(const k in M)if(+k!==t.cul&&M[k]>s){s=M[k];c=+k}if(s<.2||t.members.size<26)return;const C=Ethnos.get(c);if(!C)return;
    const L0=t.laws||[],cit=L0.includes('citizenship'),anger=(1-(t.content==null?.6:t.content))*1.2+s*.6-(cit?.35:0)-(L0.includes('free_faith')?.2:0)+(L0.includes('one_faith')?.15:0)-(Ethnos.v(t,'traditional')<.4?.1:0);if(Math.random()>.02*anger)return;t.sepT=W.time;
    const ppl=Folk.member(t),L=ppl.filter(p=>p.cul===c),ld=L.filter(p=>p.age>=22&&p.age<58&&p.id!==t.chief&&p.partner).map(p=>(Psyche.of(p),p)).sort((a,b)=>b.trait.lead+b.trait.ambition-a.trait.lead-a.trait.ambition)[0];if(!ld)return;const soft=Statecraft.traits(t).some(x=>x==='just'||x==='wise'||x==='generous');
    if(anger<.75&&(soft||Math.random()<.5)){t.content=Math.min(1,(t.content||.5)+.06);Folk.event(t,ld.name+' spoke for the '+C.name+' folk among the '+t.name+': they were granted their own customs and their own judges.','politics');return}
    const nt=Folk.split(t,ppl.filter(p=>p.cul===c||p.partner===ld.id),ld,true);if(!nt)return;nt.cul=c;if(nt.ways)nt.culAt=W.time;const war=Math.random()<.45;if(war){(t.feud||(t.feud={}))[nt.id]=W.time;(nt.feud||(nt.feud={}))[t.id]=W.time}nt.overlord=0;Diplomacy.remember(t,nt,'broke away from us',-16);
    const txt='The '+C.name+' folk among the '+t.name+' would no longer live under a foreign rule: '+ld.name+' led '+nt.members.size+' of them out to found the '+nt.name+(war?'. The two are at feud.':'. They parted without blood.');Folk.event2(t,nt,txt,'politics');History.add(t,'The '+nt.name+' broke away from the '+t.name+'.','politics')},
  /* a divided realm: a pretender takes up arms */
  divide(t){if(t.members.size<44||(t.era||1)<3||(t.content==null?.6:t.content)>.36||War.of(t).length||W.time-(t.civT||0)<YEAR*8)return;const P=Statecraft.power(t);let bad=0;for(const id in P)if(P[id]>.2&&Statecraft.op(t,id)<30)bad++;if(bad<2||Math.random()>.05)return;t.civT=W.time;
    const ppl=Folk.member(t),ch=Folk.byId.get(t.chief);const pre=ppl.filter(p=>p.age>=22&&p.age<58&&p.id!==t.chief).map(p=>(Psyche.of(p),p)).sort((a,b)=>b.trait.ambition+b.trait.lead+(b.fame||0)*.3-a.trait.ambition-a.trait.lead-(a.fame||0)*.3)[0];if(!pre||!ch)return;
    const nt=Folk.split(t,ppl,pre,true);if(!nt)return;this.wars++;nt.overlord=0;nt.gov=Object.assign({},t.gov);nt.pretender=t.id;const w=War.declare(nt,t,'throne',{ratio:1});
    const txt='Civil war among the '+t.name+': '+pre.name+' claimed the seat of '+ch.name+', and '+nt.members.size+' took up arms with '+(pre.sex==='F'?'her':'him')+' as the '+nt.name+'.';Folk.event2(t,nt,txt,'war');History.add(t,txt,'war');t.unrestAt=W.time;return w},
};
WAR_GOALS.throne={name:'civil war',won:'took the throne'};
DV.on('worldReset',()=>{Realms.acc=0;Realms.wars=0});
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;Realms.acc+=sd;if(Realms.acc>=DAY){Realms.acc=0;Realms.daily()}});
{const F=Polity.fit;Polity.fit=function(t){const b=F.call(this,t);return(t.era||1)<2?b:Realms.fit(t,b)};
 const J=War.judge;War.judge=function(w,a,b){if(w.goal==='throne'&&(w.score>=2||w.score<=-2)){this.peace(w,a,b,w.score>0?'won':'lost');return true}return J.call(this,w,a,b)};
 const P=War.peace;War.peace=function(w,a,b,end){P.call(this,w,a,b,end);if(w.goal!=='throne')return;const win=end==='won'?a:end==='lost'?b:null,los=win===a?b:a;for(const[x,y]of[[a,b],[b,a]])if(x.feud)delete x.feud[y.id];
   if(win){los.overlord=win.id;los.vassalAt=W.time;win.overlord=0;win.content=Math.min(1,(win.content||.5)+.12);Folk.event2(win,los,'The civil war is over: the '+win.name+' hold the seat, and the '+los.name+' bowed to them.','politics')}else Folk.event2(a,b,'Neither side could win the throne: the realm stays divided between the '+a.name+' and the '+b.name+'.','politics')};
 const M=War.motive;War.motive=function(a,b){const m=M.call(this,a,b);if(m&&m.goal!=='conquest'&&/^(empire|military)$/.test((a.gov||{}).type||'')&&(a.era||1)>=3&&m.ratio>1.5&&!b.overlord&&m.goal!=='holy')m.goal='conquest';if(m&&/^(republic|democracy|confederation|merchant_republic)$/.test((a.gov||{}).type||''))m.score-=(b.gov||{}).type===a.gov.type?22:7;return m}}

;

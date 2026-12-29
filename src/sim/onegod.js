/* ---- src/sim/onegod.js ---- */
'use strict';
/* ===== One god, or many =====
   A faith may come to hold that only one of its gods is a god at all. It happens as other teachings do (Faith.reveal: a vision
   of the shaman, a prophet, heresy and all), where one god has long outweighed the others, the faith is strong and the words
   can be written down. The other gods are given up: their names are kept as those of angels and saints (F.saints), new gods are
   no longer named, and heroes are honoured but not prayed to. A people may also come to hold the opposite, that every god of
   every people is real (many_doors): it gets on with other faiths.
   Two teachings on an axis of their own (TENETS, axis 'gods'); all else is what teachings do anyway. */
Object.assign(TENETS,{
  only_god:{axis:'gods',name:'There is one god',text:'There is one god and no other; the rest were only names.',
    w:(t,F)=>{if((t.era||1)<3||F.dev<.5||!(t.knows&&t.knows.writing)||!F.gods.length)return 0;const G=F.gods.slice().sort((a,b)=>(b.fav||0)-(a.fav||0)),a=G[0].fav||0,b=G[1]?G[1].fav||0:0;return G[0].dom==='hero'?0:a>b*1.6+4?2.6:a>b*1.25?.9:0},
    mod:{devDecay:.55,convert:1.35},on:(t,F)=>OneGod.begin(t,F)},
  many_doors:{axis:'gods',name:'Many doors, one house',text:'The gods of every people are true gods, each at home in its own land.',
    w:(t,F)=>(t.era||1)>=2&&F.gods.length>=3&&(t.stats.trades||0)>=3?1.5:0,mod:{convert:.7}}});
const OneGod={
  begin(t,F){if(!F.gods.length)return;const g=Faith.chief(t),out=F.gods.filter(x=>x!==g);if(!g)return;F.gods=[g];F.saints=(F.saints||[]).concat(out.map(x=>({name:x.name,dom:x.dom,title:x.title,sex:x.sex}))).slice(-9);g.only=1;g.fav=Math.min(99,(g.fav||0)+out.reduce((s,x)=>s+(x.fav||0)*.35,0));
    const R=Faith.R.get(F.rid);if(R&&R.tid===t.id){R.one=1;R.god=g.name;R.dom=g.dom}
    {const seen=new Set();F.saints=F.saints.filter(x=>x.name!==g.name&&!seen.has(x.name)&&seen.add(x.name))}const told=F.mono;F.mono=1;if(told)return;
    if(out.length)Folk.event(t,'The '+t.name+' pray to '+g.name+' alone now. '+(out.length===1?'The other god of their mothers is':'The other '+out.length+' gods of their mothers are')+' remembered as '+(out.length===1?'a servant':'servants')+' of the one: '+out.map(x=>x.name).join(', ')+'.','faith');History.add(t,'The '+t.name+' gave up their other gods and prayed to '+g.name+' alone.','faith')},
  is(t){return Faith.has(t,'only_god')},
  kind(t){const F=t.faith;if(!F||!F.gods.length)return'';return this.is(t)?'one god':F.gods.length===1?'one god among nameless powers':F.gods.every(g=>g.dom==='hero')?'the ancestors':'many gods'}
};
{const R0=Faith.raise;Faith.raise=function(t,dom){if(OneGod.is(t)&&t.faith.gods.length){t.faith.lastGod=W.time;return t.faith.gods[0]}return R0.apply(this,arguments)};
 const H0=Faith.hero;Faith.hero=function(t,p,years){if(!OneGod.is(t))return H0.apply(this,arguments);const F=t.faith,S=F.saints||(F.saints=[]);if(S.some(s=>s.name===p.name))return;S.push({name:p.name,dom:'hero',title:'saint',sex:p.sex});if(S.length>9)S.shift();Folk.event(t,'The '+t.name+' honour '+p.name+', who led them for '+years+' years, among the servants of '+F.gods[0].name+'.','faith')};
 /* a faith taken over from others brings its teaching along: the gods must agree with it */
 const D0=Faith.daily;Faith.daily=function(t){const r=D0.apply(this,arguments),F=t.faith;if(F&&OneGod.is(t)&&F.gods.length>1)OneGod.begin(t,F);return r}}

;

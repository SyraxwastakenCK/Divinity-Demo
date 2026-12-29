/* ---- src/sim/times.js ---- */
'use strict';
/* ===== What people call their own times =====
   'Medieval', 'Bronze Age', 'Neolithic': these are words of scholars who looked back many hundreds of years later. Nobody who lived then said them. In the world (the Holy Book,
   the chronicle, the tales) a time has the name that those who lived through it, and their singers, gave it: the Morning of the First Ear, the Song of the Plough, the Shadow of the Towers. Each world has
   its own names, the same for all in it. The scholars' names stay only where the player looks from above: the tree of knowledge, the pages of a people.
     Times.era(4), Times.period(9)   the name; Times.speak(text) puts them in place of the scholars' words, also in what an older save has written down */
const Times={
  E:[null,['the Long Dawn','the Years beneath the Stars','the Time without Thresholds'],['the Morning of the First Ear','the Promise of the Seed','the Rooting of the Hearths'],['the Song of the Plough','the Days of Ink and Stone','the Rising of the Walls'],['the Shadow of the Towers','the Crown of Stone','the Noon of the Masters'],
    ['the Second Dawn'],['the Opening of the Horizon'],['the Breath of Smoke'],['the Captive Lightning']],
  P:[null,'the Long Hunt','the First Threshold','the Green Years','the Red Dawn of Copper','the Waking of the Iron','the Weighed Word','the Long Evening','the Years of Plough and Prayer','the Turning of the Millstone','the Hour of the Bells','the Second Dawn','the Opening of the Horizon','the Breath of Smoke','the Captive Lightning'],
  h(){const s=String(cfg&&cfg.seed||1);let h=7;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h},
  era(e){const L=this.E[e]||this.E[1];return L[(this.h()+e)%L.length]},
  period(p){return this.P[p]||this.P[1]},
  re:null,q:/Medieval|Primitive|Neolithic|Bronze Age|Iron Age|Antiquity|sedentary|Classical|Hunter-gatherers|Renaissance|Modern|Industrial/,
  /* all the ways the scholars' names stood in the texts of the world */
  speak(s){if(!this.q.test(s))return s;if(!this.re){const N=new Map();for(let e=1;e<ERAS.length;e++)N.set(ERAS[e].name.replace(/ age$/i,''),[0,e]);PERIODS.forEach((n,p)=>{if(n)N.set(n,N.get(n)||[1,p]);if(n&&/ Age$/.test(n))N.set(n.replace(/ Age$/,''),[1,p])});this.N=N;this.re=new RegExp('\\b([Tt]he |[Aa]n? )?('+[...N.keys()].sort((a,b)=>b.length-a.length).join('|')+')( [Aa]ge| period)?(?![\\w])( community| town)?','g')}
    const nm=k=>{const[p,i]=this.N.get(k);return p?this.period(i):this.era(i)},cap=(a,x)=>a&&/^T/.test(a)?x[0].toUpperCase()+x.slice(1):x;
    s=s.replace(/ entered (?:the )?(.+?)( age)?(?=[."”])/g,(m,b)=>this.N.has(b)?' entered the time they call '+nm(b):m).replace(/^(A new time began for the .+?: )([A-Z][\w -]*?)\./,(m,a,b)=>this.N.has(b)?a+nm(b)+'.':m).replace(/people did in the (.+?) period again/,(m,b)=>this.N.has(b)?'people did in '+nm(b)+' again':m);
    return s.replace(this.re,(m,a,k,g,c)=>c?(c===' town'?'a great town':'a place that means to stay'):a||g?/^[Aa]n? /.test(a||'')?nm(k):cap(a,nm(k)):m)},
  /* an older save: every text in it */
  mend(S){const T=S&&S.sim&&S.sim.T;if(!Array.isArray(T))return 0;let n=0;for(const r of T)if(Array.isArray(r))for(let i=0;i<r.length;i++){const x=r[i];if(typeof x==='string'&&x.length>18&&this.q.test(x)){const y=this.speak(x);if(y!==x){r[i]=y;n++}}}return n},
};
{const U=SaveGame.unpack;SaveGame.unpack=function(S){if(S&&S.cfg){const c=cfg.seed;cfg.seed=S.cfg.seed;try{Times.mended=Times.mend(S)}finally{cfg.seed=c}}return U.apply(this,arguments)}}

;

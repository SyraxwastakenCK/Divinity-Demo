/* ---- src/sim/scripture_canon.js ---- */
'use strict';
/* The wider canon (content/scripture_canon.js, tools/scripture/canon.txt). A chapter is opened in one of some fifty names; the Silence speaks as I; people ask and are answered; there are
   prayers with their answer, blessings and woes, counsel, disputes, visions, hymns, and letters to peoples that live. Chapters of the east and of the desert have their own. plan() goes
   through the whole Book once and looks only at the chapters before each one, so a Book that grows keeps what it has. No form says that anything happened; the letters only hold what is
   known (the name of the people, its village, its ruler, its years). Nothing of it is kept in the save. */
const CanonPlan=new WeakMap();
Object.assign(Scripture,{
  hk(k){let h=7;for(let i=0;i<k.length;i++)h=(h*31+k.charCodeAt(i))>>>0;return h},
  /* of which land a chapter is: 'e' the east, 'd' the desert, '' any */
  soil(c){const m=/^k:([ed])$/.exec(c.k);if(m)return m[1];if(/^e:/.test(c.k))return'e';const t=Folk.tribes&&this.land(c);if(!t)return'';
    try{if(t.camp&&Skins.desert(t))return'd';if(typeof East!=='undefined'&&(t.arch===1||East.is(t)))return'e'}catch(e){}return''},
  plan(M){let P=CanonPlan.get(M);if(P)return P;P=new Map();CanonPlan.set(M,P);const C=SCR_CANON,nm=new Map(),us=new Map(),ad=new Map(),cnt={},last=[];let i=0;
    for(const c of M){i++;if(c.pv)continue;const K=C[c.b]||{},s=this.soil(c),S=s==='e'?C.east:s==='d'?C.desert:null,z={s,n:'',f:null,a:null,l:null};P.set(c.k,z);const n=cnt[c.b]=(cnt[c.b]||0)+1,N=c.V.length;
      /* the name that has not been said for the longest */
      const Q=(S&&n%2?S.n:[]).concat(K.n||[],C.begin.n);let b=Q[0],bw=1e9;if(c.b==='begin')b=C.begin.n[0];else for(const x of Q){const w=nm.has(x)?nm.get(x):x===C.begin.n[0]?0:-1;if(w<bw){bw=w;b=x}}nm.set(b,i);z.n=b;
      if(N<2&&c.b!=='begin')continue;
      const turn=n%3,F=(S?S.f:[]).concat(K.f||[]);let to=null;
      if(turn===2&&/^p:/.test(c.k)&&!c.end)to=this.letter(c,s,i,us);if(to){z.l=to;continue}
      if(turn!==2||!SCR_LIT[c.b]||!SCR_LIT[c.b].a.length){let g=null,gw=1e9;for(const f of F){const u=us.get(f);if(u&&(u[1]>=2||i-u[0]<60))continue;const w=(u?1000+u[0]:0)+(last.includes(f[0])?50:0)+F.indexOf(f);if(w<gw){gw=w;g=f}}
        if(g){const u=us.get(g);us.set(g,[i,u?u[1]+1:1]);last.push(g[0]);if(last.length>3)last.shift();z.f={q:g[0],t:g[1],L:g.slice(2),at:N>=8?Math.floor(N*.55):-1};continue}}
      /* those it tells of are spoken to: the words that were not used for the longest */
      const who=this.whose(c),A=SCR_LIT[c.b]?SCR_LIT[c.b].a.filter(a=>who||!a.some(l=>l.includes('{a}'))):[];let g=null,gw=1e9;for(const a of A){const u=ad.get(a);if(u&&i-u<16)continue;const w=u||0;if(w<gw){gw=w;g=a}}
      if(g){ad.set(g,i);z.a=g.map(l=>l.replace(/\{a\}/g,who))}}
    return P},
  letter(c,s,i,us){const t=this.land(c);if(!t||t.gone||!t.camp)return null;const w=this.ruler(t,W.time),v=this.home(t.id,W.time),y=Folk.year()-Folk.year(Math.max(0,c.at));if(!w||!v||y<6)return null;const own=SCR_CANON[s==='e'?'letter_e':s==='d'?'letter_d':'letter'].a,A=s?own.concat(SCR_CANON.letter.a):SCR_CANON.letter.a,f={a:t.name,v,w,n:this.wnum(y),y:this.ord(Folk.year())};let a=null,b=1e9;for(const x of A){const u=us.get(x);if(u&&i-u[0]<45)continue;if((u?u[0]:0)<b){b=u?u[0]:0;a=x}}if(!a)return null;us.set(a,[i,1]);
    return a.map(l=>l.replace(/\{(\w)\}/g,(m,k)=>f[k]))},
  /* how a verse begins: not every one with And. Only words that say no more than the verse does; x: the verse as it is shown */
  BR:{tr:{'':['Ve','','Hani','','Ve','Derken',''],e:['','','Ve','','Derken','',''],d:['','Andolsun ki','Ve','','Hani','','Bil ki']},en:{'':['And','','Now','','And','Behold,',''],e:['','','And','','Now','',''],d:['','Verily,','And','','Behold,','','Now']}},
  breath(x,j,c){const tr=typeof Dil!=='undefined'&&Dil.cur==='tr';if(tr&&/^[a-zçğıöşü]/.test(x))x=Dil.cap(x);if(this.nolit||c.pv)return x;const m=(tr?/^Ve (?=\S)/:/^And (?=\S)/).exec(x);if(!m)return x;const r=x.slice(m[0].length),B=this.BR[tr?'tr':'en'][this.soil(c)],w=B[(j+this.hk(c.k))%B.length],up=()=>r[0]==='“'?r:r[0].toLocaleUpperCase(tr?'tr':'en')+r.slice(1);
    if(w===(tr?'Ve':'And'))return x;if(!w||!j||c.b==='begin'||!/^[A-ZÀ-ÖØ-ÞÇĞİÖŞÜ]/.test(r)||/[?]/.test(r)||!tr&&/^(?:I|O) /.test(r))return up();return w+' '+r},
  /* what is said at the end of every other Part instead of proverbs */
  ENDS:[['numbers','The Numbered Sayings'],['hours','Prayers of the Hours'],['riddles','Riddles of the Threshold'],['blessings','Blessings and Woes']],
  /* a form in words, for the copy */
  formText(f,T){const s='\n'+T(f.t)+'\n',L=f.L;if(f.q==='p'){const a=T(L[L.length-1]);return s+L.slice(0,-1).map(l=>T(l)+'\n      '+a).join('\n')+'\n'}return s+L.map(T).join('\n')+'\n'},
});
{const L0=Scripture.lit;Scripture.lit=function(c,M){const Z=L0.apply(this,arguments);Z.n='';Z.f=null;Z.l=null;if(this.nolit||c.pv)return Z;const p=this.plan(M).get(c.k);if(!p)return Z;Z.n=p.n;Z.a=p.a;Z.l=p.l;
   /* a chapter with a parable and a form: the form stands in the middle of it, or not at all */
   Z.f=p.f&&Z.k&&p.f.at<0?null:p.f;return Z}}

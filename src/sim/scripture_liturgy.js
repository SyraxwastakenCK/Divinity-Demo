/* ---- src/sim/scripture_liturgy.js ---- */
'use strict';
/* How the Book is spoken (content/scripture_lit.js), learnt from the holy books of the world and from the invented ones: a chapter opens with a name called upon, an oath, a question
   or a call; one line comes back in it like the breath of those who recite; between the verses the years are told that went by, the season, who ruled, and what befell elsewhere in
   the same year; then those it tells of are spoken to by name, and a parable may follow; verses stand in lines, not in blocks; and where a Part ends there are proverbs.
   The parables are parables. All else is either words only or taken from what is known (the times of the verses, the rulers of a people). None of it is kept in the save: it is chosen
   from the place of the chapter in the Book when the page is opened. */
Object.assign(Scripture,{
  /* n: which chapter of its kind it is */
  nth(c,M){let n=0;for(const q of M){if(q===c||q.k===c.k)return n;if(q.b===c.b&&!q.pv)n++}return n},
  /* the name of those a chapter tells of, '' if it is not of someone */
  whose(c){const m=/^(?:p|n|m|w|t|r):/.test(c.k)&&/^(?:Of (?:the )?(.+?)(?: and the Chain)?|The (?:realm|empire|kingdom|lordship) of (?:the )?(.+))$/.exec(c.t);return m?m[1]||m[2]:''},
  /* {o: the lines it opens with, r: the line that comes back, at: after which verses, w: the threads [before which verse, words, the chapter it points to], a: the address, k: the parable} */
  lit(c,M){const L=!this.nolit&&SCR_LIT[c.b],Z={o:null,r:'',at:[],w:[],a:null,k:null};if(!L||c.pv||!c.V.length)return Z;const n=this.nth(c,M),z=L.o.length,N=c.V.length,turn=(P,k)=>n<P.length?P[n]:n%k===0?P[(n/k|0)%P.length]:null;
    Z.o=n<z?L.o[n]:n%2===1?L.o[((n>>1)+z)%z]:null;   /* when all have been said, every other chapter goes without */
    if(L.r.length&&N>=6){Z.r=L.r[(n+(n/L.r.length|0))%L.r.length];for(let i=2;i<N-1&&Z.at.length<3;i+=4)Z.at.push(i);if(N-1-Z.at[Z.at.length-1]>=2&&Z.at.length<3)Z.at.push(N-1)}
    const who=this.whose(c);if(N>=2){const P=L.a.filter(a=>who||!a.some(l=>l.includes('{a}'))),a=P.length&&turn(P,2);if(a)Z.a=a.map(l=>l.replace(/\{a\}/g,who))}
    /* each parable is told once in the whole Book, in the longer chapters */
    if(L.k.length&&N>=4){let j=0;for(const q of M){if(q===c||q.k===c.k)break;if(q.b===c.b&&!q.pv&&q.V.length>=4)j++}if(j%2===0&&j/2<L.k.length)Z.k=L.k[j/2]}
    Z.w=this.weave(c,M,n);return Z},
  weave(c,M,n){const W0=SCR_WEAVE,R=[],V=c.V,hk=this.hk?this.hk(c.k):n*3,H=(k,i)=>W0[k][(hk+i)%W0[k].length];if(typeof W0==='undefined'||c.b==='begin'||V.length<3)return R;const U=new Set();let i=0,last=-9,g=0;
    const add=(j,k,f,to,y)=>{if(j-last<2||R.length>=1+V.length/4)return 0;let x='';for(let q=0;q<W0[k].length&&!x;q++){const s=H(k,i+q);if(!U.has(s)&&!(y&&(y<17||y>70)&&/had now a child/.test(s)))x=s}if(!x)return 0;U.add(x);i++;last=j;R.push([j,x.replace(/\{(\w)\}/g,(m,h)=>f[h]),to||'']);return 1};
    const t=this.land(c);let told=0,met=0;
    for(let j=1;j<V.length;j++){const a=V[j-1].at,b=V[j].at,y=Math.floor((b-a)/YEAR);
      if(y>=6&&y<400&&g<2&&add(j,'g',{n:this.wnum(y)},'',y)){g++;continue}
      if(t&&told<2&&j>1){const w=this.ruler(t,b),r=w&&(t.rulers||[]).filter(r=>r.from<=b&&(!r.to||r.to>=b)).pop();if(w&&r&&b-r.from>YEAR*.5&&!c.t.includes(w)&&!V[j].x.includes(w)&&!V[j-1].x.includes(w)&&told!==w&&add(j,'z',{w,a:this.low('The '+t.name)})){told=told?2:1;continue}}
      /* what the Book tells elsewhere of the same year */
      if(!met&&j>=3){let to=null;for(const q of M)if(q!==c&&!q.pv&&/^[pnrwtms]:/.test(q.k)&&q.t!==c.t&&!this.refsTo(V[j-1],q,c)&&q.V.some(v=>Math.abs(v.at-a)<YEAR*.4&&v.w>=0&&v.e!==V[j-1].e)){to=q;if(q.b!==c.b)break}if(to&&add(j,'m',{},to.k)){met=1;continue}}
      if(V[j-1].at>0&&(j+n)%3===0)add(j,'uvxy'[Math.floor(((b/YEAR%1+.125)%1)*4)],{})}
    return R},
  refsTo(v,q){return v.x.includes(q.t.replace(/^(?:Of |The )(?:the )?/,''))},
  /* the people a chapter tells of */
  land(c){const[k,i]=c.k.split(':'),a=k==='p'?+i:k==='r'?((Courses.R.find(r=>r.id===+i)||{}).lord||0):0;return a?Folk.tribes.get(a)||(Folk.graveyard||[]).find(t=>t.id===a)||null:null},
  /* a verse in its lines: at each half-verse and each sentence; a list of names stays whole */
  cola(s){const semi=(s.match(/;/g)||[]).length<=3||!/: /.test(s),R=[];let a=0;const re=/([;.!?]["”’]?) (?=\S)/g;let m;while(m=re.exec(s)){const e=m.index+m[1].length;if(m[1][0]===';'&&!semi||e-a<16||s.length-e<12||/(?:^|[ (])[A-ZÇĞİÖŞÜ]\.$/.test(s.slice(a,e)))continue;R.push(s.slice(a,e));a=e+1}R.push(s.slice(a));return R},
  /* the proverbs that stand at the end of each finished Part: of those things that weighed in it, no proverb twice in the Book */
  proverbs(M){if(this.nolit)return M;const Y=Folk.year(),sp=Y<=240?30:Y<=600?50:80;if(Y<=45||M.length<18)return M;const U={},out=[];
    for(let n=0;(n+1)*sp<Y;n++){const a=n*sp*YEAR-YEAR*.125,z=a+sp*YEAR,C={};let any=0;for(const c of M)if(c.at<z&&(c.at>=a||!n)){C[c.b]=(C[c.b]||0)+1;any++}if(any<4)continue;
      const E=this.ENDS&&out.length%2?this.ENDS[out.length>>1]:null;if(E){out.push({k:'say:'+n,t:E[1],b:'wisdom',w:1,at:z-DAY*.01,end:z,am:'',pv:1,V:SCR_CANON[E[0]].s.map((x,j)=>({i:-(n*20+j+1),at:z,x,e:0,w:1}))});continue}
      const K=Object.keys(C).filter(k=>SCR_LIT[k]&&SCR_LIT[k].s.length).sort((x,y)=>C[y]-C[x]||(x<y?-1:1));for(const k of['sign','people','oath','wisdom'])if(!K.includes(k))K.push(k);const S=[];
      for(let r=0;r<3&&S.length<9;r++)for(const k of K){if(S.length>=9)break;const i=U[k]||0;if(i<SCR_LIT[k].s.length){S.push(SCR_LIT[k].s[i]);U[k]=i+1}}
      if(S.length<4)break;out.push({k:'say:'+n,t:'Proverbs',b:'wisdom',w:1,at:z-DAY*.01,end:z,am:'',pv:1,V:S.map((x,j)=>({i:-(n*20+j+1),at:z,x,e:0,w:1}))})}
    return out.length?M.concat(out).sort((a,b)=>a.at-b.at):M},
});
{const O0=Scripture.one;Scripture.one=function(){return this.proverbs(O0.apply(this,arguments))}}

;

/* ---- src/sim/scripture_gloss.js ---- */
'use strict';
/* What the Book thinks of what it tells (content/scripture_say.js). When a verse is new it is read once (know()), and may be given a word of judgement, comfort or warning, which
   stays with it for good (v.q). Not every verse has one: never two beside each other, none where the verse already speaks for itself, and no line comes back before many others
   have been said. Where the Book finds that a thing answers another it told before (SCR_ECHO: they who took tribute now bring it), it says so, and names them.
     v.q  '' none, 'kind|number' a line of SCR_SAY, '=...' the words themselves (an echo) */
{const SELF=/[Tt]he Book|took the seat along|careful counter|one servant the less|for ever\.|\b[Ll]et (?:him|those|her|them|it|the names|this|no one|every|that)\b|Of such small|broken oath|nothing is so lonely|And who shall/,FAR=45;
let P=null;const pools=()=>{P={};for(const q in SCR_SAY){const i=q.indexOf('/'),k=i<0?q:q.slice(0,i);(P[k]||(P[k]=[])).push([q,i<0?null:new RegExp(q.slice(i+1))])}for(const k in P)P[k].sort((a,b)=>!a[1]-!b[1])};
/* what a verse was found to be is kept while its words stay the same */
const KN=new WeakMap(),known=v=>{let r=KN.get(v);if(!r||r[0]!==v.x)KN.set(v,r=[v.x,Scripture.know(v.x)]);return r[1]};
const low=s=>s?s.replace(/^The /,'the '):'',parts=s=>low(s).split(/, | and | with | against /),lone=s=>s&&!/, | and (?:the|others)/.test(s)?low(s):'';
Object.assign(Scripture,{
  com(v){const q=v&&v.q;if(!q)return'';if(q[0]==='=')return q.slice(1);const i=q.lastIndexOf('|'),A=SCR_SAY[q.slice(0,i)];return A&&A[+q.slice(i+1)]||''},
  /* ms: how long it may take (a Book of thousands of verses is not read in one go while the world lives) */
  gloss(ms){const t0=performance.now();let n=0;for(const c of this.C){if(c.b==='begin')continue;for(let j=0;j<c.V.length;j++){const v=c.V[j];if(v.q!=null)continue;v.q=this.weigh(c,j);if(v.q)n++;if(ms&&performance.now()-t0>ms)return n}}return n},
  weigh(c,j){const v=c.V[j],x=v.x;if(SELF.test(x))return'';if(!P)pools();const K=known(v);if(!c.V.some(q=>q.q&&q.q[0]==='=')){const e=this.echo(c,v,K);if(e)return'='+e}
    if(c.V[j-1]&&c.V[j-1].q||c.V[j+1]&&c.V[j+1].q)return'';const N=this.u['?']||0,L=K.map(q=>q[0]);if(!L.length&&c.key[0]==='n')L.push('name');
    for(const k of L.reverse())for(const[key,re]of P[k]||[]){if(re&&!re.test(x))continue;const A=SCR_SAY[key],n=this.u['?'+key]||0;for(let i=0;i<A.length;i++){const z=(n+i)%A.length,q=key+'|'+z,l=this.u['!'+q];if(l!=null&&N-l<FAR||c.V.some(w=>w.q===q))continue;this.u['?']=N+1;this.u['?'+key]=z+1;this.u['!'+q]=N;return q}}return''},
  /* has the Book told before what this verse answers? */
  echo(c,v,K){for(const E of SCR_ECHO)for(const[k,O]of K){if(!E.k[k])continue;for(const h of E.k[k]){const N=h==='p'?(c.key[0]==='p'?c.t.replace(/^Of /,''):''):lone(O[h]),M=E.two?lone(O[E.two]):'';if(!N||E.two&&!M||!this.told(E,N,M,v))continue;const n=this.u['~'+E.id]||0;if(n&&(this.u['?']||0)-(this.u['^'+E.id]||0)<15)continue;this.u['~'+E.id]=n+1;this.u['^'+E.id]=this.u['?']||0;return this.up(E.say[n%E.say.length].replace(/\{(\w)\}/g,(m,q)=>q==='N'?N:M).replace(/([.?!] )([a-z])/g,(m,a,b)=>a+b.toUpperCase()))}}return''},
  told(E,N,M,v){const own='Of '+N;for(const d of this.C){if(d.at>=v.at)continue;const mine=E.w.includes('p_realm')&&d.key[0]==='p'&&d.t===own;for(const q of d.V){if(q.at>=v.at-DAY||q===v||!mine&&!q.x.toLowerCase().includes(N.toLowerCase()))continue;for(const[k,O]of known(q)){if(!E.w.includes(k))continue;if(mine&&k==='p_realm')return q;const a=low(O.a),b=low(O.b);if(E.f==='*'){const L=O.L||'';if(a===N&&b===M||a===M&&b===N||[[N,M],[M,N]].some(([s,t])=>new RegExp('(^|, |and )'+s+' (?:with|against|and) '+t+'(,| and |$)').test(L)))return q}
      else if(E.f==='b'){if((!M||a===M)&&(b===N||parts(O.L).includes(N)))return q}else if(E.f==='at'){if(low(O.at)===N||parts(O.L).includes(N))return q}else if(a===N||!O.a&&E.id==='sold'&&parts(O.L).includes(N))return q}}}return null},
});}

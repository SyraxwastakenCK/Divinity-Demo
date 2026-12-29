/* CPU profile of the fast-forward: node tests/prof.js size seed warmYears years [names...] (prints who calls the named functions) */
const L=require('./lib');(async()=>{const[,,n=288,seed='4242',w=.4,y=1,...who]=process.argv;const {p,close}=await L.open();
await L.world(p,{size:+n,seed,type:'continents',humans:true,wildlife:true});await L.years(p,+w);
const c=await p.context().newCDPSession(p);await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:500});await c.send('Profiler.start');
const ms=await L.years(p,+y);const {profile:P}=await c.send('Profiler.stop');const src=require('fs').readFileSync(__dirname+'/../dist/index.html','utf8').split('\n');const mod=[];let m='';for(const l of src){const k=/^\/\* ---- src\/(\S+)/.exec(l);if(k)m=k[1];mod.push(m)}
const tot=P.samples.length,by=new Map(P.nodes.map(n=>[n.id,n])),par=new Map;for(const n of P.nodes)for(const c of n.children||[])par.set(c,n.id);
const nm=n=>(n.callFrame.functionName||'fn')+'@'+(mod[n.callFrame.lineNumber]||'')+':'+n.callFrame.lineNumber,cnt={},self={},inc={},call={};for(const s of P.samples)cnt[s]=(cnt[s]||0)+1;
for(const s in cnt){const k=nm(by.get(+s));self[k]=(self[k]||0)+cnt[s];const seen=new Set;let i=+s;while(i!==undefined){const q=nm(by.get(i));if(!seen.has(q)){seen.add(q);inc[q]=(inc[q]||0)+cnt[s];for(const w of who)if(q.startsWith(w+'@')){let a=[],j=par.get(i);for(let z=0;z<4&&j!==undefined;z++){a.push(nm(by.get(j)));j=par.get(j)}const t=w+' <- '+a.join(' <- ');call[t]=(call[t]||0)+cnt[s]}}i=par.get(i)}}
const top=(o,k)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,k).map(([n,c])=>(c/tot*100).toFixed(1)+'% '+n).join('\n');
console.log('ms/yr',ms,'\nSELF\n'+top(self,22),'\nINCL\n'+top(inc,50),'\nCALLERS\n'+top(call,14));await close()})()

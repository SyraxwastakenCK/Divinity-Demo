/* The sea on the graphics card: it compiles and draws without an error; where only the processor plays the card, Water draws instead; the rocks stand in the water.
   usage: node tests/sea.js */
const L=require('./lib.js');let bad=0;const ok=(n,v,x)=>{console.log((v?'PASS ':'FAIL ')+n+(x!==undefined?' '+JSON.stringify(x):''));if(!v)bad++};
(async()=>{for(const keep of[1,0]){const o=await L.open({vp:{width:800,height:500}}),p=o.p;try{await p.waitForFunction(()=>{try{return!!Ocean}catch(e){return false}});await p.evaluate(k=>{Ocean.keep=k},keep);await L.world(p,{size:160,type:'continents',seed:'5',humans:true});await p.waitForTimeout(2000);
  const r=await p.evaluate(()=>({sea:Ground.sea,on:Ocean.on(),soft:Ocean.soft(Ground.gl),err:Ground.gl.getError(),rocks:Reefs.list.length,dry:Reefs.list.filter(q=>W.H[(q.y|0)*W.N+(q.x|0)]>=W.sea).length}));
  if(keep){ok('the sea is on the card, without an error',r.sea&&r.on&&!r.err,r);ok('rocks stand, and in the water',r.rocks>0&&!r.dry,[r.rocks,r.dry])}else ok('without a real card Water draws the sea',r.on===!r.soft&&!r.err,r);
  ok('no errors',!o.errs.length,o.errs)}catch(e){ok('it ran: '+(e.stack||e),false)}await o.close()}process.exit(bad?1:0)})();

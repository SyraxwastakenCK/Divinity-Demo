/* a picture of every biome of one world, near and from far: node tests/biomes.js outdir [seed] [size] */
const L=require('./lib');(async()=>{const[,,out,seed='6',n=576]=process.argv;const o=await L.open();try{const t=Date.now();await L.world(o.p,{size:+n,type:'continents',seed,wildlife:true,humans:true});console.log('built',Date.now()-t);
 await o.p.evaluate(()=>{speed=0;W.time=DAY*2.3;document.body.classList.add('noui')});await o.p.waitForTimeout(2500);await o.p.screenshot({path:out+'/b_all.png'});
 const P=await o.p.evaluate(()=>{const r={},N=W.N;for(let b=2;b<13;b++){let best=null,bs=0;for(let k=0;k<4000;k++){const x=12+Math.random()*(N-24)|0,y=12+Math.random()*(N-24)|0;if(bioAt(y*N+x,0)!==b)continue;let c=0;for(let a=0;a<40;a++){const X=x+(a%8)*3-10,Y=y+(a>>3)*4-8;if(bioAt(Y*N+X,0)===b)c++}if(c>bs){bs=c;best=[x,y]}}if(best)r[BN[b]]=best}return r});
 for(const k in P){await o.p.evaluate(([x,y])=>{cam.x=cam.tx=x*W.K;cam.y=cam.ty=y*W.K;cam.z=cam.tz=9},P[k]);await o.p.waitForTimeout(2200);await o.p.screenshot({path:out+'/b_'+k.replace(/ /g,'_')+'.png'})}
 console.log(JSON.stringify(P),'errors',o.errs.length,o.errs.slice(0,4).join('\n'))}finally{await o.close()}})();

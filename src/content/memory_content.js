/* ---- src/content/memory_content.js ---- */
'use strict';
/* How peoples remember (sim/recall.js, Phase 10.7).
   RC_VIEWS   the ways a people can look at a thing that happened. s: how it is told (c: who is told of, in words, see Recall.ctx);
              short: the same in a few words, for the reasons of a relation; r: what it does to the feeling towards the other people (-1..1);
              x: what in it the record does not bear out (f(m,e,t) gives the sentence, or '')
   RC_SETS    for a kind of event and the part a people had in it: the views it can come to, and how near each lies to it (w).
   Nothing here is an event: a view is only ever put on an event that is in the chronicle. */
const RC_VIEWS={
  /* wars */
  brave:{s:c=>'We beat the '+c.o+', because we were the braver.',short:o=>'we still sing of how we beat them',r:-.12},
  right:{s:c=>'Right was with us against the '+c.o+', and all the world saw it.',short:o=>'right was with us against them',r:-.4,x:(m,e,t)=>Recall.side(e,t.id)==='a'?'The record says that they went to war themselves.':''},
  hard:{s:c=>'We won against the '+c.o+', and stood among our dead, and nobody sang.',short:o=>'we won against them, and nobody sang',r:-.05},
  wronged:{s:c=>'The '+c.o+' fell upon us, and we had done them nothing.',short:o=>'they fell upon us once, and our children know it',r:-.85,x:(m,e,t)=>Recall.side(e,t.id)==='a'?'The record says that it was they who began the war.':''},
  unbeaten:{s:c=>'The '+c.o+' never beat us. Hunger and bad luck did.',short:o=>'we say that they never beat us',r:-.45,x:()=>'The record says that they lost.'},
  folly:{s:c=>'Our own ruler led us against the '+c.o+', and we paid for it.',short:o=>'our own rulers led us against them',r:-.05},
  both:{s:c=>'There was a war with the '+c.o+'. Neither side can say any more what it was for.',short:o=>'the old war between us is buried',r:.06},
  stood:{s:c=>'We stood beside our friends in that war, as we had sworn.',short:o=>'we stood together in an old war',r:.25},
  /* lords */
  yoke:{s:c=>'The '+c.o+' took our land and our freedom, and we do not forget it.',short:o=>'they took our freedom, and we do not forget it',r:-1},
  order:{s:c=>'The '+c.o+' came, and after them there was law on the roads.',short:o=>'they brought law, the old people say',r:.3},
  gave:{s:c=>'We brought the '+c.o+' peace and law.',short:o=>'we think that we brought them law',r:.05},
  free:{s:c=>'We broke the yoke of the '+c.o+' with our own hands.',short:o=>'we broke their yoke',r:-.35},
  risen:{s:c=>'The people stood up against those who ruled them.',r:0},
  torn:{s:c=>'We fought each other that year, brother against brother.',r:0},
  thankless:{s:c=>'We had given the '+c.o+' everything, and they turned on us.',short:o=>'they turned on us, who had given them everything',r:-.5},
  /* bonds */
  oath:{s:c=>'The '+c.o+' gave their word, and broke it.',short:o=>'they broke their word, and it is still told',r:-.9},
  forced:{s:c=>'We had no choice about the '+c.o+'. Anyone would have done the same.',short:o=>'we say that we had no choice',r:-.1,x:()=>'The record knows of nobody who forced them.'},
  friend:{s:c=>'The '+c.o+' and we became friends, and it was good.',short:o=>'the old friendship is still told of',r:.4},
  hand:{s:c=>'When we had nothing, the '+c.o+' came with full baskets.',short:o=>'they came with full baskets when we had nothing',r:.8},
  gift:{s:c=>'We fed the '+c.o+' when they were hungry.',short:o=>'we fed them once',r:.15},
  cold:{s:c=>'The '+c.o+' did not want us any more.',short:o=>'they did not want our friendship any more',r:-.3},
  shut:{s:c=>'The '+c.o+' shut their markets, and wanted to see us hungry.',short:o=>'they once shut their markets to us',r:-.45},
  /* hunger, sickness, disaster */
  came:{s:c=>c.w.charAt(0).toUpperCase()+c.w.slice(1)+' came, as such things come, and nobody was to blame.',r:0},
  heaven:{s:c=>'We had done wrong. '+c.w.charAt(0).toUpperCase()+c.w.slice(1)+' was sent to teach us.',r:0,x:(m,e)=>Recall.divine(e)?'':'The record knows nothing of a punishment.'},
  rulers:{s:c=>c.w.charAt(0).toUpperCase()+c.w.slice(1)+' came because those who ruled us did not care.',r:0},
  strangers:{s:c=>'The '+c.o+' brought us '+c.w+'.',short:o=>'our old people say that a sickness came from them',r:-.6,x:(m,e)=>e.h&&e.h.P.some(q=>q[0]===m.f)?'':'The record does not say that it came from there.'},
  foe:{s:c=>c.w.charAt(0).toUpperCase()+c.w.slice(1)+' was the work of the '+c.o+', who carried off our bread.',short:o=>'we lay a hungry year at their door',r:-.7},
  /* beginnings, faith, works, the great */
  led:{s:c=>'We were led. Nobody finds such a road alone.',r:0},
  driven:{s:c=>'We went because we could not stay.',r:0},
  bold:{s:c=>'We went out, and were not afraid.',r:0},
  left:{s:c=>'The '+c.o+' and we were one people once.',short:o=>'we were one people once',r:.2},
  cast:{s:c=>'The '+c.o+' did not want us, so we went.',short:o=>'they once drove us out',r:-.4},
  truth:{s:c=>'We kept the true faith. Others lost it.',r:-.1},
  holy:{s:c=>'That day something greater than people was among us.',r:0},
  ours:{s:c=>'Our people did that, and nobody before them.',r:0},
  great:{s:c=>c.h?'There was never another like '+c.h+'.':'There was never another like that one.',r:0},
  small:{s:c=>c.h?'Many speak well of '+c.h+'. My grandmother did not.':'Many speak well of that one. My grandmother did not.',r:0},
  dim:{s:c=>'It is said that it was so. Who can know?',r:0},
  plain:{s:c=>'So it was, and so we tell it.',r:0},
  /* what one only heard of others */
  news:{s:c=>'So the traders tell it.',r:0},
  warn:{s:c=>'So it goes with those who trust in walls and full barns.',r:0},
  dread:{s:c=>'Remember what the '+c.o+' did to them. We could be next.',short:o=>'we have heard what they did to others',r:-.45},
};
const RC_SETS={
  war:{win:[['brave',m=>1+(m.R.includes('bold')?1:0)],['right',m=>m.side==='d'?1.6:.8+(m.R.includes('just')?.5:0)],['hard',m=>Math.min(2,m.dead/Math.max(6,m.n)*12)]],
    lose:[['wronged',m=>m.side==='d'?2.4:.5+(m.R.includes('cruel')||m.R.includes('ambitious')?.6:0)],['unbeaten',m=>.8+(m.R.includes('ambitious')?.6:0)],['folly',m=>m.side==='a'?1.6*(m.newRule?1.6:1):.1]],
    draw:[['both',m=>1.1],['wronged',m=>m.side==='d'?1.6:.4],['right',m=>.8]],t:[['stood',()=>1]]},
  conquest:{l:[['gave',()=>1.3],['brave',()=>1]],v:[['yoke',m=>2],['order',m=>m.under&&m.res<.25?1:.05]]},
  freed:{v:[['free',()=>1]],l:[['thankless',m=>1.4],['order',()=>0]]},
  rebellion:{s:[['risen',m=>.6+m.poor*.6],['torn',()=>1],['thankless',m=>m.f?1.4:0]],n:[['free',()=>1.2],['cast',()=>.8]],t:[['news',()=>1]]},
  betrayal:{a:[['forced',()=>1]],b:[['oath',()=>1]],t:[['oath',()=>.6],['news',()=>1]]},
  alliance:{'*':[['friend',()=>1]]},treaty:{'*':[['friend',()=>1]]},
  help:{a:[['gift',()=>1]],b:[['hand',()=>1]]},
  parted:{a:[['forced',()=>1]],b:[['cold',()=>1]]},embargo:{a:[['right',()=>1]],b:[['shut',()=>1]]},
  famine:{'*':[['came',()=>1],['heaven',m=>m.god*1.6],['rulers',m=>m.poor],['foe',m=>m.robbed?2.2:0]]},
  epidemic:{'*':[['came',()=>1],['heaven',m=>m.god*1.6],['strangers',m=>m.f?.9*(m.shut?1.7:1):0]]},
  disaster:{'*':[['came',()=>1.1],['heaven',m=>m.god*1.8]]},
  founding:{n:[['bold',()=>1],['driven',()=>.7],['cast',m=>m.feud?1.5:.15],['left',()=>.8]],f:[['left',()=>1],['thankless',m=>m.feud?1:.1]]},
  migration:{'*':[['driven',()=>1],['bold',()=>.6],['led',m=>m.god]]},
  faith:{'*':[['holy',()=>1.2],['plain',m=>1-m.god]]},schism:{'*':[['truth',()=>1],['dim',m=>.5-m.god*.4]]},
  passing:{'*':[['great',()=>1.6],['small',m=>.35+m.poor*.4]]},
  discovery:{'*':[['ours',()=>1]]},
  heard:{'*':[['news',()=>1],['warn',m=>.4+m.lost*.6],['dread',m=>m.near?1.2:.1]]},
  '*':{'*':[['plain',()=>1]]},
};
/* kinds of event that are remembered in the same way */
for(const[k,L]of Object.entries({war:['battle','siege','civil_war'],conquest:['vassal'],famine:['want'],rebellion:['coup','succession'],disaster:['climate','divine'],migration:['exodus','settled'],founding:['split','breakup'],faith:['prophet','holy','revival','memorial'],discovery:['age','work','land_found','town','power','growth','first','dynasty','united','realm','renewal','height','reunited','ret','rule']}))for(const q of L)RC_SETS[q]=RC_SETS[k];
/* a calamity in words */
const RC_WHAT={famine:'the hunger',want:'the hard year',epidemic:'the sickness',disaster:'the disaster',climate:'the bad years',divine:'what happened'};
/* the reading of the faith: k -> how it is said of the god g */
const RC_FAITH={punish:{n:'a punishment',s:g=>g+' was angry with us.'},test:{n:'a test',s:g=>g+' wanted to see what we would do.'},gift:{n:'a gift',s:g=>g+' gave it to us.'},sign:{n:'a sign',s:g=>g+' showed us the way.'},call:{n:'a calling home',s:g=>g+' called the great one home.'}};
/* what one person says of it, by nature; m: their own memory of it, if they have one */
const RC_SAY={temper:['I would do it all again, only harder.','Do not ask me to forgive.'],curiosity:['The old ones tell it one way at the fire and another way at the well.','I was there, and I still do not know how it began.'],spirit:['We had been warned. Nobody was listening.','I prayed the whole night.'],loyalty:['We held together. That is what I remember.','We did what we were told, and we did it well.'],greed:['Somebody grew fat on it. Somebody always does.','We lost more than anyone counted.'],
  child:['I was small. I remember the smoke, and my mother’s hand.','I was small. They told me not to look.']};

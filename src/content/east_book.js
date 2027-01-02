/* ---- src/content/east_book.js ---- */
'use strict';
/* The peoples of the medieval east in the Holy Book: three chapters that begin when the first thing of their kind happens.
     Toward the Sunrise             houses with lifted roofs, palaces, roofed walls, a king who draws his own sword
     Of the Two Swords              the samurai: the first of a people, land for service, the lonely road, the fall
     Of Those Who Walk on Roofs     the ninja: the Book knows no more of them than the peoples do; who sent them stands here only where it came out
   Every verse comes from a sentence of the chronicle (sim/eastwar.js, sim/eastpalace.js, sim/fort.js). */
Object.assign(SCR,{
  esun:['{Y} the face of the Book turns toward the sunrise, and it beholds {a}. Wide are their sleeves and low are their voices; and the corners of their roofs are lifted up, as if the house were about to answer.'],
  esun2:['And {a} also dwell toward the sunrise; and their children learn to bow before they learn to speak.','Also {a} raised their roofs at the corners, that the rain might have farther to fall, and the eye farther to rise.'],
  ebegun:['And {w} of {a} said: Let there be a house whose roofs are of gold, one above another. And the hills gave up their trees.'],
  egold:['And at {at} the great house stood finished, roof above roof; and on that morning the sun rose twice: once over the hills, and once over the tiles.'],
  epal:['And at {at} a house was built for the one who sits above {a}, with red pillars and a wide gate; and everyone who went in by it went in smaller.'],
  eman:['And {x} shut a gate behind them at {at}, and planted a garden within it, and called the quiet their own.','And {x} built at {at} a house of many roofs and few words; and the street before it learned to walk softly.'],
  ewall:['And {a} set a wall round {at}, and a roof upon the wall. For they had thought of the enemy, who comes seldom, and of the rain, which comes always.'],
  eking:['And the enemy stood among the pillars of {at}. Then {w}, who sat above {a}, drew the sword that no one had ever seen him draw.'],
  eking1:['And there was no one left who could stand before {w}, the first among {a}. Then he rose from his high seat; and it was seen that he also had but two hands, and that there was a sword in them.'],
  esam:['And {w} of {a} was given two swords, and was called samurai, that is: one who serves. Before him no one at {at} had borne them.','And at {at} the two swords were laid before {w}; and he bowed to them first, and then to those who gave them. He was the first among {a}.'],
  eland:['And {w} had guarded the fields of others for so long that a field was given to him also. And he learned that the earth does not obey the sword.'],
  eroad:['And {w} went out from {at} alone, with two swords and a little rice. They asked him: Whom do you seek? And he said: The one who will come back.','And {w} of {a} took the road that no one had ordered him to take; and behind him they left the gate open until dark.'],
  ehome:['And {w} came home to {at} from the edge of the known land, and hung the two swords upon the wall. And he spoke less than before, and was asked more often.'],
  efell:['And {w} of {a} fell with the sword in his hand and with his face toward the enemy. They laid both the swords beside him, and no one asked for them.','And {w}, who had borne the two swords for {a}, did not step back; and where he had stood they found him.'],
  enin:['{Y} they began to whisper at {at} of such as walk upon the roofs by night, and take silver, and leave no name. And each looked at his neighbour; and his neighbour was already looking at him.'],
  ekill:['And at {at} one lay down in the evening and did not rise in the morning; and the bolt was still before the door. It came in with the dark, they said, and it went out with the dark.'],
  eseen:['And at {at} a tile fell in the deepest hour of the night, and the whole town awoke. What no watchman had heard, a tile had told.'],
  efire:['And the {x} of {at} burned in the night, and no lamp had been left in it. The fire took no wages; but the one who had carried it there had been paid.'],
  echest:['And at {at} the seals upon the treasure were whole in the morning, and the treasure was less. And they asked the seals, and the seals had told the truth: no one had broken them.'],
  esings:['And at {at} the ruler laid a floor that sings beneath every foot; and from that night the house slept to the sound of its own fear.'],
  eship:['And a ship of {at} that had come home from every sea was wounded in her own harbour, by night, while the rope still held her. The sea swore that it was not the sea.'],
  estow:['And a ship of {at} bore upon the waters one whom no one had counted, clothed in the night, among the sacks. And the sea, which is patient, said nothing of it to the crew.'],
  estraw:['And the caravan of {a} opened its packs upon the road, and behold, straw. And they remembered the carrier who had been so willing; and no one could remember the face.'],
  efall:['And {w} of {at} lay in the morning at the foot of the stairs, and the whole house said: A fall. And the stairs, which had been there, were not asked.'],
  edart:['And at {at} death came upon a breath, and the thing that carried it was no longer than a finger. And they measured it again and again, as if it might grow.'],
  eear:['And {a} learned what had been spoken behind shut doors, in a house that was not theirs. For a wall has one side for him who builds it, and another side for him who listens.'],
  etrail:['And the {x} of {at} burned in the night, and a trail went out from the ashes, and it led to {b}. And they stood long at the end of it, and said nothing, and remembered.'],
  ecloth:['And at {at} one was slain who was clothed in the night itself; and when they drew away the cloth, there was a face like their own. No one knew it. And no one slept the better for it.'],
  esilver:['And at {at} one was slain who was clothed in the night itself, and in the purse lay the silver of {b}. The mouth was shut for ever; but the silver spoke.']});
Object.assign(SCR_SAY,{
  esun:['The sun asks no people whether it may rise over them.'],
  egold:['Gild the roof, and the rain will still find the seam.','He who lives under gold hears the rain as others do.'],
  epal:['A high threshold makes a small guest, and a lonely host.'],
  ewall:['He is wise who builds against his enemy, and wiser who builds against the weather.'],
  eking:['A crown is a roof in fair weather.','Blessed are they whose king has an idle sword.'],
  eking1:['The last guard of a king is the man he was before he was king.'],
  esam:['He who carries two swords must carry them in peace also; and then they are heavier.','To serve is also a crown, but it is not seen from afar.'],
  eland:['The sword takes a field in one day; the plough must take it again every year.'],
  eroad:['He who goes alone goes at the pace of his own heart.'],
  ehome:['The world makes the loud man louder, and the wise man quiet.'],
  efell:['The sword remembers no one. That is why there are books.'],
  enin:['He who buys the dark cannot tell it where to stop.'],
  ekill:['A bolt keeps out the wind. Hatred has a key.'],
  eseen:['Heaven watches over the sleeper with small things.'],
  efire:['Whoever burns the barn of his neighbour has been warm for one night.'],
  echest:['A seal keeps an honest hand from the silver. It was never asked about the other kind.'],
  esings:['He who makes the floor to sing must learn to sleep with music.'],
  eship:['The deep has never lied about its dead. Ask the shore.'],
  estow:['Count the breaths in the dark, and then count the crew.'],
  estraw:['Be slow to praise the hand that asks for the heaviest load.'],
  efall:['Not everything that falls has stumbled.'],
  edart:['The smallest door is wide enough for the end.'],
  eear:['Say in the house only what the roof may repeat.'],
  etrail:['Ash is soft, and keeps the foot of everyone.'],
  ecloth:['Under every mask there is a child of some mother.'],
  esilver:['Silver has a tongue, and it was never loyal.']});
const EAST_PSALM={two:['A Song of the Long Road','A thousand days the blade is polished, that it may be drawn for one breath.','I have learned to strike, and I have learned to bow; and the second took me longer.','Let my hand be quick, and let my anger be slow.','And if I do not come home, do not say: he is lost. Say: he is on the road.'],
  roof:['A Prayer before Sleep','Bar the door, and bar it again; and set down your fear beside your shoes.','I said: I have wronged no one so much that he would pay for it. And I began to count, and I lay awake.','You who are above every roof, watch over mine.','And let me be woken by the cock, and not by the tile.']};
const EastBook={
  T:{sun:['people','Toward the Sunrise'],two:['sword','Of the Two Swords'],roof:['sorrow','Of Those Who Walk on Roofs']},
  /* one verse: chapter, kind, words, weight, how many of its kind a chapter bears */
  put(ch,k,o,at,e,w,max){const S=Scripture,[b,t]=this.T[ch],c=S.open(b,'e:'+ch,t,at);if(c.V.filter(v=>v.k===k).length>=(max||2))return;const v=S.add(c,S.say(k,o),at,e,w);if(v){v.k=k;if(!c.ps&&EAST_PSALM[ch]&&c.V.length>=3)c.ps=EAST_PSALM[ch].slice()}return v},
  /* the first time a people of the east is spoken of */
  face(t,o,at,e){if(!t||o.a==null)return;const c=Scripture.ch('e:sun'),N=c&&c.V.filter(v=>v.k==='esun'||v.k==='esun2')||[];if(N.some(v=>v.x.includes(o.a)))return;this.put('sun',N.length?'esun2':'esun',o,at-1,e,N.length?20:44,N.length?5:1)},
  /* true: the sentence is told here */
  hear(e){const s=e.text,at=e.at;if(!/samurai|two swords|mansion at|golden roofs|palace of|for long service|drew the sword himself|over the roofs|on the roofs|in black|dog had barked|In the night fire broke out|treasure chamber of|floor that sings|at its moorings|bored through the planks|found straw|straw in sacks|foot of the stairs|A dart no longer|under the roof of the ruler|came home after| round .+ was finished after/.test(s))return false;
    const S=Scripture,t=e.t[0]&&Historian.any(e.t[0]),L=e.t[0]&&Folk.tribes.get(e.t[0]),o={a:t&&S.P(t),at:t&&S.home(t.id,at),w:e.p[0]?S.who(e.p[0]):'',y:S.year(at)};let m;const east=!!L&&EastWar.land(L),sun=(k,w,n)=>{this.face(t,o,at,e);this.put('sun',k,o,at,e,w,n);return true};
    if(m=s.match(/^(.+?) was named a samurai of the /)){o.w=o.w||m[1];this.face(t,o,at,e);this.put('two','esam',o,at,e,34,4);return true}
    if(m=s.match(/^(.+?) was given .+ for long service with the sword/)){o.w=o.w||m[1];this.put('two','eland',o,at,e,26,2);return true}
    if(m=s.match(/^(.+?), a samurai of the .+, set out alone to see the world/)){o.w=o.w||m[1];this.put('two','eroad',o,at,e,26,3);return true}
    if(m=s.match(/^(.+?), a samurai of the .+, fell with the sword in hand/)){o.w=o.w||m[1];this.put('two','efell',o,at,e,38,4);return true}
    if(m=s.match(/^(.+?) came home after \d+ days/)){const p=Folk.byId.get(e.p[0]);if(!p||!p.sam)return false;o.w=o.w||m[1];this.put('two','ehome',o,at,e,26,2);return false}
    if(m=s.match(/^(.+?), .+ of the .+?, drew the sword himself: (the enemy had come|nobody else)/)){o.w=o.w||m[1];return sun(m[2][0]==='t'?'eking':'eking1',46,2)}
    if(/who go over the roofs at night and can be hired/.test(s)){this.put('roof','enin',o,at,e,36,1);return true}
    if(/not a dog had barked/.test(s)){this.put('roof','ekill',o,at,e,34,2);return true}
    if(/someone in black had been seen on the roofs/.test(s)){this.put('roof','eseen',o,at,e,22,2);return true}
    if(m=s.match(/^In the night fire broke out in the (.+?) of .+\. It had been laid(?:, and the trail led to (the .+?)\.)?/)){o.x=m[1];o.b=m[2];this.put('roof',m[2]?'etrail':'efire',o,at,e,30,2);return true}
    if(m=s.match(/^Someone in black was killed at .+?\.(?: On the body was silver of (the .+?)\.)?/)){o.b=m[1];this.put('roof',m[1]?'esilver':'ecloth',o,at,e,30,2);return true}
    /* what came of it in palaces, harbours and on the roads (sim/shadow.js) */
    if(/^The seals on the treasure chamber of /.test(s)){this.put('roof','echest',o,at,e,32,2);return true}
    if(/ laid a floor that sings under every foot\./.test(s)){this.put('roof','esings',o,at,e,26,2);return true}
    if(/ began to burn at its moorings at |bored through the planks from below\.$/.test(s)){this.put('roof','eship',o,at,e,28,2);return true}
    if(/ the crew found somebody in black\.|, there was straw in sacks that had been full\.$/.test(s)){this.put('roof','estow',o,at,e,26,2);return true}
    if(/^The caravan of the .+ found straw in them\./.test(s)){this.put('roof','estraw',o,at,e,26,2);return true}
    if(m=s.match(/^(.+?) was found one morning at the foot of the stairs\. At /)){o.w=m[1];this.put('roof','efall',o,at,e,32,2);return true}
    if(/^A dart no longer than a finger /.test(s)){this.put('roof','edart',o,at,e,30,1);return true}
    if(/^Somebody had lain a night under the roof of the ruler of /.test(s)){this.put('roof','eear',o,at,e,24,1);return true}
    if(!east)return false;
    if(/ordered a great palace with golden roofs to be built/.test(s)&&o.w){sun('ebegun',28,2);return false}
    if(m=s.match(/^The (great palace|palace) of .+ was finished\./)){sun(m[1][0]==='g'?'egold':'epal',m[1][0]==='g'?46:30,2);return false}
    if(m=s.match(/^(The .+?)(?:, led by .+?,)? moved into its new mansion at /)){o.x=m[1].replace(/^The /,'the ');sun('eman',18,3);return false}
    if(/^The .+ round .+ was finished after /.test(s)&&L.fort&&L.fort.segs.length&&(WALL_SETS[L.fort.segs[0].set]||{}).east){sun('ewall',28,3);return false}
    return false},
};
{const T=Scripture.take;Scripture.take=function(e){if(!e.of){let r=false;try{r=EastBook.hear(e)}catch(x){console.error('EastBook',x)}if(r&&!e.h)return}return T.apply(this,arguments)};
 const P=SCR_PART.people;SCR_PART.people=x=>/unrise/.test(x)?'When the Book looked toward the sunrise':P(x);const Q=SCR_PART.sword;SCR_PART.sword=x=>/Two Swords/i.test(x)?'In the days of the two swords':Q(x);const R=SCR_PART.sorrow;SCR_PART.sorrow=x=>/Roofs/.test(x)?'When they walked on the roofs':R(x)}

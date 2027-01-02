/* ---- src/content/siren_book.js ---- */
'use strict';
/* The Voice in the Sea in the Holy Book. The Book is written by men: it tells what the peoples heard, said and lost, and never what it was.
   A chapter begins when the first people speaks of it; its verses come from what really happened (Folk.event, siren_lore.js). */
Object.assign(SCR,{
  sir:['{Y} a voice was heard over the waters, and no mouth was seen from which it came. And {a} asked one another what it was; and each gave a different answer, and not one was proved.'],
  sirtold:['And the word of the Voice came also to {a}; and some bowed their heads, and some laughed, and both looked at the water.','Then {a} spoke of it by the fire, in a low voice; for what is sung in the deep is told upon the land.'],
  sirhome:['And the {x} came home to {at}, and there were empty places upon its benches. They who had kept their places were asked what they had seen; and no two of them had seen the same.','And a ship came home to {at} with fewer than it had carried out. It called them by name, said one; there was only the wind, said another.','And at {at} they counted those who came ashore, and counted them again; and the number did not grow.'],
  sirgift:['And {a} gave the first bread and the first fish to the sea, for the sake of the Voice; and the sea took it, and did not say for what.'],
  siraltar:['And at {at} they set an altar by the sea, with shells and with pearls; and they built it with its face to the water, and not to the heavens.'],
  sirtemple:['And at {at} the altar had become too small for all who came; and they built a house for the Voice, and the steps of it went down into the tide.'],
  sirnight:['And in the night {a} stood upon the shore, and no one spoke; and they called it the Night of the Song. They had come to listen; and who can say whether they were not listened to?'],
  sirpil:['And {w} of {a} went down to the shore where the Voice had been heard, and sat there until it was dark.'],
  sirshore:['And {w}, for whom they had already wept, lay upon the shore and lived. And they asked: Who carried you? And there was no answer.'],
  sirlost:['And the {x} went out with a gift for the sea; and the sea took the gift, and the ship also.'],
  sirwake:['And the old tale, at which the children had laughed, was told again at {at}; and this time they did not laugh.'],
  sirlast:['And the last of {a} who could say: I have seen it, lay down and died. From that day it was a story.']});
Object.assign(SCR_SAY,{
  sir:['What all can hear and none can name, by that let no one swear.','Beauty is not a promise.'],
  sirtold:['A tale needs no ship to cross the sea.'],
  sirhome:['The sea keeps its dead, and it keeps its reasons.','Bind him whom you love, when the loveliest thing in the world calls him.','Do not mock him who heard it; and do not envy him.'],
  sirgift:['He who pays the deep is never told the price.'],
  siraltar:['Men kneel before that which feeds them, and before that which devours them; and seldom do they ask which of the two it is.'],
  sirtemple:['Fear also can build; and it builds well.'],
  sirnight:['Not everything before which men are silent is holy; yet the silence is.'],
  sirpil:['Some go to seek an answer, and some to be near the question.'],
  sirshore:['Mercy also has come up out of the deep, and did not give its name.'],
  sirlost:['A gift is not a bridle.'],
  sirwake:['The tale sleeps; that of which it tells does not.'],
  sirlast:['When the last one who trembled at it is dead, a thing becomes a legend.']});
const SIREN_PSALM=['A Song of the Shore','You who sing where there is no shore, do not sing my name.','You who know the names of the drowned, forget mine for this night.','Bread I have given you, and oil; give my son the wind that leads home.','And if you must sing, then sing so that I wake.'];
{const R=Scripture.raw;Scripture.raw=function(e,s,at){
   if(!/Voice|Night of the Song|altar by the sea|gift to the sea|fewer, and those who came back|whom they had given up/.test(s))return R.apply(this,arguments);
   const t=e.t[0]&&Historian.any(e.t[0]),o={a:t&&this.P(t),at:t&&this.home(t.id,at),w:e.p[0]?this.who(e.p[0]):'',y:this.year(at)};let m,k='',w=24,max=2;
   if(/can say what the Voice in the Sea is/.test(s)){k=this.ch('h:voice')?'sirtold':'sir';w=k==='sir'?46:18}
   else if(m=s.match(/^The (.+?) came home to (.+?) with \d+ sailors? fewer/)){k='sirhome';o.x=m[1];o.at=m[2];w=34;max=3}
   else if(/began to leave the first bread and the first fish to the sea/.test(s))k='sirgift';
   else if(m=s.match(/^In (.+?) they set an altar by the sea/)){k='siraltar';o.at=m[1];w=38}
   else if(m=s.match(/^In (.+?) they built a house for the Voice/)){k='sirtemple';o.at=m[1];w=44}
   else if(/kept the Night of the Song/.test(s)){k='sirnight';w=40;max=1}
   else if(m=s.match(/^(.+?) of (the .+?) walked to the shore where the Voice/)){k='sirpil';o.w=m[1];o.a=m[2];w=20}
   else if(m=s.match(/^(.+?), whom they had given up, lay alive on the shore/)){k='sirshore';o.w=m[1];w=42}
   else if(m=s.match(/^The (.+?) had sailed with a gift to the sea and was lost/)){k='sirlost';o.x=m[1];w=36}
   else if(/old tale of the Voice in the Sea was told again/.test(s)){k='sirwake';w=40}
   else if(/^The last of the .+ who had seen the Voice in the Sea/.test(s)){k='sirlast';w=40}
   if(!k)return R.apply(this,arguments);
   const c=this.open('holy','h:voice','The Voice in the Sea',at);if(c.V.filter(v=>v.k===k).length>=max)return;const v=this.add(c,this.say(k,o),at,e,w);if(v)v.k=k;
   if(k==='sirnight'&&v&&!c.ps)c.ps=SIREN_PSALM.slice()}}
{const P=SCR_PART.holy;SCR_PART.holy=x=>/Voice/.test(x)?'When the Voice was heard':P(x)}

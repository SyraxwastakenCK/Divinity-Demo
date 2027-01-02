/* ---- src/content/hidden_book.js ---- */
'use strict';
/* The murders by night in the Holy Book: a chapter for the west, one for the east, one for the desert, each with drawings of its own.
   It begins with the first who is killed by the cup or the knife, and it knows only what the peoples came to know: whose hand it was stands
   here only where it came out. Every verse comes from a sentence of the chronicle (sim/intrigue.js, statecraft.js, conquest.js). */
Object.assign(SCR,{
  hcup:['And at {at} a cup was filled for {w} by a hand that did not tremble. And they praised the wine; but {w} did not rise from the table.','And {w} of {a} drank in the evening, and asked for no second cup.'],
  hknife:['And {w} lay down to sleep at {at}, and the door was shut; and it was not known that the danger lay on this side of the door.','And in the night one came to {w} of {a} who did not knock. The lamp had gone out; and it was not the wind that had put it out.'],
  hseat:['And {w}, who ruled {a}, was dead before the cock crew; and before the lamps were lit {x} sat in the seat. And all bowed down; and they bowed with open eyes.'],
  hhand:['And they asked at {at}: Whose hand was it? And the hand was found, and it was the hand of {x}. And many remembered that they had clasped it.'],
  hfoil:['And there was whispering at {at} against the life of {w}. But the wall had ears, and the ears had a mouth; and {w} lived.','And a snare was laid for {w} of {a}; and it was seen before it was sprung.'],
  hlive:['And they sought the life of {w} in the dark, and did not find it. And from that day {w} looked into every cup before drinking.'],
  hrealm:['And it became known to {a} that {b} had sent death to {w} by night, as one sends a gift. And they made ready to give thanks for it.'],
  hgov:['And strangers had set {w} over {at}; and at the foot of the stairs they found {w}. And the whole town had slept soundly; so said the whole town.']});
Object.assign(SCR_SAY,{
  hcup:['Look not into the cup; look into the face of him who fills it.'],
  hknife:['He who fears the gate forgets the chamber.','The knife asks for no name; it asks for a door.'],
  hseat:['He who climbs over the dead sits high, and sits badly.'],
  hhand:['The blood dries; the question does not.'],
  hfoil:['Two can keep a secret, if heaven is not the third.'],
  hlive:['To be hated is a watchman who never sleeps.'],
  hrealm:['What is sent by night comes home by day.'],
  hgov:['The key of a city does not open it.']});
const HIDDEN_PSALM=['A Prayer over the Cup','I have broken bread with the one who hates me, and I did not know it.','Show me my enemy while he is still my friend; or let me not know it, and let me eat in peace.','You alone see the hand beneath the table.','Let mine lie open upon it.'];
const HiddenBook={
  T:{w:'Of the Hidden Hand',e:'Of the Shadow behind the Screen',d:'Of the Night upon the Terraces'},
  land(t,at){const L=t&&Folk.tribes.get(t.id);return L&&EastWar.land(L)?'e':t&&/desert|oasis/.test(Miniature.bio(t.id,at))?'d':'w'},
  put(t,k,o,at,e,w,max,cup){const S=Scripture,key='k:'+this.land(t,at),c=S.open('sorrow',key,this.T[key[2]],at);if(c.V.filter(v=>v.k===k).length>=max)return;const v=S.add(c,S.say(k,o),at,e,w);if(v){v.k=k;if(!c.ps&&c.V.length>=3)c.ps=HIDDEN_PSALM.slice()}},
  /* true: the sentence is told here and nowhere else */
  hear(e){const s=e.text,at=e.at;if(!/murdered: |was found dead|murdered in the hall|The hand behind|plot |meant to kill|tried to kill|poison in the cup|know now that/.test(s))return false;
    const S=Scripture,t=e.t[0]&&Historian.any(e.t[0]);if(!t)return false;const o={a:S.P(t),at:S.home(t.id,at),y:S.year(at)},go=(k,w,n)=>{this.put(t,k,o,at,e,w,n);return true};let m;
    if(m=s.match(/^(.+?) was murdered: (poisoned|stabbed in the night)\.$/)){o.w=m[1];return go(m[2][0]==='p'?'hcup':'hknife',28,3)}
    if(m=s.match(/^(.+?) was found dead one morning, .+?\. Before the day was over (.+?) sat in the seat\.$/)){o.w=m[1];o.x=m[2];go('hseat',44,3);return false}
    if(m=s.match(/^(The .+?) was murdered in the hall\. The .+?, (.+?), who had plotted it, took the seat\.$/)){o.w=m[1].replace(/^The /,'the ');o.x=m[2];go('hseat',44,3);return false}
    if(m=s.match(/^The hand behind the death of .+? was (.+?)\.$/)){o.x=m[1];return go('hhand',34,2)}
    if(m=s.match(/^A plot of .+? against the life of (.+?) of the (.+?) was found out\.$/)){o.w=m[1];o.a='the '+m[2];return go('hfoil',24,3)}
    if(m=s.match(/ had meant to kill (.+?)\.$/)){o.w=m[1];return go('hfoil',24,3)}
    if(m=s.match(/^A plot against (the .+?) was found out: /)){o.w=m[1];return go('hfoil',24,3)}
    if(m=s.match(/^Someone tried to kill (.+?)(?: of the .+?)?\. (?:No one knows who|The trail led to the .+?)\.$/)||s.match(/^.+? tried to kill (.+?) and was caught\.$/)||s.match(/^Someone put poison in the cup of the governor of .+?\. (.+?) did not drink\.$/)){o.w=m[1];return go('hlive',26,2)}
    if(m=s.match(/^The .+? know now that (.+?) of the (.+?) had (.+?) killed\.$/)){o.b=m[1]+' of the '+m[2];o.w=m[3];go('hrealm',42,2);return false}
    if(m=s.match(/^(.+?), who governed (.+?) for the .+?, was found dead at the foot of the stairs\.$/)){o.w=m[1];o.at=m[2];return go('hgov',34,2)}
    return false},
};
{const T=Scripture.take;Scripture.take=function(e){if(!e.of){let r=false;try{r=HiddenBook.hear(e)}catch(x){console.error('HiddenBook',x)}if(r&&!e.h)return}return T.apply(this,arguments)}}

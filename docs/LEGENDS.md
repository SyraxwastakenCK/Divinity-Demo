# The White Stag, the curse and the Night Wolf

Code: `src/sim/holy.js`, `src/render/holy_art.js`, `src/content/holy_anims.js`. Pictures: `dist/assets_12.js`, cut from the player's sheets by `tools/holytool` and packed by `tools/fortart/pack.py`. Tests: `tests/holy.js` (a, b, c, d).

- **Killing the stag.** Beasts leave it alone. A hungry people under a proud ruler may dare to hunt it, a devout one rarely does. It gives no meat: it kneels, rises and goes up into the sky.
- **The curse** falls on the whole people of the one who killed it. Game grows shy, plants near the houses wither, neighbours turn away, people are afraid at night, and the Night Wolf haunts them.
- **The end of it.** When enough of them have been taken (a tenth of the people, 2 to 7), or after three years. A rite of atonement halves what is left. A wolf that is slain comes back while the curse lasts, but the price is lower.
- **The wolf** eats human flesh and nothing else. By day it sleeps in a den 13 to 22 steps away. At night it circles the houses, stalks someone who is outside, leaps, feeds, and is gone before morning. Fire, company and walls help. Spears drive it off.
- **Its death** is played from six drawings (wounded, staggering, falling, the last snarl, turning to shadow, gone) in about five seconds, with crossfades, wisps of shadow and eyes that go out (`HolyArt.fade`, cut by `tools/holytool/wolfdeath.py`). There is no meat on it, and nothing is left in the end.
- **The narrator** has 20 moments for the holy beasts (`src/ui/saga_holy.js`, `tests/saga_holy.js`): coming, being met, spared, hunted and leaving, the wolf's nights, the rite, the beast a people holds sacred, and your own beast rising again.

## What they are, and what people think they are

Code: `src/sim/myth.js`, `src/ui/myth_ui.js`. Tests: `tests/myth.js` (a, b, c).

**The truth, told only to the god** (the player): in the panels of the two beasts, in the powers that bring them, in the panel of a curse, and by the narrator.

- The White Stag is the god's reflection. Kindness brings it back sooner and makes it shine more at night; while the god is angry it stays away and its light is dim (`Myth.heart`, `Myth.shine`).
- The Night Wolf is the god's anguish and anger. The death of the stag tears it loose. So does the god's own wrath: three or four heavy blows on the peoples in a short time, and it gets up by itself and goes to those the hardest blow fell on (`Myth.wrath`; not when the law of dark things is off, and at most once in six years).
- It lies down when the anger has gone, or when the god is good to that people again. A cursed people can be forgiven in the same way: about four good deeds that reach them (`Myth.mercy`). They are not told why the wolf went.

**The stories, which are all that people have.** Nobody in the world knows, and the chronicle never settles it.

- Each people makes up its own mind: the stag is a hidden power, a dead ruler, the lord of the wood, a sign of good years or only a pale deer; the wolf is the anger of a hidden power, something great in pain, a man nobody buried, a thing sent by enemies or only a great wolf. What is nearer to their own faith is likelier. The true answer is one of the guesses and nothing marks it.
- There is always a second opinion. Between 4 and 85 in 100 believe, never none and never all. Every person has a mind of their own about it, and their words stand in their panel.
- Sight and death make belief grow; years make it fade, faster when the last one who saw it is dead. Travellers carry the story to other peoples, and it can change on the way. New blood can change what a people holds it to be. Two of them quarrel over it by the fire.
- It matters: who takes the stag for a deer dares to hunt it more easily and is slower to ask forgiveness.

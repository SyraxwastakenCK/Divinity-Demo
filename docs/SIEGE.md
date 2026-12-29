# Phase 6.4: siege warfare

Before this phase a band before a walled town beat on the gate for about a day, and far from the view the wall was a single number.
Now a siege lasts for days and has one record, `B.sg`, on the battle it belongs to. The record is the same in the god's view and out of it.

| File | What is in it |
|---|---|
| `src/content/siege_data.js` | engines, ways into a town, ways a town falls, works a wall can be given (data only) |
| `src/sim/siege.js` | the record, the leader's decisions, hunger, terms, treason, sorties, the storm far away, the fall |
| `src/sim/siege_field.js` | the same siege man by man, in view |
| `src/sim/fort.js` | the walls of 6.0, now with strength for every stretch, breaches, repair, an old ring that guards while a new one is built |
| `src/render/siege_art.js` | engines, breaches, stones, men on walls and ladders |
| `src/ui/siege_ui.js` | the siege panel, lines in the army and tribe panels, map marks |
| `tests/siege.js`, `tests/siege_stage.js` | 19 questions asked of the real simulation |

## Walls and gates
- Every stretch can take so much (`Fort.tough`: palisade 1, sandstone 2.4, stone 3.4). It is sound, cracked, or broken through. A breach is a real gap.
- Axes and beams hurt a palisade gate; against stone walls and barred gates they do little (`hand`).
- Inside, broken stretches are mended by night if there is wood or stone. In peace everything is built up again.
- In dangerous times a finished wall gets an iron-bound gate, pots of pitch, or wooden galleries (`FORT_WORKS`), if the people know how and have the goods.
- Pieces that nobody can reach (water, cliffs) become gaps, so that walls get finished.

## The great walls
The walls of sandstone and grey stone are the player's own pictures (`src/content/great_walls.js`, `tools/fortart`): about twice as high and wide as before, with towers and gatehouses to match. The older pictures are still there and are used if these are missing. The engines are drawn in parts that move (`src/render/engine_art.js`).

## Engines
| Engine | Era | Knowledge | Crew | Way in |
|---|---|---|---|---|
| Ladders | 2 | none | 3 | over the wall |
| Battering ram | 3 | wheel | 6 | the gate |
| Catapult | 3 | carpentry, ironworking | 4 | breaks the wall |
| Siege tower | 4 | carpentry, wheel | 8 | over the wall |
| Trebuchet | 4 | carpentry, engineering | 6 | breaks the wall |

An engine needs the knowledge, the goods, enough hands and timber. The timber comes from trees that stand near the camp and are really felled.
In view, men fell, carry, build, push and serve. Engines can be burned by sorties and are left as wrecks.

## The leader
Four times a day the leader looks again and chooses: storm, build, throw stones, wait for hunger, offer terms, or go home.
The choice depends on the odds, bread on both sides, winter, help on the way, how closed the ring is, and the leader's courage and skill.
Nobody builds an engine that would not be enough. A council of war also counts what its people could build (`Siege.reach`).

## The ring
How much of the town is shut in depends on the number of men and on the sea. It decides how much food still gets in.

## How a siege ends
Over the wall, through a breach, through the gate, by hunger, on terms, by treason; or the besiegers are thrown back or go home.
A storm brings fire, killing and plunder. Hunger and terms are milder. In a war for rule a taken town weighs much more, and the winners stay about a day.

## Measured
30 sieges each, out of view, equal ages:

| Case | Taken | Thrown back | Went home |
|---|---|---|---|
| Era 2, palisade, 30 men | 16 | 9 | 5 |
| Era 3, stone, 28 men | 24 | 1 | 5 |
| Era 4, stone, 34 men | 18 | 11 | 1 |
| Era 4, stone, 26 men | 7 | 1 | 22 |

In old worlds sieges take about 0.2 % of the simulation's time.

## Adding an engine
One line in `SIEGE_ENGINES` and a model in `SIEGE_MODELS`. If it opens a town in a new way, also a line in `SIEGE_WAYS` and a case in `siege_field.js`.

## Partly there
- Out of view, a storm that fails ends the siege; in view it may be tried again.
- Men use the walking, chopping, striking and shooting they already had. The engines themselves move, swing and throw.
- Terms are seldom accepted. Ladders are often thrown down.
- Bands that come over the sea without a camp still beat on the gate in the old way.
- There are no moats, mines under walls, or cannon.

## Not in this phase
Barracks, depots and garrisons (6.5, see `docs/INFRASTRUCTURE.md`), governing or resisting in taken towns (done since, 6.6: `docs/CONQUEST.md`), blockades by ships (done since, 6.7: `docs/NAVY.md`), the full history of wars (done since, 6.8: `docs/ANNALS.md`).

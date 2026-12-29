# Pirates

The pictures are the player's own: six people of the crew (sixteen sheets, and the strong man and the keeper of the chain with eleven more), the ship and the burning wreck. `tools/pirateart/` cut them, cleaned them and drew the in-betweens; the result is `dist/assets_22.js` (71 pictures, 10 MB, loaded only when there are pirates in the world).

| File | What is in it |
|---|---|
| `src/sim/pirates.js` | crews, camps, ships, voyages, fights, captives, friends and enemies |
| `src/render/pirates_art.js` | who wears which picture, the colours of a crew, sails and flags, the burning ship, casks and sacks, the camp |
| `src/ui/pirates_ui.js` | panels, the almanac page, the little map, the deed "Call pirates" |
| `src/ui/saga_pirates.js` | what the narrator says of them, and of alliances between peoples (`docs/SAGA.md`) |
| `src/sim/pirate_base.js` | the bases, on a shore and on the open sea; their guns; empty ones; the betrayal; the captives dragged to the pen |
| `src/content/pirate_decks.js` | where one can walk in each picture of a base, what is hidden behind a wall, fires, berth, pen, posts |
| `src/render/pirate_base_art.js` | the bases with flags, fire and smoke; feet on the decks, people behind walls |
| `src/content/pirate_dark.js` | written by the tools: frames of the dark crew, their ship, the bases |
| `src/content/pirate_art.js` | written by the tools: frames, sizes, guns and sails of the ship |
| `tests/pirates.js` | questions asked of the real simulation, parts a to l |

Nothing exists twice: captives are on the same chain as those of the slave master (`p.chain`, with `pir`), those who are sold become `p.thrall` with an owner and a price, inns are the buildings of the peoples, ships sail on the routes of `sea.js` and are shot at by the same guns. Pirate ships are not on the list `Sea.ships`; they have numbers of their own (`PIR.SHIP0`).

## A crew
- **Six.** The woman captain, the man captain, a woman and a man of the crew, the strong man, the keeper of the chain. One of the two captains commands, the other is mate and follows if the first dies. Whoever is missing is replaced in that very place: somebody from an inn, a sailor of a taken ship, a captive who changes sides, or a stranger who rows out to them.
- **Up to four crews** in a world (two or three in small ones, and never more than half the number of peoples, plus one). They come when at least one people can sail and ships are on the sea. Each has a name, a set of two cloth colours and a pennant in them; everybody in a crew is dyed from the same set.
- **The camp** lies on a shore away from the peoples: tents, chest, barrels, rack of weapons, stakes, fire, black flag. There they eat, sit, sleep, stand guard and practise with the sword.

## The dark crew
Five more people drawn by the player: the woman captain, the man, the woman with the hook, the man with two daggers, the fat one with the spiked club. The black ship and the horned rock are theirs (`dist/assets_24.js`, `assets_25.js`, both fetched only when such a crew or base is in the world).
- One in a world at most. The second crew of a world is the dark one if there has been none yet.
- They take nobody else in, except one: **the bald strong man of the first crew they meet betrays his own and goes over to them** (`Pirates.meet`). He keeps his picture, lives and sails with them, and the two crews are enemies from then on. His old crew finds no other strong man for some years. To meet one they sail to a crew they do not know yet, or it happens by chance, on land or at sea.
- **The fat one drags the captives.** The men on his chain are pulled along the ground behind him; they lose a little health and strength on the way, never their life. Women walk on the chain like everywhere else, and nobody under 16 is ever taken. This was decided here.

## The bases
Three pictures: timber and stone for ordinary crews, the horned rock for the dark one.
- **On a shore** where there is room for one, or **on the open sea**, far from land. Old camps of worlds saved earlier get one if there is room; otherwise they keep their tents.
- It is a real thing in the world: nobody walks, builds or sails through it. In the sea its decks, stairs and bridges are ground to walk on (`Eco.PR` 255), and the crew eats, sleeps, sits, keeps watch and holds captives there.
- Its guns fire at rivals and warships that come to storm it, and behind its walls blows hurt less.
- When a crew is no more the base stands empty for 12 years; another crew may move in. People left on it are brought to the coast. After that the sea takes it.

## Food and the hold of the ship
- The ship has room for 42 meals. What is plundered or bought is carried down to the boat in casks and sacks and stays in the hold; only what does not fit goes into the camp.
- When the camp has no bread, somebody goes to the ship and fetches a cask.
- On a voyage they live from the hold. If the ship goes down, its stores go with it; if a warship or a rival takes it, they take the stores too.
- A village that is far weaker than the crew does not fight: its people run for the woods with the children and leave the stores to it. Soldiers, or enough hands, still stand. What was plundered lately has little left to take, so the crews leave it alone for most of a year.
- Bread comes from villages (raids), inns (paid in gold), and taken ships. Where a harbour has no inn yet, they buy at its stalls or on the pier; harbours of 22 people and more now build an inn. If all that fails they fish from the shore, and at sea over the side, which only just keeps them alive.

## What they do
The captain weighs, for every village, inn, market and lane of the sea: how hungry they are, how far it is, how strong the guard is, how many captives they hold.
- **At sea:** traders, fishing boats and small warships (war cogs, only when the crew is stronger). They show the flag, chase, board, take cargo, stores and some of the crew. From larger warships they run. **A kraken never touches a pirate ship.**
- **Raids:** the bell rings, some of the village fight, the others flee. They fight, plunder stores and treasury, and the keeper of the chain takes people of 16 and older. They break off when a third is down. Walled villages are avoided.
- **Inns:** stolen goods find a buyer, then a table for all and stores for the hold.
- **Captives** cut wood and mend the ship in the camp, may run away when few are on guard, and are sold to rulers and rich houses of peoples that keep slaves, or ransomed by their own.
- **The slave master is a friend.** They meet him on the shore, he lives in their camp for some days, buys captives, and they take him over the sea to where he wants to go.
- **Allies and rivals:** crews feel something for each other, changed by visits, shared hunts and prizes both wanted. Allies visit and sail together; rivals fight with broadsides and swords and storm each other's camps.
- **The peoples strike back:** a people robbed often enough sends its warships after them; those taken alive are judged for piracy.

## What is made up here
- The pictures show no motion for being hurt and for dying; those were made from the drawings of the standing figures.
- Pistols and ship's guns belong to the pirates because the sheets show them. No people of the world gets them.
- Crews with no room for a base keep the camp of tents.
- The dark crew have no picture of their own for being hurt and for dying either.

## Switches
World law `pirates` (off: the crews end, the captives are free). Deeds of a god: `call_pirates` and `call_dark`, on a shore or on open water.

## In the long run (phase 10.11)

Hundreds of years showed that crews could empty a small world. What holds them back now: a coast that was plundered lately, or a hamlet of a few
families, is worth little to them (`worth`, `hits`); people who have buried the brave of the last raids hide (`hope`); defenders who are badly cut get away, and when a
third of them is down the rest run and are not followed (`yield`); there are never more crews than the coasts can feed, and none comes to a world with fewer than sixty people once three have been there (`max`).

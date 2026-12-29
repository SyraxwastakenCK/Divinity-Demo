# What the first plan asked for and was still missing

The whole first plan (phases 1 to 6) was read again against the code. Most of it was there; these were not. Tests: `tests/gaps.js` a, b, y (years), o (an older save).

## The right to rule, and corruption (`src/sim/justrule.js`)
- `t.rule.legit` (0 to 1): how far the people hold that this ruler has the right to sit there. It moves a little every day towards the sum of its reasons: how the seat was won (heir, elected, a coup, murder, set there by strangers), the years on it, an old house, the priests, bread, wars won and lost, laws, the people's name among its neighbours, the ruler's character, officials who steal.
- It changes what the factions think, how often a succession is disputed and how readily taxes are paid.
- `t.rule.graft` (0 to 1, from the third age on): grows with the size of the realm, its vassals and treasure, a greedy ruler or steward, a weak right to rule; writing, a chancellor, town charters and a just ruler hold it down. What is stolen leaves the treasury and turns up as the wealth of the official's house. Now and then someone is found out, loses the office, stands before the judges, and a part comes back. A greedy ruler may laugh it off.
- Panel of a people, Statecraft: "Right to rule" with its four strongest reasons, and "Officials".

## One god, or many (`src/sim/onegod.js`)
Two teachings on an axis of their own. "There is one god" can come to a faith of the third age that is strong, can write, and in which one god has long outweighed the others. The others are remembered as servants of the one, heroes are honoured but not prayed to, no new gods are named. "Many doors, one house" is its opposite. Rare: one people of 86 to 111 in two old worlds after three years.

## Land grazed bare (`src/sim/barrens.js`)
On steppe, savanna and dry grass that is eaten down faster than it comes back the wind takes the soil. The place bears less grass, browse and grain, and mends when it is left alone, faster under rain. Peoples who know the rotation of fields, or lost their pastures once, wear the land less. Lens "Worn land".

## The old are looked after (`src/sim/elders.js`)
A grown child brings food from the store to an old mother or father in the village and sits with them; the frail and the sick first. A kind neighbour looks in on the old who have no one.

## Disasters at towers and forts (`src/sim/strongholds.js`)
Earthquakes, whirlwinds, falling stars, wild fires (wooden ones), landslides and giants harm the towers and forts in the open country. The watch mends them with timber from the town. A tower or a fort can also be shown to a people in a dream (Dream a building, Order).

## Land, roofs and children (`src/sim/landfull.js`, `src/sim/roofs.js`)
- `Landfull.full(t)`: how many live on the land a people can use, against how many it feeds with the tools of the age. Above 60 in 100 fewer children are born; nobody is taken away.
- Where there is no ground left to build on, births also follow the roofs. Such a village begins no yard or monument, gives up its least needed one for houses, and pulls an old house down only if the new one fits.
- Where the woods round a village are gone, young trees are planted and guarded. Straw beyond the need rots.
- Near death for want of water people drink, whatever frightens them. Tests: `tests/roofs.js`, `tests/lifecycle.js o`.

## Limits
- Teachings on the number of gods do not change how two faiths fight; that stays with the zeal and the closedness of a faith.
- Worn land is not painted on the ground itself, only in its lens and in the thinner grass.
- The care of the old uses the walking and standing pictures there are.

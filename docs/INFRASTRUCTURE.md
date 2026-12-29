# Phase 6.5: military infrastructure

| File | What is in it |
|---|---|
| `src/sim/infra.js` | everything: buildings, racks, granary, towers, forts, roads, and where they meet the older systems |
| `src/ui/infra_ui.js` | rows in the people panel, the panel of a tower or fort, beacon fire, road pictures, map marks |
| `tests/infra.js` | 24 questions asked of the real simulation (parts a to f) |

A tower or fort is a strategic place made by hands: an entry of `Strategic.list` with `made:1`. So the watch, the plans of war (take the fort first, then the town), its capture and its drawing are those of every pass and ford (`strategic.js`, `military.js`, `command.js`). Nothing of that exists twice.

## In the town
- **Quarters**: soldiers' hall (8 beds, era 3), barracks (10, era 4), garrison hall (14, era 4 with masonry). Full-time soldiers live there (`p.sol.bed`, `p.home`). Those who do keep better order and condition. A people raises no more standing soldiers than it has beds for, plus five in houses and three to a fort. Nobody already serving is sent away.
- **Training**: archery butts and riding yard. Units of that kind learn 1.6 times as fast there. From era 3 on, longbowmen need butts, knights a riding yard or barracks, heavy foot an armoury (20 racks), an elite company a barracks or garrison hall. Units that exist stay.
- **Arms**: every people keeps a few arms dry at home, the rest needs racks. What has no rack rusts and is lost in time. A stone armoury has 70 racks and lets smiths lay up a reserve. If it burns, arms burn. If the town falls, the victor takes 60 % of them (25 % after a surrender).
- **Army granary**: 60 meals, filled in good years. Armies are given their bread from it first. In a famine it is opened to everyone.

## On the border
- The council looks at the neighbour it fears (`Infra.fear`) and takes the road that enemy would come by. Watchtowers from era 2, forts from era 3, stone ones with masonry.
- The men sent there build it. Timber and stone are spent as the work goes on. Without timber they cut it themselves, at half the speed.
- They bring bread, stay for days, and are relieved. Where nobody has kept watch for more than half a year, the place decays and falls.
- A manned tower sees 18 to 20 steps, a fort 14 to 16. An enemy army in sight: the beacon is lit, the alarm goes from tower to tower, the town arms.
- A garrison falls on an enemy who marches past: wounded, dead, bread lost. Its own people's and allies' armies find bread and rest there.
- A fort can be taken. Whoever lives too far away to hold it (30 steps) burns it.

- Pictures (`src/sim/looks.js`, cut by `tools/fortart/towers.py`): a wooden tower first, then a stone guard tower, by the sea one with beacon baskets, a great watchtower as third level (era 4, masonry), the citadel for a stone fort. On passes and hills the heavy and the tall stone tower. Their fires burn at night when someone keeps watch, and the flag has the holder's colour. In the desert the sandstone ones stay. No picture of the desert is used in any other land. What old worlds had of it is changed when they are opened.

## Roads
From era 3, gangs of soldiers lay a road from the town to its forts and manned posts, piece by piece. With masonry and stone it is paved. Paths cost 0.6 of open ground there (`Way.cost`), for armies, relief, traders, and also for the enemy.

## Measured
See `docs/DEVLOG.md`, entry 25.

## Partly there
- Soldiers build with the working movements they already had. There is no separate picture of men on top of a tower.
- The army's roads go from a town to its own places. Roads between peoples are made by trade (`Roads`), which allies and vassals carry on most.
- Earthquakes, whirlwinds, falling stars, wild fires (wooden ones), landslides and giants damage and break towers and forts (`src/sim/strongholds.js`, since V100). Hail, floods and ordinary storms do not.
- The player can ask for buildings, towers and forts in a dream (Plans), but not for roads.

## Not in this phase
Governing and resisting in taken lands (done since, 6.6: `docs/CONQUEST.md`), naval bases and blockades (done since, 6.7: `docs/NAVY.md`), the full history of wars and their statistics (done since, 6.8: `docs/ANNALS.md`).

## Adding something
A building: one line in `SHELTER` with `beds`, `racks` or `bread`, one in `INFRA_ART`, and when it is asked for in `Infra.need`. A better tower or fort: one more level in `INFRA_WORKS`.

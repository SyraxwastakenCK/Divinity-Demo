# The king and the queen, their guard, the palaces, the shipyards

| File | What it does |
|---|---|
| `src/sim/royals.js` | who is king and queen, the palace (ordered, sited, built by hands), court life, the guard |
| `src/render/royal_art.js`, `src/content/royal_art.js`, `dist/assets_17.js` | the player's pictures: king, queen, guard, two palaces, five shipyards; colours by people |
| `src/ui/royals_ui.js` | the palace and the guard in the panels |
| `src/sim/shipyards.js` | the yards on the shore and the great naval yard |
| `src/sim/bigger.js` | the size of every building beside a person; old towns are loosened once when they are opened |
| `tests/royals.js` a–d, `tests/shipyards.js` a–c, `tests/bigger.js`, `tests/bigworld.js` | questions asked of the real simulation |

## Royals
- Only a medieval people of the desert whose ruler heads a noble house has them. From 18 people on the ruler wants the sandstone palace, from 40 people the great one with the blue domes.
- Two guards stand by the king and two by the queen, always; a people of fewer than sixteen has two in all. They walk at their sides, stand by the thrones, fight, eat and take turns at the gate at night. Whoever falls is replaced at once.
- Where the ground is tight the palace is built up to a third smaller, and poorer houses, pens and workshops make way for it; their timber is given back. Where there is no level ground at all the ruler goes on living in a mansion.

## Shipyards
- Twenty people who build plank ships and have launched two boats get a yard; ships are built a third faster there. The larger yard and the great naval yard with the dry dock follow with the town.
- Slipways must lie in the water and sheds on dry land. Without such a shore ships are built at the pier as before.

## Sizes
- `Settle.wide(b)` is the true width of a building's picture in cells; plots, streets, walls, fields and shadows ask it.
- `Bigger.ease` runs once on an old save: houses that would now stand in one another move a step (1.7 cells at most), and where there is no room they stay a little smaller.

## Worlds
- New worlds are 432, 648, 864 (usual) or 1080 cells wide; they were 288, 432, 576 and 720. A saved world keeps its size.
- The first peoples wake 90 to 190 cells apart. A daughter people looks for land 44 to 72 cells from its mother and from everyone else (`Folk.newLand`), then nearer, and only then as before.
- The far picture of the ground is 3 instead of 4 points per cell above 720 cells, so that none is wider than a phone's canvas can hold.

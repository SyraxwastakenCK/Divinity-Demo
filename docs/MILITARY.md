# Phase 6.1: the military foundation

There are no separate soldiers in Divinity. A soldier is a person of the world with a service record: they eat, tire, fall ill,
age, have a family and die. An army is what a people can spare of itself.

| File | What |
|---|---|
| `src/content/military_units.js` | data only: gear, kinds of unit, corps, formations, ranks, what land and customs incline a people to, what a way of ruling favours |
| `src/sim/military.js` | everything that happens: recruiting, arms, drill, command, spirit, supply, posts, and the questions the war asks |
| `src/ui/military_ui.js` | the army in the panel of a people, a panel for each unit, the service lines of a person |
| `src/render/soldiers.js` | riders, standards, watch fires |
| `tests/military.js` | the twelve validation questions, asked of the real simulation |

## Organisation
War band (first age) → village militia (second) → levy, household guard and garrisons (third) → standing companies and an elite company
(fourth and later). A corps changes with its people's age; old members are taken over. The name of the whole follows ruler and make-up
(tribal war band, village militia, regional levy and garrison, royal army …).

**Command.** Ruler → marshal or war leader → generals (fourth age) → regional commanders → captains and wardens → file leaders → soldiers.
Regional commanders hold *the borders* (the garrisons) or *the home country* (the levy); the marshals of vassal peoples answer for their own lands
and are listed with their armies. Six gifts (tactics, leadership, courage, discipline, loyalty, experience) come from what the person is and has
lived through. A captain's gifts change how fast a unit learns, its order and its spirit; those above add to order and spirit.

## A soldier
`p.sol {t,u,k,full,gear,dr,xp,mor,dis,loy,con,rank,since,from,fights,out,mount}`. Name, age, health, hunger and kin are the person's own.
Strength of the body is inborn (`Military.might`), condition (`con`) follows food, rest, wounds, drill and time in the field. All of it meets in
`Military.str` (worth in a fight), `blow` (how a blow lands), `nerve` (when they run) and `pace` (how fast they march).

## Recruiting
Every half day `want()` weighs adults, food, treasury, fear of the neighbours, laws, character of the ruler, customs, the levy decree, and how many recruits
the ground and the captains can teach at once. Arms are laid up for those about to be called; without arms or material few are called unless the enemy is near.
Those who serve full time do no other work and are paid; the levy keeps its trades and leaves them on muster days.

## Arms and supply
Spears, bows, arrows, shields and leather are made from the people's own wood, stone and hides; swords, crossbows, mail and plate at the forge;
horses come from the herd. Things wear; a piece worn below .22 is asked for again and thrown away when the new one comes. Supply of a unit is bread, whole arms
and dressings (`u.supply`); medicine from the stores is spent on the wounded at home.

## Why armies differ
Hills, woods, open country and coast, wealth, past wars, a warlike custom, horses of their own, neighbours who ride or shoot, the way of ruling, and what can be made at all.
These only change how likely a kind is; nothing is fixed.

## For the next phases

Phase 6.2, plans, armies and orders, is built on this: see `docs/COMMAND.md`. Phase 6.3, the battle itself: `docs/BATTLE.md`. Phase 6.4, sieges: `docs/SIEGE.md`. Phase 6.5, barracks, armouries, towers, forts and roads: `docs/INFRASTRUCTURE.md`.
A unit has `obj`, `state`, `x`, `y`, `spd`, `sup`, `ready`; `Military.units/unit/str/cmd/chain/region/vassalArmies/guards/provision/band/leader` are the questions to ask.
Siege engines are described in `UNITS`; no corps is raised for them: besiegers build and serve them before the town (`docs/SIEGE.md`).

## Found and mended on the way
* The second horn of the morning called back those already marching to the drill ground, and house repairs took men out of the ranks: units drilled about half as much as they should.
* A people without arms called nobody, and without soldiers nobody made arms. Arms are now made ahead, and a soldier with empty hands sees to that first.
* In old worlds herds had died out (4 pens among 111 peoples), so there were no hides for coats and no horse for a rider. The herders now build the first pen themselves,
  a lost herd is begun again after some years, and a settled people fetches real horses from the nearest wild herd or buys them from a neighbour.

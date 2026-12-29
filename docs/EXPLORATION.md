# Phase 9: exploration, maps and the wider world

What was asked, what was there already, and what each part does. Every number on the screens is counted in the simulation.

## What was there before and is used
- `explore.js` (Explore.map, Journey: scouts, envoys and those who leave), `sea.js` (ships, charts, landfalls, colonies), `strategic.js` (passes, fords, bays, oases), `geology.js` (veins), `routes.js` (roads), `migrate.js`, `letters.js`, `learning.js`, `polity.js`, `infra.js`. Nothing of it was removed; each new module switches off with `Module.off=1` and the old behaviour returns.

## 9.1 What each people knows (`src/sim/geoknow.js`)
```
   Explore.map said of every block of six cells only whether a people has ever seen it. Here the same blocks (nothing of the land itself is
   stored a second time) also carry how well they are known, and when someone was last there:
     0 unknown    nobody has ever told of it
     1 rumoured   a guest, a trader or a newcomer spoke of it; nobody of this people has been there
     2 sighted    seen from afar, or from a map that a friend showed
     3 explored   walked by their own feet
     4 surveyed   measured and drawn by those who can (cartography.js)
     5 settled    people live there, as far as this people knows        } not stored: worked out from what it
     6 abandoned  people used to live there                             } believes about places (t.gst, t.gab)
   t.gk    Uint16Array: level in the lowest three bits, above them the year (+1) in which it was last seen
   t.gst   what it believes about the settlements of others: {id:{x,y,n,p(eople),at,r(umour)}}. It is as old as the last look: a village
           that has moved on or died is still on the map until someone goes there and finds the fires cold
   t.gab   places where people used to live [{x,y,n,o,at}]
   How it grows: the land round the camp, the roads of traders, soldiers and herders, ships, explorers (Explore.see); word of mouth where
   people meet (Explore.meet: trade, envoys, newcomers); maps shown by friends (embassies). Daughter peoples take a copy along.
   What it does: nobody settles gladly in land that nobody knows (Folk.siteScore); all of Phase 9 stands on it.
```

## 9.2 and 9.3 Expeditions (`src/sim/expedition.js`)
```
   Before (explore.js) curious peoples sent someone into the nearest blank now and then. Now the council weighs reasons (options): what the
   people lacks, what it fears, what it loves, what its ruler is like, what the map shows and what guests have told; every reason has a place
   to go to and a sentence why. A journey is planned (plan): the road there and what it costs, how many days, how much food for how many
   mouths, tools and hides, who leads and who comes along; what all that is worth against the dangers of the road is its risk. A careful
   ruler does not send people who would not come back, and nobody goes when the store cannot feed them on the way.
   They walk with the feet of Journey (p.trip, T.ex = id of the expedition), leg by leg. What they see they keep in their journal (e.J, e.F):
   the people at home learns of it when they come home and not before; what the lost had seen is lost with them. On the way (road, once a
   day) mountains, marshes, deserts, storms, robbers, and enemies do what they do, less to those who are well prepared. When the leader dies
   another takes over and turns back. Of those who do not return nobody at home knows more than that they are overdue.
     e   {id,t,k,st out|over,from,lead,who,x,y,why,food,gear,prep,risk,days,t0,due,legs,n,J,F,ev,hurt,dead,ok,end,tell}
     t.xpl   {sk experience 0..1, n, ok, lost, by:{kind:n}, bad:[[x,y,when]], intel:{people:{at,pw,n}}, no: why nobody went}
     p.xpe   {n, ok, km, new, lead}
   Voyages of discovery are expeditions too: seaquest.js writes them into the same list.
```

## 9.4 The shape of the world (`src/sim/lands.js`)
```
   The land has ranges, woods, deserts, marshes, lakes, rivers, islands and coasts; the strategic places (strategic.js) are passes, fords,
   valleys, bays, oases and river mouths. They are read off the land as it is, on the blocks peoples know the world by (geoknow.js), and
   nothing is invented: Lands.list is one list for the whole world. Which of them a people knows is its own:
     t.lnd   {feature: {n name in its own tongue, at, by, q share known 0..1, m mapped}}
   A small place is discovered when someone stands there; a large one when enough of it has been seen; it is mapped when most of it has been
   walked. The first to discover it names it for the history of the world (f.first).
   What a discovery does (gain): the pass and the ford open a shorter road to traders, who before went round land nobody knew (Routes);
   the valley, the oasis and the river mouth are remembered when a daughter village looks for a place; the harbour lets ships put in and
   sail further; ore hills call for a claim; all of it is learning (Tech) and a name for those who found it.
```

## 9.4 and 9.5 Maps (`src/sim/cartography.js`)
```
   To know a land and to have a map of it are two things. A map is made by someone who sits down and draws (Doings 'mapwork'): out of what the
   people knows on that day (geoknow.js, lands.js, the chart of its ships, its roads, its scouts), as well as that person can. It is right on
   the day it is made and grows old after that. Six kinds, each for another use, and each only where there is something to draw:
     t.crt   {q worth of the map of the land, maps:{kind:{q,at,by,n,cov,src}}, job:{k,p,at,w,need}, made, L log}
   Quality comes from the hand (letters, journeys seen, skill at it), from what was surveyed, from schools and libraries, numbers and stars.
   Without writing there is charcoal on a hide: better than nothing.
   What maps are for: region  expeditions lose their way less and dare more     trade   caravans go faster and safer (Routes)
                      coast   ships keep off the rocks in storms (Sea)          war     armies march faster (Command)
                      settle  daughter villages and outposts find better places polity  a border both sides have drawn is quarrelled over less
   Maps are copied for friends (embassies), taken in conquest, and burn with the library.
```

## 9.6 Voyages of discovery (`src/sim/seaquest.js`)
```
   Ships, charts, storms, landfalls and colonies were there (sea.js). A voyage to unknown waters is now an expedition like those by land
   (expedition.js, k 'sea'): it has a reason, a captain, food, a hull in this or that state, a risk, and a book of what it met. What the
   lookout sees goes on the ship's own chart (e.C, e.L) and is known at home when the ship is home; a ship that goes down takes it along.
   On the way: a crew that knows neither the stars nor a chart can lose its course in a storm; after many days fever comes aboard.
   Why they sail (why): no room at home, buyers over the sea, or only to know. Peoples without ships look for their luck on land.
```

## 9.7 The frontier (`src/sim/frontier.js`)
```
   Until now a daughter village was founded when home was full. A council that knows more land can want a place out there for a reason:
     village  room for those who have none        farm    good soil, when bread is short       mine   a vein, when metal is short
     post     a market where the roads cross      woods   timber, when the woods at home are gone     coast  (Sea.colony) over the water
   Towers and forts at the border are the army's (infra.js) and are only counted here. A frontier place is a village like every other: real
   people of the mother town walk there with food, seed and tools, and build with their hands (Folk.spawnTribe, settlement.js); it stays
   under the mother town (Polity.onSplit), may starve, be robbed, taken, left, or grow into a town. The site is only as good as what is
   known of it: with a poor map (Carto) they may end up on worse ground than they hoped.
     o.front  {k, of mother, on, at, why, x,y vein or crossing, v vein id, n0, top, st new|holds|grows|hungry|town, log}
     t.xpl.fr when the council last founded one
```

## Those who live by the sea (`src/sim/shorefolk.js`)
Until now a place was judged by the food on the land round it, and the sea counted for nothing: a camp on the shore had half its country under water and was thought poor.
- **The map of the shores.** How near the real sea is (140 or more cells of open water; not a pond, and not the water at the edge of the world), and how much fish lies within reach (`Sea.richness`, less what was fished out).
- **What a shore is worth** is added to `Folk.siteScore`, so every choice of a place knows it: first camps, moves, daughter villages, settlers. More with fish, in a bay or at a river mouth; less on the low beach that every storm floods. More to peoples with nets and boats, to those who eat fish and to the hungry; less to herders, to those whose belief shuns the sea and to those who lost ships. Nobody likes to live near a pirate camp, and a people robbed from the sea remembers it for some twelve years. Each people also has its own leaning, so some stay inland.
- **Fishers.** Peoples on the shore have more of them where there is more fish. They begin the day at the water, stand on the sea shore, look at the water, bring home more from a rich coast, and draw down the same fish that the boats live on.
- **Fishing village** (`FRONT_KINDS.fish`): a new reason for a frontier place, when a known shore is rich and bread or room is short at home.
- **Families** who leave for work, bread or room look more to villages that the sea feeds.
- Window of a people: "By the sea": the fishing grounds, the fishers and the share of their food that comes from the sea.
- `Shorefolk.off=1` switches all of it off. Tests: `tests/seaside.js`.

## 9.8 and 9.9 First contact and travel books (`src/sim/contacts.js`)
```
   First contact  that two peoples meet was noted before (Explore.meet). Now it is a day with a place, people and a mood. The mood comes from
                  who came (an embassy, traders, scouts, a ship, soldiers), from who they are (rulers, how proud or open they are, whether
                  they half understand each other, whether they pray alike) and how many stood there with spears; and it stays: it is the first
                  thing each of them remembers of the other (Migrate.rel, Diplomacy.remember). Neighbours hear of it as a rumour (geoknow.js).
                    Contacts.list {a,b,at,x,y,how,who,mood -1..1,w word,t text}
   Travel books   who has been far and can write may write it down (Letters 'travels', w.geo the places). Whoever gets a copy, by trade,
                  library or altar (letters.js, learning.js), hears of those places. So knowledge goes from people to people without feet.
   A name         finding, mapping and coming home make a people known for it (rep): strangers meet them with more trust, the curious come.
```

## 9.10 Screens (`src/ui/atlas_ui.js`, `src/ui/explore_ui.js`)
- `ParchMap`: a map drawn on parchment out of what a people knows (or the world as it is), in eight kinds: land, peoples, goods, sea, trade, borders, war, travels. Poor maps have crooked lines.
- Almanac, group World: The known world, Expeditions, Maps & mapmakers, The frontier, First contact, Discoveries. Lens `geo`. Lines in the panels of a people and a person.

## Tests
`tests/geoknow.js`, `tests/expedition.js`, `tests/lands.js`, `tests/frontier.js` (a: staged village, c: older save, damaged data, saving), `tests/explore_ui.js` (u: all pages, 1280 and 390 wide).

## Limits
- In small worlds the sea ends soon: voyages often end at the edge of the world or in a fight at sea.
- A frontier place needs bread for months; peoples that live from hand to mouth found none.
- Expeditions are held back first of all by bread and by hands that cannot be spared, as was asked for: nobody is sent at the cost of the town.

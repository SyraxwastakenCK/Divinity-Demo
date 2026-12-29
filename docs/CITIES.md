# How towns take their shape

Three files: `src/sim/townplan.js` (growth, rich and poor, quarters), `src/sim/cityfate.js` (walls, fire, earthquake, ruin, capitals), `src/ui/townplan_ui.js` (panel, drawn plan, map lens). Test: `tests/city.js a|b|c`. `City.off=1` switches all of it off for a comparison.

| Asked for | What the game does | Read from |
|---|---|---|
| Growth that is not a grid | Every plot has a price (`City.val`): market, seat, temple, wall and rising ground make it dear; tanneries, forges, pens, marsh and broken ground make it cheap. Every kind of building is drawn to or kept from places (`City.pull`) | buildings, roads, pier, danger |
| Quarters | Four times a year the town is looked at as it stands; cells with much of one thing that touch are a quarter, with a name that stays (`City.survey`) | buildings, households |
| Rich and poor | A rich household in a poor place changes houses with a poor one in a good place and pays for it (`City.flit`) | household wealth |
| Trade | Stalls, inns and stores go where the strongest trade road comes in, or to the pier | routes, pier |
| Craftspeople | Smoke and stench are pushed off dear ground; people live behind their workshops | land prices |
| Harbour towns | Stores, coopers and stalls draw to the pier; a town is called by what it lives by (seven forces) | ships, catch, sea routes |
| Walls | Moved outwards out of fear, when a fifth live outside, or when stone is plentiful; the old line becomes a street | threat, houses outside, stone |
| Suburbs and hamlets | Where no ground is left, houses go up along roads, at the pier, by far fields and mines; nearer in in dangerous years | roads, fields, threat |
| After a fire | Wider main streets, tile and clay on new roofs (less than half as easily lit), no straw inside the wall, forges off the square | buildings really burnt |
| After an earthquake | New houses low and braced (less damage), broken ground shunned, the market moved if the square lay in it | buildings really fallen |
| Left and founded again | The plan of a town that is left stays in the ground; such a place draws people, who light their fire on the old square and use the old streets | places (`sites.js`) |
| Capitals | After 4, 16 and 40 years as a capital: a look of its own (stone, timber, brick, pale clay), paved main streets, a fountain, houses rebuilt in that manner | rule, vassals, ground |

## People without a roof

One cause was a fault: small children take no place in a house, but were counted when a family wanted to move in. A house with infants in it looked free and yet let nobody in, and every family after that was sent to the same house and stayed outside (`Settle.homes`). Further: without timber nothing was built at all (now the poor build shacks of straw or turf huts), workshops, inns and barracks stood empty at night, and good houses were pulled down for better ones while people slept in the open.

## A new age, new houses
`src/sim/renewal.js`. A house keeps the look of the age it was built in. After a people enters a new age its old houses are replaced one after another over about ten years: first those of wealthy families and those near the square, sheds last. The family lives on in the town, two fifths of the material is used again, and the work waits while there is hunger, a siege or many people without a roof. In two grown worlds (2 years): 28 of 54 old houses down to 19 of 55, and 33 of 40 down to 27 of 39 in a poorer one.

## East and west
`src/sim/easthouse.js`. How a town looks depends on where it stands. `Tongue.side(x,y)` says how far to the right a place lies on the map (0..1), `Tongue.mid()` is the middle of the dry land of that world. A village at or beyond the middle builds in the manner of the east, a village within `East.NEAR` (0.1 of the width) of such a one too, all others in the manner of the west; the desert keeps its own rule. The kind of a building (cost, beds, work) is the same everywhere, only its picture differs: `East.HOMES` for houses, `East.WORK` for workshops and halls by age. Workshops follow the age one at a time, houses keep the look of the age they were built in until they are renewed.

## The line of the wall
`src/sim/ramparts.js`. The plan starts from the box of the streets (`Fort.extent`). Sides on rock or in water draw in as far as the houses let them; corners that hold only water, rock, foreign houses or empty ground are cut out (`Fort.notch`, kept in `fort.N`); the runs are kept in `fort.E` ([axis, line, from, to, side]). Runs end at the shore or against a slope steeper than `Fort.STEEP`, always with a tower. The gate stands where a street leaves and people can walk on both sides.

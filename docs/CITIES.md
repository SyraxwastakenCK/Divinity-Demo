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

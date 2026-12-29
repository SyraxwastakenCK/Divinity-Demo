# Towns: streets, quarters, wide walls, the houses of the desert

| File | What it does |
|---|---|
| `src/sim/streets.js` | the plan of a settlement (`t.street`): main streets, lanes, four quarters and the square, plots, addresses |
| `src/ui/streets_ui.js` | quarters and streets in the panel of a people, the address of a building, names on the map |
| `src/render/trails.js` | the streets as they are drawn, only as far as they are trodden |
| `src/sim/fort.js` | how far out the wall stands (`extent`), its gates, the gangs that stay out there to build it (`gang`) |
| `src/sim/deserthouse.js` | which building may stand where: `WORK` gives each kind its desert picture, `right` and `wrong` put a town in order once a day |
| `src/sim/nobles.js` | the nobles of the desert and their mansions |
| `tests/streets.js`, `tests/deserthouse.js`, `tests/desertfolk.js` | questions asked of the real simulation |

Stages of a place: 1 a village (two streets that cross), 2 a town or thirty people (lanes), 3 a town of forty-eight and more (a second ring of lanes). It never goes back.

A desert people is one whose square, or two fifths of whose land, lies on sand. The test is `Skins.desert(t)`, one answer for the whole game.

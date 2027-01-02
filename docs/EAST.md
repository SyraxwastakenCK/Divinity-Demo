# The medieval peoples of the east

Peoples outside the desert whose land lies in the east build, dress and fight in the manner of the east (`East.is`, `src/sim/easthouse.js`). From the Early Middle Ages on (era 3) `EastWar.land(t)` is true for them, and everything below applies. All pictures are the drawings of the player; what is between two drawn postures was made by `tools/`.

## Who fights (`src/sim/eastwar.js`, `src/render/eastwar_art.js`, `dist/assets_34.js`)

- **The ruler** has two guards with spears. In danger the king stays behind them and goes home; he draws the sword only at the last need (`EastWar.crit`): he himself badly hurt, no guard left near him, or nobody else left to hold the town. The guards step between him and whoever comes.
- **Samurai** (`p.sam`) are not guards but the best soldiers of the army: about one in six, chosen by battles, years, rank, drill and courage. After a year and a half they can be given fields (where a people knows landed property); in peace one may set out alone as an explorer (`explore.js`) and come home with what was seen.
- **Ninjas** (`p.nin`) are one to three people of a town whose trade nobody knows. Rulers in war or bitter enmity, and schemers with enough silver, hire them, also from another eastern people: for a death (the scheme of `Intrigue` decides how it ends) or for a fire in a granary or a barracks. They go by night, wait outside until the last light is out, can be seen, chased and caught; whoever is caught may have silver of the buyer on the body. Nothing walks faster (`EastWar.pace`). Without a job they look like everybody else, and now and then practise alone outside the town.
- **Archers and foot soldiers** are the ordinary army.

## Where they live (`src/sim/eastpalace.js`, `dist/assets_36.js`)

The ruler of `Royals.SMALL` people has a palace built, from era 4 on and with `Royals.GREAT` people a great one with golden roofs in its place. Where the ground is tight it is built smaller. The family and the guards live in it. Families with a title (`Mobility`) have mansions of five kinds built, never as large as the palace; an empty one is taken over by the next.

## Their walls (`src/sim/eastwalls.js`, `dist/assets_35.js`)

A stone wall of an eastern town uses the set `beast` instead of `bstone`: thick runs, roofed walks, watch houses with a gong, a tower on every corner, a gatehouse whose two leaves swing open. The two back sides are seen from within the town and have the pictures drawn from there. Cost, gates, breaches and sieges are those of `fort.js`, `ramparts.js` and `siege.js`. A western stone wall round an eastern town of an older world is laid anew once, with its breaches. By night the lanterns burn.

## Tests

`node tests/eastwar.js a|b|c|d`, `node tests/eastpalace.js a`, `node tests/eastwalls.js a`; `e <save>` opens an old world, `f <picture>` takes a picture.

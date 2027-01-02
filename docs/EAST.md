# The medieval peoples of the east

Peoples outside the desert whose land lies in the east build, dress and fight in the manner of the east (`East.is`, `src/sim/easthouse.js`). From the Early Middle Ages on (era 3) `EastWar.land(t)` is true for them, and everything below applies. All pictures are the drawings of the player; what is between two drawn postures was made by `tools/`.

## Who fights (`src/sim/eastwar.js`, `src/render/eastwar_art.js`, `dist/assets_34.js`)

- **The ruler** has two guards with spears. In danger the king stays behind them and goes home; he draws the sword only at the last need (`EastWar.crit`): he himself badly hurt, no guard left near him, or nobody else left to hold the town. The guards step between him and whoever comes.
- **Samurai** (`p.sam`) are not guards but the best soldiers of the army: about one in six, chosen by battles, years, rank, drill and courage. After a year and a half they can be given fields (where a people knows landed property); in peace one may set out alone as an explorer (`explore.js`) and come home with what was seen.
- **Ninjas** (`p.nin`) are one to three people of a town whose trade nobody knows. Rulers in war or bitter enmity, and schemers with enough silver, hire them, also from another eastern people: for a death (the scheme of `Intrigue` decides how it ends) or for a fire in a granary or a barracks. They go by night, wait outside until the last light is out, can be seen, chased and caught; whoever is caught may have silver of the buyer on the body. Nothing walks faster (`EastWar.pace`). Without a job they look like everybody else, and now and then practise alone outside the town.
- **Their craft** (`src/sim/shadow.js`, `src/render/shadow_art.js`) grows with what they have done (`p.nin.cr`). Whether anybody notices them is reckoned, not thrown: how many eyes, how near, whose (a guard sees more), which way they look, how much light there is, rain, trees, other clothes. At half a doubt they stand still or throw a pebble; at a whole one there is a cry. By day they look at the house first in the clothes of a pedlar, a monk, a sailor. They get into houses, mansions and palaces over the roof; through the water to a ship at its moorings (fire, or a hole under the water) or among the cargo of one that sails; and as one carrier too many into a caravan. The jobs: a death (blade, cup, dart, or a fall on the stairs), a fire, the chest of a ruler, a night of listening under the roof, a ship, a cargo, the packs of a caravan. A town that was robbed watches better for a while, and a palace may get a floor that sings.
- **On the roofs** they go from house to house. `tools/roofs.js` takes the upper edge of every roof from its picture (`src/content/roofs.js`); the feet are on that edge, with a little of the near slope under them. They run along the ridge, gather themselves, leap (up to 3.9 cells, a long one with a turn in the air), land on their haunches. Whoever is looked at lies down behind the ridge until the head has turned away; only the eyes are over it. After the deed they leave the same way. Without a job they sometimes go over the roofs of their own town at night.
- **Archers and foot soldiers** are the ordinary army.

## Where they live (`src/sim/eastpalace.js`, `dist/assets_36.js`)

The ruler of `Royals.SMALL` people has a palace built, from era 4 on and with `Royals.GREAT` people a great one with golden roofs in its place. Where the ground is tight it is built smaller. The family and the guards live in it. Families with a title (`Mobility`) have mansions of five kinds built, never as large as the palace; an empty one is taken over by the next.

## Their walls (`src/sim/eastwalls.js`, `dist/assets_35.js`)

A stone wall of an eastern town uses the set `beast` instead of `bstone`: thick runs, roofed walks, watch houses with a gong, a tower on every corner, a gatehouse whose two leaves swing open. The two back sides are seen from within the town and have the pictures drawn from there. Cost, gates, breaches and sieges are those of `fort.js`, `ramparts.js` and `siege.js`. A western stone wall round an eastern town of an older world is laid anew once, with its breaches. By night the lanterns burn.

## Told and written of them (`src/ui/saga_east.js`, `src/content/east_book.js`)

The narrator has lines for what really happens: the first samurai, one who is given land, one who takes the road and comes home, a samurai in the middle of a battle, a king who draws his own sword, silver for a ninja, somebody on the roof, a murder done or discovered, a fire that was paid for, a wall with a roof of tiles, a mansion. The view goes along with whoever it is about; a ninja is shown only to the player, never to the peoples.

The Holy Book has three more chapters, each opened by its first event: *Toward the Sunrise* (the peoples of the east, their palaces and walls), *Of the Two Swords* (samurai and the king's sword) and *Of Those Who Walk on Roofs* (rumours only: the book knows no more than the people who write it). Drawings: `east_sun`, `east_two`, `east_roof` (the last is the player's own picture).

Murder in the dark (`src/ui/saga_hand.js`, `src/content/hidden_book.js`, `tests/hidden.js`) is told for the whole world, not only for the east: ten moments for the narrator (the thought by night, which only the god is told; the cup; the knife; the seat that was still warm; the hand that is named; the plot found out; the one who lived; the ruler behind it; the governor at the foot of the stairs; the ruler to whose bed somebody in black found the way) and a chapter of the Book in each land, *Of the Hidden Hand*, *Of the Shadow behind the Screen* and *Of the Night upon the Terraces*. Drawings: `kill_cup`, `kill_stair`, `kill_east` (the player's own picture), `kill_desert`. Nothing is added to what the schemes of `sim/intrigue.js` do.

## Tests

`node tests/eastwar.js a|b|c|d`, `node tests/eastpalace.js a`, `node tests/eastwalls.js a`, `node tests/eastsaga.js a|b`, `node tests/shadow.js a|b|c|d|g|h`; `e <save>` opens an old world, `f <picture>` takes a picture.

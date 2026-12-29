# War at sea (Phase 6.7)

| File | What is in it |
|---|---|
| `src/sim/navy.js` | everything: how many warships and why, crews, squadrons, battles, closed ports, the harbour tower, supply, landings, relief of garrisons |
| `src/ui/navy_ui.js` | "The fleet" in the people panel, panels of a squadron and of a sea battle, rows in the ship panel, pennants, the view "War at sea" |
| `tests/navy.js`, `tests/navy_stage.js` | 32 questions asked of the real simulation (parts a to g), and the places and peoples they are asked in |

Nothing exists twice. The ships, piers, moorings, shots, fire and boarding are those of `sea.js`. The soldiers aboard are a corps of `military.js`. An overseas war is the war of `war.js`, its landing the one `sea.js` had. The two works of the harbour are built like every work of the army (`Military.works`). `Navy.off=1` gives back the sea as it was before.

## A navy
- **Why.** `Navy.need` is a sum of reasons the panel shows: an enemy or a distrusted neighbour over the water, the warships of others, settlements over the sea, merchants to protect, ships lost, pirates, a strait to hold, a people of sailors. People, money and the state of the age (from era 3) limit it.
- **Ships.** War cog, war galley, heavy warship, flagship. They have moorings of their own, so that fishers and traders keep theirs. The shipwrights fell the timber. Where there is no iron, the hull is fastened with pegs of oak after some days and is weaker until it is mended.
- **People.** The ship's company (`CORPS.fleet`) is raised, armed, drilled and paid like other soldiers. The rest of the crew are the sailors of the town. From two warships on there is an admiral, chosen for what they have done at sea and how others follow them.
- **Bolts.** What a ship can shoot (`s.am`) comes out of the wood and stone of the town. When it is gone, ramming and boarding are left.

## The war harbour
- **Naval yard**: three more moorings for warships, and damaged ones are mended there from the town's wood.
- **Harbour tower**: a great crossbow that shoots at enemy ships within about ten steps. Squadrons lie out of its reach.
- Both need a place near the pier that the builders can reach. Where the shore is full, they stand squeezed between the houses or before the gate. New walls of a harbour town turn their gate to the pier if the pier lies outside.

## Squadrons
Ships that put to sea together, with one flag, one order and one place to be:

| Order | |
|---|---|
| `guard`, `patrol`, `strait`, `hunt` | home waters, the coast, a strait, a nest of pirates (they stay on the shore while a warship lies there) |
| `sweep` | find the enemy fleet. If it does not come out, the ships go in and burn it at the pier |
| `blockade` | close the port |
| `escort` | cover an army on its way over the sea and its landing |

They gather, keep together behind the flagship and look round. Who is too weak turns away; who is strong enough gives chase. If bread, bolts or hull run low they put in at a friendly port or go home. A blockade is fed by supply ships from home. When war breaks out, ships on a round of peace are called home.

## A battle
It begins when armed ships of two sides meet, with every ship of theirs near by. Each admiral looks at guns, rams, crews, wind and the tower, and chooses: stand off and shoot, ram, board, hold under the shore, break off. The better they are, the less they are mistaken. They draw up in line abreast, a crescent or a wedge. Every seven seconds they choose again.

Each ship has a heart (`s.mor`). It sinks with losses, fire, the odds beside it and the loss of the flagship; it may turn out of the line or strike its flag. Boarding is fought round by round by the people who are really aboard. A taken ship gets a prize crew and sails to its new home; prisoners are bought free. The outcome weighs in the war, in the hearts of the next fight, and in the fame of the admiral. The last 60 fights are kept (`Navy.past`).

## A closed port
Its ships stay in, merchants of others are turned back, nobody trades there. A siege of a town by the water counts the sea side as shut. Every day it lasts wears the enemy down a little (at most 1.4 points of the war).

## Armies and garrisons
- Before an army sails, the warships look for the enemy fleet, then go with it.
- On the same land an army may go round by sea, if the road is much longer than the water and there are ships enough.
- Garrisons in held towns over the sea are relieved by ship. Those who are there wait for the relief: nobody leaves before another stands in their place, and the ship does not sail without them. This was missing since 6.6.

## At anchor (after 6.7)
`src/sim/lighters.js`, `src/content/lighters_art.js`, `src/ui/lighters_ui.js`, `tests/lighters.js`.
- **Big ships stay off the shore.** Every ship of 4.1 steps or longer has a place of its own at anchor in deep water. Small boats still use the pier.
- **Transport ships** (`SHIPS.lighter`, the small one-masted ship) carry people and goods between shore and ship, and soldiers from the fleet to the beach. They take the time the way takes.
- **No ship lies on another.** Places are given out by the length of the ships; under way, one gives way to the other and steers round. Where very many ships want the same spot, or a ship has waited long, two may still pass over each other for a moment.
- `Lighters.off=1` gives back the harbour as it was. If the picture is missing, the old skiff is shown.

## Partly there
- Ships of different peoples fight side by side when they meet, but allies do not plan a common fleet.
- There are no new pictures: ships, fire and shots are those the game had. New are the pennants, the ropes between grappled ships and the marks on the map. The naval yard looks like a carpenter's shed, the tower like the watchtower for the coast.
- Warships are few in old worlds, because timber and iron are short there. Battles are rare unless two peoples with ships are at war: in two runs of 14 years in an old world there were about 120 squadrons, 14 landings and one closed port, but no battle by itself. With 43 warships put into the same world there were 4 battles and 2 closed ports in two years.
- The player watches and reads. There is no button to order a fleet about.

## Not in this phase
The full history of wars and their statistics (done since, 6.8: `docs/ANNALS.md`).

## Adding something
A reason: one `add` in `Navy.need`. An order: one line in `NAVY_ORDERS` and one branch in `Navy.council`. A plan for battle: one line in `NAVY_PLANS`, its worth in `Navy.choose`, what a ship does in `Navy.act`.

## Lighthouses
A burning lighthouse near the harbour takes two thirds of a storm's harm from ships within 24 steps. See `docs/SLAVERY.md`.

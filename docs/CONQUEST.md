# After the war: land taken, towns held, peace (Phase 6.6)

| File | What is in it |
|---|---|
| `src/sim/conquest.js` | everything: districts, occupation, garrison, unwillingness, risings, provinces, governors, treaties |
| `src/ui/conquest_ui.js` | rows in the people panel, the view "Land and rule", stripes in "Armies & war", the flag in a held town |
| `tests/conquest.js` | 30 questions asked of the real simulation (parts a to f) |

Nothing exists twice. A province is a vassal people (`overlord`) with a hand on its shoulder (`under`). The garrison is the watch of `military.js` with the town as its place: `Strategic.get(4e6 + people)` answers for it. The war of a rising is a war for freedom of `war.js`, its fight one of `battle.js`. Reparations are those of `diplomacy.js`.

## Land
The world is looked at in districts of four by four steps.
- **While a war lasts** an army on enemy land takes the districts round it, one to thirteen of them by its size. A manned tower, fort or pass takes the ones beside it, a held town all of its own. Where nobody stands any more the hold fades within a week. A district under a manned fort of its owner cannot be taken. Fields there feed those who hold them.
- **By treaty** districts change hands for good. The borders, the count of land and everything that reads `Polity.own` follow. Farmers who still work them pay a rent.

## A town is taken
From era 3 on the winner may stay (`Conquest.wants`): always in a war for rule or a throne, otherwise as a pawn, by the character of the ruler and the strength of the people. Raiders go home. Soldiers leave the army and stay. They eat the town's bread, are relieved on foot from home, and go home when their own town is attacked. A held town sends out no armies. After two to four days comes a peace, unless someone frees the town first.

## Who rules (`t.under`)
| | |
|---|---|
| `occ` | soldiers hold the town while the war goes on |
| `prov` | a province: garrison, governor, levy. How many a people can hold depends on its size and government |
| `vassal` | their own ruler, tribute (as before 6.6) |

The way of ruling is a light, a firm or an iron hand. It follows from the ruler's character and is weighed again once a year. An iron hand takes more, and earns more hatred. A governor walks there from the lords' town and takes the seat. The old ruler is killed, goes into exile or stays. Now and then the lords pay for something in the town, or a family of theirs settles there.

## Unwillingness
A sum of reasons that can be read in the panel (`Conquest.why`). For it: strangers in the town, an iron hand, a sack, hunger, other gods, other ways, a warlike people, an exile, the lords' own wars and defeats, risings elsewhere, the dead they mourn, an empty guardhouse. Against it: years together, a fair governor, a garrison, hostages, a good life.

What comes of it is done by people of the town: grain is hidden, someone gathers the others at night, arms are stolen, a soldier is attacked in the dark, the governor is poisoned, a messenger asks a rival of the lords for arms. The garrison looks for the leader. Death, exile or a warning follows, by the ruler who decides.

**The rising**: those who are willing against the garrison that is really there. Seen by the player it is fought in the streets, otherwise blow by blow in `Battle.afar`. If it wins, the town is free, its leader usually rules it, and a war for freedom begins that the old lords may still win. If it fails, the leader dies or flees and the rule grows harder. Other provinces hear of it.

## Belonging
Years of quiet rule bring two peoples together (about ten with a light hand, far more with an iron one, never where they are hated). After at least eight years the garrison goes home and the town is one with the realm.

## Peace
Every war ends with a treaty that has a name, "Peace of ..." after the town where it was sworn, at a mediator's if both trust one. What the winner has in hand (score, land held, the dead, strength, less the weariness) pays for the terms: province or vassalage, land by the border, a strategic place, prisoners, vassals set free, disarming for four or six years, a child of the ruler as a pledge, reparations. Whoever goes to war against the other within twelve years breaks it. That is remembered by both, and by others who hear of it. Hostages may pay for it.

## Partly there
- A province keeps its own people, name and stores. Even when it is one with the realm, it is not merged into the lords' people on the map.
- Garrisons go on foot; over the sea they are relieved by ship since 6.7 (`docs/NAVY.md`).
- There are no separate pictures for an occupation: soldiers, people and fights use the movements they have. New is the flag of the lords in the town.
- The player watches and reads. There is no button for terms of a peace or the way a province is ruled. The powers of the god (food, weather, dreams, curses) work on what decides it.

## Not in this phase
Naval bases, landings and blockades (done since, 6.7: `docs/NAVY.md`). The full history of wars and their statistics (done since, 6.8: `docs/ANNALS.md`): the treaties are kept (`Conquest.treaties`, the last 90) so that it can be told.

## Adding something
A reason: one line in `Conquest.why`. A term of peace: one block in `Conquest.settle` that takes its price from `P` and calls `put`. A deed of the unwilling: one branch in `Conquest.unrest`.

# Phase 6.3: the battle itself

Code: `src/sim/battle.js` (the battle), `src/content/battle_data.js` (ways to stand, plans, skies, grounds: data only),
`src/ui/battle_ui.js` (panels, map). Tests: `tests/battle.js`, parts a to g, 20 questions asked of the running simulation.

There is no second war. `War`, `WarCamp` and `Command` decide who fights, where and why, as before; `Battle` only takes over the moment two bands
stand against each other. `War.fighter` still walks and strikes for every person, `Military.blow` still weighs arms and skill, `Folk.die` still buries.
If `Battle` cannot be used (fewer than two on a side, a gate that is still shut) the older rules go on working.

## One battle, near and far
- **In the god's sight** every person has a place in their body of men, walks there, and strikes real blows. The body only says where the place is, who can be reached, and how much order, surprise and heart are worth.
- **Out of sight** the same battle runs with the bodies alone (about 1 to 2 ms for a whole battle). Blows are counted and fall on real people: the dead die, the wounded keep their wounds.
- Both start the same way (`Battle.open`) and are remembered the same way (`Battle.past`, the last 60).

## Bodies (blocks)
Units of `military.js` stand as blocks; people without a unit form a crowd. Two or three men join another block. A leader who knows how splits a large unit to have wings.
| field | meaning |
|---|---|
| `role` | `center`, `right`, `left`, `bows`, `horse`, `reserve`, `rear` |
| `form` | one of `BATTLE_FORMS`: crowd, line, wall of shields, deep column, ring of spears, open order, wedge |
| `coh` | order: falls on bad ground, in storms, when the formation changes; drilled units keep it |
| `mor` | spirit: falls with losses, blows from the side, a fallen leader, friends who run |
| `en` | breath: mail, heat, mud, running and the press use it up |
| `st` | `stand`, `waver`, `back`, `rout`, `gone` |

## Leaders
Plans (`BATTLE_PLANS`): fall on them at once, press forward in line, stand, hold the middle and go round, arrows first, leave the field.
The choice weighs their own arms and the enemy's, slope, weather, home, courage and gifts; `why` is kept and shown. Peoples of the first age and leaders without gifts know only the rush.
During the fight they send the reserve, close a ring against riders, rally one broken body, and leave the field when the day is lost (unless it is their own town).

## Ground, sky, body
- Slope helps the side above. Woods, marsh, fords, broken ground, sand and streets change order, pace, cover and the worth of a charge. Water and cliffs close a flank. A side that waits looks for better ground close by.
- Rain, storm, snow, fog, blown sand and night weaken bows and charges and loosen order; heat wears out men in mail.
- Tired and hungry men fight worse and break sooner. What a battle takes out of people stays taken: they are tired after it.

## The end
`rout`: one side breaks and is hunted, worst by riders in the open. `retreat`: they leave in order, lose fewer, stay an army and march home. `parted`: both too tired.
The wounded may limp for days; those who could not run may be taken (if the winners keep people) or lose their arms.

## Balance
`Command.odds` uses the exponent 2.6, fitted to thousands of battles, so what a leader expects of an attack is close to what happens (question 20).
Losers lose about 13 to 20 % dead, winners 3 to 7 %.

## Seeing it
Army panel: "In battle", a link to the battle panel. Tribe panel: "Battles", now and past. Unit panel: how else the unit can stand.
View "Armies & war": the front of each body with a point the way it faces (broken line: wavering or running); crosses mark fields of the last two years.

## Adding something
A way to stand, a sky or a ground is one line in `battle_data.js`. A plan also needs its weight in `Battle.choose` and, if it moves in a new way, a case in `Battle.think`.

## Partly there
- No new animations were drawn: the bodies use the walking, striking, shooting and falling the people already had.
- A break-in through a gate uses a simple form of the battle (rush against hold); walls, engines and gates themselves are in `docs/SIEGE.md`.
- Wars over the sea still land as one band and fight by these rules only once they stand before the town.
- Captives are rare: only if a people's laws or era allow keeping people, and a way home exists.

## Not in this phase
Siege engines and encirclement (done since, 6.4: `docs/SIEGE.md`), depots (6.5), holding conquered towns (done since, 6.6: `docs/CONQUEST.md`), fleets (done since, 6.7: `docs/NAVY.md`), the full history of wars (done since, 6.8: `docs/ANNALS.md`).

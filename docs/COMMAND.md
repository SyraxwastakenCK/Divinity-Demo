# Phase 6.2: army AI and command

Code: `src/sim/command.js` (deciding and marching), `ARMY_AIMS` in `src/content/military_units.js` (what an army can be sent to do),
`src/ui/command_ui.js` (panels, map). Tests: `tests/command.js`, parts a to g, 16 questions asked of the running simulation.

It adds to what was there and replaces nothing: `War` still knows why peoples fight, how a fight goes blow by blow and how peace is made;
`WarCamp` still pitches the camp before a town; `Military` still keeps soldiers and units; `Strategic` the passes and fords. An army is a record in
`War.battles` with `cmd:1`, so everything that already understood a war band understands an army.
Wars over the sea keep their own path (`sea.js`).

## The council of war
Each side of a war has a plan, `w.plan.a` and `w.plan.b`: what they mean to do, in steps, the chances they see, and why.

- **What they believe of the enemy** (`Command.sight`): an estimate, not the truth. The error is smaller with a gifted marshal, with scouts or cavalry, and when the enemy is in sight. It is renewed after 2.5 days.
- **The ways** (`Command.weigh`): `storm` the town, `gate` (take the held pass first, then the town), `ground` (take the disputed place), `harry` (burn fields, drive off beasts), `ready` (wait and drill), `hold`.
- **What is weighed**: strength against strength, walls, passes held against them, days of bread for that distance, winter, weariness, friends within reach, whether the enemy's warriors are away, the goal of the war, the ruler's nature and the marshal's courage and tactics.
- Plans are made again when something changes (a lost fight, a retreat, a finished step) or after about two days.
- Before a war of choice the ruler asks the council. If it sees no way to win, the war is not declared.

## Armies
| field | meaning |
|---|---|
| `obj` | the aim: `{k, s, t, b, x, y, name}`, `k` from `ARMY_AIMS` or `home` |
| `phase` | `road`, `camp`, `work`, `wait`, `home`; `march`, `siege`, `fight` belong to `war.js` and `warcamp.js` |
| `F`, `lead`, `units`, `with` | people, leader, units on the march, contingents of other peoples |
| `x`, `y`, `rt`, `ri` | place, road, how far along it |
| `food`, `loot`, `log` | days of bread, plunder carried, what the leader decided and why |

- **Who goes**: units first, those that suit the aim best (riders and scouts to plunder, foot to storm and to hold). Garrisons and the household guard stay, and never fewer than a fifth of the soldiers. If units are too few, villagers are called up.
- **The road**: in sight of the god every person walks by themselves. Far away the army moves as one body along the same road, at the pace of its slowest unit, over the same ground costs; it halts by night, eats, tires, goes hungry and loses men who run away. Small bands find part of their food on the way.
- **Bread for the way**: the length of the real road, round lakes and hills, is known (`Command.miles`); for a long one more is loaded if the stores allow it, and a plan whose road cannot be fed is not made.
- **Going home** is a march too, with whatever plunder they carry. It is only stored when they arrive, and it is lost if they are beaten on the way.

## The leader decides
Four times a day (`Command.think`) the leader may: turn back to save their own town; refuse to fight for a ruler they no longer serve; go home when half are gone or when the bread will not last;
look at the town with their own eyes and press on, turn on the fields instead, or go back. Courage, discipline, tactics and loyalty decide. If the leader falls, the next in rank takes over. The reasons are kept in the army's log.

## Together
- Vassals and allies are asked for men (`Command.ask`). They come or refuse by relation, weariness, their own bread and wars. Those who come walk to the meeting place, march with the host and go home by themselves.
- A people that sees an army coming calls its friends and chooses: meet it in the open, or stand at the town.
- Friends of an attacked town fall on the besiegers from behind.
- `Command.clash` is a fight in the open: blow by blow in sight, reckoned from the same strengths out of sight.

## Orders of units
`u.obj.k`: `march` (with army `b`), `hold` (a pass), `guard` (the seat), `defend`, `reserve`, `ready`. In peace, `M.front` names the neighbour from whom trouble is likeliest; the passes towards them are watched first.

## Not in this phase
Lines, flanks and formations in battle came with 6.3: see `docs/BATTLE.md`. Sieges and engines came with 6.4: see `docs/SIEGE.md`. Still to come: forts and depots on the road (6.5), holding conquered towns (done since, 6.6: `docs/CONQUEST.md`), fleets with orders (done since, 6.7: `docs/NAVY.md`).
Armies fight only for the aim they were sent for: two armies that pass each other by chance do not fight.

## Measured
- 111 peoples, the 200-year save, 3.6 years: 24 wars begun, 10 won, 2 lost, 9 ended in weariness. The build before, on the same save, 3.2 years: 21 begun, 13 won, 5 lost, 7 weary. Wars end a little less often in a decision now, because armies need days for the road and turn back when they should.
- Two old worlds (161 and 201 years) lived on for three years each, and two new ones for 30 and 40, with every list checked: nothing broken found.
- About one part in two hundred of the time of simulating goes to deciding and marching, with up to 19 armies out at once.
- 109 armies were watched for one that stands still where it should walk: none did.
- Test 10 is skipped when no people lives near enough to be anyone's vassal in that world.

# The annals of war (Phase 6.8)

| File | What is in it |
|---|---|
| `src/sim/annals.js` | the books: wars, fights, commanders, accounts of every people, a line for every year; and what the past does |
| `src/ui/annals_ui.js` | four pages in the almanac (Chronicle of wars, Battle records, Commanders, Military statistics), a line in the panel of everyone who has led, a part in the panel of a people |
| `tests/annals.js` | 25 questions asked of the real simulation (parts a to e) |

Nothing is reckoned twice. `war.js`, `battle.js`, `siege.js`, `navy.js` and `conquest.js` report when something has ended, and that is written down. Their own memory stays as short as it was (twenty years, sixty battles, fifty sieges, sixty fights at sea). The years of peace and war and the soldiers of each people were already counted by `census.js`; the charts use them.

## What is kept
- **Wars**: a name made from what the war was about, who began it, the reason, allies, battles, dead, plunder, how it ended, the treaty and its terms.
- **Fights**: battles, storms, raids, sieges and fights at sea, each with place, sides, leaders, plans and why, ground and sky, losses, the turns of the day.
- **Commanders**: battles led, won and lost, towns taken, fights at sea, victories against the odds, dead on both sides, which peoples they have fought, how they died. A dead commander stays in the book.
- **Accounts** of every people, lost ones too.

The books have an end: 500 wars, 700 fights, 360 commanders. The small and old go first; what was great stays.

## What the past does
- **Knowing an enemy.** Whoever has fought a people before reads the next battle better (at most 0.1 on the leader's eye).
- **Renown** (0 to 1) grows with victories, more so against many, and with towns taken; defeats lower it. It walks ahead of a leader: at the start of a battle their own stand firmer (up to 0.07) and the enemy less so (up to 0.05). From a certain renown on, people give a byname for what the commander really did (`ANNALS_EPI`).
- **Weighing a new war.** A lost or bloody war with a neighbour makes the next one less likely, a won one a little more. It fades within 25 years.
- **Histories.** Where there is writing, a scholar writes the history of a great war. It is a book like any other (`letters.js`): copied, carried, burned. Commanders of a people that has the book know the enemy better (0.04).

`Annals.off=1` takes away all four effects; the books are still kept.

## Old worlds
A save from before 6.8 opens as it was. The wars, battles, sieges, sea fights and treaties it still remembers are taken over, and wars only its chronicle tells of get a line without numbers. Nothing is made up: where only the number of battles is known, the page says so.

## Faster
- `War.tick` asks every people about every other. Strength, pacts and who is at war with whom are now asked once a round (`War.memo`), and the length of the road between two towns is walked again only every two days (`WarCamp.roadLen`). For 11336 pairs of peoples: 635 ms before, 75 ms now, with the same answer for each pair.
- `Settle.of` goes through the buildings once a step instead of once a question.
- `War.at` and `War.of` look at the names first.

The annals themselves took about 0.01 % of the time and 38 to 78 KB in worlds of 3500 to 4400 people.

## Partly there
- Books are only written by peoples with writing and scholars, after wars with at least 8 dead or 4 battles. In old worlds with small wars that is rare.
- The accounts begin when the annals begin: for a war from before, the numbers of the war are known, but not those of each battle.
- Two peoples may have the same name (that was so before); the colour beside the name tells them apart.

## Adding something
A byname: one line in `ANNALS_EPI`. A kind of fight: a name in `ANNALS_FIGHT` and a call of `Annals.put` and `Annals.count`. A column in the statistics: a field in `Annals.people` and one line in `AnnalsUI.pageStats`.

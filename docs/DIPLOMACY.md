# Phase 7: diplomacy, trade and geopolitics

State of this file: 7.1 to 7.9 are done. It is updated with every subphase.

## 1. What was already there

| System | File | State before 7.1 |
|---|---|---|
| Opinion `a.rel[b.id]`, −100..100 | `sim/statecraft.js` | works, but both sides always got the same number |
| Feuds, royal marriages, alliances | `sim/statecraft.js` `treaty`, `sim/polity.js` | work; an alliance never ended |
| Pacts (non-aggression, trade, defence, embassy, guarantee, embargo) | `sim/diplomacy.js` `P` | work, with duration; no terms of their own |
| Envoys who walk, speak and are judged | `sim/diplomacy.js` `send/judge/arrive` | work |
| Ledger of wrongs and kindness `t.wrongs` | `sim/diplomacy.js` `remember` | works; few deeds were written into it, and the sum of both ledgers was used for both sides |
| Claims, reparations | `sim/diplomacy.js` `claims`, `dues` | work |
| War aims, truces, war-weariness, peace terms | `sim/war.js`, `campaign.js`, `conquest.js` | work |
| Occupation, provinces, vassals, integration | `sim/conquest.js`, `realms.js` | work |
| Traders on foot and by ship, barter by need, tolls, debts, markets | `sim/trade.js`, `sea.js`, `market.js` | work; prices are local, no trade-wide supply and demand |
| Migration, refugees, colonies | `sim/roads.js` (Migrate), `sea.js` | work; no cultural mixing by migration except through families |
| Culture, faith, tongue as grounds for liking | `sim/ethnos.js`, `faith.js`, `creed.js` | work |
| History of wars | `sim/annals.js` | works |
| Relations page (network, table, claims) | `ui/almanac.js` | works |

**Missing for 7.1:** two different opinions, named states, history of a relationship with causes, reputation,
help and refusal remembered, the end of alliances, fear, envy, crowding, scarce goods and the treatment of conquered
peoples as reasons.

## 2. How the parts hang together

```
Ethnos  Faith  Trade.ties  Polity.radius  Geology  Econ  War.power  Conquest.under  Annals  Captives
   \______\_______\____________\_____________|_______/________/___________/___________/________/
                                             v
                      Relate.weigh(a,b)  reasons, one list for each direction
                                             v
  Diplomacy.remember --> t.wrongs ----> opinion a.rel[b] ----> Relate.read: state ----> history of the pair
          |                                  |                       |
          v                                  v                       v
     Relate.fame                  War.motive, Statecraft.treaty   Diplomacy.trade, Diplomacy.judge, Relate.answers
```

## 3. 7.1 Relationships (done) — `src/sim/relations.js`, `src/ui/relations_ui.js`

- **Records** `Relate.R['a:b']` (what a thinks of b): `v` opinion, `st` state, `at` since, `F` reasons `[key, weight, words]`,
  `F0` reasons at the last change, `H` changes `{at, from, to, why}`, `war0`, `ally0`, `cool`.
- **States:** friendly, neutral, suspicious, hostile, war, allied, vassal (lord and vassal are told apart), former allies,
  former enemies. Entering and leaving a state have different limits, so that it does not flicker.
- **Reasons** (`weigh`): trade, wealth, faith, tongue, ways, kinship, border, crowding, claims, scarce goods, fear, a strong
  friend, scorn, their ruler, our ruler, reputation, kindness, wrongs, old wars, treaties, embargo, alliance, lord, feud, the
  conquered, our people held as slaves, a common enemy, the friend of an enemy, a common friend.
- **Memory:** the ledger of `Diplomacy.remember`, each entry with a kind (`DIPLO_DEEDS`). New entries: fair trade, bread given
  or refused, plunder, occupation, help in war, a call not answered, a kept pact, a paid debt, a betrayed or ended alliance.
  They fade (14 years, betrayals 28). A people that splits off takes part of them along.
- **Reputation** (`fame`): −100..60, from deeds known everywhere, fading over some twenty years.
- **What follows:** whom they attack, whether an envoy is believed, with whom and how much they trade, whether an ally comes
  when called, the end of alliances after three cold quarters of a year.
- **When:** every half day of the world, in up to six parts when there are many peoples. Nothing is reckoned per frame.
- **Saves:** `SAVE_MODS.Relate`. An older world has no records: they are made at the first reckoning, without any event.
  `Relate.mend` drops what makes no sense after loading. `Relate.off=1` brings back the behaviour before 7.1.
- **In the game:** almanac, *Between two peoples*; seals in the table of *Relations*; the line *Neighbours* in a people's panel.
- **Tests:** `node tests/relations.js a|b|c|u`, `o 1 <save.json>` (an older world), `l <seed>` (years of a world, `OFF=1` without).

## 3b. 7.2 Treaties (done) — `src/sim/treaties.js`, `src/ui/treaties_ui.js`

- **One book** `Treaty.L`. A record holds the kind, the two parties (or all members), where and when it was sworn, until when,
  the terms, what was sent, notice given, how it ended and why.
- **Thirteen kinds:** non-aggression, defensive alliance, alliance, peace, trade agreement, market accord (mutual access),
  open borders, right of passage, sharing of goods, vassalage, tribute, border settlement, coalition. Embargo and guarantee
  are listed too, so that nothing between two peoples is missing from the book.
- **Older pacts stay where they were** (`Diplomacy.P`, `t.allies`, `t.overlord`, truces). `Treaty.sync` mirrors them in the
  book. New kinds live only in the book.
- **Validity** (`bar`): distance, war, truce, contact, strength, a road short enough for carriers, no contradiction with what
  is already sworn. The reason is shown in words.
- **Interest** (`want`): each side weighs the draft by itself — stores and needs, tolls, fear, strength together with friends,
  opinion (7.1), reputation, character of the ruler, faith. Below the threshold it is declined, with the main reason.
- **What they do:** goods and tribute are carried by real people on the real road out of the real stores (`p.trade.pact`);
  a dead or robbed carrier is a lost load. Without open borders, hunting on foreign land breeds anger. Armies ask to pass and may
  be turned away, up to twice. The market accord lifts tolls. A league calls all its members and may march by itself.
- **Ending** (`review`, `expire`): kept to the last day, sworn anew, ended by notice (which can be taken back), broken, or gone
  with one of the parties. Breaking is remembered, lowers the reputation and may give a cause for war.
- **When:** the book daily, reviews every half year, offers with a cooldown. Nothing per frame.
- **The player:** almanac, *Treaties*; a thought in the night (12 energy) makes a ruler send an envoy. The other side still
  decides by its own interest.
- **Saves:** `SAVE_MODS.Treaty`. An older world gets its book silently. `Treaty.off=1` brings back the behaviour before 7.2.
- **Tests:** `node tests/treaties.js a|b|c|d|u`, `o 1 <save.json>`, `l <seed>` (`Y=` years, `OFF=1` without).

## 3c. 7.3 Supply and demand (done) — `src/sim/supply.js`, `src/ui/supply_ui.js`

- **Prices with reasons** (`Supply.price`, takes the place of `Market.prices`): scarcity against need, substitutes, making and
  using, the season and the harvest, failed fields, drought and ash, winter, war, siege, sickness, full barns, what neighbours
  bring or pay (distance, road and tolls included), and who no longer comes. No dice. A price moves 16% of the way each time.
- **Goods are followed** from people to people (`t.mkt.im`, `t.mkt.ex`), fading over about a year: dependence is known by good
  and by partner (`share`, `fed`). When a supplier is cut off (`cut` gives the reason) the price rises by its share.
- **What a town lives by** (`character`): farming, herding, fishing, timber, mining, crafts, port, market town, a city fed by
  others, or itself. It is reckoned from trade, ledger, ground, harbour and workshops, and must hold for a year and a half.
- **Room in the stores:** what lies over the room of the barns is sold cheap and spoils.
- **Coin trade:** those who strike coin buy or sell for coin; a hungry town with a full purse looks for bread first.
- **What follows from prices:** more fields where grain sells, one more digger where ore sells, merchants of market towns who
  store what is dear elsewhere.
- **When:** prices with the old market clock, characters every half year, goods fade daily. About 14 ms for a day of a world with
  66 peoples.
- **Saves:** `SAVE_MODS.Supply` and `t.mkt`. `Supply.mend` drops what makes no sense. `Supply.off=1` brings back the old prices.
- **In the game:** almanac, *Towns & markets*; lines in a people's panel.
- **Tests:** `node tests/supply.js a|b`, `u 1 <save.json>`, `o 1 <save.json>`, `l <seed>` (`Y=`, `OFF=1`).
- **Compared** on the same older worlds, on and off, four years each: starved 157 against 200, people 3909 against 3883 (one
  world); one pair is no proof, it only shows that nothing got worse.

## 3d. 7.4 Trade routes (done) — `src/sim/routes.js`, `src/ui/routes_ui.js`

A route is not placed by anybody. When two peoples have traded three times (on foot or by ship), the way between them is remembered as a route and saved with the world.

- **The way** is found with `Way.find` over the real ground: roads and trails are cheaper, fords, hills and deserts dearer, and the land of enemies and the haunts of known robbers are avoided. It is found again when borders, roads or dangers change.
- **States:** open, unsafe, slow, hardly used, closed. Each has its reason: war, embargo, siege, sickness behind shut gates, flood, storm, volcano, bad blood, no way over land, blockade at sea, enemy land on the way, robbers, snow, dry desert, unrest at one end. A closed route carries nothing (`Diplomacy.trade` gives 0) and the merchants of both sides hold it against their rulers.
- **What it carries** is counted from real exchanges only (`Routes.done`). The worth fades within a year if nobody comes. Over three sizes the caravans grow (1 to 4 animals), guards go along when the way is dangerous, and the busiest get a name from their main good (the Salt Road, the Grain Road…).
- **Caravans** are the traders who already walked; they now keep to the route, turn back when it closes, may be seized by enemy soldiers on the way, and robbers must first deal with the guards. Small everyday trade is summed up every second day without walkers; goods and coin are moved, not made.
- **Gains:** dues at both markets, tolls to those whose land is crossed, work for inns, contented merchants. **Losses:** the prices of 7.3 rise when a supplier is cut off, the merchants grumble, and after seven years without traffic the route is given up and remembered.
- **Screens:** almanac page *Trade routes* (state, reason, goods, traffic, way, danger, peoples of one market, given up routes); the view *Trade & roads* draws each route where it runs, coloured by state; a line in the panel of a people.
- **Old worlds:** routes are laid from the trade ties already in the save, silently.
- **Repaired on the way:** a trader who turned back because the other camp was gone lost his goods; ships went to peoples under embargo.
- **Tests:** `node tests/routes.js a|b|c|w [seed]`, `u <save>` (screens), `o 1 <save>` (old worlds), `l <seed>` (long run). Cost in the largest test world (3500 people, 51 routes): 61 ms in a year that takes 24.8 s.

## 3e. 7.5 Economic power (done) — `src/sim/commerce.js`, `src/ui/commerce_ui.js`

What rulers do with prices and routes. Nothing here makes goods or coin; duties move them, restrictions stop them.

- **Dependency** `Commerce.dep(t,o)`: the part (0 to 1) of what a people lives on that another one brought within the last year, counted from `t.mkt.im`. Bread weighs most, then metal, coal, tools, wood, ore, salt.
- **Duties** on foreign goods from the second age on. An empty treasury, a greedy ruler, workshops and the law *tariffs* raise them; market towns, ports and *open roads* lower them. Paid in coin or in kind, into the treasury. Dear gates mean less trade and longer ways round.
- **Restrictions:** bread kept at home before a hungry year, metal and tools in a war, foreign goods taxed or barred to protect the own workshops, one good refused to one people that is not trusted. A trader who meets such a rule is turned away with their goods.
- **Privileges:** free entry for lords, friends and those who are needed; ends when things sour.
- **Embargoes** have a cause and an aim: drop the claim, end the war, pay for the broken oath, let our people go, open your gates; or only old hatred. Friends are asked by envoy; from three peoples on it is a common embargo. Twice a year both sides count the harm: the target gives in (and really does what was asked), strikes back or bears it; the other side gives up when it hurts itself more.
- **Only sellers:** who sells most of a good to at least two peoples who use it asks 8 to 45 % more, by the ruler's character. It is told, and resented. **Rivals** who sell the same to the same customers dislike each other and may undersell for a year.
- **Want** (`t.ecri`): begins only when something people depended on is lost *and* it is felt in stores or prices. Commons and merchants turn against the ruler, soldiers are worth up to 16 % less, and a bold ruler may go to war for the market. A won war of that kind opens it.
- **Weight:** those who live by a people listen to its envoys and do not attack it lightly. The greatest becomes known as a trading power. Rich rulers send coin to be listened to.
- **Screens:** almanac page *Economic power* with a thought that can be sent to a ruler; view *Economic influence* (arrows to those who are supplied, red broken lines for closed markets, red rings for want); lines in the panel of a people.
- **Old worlds:** closed markets already in a save get their cause from what lies between the two; everything else starts at zero.
- **Tests:** `node tests/commerce.js a|b|c [seed]`, `o 1 <save>`, `u 1 <save>`, `l <seed>`. Seen without help in old worlds (20 years, some 20 peoples): 5 only sellers, 8 times want, one that gave in, 3 embargoes given up, one trading power. Hunger with and without this part, two years each: 77 and 80 of 3600, 55 and 56 of 3800. Cost: 390 ms in four years of the largest test world (about 0.3 % of the simulation).

## 3f. 7.6 Land, borders and influence (done) — `src/sim/geopolitics.js`, `src/ui/geopolitics_ui.js`

`Polity.map` still says who holds which land. This part is what the peoples think about it, in the districts of `conquest.js` (four steps wide).

| What | How |
|---|---|
| Worth of land | `view()` sees what is there: soil, fresh water, a shore, veins with something left, passes and fords. `worth(t,c)` weighs it by what `t` lacks: fields for the crowded and hungry, copper for those without, a shore for those who have none, land they lost less than thirty years ago. |
| Claims | `find(t,o)` looks for the best piece of `o`'s land within reach, less if it is guarded. No reason, no claim. `wish()` is the ruler: ambition, greed, justice, friendship, what they buy from them, a marked border, strength. The claim keeps its land (`cells`), its worth (`v`) and its reasons (`r`). It is let go when the reason or the strength is gone, or among friends. Replaces the random choice in `Diplomacy.disputes`. |
| Borders | One entry per pair (`P`): heat from 0 to 1 with its causes (`why`), and a state: quiet, uneasy, strained, disputed, at war, kept by custom (twelve quiet years), marked with stones (a settlement). Custom and stones hold the line (`H`, `fix`) however much a people grows. Elsewhere the line moves, and who loses ground remembers it. |
| The watch | On a hot border both sides send soldiers through the watch of 6.5 (a place with an id above `HEAD`, like the garrisons of 6.6). They walk there, eat, sleep, and stand in sight of each other. |
| Blows | `stare()`: the hotter the border, the bolder the rulers, the likelier. Real people are wounded or die, it is told, remembered, and may lead to a war or to an envoy. |
| Talks | The settlement of 7.2 now looks for terms both can bear: buy the land, divide it, leave it to no one, or mark the line as it is. Exactly the land that was claimed changes hands; the same after an ultimatum or a won war. |
| Influence | `sway(t,o)`: strength near by, goods (7.5), oaths, guarantees, tribute, faith. Who has most of it has `o` in his sphere: he is heard, others think twice before they attack `o` and are not forgiven if they do. Two who reach for the same dislike each other. |
| Between | `t.buf`: a small people between two strong ones who do not trust each other. Both rather leave it alone; if one marches in, the other takes it as a threat. |

Page "Lands & borders", view "Borders & claims" on the map (borders in the colour of their state, claimed land hatched), lines in the people's panel, five thoughts for a ruler. `Geopol.off=1` brings back the behaviour before 7.6. Tests: `tests/geopolitics.js` (a, b, c, o, l, u).

Cost: about 5 ms once a day of the world in the largest old save (66 peoples), 0.4 ms a frame for the view.

## 3g. 7.7 The mind of a ruler (done) — `src/sim/policy.js`, `src/ui/policy_ui.js`

Before, every offer and every war was weighed for itself, with a good deal of chance. Now a people has an aim that lasts for years, and what it does follows from it.

| What | How |
|---|---|
| Nature | `nature(t)`: war, trade, care, pride, honour, faith, each from -1 to 1. From the real character of the person on the seat (`p.trait`), the traits of the ruler, the government, and the ways of the people. |
| Danger | `dangers(t)`: who could hurt them (0 to 1) with reasons: strength with friends, distance, bad blood, claims, a hot border, a warlike ruler there, a bad name, spears that were shown. |
| State | `sit(t)`: hunger, crowding, coin, missing metals, weariness, unrest, lost land, what they sell, who listens to them, who is above them. |
| Aim | `t.pol`: more land, what was lost, wealth through trade, safe borders, a strong friend, to be the first, the glory of the gods, to be free, peace at home, bread. `scores(t)` gives each its points and reasons. Looked at once a year, and at once when a new ruler takes the seat or a war begins or ends. It ends when it is reached, has failed for years, or a sworn word stands in the way; what failed is left alone for nine years. |
| Council | `council(t)`: everything they could offer anyone now, in one list. Weight = worth + what aim, dangers and nature say (`pull`), times how likely it is that they agree (`expect`, blurred when little is known of the others). One envoy, one council. Chance only decides between near equals (4 %). |
| Answers | `answer()`: the ruler who is asked has aims too, heard in `Diplomacy.judge`. |
| Pressure | `show()`: soldiers are marched to the border (the watch of 7.6) and seen. The other fears it, and an ultimatum weighs more. |
| War | `war()`: is it what they are after, who stands at their back, are the people quiet, who are the other's friends. The reasons are kept (`w.rs`) and shown in the annals. |
| Betrayal | `sworn()`: a treaty in the way of the aim. The honourable drop the aim, others give half a year's notice, the faithless attack. |

Claims (7.6), markets (7.5) and the size of the army (6.1) listen to the aim as well. Page "Aims of the rulers", a view on the map, a line in the people's panel, a dream for a ruler. `Policy.off=1` brings back the behaviour before 7.7. Tests: `tests/policy.js` (a, b, c, o, l, u).

Seen in old worlds that ran by themselves: a threatened people looked for a protector; spears at a border, then a claim, then land given up; a pact of peace ended with notice before a war; a sworn friend attacked.

Cost: about 27 ms a day of the world in the largest old saves (28 to 45 peoples that think ahead).

## 3h. 7.8 Migration and cultural exchange (done) — `src/sim/migration.js`, `src/sim/exchange.js`, `src/ui/migration_ui.js`

Before, people moved for hunger and marriage only, and ways of life changed hands by a throw of the dice.

| What | How |
|---|---|
| Why they go | `MIG_WHY`: hunger, crowding, war, disaster, sickness, a cruel ruler, faith, being an unwelcome minority, work and trade, marriage, being cast out, the end of their village, being lost on the road. Each comes from the real state of the settlement (`supply`, `Urban.limit`, unrest, faith, wars). |
| Where | A family weighs the places it could reach by food, room, safety, kin, faith, tongue, distance and what it knows of them, and walks there together. No one is teleported. |
| The door | `door(t,...)`: the hosts decide with reasons (room, food, pity, sickness, strangers, their own ruler's care) and may turn them away; those go to a second place or home. |
| Afterwards | `p.fromT`, `p.ca`, `p.cr`: where they came from, when, and how far they have grown into the new people. Minorities, tension, brawls, neighbourhoods, gradual mixing. Some go home when the reason is over. |
| What it does | Newcomers bring ways, gods, words, crafts and sickness; they count in relations between the two peoples (`Relate`, "folk"). |
| Exchange | `Exchange.reach(t,o)`: how much two peoples have to do with each other, from real roads, borders, migrants, envoys, lords, faith and preachers. Through it pass customs, words, gods, feasts, music and crafts, each written down with who gave it and by what way. |
| Preachers | A real person walks to another people, speaks, wins some or is chased off, and comes home. |

Pages "Peoples on the move" and "What peoples give each other", view "Peoples on the move" on the map, lines in the people's panel and on the person's card, a dream for a ruler. `Exodus.off=1` and `Exchange.off=1` bring back the behaviour before 7.8. Tests: `tests/migration.js` (a, b, x, c, o, l, u).

Also mended here: travellers and envoys who never came home. In old worlds some had wandered for up to ten years, because they looked for food where they came from, asked for a way only when nobody else had, and home lay over water. They now eat along the way, and those who cannot get home ask at the nearest hearth.

Cost: about 100 ms a year of the world for migration and 80 ms a season for exchange in the largest old save.

## 3i. 7.9 World history, screens, speed (done) — `src/sim/worldbook.js`, `src/sim/succour.js`, `src/ui/worldbook_ui.js`

**What was there.** The chronicle keeps every event as a sentence, the annals keep wars, and each system of 7.2 to 7.8 keeps its own list. Nothing kept what happened *between peoples* as facts that hang together. The book does not replace any of these lists: it reads them once a day.

**The book of the world** (`Worldbook.L`, at most 900 entries, the light and old ones go first). Kinds: treaty, alliance, alliance ended, help, friendship, hatred, trade route opened / cut / lost, markets closed / opened, economic crisis, influence, betrayal, claim, border quarrel, border settled, war, peace, vassalage, freedom, migration, cultural exchange. Each entry has the peoples, the place, a sentence, the reason the simulation itself gave, and two lists of links:
- *What it came from.* Where the simulation knows it (an embargo has an aim, a peace its war, a broken oath its oath, a wave of people the war it fled) the link is sure and the page says "because of". Otherwise the last thing between the two that could have led to it is taken, and the page says "after".
- *What came of it.* The state of the two peoples is written down on the day and measured again two years later: opinion of each other, trade, what the others think of them, contentment, numbers. Only real changes are shown.

Every source is marked once it is in the book, so nothing is written twice, also not after loading. Sure links are handed on to the chronicle.

**Help in a hungry year** (`Succour`). A people with nearly empty stores is seen by those who know it. Who has enough and wishes it well (goodwill, alliance, lord and vassal, treaties, trade it lives by, the same gods, the ruler's heart; against it distance and quarrels) sends a real carrier with real food, which can be lost on the way. It is remembered for a long time.

**Screens.** Pages "World affairs", "A people in the world" (allies, enemies, trade partners, what it lives by, treaties, land in dispute, name among the others, what the ruler wants now), "Diplomatic history" (by people, by pair, by kind, whole stories); view "Alliances & enmities" on the map beside borders, power, trade and roads, aims and peoples on the move; a line in the people's panel and in the letter between two peoples. On phones the views are one row to push along, so the map stays in sight.

**The ten screens of the plan:** diplomacy map = view "Alliances & enmities"; relationship panel = "Between peoples" and "A people in the world"; treaties = "Treaties"; trade network and route inspection = "Trade routes" and the view "Trade & roads"; settlement economy and prices = "Towns & markets"; claims = "Land & borders" and the view "Borders"; history = "Diplomatic history"; overview = "World affairs".

**The six stories of the plan**, looked for in the book after years without any interference (`tests/worldbook.js s`):

| world | A alliance through trade | B trade cut, want follows | C quarrel over land | D learning from each other | E trading power | F betrayal |
|---|---|---|---|---|---|---|
| new, 30 years | 4 | – | – | 16 | – | – |
| `cent1`, 20 years on | 15 | 2 | 6 | 14 | 1 | – |
| `cent3`, 20 years on | 24 | 1 | 6 | 11 | 2 | 3 |
| year 201, 4 years on | 16 | – | 45 | – | – | – |
| year 161, 4 years on | 22 | – | 45 | 2 | – | – |

None of them is written into the game; a young world shows few, and betrayal is the rarest.

**Speed.** The book looks once a day: 0.03 ms in a new world, 0.2 to 1.8 ms in the largest old saves. Help is weighed once a day. The pages build in 9 to 54 ms, the map view draws in 0.1 to 0.2 ms.

**Saving.** Both modules are saved. A save from before the book is read back from the lists as far as they reach. Spoiled entries, loose links and wrong numbers are put right on loading.

**Tests.** `tests/worldbook.js` a (15), b (8), c (7), s and o (6), u (7, desktop and phone).

## 4. What comes next

Phase 7 is complete. Phase 8 (society) has its own file, `docs/SOCIETY.md`.

## 5. Known limits of 7.1

- Opinions exist only between settled peoples that have met and live within 110 tiles; colonies overseas beyond that keep
  their last opinion.
- A people forgets by time, not by generation: no family keeps a grudge of its own here (feuds do that).
- Reputation is one number for the whole world, not different from region to region.

## 6. Known limits of 7.2

- Goods are shared only where the road is at most 95 tiles; there are no loads by ship.
- Every treaty but the league is between two peoples.
- The player proposes a kind, not the single terms.

## 7. Known limits of 7.3

- A people is one market: villages of the same people do not have prices of their own.
- Older worlds come with towns "in hard times" from before; that state fades only as wages catch up.
- Prices of goods nobody needs yet are kept, but not shown.

## 8. Known limits of 7.4

- A route has two ends. Long trade over several peoples happens as a chain of routes, not as one journey.
- Ships follow the sea as before; the line on the map between two harbours is straight.
- The size of a route in an old save is estimated from how often the two traded, until real trade replaces the estimate.
- Prices, states and the way are looked at once a day per route, so a closure is felt up to a day late; caravans already on the way look every two seconds.

## 9. Known limits of 7.5

- The harm of a closed market between peoples who hardly traded is nothing, and the page says so. Many embargoes of old worlds are of that kind.
- Duties are one rate per people, plus what is laid on one good or one neighbour; there are no treaties about single rates.
- A new world needs some decades before trade is big enough for sellers without rivals, want or trading powers.
- A common embargo of three and more peoples, and a war for the market, are tested by setting them up; the first was also seen in a real world, the second was not.

## 10. Known limits of 7.6

- A claim is at most eight districts; whole provinces change hands only through conquest (6.6).
- Quarrels are about land. The sea between two coasts belongs to no one.
- In a young world (before the second age) there are no claims and hardly any borders.
- Soldiers are sent to at most two borders at a time, and never while the people is at war.
- Land left to no one was seen in tests, not yet in a world that ran by itself.

## 11. Known limits of 7.7

- Peoples of the first age and those with fewer than ten members still decide as before; so do bands without a camp.
- A people has one aim at a time, against one other people at most.
- The aim "the glory of the gods" works through embassies, open borders and, among the warlike, holy wars; preachers who walk are part of 7.8.
- A ruler knows how strong the others are. Only how likely they are to agree is blurred.

## 12. Known limits of 7.8

- In a very young world (one or a few peoples, first age) people still move mostly for hunger and marriage.
- Migrants walk over land. Families cross the sea only when a daughter settlement does.
- A quarter for newcomers is a tendency in where they build, not a walled district.
- In a village of under a hundred people small brawls between newcomers and others can come up twice a year.

## 13. Known limits of 7.9

- The book keeps 900 entries. In a world of many peoples and centuries the small old ones are gone; wars, alliances and betrayals stay longest.
- In worlds from before the book, what was never written down (old markets, old routes) cannot be read back, and what came of old entries was never measured.
- "After" is a guess by nearness in time between the same peoples, and is worded as such.
- Help goes over land only, and at most two peoples send it at a time.
- Betrayal of an alliance is rare: rulers who keep their word are the rule.

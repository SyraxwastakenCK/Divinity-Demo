# World history (Phase 10): what was there, what was missing, the plan

Read against the code and three old worlds (71, 141 and 21 years old) before anything was written.

## 1. What was already there

| System | File | Keeps | State |
|---|---|---|---|
| Chronicle | `sim/chronicle.js` | up to 5000 events, one sentence each, with peoples, persons, place, importance | works; causes are guessed from the kind of event and the years between |
| World events | `sim/events.js`, `content/world_events.js` | 600 events with severity, losses, a cause in words, a parent | works; causes of famine are "the last bad weather or the war" |
| World memory | `sim/memory.js` | 900 records, how each people read them, feared lands, holy and forbidden ruins | works; the base of 10.7 |
| Book of the world | `sim/worldbook.js` | 900 facts between peoples, sure and likely links, opinion and trade two years later | works; only between peoples |
| Annals of war | `sim/annals.js` | 500 wars, 700 fights, 360 commanders, accounts | complete |
| Census | `sim/census.js` | one row a year for the world and each people | complete, and the base of 10.9 |
| Atlas | `sim/atlas.js`, `ui/atlas_ui.js` | borders, settlements, wars of each year (180, then thinned), a map that plays them | works; no trade, faith, migration (10.10) |
| Rulers and houses | `sim/polity.js`, `sim/statecraft.js` | every ruler, how they came to rule, houses, disputes, bynames | works; what a house meant after its end is not kept (10.3) |
| Rise and fall | `sim/realms.js`, `sim/ages.js`, `sim/conquest.js` | empires, civil war, break-away, lost arts, dark ages, provinces | partly: a people that dies out leaves no heirs in the record (10.2) |
| Families | `sim/lines.js` | houses of the common people | complete, not touched |
| Languages, customs, faith | `sim/language.js`, `sim/tongues.js`, `ethnos.js`, `exchange.js`, `traditions.js`, `faith.js`, `creed.js` | families of languages, borrowed ways, schisms | work; what an empire left behind is not measured (10.4) |
| Lands, roads | `sim/lands.js`, `geoknow.js`, `routes.js` | who found what, roads that were given up | work; no old capitals, no battlefields as places (10.5) |
| Ruins | `settlement.js` (`orphan`, `abandoned`), `memory.js` places | empty houses, holy and forbidden ruins | partly: a ruin has no age, no name and nothing to be found in it (10.6) |
| Books | `sim/letters.js` | chronicles, histories, lost libraries | works; the base of "what is still known" (10.7) |
| Firsts | `sim/tech.js` `History` | firsts, ages, the last 400 lines | works |
| Pages | `history_ui.js`, `almanac.js`, `annals_ui.js`, `worldbook_ui.js`, `atlas_ui.js`, `charts.js` | some twenty pages | work, but spread over four places (10.10) |

## 2. What was wrong or not joined

1. **Causes were guessed.** In a world of 141 years 971 of 989 lines about war had a "cause" found by looking back for any earlier event with the same names. A famine was put down to whatever weather had been near.
2. **One thing, many lines.** A famine stands in the chronicle up to four times (its beginning, its end, the world memory, the world's record), a war five times, and nothing said that these belong together.
3. **Weather crowded out history.** In a world of 71 years 783 "important" entries were storms that had felled a tree. The great things of the early years are pushed out by them.
4. **No measured consequences** outside the book of the world.
5. **No one count of why a people shrinks.** The dead have causes, but no one added them up, so "the last of them scattered" had no reason.
6. **When the chronicle let old entries go, others still pointed at them.**
7. Many small peoples live only a few years (126 gone in 141 years). To be looked at in 10.11.

## 3. How it is built

Phase 10 adds no second history. The chronicle stays the one list with one number for each event. What is added is a **file** on the events that matter: what kind of event it was, who had which part in it, how things stood that day, what led to it (measured where the simulation knows it), what it did at once, and how things stood one, five and twenty years later. The other books are pointed at, not copied.

```
people.js  economy.js  polity.js  war.js  plague.js  faith.js ...      the simulation
        |            |            |
  events.js     worldbook.js   annals.js   memory.js   census.js       the books there are
        \____________|____________|___________|__________/
                     chronicle.js       one list, one number for each event
                          |
                     historian.js       10.1  files, causes, consequences, weight
                          |
   10.2 course of peoples   10.3 figures and houses   10.4 legacies   10.5 places   10.6 ruins
                          |
        10.7 who remembers what   10.8 tales   10.9 numbers   10.10 pages and map
```

## 4. The plan

| | Content | Builds on |
|---|---|---|
| 10.1 | files on events, causes, consequences, weight | chronicle, events, worldbook, annals, census |
| 10.2 | the course of a people from its beginning to its heirs; what holds a realm up and what wears it down | realms, ages, conquest, justrule |
| 10.3 | figures and houses: weight from deeds, fame that depends on who still tells of them | polity, annals, letters, lines |
| 10.4 | what an empire leaves in language, building, customs and faith | language, ethnos, exchange, creed |
| 10.5 | places with a past: old capitals, battlefields, given-up towns and roads | atlas, routes, conquest |
| 10.6 | ruins that age, and what is found in them | settlement, letters, relics, tech |
| 10.7 | the true record beside what each people tells of it, and what that does to its dealings | memory, relations |
| 10.8 | tales from linked events, by fixed rules | all of the above |
| 10.9 | numbers and comparison of times | census |
| 10.10 | the pages in one place, and the map of the past | atlas_ui, almanac |
| 10.11 | long runs, balance, size | tests/centuries.js |


## 5. 10.1 Events, causes and consequences (`src/sim/historian.js`, `src/content/history_content.js`, `src/ui/historian_ui.js`)

- **A file on every event that matters** (`e.h` on the chronicle's own entry): kind, weight 0 to 100 (minor, regional, major, world-changing), who had which part, the state of the peoples that day (people, food, content, treasury, land, under arms, age, under a lord), causes, what it did at once, the same state 1, 5 and 20 years later, how it ended, and the records of the other books it stands on.
- **One event, one entry.** The other lines about the same thing (the end of a famine, the peace of a war, the record of the world memory) become parts of it (`e.of`) and are left out of the lists of notable things. They are not deleted.
- **Causes are measured.** For a famine: this year's harvest, hunt, catch and gathering against the years before, what came in against what was needed, frost, fields lost to a disaster, food carried off by enemies or taken by a lord, the share under arms, closed roads, crowding, newcomers. For unrest: content, inequality, taxes, the ruler's right, graft, divided faith, foreign rule, a lost war. For the end of a people: who died of what, and who left. For foundings, wars, alliances, borders, forms of rule, ages and discoveries see the `why...` functions. Each cause has a weight and says whether it was measured or recorded, or was only near in time ("perhaps").
- **To compare**, a row of 22 numbers is kept for each people: every other day for two years, then one a year, 18 rows at most.
- **Links** between events are made from these causes; the old guess only stays where nothing was found, and the page calls it a guess.
- **A full chronicle** (5000) lets the light and old go first. What is let go is counted per 25 years, and an event that pointed at it keeps its name.
- **Harmless weather** keeps its line but is no longer written into the world's record of 400 lines.
- **Old worlds** get files from what the world memory, the annals of war and the book of the world had recorded. No line is added, none removed. The states of those days come from the yearly census.
- **Tests:** `tests/historian.js` a (20 checks: every cause against the numbers of the simulation), b (full chronicle, references, saving, spoiled data, off switch), o (older worlds), u (page). In worlds of 71 and 141 years, one year on, over half of the new files had a measured or recorded cause.
- **Limits:** disputes, plots and riots of single factions have a file only when the world's record notes them. Causes from before the update are only what the old books said.

## 6. 10.2 The course of peoples, the rise and fall of realms (`src/sim/lifecycle.js`, `src/ui/lifecycle_ui.js`)

- **No timers.** Four times a year eleven supports (stores, arms, people, offices, unity, friends, works, right to rule, subjects grown together, land, leader) and twelve burdens (a realm too wide, graft, no sure heir, those who want to leave, nothing new, worn by war, attacked, trade cut, fewer people, divided faith, angry parties, hunger) are read from the simulation. Once a year they say which part of its course a people is in: beginnings, settled, rising, height, under strain, waning, a remnant, renewed. Only what holds two years counts, and it goes both ways.
- **A realm can be too wide.** What a lord can hold follows from his court, council, tax offices, soldiers, writing, law, size and form of rule; what his subjects weigh from their distance, size, culture, faith and how far they have grown together with him. Too much costs him his right to rule, feeds graft, stops the growing together, raises resistance, and the least bound leave: in peace where the lord is just, worn out or weak, otherwise by a rising. When the seat is seized or passes in a weak realm, the subjects ask what they still owe it.
- **Wars:** a people that bled seeks the next war less; a strained lord looks weaker to others; the heirs of a fallen realm look to each other.
- **The book of realms** keeps who belonged when and how they left, the greatest extent, how it ended, and who brought most of its peoples together again (150 years long).
- **Old worlds:** the course before the update is read from the yearly count of the people, and the page says so.
- **Tests:** `tests/lifecycle.js` a (12), b (10), o (3), u (3).
- **Limits:** a people taken in by another keeps only its file and its folk, not an own province; peaceful union of two equals does not exist, only alliances, vassals and reunion.

## 7. 10.3 Historical figures and ruling houses (`src/sim/figures.js`, `src/ui/figures_ui.js`)

- **Who gets a page:** only who did something the simulation counted: led a people out, ruled (the people, land, subjects, age, learning and buildings before and after the reign are compared), led battles (from the annals), worked something out, saw land first, drew maps, made treaties, wrote, made a named thing, did most of the work on a great building (work is now counted per hand), led trade journeys, taught something the people took over, killed a monster. Deeds carry a weight, a number and the event they belong to. A founder is as great as what became of the people. Small talk (speeches, repute) makes no one a figure.
- **Remembered or forgotten:** once a year, from what is left: people alive who knew them, books by or about them, the annals, things they made, buildings that still stand, honour as an ancestor, and what is told, which fades (faster where nothing is written). The page names the reasons. A forgotten one stays in the book of the world.
- **What it does:** a ruler with the blood of someone still remembered holds the seat more easily (a named line in the right to rule); children are named after them; the death of a great one is an event with causes of its own.
- **Houses:** rulers with years, greatest people, subjects and treasury, quarrels over the seat, how it came, how it ended, how many of its blood live and where, which house came out of which. Family trees of anybody, living or dead, up and down, from the parents and children the simulation keeps.
- **Old worlds:** figures and houses are read once from the lists of rulers, the yearly counts, the discoverers, the books, the made things and the annals. Greatest extent of old houses comes from the yearly count, subjects of that time are not known.
- **Size:** at most 700 figures (the least and most forgotten dead go first), 400 houses. The life lines of people dead for 45 years who are no figures are cut to four; name, years, parents and children are never removed.
- **Tests:** `tests/figures.js` a (8), b (11), o (6), u (6).
- **Limits:** work on buildings is counted only from this version on; deeds of old worlds without a named person in the books stay without one.

## 8. 10.4 Cultural and religious historical memory (`src/sim/legacy.js`, `src/ui/legacy_ui.js`)

- **Traces, not claims.** For every living people the simulation knows what came from whom: words, a tongue that grew out of another, food, music, art, beliefs, customs, gods, the faith, crafts, houses that stand in the towns of others, people raised in other ways. Once a year they are counted. A word that is replaced or a faith that dies is gone from the count. The size of a legacy is the share of the life of the world that carries it, as a series over the years. New records of words, gods and crafts keep the number of the people they came from, because two peoples can bear the same name; older records are matched by name.
- **Days of remembrance.** After freedom from a lord, a war won, a hunger, sickness or disaster that took many, or the death of a great one, a people may take up a yearly day. It is a real festival of the faith in the season of the event: people gather and food is spent. Kept, it grows; not kept, under a lord, or with the years it is given up. It eases grief or gives joy, keeps the memory of an old enemy warm on both sides (not towards friends), and a lord does not like a day of freedom. Daughter peoples take the days along.
- **Old ways.** What a lord's ways replaced is kept in mind; once free, a people that holds to tradition may go back to it.
- **Tongues.** Before, nobody understood the tongue of a vanished people the day after. Now it lives on as the tongue of prayer (its organised faith, kept by people who write) or as a common tongue of at least three peoples that know each other, and two who know the same third tongue understand each other, which helps their trade as before.
- **Faiths and ways through time.** Followers of every faith and people of every way of life, year by year; who took a faith up and from whom, splits, books, ends.
- **Tests:** `tests/legacy.js` a (13), o (3), u (4).
- **Limits:** the yearly books start with this version; an older world has no series from before. How buildings look does not pass from people to people (desert houses stay with desert peoples), only the buildings themselves.

## 9. 10.5 Historical geography (`src/sim/sites.js`, `src/ui/sites_ui.js`)

- **Homes.** Every place where a people lived for more than a summer: under which names, who lived there one after another, how many at most, whether a ruler with subjects had their seat there, what stood there when it was left, and why it was left (read from the events of that time: hunger, war, disaster, sickness, no water, cold, or simply moved on). Up to 420; the smallest abandoned camps go first, never one that is lived in.
- **Who comes back takes up the old name.** A people that settles where it, or the people it came from, once lived calls the place as before, and the return is an event with its cause.
- **Fields of battle.** All fights on the same ground together, land and sea apart, with the largest fights and their dead. **Roads given up** keep the way they took.
- **Borders of any year** are not stored again: they are read from the yearly map (`atlas.js`). `Sites.held(x,y)` tells who held a piece of land and when.
- **What it does.** A lost home that is still remembered (longer where people write; gone after a few generations) makes that land worth more in `Geopol.worth` and gives the claim its name ("ground of Oldhome, their old home"); and a people looking for a place to live prefers its old one.
- **Old worlds:** homes are read once from the yearly maps, fields from the annals; before that, reasons for leaving are not known and are given as "moved on".
- **Page** "Places of the past" with a map mode ("Of old"): only what stood in the chosen year, its borders, fields of battle, old roads.
- **Tests:** `tests/sites.js` a (13), o (3), u (7).
- **Limits:** the yearly map is a grid of 96 by 96, so old borders are as coarse as that; roads lost before this version have a name but no way on the map.

## 10. 10.6 Ruins and archaeological discoveries (`src/sim/ruins.js`, `src/render/ruins_art.js`, `src/ui/ruins_ui.js`)

- **What stays.** Abandoned buildings used to vanish after three years. Now what was built to last stays as a ruin of its place (`sites.js`); poles and hides still vanish. Condition falls every year by material (stone about 260 years, clay and brick 90, timber 26) and by climate (the desert keeps, wet land and forest eat), starts lower after fire or quakes, and later quakes and floods throw down more. Plants grow over a ruin as fast as its land is fertile.
- **Use.** People who settle over ruins carry the stones off and use them (real stone in the store). A people spares the ruined temple of its own faith and, if it holds to tradition, the homes of its forebears; the ruined temple becomes a place of pilgrimage.
- **Found.** A people knows of ruins only once its own explorers have walked there. The news says how long the place lay empty, not whose it was.
- **Dug.** A new kind of expedition ("Dig in old ruins"): decided by the council (scholars, greed, or forebears), planned with food for the days of digging, walked by real people who dig there. What they find is what was really left: books that no living people has, crafts the old people knew and the diggers do not (45 % of the way to knowing them), things with a name lost or buried there, part of the last treasury of a vanished people, the signs of a dead tongue. Only what they bring home counts; if they are lost, it is lost. A place searched to the end gives nothing more.
- **In the world:** the picture of the very building, broken down to its condition, bleached, with rubble and the plants of its land. Touching it opens the book of the place. Pages "Ruins & finds" and "What is left" on every place.
- **Limits of size:** 16 ruins a place, 320 in the world, the least important go first.
- **Tests:** `tests/ruins.js` a (12, with a real dig from the council to the way home), u (4).
- **Limits:** ruins begin with this version (older worlds had already lost theirs); great sanctuaries of vanished peoples stand on undamaged as before.

## 11. 10.7 Collective memory and historical interpretation (`src/sim/recall.js`, `src/content/memory_content.js`, `src/ui/recall_ui.js`)

One record, many memories. The chronicle with the historian's files is the objective record; nothing in this module ever writes into an event. Each people keeps its own memories (at most 14, with writing 20, with a library 26), each pointing at an event by its number:

| Layer | Where |
|---|---|
| objective record | `Chronicle` / `Historian` |
| memory of a people | `Recall.M[people]`: how it sees the thing (28 views: wronged, unbeaten, sent by heaven, brought by strangers …), whom it blames, how alive it is |
| culture | songs and books made of a memory (`Letters`, `w.ev`), days of remembrance (`Legacy`) |
| faith | punishment, test, gift, sign, calling; read anew when the faith changes, and the old reading is kept |
| one person | the living who were there: their own memory (`p.mem`) or how they see it by nature |
| hearsay | carried by traders, travellers and songs; it drifts, the more the less the two understand each other |

- **How a view comes about:** from the part they had (attacker, defender, winner, loser, lord, subject), the ruler, faith and devotion, how poor they were, whom they dislike. Two peoples in one war therefore tell two stories.
- **Fading and drift:** slow while eyewitnesses live, while it is written, sung, kept as a day or told at the evening fire (the existing "story" scene now tells a real memory). Unwritten memories grow: more dead, another hero. Who can read finds the right numbers again.
- **What it does:** a new factor `tales` in how peoples feel about each other, which grows when the fresh wrongs (diplomacy.js) have cooled; subjects who remember their freedom resist more; a lord has the story told his way, and the old one comes back when he is gone; scribes of two old enemies who are friends now lay their books side by side; songs and books are made of real memories; a dig brings back what a vanished people knew.
- **Shown:** page "How it is remembered" (one event, two stories; layers of each memory; where it differs from the record), and in the file of every event.
- **Tests:** `tests/recall.js` a (22; scenario E is test 5), o (3), u (4). Cost: 0.4 ms for a people and year; 45 peoples hold about 300 memories (47 KB).
- **Limits:** an older world starts with what its record holds of the last eighty years, without eyewitness views from then; a people has one view of an event, not one for each rank.

## 12. Phase 10.8: histories out of linked events (done)

`src/sim/narratives.js` (`Narr`), `src/ui/narratives_ui.js` (page "Histories"), `tests/narratives.js`.

| | |
|---|---|
| Built on | the files of the historian (causes, consequences, five and twenty years later), courses and realms, figures and houses, places and ruins, books of faiths, war annals, the memory of the peoples |
| Kinds | rise and fall of realms, peoples that are gone, great days, great wars, years of war, long peace, freedom won, famines, pestilence, disasters, lost places, ruling houses, faiths, wanderings, lives |

- **Fixed sentences only.** Each sentence is stored with the event it rests on, or with the name of the book it was counted from. On the page the small year behind a sentence opens the event, a star names the book. Causes are only named when the historian measured them.
- **One history for one thing.** It is begun when the thing is heavy enough, grows while it goes on (each kind is written once a year), takes in later consequences, and is closed six years after its end; then it stays, also when the books it came from have thinned.
- **No flood:** a threshold for each kind, a shelf for each kind (8 to 24) and 140 in all. A new one must be worth clearly more than the least on its shelf. No messages on the screen.
- **What it does in the world:** scribes of a people write down the histories it was part of (a chronicle with the title of the history), and what is written keeps the memory alive (section 11).
- **Tests:** a (14: numbers equal to the record, growth, closing, rise then fall of a realm, one famine out of many, shelves, peace, war years, scribes, save), o (4 on a world of 45 peoples: sources, numbers, cost), u (4).
- **Limits:** English sentences with a fixed frame; an old world only gets the histories its books still hold.

## 13. Phase 10.9: historical statistics (done)

`src/sim/tally.js` (`Tally`), `src/ui/tally_ui.js` (page "Historical statistics"), `tests/tally.js`.

| Read from | |
|---|---|
| `Census.world`, `t.hist` (as before) | people, births, deaths, age at death, towns, inequality, faiths, trade journeys, things known; each people for itself, also those that are gone |
| `Annals.years` (as before) | wars begun, fights, fallen, soldiers |
| `Legacy.F`, `Legacy.C` (10.4) | who followed which faith and lived by which ways |
| `Atlas.S` (as before) | land owned, newly claimed, taken from another |
| `Tally.R` (new, one row a year) | realms, peoples under a lord, share of the greatest realm, settlements and towns, founded and left, share of the world that is known, wealth and food for each person, trade roads, length of wars, moves, peoples made and ended, lands found, great works, disasters, famines and pestilences with their dead |

- **Two times side by side:** the world or one people; ready periods (the last years, equal spans, a long peace, years of war, a realm, twenty years before and after a great event) or any years. Everything is a rate or a mean, so long and short periods can be compared. What was not counted then is shown as "not counted"; what was counted in a part of the years has a star.
- **Folding:** more than 360 rows are joined two by two from the oldest: states become means, events are added up. Fifteen hundred years were folded in the test and no event was lost.
- **Corrections:** a famine that goes on is counted again for three years, so later deaths are in.
- **Tests:** a (10, numbers against counts by hand), o (4 on a world of 45 peoples: the same after saving and opening), u (4). Cost: about 3 ms once a year, 21 KB for 143 years.
- **Limits:** a world from before this phase has the new columns only from now on (its people, wars, land and faiths go back to the first year).

## 14. The World History and the years on the map (10.10)

**One book out of the pages.** `src/ui/histbook_ui.js` (`HistBook`) puts a title leaf ("The World History") before the pages of phase 10: twelve chapters
(timeline, events, civilizations, empires, figures, dynasties, culture, religion, geography, ruins, statistics, chronicle) with live counts, and a strip of
bookmarks on every page that belongs to a chapter. No older page was taken away; each stays in the list of the Almanac too.

- **World timeline** (new): ages of the world, realms, wars, great people, faiths, and marks for hunger, disasters, beginnings and ends, treaties, works. Drag, pinch
  or the buttons; a touch reads a bar and links to its file. With a people chosen, its own course is the first lane.
- **Civilization histories** (new): every people, living or gone, with its ribbon; one people opens as a whole file: course, histories, weightiest events, rulers,
  great people, faith and ways, homes, legacy, what it tells, and its numbers.
- **Major events**: the filters are now time (named periods or any years), people, region (nine parts of the map, or around a named land), kind, weight, person,
  war, dynasty, religion, culture, word and order. Only names under which something is on record are offered.

**The years on the map.** `src/sim/retro.js` (`Retro.at(y)`) puts a year together from what is on record: borders and peoples from the yearly map
(`Atlas.S`, the nearest one before; the page says so when it is older), homes from `Sites.L`, moves and splits from the order of the homes, wars and fights from
`Annals`, roads from `Routes.L` and `Sites.R`, journeys from `Exped`, lands from `Lands`. From now on the yearly map also keeps each people's faith, ways and lord; for older
years they are read from `Legacy` and `Courses`, and what is not known is shown as "not on record". No second world is made: 24 years are kept in memory, the rest is put together
again when asked (about 1 ms). `src/ui/retro_ui.js` draws it on a second sheet over the parchment map, with play, step, speed, periods, five colourings and five layers.

**The living world is not touched.** The replay has no tick, draws no random number and writes nothing. `tests/worldhist.js` compares 129 parts of the world before and after playing
all years in all colourings: no difference. What cannot be shown: roads of today are drawn from the year they opened, but not how busy they were then; journeys older than the last 90 are gone.

## 15. The Holy Book (`src/sim/scripture.js`, `src/content/scripture_content.js`, `src/ui/scripture_ui.js`)

One Book for the whole world, written while it lives, in the words of a scripture and without statistics.

- **Where the verses come from.** Once a day (`Scripture.read`) the entries of the chronicle that have settled are read (`take` for entries with a file of history, `raw` for those told only in words, `old` for entries older than the files), and the open files of realms (`Courses.R`), wars (`Annals`), sicknesses, famines and disasters. Each verse keeps the number of its entry (`e`); its red number opens that event. A cause is only named if it was measured or recorded (`SCR_WHY`). Turns of phrase are poetry, but they claim no deed, death or name the world did not report.
- **One Book.** `Scripture.one()` puts everything in the order of the times and numbers the chapters through: the making of the world, the first fires, the ages of the world with all the smaller things that happened in each, and between them the great stories (a realm, a war, a sickness, a dragon, a holy beast, a slave master, a crew of pirates, a great people, a great name). A story grows verse by verse and is closed with a last line when it is over.
- **Numbers** are told in words ("threescore", "about a score"); years as "in the thirty-first year of the world".
- **No influence.** It draws no random numbers and changes nothing in the world. Limits: 16 verses for a story, 320 stories kept (the lightest closed ones go first).
- **Old worlds** get their Book from the chronicle, as far back as it goes. Saved under `Scripture`, repaired by `mend()`.
- **Reading.** Key K, the button in the top bar (a light on it means new verses), Almanac: Books, or the cover of the World History. Two leaves on a wide screen, one on a phone; arrows, wheel or swipe turn the leaf. "The open page" shows the newest verses and is written on, word by word, while the world runs. "Keep a copy" saves the text (wide screens). Behind the open Book the map is drawn every fifth frame, as behind the almanac.
- **Told with a longer breath** (`src/content/scripture_more.js`). What happens again and again is gathered into one verse that keeps every event it stands for (small letters behind the verse open the others); crowded ages are parted into themes and small ended stories are bound into them. The Book has parts with names of their own, a ribbon that remembers the place, a search (F or /) by name and by kind, and verses that lead to other chapters. A great fall gets a lament, sung once in the whole Book.
- **The drawings** (`src/ui/scripture_draw.js`, `src/content/scripture_pics.js`, `dist/assets_28.js` to `assets_34.js`). Every chapter opens with a large coloured drawing in ink and watercolour that lies on the parchment itself. `Drawing.pool` names the scenes that fit what the chapter tells (a realm that stands or fell, a siege, a dragon that burned a town or was given gold, a sickness, a comet) and the people it is about (scenes of the desert only for peoples of the desert, a queen only for a queen); `Drawing.plan` goes through the whole Book and takes the one not seen for the longest, the second time as in a mirror. A file is read when the first chapter that needs it is opened, and only the drawing on the open leaf is ever unpacked (one canvas, 2.6 MB). Until it is there, or if it cannot be had, the small painted picture of `src/ui/scripture_art.js` stands in.
- **How they were made** (`tools/scripture`). `scenes.py` holds each scene in words, `draw.py` draws it with an open image model on the computer the game is made on, `wyvern.py` gives the poses of the player's own dragon as the model for its scenes, and `ink.py` takes the paper away, brings all drawings to one strength of colour and packs them. Nothing was taken from a collection of pictures.
- **What is drawn so far.** 51 of about 156 scenes; three of them (the sleeping dragon, the first morning, the first fire) were finished by the player. Every drawing is looked at before it goes in, and flawed ones are drawn again; `mend.py` takes out scrawls that look like a signature. Until its own drawing is there, a chapter takes one that tells nearly the same (`Drawing.near`), or shows the sign of its kind.
- **Tests:** `node tests/scripture.js a|o|l|u`.

## 16. 10.11 The long run (`tests/longrun.js`, `tests/scenarios.js`)

**How it was looked at.** `tests/longrun.js` lets a world run for hundreds of years and writes one line every five years: people, peoples, the share of the largest and how long it has been on top,
births, deaths by cause, wars and repeated pairs, realms, stores, treasuries, animals, cultures, faiths, events by kind, the size of the chronicle, the graveyard, the memory and the time a year takes.
`tests/scenarios.js` opens such a world and looks for the scenarios of the phase in what really happened there; nothing is staged.

**What was wrong, and what was changed.** Every change works through a system that was there; nothing is reset and nothing is given.

| Seen in the long run | Cause | Change |
|---|---|---|
| A small world stood still: 24 to 99 people for 220 years, no war | Three crews of pirates plundered the same villages of a dozen families every year; each time the bravest stood up and died. | `Pirates.worth`: a coast picked bare, or a hamlet, is worth little (half of it is forgotten in three years). `hope`: who has buried the brave of the last raids hides instead. `max`: no more crews than the coasts can feed. |
| Friends for ever: every pair of old neighbours at 100 of 100 | Ten good reasons were simply added up | `Relations.run`: goodwill beyond 40 counts little more than half. `weigh`: two strong peoples in one country, without a common enemy, grow wary of each other year by year ("rival"). `War.motive` knows of rivals and of too little land. |
| Cultures shrank to two or three for ever | A people only became a culture of its own when it differed from every other of the same culture, which cannot happen where twenty live by one | `Ethnos.step`: it must differ from most; those near it who live as it does go with it |
| The chronicle was full of bands that moved camp, and of one treaty after the other | Each was an event | `Historian.run`: moves of one people, or agreements, help and oaths between the same two, within four years are one event with parts. No line is lost. Tents on an old hearth are no "return" any more |
| People starved and died of thirst with food in the store at home: 40 to 70 of thirst and up to a hundred of hunger in five years in crowded worlds, always at the same few spots | (1) Whoever crossed the ground of a walled town was sent to its gate; outside, the way home led through the town again, and so round and round. In one world 81 and 129 strangers walked in circles in two towns. (2) They went to the gate in a straight line, into the foot of a cliff | `Fort.via`/`round`: strangers go round the walls or straight through on their planned road; who is once out by the gate is not led back to it (`Folk.move` notes it); a gate on the far side is no detour round the town. `Folk.set` plans the way to the gate, and beyond it, with `Way`; `Way.find` checks that a way found from near by is open from here |
| Pirates were the first cause of death in small worlds (178 of about 800) | The defenders of a village stood until the last of them was dead, and those who ran were cut down | `Pirates.yield`: who is badly cut gets away, and when a third of them is down the rest run for the woods and leave the stores to the crew; nobody goes after them. `max`: no new crew where hardly anybody lives |
| Then, with nothing in its way, a small world filled from 390 to 1580 people in fifty years | Only hunger held the numbers | `src/sim/landfull.js`: what the country within a day's walk can carry, by what grows there and the tools of the age. Above 60 in 100 the young marry later and have fewer children. It also makes peoples look at the land of others (`Relations`) |
| 31 faiths for 30 peoples; none ever outlived its founders | A people that had left its elders got a faith of its own within about three years | `Faith.apart`: a few in a hundred years where both live near and in peace, more where they are far or enemies. Two faiths of one name are told apart by the place |
| A realm whose last subjects had died out ended "without a cause" | Their end was not linked | `Courses.links` |
| Famines that lasted 136 years, and after a dozen of them no new famine was ever recorded | A people that died out or left while it went hungry left its famine open, and only twelve can be open at a time | `WorldEvents.famine` ends the hunger of a people that is no more. Found by the new seals of the HUD |
| `Recall.mind` failed on an event whose cause had no file; a drawing failed after opening a world whose animals kept the name of an old strip | | mended |
| In the fifth century of a small world 2860 people lived where 640 can be fed, and one in four had a roof | Six faults one on the other: `Housing` and `Historian` kept their notes under the same name, so the search for a building place began again for ever; people "blessed with children" bore children whatever the land said, and most of their children inherited it; saplings were trodden down; streets nobody had built yet kept ground free; old houses were pulled down where the new one did not fit | `src/sim/roofs.js`, `src/sim/minds.js`, `src/sim/streets.js`, `src/sim/housing.js`: births follow ground and roofs, homes come first where the ground is full, young trees are planted, an old house only makes way for one that fits. Six in ten to three in four now have a roof in worlds of that age |
| 31 to 61 deaths of thirst in five years, whole villages, beside the water | A beast or a giant that stayed near kept everybody running, and nobody stopped to drink; small children were sent to a well thirteen steps away past the brook | `roofs.js`: whoever is near death for want of water drinks, whatever frightens them. `Folk.drinkUp`: the nearer water is taken. The same country played again for 14 years: none died of thirst |
| No pirates any more after the second century of a small world | A crew wanted a shore 24 steps from every village, and there was none left | `Pirates.site`: with less solitude, step by step, or a rock close in |
| 1500 loads of straw in one town | It never rotted | `Roofs.rot` |
| "None of their blood live" under houses with many living heirs | Only the founder's own descendants counted, and after centuries the founder's record is gone | `Figures.bloodOf`: all who come from anyone who ruled in the name of the house |
| After four centuries the chronicle knew no sickness, treaty or quarrel of the last years | The shelf of 5000 entries was full of files of finished works (2140 of 4400), and the newest light entries were the first to go | `Chronicle.thin` in `historian.js`: of one kind of thing only the weightiest 250 of the middling class stay once older than eight years, and what the living remember stays. Great events are never let go before light ones; what is let go is counted in `Tally` |

**What came of it.** Small world (112, seed 3): years 186 to 1006, the last 166 with everything above. People 593 to 959, 18 to 25 peoples, the largest never over 24 in 100 and never on top longer than 75 years, nine different ones on top, 60 wars, 141 peoples gone, memory 142 to 236 MB (once 366).
Middle world (160, seed 5): years 186 to 461. People from 1491 to 2013, then 1781 to 1926; 32 to 48 peoples, the largest at most 14 in 100, on top for 90 years at most.
`tests/scenarios.js` in the small world at 781 and at 961 years: 15 of 15.

| Also | |
|---|---|
| The save of an old world grew from 25 to 58 MB in 180 years | `Remains` in `lifecycle.js`: ten years after its end the tools of a people (market, land register, plans) are put away and its diary keeps 90 lines. 58 to 47 MB; 388 pages of the Almanac letter for letter the same |

**Limits.** Deaths of cold grow in the middle world (295 to 623 in fifty years): not everyone has a roof. Thirst is rarer, not gone. Wars are rare in small old worlds. Palaces and noble houses find no ground on crowded narrow coasts. Two to four cultures are left after centuries.

**The wording (third edition).** `src/content/scripture_verse.js` holds the lines in use. The older ones stay in `scripture_content.js` and `scripture_more.js`, and `SCR_V2` keeps them at hand: `src/sim/scripture_retone.js` lays every stored verse of an older Book against them, reads out what stood in the holes and fills the new line of the same kind. Events, times and links of a verse are not touched, and a verse that no line knows stays as it is. When a line is added, its holes must be ones the older line of the same kind has.

**What the Book thinks of it.** `Scripture.gloss()` reads each new verse once: `know()` (scripture_retone.js) finds of what kind it is and what stands in its holes, and `weigh()` may give it a line of `SCR_SAY` that stays with it for good (`v.q`). First it is asked whether the verse answers an earlier one (`SCR_ECHO`, `told()`): that is said only if the earlier verse really stands in the Book, with the same name in the same part. Never two lines beside each other, none where the verse already speaks for itself, and no line returns before 45 others. A comment never adds an event; it is shown in a browner ink so that what happened and what is thought of it can be told apart. Books of older worlds receive theirs when they are opened.

**The wider canon.** `tools/scripture/canon.txt` holds the names a chapter is opened in, the forms, the letters and the verses for the ends of the Parts, English and Turkish side by side; `python3 tools/scripture/canon.py` makes `scripture_canon.js` and `z_canon.txt` of it. `Scripture.plan()` goes through the Book once and gives each chapter the name that was not said for the longest and, in turn, a form, an address or a letter; no form is told more than twice and never again before sixty chapters have gone by. It looks only at what stands before a chapter, so a Book that grows keeps its pages. `soil()` tells whether a chapter is of the east or of the desert; `breath()` varies how a verse begins when it is shown, the stored verse stays as it is.

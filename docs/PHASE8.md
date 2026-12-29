# Phase 8: society, institutions, everyday life

The plan for the whole phase, what it builds on, and what has been done. One part at a time, each tested before the next. Where it says "extends", nothing new is built beside what exists.

## Where history ends
The peoples of a new world go no further than the Medieval age. `Tech.cap(t)` is 4 unless the world law "Ages after the Middle Ages" (`laws.later`) is on; then the later ages that the game already had open again. Nothing of them has been removed. An older save in which a people has gone further switches the law on by itself and goes on.
The four periods of the plan are the existing ages 1 to 4; `Ages.period` names the steps between them.

## What there was already (the map of what depends on what)
| Part of the plan | Exists | What Phase 8 does |
|---|---|---|
| Classes, land, income (8.1) | households with wealth and heirs (`urban.js`), noble houses (`nobles.js`), offices and factions (`statecraft.js`), wages and prices (`market.js`), soldiers' pay (`military.js`), the unfree (`slavers.js`) | **done**: `society.js` ties them into orders, groups, land, rank and grievances |
| Mobility, inequality, unrest (8.2) | gini per people (`urban.js`, `census.js`), risings and coups (`intrigue.js`, `statecraft.js`) | reads groups, grievances and `p.clT`; adds the ways up and down, protest and reform |
| Government, laws, institutions (8.3) | twelve kinds of rule and their laws (`polity.js`, `realms.js`), edicts, right to rule and corruption (`justrule.js`) | gives institutions people, places, money and upkeep |
| Education (8.4) | letters, books, libraries (`letters.js`), masters and guilds (`town.js`), teaching of a craft (`people.js`) | ways of learning, literacy, what is kept and lost |
| Culture (8.5) | cultures and their values (`ethnos.js`), what peoples give each other (`exchange.js`), feasts, music, burial (`culture.js`, `leisure.js`) | customs that are kept, changed and forgotten |
| Urban life (8.6) | filth, middens, watch, wash-houses, wells, inns (`urban.js`, `services.js`, `town.js`) | reach, staff, upkeep of each service |
| Crime and justice (8.7) | crimes, trials, gaol (`intrigue.js`), outlaws (`outlaws.js`) | causes from want and standing, courts, sentences |
| Health (8.8) | sicknesses, quarantine, healers (`plague` code, `urban.js`) | infirmaries and what they change |
| Families (8.9) | households, clans, marriages, heirs (`urban.js`, `people.js`), ruling houses (`royals.js`) | family standing over generations, no second family system |
| Screens (8.10) | the almanac | twelve screens, one style |

Reads from: Econ (stores, roles), Market (prices, wage), Polity (rule, laws, taxes, treasury), War, Routes, Ethnos, Faith. Is read by: Urban.households (income), Statecraft (power and opinion of the factions), Folk (who eats first, dress), the almanac.

## 8.1 The order of society (`src/sim/society.js`, `src/ui/society_ui.js`)
- **Eight orders** (`SOC_ORDER`): a band of kin, a tribe of clans, the herding clans, lords and estates, the order of the temple, a town of citizens, the rule of arms, the great houses of the desert. `Society.fit` finds the order from the rule, the age, herds against fields, and noble houses. In each the same group stands differently, has another share of the harvest, another turn at the store, and some groups do not exist.
- **Sixteen groups** (`SOC_CLASS`): ruling house, nobles, landowners, elders, officials, the altar, scholars, merchants, soldiers, craftspeople, free farmers, peasants, labourers, kinfolk, dependants, the unfree. A person belongs to one by what they do and own (`Society.raw`), never by a table of shares: a merchant is someone who has made two trade journeys, a landowner someone whose household holds more fields than it can till.
- **Land**: once families hold fields (the law, or the third age) each field belongs to a household (`b.ld`). Under lords the first go to the seat and the great. A household in need sells to one with plenty.
- **Income** (`Society.worth`, `gain`): from the last harvests, the price of tools and cloth against bread, the wage, the trade of the year, the safety of the roads, the faith's strength, and for officials and scholars the treasury, which is really emptied by it. It replaces the fixed table in `Urban.households`; that table stays and works when `Society.off` is set.
- **Rank at the store** (`Society.eats`): when less than about a day of food is left, the low wait and look for something elsewhere. Nobody whose life is in danger, and no child, is sent away. Bands and clans share.
- **Wants and grievances** (`SOC_WANT`): each group needs other things, all measured in the world. What is missing for long becomes a slow grievance with its reason, lowers what the factions think of the ruler (`Statecraft.op`) and, rarely, is told in the chronicle. No rising follows from it yet: that is 8.2.
- **Influence**: standing, number and wealth; four tenths of a faction's power (`Statecraft.power`).
- **Households** keep a number (`hh.id`, `p.hid`): a family whose house is rebuilt or lost keeps what it had, a young couple gets something from the parents.
- **Dress**: from the third age on merchants, nobles, officials and scholars wear the clothes of their standing, where such pictures exist (men and women differ in how many there are). The desert and those under arms have their own.
- **Screens**: "Ranks of society" in the almanac, the view "Orders of society", lines for a person, a field, a house and a people.

### A roof for everyone (`src/sim/housing.js`)
Found while testing: in grown villages up to half of the people had no roof, because every random place near the fire was taken. Now the ground is searched in order, further out; where there is none left, the houses that stand are enlarged (a room, a floor) for timber, stone or thatch.

### Cost
One people a day, spread over the day (`Turns`). See `tests/society.js s` and `o` for the times.

### Limits
- Groups do not live in quarters of their own; that comes with 8.6.
- Children take the group of their house and may change it when they are grown.
- A household's field may lie some way from its house.
- On small, very full worlds there is no ground for new houses, and part of the people stays without a roof.

### Tests
`node tests/society.js a|b|c` (rules on a set village), `s` (years of a free world), `o` (an older save), `u` (the screens).

## 8.2 Rise, fall and unrest (`src/sim/mobility.js`, `src/ui/mobility_ui.js`)
- **Houses rise and fall** (`Mobility.books`): what a house owns, against what a house needs, puts it in one of five bands (needy, modest, sound, well-off, great). It changes band only when it has stayed there for half a year, and the reason is kept: the land, the craft, a harvest, an office, an inheritance, a marriage, service in arms; or hunger, lean years, a death, the war, taxes, a lost field, a debt.
- **Birth** (`p.brn`): what the parents were. Compared with what a grown person is now it gives how many rose and how many came down. How much birth counts (`Mobility.shut`) follows the order of society: little in a clan or a town of burghers, much under lords. It weighs on who marries whom and on who gets an office.
- **Inheritance**: shared among the grown children, or kept whole for the first where the law of the firstborn holds.
- **Debt and service**: a needy house borrows from a great one. It pays back when it can, loses its field when it cannot, and may have to work the debt off.
- **Workshops**: a master with savings opens one and hires journeymen; what they earn is shared.
- **Land and titles**: a tried soldier may be given a field. A great house that has served, or that has been great for long, becomes a noble house (`t.mob.N`), and stops being one when it dies out or comes down. The desert peoples keep their own nobles.
- **Unrest** (`Unrest`, `t.mob.U`): the grievances of 8.1 become heat. It counts how much is missing and for how long, how many people it is, how unequal the people is; a loved or just ruler, fear, a war or a reform cool it. There is no chance roll that makes a rising from a number of poor houses.
  1. *Petition*: one of them walks to the ruler. The answer depends on the ruler, the treasury and the store.
  2. *Protest*: refused, or without bread, they lay down work and stand before the door. The ruler gives way, waits, or sends soldiers.
  3. *Revolt*: only after refusals or blood, and more than a year and a half. It is fought by the people who are there. Won, it brings a reform or another ruler; lost, there are sentences and fear.
- **Reforms** (`MOB_REFORM`) do something each time: bread from the store, a tax struck down, fields handed out, a smaller share for the lord, a wage, timber for roofs, a voice in the council, pay for soldiers, peace.
- It takes the place of the "common folk" branch of `Statecraft.factionAct`; that code stays and works when `Mobility.off` is set.
- **Screens**: "Rise & fall" and "Unrest & reform" in the almanac, the views "Unrest" and "Inequality", lines for a person and a people.

### Limits
- A protest is told, listed and walked by real people, but has no pictures of its own (banners, tools in hand); that is left for 8.10.
- Only one group of a people is at the head of the unrest at a time.
- In small worlds with few houses to a people the share of the richest tenth is one house.

### Tests
`node tests/mobility.js a|b|c` (rules on a set village), `s` (years of a free world or an older save, `Y=` how many), `u` (the screens, `VW=` width).

## 8.3 Institutions and the law (`src/sim/institutions.js`, `src/ui/institutions_ui.js`)
Rulers, council offices, laws, decrees and trials were there. What was missing is the arm between a law and the people.
- **Institutions** (`INST`, `t.inst.k`): the ruler's court, the council, courts of justice, the tax office, the altar, the guild council, the army office, the public granary, the town wardens. Each appears when there is a reason for it (age, rule, size, soldiers, guilds, a granary) and goes when the reason is gone.
- **What they need**: people (`p.post`, real persons, at most about one in eleven), pay from the treasury (through `S.pk` of 8.1, so officials really earn it), upkeep, and a house. How well one works (`v`, 0 to 1) follows from these, from writing, from corruption and from a foreign ruler. Without pay people give up the post. The screen names what is missing. Lords, elders and priests judge without pay.
- **What they do**: tax office – how much of the taxes arrives, and the new taxes on houses; courts – how far laws reach, how fast crime fades, suits, whether a small theft is ever judged; court – how the seat is respected; council – a ruler hears petitions sooner; wardens – dirt and building; granary – sets food aside above about three days' need and opens when less than a day and a half is left; altar – gives from the well-off houses to the poorest; army office – discipline.
- **Where the law comes from** (`LEGAL`): custom, the assembly of the clans, lords, crown, altar, town, arms, wells. It decides who judges, how sentences weigh (`Institutions.pun` in `Intrigue.sentence`), how far a judge leans to the one who stands higher, which laws are liked, whether the groups must agree, and how much of the taxes stays with the great. A land of lords becomes one law of the crown when the ruler's arm grows long (`t.inst.cen`), and falls back.
- **Sixteen more laws** in ten fields, each with a real effect: hearth tax, tax by wealth, no interest, no service for debt, fields stay in the family, common land, a fixed owner's share, true weights, an eye for an eye, make good the harm, peace of the night, one altar, each to their own god, bread for the poor, offices by ability, every child a share. The older `farm`, `hunt` and `guard` effects of laws, which nothing read, now work. Laws that shut each other out cannot stand together; a law can be replaced by its opposite or struck down when too many suffer from it.
- **Suits**: an overdue debt, the rent after a bad harvest, a quarrel among heirs. Three people meet on the open place; the matter, the law, the judge's nature, standing and bribes decide; coin, fields and debts really change hands. Weak courts leave matters lying.
- **Work that can be seen**: people in service go to their house or walk from door to door for the taxes.
- **Screens**: "Institutions" and "Laws & justice" in the almanac, the view "Whose law", lines for a person, a house and a people.

### Limits
- Criminal trials are still judged at once, as before; investigation, arrest and longer trials come with 8.7.
- There are no new buildings: institutions use halls, granaries, shrines, barracks and the ruler's house. On full worlds many courts have no hall.
- Judges, tax collectors and wardens wear the clothes of their standing; they have no pictures of their own.

### Tests
`node tests/institutions.js a|b|c` (rules on a set village, older and damaged data), `s` (years of a world), `u` (the screens).

## 8.4 Learning (`src/sim/learning.js`, `src/ui/learning_ui.js`)
What a people knows (`t.knows`), books, libraries, guilds and novices were there. What was missing is how anything gets from one head into the next.
- **Reading** (`p.ltr`, 0 to 1): nobody is born with it. In older saves it is estimated once from what a person does.
- **Ways to learn** (`p.lrnBy`): at home (children slowly take after the hands of their parents, and get letters if a parent reads); with a master (from eleven to about eighteen, own children first, for others the house pays); at the altar; with a scribe; at a school; at a university. A master takes one or two.
- **School** is one more institution of 8.3: a teacher who reads, pay, a house. It costs the family; poor houses send almost no one, unless the law "A school for every child" pays.
- **Practice**: craftspeople get better at their work every day. Before, nobody's craft ever grew.
- **Learned people** (`p.fld`: law, building, healing, trade, war, letters, number) change something each: offices, building speed, healing, trade, drill, books, discovery. Offices go to those who can read.
- **What is forgotten** (`LRN_ART`): an art nobody has practised for years is lost, unless a book describes it. Keepers of the altar copy books; copies survive the burning of a library.
- **Abroad**: a well-off young person may walk to a people with a school or university, stays one or two years and comes home with something. Reading envoys and traders bring a little as well.
- Children sit at lessons in the morning, apprentices work beside their masters.
- **Screens**: "Education & literacy", the view "Who can read", lines for a person and a people.
- Names: the language generator no longer makes words that are insults in real languages; such names in older saves are replaced.

### Tests
`node tests/learning.js a|b|c`, `s`, `u`. Ten years of an older world with and without it: same population, food and speed; literacy goes from about 16% to 22%, nine arts lost among 60 peoples.

## 8.5 Traditions and arts (`src/sim/traditions.js`)
Peoples keep customs (`TRAD`, 16 of them: guests, weddings, names, feasts, work, dress). A custom begins because of something that happened (trade, war, deaths, a neighbour's example), grows while it is used, fades when it is not, and does something: weddings move coin between houses, guest right makes strangers welcome. Artists make works; a golden age needs years of food, peace, artists and a rich patron, and ends when these end. Screen "Traditions & arts".

## 8.6 Services of the towns (`src/sim/civic.js`)
Eleven services with reach, room and upkeep, counted from the buildings that stand: water, refuse, baths, healing, market, watch, lessons, office, inn... A house far from a well has no water. Unpaid services shrink. New buildings: fountain, drain, infirmary, guard post. The infirmary has staff; the sick go there. Screen "Services of the towns", view "Well served".

## 8.7 Crime and the way back (`src/sim/order.js`)
Pressure to crime comes from want, hunger, idleness, the gap, a weak seat, war, crowding, missing guards. Burglary, fraud, smuggling, poaching, assault, extortion are planned and done by people with reasons, seen by others, investigated, and tried or never solved. Those sentenced can come back after years. Rings form where nobody guards. An old fault was fixed on the way: the chance to escape from a gaol was not a number, so nobody ever escaped. Screen "Crime & safety", view "Safety".

## 8.8 Public health (`src/sim/health.js`)
Fevers and plagues stay where they were (people.js, plague.js). Eight sides of a place (food, variety, water, cleanliness, roofs, room, care, the place itself) make them likelier or rarer and decide how many small children live. Knowledge of healing grows at sick beds and is forgotten; who lived through a plague knows a remedy: fewer die, never none. The dead are counted by cause and age. Screen "Public health", view "Health".

## 8.9 Families (`src/sim/lines.js`)
No second family system: a thread (`p.lin`) through the parents, clans and households that were there. A name is earned by deeds and lost before the court, and counts at weddings and for offices; children know something of the family's trade; a rich branch helps the poor one; whoever left makes the others follow. Rise, fall and end are told. Screen "Families".

## 8.10 Life together (`src/sim/community.js`, `src/ui/community_ui.js`)
- **Togetherness** from what is shared and what divides. It lowers crime and decides who comes to common work (lanes, roofs, wells, bread for the poor). Disputes with a real cause are heard on the square. Celebrations need a reason.
- **To be seen**: people arguing, listening, working together; refuse beside houses where the filth is high; flowers where houses live well.
- **Screens**: "Society at a glance" (all twelve sides with a way to each page), "Life together", "Society through time" (one row a year per people, and the notes of all modules), view "Togetherness".

### Tests of 8.5–8.10
`node tests/traditions.js|civic.js|order.js|health.js|lines.js|community.js a|c|u [seed] [save]` (`tests/kit.js` is their common frame).

# The balance of the wild and the hunt

## The balance of the wild (`src/sim/wildlife.js`)
```
   Before: rabbits, hares and hedgehogs filled half the world within two years and died of old age, while deer and bison, whose bulls
   seldom found a cow in the few days of the rut, grew fewer every year. Now
     room       each kind has its share of the land (room): small game little more than it began with, big game twice that, and the
                small hunters (foxes, badgers) as much as there is small game to feed them - they follow their prey up and down
     crowding   as a warren fills, fewer does take, and litters are smaller; where it is overfull a sickness goes round
     courtship  in the season of rut a bull and a cow that share the same ground find each other, also while nobody is watching
     spreading  young ones leave a crowded ground and look for one where none of their kind lives, also close to the fields; a land cut
                off by water gets its small game back over the ice or on driftwood, a few at a time
     young      hares and rabbits have litters they can feed
   No animal is taken away or put there by this: they are born, eaten, fall sick and die like all the others.
```

## The hunt of people (`src/sim/chase.js`)
```
   Until now each hunter went after the nearest animal alone: it smelled him coming and was gone. Now big game is hunted together.
     choice     in the morning the best hunter weighs what grazes round the settlement: how much meat, how many together, how far, how
                dangerous; a herd with only a few heads left is spared as long as there is bread
     muster     the party meets at the edge of the houses (two for deer, four for bison), each with his part: the leader, those who
                lie in wait, those who drive
     approach   in file behind the leader, to the side the wind blows to, so that nothing smells them (the wind is the sky's own)
     places     those who wait creep to a few steps before the herd and lie down; the drivers go far round it to the other side
     drive      at the leader's sign the drivers run and shout, the herd breaks away from them, past the spears of the others
     trail      a wounded animal is followed along its blood by all of them; the meat is carried home together
     snares     hares and rabbits are not run down but caught: loops on their paths, looked after every day by hunters and the young
   Every animal is a real one, every throw is a throw (people.js), and what is learned stays with those who were there.
```

## Counted
A new world (192 cells, seeds 5 and 9, 16 years), before and after:
- rabbits: 102 to 252 within a year before; now 35 to 66 after the first two years, at most 101
- bison 36 to 16 before, now 33 to 24 and 27 to 19; deer 58 to 17 before, now 56 to 38 and 34 to 38
- no kind died out in either world
- hunts in company: none before; now 19 in 16 years with 6 to 8 successful (32 to 42%), later runs of 8 years 11 of 24

Page: Almanac, `The wild & the hunt` (`src/ui/hunt_ui.js`). Tests: `tests/hunt.js`.

## The first animals (`src/sim/spread.js`)
A new world begins with 1000 wild animals (times the setting for life). Before it was about 600, thrown at random: in the world 11 (864 cells) the largest
land had no wolf. Now every land that hangs together is looked at by itself: each kind has a group with male and female
wherever it has ground of its own (8 cells for small game, 18 to 60 for the larger ones), the rest is shared out by the size of that ground, groups of one
kind begin as far apart as they can, and all are in their prime. A kind that vanished from a land it was founded on, but lives elsewhere, finds the
way back in time (twice a year, a fifth of what is missing). What is gone from the whole world stays gone. The desert keeps its own: no camels without sand.

Counted: 864 continents 1000 animals, all kinds on six of six large lands; 432 islands 1000 animals, 356 groups on 18 lands. After ten years 1310 animals
there, 244 of the 356 groups still or again on their lands; 192 cells after 14 years about 1000 (before about 500). 864 continents after five years 1412 animals,
146 of 165 groups. Rabbits 125 to 64. The picture behind the
menu keeps the old, smaller number (`opt.calm`). Worlds that were saved before are as they were. Test: `tests/spread.js`.

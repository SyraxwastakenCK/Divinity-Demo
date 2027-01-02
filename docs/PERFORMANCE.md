# Speed

Measured in the container (4 cores, software rendering, no graphics card), so only the comparison counts. No phone was tried.
World: a save with 4377 people, 111 peoples, 288 x 288, year 201, at normal speed; 800 steps, each build measured twice (`tools/perf/spike.js`).

| time of the simulation per picture (ms) | before | after |
|---|---|---|
| mean | 9.6 | 5.5 |
| the slowest 5 in 100 | 37 | 15 |
| the slowest 1 in 100 | 107 | 31 |
| longest | 458 | 130 |

Repainting the ground with its roads over a large town (`tools/perf/over.js`): longest stop about 1050 -> 440 ms. In 20 s of play 55 to 63 pictures before, 73 after; drawing in software dominates there.

## What was done
- `Person`, `Tribe`, `Edifice` are classes that declare all their fields: people and peoples used to be slow dictionary objects.
- Peoples hold their councils in turn. In a saved world up to 81 of them were due in the same moment, for ever after.
- People think in fifths, one fifth per picture; people far out of view move in coarser steps.
- `Turns` (`src/core/registry.js`): the work done for every people a few times a day (households, mines, holy ground, ships, nobles, army, faith) is spread over the hours.
- Looking for the site of a palace tries one size at a time.
- The ground is repainted only for changes in or near the picture; a town's road network that has to be painted anew may wait for the next picture.
- After fast forward only what is in view is painted at once, the rest when the view comes to it.
- Asking whether a building has a picture no longer creates the picture.

Fast forward: with the class change alone the world came out bit for bit the same. The later changes alter the order of things, so a world runs on differently from before, by the same rules.

## Tests that depend on chance
`command.js e`, `siege.js c`, `streets.js b`, `royals.js a`, `military.js a`, `envoy.js`, `appease.js a` (each failed at times in the build before phase 7 as well, or passed when run again), `holy.js a`, `shipyards.js a`, `navy.js a`, `dark.js` and `desertfolk.js` fail now and then, in the build before as well: holy a 8 of 20 before, 6 of 20 after; shipyards 3 of 11 in both.
`saga_view.js e` with the largest save fails in both: a minute there holds only one shot of the camera.

## Still slow
- Opening a large old world (several seconds) and the first two steps after it.
- Painting the ground after a change of light or in a large town; the many trees and buildings of a picture.

## Long stops (after phase 9)
Normal play at speed 3 for 45 seconds of the world, each step of the simulation timed by itself (`tools/perf/steps.js`, one desktop core, nothing else running). Before = the version with phase 8, after = with phase 9, the new ecosystem and the new hunting in it.

| | before | after |
|---|---|---|
| 86 peoples, 3600 people: longest step | 714 ms | 80 ms |
| the same: mean step | 10.6 ms | 10.8 ms |
| 45 peoples, 1450 people: longest step | 66 ms | 25 ms |
| the same: mean step | 5.5 ms | 5.9 ms |
| fast forward, 3600 people, one year | 33.8 s | 33.3 s |

What stopped the picture was that all peoples thought about war, envoys, markets, the land and the moods of everybody in one and the same step. Now one people after the other does it (`Turns.each`, `Turns.go`), and the land is read a part at a step (`Strategic.sweep`). Fast forward and the tests still do it in one go. The mean step is a little longer because more goes on in it; it has not been made shorter. The time a picture takes to draw is unchanged (measured with software drawing only).

## Short stops while playing (after the settling by the sea)
The average picture was quick, but now and then one took five to ten times as long: a stop the eye sees. `tools/perf/stalls.js` plays the
game's own `frame()` picture by picture (1/30 s each, speed 3) under the profiler and takes the slow pictures apart.
`SIM=1` leaves the drawing out, `NOINK=1` keeps our own drawing code but not the painting itself.

What stopped the picture, and what was done (`Slices` in `src/core/registry.js` runs a long reckoning a few milliseconds in each picture,
while the old result still serves; in tests and when time is wound forward it runs at once, with the same result):

| cause | before | now |
|---|---|---|
| paths between houses (`Trails.net`, and painting them) | in one go when a town changed | 2 ms a picture (5 when there is no path to show yet), and the reckoning itself about twice as fast |
| ways to water for animals and people (`Eco.wd`, `hwd`) | in one go | 1.5 ms a picture |
| natural places of value (`Strategic.sweep`) | up to 200 ms in one go | 1.5 ms a picture, breaks in every long loop |
| rivers that dry up or run again (`Env.waterField`) | about 90 ms | 1.5 ms a picture |
| borders on the map (`Polity.paint`) | about 50 ms once a day | a few squares a picture |
| new pieces of ground when the view moves | a whole piece at a time | row by row inside the same 5 ms |
| opinions of other peoples, wishes for war | many peoples at once | up to 24 parts; 16 neighbours at a time |
| thinking of the animals (`Eco.step`) | all of them in one picture out of two or three | a fifth in each picture, as people already were |
| walking out of sight (`Eco.act`, `Folk.act`) | everybody in the same picture | each in a picture of their own |

All sliced work together may take 4.5 ms of one picture (`Slices.CAP`), so that they do not pile up in the same picture.

`tools/perf/pair.js` opens the same world in two builds and lets them play in turn (25 pictures each, same chance), so a busy computer slows
both alike. 1470 pictures, speed 3, phone mode, no drawing, on a desktop machine (not a phone), old -> new, in ms:

| world | half | slowest 1 in 20 | slowest 1 in 100 | longest | pictures over 80 ms |
|---|---|---|---|---|---|
| w77 | 9.4 -> 16.1 | 51.9 -> 39.5 | 101.2 -> 62.3 | 299 -> 118 | 25 -> 5 |
| cent3 | 12.7 -> 14.3 | 34.0 -> 34.3 | 58.6 -> 47.6 | 95 -> 69 | 3 -> 0 |
| k2 (4377 people) | 22.4 -> 25.4 | 55.9 -> 59.1 | 85.3 -> 85.3 | 116 -> 162 | 18 -> 22 |

So the long stops are fewer in the first two worlds and no fewer in the most crowded one; the usual picture is a little dearer, because work that
used to come all at once is now in every picture (and the painting of paths, which used to be part of the drawing, is counted here).
With drawing (this computer has no graphics chip) the slowest 1 in 100 went 351 -> 301, 329 -> 320 and 569 -> 404 ms: a single run each, rough numbers.

The paths, the ways to water, the straits, the places of value and the rivers in drought are the same, number for number, as those of the old build;
animals age, hunger and thirst at the same rate.
What is left: the first picture after a world is opened, the browser clearing its memory (30-150 ms now and then), and big towns
where hundreds of small things each cost a little.

## Memory
Chromium with software drawing, a phone-sized window with the phone's settings, an old save with 86 peoples and about 4000 people, looked at from three distances (`tools/perf/mem.js`). An iPhone was not measured; there is only the comparison.

| | before | after |
|---|---|---|
| drawing surfaces (cannot be thrown away by the browser), after zooming out and in | 547 MB | 257 MB |
| the page as a whole | 2380 MB | 1870 MB |
| the page on a desktop, small new world | 1359 MB | 1149 MB |

The page as a whole contains about 500 MB of decoded pictures which the browser gives back when memory runs short.

That last sentence is true for Chromium only. Safari keeps a decoded picture for as long as the picture object lives. Measured in WebKit (the engine of the iPhone browser, on a computer, software drawing), the same two old saves with the White Stag:

| | before | after |
|---|---|---|
| pictures standing open | 700–1100 MB | 30–60 MB |
| what the page itself asked for | 933 MB | 464 MB |

`src/core/lean.js` opens a picture when it comes into view and shuts it when it has not been seen for a while; `tests/memory.js` holds it to that. No measurement on a real iPhone exists.

### After the pirate update (crash on the phone)
No iPhone was measured. Measured in Chromium with the phone's settings and in WebKit on a computer; old build against new, same worlds.

| | before | after |
|---|---|---|
| the dragon's pictures (23 sheets, 286 MB at full size; they lay outside the counted store) | climbing: 47, 111, 148, 172 MB | 12–41 MB |
| drawing surfaces made while wandering for 36 s in a large world | 1932 MB | 293 MB |
| script memory after a full clean-up (WebKit log) | 724 MB | 564 MB |

`src/core/big.js` lends large arrays and work canvases instead of making them anew; the ground pictures keep their size while they are large enough; world-wide pictures exist only in the squares that hold something (`Sparse`). `tests/surfaces.js` holds the game to this.

### A crowded town of the medieval east (2 January)
Every person has clothes of their own colours, painted once for each posture and kept (`src/render/slave_looks.js` and the looks built on it). With 90 people in view the store was too small for all of them: pictures were painted, thrown away and painted again without end. Measured with `tools/perf/crowd.js` in the phone's mode on this computer, same town, 90 to 180 pictures of each scene (an iPhone was not measured):

| painting of clothes in each picture, ms | before: mean / worst | after: mean / worst |
|---|---|---|
| standing still, just arrived | 4.0 / 71 | 2.6 / 11 |
| standing still | 4.5 / 14 | 3.1 / 11 |
| nearer and farther | 4.9 / 40 | 2.1 / 4 |
| walking along | 3.5 / 13 | 3.1 / 7 |

All looks together have 3.5 ms in each picture; who cannot be painted in it wears the nearest picture that is there. Nobody is painted more than half a step softer than can be seen, unless the crowd is half as great again as the store. `Trees.sift` leaves out of the sorting and painting what lies well outside the screen (3750 of 5830 things remain); `tests/crowd.js` a compares the two pictures point for point, b holds the store to its limit.

### Halts in old worlds with many peoples (2 January)
`tools/perf/stalls.js` runs the game picture by picture and takes the slow ones apart. What it found in worlds of forty peoples, on this computer (an iPhone was not measured):

| | before | after |
|---|---|---|
| the strength of every people, asked a thousand times in one moment (`War.power`) | halts of 255 and 267 ms | 15 to 30 ms (`held.js`: the answer is kept for 1.5 seconds of the world, only while the pictures run) |
| painting what lies on the ground anew, a medieval town near by | 85 to 151 ms in one picture | 39 to 47 ms in each of four (`Ground.quarter`; the same picture, point for point, but for a dozen points on the seams) |
| looking for a place for a building | every building of the world for each of hundreds of places | those within reach of it (`Settle.about`) |
| what the peoples think of each other | the peoples in up to 8 parts | up to 16 parts |

`tests/quarters.js` holds the first three to the same outcome as before.

**Computers: the sheets of movements.** Each large sheet of pictures held the whole game up when it was first wanted: 205 to 516 ms for the eight largest here, because an `Image` that is
drawn smaller for the first time is opened on the spot. They are opened beside the game now and made smaller in steps (`Sheets.aside`): 15 to 60 ms (`tests/sheets.js`). Going from
village to village in an old world, the longest halts went from 1130, 1017, 811 ms to 689, 547, 472 ms. Phones had their own way already (`Sheets.lean`).


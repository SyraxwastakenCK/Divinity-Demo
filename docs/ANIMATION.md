# Movement

## People that move at their joints (`src/render/puppet.js`, `src/content/puppet_rig.js`, `tests/puppets.js`)

139 people are cut into head, trunk, upper and lower arms, thighs, shins and what they hold (`tools/puppet`: `joints.txt` holds the joints read off each picture, `cut.py` cuts, `pack.py` writes `dist/assets_27.js` and the rig). `Puppet.pose` gives every joint an angle from what the simulation says the person is doing; `Puppet.draw` lays the parts down.

- **Feet**: a round of the walk is as long as the ground covered, so the standing foot does not slide (measured ratio 1.00). Long robes take short, quick steps. No legs turn faster than 2.1 (walk) or 2.9 (run) rounds a second, so at fast game speeds they do slide.
- **Blows** land within .25 s of `p.lunge`: slash, stab, hammer, thrust, pole, punch, throw; bow, longbow and crossbow are drawn and loosed.
- **Death and sleep**: ordinary people fall and lie there about a day; sleepers lie down and get up. Those taken by a god, fire, the sea and the like leave no body.
- **Drawn sets**: the tribes and the desert tribe keep their drawn pictures for sleep, sitting and rites. The complete sets (royal, slaves, desert folk and soldiers, pirates) keep all of theirs, but their step now follows the ground; it used to be 1.35 to 2.9 times too slow.
- **Phones**: a picture not yet opened is replaced by the jointed person (before, the person was missing for some frames). Below 46 device pixels a person is one small picture out of 12 moments of the step (`far`), as cheap as before. Near, a person costs 11 pictures instead of 3: two to three times the old time in the software canvas; not measured on a real phone.

### Second round
- Every one of the 139 was looked at large, standing, walking, running, striking, kneeling and gathering, and the cuts mended: gaps at the waist of robes, floor-length gowns, sticks that went underground, feet of those who kneel, specks, torn bows, sleeves that went with the body.
- A staff is set down with the far leg and the hand slides along it; who kneels stands on one foot; blacksmiths, bakers and robed people have blows of their own (`hammerb`, `poleb`, `jab`).
- **From one doing to the next**: every change has its own time (`E.D`: a blow .14 s, a step .24, kneeling .7 ...). Before, a weapon could be 74 % of the body's height elsewhere in the next 1/60 s, because the second blow had another name than the first. `tests/puppets.js` 8 holds this down: at most 20 % in peace and 50 % in a blow; ten people measured, 2 to 17 % and 4 to 44 %.
- A swinging weapon leaves a faint trail (only when the person is taller than 60 pixels on the screen).

## From one drawn picture to the next (`src/render/between.js`, `src/content/between_art.js`, `tools/between/`)
The complete sets have 7 to 36 pictures a movement at 5 to 16 a second. Near pictures now go over into each other. Where the artist made a leap (333 places: from standing to the knee, from falling to lying) the body is moved, widened and lowered from the one to the other in .1 to .3 s, and the old picture stays whole until the new one is whole. No new pictures, no memory. Runners are left alone: their pictures change fast enough, and faces blurred. A person drawn so costs about twice as much (about .06 ms more here), at most 40 in a frame for the near pictures, nobody below 44 pixels.

## Desert soldiers of the middle ages (`src/render/desert_soldiers.js`, `tests/soldiers.js`)
Scouts and bowmen, spearmen, swordsmen and leaders, cut from the pictures that were sent (`tools/soldierart/`), with pictures in between; the cloth takes the colour of the people, muted to what a desert dyer could make. Only for desert peoples from the third age on, only for those who are on duty or at war. `dist/assets_19.js`.
Standing, walking, running, attack, second attack, shooting, defending, being hit, dying. Crossbowmen are shown with the bow.

## Smoother animals and people (`src/render/smooth.js`, `src/content/people_rig.js`, `tests/smooth.js`)
- Animals: pictures in between for the movements that had few; one movement passes into the next; legs keep step with the ground that is covered. `dist/assets_20.js`.
- People drawn as a single picture: walk, run and breath are worked out once from the picture itself (hips, knees, feet, or the sway of a robe). `dist/assets_21.js` holds those of the first ages.
- Both files are fetched when the first picture out of them is wanted. While one is not there the old drawing is used.

## The people of the east (`src/render/eastfolk_art.js`, `tools/eastfolk/`, `tests/eastfolk.js` b)
- **Poses far apart.** `between.py` holds the joints of every pose (crown, chin, neck, waist, arms, legs). They travel from the one pose to the next, each drawing is bent along with its bones, and at one moment the one drawing gives way to the other: never two half transparent bodies.
- **Films.** `sitdown` goes standing - kneeling - sitting, `liedown` standing - kneeling - lying (nobles and children: by way of sitting). `EastFolk.step` runs them forwards and backwards from place to place, also from the middle of the way. In `between.js` a set with `film` shows one picture at a time, moved.
- **Standing to walking and back.** `hx`, `hy` say where the head is in every picture; while one movement goes over into the other both are sheared so that the heads lie on each other. `st` is the step of a walk nearest to standing: that is where it begins.
- **Hair.** `hd` (x, y, angle, size in per cent) says where the head of a woman or girl of the villages is in every picture, made by `hair.py`. `EastLook.bake` takes the knot off beyond `EAST_HEAD.off` and `hair` paints long hair, braid and low bun from there. Men and boys: colour only.

## Limits
- Species coloured by the player keep the old drawing. The walk of knights and guards in long armour is a sway.
- The camel bending down to eat is the largest single change from one picture to the next.
- Ragged edges can still be seen on sleeves raised very high (woodcutter, miners, two farmers) and on the top of the front shin of who kneels, close up.
- Between two pictures that are far apart both can be seen for one or two sixtieths of a second.
- A long sword still swings round fast when a knight kneels down (17 % of the body's height in 1/60 s).

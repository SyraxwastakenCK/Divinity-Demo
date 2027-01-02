# Sirens, the sea and its rocks

## What she is
Up to three in a world (`src/sim/siren.js`), each with a mind of her own: the **hunter** lies in wait by the rocks where ships pass, the **guardian** keeps a part of the sea and lets go whoever turns round, the **curious** one comes near harbours at dusk, rarely does harm and has carried the drowning to the shore.

## The song
It is a force of the simulation, not a sound effect. What a sailor feels depends on the distance (17 cells and nearer), on wind and storm, and on the sailor: will, years at sea, trust in the crew, knowing the voice, a rite before the voyage, stopped ears, ropes. By degrees they listen, leave their work, stand at the rail, fight each other, climb over and leap. A ship whose hands listen is not sailed; if the captain is lost it steers for the voice, and between them stand the rocks.

Who comes back is not drawn by lot: it follows from how long they heard her, whether they saw her, how many they lost and how firm they are. Most who were close carry it for life: the song, the fear or the calling. Few come back whole.

## What the peoples make of it
`src/sim/siren_lore.js`, on top of the tales of `myth.js`. Each people holds the Voice to be something else (a goddess, the sender of fish, a messenger, death, a curse, a tale of sailors). Nobody has proof, and no page of a people says what is true; only the god sees the truth. Tales fade with the witnesses and wake again with a new night at sea; trading ships carry them on. Worship grows by itself out of belief, life by the sea and its dead: gifts before a voyage, an altar, a temple, a yearly night, a holy place and pilgrims. A ship lost in spite of the gifts does not end the belief. Fear leaves fewer hands for the sea and makes ships sail round some waters, which is felt in trade, fishing and exploration.

## The voice
`src/ui/siren_song.js`: made with Web Audio while it is heard. One number, from the distance of the listener and what happens on board, slides it from a faint tune over the song to something no human mouth makes. Pan, weather, fading; the music steps back a little.

## How she is drawn
The player's own sheets (`tools/sirenart`). The swimming, the singing and the idle pictures of the second set of sheets are used as they were drawn. In the other poses she wears the shell bodice cut out of those same sheets: `cover.py` bends it to the body point by point (tips, outer, lower and inner line of each shell, middle, hem; `PT`, `BEND`), gives it the light of the body beneath, a line of ink round it and its shadow on the skin; arms, hands and hair that are before it stay before it. `seq.py` makes the pictures between, `pack.py` the file `dist/assets_31.js`. Five colours for each of the three (`src/content/siren_hues.js`): skin, tail and hair, corals or fins have each their own, the shells and the sailor in her arms keep theirs. Which part is which stands in small maps beside the pictures (`regions.py`, `sirmap_*`); the game paints a strip once, when it is first drawn (`SirenArt.paint`).
Order of work: `cut.py`, `cut_later.py`, `cover.py` (with `MSK=1`), `regions.py`, `seq.py`, `REG=1 seq.py`, `pack.py`.

## The sea
`src/render/ocean.js` shades sea and lakes on the graphics card: shallows and depths, three layers of waves lit by the sun, breakers and foam along the coast and round every rock, white caps in a storm. Where the card cannot, `water.js` draws as before.
Where there is no graphics card and the processor plays one, the waves would take three pictures out of four (measured: 138 ms a picture before, 400 ms with them), so there `Water` draws the sea as before (`Ocean.soft`; `Ocean.keep=1` shows the new one all the same). `tests/sea.js`.

## Rocks
`src/sim/reefs.js`, pictures from the player's sheets (`tools/reefart`). Skerries, reefs with an opening, single rocks near the shore. They are really there: ships find their way round them, a storm can throw a ship on them, fish are plentiful. Older worlds get theirs when they are opened, away from every ship and pier.

## Tests
`node tests/siren.js a|b|c`

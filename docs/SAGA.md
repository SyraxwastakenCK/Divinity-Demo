# The narrator in the world

The voice of the opening speaks when something great, strange or new happens in a world.

| part | file |
|---|---|
| the lines (258 moments, 282 tellings) | `src/content/saga_lines.js` |
| when they are told, sound, caption, saving | `src/ui/saga.js` |
| the lines of the newer systems (slavery, kings, the sea, war): where they are called, whom the view follows | `src/ui/saga_more.js` |
| the lines of pirates and of alliances (22 moments, 24 tellings), of the dark crew and the bases (14 moments, 16 tellings) | `src/ui/saga_pirates.js` |
| the lines of the east (samurai, the king's sword, those who walk on roofs, walls, mansions: 21 moments, 26 tellings) | `src/ui/saga_east.js`; recorded in `dist/sounds_37.*` |
| murder in the dark (the cup, the knife, the hand behind it: 10 moments) | `src/ui/saga_hand.js`; recorded in `dist/sounds_37.*` |
| what the two beasts are, told to the god alone (6 lines) | `src/ui/myth_ui.js`, `src/sim/myth.js` |
| the lines of the holy beasts (White Stag, Night Wolf, Ember Eagle, Old Bear, a people's sacred beast, your own beast) | `src/ui/saga_holy.js` |
| the view that goes to what is told | `src/ui/saga_view.js` |
| recording the lines | `tools/cinema/saga.py` (with `narrate.py`, `voice2.py`: same synthetic voice) |
| the four short pieces of music | `tools/cinema/saga_music.py` (VSCO-2-CE, CC0) |
| the recordings | `dist/assets_11.js` and `dist/assets_18.js` (the lines from `slaver_first` on), and `dist/assets_23.js` (from `pir_first` on) and `dist/assets_26.js` (from `pir_dark` on; `window.SAGA_AUDIO`), each fetched when the first of its lines is to be told |
| tests | `node tests/saga.js [a|b|c]`, `node tests/saga_view.js [a|b|b1..b4|c|d|e save.json]`, `node tests/saga_holy.js`, `node tests/myth.js [a|b|c]`, `node tests/pirates.js h`, `node tests/pirates.js k` |

## How it decides
- Each moment has a greatness `p` (1..5). The greatest waiting one is told first; 5 needs 9 s of quiet before it, 4 needs 28 s, 3 needs 50 s, 2 needs 80 s.
  What has waited too long is let go. After a jump of many years only the three greatest are told.
- `once` moments (firsts) are told once in the life of a world; others rest for `y` years of the world and 150 s of real time.
- `Saga.told` is saved with the world. A world saved before the narrator is read through quietly (`adopt`), so old firsts are not told as new.
- Silent in the menu, during the opening, while a world is made, and when the page is hidden.
- Names are not spoken (every world makes its own); the caption shows them. Touching the caption leads to the place.
- Settings > Sound: *The narrator in the world* (every great moment, only the greatest, silent), *Narrator* (volume), *Subtitles*.

## The view goes there (`SagaView`)
- When a line with a place begins, the view flies to it (from higher up when it is far), the picture narrows, the panels step back, and the look is never quite still:
  slowly nearer, or farther where something large is to be seen (`WATCH_VIEW`), and with whoever moves there (`on()`; `SAGA_AT` for lines that come through the chronicle).
  After the words it stays a moment and flies home. A battle is stayed with for a while longer, not to the end of a long one.
- While one looks the world runs at 1x (up to 3x while two hosts still walk towards each other); the pace of before comes back afterwards, unless another was chosen meanwhile.
- It belongs to the player: any movement of the view gives it back at once, and *Back to where you were* leads home for 12 s. *Stay here*, *Go back*, Esc.
- It does not come while the time stands, something is painted, a creature or person is followed or led, a window is open, or a hand is on the map. Then there are only the words, and a tap on them goes there.
- Between two looks: 14 s for the greatest, 45 s and 90 s for the others, and longer after a long look.
- Settings > Sound > *The view goes to what is told*: every time, only for the greatest, never. With *Less motion* it is a short dark instead of a flight.
- A battle out of sight is reckoned in one moment. So that a great one is really fought before the eyes, a host about to go at a town waits a few hours for the view, once
  (`Command.storm` in `saga_more.js`), and does not pitch its camp a second time when it is looked at (`Command.rested`).
- `Saga.adopt2`: what an older world has already seen is not told as the first of its kind.

## Adding a moment
1. A line in `SAGA`. 2. A rule in `Saga.rules` (a sentence of the chronicle), an entry in `SAGA_WE` (an event of the world) or a `Saga.cue(...)`
where it happens. 3. Its mood in `SAGA_MOOD` (else: mystic). 4. The recording (see the head of `saga.py`). Without a recording the caption is still shown.

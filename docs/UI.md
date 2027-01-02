# The interface of Divinity

A storybook toybox on a god's table: things you hold are wood, things you read are parchment, the god's own things are
stone, and what is chosen or precious is gold. Nothing here is a picture of a control: every button does what it says.

## Design system

| Part | Where | What |
|---|---|---|
| Materials | `tools/ui_art.py` → `src/ui/theme_art.css` | seamless wood, parchment and stone; a carved frame with golden corners (nine-slice), a beam, a worn paper card. Painted by a script, so they can be made again. |
| Lettering | same file | **DivTitle** (Berkshire Swash) for names and headings only, **DivText** (Nunito 600/800) for everything that must be read quickly. Both under the Open Font Licence, `tools/fonts/`. |
| Pictures | `src/ui/art_icons.js` | 216 drawn pictures in one hand: brown outline, the same light from the upper left, one colour family per subject. `Art.icon(key)` draws one; each is put into the page once, when first needed. |
| Rules | `src/ui/theme.css` | laid over the older rules in `shell_head.html`, which still give the structure. Remove the `/*THEME*/` line of the shell and the old look is back. |
| What moves | `src/ui/theme.js` (`Look`) | tooltips, running numbers, foldable sections, inks for parchment, sparks. |

**Inks.** Each surface sets its own `--ink --ink2 --dim --faint --gold --good --bad --warn --sky`. Wood and stone carry ivory
ink, parchment carries brown ink, so a card of parchment on a wooden panel is right by itself. Colours that older code
wrote for a dark ground are deepened on parchment until they reach 4.6:1 (`Look.inks`).

**Palette.** ivory `#fdf1d3`, ink `#3b2614`, outline `#2a1508`, wood `#5a371f`, gold `#efb73f`, leaf `#6ea83c`, brick `#a83420`, sky `#3d7cb4`,
plum `#63418f`. Chart colours are a separate set, checked for colour blindness and for 3:1 on parchment (`CH_COL`).

**Kinds.** Every tab and every kind of power has two colours, `--c1` (light) and `--c2` (deep): Creation blue or leaf, Destruction
brick, Nature green, Miracles gold, Curses plum, Presence sky, Events orange, Laws grey.

## Building blocks to use again

* `.tile`: picture above, name below (`Look.tile(icon, name, on)`); `.cost` gem, `.cdw` cooldown shade that goes round like a clock, `.poor` when it costs more than there is.
* `.chip`, `.gold`, `.seg`, `.danger`: buttons that stand up and go down when pressed; `input.sw` switches; range sliders with a golden knob.
* `.panel`: parchment in the frame; `.sec` headings get a picture by their words (`Look.WORDS`) and fold (remembered in the browser).
* `.toast`: a letter with a round seal; `cls:'bad'|'life'|'sky'`, `long:1` for a great moment (larger, golden seal, sparks), `art:` a picture by name.
* `#uitip`: any `title=` becomes the game's own tooltip; `data-pow` makes the full card of a power (what it does, cost, rest, when ready). On a phone: hold.
* `Look.num(element, value, nod)`: a number that runs to its new value.

## Sizes

Checked by `tests/look.js` at 1920×1080, 1440×900, 1280×720, 1024×768, 390×780 and 780×390: every window inside the screen, nothing
standing on anything else, no cut words, no text under 3.4:1, no button without a deed, no missing picture. `HUD.layout` measures
where the bar, the dock and the open panels end and hands it to the CSS (`--bar-b --bar-r --hud-b --dock-h --mm-h --dl --dr --tl --tr`).
A phone shows either the tools or a panel; held on its side, a panel takes the whole height. Notices stand between open panels, and one at
a time where there is little room.

Settings still rule: size of the interface, high contrast (plain ground, darker ink), calm (no sparks, no running numbers), hidden interface (H).

## What was redesigned

Top bar (medallion of weather, hour and season; speed; counts) · dock and all eight tabs · all 85 powers in six groups and the way to World
Events · panels of people, animals, buildings, ships, units, peoples, ecosystem, chronicle and history · almanac with all its pages and charts ·
lenses · minimap · notices · tooltips · title, new world, settings, load, histories · saving note · loading screen · help · the narrator's words ·
the opening: titles, acts, prompts, skip, sound, progress, gate, ending · names in the world.

## What goes on now, and a lighter hand on a phone (`src/ui/hud_now.js`, test `tests/hudnow.js`)

* **Seals under the clock** (`Now`): one for each kind of great thing that is going on (events of the world, sieges, raids of pirates, a dragon on the wing), red where it is grave, with
  its number. A seal opens a card: what it is, for how long, *Go there*, *Read*. It reads `WorldEvents`, `Siege`, `Pirates` and `Titans`; when the thing is over the seal goes.
* **The bell** keeps the last forty notices, also those that had no room on the screen or that Settings keep quiet; tap one to go there. Not saved with the world.
* **Phone:** clock and speeds share one row, the speeds fold into one button; the head of the screen takes 116 px of 760 where it took 190. A window has a handle and is pushed down with the finger, the
  tools too; a notice is pushed away without going there. The deeds of a window lie in one row, *Close* always in reach.
* **Phone on its side:** the views step in for the tools instead of lying under them, notices stand beside the seals and not on the counts, the tools lose their title.
* **Pages** in the Almanac (or `/`): all pages by their groups, and a field that finds pages, peoples (also gone ones), towns and people by name.
* **World Laws** are switches. **Play** goes on as fast as before the pause. The Holy Book has its own picture. How to move about is told in the first hours only (and in Help).
* The narrator's words stand between the open windows, not on them.

## The Holy Book as a book (`src/ui/scripture_look.js`, `src/ui/scripture_type.js`, `src/ui/scripture_ornament.js`)

* **The cover** is red leather with a gilded sun pressed into it; it is opened when the Book is opened, before the chapel it lies in. A tap passes over it; with *Calm* or reduced motion it is not shown.
* **The leaves**: vellum between ruled lines, a title leaf in a frame of ivy, initials in gold on penwork, a running head with the part and the chapter, the number of the leaf below. More leaves lie on the left the
  further one has read. A curled corner says that there is more. The rim of a leaf, the arrows, the wheel and a swipe turn it.
* **The world on the title leaf** is the player's own drawing (`tools/scripture/globe.py` cuts it out of their picture).
* **The roundels**: fifteen painted signs, one for each thing a chapter can be about (`book/b_signs.webp`, five in a row: begin people crown sword scale, holy sorrow chain sign altar, water oath wisdom name hand).
* **The tools** are lines of gold in the leather, each with its name.
* **Letters**: Alegreya for the text and Uncial Antiqua for the titles, both under the SIL Open Font License 1.1, cut down to the letters of the game's languages and kept in the page.
* **How it is made**: `tools/scripture/ornament.py` reckons ivy, head band and penwork; `tools/scripture/look.py` paints sun, leather, chapel and roundels with an open model and cuts them. Without these files the older look beneath stays.

## Languages (`src/ui/lang.js`, `src/lang/tr/*.txt`, `tools/lang.py`, test `tests/lang.js`)
- A line is `English ⇒ Türkçe`. `§` is a gap; `§2` is the second gap of the English line; `§^e` puts the ending -e/-a on what stands there (i, in, e, de, den, le, li, siz, ler, si, ce, sini, sine, sinin, sinde, sinden).
- `th:People` is the word at the head of a table only. A line that is missing stays English; nothing breaks.
- Code that compares words on the page must read them with `Dil.src(element)`. `data-own` keeps an element out of the translation.
- After a change: `python3 tools/lang.py && python3 build.py`; the page needs `dist/lang_tr.js` beside it.

## Left as it was, and limits

* No control was removed. "Recent interventions" and "How the peoples see you" are now folded sections of the powers tab.
* The old line drawings (`ICON`, `DIVINE_ICON`, lens paths) stay as a fallback for a picture that does not exist.
* Pictures are SVG; the finest lines of a few (constellations, plague) blur together under 18 px.
* Tested in Chromium at the sizes above; not on a real iPhone or in Safari.

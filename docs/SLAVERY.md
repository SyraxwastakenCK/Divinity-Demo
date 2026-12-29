# Slave masters, the unfree, and lighthouses

The pictures are the player's own (sixteen sheets). `tools/slaveart/` cut them, cleaned them and drew the in-betweens; the result is `dist/assets_14.js`.

| File | What is in it |
|---|---|
| `src/sim/slavers.js` | the slave master and everything he does; the lives of those he takes, sells and loses |
| `src/render/slavers_art.js` | who wears which picture, the living chain, his fire at night, the crack of the whip |
| `src/render/slave_looks.js` | each of the unfree has a look of their own |
| `src/ui/slavers_ui.js` | panels of a master, of one on his chain, of a slave, of a people that holds slaves, of his hounds; the almanac page; two deeds of a god |
| `src/sim/lighthouse.js` | lighthouses: why, where, wood for the lamp, ships in storms, beams and smoke |
| `src/content/slavers_art.js`, `src/content/hound_smooth.js` | written by the tools: frames, sizes, where a hand is |
| `tests/slavers.js` | questions asked of the real simulation, parts a to i |

Nothing exists twice. The unfree of a people are the captives of `captives.js` (`p.thrall`); someone who was bought is one of them with `sold:1`, an owner and a price. Tongues are the languages of the peoples. Ships, piers and lighters are those of `sea.js` and `lighters.js`. The hounds and the horse are real animals.

## The master
- **Where from.** A grown man of a people, greedy and unkind and without small children, leaves with a horse, a chain and two hounds, or a rider comes out of far lands. One in a world, two in a very large one. If he dies or is ruined, another comes after some years.
- **Tongues.** He speaks several and learns more by staying at a people. The better he speaks, the better the price, and the easier he lures.
- **Whom he takes.** Captives of wars and the condemned, whom he buys; in a famine, people without anybody, who go with him for bread; and whoever is alone and far from the houses, or a child that strayed. He follows, talks, gets off and puts them on the chain. It fails when others are near.
- **The road.** They walk behind the horse where the horse walked. By night there is a camp with a fire, supper and sleep, the hounds on watch. Over the sea he pays for passage on a ship of a port, with the chain and the hounds aboard.
- **Selling.** To the ruler, then to the heads of rich houses, out of their own purses. Peoples with the law "No one is owned", with a just or generous ruler, or in the age of factories do not buy.

## The unfree
- They build, chop, dig, quarry and mine where the work is. In the staged test 69 to 71 of 100 working hours were such work, against 0 to 7 of 100 for the others.
- Hunger grows by 0.62 of the usual, tiredness by 0.50. After long work they lean on the pick a moment.
- They can still be ransomed, freed after years, or freed all at once by a law.

## No two alike
The sheets show one man and one woman. `tools/slaveart/looks.py` marked in every frame what is skin, hair, cloth and beard; `slave_looks.js` paints each person from that, in six skins and seven colours of hair. The rags are the same dirty white on everyone, as in the pictures in chains; the working pictures were drawn in beige and brown and are brought to that white. Men may have a beard, stubble or a cropped head, women long hair, short hair or a kerchief. Some are taller, some broader. With age the hair turns grey. The look comes from the number of the person, so it is the same in every movement and after loading a save, and nothing new is stored. Chains, tools and wood keep their colours. A frame takes about one thousandth of a second to paint and is forgotten when nobody wears it.

## Breaking away
Only from the master, never from the people that owns them (`Captives.RISE` is 0; the older risings and flights are still in the code and come back with 1). The whip cracks in the air, the hounds are sent, run them down and hold them until he comes. Nobody is hurt by it. Without hounds whoever runs far enough is free and walks home.

## Those who were robbed
The missed are missed. Kin and soldiers go after him; there is a chase and an outcome: he loses the chain, or his life, or drives them back. He is not welcome there for years.

## Lighthouses
A people of the third age with a quay, two ships, masonry, stone and wood builds one by its harbour: grey stone, and the pale one only in the desert. The lamp burns wood by night and in foul weather; without wood it is dark. A ship in a storm within 24 steps of a burning light takes about a third of the harm and drifts less.

## Hounds
Every movement of the hound has twice the pictures (`tools/slaveart/hound.py`). For all beasts drawn frame by frame, breathing, sitting and sleeping now flow from one picture into the next.

## Turning it off
World law "Slave masters". It frees everybody on a chain; `Slavers.off=1` does the same in code.

## Limits
- At his own pace a master takes about one person a year, and in a crowded world some years nobody. Most chains are short unless there are wars.
- Children keep the pictures of children and walk beside the chain without being on it.
- Captive soldiers wear the pictures of the unfree, not those of their army.

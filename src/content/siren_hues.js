/* ---- src/content/siren_hues.js ---- */
'use strict';
/* The colours of the sirens: five for each of the three, all of them of the deep and none of them kind. Skin (s), tail (t) and hair, corals or bright fins (h)
   have each a slide of their own, from the deepest shade over the middle to the wet light. What they follow: the animals of deep water are red, black or the
   colour of cream, seldom bright; a fish is dark along the back and pale where the light falls on its scales, and there it shimmers in a second colour; and
   skin and tail of one body have the same undertone. The shells she wears keep the colours they were drawn in. g: the light in her eyes and on her tail.
   Which part is which stands in the maps 'sirmap_*' of assets_31 (tools/sirenart/regions.py). b (and h) are the older way, one dye for all, for when there
   is no map. The first of each are as they were drawn. */
const SIREN_HUES={
  a:[{n:'pale as bone',g:'#8fd8e8'},
     {n:'green like the drowned',g:'#c8f07a',b:['#3a4a47','#7d8f86','#e6e9d8'],
      s:['#0b1413','#3a4a47','#7d8f86','#b3bfae','#e6e9d8'],
      t:['#04100f','#12302e','#2c5650','#6f9481','#d3dcc0'],
      h:['#070b08','#1a2418','#38462c','#6c7548','#aaa87a']},
     {n:'black as a burnt ship',g:'#ff5a3a',b:['#343a44','#727b87','#e2e6e8'],
      s:['#0a0c10','#343a44','#727b87','#a9b1b9','#e2e6e8'],
      t:['#030406','#0b0e14','#1e2530','#4a5868','#b4c2cc'],
      h:['#040405','#100f13','#262329','#4c444a','#8b7e80']},
     {n:'red as rust and old blood',g:'#ffcf7a',b:['#4a3c3a','#938178','#efe6d8'],
      s:['#140c0c','#4a3c3a','#938178','#c4b5a6','#efe6d8'],
      t:['#100405','#2c0c0f','#5a2122','#97584c','#e0bfa8'],
      h:['#0c0304','#260b0b','#4a1a16','#7c3b2c','#b9795c']},
     {n:'violet from the deep',g:'#7af0ff',b:['#3a3c54','#7c8098','#e6e8f0'],
      s:['#0c0d18','#3a3c54','#7c8098','#b2b6c8','#e6e8f0'],
      t:['#05071a','#161a3c','#363c68','#7a80a8','#d0d6e6'],
      h:['#0b0c14','#2b2e3e','#62667a','#9fa4b2','#e0e3ea']}],
  b:[{n:'grey with dark corals',g:'#ffb08a'},
     {n:'black with corals of blood',g:'#ff4a3a',b:['#1e2126','#484d55','#c4c8ca'],
      s:['#040506','#14171b','#33373e','#656b73','#b9bec1'],
      t:['#020304','#06080b','#11141a','#303843','#94a1ac'],
      h:['#140203','#48070b','#86151c','#b43a36','#de8a78']},
     {n:'rotten green with corals of bone',g:'#c8ff8a',b:['#28322c','#5a675a','#cdd1b8'],
      s:['#080c0a','#28322c','#5a675a','#8f9a84','#cdd1b8'],
      t:['#030a07','#10241a','#2b4a36','#658064','#c6cfa8'],
      h:['#18150f','#4b4436','#8a8069','#bdb398','#eae2cc']},
     {n:'blue like the frozen dead',g:'#a8ecff',b:['#27323f','#5a6c7c','#d6dfe4'],
      s:['#070b11','#27323f','#5a6c7c','#93a4b0','#d6dfe4'],
      t:['#02060e','#0c1c30','#1e3c58','#587e98','#cadbe4'],
      h:['#040509','#11151e','#2a303e','#505a6c','#97a3b2']},
     {n:'brown as silt with yellow corals',g:'#ffe07a',b:['#332a22','#69594b','#d8ccb6'],
      s:['#0c0906','#332a22','#69594b','#9f8f7c','#d8ccb6'],
      t:['#080503','#241810','#4a3623','#84694a','#d4c09a'],
      h:['#150f03','#3c2f12','#66552a','#94814e','#cdbd8e']}],
  c:[{n:'pale with fins of fire',g:'#9ae0c0'},
     {n:'ashen with black fins',g:'#ff6a5a',b:['#403f44','#86858a','#e6e4e2'],
      s:['#0c0c0e','#403f44','#86858a','#b6b5b6','#e6e4e2'],
      t:['#060608','#1c1c22','#3e3f48','#7c7f88','#cfd2d4'],
      h:['#030304','#0d0d11','#1e1e25','#42424c','#84848c']},
     {n:'green with fins of poison',g:'#c4ff6a',b:['#3c483e','#818e7c','#e6ead4'],
      s:['#0a100c','#3c483e','#818e7c','#b4bda2','#e6ead4'],
      t:['#03100c','#10302a','#2a5646','#6d9478','#d0deb8'],
      h:['#060c04','#1c2c0c','#3e5518','#758a38','#bcc67e']},
     {n:'blue-white with violet fins',g:'#c09aff',b:['#3a4458','#7f8ba0','#e8ecf0'],
      s:['#0a0e16','#3a4458','#7f8ba0','#b6c0cc','#e8ecf0'],
      t:['#040a18','#14244a','#34507a','#7b9ab8','#d6e2ea'],
      h:['#0a0414','#26123a','#482a62','#7a5890','#baa0c0']},
     {n:'yellow as old wax, with fins of dark blood',g:'#ffc46a',b:['#4a4030','#938566','#eee5c8'],
      s:['#120e08','#4a4030','#938566','#c4b692','#eee5c8'],
      t:['#0b0603','#2e1c10','#5c4028','#9a7a54','#dfc89c'],
      h:['#0c0203','#300609','#5a1216','#8a342c','#c07e64']}]};
/* between what black, middle and white skin, tail and hair of each were drawn (measured over all her movements, and laid a little deeper) */
const SIREN_TONE={a:[[21,160,234],[27,164,236],[48,158,238]],b:[[8,92,185],[10,92,205],[13,66,175]],c:[[24,148,218],[28,130,208],[21,108,188]]};

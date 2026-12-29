/* ---- src/ui/divine_icons.js ---- */
'use strict';
/* ===== Icons of the divine powers (Phase 4.8) =====
   One line icon per power and per category, drawn as SVG strokes on a 24×24 grid in the same style as the HUD's own
   icons (hud.js: ICON, svg()), so they are sharp at any size and on any screen. The colour comes from the category
   (CSS: .dv-life, .dv-ruin, ...). A power without an icon of its own falls back to its category's. */
const DIVINE_ICON={
  kraken:'<path d="M8 11a4 4.4 0 0 1 8 0c0 1.6-.6 2.6-1.4 3.4"/><path d="M8 11c0 1.6.6 2.6 1.4 3.4"/><path d="M10.4 10.6h.01M13.6 10.6h.01"/><path d="M9.4 14.4C8.6 17 6 17.4 4.6 16.200c-1-.9-.4-2.500.8-2.200"/><path d="M14.600 14.400c.8 2.600 3.400 3 4.800 1.800 1-.9.4-2.500-.8-2.200"/><path d="M11 14.800c-.2 2.600-1.600 3.600-3 4.200M13 14.800c.2 2.600 1.600 3.600 3 4.200"/><path d="M3 21c1.500 0 1.500-.8 3-.8s1.500.8 3 .8 1.500-.8 3-.8 1.500.8 3 .8 1.500-.8 3-.8 1.500.8 3 .8"/>',
  /* the quiet powers */
  rain:'<path d="M7 13.5a4 4 0 0 1-.6-8A5.5 5.5 0 0 1 17 6a3.8 3.8 0 0 1 .5 7.5z"/><path d="M8 17l-1.2 3.5M12.5 17l-1.2 3.5M17 17l-1.2 3.5"/>',
  clear:'<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3L7 7M17 17l1.7 1.7M18.7 5.3L17 7M7 17l-1.7 1.7"/>',
  inspire:'<path d="M9 17c0-2.5-3-3.8-3-7.5a6 6 0 0 1 12 0c0 3.7-3 5-3 7.5z"/><path d="M9.5 20.5h5M12 13V9.5M10 9.5h4"/>',
  dream:'<path d="M20 14.5A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10.5z"/><path d="M15 4h4l-4 4.5h4"/>',
  /* categories */
  cat_life:'<path d="M5 19C5 10 11 5 20 4c-.5 9-5.5 15-15 15z"/><path d="M5 19l8-8"/>',
  cat_ruin:'<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
  cat_miracle:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"/>',
  cat_curse:'<path d="M12 3a7 7 0 0 0-7 7c0 2.5 1.2 4.3 3 5.4V19h8v-3.6c1.8-1.1 3-2.9 3-5.4a7 7 0 0 0-7-7z"/><circle cx="9.5" cy="10.5" r="1.4"/><circle cx="14.5" cy="10.5" r="1.4"/><path d="M10 19v2M14 19v2"/>',
  cat_presence:'<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  /* life & creation */
  heal:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M12 9v5M9.5 11.5h5"/>',
  heal_area:'<circle cx="12" cy="12" r="9.5" stroke-dasharray="2.2 2.6"/><path d="M12 17s-4.5-2.8-4.5-6.2a2.5 2.5 0 0 1 4.5-1.5 2.5 2.5 0 0 1 4.5 1.5C16.5 14.2 12 17 12 17z"/>',
  regrow:'<path d="M12 21v-9"/><path d="M12 12C12 7 8 5 4 5c0 4 3 7 8 7z"/><path d="M12 14c0-4 3-6 7-6 0 4-3 6-7 6z"/><path d="M7 21h10"/>',
  enrich:'<path d="M3 15h18v5H3z"/><path d="M7 15c0-3 2-5 5-5s5 2 5 5"/><path d="M12 10V3.5M9.8 5.7L12 3.5l2.2 2.2"/><circle cx="7.5" cy="17.5" r=".5"/><circle cx="12" cy="18" r=".5"/><circle cx="16.5" cy="17.4" r=".5"/>',
  herds:'<circle cx="6.5" cy="9" r="1.9"/><circle cx="12" cy="6.3" r="1.9"/><circle cx="17.5" cy="9" r="1.9"/><path d="M12 11.5c-3.5 0-6 3.6-6 6.2 0 1.7 1.5 2.4 3 1.9 1.6-.5 4.4-.5 6 0 1.5.5 3-.2 3-1.9 0-2.6-2.5-6.2-6-6.2z"/>',
  green:'<path d="M12 22v-5"/><path d="M12 2l6 8h-3l4 6H5l4-6H6z"/>',
  /* destruction */
  lightning:'<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
  fire:'<path d="M12 22c-4 0-7-3-7-7 0-4 4-6 4-11 3 2 5 5 5 8 1-1 2-2 2-4 2 2 3 4.5 3 7 0 4-3 7-7 7z"/><path d="M12 22c-1.7 0-3-1.3-3-3 0-2 2-3 2-5 2 1.5 4 3 4 5 0 1.7-1.3 3-3 3z"/>',
  quake:'<path d="M2 19h20"/><path d="M12 19l-2-4 3-3-2-3 1.5-4"/><path d="M4 15l2-2M20 15l-2-2M5 9l1.5 1.5M19 9l-1.5 1.5"/>',
  rupture:'<path d="M2 20h7l2-4-2-3 3-3-1-3 2-4"/><path d="M15 20h7"/><path d="M13 20l1-3 3-2-1-3 2-3"/>',
  flood:'<path d="M2 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 14c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 19c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',
  storm:'<path d="M7 15.5a4 4 0 0 1-.6-8A5.5 5.5 0 0 1 17 8a3.8 3.8 0 0 1 .5 7.5"/><path d="M13 12.5l-3 5h4l-2 4.5"/>',
  drought:'<circle cx="12" cy="8" r="3.4"/><path d="M12 1.5V3M5.5 8H4M20 8h-1.5M7.4 3.4l1 1M16.6 3.4l-1 1"/><path d="M2.5 20h19M8 20l1.5-3-2-1.5M14 20l-1-2.5 2.5-1.5"/>',
  cold:'<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7"/><path d="M9.5 4L12 6.5 14.5 4M9.5 20L12 17.5 14.5 20"/>',
  meteor:'<circle cx="15.5" cy="15.5" r="4.2"/><path d="M12.5 12.5L4 4M16 11L9 4M11 16L4 9"/>',
  volcano:'<path d="M2 21l6-10h8l6 10z"/><path d="M9.5 11L11 8h2l1.5 3"/><path d="M12 5V2M9 5.5L7.5 3M15 5.5L16.5 3"/>',
  /* miracles & blessings */
  light:'<path d="M12 2v6M12 16v6M2 12h6M16 12h6M5 5l3.5 3.5M15.5 15.5L19 19M19 5l-3.5 3.5M8.5 15.5L5 19"/><circle cx="12" cy="12" r="1.8"/>',
  fertility:'<circle cx="8" cy="6" r="2.5"/><path d="M4 21v-5a4 4 0 0 1 8 0v5"/><circle cx="16.5" cy="11" r="2"/><path d="M13.8 21v-3a2.7 2.7 0 0 1 5.4 0v3"/>',
  spring:'<path d="M12 3c3 4 5 6.5 5 9.3a5 5 0 0 1-10 0C7 9.5 9 7 12 3z"/><path d="M3 20.5c3-1.5 6-1.5 9 0s6 1.5 9 0"/>',
  harvest:'<path d="M12 22V7"/><path d="M12 8c-2-1-3-3-3-5 2 1 3 3 3 5zM12 8c2-1 3-3 3-5-2 1-3 3-3 5zM12 13c-2.5-.5-4-2.5-4-4.5 2.5.5 4 2.5 4 4.5zM12 13c2.5-.5 4-2.5 4-4.5-2.5.5-4 2.5-4 4.5zM12 18c-2.5-.5-4-2.5-4-4.5 2.5.5 4 2.5 4 4.5zM12 18c2.5-.5 4-2.5 4-4.5-2.5.5-4 2.5-4 4.5z"/>',
  ward:'<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/><path d="M12 7v10M8.5 11h7"/>',
  cleanse:'<path d="M10 4c2.5 3.5 4.5 6 4.5 9a4.5 4.5 0 0 1-9 0c0-3 2-5.5 4.5-9z"/><path d="M18.5 3v4M16.5 5h4M19 11v3M17.5 12.5h3"/>',
  renewal:'<path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3"/><path d="M18 2.5v4.2h-4.2M6 21.5v-4.2h4.2"/>',
  shield:'<circle cx="9" cy="6" r="2.5"/><path d="M4.5 21v-5a4.5 4.5 0 0 1 7.5-3.3"/><path d="M17.5 11l4 1.5v3c0 2.5-1.8 4.5-4 5.5-2.2-1-4-3-4-5.5v-3z"/>',
  /* curses */
  plague_curse:'<circle cx="12" cy="12" r="4.5"/><path d="M12 7.5V4M12 16.5V20M7.5 12H4M16.5 12H20M8.8 8.8L6.6 6.6M15.2 15.2l2.2 2.2M15.2 8.8l2.2-2.2M8.8 15.2l-2.2 2.2"/><circle cx="10.6" cy="11" r=".6"/><circle cx="13.5" cy="13.2" r=".6"/>',
  blight:'<path d="M12 21v-8c0-3 2-5 5-6"/><path d="M17 7c1 2 .5 4.5-1 5.5"/><path d="M12 14c-1-3-4-4-7-3 1 2.5 4 3.5 7 3z"/><path d="M4 21h16M8 3.5l1.5 2M15.5 3l-1 2"/>',
  barren:'<path d="M12 3c4 0 7 6 7 10a7 7 0 0 1-14 0c0-4 3-10 7-10z"/><path d="M5.5 12l3 2 2-3 3 3 2-2 3 1"/>',
  dread:'<path d="M5 21V10a7 7 0 0 1 14 0v11l-2.3-2-2.4 2-2.3-2-2.3 2-2.4-2z"/><circle cx="9.5" cy="10" r="1.1"/><circle cx="14.5" cy="10" r="1.1"/><path d="M10.5 14.5c1-.7 2-.7 3 0"/>',
  wither:'<path d="M4 20C4 12 9 7 17 6c-.4 8-5 13-13 14z"/><path d="M4 20l7-7"/><path d="M17.5 14l1 2.5M20.5 9.5l1.5 1M19 18.5l.8 2.5"/>',
  drive:'<circle cx="12" cy="12" r="2"/><path d="M12 8V2.5M12 16v5.5M8 12H2.5M16 12h5.5"/><path d="M10 4.5l2-2 2 2M10 19.5l2 2 2-2M4.5 10l-2 2 2 2M19.5 10l2 2-2 2"/>',
  misfortune:'<path d="M7 3.5h10l-1.2 3.2c2.6 1.5 4.2 4 4.2 7.3a8 8 0 0 1-16 0c0-3.3 1.6-5.8 4.2-7.3z"/><path d="M11.5 7.5l-2 4.5 3 2-2 5"/>',
  doom:'<circle cx="12" cy="9" r="2.6"/><path d="M7.5 21v-4.5a4.5 4.5 0 0 1 9 0V21"/><path d="M4 2.5l3.5 3.5M20 2.5L16.5 6M12 1.5v2.5"/>',
  /* presence */
  sign:'<path d="M10 3h4l1 15H9z"/><path d="M5 21h14M3.5 9l3 1M20.5 9l-3 1M5 4l3 3M19 4l-3 3"/>',
};
const DIVINE_COL={life:'#9fe07a',ruin:'#f08a6a',miracle:'#f2d27a',curse:'#c39af0',presence:'#bcd7ff'};
const divIcon=(id,cat,cls)=>Art.has(id)||Art.has('cat_'+cat)?Art.icon(Art.has(id)?id:'cat_'+cat,cls):'<svg class="ic dv dv-'+(cat||'life')+(cls?' '+cls:'')+'" viewBox="0 0 24 24" aria-hidden="true">'+(DIVINE_ICON[id]||DIVINE_ICON['cat_'+cat]||'')+'</svg>';

;

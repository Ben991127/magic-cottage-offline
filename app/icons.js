// Grid-based game icons. The same symbols are used on signs and inside the journal.
const sprites = {
  library: [
    ['#381b17', 'M5 1h11v1h1v4h-1v1h2v1h1v4h-1v1h-2v1h1v4H2v-1H1v-4h1v-1h2v-1H3V7h1V6H3V2h2z'],
    ['#d84e2a', 'M4 2h12v1H7v2h9v1H4z'],
    ['#32766d', 'M4 7h14v5H4v-1h10V8H4z'],
    ['#447d9a', 'M2 13h13v1H6v2h10v1H2z'],
    ['#ffe5a1', 'M7 3h8v2H7zM5 8h8v3H5zM6 14h9v2H6z'],
    ['#cf945d', 'M5 10h8v1H5zM7 4h8v1H7zM6 15h9v1H6z'],
    ['#ffbe52', 'M5 2h1v4H5zM15 7h1v5h-1zM4 13h1v4H4z'],
  ],
  chest: [
    ['#431c11', 'M3 3h14v1h1v1h1v12h-1v1H2v-1H1V5h1V4h1z'],
    ['#994219', 'M2 10h16v6H2zM2 6h16v3H2zM3 5h14v1H3zM4 4h12v1H4z'],
    ['#da7026', 'M3 5h14v2H3zM3 11h14v3H3z'],
    ['#ffc959', 'M3 5h2v4H3zM15 5h2v4h-2zM4 4h12v1H4zM3 10h2v6H3zM15 10h2v6h-2z'],
    ['#512516', 'M7 8h6v5H7z'],
    ['#ffe182', 'M8 9h4v3H8z'],
    ['#612a18', 'M9 10h2v2H9z'],
  ],
  mug: [
    ['#3e2017','M3 4h1V2h3V1h4v1h3v2h1v2h3v1h1v7h-1v1h-3v2h-1v1H3v-1H2V8H1V5h2z'],
    ['#f5b84c','M3 6h11v10H3zM15 7h2v1h1v5h-1v1h-2v-1h1V8h-1z'],
    ['#a04b1c','M4 7h1v8H4zM8 7h1v8H8zM12 7h2v9h-2zM4 16h9v1H4z'],
    ['#ffe69e','M6 8h1v6H6zM10 9h1v5h-1z'],
    ['#fff4cf','M2 5h2V3h3V2h4v1h2v2h1v2h-3v1H9V7H6v3H4V7H2z'],
  ],
  cards: [
    ['#391b15','M1 4h2V3h4V2h3v1h3v1h4v1h2v6h-1v4h-1v4h-6v-1H7v-1H4v-2H3v-4H2V7H1z'],
    ['#f4d7a0','M2 5h2V4h4V3h1v7H8v5H5v-2H4V9H3V7H2z'],
    ['#473142','M5 7h1V6h1v1h1v3H5z'],
    ['#fff3d5','M10 4h2v1h4v1h2v4h-1v4h-1v4h-4v-1H9v-1H8v-4h1V8h1z'],
    ['#cf4027','M11 8h2v1h1V8h2v4h-1v1h-1v1h-1v-1h-1v-1h-1z'],
  ],
  note: [
    ['#47251a','M2 4h15v10h-2v2h-2v2H2z'],
    ['#edac4c','M3 5h13v8h-4v4H3z'],
    ['#ffe597','M3 5h13v7h-5v4H3z'],
    ['#d18b46','M5 9h8v1H5zM5 12h5v1H5z'],
    ['#4f2617','M8 1h4v1h1v3h-1v1H8V5H7V2h1z'],
    ['#df4529','M8 2h4v3H8z'],['#ffae72','M9 2h2v1H9z'],
  ],
  spark: [
    ['#bb7732', 'M9 1h2v4h1v2h2v1h4v3h-3v1h-2v1h-1v2h-1v3H9v-3H8v-2H7v-1H5v-1H2V8h4V7h2V5h1z'],
    ['#ffe688','M9 2h1v4h1v2h2v1h4v1h-4v1h-2v2h-1v4H9v-4H8v-2H6v-1H3V9h3V8h2V6h1z'],
    ['#fffbd6','M9 7h1v5H9zM7 9h5v1H7z'],
  ],
};
const glyphs = {
  saveOut:'M9 1h2v8h3v2h-2v2h-1v1H9v-1H8v-2H6V9h3zM2 13h2v3h12v-3h2v5H2z',
  saveIn:'M9 2h2v2h2v2h2v2h-4v6H9V8H5V6h2V4h2zM2 13h2v3h12v-3h2v5H2z',
  music:'M8 4h4V3h4V2h2v13h-1v1h-4v-1h-1v-3h1v-1h3V7h-4v1H9v9H8v1H3v-1H2v-3h1v-1h4V4z',
  timeline:'M1 8h2v4H1zM5 5h2v10H5zM9 1h2v18H9zM13 6h2v8h-2zM17 8h2v4h-2z',
  play:'M5 2h2v1h2v2h3v2h3v2h2v2h-2v2h-3v2H9v2H7v1H5z',
  pause:'M4 3h4v14H4zM12 3h4v14h-4z',
  rewind:'M2 3h3v14H2zM16 3h2v14h-2v-1h-2v-2h-3v-2H8v-1H6V9h2V8h3V6h3V4h2z',
  undo:'M7 2h2v4h6v1h2v2h2v6h-2v2h-2v1H8v-3h6v-1h2v-4h-2V9H9v4H7v-2H5v-1H3V9H1V6h2V5h2V4h2z',
  minus:'M3 9h14v3H3z',
  grip:'M5 2h3v3H5zM12 2h3v3h-3zM5 8h3v3H5zM12 8h3v3h-3zM5 14h3v3H5zM12 14h3v3h-3z',
  sound: 'M2 7h4V6h2V4h2v12H8v-2H6v-1H2zM12 7h2v1h1v4h-1v1h-2v-2h1V9h-1zM14 3h2v2h2v3h1v4h-1v3h-2v2h-2v-2h1v-2h1V7h-1V5h-1z',
  mute: 'M2 7h4V6h2V4h2v12H8v-2H6v-1H2zM12 7h2v2h2V7h2v2h-2v2h2v2h-2v-2h-2v2h-2v-2h2V9h-2z',
  gear: 'M8 1h4v2h2v1h1V3h2v2h1v2h-2v1h3v4h-3v1h2v2h-1v2h-2v-1h-1v1h-2v2H8v-2H6v-1H5v1H3v-2H2v-2h2v-1H1V8h3V7H2V5h1V3h2v1h1V3h2zM8 7v1H7v4h1v1h4v-1h1V8h-1V7z',
  arrow: 'M7 5h3v2h2v2h2v2h-2v2h-2v2H7v-2h2v-2h2V9H9V7H7z',
  back: 'M8 3h3v2H9v2H7v2h11v3H7v1h2v2h2v2H8v-2H6v-2H4v-2H2V9h2V7h2V5h2z',
  close: 'M4 4h2v2h2v2h4V6h2V4h2v2h-2v2h-2v4h2v2h2v2h-2v-2h-2v-2H8v2H6v2H4v-2h2v-2h2V8H6V6H4z',
  add: 'M9 3h2v6h6v2h-6v6H9v-6H3V9h6z',
  sort: 'M2 3H18V6H2ZM2 9H14V12H2ZM2 15H10V18H2Z',
  tick: 'M2 9H5V11H7V13H9V11H11V9H13V7H15V5H18V9H16V11H14V13H12V15H10V17H6V15H4V13H2Z',
  caret: 'M3 7H17V9H15V11H13V13H11V15H9V13H7V11H5V9H3Z',
  search: 'M5 2h7v1h2v2h1v7h-2v1h2v1h1v1h2v3h-3v-2h-1v-1h-1v-2h-1v2H5v-1H3v-2H2V5h1V3h2zM5 5v1H4v5h1v1h1v1h5v-1h1v-1h1V6h-1V5h-1V4H6v1z',
  heart: 'M3 4h5v2h4V4h5v2h2v5h-2v2h-2v2h-2v2h-2v1H9v-1H7v-2H5v-2H3v-2H1V6h2z',
};
function icon(name) {
  const shapes = sprites[name] || [['currentColor',glyphs[name]]];
  return '<svg class="icon" viewBox="0 0 20 20" aria-hidden="true" shape-rendering="crispEdges">' +
    shapes.map(([fill, path]) => '<path fill-rule="evenodd" fill="'+fill+'" d="'+path+'"/>').join('')+'</svg>';
}

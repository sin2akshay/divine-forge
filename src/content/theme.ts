/** Stash tab theme: dark leather, gold edges. Lives inside a shadow root, so the site's CSS cannot touch it. */
export const THEME = `
:host { all: initial; }
* { box-sizing: border-box; }
.panel { position: fixed; top: 0; right: 0; bottom: 0; width: 300px; z-index: 2147483000; display: flex; flex-direction: column;
  background: #17120e; color: #e6dcc8; font: 13px/1.4 system-ui, sans-serif; border-left: 2px solid #4a3a26; }
.panel[hidden] { display: none; }
header { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; background: #100c09; border-bottom: 1px solid #4a3a26; }
h1 { margin: 0; font: 600 14px Georgia, serif; color: #d9a441; letter-spacing: .04em; }
nav { display: flex; background: #100c09; }
nav button { flex: 1; padding: 9px 4px; background: none; border: 0; border-left: 3px solid transparent; color: #b5ab98; cursor: pointer; font: inherit; }
nav button[aria-selected="true"] { background: #2b2118; border-left-color: #d9a441; color: #f2d58f; }
main { flex: 1; overflow-y: auto; padding: 10px; display: flex; flex-direction: column; gap: 10px; }
button, input, select { font: inherit; }
button.btn { background: #4a3a26; color: #fff; border: 1px solid #6b5535; border-radius: 3px; padding: 6px 10px; cursor: pointer; }
button.btn:hover { background: #5c4a31; }
button.icon { background: none; border: 0; color: #b5ab98; cursor: pointer; padding: 2px 6px; font-size: 15px; }
button.icon:hover { color: #f2d58f; }
button:focus-visible, input:focus-visible, select:focus-visible, a:focus-visible { outline: 2px solid #d9a441; outline-offset: 1px; }
input, select { background: #221a13; color: #e6dcc8; border: 1px solid #4a3a26; border-radius: 3px; padding: 5px 7px; min-width: 0; }
.row { display: flex; gap: 6px; align-items: center; }
.row > input { flex: 1; }
h2 { margin: 6px 0 0; font: 600 11px system-ui, sans-serif; color: #d9a441; text-transform: uppercase; letter-spacing: .08em; }
.ficon { width: 26px; height: 26px; object-fit: contain; vertical-align: middle; }
h2 .fbtn { display: inline-flex; align-items: center; gap: 6px; background: none; border: 1px dashed transparent; border-radius: 3px; padding: 2px 4px; color: inherit; font: inherit; letter-spacing: inherit; text-transform: inherit; cursor: pointer; }
h2 .fbtn:hover { border-color: #6b5535; }
h2 { display: flex; align-items: center; justify-content: space-between; }
.picker { display: grid; grid-template-columns: repeat(auto-fill, minmax(34px, 1fr)); gap: 4px; padding: 6px; background: #100c09; border: 1px solid #4a3a26; border-radius: 3px; }
.picker button { background: #221a13; border: 1px solid #4a3a26; border-radius: 3px; padding: 3px; cursor: pointer; }
.picker button:hover, .picker button[aria-pressed="true"] { border-color: #d9a441; }
.picker .none { grid-column: 1 / -1; background: none; color: #b5ab98; padding: 4px; }
.item { display: flex; align-items: center; gap: 4px; padding: 6px 8px; background: #221a13; border: 1px solid #4a3a26; border-radius: 3px; }
.item a { flex: 1; min-width: 0; color: #f2d58f; text-decoration: none; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.item a:hover { text-decoration: underline; }
.item small { color: #b5ab98; }
.muted { color: #b5ab98; }
label.field { display: flex; flex-direction: column; gap: 3px; }
.kbd { font: 11px ui-monospace, monospace; color: #b5ab98; border: 1px solid #4a3a26; border-radius: 3px; padding: 1px 5px; }
.overlay { position: fixed; inset: 0; z-index: 2147483001; background: #000a; display: flex; justify-content: center; align-items: flex-start; padding-top: 12vh; }
.overlay[hidden] { display: none; }
.palette { width: min(560px, 92vw); background: #17120e; border: 1px solid #6b5535; border-radius: 8px; overflow: hidden; color: #e6dcc8; font: 14px system-ui, sans-serif; }
.palette input { width: 100%; border: 0; border-bottom: 1px solid #4a3a26; border-radius: 0; padding: 12px 14px; font-size: 15px; background: #100c09; }
.palette ul { list-style: none; margin: 0; padding: 0; }
.palette li { display: flex; justify-content: space-between; gap: 12px; padding: 9px 14px; cursor: pointer; }
.palette li[aria-selected="true"] { background: #2b2118; color: #f2d58f; }
.palette li span:last-child { font: 11px ui-monospace, monospace; color: #b5ab98; }
.palette .empty { padding: 14px; color: #b5ab98; }
`;

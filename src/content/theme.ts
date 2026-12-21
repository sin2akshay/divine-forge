/** Stash tab theme: dark leather, gold edges. Lives inside a shadow root, so the site's CSS cannot touch it. */
export const THEME = `
:host { all: initial; }
* { box-sizing: border-box; }
.panel { position: fixed; top: 0; right: 0; bottom: 0; width: 300px; z-index: 2147483000; display: flex; flex-direction: column;
  background: #17120e; color: #e6dcc8; font: 13px/1.4 system-ui, sans-serif; border-left: 2px solid #4a3a26; }
.panel[hidden] { display: none; }
header { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; background: #100c09; border-bottom: 1px solid #4a3a26; }
h1 { display: flex; align-items: center; gap: 8px; margin: 0; font: 600 14px Georgia, serif; color: #d9a441; letter-spacing: .04em; }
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
.opts { display: flex; flex-direction: column; gap: 4px; }
label.opt { display: flex; align-items: flex-start; gap: 10px; padding: 7px 8px; border-radius: 3px; cursor: pointer; text-align: left; }
label.opt:hover { background: #2b2118; }
label.opt input { flex: none; width: 16px; height: 16px; margin: 1px 0 0; padding: 0; accent-color: #d9a441; }
label.opt small { display: block; margin-top: 2px; }
.archived { margin-top: 6px; border-top: 1px solid #3a2d20; padding-top: 6px; }
button.ahead { display: flex; align-items: center; gap: 6px; width: 100%; background: none; border: 0; color: #a89c85; cursor: pointer; padding: 4px 2px; text-align: left; }
button.ahead:hover { color: #f2d58f; }
.arow { display: flex; align-items: center; gap: 6px; padding: 4px 6px; border-radius: 3px; background: #1d160f; }
.arow .stitle { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #a89c85; }
button.btn.small { padding: 2px 7px; font-size: 12px; }
button.btn.danger { color: #f0a090; }
.need { border-color: #d9a441; box-shadow: 0 0 0 1px #d9a441; }
.need-msg { color: #f2d58f; font-size: 12px; }
.empty { color: #a89c85; padding: 10px; border: 1px dashed #4a3a26; border-radius: 3px; text-align: center; }
h2 { margin: 6px 0 0; font: 600 11px system-ui, sans-serif; color: #d9a441; text-transform: uppercase; letter-spacing: .08em; }
.logo { width: 22px; height: 22px; }
.list { display: flex; flex-direction: column; gap: 2px; min-height: 10px; border-radius: 4px; }
.list.nested { margin: 2px 0 0 14px; padding-left: 8px; border-left: 1px solid #4a3a26; }
.list.drop-into { outline: 1px dashed #d9a441; outline-offset: 2px; }
.hint { color: #8d8372; font-size: 12px; padding: 4px 6px; }
.srow { position: relative; display: flex; align-items: center; gap: 4px; padding: 5px 4px 5px 2px; border-radius: 3px; border-top: 2px solid transparent; border-bottom: 2px solid transparent; }
.srow:hover { background: #221a13; }
.srow.dragging, .fhead.dragging { opacity: .45; }
.srow.drop-before, .fhead.drop-before { border-top-color: #d9a441; }
.srow.drop-after, .fhead.drop-after { border-bottom-color: #d9a441; }
.grip { color: #6f6555; cursor: grab; font-size: 13px; letter-spacing: -3px; padding: 0 4px 0 2px; user-select: none; }
.stitle { flex: 1; min-width: 0; color: #f2d58f; text-decoration: none; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.stitle:hover { text-decoration: underline; }
.stitle[aria-current="page"] { color: #fff; font-weight: 600; }
.fhead { position: relative; display: flex; align-items: center; gap: 6px; padding: 6px 4px 6px 2px; background: #2b2118; border: 1px solid #4a3a26; border-left: 3px solid #d9a441; border-radius: 3px; border-top-width: 2px; }
.fhead.drop-into { outline: 1px dashed #d9a441; outline-offset: 1px; background: #3a2c1c; }
.fname { flex: 1; min-width: 0; font-weight: 600; color: #f2d58f; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.count { font: 11px ui-monospace, monospace; color: #b5ab98; background: #17120e; border-radius: 9px; padding: 1px 7px; }
.fglyph { width: 20px; height: 20px; color: #d9a441; flex: none; }
.ftoggle { background: none; border: 0; color: #b5ab98; cursor: pointer; padding: 0 4px; }
.chev { display: inline-block; font-size: 18px; line-height: 1; transition: transform .12s; }
.chev.open { transform: rotate(90deg); }
.rename { flex: 1; min-width: 0; }
.kwrap { position: relative; flex: none; }
.kebab { font-size: 18px; line-height: 1; padding: 0 6px; }
.menu { position: absolute; right: 0; top: 100%; z-index: 5; min-width: 190px; display: flex; flex-direction: column; background: #100c09; border: 1px solid #6b5535; border-radius: 4px; box-shadow: 0 8px 24px #000a; padding: 4px; }
.mitem { display: flex; flex-direction: column; align-items: flex-start; text-align: left; background: none; border: 0; border-radius: 3px; color: #e6dcc8; padding: 6px 8px; cursor: pointer; }
.mitem:hover:not(:disabled), .mitem:focus-visible { background: #2b2118; color: #f2d58f; }
.mitem:disabled { color: #6f6555; cursor: default; }
.mitem.indent { padding-left: 18px; }
.mitem.danger { color: #ff9b8a; }
.mitem small { color: #8d8372; font-size: 11px; }
.mhead { color: #d9a441; font-size: 11px; text-transform: uppercase; letter-spacing: .08em; padding: 6px 8px 2px; }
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

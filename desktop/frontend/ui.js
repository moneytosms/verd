import {languageToolsUI} from './lsp_tools.js';
import {fitsVimrc} from './vimrc.js';
// Id, name and family. Colours live in themes.css.
export const themes = [['dark','verd Dark','dark'],['day','verd Light','light'],['night','verd Mint','dark'],['ocean','verd Ocean','dark'],['dusk','verd Dusk','dark'],
  ['tokyo-night','Tokyo Night','dark'],['dracula','Dracula','dark'],['catppuccin','Catppuccin Mocha','dark'],['gruvbox','Gruvbox','dark'],
  ['nord','Nord','dark'],['one-dark','One Dark','dark'],['solarized','Solarized Dark','dark'],
  ['latte','Catppuccin Latte','light'],['gruvbox-light','Gruvbox Light','light'],['solarized-light','Solarized Light','light']];
// Only locally defined path data is used in icons; API data is always text.
export const $ = id => document.getElementById(id);
export const all = selector => [...document.querySelectorAll(selector)];
export const root = document.documentElement;
export function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}
export function group(cls, ...nodes) {
  const node = el('div', cls);
  node.append(...nodes);
  return node;
}
export function button(label, action, cls = 'secondary', iconName) {
  const b = el('button', cls, label);
  b.onclick = action;
  if (iconName) b.prepend(icon(iconName));
  return b;
}
export function pressed(node, on) { node.setAttribute('aria-pressed', String(on)); }
export function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem('verd.' + key)) ?? fallback; }
  catch { return fallback; }
}
export function save(key, value) {
  try { localStorage.setItem('verd.' + key, JSON.stringify(value)); }
  catch { toast('Local storage unavailable. Changes last until you close verd.'); }
}
export async function request(action, args = []) {
  const host = window.go?.main?.App;
  if (!host) throw Error('Open verd Desktop to connect to the CLI.');
  const response = await host.Request(action, args);
  if (response?.schema_version !== 1) throw Error('Update verd and Desktop to matching versions.');
  if (!response.ok) throw Error(response.error?.message || 'Request failed.');
  return response.result;
}
export const message = err => err?.message || String(err);

let toastTimer;
// Pass actions as [label, fn] pairs. A message that needs an answer stays longer.
export function toast(text, ...actions) {
  const stay = actions[0]?.stay && actions.shift();
  const node = $('toast');
  const hide = () => node.hidden = true;
  // An open dialog covers everything outside it, messages too.
  const over = [...document.querySelectorAll('dialog[open]')].at(-1) || document.body;
  if (node.parentElement !== over) over.append(node);
  node.hidden = true;
  node.replaceChildren(el('span','',text),...actions.map(([label,fn]) => button(label,() => { hide(); fn(); },'')));
  node.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hide,stay ? 30000 : actions.length ? 7000 : Math.max(2600,text.length * 70));
}
// Codeforces colours: newbie, pupil, specialist, expert, master, grandmaster, legend.
export const ratingHelp = 'Difficulty rating. 800 is the easiest, 3500 the hardest.';
export const ratingClass = n => 'num r' + (n < 1200 ? 0 : n < 1400 ? 1 : n < 1600 ? 2 : n < 1900 ? 3 : n < 2100 ? 4 : n < 2400 ? 5 : 6);
export const mac = /Mac/.test(navigator.platform);
export const mod = mac ? '⌘' : 'Ctrl ';
export async function copy(text, says = 'Copied.') {
  try {
    if (window.runtime?.ClipboardSetText) {
      if (!await window.runtime.ClipboardSetText(text)) throw Error('Clipboard unavailable');
    } else await navigator.clipboard.writeText(text);
    toast(says);
  } catch { toast('Clipboard unavailable. Select and copy the text manually.'); }
}
export function block(label, text = '') {
  const b = button('', () => copy(text), '', 'copy');
  b.title = 'Copy ' + label;
  b.setAttribute('aria-label', b.title);
  return group('block',group('row',label,b),el('pre','',text));
}

const paths = {
  find:'M4 6h16M4 11h5M4 16h4M18 14.5a4 4 0 1 1-8 0 4 4 0 0 1 8 0m-1.2 2.8L20.5 21',
  timer:'M12 8.5V13l3 2M9.5 2.5h5M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16',
  theme:'M12 3a9 9 0 1 0 0 18V3zM12 7h4M12 11h6M12 15h5',
  home:'M4 11l8-7 8 7v9h-5v-6H9v6H4z',plus:'M12 5v14M5 12h14',trash:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',edit:'M4 20l1-5L16 4l4 4L9 19z',
  help:'M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3v.1M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
  submit:'M3 10L21 3l-7 18-3-8zM11 13L21 3',
  expand:'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5',
  code:'M7 7l-5 5 5 5m10-10 5 5-5 5m-3-14-4 18',
  disk:'M4 3h13l4 4v14H3V3h1m3 0v7h9V3M7 21v-7h10v7',
  terminal:'M4 4h16q1 0 1 1v14q0 1-1 1H4q-1 0-1-1V5q0-1 1-1M7 9l3 3-3 3m6 0h4',
  up:'M6 15l6-6 6 6',
  library:'M4 4v16M9 4v16M14 4l6 15M14 16l5-2',
  save:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z',
  contest:'M7 4h10v5a5 5 0 0 1-10 0zM7 6H3q0 5 4.500 5M17 6h4q0 5-4.500 5M12 14v4M8 20h8',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l4 2',
  setup:'M12 6Q8 3 3 5v14q5-2 9 1 4-3 9-1V5q-5-2-9 1v14',
  settings:'M4 6h10m4 0h2M4 12h3m4 0h9M4 18h8m4 0h4M18 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0M11 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0M16 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  refresh:'M20 11a8 8 0 0 0-14-4L4 9M4 4v5h5m-5 4a8 8 0 0 0 14 4l2-2m0 5v-5h-5',
  filter:'M3 5h18M6 12h12M9 19h6',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6',
  prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
  panel:'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2M9 4v16',
  copy:'M10 9h9q2 0 2 2v8q0 2-2 2h-9q-2 0-2-2v-8q0-2 2-2M15 6V5q0-2-2-2H5Q3 3 3 5v8q0 2 2 2',
  file:'M6 3h8l5 5v13H6zM14 3v6h5M9 13h7m-7 4h5',
  play:'M6 4v16l14-8z',stop:'M5 5h14v14H5z',
  external:'M13 4h7v7m0-7L10 14M8 5H5q-1 0-1 1v13q0 1 1 1h13q1 0 1-1v-3',
  close:'M6 6l12 12M6 18 18 6',
  folder:'M3 5h7l2 3h9v12H3z',
  solved:'M4 12l5 5L20 6',attempted:'M12 4a8 8 0 1 1 0 16V4z',
  memory:'M5 5h14v14H5zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3M9 9h6v6H9z',
  chart:'M4 20v-7m8 7V4m8 16V9',
  commands:'M4 6l6 6-6 6m9 0h7',
  redo:'M3 10a9 9 0 1 1 2 8m-2-13v5h5m4-2v5l3 2'
};
export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  const path = document.createElementNS(svg.namespaceURI,'path');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('class','icon');
  path.setAttribute('d',paths[name]);
  svg.append(path);
  return svg;
}
export function decorate() {
  for (const node of all('nav button')) {
    node.title ||= node.textContent;
    node.setAttribute('aria-label',node.textContent);
  }
  for (const node of all('[data-icon]')) node.prepend(icon(node.dataset.icon));
  $('commands').querySelector('kbd').textContent = mod + 'K';
  for (const close of all('dialog > header button')) close.onclick = () => close.closest('dialog').close();
}

const defaults = {
  theme:'system', surface:'matte', font:'sans', size:'16', density:'regular',
  spoilers:false, vim:false, vimrc:'', reduce:false, after:'stay', intelligence:'off',
  statementView:'auto', statementWidth:30, testHeight:40, autosave:true, showTimer:true,
  codeSize:15, starter:'auto', indent:'4', wrap:false, relative:false, brackets:true
};
export const prefs = {...defaults};
const options = {
  statementView:['auto','visible','hidden'],
  theme:['system',...themes.map(([id]) => id)], surface:['matte','glass','solid'], font:['sans','serif','mono'],
  size:['14','16','18','20'], density:['regular','compact'], after:['stay','open'], intelligence:['off','manual','auto'], indent:['2','4','tab'], starter:['auto','short','full']
};
const ranges = {statementWidth:[24,50],testHeight:[20,65],codeSize:[11,26]};
function knownSettings(values) {
  const safe = {};
  for (const key of Object.keys(defaults)) {
    const value = values?.[key];
    if (ranges[key]) {
      const [min,max] = ranges[key];
      if (Number.isInteger(value) && value >= min && value <= max) safe[key] = value;
    } else if (key === 'vimrc') {
      if (typeof value === 'string' && fitsVimrc(value)) safe[key] = value;
    } else if (options[key]?.includes(value) || (!options[key] && typeof value === 'boolean')) safe[key] = value;
  }
  return safe;
}
let nativeSettings = false, pending = Promise.resolve();
export function persist() {
  const values = knownSettings(prefs);
  if (!nativeSettings) { save('prefs',values); return; }
  // Preserve click order even when a previous save is still syncing to disk.
  pending = pending.then(async () => {
    try {
      await request('savePreferences',[JSON.stringify(values)]);
      try { localStorage.removeItem('verd.prefs'); } catch {}
    } catch {
      save('prefs',values);
      toast('Could not update desktop.json. Check your config directory.');
    }
  });
  return pending;
}
export async function restorePreferences() {
  const old = knownSettings(load('prefs',null));
  // Legacy storage predates language servers; never migrate an implicit opt-in.
  delete old.intelligence;
  if (window.go?.main?.App) {
    try {
      const {exists,preferences} = await request('preferences');
      nativeSettings = true;
      if (exists) {
        Object.assign(prefs,knownSettings(preferences));
        return;
      }
    } catch {
      toast('Could not read desktop.json. Using local settings for now.');
    }
  }
  Object.assign(prefs,old);
  if (nativeSettings && Object.keys(old).length) await persist();
}
// Too narrow for the statement beside the code. Counted in letters, not pixels:
// extra large text on a small laptop has as little room as a small window.
class Narrow extends EventTarget {
  matches = false;
  check() {
    const now = innerWidth / prefs.size < 55;
    root.toggleAttribute('data-narrow',now);
    if (now === this.matches) return;
    this.matches = now;
    this.dispatchEvent(new Event('change'));
  }
}
export const narrow = new Narrow();
window.addEventListener('resize',() => narrow.check());
const light = matchMedia('(prefers-color-scheme: light)');
export const themeName = id => id === 'system' ? 'Match system' : themes.find(t => t[0] === id)[1];
export const isLight = () => themes.find(t => t[0] === root.dataset.theme)?.[2] === 'light';
function apply() {
  root.dataset.theme = prefs.theme === 'system' ? (light.matches ? 'day' : 'dark') : prefs.theme;
  for (const key of ['surface','font','density','reduce']) root.dataset[key] = prefs[key];
  root.dataset.size = prefs.size;
  root.style.fontSize = prefs.size + 'px';
  narrow.check();
  root.style.setProperty('--code-size',prefs.codeSize + 'px');
  save('boot',[root.dataset.theme,prefs.size]);
  for (const key of ['font','size','density','after','intelligence','starter']) $(key).value = prefs[key];
  for (const key of ['spoilers','vim','reduce','autosave','showTimer']) $(key).checked = prefs[key];
  $('themeOpen').textContent = themeName(prefs.theme);
  for (const b of all('button[data-surface]')) pressed(b,b.dataset.surface === prefs.surface);
  document.dispatchEvent(new Event('verd:prefs'));
}
export let change;
export function appearance(onChange) {
  $('intelligenceNote').after(languageToolsUI());
  apply();
  light.addEventListener('change',apply);
  change = update => {
    Object.assign(prefs,update);
    persist();
    apply();
    onChange();
  };
  for (const b of all('button[data-surface]')) b.onclick = () => change({surface:b.dataset.surface});
  for (const input of all('#prefs input[id],#prefs select[id]')) {
    input.onchange = () => change({[input.id]:input.type === 'checkbox' ? input.checked : input.value});
  }
  // Larger text means larger code too; the editor options can still part them.
  // Large lines no longer fit, and sliding sideways hides where they begin. Smaller text gives back what this switched on.
  let lent = false;
  $('size').onchange = () => {
    const size = $('size').value, large = size >= 20;
    if (large && !prefs.wrap) lent = true;
    change({size,codeSize:Math.round(15 * size / 16),wrap:large || prefs.wrap && !lent});
    if (!large) lent = false;
  };
  $('reset').onclick = () => change(defaults);
  $('settings').onclick = () => $('prefs').showModal();
}

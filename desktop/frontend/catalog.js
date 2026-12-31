/* The problem list: a ruled sheet over the in-memory archive. Only the rows in
   view exist in the DOM, so 12,000 problems cost the same as 20. */
import {core} from './topics.js';
import {search, names, download, onArchive, archive, lookup, ready, loadArchive} from './archive.js';
import {show, page, onPage} from './pages.js';
import {$, all, el, button, group, icon, pressed, load, save, prefs, root, message, toast, copy, ratingClass, ratingHelp} from './ui.js';
import * as reading from './reader.js';

const labels = {library:'Problems', saved:'Saved', recent:'Recent'};
const collections = {saved:load('saved',[]), recent:load('recent',[])};
export const sourceName = p => p.id === '0First' ? 'Offline lesson' : p.source === 'cses' ? 'CSES' : 'Codeforces';
export const reference = p => p.id === '0First' ? p.id : p.url || p.id;
// Source, ID, then the name when the statement is not on screen. Narrow bars drop the source first.
export function crumb(p, named) {
  $('crumb').replaceChildren(el('span','crumbSource',sourceName(p) + '  /  '),el('strong','',p.id === '0First' ? 'Lesson' : p.id),named && p.name ? '  /  ' + p.name : '');
  $('crumb').title = (p.name || p.id) + ' (back to the list)';
}
export const isReference = q => /^(?:\d+[a-z]\d*|cses:?\d+|0first|https?:\/\/\S+)$/i.test(q);
const idOf = q => q.replace(/^cses:?(\d+)$/i,'cses:$1').replace(/^(\d+)([a-z]\d*)$/i,(_,n,l) => n + l.toUpperCase());
// Collections keep a snapshot; the archive knows the live status and rating.
const live = item => ({...item,...lookup(item.id),at:item.at});
export const recents = () => collections.recent.map(live);

const fresh = () => ({query:'',source:'',status:'',min:0,max:0,tag:'',sort:'',top:0,cursor:0});
const states = {library:fresh(), saved:fresh(), recent:fresh()};
let view = 'library', state = states.library;
let openProblem, active, current, loadError = '', syncing = false;
// Fetch a statement before it is asked for, where the reader supports it.
export const prefetch = p => { if (p) reading.prefetch?.(reference(p)); };

/* ---------- One row anatomy: ID, name over topics, rating, status ---------- */
const marks = {solved:'Solved',attempted:'Attempted: you have submitted it, but not solved it yet'};
function shell(tag) {
  const node = el(tag,'problem');
  node.parts = ['pid','ptitle cut','prating num','pmark','psub cut'].map(cls => el('span',cls));
  node.append(...node.parts);
  return node;
}
function highlight(node, text, terms) {
  const low = text.toLowerCase(), hits = [];
  for (const t of terms) {
    for (let at = low.indexOf(t); at >= 0; at = low.indexOf(t,at + t.length)) hits.push([at,at + t.length]);
  }
  if (!hits.length) { node.textContent = text; return; }
  hits.sort((a,b) => a[0] - b[0]);
  const out = [];
  let from = 0;
  for (const [a,b] of hits) {
    if (b <= from) continue;
    const start = Math.max(a,from);
    out.push(text.slice(from,start),el('mark','',text.slice(start,b)));
    from = b;
  }
  out.push(text.slice(from));
  node.replaceChildren(...out);
}
function setStatusMark(node, s) {
  if (node.dataset.status === s) return;
  node.dataset.status = s;
  node.className = 'pmark ' + (s === 'solved' ? 'good' : s ? 'warn' : '');
  node.title = marks[s] || '';
  node.replaceChildren(...s ? [icon(s)] : []);
}
function fill(node, p, {terms = [], note = ''} = {}) {
  const [pid,title,rating,status,sub] = node.parts;
  const rated = !prefs.spoilers && p.rating > 0;
  const topics = prefs.spoilers ? '' : (p.tags || []).filter(t => !t.startsWith('*')).join(', ');
  pid.textContent = p.id === '0First' ? 'Lesson' : p.id;
  highlight(title,p.name || p.id,terms);
  title.title = p.name || '';
  rating.title = rated ? ratingHelp : '';
  rating.className = 'prating ' + (rated ? ratingClass(p.rating) : 'num');
  rating.textContent = rated ? p.rating : '';
  sub.textContent = note || topics || (p.source === 'cses' ? 'CSES' : '');
  sub.classList.toggle('note',Boolean(note));
  const s = marks[p.status] ? p.status : '';
  setStatusMark(status,s);
  node.setAttribute('aria-label',[sourceName(p),p.id,p.name,rated ? 'rated ' + p.rating : '',s,note].filter(Boolean).join(', '));
}
// For other pages: the same row, as a button that opens the problem.
export function problemRow(p, {note = '', terms} = {}) {
  const known = lookup(p.id);
  const data = known ? {...p,...known} : p;
  const node = shell('button');
  node.type = 'button';
  fill(node,data,{note,terms});
  node.onclick = () => openProblem?.(reference(data));
  node.onpointerenter = node.onfocus = () => prefetch(data);
  return node;
}
// The palette lists options rather than buttons.
export function problemOption(p, terms) {
  const node = shell('div');
  node.setAttribute('role','option');
  fill(node,p,{terms});
  return node;
}

/* ---------- Virtual list ---------- */
let items = [], tops, terms = [], stale = true, rowH = 52, headH = 28, viewH = 0, scrolled = 0, version = 0;
const pool = [];
const sheet = el('div','sheet-rows');
sheet.setAttribute('role','presentation');

function measure() {
  const rem = parseFloat(root.style.fontSize) || 16;
  rowH = Math.round(rem * (prefs.density === 'compact' ? 1.875 : 3.25));
  headH = Math.round(rem * 1.75);
  $('results').style.setProperty('--row',rowH + 'px');
  $('results').style.setProperty('--head',headH + 'px');
}
const offset = i => tops ? tops[i] : i * rowH;
const height = i => items[i].head ? headH : rowH;
function indexAt(y) {
  if (!tops) return Math.floor(y / rowH);
  let lo = 0, hi = items.length;
  while (lo < hi) { const mid = lo + hi >> 1; if (tops[mid+1] <= y) lo = mid + 1; else hi = mid; }
  return lo;
}
function slot() {
  const node = shell('div');
  node.id = 'row' + pool.length;
  sheet.append(node);
  pool.push(node);
}
function paintRow(node, i) {
  const item = items[i];
  node.className = 'problem ' + (item.head ? 'head' : item.open ? 'open' : '');
  node.setAttribute('role',item.head ? 'presentation' : 'option');
  const [pid,title,rating,status,sub] = node.parts;
  if (item.head) {
    pid.textContent = rating.textContent = sub.textContent = '';
    setStatusMark(status,'');
    title.textContent = item.head;
    node.removeAttribute('aria-label');
    return;
  }
  if (item.open) {
    const link = /^http/i.test(item.open);
    pid.textContent = '↵';
    title.textContent = 'Open ' + (link ? item.p?.id || 'this link' : item.open);
    rating.textContent = '';
    setStatusMark(status,'');
    sub.textContent = item.p?.name || (link ? item.open : 'Press Enter to fetch it');
    sub.classList.add('note');
    node.setAttribute('aria-label',title.textContent + ', ' + sub.textContent);
  } else fill(node,item.p,{terms});
  node.querySelector('.unsave')?.remove();
  if (view === 'saved' && item.p && !item.open) {
    const b = button('Remove',null,'unsave link');
    b.title = 'Remove from Saved';
    b.setAttribute('aria-label',b.title + ': ' + item.p.id);
    b.tabIndex = -1;
    node.append(b);
  }
  node.setAttribute('aria-posinset',i + 1);
  node.setAttribute('aria-setsize',items.length);
}
// Out of the list without opening the problem first.
function unsave(p) {
  const before = collections.saved;
  const set = list => { collections.saved = list; save('saved',list); bookmarkState(); update({keep:true}); };
  set(before.filter(item => item.id !== p.id));
  toast('Removed ' + p.id + ' from Saved.',['Undo',() => set(before)]);
}
function render() {
  if (!items.length) return;
  if (!viewH) viewH = $('results').clientHeight;
  const over = 4;
  const first = Math.max(0,indexAt(scrolled) - over);
  const last = Math.min(items.length,indexAt(scrolled + (viewH || 800)) + 1 + over);
  if (pool.length < last - first) {
    while (pool.length < last - first) slot();
    version++;
  }
  const used = new Set();
  let cursorID = '';
  for (let i = first; i < last; i++) {
    const node = pool[i % pool.length];
    used.add(node);
    if (node.index !== i || node.version !== version) {
      paintRow(node,i);
      node.index = i;
      node.version = version;
      node.style.transform = 'translateY(' + offset(i) + 'px)';
      node.hidden = false;
    }
    const item = items[i];
    const on = i === state.cursor && !item.head;
    node.setAttribute('aria-selected',String(on));
    node.setAttribute('aria-current',String(Boolean(active && !item.head && (item.p?.id || item.open) === active)));
    if (on) cursorID = node.id;
  }
  for (const node of pool) if (!used.has(node) && !node.hidden) { node.hidden = true; node.index = -1; }
  for (const id of ['results','search']) {
    if (cursorID) $(id).setAttribute('aria-activedescendant',cursorID);
    else $(id).removeAttribute('aria-activedescendant');
  }
}
function scrollList(y) {
  scrolled = Math.max(0,y);
  $('results').scrollTop = scrolled;
}

/* ---------- What the list holds ---------- */
const filtering = s => Boolean(s.source || s.status || s.min || s.max || s.tag);
const startOfDay = t => new Date(t).setHours(0,0,0,0);
function day(at) {
  if (!at) return 'Earlier';
  const n = Math.round((startOfDay(Date.now()) - startOfDay(at)) / 864e5);
  if (n <= 0) return 'Today';
  if (n === 1) return 'Yesterday';
  if (n < 7) return n + ' days ago';
  return new Date(at).toLocaleDateString(undefined,{day:'numeric',month:'long'});
}
function collect(s) {
  if (view === 'library') return search(s);
  // Saved and Recent keep their own order unless a sort or a query asks otherwise.
  const own = collections[view];
  const mine = new Map(own.map(item => [item.id,item]));
  const q = s.query.trim().toLowerCase();
  const {hits,corrected,level} = search(s);
  let found = hits.filter(p => mine.has(p.id)).map(p => ({...p,at:mine.get(p.id).at}));
  // Problems outside the archive (the offline lesson) still match by text.
  const outside = filtering(s) ? [] : own.filter(p => !lookup(p.id) && (p.id + ' ' + p.name).toLowerCase().includes(q));
  if (!s.sort && !q) {
    const by = new Map([...found,...outside].map(p => [p.id,p]));
    found = own.map(item => by.get(item.id)).filter(Boolean);
  } else found.push(...outside);
  return {hits:found,corrected,level};
}
function layoutItems(hits) {
  const q = state.query.trim();
  items = [];
  tops = undefined;
  let heading;
  const dated = view === 'recent' && !q && !state.sort;
  for (const p of hits) {
    if (dated && day(p.at) !== heading) items.push({head:heading = day(p.at)});
    items.push({p});
  }
  if (isReference(q)) {
    const link = /^http/i.test(q);
    const id = link ? '' : idOf(q);
    const bare = u => u.replace(/\/$/,'');
    const known = lookup(id) || (link && archive().find(p => bare(p.url) === bare(q))) || undefined;
    items = items.filter(item => !item.p || item.p.id !== (known?.id || id));
    // 1800C may exist only as 1800C1 and 1800C2; those are what was meant.
    if (known || !hits.some(p => p.key.startsWith(id.toLowerCase()))) items.unshift({open:link ? q : id,p:known});
  }
  if (dated) {
    tops = [0];
    for (let i = 0; i < items.length; i++) tops.push(tops[i] + height(i));
  }
}

function emptyState(q) {
  let text, fix;
  if (loadError) {
    text = loadError;
    fix = button('Try again',() => { loadError = ''; update(); first(); });
  } else if (!ready() && view === 'library') {
    text = 'Loading the problem list…';
  } else if (!archive().length && view === 'library') {
    text = 'There are no problems on this computer yet. verd keeps a copy of the list so search works offline.';
    fix = button(syncing ? 'Downloading…' : 'Download the problem list',sync,'primary');
    fix.id = 'download';
    fix.disabled = syncing;
  } else if (view !== 'library' && !collections[view].length) {
    text = view === 'saved' ? 'Nothing saved yet. Open a problem and press Save at the top (or the B key) to keep it here.' : 'Problems you open are listed here, newest first.';
    fix = button('Browse problems',() => setView('library'));
  } else if (state.source === 'cses' && view === 'library' && !archive().some(p => p.source === 'cses')) {
    text = 'The CSES list is not on this computer yet. You can also open a CSES problem by its number or link.';
    fix = button(syncing ? 'Downloading…' : 'Download it',sync,'primary');
    fix.disabled = syncing;
  } else if (filtering(state) && collect({...fresh(),query:state.query}).hits.length) {
    text = q ? 'Problems match “' + q + '”, but your filters hide all of them.' : 'No problem passes all of these filters.';
    fix = button('Clear filters',clearFilters);
  } else {
    text = 'No ' + (view === 'library' ? '' : view + ' ') + 'problem matches “' + q + '”. Try part of the name, a topic or an ID like 1400A.';
    fix = button('Clear search',() => { $('search').value = ''; typed(); $('search').focus(); });
  }
  return group('empty',el('p','',text),...fix ? [fix] : []);
}

function chips() {
  const s = state, list = [];
  const off = (label, patch) => {
    const b = button(label + ' ×',() => { Object.assign(state,patch); controls(); update(); },'chip');
    b.setAttribute('aria-label','Remove filter ' + label);
    list.push(b);
  };
  if (s.status) off(s.status[0].toUpperCase() + s.status.slice(1),{status:''});
  // Difficulty and topic already show in their own menus.
  const shown = Boolean(s.min || s.max) + Boolean(s.tag);
  $('level').classList.toggle('on',Boolean(s.min || s.max));
  $('topic').classList.toggle('on',Boolean(s.tag));
  const n = list.length;
  $('chips').replaceChildren(...list);
  $('chips').hidden = !n || !$('filterbar').hidden;
  $('clear').hidden = !n && !shown && !s.source;
  $('filters').classList.toggle('on',n > 0);
  $('filters').dataset.count = n || '';
  $('filters').title = n ? 'Filter problems (' + n + ' active)' : 'Filter problems';
}

// keep: an update the user did not ask for must not move the list under them.
function update({keep = false} = {}) {
  if (page() !== 'problem') { stale = true; return; }
  stale = false;
  const q = state.query.trim();
  const at = items[state.cursor]?.p?.id;
  const {hits,corrected,level} = ready() ? collect(state) : {hits:view === 'library' ? [] : collections[view],corrected:''};
  terms = (corrected || q).toLowerCase().split(/\s+/).filter(t => t && !/^[<>]?=?\d{3,4}(-\d{3,4})?$/.test(t));
  layoutItems(hits);
  chips();
  const note = $('corrected');
  note.hidden = !corrected && !level;
  note.textContent = [corrected && 'Showing results for “' + corrected + '”.',level].filter(Boolean).join(' ');
  if (!syncing) $('count').textContent = archive().length || view !== 'library' ? hits.length.toLocaleString() : '';
  $('count').title = hits.length.toLocaleString() + ' of ' + archive().length.toLocaleString() + ' problems';
  const none = ready() && !archive().length;
  $('blank').querySelector('h2').textContent = none ? 'Problems open here' : 'Pick a problem from the list';
  $('blank').querySelector('p').textContent = none ? 'Download the list to start, or paste a Codeforces or CSES link into the search box.' : 'Use the arrow keys and Enter, or paste a Codeforces or CSES link into the search box.';
  const list = $('results');
  version++;
  if (!items.length) {
    list.removeAttribute('role');
    list.replaceChildren(emptyState(q));
    list.tabIndex = -1; // nothing to move through, so Tab goes to its button
    for (const id of ['results','search']) $(id).removeAttribute('aria-activedescendant');
    scrolled = 0;
    return;
  }
  if (sheet.parentElement !== list) { list.tabIndex = 0; list.setAttribute('role','listbox'); list.replaceChildren(sheet); }
  sheet.style.height = offset(items.length - 1) + height(items.length - 1) + 'px';
  if (keep) {
    const i = at ? items.findIndex(item => item.p?.id === at) : -1;
    state.cursor = i >= 0 ? i : Math.min(state.cursor,items.length - 1);
  } else {
    state.cursor = 0;
    if (scrolled) scrollList(0);
  }
  if (items[state.cursor]?.head) state.cursor++;
  render();
}
export function renderRows() {
  const at = scrolled / rowH;
  measure();
  update({keep:true});
  if (items.length) scrollList(at * rowH);
}

// Instant on the first keystroke of a frame; a burst inside one frame runs once more.
let frame = 0, again = false;
function typed() {
  state.query = $('search').value;
  // "easy strings" typed under Medium and dp means easy strings.
  if (state.query && (state.min || state.max || state.tag)) {
    const said = names(state.query);
    const patch = {...(said.level ? {min:0,max:0} : {}),...(said.topic ? {tag:''} : {})};
    if (Object.keys(patch).some(k => state[k])) { Object.assign(state,patch); controls(); }
  }
  if (frame) { again = true; return; }
  update();
  frame = requestAnimationFrame(flush);
}
function flush() {
  cancelAnimationFrame(frame);
  frame = 0;
  if (again) { again = false; update(); }
}

/* ---------- Moving and opening ---------- */
function moveTo(i, way = 1) {
  if (!items.length) return;
  i = Math.max(0,Math.min(i,items.length - 1));
  if (items[i].head) i += i + way >= 0 ? way : 1;
  state.cursor = i;
  if (!viewH) viewH = $('results').clientHeight || 600;
  const top = items[i - 1]?.head ? offset(i - 1) : offset(i), bottom = offset(i) + height(i);
  if (top < scrolled) scrollList(top);
  else if (bottom > scrolled + viewH) scrollList(bottom - viewH);
  render();
}
export function listMove(how, times = 1) {
  const per = Math.max(1,Math.floor(viewH / rowH) - 1), half = Math.max(1,per >> 1);
  if (how === 'first') moveTo(0);
  else if (how === 'last') moveTo(items.length - 1,-1);
  else {
    const by = {down:times,up:-times,pageDown:per,pageUp:-per,halfDown:half,halfUp:-half}[how];
    moveTo(state.cursor + by,Math.sign(by));
  }
  prefetch(items[state.cursor]?.p);
}
function closeDrawer() {
  if (!document.body.classList.contains('browsing')) return false;
  document.body.classList.remove('browsing');
  // The solution is what you are looking at now, not that list.
  for (const b of all('nav [data-view]')) pressed(b,b.dataset.view === 'library');
  document.querySelector('.cm-content')?.focus();
  return true;
}
export function openItem(item) {
  if (!item || item.head) return;
  const p = item.p;
  // Reopening the problem on screen would throw away the undo history.
  if (p && p.id === current?.id && page() === 'problem' && !$('detail').hidden) {
    if (!closeDrawer()) $('reader').focus();
    return;
  }
  const blocked = reading.dirty();
  openProblem(item.open || reference(p));
  if (blocked) return;
  // An ID was a way to jump, not a search: put the whole list back around it.
  if (item.open && isReference(state.query.trim())) {
    state.query = $('search').value = '';
    active = p?.id || item.open;
    update();
    return reveal();
  }
  // Selected at once, before the statement arrives.
  active = p?.id || item.open;
  render();
}
// Alt+Up and Alt+Down: the neighbour of the open problem in the current list.
export function step(by) {
  if (stale) update({keep:true});
  const id = active || current?.id;
  let i = items.findIndex(item => !item.open && item.p?.id === id);
  if (i < 0) i = by > 0 ? -1 : items.length;
  do i += by; while (items[i]?.head);
  if (!items[i]) return toast(by > 0 ? 'That was the last problem in this list.' : 'That was the first problem in this list.');
  moveTo(i,by);
  openItem(items[i]);
}

/* ---------- Views, filters, sync ---------- */
// The quick menu names whatever range is on, also one made with the exact filters.
function shownRange(s) {
  const level = $('level');
  level.querySelector('.own')?.remove();
  level.value = preset(s);
  if ((s.min || s.max) && !level.value) {
    const range = new Option(s.min && s.max ? s.min + '–' + s.max : s.min ? s.min + ' and up' : 'Up to ' + s.max,'own');
    range.className = 'own';
    level.append(range);
    level.value = 'own';
  }
}
function controls() {
  const s = state;
  $('search').value = s.query;
  $('status').value = s.status;
  $('from').value = s.min || '';
  $('to').value = s.max || '';
  $('topic').value = s.tag;
  shownRange(s);
  $('sort').value = s.sort;
  for (const b of all('[data-source]')) pressed(b,b.dataset.source === s.source);
}
function clearFilters() {
  Object.assign(state,{source:'',status:'',min:0,max:0,tag:''});
  controls();
  update();
}
// Bring the open problem into view, for a drawer opened over its editor.
export function reveal() {
  const i = items.findIndex(item => item.p?.id === active);
  if (i >= 0) moveTo(i);
}
// The keyboard goes to the list, with the problem you were on under it.
export function backToList() {
  if (document.body.classList.contains('focus')) $('panel').click();
  document.body.classList.remove('browsing');
  $('results').focus();
  reveal();
}
// The topic you are looking at, when you start a problem from its list.
export const topicShown = () => states.library.tag;
// Shows the library narrowed to `filters`, for a problem opened from another page.
export function browse(filters) {
  states.library = {...fresh(),...filters};
  if (view === 'library') state = states.library;
  setView('library');
}
export function setView(name) {
  flush();
  state.top = scrolled;
  if (name !== view) { $('filterbar').hidden = true; $('filters').setAttribute('aria-expanded','false'); }
  view = name;
  state = states[view];
  for (const b of all('nav [data-view]')) pressed(b,b.dataset.view === name);
  $('view').textContent = labels[view];
  $('search').placeholder = view === 'library' ? 'Name, topic, ID or URL' : 'Search ' + view + ' problems';
  $('refresh').hidden = view !== 'library';
  $('copyList').hidden = view !== 'saved';
  controls();
  const {cursor,top} = state;
  items = [];
  update();
  if (items.length) {
    state.cursor = Math.min(cursor,items.length - 1);
    if (items[state.cursor].head) state.cursor++;
    scrollList(top);
    render();
  }
}
function select(id, label, options) {
  const node = el('select');
  node.id = id;
  node.replaceChildren(...options.map(([value,text]) => new Option(text,value)));
  const wrap = el('label','',label);
  wrap.append(node);
  return wrap;
}
const presets = [['Easy',0,1200],['Medium',1300,1700],['Hard',1800,0]];
const preset = s => presets.find(([,min,max]) => s.min === min && s.max === max)?.[0] || (s.min === s.max && s.min ? String(s.min) : '');
function filterControls() {
  const ratings = [['','Any']];
  for (let r = 800; r <= 3500; r += 100) ratings.push([r,r]);
  const clear = button('Clear filters',clearFilters,'link');
  clear.id = 'clear';
  $('filterbar').append(group('controls',
    select('status','Status',[['','Any'],['unsolved','Unsolved'],['attempted','Attempted'],['solved','Solved']]),
    select('sort','Order',[['','Default'],['rating','Easiest first'],['-rating','Hardest first'],['solves','Most solved']]),
    select('from','Rating from',ratings),select('to','Rating to',ratings)),clear);
  // The two ways people narrow a list first, so they are never behind a button.
  const quick = (id, name, options) => {
    const node = select(id,'',options).firstElementChild;
    node.setAttribute('aria-label',name);
    return node;
  };
  $('browse').append(
    quick('level','Difficulty',[['','Any difficulty'],...presets.map(([name,min,max]) => [name,name + (min ? max ? ' (' + min + '–' + max + ')' : ' (' + min + '+)' : ' (to ' + max + ')')])]),
    quick('topic','Topic',[['','Any topic']]));
  const exact = el('optgroup');
  exact.label = 'Exactly';
  exact.append(...ratings.slice(1).map(([r]) => new Option(r,r)));
  $('level').append(exact);
  $('level').onchange = () => {
    if ($('level').value === 'own') return;
    const [,min,max] = presets.find(l => l[0] === $('level').value) || ['',+$('level').value || 0,+$('level').value || 0];
    Object.assign(state,{min,max});
    controls();
    update();
  };
  const set = (id, key, number) => $(id).onchange = () => {
    state[key] = number ? Number($(id).value) : $(id).value;
    // A range typed backwards is still a range.
    if (state.min && state.max && state.min > state.max) {
      if (key === 'min') state.max = state.min; else state.min = state.max;
      controls();
    }
    shownRange(state);
    update();
  };
  set('status','status'); set('sort','sort'); set('from','min',true); set('to','max',true); set('topic','tag');
}
function topics() {
  const counts = new Map();
  for (const p of archive()) for (const t of p.tags) counts.set(t,(counts.get(t) || 0) + 1);
  // The ones people practise first, then the rest, then the chapters of the CSES book.
  const chapters = new Set(archive().filter(p => p.source === 'cses').flatMap(p => p.tags));
  const list = [...counts].filter(([t]) => !t.startsWith('*')).sort((a,b) => a[0].localeCompare(b[0]));
  const option = ([t,n]) => new Option(t + ' (' + n.toLocaleString() + ')',t);
  const part = (label, rows) => {
    const g = el('optgroup');
    g.label = label;
    g.append(...rows.map(option));
    return rows.length ? [g] : [];
  };
  $('topic').replaceChildren(new Option('Any topic',''),
    ...part('Most practised',core.filter(t => counts.has(t)).map(t => [t,counts.get(t)])),
    ...part('More from Codeforces',list.filter(([t]) => !core.includes(t) && !chapters.has(t))),
    ...part('CSES chapters',list.filter(([t]) => chapters.has(t) && !core.includes(t))));
  $('topic').value = state.tag;
}
export async function sync() {
  if (syncing) return;
  syncing = true;
  const before = archive().length;
  $('refresh').disabled = true;
  $('refresh').classList.add('busy');
  $('count').textContent = 'Updating…';
  if (!before) update();
  try {
    await download();
    const n = archive().length - before;
    const cses = archive().some(p => p.source === 'cses');
    toast(!cses ? 'cses.fi could not be reached, so only Codeforces problems are listed.' : !before ? archive().length.toLocaleString() + ' problems downloaded.' :
      n > 0 ? n.toLocaleString() + (n === 1 ? ' new problem.' : ' new problems.') : 'The problem list is up to date.');
  } catch (err) { toast(message(err)); }
  finally {
    syncing = false;
    $('refresh').disabled = false;
    $('refresh').classList.remove('busy');
    // The button that was pressed is gone; the keyboard goes to what it brought.
    if (page() === 'problem' && document.activeElement === document.body) $('results').focus();
    update({keep:true});
  }
}
function first() {
  loadArchive().catch(err => { loadError = message(err); update(); });
}

export function focusSearch() {
  if (page() !== 'problem') show('problem');
  if (document.body.classList.contains('focus')) $('panel').click();
  if (document.body.classList.contains('coding')) document.body.classList.add('browsing');
  pressed($('panel'),false);
  $('search').focus();
  $('search').select();
}
function bookmarkState() {
  const saved = isSaved(current?.id);
  pressed($('bookmark'),saved);
  $('bookmark').lastChild.textContent = saved ? 'Saved' : 'Save';
  $('bookmark').title = (saved ? 'Remove saved problem' : 'Save problem') + ' (B)';
}
export function copyList() {
  const rows = items.filter(item => item.p), list = rows.map(({p}) => [p.id,p.name,!prefs.spoilers && p.rating ? '(' + p.rating + ')' : '',p.url].filter(Boolean).join(' '));
  return list.length ? copy(list.join('\n'),(list.length === 1 ? '1 problem' : list.length + ' problems') + ' copied, with links. Paste them into an email or a document.') : toast('Nothing to copy yet.');
}
// From a list on another page: keeps or drops a problem without opening it.
export function toggleSaved(p, quiet) {
  const before = collections.saved, had = isSaved(p.id);
  const {id,name,url,source,status,tags,rating} = {...p,...lookup(p.id)};
  const set = list => { collections.saved = list; save('saved',list); bookmarkState(); stale = true; };
  set(had ? before.filter(i => i.id !== id) : [{id,name,url,source,status,tags,rating,at:Date.now()},...before]);
  if (!quiet) toast(had ? 'Removed ' + id + ' from Saved.' : 'Saved ' + id + '.');
}
// The problem of the row under the mouse, or of the row the keyboard is on.
export function rowAt(target) {
  const node = target.closest?.('.problem') || [...$('results').querySelectorAll('.problem')].find(n => n.index === state.cursor);
  const item = node && items[node.index];
  return item?.p && !item.head && !item.open ? {node,p:item.p} : undefined;
}
export const isSaved = id => collections.saved.some(item => item.id === id);
export const currentProblem = () => current;
export function mark(p, toggle = false) {
  const moved = p && p.id !== active;
  current = p;
  active = p?.id;
  if (p) {
    const {id,name,url,source,status,tags,rating} = {...lookup(p.id),...p};
    const entry = {id,name,url,source,status,tags,rating,at:Date.now()};
    const key = toggle ? 'saved' : 'recent';
    const before = collections[key];
    const exists = before.some(item => item.id === id);
    const rest = before.filter(item => item.id !== id);
    if (!toggle || !exists) rest.unshift(entry);
    collections[key] = toggle ? rest : rest.slice(0,100);
    save(key,collections[key]);
    if (toggle) {
      const redraw = () => { bookmarkState(); if (view === 'saved') update({keep:true}); };
      redraw();
      toast(exists ? 'Removed ' + id + ' from Saved.' : 'Saved ' + id + '.',['Undo',() => {
        collections.saved = before;
        save('saved',before);
        redraw();
      }]);
    }
    // Recent is re-sorted the next time it is opened, so rows don't jump under the pointer.
  }
  bookmarkState();
  if (moved && !toggle) sight();
  render();
}
// Opened from somewhere else: the list shows where it is, without moving when it is in sight.
function sight() {
  if (stale) update({keep:true});
  const i = items.findIndex(item => !item.open && item.p?.id === active), tall = viewH || 600;
  if (i < 0) return;
  state.cursor = i;
  if (offset(i) < scrolled || offset(i) + height(i) > scrolled + tall) scrollList(offset(i) - tall / 3);
}

export function catalog(open) {
  openProblem = open;
  const list = $('results');
  const note = el('p','quiet');
  note.id = 'corrected';
  note.setAttribute('role','status');
  note.hidden = true;
  list.before(note);
  list.tabIndex = 0;
  list.setAttribute('aria-label','Problems');
  $('search').setAttribute('aria-controls','results');
  filterControls();
  measure();
  new ResizeObserver(([entry]) => {
    viewH = entry.contentRect.height;
    // Moved while hidden behind the editor: only now can the list scroll there.
    if (viewH && list.scrollTop !== scrolled) list.scrollTop = scrolled;
    if (viewH && !stale) render();
  }).observe(list);
  list.onscroll = () => { scrolled = list.scrollTop; render(); };
  list.onclick = e => {
    const node = e.target.closest('.problem');
    if (!node || !items[node.index] || items[node.index].head) return;
    if (e.target.closest('.unsave')) return unsave(items[node.index].p);
    state.cursor = node.index;
    openItem(items[node.index]);
  };
  list.onpointerover = e => prefetch(items[e.target.closest('.problem')?.index]?.p);
  list.onkeydown = e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const how = {ArrowDown:'down',ArrowUp:'up',PageDown:'pageDown',PageUp:'pageUp',Home:'first',End:'last'}[e.key];
    if (how) {
      e.preventDefault();
      if (how === 'up' && state.cursor <= (items[0]?.head ? 1 : 0)) return $('search').focus();
      listMove(how);
    } else if ((e.key === 'Enter' || e.key === ' ') && e.target === list) {
      e.preventDefault();
      openItem(items[state.cursor]);
    }
  };
  $('search').oninput = typed;
  $('search').onkeydown = e => {
    if (e.isComposing || e.altKey) return;
    const how = {ArrowDown:'down',ArrowUp:'up',PageDown:'pageDown',PageUp:'pageUp'}[e.key];
    if (how) { e.preventDefault(); flush(); listMove(how); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      flush();
      const q = state.query.trim();
      if (items.length) openItem(items[state.cursor]);
      else if (isReference(q)) openItem(items[0]?.p ? items[0] : {open:idOf(q)});
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if ($('search').value) { $('search').value = ''; typed(); }
      else list.focus();
    }
  };
  for (const b of all('[data-source]')) b.onclick = () => { state.source = b.dataset.source; controls(); update(); };
  $('filters').onclick = () => {
    $('filterbar').hidden = !$('filterbar').hidden;
    chips();
    $('filters').setAttribute('aria-expanded',String(!$('filterbar').hidden));
  };
  $('closeCatalog').onclick = closeDrawer;
  for (const b of all('nav [data-view]')) b.onclick = () => {
    const name = b.dataset.view;
    const has = c => document.body.classList.contains(c);
    if (has('coding') && view === name && has('browsing')) return closeDrawer();
    // From another page the list stands by itself, without the solution left behind.
    if (page() !== 'problem' && name !== 'library') document.dispatchEvent(new Event('verd:rest'));
    show('problem');
    // Asked after show(): from another page, that is what brings the open solution back.
    const coding = has('coding');
    if (coding) document.body.classList.add('browsing');
    else if (document.body.classList.contains('focus')) $('panel').click();
    setView(name);
    (name === 'library' ? $('search') : list).focus();
    if (coding) reveal();
  };
  document.addEventListener('focusin',e => {
    if (e.target.closest('main') && !e.target.closest('#crumb')) document.body.classList.remove('browsing');
  });
  $('catalog').addEventListener('keydown',e => {
    if (e.key === 'Escape' && document.body.classList.contains('browsing') && !(e.target === $('search') && $('search').value)) {
      e.preventDefault();
      e.stopPropagation();
      closeDrawer();
    }
  },true);
  // The crumb leads back to the list: a drawer over the editor, the list otherwise.
  const crumb = $('crumb');
  crumb.tabIndex = 0;
  crumb.setAttribute('role','button');
  crumb.onclick = () => {
    if (closeDrawer()) return;
    if (document.body.classList.contains('focus')) $('panel').click();
    if (document.body.classList.contains('coding')) document.body.classList.add('browsing');
    list.focus();
    reveal();
  };
  crumb.onkeydown = e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); crumb.click(); }
  };
  $('forget').onclick = () => {
    save('recent',collections.recent = []);
    if (view === 'recent') update();
    $('forget').textContent = 'Recent problems cleared';
  };
  $('refresh').onclick = sync;
  $('copyList').onclick = copyList;
  onPage('problem',() => {
    // The tour points at the search box and the update button.
    if (view !== 'library' && document.body.classList.contains('touring')) return setView('library');
    for (const b of all('nav [data-view]')) pressed(b,b.dataset.view === view);
    update({keep:true});
  });
  onArchive(() => {
    loadError = '';
    topics();
    update({keep:true});
  });
  if (ready()) topics();
  // The empty reader offers somewhere to start.
  const lucky = button('Pick one at my level',() => document.dispatchEvent(new Event('verd:pick')),'secondary');
  lucky.hidden = !archive().length;
  onArchive(() => lucky.hidden = !archive().length);
  $('blank').append(lucky);
  first();
  update();
}

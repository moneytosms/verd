import {$, load, el, group, button, root, request, message, prefs, ratingClass, toast} from './ui.js';
import {show, page, onPage} from './pages.js';
import {archive, pick, download, loadArchive, insights, forgetInsights, onArchive, lookup} from './archive.js';
import {reference, browse, reveal} from './catalog.js';
import {drills, record, levels, askDrill} from './drill.js';
import {meanings, core} from './topics.js';
import {rounds, describe} from './round.js';
import {date, calendar, ratingChart, ratingBars, verdictBar, rankName} from './charts.js';
import {row, ago} from './home.js';

let read, data, totals, failure = '', syncNote = '', syncing = false;
let sort = {key:'solved',dir:-1};
const count = n => (n || 0).toLocaleString();
const percent = n => Math.round((n || 0) * 100) + '%';
const section = (title, ...nodes) => {
  const node = el('section');
  node.append(group('head',el('h2','',title)),...nodes);
  return node;
};

async function sync(handle) {
  syncing = true;
  syncNote = 'Reading your submissions…';
  render();
  try {
    if (handle != null) await request('account',[handle]);
    const result = await request('syncHistory');
    syncNote = result.submissions ? 'Synced. ' + count(result.submissions) + ' new submissions.' : 'Synced. Nothing new since last time.';
    forgetInsights();
    // Solved marks mean nothing without the problems they belong to.
    if (!archive().length) { syncNote = 'Downloading the problem list…'; render(); await download(); }
    await loadArchive(true);
    await fetchData(true);
  } catch (err) { syncNote = message(err); }
  syncing = false;
  render();
}

function header() {
  const box = el('header');
  box.id = 'statsHead';
  if (!data.handle) {
    const input = el('input');
    input.type = 'text';
    input.id = 'statsHandle';
    input.maxLength = 24;
    input.placeholder = 'Your handle';
    input.setAttribute('aria-label','Codeforces handle');
    input.autocomplete = 'off';
    input.spellcheck = false;
    const submit = el('button','primary',syncing ? 'Syncing…' : 'Save and sync');
    submit.disabled = syncing;
    const form = el('form','row');
    form.append(input,submit);
    form.onsubmit = e => { e.preventDefault(); const value = input.value.trim(); if (value) sync(value); };
    const note = el('p','quiet',syncNote);
    note.setAttribute('role','status');
    box.append(group('statsIntro',el('h2','','On Codeforces too?'),
      el('p','','Add your handle to see your rating, everything you have solved there and your weakest topics. Handles are public, so no password is needed.'),form,note));
    return box;
  }
  const rating = group('statsRating',el('b',(data.rating ? ratingClass(data.rating) : 'num') + ' big',data.rating || '–'));
  rating.append(group('statsWho',el('h1','',data.handle),el('p','',data.rating ? rankName(data.rating) + ', highest ' + data.max_rating : 'Unrated. Enter a contest to get a rating.')));
  const now = button(syncing ? 'Syncing…' : 'Sync now',() => sync(),'secondary','refresh');
  now.disabled = syncing;
  const note = el('p','quiet',syncNote || (data.synced_at ? 'Synced ' + ago(data.synced_at * 1000) : 'Not synced yet'));
  note.setAttribute('role','status');
  const edit = button('Change handle',() => { $('settings').click(); $('handle').focus(); $('handle').select(); },'link');
  box.append(rating,group('statsSync',note,edit,now));
  return box;
}

function totalsLine() {
  const list = el('dl','facts');
  const add = (label, value) => list.append(group('',el('dt','',label),el('dd','num',value)));
  add('Solved',count(totals?.total ?? data.solved));
  if (totals) { add('Codeforces',count(totals.codeforces)); add('CSES',count(totals.cses)); }
  add('Attempted, unsolved',count(data.attempted));
  add('Submissions',count(data.submissions));
  if (data.submissions) add('Accepted',percent(data.ac_rate));
  add('Current streak',count(data.streak) + ' d');
  add('Best streak',count(data.max_streak) + ' d');
  return list;
}

// The one thing to take from all the numbers, before the numbers.
function nextUp() {
  const rows = group('nextUp');
  for (const tag of data.weaknesses.slice(0,3)) {
    const t = data.tags?.find(t => t.tag === tag);
    const go = button('Practise',() => practise(tag),'secondary');
    go.setAttribute('aria-label','Practise ' + tag);
    rows.append(group('',el('b','',tag),el('span','quiet',t ? t.solved_in_band + ' of ' + t.in_band.toLocaleString() + ' problems in your range solved' : 'rarely solved'),go));
  }
  return section('Your weakest topics',rows);
}
// Work done here counts even without a judge account. It is what your tests
// say, so it is never called solved or accepted.
function passedHere(lead) {
  const list = Object.entries(load('passed',{})).sort((a,b) => b[1] - a[1]).filter(([id]) => id !== '0First').map(([id,at]) => ({p:lookup(id) || {id,name:id,tags:[]},at}));
  const lesson = load('passed',{})['0First'];
  if (!list.length && !lesson) return null;
  const node = el('section');
  node.id = 'passedHere';
  node.append(group('statsIntro',el(lead ? 'h1' : 'h2','',!list.length ? 'First lesson done' : list.length === 1 ? 'One problem passes its tests' : list.length + ' problems pass their tests'),
    el('p','quiet',list.length ? 'Run on this computer. A judge may use more tests; submit there, or mark a problem as solved yourself.' : 'You found a failing test and fixed it. Every problem you get right from now on is counted here.')));
  const midnight = new Date().setHours(0,0,0,0), today = list.filter(i => i.at >= midnight).length + (lesson >= midnight ? 1 : 0);
  const facts = el('dl','facts');
  const fact = (label, value) => facts.append(group('',el('dt','',label),el('dd','num',value)));
  fact(lesson >= midnight && list.length ? 'Today, with the lesson' : 'Today',today);
  if (!prefs.spoilers) for (const [name] of levels) fact(name,list.filter(({p}) => p.rating && (levels.find(l => p.rating <= l[2] + 50) || levels[2])[0] === name).length);
  node.append(facts);
  const rows = group('rows'), times = load('times',{});
  for (const {p,at} of list.slice(0,50)) rows.append(row(p,{note:'passed ' + ago(at) + (times[p.id] ? ', in ' + times[p.id] : ''),open:() => read(reference(p))}));
  if (lesson) rows.append(row({id:'Lesson',name:'First lesson',tags:[]},{note:'passed ' + ago(lesson),open:() => read('0First')}));
  node.append(group('head',el('h2','','Passed here')),rows);
  return node;
}

// Core topics against difficulty: where the gaps are, and one click to fill one.
const GOAL = 3;
// The way through, and how long it takes at an evening's pace.
function ahead(rows) {
  const left = i => rows.reduce((n,r) => n + Math.max(0,GOAL - r.cells[i]),0), easy = left(0), medium = left(1);
  const weeks = n => { const w = Math.ceil(n / 14); return w === 1 ? 'about a week' : 'about ' + w + ' weeks'; };
  return 'What contests and interviews ask most, basics first. Go down the Easy column, ' + GOAL + ' problems a topic, then Medium. ' +
    (easy ? 'At two a day, Easy takes you ' + weeks(easy) + (medium ? ' more and Medium ' + weeks(medium) : ' more') + '.' : medium ? 'Easy is done. At two a day, Medium takes ' + weeks(medium) + '.' : 'Both are done. Hard is next.');
}
function plan() {
  const passed = load('passed',{});
  const done = archive().filter(p => p.rating && (p.status === 'solved' || passed[p.id]));
  const of = (tag, [,min,max], i) => done.filter(p => p.tags.includes(tag) && (i === 0 ? p.rating < levels[1][1] : i === 1 ? p.rating >= min && p.rating < levels[2][1] : p.rating >= min)).length;
  const table = el('table','plan'), head = el('tr');
  head.append(el('th','','Topic'),...levels.map(([name,min,max]) => { const h = el('th','',name); h.title = 'Rated ' + min + ' to ' + max; h.scope = 'col'; return h; }));
  table.append(head);
  let next;
  const known = new Set(archive().flatMap(p => p.tags));
  const rows = core.filter(t => known.has(t)).map(tag => ({tag,cells:levels.map((l,i) => of(tag,l,i))}));
  // Breadth before height: every topic at one level, then the next level.
  for (let i = 0; i < 2 && !next; i++) {
    const r = rows.filter(r => r.cells[i] < GOAL).sort((a,b) => a.cells[i] - b.cells[i])[0];
    if (r) next = [r.tag,levels[i],r.cells[i]];
  }
  for (const {tag,cells} of rows) {
    const tr = el('tr'), name = el('th','',tag);
    name.scope = 'row';
    name.title = meanings[tag] || '';
    tr.append(name,...cells.map((n,i) => {
      const [level,min,max] = levels[i];
      const b = button(n ? String(n) : '',() => begin(tag,min,max),'num heat' + Math.min(GOAL,n));
      b.title = 'Practise ' + tag + ', ' + level.toLowerCase();
      b.setAttribute('aria-label',n + ' done. ' + b.title);
      if (next?.[0] === tag && next[1] === levels[i]) b.classList.add('next');
      const td = el('td');
      td.append(b);
      return td;
    }));
    table.append(tr);
  }
  const go = next ? button('Practise ' + next[0] + ', ' + next[1][0].toLowerCase(),() => begin(next[0],next[1][1],next[1][2]),'secondary','play') : null;
  return [group('head',el('h2','','Topic plan'),group('spacer'),...(go ? [go] : [])),
    el('p','quiet',ahead(rows)),table];
}

// How timed practice went: the point of a clock is seeing it get better.
function timed() {
  const list = drills().filter(d => d.runs || Date.now() - d.at < 86400000);
  const again = button(list.length ? 'Another one' : 'Start one',askDrill,'link','timer');
  const node = el('section');
  node.id = 'timedPractice';
  node.append(group('head',el('h2','','Timed practice'),group('spacer'),again));
  const played = rounds().filter(r => r.over && Object.keys(r.runs).length);
  if (!list.length && !played.length) return node.append(el('p','quiet empty','Solve one problem against the clock, as in a contest or an interview. How each one went is listed here.')), node;
  const won = list.filter(d => d.passed && !d.slow && d.ms <= d.minutes * 60000).length;
  const rows = group('rows');
  for (const r of played.slice(0,5)) {
    const item = group('roundRow',el('b','','Round of ' + r.ids.length),el('span','quiet',r.name + ', ' + date(new Date(r.at))),el('span','',describe(r)));
    item.append(group('roundIds',...r.ids.map((id,i) => {
      const b = button(String.fromCharCode(65 + i),() => read(reference(lookup(id) || {id})),r.passed[id] ? 'passed' : r.runs[id] ? 'tried' : '');
      b.title = lookup(id)?.name || id;
      return b;
    })));
    rows.append(item);
  }
  for (const d of list.slice(0,8)) {
    const p = lookup(d.id) || {id:d.id,name:d.id,tags:[]};
    rows.append(row(p,{note:record(d),open:() => read(reference(p))}));
  }
  if (list.length) node.append(el('p','quiet empty',won + ' of ' + list.length + ' passed in time.'));
  node.append(rows);
  return node;
}

// The list beside the problem then holds the rest of that topic, not an old search.
function begin(tag, min, max) {
  const p = pick({min,max,tags:[tag]});
  if (!p) [min,max] = [0,0];
  const found = p || pick({tags:[tag]});
  if (!found) return toast('No unsolved ' + tag + ' problems left on this computer. Update the problem list for new ones.');
  browse({tag,min,max,status:'unsolved'});
  // The list shows which of its problems this one is.
  Promise.resolve(read(reference(found))).then(reveal);
}
function practise(tag) {
  const [min,max] = data.band || [];
  begin(tag,min,max);
}
const columns = [['tag','Topic'],['solved','Solved'],['coverage','Your range'],['first_try','First try']];
function topics() {
  const weak = new Set(data.weaknesses);
  const table = el('table','topicTable');
  const head = el('tr');
  for (const [key,label] of columns) {
    const th = el('th');
    const b = button(label,() => {
      sort = {key,dir:sort.key === key ? -sort.dir : key === 'tag' ? 1 : -1};
      $('topicBox').replaceChildren(topics());
      $('topicBox').querySelector('[data-key=' + key + ']').focus();
    },'sort');
    b.dataset.key = key;
    const arrow = el('span','',sort.dir > 0 ? '↑' : '↓');
    arrow.setAttribute('aria-hidden','true');
    if (sort.key === key) { th.setAttribute('aria-sort',sort.dir > 0 ? 'ascending' : 'descending'); b.append(arrow); }
    th.append(b);
    head.append(th);
  }
  head.append(el('th'));
  const rows = [...data.tags].sort((a,b) => sort.dir * (sort.key === 'tag' ? a.tag.localeCompare(b.tag) : a[sort.key] - b[sort.key]));
  const body = el('tbody');
  for (const t of rows) {
    const tr = el('tr',weak.has(t.tag) ? 'weak' : '');
    const name = el('th','',t.tag);
    name.scope = 'row';
    if (weak.has(t.tag)) name.append(el('small','warn','weak'));
    const meter = el('i','meter');
    meter.style.setProperty('--v',Math.min(1,t.coverage || 0));
    const coverage = el('td','num');
    coverage.title = t.solved_in_band + ' of ' + t.in_band + ' problems in your range solved';
    coverage.append(meter,el('span','',percent(t.coverage)));
    const go = button('Practise',() => practise(t.tag),'link');
    go.setAttribute('aria-label','Practise ' + t.tag);
    const action = el('td');
    action.append(go);
    tr.append(name,el('td','num',count(t.solved)),coverage,el('td','num',percent(t.first_try)),action);
    body.append(tr);
  }
  const thead = el('thead');
  thead.append(head);
  table.append(thead,body);
  return table;
}

// Export choices outlive the re-renders around them.
const shared = {format:'SVG',palette:'current',profile:false,problems:false,status:''};
function exporter() {
  const select = (id, key, label, choices) => {
    const node = el('select');
    node.id = id;
    for (const [value,text] of choices) node.append(new Option(text,value));
    node.value = shared[key];
    node.onchange = () => shared[key] = node.value;
    const wrap = el('label','',label);
    wrap.append(node);
    return wrap;
  };
  const check = (id, key, label, disabled) => {
    const input = el('input');
    input.type = 'checkbox';
    input.id = id;
    input.checked = shared[key] && !disabled;
    input.disabled = disabled;
    input.onchange = () => shared[key] = input.checked;
    const wrap = el('label','toggle');
    wrap.append(input,' ' + label);
    return wrap;
  };
  const status = el('p','quiet',shared.status);
  status.id = 'exportStatus';
  status.setAttribute('role','status');
  const save = button('Save as…',async () => {
    save.disabled = true;
    const actual = getComputedStyle(root).colorScheme.includes('light') ? 'light' : 'dark';
    const args = [shared.format.toLowerCase(),shared.palette === 'current' ? actual : shared.palette,
      $('includeProfile').checked ? 'profile' : '',$('includeProblems').checked ? 'problems' : ''];
    try {
      const {path} = await request('export',args);
      shared.status = path ? 'Saved to ' + path : 'Export cancelled.';
    } catch (err) { shared.status = message(err); }
    save.disabled = false;
    if ($('exportStatus')) $('exportStatus').textContent = shared.status;
  },'secondary','disk');
  save.id = 'export';
  const node = section('Export a progress card',
    group('exportRow',select('format','format','Format',[['SVG','SVG'],['PNG','PNG'],['PDF','PDF']]),
      select('paletteChoice','palette','Colours',[['current','Match appearance'],['light','Light'],['dark','Dark']]),save),
    group('exportOptions',check('includeProfile','profile','Include my Codeforces profile link',!totals?.handle),
      check('includeProblems','problems','Include problem links (plain text in PNG)',!totals?.problems?.length)),status);
  node.id = 'share';
  return node;
}

function solved() {
  const box = el('details','solvedList');
  box.append(el('summary','','Solved problems (' + count(totals.problems.length) + ')'));
  const rows = group('rows');
  let shown = 0;
  const more = button('Show more',() => fill(),'link');
  function fill() {
    for (const p of totals.problems.slice(shown,shown += 100)) {
      const full = lookup(p.id) || {...p,status:'solved'};
      rows.append(row(full,{open:() => read(reference(full))}));
    }
    more.hidden = shown >= totals.problems.length;
  }
  box.ontoggle = () => { if (box.open && !shown) fill(); };
  box.append(rows,more);
  return box;
}

function render() {
  if (page() !== 'stats') return;
  const node = $('dashboard');
  const scroll = node.scrollTop;
  const wrap = group('sheetPage statsPage');
  node.replaceChildren(wrap);
  if (!data) {
    wrap.append(el('h1','',failure ? 'Could not read your history' : 'Reading local history…'));
    if (failure) wrap.append(el('p','',failure),group('actions',button('Try again',refresh,'secondary')));
    return;
  }
  wrap.append(header());
  const fresh = !(totals?.total ?? data.solved) && !data.submissions;
  const passes = passedHere(fresh);
  if (fresh) {
    wrap.prepend(...(passes ? [passes] : [group('statsIntro',el('h1','','Nothing solved yet'),el('p','','Every problem whose tests you pass in verd is counted here, with the topics you have covered and what to try next. No account needed.'))]));
    wrap.querySelector('#passedHere,.statsIntro').after(...(prefs.spoilers || !archive().length ? [] : [group('planBox',...plan())]),timed());
    return;
  }
  wrap.append(totalsLine());
  if (!prefs.spoilers && data.weaknesses?.length) wrap.append(nextUp());
  if (!prefs.spoilers) wrap.append(group('planBox',...plan()));
  wrap.append(timed());
  const style = getComputedStyle(wrap);
  const width = wrap.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  if (data.history?.length) wrap.append(section('Rating',ratingChart(data.history,{width,height:Math.round(Math.min(280,Math.max(200,width * .3)))})));
  wrap.append(section('Last 12 months',calendar(data.days || {},{weeks:53,width})));
  if (data.verdicts && Object.keys(data.verdicts).length) wrap.append(section('Verdicts',verdictBar(data.verdicts)));
  if (prefs.spoilers) wrap.append(el('p','quiet','Ratings and topics of problems are hidden. Change that in Settings.'));
  else {
    const pair = group('statsPair');
    if (data.by_rating?.length) pair.append(section('Solved by problem rating',ratingBars(data.by_rating)));
    if (data.tags?.length) {
      const box = group('',topics());
      box.id = 'topicBox';
      pair.append(section('Topics',el('p','quiet','Your range is ' + data.band?.join(' to ') + '. The bar shows how much of each topic there you have solved.'),box));
    }
    wrap.append(pair);
  }
  wrap.append(exporter());
  if (totals?.problems?.length) wrap.append(solved());
  node.scrollTop = scroll;
}

let seen = '';
async function fetchData(force) {
  const [a,b] = await Promise.allSettled([insights(force),request('stats')]);
  if (a.status === 'fulfilled') { data = a.value; failure = ''; }
  else failure = message(a.reason);
  if (b.status === 'fulfilled') totals = b.value;
}
async function refresh() {
  await fetchData();
  const next = JSON.stringify([data,totals,failure]);
  if (next !== seen) { seen = next; render(); }
}

export function dashboard(open) {
  read = open;
  $('stats').onclick = () => show('stats');
  onPage('stats',() => { if (!syncing) syncNote = ''; render(); refresh(); });
  onArchive(() => { if (!syncing) render(); });
  $('prefs').addEventListener('close',render);
  let width = 0, frame;
  new ResizeObserver(([entry]) => {
    const next = Math.round(entry.contentRect.width);
    if (!next || next === width) return;
    const first = !width;
    width = next;
    if (!first) { cancelAnimationFrame(frame); frame = requestAnimationFrame(render); }
  }).observe($('dashboard'));
}

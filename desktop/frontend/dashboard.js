import {$, load, save, el, group, button, root, request, message, prefs, ratingClass, toast} from './ui.js';
import {show, page, onPage} from './pages.js';
import {archive, pick, download, loadArchive, insights, forgetInsights, onArchive, lookup} from './archive.js';
import {reference, browse, reveal} from './catalog.js';
import {drills, record, levels, askDrill} from './drill.js';
import {planView, avoided} from './plan.js';
import {classic} from './interview.js';
import {drilling} from './timer.js';
import {rounds, describe, result} from './round.js';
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
  toast('Reading your submissions from Codeforces. This can take a minute.',{stay:true});
  render();
  try {
    if (handle != null) { await request('account',[handle]); $('handle').value = handle; }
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
  toast(syncNote);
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
    rows.append(group('',el('b','',tag),el('span','quiet',t ? t.solved_in_band + ' of ' + t.in_band.toLocaleString() + ' solved' + (data.band?.[0] ? ' of those rated ' + data.band.join(' to ') : ' in your range') : 'rarely solved'),go));
  }
  return section('Your weakest topics',rows);
}
// Work done here counts even without a judge account. It is what your tests
// say, so it is never called solved or accepted.
function passedHere(lead) {
  const own = load('passed',{});
  const list = Object.entries(own).sort((a,b) => b[1] - a[1]).filter(([id]) => id !== '0First').map(([id,at]) => ({p:lookup(id) || {id,name:id,tags:[]},at}));
  // Marked as solved without running its tests here counts just as well.
  if (!data.handle) for (const p of archive()) if (p.status === 'solved' && !own[p.id]) list.push({p});
  const lesson = load('passed',{})['0First'];
  if (!list.length && !lesson) return null;
  const node = el('section'), marked = list.filter(i => i.p.status === 'solved').length;
  node.id = 'passedHere';
  node.append(group('statsIntro',el(lead ? 'h1' : 'h2','',!list.length ? 'First lesson done' : marked === list.length ? marked === 1 ? 'You solved a problem' : 'You solved ' + marked + ' problems' : (list.length === 1 && !lesson ? 'One problem passes its tests' : (list.length === 1 ? 'One problem' : list.length + ' problems') + (lesson ? ' and the lesson' : '') + ' passed their tests') + (marked ? ', ' + marked + ' solved' : '')),
    el('p','quiet',list.length ? marked === list.length ? 'You marked ' + (marked === 1 ? 'it' : 'them') + ' as solved.' : 'Well done. The website they come from may have more tests, so verd leaves the word “solved” to you: choose Mark as solved under a problem’s name.' : 'You found a failing test and fixed it. Every problem you get right from now on is counted here.')));
  const midnight = new Date().setHours(0,0,0,0), today = list.filter(i => i.at >= midnight).length + (!list.length && lesson >= midnight ? 1 : 0);
  const facts = el('dl','facts');
  const fact = (label, value) => facts.append(group('',el('dt','',label),el('dd','num',value)));
  fact('Passed today',today);
  // CSES gives no ratings; the interview plan knows how hard its own are.
  const hard = p => classic(p.id) ? classic(p.id).easy ? 'Easy' : 'Medium' : p.rating ? (levels.find(l => p.rating <= l[2] + 50) || levels[2])[0] : 'No rating';
  if (!prefs.spoilers) for (const name of [...levels.map(l => l[0]),'No rating']) {
    const n = list.filter(({p}) => hard(p) === name).length;
    if (n || name !== 'No rating') fact(name,n);
  }
  node.append(facts);
  const rows = group('rows'), times = load('times',{});
  for (const {p,at} of list.slice(0,50)) rows.append(row(p,{note:!at ? 'marked as solved' : (p.status === 'solved' ? 'solved, passed ' : 'passed ') + ago(at) + (times[p.id] ? ', in ' + times[p.id] : ''),open:() => read(reference(p))}));
  if (lesson) rows.append(row({id:'Lesson',name:'One more table',tags:[]},{note:'passed ' + ago(lesson),open:() => read('0First')}));
  node.append(group('head',el('h2','','Passed here')),rows);
  return node;
}

// How timed practice went: the point of a clock is seeing it get better.
function timed() {
  const list = drills().filter(d => d.runs || Date.now() - d.at < 86400000);
  const again = button(list.length ? 'Another one' : 'Start one',askDrill,'link','timer');
  const node = el('section');
  node.id = 'timedPractice';
  node.append(group('head',el('h2','','Timed practice'),group('spacer'),again));
  const played = rounds().filter(r => r.over && Object.keys(r.runs).length);
  if (!list.length && !played.length) return node.append(el('p','quiet empty','One problem or a round of several against the clock, as in a contest or an interview. How each one went is listed here.')), node;
  const won = list.filter(d => d.passed && !d.slow && d.ms <= d.minutes * 60000).length;
  const rows = group('rows');
  for (const r of played.slice(0,5)) {
    const item = el('details'), head = el('summary','roundRow');
    item.open = r === played[0];
    head.append(el('b','','Round of ' + r.ids.length),el('span','quiet',r.name + ', ' + date(new Date(r.at))),el('span','',describe(r)));
    item.append(head,...r.ids.map((id,i) => {
      const p = lookup(id) || {id,name:id,tags:[]}, {note,minutes} = result(r,id);
      return row({...p,name:String.fromCharCode(65 + i) + '. ' + p.name},{note:note + (minutes === undefined ? '' : ', ' + minutes + ' min'),open:() => read(reference(p))});
    }));
    rows.append(item);
  }
  for (const d of list.slice(0,8)) {
    const p = lookup(d.id) || {id:d.id,name:d.id,tags:[]};
    rows.append(row(p,{note:(d.at === drilling() ? 'Still running: ' : '') + record(d),open:() => read(reference(p))}));
  }
  const over = list.filter(d => d.at !== drilling()).length;
  if (over) node.append(el('p','quiet empty',won + ' of ' + over + ' passed in time.'));
  node.append(rows);
  return node;
}

// The list beside the problem then holds the rest of that topic, not an old search.
export function begin(tag, min, max, id) {
  if (id) return read(reference(lookup(id)));
  const p = pick({min,max,tags:[tag],without:avoided()});
  if (!p) [min,max] = [0,0];
  const found = p || pick({tags:[tag]});
  if (!found) return toast('No unsolved ' + tag + ' problems left on this computer. Update the problem list for new ones.');
  save('planFor',{...load('planFor',{}),[found.id]:tag});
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
  // The latest first; the statistics themselves only name six.
  const list = archive().filter(p => p.status === 'solved');
  if (!list.length) return '';
  const box = el('details','solvedList');
  box.append(el('summary','','Solved problems (' + count(list.length) + ')'));
  const rows = group('rows');
  let shown = 0;
  const more = button('Show more',() => fill(),'link');
  function fill() {
    for (const p of list.slice(shown,shown += 100)) rows.append(row(p,{open:() => read(reference(p))}));
    more.hidden = shown >= list.length;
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
  // Without an account the page keeps one shape, however much you mark as solved.
  const local = !data.handle && !data.submissions, passes = passedHere(local);
  if (local) {
    wrap.prepend(...(passes ? [passes] : [group('statsIntro',el('h1','','Nothing solved yet'),el('p','','Every problem whose tests you pass in verd is counted here, with the topics you have covered and what to try next. No account needed.'))]));
    wrap.querySelector('#passedHere,.statsIntro').after(...(prefs.spoilers || !archive().length ? [] : [planView(begin,render,data.rating)]),timed());
    return;
  }
  wrap.append(totalsLine());
  if (!prefs.spoilers && data.weaknesses?.length) wrap.append(nextUp());
  if (!prefs.spoilers) wrap.append(planView(begin,render,data.rating));
  if (passes) wrap.append(passes);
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

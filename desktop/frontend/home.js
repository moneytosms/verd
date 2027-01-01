import {$, el, group, button, icon, load, request, message, prefs, pressed, ratingClass, ratingHelp, save, toast} from './ui.js';
import {show, page, onPage} from './pages.js';
import {archive, lookup, ready, onArchive, download as fetchLists, insights} from './archive.js';
import {solveIn as resume} from './reader.js';
import {reference, prefetch, isSaved, toggleSaved} from './catalog.js';
import {askDrill, passedLevel} from './drill.js';
import {begin} from './dashboard.js';
import {calendar, date} from './charts.js';
import {hasNudges} from './nudges.js';
import {planLine, nextClassic, likeness} from './plan.js';

// A page is wide enough to set the note beside the name, unlike the list's problemRow.
export function row(p, {note = '',open} = {}) {
  const b = button('',open,'prow');
  b.onpointerenter = b.onfocus = () => prefetch(p);
  const mark = el('span','mark');
  if (p.status === 'solved' || p.status === 'attempted') {
    const sign = icon(p.status);
    sign.setAttribute('class','icon ' + (p.status === 'solved' ? 'good' : 'warn'));
    mark.append(sign);
    mark.title = p.status === 'solved' ? 'Solved' : 'Tried, not solved yet';
  }
  const rating = !prefs.spoilers && p.rating ? el('span',ratingClass(p.rating),p.rating) : el('span');
  const why = el('span','note cut',note);
  if (rating.textContent) rating.title = ratingHelp;
  if (note) why.title = note;
  b.append(el('span','pid cut',p.id),el('span','pname cut',p.name || p.id),why,rating,mark);
  b.setAttribute('aria-label',[p.id,p.name,note,rating.textContent && 'rated ' + rating.textContent,p.status !== 'unsolved' && p.status].filter(Boolean).join(', '));
  return b;
}

export function ago(ms) {
  const s = (Date.now() - ms) / 1000;
  const unit = (n, word) => n + ' ' + word + (n === 1 ? '' : 's') + ' ago';
  if (s < 90) return 'just now';
  if (s < 3600) return unit(Math.round(s / 60),'minute');
  if (s < 86400) return unit(Math.round(s / 3600),'hour');
  if (s < 14 * 86400) return unit(Math.round(s / 86400),'day');
  return 'on ' + date(new Date(ms),{day:'numeric',month:'short'});
}
export function until(sec) {
  const s = sec - Date.now() / 1000;
  if (s <= 0) return 'due now';
  if (s < 3600) return 'in under an hour';
  if (s < 86400) return 'in ' + Math.round(s / 3600) + ' hours';
  const days = Math.round(s / 86400);
  return days === 1 ? 'tomorrow' : 'in ' + days + ' days';
}

const modes = [['level','At my level'],['easier','Easier'],['harder','Harder'],['weak','Weak topics']];
let read, stats, queue, mode = 'level', picks = [], pickKey = '', downloadError = '', downloading = false;

const history = () => stats && (stats.solved || stats.attempted || stats.rating);

// Two draws, keep the one more people solved: varied but not obscure.
function draw(list, n, taken) {
  const out = [];
  for (let tries = 0; out.length < n && tries < n * 20 && list.length; tries++) {
    const a = list[Math.random() * list.length | 0], b = list[Math.random() * list.length | 0];
    const p = a.solves >= b.solves ? a : b;
    if (!taken.has(p.id)) { taken.add(p.id); out.push(p); }
  }
  return out;
}
function choose() {
  const taken = new Set();
  const passed = load('passed',{});
  const range = (lo, hi) => archive().filter(p => p.status === 'unsolved' && !passed[p.id] && p.rating >= lo && p.rating <= hi);
  if (!history()) {
    // Someone passing 1400s here has outgrown the first problems.
    const top = passedLevel();
    // The first ones come with hints written for them.
    const known = (top > 900 ? range(top - 100,top + 200) : range(800,1000).filter((p,i,all) => hasNudges(p.id) || !all.some(q => hasNudges(q.id)))).sort((a,b) => b.solves - a.solves).slice(0,40);
    return draw(known,5,taken).sort((a,b) => b.solves - a.solves).map(p => ({id:p.id}));
  }
  const [lo,hi] = stats.band?.[0] ? stats.band : [800,1200];
  const span = mode === 'easier' ? [Math.max(800,lo - 300),Math.max(900,lo)] : mode === 'harder' ? [hi,hi + 300] : [lo,hi];
  const pool = range(...span);
  const weak = (stats.weaknesses || []).slice(0,3);
  const chosen = [];
  // Spread the weak picks over the weak topics instead of five of one.
  const wanted = mode === 'weak' ? 5 : 3;
  for (let i = 0; chosen.length < wanted && i < wanted * 3 && weak.length; i++) {
    const tag = weak[i % weak.length];
    for (const p of draw(pool.filter(p => p.tags.includes(tag)),1,taken)) chosen.push({id:p.id,tag});
  }
  if (mode !== 'weak') for (const p of draw(pool,5 - chosen.length,taken)) chosen.push({id:p.id});
  return chosen.sort((a,b) => lookup(a.id).rating - lookup(b.id).rating);
}
function reason(pick, p) {
  if (!history()) return p.solves ? 'solved by ' + p.solves.toLocaleString() + ' people' : 'a common first problem';
  if (prefs.spoilers) return 'picked for your level';
  if (pick.tag) return pick.tag + (pick.tag === stats.weaknesses[0] ? ', your least practised topic' : ', rarely solved');
  const me = stats.rating, gap = p.rating - me;
  if (!me) return 'inside your practice range';
  return gap > 50 ? 'a step above your ' + me : gap < -50 ? 'a warm-up under your ' + me : 'right at your ' + me;
}

const slot = id => $('home' + id);
const heading = (text, ...extra) => group('head',el('h2','',text),group('spacer'),...extra);

async function download() {
  downloading = true;
  downloadError = '';
  render();
  try { await fetchLists(); }
  catch (err) { downloadError = message(err); }
  downloading = false;
  render();
}
// What there is to continue. A finished lesson is not.
function lastOpen() {
  const recent = load('recent',[]);
  // The problem you are in the middle of, not the last one you glanced at.
  const done = load('passed',{});
  const [working] = Object.entries(load('started',{})).filter(([id]) => (id !== '0First' || !load('lesson',false)) && !done[id] && lookup(id)?.status !== 'solved').sort((a,b) => b[1] - a[1]);
  const open = p => p.id === '0First' ? !load('lesson',false) : !done[p.id] && lookup(p.id)?.status !== 'solved';
  // Shown by a plan or a filter is not the same as begun.
  return recent.find(p => p.id === working?.[0]) || (working ? undefined : recent.find(p => open(p) && !load('planFor',{})[p.id]));
}
function renderLead() {
  const last = lastOpen();
  const box = slot('Lead');
  const empty = ready() && !archive().length;
  if (!last) {
    // Wait for the history before choosing: a lesson is the wrong greeting for a regular.
    if (!stats && !empty) return;
    const learnt = load('lesson',false) || passedLevel() > 0;
    const first = !empty && (stats?.solved || learnt) && picks[0];
    const ask = nextClassic();
    if (ask) {
      box.replaceChildren(group('leadText',group('leadMeta',el('span','good','Next in your interview plan'),el('span','quiet',ask.topic + likeness(ask.p))),el('h1','',ask.p.name)),
        button('Solve this next',() => read(reference(ask.p)),'primary','play'));
      return;
    }
    if (first) {
      const p = lookup(first.id);
      const meta = group('leadMeta',...(stats?.solved ? [] : [el('span','good',passedLevel() ? 'Next:' : 'Lesson done. Next, a real problem:')]),el('span','num',p.id));
      if (!prefs.spoilers && p.rating) meta.append(el('span',ratingClass(p.rating),p.rating));
      meta.append(el('span','quiet',reason(first,p)));
      box.replaceChildren(group('leadText',meta,el('h1','',p.name)),button('Solve this next',() => read(reference(p)),'primary','play'));
      return;
    }
    // Asks for the language without a question: the lesson, and later problems, start in it.
    const start = (lang, text, css) => button(text,() => { save('langs',{...load('langs',{}),'0First':lang,'':lang}); resume('0First'); },css,'play');
    box.replaceChildren(group('leadText',el('h1','',learnt ? 'Lesson done' : 'Fix your first program'),
      el('p','',learnt ? 'You found the failing test and fixed it. Next, pick a real problem.' : 'A two-minute lesson: three small tests, no internet needed. verd runs your code on this computer and shows exactly where the output goes wrong.')),
      group('actions',...(learnt ? [button('Do the lesson again',() => resume('0First'),'secondary','play')] :
        [start('python','Start in Python','primary'),start('cpp','Start in C++','secondary')])));
    return;
  }
  const p = lookup(last.id) || last;
  const meta = group('leadMeta',el('span','num',p.id === '0First' ? 'Lesson' : p.id));
  if (!prefs.spoilers && p.rating) meta.append(el('span',ratingClass(p.rating),p.rating));
  meta.append(el('span','quiet',last.at ? 'opened ' + ago(last.at) : 'opened last'));
  if (p.status === 'solved') meta.append(el('span','good','Solved'));
  else if (p.status === 'attempted') meta.append(el('span','warn','Tried, not solved'));
  // Only looked at, so there is nothing to continue.
  const begun = load('started',{})[last.id];
  box.replaceChildren(group('leadText',meta,el('h1','',last.id === '0First' ? 'One more table' : p.name || p.id)),
    begun ? button('Continue',() => resume(reference(last)),'primary','play') : button('Open again',() => read(reference(last)),'primary','play'));
}

function renderNext() {
  const box = slot('Next');
  const list = box.querySelector('.rows');
  const empty = ready() && !archive().length;
  box.querySelector('h2').textContent = empty ? 'Problems to practise' : history() ? 'Try next' : passedLevel() > 900 ? 'Try next, near what you pass' : 'Good first problems';
  for (const b of box.querySelectorAll('.head .link')) b.hidden = empty;
  const about = box.querySelector('.about');
  about.hidden = empty || !ready() || history() || prefs.spoilers;
  box.querySelector('.segments').hidden = !history();
  if (empty) {
    const get = button(downloading ? 'Downloading…' : 'Download the problem list',download,(load('lesson',false) ? 'primary' : 'secondary') + ' getList','refresh');
    get.disabled = downloading;
    return list.replaceChildren(group('getProblems',el('p',downloadError ? 'bad' : '',downloadError || 'More than 11,000 problems from Codeforces and CSES, two free practice sites. Download the list once while online; browsing it then works offline.'),get));
  }
  if (!ready() || !archive().length || !stats) return;
  // The same five until you shuffle or solve one, however often you come back.
  const key = history() ? [mode,stats.rating,stats.band].join() : 'new' + passedLevel();
  const stale = picks.some(c => { const p = lookup(c.id); return !p || p.status === 'solved'; });
  if (key !== pickKey || stale || !picks.length) {
    pickKey = key;
    // Still there tomorrow: you may have had your eye on one.
    const kept = load('picks',{});
    const usable = c => { const p = lookup(c.id); return p && p.status !== 'solved' && !load('passed',{})[c.id]; };
    picks = !stale && kept.key === key && kept.list?.length && kept.list.every(usable) ? kept.list : choose();
    save('picks',{key,list:picks});
  }
  // The first pick leads the page when there is nothing to continue.
  const rest = (history() && stats.solved || load('lesson',false)) && !lastOpen() && !nextClassic() ? picks.slice(1) : picks;
  list.replaceChildren(...rest.map(c => {
    const p = lookup(c.id);
    const keep = button('Save',() => { toggleSaved(p,true); paint(); },'keepRow','save');
    const paint = () => {
      const on = isSaved(p.id);
      pressed(keep,on);
      keep.lastChild.textContent = on ? 'Saved' : 'Save';
      keep.title = on ? 'Saved. Click to remove it.' : 'Save this problem for later';
      keep.setAttribute('aria-label',(on ? 'Remove from Saved: ' : 'Save for later: ') + p.name);
    };
    paint();
    return group('keeping',row(p,{note:reason(c,p),open:() => read(reference(p))}),keep);
  }));
  if (!picks.length) list.append(el('p','quiet','Nothing unsolved in this range. Try Easier or Harder.'));
}

function renderDue() {
  const box = slot('Due').querySelector('.rows');
  if (!queue) return;
  const now = Date.now() / 1000;
  const due = queue.filter(i => i.due <= now).sort((a,b) => a.due - b.due);
  if (due.length) {
    box.replaceChildren(...due.slice(0,3).map(i => {
      const p = lookup(i.id) || {id:i.id,name:i.id,status:'attempted'};
      return row(p,{note:i.note,open:() => read(reference(p))});
    }));
    if (due.length > 3) box.append(button(due.length - 3 + ' more due',() => show('practice'),'link'));
  } else {
    const next = queue.reduce((a,i) => Math.min(a,i.due),Infinity);
    box.replaceChildren(el('p','quiet',next < Infinity ? 'Nothing due. Next one ' + until(next) + '.' : 'Nothing queued. While solving, choose Review later under its name and the problem comes back here.'));
  }
}

function renderOpen() {
  const box = slot('Open').querySelector('.rows');
  if (!stats) return;
  const list = (stats.unsolved || []).filter(u => lookup(u.id)?.status !== 'solved').slice(0,3);
  if (!list.length) return box.replaceChildren(el('p','quiet','No unfinished problems. Anything you try and do not solve lands here.'));
  box.replaceChildren(...list.map(u => {
    const p = lookup(u.id) || {...u,status:'attempted'};
    return row(p,{note:u.attempts + (u.attempts === 1 ? ' try' : ' tries'),open:() => read(reference(p))});
  }));
}

function renderActivity() {
  const box = slot('Activity');
  if (!stats) return;
  // An empty grid tells a newcomer nothing.
  box.hidden = !history() && !Object.keys(stats.days || {}).length;
  if (box.hidden) return;
  const streak = stats.streak ? stats.streak + ' day streak' : 'No current streak';
  box.querySelector('.streak').textContent = streak + (stats.max_streak ? ', best ' + stats.max_streak : '');
  const body = box.querySelector('.calBox');
  body.replaceChildren(calendar(stats.days || {},{weeks:26,width:Math.min(body.clientWidth,500)}));
}

function renderPlan() {
  const line = planLine(begin,() => { show('stats'); requestAnimationFrame(() => document.querySelector('.planBox')?.scrollIntoView({block:'start'})); },!history(),stats?.rating,!lastOpen());
  // Someone with a past on Codeforces should not have to find this at the end of Progress.
  const past = ready() && archive().length && stats && !stats.handle && !history() &&
    group('planLine',el('span','','On Codeforces already?'),button('Bring in what you have solved',() => { $('settings').click(); $('handle').scrollIntoView({block:'center'}); $('handle').focus(); },'secondary'));
  slot('Plan').replaceChildren(...[line,past].filter(Boolean));
}
// Two empty headings tell a newcomer nothing.
function renderSide() {
  $('home').querySelector('.homeSide').hidden = !history() && !queue?.length && ready();
}

function render() {
  if (page() !== 'home') return;
  renderSide();
  renderNext(); renderLead(); renderPlan(); renderDue(); renderOpen(); renderActivity();
}

let seen = '';
async function refresh() {
  const [a,b] = await Promise.allSettled([insights(),request('redo',['list'])]);
  if (a.status === 'fulfilled') stats = a.value;
  else if (!stats) {
    stats = {solved:0,attempted:0,days:{},unsolved:[],weaknesses:[],band:[800,1200]};
    toast('Could not read your history: ' + message(a.reason));
  }
  if (b.status === 'fulfilled') queue = b.value.items || [];
  else queue ||= [];
  const next = JSON.stringify([stats,queue]);
  if (next !== seen) { seen = next; render(); }
}

function section(id, title, ...extra) {
  const node = el('section');
  node.id = 'home' + id;
  node.append(heading(title,...extra),group('rows'));
  return node;
}
export function home(open) {
  read = open;
  const lead = el('div');
  lead.id = 'homeLead';
  const planned = el('div');
  planned.id = 'homePlan';
  const segments = group('segments');
  segments.setAttribute('role','group');
  segments.setAttribute('aria-label','Difficulty');
  for (const [key,label] of modes) {
    const b = button(label,() => {
      mode = key;
      for (const other of segments.children) pressed(other,other === b);
      renderNext(); renderLead();
    },'');
    pressed(b,key === mode);
    segments.append(b);
  }
  const next = section('Next','Try next',segments,button('Timed practice',() => askDrill(),'link timed','timer'),button('Shuffle',() => { pickKey = ''; save('picks',{}); renderNext(); renderLead(); },'link'));
  const about = el('p','quiet about','The number is the difficulty: 800 is the easiest, 3500 the hardest.');
  next.querySelector('.rows').before(about);
  const due = section('Due','Due for review',button('Review',() => show('practice'),'link'));
  const unfinished = section('Open','Unfinished');
  const activity = section('Activity','Activity',el('span','quiet streak'),button('Progress',() => show('stats'),'link'));
  activity.querySelector('.rows').className = 'calBox';
  $('home').replaceChildren(group('sheetPage homeGrid',lead,planned,next,group('homeSide',due,unfinished),activity));
  onPage('home',() => { render(); refresh(); });
  // A sync changes who you are to this page, so it asks again.
  const again = () => { render(); if (page() === 'home') refresh(); };
  onArchive(again);
  $('prefs').addEventListener('close',again);
}

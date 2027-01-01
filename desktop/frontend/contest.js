import {$, el, group, button, icon, request, message, toast, pressed, load, save} from './ui.js';
import {show, page, onPage} from './pages.js';
import {offer} from './picker.js';
import {loadArchive, forgetInsights} from './archive.js';
import {askDrill} from './drill.js';
import {activeRound, adopt, dropRound, finishRound, openInRound, paintRound, shareRounds} from './round.js';

// The contest list, and the contest or round that is running. There is one at a
// time and the terminal, VS Code and Neovim show the same one, so it lives with
// them and this page asks for it.
let session, queue = Promise.resolve(), timer, list, failure = '', asked = 0, typing;
let now = 0; // the CLI's clock less ours, in seconds
const MINUTE = 60000;
const view = {when:'upcoming',query:'',limit:50};
const modes = {virtual:'Virtual contest',practice:'Practice',live:'Live contest',round:'Timed round'};
const contest = () => session?.active && session.mode !== 'round' ? session : undefined;
const key = s => s?.active ? [s.mode,s.contest,s.start,s.problems?.length].join() : '';
const seconds = () => Date.now() / 1000 + now;
const clock = s => { s = Math.max(0,Math.ceil(s)); const two = n => String(n).padStart(2,'0'); return Math.floor(s / 3600) + ':' + two(Math.floor(s / 60) % 60) + ':' + two(s % 60); };

// One question at a time: an answer from before a start must not undo it.
function ask(...args) {
  const answer = queue.then(() => request(...args));
  queue = answer.catch(() => {});
  return answer;
}
function take(s) {
  const before = key(session), had = contest();
  session = s;
  if (s.now) now = s.now - Date.now() / 1000;
  clearTimeout(timer);
  if (s.active) timer = setTimeout(() => refresh(),MINUTE);
  if (s.active && s.mode === 'round') adopt(s); else dropRound();
  paintRound();
  render();
  // A contest hides ratings, topics and old results of its problems.
  if (before !== key(s) && (had || contest())) { forgetInsights(); loadArchive(true).catch(() => {}); }
}
export async function refresh() {
  try { take(await ask('contest',['status',...(contest() ? ['--refresh'] : [])])); }
  catch { clearTimeout(timer); timer = session?.active ? setTimeout(() => refresh(),MINUTE) : undefined; }
}
async function start(c, practice) {
  const name = practice ? 'practice' : 'contest';
  toast('Starting the ' + name + '…',{stay:true});
  try {
    take(await ask('contest',['start',String(c.id),...(practice ? ['--practice'] : [])]));
    toast(session.over ? 'This contest is over.' : session.start > seconds() ? 'Ready. The clock starts with the contest.' : 'The clock is running. Ratings and topics stay hidden until you end it.');
    $('contests').scrollTop = 0;
  } catch (err) { toast(message(err)); }
}
export async function endContest() {
  const {score} = contest() || {};
  try {
    const {report} = await ask('contest',['end']);
    take({active:false});
    toast('Contest ended: ' + score + '.' + (report ? ' Your report is in ' + report : ''),{stay:true},['Open folder',() => request('folder').catch(err => toast(message(err)))]);
  } catch (err) { toast(message(err)); }
}
function askEnd(at) { offer(at,['End this contest now'],-1,endContest); }

// The bar above a problem, in the place a round has.
function bar(node) {
  const s = contest();
  if (!s) return false;
  const left = el('span','roundLeft num'), here = document.body.dataset.problem;
  left.title = modes[s.mode];
  tick(left,s);
  const end = button('End',() => askEnd(end),'endRound');
  end.setAttribute('aria-label','End this contest');
  end.setAttribute('aria-haspopup','listbox');
  node.replaceChildren(left,...(s.problems || []).map(p => {
    const b = button(p.label,() => openInRound(p.id),p.status === 'solved' ? 'passed' : p.status === 'attempted' ? 'tried' : '');
    b.title = p.name + (p.result ? ', ' + p.result : '');
    b.setAttribute('aria-label','Problem ' + b.title);
    pressed(b,p.id === here);
    return b;
  }),end);
  return true;
}
// Counts for as long as it is on screen.
function tick(node, s) {
  const draw = () => {
    const at = seconds();
    node.textContent = at < s.start ? 'in ' + clock(s.start - at) : s.end ? clock(s.end - at) : clock(at - s.start);
    return s.end && at > s.end;
  };
  draw();
  const each = setInterval(() => {
    if (!node.isConnected) return clearInterval(each);
    if (draw()) clearInterval(each);
  },1000);
}

function running() {
  const s = session, round = s.mode === 'round';
  const box = el('section','nowRunning'), time = el('strong','num');
  tick(time,s);
  const end = button(round ? 'End round' : 'End contest',() => round ? offer(end,['End this round now'],-1,finishRound) : askEnd(end),'secondary','stop');
  box.append(group('head',el('h2','',s.name),el('span','quiet',modes[s.mode]),group('spacer'),time,end));
  box.append(el('p','quiet',s.over ? 'Time is up. ' + (s.score || '') : s.start > seconds() ? 'It has not started yet.' : s.score || ''));
  const rows = group('rows');
  for (const p of s.problems || []) {
    const b = button('',() => openInRound(p.id),'prow contestProblem'), mark = el('span','mark');
    if (p.status !== 'unsolved') { const sign = icon(p.status); sign.setAttribute('class','icon ' + (p.status === 'solved' ? 'good' : 'warn')); mark.append(sign); }
    b.append(el('span','pid',p.label),el('span','pname cut',p.name || p.id),el('span','note num',p.result),el('span','note',p.runs ? p.runs + (p.runs === 1 ? ' run here' : ' runs here') : ''),mark);
    rows.append(b);
  }
  box.append(rows);
  if (!s.problems?.length) box.append(el('p','empty',s.start > seconds() ? 'The problems appear when it starts.' : 'Codeforces has not listed the problems yet. They appear here by themselves.'));
  const near = s.standing?.found && s.standing.rows;
  if (near?.length) {
    const table = el('table','standing'), body = el('tbody');
    for (const r of near) {
      const tr = el('tr',r.rank === s.standing.rank ? 'me' : '');
      tr.append(el('td','num',r.rank),el('td','',r.handle),el('td','num',Math.round(r.points)));
      body.append(tr);
    }
    table.append(el('caption','quiet','Standings around you, of ' + s.standing.total.toLocaleString()),body);
    box.append(table);
  }
  if (s.note) box.append(el('p','quiet','Not refreshed: ' + s.note));
  return box;
}
const when = c => c.start ? new Date(c.start * 1000).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}) : '';
function entry(c) {
  const row = group('contestRow',el('span','pid num',c.id),el('span','cname',c.name),el('span','note',when(c)),el('span','note num',clock(c.duration).slice(0,-3)),
    el('span','note num',c.phase === 'past' && c.problems ? c.solved + ' of ' + c.problems : ''));
  const actions = group('actions');
  if (c.phase === 'past') {
    const virtual = button('Virtual',() => start(c),'secondary'), practice = button('Practice',() => start(c,true),'link');
    virtual.title = 'Take it now against the clock, as it was';
    practice.title = 'The same problems with no time limit';
    actions.append(virtual,practice);
  } else {
    const live = button(c.phase === 'running' ? 'Follow live' : 'Get ready',() => start(c),'secondary');
    live.title = 'Register on Codeforces first. verd shows the clock, the problems and your standing';
    actions.append(live);
  }
  for (const b of actions.children) { b.disabled = !!session?.active; b.setAttribute('aria-label',b.textContent + ': ' + c.name); }
  row.append(actions);
  return row;
}
async function find(fresh) {
  const mine = ++asked;
  failure = '';
  try {
    const got = await request('contests',['--limit',String(view.limit),...(view.query ? ['--query',view.query] : []),...(view.when ? ['--when',view.when] : []),...(fresh ? ['--refresh'] : [])]);
    if (mine !== asked) return;
    list = got;
  } catch (err) { if (mine !== asked) return; failure = message(err); }
  render();
}
function head() {
  const box = group('segments');
  box.setAttribute('role','group');
  box.setAttribute('aria-label','Which contests');
  for (const [id,label] of [['upcoming','Upcoming'],['running','Running'],['past','Past']]) {
    const b = button(label,() => { view.when = id; view.limit = 50; save('contests',id); list = undefined; render(); find(); },'');
    pressed(b,id === view.when);
    box.append(b);
  }
  const search = el('input');
  search.type = 'search';
  search.id = 'contestSearch';
  search.value = view.query;
  search.placeholder = 'Search contests';
  search.setAttribute('aria-label','Search contests');
  search.maxLength = 200;
  search.oninput = () => {
    clearTimeout(typing);
    typing = setTimeout(() => { view.query = search.value.trim().replace(/^-+/,''); view.limit = 50; find(); },200);
  };
  return group('head',el('h1','','Contests'),box,group('spacer'),search,button('Refresh',() => find(true),'link','refresh'),button('Timed round',() => askDrill(3),'link','timer'));
}
function rows() {
  const node = group('rows contestList');
  if (failure) node.append(el('p','bad',failure));
  else if (!list) node.append(el('p','quiet','Loading…'));
  else if (!list.contests.length) node.append(el('p','empty',view.query ? 'No contest matches.' : view.when === 'running' ? 'No contest is running now.' : 'Nothing here.'));
  else node.append(...list.contests.map(entry));
  if (list && list.total > list.contests.length && !failure) node.append(button('Show more',() => { view.limit = Math.min(500,view.limit + 100); find(); },'link'));
  return node;
}
function render() {
  if (page() !== 'contests') return;
  const node = $('contests'), old = node.querySelector('#contestSearch'), held = document.activeElement === old && old, scroll = node.scrollTop;
  const wrap = group('sheetPage contestsPage');
  if (session?.active) wrap.append(running());
  const all = el('section');
  all.append(head(),rows());
  wrap.append(all);
  node.replaceChildren(wrap);
  node.scrollTop = scroll;
  if (held) {
    const box = $('contestSearch');
    box.value = held.value; // typed while the answer was on its way
    box.focus({preventScroll:true});
    box.setSelectionRange(held.selectionStart,held.selectionEnd);
  }
}
export const contestProblems = () => contest()?.problems || [];
export const inContest = () => !!contest();

export function contests() {
  view.when = ['upcoming','running','past'].includes(load('contests','')) ? load('contests','') : 'upcoming';
  shareRounds({
    bar, busy:() => !!contest(), ids:() => contestProblems().map(p => p.id),
    async start(r) {
      if (activeRound()?.at !== r.at) return;
      if (session?.active) await ask('round',['end']).catch(() => {});
      take(await ask('round',['start',...r.ids,'--minutes',String(r.minutes),'--name',r.name.slice(0,200) || 'Round','--start',String(Math.floor(r.at / 1000))]));
    },
    end:() => ask('round',['end']).then(() => take({active:false})).catch(() => refresh()),
    pass:(id, undo) => ask('round',['pass',id,...(undo ? ['--undo'] : [])]).then(take).catch(() => {})
  });
  $('goContests').onclick = () => show('contests');
  onPage('contests',() => { render(); if (!list) find(); refresh(); });
  window.addEventListener('focus',refresh);
  window.addEventListener('verd:judged',() => { if (contest()) refresh(); });
  window.addEventListener('verd:ran',() => { if (session?.active) refresh(); });
  return refresh();
}

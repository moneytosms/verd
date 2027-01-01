import {$, save, load, el, group, button, block, icon, pressed, copy, message, request, prefs, toast, ratingClass, ratingHelp} from './ui.js';
import {formatted,clearDiagrams} from './statement.js';
import {workbench} from './workbench.js';
import {testPanel} from './cases.js';
import {startTimer, parkTimer, stopTimer, refreshTimer, limitTimer, ranTimer, remember, slowTimer, reopenTimer} from './timer.js';
import {outcome} from './drill.js';
import {hints} from './hints.js';
import {took} from './interview.js';
import {offer} from './picker.js';
import {hasNudges} from './nudges.js';
import {ranRound, slowRound, nextInRound, paintRound, inRound, rounds} from './round.js';
import {archive, insights, lookup, pick, setStatus, forgetInsights} from './archive.js';
import {sync, crumb, sourceName, reference, mark, backToList, topicShown} from './catalog.js';
import {show} from './pages.js';

let sequence = 0, page, lastRun;

// Statements already read this session. Reopening one is immediate.
const cache = new Map(), inflight = new Map();
const KEEP = 40;
function idOf(target) {
  const cf = /codeforces\.com\/(?:problemset\/problem\/(\d+)\/|(?:contest|gym)\/(\d+)\/problem\/)(\w+)/i.exec(target);
  if (cf) return (cf[1] || cf[2]) + cf[3].toUpperCase();
  const cses = /^(?:https?:\/\/cses\.fi\/problemset\/task\/|cses:?)(\d+)\/?$/i.exec(target);
  if (cses) return 'cses:' + cses[1];
  if (/^0first$/i.test(target)) return '0First';
  return /^\d+[a-z]\d*$/i.test(target) ? target.toUpperCase() : target;
}
function recall(id) {
  const p = cache.get(id);
  if (!p) return;
  cache.delete(id);
  cache.set(id,p);
  return p;
}
function fetchProblem(target, id) {
  let job = inflight.get(id);
  if (job) return job;
  job = request('problem',[target]).then(p => {
    cache.set(id,p);
    if (cache.size > KEEP) cache.delete(cache.keys().next().value);
    return p;
  }).finally(() => inflight.delete(id));
  inflight.set(id,job);
  return job;
}
// Called on hover and focus. A pause of 120 ms is a sign of interest; one
// fetch runs at a time and a failure is left for the click to report.
let interest, prefetching = false;
export function prefetch(target) {
  clearTimeout(interest);
  if (!target) return;
  const id = idOf(target);
  if (cache.has(id)) return;
  interest = setTimeout(() => {
    if (prefetching || cache.has(id)) return;
    prefetching = true;
    fetchProblem(target,id).catch(() => {}).finally(() => prefetching = false);
  },120);
}

function unavailable(p, reason) {
  const url = p.url || lookup(p.id)?.url;
  const judge = url?.includes('cses.fi') ? 'CSES' : 'Codeforces';
  const actions = group('actions',button('Try again',() => {
    cache.delete(p.id);
    reopen(url || p.id,p.id);
  },'secondary','refresh'));
  if (url) actions.append(button('Copy ' + judge + ' link',() => copy(url),'link','copy'));
  return group('unavailable',el('h3','','Statement unavailable'),el('p','report',reason),actions);
}
function story(p) {
  if (!p.rich?.length && !p.statement?.trim() && !p.samples?.length)
    return unavailable(p,'verd has no statement text for this problem. It could not be downloaded or read from the judge.');
  const node = p.rich?.length ? formatted(p.rich,p.url) : group('story');
  // Older snapshots and the offline lesson retain the plain reader.
  const sections = (p.statement || '').split(/^(Input|Output|Constraints|Note|Notes|Interaction|Scoring)\s*:?\s*$/gmi);
  for (let i = 0; !p.rich?.length && i < sections.length; i++) {
    if (sections[i].trim()) node.append(el(i % 2 ? 'h3' : 'p','',sections[i].trim()));
  }
  const samples = group('samples');
  if (p.interactive) samples.append(el('p','warn','Interactive problem. Local tests are disabled.'));
  if (p.samples?.length) {
    samples.append(el('h3','','Sample tests'));
    p.samples.forEach((s,i) => samples.append(group('case',
      el('h4','','Sample ' + (i+1)),group('pair',block('Input',s.input),block('Expected output',s.output)))));
  }
  return group('',node,samples);
}
function heading(p) {
  const limits = group('limits');
  limits.append(el('span','num',p.id === '0First' ? 'Lesson' : p.id),el('span','',p.id === '0First' ? 'verd' : sourceName(p)));
  if (!prefs.spoilers && p.rating) {
    const rating = el('b',ratingClass(p.rating),String(p.rating));
    rating.title = ratingHelp;
    limits.append(rating);
  }
  if (p.time_limit_ms) limits.append(group('row',icon('clock'),p.time_limit_ms / 1000 + ' s'));
  if (p.memory_limit_mb) limits.append(group('row',icon('memory'),p.memory_limit_mb + ' MB'));
  if (p.status === 'solved') limits.append(group('row good',icon('solved'),'Solved'));
  if (p.status === 'attempted') limits.append(group('row warn',icon('attempted'),'Attempted'));
  // Only once the problem itself has loaded, and never for the lesson.
  if (page?.p === p && p.id !== '0First') {
    const b = button(p.status === 'solved' ? 'Mark as unsolved' : 'Mark as solved',() => toggleSolved(p),'link markSolved');
    b.title = 'Change the status verd keeps on this computer';
    const later = button(queued.has(p.id) ? 'In review' : 'Review later',reviewLater,'link reviewLater');
    pressed(later,queued.has(p.id));
    later.title = queued.has(p.id) ? 'In your review list. Click to take it out.' : 'Too hard today, or worth repeating: it comes back tomorrow';
    limits.append(b,later);
  }
  if (page?.p === p && p.id !== '0First' && !p.interactive) limits.append(hints(p));
  return [el('h2','',p.name || p.id),limits];
}
function refreshHeading() {
  if (page.bench) return page.bench.refresh();
  const [title,limits] = heading(page.p);
  $('detail').querySelector('h2')?.replaceWith(title);
  $('detail').querySelector('.limits')?.replaceWith(limits);
}
async function toggleSolved(p) {
  try {
    const {status} = await request('mark',[p.id,p.status === 'solved' ? 'clear' : 'solved']);
    p.status = status;
    setStatus(p.id,status);
    forgetInsights();
    if (page?.p === p) { mark(p); refreshHeading(); }
    toast(status === 'solved' ? 'Marked as solved.' : 'Marked as ' + status + '.');
  } catch (err) { toast(message(err)); }
}
// Auto submit follows the verdict, so there is nothing to mark by hand.
window.addEventListener('verd:judged',({detail:{id,verdict,text,tell}}) => {
  if (tell) toast(id + ': ' + text);
  if (!verdict) return;
  const status = verdict === 'OK' || lookup(id)?.status === 'solved' ? 'solved' : 'attempted';
  setStatus(id,status);
  forgetInsights();
  if (page?.p.id === id) { page.p.status = status; mark(page.p); refreshHeading(); }
  request('syncHistory').catch(() => {}); // The same submission, for Progress and the terminal.
});
// After the judge page opens by hand, the one thing verd cannot know is the verdict.
function reviewed() {
  const p = page?.p;
  if (p && p.status !== 'solved') toast('When the judge accepts it, mark it here.',['Mark as solved',() => toggleSolved(p)]);
}
export function next() {
  const {p} = page, own = nextInRound(p.id);
  if (own) return own();
  const source = lookup(p.id)?.source || (p.id.startsWith('cses:') ? 'cses' : 'cf');
  const near = p.rating ? {min:p.rating,max:p.rating + 200} : {};
  // A beginner's next problem is one with hints written for it.
  const gentle = p.id === '0First' || p.rating <= 1000 && hasNudges(p.id) ? archive().filter(q => q.status === 'unsolved' && q.id !== p.id && hasNudges(q.id) && !load('passed',{})[q.id]) : [];
  const found = gentle.sort((a,b) => a.rating - b.rating || b.solves - a.solves)[0] || (p.tags?.length && pick({...near,tags:p.tags,source,avoid:p.id})) || pick({...near,source,avoid:p.id});
  if (!found && archive().length) return toast('No unsolved problem near this one. Pick from the list.');
  if (!found) { show('home'); toast('Downloading the list of real problems, once…',{stay:true}); return sync(); }
  // From code to code: the statement stands beside it there too.
  solveIn(found.url || found.id);
}
const context = {heading,story,request,reviewed,next,accept,several,run:() => run(),submit:() => $('reviewSolution')?.click(),edited:() => actionBar(),broken:() => broken(page),touched:() => mend(page),hunted,quit:() => close()};

function renderTab() {
  if (!page) return;
  const {p,tab,path} = page;
  if (page.bench) {
    if (tab === 'tests') page.bench.updateTests(true);
    return;
  }
  if (tab === 'editor' && path) {
    clearDiagrams();
    page.builtIn = true;
    page.bench = workbench(page,context);
    actionBar();
    return;
  }
  const content = $('content');
  if (!content) return;
  clearDiagrams();
  if (!page.path) return content.replaceChildren(story(p));
  pressed($('statement'),tab !== 'tests');
  pressed($('tests'),tab === 'tests');
  if (tab !== 'tests') return content.replaceChildren(story(p));
  page.panel ||= testPanel(page,{...context,goLine() { openFile(); }});
  content.replaceChildren(page.panel.node);
  page.panel.update();
}
function actionBar() {
  document.body.dataset.problem = page?.p.id || '';
  paintRound();
  $('operations').hidden = !page;
  $('copyLink').hidden = !page?.p.url;
  $('bookmark').hidden = !page;
  // A way back to a run. A pass you have already seen needs none.
  if (lastRun && page === lastRun && !page.running) lastRun.seen = true;
  $('running').hidden = !lastRun || (!lastRun.running && page && inRound(page.p.id)) || (!lastRun.running && rounds()[0]?.ids.includes(lastRun.p.id)) || (!lastRun.running && (page?.p.id === lastRun.p.id || (lastRun.seen && lastRun.result?.verdict === 'AC')));
  if (!page) return;
  const {p,path,pending,running,lang} = page;
  $('language').value = lang;
  // Not a choice yet: Start solving asks for it.
  ($('language').closest('.pick') || $('language')).hidden = unspoken() && !page.chosen && !page.path;
  $('language').disabled = Boolean(pending || running);
  $('prepare').hidden = Boolean(path);
  $('prepare').disabled = Boolean(pending);
  $('prepare').lastChild.textContent = started(p.id) ? 'Continue solving' : 'Start solving';
  $('open').hidden = !path || prefs.after !== 'open';
  $('run').disabled = !path || p.interactive || Boolean(lastRun?.running);
  $('run').hidden = !path || Boolean(running);
  // After an accepted run the next step is in the panel, unless the code has changed since.
  const passed = page.result?.verdict === 'AC' && page.big?.status !== 'slow' && page.editedAfter !== page.result;
  $('run').classList.toggle('primary',!passed);
  $('run').classList.toggle('secondary',passed);
  $('prepare').className = path ? 'secondary' : 'primary';
  $('cancel').hidden = !running;
  if (page.bench) return;
  if (page.problemError) toast(page.problemError);
}
export function redraw() {
  refreshTimer();
  if (!page) return;
  const {p} = page;
  crumb(p);
  page.editor?.updateVimrc(prefs.vimrc);
  page.editor?.updateVim(prefs.vim);
  page.editor?.updateLook(prefs);
  page.editor?.updateIntelligence(prefs.intelligence);
  page.editor?.updateAutosave(prefs.autosave);
  if (page.bench) {
    page.bench.updateHelpers();
    page.bench.refresh();
    actionBar();
    return;
  }
  if (page.tab === 'editor' && page.path) return renderTab();
  const detail = $('detail');
  detail.replaceChildren(...heading(p));
  // Tabs only when there is something to switch to: the code is elsewhere.
  if (page.path) {
    const tabs = group('tabs segments');
    for (const [key,label] of [['statement','Statement'],['tests','Local tests']]) {
      const b = button(label,() => {
        page.tab = key;
        renderTab();
        $('reader').scrollTop = 0;
      },'');
      b.id = key;
      tabs.append(b);
    }
    detail.append(tabs);
  }
  const content = group('');
  content.id = 'content';
  detail.append(content);
  renderTab();
  actionBar();
}
// Problem ID to solution file, for everything waiting in Review.
let queued = new Map();
function listed({items}) {
  queued = new Map((items || []).map(i => [i.id,i.path]));
  if (page?.p.name !== undefined && $('detail').isConnected) refreshHeading();
}
export async function reviewLater() {
  const {p,lang} = page;
  try {
    if (queued.has(p.id)) {
      listed(await request('redo',['done',queued.get(p.id)]));
      return toast('Taken out of Review.');
    }
    // Review follows a solution file, so a problem not started yet gets one.
    let {path} = page;
    if (!path) ({path} = await request('edit',[reference(p),...(lang ? ['--lang',lang] : []),...(await shortStart() ? ['--short'] : [])]));
    await request('redo',['add',path]);
    // A new entry is due at once; "later" moves it to tomorrow, then 3, 7 and 14 days.
    listed(await request('redo',['later',path]));
    toast('Added to Review. It comes back tomorrow.',['Open Review',() => show('practice')]);
  } catch (err) { toast(message(err)); }
}
// Never discard a local draft as a side effect of changing problems, workspace,
// language, or a handoff from a browser. Let the editor resolve it explicitly.
// The window was asked to close with something unsaved. Saving is quicker than asking.
export async function closing() {
  const {runtime} = window, quit = () => {
    const {editor} = page || {}, leave = () => { runtime.EventsEmit('verd:leaving'); runtime.Quit(); };
    remember();
    if (!editor) return leave();
    editor.remember();
    // WebKit writes storage to disk half a second later; the window need not be seen waiting.
    runtime.WindowHide?.();
    setTimeout(leave,900);
  };
  runtime.EventsEmit('verd:heard');
  const editor = page?.editor;
  if (!editor?.dirty() || editor.autosaves() && await editor.save()) return quit();
  stay();
  const box = $('closing');
  box.querySelector('.actions').replaceChildren(
    button('Save and quit',async () => { if (await editor.save()) quit(); else box.close(); },'primary'),
    button('Keep editing',() => box.close(),'secondary'),
    button('Quit without saving',quit,'link'));
  if (!box.open) box.showModal();
}
export function dirty() { return Boolean(page?.editor?.dirty()); }
function teardown() {
  if (!page) return;
  clearDiagrams();
  parkTimer();
  page.editor?.dispose();
  page.bench?.dispose();
  page.panel?.dispose();
  page.editor = page.bench = page.panel = undefined;
}
function stay() {
  show('problem');
  document.body.classList.remove('browsing');
  page?.editor?.focus();
}
// Vim's :q. Nothing stays open: the list has the keyboard, on the problem just left.
function close() {
  leave(() => {
    ++sequence;
    page = undefined;
    $('detail').replaceChildren();
    $('detail').hidden = true;
    $('blank').hidden = false;
    $('crumb').replaceChildren();
    $('crumb').title = '';
    actionBar();
    backToList();
    mark();
  },'Save and leave');
}
document.addEventListener('verd:rest',() => { if (page?.path && !page.running && !dirty()) close(); });
// Runs `then` once the open draft is safe, now if it already is.
function leave(then, label = 'Save and open') {
  if (!dirty()) { teardown(); return then(); }
  const state = page, {editor} = page;
  const go = () => { if (page === state) { teardown(); return then(); } };
  const saveAndGo = () => Promise.resolve(editor.save()).then(ok => ok ? go() : stay());
  if (editor.autosaves()) return saveAndGo();
  stay();
  toast('This solution has unsaved changes.',[label,saveAndGo],['Discard',go]);
}
function activate(state) {
  ++sequence;
  page = state;
  const row = lookup(page.p.id);
  if (row) page.p.status = row.status;
  mark(page.p);
  redraw();
  if (page.path) request('redo',['list']).then(listed,() => {});
  if (page.path) startTimer(page.p.id,{pauseAway:prefs.after !== 'open'});
  $('reader').scrollTop = 0;
  if (!page.bench) $('reader').focus({preventScroll:true});
}
export function read(target) {
  target = target.replace(/^0first$/i,'0First').replace(/^cses:?(\d+)$/i,'cses:$1');
  const id = idOf(target);
  // The open solution is already here; choosing it again only returns to it.
  if (page?.p.id === id && page.path) {
    stay();
    return Promise.resolve();
  }
  return Promise.resolve(leave(() => reopen(target,id)));
}
function settle(p) {
  if (lastRun?.p.id === p.id && lastRun.running) {
    if (lastRun.builtIn) lastRun.tab = 'editor';
    activate(lastRun);
    lastRun.bench?.updateTests(true);
  } else activate({p,lang:spoken(p.id) || $('language').value,tab:'statement'});
}
async function reopen(target, id) {
  const ticket = ++sequence;
  page = undefined;
  mark();
  actionBar();
  show('problem');
  $('blank').hidden = true;
  $('detail').hidden = false;
  const cached = recall(id);
  if (cached) return settle(cached);
  // What the archive already knows appears at once; the text follows.
  const row = lookup(id);
  if (row) crumb(row); else $('crumb').textContent = 'Opening problem…';
  $('detail').replaceChildren(...(row ? heading(row) : [el('h2','',id.startsWith('http') ? 'Opening problem' : id)]));
  $('reader').scrollTop = 0;
  const slow = setTimeout(() => {
    if (ticket !== sequence) return;
    const bones = group('skeleton',...Array.from({length:7},() => el('i')));
    bones.setAttribute('role','status');
    bones.setAttribute('aria-label','Loading statement');
    $('detail').append(bones);
  },150);
  try {
    const p = await fetchProblem(target,id);
    if (ticket === sequence) settle(p);
  } catch (err) {
    if (ticket !== sequence) return;
    $('crumb').textContent = 'Problem unavailable';
    const known = row || {id,url:/^https:/.test(target) ? target : undefined};
    $('detail').replaceChildren(...(row ? heading(row) : []),unavailable(known,message(err)));
  } finally { clearTimeout(slow); }
}
async function openFile() {
  if (dirty()) return toast('Save or reload your solution first.');
  try { await request('open',[page.path]); }
  catch (err) { toast(message(err)); }
}
// verd's full template helps in contests and frightens in week one.
async function shortStart() {
  if (prefs.starter !== 'auto') return prefs.starter === 'short';
  try { return !(await insights()).handle; } catch { return true; }
}
// Problems you have code for, so Home and the button can say Continue.
const started = id => Boolean(load('started',{})[id]);
export const focusEditor = () => page?.editor?.focus();
// Nobody has said which language they write, so ask once, at the moment it matters.
const unspoken = () => !load('langs',{})[''] && !Object.keys(load('started',{})).length && $('language').options.length > 1;
function ask(usual) {
  return new Promise(done => {
    // Nothing is ticked: it is a question, and the first in line is no recommendation.
    const first = [usual,'python','cpp'].filter((l,i,all) => l && all.indexOf(l) === i), rank = o => (first.indexOf(o.value) + first.length + 1) % (first.length + 1);
    const options = [...$('language').options].sort((a,b) => rank(a) - rank(b));
    offer($('prepare'),options.map(o => o.textContent),-1,i => done(options[i].value),{0:'Which language do you write in?'});
  });
}
async function prepare() {
  const state = page;
  if (unspoken() && !state.chosen) {
    // Someone whose history is here starts on the language it is written in.
    const lang = await ask(await insights().then(i => i.lang,() => ''));
    if (page !== state) return;
    state.lang = $('language').value = lang;
  }
  state.pending = true;
  state.problemError = '';
  actionBar();
  try {
    const args = [reference(state.p)];
    if (state.lang) args.push('--lang',state.lang);
    if (await shortStart()) args.push('--short');
    if (prefs.indent !== '4') args.push('--indent',prefs.indent);
    const solution = await request('edit',args);
    state.path = solution.path;
    if (topicShown() && state.p.tags?.includes(topicShown())) save('planFor',{...load('planFor',{}),[state.p.id]:topicShown()});
    save('started',{...load('started',{}),[state.p.id]:Date.now()});
    state.line = solution.line;
    state.lang = solution.lang || state.lang;
    save('langs',{...load('langs',{}),[state.p.id]:state.lang,'':state.lang});
    if (state === page && prefs.after === 'open') await openFile();
    else { state.tab = 'editor'; state.focus = true; }
  } catch (err) { state.problemError = message(err); }
  finally {
    state.pending = false;
    if (page === state) {
      redraw();
      if (state.path) startTimer(state.p.id,{pauseAway:prefs.after !== 'open'});
      $('reader').scrollTop = 0;
    }
  }
}
export const addTest = () => page?.bench?.addTest();
// Your own start for new files, taken from the code on screen.
export async function useAsStart(op = 'save') {
  const state = page;
  if (!state?.path || state.p.id === '0First') return;
  const editor = state.editor;
  if (op === 'save' && dirty() && !await editor.save()) return toast('Save your solution first.');
  const name = $('language').selectedOptions[0]?.text || state.lang;
  try {
    const r = await request('template',[op,state.path,...(op === 'save' ? [String(editor.line())] : [])]);
    if (!r.changed) return toast('New ' + name + ' files already start the way verd made them.');
    toast({save:'New ' + name + ' files now start with this code.',reset:'New ' + name + ' files start the way verd made them again.',undo:'Undone.'}[op],...(op === 'undo' ? [] : [['Undo',() => useAsStart('undo')]]));
  } catch (err) { toast(message(err)); }
}
// Code kept in the library: verd's own and the user's.
export async function insertSnippet() {
  const state = page;
  if (!state?.path) return;
  try {
    const {snippets} = await request('snippets',[state.lang]);
    if (page !== state) return;
    if (!snippets.length) return toast('No snippets for this language yet. Add one with: verd snippet add');
    offer($('editor'),snippets.map(s => s.description ? s.name + ' · ' + s.description : s.name),-1,i => state.editor.insert(snippets[i].code));
  } catch (err) { toast(message(err)); }
}
export const stressTest = () => page?.bench?.stress();
// Timed practice: open, start solving, set the clock.
export async function solveIn(target, minutes) {
  await read(target);
  if (page?.p.id !== idOf(target) && page?.p.url !== target) return;
  if (!page.path) await prepare();
  if (page.path && minutes && !inRound(page.p.id)) limitTimer(minutes);
}
async function run() {
  if (lastRun?.running || !page?.path || page.p.interactive) return;
  const state = page;
  if (dirty()) {
    $('run').disabled = true;
    let saved = false;
    try { saved = await state.editor.save(); }
    catch (err) { toast(message(err)); }
    finally { actionBar(); }
    if (page !== state || !saved || dirty()) {
      if (page === state) { state.tab = 'editor'; renderTab(); toast('Save your solution before testing.'); }
      return;
    }
  }
  // Neither right nor wrong until the code was changed: then that run was a miss.
  const missed = state.result?.verdict === '??' && state.editedAfter === state.result && state.result.tests.some(t => t.verdict === '??' && (t.expected || '').trim());
  lastRun = state;
  state.running = true;
  state.tab = 'tests';
  state.error = '';
  state.result = state.draft = state.editedAfter = null;
  state.ran = state.editor?.doc();
  state.unbroken = false;
  state.solvedIn = '';
  if (state.stress) state.stress.shown = false;
  state.big = null;
  state.editor?.diagnostics([]);
  $('cancel').disabled = false;
  const start = performance.now();
  function tick() {
    $('running').textContent = state.p.id + ' · ' + ((performance.now() - start) / 1000).toFixed(1) + ' s';
  }
  tick();
  const timer = setInterval(tick,200);
  if (page.bench) { page.bench.updateTests(true); actionBar(); }
  else { redraw(); $('reader').scrollTop = 0; }
  try { state.result = lenient(state.p.id,await request('test',[state.path])); }
  catch (err) { state.error = message(err); }
  finally {
    clearInterval(timer);
    state.running = false;
    $('running').textContent = 'Back to ' + (state.p.name || state.p.id) + (!state.result ? '' : state.result.verdict === 'AC' ? ': passed' : ': not passed yet');
    // An answer only a person can check has neither passed nor failed yet.
    const good = state.result?.verdict === 'AC' && !broken(state);
    if (state.result && missed) { ranRound(state.p.id,false); ranTimer(state.p.id,false); }
    if (state.result && state.result.verdict !== '??') { ranRound(state.p.id,good); state.timed = outcome(ranTimer(state.p.id,good)); }
    if (good) won(state);
    else if (state.result) { if (state.result.verdict !== '??') took(state.p.id,'run'); lost(state); }
    if (page === state) {
      // A run may write the samples to disk; list them again next time.
      if (page.bench) page.bench.updateTests(false);
      else if (state.tab === 'tests') renderTab();
      state.editor?.diagnostics(state.result?.diagnostics);
    }
    actionBar();
    window.dispatchEvent(new Event('verd:ran'));
  }
}
// The stress test broke this very code: no sample can make up for that, until it changes.
const broken = state => Boolean(state.path && load('broken',{})[state.path]);
function mend(state) {
  if (state.mended) return;
  state.mended = true;
  const {[state.path]:was,...rest} = load('broken',{});
  if (was) { state.unbroken = true; save('broken',rest); }
}
function hunted(state, found) {
  if (found.kind === 'limit') return mend(state);
  if (found.kind === 'error') return;
  const {id} = state.p, {[id]:_,...passed} = load('passed',{});
  state.mended = false;
  save('broken',{...load('broken',{}),[state.path]:1});
  save('passed',passed);
  slowRound(id);
  reopenTimer(id);
  forgetInsights();
  actionBar();
}
// A test of your own fails: passing the samples proved nothing yet.
function lost(state) {
  const {id} = state.p, tests = state.result.tests || [], given = t => /^sample/i.test(t.name);
  if (!load('passed',{})[id] || !tests.some(t => !given(t) && t.verdict !== 'AC' && t.verdict !== '??') || tests.some(t => given(t) && t.verdict !== 'AC')) return;
  const {[id]:_,...passed} = load('passed',{});
  save('passed',passed);
  reopenTimer(id);
  forgetInsights();
}
function won(state) {
  const {id} = state.p;
  state.solvedIn = prefs.showTimer ? stopTimer(id) : '';
  if (id === '0First') save('lesson',true);
  save('passed',{...load('passed',{}),[id]:Date.now()});
  if (id !== '0First' && state.solvedIn) save('times',{...load('times',{}),[id]:state.solvedIn});
  forgetInsights();
  if (state.timed) toast('Timed practice done: ' + state.timed + '.',['See it in Progress',() => $('stats').click()]);
  if (id !== '0First') large(state,state.result);
}
// Problems the person said have several right answers, though the statement does not.
function lenient(id, result) {
  if (!load('several',{})[id] || result.verdict !== 'WA') return result;
  for (const t of result.tests) if (t.verdict === 'WA' && /^sample/i.test(t.name) && (t.actual || '').trim()) t.verdict = '??';
  if (!result.tests.some(t => t.verdict !== 'AC' && t.verdict !== '??')) result.verdict = '??';
  return result;
}
function several() {
  const state = page, {id} = state.p, before = JSON.stringify(state.result);
  const set = (on, result) => {
    const {[id]:_,...rest} = load('several',{});
    save('several',on ? {...rest,[id]:1} : rest);
    state.result = result;
    if (page === state) { state.bench?.updateTests(false); actionBar(); }
  };
  save('several',{...load('several',{}),[id]:1});
  set(true,lenient(id,JSON.parse(before)));
  toast('Here a different answer now shows as Not checked. Compare yours with the rules in the statement.',['Undo',() => set(false,JSON.parse(before))]);
}
// The person looked at an answer verd cannot judge, and says it is right.
function accept() {
  const state = page, {result} = state;
  for (const t of result.tests) if (t.verdict === '??') t.verdict = 'AC';
  result.passed = result.tests.filter(t => t.verdict === 'AC').length;
  result.verdict = 'AC';
  ranRound(state.p.id,true,true);
  state.timed = outcome(ranTimer(state.p.id,true));
  won(state);
  state.bench?.updateTests(false);
  actionBar();
}
// Samples are small. An input as large as the limits allow shows whether the idea is fast enough.
async function large(state, result) {
  let big;
  const show = () => {
    if (page !== state) return;
    if (state.bench) state.bench.updateTests(false);
    else if (state.tab === 'tests') renderTab();
    actionBar();
  };
  // Most answers are quick; only a wait worth explaining is shown.
  const wait = setTimeout(() => { if (state.result === result) { state.big = {status:'running'}; show(); } },400);
  try { big = await request('big',[state.path]); } catch {}
  clearTimeout(wait);
  if (state.result !== result) return;
  result.small = big?.small;
  const said = state.big || result.small;
  state.big = null;
  if (state.editedAfter === result || !big || big.status === 'unclear') { if (said) show(); return; }
  state.big = big;
  if (big.status === 'slow') {
    const {[state.p.id]:_,...passed} = load('passed',{});
    save('passed',passed);
    slowTimer(state.p.id);
    slowRound(state.p.id);
  }
  show();
}
export function workspaceChanged() {
  lastRun = undefined;
  if (page) {
    const {p} = page;
    leave(() => activate({p,tab:'statement',lang:$('language').value}));
  }
  actionBar();
}
// The language a problem was last solved in; without an ID, the last one used.
const spoken = (id = '') => load('langs',{})[id];
export function setLanguages(languages, lang) {
  if (!languages?.length) return;
  const value = [page?.lang,spoken(),lang].find(l => languages.includes(l)) || languages[0];
  const names = new Map([['cpp','C++'],['c','C'],['python','Python'],['go','Go'],['java','Java'],
    ['rust','Rust'],['kotlin','Kotlin'],['javascript','JavaScript'],['typescript','TypeScript']]);
  $('language').replaceChildren(...languages.map(l => new Option(names.get(l) || l,l)));
  $('language').value = value;
  if (page) page.lang = value;
}
export function reader() {
  $('language').append(new Option('Default',''));
  $('bookmark').onclick = () => mark(page.p,true);
  $('copyLink').onclick = () => copy(page.p.url);
  $('prepare').onclick = prepare;
  $('open').onclick = openFile;
  $('run').onclick = run;
  $('cancel').onclick = async () => {
    $('cancel').disabled = true;
    try { if (!await window.go.main.App.Cancel()) $('cancel').disabled = false; }
    catch (err) { $('cancel').disabled = false; toast(message(err)); }
  };
  $('running').onclick = () => {
    const back = () => {
      lastRun.tab = lastRun.builtIn ? 'editor' : 'tests';
      activate(lastRun);
      lastRun.bench?.updateTests(true);
    };
    if (lastRun === page) return back();
    leave(back);
  };
  $('language').onchange = () => {
    const lang = $('language').value, {p} = page;
    $('language').value = page.lang;
    leave(() => {
      const coding = Boolean(page.path);
      page = {p,lang,tab:'statement',chosen:true};
      redraw();
      // Already solving: go straight to the file in the other language.
      if (coding) prepare();
    });
  };
  // Ctrl/Cmd+Enter runs from anywhere on an open solution.
  document.addEventListener('keydown',e => {
    if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey) || e.altKey || e.defaultPrevented || e.repeat || e.isComposing) return;
    if (document.body.dataset.page !== 'problem' || !page || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    if (page.path) run(); else $('prepare').click();
  });
}

import {$, el, load, group, button, block, request, message, toast} from './ui.js';
import {show, page, onPage} from './pages.js';
import {lookup} from './archive.js';
import {reference} from './catalog.js';
import {row, ago, until} from './home.js';

let read, queue, cases, failure = '';
// Removals wait a few seconds before they reach disk, so Undo is free and exact.
const removing = new Map();
const open = new Map();
const words = {
  WA:['Wrong answer','Your program printed something different from the expected output.'],
  TLE:['Time limit','Your program ran too long and was stopped. Look for a loop that is too slow for the largest input.'],
  RE:['Runtime error','Your program crashed. Common causes are reading past the end of an array, or dividing by zero.'],
  MLE:['Memory limit','Your program used more memory than the problem allows.'],
  CE:['Compile error','The code did not compile.'],
  AC:['Accepted','The output matched.'],
  UNK:['Not checked','There is no expected output to compare with.']
};
const problem = item => lookup(item.id) || (item.id === '0First' && {id:item.id,name:'One more table',status:''}) || {id:item.id,name:item.id,status:'attempted'};
const file = path => path.split(/[\\/]/).pop();

async function refresh() {
  const [a,b] = await Promise.allSettled([request('redo',['list']),request('replay',['list'])]);
  if (a.status === 'fulfilled') queue = a.value.items || [];
  if (b.status === 'fulfilled') cases = b.value.items || [];
  failure = [a,b].filter(r => r.status === 'rejected').map(r => message(r.reason))[0] || '';
  render();
}

async function act(kind, args) {
  try {
    const {items} = await request(kind,args);
    if (kind === 'redo') queue = items || []; else cases = items || [];
    render();
  } catch (err) { toast(message(err)); }
}
function remove(kind, op, item) {
  const key = kind + item.path;
  removing.set(key,setTimeout(async () => {
    await act(kind,[op,item.path]);
    removing.delete(key);
    render();
  },8000));
  render();
  document.querySelector('[data-undo="' + CSS.escape(key) + '"]')?.focus();
}
function removed(kind, item, text) {
  const key = kind + item.path;
  const undo = button('Undo',() => { clearTimeout(removing.get(key)); removing.delete(key); render(); },'link');
  undo.dataset.undo = key;
  return group('entry removed',el('span','quiet',item.id + ' ' + text),undo);
}

function review(item) {
  if (removing.has('redo' + item.path)) return removed('redo',item,'removed from the queue.');
  const p = problem(item);
  const later = button('Not today',() => act('redo',['later',item.path]),'link');
  later.title = 'Puts it off: by a day the first time, then 3, 7 and 14 days';
  const done = button('Remove',() => remove('redo','done',item),'link');
  done.title = 'Done with it: it will not come back';
  for (const b of [later,done]) b.setAttribute('aria-label',b.textContent + ': ' + item.id);
  return group('entry',row(p,{note:item.note,open:() => read(reference(p))}),
    el('span',item.due <= Date.now() / 1000 ? 'when warn' : 'when quiet',until(item.due)),group('entryActions',later,done));
}

function detail(item, state) {
  const [, about] = words[item.verdict] || [item.verdict,''];
  const explain = state.data?.hint || about;
  const box = group('caseDetail',el('p','',explain));
  if (state.error) box.append(el('p','bad',state.error));
  const d = state.data;
  if (!d) { if (!state.error) box.append(el('p','quiet','Loading the saved case…')); return box; }
  box.append(block('Input',d.input),group('pair',block('Expected output',d.expected),block('Your output',d.actual)));
  if (d.stderr) box.append(block('Error messages (standard error)',d.stderr));
  if (d.truncated) box.append(el('p','quiet','Long output was cut short. Input and expected output are complete.'));
  if (state.run) {
    const passed = state.run.verdict === 'AC';
    const [name] = words[state.run.verdict] || [state.run.verdict];
    const result = el('p',passed ? 'good' : 'bad','Run again: ' + name + (passed ? '. Your current code passes this case.' : ''));
    result.setAttribute('role','status');
    box.append(result);
    if (!passed) box.append(block('New output',state.run.actual || state.run.stderr || ''));
  }
  const again = button(state.running ? 'Running…' : 'Run again with current code',async () => {
    state.running = true; state.error = ''; render();
    try { state.run = await request('replay',['run',item.path]); }
    catch (err) { state.error = message(err); }
    state.running = false; render();
  },'secondary','play');
  again.disabled = state.running;
  box.append(group('actions',again,button('Open the problem',() => read(reference(problem(item))),'link'),
    button('Delete case',() => remove('replay','forget',item),'link')));
  return box;
}
function saved(item) {
  if (removing.has('replay' + item.path)) return removed('replay',item,'case deleted.');
  const [name] = words[item.verdict] || [item.verdict];
  const state = open.get(item.path);
  const head = button('',async () => {
    if (open.delete(item.path)) return render();
    const next = {};
    open.set(item.path,next);
    render();
    try { next.data = await request('replay',['show',item.path]); }
    catch (err) { next.error = message(err); }
    render();
  },'caseHead');
  head.setAttribute('aria-expanded',String(!!state));
  head.dataset.path = item.path;
  head.append(el('span','pid cut',item.id === '0First' ? 'Lesson' : item.id),el('span','cut',problem(item).name),el('span','quiet cut',item.name.replace(/^sample-/,'Sample ').replace(/^custom-/,'Your test ') + ', ' + file(item.path)),
    // Passing every test since then settles it.
    load('passed',{})[item.id] > item.timestamp * 1000 ? el('span','good','Passes now') : el('span',item.verdict === 'AC' ? 'good' : 'bad',name),el('span','quiet when',item.timestamp ? ago(item.timestamp * 1000) : ''));
  const node = group('case',head);
  if (state) node.append(detail(item,state));
  return node;
}

function render() {
  if (page() !== 'practice') return;
  const node = $('review');
  const held = document.activeElement?.closest?.('#review [data-path]')?.dataset.path;
  const scroll = node.scrollTop;
  const wrap = group('sheetPage reviewPage');
  if (failure) wrap.append(el('p','bad',failure),group('actions',button('Try again',refresh,'secondary')));
  const redo = el('section');
  const due = (queue || []).filter(i => i.due <= Date.now() / 1000).length;
  redo.append(group('head',el('h1','','Solve again'),el('span','quiet',due ? due + ' due now' : '')));
  if (!queue) redo.append(el('p','quiet',failure ? '' : 'Loading…'));
  else if (!queue.length) {
    const last = load('recent',[]).find(p => p.id !== '0First');
    redo.append(el('p','empty','Nothing here yet. When a problem was hard, open it and choose Review later under its name. It comes back the next day so you can solve it again from memory.'),
      group('actions',last ? button('Open your last problem, ' + (last.name || last.id),() => read(reference(last)),'secondary') : button('Browse problems',() => document.querySelector('nav [data-view=library]').click(),'secondary')));
  }
  else redo.append(el('p','quiet','Solve these again from memory when they are due. Not today puts one off, a little longer each time.'),
    ...[...queue].sort((a,b) => a.due - b.due).map(review));
  const failed = el('section');
  failed.append(group('head',el('h2','','Inputs that broke your code')));
  if (!cases) failed.append(el('p','quiet',failure ? '' : 'Loading…'));
  else if (!cases.length) failed.append(el('p','empty','Nothing here yet. When a test fails, its input is kept here so you can run your fixed code on it again.'));
  else failed.append(el('p','quiet','The last input that broke each solution. Open one to see what went wrong.'),...cases.map(saved));
  wrap.append(redo,failed);
  node.replaceChildren(wrap);
  node.scrollTop = scroll;
  if (held) node.querySelector('[data-path="' + CSS.escape(held) + '"]')?.focus({preventScroll:true});
}

export function practice(openProblem) {
  read = openProblem;
  $('practice').onclick = () => show('practice');
  onPage('practice',() => { render(); refresh(); });
}

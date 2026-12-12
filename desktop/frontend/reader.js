import {$, el, group, button, block, icon, pressed, copy, message, request, prefs, toast} from './ui.js';
import {sourceName, reference, mark} from './catalog.js';

let sequence = 0, page, lastRun;
const verdict = {
  AC:'Passed', WA:'Wrong answer', CE:'Compilation failed', TLE:'Time limit exceeded',
  MLE:'Memory limit exceeded', RE:'Runtime error', '??':'Not judged'
};
function story(p) {
  const node = group('story');
  // Statement text has already been flattened by verd. Never render remote HTML.
  const sections = (p.statement || 'No statement available.').split(/^(Input|Output|Constraints|Note|Notes|Interaction|Scoring)\s*:?\s*$/gmi);
  for (let i = 0; i < sections.length; i++) {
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
function testReport(data) {
  const {tests = [], verdict:result, compile_error, diagnostics, passed, total} = data;
  const box = group('tests');
  const label = verdict[result] || result || 'Test run';
  box.append(el('h3',result === 'AC' ? 'good' : 'warn',label + (total ? ' · ' + passed + '/' + total : '')));
  if (compile_error) box.append(block('Compiler output',compile_error));
  for (const diag of diagnostics || []) {
    box.append(el('p','report',[diag.file,diag.line,diag.column].filter(Boolean).join(':') + '  ' + diag.message));
  }
  // Materialize only the expanded test's output. A single run may contain MB of text.
  let expanded = false;
  for (const t of tests || []) {
    const d = el('details','case');
    const title = el('summary');
    title.append(el('strong',t.verdict === 'AC' ? 'good' : 'warn',t.verdict),
      el('span','cut',t.name),group('spacer'),el('small','quiet',[t.time_ms != null ? t.time_ms + ' ms' : '', t.memory_mb ? t.memory_mb + ' MB' : ''].filter(Boolean).join(' · ')));
    d.append(title);
    d.ontoggle = () => {
      if (!d.open || d.children.length > 1) return;
      if (t.detail) d.append(el('p','',t.detail));
      if (t.hint) d.append(el('p','good',t.hint));
      d.append(block('Input',t.input),group('pair',block('Expected',t.expected),block('Actual',t.actual)));
      if (t.stderr) d.append(block('Standard error',t.stderr));
    };
    if (t.verdict !== 'AC' && !expanded) d.open = expanded = true;
    box.append(d);
  }
  box.append(el('p','quiet','These are local results, not a submission.'));
  return box;
}
function renderTab() {
  const content = $('content');
  if (!content || !page) return;
  const {p,tab,path,running,error,result} = page;
  pressed($('statement'),tab === 'statement');
  pressed($('tests'),tab === 'tests');
  if (tab === 'statement') content.replaceChildren(story(p));
  else if (running) content.replaceChildren(el('p','report','Running locally. You can keep reading or cancel below.'));
  else if (error) content.replaceChildren(el('p','report bad',error));
  else if (result) content.replaceChildren(testReport(result));
  else content.replaceChildren(el('p','report',p.interactive ? 'Interactive problems cannot be tested locally.' :
    path ? 'Save your changes in your editor, then run tests here.' : 'Prepare a solution first. Tests run on your machine.'));
}
function actionBar() {
  document.querySelector('footer').hidden = !page;
  $('copyLink').hidden = !page?.p.url;
  $('bookmark').hidden = !page;
  $('running').hidden = !lastRun || (page === lastRun && !page.running);
  if (!page) return;
  const {p,path,pending,running,lang} = page;
  $('language').value = lang;
  $('language').disabled = Boolean(pending || running);
  $('prepare').hidden = Boolean(path);
  $('prepare').disabled = Boolean(pending);
  $('open').hidden = !path;
  $('run').hidden = $('cancel').hidden = false;
  $('run').disabled = !path || p.interactive || Boolean(lastRun?.running);
  $('run').hidden = Boolean(running);
  $('cancel').hidden = !running;
  $('notice').replaceChildren();
  if (path) {
    const file = button(path,() => copy(path),'link');
    file.title = 'Copy path';
    $('notice').append(file);
  } else $('notice').textContent = pending ? 'Preparing your solution…' : 'Uses your workspace and template. Run only code you trust.';
  if (page.problemError) $('notice').append(el('p','bad',page.problemError));
}
export function redraw() {
  if (!page) return;
  const {p} = page;
  $('crumb').textContent = sourceName(p) + '  /  ' + p.id;
  const detail = $('detail');
  detail.replaceChildren(el('p','eyebrow',sourceName(p) + '   /   ' + p.id),el('h2','',p.name || p.id));
  const limits = group('limits');
  if (p.time_limit_ms) limits.append(group('row',icon('clock'),p.time_limit_ms / 1000 + ' s'));
  if (p.memory_limit_mb) limits.append(group('row',icon('memory'),p.memory_limit_mb + ' MB'));
  if (!prefs.spoilers && p.rating) limits.append(el('span','',p.rating + ' rating'));
  if (p.status && p.status !== 'unsolved') limits.append(el('span','good',p.status));
  detail.append(limits);
  if (!prefs.spoilers && p.tags?.length) detail.append(group('tags', ...p.tags.map(t => el('span','',t))));
  const tabs = group('tabs');
  for (const [key,label] of [['statement','Statement'],['tests','Local tests']]) {
    const b = button(label,() => { page.tab = key; renderTab(); },'');
    b.id = key;
    tabs.append(b);
  }
  if (page.path) tabs.append(group('spacer'),button('Queue redo', queue, 'link'));
  const content = group('');
  content.id = 'content';
  detail.append(tabs,content);
  renderTab();
  actionBar();
}
async function queue() {
  try { await request('redo',['add',page.path]); toast('Added to your redo queue.'); }
  catch (err) { toast(message(err)); }
}
function activate(state) {
  ++sequence;
  page = state;
  mark(page.p);
  redraw();
  $('reader').scrollTop = 0;
  $('reader').focus({preventScroll:true});
}
export async function read(target) {
  target = target.replace(/^cses:?(\d+)$/i,'cses:$1');
  const ticket = ++sequence;
  page = undefined;
  mark();
  actionBar();
  $('welcome').hidden = true;
  $('detail').hidden = false;
  $('crumb').textContent = 'Opening problem…';
  $('detail').replaceChildren(el('p','quiet','Loading statement…'));
  try {
    const p = await request('problem',[target]);
    if (ticket !== sequence) return;
    activate(lastRun?.p.id === p.id && lastRun.running ? lastRun : {p,lang:$('language').value,tab:'statement'});
  } catch (err) {
    if (ticket !== sequence) return;
    $('crumb').textContent = 'Problem unavailable';
    $('detail').replaceChildren(el('p','report',message(err)),button('Try again',() => read(target),'link'));
  }
}
async function openFile() {
  try { await request('open',[page.path]); }
  catch (err) { toast(message(err)); }
}
async function prepare() {
  const state = page;
  state.pending = true;
  state.problemError = '';
  actionBar();
  try {
    const args = [reference(state.p)];
    if (state.lang) args.push('--lang',state.lang);
    const solution = await request('edit',args);
    state.path = solution.path;
    if (state === page && prefs.after === 'open') await openFile();
  } catch (err) { state.problemError = message(err); }
  finally {
    state.pending = false;
    if (page === state) redraw();
  }
}
async function run() {
  if (lastRun?.running || !page?.path || page.p.interactive) return;
  const state = lastRun = page;
  state.running = true;
  state.tab = 'tests';
  state.error = '';
  state.result = null;
  $('cancel').disabled = false;
  const start = performance.now();
  function tick() {
    $('running').textContent = state.p.id + ' · ' + ((performance.now() - start) / 1000).toFixed(1) + ' s';
  }
  tick();
  const timer = setInterval(tick,200);
  redraw();
  $('reader').scrollTop = 0;
  try { state.result = await request('test',[state.path]); }
  catch (err) { state.error = message(err); }
  finally {
    clearInterval(timer);
    state.running = false;
    $('running').textContent = state.p.id + ' · ' + (state.result?.verdict || 'Run ended');
    if (page === state && state.tab === 'tests') renderTab();
    actionBar();
  }
}
export function workspaceChanged() {
  lastRun = undefined;
  if (page) activate({p:page.p,tab:'statement',lang:$('language').value});
  actionBar();
}
export function setLanguages(languages, lang) {
  if (!languages?.length) return;
  const value = page?.lang || lang || languages[0];
  $('language').replaceChildren(...languages.map(l => new Option(l,l)));
  $('language').value = value;
  if (page) page.lang = value;
}
export function reader() {
  $('language').append(new Option('Default',''));
  $('start').onclick = () => read('0First');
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
  $('running').onclick = () => { lastRun.tab = 'tests'; activate(lastRun); };
  $('language').onchange = () => {
    page = {p:page.p,lang:$('language').value,tab:page.tab};
    redraw();
  };
}

import {archive} from './archive.js';
import {button, copy, el, group, message, mod, request, toast,pressed, prefs} from './ui.js';
import {bound} from './hints.js';
import {canStress, openStress, stressView} from './stress.js';
import {compare, pane, reveal, sentence} from './diff.js';

// The test panel: a strip with one segment per test, and the selected test.
// Everything from the judge, the disk or the compiler goes in as text.
const names = {AC:'Accepted',WA:'Wrong answer',CE:'Compile error',TLE:'Time limit exceeded',
  MLE:'Memory limit exceeded',RE:'Runtime error','??':'Not checked'};
// On the small tabs: a word, not a judge's abbreviation.
const short = {AC:'',WA:'wrong',RE:'crashed',TLE:'too slow',MLE:'memory',CE:'','??':'look'};
const key = name => String(name).toLowerCase().replace(/[\s_-]+/g,'-');
const pretty = name => key(name).replace(/^(sample|custom)-/,(_,kind) => kind === 'sample' ? 'Sample ' : 'Custom ');
const megabytes = n => Number(n.toFixed(1)) + ' MB';

// Saved tests first, then anything the runner reported that is not listed.
function rows(state) {
  const number = c => Number(/\d+$/.exec(c.name)?.[0]) || 0;
  const saved = state.cases?.slice().sort((a,b) => (a.custom ? 1 : 0) - (b.custom ? 1 : 0) || number(a) - number(b)) || (state.p.samples || []).map((s,i) => ({name:'sample-' + (i+1),input:s.input,expected:s.output}));
  const ran = new Map((state.result?.tests || []).map(t => [key(t.name),t]));
  const list = saved.map(c => {
    const result = ran.get(key(c.name));
    ran.delete(key(c.name));
    return {key:key(c.name),test:c,result};
  });
  for (const [k,result] of ran) list.push({key:k,result});
  return list;
}
// One plain sentence for why this test failed.
// Python's own last line, and where it happened: "SyntaxError: invalid syntax", 30.
// Everything printed is the answer, so prints for yourself go to the other stream.
const extra = code => 'You print more lines than the answer has. A print inside a loop runs once for every round; if you want it once, put it after the loop. Printing only for yourself? Use ' + code + ' and verd shows it apart.';
const debugging = {py:extra('print(…, file=sys.stderr), with import sys at the top,'),cpp:extra('cerr << … << endl;'),c:extra('fprintf(stderr, …)'),java:extra('System.err.println(…)'),rs:extra('eprintln!(…)'),go:extra('println(…)'),js:extra('console.error(…)')};
function fault(stderr = '') {
  const m = /^((?:\w+\.)*\w*(?:Error|Exception|Interrupt)): ?(.*)$/m.exec(stderr.trimEnd().split('\n').at(-1) || '');
  if (!m) return null;
  const line = [...stderr.matchAll(/File ".*?", line (\d+)/g)].at(-1)?.[1];
  // Python takes % on text for old-style formatting, which nobody here meant.
  if (/^not all arguments converted/.test(m[2])) m[2] = 'this is text, not a number';
  return {kind:m[1],text:m[1] + (m[2] ? ': ' + m[2] : ''),line,syntax:/^(Syntax|Indentation|Tab)Error$/.test(m[1])};
}
// Samples often hold several cases; when line N answers case N, say so.
// Finds case `n` of `t` in an input that starts with their number. Problems seldom say
// where a case ends, so try the usual shapes and take one only if it fits every line.
export function inputOf(input, n) {
  const lines = input.trimEnd().split('\n'), t = Number(lines[0]);
  if (!/^\s*\d+\s*$/.test(lines[0]) || !(n >= 1 && n <= t)) return null;
  const body = lines.slice(1);
  if (body.some(l => !l.trim())) return null;
  const shapes = [];
  // How many lines a case has: fixed, or a fixed part plus a number from its first line.
  for (let extra = 1; extra <= 4; extra++) for (let column = -1; column < 3; column++) {
    let at = 0, found, width;
    for (let c = 1; c <= t; c++) {
      // Cases start alike: a shape that opens one on a line of another length is wrong.
      const head = body[at]?.trim().split(/\s+/) || [];
      if (column >= 0 && head.length !== (width ??= head.length)) { at = -1; break; }
      const more = column < 0 ? 0 : Number(head[column]);
      const size = extra + more;
      if (!Number.isInteger(size) || size < 1 || at + size > body.length) { at = -1; break; }
      if (c === n) found = [at,at + size];
      at += size;
    }
    if (at === body.length && found) shapes.push(found);
  }
  if (!shapes.length || shapes.some(s => s[0] !== shapes[0][0] || s[1] !== shapes[0][1])) return null;
  const [from,to] = shapes[0], start = [lines[0],...body.slice(0,from)].join('\n').length + 1;
  const text = body.slice(from,to).join('\n');
  return {text,mark:[start,text.length]};
}
function caseOf(first, result) {
  const t = /^\s*(\d+)\s*\n/.exec(result.input || '')?.[1];
  return first && t > 1 && (result.expected || '').trim().split('\n').length === +t ? ', in case ' + first.line + ' of ' + t : '';
}
function why(result, diff, p) {
  const v = result.verdict;
  if (v === 'WA') return (diff ? sentence(diff.first) + caseOf(diff.first,result) : result.detail || 'The output differs') + '.';
  if (v === 'TLE') return 'Too slow: stopped after ' + (result.time_ms ?? '?') + ' ms' + (p.time_limit_ms ? ', the limit is ' + p.time_limit_ms + ' ms' : '') + '.';
  if (v === 'MLE') return 'Out of memory: used ' + megabytes(result.memory_mb || 0) + (p.memory_limit_mb ? ', the limit is ' + p.memory_limit_mb + ' MB' : '') + '.';
  const f = v === 'RE' && fault(result.stderr);
  if (f) return (f.line ? 'Line ' + f.line + ': ' : '') + f.text + (/[.?!]$/.test(f.text) ? '' : '.');
  if (v === 'RE') return 'Your program crashed' + (result.detail ? ' (' + result.detail + ')' : '') + '.';
  if (v === '??') return (result.expected || '').trim() ? shape(result) || 'Your answer differs from ' + (/^sample/i.test(result.name) ? 'the sample' : 'the one you gave for this test') + '. This problem can have more than one right answer, so yours may be right too: check it against the rules in the statement.' : 'This test has no expected output to compare with.';
  return '';
}
// After the smallest input its neighbours: where one number is all there is, 2 or 3 may be the special one.
function further(small, list, rules) {
  const lines = (small || '').trim().split('\n'), n = Number(lines.at(-1));
  if (!small || !/^\d+$/.test(lines.at(-1)) || lines.slice(0,-1).some(l => l !== '1') || /\b(even|odd|prime|divisible|multiple|power)\b/i.test(rules)) return '';
  const tried = new Set(list.map(r => (r.test?.input ?? r.result?.input ?? '').trim()));
  if (!tried.has(small.trim())) return '';
  for (let i = n + 1; i <= n + 2; i++) { const t = [...lines.slice(0,-1),i].join('\n'); if (!tried.has(t)) return t + '\n'; }
  return '';
}
// Codes such as 00, 01, 11 all have one length. Dropping zeros in front is a slip, not another answer.
function shape(result) {
  const [want,got] = [result.expected,result.actual || ''].map(t => t.trim().split(/\s+/)), n = want[0].length;
  if (n < 2 || want.length < 2 || !want.every(w => w.length === n && /^[01]+$/.test(w)) || !want.some(w => w[0] === '0') || got.every(w => w.length === n)) return '';
  return 'Check the format: every value in the sample is ' + n + ' characters long, zeros in front included, and yours are not. The values themselves may differ from the sample.';
}
function column(label, text, pre) {
  const head = button('',() => copy(text),'link','copy');
  head.title = 'Copy ' + label.toLowerCase();
  head.setAttribute('aria-label',head.title);
  return group('tp-col',group('tp-label',el('span','',label),head),pre);
}

export function testPanel(state, ctx) {
  const node = el('div','tp');
  let dead = false, painted = state.result;
  if (state.path && !state.cases && !state.p.interactive) {
    request('cases',['list',state.path]).then(data => {
      state.cases = data.tests;
      if (!dead) update();
    },() => {});
  }
  function usage(result) {
    const out = [];
    if (result.time_ms != null) out.push(result.time_ms + ' ms' + (state.p.time_limit_ms ? ' of ' + state.p.time_limit_ms : ''));
    if (result.memory_mb) out.push(megabytes(result.memory_mb) + (state.p.memory_limit_mb ? ' of ' + state.p.memory_limit_mb : ''));
    return out.join(' · ');
  }
  const outdated = () => Boolean(state.result && state.editedAfter === state.result);
  function headline(list) {
    const head = group('tp-head');
    const title = el('h3','tp-verdict');
    head.append(title);
    const {running,error,result} = state;
    if (running) title.textContent = 'Running…';
    else if (state.stress?.shown && !state.draft) { title.textContent = 'Stress test'; return head; }
    else if (error) { title.textContent = error; title.classList.add('bad','report'); }
    else if (result?.verdict === 'AC') {
      const old = outdated(), slow = state.big?.status === 'slow' && !old, broken = Boolean(ctx.broken?.());
      const given = result.tests?.length === result.total && result.tests.every(t => /^sample/i.test(t.name));
      title.textContent = slow ? 'Passed, but too slow' : given ? result.total === 1 ? 'The sample passed' : 'All ' + result.total + ' samples passed' : 'All tests passed, ' + result.passed + ' of ' + result.total;
      title.classList.add(slow || broken ? 'warn' : 'good','accepted');
      if (old) head.append(el('span','tp-old','You changed the code since this run'));
      else if (state.solvedIn && !slow) head.append(el('span','quiet num','in ' + state.solvedIn + (state.timed && !slow ? ', ' + state.timed : '')));
      head.append(el('div','spacer'));
      if (state.p.id === '0First') head.append(el('span','quiet','Practice only, nothing to submit.'));
      else if (state.p.url) head.append(button('Submit',ctx.submit,(state.draft || old || slow || broken ? 'secondary' : 'primary') + ' tp-submit'));
      head.append(button(archive().length ? 'Next problem' : 'Download real problems',ctx.next,'secondary tp-next'));
    } else if (result) {
      const syntax = fault(result.tests?.find(t => t.verdict === 'RE')?.stderr)?.syntax;
      title.textContent = syntax ? 'Syntax error, nothing ran' : (names[result.verdict] || result.verdict || 'Run ended') + (result.total ? ', ' + result.passed + ' of ' + result.total + ' passed' : '');
      title.classList.add(result.verdict === '??' ? 'warn' : 'bad');
      if (result.verdict === '??' && !outdated() && result.tests.every(t => t.verdict === 'AC' || (t.expected || '').trim())) {
        const b = button('I checked it, it is right',ctx.accept,'secondary');
        b.title = 'Counts this run as passed';
        head.append(el('div','spacer'),b);
      }
    } else {
      const mine = list.filter(r => r.test?.custom).length, given = list.length - mine;
      title.textContent = 'Tests';
      head.append(el('span','quiet',given + (given === 1 ? ' sample' : ' samples') + (mine ? ', ' + mine + ' yours' : '')));
    }
    const waiting = result?.tests && !result.truncated && !result.compile_error ? list.filter(r => !r.result).length : 0;
    if (waiting) title.after(el('span','tp-old',waiting + ' not run yet'));
    // The verdict describes the code that ran, not the code on screen.
    if (outdated() && result.verdict !== 'AC') head.append(el('span','tp-old','You changed the code since this run'));
    return head;
  }
  function strip(list) {
    const tabs = group('tp-strip');
    const bar = group('tp-segments');
    bar.setAttribute('role','tablist');
    bar.setAttribute('aria-label','Tests');
    const fresh = state.result && painted !== state.result;
    const unread = fault(state.result?.tests?.find(t => t.verdict === 'RE')?.stderr)?.syntax;
    list.forEach((row,i) => {
      const v = row.result?.verdict;
      const tab = button('',() => select(row.key),'tp-seg ' + (state.running ? 'busy' : !v || v === '??' ? 'none' : v === 'AC' ? 'ac' : 'no'));
      tab.setAttribute('role','tab');
      tab.setAttribute('aria-selected',String(row.key === state.selected && !state.draft && !state.stress?.shown));
      tab.tabIndex = row.key === state.selected ? 0 : -1;
      tab.dataset.key = row.key;
      if (v) tab.title = (unread ? 'Not run' : names[v] || v) + (i < 9 ? ' (Alt ' + (i + 1) + ')' : '');
      tab.append(el('b','',pretty(row.key)),el('small','num',unread ? 'not run' : v ? [short[v] ?? v,row.result.time_ms != null ? row.result.time_ms + ' ms' : ''].filter(Boolean).join(' ') : ''));
      // The strip fills test by test, never taking more than a quarter second.
      if (fresh) { tab.classList.add('fill'); tab.style.animationDelay = Math.round(i * Math.min(50,130 / list.length)) + 'ms'; }
      bar.append(tab);
    });
    painted = state.result;
    bar.onkeydown = e => {
      const step = {ArrowRight:1,ArrowLeft:-1,...(prefs.vim && {l:1,h:-1})}[e.key];
      if (!step || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      const at = list.findIndex(r => r.key === state.selected);
      select(list[(at + step + list.length) % list.length].key);
      node.querySelector('.tp-seg[aria-selected=true]')?.focus();
    };
    tabs.append(bar);
    if (state.path && !state.p.interactive) tabs.append(button('Add a test',() => edit({name:'',input:'',expected:''}),'link tp-add','plus'));
    if (canStress(state) && state.p.id !== '0First') {
      const b = button('Stress test',() => stress(!state.stress?.shown),'link tp-openStress','find');
      b.title = 'Try random inputs until one breaks your code';
      pressed(b,Boolean(state.stress?.shown));
      tabs.append(b);
    }
    return tabs;
  }
  async function stress(on = true) {
    if (!on) { state.stress.shown = false; return update(); }
    try { await openStress(state); } catch (err) { return toast(message(err)); }
    state.draft = null;
    if (dead) return;
    ctx.files?.();
    update();
  }
  function select(k) {
    if (state.stress) state.stress.shown = false;
    state.selected = k;
    state.draft = null;
    update();
  }
  function edit(draft) {
    if (state.stress) state.stress.shown = false;
    state.draft = draft;
    update();
    node.querySelector('textarea')?.focus();
  }
  // An edited or removed test has not been run.
  function forget(k) {
    if (!state.result?.tests) return;
    state.result.tests = state.result.tests.filter(t => key(t.name) !== k);
    tally();
  }
  // The verdict only counts tests that still exist.
  function tally() {
    const r = state.result;
    if (r.truncated || r.compile_error) return;
    if (!r.tests.length) return void (state.result = null);
    r.total = r.tests.length;
    r.passed = r.tests.filter(t => t.verdict === 'AC').length;
    r.verdict = r.tests.find(t => t.verdict !== 'AC')?.verdict || 'AC';
  }
  async function write(draft, thenRun) {
    try {
      const data = await request('cases',['save',state.path,draft.name,draft.input,draft.expected]);
      state.cases = data.tests;
      state.selected = key(data.name || draft.name);
      state.draft = null;
      forget(state.selected);
      if (thenRun) { state.keep = state.selected; ctx.run(); }
    } catch (err) { toast(message(err)); }
    if (!dead) update();
  }
  async function remove(test) {
    const whole = state.result, ran = whole?.tests?.find(t => key(t.name) === key(test.name));
    try {
      const data = await request('cases',['delete',state.path,test.name]);
      state.cases = data.tests;
      state.selected = undefined;
      forget(key(test.name));
      toast('Deleted ' + pretty(test.name).toLowerCase() + '.',['Undo',async () => {
        await write({...test},false);
        // Back exactly as it was: same place, same result.
        if (ran && state.result?.tests) { state.result.tests.push(ran); tally(); }
        else if (ran) { state.result = {...whole,tests:[ran]}; tally(); }
        if (!dead) update();
      }]);
    } catch (err) { toast(message(err)); }
    if (!dead) update();
  }
  function form() {
    const draft = state.draft;
    const box = el('form','tp-form');
    const fields = [['input','Input'],['expected','Expected output']].map(([field,label]) => {
      const area = el('textarea','num');
      area.id = 'tp-' + field;
      area.value = draft[field];
      area.name = field;
      area.spellcheck = false;
      area.rows = 4;
      area.oninput = () => draft[field] = area.value;
      const name = el('label','',label);
      name.htmlFor = area.id;
      return group('tp-col',group('tp-label',name),area);
    });
    const submit = el('button','primary',draft.name ? 'Save test' : 'Add and run');
    submit.type = 'submit';
    if (!draft.name) submit.append(el('kbd','',mod + 'Enter'));
    const cancel = button('Cancel',() => { state.draft = null; update(); },'link');
    cancel.type = 'button';
    box.append(group('tp-cols two',...fields),group('tp-tools',submit,cancel));
    box.onsubmit = e => { e.preventDefault(); write(draft,!draft.name); };
    box.onkeydown = e => {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); write(draft,true); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancel.click(); }
    };
    return box;
  }
  function compileError() {
    const {diagnostics} = state.result;
    // The folder says nothing about the mistake and pushes the message off screen.
    const text = state.result.compile_error.replace(/(^|\s)\/\S*\/(?=[\w.-]+:(?:\d| In ))/g,'$1');
    const box = group('tp-compile');
    const list = diagnostics || [];
    // Apple's own compiler does not have it, whatever name it goes by.
    if (/bits\/stdc\+\+\.h.*not found/.test(text)) box.append(el('p','tp-why','This compiler has no bits/stdc++.h, a file that comes with GCC. Either write the parts you use, such as #include <iostream> and #include <vector>, or install GCC. On a Mac: brew install gcc.'));
    if (!list.length) box.append(el('p','tp-why','Your program did not compile. The compiler says:'));
    for (const d of list) {
      const line = button('',() => ctx.goLine(d.line,d.column),'tp-diag');
      line.append(el('span','num ' + (d.severity === 'warning' ? 'warn' : 'bad'),'Line ' + d.line),el('span','',d.message));
      box.append(line);
    }
    if (text) box.append(column('Compiler output',text,pane(text)));
    return box;
  }
  function detail(row) {
    const box = group('tp-detail');
    const {result,test} = row;
    const input = result?.input ?? test?.input ?? '';
    const expected = result?.expected ?? test?.expected ?? '';
    const ran = result && result.verdict !== 'CE';
    const diff = ran && result.verdict === 'WA' ? compare(expected,result.actual || '') : null;
    const text = ran ? why(result,diff,state.p) : '';
    // Which of the many small cases in this input went wrong.
    const nth = diff && caseOf(diff.first,result) ? diff.first.line : 0;
    const part = nth ? inputOf(input,nth) : null;
    const spent = ran ? el('span','quiet num tp-usage',usage(result)) : null;
    if (text) {
      box.append(group('tp-line',el('p','tp-why',text),spent));
      // Printing nothing at all is nearly always a print that was never reached.
      const silent = result.verdict === 'WA' && !(result.actual || '').trim() && expected.trim();
      const hint = result.hint || (silent ? 'Your program finished without printing anything for this input. Check that the line that prints is reached, and is not inside an if or a loop that was skipped.' :
        result.verdict === 'WA' && (result.actual || '').trim().split('\n').length > expected.trim().split('\n').length && debugging[(state.path || '').split('.').at(-1)] || '');
      if (hint) box.append(el('p','tp-hint',hint));
    }
    if (part && state.path) {
      const only = button('Make case ' + nth + ' its own test',() => edit({name:'',input:'1\n' + part.text,expected:expected.trim().split('\n')[nth - 1]}),'link','plus');
      only.title = 'Opens a new test with just that case, ready to run';
      box.querySelector('.tp-why').after(only);
    }
    // Not every statement says that other answers count. Only the person reading it can tell.
    if (ran && result.verdict === 'WA' && !test?.custom && (result.actual || '').trim() && expected.trim().split('\n').some(l => /\S\s+\S/.test(l)) && !outdated()) {
      const also = button('Could yours be right too?',ctx.several,'link');
      also.title = 'For problems with several right answers: a different one then shows as Not checked instead of wrong';
      box.append(group('tp-several',also));
    }
    const cols = group('tp-cols' + (ran ? '' : ' two'),column('Input',input,pane(input,part ? [part.mark] : [],part?.mark[0],false,'part')),
      column('Expected',expected,pane(expected,diff?.want,diff?.first?.wantAt)));
    if (ran) cols.append(column('Yours',result.actual || '',
      pane(result.actual || '',diff?.got,diff?.first?.gotAt,Boolean(diff?.first && !diff.first.got))));
    box.append(cols);
    if (result?.stderr) {
      const d = el('details','tp-stderr');
      // Explained above in plain words, the original is only noise to most.
      d.open = !(result.verdict === 'RE' && fault(result.stderr));
      d.append(el('summary','',result.verdict === 'RE' ? 'Full error message' : 'Debug output (stderr)'),pane(result.stderr.replace(/File ".*[\\/]/g,'File "')));
      box.append(d);
    }
    const tools = group('tp-tools');
    if (state.path && test) {
      if (test.custom) {
        const change = button('Edit',() => edit({name:test.name,input:test.input,expected:test.expected}),'link','edit');
        change.disabled = Boolean(test.truncated);
        if (test.truncated) change.title = 'Too large to edit here';
        tools.append(change);
      }
      if (!test.truncated) tools.append(button('Duplicate',() => edit({name:'',input:test.input,expected:test.expected}),'link','plus'));
      if (test.custom) tools.append(button('Delete',() => remove(test),'link','trash'));
      else tools.append(el('span','quiet','Samples are read-only.'));
    }
    if (spent && !text) tools.append(spent);
    box.append(tools);
    return box;
  }
  function update() {
    const held = node.contains(document.activeElement);
    const list = rows(state);
    if (state.result && state.judged !== state.result) {
      // A finished run lands on the first failure.
      state.judged = state.result;
      if (state.stress) state.stress.shown = false;
      state.selected = (list.find(r => r.key === state.keep) || list.find(r => r.result && r.result.verdict !== 'AC') || list[0])?.key;
      state.keep = undefined;
    }
    if (!list.some(r => r.key === state.selected)) state.selected = list[0]?.key;
    const row = list.find(r => r.key === state.selected);
    const body = group('tp-body');
    const {result,draft,p} = state;
    if (result?.verdict === 'AC' && !state.running && !draft && !state.stress?.shown && !outdated()) {
      if (ctx.broken?.()) body.append(el('p','tp-why tp-slow','The stress test found an input that breaks this code, so it does not count as passing yet.'));
      const b = state.big, size = b?.n && b.name + ' = ' + b.n.toLocaleString() + (b.also ? ' and ' + b.also : '');
      if (b?.status === 'slow') body.append(el('p','tp-why tp-slow','With ' + size + ', the largest the problem allows, your program was still running after ' + b.time_ms.toLocaleString() + ' ms. The limit is ' + b.limit_ms.toLocaleString() + ' ms, and the judge tests inputs that large.'),
        el('p','tp-hint',b.debug ? 'It also printed ' + b.debug.toLocaleString() + ' characters or more of debug output, which is slow by itself. Take those lines out and run again before you doubt the idea.' : (b.also || b.n <= 10000) && /\.py$/.test(state.path) ? 'Your idea may well be right: for limits like these, a loop inside a loop is often intended. Plain Python is slow at it. Keep the inner loop as short as you can, or write the same idea in C++.' : 'Look for the loop inside a loop. Sorting first, running totals, two pointers or a set often remove one.'));
      else if (b?.status === 'running') body.append(el('p','quiet tp-big','Now timing it on the largest input the problem allows…'));
      else if (b) body.append(el('p','quiet tp-big',(b.time_ms > b.limit_ms * .7 ? 'Only just fast enough' : 'Fast enough') + ': the largest input verd could make, with ' + size + ', took ' + b.time_ms.toLocaleString() + ' of ' + b.limit_ms.toLocaleString() + ' ms.' + (b.time_ms > b.limit_ms * .7 ? ' That is close to the limit' + (list.some(r => r.result?.stderr) ? '. Take out the debug output before you submit.' : ', and the judge may be slower.') : '') + ' That answer was not checked, only timed.'));
      const after = list.some(r => r.test?.custom) && further(result.small,list,(p.statement || '').split(/^Input\s*$/m).at(-1).split(/^Output\s*$/m)[0]);
      if (p.id !== '0First' && !ctx.broken?.() && b?.status !== 'slow' && b?.status !== 'running' && (after || !list.some(r => r.test?.custom))) {
        const more = group('tp-big tp-more',el('span','','Samples are only examples, and wrong code often passes them. '));
        // Where the numbers stay small any program is fast enough, and saying so only spoils a first pass.
        if (!b && bound(p.statement)?.max > 5000 && /\.(py|cpp|c)$/.test(state.path) && !p.interactive) more.firstChild.textContent += 'The website also has far larger inputs. verd could not make one for this problem, so it has not checked that your program is fast enough. ';
        if (after) {
          more.firstChild.textContent = 'Small inputs catch many slips. ';
          const again = button('Try ' + after.trim().split('\n').at(-1) + ' as well',() => edit({name:'',input:after,expected:''}),'link','plus');
          again.title = 'Opens a new test with it. Work out the answer by hand, then run';
          more.append(again);
        } else if (result.small) {
          const tiny = button('Try the smallest input',() => edit({name:'',input:result.small,expected:''}),'link','plus');
          tiny.title = 'Opens a new test with it. Work out the answer by hand, then run';
          more.append(tiny);
        } else more.lastChild.append('Add a test of your own: the smallest input allowed, equal values, or one long step.');
        body.append(more);
      }
    }
    if (p.interactive) body.append(el('p','report','Interactive problems cannot be tested locally.'));
    else if (draft) body.append(form());
    else if (state.stress?.shown) body.append(stressView(state,ctx,{column,update:() => { if (!dead) update(); },save:async r => {
      state.stress.shown = false;
      ctx.showFile?.('main');
      await write({name:'',input:r.input,expected:r.expected},true);
    }}));
    else if (result?.compile_error) body.append(compileError());
    else if (row) body.append(detail(row));
    else body.append(el('p','report',state.path ? 'No tests yet. Add one to check your program.' : 'Start solving to run these tests.'));
    if (result?.truncated) body.append(el('p','quiet','Long output was shortened here. Totals include every test.'));
    if (result) {
      const judge = p.id === '0First' ? '' : p.id.startsWith('cses:') ? 'CSES' : 'Codeforces';
      body.append(el('p','quiet tp-note',result.verdict === 'AC' && judge ? 'Run on this computer. To have it judged on more tests, Submit copies your code and opens ' + judge + ', where you need a free account.' : 'Run on this computer. Nothing was sent anywhere.'));
    }
    node.classList.toggle('won',result?.verdict === 'AC' && !state.running);
    node.replaceChildren(headline(list),...((list.length || state.path) && !(result?.compile_error && !draft && !state.stress?.shown) ? [strip(list)] : []),body);
    node.classList.toggle('outdated',outdated());
    // Redrawing must not drop the keyboard out of the panel.
    if (held && !draft && !node.contains(document.activeElement)) (node.querySelector('.tp-seg[aria-selected=true]') || node.querySelector('.tp-add'))?.focus();
    // A failure shows its first difference without any scrolling by hand.
    if (node.offsetParent) for (const pre of node.querySelectorAll('pre')) reveal(pre);
  }
  update();
  return {node,update,stress,add:() => { if (!state.p.interactive) edit({name:'',input:'',expected:''}); },dispose() { dead = true; }};
}
export const summary = state => state.running ? 'Running…' : state.error ? 'Stopped' : state.result ?
  [names[state.result.verdict] || state.result.verdict,state.result.total ? state.result.passed + '/' + state.result.total : ''].filter(Boolean).join(' · ') : '';

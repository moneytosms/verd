/* Command palette and the app's global keys. */
import {$, all, el, pressed, prefs, mac, mod, request, message, toast, copy} from './ui.js';
import {focusSearch, listMove, step, recents, problemOption, reference, isReference, currentProblem, isSaved, toggleSaved, rowAt, setView, sync} from './catalog.js';
import {askDrill} from './drill.js';
import {openBasics} from './basics.js';
import {limitTimer} from './timer.js';
import {activeRound, together, finishRound, openInRound, stepRound} from './round.js';
import {inContest, contestProblems, endContest} from './contest.js';
import {search, archive, lookup, pick, insights, setStatus, forgetInsights} from './archive.js';
import {show, page} from './pages.js';
import {offer} from './picker.js';
import {closing, focusEditor, reviewLater, addTest, stressTest, useAsStart, insertSnippet, next} from './reader.js';

// Other modules add their own palette entries here: {label, words, run, hint}.
export const extraCommands = [];
let openProblem = () => {};
const body = document.body;

// A toolbar button is a command only while it could be clicked.
const usable = id => {
  const b = $(id);
  return Boolean(b && page() === 'problem' && !b.disabled && !b.closest('[hidden]'));
};
const click = id => () => $(id).click();
const goto = name => () => {
  show('problem');
  if (body.classList.contains('coding')) body.classList.add('browsing');
  setView(name);
  (name === 'library' ? $('search') : $('results')).focus();
};
async function atMyLevel() {
  let band = [0,0];
  try { ({band} = await insights()); } catch {}
  const avoid = currentProblem()?.id;
  const p = pick({min:band[0],max:band[1],avoid}) || pick({avoid});
  if (p) openProblem(reference(p));
  else toast(archive().length ? 'No unsolved problem left to pick.' : 'Download the problem list first.');
}
async function setMark(p, value) {
  try {
    const {status} = await request('mark',[p.id,value]);
    setStatus(p.id,status);
    forgetInsights();
    toast(value === 'solved' ? p.id + ' marked as solved.' : 'Solved mark cleared from ' + p.id + '.');
  } catch (err) { toast(message(err)); }
}
// Right-click on a problem in the list: what you can do without opening it.
function rowMenu(e) {
  const at = rowAt(e.target);
  e.preventDefault();
  if (!at) return;
  const {node} = at, p = {...at.p,...lookup(at.p.id)}, solved = p.status === 'solved';
  const list = [['Open',() => openProblem(reference(p))],
    [isSaved(p.id) ? 'Remove from Saved' : 'Save',() => { toggleSaved(p); setView(document.querySelector('nav [data-view][aria-pressed=true]')?.dataset.view || 'library'); }],
    [solved ? 'Clear the solved mark' : 'Mark as solved',() => setMark(p,solved ? 'clear' : 'solved')],
    p.url && ['Copy link',() => copy(p.url,'Link to ' + p.id + ' copied.')]].filter(Boolean);
  node.focus = () => $('results').focus({preventScroll:true}); // rows are redrawn; the list keeps the keyboard
  offer(node,list.map(o => o[0]),-1,i => list[i][1]());
}
function setSelect(id, value) {
  $(id).value = value;
  $(id).dispatchEvent(new Event('change'));
}

// [label, run, synonyms, shortcut, available, suggest when the box is empty]
function commands() {
  const coding = body.classList.contains('coding');
  const here = page();
  const p = here === 'problem' && !$('detail').hidden && currentProblem();
  const known = p && lookup(p.id), stays = p && together(p.id), set = inContest() ? 'contest' : 'round';
  const tool = (label, id, words, key, suggest) => [label,click(id),words,key,usable(id),suggest];
  const list = [
    tool('Run tests','run','execute check compile test',mod + 'Enter',true),
    tool('Stop the run','cancel','cancel kill abort','',true),
    tool('Start solving','prepare','code editor solve write run submit','E',true),
    tool('Submit solution','reviewSolution','review submission send judge copy upload',mod + 'Shift Enter',true),
    tool('Open externally','open','editor app','E',true),
    tool('Save solution','saveSolution','write file',mod + 'S'),
    tool('Reload solution from disk','reloadSolution','revert'),
    tool('Find and replace in code','findInCode','search editor',mod + 'F'),
    tool('Editor options','editorOptions','font size wrap indent tabs relative line numbers brackets'),
    tool('Show or hide test results','tests','local output panel'),
    tool('Show or hide the statement','statementToggle','reader task','F4'),
    tool(isSaved(p?.id) ? 'Remove from Saved' : 'Save problem for later','bookmark','bookmark star favourite favorite','B',true),
    p && p.id !== '0First' && ['Review later',reviewLater,'redo again queue spaced repetition practice','',here === 'problem'],
    tool('Copy problem URL','copyLink','link share',''),
    tool('Focus mode','panel','zen fullscreen hide sidebar distraction','F6'),
    ...(coding ? [15,30,45,60].map(m => ['Time limit: ' + m + ' minutes',() => limitTimer(m),'timer countdown clock interview set minute','',true]) : []),
    ['Add a test',addTest,'own custom input case new','',coding],
    ['Stress test: find an input that breaks my code',stressTest,'random brute force generator compare counterexample','',coding],
    ['Insert a snippet',insertSnippet,'library template code dijkstra dsu segment tree','',coding],
    ['Start new files with this code',() => useAsStart(),'my own template starter boilerplate snippet','',coding && p?.id !== '0First'],
    ['Start new files with verd’s template again',() => useAsStart('reset'),'my own template starter default reset','',coding && p?.id !== '0First'],
    ['Timed practice',() => askDrill(),'start a round timer interview mock contest clock countdown random virtual','',true,true],
    ['Next problem',next,'another continue forward skip','',Boolean(p) && coding],
    ...[...$('language').options].filter(o => o.value && o.value !== $('language').value && coding).map(o => ['Switch to ' + o.text,() => setSelect('language',o.value),'language lang ' + o.value,'',true]),
    [stays ? 'Next problem of the ' + set : 'Next problem in the list',() => { if (!stepRound(1)) step(1); },'forward switch','Alt ↓',Boolean(p)],
    [stays ? 'Previous problem of the ' + set : 'Previous problem in the list',() => { if (!stepRound(-1)) step(-1); },'back switch','Alt ↑',Boolean(p)],
    known && (known.status === 'solved' ?
      ['Clear the solved mark',() => setMark(known,'clear'),'unsolved undo','',true] :
      ['Mark as solved',() => setMark(known,'solved'),'done accepted ac tick','',true]),
    ['Pick a random problem at my level',atMyLevel,'surprise next practice suggest lucky','',true,true],
    ['Home',() => show('home'),'start dashboard','',here !== 'home',true],
    ['Problems',goto('library'),'library archive browse list search find','/',true,true],
    ['Progress',() => show('stats'),'stats statistics rating chart graph heatmap export history','',here !== 'stats',true],
    ['Contests',() => show('contests'),'virtual participation live upcoming past codeforces div round standings','',here !== 'contests',true],
    ['Review',() => show('practice'),'practice redo spaced repetition queue due','',here !== 'practice',true],
    ['Saved problems',goto('saved'),'bookmarks','',true],
    ['Recent problems',goto('recent'),'history last opened','',true],
    ['Settings',click('settings'),'preferences options',mod + ',',true,true],
    ['Codeforces handle and sync',() => { $('settings').click(); $('handle').scrollIntoView({block:'center'}); $('handle').focus(); },'account username login import history solved submissions settings','',true],
    ...(activeRound()?.ids.map((id,i) => ['Problem ' + String.fromCharCode(65 + i) + ' of this round',() => openInRound(id),'contest switch','',true]) || []),
    ...(activeRound() ? [['End this round',finishRound,'contest stop finish timed practice','',true]] : []),
    ...contestProblems().map(c => ['Problem ' + c.label + ' of this contest',() => openInRound(c.id),'contest switch ' + c.name,'',true]),
    ...(inContest() ? [['End this contest',endContest,'stop finish virtual','',true]] : []),
    ['Themes, with a preview',() => ($('themes') || $('settings')).click(),'change switch dark light appearance color colour mode dracula nord solarized gruvbox mint ocean dusk','',true,true],
    ['Help and setup',click('setup'),'keyboard shortcuts keys compiler doctor folder workspace extension','?',true],
    ['How to read input',openBasics,'python c++ cpp basics split map int cin help learn','',true],
    ['Take the tour',click('tourStart'),'help introduction walkthrough guide','',true],
    ['Update the problem list',() => { toast('Updating the problem list…',{stay:true}); sync(); },'refresh download sync fetch new','',true],
    ['Open the offline lesson',() => openProblem('0First'),'first tutorial learn example help','',true],
    [prefs.spoilers ? 'Show ratings and topics' : 'Hide ratings and topics',click('spoilers'),'spoilers tags difficulty','',true],
    [prefs.density === 'compact' ? 'Problem list: two lines' : 'Problem list: one line',
      () => setSelect('density',prefs.density === 'compact' ? 'regular' : 'compact'),'compact density dense rows','',true],
    [prefs.vim ? 'Turn Vim keys off' : 'Turn Vim keys on',click('vim'),'hjkl modal','',true],
    [prefs.showTimer ? 'Hide the solving timer' : 'Show a solving timer',click('showTimer'),'clock contest stopwatch','',true],
    [prefs.autosave ? 'Turn off save while typing' : 'Turn on save while typing',click('autosave'),'autosave','',true],
    ['Larger text',() => setSelect('size',String(Number(prefs.size) + 2)),'zoom in font size bigger','',prefs.size !== '20'],
    ['Smaller text',() => setSelect('size',String(Number(prefs.size) - 2)),'zoom out font size','',prefs.size !== '14'],
    ...extraCommands.map(c => [c.label,c.run,c.words,c.hint,true])
  ];
  return list.filter(c => c && c[4]);
}
// Higher is better: label start, words in the label, then in its synonyms.
function rank([label,,words = ''], q) {
  const name = label.toLowerCase().replace(':','');
  if (name.startsWith(q)) return 4;
  const parts = q.split(/\s+/);
  const starts = text => parts.every(t => (' ' + text).includes(' ' + t));
  return starts(name) ? 3 : starts(words) ? 2 : starts(name + ' ' + words) ? 1 : 0;
}

let options = [], chosen = 0;
function choose(i) {
  if (!options.length) return $('action').removeAttribute('aria-activedescendant');
  options[chosen]?.node.setAttribute('aria-selected','false');
  chosen = (i + options.length) % options.length;
  const {node} = options[chosen];
  node.setAttribute('aria-selected','true');
  $('action').setAttribute('aria-activedescendant',node.id);
}
function run(option) {
  if (!option) return;
  $('palette').close();
  option.run();
}
function fill() {
  const typed = $('action').value.trim();
  const q = typed.toLowerCase();
  const nodes = [];
  options = [];
  const add = (node, fn) => {
    const i = options.length;
    node.id = 'choice' + i;
    node.setAttribute('aria-selected','false');
    // mousemove, not mouseover: a list redrawn under a resting mouse must not steal the highlight.
    node.onmousemove = () => { if (chosen !== i) choose(i); };
    node.onclick = () => run(options[i]);
    options.push({node,run:fn});
    nodes.push(node);
  };
  const problems = (list, terms) => {
    for (const p of list) add(problemOption(p,terms),() => openProblem(reference(p)));
  };
  const command = ([label,fn,,key]) => {
    const node = el('div','command');
    node.setAttribute('role','option');
    node.append(el('span','',label));
    if (key) node.append(el('kbd','',key));
    add(node,fn);
  };
  const heading = text => {
    const h = el('h4','',text);
    h.setAttribute('role','presentation');
    nodes.push(h);
  };
  const known = commands();
  if (!q) {
    const here = currentProblem()?.id;
    const recent = recents().filter(p => p.id !== here).slice(0,4);
    if (recent.length) { heading('Recent'); problems(recent); }
    heading('Commands');
    for (const c of known) if (c[5]) command(c);
  } else {
    const found = known.map(c => [rank(c,q),c]).filter(c => c[0]).sort((a,b) => b[0] - a[0]);
    const result = search({query:q});
    // Something you opened before beats a stranger with the same words.
    const terms = q.split(/\s+/), mine = recents().filter(p => terms.every(t => (' ' + (p.name || '') + ' ' + p.id).toLowerCase().includes(' ' + t))).slice(0,3);
    const same = p => p.id.toLowerCase().replace('cses:','') === q.replace('cses:','');
    // The ID that was typed comes before everything.
    const hits = [...mine,...result.hits.filter(p => !mine.some(m => m.id === p.id))].sort((a,b) => same(b) - same(a)).slice(0,8);
    const exact = isReference(typed);
    const showCommands = () => { if (found.length) { heading('Commands'); for (const [,c] of found) command(c); } };
    const showProblems = () => {
      if (exact && !hits.some(p => (p.key || p.id.toLowerCase()).startsWith(q.replace(/^cses:?/,'cses:')))) command(['Open ' + typed,() => openProblem(typed)]);
      if (!hits.length) return;
      heading(result.corrected ? 'Problems for “' + result.corrected + '”' : 'Problems');
      problems(hits,(result.corrected || q).split(/\s+/));
    };
    if (found.length && q.length > 1 && found[0][0] > 1 && !exact) { showCommands(); showProblems(); }
    else { showProblems(); showCommands(); }
  }
  if (!options.length) nodes.push(el('p','','No problem or command matches.'));
  $('choices').replaceChildren(...nodes);
  $('choices').scrollTop = 0;
  chosen = 0;
  choose(0);
}
export function palette() {
  const dialog = $('palette');
  if (dialog.open) return dialog.close();
  if ($('tour').open) return;
  for (const other of all('dialog[open]')) other.close();
  $('action').value = '';
  fill();
  dialog.showModal();
  $('action').focus();
}

// Between the statement, the code and the tests, as between Vim's windows.
function pane(to) {
  const editor = () => document.querySelector('.cm-content')?.focus(), here = document.activeElement;
  if (to === 'w') to = here?.closest('#task') ? 'l' : here?.closest('.cm-editor') && !$('testOutput').hidden ? 'j' : here?.closest('.cm-editor') ? 'h' : 'h';
  if (to === 'h') {
    if (!$('task')?.offsetParent) $('statementToggle').click();
    $('task')?.focus();
  } else if (to === 'j') {
    if ($('testOutput').hidden) $('tests').click();
    ($('testOutput').querySelector('[role=tab][aria-selected=true]') || $('tests')).focus();
  } else editor();
}
document.addEventListener('verd:pane',e => pane(e.detail));
let firstG = 0, windowKey = 0, times = 0;
function vim(e) {
  if (!prefs.vim || e.metaKey) return false;
  const key = e.key;
  if (body.classList.contains('coding') && page() === 'problem') {
    if (e.ctrlKey && key === 'w') { windowKey = Date.now(); return true; }
    if (Date.now() - windowKey < 1500 && /^[hjklw]$/.test(key)) { windowKey = 0; pane(key); return true; }
  }
  let how = e.ctrlKey ? {d:'halfDown',u:'halfUp'}[key] : {j:'down',k:'up',G:'last'}[key];
  const g = key === 'g' && !e.ctrlKey;
  if (g && Date.now() - firstG < 600) how = 'first';
  firstG = g && !how ? Date.now() : 0;
  if (!how) {
    const digit = /^\d$/.test(key) && !e.ctrlKey && !e.altKey && (times || key !== '0');
    times = digit ? times * 10 + Number(key) : 0;
    return Boolean(digit);
  }
  // 5j is five down, and a count waits only for the key after it.
  const n = Math.min(times || 1,10000);
  times = 0;
  const rows = /^(down|up)$/.test(how) && page() === 'home' ? all('main .prow').filter(r => r.offsetParent) : [];
  if (rows.length) rows[Math.min(rows.length - 1,Math.max(0,rows.indexOf(document.activeElement) + (how === 'up' ? -n : n)))].focus();
  else if (e.target.closest('#catalog')) listMove(how,n);
  else {
    const view = page() === 'problem' ? e.target.closest('#testOutput') || $('task') || $('reader') : document.querySelector('.page:not([hidden])');
    const by = {down:48 * n,up:-48 * n,halfDown:view.clientHeight / 2,halfUp:-view.clientHeight / 2}[how];
    view.scrollTop = how === 'first' ? 0 : how === 'last' ? view.scrollHeight : view.scrollTop + by;
  }
  return true;
}

export function shortcuts(open) {
  $('results').addEventListener('contextmenu',rowMenu);
  openProblem = open;
  document.addEventListener('verd:pick',atMyLevel);
  $('panel').onclick = () => {
    pressed($('panel'),body.classList.toggle('focus'));
    if (body.classList.contains('coding')) focusEditor();
  };
  $('commands').onclick = palette;
  $('commands').title = 'Search problems and commands (' + mod + 'K)';
  $('action').oninput = fill;
  $('palette').onkeydown = e => {
    if (e.isComposing) return;
    const by = {ArrowDown:1,ArrowUp:-1,PageDown:6,PageUp:-6}[e.key];
    if (by) {
      e.preventDefault();
      choose(Math.abs(by) > 1 ? Math.max(0,Math.min(options.length - 1,chosen + by)) : chosen + by);
      options[chosen]?.node.scrollIntoView({block:'nearest'});
      if (chosen === 0) $('choices').scrollTop = 0;
    } else if (e.key === 'Enter') { e.preventDefault(); run(options[chosen]); }
    // A search input would spend the first Escape on clearing itself.
    else if (e.key === 'Escape') { e.preventDefault(); $('palette').close(); }
    else if (e.key === 'Tab') e.preventDefault();
  };
  $('palette').onclick = e => { if (e.target === $('palette')) $('palette').close(); };
  const solving = () => body.classList.contains('coding') && page() === 'problem' && !document.querySelector('dialog[open]');
  // Capture phase: these work from anywhere, the code editor included.
  document.addEventListener('keydown',e => {
    if (e.isComposing) return;
    const key = e.key.toLowerCase();
    const command = (e.ctrlKey || e.metaKey) && !e.altKey;
    let fn;
    if (command && !e.shiftKey && key === 'k' || command && e.shiftKey && key === 'p') fn = palette;
    else if (!mac && command && !e.shiftKey && key === 'q' && !(prefs.vim && e.target.closest('.cm-content'))) fn = closing;
    else if (command && key === ',') fn = () => { if (!$('prefs').open && !$('tour').open) { $('palette').close(); $('settings').click(); } };
    else if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown') &&
      page() === 'problem' && !document.querySelector('dialog[open]')) fn = () => { const by = e.key === 'ArrowUp' ? -1 : 1; if (!stepRound(by)) step(by); };
    else if (command && e.shiftKey && key === 'enter' && solving()) fn = () => $('reviewSolution')?.click();
    else if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && /^Digit[1-9]$/.test(e.code) && solving()) fn = () => {
      if ($('testOutput').hidden) $('tests').click();
      document.querySelectorAll('.tp-seg')[e.code.at(-1) - 1]?.click();
    };
    if (!fn) return;
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat || e.altKey) fn();
  },true);
  document.addEventListener('keydown', e => {
    if (e.isComposing || e.defaultPrevented || e.altKey || document.querySelector('dialog[open]')) return;
    const key = e.key.toLowerCase();
    if (!e.metaKey && !e.ctrlKey && !e.repeat) {
      if (key === 'f1') { e.preventDefault(); $('setup').click(); return; }
      if (key === 'f6' && page() === 'problem') { e.preventDefault(); $('panel').click(); return; }
      if (key === 'f4' && usable('statementToggle')) { e.preventDefault(); $('statementToggle').click(); return; }
    }
    if (e.target.closest('input, select, textarea, [contenteditable]')) return;
    if (vim(e)) { e.preventDefault(); return; }
    if (e.repeat || e.metaKey || e.ctrlKey) return;
    if (key === '/') { e.preventDefault(); focusSearch(); return; }
    if (key === 'escape') {
      if (body.classList.contains('focus')) $('panel').click();
      else if (body.classList.contains('browsing')) $('closeCatalog').click();
      else if (e.target.closest('aside')) $('reader').focus();
      return;
    }
    // Whoever presses ? wants the keys, not the compilers.
    if (key === '?') { e.preventDefault(); $('setup').click(); $('keys').parentElement.scrollIntoView(); return; }
    if (page() !== 'problem') return;
    if (key === 'enter' && usable('prepare') && !e.target.closest('button,a,summary,aside,dialog')) { e.preventDefault(); $('prepare').click(); return; }
    if (key === 'e') {
      const editor = document.querySelector('.cm-content');
      if (usable('open')) $('open').click();
      else if (usable('prepare')) $('prepare').click();
      else if (editor) { body.classList.remove('browsing'); editor.focus(); }
      else return;
      e.preventDefault();
      return;
    }
    const action = {z:'panel',b:'bookmark',t:'run'}[key];
    if (action && usable(action)) { e.preventDefault(); $(action).click(); }
  });
}

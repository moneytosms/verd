import {editorControls} from './controls.js';
import {$,change,button,copy,el,group,icon,persist,prefs,pressed,toast,narrow,load,save} from './ui.js';
import {mountEditor} from './editor.js';
import {withMapping} from './vimrc.js';
import {crumb} from './catalog.js';
import {setCoding} from './pages.js';
import {testPanel,summary} from './cases.js';

// Save shares, not pixels. The keyboard and pointer have the same bounds.
function splitter(pane, label, key, min, max, collapse) {
  const vertical = key === 'statementWidth', above = key === 'statementAbove';
  // The height above the code belongs to this window alone, so it is not a setting.
  const now = () => above ? load('aboveShare',45) : prefs[key];
  const bar = el('div','splitter');
  bar.tabIndex = 0;
  bar.setAttribute('role','separator');
  bar.setAttribute('aria-label',label);
  bar.setAttribute('aria-orientation',vertical ? 'vertical' : 'horizontal');
  bar.setAttribute('aria-controls',pane.id);
  bar.setAttribute('aria-valuemin',min);
  bar.setAttribute('aria-valuemax',max);
  function display(value) {
    const percent = Math.max(min,Math.min(max,Math.round(value)));
    bar.setAttribute('aria-valuenow',percent);
    bar.setAttribute('aria-valuetext',percent + '%');
    pane.style.setProperty('--share',percent + '%');
  }
  function commit() {
    const next = Number(bar.getAttribute('aria-valuenow'));
    if (next === now()) return;
    if (above) return save('aboveShare',next);
    prefs[key] = next;
    persist();
  }
  bar.onkeydown = e => {
    const less = vertical ? 'ArrowLeft' : above ? 'ArrowUp' : 'ArrowDown';
    const more = vertical ? 'ArrowRight' : above ? 'ArrowDown' : 'ArrowUp';
    if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); collapse(); return; }
    if (!['Home','End',less,more].includes(e.key)) return;
    e.preventDefault();
    display(e.key === 'Home' ? min : e.key === 'End' ? max : now() + (e.key === more ? 2 : -2));
    commit();
  };
  bar.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    bar.setPointerCapture(e.pointerId);
  };
  // The mouse borrows the bar; the keyboard stays with the code.
  bar.onmousedown = e => e.preventDefault();
  bar.onpointermove = e => {
    if (!bar.hasPointerCapture(e.pointerId)) return;
    const r = bar.parentElement.getBoundingClientRect();
    display(100 * (vertical ? (e.clientX-r.left)/r.width : (above ? e.clientY-r.top : r.bottom-e.clientY)/r.height));
  };
  bar.onlostpointercapture = commit;
  bar.ondblclick = collapse;
  return {bar,refresh:()=>display(now())};
}

export function workbench(state,ctx) {
  const {heading,story,queue,request} = ctx;
  const {p,path,lang,line} = state;
  const body = document.body;
  const toggle = $('statementToggle');
  const task = el('section','task');
  task.id = 'task';
  task.tabIndex = 0;
  task.setAttribute('aria-label','Problem statement');
  const title = group('taskHeading');
  const label = group('taskBar',el('span','','Statement'));
  task.append(label,title,story(p));
  const node = group('editorTab');
  const metadata = group('metadata');
  const results = el('section','results');
  results.id = 'testOutput';
  results.tabIndex = 0;
  results.setAttribute('aria-label','Local test results');
  results.hidden = true;
  const verdict = el('span','verdict');
  verdict.setAttribute('role','status');
  const tests = button('Tests',()=>showTests(results.hidden),'testToggle','terminal');
  tests.id = 'tests';
  tests.setAttribute('aria-controls',results.id);
  tests.append(verdict,icon('up'));
  const dock = group('testDock',tests,group('spacer'),metadata);
  const row = splitter(results,'Test results height','testHeight',20,65,()=>{
    showTests(false);
    tests.focus();
  });
  const col = splitter(task,'Statement width','statementWidth',24,50,()=>{
    toggle.click();
    toggle.focus();
  });
  const top = splitter(task,'Statement height','statementAbove',25,70,()=>{
    toggle.click();
    toggle.focus();
  });
  const solution = group('solution',node,row.bar,dock,results);
  const helpers = new Map(); // brute and gen, once a stress test needs them
  const content = group('workbench',task,col.bar,top.bar,solution);
  content.id = 'content';
  $('detail').replaceChildren(content);
  setCoding(true);
  toggle.hidden = false;
  const panel = testPanel(state,{...ctx,files,showFile,saveFiles,goLine:(number,column) => { showFile('main'); state.editor?.goto(number,column); }});
  results.append(panel.node);
  function layout() {
    // Too narrow for two columns: the statement goes above the code, and makes way for test results.
    const above = narrow.matches;
    content.classList.toggle('stacked',above);
    task.hidden = body.classList.contains('focus') || (above ? !results.hidden || !load('statementAbove',true) : prefs.statementView === 'hidden');
    col.bar.hidden = above || task.hidden;
    top.bar.hidden = !above || task.hidden;
    toggle.setAttribute('aria-expanded',String(!task.hidden));
    toggle.title = task.hidden ? 'Show statement (F4)' : 'Hide statement (F4)';
    toggle.setAttribute('aria-label',toggle.title);
    crumb(p,task.hidden);
    row.refresh();
    (above ? top : col).refresh();
  }
  toggle.onclick = () => {
    body.classList.remove('focus');
    pressed($('panel'),false);
    if (narrow.matches) {
      save('statementAbove',task.hidden);
      if (task.hidden) showTests(false);
      return layout();
    }
    prefs.statementView = task.hidden ? 'visible' : 'hidden';
    persist();
    layout();
  };
  function showTests(open) {
    results.hidden = row.bar.hidden = !open;
    tests.setAttribute('aria-expanded',String(open));
    if (open) panel.update();
    if (narrow.matches) layout();
  }
  function updateTests(open) {
    const {result} = state;
    verdict.className = 'verdict ' + (result?.verdict === 'AC' ? 'good' : 'bad');
    verdict.textContent = summary(state);
    // A failure needs room to show its values, whatever the saved height.
    results.classList.toggle('failed',Boolean(result && result.verdict !== 'AC'));
    if (open) showTests(true);
    else panel.update();
    results.scrollTop = 0;
  }
  // Every open file has its own editor and toolbar; the tabs in each lead to the others.
  function files() {
    if (helpers.size) return;
    const kinds = [['main',path],...state.stress.files.map(f => [f.kind,f.path])];
    for (const [kind,at] of kinds.slice(1)) {
      const host = group('editorTab'), says = group('metadata');
      host.hidden = says.hidden = true;
      node.after(host);
      metadata.before(says);
      const editor = mountEditor(host,{path:at,id:p.id,lang,helper:true,metadata:says,autosave:true,look:prefs,vim:prefs.vim,
        intelligence:'off',run:() => state.stress.run?.(),quit:() => showFile('main'),request});
      helpers.set(kind,{host,says,editor});
    }
    const hosts = {main:node,...Object.fromEntries([...helpers].map(([kind,h]) => [kind,h.host]))};
    for (const [kind,host] of Object.entries(hosts)) {
      const own = host.querySelector('.ve-name');
      const tabs = kinds.map(([to,at]) => {
        if (to === kind) return own;
        const b = button(at.split('/').pop(),() => showFile(to),'ve-other','code');
        b.title = at;
        return b;
      });
      host.querySelector('.ve-toolbar').prepend(...tabs);
    }
  }
  function showFile(kind) {
    if (!helpers.has(kind)) { if (!helpers.size) return; kind = 'main'; }
    // Hiding an editor forgets where it was scrolled to.
    const views = [node,...[...helpers.values()].map(h => h.host)];
    for (const v of views) { const s = v.querySelector('.cm-scroller'); if (s && !v.hidden) v.top = s.scrollTop; }
    node.hidden = metadata.hidden = kind !== 'main';
    for (const [name,h] of helpers) h.host.hidden = h.says.hidden = name !== kind;
    const shown = views.find(v => !v.hidden), scroller = shown?.querySelector('.cm-scroller');
    (helpers.get(kind)?.editor || state.editor).focus();
    if (scroller) requestAnimationFrame(() => scroller.scrollTop = shown.top || 0);
  }
  async function saveFiles() {
    const saved = await Promise.all([state.editor,...[...helpers.values()].map(h => h.editor)].map(e => e.save()));
    return saved.every(Boolean);
  }
  function refresh() {
    const position = task.scrollTop;
    title.replaceChildren(...heading(p));
    task.scrollTop = position;
    layout();
  }
  function focusMode() {
    if (body.classList.contains('focus')) showTests(false);
    layout();
  }
  narrow.addEventListener('change',layout);
  $('panel').addEventListener('click',focusMode);
  showTests(state.tab === 'tests');
  updateTests(false);
  refresh();
  const autofocus = state.focus;
  state.focus = false;
  state.editor = mountEditor(node,{path,id:p.id,url:p.url,lang,line,metadata,copyPath:()=>copy(path,'Copied where this file is: ' + path),
    actions:$('operations'),autofocus,run:()=>$('run').click(),vim:prefs.vim,vimrc:prefs.vimrc,intelligence:prefs.intelligence,
    // Later, so Vim has finished its command before the editor goes.
    quit:()=>setTimeout(ctx.quit),
    map:line => {
      const [text,said] = withMapping(prefs.vimrc,line);
      if (text !== undefined) change({vimrc:text});
      toast(said);
    },
    look:prefs,front:() => showFile('main'),doubt:() => {
      const found = state.stress?.result, r = state.result;
      if (ctx.broken?.() || found && !state.stress.edited && !['limit','error'].includes(found.kind)) return 'The stress test found an input that breaks this code.';
      return r && r.verdict !== 'AC' && state.editedAfter !== r ? 'This code has not passed its tests here.' : '';
    },changed(doc){
      ctx.touched?.(); if (state.stress) state.stress.edited = true;
      // Undone to exactly what ran: the result describes it again.
      if (state.editedAfter && state.editedAfter === state.result && state.ran && !state.unbroken && doc.eq(state.ran)) { state.editedAfter = null; panel.update(); verdict.classList.remove('old'); ctx.edited?.(); }
      else if (state.result && state.editedAfter !== state.result && !(state.ran && doc.eq(state.ran))) { state.editedAfter = state.result; panel.update(); verdict.classList.add('old'); ctx.edited?.(); } },autosave:prefs.autosave,reviewed:ctx.reviewed,request});
  const controls = editorControls(node.querySelector('.ve-toolbar'),metadata,state.editor);
  state.editor.onMode(controls.vimMode);
  if (state.result) state.editor.diagnostics(state.result.diagnostics);
  if (state.stress) files();
  return {
    refresh,updateTests,
    stress() { showTests(true); panel.stress(); },
    addTest() { showTests(true); panel.add(); },
    updateHelpers() { for (const {editor} of helpers.values()) { editor.updateVim(prefs.vim); editor.updateLook(prefs); } },
    dispose() {
      controls.dispose();
      for (const {editor} of helpers.values()) editor.dispose();
      panel.dispose();
      narrow.removeEventListener('change',layout);
      $('panel').removeEventListener('click',focusMode);
      toggle.hidden = true;
      toggle.onclick = null;
      setCoding(false);
    }
  };
}

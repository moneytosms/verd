import {editorControls} from './controls.js';
import {$,change,button,copy,el,group,icon,persist,prefs,pressed} from './ui.js';
import {mountEditor} from './editor.js';
import {crumb} from './catalog.js';
import {setCoding} from './pages.js';
import {testPanel,summary} from './cases.js';

// Save shares, not pixels. The keyboard and pointer have the same bounds.
function splitter(pane, label, key, min, max, collapse) {
  const vertical = key === 'statementWidth';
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
    if (next === prefs[key]) return;
    prefs[key] = next;
    persist();
  }
  bar.onkeydown = e => {
    const less = vertical ? 'ArrowLeft' : 'ArrowDown';
    const more = vertical ? 'ArrowRight' : 'ArrowUp';
    if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); collapse(); return; }
    if (!['Home','End',less,more].includes(e.key)) return;
    e.preventDefault();
    display(e.key === 'Home' ? min : e.key === 'End' ? max : prefs[key] + (e.key === more ? 2 : -2));
    commit();
  };
  bar.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    bar.focus();
    bar.setPointerCapture(e.pointerId);
  };
  bar.onpointermove = e => {
    if (!bar.hasPointerCapture(e.pointerId)) return;
    const r = bar.parentElement.getBoundingClientRect();
    display(100 * (vertical ? (e.clientX-r.left)/r.width : (r.bottom-e.clientY)/r.height));
  };
  bar.onlostpointercapture = commit;
  bar.ondblclick = collapse;
  return {bar,refresh:()=>display(prefs[key])};
}

export function workbench(state,ctx) {
  const {heading,story,queue,request} = ctx;
  const {p,path,lang,line} = state;
  const body = document.body;
  const narrow = matchMedia('(max-width:999px)');
  const toggle = $('statementToggle');
  const task = el('section','task');
  task.id = 'task';
  task.tabIndex = 0;
  task.setAttribute('aria-label','Problem statement');
  const sheet = el('dialog','statementSheet');
  sheet.setAttribute('aria-label','Problem statement');
  const dismiss = button('',()=>sheet.close(),'','close');
  dismiss.id = 'taskDismiss';
  dismiss.title = 'Back to code (Esc)';
  dismiss.setAttribute('aria-label',dismiss.title);
  const title = group('taskHeading');
  const label = group('taskBar',el('span','','Statement'),group('spacer'),dismiss);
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
  const solution = group('solution',node,row.bar,dock,results);
  const content = group('workbench',task,col.bar,solution,sheet);
  content.id = 'content';
  $('detail').replaceChildren(content);
  setCoding(true);
  toggle.hidden = false;
  const panel = testPanel(state,{...ctx,goLine:(number,column) => state.editor?.goto(number,column)});
  results.append(panel.node);
  function layout() {
    // A compact viewport presents the same reader in a modal, never a thin
    // second column. Only the reader moves; CodeMirror stays mounted.
    if (narrow.matches && task.parentElement !== sheet) sheet.append(task);
    if (!narrow.matches && task.parentElement === sheet) {
      sheet.close();
      content.prepend(task);
    }
    dismiss.hidden = !narrow.matches;
    task.hidden = narrow.matches ? !sheet.open : body.classList.contains('focus') || prefs.statementView === 'hidden';
    col.bar.hidden = narrow.matches || task.hidden;
    toggle.setAttribute('aria-expanded',String(!task.hidden));
    toggle.title = task.hidden ? 'Show statement (F4)' : 'Hide statement (F4)';
    toggle.setAttribute('aria-label',toggle.title);
    crumb(p,task.hidden);
    row.refresh();
    col.refresh();
  }
  sheet.onclose = () => {
    layout();
    state.editor?.focus();
  };
  sheet.onkeydown = e => {
    if (e.key === 'F4' && !e.altKey && !e.ctrlKey && !e.metaKey && !e.repeat) {
      e.preventDefault();
      sheet.close();
    }
  };
  toggle.onclick = () => {
    if (narrow.matches) {
      task.hidden = false;
      sheet.showModal();
      layout();
      task.focus({preventScroll:true});
      return;
    }
    body.classList.remove('focus');
    pressed($('panel'),false);
    prefs.statementView = task.hidden ? 'visible' : 'hidden';
    persist();
    layout();
  };
  function showTests(open) {
    results.hidden = row.bar.hidden = !open;
    tests.setAttribute('aria-expanded',String(open));
    if (open) panel.update();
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
  state.editor = mountEditor(node,{path,id:p.id,url:p.url,lang,line,metadata,copyPath:()=>copy(path),
    actions:$('operations'),autofocus,run:()=>$('run').click(),vim:prefs.vim,vimrc:prefs.vimrc,intelligence:prefs.intelligence,
    // Later, so Vim has finished its command before the editor goes.
    quit:()=>setTimeout(ctx.quit),
    look:prefs,changed(){ if (state.result && state.editedAfter !== state.result) { state.editedAfter = state.result; panel.update(); verdict.classList.add('old'); ctx.edited?.(); } },autosave:prefs.autosave,reviewed:ctx.reviewed,request});
  const controls = editorControls(node.querySelector('.ve-toolbar'),metadata,state.editor);
  state.editor.onMode(controls.vimMode);
  if (state.result) state.editor.diagnostics(state.result.diagnostics);
  return {
    refresh,updateTests,
    dispose() {
      controls.dispose();
      panel.dispose();
      narrow.removeEventListener('change',layout);
      $('panel').removeEventListener('click',focusMode);
      sheet.onclose = null;
      sheet.close();
      toggle.hidden = true;
      toggle.onclick = null;
      setCoding(false);
    }
  };
}

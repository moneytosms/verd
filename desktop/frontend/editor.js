import {$,el,icon,toast,save as store,load as stored} from './ui.js';
import {parseVimrc} from './vimrc.js';

// Keep source out of localStorage, URLs and the working directory of the webview.
// Only this prepared solution is accepted by the desktop bridge.
function element(parent, tag, css, text) {
  const node = document.createElement(tag);
  if (css) node.className = css;
  if (text != null) node.textContent = text;
  parent.append(node);
  return node;
}
function button(parent, css, text, click) {
  const b = element(parent,'button',css,text);
  b.type = 'button';
  b.addEventListener('click',click);
  return b;
}
function modal(parent, title) {
  const dialog = element(parent,'dialog','ve-dialog');
  dialog.setAttribute('aria-label',title);
  element(dialog,'h3','',title);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  return dialog;
}
function confirmReload(parent,reload) {
  const dialog = modal(parent,'Discard unsaved edits?');
  element(dialog,'p','','Reload replaces your draft with the file on disk.');
  const actions = element(dialog,'div','ve-actions');
  button(actions,'secondary','Keep editing',()=>dialog.close()).autofocus = true;
  button(actions,'danger ve-discard','Discard and reload',()=>{dialog.close();reload();});
  dialog.showModal();
}
async function copy(source) {
  if (!window.runtime?.ClipboardSetText) return navigator.clipboard.writeText(source);
  if (!await window.runtime.ClipboardSetText(source)) throw Error('Clipboard unavailable.');
}

// Only the URL and an explicit window choice ever reach the judge launcher.
// With auto submit on, the paired browser extension presses Submit instead.
const languageNames = {cpp:'C++',c:'C',python:'Python',go:'Go',java:'Java',rust:'Rust',kotlin:'Kotlin',javascript:'JavaScript',typescript:'TypeScript'};
function review(parent,{request,id,url,lang,reviewed,doubt},source,{path,auto,paired,direct:bySession}) {
  if ($('toast')) $('toast').hidden = true; // Its actions would sit unreachable behind this dialog.
  const judge = url.includes('cses.fi') ? 'CSES' : 'Codeforces';
  const byVerd = bySession && judge === 'Codeforces';
  const language = languageNames[lang] || lang || 'your language';
  const dialog = modal(parent,'Submit to ' + judge);
  element(dialog,'p','ve-id',id+' · '+language);
  const known = doubt?.();
  if (known) element(dialog,'p','ve-doubt',known);
  const steps = element(dialog,'ol','ve-steps');
  if (byVerd) {
    element(steps,'li','','verd posts your code to Codeforces with the session you saved.');
    element(steps,'li','','If Codeforces refuses, verd opens the submit page for you instead.');
  } else if (auto) {
    element(steps,'li','','verd opens the '+judge+' submit page in your browser.');
    element(steps,'li','','The Verd extension there fills in your code and presses Submit.');
    if (!paired) element(dialog,'p','ve-doubt','Your browser is not connected yet. Open Help, then Connect the browser extension.');
  } else {
    element(steps,'li','','verd copies your code and opens the '+judge+' submit page.');
    element(steps,'li','','On that page, choose '+language+' and paste into the code box.');
    element(steps,'li','','Press Submit there. To have it pressed for you, connect the browser extension in Help.');
  }
  const code = element(dialog,'pre','ve-source',source);
  code.tabIndex = 0;
  const label = element(dialog,'label','ve-session');
  const remember = element(label,'input');
  remember.type = 'checkbox';
  label.append('Stay signed in to '+judge+' in verd');
  const result = element(dialog,'p','ve-feedback','');
  result.setAttribute('role','status');
  const row = element(dialog,'div','ve-actions');
  let used = false, judged = false;
  function action(css,title,fn) {
    const b = button(row,css,title,async()=>{
      b.disabled=true;
      try {
        result.textContent = '';
        result.textContent = await fn();
        used = !judged;
      } catch(err) {
        result.textContent = err.message || String(err);
      } finally {
        b.disabled=false;
      }
    });
    return b;
  }
  // The clipboard goes first: a judge window may take focus at once.
  async function send(args) {
    await copy(source);
    await request('submitPage',args);
    return 'Code copied. Choose '+language+', paste, and submit on '+judge+'.';
  }
  async function follow() {
    await request('autoSubmit',[path,url]);
    for (;;) {
      const now = await request('submitStatus');
      if (now.done) {
        judged = !!now.verdict;
        // Closing the dialog does not stop the judge.
        if (judged || !dialog.open) window.dispatchEvent(new CustomEvent('verd:judged',{detail:{id,verdict:now.verdict,text:now.text,tell:!dialog.open}}));
        return now.text;
      }
      result.textContent = now.text;
      await new Promise(done => setTimeout(done,1000));
    }
  }
  const ready = auto && paired || byVerd;
  const direct = ready && action('primary ve-auto','Submit',follow);
  const primary = action((ready ? 'link' : 'primary') + ' ve-compact','Copy code and open '+judge,()=>send([url,remember.checked?'remember':'compact']));
  action('link ve-browser','Use my own browser instead',()=>send([url]));
  action('link ve-copy','Copy only',async()=>{
    await copy(source);
    return 'Copied. Nothing has been submitted.';
  });
  button(row,'link ve-close','Close',()=>dialog.close());
  dialog.addEventListener('close',()=>{ if (used) reviewed?.(); },{once:true});
  dialog.showModal();
  (direct || primary).focus();
}

const left = new Map(stored('places',[]));
// Where you were in each file, with its undo, marks and registers: kept on this
// computer, like Vim's own undo files. Long histories give way to the caret.
const ROOM = 200000, FILES = 12;
function place(path, memory, keep) {
  left.delete(path);
  left.set(path,memory);
  if (!keep) return;
  const list = [...left].slice(-FILES).map(([p,m]) => {
    if (JSON.stringify(m).length < ROOM) return [p,m];
    const {history,...state} = m.state;
    if (state.doc.length >= ROOM) return;
    // The oldest edits go first, half of them at a time.
    for (let done = history?.done || []; done.length > 1;) {
      done = done.slice(-Math.floor(done.length / 2));
      const kept = {...m,state:{...state,history:{done,undone:[]}},steps:[]};
      if (JSON.stringify(kept).length < ROOM) return [p,kept];
    }
    return [p,{...m,state,steps:[]}];
  }).filter(Boolean);
  store('places',list);
}
export function mountEditor(node, options) {
  const {request,path,url,line} = options;
  let vim = Boolean(options.vim), look = options.look || {}, onMode = () => {};
  let vimrc = options.vimrc || '';
  let intelligence = options.intelligence || "off";
  let editor, clean, revision, eol;
  let changed = false, disposed = false, pending = false;
  let noting;
  // Written when the hands rest, not on every key.
  const note = () => { clearTimeout(noting); if (editor && !disposed && !options.helper) place(path,editor.leave(),true); };
  const noteSoon = () => { clearTimeout(noting); noting = setTimeout(note,1500); };
  window.addEventListener('pagehide',note);
  node.addEventListener('keydown',noteSoon); // a mark or a register moves nothing
  let autosave = Boolean(options.autosave), later, saving, failed = false, marks = [];
  const top = element(node,'div','ve-toolbar');
  const name = button(top,'ve-name',path.split('/').pop(),()=>editor?.focus());
  if (!options.helper) name.id = 'editor';
  name.prepend(icon('code'));
  name.title = path;
  const meta = options.metadata || top;
  const status = element(meta,'span','ve-status');
  const caret = element(meta,'span','ve-caret');
  const ending = element(meta,'span','ve-eol');
  let here = 1;
  function onPosition(line,column) { here = line; noteSoon(); caret.textContent = 'Ln ' + line + ', Col ' + column; }
  status.setAttribute('role','status');
  if (options.copyPath) {
    const copyPath = button(top,'ve-path','',options.copyPath);
    copyPath.title = 'Copy path: ' + path;
    copyPath.setAttribute('aria-label','Copy solution path');
    copyPath.append(icon('copy'),el('span','','Copy path'));
  }
  element(top,'div','spacer');
  const reload = button(top,'ve-reload','',()=>changed?confirmReload(node,load):load());
  if (!options.helper) reload.id = 'reloadSolution';
  reload.title = 'Reload from disk';
  reload.setAttribute('aria-label',reload.title);
  reload.append(icon('refresh'));
  const write = button(top,'ve-save','',save);
  if (!options.helper) write.id = 'saveSolution';
  write.setAttribute('aria-label','Save solution');
  write.prepend(icon('disk'));
  write.title = 'Save (Ctrl / Cmd + S)';
  const submit = button(options.actions || top,'ve-review secondary','Submit',openReview);
  if (!options.helper) submit.id = 'reviewSolution';
  submit.hidden = !url;
  submit.prepend(icon('submit'));
  submit.title = 'Submit to the judge';
  const warning = element(node,'p','ve-warning');
  warning.setAttribute('role','alert');
  const tools = element(top,'select','ve-intelligence');
  tools.setAttribute('aria-label','Code intelligence');
  for (const [value,label] of [['','Code help'],['completion','Complete · Ctrl+Space'],['hover','Docs · Shift+F1'],
    ['signatureHelp','Parameters · Ctrl+Shift+Space'],['definition','Definition · F12']]) {
    const item=element(tools,'option','',label);
    item.value=value;
    item.disabled=!value;
  }
  top.insertBefore(tools,reload);
  tools.selectedIndex=0;
  tools.hidden=true;
  tools.onchange=()=>{
    const value=tools.value;
    tools.selectedIndex=0;
    editor?.command(value);
  };
  const pane = element(node,'div','ve-pane');
  const hint=element(node,'div','ve-hint');
  hint.hidden=true;
  const info=element(hint,'pre','ve-docs');
  info.setAttribute('role','status');
  button(hint,'','Dismiss',()=>report(''));
  function report(text){
    info.textContent=text;
    hint.hidden=!text;
  }
  async function configure(){
    tools.hidden=true;
    if (!editor) return;
    const target=editor;
    await target.intelligence({mode:intelligence,request,path,report});
    if (target===editor && !disposed) tools.hidden=!['manual','auto'].includes(intelligence);
  }


  function sync() {
    status.textContent = saving ? 'Saving…' : pending ? 'Working…' : failed ? 'Not saved' : changed ? 'Unsaved' : editor ? 'File saved' : '';
    status.classList.toggle('warn',failed);
    name.classList.toggle('modified',changed);
    reload.disabled = pending;
    write.disabled = pending || !changed;
    // It saves itself; the button is for when it could not.
    write.hidden = autosave && !failed;
    submit.disabled = pending || !editor;
  }
  function mark(value) {
    if (value !== changed) {
      changed = value;
      if (!options.helper) window.runtime?.EventsEmit?.('verd:dirty',changed);
    }
    sync();
  }
  function valid(file) {
    if (file?.path !== path || typeof file.source !== 'string' || !/^[0-9a-f]{64}$/.test(file.revision))
      throw Error('Solution changed. Reopen the problem.');
    return file;
  }
  function showError(error) {
    if (!disposed) warning.textContent = error.message || String(error);
  }
  async function task(fn) {
    if (pending || disposed) return false;
    pending = true;
    warning.textContent = '';
    sync();
    try {
      return await fn();
    } catch(err) {
      showError(err);
      return false;
    } finally {
      pending = false;
      sync();
    }
  }
  function load() {
    return task(async()=>{
      const before = editor?.doc();
      const [file,cm] = await Promise.all([request('read',[path]),import('./cm-editor.js')]);
      if (disposed) return;
      valid(file);
      if (before !== editor?.doc()) throw Error('Edited while reloading. Your draft has been kept.');
      const next = cm.createView(pane,{source:file.source,path,line,look,left:left.get(path),onRun:options.run,onQuit:options.quit,onMap:options.map,onReview:() => { if (url) openReview(); },onMode:(...m) => onMode(...m),onPosition,onSave:save,onChange:doc=>{
        mark(!doc.eq(clean));
        options.changed?.(doc);
        clearTimeout(later);
        schedule();
      }});
      editor?.destroy();
      editor = next;
      editor.remap(parseVimrc(vimrc).maps);
      clean = editor.doc();
      revision = file.revision;
      eol = file.source.includes('\r\n') ? '\r\n' : '\n';
      ending.textContent = eol.length === 2 ? 'CRLF' : ''; // Only worth saying when unusual.
      failed = false;
      mark(false);
      if (marks.length) editor.diagnostics(marks);
      // Opened by hand: the caret is ready, unless the user has moved on to a field.
      if (!before && options.autofocus && !document.querySelector('dialog[open]') &&
        !document.activeElement?.matches('input,textarea,select')) editor.focus();
      if (vim) await editor.vim(true);
      await configure();
    });
  }
  function schedule() {
    if (autosave && changed && !failed && !disposed) later = setTimeout(save,1200);
  }
  // True once the file holds what is on screen.
  function save() {
    clearTimeout(later);
    if (saving) return saving.then(ok => ok || (changed && !failed && !disposed ? save() : false));
    if (!editor || pending || disposed) return false;
    if (!changed) return true;
    const attempt = task(async()=>{
      const snapshot = editor.doc();
      const source = snapshot.sliceString(0,snapshot.length,eol);
      if (new TextEncoder().encode(source).length > 1048576) throw Error('Source exceeds 1 MiB.');
      const file = valid(await request('save',[path,revision,source]));
      if (file.source !== source) throw Error('Save could not be verified. Copy your edits before reloading.');
      if (disposed) return false;
      clean = snapshot;
      revision = file.revision;
      failed = false;
      mark(!editor.doc().eq(clean));
      return !changed;
    });
    saving = attempt.then(ok => {
      saving = undefined;
      // The draft stays. Say so, and let the person choose what wins.
      if (!ok && warning.textContent && !disposed) {
        failed = true;
        clearTimeout(later);
        if ($('toast')) toast('Not saved: ' + warning.textContent,['Save again',overwrite],['Discard my changes',load]);
      } else if (!ok) schedule();
      sync();
      return ok;
    });
    sync();
    return saving;
  }
  // "Save again" after a conflict keeps this draft over what is on disk.
  async function overwrite() {
    const ready = await task(async()=>{
      revision = valid(await request('read',[path])).revision;
      return true;
    });
    if (ready) await save();
  }
  function flush() { if (autosave && changed && !failed) save(); }
  window.addEventListener('blur',flush);
  async function openReview() {
    if (!url || !await save()) return;
    options.front?.(); // the dialog lives in this pane, so not behind a helper's
    await task(async()=>{
      const file = valid(await request('read',[path]));
      if (disposed || changed) return;
      if (file.revision !== revision) throw Error('File changed on disk. Reload before reviewing.');
      const mode = await request('autoMode').catch(() => ({}));
      if (disposed || changed) return;
      review(node,options,file.source,{path,...mode});
    });
  }
  function shortcut(e) {
    if (!(e.metaKey || e.ctrlKey) || e.altKey || e.isComposing || node.querySelector('dialog[open]')) return;
    if (e.key === 'Enter' && options.run && e.target.closest('.cm-content')) {
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) options.run();
      return;
    }
    if (e.key.toLowerCase()==='s') {
      e.preventDefault();
      e.stopPropagation();
      save();
    }
  }
  node.addEventListener('keydown',shortcut,true);
  load();
  return {
    save, doc:()=>editor?.doc(), line:()=>here, remember:note, focus:()=>editor?.focus(), dirty:()=>changed, autosaves:()=>autosave,
    discard:load,
    goto:(line,column)=>editor?.goto(line,column),
    diagnostics(items) {
      marks = items || [];
      editor?.diagnostics(marks);
    },
    find:()=>editor?.find(),
    undo:()=>editor?.undo(),
    // A character typed elsewhere. In Vim it would be a command, so there it only moves focus.
    type:text=>{ if (!vim) editor?.type(text); },
    // Whole lines, below the one the caret is on.
    insert(text) {
      const at = editor?.doc().line(Math.min(here,editor.doc().lines));
      if (!at) return;
      editor.goto(at.number,Infinity);
      editor.type((at.text.trim() ? '\n' : '') + text.replace(/\n+$/,''));
    },
    onMode(fn) { onMode = fn; },
    updateLook(next) {
      look = next;
      editor?.look(look);
    },
    updateAutosave(enabled) {
      if (autosave === Boolean(enabled)) return;
      autosave = Boolean(enabled);
      clearTimeout(later);
      schedule();
    },
    updateIntelligence(setting) {
      if (intelligence===setting) return;
      intelligence=setting;
      configure().catch(showError);
    },
    updateVimrc(text = '') {
      if (vimrc === text) return;
      vimrc = text;
      editor?.remap(parseVimrc(vimrc).maps);
    },
    updateVim(enabled) {
      if (vim === Boolean(enabled)) return;
      vim = Boolean(enabled);
      editor?.vim(vim).catch(showError);
    },
    dispose() {
      // A helper has no unsaved-draft question to ask, so its last words go straight to disk.
      if (options.helper && changed && editor) request('save',[path,revision,editor.doc().sliceString(0,editor.doc().length,eol)]).catch(() => {});
      disposed = true;
      clearTimeout(later);
      window.removeEventListener('blur',flush);
      // In memory only: undo should outlive a look at another problem, not the app.
      clearTimeout(noting);
      window.removeEventListener('pagehide',note);
      if (editor) place(path,editor.leave(),!options.helper);
      editor?.destroy();
      submit.remove();
      node.removeEventListener('keydown',shortcut,true);
      node.replaceChildren();
    }
  };
}

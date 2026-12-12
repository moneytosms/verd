import {icon} from './ui.js';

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
// The clipboard is a separate gesture; Verd never presses Submit.
function review(parent,{request,id,url,lang},source) {
  const dialog = modal(parent,'Review submission');
  element(dialog,'p','ve-id',id+' · '+lang);
  const code = element(dialog,'pre','ve-source',source);
  code.tabIndex = 0;
  element(dialog,'p','','Copy the code, choose the language on the official form, then paste and submit there.');
  const label = element(dialog,'label','ve-session');
  const remember = element(label,'input');
  remember.type = 'checkbox';
  label.append('Remember sign-in in the judge window');
  const result = element(dialog,'p','ve-feedback','');
  result.setAttribute('role','status');
  const row = element(dialog,'div','ve-actions');
  function action(css,title,fn) {
    const b = button(row,css,title,async()=>{
      b.disabled=true;
      try {
        result.textContent = '';
        result.textContent = await fn();
      } catch(err) {
        result.textContent = err.message || String(err);
      } finally {
        b.disabled=false;
      }
    });
  }
  action('primary ve-copy','Copy code',async()=>{
    await copy(source);
    return 'Copied. Nothing has been submitted.';
  });
  action('secondary ve-compact','Judge window',async()=>{
    await request('submitPage',[url,remember.checked?'remember':'compact']);
    return 'Check your submission on the judge.';
  });
  action('ve-browser','Open in browser',async()=>{
    await request('submitPage',[url]);
    return 'Opened the official form.';
  });
  button(row,'ve-close','Close',()=>dialog.close());
  dialog.showModal();
}

export function mountEditor(node, options) {
  const {request,path,url,line} = options;
  let vim = Boolean(options.vim);
  let intelligence = options.intelligence || "off";
  let editor, clean, revision, eol;
  let changed = false, disposed = false, pending = false;
  const top = element(node,'div','ve-toolbar');
  const name = button(top,'ve-name',path.split('/').pop(),()=>editor?.focus());
  name.id = 'editor';
  name.prepend(icon('code'));
  name.title = path;
  const meta = options.metadata || top;
  const status = element(meta,'span','ve-status');
  const caret = element(meta,'span','ve-caret');
  const ending = element(meta,'span','ve-eol');
  function onPosition(line,column) { caret.textContent = 'Ln ' + line + ', Col ' + column; }
  status.setAttribute('role','status');
  if (options.copyPath) {
    const copyPath = button(top,'ve-path','',options.copyPath);
    copyPath.title = 'Copy path: ' + path;
    copyPath.setAttribute('aria-label','Copy solution path');
    copyPath.append(icon('copy'));
  }
  element(top,'div','spacer');
  const reload = button(top,'ve-reload','',()=>changed?confirmReload(node,load):load());
  reload.id = 'reloadSolution';
  reload.title = 'Reload from disk';
  reload.setAttribute('aria-label',reload.title);
  reload.append(icon('refresh'));
  const write = button(top,'ve-save','',save);
  write.id = 'saveSolution';
  write.setAttribute('aria-label','Save solution');
  write.prepend(icon('disk'));
  write.title = 'Save (Ctrl / Cmd + S)';
  const submit = button(options.actions || top,'ve-review','',openReview);
  submit.id = 'reviewSolution';
  submit.setAttribute('aria-label','Review submission');
  submit.hidden = !url;
  submit.prepend(icon('submit'));
  submit.title = 'Review submission';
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
    status.textContent = pending ? 'Working…' : changed ? 'Unsaved' : editor ? 'Saved' : '';
    name.classList.toggle('modified',changed);
    reload.disabled = pending;
    write.disabled = pending || !changed;
    submit.disabled = pending || !editor;
  }
  function mark(value) {
    if (value !== changed) {
      changed = value;
      window.runtime?.EventsEmit?.('verd:dirty',changed);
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
      const next = cm.createView(pane,{source:file.source,path,line,onPosition,onSave:save,onChange:doc=>mark(!doc.eq(clean))});
      editor?.destroy();
      editor = next;
      clean = editor.doc();
      revision = file.revision;
      eol = file.source.includes('\r\n') ? '\r\n' : '\n';
      ending.textContent = eol.length === 2 ? 'CRLF' : 'LF';
      mark(false);
      if (!before && options.autofocus && document.activeElement === document.body) editor.focus();
      if (vim) await editor.vim(true);
      await configure();
    });
  }
  function save() {
    if (!editor || pending || disposed) return false;
    if (!changed) return true;
    return task(async()=>{
      const snapshot = editor.doc();
      const source = snapshot.sliceString(0,snapshot.length,eol);
      if (new TextEncoder().encode(source).length > 1048576) throw Error('Source exceeds 1 MiB.');
      const file = valid(await request('save',[path,revision,source]));
      if (file.source !== source) throw Error('Save could not be verified. Copy your edits before reloading.');
      if (disposed) return false;
      clean = snapshot;
      revision = file.revision;
      mark(!editor.doc().eq(clean));
      return !changed;
    });
  }
  async function openReview() {
    if (!url || !await save()) return;
    await task(async()=>{
      const file = valid(await request('read',[path]));
      if (disposed || changed) return;
      if (file.revision !== revision) throw Error('File changed on disk. Reload before reviewing.');
      review(node,options,file.source);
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
    save, focus:()=>editor?.focus(), dirty:()=>changed,
    updateIntelligence(setting) {
      if (intelligence===setting) return;
      intelligence=setting;
      configure().catch(showError);
    },
    updateVim(enabled) {
      if (vim === Boolean(enabled)) return;
      vim = Boolean(enabled);
      editor?.vim(vim).catch(showError);
    },
    dispose() {
      disposed = true;
      editor?.destroy();
      submit.remove();
      node.removeEventListener('keydown',shortcut,true);
      node.replaceChildren();
    }
  };
}

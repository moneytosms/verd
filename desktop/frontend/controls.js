/* Editor settings, drawn from one list so the popover and Settings agree. */
import {$, el, group, button, icon, prefs, pressed, change, themeName, mod, toast} from './ui.js';

const sizes = [11,26];
const resize = by => change({codeSize:by ? Math.max(sizes[0],Math.min(sizes[1],prefs.codeSize + by)) : 15});
function sizer() {
  const less = button('−',() => resize(-1),'secondary'), more = button('+',() => resize(1),'secondary'), value = el('output','num');
  less.setAttribute('aria-label','Smaller code');
  more.setAttribute('aria-label','Larger code');
  less.title = mod + '−';
  more.title = mod + '=';
  const node = group('field',el('span','','Code size'),group('stepper',less,value,more));
  return [node,() => {
    value.textContent = prefs.codeSize;
    less.disabled = prefs.codeSize === sizes[0];
    more.disabled = prefs.codeSize === sizes[1];
  }];
}
function segments(key, label, entries) {
  const buttons = entries.map(([value,text]) => {
    const b = button(text,() => change({[key]:value}),'');
    b.dataset.value = value;
    return b;
  });
  const set = group('segments',...buttons);
  set.setAttribute('role','group');
  set.setAttribute('aria-label',label);
  return [group('field',el('span','',label),set),() => buttons.forEach(b => pressed(b,b.dataset.value === prefs[key]))];
}
function toggle(key, label) {
  const input = el('input');
  input.type = 'checkbox';
  input.dataset.pref = key;
  input.onchange = () => change({[key]:input.checked});
  const node = el('label','toggle');
  node.append(input,' ' + label);
  return [node,() => input.checked = prefs[key]];
}
const basics = () => [sizer(),segments('indent','Indent',[['2','2 spaces'],['4','4 spaces'],['tab','Tabs']])];
const habits = () => [toggle('wrap','Wrap long lines'),toggle('relative','Relative line numbers'),toggle('brackets','Close brackets automatically')];

// The same rows in Settings, for anyone who looks there first.
export function editorSettings() {
  const parts = [...basics(),...habits()];
  $('vim').closest('label').before(...parts.map(([node]) => node));
  const sync = () => parts.forEach(([,update]) => update());
  document.addEventListener('verd:prefs',sync);
  sync();
}

// One button on the file's own bar. Everything about how code looks and types is behind it.
export function editorControls(toolbar, metadata, editor) {
  const find = button('',() => editor.find(),'','search');
  find.id = 'findInCode';
  find.title = 'Find and replace (' + mod + 'F)';
  find.setAttribute('aria-label',find.title);
  const open = button('',() => show(panel.hidden),'','settings');
  open.id = 'editorOptions';
  open.title = 'Editor options';
  open.setAttribute('aria-label',open.title);
  open.setAttribute('aria-expanded','false');
  const save = toolbar.querySelector('.ve-save');
  save.before(find,open);

  const theme = button('',() => { show(false); $('themes').click(); },'secondary');
  const parts = [...basics(),
    [group('field',el('span','','Theme'),group('actions',theme)),() => theme.textContent = themeName(prefs.theme)],
    [el('hr'),() => {}],toggle('vim','Vim keys'),...habits(),toggle('autosave','Save while you type')];
  const panel = group('editorPanel',...parts.map(([node]) => node));
  panel.id = 'editorPanel';
  panel.hidden = true;
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-label','Editor options');
  open.setAttribute('aria-controls',panel.id);
  toolbar.after(panel);

  // Vim's mode belongs in the status line; clicking it is the way in and out.
  const mode = button('Vim',() => change({vim:!prefs.vim}),'vimMode');
  let wasOn = prefs.vim;
  mode.id = 'vimMode';
  metadata.append(mode);
  function vimMode(name = '', keys = '') {
    mode.textContent = !prefs.vim ? 'Vim' : (name || 'normal').toUpperCase() + (keys ? ' ' + keys : '');
    mode.dataset.mode = prefs.vim ? name || 'normal' : '';
    pressed(mode,prefs.vim);
    mode.title = prefs.vim ? 'Vim keys are on. Click to turn them off.' : 'Turn on Vim keys';
  }
  function show(visible, focus = true) {
    if (panel.hidden === !visible) return;
    panel.hidden = !visible;
    open.setAttribute('aria-expanded',String(visible));
    if (visible) panel.querySelector('button:enabled').focus();
    else if (focus) open.focus();
  }
  function sync() {
    parts.forEach(([,update]) => update());
    if (prefs.vim !== wasOn) vimMode();
    // Vim swallows ordinary typing, so whoever lands here by accident gets a way out.
    if (prefs.vim && !wasOn) toast('Vim keys are on. Press i to type, Esc for commands.',['Turn off',() => change({vim:false})]);
    wasOn = prefs.vim;
  }
  function outside(e) { if (!panel.hidden && !panel.contains(e.target) && !open.contains(e.target)) show(false,false); }
  function keys(e) {
    if (e.key === 'Escape' && !panel.hidden) { e.preventDefault(); e.stopPropagation(); show(false); return; }
    if (!(e.ctrlKey || e.metaKey) || e.altKey || !['=','+','-','0'].includes(e.key) || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    resize({'-':-1,'0':0}[e.key] ?? 1);
  }
  document.addEventListener('verd:prefs',sync);
  document.addEventListener('pointerdown',outside,true);
  document.addEventListener('keydown',keys,true);
  sync();
  vimMode();
  return {vimMode,dispose() {
    document.removeEventListener('verd:prefs',sync);
    document.removeEventListener('pointerdown',outside,true);
    document.removeEventListener('keydown',keys,true);
  }};
}

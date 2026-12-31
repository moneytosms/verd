/* Editor settings, drawn from one list so the popover and Settings agree. */
import {$, el, group, button, prefs, pressed, change, themeName, mod, toast, load, save as store} from './ui.js';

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
  const find = button('Find',() => editor.find(),'','find');
  find.id = 'findInCode';
  find.title = 'Find and replace (' + mod + 'F)';
  find.setAttribute('aria-label',find.title);
  const open = button('Options',() => show(panel.hidden),'','settings');
  open.id = 'editorOptions';
  open.title = 'Editor options';
  open.setAttribute('aria-label',open.title);
  open.setAttribute('aria-expanded','false');
  const save = toolbar.querySelector('.ve-save');
  save.before(find,open);

  // Focus goes back to the code first, so closing the theme list lands there too.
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
  const mode = button('Vim off',() => change({vim:!prefs.vim}),'vimMode');
  let wasOn = prefs.vim;
  mode.id = 'vimMode';
  metadata.append(mode);
  function vimMode(name = '', keys = '', kind) {
    const shown = {linewise:'V-LINE',blockwise:'V-BLOCK'}[kind] || (name || 'normal').toUpperCase();
    mode.textContent = !prefs.vim ? 'Vim off' : shown + (keys ? ' ' + keys : '');
    mode.dataset.mode = prefs.vim ? name || 'normal' : '';
    pressed(mode,prefs.vim);
    // To someone who has never used Vim the word says nothing; Options has the switch.
    if (prefs.vim) store('vimUsed',true);
    mode.hidden = !prefs.vim && !load('vimUsed',false);
    mode.title = prefs.vim ? 'Vim keys are on. Click to turn them off.' : 'Turn on Vim keys';
  }
  function show(visible, focus = true) {
    if (panel.hidden === !visible) return;
    panel.hidden = !visible;
    open.setAttribute('aria-expanded',String(visible));
    panel.style.top = '';
    // Under a statement the bar sits low: then it opens as far up as it needs.
    if (visible) { const over = panel.getBoundingClientRect().bottom - innerHeight + 8; if (over > 0) panel.style.top = 42 - over + 'px'; }
    if (visible) panel.querySelector('button:enabled').focus();
    else if (focus) editor.focus();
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
    // Typing means the options are done with: it belongs in the code, not to a shortcut.
    if (!panel.hidden && e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest('input:not([type=checkbox]),select,.cm-editor')) { e.preventDefault(); e.stopPropagation(); show(false); editor.type(e.key); return; }
    if (e.key === 'Tab' && !panel.hidden && panel.contains(e.target)) {
      // Tab stays inside; one step further would land in the code and indent it.
      const stops = [...panel.querySelectorAll('button:enabled,input')], end = e.shiftKey ? stops[0] : stops.at(-1);
      if (e.target === end) { e.preventDefault(); (e.shiftKey ? stops.at(-1) : stops[0]).focus(); }
      return;
    }
    if (!(e.ctrlKey || e.metaKey) || e.altKey || !['=','+','-','0'].includes(e.key) || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    resize({'-':-1,'0':0}[e.key] ?? 1);
  }
  toolbar.parentElement.addEventListener('verd:replaced',e => {
    const {total,text} = e.detail, what = total + (total === 1 ? ' match' : ' matches');
    toast(text ? 'Replaced ' + what + '.' : 'Deleted ' + what + ', because Replace was empty.',['Undo',() => { editor.undo(); editor.focus(); }]);
  });
  // A closing dialog gives focus back to the page element, not to the editor's
  // own cursor, and typing would be lost. Let the editor take it properly.
  function returned() { if (document.activeElement?.classList.contains('cm-content') && !document.querySelector('dialog[open]')) editor.focus(); }
  document.addEventListener('close',returned,true);
  document.addEventListener('verd:prefs',sync);
  document.addEventListener('pointerdown',outside,true);
  document.addEventListener('keydown',keys,true);
  sync();
  vimMode();
  return {vimMode,dispose() {
    document.removeEventListener('close',returned,true);
    document.removeEventListener('verd:prefs',sync);
    document.removeEventListener('pointerdown',outside,true);
    document.removeEventListener('keydown',keys,true);
  }};
}

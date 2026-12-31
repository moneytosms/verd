import {$, all, el, group, root, prefs, themes, change} from './ui.js';
import {extraCommands} from './navigation.js';

// Every row is drawn in its own theme, so the list is the preview. Moving
// through it also previews the whole window; only Enter or a click saves.
function sample() {
  const code = el('code');
  for (const [cls,text] of [['kw','while '],['op','('],['','lo '],['op','< '],['','hi'],['op',') '],['','x '],['op','= '],['fn','solve'],['op','('],['num','42'],['op',')']])
    code.append(el('span',cls && 'syn-' + cls,text));
  return code;
}
function row(id, name) {
  const node = group('themeRow',el('strong','',name),sample(),
    group('themeMarks',el('span','good','AC'),el('span','bad','WA'),el('span','r1 num','1200'),el('span','r5 num','2100')));
  node.id = 'theme-' + id;
  node.dataset.theme = id;
  node.setAttribute('role','option');
  return node;
}
export function themePicker() {
  const list = $('themeList'), dialog = $('themePicker');
  const system = matchMedia('(prefers-color-scheme: light)');
  const shown = id => id === 'system' ? (system.matches ? 'day' : 'dark') : id;
  let current;
  function select(id, scroll = true) {
    current = id;
    root.dataset.theme = shown(id);
    for (const node of all('.themeRow')) node.setAttribute('aria-selected',String(node.dataset.id === id));
    list.setAttribute('aria-activedescendant','theme-' + id);
    if (scroll) $('theme-' + id).scrollIntoView({block:'nearest'});
  }
  // The fade says there is more below, even where scrollbars hide.
  const fade = () => list.classList.toggle('more',list.scrollTop + list.clientHeight < list.scrollHeight - 4);
  list.onscroll = fade;
  function keep() { change({theme:current}); dialog.close(); }
  function open() {
    if (!list.children.length) {
      const entries = [['system','Match system'],...themes];
      list.append(...entries.map(([id,name]) => {
        const node = row(id,name);
        node.dataset.id = id;
        node.onclick = () => { select(id,false); keep(); };
        return node;
      }));
    }
    $('theme-system').dataset.theme = shown('system');
    dialog.showModal();
    select(prefs.theme);
    list.focus();
    fade();
  }
  $('themes').onclick = $('themeOpen').onclick = open;
  extraCommands.push(...themes.map(([id,name,kind]) => ({label:'Theme: ' + name,words:kind + ' appearance colour color ' + name.toLowerCase(),run:() => change({theme:id})})));
  dialog.oncancel = dialog.onclose = () => root.dataset.theme = shown(prefs.theme);
  list.onkeydown = e => {
    const nodes = all('.themeRow'), at = nodes.findIndex(n => n.dataset.id === current);
    const vim = prefs.vim && !e.ctrlKey && !e.metaKey && !e.altKey && {j:'ArrowDown',k:'ArrowUp'}[e.key];
    const next = {ArrowDown:at+1,ArrowUp:at-1,Home:0,End:nodes.length-1}[vim || e.key];
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); keep(); }
    if (next == null) return;
    e.preventDefault();
    select(nodes[Math.max(0,Math.min(next,nodes.length-1))].dataset.id);
  };
}

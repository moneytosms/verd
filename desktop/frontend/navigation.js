import {$, all, button, el, pressed, prefs} from './ui.js';
import {focusSearch} from './catalog.js';

const actions = [
  ['Find a problem','search','/'], ['Focus mode','panel','Z'], ['Save or remove problem','bookmark','B'],
  ['Start solving','prepare','E'], ['Edit solution','editor','E'], ['Open externally','open','E'], ['Run tests','run','T'],
  ['Save solution','saveSolution','Ctrl / Cmd S'], ['Reload from disk','reloadSolution'],
  ['Review submission','reviewSolution'], ['Toggle statement','statementToggle','F4'], ['Local tests','tests'],
  ['Cancel run','cancel'], ['Offline lesson','start'], ['Practice history','practice'],
  ['Progress and exports','stats'], ['Workspace setup','setup','?'], ['Settings','settings','Ctrl / Cmd ,']
];
function invoke(id) {
  if (id === 'search') return focusSearch();
  const b = $(id);
  if (b && !b.disabled && !b.hidden) b.click();
}
function commands() {
  const query = $('action').value.toLowerCase().trim();
  const choices = actions.filter(([label,id]) => {
    const b = $(id);
    return b && label.toLowerCase().includes(query) && !b.disabled && !b.hidden && !b.closest('footer[hidden]');
  });
  const nodes = choices.map(([label,id,key]) => {
    const b = button(label,() => { $('palette').close(); invoke(id); },'');
    if (key) b.append(el('kbd','',key));
    return b;
  });
  $('choices').replaceChildren(...nodes);
  if (!nodes.length) $('choices').textContent = 'No matching commands.';
}
let firstG = 0;
function vim(e) {
  if (!prefs.vim || e.metaKey) return false;
  const key = e.key;
  const direction = ['j','k'].includes(key) && !e.ctrlKey;
  const half = ['d','u'].includes(key) && e.ctrlKey;
  const top = key === 'g' && !e.ctrlKey && Date.now() - firstG < 600;
  const end = key === 'G' && !e.ctrlKey;
  firstG = !top && key === 'g' && !e.ctrlKey ? Date.now() : 0;
  if (!direction && !half && !top && !end) return false;
  const row = e.target.closest('.problem');
  const list = $('results');
  const down = key === 'j' || key === 'd';
  if (row || (e.target.closest('aside') && list.querySelector('.problem'))) {
    const rows = [...list.querySelectorAll('.problem')];
    const n = half ? Math.max(1,Math.floor(list.clientHeight / rows[0].offsetHeight / 2)) : 1;
    const index = top ? 0 : end ? rows.length - 1 : rows.indexOf(row) + (down ? n : -n);
    rows[Math.max(0,Math.min(index,rows.length-1))]?.focus();
  } else {
    const reader = $('task') || $('reader');
    reader.scrollTop = top ? 0 : end ? reader.scrollHeight :
      reader.scrollTop + (down ? 1 : -1) * (half ? reader.clientHeight / 2 : 48);
  }
  return true;
}
export function shortcuts() {
  $('panel').onclick = () => pressed($('panel'),document.body.classList.toggle('focus'));
  $('logo').onclick = e => { e.preventDefault(); focusSearch(); };
  $('commands').onclick = () => {
    $('action').value = '';
    commands();
    $('palette').showModal();
    $('action').focus();
  };
  $('action').oninput = commands;
  $('palette').onkeydown = e => {
    if (e.isComposing) return;
    const rows = all('#choices button');
    if (e.key === 'Enter' && e.target === $('action')) { e.preventDefault(); return rows[0]?.click(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const index = rows.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : -1);
      (index < 0 ? $('action') : rows[index])?.focus();
    }
  };
  // Leave editor and Vim bindings alone, except this explicit palette shortcut.
  document.addEventListener('keydown',e=>{
    if (e.isComposing || e.altKey || e.repeat || document.querySelector('dialog[open]')) return;
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'p') {
      e.preventDefault();
      e.stopPropagation();
      $('commands').click();
    }
  },true);
  document.addEventListener('keydown', e => {
    if (e.isComposing || e.altKey || document.querySelector('dialog[open]')) return;
    const key = e.key.toLowerCase();
    if (!e.metaKey && !e.ctrlKey && !e.repeat) {
      if (key === 'f6') { e.preventDefault(); $('panel').click(); return; }
      if (key === 'f4' && !$('statementToggle').hidden) { e.preventDefault(); $('statementToggle').click(); return; }
    }
    if (e.target.closest('input, select, textarea, [contenteditable]')) return;
    if (vim(e)) { e.preventDefault(); return; }
    if (e.repeat) return;
    if (e.metaKey || e.ctrlKey) {
      if (key === 'k') { e.preventDefault(); $('commands').click(); }
      if (key === ',') { e.preventDefault(); $('settings').click(); }
      return;
    }
    if (key === '/') { e.preventDefault(); focusSearch(); return; }
    if (key === 'escape') {
      if (document.body.classList.contains('focus')) $('panel').click();
      else if (e.target.closest('aside')) $('reader').focus();
    }
    const action = {'?':'setup',z:'panel',b:'bookmark',e:!$('open').hidden ? 'open' : $('editor') ? 'editor' : 'prepare',t:'run'}[key];
    if (action && $(action).getClientRects().length) { e.preventDefault(); invoke(action); }
  });
}

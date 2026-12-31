import {el,prefs} from './ui.js';

// The system draws a select's list in its own size and colours, whatever text size
// or theme is chosen here. The select stays the control; only its list is ours.
let elsewhere = false, untitle = () => {};
let menu, owner, items = [], pick, at = 0, typed = '', typedAt = 0;

function close(focus) {
  if (!owner) return;
  const was = owner;
  owner = undefined;
  was.removeAttribute('aria-expanded');
  menu.remove();
  untitle();
  if (focus) was.focus({preventScroll:true});
}
function point(i, how = 'nearest') {
  const n = items.length;
  at = Math.max(0,Math.min(n - 1,i));
  [...menu.children].forEach((node,j) => node.setAttribute('aria-selected',String(j === at)));
  menu.setAttribute('aria-activedescendant','pick' + at);
  // By hand: scrollIntoView would also move the page behind.
  const node = menu.children[at], top = node.offsetTop, end = top + node.offsetHeight;
  if (how === 'center') menu.scrollTop = top - (menu.clientHeight - node.offsetHeight) / 2;
  else if (top < menu.scrollTop) menu.scrollTop = top - 4;
  else if (end > menu.scrollTop + menu.clientHeight) menu.scrollTop = end - menu.clientHeight + 4;
}
function choose(i) {
  const run = pick;
  close(true);
  run(i);
}
function place() {
  const r = owner.getBoundingClientRect(), room = innerHeight - r.bottom - 12, above = r.top - 12;
  const up = room < Math.min(menu.scrollHeight,240) && above > room;
  menu.style.minWidth = r.width + 'px';
  menu.style.maxHeight = Math.min(up ? above : room,480) + 'px';
  menu.style.left = Math.max(8,Math.min(r.left,innerWidth - menu.offsetWidth - 8)) + 'px';
  menu.style.top = up ? '' : r.bottom + 4 + 'px';
  menu.style.bottom = up ? innerHeight - r.top + 4 + 'px' : '';
}
// texts: what to list; chosen: the index ticked now; run(i) is told the choice.
export function offer(anchor, texts, chosen, run, headings = {}) {
  const again = owner === anchor;
  close(again);
  if (again) return;
  owner = anchor;
  items = texts;
  pick = run;
  typed = '';
  menu = el('div','pickMenu');
  menu.setAttribute('role','listbox');
  menu.setAttribute('aria-label',anchor.getAttribute('aria-label') || anchor.labels?.[0]?.firstChild?.textContent || 'Options');
  menu.tabIndex = -1;
  items.forEach((text,i) => {
    const node = el('div',i === chosen ? 'chosen' : '',text);
    node.id = 'pick' + i;
    node.setAttribute('role','option');
    // The heading is drawn above the option, so the menu has to be told its width.
    if (headings[i]) { node.dataset.heading = headings[i]; node.style.minWidth = 'calc(' + headings[i].length * .46 + 'rem + 20px)'; }
    menu.append(node);
  });
  menu.onpointermove = e => { const i = [...menu.children].indexOf(e.target); if (i >= 0 && i !== at) point(i); };
  menu.onclick = e => { const i = [...menu.children].indexOf(e.target); if (i >= 0) choose(i); };
  menu.onkeydown = keys;
  // Its own anchor closes it on click; anywhere else, losing focus does. When the focus went
  // nowhere, as WebKit does now and then, the menu takes it back instead of vanishing.
  const mine = menu, tip = anchor.title;
  menu.onblur = () => setTimeout(() => {
    if (menu !== mine || !owner || !document.hasFocus() || anchor.matches(':active')) return;
    if (document.activeElement === document.body && !elsewhere) mine.focus({preventScroll:true});
    else if (document.activeElement !== mine) close();
  });
  elsewhere = false;
  // The tooltip would lie on top of the menu.
  anchor.removeAttribute('title');
  untitle = () => { if (tip && !anchor.title) anchor.title = tip; };
  // Inside an open dialog, so that it is not behind it.
  (anchor.closest('dialog') || document.body).append(menu);
  if (menu.showPopover) { menu.popover = 'manual'; menu.showPopover(); }
  anchor.setAttribute('aria-expanded','true');
  place();
  menu.focus({preventScroll:true});
  point(Math.max(0,chosen),'center');
}
function open(select) {
  offer(select,[...select.options].map(o => o.textContent),select.selectedIndex,i => {
    if (select.selectedIndex === i) return;
    select.selectedIndex = i;
    for (const type of ['input','change']) select.dispatchEvent(new Event(type,{bubbles:true}));
  },Object.fromEntries([...select.querySelectorAll('optgroup')].map(g => [g.firstElementChild.index,g.label])));
}
function keys(e) {
  if (e.ctrlKey || e.metaKey) return;
  e.stopPropagation();
  const move = {ArrowDown:1,ArrowUp:-1,PageDown:8,PageUp:-8,Home:-1e6,End:1e6}[e.key] || (prefs.vim && !e.altKey && {j:1,k:-1}[e.key]);
  if (move) point(at + move);
  else if (e.key === 'Enter' || (e.key === ' ' && !typed)) choose(at);
  else if (e.key === 'Escape') close(true);
  else if (e.key === 'Tab') return close(true);
  else if (e.key.length === 1 && !e.altKey) {
    // Type to jump, like the system's own lists.
    const now = Date.now();
    typed = (now - typedAt > 900 ? '' : typed) + e.key.toLowerCase();
    typedAt = now;
    const list = items.map(t => t.toLowerCase());
    let i = list.findIndex(t => t.startsWith(typed));
    if (i < 0) i = list.findIndex(t => t.includes(typed));
    if (i >= 0) point(i);
  } else return;
  e.preventDefault();
}
export function pickers() {
  document.addEventListener('mousedown',e => {
    const select = e.target.closest?.('select');
    if (!select || select.disabled || e.button) return;
    e.preventDefault();
    select.focus();
    open(select);
  },true);
  document.addEventListener('keydown',e => {
    if (!e.target.matches?.('select') || e.ctrlKey || e.metaKey || !['ArrowDown','ArrowUp','Enter',' '].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    open(e.target);
  },true);
  window.addEventListener('resize',() => close());
  document.addEventListener('scroll',e => { if (owner && e.target !== menu) place(); },true);
}
addEventListener('pointerdown',e => {
  if (!owner || menu.contains(e.target) || owner.contains(e.target)) return;
  elsewhere = true;
  close();
},true);
addEventListener('blur',() => close());

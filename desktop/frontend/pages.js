import {$, all, pressed} from './ui.js';

// One page is visible at a time. The open solution stays mounted behind the
// others, so looking at Progress never costs a draft, cursor or undo history.
const views = {home:'home',problem:'reader',stats:'dashboard',practice:'review',contests:'contests'};
const titles = {home:'Home',problem:'',stats:'Progress',practice:'Review',contests:'Contests'};
const hooks = {};
const body = document.body;
let current = 'home', coding = false;

export const page = () => current;
export const onPage = (name, fn) => (hooks[name] ||= []).push(fn);
export function show(name) {
  const changed = current !== name;
  current = name;
  body.dataset.page = name;
  for (const [key,id] of Object.entries(views)) $(id).hidden = key !== name;
  body.classList.toggle('coding',coding && name === 'problem');
  if (name !== 'problem') {
    body.classList.remove('browsing','focus');
    pressed($('panel'),false);
  }
  $('pageTitle').textContent = titles[name];
  for (const b of all('nav [data-page]')) pressed(b,b.dataset.page === name);
  if (name !== 'problem') for (const b of all('nav [data-view]')) pressed(b,false);
  if (changed || name !== 'problem') for (const fn of hooks[name] || []) fn();
}
// The workbench owns the problem page while a solution is open.
export function setCoding(on) {
  coding = on;
  body.classList.toggle('coding',on && current === 'problem');
  if (!on) body.classList.remove('browsing');
}
export const isCoding = () => coding;

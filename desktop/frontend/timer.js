import {$, el, button, load, save, prefs} from './ui.js';

// Time spent solving, per problem. It stops counting when you leave the window.
const AWAY = 60000;
let id, base = 0, since = 0, done = false, manual = false, leaves = true, idle, tick, face;
const elapsed = () => base + (since ? Date.now() - since : 0);
export function clock(ms) {
  const s = Math.floor(ms / 1000), two = n => String(n).padStart(2,'0');
  return (s >= 3600 ? Math.floor(s / 3600) + ':' + two(Math.floor(s / 60) % 60) : two(Math.floor(s / 60))) + ':' + two(s % 60);
}
function remember() {
  if (!id) return;
  const all = load('timers',{});
  delete all[id];
  all[id] = Math.round(elapsed());
  for (const key of Object.keys(all).slice(0,-100)) delete all[key];
  save('timers',all);
}
function paint() {
  const node = $('timer');
  node.hidden = !id || !prefs.showTimer;
  if (node.hidden) return;
  if (!face) {
    face = button('',toggle,'num','timer');
    face.append(el('span'));
    node.replaceChildren(face);
  }
  const text = clock(elapsed());
  face.lastChild.textContent = text;
  face.classList.toggle('paused',!since);
  face.classList.toggle('done',done);
  face.title = done ? 'Solved in ' + text : since ? 'Time on this problem. Click to pause.' : 'Paused. Click to resume.';
  face.setAttribute('aria-label',(done ? 'Solved in ' : since ? 'Pause timer at ' : 'Resume timer at ') + text);
}
function pause() {
  if (since) { base = elapsed(); since = 0; remember(); }
  clearInterval(tick);
  paint();
}
function resume() {
  if (!id || since) return;
  since = Date.now();
  done = false;
  clearInterval(tick);
  tick = setInterval(() => { paint(); if (Math.floor(elapsed() / 1000) % 15 === 0) remember(); },1000);
  paint();
}
function toggle() {
  manual = Boolean(since);
  since ? pause() : resume();
}
export function startTimer(problem, {pauseAway = true} = {}) {
  leaves = pauseAway;
  if (id === problem) return paint();
  parkTimer();
  id = problem;
  base = load('timers',{})[problem] || 0;
  manual = done = false;
  resume();
}
export function parkTimer() {
  pause();
  clearTimeout(idle);
  id = undefined;
  paint();
}
export function stopTimer(problem) {
  if (problem !== id) return '';
  if (!done) { pause(); done = true; paint(); }
  return clock(base);
}
export const refreshTimer = paint;
function away() {
  if (!leaves || !since) return;
  clearTimeout(idle);
  idle = setTimeout(pause,AWAY);
}
function back() {
  clearTimeout(idle);
  if (id && !since && !manual && !done) resume();
}
window.addEventListener('blur',away);
window.addEventListener('focus',back);
document.addEventListener('visibilitychange',() => document.hidden ? away() : back());
window.addEventListener('pagehide',remember);

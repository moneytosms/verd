import {$, el, button, load, save, prefs, toast} from './ui.js';
import {offer} from './picker.js';
import {inRound, roundLeft, finishRound} from './round.js';

// Time spent solving, per problem. It stops counting when you leave the window.
const AWAY = 60000;
let id, base = 0, since = 0, done = false, manual = false, leaves = true, idle, tick, face, limit = 0, rung = false;
let drill; // The timed practice this clock belongs to.
const keep = change => {
  Object.assign(drill,change);
  save('drills',[drill,...load('drills',[]).filter(d => d.at !== drill.at)].slice(0,200));
};
const elapsed = () => base + (since ? Date.now() - since : 0);
export function clock(ms) {
  const s = Math.floor(ms / 1000), two = n => String(n).padStart(2,'0');
  return (s >= 3600 ? Math.floor(s / 3600) + ':' + two(Math.floor(s / 60) % 60) : two(Math.floor(s / 60))) + ':' + two(s % 60);
}
export function remember() {
  if (!id) return;
  const all = load('timers',{});
  delete all[id];
  all[id] = Math.round(elapsed());
  for (const key of Object.keys(all).slice(0,-100)) delete all[key];
  save('timers',all);
  if (drill && !drill.passed) keep({ms:Math.round(elapsed())});
}
function paint() {
  const node = $('timer');
  node.hidden = !id || !prefs.showTimer;
  if (node.hidden) return;
  if (!face) {
    face = button('',options,'num','timer');
    face.setAttribute('aria-haspopup','listbox');
    face.append(el('span'));
    node.replaceChildren(face);
  }
  // With a time limit it counts down, then says how far over you are.
  // Passing stops it where it was, so the number never jumps to another meaning.
  const round = inRound(id);
  const left = round ? roundLeft(round) : limit ? limit - elapsed() : 0, late = !round && limit && left <= 0;
  const text = late ? '+' + clock(-left) : clock(left || elapsed());
  face.lastChild.textContent = text;
  face.classList.toggle('late',Boolean(late));
  if (late && !done && !rung) { rung = true; toast('Time is up. Finish the thought, or look at it tomorrow with Review later.'); }
  face.classList.toggle('paused',!round && !since);
  face.classList.toggle('done',done && !round);
  if (!face.hasAttribute('aria-expanded')) face.title = round ? 'Time left in this round. Click to end it' : done ? 'Passed in ' + clock(elapsed()) + (limit ? late ? ', over your limit' : ', with ' + text + ' to spare' : '') : (limit ? late ? 'Over your time limit. ' : 'Time left. ' : since ? 'Time on this problem. ' : 'Paused. ') + 'Click to pause, restart or set a limit.';
  face.setAttribute('aria-label',(done ? 'Passed in ' : since ? 'Timer at ' : 'Timer paused at ') + text);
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
function options() {
  if (inRound(id)) return offer(face,['End this round now'],-1,finishRound);
  const minutes = [15,30,45,60];
  const list = [since ? 'Pause' : 'Resume','Start again from zero',...minutes.map(m => 'Limit of ' + m + ' minutes'),...(limit ? [drilling() ? 'End this timed practice' : 'No time limit'] : [])];
  offer(face,list,limit ? 2 + minutes.indexOf(limit / 60000) : -1,i => {
    if (!i) return toggle();
    if (i > 1) {
      const over = !minutes[i - 2] && drilling() && drill.runs;
      limitTimer(minutes[i - 2] || 0);
      if (over) toast('Timed practice over. How it went is in Progress.');
      return;
    }
    pause(); base = 0; manual = done = rung = false;
    resume();
  });
}
// A limit starts the clock again; no limit leaves it running.
export function limitTimer(m) {
  if (!id) return;
  if (m) { pause(); base = 0; manual = done = rung = false; }
  limit = m * 60000;
  // One without a single run is a change of mind, not a result.
  if (drill && !drill.runs) save('drills',load('drills',[]).filter(d => d.at !== drill.at));
  drill = undefined;
  if (m) { drill = {}; keep({id,at:Date.now(),minutes:m,runs:0,ms:0,passed:false}); }
  resume();
  paint();
}
// After each run. Returns the finished practice when this run passed it.
export function ranTimer(problem, passed) {
  if (problem !== id || !drill || drill.passed) return;
  keep({runs:drill.runs + 1,ms:Math.round(elapsed()),passed,slow:false});
  return passed ? drill : undefined;
}
// Help counts too: an interview has none.
export const drillHint = problem => { if (problem === id && drill && !drill.passed && !drill.hint) keep({hint:true}); };
// The practice this clock belongs to is not over yet.
export const drilling = () => drill && !drill.passed ? drill.at : 0;
// It passed the samples, then failed a test of one's own: the clock goes on.
export function reopenTimer(problem) {
  if (problem !== id) return;
  if (drill?.passed) keep({passed:false});
  manual = done = false;
  resume();
}
// It passed the samples but is too slow: not a pass, so the clock goes on.
export function slowTimer(problem) {
  if (problem === id && drill) keep({passed:false,slow:true});
  else save('drills',load('drills',[]).map((d,i,all) => i === all.findIndex(d => d.id === problem) && d.passed ? {...d,passed:false,slow:true} : d));
  if (problem !== id) return;
  manual = done = false;
  resume();
}
export function startTimer(problem, {pauseAway = true} = {}) {
  leaves = pauseAway;
  if (id === problem) return paint();
  parkTimer();
  id = problem;
  base = load('timers',{})[problem] || 0;
  manual = done = rung = false;
  // Still in the middle of a timed practice: the limit is where you left it.
  drill = load('drills',[]).find(d => d.id === problem);
  if (drill?.passed || Date.now() - drill?.at > 86400000) drill = undefined;
  limit = (drill?.minutes || 0) * 60000;
  rung = elapsed() > limit;
  resume();
}
export function parkTimer() {
  pause();
  clearTimeout(idle);
  id = drill = undefined;
  paint();
}
export function stopTimer(problem) {
  if (problem !== id) return '';
  if (inRound(problem)) return clock(elapsed());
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

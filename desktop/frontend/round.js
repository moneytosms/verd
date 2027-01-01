import {offer} from './picker.js';
import {$, el, button, load, save, pressed, toast} from './ui.js';
import {lookup} from './archive.js';

// A contest of your own: a few problems, one clock that never pauses, and the
// ICPC way of scoring. It is over when the time is, or when you say so.
// contest.js keeps a round in step with the terminal and the editors.
let shared = {start:async () => {},end() {},pass() {},busy:() => false,ids:() => [],bar:() => false};
export const shareRounds = s => shared = s;
let open = () => {}, ended = () => {}, alarm, second;
export const PENALTY = 20;
export const rounds = () => load('rounds',[]);
const put = r => save('rounds',[r,...rounds().filter(o => o.at !== r.at)].slice(0,50));
export const roundLeft = r => r.at + r.minutes * 60000 - Date.now();
export function activeRound() {
  const r = rounds()[0];
  return r && !r.over && roundLeft(r) > 0 ? r : undefined;
}
export const inRound = id => { const r = activeRound(); return r?.ids.includes(id) ? r : undefined; };
// The problems of the round or the contest this one belongs to.
export const together = id => inRound(id)?.ids || (shared.ids().includes(id) ? shared.ids() : undefined);
export const openInRound = id => open(id);
export const solvedIn = r => r.ids.filter(id => r.passed[id]).length;
export const penalty = r => r.ids.reduce((sum,id) => sum + (r.passed[id] ? Math.floor(r.passed[id] / 60000) + PENALTY * ((r.runs[id] || 1) - 1) : 0),0);
const own = r => Object.keys(r.own || {}).filter(id => r.passed[id]).length;
export function describe(r) {
  const n = solvedIn(r), tries = Object.values(r.runs).reduce((a,b) => a + b,0);
  return n + ' of ' + r.ids.length + ' passed' + (own(r) ? ', ' + own(r) + ' of them checked by you, ' : ' the tests here, ') + r.minutes + ' minute round' + (n ? ', penalty ' + penalty(r) + ' min (solve times and failed runs)' : tries ? ', ' + tries + (tries === 1 ? ' run' : ' runs') : '');
}
// One line for each problem, like the table after a contest.
export function result(r, id) {
  const at = r.passed[id], runs = r.runs[id] || 0, wrong = Math.max(0,at ? runs - 1 : runs);
  const failed = wrong + (wrong === 1 ? ' failed run' : ' failed runs');
  if (!at) return {note:runs ? 'not passed, ' + failed : 'not tried'};
  const s = Math.floor(at / 1000);
  return {note:'passed at ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2,'0') + (wrong ? ' after ' + failed : ', first try') + (r.own?.[id] ? ', checked by you' : ''),minutes:Math.floor(s / 60) + PENALTY * wrong};
}
export function rounder(solve, done) { open = solve; ended = done; paintRound(); }
export function startRound(ids, minutes, name) {
  if (shared.busy()) return toast('End the contest you are in first.');
  const old = activeRound();
  if (old) put({...old,over:true});
  const r = {at:Date.now(),minutes,name,ids,runs:{},passed:{}};
  put(r);
  paintRound();
  shared.start(r).catch(() => {}); // alone it still works: only the others do not see it
  return open(ids[0]);
}
// A round as the terminal has it: one started there, or what was run elsewhere in ours.
export function adopt(s) {
  const at = s.start * 1000, mine = rounds().find(r => Math.abs(r.at - at) < 2000);
  if (mine?.over) return void shared.end();
  const old = activeRound();
  if (old && old !== mine && old.at !== mine?.at) put({...old,over:true});
  const r = mine || {at,minutes:Math.round((s.end - s.start) / 60),name:s.name,ids:s.problems.map(p => p.id),runs:{},passed:{}};
  r.shared = true;
  for (const p of s.problems) {
    const runs = p.wrong + (p.passed && !r.own?.[p.id] && p.runs ? 1 : 0);
    if (runs > (r.runs[p.id] || 0)) r.runs[p.id] = runs;
    if (p.passed && !r.passed[p.id]) r.passed[p.id] = Math.max(1,p.passed * 1000 - r.at);
  }
  put(r);
}
// It was ended somewhere else.
export function dropRound() {
  const r = activeRound();
  if (r?.shared) finishRound();
}
// Alt with the arrows stays among the problems of the round.
export function stepRound(by) {
  const at = document.body.dataset.problem, ids = together(at);
  if (!ids) return false;
  open(ids[(ids.indexOf(at) + by + ids.length) % ids.length]);
  return true;
}
// The next one still to solve, for as long as the round lasts.
export function nextInRound(id) {
  const r = inRound(id);
  if (!r) return;
  const at = r.ids.indexOf(id), after = [...r.ids.slice(at + 1),...r.ids.slice(0,at)].find(i => !r.passed[i]);
  return after && (() => open(after));
}
export function ranRound(id, passed, checked) {
  const r = inRound(id);
  if (!r || r.passed[id]) return;
  if (!checked) r.runs[id] = (r.runs[id] || 0) + 1;
  if (passed) r.passed[id] = Date.now() - r.at;
  // No test said so: the person did.
  if (checked) r.own = {...r.own,[id]:true}; else if (r.own) delete r.own[id];
  put(r);
  paintRound();
  if (passed) shared.pass(id);
  // Passing the samples is no proof, so what is left of the time is yours.
  if (solvedIn(r) === r.ids.length) toast('All ' + r.ids.length + (own(r) ? ' pass. The clock' : ' pass the tests here. The clock') + ' runs on, so you can check them further.',{stay:true},['End the round',finishRound]);
}
// Too slow for the judge is not a pass.
export function slowRound(id) {
  const r = inRound(id);
  if (!r?.passed[id]) return;
  delete r.passed[id];
  put(r);
  paintRound();
  shared.pass(id,true);
}
export function finishRound() {
  const r = rounds()[0];
  if (!r || r.over) return;
  put({...r,over:true});
  paintRound();
  if (r.shared) shared.end();
  toast('Round over: ' + describe(r) + '.',{stay:true},['See it in Progress',ended]);
}
// The problems as A, B, C beside the clock, in reach from any of them.
export function paintRound(current = document.body.dataset.problem) {
  const node = $('round'), r = activeRound();
  clearTimeout(alarm);
  clearInterval(second);
  const last = rounds()[0];
  if (!r && last && !last.over) return finishRound();
  node.setAttribute('aria-label',r ? 'Problems of this round' : 'Problems of this contest');
  node.hidden = !r && !shared.bar(node);
  if (!r) return node.hidden ? node.replaceChildren() : undefined;
  alarm = setTimeout(finishRound,Math.max(0,roundLeft(r)) + 50);
  // Away from the problems their clock is out of sight, so the round shows its own.
  const left = el('span','roundLeft num');
  left.title = 'Time left in this round';
  const count = () => { left.hidden = document.body.dataset.page === 'problem' && r.ids.includes(document.body.dataset.problem); const s = Math.max(0,Math.ceil(roundLeft(r) / 1000)), two = n => String(n).padStart(2,'0'); left.textContent = (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + two(Math.floor(s / 60) % 60) + ':' + two(s % 60); };
  count();
  second = setInterval(count,1000);
  const end = button('End',() => offer(end,['End this round now'],-1,finishRound),'endRound');
  end.setAttribute('aria-label','End this round');
  end.setAttribute('aria-haspopup','listbox');
  node.replaceChildren(left,...r.ids.map((id,i) => {
    const p = lookup(id), b = button(String.fromCharCode(65 + i),() => open(id),r.passed[id] ? 'passed' : r.runs[id] ? 'tried' : '');
    b.title = (p?.name || id) + (r.passed[id] ? ', passed' : r.runs[id] ? ', not passed yet' : '');
    b.setAttribute('aria-label','Problem ' + b.title);
    b.title += '. Alt ↑ ↓ moves between them';
    pressed(b,id === current);
    return b;
  }),end);
}

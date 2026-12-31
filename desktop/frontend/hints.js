import {openBasics} from './basics.js';
import {drillHint} from './timer.js';
import {el, group, button, request, message, copy, prefs} from './ui.js';
import {formatted} from './statement.js';
import {meanings, recipes} from './topics.js';
import {nudges} from './nudges.js';
import {common} from './archive.js';
import {classic, took} from './interview.js';

// One nudge at a time, gentlest first: what the limits allow, then the topics,
// then what the authors wrote. Asking for the next one is always a choice.
const asked = new Map(); // Survives redraws and visits to other problems.
const sup = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function number(text) {
  const m = /^(?:(\d+)[·×*])?10([⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/.exec(text);
  return m ? (+m[1] || 1) * 10 ** +[...m[2]].map(c => sup.indexOf(c)).join('') : +text;
}
// The largest n the statement promises, as {name, max}.
export function bound(statement) {
  const flat = (statement || '').replace(/[\s\u2009\u202f\u00a0{}]+/g,'').replace(/⋅|∙/g,'·').replace(/<=|\\leq?/g,'≤');
  for (const name of ['n','|s|','m','k']) {
    const at = new RegExp('(?:^|[^a-z|])' + name.replace(/\|/g,'\\|') + '(?:,(?:[a-z]|\\|[a-z]\\|))*≤((?:\\d+[·×*])?10[' + sup + ']+|\\d+)','gi');
    const all = [...flat.matchAll(at)].map(m => number(m[1])).filter(v => v > 1);
    if (all.length) return {name,max:Math.max(...all)};
  }
}
export function pace({name,max}, limit) {
  const most = name === '|s|' ? 'The text has up to ' + max.toLocaleString() + ' letters' : name + ' goes up to ' + (max >= 1e9 ? max.toExponential().replace(/^1e\+?/,'10^').replace(/e\+?/,' x 10^') : max.toLocaleString());
  const n = name === '|s|' ? 'length' : name;
  const says = max <= 12 ? 'so small that you can try every possible order.' :
    max <= 25 ? 'so small that you can try every way to pick some and leave the rest.' :
    max <= 500 ? 'small enough that speed does not matter. Write the simplest way that is right.' :
    max <= 6000 ? 'so a loop inside a loop is fine, but not three.' :
    max <= 5e6 ? 'so a loop inside a loop over all of them is too slow. Go through the data once or a few times, perhaps after sorting it.' :
    'so never count up to ' + n + ' itself. Look for a formula, or a way to halve the range each time.';
  return most + (limit ? ' and you have ' + limit / 1000 + ' s' : '') + ', ' + says + (max > 6000 && max <= 5e6 ? ' About ' + n + ' log ' + n + ' steps is a safe aim.' : '');
}
// Said of nearly anything, so said only when there is nothing better.
const vague = ['math','brute force'];
const missing = {none:'The authors published no explanation for this problem.','not-english':'The authors explained this one in Russian only.',
  unsupported:'CSES publishes no explanations.',unsplit:'The authors explained the whole contest in one post, so it cannot be opened here without showing you too much.'};
function own(p) {
  // Written for this very problem beats anything general.
  const mine = classic(p.id)?.steps || nudges(p.id);
  if (mine.length) return mine.map((text,i) => ['Step ' + (i + 1),el('p','',text)]);
  const list = [], b = bound(p.statement);
  if (b) list.push(['What the limits allow',el('p','',pace(b,p.time_limit_ms))]);
  if (!p.id.startsWith('cses:') && !prefs.spoilers) for (const t of [...(p.tags || [])].filter((t,i,all) => !t.startsWith('*') && t !== 'implementation' && (!vague.includes(t) || all.every(o => vague.includes(o) || o.startsWith('*') || o === 'implementation'))).sort((a,b) => common(b) - common(a)))
    list.push(['Topic: ' + t,el('p','',meanings[t] || 'One of the topics Codeforces files this under.')],...(recipes[t] ? [['How ' + t + ' usually goes',el('p','',recipes[t])]] : []));
  // The program is what your hands did.
  const s = p.samples?.[0], input = s?.input.trim(), lines = input?.split('\n').length;
  if (s && (p.rating || 9999) <= 1300) list.splice(b ? 1 : 0,0,['Do one by hand',el('p','',(lines <= 3 && input.length < 60 ? 'Take the first sample.' : 'Take the smallest case in the sample.') +
    ' Cover the answer, get it on paper, and write down each step: what you looked at, what you counted, what you compared. Those steps, in that order, are the program.')]);
  return list;
}
export function hints(p) {
  const box = el('details','hints');
  if (!asked.has(p.id)) asked.set(p.id,{shown:0,open:false,parts:null,note:''});
  const state = asked.get(p.id), body = group('hintBody');
  const base = own(p);
  if (state.skip) base.splice(-state.skip);
  box.open = state.open;
  box.append(el('summary','','Hints'),body);
  function render(focus) {
    const list = [...base,...(state.parts || []).map(part => [part.title || 'Explanation',formatted(part.rich,p.url)])];
    const steps = el('ol');
    list.slice(0,state.shown).forEach(([title,node]) => steps.append(group('hint',el('b','',title),node)));
    for (const node of steps.children) node.setAttribute('role','listitem');
    const next = list[state.shown], part = state.parts?.[state.shown - base.length];
    const tools = group('hintTools');
    if (next) {
      const label = state.shown < base.length ? state.shown ? 'Another hint' : 'Show a hint' :
        part.hint ? 'Show the authors’ ' + (part.title || 'hint').toLowerCase() : 'Show the answer: ' + (part.title || 'explanation').toLowerCase();
      tools.append(button(label,() => { state.shown++; drillHint(p.id); took(p.id,'hint'); render(true); },'secondary'));
      if (state.shown < base.length) tools.append(el('span','quiet num',state.shown + ' of ' + base.length));
    }
    if (!state.parts && !state.note && !p.id.startsWith('cses:') && (state.shown || !next)) {
      const ask = button(state.busy ? 'Asking Codeforces…' : 'Get the authors’ hints',load,next ? 'link' : 'secondary');
      ask.disabled = Boolean(state.busy);
      ask.title = 'Downloads what the authors wrote about this problem. It opens one step at a time.';
      tools.append(ask);
    }
    if (state.note) tools.append(el('span','quiet',state.note));
    if (p.rating <= 1200) tools.append(button('How to read input',openBasics,'link'));
    if (state.link && !next) tools.append(button('Copy the link to it',() => copy(state.link),'link','copy'));
    body.replaceChildren(steps,tools);
    if (focus) tools.querySelector('button')?.focus({preventScroll:true});
  }
  async function load() {
    state.busy = true;
    render();
    try {
      const {status,url,parts} = await request('editorial',[p.id]);
      state.link = url;
      // Asked for by name: what you skipped stays skipped.
      // With no steps of their own there is only the answer, so ours stay in front of it.
      if (parts.length) {
        state.parts = parts;
        if (parts.some(part => part.hint)) state.skip = base.splice(state.shown).length;
        else state.note = 'The authors wrote no hints, only the full explanation. It comes after the last hint.';
      }
      else state.note = missing[status] || missing.none;
    } catch (err) { state.note = message(err); }
    state.busy = false;
    render(true);
  }
  box.ontoggle = () => {
    state.open = box.open;
    // Opening it is asking for the first one.
    if (box.open && !state.shown && base.length) state.shown = 1;
    if (box.open && state.shown) drillHint(p.id);
    if (box.open) render();
  };
  if (box.open) render();
  return box;
}

import {el, group, button, icon, load, save, prefs, pressed} from './ui.js';
import {archive, common, lookup} from './archive.js';
import {classic, effort, topics as track} from './interview.js';
import {levels} from './drill.js';
import {meanings, core} from './topics.js';

// A way through the main topics by a date: which ones this week, and the one to do now.
const goals = {
  interview:{name:'Interviews',topics:['implementation','strings','sortings','two pointers','binary search','data structures','greedy','dfs and similar','trees','graphs','dp'],
    says:{'implementation':'arrays and loops','data structures':'hash maps, stacks, heaps','two pointers':'two pointers, sliding window','dfs and similar':'DFS and BFS','dp':'dynamic programming','sortings':'sorting'}},
  contest:{name:'Contests',topics:core,says:{}}
};
// Contest puzzles that no interviewer asks.
const odd = ['constructive algorithms','games','number theory','combinatorics','geometry','probabilities','bitmasks','interactive','chinese remainder theorem','fft','flows','matrices','2-sat'];
const DAY = 86400000;
export const myPlan = () => load('plan',null);
export const avoided = () => myPlan()?.goal === 'interview' ? odd : [];
const settings = () => ({goal:'contest',weeks:8,pace:2,...myPlan()});
function count() {
  const passed = load('passed',{}), chosen = load('planFor',{}), done = {};
  for (const p of archive()) if (p.rating && (p.status === 'solved' || passed[p.id])) {
    const i = p.rating < levels[1][1] ? 0 : p.rating < levels[2][1] ? 1 : 2;
    // Picked for one topic, it is practice in that one, whatever else it is filed under.
    // One passed here without a topic in mind counts for its rarest, which says the most about it.
    const own = p.tags.includes(chosen[p.id]) ? chosen[p.id] : p.status !== 'solved' && [...p.tags].sort((a,b) => common(a) - common(b))[0];
    for (const t of own ? [own] : p.tags) (done[t] ||= [0,0,0])[i]++;
  }
  return done;
}
// The classic questions, topic by topic, as many as the time allows. Easier ones stay when time is short.
const known = p => p && (p.status === 'solved' || load('passed',{})[p.id]);
const hasTrack = () => track.every(t => t.ids.some(id => lookup(id)));
function interview() {
  const s = settings(), total = track.reduce((n,t) => n + t.ids.length,0), share = Math.min(1,s.weeks * 7 * s.pace / total);
  const now = Math.min(s.weeks,Math.floor((Date.now() - (s.at || Date.now())) / (7 * DAY)) + 1);
  const rows = track.map(t => ({...t,list:t.ids.slice(0,Math.max(1,Math.ceil(t.ids.length * share))).map(id => lookup(id)).filter(Boolean)}));
  const count = rows.reduce((n,r) => n + r.list.length,0);
  let before = 0;
  const tries = effort();
  for (const r of rows) {
    r.week = Math.floor(before * s.weeks / count) + 1;
    before += r.list.length;
    r.last = Math.max(r.week,Math.ceil(before * s.weeks / count));
    r.done = r.list.filter(known).length;
    const all = r.list.map(p => tries[p.id]).filter(Boolean);
    r.bad = all.reduce((n,t) => n + (t.bad || 0),0);
    r.hints = all.filter(t => t.hint).length;
  }
  const next = rows.flatMap(r => r.list).find(p => !known(p));
  return {...s,now,rows,count,done:rows.reduce((n,r) => n + r.done,0),next};
}
export function nextClassic() {
  if (prefs.spoilers || myPlan()?.goal !== 'interview' || !hasTrack()) return;
  const {next:p} = interview();
  return p && {p,topic:classic(p.id).topic};
}
// The well-known question it resembles, unless it has the same name.
export const likeness = p => { const {like} = classic(p.id) || {}; return like && like !== p.name ? ', close to ' + like : ''; };
// One of them you have not done, for a timed round.
export function classicPick(easy, without = []) {
  if (myPlan()?.goal !== 'interview' || !hasTrack()) return;
  const left = track.flatMap(t => t.ids).filter(id => classic(id).easy === easy && !without.includes(id) && lookup(id) && !known(lookup(id)));
  return left.length ? lookup(left[Math.floor(Math.random() * left.length)]) : undefined;
}
// The topics that took the most: a slip is no weakness, a hint or several failed runs may be.
const weakest = rows => rows.filter(r => r.bad + 2 * r.hints > 1).sort((a,b) => b.bad + 2 * b.hints - a.bad - 2 * a.hints).slice(0,3);
const cost = r => [r.bad && (r.bad === 1 ? '1 failed run' : r.bad + ' failed runs'),r.hints && (r.hints === 1 ? 'a hint' : 'hints on ' + r.hints)].filter(Boolean).join(', ');
function classics(begin) {
  const p = interview(), box = group('classics'), weak = weakest(p.rows);
  if (weak.length) box.append(el('p','weakest','Hardest for you so far: ' + weak.map(r => r.name.toLowerCase()).join(', ') + '.'));
  for (const r of p.rows) {
    const part = el('details'), head = el('summary');
    part.open = r.list.includes(p.next);
    const meter = el('i','meter');
    meter.style.setProperty('--v',r.done / r.list.length);
    head.append(el('b','',r.name),el('span','quiet',span(r)),el('span','quiet cost',cost(r)),meter,el('span','num ' + (r.done === r.list.length ? 'good' : 'quiet'),r.done + ' of ' + r.list.length));
    part.append(head);
    for (const task of r.list) {
      const {like,easy} = classic(task.id), did = known(task);
      const b = button('',() => begin('',0,0,task.id),'classic' + (task === p.next ? ' next' : ''));
      const mark = el('span','mark');
      if (did) mark.append(icon('solved'));
      b.append(mark,el('span','pname',task.name),el('span','quiet',like === task.name ? '' : 'like ' + like),el('span','quiet level',easy ? 'Easy' : 'Medium'));
      b.setAttribute('aria-label',task.name + likeness(task) + ', ' + (easy ? 'easy' : 'medium') + (did ? ', done' : ''));
      part.append(b);
    }
    part.append(button('More on ' + r.name.toLowerCase() + ', from Codeforces',() => begin(r.tag,1300,1700),'link'));
    box.append(part);
  }
  return box;
}
// Someone rated well past Easy starts higher.
export function schedule(rating = 0) {
  const base = rating >= 1900 ? 2 : rating >= 1400 ? 1 : 0, steps = base === 2 ? [2] : [base,base + 1];
  const s = settings(), {topics,says} = goals[s.goal], done = count();
  const known = new Set(archive().flatMap(p => p.tags));
  const list = topics.filter(t => known.has(t)), n = list.length;
  // Easy and medium of every topic, as many as the time allows.
  const each = Math.max(1,Math.min(10,Math.round(s.weeks * 7 * s.pace / Math.max(1,n) / steps.length)));
  const rows = list.map((tag,i) => ({tag,name:says[tag] || tag,week:Math.floor(i * s.weeks / n) + 1,last:Math.max(Math.floor(i * s.weeks / n) + 1,Math.ceil((i + 1) * s.weeks / n)),cells:done[tag] || [0,0,0]}));
  const now = Math.min(s.weeks,Math.floor((Date.now() - (s.at || Date.now())) / (7 * DAY)) + 1);
  // Topic by topic, as the weeks go; what is behind comes first.
  let next;
  for (const r of rows) for (const i of steps) if (!next && r.cells[i] < each) next = {...r,level:i};
  return {...s,rows,each,now,next,steps};
}
const span = r => r.week === r.last ? 'Week ' + r.week : 'Weeks ' + r.week + ' to ' + r.last;
const offers = open => Object.entries(goals).map(([key,{name}]) => button('Plan for ' + name.toLowerCase(),() => { save('plan',{goal:key,weeks:key === 'interview' ? 4 : 8,pace:2,at:Date.now()}); open(); },'secondary'));
export function planView(begin, redraw, rating) {
  // Someone here to try a few problems need not see a table of topics they do not know yet.
  if (!myPlan()) return group('planBox',group('head',el('h2','','Study plan')),
    el('p','quiet','Preparing for something? Say how many weeks you have, and verd spreads the topics over them and tells you what to do each day.'),group('actions',...offers(redraw)));
  const p = schedule(rating), node = group('planBox');
  const set = change => { save('plan',{goal:p.goal,weeks:p.weeks,pace:p.pace,at:p.at || Date.now(),...change}); redraw(); };
  const real = p.goal === 'interview' && hasTrack(), mine = real && interview();
  const go = real ? mine.next && button('Solve ' + mine.next.name,() => begin('',0,0,mine.next.id),'secondary','play') : p.next && button('Practise ' + p.next.name + ', ' + levels[p.next.level][0].toLowerCase(),() => begin(p.next.tag,levels[p.next.level][1],levels[p.next.level][2]),'secondary','play');
  const goal = group('segments');
  goal.setAttribute('role','group');
  goal.setAttribute('aria-label','Preparing for');
  for (const [key,{name}] of Object.entries(goals)) { const b = button(name,() => set({goal:key,weeks:key === 'interview' && !myPlan() ? 4 : p.weeks}),''); pressed(b,key === p.goal); goal.append(b); }
  const choose = (label, value, list, key) => {
    const s = el('select');
    s.setAttribute('aria-label',label);
    s.append(...list.map(([v,t]) => new Option(t,v)));
    s.value = value;
    s.onchange = () => set({[key]:+s.value,...(key === 'weeks' ? {at:Date.now()} : {})});
    return s;
  };
  node.append(group('head',el('h2','','Study plan'),group('spacer'),...(go ? [go] : [])),
    group('planSet',goal,choose('How long',p.weeks,[2,3,4,5,6,8,10,12].map(n => [n,'in ' + n + ' weeks']),'weeks'),
      choose('Problems a day',p.pace,[[1,'1 problem a day'],[2,'2 problems a day'],[3,'3 problems a day'],[5,'5 problems a day']],'pace')),
    el('p','quiet',real ? 'The questions interviewers ask, each next to the well-known one it is close to. ' + mine.done + ' of ' + mine.count + ' done here. They read input and print the answer instead of filling in a function.' : 'Basics first. Do ' + p.steps.map(i => p.each + ' ' + levels[i][0].toLowerCase()).join(' and ') + ' in each topic, then go on to the next. Click a box to practise it.' +
      (p.goal === 'interview' ? ' Pure contest puzzles are left out.' : '') + ' A problem you start here counts for the topic you picked, and no other.'));
  if (real) {
    node.append(classics(begin),group('actions',button('Remove this plan',() => { save('plan',null); redraw(); },'link')));
    return node;
  }
  const table = el('table','plan'), head = el('tr');
  head.append(...['When','Topic',...levels.map(l => l[0])].map(t => { const h = el('th','',t); h.scope = 'col'; return h; }));
  table.append(head);
  for (const r of p.rows) {
    const tr = el('tr',p.at && r.week <= p.now && r.last >= p.now ? 'now' : ''), name = el('th','',r.name);
    name.scope = 'row';
    name.title = meanings[r.tag] || '';
    tr.append(el('td','when quiet',span(r)),name,...r.cells.map((n,i) => {
      const [level,min,max] = levels[i], outside = !p.steps.includes(i);
      const b = button(outside ? n ? String(n) : '' : n >= p.each ? n.toLocaleString() + ' done' : n + ' of ' + p.each,() => begin(r.tag,min,max),'num heat' + Math.min(3,Math.ceil(3 * n / p.each)));
      b.title = 'Practise ' + r.name + ', ' + level.toLowerCase();
      b.setAttribute('aria-label',n + ' done. ' + b.title);
      if (p.next?.tag === r.tag && p.next.level === i) b.classList.add('next');
      const td = el('td');
      td.append(b);
      return td;
    }));
    table.append(tr);
  }
  node.append(table,group('actions',button('Remove this plan',() => { save('plan',null); redraw(); },'link')));
  return node;
}
// One line for Home: where the plan stands, or the offer to make one.
export function planLine(begin, open, fresh, rating, led) {
  if (prefs.spoilers || !archive().length || !myPlan() && !fresh) return null;
  if (!myPlan()) return group('planLine',el('span','','Preparing for something? Get a week by week plan.'),...offers(open));
  if (myPlan().goal === 'interview' && hasTrack()) {
    const p = interview(), of = p.next && p.rows.find(r => r.list.includes(p.next));
    return group('planLine',el('b','','Interview plan, week ' + p.now + ' of ' + p.weeks),el('span','quiet',of ? of.name + ', ' + of.done + ' of ' + of.list.length + ' done' : 'All ' + p.count + ' done'),
      ...(p.next && !led ? [button(p.next.name,() => begin('',0,0,p.next.id),'link','play')] : []),button('See the plan',open,'link'));
  }
  const p = schedule(rating), week = p.rows.filter(r => r.week <= p.now && r.last >= p.now).map(r => r.name);
  return group('planLine',el('b','','Week ' + p.now + ' of ' + p.weeks),el('span','quiet',week.join(', ')),
    ...(p.next ? [button('Practise ' + p.next.name + ', ' + levels[p.next.level][0].toLowerCase(),() => begin(p.next.tag,levels[p.next.level][1],levels[p.next.level][2]),'link','play')] : []),
    button('See the plan',open,'link'));
}

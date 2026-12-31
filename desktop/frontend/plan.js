import {el, group, button, load, save, prefs, pressed} from './ui.js';
import {archive} from './archive.js';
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
    for (const t of p.tags.includes(chosen[p.id]) ? [chosen[p.id]] : p.tags) (done[t] ||= [0,0,0])[i]++;
  }
  return done;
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
  const go = p.next && button('Practise ' + p.next.name + ', ' + levels[p.next.level][0].toLowerCase(),() => begin(p.next.tag,levels[p.next.level][1],levels[p.next.level][2]),'secondary','play');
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
    el('p','quiet','Basics first. Do ' + p.steps.map(i => p.each + ' ' + levels[i][0].toLowerCase()).join(' and ') + ' in each topic, then go on to the next. Click a box to practise it.' +
      (p.goal === 'interview' ? ' Pure contest puzzles are left out.' : '') + ' A problem you start here counts for the topic you picked.'));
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
export function planLine(begin, open, fresh, rating) {
  if (prefs.spoilers || !archive().length || !myPlan() && !fresh) return null;
  if (!myPlan()) return group('planLine',el('span','','Preparing for something? Get a week by week plan.'),...offers(open));
  const p = schedule(rating), week = p.rows.filter(r => r.week <= p.now && r.last >= p.now).map(r => r.name);
  return group('planLine',el('b','','Week ' + p.now + ' of ' + p.weeks),el('span','quiet',week.join(', ')),
    ...(p.next ? [button('Practise ' + p.next.name + ', ' + levels[p.next.level][0].toLowerCase(),() => begin(p.next.tag,levels[p.next.level][1],levels[p.next.level][2]),'link','play')] : []),
    button('See the plan',open,'link'));
}

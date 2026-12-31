import {el, group} from './ui.js';

// Charts are plain SVG and DOM in the theme's own tokens. Each one has a text
// summary and a keyboard cursor, so no figure lives only in colour or hover.
const NS = 'http://www.w3.org/2000/svg';
function svg(tag, attrs = {}, text) {
  const node = document.createElementNS(NS,tag);
  for (const [k,v] of Object.entries(attrs)) node.setAttribute(k,v);
  if (text != null) node.textContent = text;
  return node;
}
const bands = [[0,1200],[1200,1400],[1400,1600],[1600,1900],[1900,2100],[2100,2400],[2400,5000]];
export const bandOf = n => bands.findIndex(([,hi]) => n < hi);
export const rankName = n => n >= 3000 ? 'Legendary grandmaster' : n >= 2600 ? 'International grandmaster' : n >= 2300 && n < 2400 ? 'International master' : ['Newbie','Pupil','Specialist','Expert','Candidate master','Master','Grandmaster'][bandOf(n)];
const day = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
export const date = (d, options = {day:'numeric',month:'short',year:'numeric'}) => d.toLocaleDateString('en-GB',options);
const plural = (n, word) => n.toLocaleString() + ' ' + word + (n === 1 ? '' : 's');

// A floating label that stays inside its figure.
function tipFor(figure) {
  const tip = el('div','tip');
  tip.hidden = true;
  figure.append(tip);
  return {
    show(text, x, y) {
      tip.textContent = text;
      tip.hidden = false;
      const half = tip.offsetWidth / 2;
      tip.style.left = Math.max(half,Math.min(x,figure.clientWidth - half)) + 'px';
      tip.style.top = y + 'px';
    },
    hide() { tip.hidden = true; }
  };
}

// Accepted solutions per local day: weekday rows, one column per week.
export function calendar(days, {weeks = 26, width = 600} = {}) {
  const left = 30, top = 18;
  const step = Math.max(11,Math.min(18,Math.floor((width - left) / weeks))), size = step - 3;
  const today = new Date();
  today.setHours(12,0,0,0);
  const first = new Date(today);
  first.setDate(first.getDate() - (weeks - 1) * 7 - (today.getDay() + 6) % 7);
  const cells = [];
  for (const d = new Date(first); d <= today; d.setDate(d.getDate() + 1)) cells.push({n:days[day(d)] || 0,at:new Date(d)});
  const level = n => !n ? 0 : n === 1 ? 1 : n === 2 ? 2 : n < 5 ? 3 : 4;
  const active = cells.filter(c => c.n).length, total = cells.reduce((s,c) => s + c.n,0);
  const best = cells.reduce((a,c) => c.n > a.n ? c : a,cells[0]);
  const summary = total ? plural(total,'problem') + ' accepted on ' + plural(active,'day') + ' in the last ' + weeks + ' weeks. Most: ' + best.n + ' on ' + date(best.at,{day:'numeric',month:'short'}) + '.'
    : 'No accepted solutions in the last ' + weeks + ' weeks.';
  const root = svg('svg',{width:left + weeks * step,height:top + 7 * step,role:'img','aria-label':summary});
  let month = -1, labelled = -4;
  cells.forEach((c,i) => {
    const x = left + Math.floor(i / 7) * step;
    if (i % 7 === 0 && c.at.getMonth() !== month) {
      // A month starting in the last column or right after another has no room.
      const col = i / 7;
      if (col - labelled > 2 && col < weeks - 1) { root.append(svg('text',{x,y:11},date(c.at,{month:'short'}))); labelled = col; }
      month = c.at.getMonth();
    }
    root.append(svg('rect',{x,y:top + (i % 7) * step,width:size,height:size,rx:2,class:'c' + level(c.n)}));
  });
  const rects = root.querySelectorAll('rect');
  ['Mon','Wed','Fri'].forEach((name,i) => root.append(svg('text',{x:0,y:top + i * 2 * step + size - 2},name)));
  const cursor = svg('rect',{width:size + 2,height:size + 2,rx:3,class:'cursor',visibility:'hidden'});
  root.append(cursor);

  const legend = el('span','legend','Less');
  for (let i = 0; i < 5; i++) legend.append(el('i','c' + i));
  legend.append('More');
  const live = el('span','sr');
  live.setAttribute('aria-live','polite');
  const figure = group('cal',root,live,group('calFoot',el('p','quiet',summary),legend));
  figure.style.maxWidth = Math.max(540,left + weeks * step) + 'px';
  figure.tabIndex = 0;
  figure.setAttribute('role','group');
  figure.setAttribute('aria-label','Activity calendar. Arrow keys read single days.');
  const tip = tipFor(figure);
  let at = cells.length - 1;
  function point(i) {
    at = Math.max(0,Math.min(cells.length - 1,i));
    const c = cells[at], x = +rects[at].getAttribute('x'), y = +rects[at].getAttribute('y');
    const text = (c.n ? c.n + ' accepted' : 'Nothing accepted') + ', ' + date(c.at,{weekday:'short',day:'numeric',month:'short'});
    cursor.setAttribute('x',x - 1); cursor.setAttribute('y',y - 1); cursor.setAttribute('visibility','visible');
    tip.show(text,x + size / 2,y);
    return text;
  }
  const leave = () => { tip.hide(); cursor.setAttribute('visibility','hidden'); };
  root.onpointermove = e => {
    const r = root.getBoundingClientRect();
    const col = Math.floor((e.clientX - r.left - left) / step), line = Math.floor((e.clientY - r.top - top) / step);
    const i = col * 7 + line;
    if (col >= 0 && line >= 0 && line < 7 && i < cells.length) point(i); else leave();
  };
  root.onpointerleave = leave;
  figure.onblur = leave;
  figure.onkeydown = e => {
    const move = {ArrowUp:-1,ArrowDown:1,ArrowLeft:-7,ArrowRight:7}[e.key];
    if (!move) return;
    e.preventDefault();
    live.textContent = point(at + move);
  };
  return figure;
}

// Contest rating over time, on Codeforces' own band colours.
export function ratingChart(history, {width = 700, height = 240} = {}) {
  const left = 40, right = 14, top = 12, bottom = 22;
  const values = history.map(h => h.rating);
  const lo = Math.max(0,Math.floor((Math.min(...values) - 100) / 100) * 100), hi = Math.ceil((Math.max(...values) + 100) / 100) * 100;
  const t0 = history[0].at, span = history.at(-1).at - t0 || 1;
  const x = h => history.length === 1 ? (left + width - right) / 2 : left + 6 + (h.at - t0) / span * (width - left - right - 12);
  const y = v => top + (hi - v) / (hi - lo) * (height - top - bottom);
  const peak = history.reduce((a,h) => h.rating > a.rating ? h : a);
  const root = svg('svg',{width,height,role:'img','aria-label':'Rating after each of ' + plural(history.length,'contest') +
    ', from ' + history[0].rating + ' to ' + history.at(-1).rating + ', highest ' + peak.rating + '.'});
  const grid = [];
  bands.forEach(([from,to],i) => {
    const a = Math.max(from,lo), b = Math.min(to,hi);
    if (a >= b) return;
    root.append(svg('rect',{x:left,y:y(b),width:width - left - right,height:y(a) - y(b),class:'band b' + i}));
    if (from > lo) grid.push(from);
  });
  // Band edges are the labels that matter; round steps fill the long stretches.
  const every = hi - lo > 1600 ? 400 : 200;
  for (let v = Math.ceil((lo + 1) / every) * every; v < hi; v += every) if (grid.every(g => Math.abs(g - v) >= every * .75)) grid.push(v);
  for (const v of grid) root.append(svg('line',{class:'grid',x1:left,x2:width - right,y1:y(v),y2:y(v)}),svg('text',{x:left - 6,y:y(v) + 4,'text-anchor':'end'},v));
  const years = span > 500 * 86400;
  for (let i = 0; i < 4 && history.length > 1; i++) {
    root.append(svg('text',{x:left + 6 + i / 3 * (width - left - right - 12),y:height - 6,'text-anchor':['start','middle','middle','end'][i]},
      date(new Date((t0 + span * i / 3) * 1000),years ? {month:'short',year:'numeric'} : {day:'numeric',month:'short'})));
  }
  root.append(svg('path',{class:'line',d:history.map((h,i) => (i ? 'L' : 'M') + x(h).toFixed(1) + ' ' + y(h.rating).toFixed(1)).join('')}));
  const dense = history.length > 60;
  for (const h of history) root.append(svg('circle',{cx:x(h),cy:y(h.rating),r:dense ? 2.5 : 4.5,class:'dot d' + bandOf(h.rating)}));
  const cross = svg('line',{class:'cross',y1:top,y2:height - bottom,visibility:'hidden'});
  const ring = svg('circle',{class:'ring',r:8,visibility:'hidden'});
  root.append(cross,ring);

  const readout = el('p','readout');
  readout.setAttribute('aria-live','polite');
  const figure = group('ratingChart',readout,root);
  figure.tabIndex = 0;
  figure.setAttribute('role','group');
  figure.setAttribute('aria-label','Rating history. Left and right arrows step through contests.');
  let at = history.length - 1;
  function point(i, mark = true) {
    at = Math.max(0,Math.min(history.length - 1,i));
    const h = history[at];
    const delta = el('b','num ' + (h.delta < 0 ? 'bad' : 'good'),(h.delta < 0 ? '−' : '+') + Math.abs(h.delta));
    readout.replaceChildren(el('span','','Contest ' + h.contest),el('span','quiet',date(new Date(h.at * 1000))),
      el('b','num r' + bandOf(h.rating),h.rating),delta);
    for (const [node,attrs] of [[cross,{x1:x(h),x2:x(h)}],[ring,{cx:x(h),cy:y(h.rating)}]]) {
      for (const [k,v] of Object.entries(attrs)) node.setAttribute(k,v);
      node.setAttribute('visibility',mark ? 'visible' : 'hidden');
    }
  }
  point(at,false);
  root.onpointermove = e => {
    const px = e.clientX - root.getBoundingClientRect().left;
    let near = 0;
    for (let i = 1; i < history.length; i++) if (Math.abs(x(history[i]) - px) < Math.abs(x(history[near]) - px)) near = i;
    point(near);
  };
  root.onpointerleave = () => point(history.length - 1,false);
  figure.onkeydown = e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    point(at + (e.key === 'ArrowLeft' ? -1 : 1));
  };
  return figure;
}

// Solved per problem rating, one bar for every 100 points, gaps included.
export function ratingBars(byRating) {
  const counts = new Map(byRating.map(r => [r.rating,r.count]));
  const lo = byRating[0].rating, hi = byRating.at(-1).rating;
  const max = Math.max(...counts.values());
  const list = el('ol','bars');
  for (let r = lo; r <= hi; r += 100) {
    const n = counts.get(r) || 0;
    const item = el('li','r' + bandOf(r));
    item.title = plural(n,'problem') + ' rated ' + r + ' solved';
    item.setAttribute('aria-label',item.title);
    const bar = el('i');
    bar.style.height = n ? Math.max(2,n / max * 100) + '%' : '0';
    item.append(group('barTrack',el('span','num',n || ''),bar),el('small','num',r));
    list.append(item);
  }
  if (list.childElementCount > 14) list.className += ' many';
  return list;
}

// One bar, every verdict labelled beneath it in the same order.
const kinds = [['OK','Accepted'],['RUNTIME_ERROR','Runtime error'],['WRONG_ANSWER','Wrong answer'],['TIME_LIMIT_EXCEEDED','Time limit'],['COMPILATION_ERROR','Compile error'],['','Other']];
export function verdictBar(verdicts) {
  const known = new Set(kinds.map(k => k[0]));
  const rest = Object.entries(verdicts).reduce((s,[k,n]) => known.has(k) ? s : s + n,0);
  const parts = kinds.map(([key,name],i) => ({name,i,n:key ? verdicts[key] || 0 : rest})).filter(p => p.n);
  const total = parts.reduce((s,p) => s + p.n,0);
  const bar = el('div','verdictBar'), legend = el('ul','verdictLegend');
  bar.setAttribute('aria-hidden','true');
  for (const p of parts) {
    const piece = el('i','v' + p.i);
    piece.style.flexGrow = p.n;
    piece.title = p.name + ': ' + p.n.toLocaleString();
    bar.append(piece);
    const li = el('li');
    li.append(el('i','v' + p.i),el('span','',p.name),el('b','num',p.n.toLocaleString()),el('span','quiet num',Math.round(p.n / total * 100) + '%'));
    legend.append(li);
  }
  return group('verdicts',bar,legend);
}

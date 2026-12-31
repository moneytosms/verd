import {request} from './ui.js';

// The whole local archive, held in memory. Every keystroke filters here, so
// browsing never starts a process or waits for the database.
const statuses = ['unsolved','attempted','solved'];
let rows = [], byID = new Map(), words = [], revision = '', loaded = 0, pending;
const listeners = new Set();
export const onArchive = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export const archive = () => rows;
export const lookup = id => byID.get(id);
export const ready = () => loaded > 0;

function address(id, source) {
  if (source === 'cses') return 'https://cses.fi/problemset/task/' + id.slice(5) + '/';
  const m = /^(\d+)(.+)$/.exec(id);
  return m ? 'https://codeforces.com/problemset/problem/' + m[1] + '/' + m[2] : '';
}
function ingest(data) {
  const vocabulary = new Set();
  rows = data.rows.map(([id,source,name,rating,tags,status,solves,url],order) => {
    const title = name.toLowerCase();
    for (const word of title.split(/[^a-z0-9]+/)) if (word.length > 2) vocabulary.add(word);
    const topics = tags.map(i => data.tags[i]);
    return {id,source,name,rating,tags:topics,status:statuses[status] || 'unsolved',solves,order,
      url:url || address(id,source),key:id.toLowerCase(),title,hay:id.toLowerCase() + ' ' + title + ' ' + topics.join(' ').toLowerCase()};
  });
  for (const tag of data.tags) for (const word of tag.toLowerCase().split(/[^a-z0-9]+/)) if (word.length > 2) vocabulary.add(word);
  byID = new Map(rows.map(p => [p.id,p]));
  words = [...vocabulary];
}
export function loadArchive(force) {
  if (pending) return pending;
  if (!force && loaded && Date.now() - loaded < 60000) return Promise.resolve(false);
  return pending = (async () => {
    try {
      const data = await request('catalog');
      const changed = !loaded || data.revision !== revision;
      loaded = Date.now();
      if (changed) {
        revision = data.revision;
        ingest(data);
        for (const fn of listeners) fn();
      }
      return changed;
    } finally { pending = undefined; }
  })();
}
export function setStatus(id, status) {
  const p = byID.get(id);
  if (!p || p.status === status) return;
  p.status = status;
  for (const fn of listeners) fn();
}

// One edit for short words, two for long ones. Rows are only compared with
// words that exist in the archive, so a typo costs one pass over the vocabulary.
function near(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({length:b.length + 1},(_,i) => i), before;
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    let least = i;
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(prev[j] + 1,next[j-1] + 1,prev[j-1] + (a[i-1] === b[j-1] ? 0 : 1));
      if (before && a[i-1] === b[j-2] && a[i-2] === b[j-1]) next[j] = Math.min(next[j],before[j-2] + 1);
      least = Math.min(least,next[j]);
    }
    if (least > max) return false;
    before = prev; prev = next;
  }
  return prev[b.length] <= max;
}
// A typo, or the spelling a word sounds like: "graf" for "graphs".
const alike = (typed, word) => near(typed,word,typed.length > 6 ? 2 : 1) || typed.includes('f') && word.startsWith(typed.replace(/f/g,'ph'));
const levels = {easy:[1,1200],medium:[1300,1700],hard:[1800,4000]};
// What people call a topic, and what the judges call it.
const aka = {array:['data structures','two pointers','sortings'],arrays:['data structures','two pointers','sortings'],
  dynamic:['dp'],programming:['dp'],recursion:['dfs and similar','divide and conquer'],backtracking:['brute force','dfs and similar'],
  bfs:['dfs and similar','shortest paths'],heap:['data structures'],stack:['data structures'],queue:['data structures'],
  sliding:['two pointers'],window:['two pointers'],sorting:['sortings'],maths:['math'],prime:['number theory'],primes:['number theory'],
  string:['strings'],graph:['graphs'],tree:['trees'],shortest:['shortest paths']};
// "dp 1200-1500 unsolved" narrows as you would say it out loud.
function parse(query) {
  const q = {terms:[],min:0,max:0,status:'',level:null};
  for (const word of query.toLowerCase().split(/\s+/).filter(Boolean)) {
    let m;
    if (m = /^(\d{3,4})-(\d{3,4})$/.exec(word)) { q.min = +m[1]; q.max = +m[2]; }
    else if (m = /^(<=?|>=?)(\d{3,4})$/.exec(word)) q[m[1][0] === '<' ? 'max' : 'min'] = +m[2];
    else if (statuses.includes(word)) q.status = word;
    // "(Easy Version)" is a title; "easy graphs" is a wish.
    else if (levels[word] && !/\bversion\b/i.test(query)) { q.level = levels[word]; q.levelWord = word; }
    // "eazy" is a level too, unless some problem really uses the word.
    else if (word.length > 3 && !words.some(w => w.includes(word)) && (m = Object.keys(levels).find(l => near(word,l,1)))) { q.level = levels[m]; q.levelWord = m; q.fixed = true; }
    else q.terms.push(word);
  }
  return q;
}
function score(p, terms, phrase) {
  if (p.key === phrase) return 1000;
  let n = p.title === phrase ? 500 : p.title.startsWith(phrase) ? 200 : p.key.startsWith(phrase) ? 150 : p.title.includes(phrase) ? 80 : 0;
  for (const t of terms) {
    const at = p.title.indexOf(t);
    if (at === 0 || (at > 0 && p.title[at-1] === ' ')) n += 20;
    else if (at > 0) n += 8;
  }
  return n;
}
// Scores are a handful of small numbers, so bucket them: one pass instead of
// sorting thousands of hits on every keystroke. Ties keep catalog order.
function ranked(hits, terms, phrase) {
  const buckets = [];
  for (const p of hits) (buckets[score(p,terms,phrase)] ||= []).push(p);
  const out = [];
  for (let i = buckets.length - 1; i >= 0; i--) if (buckets[i]) for (const p of buckets[i]) out.push(p);
  return out;
}
// Returns {hits, corrected}. `corrected` is the spelling used when the typed
// words matched nothing.
export function search({query = '',source = '',status = '',min = 0,max = 0,tag = '',sort = ''} = {}) {
  const q = parse(query);
  const facets = p => (!source || p.source === source) && (!(status || q.status) || p.status === (status || q.status)) &&
    (!min || p.rating >= min) && (!max || (p.rating && p.rating <= max)) &&
    (!q.min || p.rating >= q.min) && (!q.max || (p.rating && p.rating <= q.max)) && (!tag || p.tags.includes(tag));
  const all = terms => rows.filter(p => terms.every(t => p.hay.includes(t) || aka[t]?.some(tag => p.tags.includes(tag))) && facets(p));
  let terms = q.terms, corrected = '';
  let hits = all(terms);
  if (q.level) hits = hits.filter(p => p.rating >= q.level[0] && p.rating <= q.level[1]);
  if (!hits.length && terms.length) {
    const close = terms.map(t => words.some(w => w.includes(t)) || t.length < 4 ? [t] : words.filter(w => alike(t,w)));
    if (close.every(c => c.length)) {
      hits = rows.filter(p => close.every(c => c.some(w => p.hay.includes(w))) && facets(p) && (!q.level || p.rating >= q.level[0] && p.rating <= q.level[1]));
      corrected = [...close.map(c => c[0]),...(q.level ? [q.levelWord] : [])].join(' ');
    }
  }
  if (q.fixed && !corrected) corrected = [...q.terms,q.levelWord].join(' ');
  const phrase = terms.join(' ');
  if (sort === 'rating') hits.sort((a,b) => (a.rating || 9999) - (b.rating || 9999) || a.order - b.order);
  else if (sort === '-rating') hits.sort((a,b) => b.rating - a.rating || a.order - b.order);
  else if (sort === 'solves') hits.sort((a,b) => b.solves - a.solves || a.order - b.order);
  else if (phrase && !corrected) hits = ranked(hits,terms,phrase);
  const level = q.level && hits.length ? q.levelWord[0].toUpperCase() + q.levelWord.slice(1) + ' here means rated ' + (q.level[1] < 4000 ? (q.level[0] > 1 ? q.level.join(' to ') : 'up to ' + q.level[1]) : q.level[0] + ' and up') + '.' : '';
  const wider = hits.length && !corrected && [...new Set(terms.flatMap(t => aka[t] || []))].filter(t => !terms.includes(t));
  return {hits,corrected:hits.length ? corrected : '',level:[level,wider?.length && 'Also includes ' + wider.join(', ').replace(/, ([^,]*)$/,' and $1') + '.'].filter(Boolean).join(' ')};
}
// Whole words that say a difficulty or a topic, so typing them can replace what the menus say.
export function names(query) {
  const q = parse(query), tags = new Set(rows.flatMap(p => p.tags));
  const known = t => aka[t] || tags.has(t) || tags.has(t + 's');
  return {level:Boolean(q.level || q.min || q.max),topic:q.terms.some(known) || tags.has(q.terms.join(' '))};
}
// Both judges. CSES is optional: without it the Codeforces list still stands.
export async function download() {
  await request('list',['--limit','1','--refresh']);
  await request('list',['--limit','1','--source','cses','--refresh']).catch(() => {});
  await loadArchive(true);
}
// A random unsolved problem, weighted to ones that many people have solved.
export function pick({min = 0,max = 0,tags = [],source = '',avoid = [],without = []} = {}) {
  const pool = rows.filter(p => p.status === 'unsolved' && ![].concat(avoid).includes(p.id) && !p.tags.some(t => without.includes(t) && !tags.includes(t)) && (!source || p.source === source) &&
    (!min || p.rating >= min) && (!max || (p.rating && p.rating <= max)) && (!tags.length || p.tags.some(t => tags.includes(t))));
  if (!pool.length) return null;
  // An interview asks what many have seen, not what few have solved.
  if (without.length) pool.sort((a,b) => b.solves - a.solves).splice(Math.max(60,pool.length >> 1));
  // Among the easiest, the ones many people have solved are the ones a beginner can read.
  if (max && max <= 1100) pool.sort((a,b) => b.solves - a.solves).splice(40);
  const draw = () => pool[Math.floor(Math.random() * pool.length)];
  const a = draw(), b = draw();
  return a.solves >= b.solves ? a : b;
}

// Statistics are cached until something can have changed them.
let stats, statsAt = 0;
export function insights(force) {
  if (force || !stats || Date.now() - statsAt > 60000) {
    statsAt = Date.now();
    stats = request('insights').catch(err => { stats = undefined; throw err; });
  }
  return stats;
}
export function forgetInsights() { stats = undefined; }

// Topics most problems share say the least, so they come first.
let seen, counts;
export function common(tag) {
  if (seen !== rows) {
    seen = rows;
    counts = new Map();
    for (const p of seen) for (const t of p.tags) counts.set(t,(counts.get(t) || 0) + 1);
  }
  return counts.get(tag) || 0;
}

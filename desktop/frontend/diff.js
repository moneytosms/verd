import {el} from './ui.js';

// Expected against actual output, token by token like the judge: spacing never
// counts. Only a window of a large output is put on screen.
const WINDOW = 16000, MARKS = 300;
const decimal = /^[-+]?(\d+\.\d*|\.\d+|\d+(\.\d*)?e[-+]?\d+)$/i;
const exact = (a,b) => a === b;
function close(a, b) {
  if (a === b) return true;
  if (!decimal.test(a) && !decimal.test(b)) return false;
  const x = Number(a), y = Number(b);
  return Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= 1e-6 * Math.max(1,Math.abs(x));
}
function scan(expected, actual, same) {
  const a = /\S+/g, b = /\S+/g, want = [], got = [];
  let first = null;
  for (;;) {
    const x = a.exec(expected), y = b.exec(actual);
    if (!x && !y) break;
    if (x && y && same(x[0],y[0])) continue;
    first ||= {want:x?.[0] ?? '',got:y?.[0] ?? '',wantAt:x ? x.index : expected.length,gotAt:y ? y.index : actual.length};
    if (x && want.length < MARKS) want.push([x.index,x[0].length]);
    if (y && got.length < MARKS) got.push([y.index,y[0].length]);
    // exec starts over once it has run out, so stop feeding a finished side.
    if (!x) a.lastIndex = expected.length;
    if (!y) b.lastIndex = actual.length;
    if ((!x || want.length >= MARKS) && (!y || got.length >= MARKS)) break;
  }
  return {want,got,first};
}
function lineAt(text, at) {
  let line = 1;
  for (let i = text.indexOf('\n'); i >= 0 && i < at; i = text.indexOf('\n',i + 1)) line++;
  return line;
}
export function compare(expected, actual) {
  let r = scan(expected,actual,close);
  // A judge that compares exactly may reject what tolerance would accept.
  if (!r.first) r = scan(expected,actual,exact);
  if (r.first) r.first.line = lineAt(actual,r.first.gotAt);
  return r;
}
const short = s => s.length > 40 ? s.slice(0,39) + '…' : s;
export function sentence(first) {
  if (!first) return 'The values match, only spacing or line breaks differ';
  if (!first.got) return 'Output line ' + first.line + ': expected ' + short(first.want) + ', but your output ended';
  if (!first.want) return 'Output line ' + first.line + ': extra ' + short(first.got);
  const says = 'Output line ' + first.line + ': expected ' + short(first.want) + ', yours is ' + short(first.got);
  // 4.0 for 4: in Python / always makes a decimal.
  return first.got === first.want + '.0' ? says + '. Dividing with / gives a decimal number; // gives a whole one' : says;
}
// A <pre> of `text` with the given [index,length] ranges marked. `missing`
// shows where output stopped short.
export function pane(text, marks = [], focus = 0, missing = false, kind = '') {
  const pre = el('pre','tp-text');
  pre.tabIndex = 0;
  const end = text.endsWith('\n') ? text.length - 1 : text.length;
  let from = 0, to = end;
  if (end > WINDOW) {
    from = Math.max(0,Math.min(focus,end) - 2000);
    const newline = text.lastIndexOf('\n',from);
    if (from && from - newline < 2000) from = newline + 1;
    to = Math.min(end,from + WINDOW);
  }
  const skipped = n => el('i','tp-skip',n.toLocaleString() + ' characters not shown. Copy has all of it.');
  if (from) pre.append(skipped(from),'\n');
  let cursor = from, first = true;
  for (const [index,length] of marks) {
    if (index < from || index >= to) continue;
    pre.append(text.slice(cursor,index));
    pre.append(el('mark',[kind,first ? 'first' : ''].filter(Boolean).join(' '),text.slice(index,Math.min(index + length,to))));
    first = false;
    cursor = Math.min(index + length,to);
  }
  pre.append(text.slice(cursor,to));
  if (to < end) pre.append('\n',skipped(end - to));
  if (missing && to === end) pre.append(' ',el('mark',first ? 'gap first' : 'gap','missing'));
  if (!pre.textContent) pre.append(el('i','tp-skip','Empty'));
  return pre;
}
// Bring the first difference into its own pane without scrolling anything else.
export function reveal(pre) {
  const mark = pre.querySelector('mark.first');
  if (!mark) return;
  pre.scrollTop = Math.max(0,mark.offsetTop - pre.clientHeight / 2);
  pre.scrollLeft = Math.max(0,mark.offsetLeft - pre.clientWidth / 2);
}

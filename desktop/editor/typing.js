import {EditorView} from '@codemirror/view';
import {Prec} from '@codemirror/state';
import {indentService, getIndentUnit} from '@codemirror/language';
import {tokens} from './caret.js';

// WebKit writes a key into the page and lets the editor read it back. Next to an
// error message under a line it also swallows the line break, so typed text goes
// straight to the editor instead. Composed text (accents, IME) still needs the page.
export const direct = EditorView.domEventHandlers({
  beforeinput(e, view) {
    if (e.inputType !== 'insertText' || !e.data || e.isComposing || view.composing || !e.cancelable || view.state.readOnly) return false;
    e.preventDefault();
    const {from,to} = view.state.selection.main;
    const insert = () => view.state.update(view.state.replaceSelection(e.data),{userEvent:'input.type',scrollIntoView:true});
    if (!view.state.facet(EditorView.inputHandler).some(h => h(view,from,to,e.data,insert))) view.dispatch(insert());
    return true;
  }
});

// The innermost open brace before `pos`, or -1; `loose` when a bracket is open in it.
function enclosing(text, pos) {
  const open = [];
  tokens.lastIndex = 0;
  for (let m; (m = tokens.exec(text)) && m.index < pos;) {
    if (m[0] === '{' || m[0] === '(' || m[0] === '[') open.push(m);
    else if (m[0] === '}' || m[0] === ')' || m[0] === ']') open.pop();
  }
  const last = open.at(-1);
  return {at:last ? last.index : -1,loose:Boolean(last && last[0] !== '{')};
}
function balanced(text) {
  let depth = 0;
  tokens.lastIndex = 0;
  for (let m; m = tokens.exec(text);) {
    if (m[0] === '{') depth++;
    else if (m[0] === '}' && --depth < 0) return false;
  }
  return !depth;
}

// People type their own closing brace out of habit. When the editor has already
// written it on the next line, step onto that one instead of adding another.
export const stepOver = Prec.high(EditorView.inputHandler.of((view, from, to, text) => {
  if (text !== '}' || from !== to || view.state.selection.ranges.length > 1) return false;
  const {doc} = view.state, line = doc.lineAt(from);
  if (line.text.trim() || line.number === doc.lines) return false;
  const next = doc.line(line.number + 1), column = next.text.search(/\S/);
  if (next.text[column] !== '}' || !balanced(doc.toString())) return false;
  view.dispatch({changes:{from:line.from,to:next.from},selection:{anchor:line.from + column + 1},scrollIntoView:true,userEvent:'input.type'});
  return true;
}));

// After a finished statement, line up with the block it is in. The grammar cannot
// know contest macros such as rep(i, n) and would drop to the left edge.
const label = /^\s*(case\b|default\s*:|public\s*:|private\s*:|protected\s*:)/;
export const steady = indentService.of((cx, pos) => {
  const {doc} = cx.state, line = doc.lineAt(pos);
  const closing = /^\s*\}/.test(cx.textAfterPos(pos));
  if (!closing) {
    const before = cx.lineAt(pos,-1);
    let done = before.from < pos ? before.text.slice(0,pos - before.from) : '';
    for (let n = line.number - 1; !done.trim() && n > 0; n--) done = doc.line(n).text;
    if (!/[;}]\s*(\/\/.*)?$/.test(done)) return undefined;
  }
  const text = doc.toString(), {at,loose} = enclosing(text,pos);
  if (at < 0 || loose) return undefined;
  const head = doc.lineAt(at);
  if (closing) return cx.lineIndent(head.from);
  for (let n = head.number + 1; n <= doc.lines && doc.line(n).from < pos; n++) {
    const first = doc.line(n);
    if (!first.text.trim()) continue;
    return label.test(first.text) || /^\s*[#}]/.test(first.text) ? undefined : cx.lineIndent(first.from);
  }
  return undefined;
});

// Someone who types their indentation by habit gets it twice: once from Enter and
// once by hand. Their count is what they meant, so it replaces ours on the first
// letter. Going deeper on purpose is what Tab is for.
const runs = new WeakMap();
// Between braces only a closing one goes back out, so fewer spaces than the block has are
// spaces counted from somewhere else, and the block's own indentation stands.
export const byHand = braced => Prec.high(EditorView.inputHandler.of((view, from, to, text) => {
  const run = runs.get(view);
  runs.delete(view);
  // With several cursors, each gets exactly what was typed.
  if (from !== to || text.length !== 1 || view.state.selection.ranges.length > 1) return false;
  const held = run?.at === from ? run.count : 0;
  if (text === ' ') { runs.set(view,{at:from + 1,count:held + 1}); return false; }
  const line = view.state.doc.lineAt(from), lead = from - line.from, unit = getIndentUnit(view.state);
  if (!held || held === lead || held % unit || /\S/.test(line.text.slice(0,lead)) || line.text.slice(0,lead).includes('\t')) return false;
  const width = braced ? Math.max(held,lead - held) : held;
  view.dispatch({changes:{from:line.from,to:from,insert:' '.repeat(width) + text},selection:{anchor:line.from + width + 1},scrollIntoView:true,userEvent:'input.type'});
  return true;
}));

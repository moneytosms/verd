// Compiler messages on their own lines. One whose line is edited fades but keeps its place
// until the next run, so the code below does not jump while you fix it.
import {RangeSet, StateEffect, StateField} from '@codemirror/state';
import {Decoration, EditorView, gutterLineClass, GutterMarker, WidgetType} from '@codemirror/view';

const replace = StateEffect.define();

class Message extends WidgetType {
  constructor(severity, text, old) { super(); this.severity = severity; this.text = text; this.old = old; }
  eq(other) { return other.old === this.old && other.severity === this.severity && other.text === this.text; }
  toDOM() {
    const node = document.createElement('div');
    node.className = 'cm-diag cm-diag-' + (this.old ? 'old' : this.severity);
    node.setAttribute('role','note');
    // Compiler output is untrusted: text only.
    node.textContent = this.text;
    return node;
  }
}
class Flag extends GutterMarker {
  constructor(severity) { super(); this.elementClass = 'cm-diag-number cm-diag-' + severity; }
}
const flags = {error:new Flag('error'),warning:new Flag('warning')};

const field = StateField.define({
  create:() => [],
  update(list, tr) {
    for (const effect of tr.effects) if (effect.is(replace)) return effect.value;
    if (!tr.docChanged || !list.length) return list;
    return list.map(d => {
      const line = tr.startState.doc.lineAt(d.from), old = d.old || Boolean(tr.changes.touchesRange(line.from,line.to));
      return {...d,old,from:tr.newDoc.lineAt(tr.changes.mapPos(d.from,-1)).from};
    }).filter(d => !d.old || tr.newDoc.lineAt(d.from).length);
  },
  provide:f => [
    EditorView.decorations.compute([f],state => {
      const ranges = [];
      for (const d of state.field(f)) {
        const line = state.doc.lineAt(d.from);
        if (!d.old) ranges.push(Decoration.line({class:'cm-diag-line cm-diag-' + d.severity}).range(line.from));
        ranges.push(Decoration.widget({widget:new Message(d.severity,d.message,d.old),block:true,side:1}).range(line.to));
      }
      return Decoration.set(ranges,true);
    }),
    gutterLineClass.compute([f],state => RangeSet.of(
      state.field(f).filter(d => !d.old).map(d => flags[d.severity].range(d.from)),true))
  ]
});
export const diagnostics = field;

// items: [{line, column, severity, message}]. Returns the effect and first error.
export function mark(state, items) {
  const byLine = new Map();
  for (const item of items) {
    if (!(item.line >= 1) || item.line > state.doc.lines) continue;
    const severity = item.severity === 'warning' ? 'warning' : 'error';
    const at = byLine.get(item.line);
    // Every test reports the same broken line; once is enough.
    if (at?.message.split('\n').includes(String(item.message))) continue;
    if (!at) byLine.set(item.line,{from:state.doc.line(item.line).from,severity,message:String(item.message),column:item.column});
    else {
      if (at.message.length < 600) at.message += '\n' + item.message;
      if (severity === 'error') at.severity = severity;
    }
  }
  const list = [...byLine.values()].sort((a,b) => a.from - b.from);
  return {effect:replace.of(list),first:list.find(d => d.severity === 'error') || list[0]};
}

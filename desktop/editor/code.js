import {Compartment, EditorState} from '@codemirror/state';
import {
  EditorView, keymap, lineNumbers, drawSelection, highlightActiveLine, highlightActiveLineGutter
} from '@codemirror/view';
import {defaultKeymap, history, historyKeymap, indentWithTab} from '@codemirror/commands';
import {searchKeymap, highlightSelectionMatches} from '@codemirror/search';
import {
  bracketMatching, HighlightStyle, indentUnit, StreamLanguage, syntaxHighlighting
} from '@codemirror/language';
import {tags as t} from '@lezer/highlight';
import {c, cpp, java, csharp, kotlin} from '@codemirror/legacy-modes/mode/clike';
import {python} from '@codemirror/legacy-modes/mode/python';
import {rust} from '@codemirror/legacy-modes/mode/rust';
import {go} from '@codemirror/legacy-modes/mode/go';
import {javascript, typescript} from '@codemirror/legacy-modes/mode/javascript';

const languages = {c,cpp,cc:cpp,cxx:cpp,py:python,java,cs:csharp,kt:kotlin,rs:rust,go,js:javascript,ts:typescript};
const colors = HighlightStyle.define([
  {tag:[t.keyword,t.modifier,t.controlKeyword], color:'var(--blue)'},
  {tag:[t.string,t.character,t.regexp,t.number,t.bool], color:'var(--warm)'},
  {tag:[t.function(t.variableName),t.typeName,t.className,t.meta], color:'var(--type,var(--accent))'},
  {tag:t.comment, color:'var(--quiet)',fontStyle:'italic'}
]);

export function createView(parent,{source,path,onChange,onSave,onPosition,line=1}) {
  const mode = new Compartment();
  const intel = new Compartment();
  const language = languages[path.split('.').pop()];
  const doc = source.replace(/\r\n?/g,'\n');
  const state = EditorState.create({doc,extensions:[
    mode.of([]), intel.of([]), lineNumbers(), highlightActiveLineGutter(), highlightActiveLine(),
    history(), drawSelection(), highlightSelectionMatches(), bracketMatching(),
    indentUnit.of('    '),EditorState.tabSize.of(4),
    language ? StreamLanguage.define(language) : [], syntaxHighlighting(colors),
    keymap.of([...defaultKeymap,...historyKeymap,...searchKeymap,indentWithTab]),
    EditorView.contentAttributes.of({
      'aria-label':'Solution source. Escape then Tab moves focus out of the editor.',
      'aria-multiline':'true', spellcheck:'false', autocapitalize:'off', autocorrect:'off'
    }),
    EditorView.updateListener.of(u=>{
      if (u.docChanged) onChange(u.state.doc);
      if (u.docChanged || u.selectionSet) position(u.state);
    })
  ]});
  function position(state) {
    if (!onPosition) return;
    const at = state.selection.main.head;
    const row = state.doc.lineAt(at);
    onPosition(row.number,at-row.from+1);
  }
  const view = new EditorView({parent,state});
  position(state);
  if (line>1 && line<=state.doc.lines) {
    const anchor = state.doc.line(line).to;
    view.dispatch({selection:{anchor},scrollIntoView:true});
  }
  let toggle=0, generation=0, session;
  return {
    doc:()=>view.state.doc,
    focus:()=>view.focus(),
    async vim(enabled){
      const seq=++toggle;
      const extensions = enabled ? (await import('./vim.js')).bindings(view,onSave) : [];
      if (seq===toggle) view.dispatch({effects:mode.reconfigure(extensions)});
    },
    async intelligence(options){
      const id=++generation;
      session?.disconnect();
      session=undefined;
      view.dispatch({effects:intel.reconfigure([])});
      if (!['manual','auto'].includes(options.mode)) return;
      const {connect}=await import('./intelligence.js');
      if (id!==generation) return;
      session=connect(view,options);
      view.dispatch({effects:intel.reconfigure(session.extensions)});
    },
    command(name){return session?.command(name);},
    destroy(){++toggle;++generation;session?.disconnect();view.destroy();}
  };
}

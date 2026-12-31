import {Compartment, EditorState} from '@codemirror/state';
import {
  EditorView, keymap, lineNumbers, drawSelection, highlightActiveLine, highlightActiveLineGutter
} from '@codemirror/view';
import {defaultKeymap, undo, history, historyField, historyKeymap, indentWithTab} from '@codemirror/commands';
import {searchKeymap, highlightSelectionMatches, openSearchPanel, closeSearchPanel, searchPanelOpen} from '@codemirror/search';
import {closeBrackets, closeBracketsKeymap} from '@codemirror/autocomplete';
import {
  bracketMatching, HighlightStyle, indentOnInput, indentUnit, StreamLanguage, syntaxHighlighting
} from '@codemirror/language';
import {tags as t} from '@lezer/highlight';
import {c, csharp, kotlin} from '@codemirror/legacy-modes/mode/clike';
import {typescript} from '@codemirror/legacy-modes/mode/javascript';
import {entryPoint} from './caret.js';
import {direct, stepOver, steady, byHand} from './typing.js';
import {finder, openReplace} from './find.js';
import {diagnostics, mark} from './diagnostics.js';

const braces = new Set(['c','cpp','cc','cxx','h','hpp','java','cs','js','ts','kt','rs','go']);
// Real grammars load per language. The rest use the small stream modes.
const cpp = () => import('./grammars/cpp.js');
const grammars = {
  c:cpp, cpp, cc:cpp, cxx:cpp, h:cpp, hpp:cpp,
  py:() => import('./grammars/python.js'), java:() => import('./grammars/java.js'),
  rs:() => import('./grammars/rust.js'), go:() => import('./grammars/go.js'),
  js:() => import('./grammars/javascript.js')
};
// Shown if a grammar chunk cannot load, and for languages without one.
const modes = {c,cs:csharp,kt:kotlin,ts:typescript};
const color = (tag,name,extra) => ({tag,color:'var(--syn-' + name + ')',...extra});
const colors = HighlightStyle.define([
  color([t.keyword,t.modifier,t.controlKeyword,t.definitionKeyword,t.moduleKeyword,t.operatorKeyword,t.self],'kw'),
  color([t.typeName,t.className,t.namespace,t.standard(t.typeName)],'type'),
  color([t.function(t.variableName),t.function(t.propertyName),t.function(t.definition(t.variableName)),t.macroName,t.standard(t.variableName)],'fn'),
  color([t.string,t.character,t.special(t.string),t.regexp,t.escape],'str'),
  color([t.number,t.bool,t.null,t.atom],'num'),
  color([t.meta,t.processingInstruction,t.annotation],'meta'),
  color(t.comment,'com',{fontStyle:'var(--comment-style,italic)'}),
  color([t.operator,t.definitionOperator,t.compareOperator,t.arithmeticOperator,t.logicOperator,t.updateOperator],'op'),
  {tag:[t.punctuation,t.separator,t.bracket],color:'var(--quiet)'},
  {tag:[t.variableName,t.propertyName],color:'var(--ink)'}
]);

// Everything the editor options popover can change without rebuilding the view.
function appearance({wrap,relative,brackets=true,indent='4'}) {
  const tab = indent === 'tab';
  return [
    lineNumbers(relative ? {formatNumber:(n,state)=>{
      if (n>state.doc.lines) return String(n);
      const here=state.doc.lineAt(state.selection.main.head).number;
      return String(n===here ? n : Math.abs(n-here));
    }} : {}),
    wrap ? EditorView.lineWrapping : [], brackets ? [closeBrackets(),stepOver] : [],
    indentUnit.of(tab ? '\t' : ' '.repeat(Number(indent))), EditorState.tabSize.of(tab ? 4 : Number(indent))
  ];
}

// The current line's background would paint over the selection drawn behind it.
const selecting=EditorView.editorAttributes.compute(['selection'],state=>
  state.selection.ranges.some(r=>!r.empty) ? {class:'cm-selecting'} : {});
export function createView(parent,{source,path,onChange,onSave,onPosition,onRun,onReview,onQuit,onMap,onMode,look={},line=1,left}) {
  const looks = new Compartment();
  const mode = new Compartment();
  const intel = new Compartment();
  const syntax = new Compartment();
  const extension = path.split('.').pop();
  const legacy = () => modes[extension] ? StreamLanguage.define(modes[extension]) : [];
  const doc = source.replace(/\r\n?/g,'\n');
  const extensions = [
    mode.of([]), intel.of([]), looks.of(appearance(look)), finder, highlightActiveLineGutter(), highlightActiveLine(),
    direct, byHand(braces.has(extension)), braces.has(extension) ? steady : [],
    // Room for a long session; Vim counts these steps.
    history({minDepth:5000}), drawSelection(), selecting, highlightSelectionMatches({minSelectionLength:2}), bracketMatching(), indentOnInput(),
    syntax.of(grammars[extension] ? [] : legacy()), syntaxHighlighting(colors), diagnostics,
    // Before the defaults, which spend Escape on clearing the selection first.
    keymap.of([{key:'Escape',run:closeSearchPanel},...closeBracketsKeymap,...defaultKeymap,...historyKeymap,...searchKeymap,indentWithTab,{key:'Mod-h',mac:'Mod-Alt-f',run:v=>{openReplace(v);return true;}}]),
    EditorView.contentAttributes.of({
      'aria-label':'Solution source. Escape then Tab moves focus out of the editor.',
      'aria-multiline':'true', spellcheck:'false', autocapitalize:'off', autocorrect:'off'
    }),
    EditorView.updateListener.of(u=>{
      if (u.docChanged) onChange(u.state.doc);
      if (u.docChanged || u.selectionSet) {
        position(u.state);
        // After a long line the view can rest a few columns in, hiding the start of every other line.
        const box = u.view.scrollDOM, {head} = u.state.selection.main;
        if (box.scrollLeft && (head - u.state.doc.lineAt(head).from + 8) * u.view.defaultCharacterWidth < box.clientWidth - 60) requestAnimationFrame(() => box.scrollLeft = 0);
      }
    })
  ];
  // Shown again after another page, WebKit reports a selection at the top of the file that nobody
  // made. Just after focus, without a key or a click, the caret stays where it was.
  let arrived=-1e9;
  extensions.push(EditorState.transactionFilter.of(tr=>tr.isUserEvent('select') && !tr.docChanged && performance.now()-arrived<300 ? [] : tr));
  // Back on a file left a moment ago: same caret, same undo, unless it changed since.
  const back = left?.state.doc === doc;
  let state = back ? EditorState.fromJSON(left.state,{extensions},{history:historyField}) : EditorState.create({doc,extensions});
  // The caret comes back, a selection does not: Vim would reopen in normal mode with text still
  // selected, and the next motion and paste would replace it.
  const {anchor:from,head} = state.selection.main;
  if (state.selection.ranges.length > 1 || from !== head) state = state.update({selection:{anchor:head > from ? head - 1 : head}}).state;
  function position(state) {
    if (!onPosition) return;
    const at = state.selection.main.head;
    const row = state.doc.lineAt(at);
    onPosition(row.number,at-row.from+1);
  }
  const view = new EditorView({parent,state});
  for (const act of ['keydown','pointerdown','mousedown']) view.dom.addEventListener(act,()=>{ arrived=-1e9; },true);
  let dead = false;
  grammars[extension]?.().then(
    ({grammar}) => { if (!dead) view.dispatch({effects:syntax.reconfigure(grammar())}); },
    () => { if (!dead) view.dispatch({effects:syntax.reconfigure(legacy())}); });
  const anchor = line>1 && line<=state.doc.lines ? state.doc.line(line).to : entryPoint(doc,extension === 'py');
  if (back && !(line>1)) requestAnimationFrame(() => { if (!dead) view.scrollDOM.scrollTop = left.top; });
  else if (anchor >= 0) view.dispatch({selection:{anchor},effects:EditorView.scrollIntoView(anchor,{y:'center'})});
  position(view.state);
  const steps = back && left.steps || []; // Vim's own undo steps
  // When the results open below, the line being edited stays in sight.
  let tall=0;
  const fits=new ResizeObserver(([entry])=>{
    const was=tall, scroll=view.scrollDOM;
    tall=entry.contentRect.height;
    if (dead || !was || tall>=was-20) return;
    const at=view.lineBlockAt(view.state.selection.main.head);
    if (at.top>=scroll.scrollTop && at.top<scroll.scrollTop+was && at.bottom>scroll.scrollTop+tall-16)
      view.dispatch({effects:EditorView.scrollIntoView(view.state.selection.main.head,{y:'end',yMargin:24})});
  });
  fits.observe(view.scrollDOM);
  // WebKit takes the caret away when a scroll bar is clicked; the next key would be a shortcut.
  view.contentDOM.addEventListener('blur',()=>setTimeout(()=>{
    if (!dead && document.hasFocus() && [document.body,view.scrollDOM].includes(document.activeElement) && view.scrollDOM.matches(':hover')) view.focus();
  }));
  let toggle=0, generation=0, session, keys, maps=[];
  return {
    doc:()=>view.state.doc,
    focus:()=>{ arrived=performance.now(); view.focus(); },
    look(next){view.dispatch({effects:looks.reconfigure(appearance(next))});view.requestMeasure();},
    undo(){undo(view);},
    leave:()=>({state:view.state.toJSON({history:historyField}),top:view.scrollDOM.scrollTop,steps,vim:keys ? keys.remember(view) : left?.vim}),
    type(text){view.dispatch(view.state.replaceSelection(text),{userEvent:'input.type',scrollIntoView:true});},
    find(){
      if (searchPanelOpen(view.state)) { closeSearchPanel(view); view.focus(); }
      else openReplace(view,false); // The button promises replace; Ctrl+F stays one row.
    },
    // Compiler messages; brings the first error into view.
    diagnostics(items){
      const {effect,first}=mark(view.state,items || []);
      view.dispatch({effects:first ? [effect,EditorView.scrollIntoView(first.from,{y:'center'})] : effect});
    },
    goto(number,column=1){
      if (!(number>=1) || number>view.state.doc.lines) return;
      const row=view.state.doc.line(number);
      const at=Math.min(row.to,row.from+Math.max(0,column-1));
      view.dispatch({selection:{anchor:at},effects:EditorView.scrollIntoView(at,{y:'center'})});
      view.focus();
    },
    remap(next){maps=next;keys?.remap(maps);},
    async vim(enabled){
      const seq=++toggle;
      const loaded = enabled && await import('./vim.js');
      if (seq!==toggle) return;
      keys=loaded;
      keys?.remap?.(maps);
      view.dispatch({effects:mode.reconfigure(keys ? keys.bindings(view,{save:onSave,run:onRun,submit:onReview,quit:onQuit,map:onMap},steps) : [])});
      if (keys) {
        if (left?.vim) keys.recall(view,back ? left.vim : {registers:left.vim.registers});
        keys.watch(view,onMode || (() => {}));
      }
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
    destroy(){dead=true;fits.disconnect();++toggle;++generation;session?.disconnect();view.destroy();}
  };
}

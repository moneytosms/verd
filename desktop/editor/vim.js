import {vim, CodeMirror, Vim, getCM} from '@replit/codemirror-vim';
import {EditorView} from '@codemirror/view';
import {Prec, Transaction} from '@codemirror/state';
import {undoDepth} from '@codemirror/commands';
// Vim's own patterns: \<word\>, \(group\), \+.
Vim.setOption('pcre',false);
// Commands are global to the Vim package, so each looks up the view it ran in.
const actions=new WeakMap();
const call=name=>cm=>actions.get(cm.cm6)?.[name]?.();
// Matches are highlighted already; a line of translated pattern only looks like an error.
const notify=CodeMirror.prototype.openNotification;
CodeMirror.prototype.openNotification=function(node,options){
  return /^Found \d+ match/.test(node?.textContent || '') ? () => {} : notify.call(this,node,options);
};
CodeMirror.commands.save = call('save');
Vim.defineEx('run','ru',call('run'));
Vim.defineEx('test','te',call('run'));
// There is no window to close, so :q offers the way out people want: no Vim.
Vim.defineEx('quit','q',call('quit'));
Vim.defineEx('wquit','wq',cm=>{call('save')(cm);call('quit')(cm);});
Vim.defineEx('submit','sub',call('submit'));
export function bindings(view,handlers,steps) {
  actions.set(view,handlers);
  spans.set(view,{steps,base:undoDepth(view.state)});
  return [vim(),guard,settle];
}
// In Vim one command is one undo: "ciw", the new word and all. The history splits it
// by time and cursor, so remember where each command began and undo back to there.
const spans=new WeakMap();
const settle=EditorView.updateListener.of(u=>{
  const own=spans.get(u.view);
  if (!own || !u.docChanged || own.moving) return;
  const depth=undoDepth(u.state), cm=getCM(u.view);
  // A new edit after undoing replaces what could be redone.
  for (let i=own.steps.length-1;i>=0;i--) if (own.steps[i].top>depth) own.steps.splice(i,1);
  if (u.transactions.some(tr=>/^(undo|redo)$/.test(tr.annotation(Transaction.userEvent)))) own.base=depth;
  else if (!cm?.state.vim?.insertMode && !cm?.curOp?.isVimOp) own.base=depth;
});
function finish(view) {
  const own=spans.get(view), depth=undoDepth(view.state);
  if (!own) return;
  if (depth-own.base>1) own.steps.push({base:own.base,top:depth});
  own.base=depth;
}
for (const [name,from,to] of [['undo','top','base'],['redo','base','top']]) {
  const once=CodeMirror.commands[name];
  CodeMirror.commands[name]=cm=>{
    const view=cm.cm6, own=spans.get(view), at=undoDepth(view.state);
    const step=own?.steps.find(s=>s[from]===at);
    if (own) own.moving=true;
    once(cm);
    for (let left=5000;step && undoDepth(view.state)!==step[to] && left--;) once(cm);
    if (own) { own.moving=false; own.base=undoDepth(view.state); }
  };
}
// Outside insert mode nothing typed is ever text. When focus moved by some other
// road the package can miss the key press and the browser would write it into the
// file, so hand a single character to Vim as the command it is and drop the rest.
const guard=Prec.highest(EditorView.inputHandler.of((view,from,to,text)=>{
  const cm=getCM(view), state=cm?.state.vim;
  if (!state || state.insertMode || cm.curOp?.isVimOp || cm.state.vimPlugin?.useNextTextInput) return false;
  if (text.length===1 && text>=' ') Vim.handleKey(cm,text,'user');
  return true;
}));
// Reports the mode, and the keys of a command still being typed.
export function watch(view,report) {
  const cm=getCM(view);
  if (!cm) return;
  let mode='normal';
  const tell=()=>report(mode,mode==='normal' && !/^[:/?]/.test(cm.state.vim?.status || '') ? cm.state.vim?.status : '');
  cm.on('vim-mode-change',e=>{
    if (mode==='insert' && e.mode!=='insert') finish(view);
    mode=e.mode;
    tell();
  });
  cm.on('vim-command-done',()=>{ if (!cm.state.vim?.insertMode) finish(view); });
  // The package updates its pending keys after these events.
  for (const event of ['vim-keypress','vim-command-done']) cm.on(event,()=>queueMicrotask(tell));
  tell();
}

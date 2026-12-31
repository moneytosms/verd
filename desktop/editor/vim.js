import {vim, CodeMirror, Vim, getCM} from '@replit/codemirror-vim';
import {EditorView} from '@codemirror/view';
import {Prec} from '@codemirror/state';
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
export function bindings(view,handlers) {
  actions.set(view,handlers);
  return [vim(),guard];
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
  cm.on('vim-mode-change',e=>{mode=e.mode;tell();});
  // The package updates its pending keys after these events.
  for (const event of ['vim-keypress','vim-command-done']) cm.on(event,()=>queueMicrotask(tell));
  tell();
}

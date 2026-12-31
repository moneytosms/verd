import {vim, CodeMirror, Vim, getCM} from '@replit/codemirror-vim';
// Commands are global to the Vim package, so each looks up the view it ran in.
const actions=new WeakMap();
const call=name=>cm=>actions.get(cm.cm6)?.[name]?.();
CodeMirror.commands.save = call('save');
Vim.defineEx('run','ru',call('run'));
Vim.defineEx('test','te',call('run'));
// There is no window to close, so :q offers the way out people want: no Vim.
Vim.defineEx('quit','q',call('quit'));
Vim.defineEx('wquit','wq',cm=>{call('save')(cm);call('quit')(cm);});
Vim.defineEx('submit','sub',call('submit'));
export function bindings(view,handlers) {
  actions.set(view,handlers);
  return vim();
}
// Reports the mode, and the keys of a command still being typed.
export function watch(view,report) {
  const cm=getCM(view);
  if (!cm) return;
  let mode='normal';
  const tell=()=>report(mode,mode==='normal' ? cm.state.vim?.status : '');
  cm.on('vim-mode-change',e=>{mode=e.mode;tell();});
  // The package updates its pending keys after these events.
  for (const event of ['vim-keypress','vim-command-done']) cm.on(event,()=>queueMicrotask(tell));
  tell();
}

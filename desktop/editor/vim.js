import {vim, CodeMirror, Vim, getCM} from '@replit/codemirror-vim';
import {EditorView} from '@codemirror/view';
import {EditorState, Prec, Transaction} from '@codemirror/state';
import {undoDepth,redoDepth} from '@codemirror/commands';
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
// There is no window to close: :q leaves the problem. The host guards unsaved text.
Vim.defineEx('quit','q',call('quit'));
// Leaving waits for the file; a save that fails keeps you here.
const saveQuit=cm=>{const own=actions.get(cm.cm6);Promise.resolve(own?.save?.()).then(ok=>ok && own.quit?.());};
Vim.defineEx('wquit','wq',saveQuit);
Vim.defineEx('xit','x',saveQuit);
Vim.defineAction('saveQuit',saveQuit);
Vim.mapCommand('ZZ','action','saveQuit',{},{context:'normal'});
Vim.defineEx('submit','sub',call('submit'));
// Tab is Ctrl+I, a jump, and never indents outside insert mode.
for (const ctx of ['normal','visual']) {
  Vim.map('<Tab>','<C-i>',ctx);
  Vim.mapCommand('<S-Tab>','idle',undefined,undefined,{context:ctx});
}
// Ctrl+W h, j, k, l and w move between the statement, the code and the tests.
Vim.defineAction('pane',(cm,{to})=>cm.cm6.dom.dispatchEvent(new CustomEvent('verd:pane',{detail:to,bubbles:true})));
for (const to of 'hjklw') for (const keys of [to,'<C-'+to+'>']) Vim.mapCommand('<C-w>'+keys,'action','pane',{to},{context:'normal'});
// :imap and its family belong in your vimrc, so they are still there tomorrow.
for (const [name,short] of Object.entries({map:'map',nmap:'nm',imap:'im',vmap:'vm',noremap:'no',nnoremap:'nn',inoremap:'ino',vnoremap:'vn',unmap:'unm'}))
  Vim.defineEx(name,short,(cm,params)=>actions.get(cm.cm6)?.map?.(name+' '+(params.argString || '').trim()));
// Time to finish a mapping such as jk; the package's 200 ms is too quick for most.
Vim.setOption('insertModeEscKeysTimeout',1000);
// The user's own mappings. Only ours are taken back, so built-in commands stay.
let mine=[];
export function remap(maps) {
  for (const {lhs,ctx} of mine.reverse()) Vim.unmap(lhs,ctx);
  mine=maps.filter(({lhs,rhs,ctx,noremap})=>{
    try { Vim[noremap?'noremap':'map'](lhs,rhs,ctx); return true; } catch { return false; }
  });
}
// Space and comma are commands themselves, and the package runs a command before
// waiting for more. When they start one of your mappings, wait instead.
const findKey=Vim.findKey;
Vim.findKey=function(cm,key,origin) {
  const state=cm.state.vim;
  if (origin!=='mapping' && state && !state.insertMode && !state.expectLiteralNext && key!=='<Esc>') {
    const keys=(state.inputState.keyBuffer.join('')+key).replace(/^[1-9]\d*/,'');
    const ctx=state.visualMode?'visual':'normal';
    if (/^(<Space>|,|\\)/.test(keys) && mine.some(m=>(!m.ctx || m.ctx===ctx && !state.inputState.operator) && m.lhs!==keys && m.lhs.startsWith(keys))) {
      state.inputState.keyBuffer.push(key);
      return ()=>true;
    }
  }
  return findKey.call(this,cm,key,origin);
};
export function bindings(view,handlers,steps) {
  actions.set(view,handlers);
  spans.set(view,{steps,base:undoDepth(view.state)});
  // Visual block is one range per line.
  return [vim(),EditorState.allowMultipleSelections.of(true),guard,settle,stay];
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
// A mark goes only with its whole line, as in Vim. The package drops it with the character it
// stood on, so changing or undoing one word lost it.
const stay=EditorView.updateListener.of(u=>{
  const own=getCM(u.view)?.state.vim?.marks;
  if (!own || !u.docChanged) return;
  for (const [name,mark] of Object.entries(own)) {
    if (!/^[a-z]$/.test(name)) continue;
    if (mark.offset!=null || mark.stood==null) { mark.stood=mark.offset; continue; }
    const line=u.startState.doc.lineAt(mark.stood);
    let gone=false;
    u.changes.iterChangedRanges((from,to)=>{ gone=gone || from<=line.from && to>line.to || from<line.from && to>=line.to; });
    mark.stood=mark.offset=gone ? null : u.changes.mapPos(mark.stood,-1);
  }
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
    const more=redoDepth(view.state)>0;
    if (own) own.moving=true;
    once(cm);
    for (let left=5000;step && undoDepth(view.state)!==step[to] && left--;) once(cm);
    // A change that came to nothing is forgotten by a redo: the steps move down with it.
    const top=step ? step.top : at+1, short=top-undoDepth(view.state);
    if (own && name==='redo' && more && short>0) {
      for (const s of own.steps) if (s!==step && s.base>=top) { s.base-=short; s.top-=short; }
      if (step) step.top-=short;
    }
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
// Marks belong to a file and registers to you, as in your own Vim.
export function remember(view) {
  const marks={}, registers={}, all=Vim.getRegisterController().registers;
  for (const [name,mark] of Object.entries(getCM(view)?.state.vim?.marks || {})) {
    const at=/^[a-z]$/.test(name) && mark.find();
    if (at) marks[name]=[at.line,at.ch];
  }
  for (const name in all) {
    const r=all[name], text=r.toString();
    if (/^["0-9a-z]$/.test(name) && text && text.length<20000) registers[name]=[text,r.linewise,r.blockwise,...macro(r)];
  }
  return {marks,registers};
}
export function recall(view,{marks={},registers={}}) {
  const cm=getCM(view), vim=cm?.state.vim, all=Vim.getRegisterController();
  if (vim) for (const [name,[line,ch]] of Object.entries(marks)) { const mark=vim.marks[name]=cm.setBookmark({line:Math.min(line,cm.lastLine()),ch}); mark.stood=mark.offset; }
  for (const [name,r] of Object.entries(registers)) {
    const to=all.getRegister(name), [text,linewise,blockwise,keys,typed,searches]=r;
    if (to.toString()) continue;
    to.setText(text,linewise,blockwise);
    if (!keys) continue;
    to.keyBuffer=keys;
    to.searchQueries=searches;
    to.insertModeChanges=typed.map(list=>({changes:list.map(c=>c?.key ? new Vim.InsertModeKey(c.key,{}) : c)}));
  }
}
// A recorded macro keeps what was typed in insert mode apart from its commands.
function macro(r) {
  if (!r.insertModeChanges.length && !r.searchQueries.length) return [];
  return [r.keyBuffer,r.insertModeChanges.map(({changes})=>changes.map(c=>c instanceof Vim.InsertModeKey ? {key:c.keyName} : c)),r.searchQueries];
}
// Reports the mode, and the keys of a command still being typed.
export function watch(view,report) {
  const cm=getCM(view);
  if (!cm) return;
  // Normal mode stands on a character, not after the last one.
  const at=cm.getCursor(), width=cm.getLine(at.line).length;
  if (at.ch && at.ch>=width) cm.setCursor(at.line,width-1);
  let mode='normal', kind;
  const tell=()=>report(mode,mode==='normal' && !/^[:/?]/.test(cm.state.vim?.status || '') ? cm.state.vim?.status : '',kind);
  cm.on('vim-mode-change',e=>{
    if (mode==='insert' && e.mode!=='insert') finish(view);
    mode=e.mode;
    kind=e.subMode;
    tell();
  });
  cm.on('vim-command-done',()=>{ if (!cm.state.vim?.insertMode) finish(view); });
  // The package updates its pending keys after these events.
  for (const event of ['vim-keypress','vim-command-done']) cm.on(event,()=>queueMicrotask(tell));
  tell();
}

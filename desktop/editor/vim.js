import {vim, CodeMirror} from '@replit/codemirror-vim';
const saves=new WeakMap();
CodeMirror.commands.save = cm=>saves.get(cm.cm6)?.();
export function bindings(view,save) {
  saves.set(view,save);
  return vim({status:true});
}

import {EditorView,hoverTooltip,keymap} from '@codemirror/view';
import {autocompletion,startCompletion} from '@codemirror/autocomplete';

// Each reply needs a matching editor snapshot and a matching request token.
let seq=0;
export function connect(view,{request,path,mode,report}) {
  const auto=mode==='auto';
  let current,timer,stopped=false,unavailable=false;
  function cancel(){
    clearTimeout(timer);
    if (current) {
      request('intelligence',[path,'cancel',current]).catch(()=>{});
      current=undefined;
    }
  }
  async function ask(method,at,explicit) {
    if (stopped || (!explicit && unavailable)) return;
    cancel();
    const token=String(++seq), doc=view.state.doc;
    if (doc.length>262144) { report('Code intelligence supports solutions up to 256 KiB.');return; }
    const line=doc.lineAt(at);
    current=token;
    if (explicit) report('Checking…');
    try {
      const reply=await request('intelligence',[path,method,doc.toString(),String(line.number-1),String(at-line.from),token]);
      if (current!==token || doc!==view.state.doc) return;
      unavailable=false;
      if (explicit) report('');
      return reply;
    } catch(err) {
      if (current===token) {
        unavailable=true; // Only explicit commands retry an unavailable server.
        report(err.message || 'Code intelligence unavailable.');
      }
    } finally {
      if (current===token) current=undefined;
    }
  }
  async function complete(context) {
    const word=context.matchBefore(/[\w$]+/);
    if (!context.explicit && (!word || word.text.length<2) && !context.matchBefore(/(\.|->|::)$/)) return null;
    const response=await ask('completion',context.pos,context.explicit);
    if (context.aborted || !response) return null;
    if (!response.options?.length) {
      if (context.explicit) report('No completions here.');
      return null;
    }
    return {from:word?.from??context.pos,options:response.options,filter:false};
  }
  async function help(kind,explicit=true) {
    const result=await ask(kind,view.state.selection.main.head,explicit);
    if (!result) return;
    if (kind==='definition' && result.name) {
      if (!result.local) return report(result.name+' · line '+(result.line+1)+' (outside this file)');
      if (result.line>=view.state.doc.lines) return;
      const line=view.state.doc.line(result.line+1);
      view.dispatch({selection:{anchor:Math.min(line.to,line.from+result.column)},scrollIntoView:true});
      view.focus();
      return;
    }
    if (result.text || explicit) report(result.text || 'No information here.');
  }
  function command(name) {
    view.focus();
    if (name==='completion') startCompletion(view);
    else help(name);
    return true;
  }
  const extensions=[
    autocompletion({override:[complete],activateOnTyping:auto,activateOnTypingDelay:220,maxRenderedOptions:12}),
    keymap.of([
      {key:'F12',run:()=>command('definition')},
      {key:'Shift-F1',run:()=>command('hover')},
      {key:'Ctrl-Shift-Space',run:()=>command('signatureHelp')}
    ]),
    EditorView.updateListener.of(update=>{
      if (!(update.docChanged||update.selectionSet)) return;
      cancel();
      if (!unavailable) report('');
      const {state}=update;
      if (!auto||!update.docChanged||!update.view.hasFocus) return;
      const head=state.selection.main.head;
      if (head && /[(,]/.test(state.doc.sliceString(head-1,head))) {
        timer=setTimeout(()=>help('signatureHelp',false),250);
      }
    })
  ];
  if (auto) extensions.push(hoverTooltip(async(v,pos)=>{
    if (current || unavailable) return null;
    const word=v.state.wordAt(pos);
    if (!word) return null;
    const result=await ask('hover',word.from,false);
    if (!result?.text) return null;
    return {pos:word.from,end:word.to,above:true,create(){
      const dom=document.createElement('div');
      dom.className='ve-docs';
      dom.textContent=result.text;
      return {dom};
    }};
  },{hoverTime:450}));
  return {
    extensions,command,
    disconnect(){
      stopped=true;
      cancel();
      request('intelligence',[path,'stop']).catch(()=>{});
      report('');
    }
  };
}

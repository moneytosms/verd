// Find and replace, in one compact bar instead of CodeMirror's stock form.
import {
  search, SearchQuery, setSearchQuery, getSearchQuery, findNext, findPrevious, replaceNext, replaceAll, closeSearchPanel, openSearchPanel
} from '@codemirror/search';

// Cmd+H hides a Mac window, so replace uses Cmd+Option+F there.
const mac=/Mac/.test(navigator.platform);
const LIMIT=1000;
let replacing=false; // Kept while the window is open.
const replacers=new WeakMap();
export function openReplace(view,focus=true){ openSearchPanel(view); replacers.get(view)?.(focus); }
function make(tag,attrs={},...children){
  const node=document.createElement(tag);
  for (const [k,v] of Object.entries(attrs)) if (k in node) node[k]=v; else node.setAttribute(k,v);
  node.append(...children);
  return node;
}
function panel(view){
  const start=getSearchQuery(view.state);
  const input=(label,value,main)=>make('input',{type:'text',placeholder:label,'aria-label':label,value,spellcheck:false,autocomplete:'off',...(main?{'main-field':'true'}:{})});
  const what=input('Find',start.search,true), swap=input('Replace with',start.replace);
  const count=make('output',{className:'cm-find-count','aria-live':'polite'});
  const flag=(text,label,on)=>{
    const b=make('button',{type:'button',title:label,'aria-label':label,'aria-pressed':String(on),className:'cm-find-flag'},text);
    b.onclick=()=>{b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));commit();};
    return b;
  };
  const matchCase=flag('Aa','Match case',start.caseSensitive), word=flag('ab','Whole word',start.wholeWord), regex=flag('.*','Regular expression',start.regexp);
  const on=b=>b.getAttribute('aria-pressed')==='true';
  const act=(text,label,run)=>{const b=make('button',{type:'button',title:label,'aria-label':label},text);b.onclick=()=>{run(view);tell();};return b;};
  function commit(){
    const query=new SearchQuery({search:what.value,replace:swap.value,caseSensitive:on(matchCase),wholeWord:on(word),regexp:on(regex)});
    if (!query.eq(getSearchQuery(view.state))) view.dispatch({effects:setSearchQuery.of(query)});
    tell();
  }
  // "2 of 7". Counting stops at a limit, so a one-letter search in a huge file stays instant.
  function tell(){
    const query=getSearchQuery(view.state);
    dom.classList.remove('cm-find-none');
    if (!query.search) { count.textContent=''; return 0; }
    if (!query.valid) { count.textContent='Bad pattern'; dom.classList.add('cm-find-none'); return 0; }
    const {from,to}=view.state.selection.main, cursor=query.getCursor(view.state);
    let total=0,here=0;
    for (let m=cursor.next();!m.done && total<LIMIT;m=cursor.next()){
      total++;
      if (m.value.from===from && m.value.to===to) here=total;
    }
    count.textContent=!total ? 'No matches' : (here ? here+' of ' : '')+total+(total===LIMIT ? '+' : '')+(here ? '' : total===1 ? ' match' : ' matches');
    dom.classList.toggle('cm-find-none',!total);
    return total;
  }
  const more=make('button',{type:'button',className:'cm-find-more',title:mac ? 'Replace (⌘⌥F)' : 'Replace (Ctrl+H)','aria-label':'Show replace'},'›');
  const second=make('div',{className:'cm-find-row cm-find-second'},make('span',{className:'cm-find-field'},swap),act('Replace','Replace this match',replaceNext),act('Replace all','Replace every match',v=>{
      const before=tell();
      if (before && replaceAll(v)) v.dom.dispatchEvent(new CustomEvent('verd:replaced',{bubbles:true,detail:{total:before,text:swap.value}}));
    }));
  function expand(on,focus){
    replacing=on;
    second.hidden=!on;
    more.setAttribute('aria-expanded',String(on));
    if (focus) (on ? swap : what).focus();
  }
  more.onclick=()=>expand(second.hidden,true);
  const dom=make('div',{className:'cm-find',role:'search','aria-label':'Find and replace'},
    make('div',{className:'cm-find-row'},more,make('span',{className:'cm-find-field'},what,matchCase,word,regex),count,
      act('↑','Previous match (Shift+Enter)',findPrevious),act('↓','Next match (Enter)',findNext),act('✕','Close (Esc)',v=>{closeSearchPanel(v);v.focus();})),
    second);
  expand(replacing);
  replacers.set(view,focus=>expand(true,focus));
  what.oninput=swap.oninput=commit;
  dom.onkeydown=e=>{
    if (mac ? e.metaKey && e.altKey && e.code==='KeyF' : e.ctrlKey && e.key.toLowerCase()==='h') { e.preventDefault(); e.stopPropagation(); return expand(true,true); }
    if (e.key==='Escape') { e.preventDefault(); e.stopPropagation(); closeSearchPanel(view); view.focus(); }
    // The next thing to fill in is the replacement; the switches stay on Shift+Tab.
    else if (e.key==='Tab' && !e.shiftKey && e.target===what && replacing) { e.preventDefault(); swap.focus(); swap.select(); }
    else if (e.key==='Enter' && !e.ctrlKey && !e.metaKey && e.target.tagName==='INPUT') {
      e.preventDefault();
      (e.target===swap ? replaceNext : e.shiftKey ? findPrevious : findNext)(view);
      tell();
    }
  };
  return {dom,top:true,mount(){what.select();tell();},update(u){
    if (u.docChanged || u.selectionSet) tell();
    for (const tr of u.transactions) for (const e of tr.effects) if (e.is(setSearchQuery) && e.value.search!==what.value) { what.value=e.value.search; tell(); }
  }};
}
export const finder=search({top:true,createPanel:panel});

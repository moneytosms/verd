import {el, group, button, request, message, toast} from './ui.js';
import {compare, pane} from './diff.js';

// Stress testing: small random inputs, your answer against a slow one you trust,
// until the two differ. The two helper programs open as tabs beside the solution.
export const canStress = state => Boolean(state.path && !state.p.interactive && /\.(cpp|c|py)$/.test(state.path));
const file = path => path.split(/[\\/]/).pop();
export async function openStress(state) {
  if (!state.stress) {
    const {files} = await request('stress',['files',state.path]);
    state.stress = {files};
  }
  state.stress.shown = true;
}
export function stressView(state, ctx, {column, update, save}) {
  const s = state.stress, box = group('tp-stress');
  const [brute,gen] = ['brute','gen'].map(kind => s.files.find(f => f.kind === kind));
  const step = (f, title, text) => {
    const open = button(file(f.path),() => ctx.showFile(f.kind),'secondary','code');
    return group('tp-step',open,group('',el('b','',title),el('span','quiet',text)));
  };
  // Once there is a result it needs the room; the files keep their tabs.
  if (!s.result) box.append(el('p','tp-why','Find an input that breaks your code'),
    el('p','tp-hint','verd makes small random inputs and compares your answer with a slow one you are sure of, until they differ.'),
    step(brute,'A slow answer you trust','Try every possibility. It only has to be right, not fast.'),
    step(gen,'A random input','Prints one input. The example prints n and then n numbers; change it to fit this problem.'));
  const run = async large => {
    if (s.running) return void window.go.main.App.Cancel();
    if (!await ctx.saveFiles()) return toast('Save your files first.');
    s.running = true;
    s.result = s.error = undefined;
    s.edited = false;
    update();
    try { s.result = await request('stress',['run',state.path,...(large === true ? ['--large'] : [])]); s.large = large === true; ctx.hunted?.(state,s.result); }
    catch (err) { s.error = message(err); }
    s.running = false;
    update();
  };
  const go = button(s.running ? 'Stop' : 'Find a failing input',run,'secondary',s.running ? 'stop' : 'play');
  s.run = () => { if (!s.running) go.click(); };
  const says = el('span',s.error ? 'bad' : 'quiet');
  says.setAttribute('role','status');
  box.append(group('tp-tools',go,says));
  const r = s.result;
  says.textContent = s.running ? 'Trying random inputs, up to 20 seconds…' : s.error || '';
  if (!r) return box;
  const tries = r.iterations.toLocaleString() + (r.iterations === 1 ? ' input' : ' inputs');
  if (r.kind === 'limit') {
    says.className = 'good';
    if (!s.large) box.querySelector('.tp-tools').append(button('Try larger inputs',() => run(true),'secondary'));
    says.textContent = 'No difference in ' + tries + ', ' + (r.time_ms / 1000).toFixed(1) + ' s.';
    box.append(el('p','tp-hint','That is no proof: these inputs are ' + (s.large ? 'still far below the limits' : 'short, with numbers of about 1 to 10') + '. If you suspect something else, such as larger numbers, long lists or special shapes, change ' + file(gen.path) + ' and run again.'));
    return box;
  }
  if (r.kind === 'error') {
    box.append(el('p','tp-hint','One of the helper files did not work, so nothing was compared:'),pane((r.detail || 'No message').replace(/^building .*?: (?=.*error)/,'').split(gen.path.slice(0,-file(gen.path).length)).join('')));
    return box;
  }
  const what = {mismatch:'The answers differ','solution-re':'Your program crashed','solution-tle':'Your program was too slow'}[r.kind] || r.kind;
  says.className = 'bad';
  says.textContent = what + ' on input ' + r.iterations.toLocaleString() + '.';
  const keep = button('Save as a test',() => save(r),'link','plus');
  if (r.truncated) keep.disabled = true;
  box.querySelector('.tp-tools').append(keep);
  const diff = r.kind === 'mismatch' ? compare(r.expected,r.actual) : null;
  const cols = group('tp-cols' + (diff ? '' : ' two'),column('Input',r.input,pane(r.input)));
  if (diff) cols.append(column('Slow answer',r.expected,pane(r.expected,diff.want,diff.first?.wantAt)),column('Yours',r.actual,pane(r.actual,diff.got,diff.first?.gotAt,Boolean(diff.first && !diff.first.got))));
  else cols.append(column('What happened',r.detail,pane(r.detail || 'No message')));
  box.append(cols);
  return box;
}

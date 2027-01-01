import {$, el, group, button, load, save, pressed} from './ui.js';
import {pick, archive, insights, lookup} from './archive.js';
import {startRound, activeRound} from './round.js';
import {reference} from './catalog.js';
import {core} from './topics.js';
import {avoided, classicPick} from './plan.js';

// Timed practice: a problem, a limit and what came of it, newest first.
// The timer writes these; this file starts them and tells how they went.
export const levels = [['Easy',800,1200],['Medium',1300,1700],['Hard',1800,2400]];
const minutes = [15,30,45,60,120];
export const drills = () => load('drills',[]);
const clock = ms => { const m = Math.round(ms / 60000); return ms < 60000 ? 'under a minute' : m === 1 ? '1 minute' : m + ' minutes'; };
// "inside your 30 minutes, on run 3"
export function outcome(d) {
  if (!d) return '';
  const over = d.ms - d.minutes * 60000;
  return (over <= 0 ? 'inside your ' + d.minutes + ' minutes' : clock(over) + ' over your ' + d.minutes + ' minutes') +
    (d.runs > 1 ? ', on run ' + d.runs : ', first run') + (d.hint ? ', with a hint' : '');
}
export function record(d) {
  if (d.slow) return 'too slow for the largest input, ' + clock(d.ms);
  return d.passed ? 'passed in ' + clock(d.ms) + ', ' + outcome(d) : 'not passed yet, ' + clock(d.ms) + ' of ' + d.minutes + (d.runs ? ', ' + d.runs + (d.runs === 1 ? ' run' : ' runs') : '');
}

let solve;
export function drill(start) { solve = start; }
// Your own range: from your rating or, without a handle, from what you pass here.
export function ownLevel(stats) {
  const top = passedLevel();
  if (stats?.rating || stats?.solved) return stats.band?.[0] ? ['My level',stats.band[0],stats.band[1]] : undefined;
  return top ? ['My level',Math.max(800,top - 100),top + 200] : undefined;
}
// The middle of the last few ratings passed on this computer.
export function passedLevel() {
  const list = Object.entries(load('passed',{})).sort((a,b) => b[1] - a[1]).map(([id]) => lookup(id)?.rating).filter(Boolean).slice(0,7).sort((a,b) => a - b);
  return list[Math.floor(list.length / 2)] || 0;
}
// count is how many problems to offer first; otherwise as many as last time.
export async function askDrill(count) {
  const mine = ownLevel(await insights().catch(() => undefined));
  const choices = [...(mine ? [mine] : []),...levels];
  const dialog = $('drill'), last = {level:mine ? 'My level' : 'Medium',topic:'',minutes:30,count:1,...load('drill',{}),...(count && {count})};
  // Any other range, starting from the one that was chosen.
  const own = ['Other',...(last.range || (mine || levels[1]).slice(1))];
  choices.push(own);
  if (!choices.some(l => l[0] === last.level)) last.level = 'Medium';
  const bound = (i, label) => {
    const n = el('input');
    n.type = 'number'; n.min = 800; n.max = 3500; n.step = 100; n.value = own[i];
    n.setAttribute('aria-label',label);
    n.oninput = () => { own[i] = Math.min(3500,Math.max(800,+n.value || 800)); last.range = own.slice(1); describeChoice(); };
    return n;
  };
  const range = group('field drillRange',el('span','','Rated from'),group('row',bound(1,'Rated from'),el('span','','to'),bound(2,'Rated to')));
  const row = (name, label, options, value, changed) => {
    const box = group('segments');
    box.setAttribute('role','group');
    box.setAttribute('aria-label',label);
    for (const [key,text,title] of options) {
      const b = button(text,() => { last[name] = key; for (const o of box.children) pressed(o,o === b); changed?.(); },'');
      if (title) b.title = title;
      pressed(b,key === value);
      box.append(b);
    }
    return group('field',el('span','',label),box);
  };
  const topic = el('select');
  topic.setAttribute('aria-label','Topic');
  const tags = [...new Set(archive().flatMap(p => p.source === 'cses' ? [] : p.tags))].filter(t => !t.startsWith('*')).sort();
  const part = (label, list) => { const g = el('optgroup'); g.label = label; g.append(...list.map(t => new Option(t,t))); return g; };
  topic.append(new Option('Any topic',''),part('Most practised',core.filter(t => tags.includes(t))),part('More topics',tags.filter(t => !core.includes(t))));
  topic.value = tags.includes(last.topic) ? last.topic : '';
  // With an interview plan, a round asks what interviewers ask.
  const classics = () => avoided().length > 0 && !topic.value && ['Easy','Medium'].includes(last.level);
  const go = button('Start the clock',() => {
    const [,low,high] = choices.find(l => l[0] === last.level), min = Math.min(low,high), max = Math.max(low,high);
    last.topic = topic.value;
    if (last.count > 1) {
      // Easier first, like a real contest: one problem from each step up the range.
      const step = Math.max(100,(max - min) / last.count), ids = [];
      for (let i = 0; i < last.count; i++) {
        const lo = Math.min(max,Math.ceil((min + i * step) / 100) * 100);
        const p = classics() && classicPick(last.level === 'Easy' || i === 0 && last.count > 1,ids) || [[lo,Math.min(max,lo + step)],[min,max]].map(([a,b]) => pick({min:a,max:b,tags:last.topic ? [last.topic] : [],avoid:ids,without:avoided()})).find(Boolean);
        if (p) ids.push(p.id);
      }
      if (ids.length < last.count) return void (note.textContent = 'There are not enough unsolved problems for this. Try another topic or difficulty.');
      ids.sort((a,b) => lookup(a).rating - lookup(b).rating);
      save('drill',last);
      dialog.close();
      startRound(ids,last.minutes,(last.level === 'Other' ? 'rated ' + min + ' to ' + max : last.level) + (last.topic ? ', ' + last.topic : ''));
      return;
    }
    const p = classics() && classicPick(last.level === 'Easy') || pick({min,max,tags:last.topic ? [last.topic] : [],without:avoided()});
    if (!p) return void (note.textContent = archive().length ? 'You have solved every ' + last.level.toLowerCase() + ' problem on ' + (last.topic || 'this list') + '. Pick another topic.' : 'Download the problem list on Home first.');
    save('drill',last);
    dialog.close();
    solve(reference(p),last.minutes);
  },'primary','timer');
  const note = el('p','quiet','verd picks a problem you have not solved and opens the editor. Your time, runs and result are kept in Progress.');
  note.setAttribute('role','status');
  const describeChoice = () => { range.hidden = last.level !== 'Other'; note.textContent = (classics() ? 'From the classic questions in your interview plan. ' : (([,a,b]) => 'Rated ' + a + ' to ' + b + '. ')(choices.find(l => l[0] === last.level))) + (last.count > 1 ? 'One clock for all ' + last.count + ', and it does not pause. Penalty, as in an ICPC contest: the minute you pass each problem, plus 20 for every failed run before it.' :
    'verd picks a problem you have not solved and opens the editor. Your time, runs and result are kept in Progress.'); };
  describeChoice();
  topic.addEventListener('change',describeChoice);
  if (activeRound()) note.textContent = 'Starting this ends the round you are in.';
  $('drillForm').replaceChildren(
    row('count','Problems',[[1,'One'],[3,'Three'],[5,'Five']],last.count,() => { describeChoice(); }),
    row('level','Difficulty',choices.map(([name,min,max]) => [name,name,'Rated ' + min + ' to ' + max]),last.level,describeChoice),range,
    group('field',el('span','','Topic'),topic),
    row('minutes','Time',minutes.map(m => [m,m < 120 ? m + ' min' : '2 hours']),last.minutes),note,group('actions',go));
  dialog.showModal();
  go.focus();
}

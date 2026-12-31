import {$, el, group, button, load, save, prefs, pressed, toast} from './ui.js';
import {pick, archive} from './archive.js';
import {reference} from './catalog.js';

// Timed practice: a problem, a limit and what came of it, newest first.
// The timer writes these; this file starts them and tells how they went.
export const levels = [['Easy',800,1200],['Medium',1300,1700],['Hard',1800,2400]];
const minutes = [15,30,45,60];
export const drills = () => load('drills',[]);
const clock = ms => { const m = Math.round(ms / 60000); return m < 1 ? 'under a minute' : m === 1 ? '1 minute' : m + ' minutes'; };
// "inside your 30 minutes, on run 3"
export function outcome(d) {
  if (!d) return '';
  const over = d.ms - d.minutes * 60000;
  return (over <= 0 ? 'inside your ' + d.minutes + ' minutes' : clock(over) + ' over your ' + d.minutes + ' minutes') +
    (d.runs > 1 ? ', on run ' + d.runs : ', first run');
}
export function record(d) {
  return d.passed ? 'passed in ' + clock(d.ms) + ', ' + outcome(d) : 'not passed yet, ' + clock(d.ms) + ' of ' + d.minutes + (d.runs ? ', ' + d.runs + (d.runs === 1 ? ' run' : ' runs') : '');
}

let solve;
export function drill(start) { solve = start; }
export function askDrill() {
  const dialog = $('drill'), last = {level:'Medium',topic:'',minutes:30,...load('drill',{})};
  const row = (name, label, options, value) => {
    const box = group('segments');
    box.setAttribute('role','group');
    box.setAttribute('aria-label',label);
    for (const [key,text,title] of options) {
      const b = button(text,() => { last[name] = key; for (const o of box.children) pressed(o,o === b); },'');
      if (title) b.title = title;
      pressed(b,key === value);
      box.append(b);
    }
    return group('field',el('span','',label),box);
  };
  const topic = el('select');
  topic.setAttribute('aria-label','Topic');
  const tags = [...new Set(archive().flatMap(p => p.tags))].sort();
  topic.append(new Option('Any topic',''),...tags.map(t => new Option(t,t)));
  topic.value = tags.includes(last.topic) ? last.topic : '';
  const go = button('Start the clock',() => {
    const [,min,max] = levels.find(l => l[0] === last.level);
    last.topic = topic.value;
    const p = pick({min,max,tags:last.topic ? [last.topic] : []});
    if (!p) return void (note.textContent = archive().length ? 'You have solved every ' + last.level.toLowerCase() + ' problem on ' + (last.topic || 'this list') + '. Pick another topic.' : 'Download the problem list on Home first.');
    save('drill',last);
    dialog.close();
    solve(reference(p),last.minutes);
  },'primary','timer');
  const note = el('p','quiet','verd picks a problem you have not solved and opens the editor. Your time, runs and result are kept in Progress.');
  note.setAttribute('role','status');
  $('drillForm').replaceChildren(
    row('level','Difficulty',levels.map(([name,min,max]) => [name,name,'Rated ' + min + ' to ' + max]),last.level),
    group('field',el('span','','Topic'),topic),
    row('minutes','Time',minutes.map(m => [m,m + ' min']),last.minutes),note,group('actions',go));
  dialog.showModal();
  go.focus();
}

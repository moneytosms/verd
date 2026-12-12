import {$, el, group, button, root, request, message} from './ui.js';
import {reference} from './catalog.js';

function bar(label, count, total, cls) {
  const meter = el('progress',cls);
  meter.max = total || 1;
  meter.value = count;
  meter.setAttribute('aria-label',label);
  return group('rail',el('span','',label),meter,el('strong','',count.toLocaleString()));
}
export function dashboard(read) {
  let ticket = 0;
  $('stats').onclick = async () => {
    const current = ++ticket;
    $('dashboard').showModal();
    $('share').open = false;
    $('share').hidden = true;
    $('includeProfile').checked = $('includeProblems').checked = false;
    $('exportStatus').textContent = '';
    const body = $('numbers');
    body.textContent = 'Reading local history…';
    try {
      const stats = await request('stats');
      if (ticket !== current) return;
      const {total,codeforces,cses,ratings,problems,handle} = stats;
      body.replaceChildren(el('p','quiet','From local history · Codeforces and CSES only'));
      if (!total) {
        body.append(el('p','report','No solved problems yet. Sync your Codeforces history or run verd sync cses in a terminal.'));
        return;
      }
      body.append(el('h2','',total.toLocaleString() + ' solved'),
        bar('Codeforces',codeforces,total,'cf'),bar('CSES',cses,total,'cses'));
      if (ratings?.some(r => r.count)) {
        const box = el('details');
        box.append(el('summary','','Codeforces ratings'));
        const largest = Math.max(...ratings.map(r => r.count));
        for (const r of ratings) box.append(bar(r.label,r.count,largest,'cf'));
        body.append(box);
      }
      if (problems?.length) {
        const box = el('details');
        box.append(el('summary','','Solved problems'));
        for (const p of problems) box.append(button(p.id + '  ' + p.name,() => {
          $('dashboard').close();
          read(reference(p));
        },'link'));
        body.append(box);
      }
      $('share').hidden = false;
      $('includeProfile').disabled = !handle;
      $('includeProblems').disabled = !problems?.length;
    } catch (err) { if (ticket === current) body.textContent = message(err); }
  };
  $('export').onclick = async () => {
    const current = ticket;
    $('export').disabled = true;
    const choice = $('paletteChoice').value;
    const actual = root.dataset.theme === 'day' ? 'light' : 'dark';
    const args = [$('format').value.toLowerCase(), choice === 'current' ? actual : choice,
      $('includeProfile').checked ? 'profile' : '', $('includeProblems').checked ? 'problems' : ''];
    try {
      const {path} = await request('export',args);
      if (ticket === current) $('exportStatus').textContent = path ? 'Saved to ' + path : 'Export canceled.';
    } catch (err) { if (ticket === current) $('exportStatus').textContent = message(err); }
    finally { $('export').disabled = false; }
  };
}

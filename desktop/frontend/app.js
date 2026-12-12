import {tour} from './tour.js';
import {shortcuts} from './navigation.js';
import {dashboard} from './dashboard.js';
import {$, button, block, group, el, pressed, decorate, appearance, restorePreferences, request, toast, message} from './ui.js';
import {catalog, renderRows, focusSearch} from './catalog.js';
import {reader, dirty, read, redraw, setLanguages, workspaceChanged} from './reader.js';

async function doctor() {
  $('check').disabled = true;
  $('checks').textContent = 'Checking your local tools…';
  try {
    const {workspace,checks,languages,lang} = await request('doctor');
    setLanguages(languages,lang);
    $('workspace').textContent = workspace || '';
    const optional = el('details');
    optional.append(el('summary','','Terminal and account checks (optional)'));
    $('checks').replaceChildren();
    for (const check of checks || []) {
      const row = el('p');
      row.append(el('strong',{ok:'good',fail:'bad',warn:'warn'}[check.level],
        check.level.toUpperCase() + ' · ' + check.name),el('br'),check.detail || '');
      const required = ['config','workspace',...(languages || [])].includes(check.name);
      (required ? $('checks') : optional).append(row);
    }
    if (optional.children.length > 1) $('checks').append(optional);
  } catch (err) { $('checks').textContent = message(err); }
  finally { $('check').disabled = false; }
}
function setup() {
  $('setup').onclick = $('intro').onclick = () => $('guide').showModal();
  $('check').onclick = doctor;
  $('choose').onclick = async () => {
    if (dirty()) {
      $('workspace').textContent = 'Save or reload your solution before changing workspace.';
      return;
    }
    try {
      const {workspace} = await request('workspace');
      if (workspace) { workspaceChanged(); doctor(); }
    } catch (err) { $('workspace').textContent = message(err); }
  };
  let epoch = 0;
  function clearKey() {
    epoch++;
    $('pairing').textContent = '';
  }
  $('guide').onclose = clearKey;
  $('pair').closest('details').ontoggle = e => { if (!e.target.open) clearKey(); };
  for (const action of ['enableBrowser','pair']) {
    $(action).onclick = async () => {
      clearKey();
      const token = epoch;
      $(action).disabled = true;
      try {
        const {base,port,key} = await request(action);
        if (token !== epoch) return;
        $('pairing').textContent = 'Extension base port: ' + base + '\nDesktop port: ' + port +
          (key ? '\nKey: ' + key : '\nEnabled. Show your key to finish pairing.');
      } catch (err) { if (token === epoch) $('pairing').textContent = message(err); }
      finally { $(action).disabled = false; }
    };
  }
  doctor();
}

let revision = 0;
async function practice(kind, args = ['list']) {
  const token = ++revision;
  pressed($('redo'),kind === 'redo');
  pressed($('replay'),kind === 'replay');
  const history = $('history');
  history.textContent = 'Loading…';
  try {
    const response = await request(kind,args);
    if (token !== revision) return;
    const items = response.items || [];
    history.textContent = !items.length ?
      (kind === 'redo' ? 'Choose Start solving, then Queue redo to revisit it here.' : 'Counterexamples saved by verd stress appear here.') : '';
    for (const item of items) {
      const row = el('section');
      row.append(el('h3','',item.id),el('p','quiet',item.path));
      if (kind === 'redo') {
        const open = () => { $('review').close(); read(item.id); };
        row.append(el('p','',item.note),el('p','quiet','Due ' + new Date(item.due*1000).toLocaleString()),
          group('actions',button('Read problem',open),button('Later',() => practice(kind,['later',item.path]),'link'),
            button('Done',() => practice(kind,['done',item.path]),'link')));
      } else {
        row.append(el('p','',item.name + ' · ' + item.verdict));
        const details = group('');
        const show = button('Inspect saved case',async () => {
          show.disabled = true;
          try {
            const data = await request('replay',['show',item.path]);
            details.replaceChildren(block('Input',data.input),group('pair',block('Expected',data.expected),block('Actual',data.actual)));
            if (data.stderr) details.append(block('Standard error',data.stderr));
            show.hidden = true;
          } catch (err) { details.textContent = message(err); }
          finally { show.disabled = false; }
        });
        row.append(show,details);
      }
      history.append(row);
    }
  } catch (err) { if (token === revision) history.textContent = message(err); }
}
// The host keeps one pending preview. An event wakes us; initial load and
// refocus cover events that happened before the WebView was listening.
let checking = false;
async function handoff() {
  if (checking || !window.go?.main?.App || document.querySelector('dialog[open]')) return;
  checking = true;
  try {
    const {id,url} = await request('handoff');
    if (id) {
      if (dirty()) {
        $('browserTarget').hidden = false;
        $('browserTarget').textContent = 'Open ' + id;
        $('browserTarget').onclick = () => {
          if (dirty()) return toast('Save or reload your solution first.');
          $('browserTarget').hidden = true;
          read(url || id);
        };
      } else { $('browserTarget').hidden = true; read(url || id); }
    }
  } catch (err) { toast(message(err)); }
  finally { checking = false; }
}

await restorePreferences();
decorate();
appearance(() => { renderRows(); redraw(); });
reader();
catalog(read);
setup();
shortcuts();
tour();
dashboard(read);
$('practice').onclick = () => { $('review').showModal(); practice('redo'); };
$('redo').onclick = () => practice('redo');
$('replay').onclick = () => practice('replay');
window.runtime?.EventsOn?.('verd:solve',handoff);
window.addEventListener('focus',handoff);
document.addEventListener('close',handoff,true);
handoff();

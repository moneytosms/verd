import {$, decorate, appearance, restorePreferences, request, toast, message} from './ui.js';
import {show, page} from './pages.js';
import {loadArchive, lookup} from './archive.js';
import {catalog, renderRows, reference} from './catalog.js';
import {reader, closing, dirty, read, redraw, solveIn} from './reader.js';
import {drill} from './drill.js';
import {rounder} from './round.js';
import {home} from './home.js';
import {dashboard} from './dashboard.js';
import {practice} from './practice.js';
import {settings, doctor} from './settings.js';
import {shortcuts} from './navigation.js';
import {tour} from './tour.js';
import {themePicker} from './themes.js';
import {pickers} from './picker.js';

// The host keeps one pending preview. An event wakes us; initial load and
// refocus cover events that happened before the WebView was listening.
let checking = false;
async function handoff() {
  if (checking || !window.go?.main?.App || document.querySelector('dialog[open]')) return;
  checking = true;
  try {
    const {id,url} = await request('handoff');
    if (id) {
      const target = $('browserTarget');
      const open = () => { target.hidden = true; read(url || id); };
      target.hidden = true;
      if (dirty()) {
        target.hidden = false;
        target.textContent = 'Open ' + id;
        target.onclick = open;
      } else open();
    }
  } catch (err) { toast(message(err)); }
  finally { checking = false; }
}

// Ask for the data the first screen needs while preferences are being read.
const first = loadArchive().catch(message);
await restorePreferences();
decorate();
appearance(() => { renderRows(); redraw(); });
reader();
catalog(read);
home(read);
dashboard(read);
practice(read);
drill(solveIn);
rounder(id => solveIn(reference(lookup(id) || {id})),() => show('stats'));
settings();
shortcuts(read);
tour();
themePicker();
pickers();
$('goHome').onclick = $('logo').onclick = e => { e.preventDefault(); show('home'); };
show(page());
await first;
// Looks for compilers, so it waits until the first screen has its data.
doctor();
window.runtime?.EventsOn?.('verd:solve',handoff);
window.runtime?.EventsOn?.('verd:closing',closing);
window.addEventListener('focus',() => { handoff(); loadArchive().catch(() => {}); });
document.addEventListener('close',handoff,true);
handoff();

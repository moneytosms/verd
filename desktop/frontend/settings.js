import {$, all, el, group, request, message, mod, toast, copy, prefs, change} from './ui.js';
import {basics} from './basics.js';
import {parseVimrc, fitsVimrc} from './vimrc.js';
import {setLanguages, dirty, workspaceChanged} from './reader.js';
import {editorSettings} from './controls.js';
import {archive, download, loadArchive, forgetInsights} from './archive.js';

const names = {config:'Settings file',workspace:'Solutions folder',c:'C',cpp:'C++',python:'Python',go:'Go',java:'Java',rust:'Rust',javascript:'JavaScript'};
export async function doctor() {
  $('check').disabled = true;
  if (!$('checks').children.length) $('checks').textContent = 'Checking your compilers…';
  try {
    const {workspace,handle,checks,languages,lang} = await request('doctor');
    setLanguages(languages,lang);
    if (document.activeElement !== $('handle')) $('handle').value = handle || '';
    // Long paths break after a slash, not inside a name.
    for (const place of all('.where')) place.replaceChildren(...(workspace || '').split(/(?<=[\\/])/).flatMap(part => [part,el('wbr')]));
    const optional = el('details');
    optional.append(el('summary','','Terminal checks (optional)'));
    $('checks').replaceChildren();
    for (const check of checks || []) {
      const row = group('check',el('strong','',names[check.name] || check.name),el('span','quiet',check.name === 'workspace' && check.detail === workspace ? '' : check.detail || ''),
        el('span',{ok:'good',fail:'bad',warn:'warn'}[check.level],{ok:'Ready',fail:'Missing',warn:'Check'}[check.level] || check.level));
      (['config','workspace',...(languages || [])].includes(check.name) || checks.length < 4 ? $('checks') : optional).append(row);
    }
    optional.id = 'optionalChecks';
    $('optionalChecks')?.remove();
    // The folder's row last, so its path follows it.
    const folder = [...$('checks').children].find(r => r.firstChild.textContent === names.workspace);
    if (folder) $('checks').append(folder);
    if (optional.children.length > 1) $('choose').parentElement.after(optional);
  } catch (err) { $('checks').textContent = message(err); }
  finally { $('check').disabled = false; }
}
const keys = [
  [mod + 'K','Search problems and commands, anywhere'],['/','Search the problem list'],['↑ ↓ Enter','Move through a list and open'],
  ['Alt ↑ ↓','Previous or next problem, also in a round'],['E','Start solving, or go to the editor'],[mod + 'Enter','Run tests'],[mod + 'Shift Enter','Submit'],['Alt 1 to 9','Show that test'],[mod + 'S','Save'],
  [mod + 'F','Find and replace in your code'],[mod + '= −','Larger or smaller code'],
  ['F4','Show or hide the statement'],['Ctrl W, then H J K L','With Vim keys: move between statement, code and tests'],['F6','Focus on the code'],['B','Save the problem for later'],[mod + ',','Settings'],['?','This page']
];
// Every change applies at once, so the header says it was kept.
function acknowledge() {
  const note = el('output');
  note.id = 'prefSaved';
  $('prefTitle').after(note);
  let timer;
  const saved = e => {
    if (e.type === 'click' && !e.target.closest('[data-surface],#reset')) return;
    note.textContent = 'Saved';
    clearTimeout(timer);
    timer = setTimeout(() => note.textContent = '',1600);
  };
  $('prefs').addEventListener('change',saved);
  $('prefs').addEventListener('click',saved);
}
function vimMappings() {
  const box = $('vimrc');
  let timer;
  function check() {
    const [first,...more] = parseVimrc(box.value).bad;
    $('vimrcError').textContent = !fitsVimrc(box.value) ? 'Too long to save. Keep it under 4096 bytes.' : !first ? '' :
      'Can’t read line ' + first.line + ': “' + first.text + '”.' + (more.length ? ' Also line ' + more.map(b => b.line).join(', ') + '.' : '') + ' The other lines still work.';
  }
  function apply() {
    clearTimeout(timer);
    check();
    if (fitsVimrc(box.value) && box.value !== prefs.vimrc) change({vimrc:box.value});
  }
  function sync() {
    $('vimrcBox').hidden = !prefs.vim;
    if (document.activeElement === box) return;
    box.value = prefs.vimrc;
    check();
  }
  // Applies after a pause, so a half-typed line is not called wrong.
  box.oninput = () => { clearTimeout(timer); $('vimrcError').textContent = ''; timer = setTimeout(apply,700); };
  box.onchange = apply;
  document.addEventListener('verd:prefs',sync);
  $('reset').addEventListener('click',() => { box.blur(); sync(); });
  sync();
}
export function settings() {
  editorSettings();
  vimMappings();
  acknowledge();
  for (const [key,text] of keys) $('keys').append(el('dt'),el('dd','',text));
  all('#keys dt').forEach((dt,i) => dt.append(el('kbd','',keys[i][0])));
  $('setup').onclick = () => {
    document.querySelector('#basics .basics').replaceWith(basics());
    $('guide').showModal();
  };
  $('check').onclick = doctor;
  for (const b of all('.openFolder,#openFolder')) b.onclick = () => {
    // The answer stays beside the button: a passing message is easy to miss.
    const says = b.parentElement.querySelector('.folderSays') || el('p','folderSays quiet');
    says.setAttribute('role','status');
    b.parentElement.append(says);
    says.textContent = 'Opening…';
    request('folder').then(({path}) => says.textContent = 'Opened in your file manager: ' + path).catch(err => says.textContent = message(err));
  };
  for (const b of all('.copyFolder')) b.onclick = () => request('doctor').then(({workspace}) => copy(workspace,'Location copied.')).catch(err => toast(message(err)));
  $('choose').onclick = async () => {
    if (dirty()) { $('workspace').textContent = 'Save or reload your solution first.'; return; }
    try {
      const {workspace} = await request('workspace');
      if (workspace) { workspaceChanged(); doctor(); }
    } catch (err) { $('workspace').textContent = message(err); }
  };
  $('accountForm').onsubmit = async e => {
    e.preventDefault();
    const status = $('accountStatus');
    $('saveHandle').disabled = true;
    try {
      const {handle} = await request('account',[$('handle').value.trim()]);
      if (!handle) { status.textContent = 'Handle removed. Your local history is kept.'; return; }
      status.textContent = 'Reading submissions for ' + handle + '…';
      const {submissions} = await request('syncHistory');
      if (!archive().length) { status.textContent = 'Downloading the problem list…'; await download(); }
      status.textContent = submissions ? 'Synced. ' + submissions.toLocaleString() + ' new submissions.' : 'Synced. Nothing new since last time.';
      forgetInsights();
      await loadArchive(true);
    } catch (err) { status.textContent = message(err); }
    finally { $('saveHandle').disabled = false; }
  };
  // A key never outlives the panel that asked for it.
  let epoch = 0;
  function clearKey() { epoch++; $('pairing').textContent = ''; }
  $('guide').onclose = clearKey;
  const auto = $('autoSubmit');
  // One setting behind two boxes: the browser submits, or verd does, or neither.
  const own = $('directMode');
  const showAuto = async args => {
    auto.disabled = own.disabled = true;
    try { const mode = await request('autoMode',args); auto.checked = mode.auto; own.checked = !!mode.direct; }
    catch (err) {
      const box = args?.[0] === 'direct' ? own : auto;
      if (args) box.checked = args[0] === 'off';
      (box === own ? $('directStatus') : $('autoStatus')).textContent = message(err);
    } finally { auto.disabled = own.disabled = false; }
  };
  auto.onchange = () => showAuto([auto.checked ? 'on' : 'off']);
  own.onchange = () => showAuto([own.checked ? 'direct' : 'off']);
  $('directSubmit').ontoggle = e => { if (e.target.open) showAuto(); else $('loginForm').reset(); };
  $('loginForm').onsubmit = async e => {
    e.preventDefault();
    const fields = [$('loginCookie').value.trim(),$('loginAgent').value.trim()];
    if (!fields.every(Boolean)) return void ($('directStatus').textContent = 'Paste both headers.');
    $('saveLogin').disabled = true;
    try {
      const {saved} = await request('login',fields);
      $('loginForm').reset();
      $('directStatus').textContent = 'Saved to ' + saved + '. Turn on Submit directly to use it.';
    } catch (err) { $('directStatus').textContent = message(err); }
    finally { $('saveLogin').disabled = false; }
  };
  $('extension').ontoggle = e => { if (!e.target.open) clearKey(); else showAuto(); };
  for (const action of ['enableBrowser','pair']) $(action).onclick = async () => {
    clearKey();
    const token = epoch;
    $(action).disabled = true;
    try {
      const {base,port,key} = await request(action);
      if (token !== epoch) return;
      $('pairing').textContent = 'Extension port: ' + base + '\nDesktop port: ' + port + (key ? '\nKey: ' + key : '\nOn. Show a key to finish.');
    } catch (err) { if (token === epoch) $('pairing').textContent = message(err); }
    finally { $(action).disabled = false; }
  };
}

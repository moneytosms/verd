import {$, all, el, button, group, icon, pressed, load, save, prefs, request, message} from './ui.js';

const pageSize = 50;
const labels = {library:'Problems', saved:'Saved', recent:'Recent'};
const collections = {saved:load('saved',[]), recent:load('recent',[])};
export const sourceName = p => p.id === '0First' ? 'Offline lesson' : p.source === 'cses' ? 'CSES' : 'Codeforces';
export const reference = p => p.id === '0First' ? p.id : p.url || p.id;
const isReference = q => /^(?:\d+[a-z]\d*|cses:?\d+|0first|https?:\/\/)/i.test(q) && !/\s/.test(q);
let view = 'library', source = '', offset = 0, active, rows = [], total = 0;
let version = 0, debounce, select;

function filterLocal(query, status, rating) {
  const hits = collections[view].filter(p =>
    (!source || p.source === source) &&
    (!rating || (p.rating > 0 && p.rating <= Number(rating))) &&
    (!status || p.status === status) &&
    [p.id,p.name,...(p.tags || [])].join(' ').toLowerCase().includes(query.toLowerCase())
  );
  return {total:hits.length, problems:hits.slice(offset,offset+pageSize)};
}
function entry(p) {
  const b = button('', () => select(reference(p)), 'problem');
  b.title = p.name;
  b.setAttribute('aria-current',String(p.id === active));
  const meta = group('meta');
  if (!prefs.spoilers && p.rating) meta.append(String(p.rating));
  if (p.status === 'solved' || p.status === 'attempted') {
    const mark = icon(p.status);
    mark.setAttribute('class','icon ' + (p.status === 'solved' ? 'good' : 'warn'));
    meta.append(mark);
    b.title += ' · ' + p.status;
  }
  b.setAttribute('aria-label',[sourceName(p),p.id,p.name,meta.textContent,p.status].filter(Boolean).join(' '));
  b.append(el('span','number',p.id),meta,el('strong','',p.name));
  if (!prefs.spoilers && p.tags?.length) b.append(el('small','',p.tags.join(' · ')));
  return b;
}
export function renderRows() {
  if (!rows.length) return;
  const nodes = rows.map(entry);
  const current = Math.max(0,rows.findIndex(p => p.id === active));
  nodes.forEach((node,i) => node.tabIndex = i === current ? 0 : -1);
  $('results').replaceChildren(...nodes);
}
function empty(text, ...actions) {
  rows = [];
  $('results').replaceChildren(group('empty',el('p','',text),...actions));
  $('pager').hidden = true;
}
async function search(token, refresh) {
  const query = $('search').value.trim(), status = $('status').value, rating = $('rating').value;
  const filters = Boolean(query || status || rating || source);
  $('clear').hidden = !filters;
  $('filters').classList.toggle('active',Boolean(status || rating));
  $('count').textContent = refresh ? 'Syncing catalog…' : 'Looking up problems…';
  $('results').setAttribute('aria-busy','true');
  if (isReference(query)) {
    empty('Open this problem directly.',button('Open problem',() => select(query),'primary'));
    $('count').textContent = 'Press Enter to open';
    $('results').setAttribute('aria-busy','false');
    return;
  }
  try {
    const args = ['--limit',String(pageSize),'--offset',String(offset)];
    if (source) args.push('--source',source);
    if (status) args.push('--status',status);
    if (rating) args.push('--max-rating',rating);
    if (query) args.push('--query',query);
    if (refresh) args.push('--refresh');
    const data = view === 'library' ? await request('list',args) : filterLocal(query,status,rating);
    if (token !== version) return;
    total = data.total;
    rows = data.problems || [];
    if (!rows.length && offset && total) return update();
    $('count').textContent = total.toLocaleString() + (total === 1 ? ' problem' : ' problems');
    if (rows.length) {
      renderRows();
      $('results').scrollTop = 0;
      $('pager').hidden = total <= pageSize;
      $('range').textContent = (offset+1) + '–' + (offset+rows.length) + ' of ' + total.toLocaleString();
      $('prev').disabled = !offset;
      $('next').disabled = offset + rows.length >= total;
    } else if (filters) {
      empty(source === 'cses' ? 'No matches. Sync the CSES catalog or paste a CSES problem URL.' : 'No matches with these filters.',button('Reset filters',reset));
    } else if (view === 'library') {
      empty('Your local catalog is empty.',button('Sync catalog',sync,'secondary'));
    } else empty(view === 'saved' ? 'Bookmark a problem to keep it here.' : 'Problems you read on this device appear here.');
  } catch (err) {
    if (token !== version) return;
    $('count').textContent = 'Catalog unavailable';
    empty(message(err),button('Sync catalog',sync),button('Open setup',() => $('setup').click(),'link'));
  } finally {
    if (token === version) $('results').setAttribute('aria-busy','false');
  }
}
// Invalidate a pending reply at keystroke time, not after the debounce.
function update(delay = 0, refresh = false, nextOffset = 0) {
  clearTimeout(debounce);
  offset = nextOffset;
  const token = ++version;
  $('results').setAttribute('aria-busy','true');
  if (delay) debounce = setTimeout(() => search(token,false),delay);
  else return search(token,refresh);
}
function setSource(value) {
  source = value;
  for (const b of all('[data-source]')) pressed(b, b.dataset.source === source);
  if (value === 'cses') $('rating').value = '';
  $('rating').disabled = value === 'cses';
}
function reset() {
  $('search').value = $('status').value = $('rating').value = '';
  setSource('');
  update();
}
function setView(name) {
  view = name;
  for (const b of all('[data-view]')) pressed(b, b.dataset.view === name);
  $('view').textContent = labels[view];
  $('refresh').hidden = view !== 'library';
  reset();
}
async function sync() {
  $('refresh').disabled = true;
  $('refresh').classList.add('busy');
  $('search').value = '';
  try { await update(0,true); }
  finally {
    $('refresh').disabled = false;
    $('refresh').classList.remove('busy');
  }
}
export function focusSearch() {
  if (document.body.classList.contains('focus')) $('panel').click();
  if (document.body.classList.contains('coding')) document.body.classList.add('browsing');
  pressed($('panel'),false);
  $('search').focus();
  $('search').select();
}
export function mark(p, toggle = false) {
  active = p?.id;
  if (p) {
    const collection = toggle ? 'saved' : 'recent';
    const exists = collections[collection].some(item => item.id === active);
    const list = collections[collection].filter(item => item.id !== active);
    const {id,name,url,source,status,tags,rating} = p;
    if (!toggle || !exists) list.unshift({id,name,url,source,status,tags,rating});
    collections[collection] = toggle ? list : list.slice(0,100);
    save(collection,collections[collection]);
    const saved = collections.saved.some(item => item.id === active);
    pressed($('bookmark'),saved);
    $('bookmark').title = (saved ? 'Remove saved problem' : 'Save problem') + ' (B)';
    if (view === collection) update();
  }
  for (const [i,b] of all('.problem').entries()) b.setAttribute('aria-current',String(rows[i]?.id === active));
}
export function catalog(open) {
  select = open;
  function closeCatalog() {
    document.body.classList.remove('browsing');
    $('editor')?.click();
  }
  $('closeCatalog').onclick = closeCatalog;
  for (const b of all('[data-view]')) b.onclick = () => {
    if (document.body.classList.contains('coding')) {
      if (view === b.dataset.view && document.body.classList.contains('browsing')) return closeCatalog();
      focusSearch();
      if (view === b.dataset.view) return;
    }
    setView(b.dataset.view);
  };
  document.addEventListener('focusin',e=>{
    if (e.target.closest('main')) document.body.classList.remove('browsing');
  });
  $('catalog').addEventListener('keydown',e=>{
    if (e.key === 'Escape' && document.body.classList.contains('coding') && !(e.target === $('search') && $('search').value)) {
      e.preventDefault();
      e.stopPropagation();
      closeCatalog();
    }
  },true);
  for (const b of all('[data-source]')) b.onclick = () => { setSource(b.dataset.source); update(); };
  $('filters').onclick = () => {
    $('filterbar').hidden = !$('filterbar').hidden;
    $('filters').setAttribute('aria-expanded',String(!$('filterbar').hidden));
  };
  $('search').oninput = () => update(120);
  $('search').onkeydown = e => {
    if (e.isComposing) return;
    const q = $('search').value.trim();
    if (e.key === 'Enter' && q && isReference(q)) return select(q);
    if (e.key === 'Enter' && q && $('results').getAttribute('aria-busy') === 'true') {
      const pending = update();
      const current = version;
      pending.then(() => { if (version === current) $('results').querySelector('.problem')?.click(); });
      return;
    }
    if ($('results').getAttribute('aria-busy') === 'true') return;
    if (e.key === 'Enter') $('results').querySelector('.problem')?.click();
    if (e.key === 'ArrowDown') { e.preventDefault(); $('results').querySelector('button')?.focus(); }
    if (e.key === 'Escape') {
      e.preventDefault();
      if (q) reset();
      else ($('results').querySelector('button') || $('reader')).focus();
    }
  };
  $('results').onfocusin = e => {
    if (!e.target.matches('.problem')) return;
    for (const b of all('.problem')) b.tabIndex = b === e.target ? 0 : -1;
  };
  $('results').onkeydown = e => {
    if (!['ArrowDown','ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const next = e.key === 'ArrowUp' ? e.target.previousElementSibling || $('search') : e.target.nextElementSibling;
    next?.focus();
  };
  $('status').onchange = $('rating').onchange = () => update();
  $('prev').onclick = () => update(0,false,Math.max(0,offset-pageSize));
  $('next').onclick = () => update(0,false,offset+pageSize);
  $('forget').onclick = () => {
    save('recent', collections.recent = []);
    if (view === 'recent') update();
    $('forget').textContent = 'Recent problems cleared';
  };
  $('beginner').onclick = () => {
    setView('library');
    setSource('cf');
    $('filters').setAttribute('aria-expanded','true');
    $('filterbar').hidden = false;
    $('status').value = 'unsolved';
    $('rating').value = '1000';
    update();
    focusSearch();
  };
  $('clear').onclick = reset;
  $('refresh').onclick = sync;
  update();
}

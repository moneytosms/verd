import {el,button,group,copy,request} from './ui.js';

// Only these semantics are shared with the CLI. No source HTML, classes,
// remote URLs or style attributes are copied into the WebView.
const safe = new Set(('p div span strong em small code pre u s sub sup br hr blockquote ul ol li ' +
  'table thead tbody tfoot tr td th caption figure figcaption dl dd dt h3 var mark').split(' '));
const diagrams = new Map();
let fetching = 0;
const pending = [];

function pump() {
  while (pending.length && fetching < 2) {
    const next = pending.shift();
    if (!next.button.isConnected) continue;
    fetching++;
    next.run().finally(() => { fetching--; pump(); });
  }
}

function enlarge(source) {
  const dialog = el('dialog','diagramView');
  dialog.setAttribute('aria-label',source.alt || 'Problem diagram');
  const image = source.cloneNode();
  const viewport = group('diagramSurface',image);
  viewport.tabIndex = 0;
  viewport.setAttribute('aria-label','Scrollable diagram');
  const scale = button('Actual size',() => {
    image.style.width = '';
    const full = viewport.classList.toggle('actual');
    scale.textContent = full ? 'Fit to window' : 'Actual size';
    viewport.focus();
  });
  const zoom = button('2×',() => {
    viewport.classList.add('actual');
    image.style.width = 2 * source.naturalWidth + 'px';
    scale.textContent = 'Fit to window';
    viewport.focus();
  });
  const close = button('Close',() => dialog.close());
  dialog.append(group('row',el('strong','cut',source.alt),group('spacer'),scale,zoom,close),viewport);
  document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.showModal();
  close.focus();
}

const visible = new WeakMap();
const observer = window.IntersectionObserver && new IntersectionObserver(entries=>{
  for (const {target,isIntersecting} of entries) {
    if (!target.isConnected || isIntersecting) observer.unobserve(target);
    if (target.isConnected && isIntersecting) visible.get(target)?.();
  }
});
export function clearDiagrams() {
  observer?.disconnect();
  pending.length = 0;
}
function diagram(item, original) {
  const label = item.text || 'Problem diagram';
  if (!/^[0-9a-f]{64}$/.test(item.diagram || '')) {
    if (!original) return el('span','quiet',label);
    const fallback = button(label + ' · Copy original problem link',() => copy(original),'link');
    return fallback;
  }
  const b = button('Loading diagram…',null,'diagram');
  b.disabled = true;
  const retry = () => {
    b.disabled = true;
    b.textContent = 'Loading diagram…';
    pending.push({button:b,run:async () => {
      try {
        // Share in-flight requests and a small bounded cache across tab changes.
        const key = item.diagram;
        if (!diagrams.has(key)) {
          if (diagrams.size >= 4) diagrams.delete(diagrams.keys().next().value);
          diagrams.set(key,request('diagram',[key]).then(({png})=>{
            if (!png || png.length > 7*1024*1024 || !png.startsWith('iVBORw0KGgo')) throw Error('Not a PNG');
            return 'data:image/png;base64,' + png;
          }));
        }
        const img = el('img');
        img.alt = label;
        img.src = await diagrams.get(key);
        await img.decode();
        b.replaceChildren(img);
        b.setAttribute('aria-label','Enlarge ' + label);
        b.title = 'Enlarge diagram';
        b.onclick = () => enlarge(img);
      } catch {
        diagrams.delete(item.diagram);
        b.textContent = label + ' · Retry';
        b.title = 'Diagram unavailable. Retry or use the original problem link.';
        b.onclick = retry;
      } finally { b.disabled = false; }
    }});
    pump();
  };
  // Avoid downloading offscreen diagrams or diagrams in hidden split panes.
  if (observer) {
    visible.set(b,retry);
    observer.observe(b);
  } else queueMicrotask(retry);
  return b;
}

function addText(parent,text,math,literal) {
  if (literal || text.length > 32768) {parent.append(text);return;}
  // Match complete pairs within one text node. Never reinterpret code,
  // attributes, escaped currency or adjacent HTML as a formula.
  const pattern = /\${6}([\s\S]+?)\${6}|\${3}([\s\S]+?)\${3}|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)/g;
  let cursor = 0;
  for (const m of text.matchAll(pattern)) {
    if (math.length >= 500) break;
    parent.append(text.slice(cursor,m.index));
    const display = m[1] !== undefined || m[3] !== undefined;
    const value = m[1] ?? m[2] ?? m[3] ?? m[4];
    const span = el('span',display ? 'formula display' : 'formula',value);
    parent.append(span);
    if (value.length <= 4096) math.push({span,value,display});
    else span.classList.add('raw');
    cursor = m.index + m[0].length;
  }
  parent.append(text.slice(cursor));
}

async function typeset(math) {
  let katex;
  try { katex = (await import('./katex.js')).default; }
  catch { for (const {span} of math) span.classList.add('raw'); return; }
  let start = performance.now();
  for (const {span,value,display} of math) {
    if (!span.isConnected) continue;
    try {
      katex.render(value.replace(/\\style\s*\{[^{}]*\}/g,''),span,{displayMode:display,output:'mathml',trust:false,
        throwOnError:true,strict:'ignore',maxExpand:200,maxSize:12,macros:{}});
    } catch {
      span.classList.add('raw');
      span.textContent = value;
      span.title = 'Original TeX';
    }
    if (performance.now() - start > 8) {
      await new Promise(resolve=>requestAnimationFrame(()=>resolve()));
      start = performance.now();
    }
  }
  const story = math[0]?.span.closest('.story');
  if (story) fitting.observe(story);
}

// A formula wider than its column shrinks a little before it has to scroll.
const fitting = new ResizeObserver(entries => { for (const {target} of entries) fit(target); });
function fit(story) {
  const spans = [...story.querySelectorAll('.formula:not(.raw)')];
  for (const span of spans) span.style.fontSize = '';
  const wide = spans.map(span => [span,span.clientWidth / span.scrollWidth]).filter(([,share]) => share && share < .995);
  for (const [span,share] of wide) span.style.fontSize = Math.max(.68,share * .98) + 'em';
}

export function formatted(nodes,original) {
  const story = group('story rich');
  const math = [];
  function draw(parent,children,literal=false) {
    for (const item of children) {
      const kind = item.kind;
      if (kind === 'text') { addText(parent,item.text || '',math,literal);continue; }
      if (kind === 'img') { parent.append(diagram(item,original));continue; }
      let node;
      if (kind === 'link' && /^https:\/\//i.test(item.url || '')) {
        node = button('',()=>copy(item.url),'statementLink');
        node.title = 'Copy link: ' + item.url;
      } else if (kind === 'legacy' || kind === 'center') node = el('span',kind);
      else node = el(safe.has(kind) ? kind : 'span');
      if (kind === 'th' || kind === 'td') {
        if (item.cols > 1 && item.cols <= 64) node.colSpan = item.cols;
        if (item.rows > 1 && item.rows <= 64) node.rowSpan = item.rows;
      }
      if (item.children) draw(node,item.children,literal || kind === 'pre' || kind === 'code');
      if (kind === 'table') {
        const holder = group('statementTable',node);
        holder.tabIndex = 0;
        parent.append(holder);
      } else parent.append(node);
    }
  }
  draw(story,nodes);
  if (math.length) typeset(math);
  return story;
}

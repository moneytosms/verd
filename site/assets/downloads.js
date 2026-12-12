// Automatic-activation tabs. Keep focus and arrow keys local to this group.
(() => {
  const list = document.querySelector('#downloads [role="tablist"]');
  const tabs = Array.from(list.querySelectorAll('[role="tab"]'));
  const get = id => document.getElementById(id);
  const lead = get('pitch-copy');
  const start = get('quick-start');
  const terminal = {lead:lead.innerHTML, url:start.getAttribute('href'), label:start.firstElementChild.textContent};
  const desktop = {
    lead:'<b>Keep the statement beside your code.</b> Read the math, zoom into diagrams and run samples in the built-in editor. F4 toggles the statement. F6 puts the code first.',
    url:'guide/desktop.html', label:'Desktop walkthrough',
    frames:[
      ['paper','Read the statement and inspect diagrams','Light reader with the Pair Sum statement and array diagram'],
      ['editor','F4 puts the statement beside your code','Split statement and C++ editor'],
      ['tests','Run the tests. Compare expected and actual.','A wrong answer in the local tests pane'],
      ['stats','Export your progress as SVG, PNG or PDF','Stats with sample Codeforces and CSES results']
    ]
  };
  const browser = {
    lead:'<b>Start on the problem page.</b> Focus on Codeforces, copy samples or send a problem to a paired, running terminal or desktop client. Neovim users can copy a command.',
    url:'guide/companion.html', label:'Pair the extension',
    frames:[
      ['companion','Focus on the problem. Copy a sample.','Codeforces Focus fixture with sample input and output'],
      ['sent','Send it to a paired desktop','Simulated handoff showing Sent to Desktop'],
      ['paper','Pick up the statement in verd','Desktop reader with the same sample problem']
    ]
  };
  const views = {'tab-terminal':terminal, 'tab-desktop':desktop, 'tab-browser':browser};
  let view = terminal;
  function preview(step) {
    if (!view.frames) return;
    const count = view.frames.length;
    view.index = ((view.index || 0) + step + count) % count;
    const [file, cue, alt] = view.frames[view.index];
    const image = get('preview-image');
    get('preview-label').textContent = cue;
    image.alt = alt;
    get('preview-open').href = image.src = 'assets/' + file + '.png';
    get('preview-step').textContent = (view.index+1) + '/' + count + (view === desktop ? ' · Sample data' : ' · Simulated handoff');
    if (image.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      image.animate([{opacity:.4, transform:'translateY(5px)'}, {opacity:1, transform:'none'}], {duration:240});
    }
  }
  get('preview-forward').onclick = get('preview-next').onclick = () => preview(1);
  get('preview-back').onclick = () => preview(-1);
  function activate(selected) {
    for (const tab of tabs) {
      const active = tab === selected;
      tab.tabIndex = active ? 0 : -1;
      tab.setAttribute('aria-selected', String(active));
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
    }
    view = views[selected.id];
    lead.innerHTML = view.lead;
    start.href = view.url;
    start.firstElementChild.textContent = view.label;
    get('stage').hidden = get('now').hidden = view !== terminal;
    get('preview').hidden = get('preview-next').hidden = view === terminal;
    preview(0);
    selected.focus();
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activate(tab));
    tab.addEventListener('keydown', event => {
      const n = tabs.length;
      let next;
      switch (event.key) {
        case 'ArrowLeft': next = (index + n - 1) % n; break;
        case 'ArrowRight': next = (index + 1) % n; break;
        case 'Home': next = 0; break;
        case 'End': next = n - 1; break;
        default: return;
      }
      event.preventDefault();
      event.stopPropagation();
      activate(tabs[next]);
    });
  });
  list.hidden = false;
})();

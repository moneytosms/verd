// All screenshots link to their full-size originals. No simulated app controls.
(() => {
  const get = id => document.getElementById(id);
  const views = {
    editor: ['Pair Sum with math and a diagram beside a C++ editor.', 'F4 toggles the statement. F6 gives your code the full window.'],
    tests: ['Expected and actual output for a failing local sample.', 'Ctrl or Cmd + Enter saves your file and runs the local tests.'],
    paper: ['Light reader showing formatted math, an array diagram and a sample problem.', 'Keep the statement readable with adjustable type and a light or dark surface.'],
    stats: ['Progress panel showing local counts and export settings.', 'Export a local SVG, PNG or PDF. Including profile and problem links is optional.'],
    companion: ['Browser companion showing Solve in Verd and Copy sample on a sample page.', 'Focus hides the rest of the page. Send the problem to a paired, running client.']
  };
  function choices(selector, activate) {
    const buttons = [...document.querySelectorAll(selector)];
    buttons[0].parentElement.hidden = false;
    buttons.forEach((button,i) => {
      button.onclick = () => {
        buttons.forEach(b => b.setAttribute('aria-pressed', b === button));
        activate(button.dataset);
      };
      button.onkeydown = e => {
        const delta = {ArrowLeft:-1, ArrowRight:1}[e.key];
        if (!delta) return;
        e.preventDefault();
        const next = buttons[(i + delta + buttons.length) % buttons.length];
        next.focus();
        next.click();
      };
    });
  }
  choices('[data-view]', ({view}) => {
    const [alt, caption] = views[view];
    get('zoom').href = get('screen').src = 'assets/' + view + '.png';
    get('screen').alt = alt;
    get('caption').textContent = caption;
    get('sample').textContent = view === 'companion' ? 'Browser · simulated handoff' : 'Desktop · sample data';
  });
  const outcomes = {
    12: 'Both samples pass. A generator and a slow reference solution can test the cases you missed.',
    19: 'The stress runner finds 2. It’s even, but you can’t split it into two positive even numbers.',
    20: 'Save 2 as a custom test. It will run alongside the samples next time.',
    27: 'Require an even weight greater than 2. All three local tests pass. The official verdict is still up to the judge.'
  };
  document.head.appendChild(document.createElement('style')).textContent = window.VF.css;
  choices('[data-frame]', ({frame}) => {
    get('term').innerHTML = window.VF.f[frame];
    get('explain').textContent = outcomes[frame];
    const container = get('term').parentElement;
    container.scrollLeft = frame === '19' ? 0 : container.scrollWidth;
  });
  const initial = document.querySelector('[data-frame]');
  get('term').innerHTML = window.VF.f[initial.dataset.frame];
  get('term').parentElement.scrollLeft = get('term').parentElement.scrollWidth;
})();

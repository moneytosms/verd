import {$, pressed} from './ui.js';

// Highlight actual controls, never click through them. The tour has no CLI,
// storage or sample-workspace side effects. The underlying UI stays inert.
export function tour() {
  const tour = $('tour'), coach = $('coach'), highlight = $('highlight');
  const steps = [
    ['search','Find a problem','Press / to search. Paste a Codeforces or CSES URL and press Enter to open it directly.'],
    ['refresh','Fill your local catalog','Sync once to browse offline. Use the filters beside Sync to narrow by progress or rating.'],
    ['edit','Write your solution','Choose a language, then Start solving. The built-in editor opens your workspace file. Pick an external editor in Settings.'],
    ['run','Test before submitting','Run tests saves your draft and checks it locally. Open a failed case to compare the output. Only run code you trust.'],
    ['practice','Come back to a problem','Queue redo adds a prepared solution here. Inspect saved counterexamples in the second tab.'],
    ['stats','Export your progress','View local solves across both sources. Export a card as SVG, PNG or PDF. Personal links stay off unless you include them.'],
    ['setup','Connect a browser','Under Browser extension, enable the bridge and pair your key. Solve in verd opens a problem without running code.'],
    ['settings','Make it yours','Choose your theme, type size and Vim navigation. Start this tour again from Settings.']
  ];
  let index, wasFocused, fromSettings, priorScroll, original;
  function position() {
    if (!tour.open) return;
    const key = steps[index][0];
    const editing = key === 'edit';
    document.body.classList.toggle('showTools',!document.body.classList.contains('coding') && (editing || key === 'run'));
    document.body.classList.toggle('tourCatalog',key === 'search' || key === 'refresh');
    const target = editing ? ($('editor') || $('prepare')) : key === 'run' && !$('cancel').hidden ? $('cancel') : $(key);
    target.scrollIntoView({block:'nearest',inline:'nearest'});
    const r = target.getBoundingClientRect();
    const pad = 5, gap = 20, start = 14;
    Object.assign(highlight.style,{left:r.left-pad+'px',top:r.top-pad+'px',
      width:r.width+2*pad+'px',height:r.height+2*pad+'px'});
    const w = coach.offsetWidth, h = coach.offsetHeight;
    let x = r.right + gap, y = r.top + (r.height-h)/2;
    if (x+w > innerWidth-start) {
      x = r.left-w-gap;
      if (x < start) {
        x = r.left + (r.width-w)/2;
        y = r.top > h+gap ? r.top-h-gap : r.bottom+gap;
      }
    }
    coach.style.left = Math.max(start,Math.min(x,innerWidth-w-start)) + 'px';
    coach.style.top = Math.max(start,Math.min(y,innerHeight-h-start)) + 'px';
  }
  function show(step) {
    index = step;
    $('tourCount').textContent = 'Step ' + (index+1) + ' of ' + steps.length;
    $('tourTitle').textContent = steps[index][1];
    $('tourText').textContent = steps[index][2];
    $('back').disabled = index === 0;
    $('forward').textContent = index === steps.length-1 ? 'Finish' : 'Next';
    position();
    if (document.activeElement === $('back') && !index) $('forward').focus();
  }
  function start(e) {
    original = e.currentTarget;
    fromSettings = $('prefs').open;
    if (fromSettings) $('prefs').close();
    wasFocused = document.body.classList.contains('focus');
    if (wasFocused) { document.body.classList.remove('focus'); pressed($('panel'),false); }
    priorScroll = ['nav','aside','#reader'].map(s => [document.querySelector(s),document.querySelector(s).scrollTop]);
    tour.showModal();
    show(0);
    $('forward').focus();
    window.addEventListener('resize',position);
  }
  $('firstTour').onclick = $('tourStart').onclick = start;
  $('skip').onclick = () => tour.close();
  $('back').onclick = () => show(index-1);
  $('forward').onclick = () => index === steps.length-1 ? tour.close() : show(index+1);
  tour.onkeydown = e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      $(e.key === 'ArrowLeft' ? 'back' : 'forward').click();
    }
  };
  tour.onclose = () => {
    window.removeEventListener('resize',position);
    document.body.classList.remove('showTools','tourCatalog');
    if (wasFocused) { document.body.classList.add('focus'); pressed($('panel'),true); }
    if (fromSettings) $('prefs').showModal();
    original.focus({preventScroll:true});
    for (const [node,value] of priorScroll) node.scrollTop = value;
  };
}

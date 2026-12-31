import {$} from './ui.js';
import {show, page} from './pages.js';

// Highlight actual controls, never click through them. The tour has no CLI,
// storage or sample-workspace side effects. The underlying UI stays inert.
export function tour() {
  const tour = $('tour'), coach = $('coach'), highlight = $('highlight');
  const steps = [
    ['goHome','home','Start here','Home shows the problem you left off on, what is due for review, and a few to try next.'],
    ['search','problem','Find a problem','Type a name, a topic or a range like "dp 1200-1500". A pasted Codeforces or CSES link opens directly.'],
    ['refresh','problem','Fill the list','Press this once while online. The list, and every statement you open, then work offline.'],
    ['commands','problem','Go anywhere','This finds problems and commands from any screen, including the editor.'],
    ['practice','practice','Come back to hard ones','Problems you queue show up here when they are due, with any failing cases verd saved.'],
    ['stats','stats','See what to work on','Your rating, active days and the topics you solve least.'],
    ['setup','home','When you need help','Check your compilers and look up shortcuts. Your Codeforces handle goes in Settings, just below.']
  ];
  let index, fromSettings, original, before;
  function position() {
    if (!tour.open) return;
    const target = $(steps[index][0]);
    target.scrollIntoView({block:'nearest',inline:'nearest'});
    const r = target.getBoundingClientRect();
    const pad = 4, gap = 16, start = 12;
    Object.assign(highlight.style,{left:r.left-pad+'px',top:r.top-pad+'px',width:r.width+2*pad+'px',height:r.height+2*pad+'px'});
    const w = coach.offsetWidth, h = coach.offsetHeight;
    let x = r.right + gap, y = r.top;
    if (x+w > innerWidth-start) {
      x = r.right - w;
      y = r.bottom + gap;
    }
    coach.style.left = Math.max(start,Math.min(x,innerWidth-w-start)) + 'px';
    coach.style.top = Math.max(start,Math.min(y,innerHeight-h-start)) + 'px';
  }
  function go(step) {
    index = step;
    const [,where,title,text] = steps[index];
    if (page() !== where) show(where);
    $('tourCount').textContent = (index+1) + ' of ' + steps.length;
    $('tourTitle').textContent = title;
    $('tourText').textContent = text;
    $('back').disabled = index === 0;
    $('forward').textContent = index === steps.length-1 ? 'Done' : 'Next';
    position();
    if (document.activeElement === $('back') && !index) $('forward').focus();
  }
  $('tourStart').onclick = () => {
    original = document.activeElement;
    before = page();
    fromSettings = $('prefs').open;
    if (fromSettings) $('prefs').close();
    document.body.classList.add('touring');
    tour.showModal();
    go(0);
    $('forward').focus();
    window.addEventListener('resize',position);
  };
  $('skip').onclick = () => tour.close();
  $('back').onclick = () => go(index-1);
  $('forward').onclick = () => index === steps.length-1 ? tour.close() : go(index+1);
  tour.onkeydown = e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      $(e.key === 'ArrowLeft' ? 'back' : 'forward').click();
    }
  };
  tour.onclose = () => {
    window.removeEventListener('resize',position);
    document.body.classList.remove('touring');
    show(before);
    if (fromSettings) $('prefs').showModal();
    original?.focus({preventScroll:true});
  };
}

import {$, el} from './ui.js';
import {show} from './pages.js';
export function practice() { $('review').append(el('h1','','Review')); $('practice').onclick = () => show('practice'); }

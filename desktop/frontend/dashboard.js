import {$, el} from './ui.js';
import {show} from './pages.js';
export function dashboard() { $('dashboard').append(el('h1','','Progress')); $('stats').onclick = () => show('stats'); }

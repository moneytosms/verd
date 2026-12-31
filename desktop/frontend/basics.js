import {el, group, button, copy, load, pressed} from './ui.js';

// The lines everybody looks up in their first weeks: how a program gets its input.
const python = [
  ['One number','n = int(input())'],
  ['Several numbers on one line','a, b, c = map(int, input().split())'],
  ['A line of numbers, as a list','a = list(map(int, input().split()))'],
  ['A word or a line of text','s = input()'],
  ['Several lines, one after another','n = int(input())\nfor i in range(n):\n    a, b = map(int, input().split())'],
  ['Print a list on one line','print(*a)'],
  ['Join text and a number','print(s[0] + str(n))']];
const cpp = [
  ['One number','int n;\ncin >> n;'],
  ['Several numbers','int a, b, c;\ncin >> a >> b >> c;'],
  ['A list of n numbers','vector<int> a(n);\nfor (int &x : a) cin >> x;'],
  ['A word','string s;\ncin >> s;'],
  ['A whole line with spaces','string line;\ngetline(cin >> ws, line);'],
  ['Numbers past two billion','long long n;\ncin >> n;'],
  ['Print a list on one line','for (int x : a) cout << x << " ";']];
const tongues = {python:['Python',python,'input() reads one line, always as text. split() cuts it at the spaces, and map(int, …) turns every piece into a number.'],
  cpp:['C++',cpp,'cin skips spaces and line ends by itself, so it does not matter how the numbers are spread over lines.']};
export function basics() {
  const box = group('basics');
  const show = key => {
    const [,rows,note] = tongues[key], list = el('dl');
    const tabs = group('segments',...Object.entries(tongues).map(([k,[name]]) => { const b = button(name,() => { show(k); box.querySelector('[aria-pressed=true]').focus(); },''); pressed(b,k === key); return b; }));
    tabs.setAttribute('role','group');
    tabs.setAttribute('aria-label','Language');
    for (const [what,code] of rows) {
      const take = button('',() => copy(code),'link','copy'), dd = el('dd');
      take.title = 'Copy';
      take.setAttribute('aria-label','Copy: ' + what);
      dd.append(el('pre','',code),take);
      list.append(el('dt','',what),dd);
    }
    box.replaceChildren(tabs,el('p','quiet',note),list);
  };
  const last = load('langs',{})[''];
  show(last === 'cpp' || last === 'c' ? 'cpp' : 'python');
  return box;
}
export function openBasics() {
  document.getElementById('setup').click();
  const sheet = document.getElementById('basics');
  sheet.querySelector('.basics').replaceWith(basics());
  sheet.scrollIntoView({block:'start'});
  sheet.querySelector('[aria-pressed=true]').focus({preventScroll:true});
}

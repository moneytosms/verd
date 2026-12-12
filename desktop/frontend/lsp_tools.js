import {button, el, group, message, request} from './ui.js';

// An explicit choice, not a side effect of enabling automatic suggestions.
export function languageToolsUI() {
  const box = el('details');
  box.id = 'languageTools';
  const status = el('p', 'quiet');
  status.setAttribute('role', 'status');
  const content = group('');
  box.append(el('summary', '', 'Language servers'), content, status);
  let busy = false;
  async function update(args = []) {
    if (busy) return;
    busy = true;
    const controls = [...content.querySelectorAll('button')];
    controls.forEach(b => b.disabled = true);
    status.textContent = args[1] === 'pyright' ? 'Waiting for approval and checking Pyright…' : '';
    try {
      const change = args.length && await request('languageTools', args);
      const data = await request('languageTools');
      content.replaceChildren();
      for (const [key, name] of [['cpp','C / C++'], ['python','Python']]) {
        const row = group('actions');
        const action = (label, mode) => {
          const b = button(label, () => update([key, mode]), 'secondary');
          b.setAttribute('aria-label', name + ': ' + label);
          row.append(b);
        };
        if (key === 'cpp') action('Choose clangd…', 'clangd');
        else if (data.node && data.python !== 'Pyright ' + data.version) action('Install Pyright ' + data.version, 'pyright');
        if (data[key] !== 'System') action('Use system', 'system');
        const custom = el('details');
        const choices = group('actions');
        custom.append(el('summary', 'quiet', 'Custom executable'), choices);
        for (const [text, mode] of [['No arguments…','plain'], ['With --stdio…','stdio']]) {
          const b = button(text, () => update([key, mode]), 'link');
          b.setAttribute('aria-label', name + ': ' + text);
          choices.append(b);
        }
        content.append(el('p', '', name + ' · ' + data[key]), row, custom);
        if (key === 'cpp') content.append(el('small', 'quiet', 'For clangd, use LLVM on macOS or your Linux package manager.'));
        else if (!data.node) content.append(el('small', 'quiet', 'Add Node.js 18+ to PATH to install Pyright.'));
      }
      status.textContent = change?.changed ? 'Saved. Code intelligence follows the setting above.' : '';
    } catch (e) {
      status.textContent = message(e);
    } finally {
      controls.forEach(b => b.disabled = false);
      busy = false;
    }
  }
  box.ontoggle = () => { if (box.open) update(); };
  return box;
}

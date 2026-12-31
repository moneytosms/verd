// The part of vimrc that Vim mappings need: map commands and the leader.
export const fitsVimrc = text => new TextEncoder().encode(text).length <= 4096 && !text.includes('\0');

const commands = {map:[],noremap:[],nmap:['normal'],nnoremap:['normal'],imap:['insert'],inoremap:['insert'],vmap:['visual'],vnoremap:['visual'],xmap:['visual'],xnoremap:['visual']};
// Vim ignores case inside <>; the editor's key names do not.
const names = Object.fromEntries(['CR','Esc','Space','BS','Tab','Del','Ins','Left','Right','Up','Down','Home','End','PageUp','PageDown']
  .map(name => [name.toLowerCase(),name]));
Object.assign(names,{enter:'CR',return:'CR'});

// Throws on a key name it does not know.
function notation(text, leader) {
  return text.replace(/<([A-Za-z][\w-]*)>/g,(_,inner) => {
    const word = inner.toLowerCase();
    if (word === 'leader') return leader;
    if (word === 'lt') return '<';
    if (word === 'bar') return '|';
    if (word === 'nop') return '';
    const [,mods,key] = /^((?:[csam]-)*)(.+)$/i.exec(inner);
    const held = mods.toUpperCase();
    const name = names[key.toLowerCase()] || (/^f\d\d?$/i.test(key) ? key.toUpperCase() :
      held && key.length === 1 ? (held.includes('S-') ? key.toUpperCase() : key.toLowerCase()) : '');
    if (!name) throw Error('key');
    return '<' + held + name + '>';
  });
}

export function parseVimrc(source = '') {
  const maps = [], bad = [];
  let leader = '\\';
  source.split('\n').forEach((raw,i) => {
    const text = raw.trim();
    if (!text || text.startsWith('"')) return;
    try {
      const set = /^:?let\s+(?:g:)?mapleader\s*=\s*(["'])(.+)\1$/.exec(text);
      if (set) {
        const value = set[2].replace(/^\\</,'<');
        leader = value === ' ' || /^<space>$/i.test(value) ? '<Space>' : value;
        if (leader !== '<Space>' && leader.length !== 1) { leader = '\\'; throw Error('leader'); }
        return;
      }
      const [,command,from,to] = /^:?(\S+)\s+(?:<(?:silent|nowait)>\s*)*(\S+)\s+(.+)$/i.exec(text) || [];
      if (!Object.hasOwn(commands,command)) throw Error('command');
      const [ctx] = commands[command];
      const lhs = notation(from,leader);
      // An ex name would replace :w and friends; Space in insert mode would stop every space.
      if (!lhs || lhs.length > 1 && lhs.startsWith(':') || ctx === 'insert' && lhs.startsWith('<Space>')) throw Error('keys');
      const rhs = notation(to,leader).replace(/ /g,'<Space>');
      maps.push({lhs,rhs,ctx,noremap:command.includes('nore')});
    } catch { bad.push({line:i + 1,text}); }
  });
  return {maps,bad};
}

// A mapping typed as a command, added to the file or taken out of it: [text, what to say].
export function withMapping(source, line) {
  const [,name,keys = '',rest = ''] = /^(\S+)\s*(\S*)\s*(.*)$/.exec(line);
  if (!keys) return [undefined,'Your mappings are in Settings, under Vim keys.'];
  const of = raw => { const m = /^\s*:?(\w+)\s+(?:<(?:silent|nowait)>\s*)*(\S+)/i.exec(raw); return m && Object.hasOwn(commands,m[1]) ? [String(commands[m[1]]),m[2]] : []; };
  const kept = source.split('\n').filter(raw => { const [mode,from] = of(raw); return from !== keys || name !== 'unmap' && mode !== String(commands[name]); }).join('\n').trimEnd();
  if (name === 'unmap') return kept === source.trimEnd() ? [undefined,'No mapping for ' + keys + '.'] : [kept,'Mapping for ' + keys + ' removed.'];
  if (!rest || parseVimrc(line).bad.length) return [undefined,'Can’t read that mapping. Try imap jk <Esc>.'];
  const text = (kept ? kept + '\n' : '') + line;
  return fitsVimrc(text) ? [text,'Mapping kept. Change it in Settings, under Vim keys.'] : [undefined,'Too many mappings to keep.'];
}

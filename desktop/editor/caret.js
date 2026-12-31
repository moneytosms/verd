// Where a fresh solution should start: inside solve or main, not on line one.
const skip = /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\/|[{}]/g;

// The same, with every bracket.
export const tokens = new RegExp(skip.source.replace('[{}]','[{}()[\\]]'),'g');

// Returns an offset into the source (LF line endings), or -1.
export function entryPoint(source, python) {
  return python ? indented(source) : braced(source);
}
function braced(source) {
  for (const name of ['solve','main']) {
    // A definition, not a call: nothing but a signature before the brace.
    const head = new RegExp('\\b' + name + '\\s*\\([^;{}]*?\\)[^;{}()=]*\\{').exec(source);
    if (!head) continue;
    const open = head.index + head[0].length;
    skip.lastIndex = open;
    let depth = 1, close = -1, m;
    while (depth && (m = skip.exec(source))) {
      if (m[0] === '{') depth++;
      else if (m[0] === '}' && !--depth) close = m.index;
    }
    if (close < 0) continue;
    return inside(source,open,close);
  }
  return -1;
}
function indented(source) {
  for (const name of ['solve','main']) {
    const head = new RegExp('^([ \\t]*)def\\s+' + name + '\\s*\\(.*$','m').exec(source);
    if (!head) continue;
    const open = head.index + head[0].length;
    let close = open;
    for (const line of source.slice(open + 1).split('\n')) {
      if (line.trim() && line.length - line.trimStart().length <= head[1].length) break;
      close += line.length + 1;
    }
    return inside(source,open,Math.min(close,source.length));
  }
  return -1;
}
function inside(source, open, close) {
  let at = open, last = -1, blank = -1;
  // The first line is what follows the brace; the last is the closing indent.
  const lines = source.slice(open,close).split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i], end = at + line.length;
    if (i && i < lines.length - 1 || i && line.trim()) {
      if (!line.trim()) { if (line && blank < 0) blank = end; }
      else if (!/^\s*(return\b|pass\s*$)/.test(line)) last = at + line.trimEnd().length;
    }
    at = end + 1;
  }
  return blank >= 0 ? blank : last >= 0 ? last : open;
}

// Bundle against pinned local inputs; no fetches, source maps or runtime CDN.
import {build} from 'esbuild';
import {readFileSync, writeFileSync, readdirSync, unlinkSync} from 'node:fs';
import {basename} from 'node:path';
import {gzipSync} from 'node:zlib';

const outdir='../frontend';
// Vim's character classes, which the package passes to JavaScript as they are.
const classes={name:'vim-classes',setup(b){b.onLoad({filter:/codemirror-vim-core[\\/]vim\.js$/},args=>{
  const from="if (nextChar in escapes) {", text=readFileSync(args.path,'utf8');
  if (text.split(from).length!==2) throw Error('The Vim package changed: check its character classes');
  // Small things a daily Vim user notices: \v\= is a plain "=", G ignores the final line
  // break, "ap" at the end takes the blank line before, and a short yank says nothing.
  let core=text;
  for (const [a,b] of [
    ["if (nextChar === '}' ||","if (nextChar === '=' && specials === modes.v) return '=';\n        if (nextChar === '}' ||"],
    ["var lineNum = motionArgs.forward ? cm.lastLine() : cm.firstLine();","var lineNum = motionArgs.forward ? cm.lastLine() : cm.firstLine();\n      if (motionArgs.forward && lineNum > cm.firstLine() && !cm.getLine(lineNum)) lineNum--;"],
    ["isEmpty(i) == startState || i == line) {\n        if (isBoundary(i, -1","isEmpty(i) == startState) {\n        if (isBoundary(i, -1"],
    ["var startState = isEmpty(line);\n    for (i = line; i <= max","if (line < max && isEmpty(max)) max--;\n    var startState = isEmpty(line);\n    for (i = line; i <= max"],
    // Where a mark stood, for vim.js: it outlives the text under it.
    ["if (markName) updateMark(cm, vim, markName, cm.getCursor());","if (markName) { updateMark(cm, vim, markName, cm.getCursor()); vim.marks[markName].stood = vim.marks[markName].offset; }"],
    // In a replacement & is the whole match, and \U \L \u \l \E change case.
    ["      } else if (escapeNextChar) {\n        // At any point","      } else if (c === '&' && !escapeNextChar) {\n        out.push('$&');\n      } else if (escapeNextChar) {\n        // At any point"],
    ["          } else if (n !== '/' && n !== '\\\\') {\n            out.push('\\\\');","          } else if (n && 'ULEule'.includes(n)) {\n            out.push('\\uE000');\n          } else if (n !== '/' && n !== '\\\\' && n !== '&') {\n            out.push('\\\\');"],
    ["      var unmodifiedLineNumber = searchCursor.to().line;\n      searchCursor.replace(newText);","      var held = '', once = '';\n      newText = newText.replace(/\\uE000([ULEule])|[^\\uE000]/gu, function(t, k) {\n        if (k) { if ('UL'.includes(k)) held = k; else if (k === 'E') held = ''; else once = k; return ''; }\n        var how = (once || held).toUpperCase(); once = '';\n        return how === 'U' ? t.toUpperCase() : how === 'L' ? t.toLowerCase() : t;\n      });\n      var unmodifiedLineNumber = searchCursor.to().line;\n      searchCursor.replace(newText);"],
    // "." types again only where its command got as far as typing: after cgn with no
    // match left there is nothing to change.
    ["        repeatCommand();\n      }\n      repeatInsert(repeat);","        repeatCommand();\n      }\n      if (repeatForInsert || vim.insertMode) repeatInsert(repeat);"],
    ["      // No matches.\n      if (!next) {\n        return;","      // No matches.\n      if (!next) {\n        showConfirm(cm, 'Pattern not found: ' + query.source);\n        return;"],
    // Asks in the words that were typed: \1 and &, not $1 and $&.
    ["dom('strong', replaceWith)","dom('strong', replaceWith.replace(/\\$(\\d|[$&])/g, function(_, x) { return x > '' && x >= '0' && x <= '9' ? '\\\\' + x : x; }).replace(/\\uE000/g, '\\\\'))"],
    // Ctrl+W starts a move between panes; alone it would end there.
    ["    { keys: '<C-w>', type: 'idle', context: 'normal' },\n",""],
    // Ctrl+W and Ctrl+U while typing correct a slip; what was yanked stays.
    ["vimGlobalState.registerController.pushText(\n          args.registerName, 'delete', text,","if (!vim.insertMode) vimGlobalState.registerController.pushText(\n          args.registerName, 'delete', text,"],
    // Leaving a block insert puts the cursor back at the corner of the block, and lines
    // too short to reach the block get nothing.
    ["selectForInsert(cm, head, height);","selectForInsert(cm, head, height);\n      vim.blockCorner = insertAt == 'startOfSelectedArea' && height > 1 ? head : null;\n      if (vim.blockCorner) {\n        var own = cm.listSelections().filter(function(s, i) { return !i || s.head.ch === head.ch && cm.getLine(s.head.line).length > head.ch; });\n        cm.setSelections(own, 0);\n      }"],
    ["cm.setCursor(cm.getCursor().line, cm.getCursor().ch-1);","if (vim.blockCorner) cm.setCursor(vim.blockCorner);\n      else cm.setCursor(cm.getCursor().line, cm.getCursor().ch-1);\n      vim.blockCorner = null;"],
    // What was typed is kept as vim.js saw it happen beside the cursor, closing brackets and
    // all, so "." and macros write the same thing again. Backspace is one of those changes.
    ["        if (lastChange.ignoreCount > 1) {","        if (changeObj.near === 0) {\n        } else if (changeObj.near && !cm.state.overwrite) {\n          if (lastChange.maybeReset) { lastChange.changes = []; lastChange.maybeReset = false; }\n          lastChange.changes.push({near:changeObj.near});\n        } else if (lastChange.ignoreCount > 1) {"],
    ["      lastChange.changes.push(new InsertModeKey(keyName, e));","      if (vimApi.typedKeys?.()) lastChange.changes.push(new InsertModeKey(keyName, e));"],
    ["        } else if (typeof change == \"string\") {\n          cm.replaceSelection(change);","        } else if (change.near) {\n          vimApi.typeNear(cm, change.near);\n        } else if (typeof change == \"string\") {\n          cm.replaceSelection(change);"],
    // P, like p, ends on the last character it put down.
    ["text.length - (actionArgs.after ? 1 : 0)","text.length - 1"],
    // Ctrl+W and Ctrl+U while typing are part of the typing, not the command to repeat.
    ["      if (macroModeState.isPlaying) { return; }\n      vim.lastEditInputState = inputState;","      if (macroModeState.isPlaying || vim.insertMode) { return; }\n      vim.lastEditInputState = inputState;"],
    // The letters of a mapping such as jk were never part of the text.
    ["          for (var i = 0; i < selections.length; i++) {\n            var here = selections[i].head;","          cm.unrecorded = true;\n          for (var i = 0; i < selections.length; i++) {\n            var here = selections[i].head;"],
    ["          vimGlobalState.macroModeState.lastInsertModeChanges.changes.pop();","          cm.unrecorded = false;\n          vimGlobalState.macroModeState.lastInsertModeChanges.changes.splice(-changeQueue.inserted.length);"],
    ["insertModeChangeRegister.setText(lastChange.changes.join(''));","insertModeChangeRegister.setText(vimApi.typedText(lastChange.changes));"],
    ["showConfirm(cm, lineCount + ' lines yanked'","if (lineCount > 2) showConfirm(cm, lineCount + ' lines yanked'"]
  ]) {
    if (core.split(a).length!==2) throw Error('The Vim package changed: '+a);
    core=core.replace(a,()=>b);
  }
  return {contents:core.replace(from,"var sets = {a:'[A-Za-z]',A:'[^A-Za-z]',l:'[a-z]',L:'[^a-z]',u:'[A-Z]',U:'[^A-Z]',x:'[0-9A-Fa-f]',X:'[^0-9A-Fa-f]',h:'[A-Za-z_]',H:'[^A-Za-z_]',o:'[0-7]','=':'?'};\n        if (Object.hasOwn(sets,nextChar)) return sets[nextChar];\n        "+from),loader:'js'};
});}};
const buildResult=await build({
  entryPoints:{'cm-editor':'code.js'},outdir,format:'esm',target:'es2020',
  plugins:[classes],bundle:true,splitting:true,minify:true,charset:'ascii',chunkNames:'cm-[name]-[hash]',
  legalComments:'none',metafile:true,write:false
});
const packages = new Set(['esbuild']);
for (const file of Object.keys(buildResult.metafile.inputs)) {
  const parts=file.match(/^node_modules\/((?:@[^/]+\/)?[^/]+)\//);
  if (parts) packages.add(parts[1]);
}
const licenses=[...packages].sort().map(name=>{
  const dir='node_modules/'+name;
  const meta=JSON.parse(readFileSync(dir+'/package.json'));
  const license=readdirSync(dir).find(n=>/^licen[sc]e(\.md|\.txt)?$/i.test(n));
  if (!license) throw Error('No license text: '+name);
  return name+' '+meta.version+'\n\n'+readFileSync(dir+'/'+license,'utf8').trim();
});
// The standalone native executable embeds frontend/*.js. Keep license notices
// in that distributable too, even when there is no adjacent source tree.
const notice=licenses.join('\n\n------\n\n')+'\n';
if (notice.includes('*/')) throw Error('Unsafe license comment');
const editor=buildResult.outputFiles.find(o=>basename(o.path)==='cm-editor.js');
editor.contents=Buffer.concat([editor.contents,Buffer.from('/*!\n'+notice+'*/\n')]);
const bytes=buildResult.outputFiles.reduce((sum,f)=>sum+f.contents.length,0);
if (bytes>1150000||buildResult.outputFiles.some(f=>f.contents.length>520000)) throw Error('Editor bundle size limit');
for (const f of readdirSync(outdir)) {
  if (/^cm-(?:editor|(?:chunk|vim|intelligence|cpp|python|java|rust|go|javascript)-[A-Z0-9]+)\.js$/.test(f) && !buildResult.outputFiles.some(o=>basename(o.path)===f)) unlinkSync(outdir+'/'+f);
}
for (const file of buildResult.outputFiles) {
  console.log(basename(file.path),file.contents.length,'bytes, gzip',gzipSync(file.contents).length);
  writeFileSync(file.path,file.contents);
}
writeFileSync('LICENSES.txt',notice);

// MathML is drawn by the WebView, not by a downloaded font or remote script.
// Import this separate bundle only when a statement contains a formula.
const math = await build({
  entryPoints:['node_modules/katex/dist/katex.mjs'], format:'esm', target:'es2020',
  bundle:true, minify:true, charset:'ascii', legalComments:'none', write:false
});
const katex = JSON.parse(readFileSync('node_modules/katex/package.json'));
const copyright = readFileSync('node_modules/katex/LICENSE','utf8');
if (copyright.includes('*/')) throw Error('Unsafe license comment');
const katexBytes = Buffer.concat([math.outputFiles[0].contents,
  Buffer.from('/*! KaTeX '+katex.version+'\n'+copyright+'*/\n')]);
if (katexBytes.length > 350000) throw Error('Math bundle size limit');
writeFileSync(outdir+'/katex.js',katexBytes);
console.log('katex.js',katexBytes.length,'bytes, gzip',gzipSync(katexBytes).length);

// Exercise the Go CLI in a fresh temporary HOME. A tiny test adapter replaces
// only the native Wails transport. It cannot pass arbitrary args to a shell.
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');

module.exports = async function offline(page, snapshot, executable) {
  const cli = path.resolve(executable);
  const home = fs.mkdtempSync(path.join(os.tmpdir(),'verd-webview-'));
  const env = {PATH:process.env.PATH,HOME:home,XDG_CONFIG_HOME:path.join(home,'config'),
    XDG_CACHE_HOME:path.join(home,'cache'),XDG_DATA_HOME:path.join(home,'data'),TERM:'xterm-256color'};
  let solution;
  const ok = result => ({schema_version:1,ok:true,result});
  const failures = [];
  try {
    await page.exposeFunction('offlineLesson', (action,args) => {
      let argv, input;
      switch(action) {
        case 'preferences':return ok({exists:false});
        case 'handoff':return ok({id:''});
        case 'dirty':return ok({});
        case 'doctor': case 'list':argv=[action]; break;
        case 'problem':argv=['problem','0First'];break;
        case 'edit':argv=['edit','0First','--lang','python'];break;
        case 'read': case 'save':
          assert.equal(args[0],solution);
          argv=[action,'0First','--lang','python'];
          if (action === 'save') {
            assert.match(args[1],/^[a-f0-9]{64}$/);
            argv.push('--revision',args[1]);
            input = args[2];
          }
          argv.push('--expect-path',solution);
          break;
        case 'test':
          assert.ok(solution);
          assert.equal(args[0],solution);
          argv=['test',solution];
          break;
        default:failures.push(action);throw Error('Unexpected action: ' + action);
      }
      let stdout;
      try { stdout = execFileSync(cli,['api',...argv],{env,cwd:home,input,timeout:15000,encoding:'utf8'}); }
      catch (err) {
        if (!err.stdout) throw err;
        stdout = err.stdout;
      }
      const response = JSON.parse(stdout);
      if (!response.ok) failures.push(response.error.message);
      if (action === 'edit') solution = response.result.path;
      return response;
    });
    await page.addInitScript(() => window.go = {main:{App:{Request:(...args) => window.offlineLesson(...args)}}});
    await page.goto('https://verd.invalid/index.html');
    await page.click('#start');
    await page.waitForSelector('#content .case');
    assert.equal(await page.locator('#content .case').count(),3);
    await snapshot('lesson');
    await page.selectOption('#language','python');
    await page.click('#prepare');
    await page.waitForSelector('.cm-content[contenteditable=true]');
    await snapshot('starter');
    await page.click('#run');
    await page.waitForSelector('.tests h3:has-text("Wrong answer")');
    await page.click('#editor');
    await page.click('.cm-content');
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+a' : 'Control+a');
    await page.keyboard.insertText('n, k = map(int, input().split())\nprint((n + k - 1) // k)\n');
    await page.click('#run');
    await page.waitForSelector('.tests h3:has-text("Passed")');
    assert.match(await page.textContent('.tests h3'),/3\/3/);
    await snapshot('solved');
    assert.deepEqual(failures,[]);
    console.log('PASS: real offline CLI through test transport, Python starter → WA → editor save → 3/3 AC');
  } finally { fs.rmSync(home,{recursive:true,force:true}); }
};

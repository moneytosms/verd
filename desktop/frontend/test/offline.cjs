// Exercise the Go CLI in a fresh temporary HOME. A tiny test adapter replaces
// only the native Wails transport. It cannot pass arbitrary args to a shell.
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');

module.exports = async open => {
  const cli = path.resolve(process.env.VERD_UI_CLI);
  const home = fs.mkdtempSync(path.join(os.tmpdir(),'verd-webview-'));
  const env = {PATH:process.env.PATH,HOME:home,XDG_CONFIG_HOME:path.join(home,'config'),
    XDG_CACHE_HOME:path.join(home,'cache'),XDG_DATA_HOME:path.join(home,'data'),TERM:'xterm-256color'};
  let solution;
  const ok = result => ({schema_version:1,ok:true,result});
  const failures = [];
  const {page,errors,close} = await open();
  try {
    await page.exposeFunction('offlineLesson', (action,args) => {
      let argv, input, direct = false; // redo is a normal command with JSON output
      switch(action) {
        case 'preferences':return ok({exists:false});
        case 'handoff':return ok({id:''});
        case 'dirty':return ok({});
        case 'doctor': case 'list': case 'catalog': case 'insights':argv=[action]; break;
        case 'languageTools':return ok({});
        case 'redo':assert.deepEqual(args,['list']);argv=['redo','list','--json'];direct=true;break;
        case 'cases':assert.deepEqual(args,['list',solution]);argv=[action,...args];break;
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
      try { stdout = execFileSync(cli,direct ? argv : ['api',...argv],{env,cwd:home,input,timeout:15000,encoding:'utf8'}); }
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
    await page.reload();
    await page.click('button:has-text("Start the lesson")');
    await page.waitForSelector('#detail .samples .case');
    assert.equal(await page.locator('#detail .samples .case').count(),3);
    await page.selectOption('#language','python');
    await page.click('#prepare');
    await page.waitForSelector('.cm-content[contenteditable=true]');
    await page.click('#run');
    await page.waitForSelector('#testOutput:has-text("Wrong answer")');
    await page.click('.cm-content');
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+a' : 'Control+a');
    await page.keyboard.insertText('n, k = map(int, input().split())\nprint((n + k - 1) // k)\n');
    // Running saves the edit first.
    await page.click('#run');
    await page.waitForSelector('#testOutput:has-text("All tests passed, 3 of 3")');
    // Home moves on from a finished lesson, and nothing keeps pointing back to it.
    await page.click('[data-view=home], #homeOpen, nav button:has-text("Home")');
    await page.waitForSelector('#homeLead:has-text("Lesson done")');
    assert.equal(await page.isVisible('#running'),false);
    assert.deepEqual(failures,[]);
    assert.deepEqual(errors,[]);
  } finally { await close(); fs.rmSync(home,{recursive:true,force:true}); }
};

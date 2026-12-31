// Editor options, find and replace, and the Vim mode indicator.
module.exports = async (open,assert) => {
  const {page,errors,close} = await open({width:840,height:570});
  try {
    const press = k => page.keyboard.press(k);
    const text = s => page.locator(s).first().textContent();
    const saved = () => page.evaluate(() => JSON.parse(window.calls.filter(c => c[0] === 'savePreferences').at(-1)[1][0]));
    await page.click('[data-view=library]');
    await page.click('.problem');
    await page.click('#prepare');
    await page.waitForSelector('.cm-content[contenteditable=true]');

    // The largest text on a small laptop gets the small window's layout: code across the
    // whole width, and a result whose input and output are in sight.
    await page.setViewportSize({width:1000,height:640});
    await page.waitForFunction(() => document.querySelector('#task').offsetParent);
    await page.evaluate(() => { const s = document.querySelector('#size'); s.value = '20'; s.dispatchEvent(new Event('change')); });
    await page.waitForFunction(() => document.querySelector('.stacked #task')?.offsetParent && document.querySelector('#statementToggle span').offsetParent);
    await page.click('#run');
    await page.waitForSelector('.tp-cols');
    const seen = await page.evaluate(() => document.querySelector('.tp-cols').getBoundingClientRect().bottom <= innerHeight);
    assert.ok(seen,'the test table is out of sight');
    assert.equal(await page.isVisible('#task'),false,'the statement makes way for results');
    await page.click('#tests');
    assert.equal(await page.isVisible('#task'),true);
    await page.evaluate(() => { const s = document.querySelector('#size'); s.value = '16'; s.dispatchEvent(new Event('change')); });
    await page.setViewportSize({width:840,height:570});
    // One popover holds every option; Escape returns focus to its button.
    await page.click('#editorOptions');
    const fits = await page.evaluate(() => { const r = document.getElementById('editorPanel').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; });
    assert.ok(fits,'editor options run off the window');
    const size = () => page.evaluate(() => getComputedStyle(document.querySelector('.cm-content')).fontSize);
    assert.equal(await size(),'15px');
    await page.click('#editorPanel [aria-label="Larger code"]');
    assert.equal(await size(),'16px');
    await press('Control+=');
    assert.equal(await size(),'17px');
    await press('Control+0');
    assert.equal(await size(),'15px');
    // Large text switched wrapping on; back at the usual size it is off again.
    assert.equal(await page.locator('.cm-lineWrapping').count(),0);
    await page.click('#editorPanel [data-pref=wrap]');
    await page.waitForSelector('.cm-content.cm-lineWrapping');
    await page.click('#editorPanel [data-pref=relative]');
    await page.click('#editorPanel [data-value="2"]');
    const prefs = await saved();
    assert.deepEqual([prefs.codeSize,prefs.wrap,prefs.relative,prefs.indent],[15,true,true,'2']);
    await press('Escape');
    assert.equal(await page.isVisible('#editorPanel'),false);
    assert.equal(await page.evaluate(() => document.activeElement.classList.contains('cm-content')),true);
    // Typing with the options open goes into the code and never fires a shortcut.
    const runs = await page.evaluate(() => window.calls.filter(c => c[0] === 'test').length);
    await page.click('#editorOptions');
    await page.keyboard.type('typed');
    assert.match(await page.textContent('.cm-content'),/typed/);
    await page.click('#editorOptions');
    await page.click('#editorPanel .actions button');
    await page.click('#themeList [data-theme=nord]');
    await page.keyboard.type('themed');
    assert.match(await page.textContent('.cm-content'),/themed/);
    assert.equal(await page.evaluate(() => window.calls.filter(c => c[0] === 'test').length),runs);

    // Settings shows the same values.
    await page.click('#settings');
    assert.equal(await page.isChecked('#prefs [data-pref=wrap]'),true);
    await press('Escape');

    // The status line shows the mode, a half-typed command, and turns Vim off.
    assert.ok(await page.isHidden('#vimMode'));
    await page.evaluate(() => document.querySelector('#vimMode').click());
    await page.waitForFunction(() => document.getElementById('vimMode').textContent === 'NORMAL');
    await page.click('.cm-content');
    await press('i');
    assert.equal(await text('#vimMode'),'INSERT');
    await press('Escape');
    await page.keyboard.type('2d');
    assert.equal(await text('#vimMode'),'NORMAL 2d');
    await press('Escape');
    assert.equal(await text('#vimMode'),'NORMAL');
    await page.keyboard.type(':run');
    await press('Enter');
    await page.waitForFunction(() => window.calls.some(c => c[0] === 'test'));
    await page.click('#vimMode');
    assert.equal(await text('#vimMode'),'Vim off');

    // Typing right under an error message keeps the line break after it.
    const lines = () => page.locator('.cm-line').allTextContents();
    const source = await lines();
    await page.evaluate(() => document.querySelector('.cm-content').focus());
    await press('Control+a'); await press('Backspace');
    // Contest macros keep their indentation, and a closing brace typed by hand is not doubled.
    await page.keyboard.type('void solve() {\nfors(i, n) s[i] = a[i];\nint k = 0;\n}\n');
    assert.deepEqual((await lines()).map(l => l.replace(/^\s+/,'>')),['void solve() {','>fors(i, n) s[i] = a[i];','>int k = 0;','}','']);
    // Indentation typed by habit is not added to the automatic one.
    await press('Control+a'); await press('Backspace');
    await page.keyboard.type('int main() {\n    int a;\n    int b;\n');
    assert.deepEqual((await lines()).slice(0,3),['int main() {','    int a;','    int b;']);
    await press('Control+a'); await press('Backspace');
    await page.keyboard.type('void solve() {\nfors(i, n) s[i] = a[i];\nint k = 0;\n}\n');
    // One Vim command is one undo.
    await page.evaluate(() => document.querySelector('#vimMode').click());
    await page.waitForSelector('.cm-fat-cursor');
    await page.keyboard.type('ggjjwciwfoo');
    for (const key of ['ArrowLeft','x','Escape']) await press(key);
    assert.equal((await lines())[2].trim(),'foxo k = 0;');
    await press('u');
    assert.equal((await lines())[2].trim(),'int k = 0;');
    await press('Control+r');
    assert.equal((await lines())[2].trim(),'foxo k = 0;');
    await page.evaluate(() => document.querySelector('#vimMode').click());
    await page.waitForFunction(() => !document.querySelector('.cm-fat-cursor'));
    await press('Control+a'); await press('Backspace');
    await page.keyboard.insertText(source.join('\n'));

    // Vim: renaming by whole word works, and no key is ever text outside insert mode.
    await page.evaluate(() => document.querySelector('#vimMode').click());
    await page.waitForSelector('.cm-fat-cursor');
    const code = () => page.textContent('.cm-content');
    await page.click('#panel');
    await page.click('#panel');
    assert.equal(await page.evaluate(() => document.activeElement.classList.contains('cm-content')),true);
    const was = await code();
    await page.evaluate(() => document.execCommand('insertText',false,'q'));
    await page.evaluate(() => document.execCommand('insertText',false,'zz'));
    assert.equal(await code(),was);
    await press('Escape');
    await page.keyboard.type(':%s/\\<x\\>/renamed/g');
    await press('Enter');
    assert.match(await code(),/int n, renamed;/);
    assert.equal(await page.locator('.cm-vim-message').count(),0);
    await page.evaluate(() => document.querySelector('#vimMode').click());
    await page.waitForFunction(() => !document.querySelector('.cm-fat-cursor'));

    // Find, count, replace.
    await page.focus('.cm-content');
    await press('Control+f');
    await page.keyboard.type('zzz');
    assert.equal(await text('.cm-find-count'),'No matches');
    await page.fill('.cm-find input >> nth=0','int');
    const before = await text('.cm-find-count');
    assert.match(before,/^\d+ match(es)?$/);
    await press('Enter');
    assert.match(await text('.cm-find-count'),/^\d+ of \d+$/);
    assert.equal(await page.isVisible('.cm-find-second'),false);
    await press('Control+h');
    await page.focus('.cm-find input >> nth=0');
    await press('Tab');
    await page.keyboard.type('long');
    await page.click('.cm-find button:has-text("Replace all")');
    assert.equal(await text('.cm-find-count'),'No matches');
    assert.match(await text('#toast'),/^Replaced \d+ match/);
    await page.click('#toast button');
    assert.match(await text('.cm-find-count'),/match|of/);
    await press('Escape');
    assert.equal(await page.locator('.cm-find').count(),0);
    await page.click('#findInCode');
    assert.equal(await page.isVisible('.cm-find-second'),true);
    await press('Escape');

    // Vim mappings: a box under the switch, only while it is on.
    await page.click('#settings');
    assert.equal(await page.isVisible('#vimrc'),false);
    await page.locator('label:has(#vim)').click();
    assert.equal(await page.isVisible('#vimrc'),true);
    assert.equal(await page.getAttribute('#vimrc','placeholder'),'inoremap jk <Esc>');
    assert.equal(await page.evaluate(() => document.getElementById('vim').closest('label').nextElementSibling.id),'vimrcBox');
    await page.fill('#vimrc','inoremap jk <Esc>\nset nu\n" note\n');
    await page.waitForFunction(() => document.getElementById('vimrcError').textContent);
    assert.match(await text('#vimrcError'),/^Can’t read line 2: “set nu”/);
    await page.waitForFunction(() => window.calls.some(c => c[0] === 'savePreferences' && c[1][0].includes('inoremap jk')));
    await page.fill('#vimrc','é'.repeat(2049));
    await page.waitForFunction(() => /4096/.test(document.getElementById('vimrcError').textContent));
    assert.equal((await saved()).vimrc,'inoremap jk <Esc>\nset nu\n" note\n');
    await page.fill('#vimrc','inoremap jk <Esc>');
    await press('Escape');
    const mode = () => text('#vimMode');
    const jk = async () => {
      await page.focus('.cm-content');
      await press('Escape');
      await page.keyboard.type('ijk');
      return mode();
    };
    assert.equal(await jk(),'NORMAL');
    // The status line tells the three visual modes apart.
    for (const [key,name] of [['v','VISUAL'],['Shift+V','V-LINE'],['Control+v','V-BLOCK']]) {
      await press(key);
      assert.equal(await mode(),name);
      assert.equal(await page.getAttribute('#vimMode','data-mode'),'visual');
      await press('Escape');
    }
    // Kept for the next launch.
    await page.reload();
    await page.waitForFunction(() => window.calls?.some(c => c[0] === 'handoff'));
    const openSolution = async () => {
      await page.click('[data-view=library]');
      await page.click('.problem');
      await page.click('#prepare');
      await page.waitForSelector('.cm-fat-cursor');
    };
    await openSolution();
    assert.equal(await jk(),'NORMAL');
    await page.click('#settings');
    await page.fill('#vimrc','');
    await press('Escape');
    assert.equal(await jk(),'INSERT');
    await press('Escape');

    // Typed as a command, a mapping works at once and is written to the same box.
    for (const [command,after,kept] of [[':imap jk <Esc>','NORMAL','imap jk <Esc>'],[':unmap jk','INSERT','']]) {
      await page.focus('.cm-content');
      await page.keyboard.type(command);
      await press('Enter');
      assert.equal(await jk(),after);
      assert.equal(await page.inputValue('#vimrc'),kept);
      await press('Escape');
    }

    // The theme list takes j and k.
    const theme = () => page.getAttribute('html','data-theme');
    await page.click('#themes');
    const first = await theme();
    await press('j');
    assert.notEqual(await theme(),first);
    await press('k');
    assert.equal(await theme(),first);
    await press('Escape');

    // :q leaves for the problem list; with autosave on the draft is written first.
    const gone = async () => {
      await page.waitForSelector('.cm-content',{state:'detached'});
      assert.equal(await page.evaluate(() => document.activeElement.id),'results');
      assert.equal(await page.isVisible('#catalog'),true);
      assert.equal(await page.isVisible('#blank'),true);
      assert.equal(await page.evaluate(() => document.body.classList.contains('coding')),false);
    };
    const ex = async command => {
      await page.focus('.cm-content');
      await press('Escape');
      await page.keyboard.type(command);
      await press('Enter');
    };
    const back = async () => {
      await press('Enter');
      await page.click('#prepare');
      await page.waitForSelector('.cm-fat-cursor');
    };
    const file = () => page.evaluate(() => window.calls.filter(c => c[0] === 'save').at(-1)?.[1][2]);
    await page.focus('.cm-content');
    await page.keyboard.type('ggOkept');
    await ex(':q');
    await gone();
    assert.match(await file(),/^kept/);
    await back();
    // By hand, :q asks and keeps the draft; :wq does not need to ask.
    await page.click('#settings');
    await page.locator('label:has(#autosave)').click();
    await press('Escape');
    await page.focus('.cm-content');
    await page.keyboard.type('ggOdraft');
    await ex(':q');
    await page.waitForSelector('#toast:has-text("unsaved changes")');
    assert.equal(await page.locator('#toast button').first().textContent(),'Save and leave');
    assert.match(await page.textContent('.cm-content'),/draft/);
    assert.doesNotMatch(await file(),/draft/);
    await page.click('#toast button:has-text("Save and leave")');
    await gone();
    assert.match(await file(),/^draft/);
    await back();
    await page.focus('.cm-content');
    await page.keyboard.type('ggOlast');
    await ex(':wq');
    await gone();
    assert.match(await file(),/^last/);
    // Marks, registers, caret and undo outlive the app, like Vim's own files.
    await back();
    await page.focus('.cm-content');
    await page.keyboard.type('ggjma"cyy');
    // A macro with typing in it, and Vim's own letter class.
    await page.keyboard.type('qqA!');
    await press('Escape');
    await page.keyboard.type('jq');
    await page.keyboard.type('u');
    await page.keyboard.type('ggOmore');
    await press('Escape');
    await ex(':w');
    await page.waitForTimeout(1700);
    const kept = await file();
    assert.match(kept,/^more/);
    await page.evaluate(text => sessionStorage.setItem('fixture.source',text),kept);
    await page.reload();
    // Continue goes straight back to the code.
    await page.click('#goHome');
    await page.click('#homeLead .primary');
    await page.waitForSelector('.cm-fat-cursor');
    await page.focus('.cm-content');
    assert.match(await page.textContent('.cm-content'),/^more/);
    await page.keyboard.type('u');
    assert.doesNotMatch(await page.textContent('.cm-content'),/more/);
    const line = await page.locator('.cm-line >> nth=1').textContent();
    await page.keyboard.type('gg@q');
    assert.match(await page.locator('.cm-line >> nth=0').textContent(),/!$/);
    await page.keyboard.type('u');
    await ex(':%s/\\a\\+/zz/');
    assert.match(await page.locator('.cm-line >> nth=0').textContent(),/^zz/);
    await page.keyboard.type('u');
    await page.keyboard.type("gg'a");
    await page.keyboard.type('"cp');
    assert.equal(await page.locator('.cm-line >> nth=2').textContent(),line);
    assert.deepEqual(errors,[]);
  } finally { await close(); }
};

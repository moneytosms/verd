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
    await page.click('#vimMode');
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
    assert.deepEqual(errors,[]);
  } finally { await close(); }
};

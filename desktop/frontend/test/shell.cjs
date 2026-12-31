// Boot, preferences, browser handoff and layout: what every page depends on.
module.exports = async (open,assert) => {
  const {page,errors,close} = await open();
  try {
    const prefs = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('fixture.prefs')));
    const reload = async () => { await page.reload(); await page.waitForFunction(() => window.calls?.some(c => c[0] === 'handoff')); };
    // First paint loads neither math nor the editor, and starts no work beyond its data.
    const loaded = await page.evaluate(() => performance.getEntriesByType('resource').map(r => r.name.split('/').pop()));
    assert.ok(!loaded.some(n => n === 'katex.js' || n.startsWith('cm-')),'Math and editor must load lazily');
    assert.ok(!(await page.evaluate(() => calls.map(c => c[0]))).some(a => ['syncHistory','languageTools','savePreferences','test'].includes(a)));
    for (const id of ['stats','practice','goHome']) {
      await page.click('#' + id);
      assert.equal(await page.locator('main > :is(.page,article):visible').count(),1);
      assert.equal(await page.getAttribute('#' + id,'aria-pressed'),'true');
      assert.equal(await page.isVisible('#catalog'),false);
    }
    assert.equal(await page.getAttribute('html','data-theme'),'dark');
    await page.emulateMedia({colorScheme:'light'});
    await page.waitForSelector('html[data-theme=day]');
    await page.click('#settings');
    await page.click('#themeOpen');
    await page.click('#themeList [data-theme=dusk]');
    await page.waitForSelector('#themePicker',{state:'hidden'});
    await page.selectOption('#font','serif');
    await page.locator('label:has(#spoilers)').click();
    await page.keyboard.press('Escape');
    assert.equal((await prefs()).theme,'dusk');
    await reload();
    assert.equal(await page.getAttribute('html','data-theme'),'dusk');
    // The picker previews as you move. Escape puts the old theme back.
    await page.click('#themes');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.getAttribute('html','data-theme'),'tokyo-night');
    await page.keyboard.press('Escape');
    assert.equal(await page.getAttribute('html','data-theme'),'dusk');
    assert.equal((await prefs()).theme,'dusk');
    // Upgrade only known UI fields. Paths, keys and source must never follow.
    await page.evaluate(() => {
      sessionStorage.removeItem('fixture.prefs');
      localStorage.setItem('verd.prefs',JSON.stringify({theme:'dusk',font:'serif',intelligence:'auto',workspace:'/tmp/not-config',unknown:'fixture-secret'}));
    });
    await reload();
    assert.equal(await page.evaluate(() => localStorage.getItem('verd.prefs')),null);
    assert.equal((await prefs()).font,'serif');
    assert.equal((await prefs()).intelligence,'off');
    assert.ok(!JSON.stringify(await prefs()).includes('fixture-secret'));
    // A problem sent from the browser opens on its own, from any page.
    await page.click('#stats');
    await page.evaluate(() => window.deliver({id:'cses:1070'}));
    await page.waitForSelector('#detail h2:has-text("The Last Train")');
    // Nothing scrolls sideways at the smallest window and largest text.
    await page.setViewportSize({width:840,height:570});
    await page.click('#settings');
    await page.selectOption('#size','20');
    await page.keyboard.press('Escape');
    for (const id of ['goHome','stats','practice']) {
      await page.click('#' + id);
      for (const s of ['body','nav','main','.page:not([hidden])','#toolbar'])
        assert.ok(await page.locator(s).first().evaluate(n => n.scrollWidth <= n.clientWidth + 1),s + ' overflows on ' + id);
    }
    await page.click('[data-view=library]');
    for (const s of ['aside','#results','#reader','#toolbar'])
      assert.ok(await page.locator(s).evaluate(n => n.scrollWidth <= n.clientWidth + 1),s + ' overflows');
    // A select opens our own list: it follows the theme and text size, and works by key.
    await page.click('#goHome');
    await page.click('#settings');
    await page.click('#starter');
    assert.equal(await page.locator('.pickMenu [role=option]').count(),3);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('.pickMenu').count(),0);
    assert.notEqual(await page.inputValue('#starter'),'auto');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    assert.equal(await page.isVisible('#prefs'),true,'Escape closes the list, not the dialog');
    assert.deepEqual(errors,[]);
  } finally { await close(); }
};

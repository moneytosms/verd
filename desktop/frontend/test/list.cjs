// Problem list, command palette and global keys.
const hostile = '<img src=x onerror=alert(1)>';
module.exports = async (open, assert) => {
  const {page,errors,close} = await open();
  try {
    // A 12,000 row archive whose first row has markup in every text field.
    await page.addInitScript(text => {
      const app = window.go.main.App, request = app.Request;
      app.Request = async (action,args) => {
        if (action === 'list' && window.offline) return {schema_version:1,ok:false,error:{message:'No network.'}};
        const response = await request(action,args);
        if (action === 'catalog' && !window.emptyArchive) {
          const {rows,tags} = response.result;
          for (let i = 0; i < 2000; i++) rows.push([(100+i) + 'B','cf','Extra ' + i,2000,[0],0,1,'']);
          rows[0][2] = text; rows[0][4] = [tags.push(text) - 1];
        }
        return response;
      };
    },hostile);
    await page.reload();
    await page.waitForSelector('#goHome svg');
    const text = s => page.textContent(s);
    const cursor = () => page.textContent('#results [aria-selected=true] .pid');
    const press = async (...keys) => { for (const key of keys) await page.keyboard.press(key); };
    const frame = () => page.evaluate(() => new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f))));
    const search = async q => { await frame(); await page.fill('#search',q); await frame(); };

    await page.click('nav [data-view=library]');
    assert.equal(await text('#count'),'12,000');
    assert.ok(await page.locator('#results .problem').count() < 40,'only visible rows exist');
    assert.equal(await text('#results [aria-selected=true] .ptitle'),hostile);
    assert.equal(await page.locator('#results img').count(),0);

    // Keys work from the search box and from the list.
    await press('ArrowDown');
    assert.equal(await cursor(),'1401A');
    await page.focus('#results');
    await press('End');
    assert.equal(await cursor(),'2099B');
    assert.ok(await page.locator('#results .problem').count() < 40,'rows are recycled');
    await press('Home','PageDown');
    assert.notEqual(await cursor(),'1400A');
    await press('Home','j');
    assert.equal(await cursor(),'1400A','Vim keys are off by default');
    await page.click('#settings'); await page.click('#vim'); await press('Escape');
    // A count before j moves that many, as in Vim.
    await page.focus('#results');
    await press('g'); await press('g');
    const at = () => page.evaluate(() => document.querySelector('#results [aria-selected=true]')?.getAttribute('aria-posinset'));
    const from = Number(await at());
    await press('5'); await press('j');
    assert.equal(Number(await at()),from + 5);
    await press('j');
    assert.equal(Number(await at()),from + 6);
    await press('g'); await press('g');
    await page.focus('#results');
    await press('j');
    assert.equal(await cursor(),'1401A');
    await press('G');
    assert.equal(await cursor(),'2099B');
    await press('g','g','Control+d');
    assert.notEqual(await cursor(),'1400A');
    await press('Control+u');
    assert.equal(await cursor(),'1400A');
    await page.focus('#search');
    await page.keyboard.type('jkGg');
    assert.equal(await page.inputValue('#search'),'jkGg','never while typing');

    // Search, typo correction, direct IDs.
    await search('trian');
    assert.match(await text('#corrected'),/Showing results for “train”/);
    assert.equal(await text('#results [aria-selected=true] mark'),'Train');
    // Difficulty words survive typos, on their own and beside one.
    await search('eazy graf');
    assert.match(await text('#corrected'),/easy/);
    for (const r of await page.locator('#results .problem:visible .num').allTextContents()) if (r) assert.ok(+r <= 1200,'rating ' + r);
    assert.ok(await page.locator('#results .ptitle:visible').count() > 1);
    await search('cses1070');
    assert.equal(await text('#results [aria-selected=true] .ptitle'),'Open cses:1070');
    await press('Enter');
    assert.equal(await text('#results [aria-current=true] .ptitle'),'The Last Train','selected before the statement arrives');
    assert.equal(await page.inputValue('#search'),'','an ID jumps; it does not leave the list filtered to one row');
    assert.ok(await page.locator('#results [role=option]:visible').count() > 5);
    await page.waitForSelector('#detail h2:has-text("The Last Train")');

    // Filters, chips and the one button that fixes an empty result.
    await search('');
    await page.click('#filters');
    await page.selectOption('#from','800');
    await page.selectOption('#to','900');
    await page.selectOption('#status','solved');
    await page.click('#filters');
    // The range shows in the difficulty menu, the rest as chips.
    assert.match(await text('#chips'),/Solved ×/);
    assert.equal(await page.evaluate(() => document.querySelector('#level').selectedOptions[0].text),'800–900');
    await page.click('#filters');
    assert.equal(await page.getAttribute('#filters','data-count'),'1');
    await search('extra');
    assert.match(await text('#results'),/filters hide all of them/);
    await page.click('#results button:text("Clear filters")');
    assert.equal(await page.isVisible('#chips'),false);
    // Difficulty and topic sit in the open; "Any" takes them off again.
    await page.selectOption('#level','Easy');
    await page.selectOption('#topic','dp');
    assert.ok((await page.locator('#results .prating:visible').allTextContents()).every(r => r <= 1200));
    assert.equal(await page.isVisible('#chips'),false);
    await page.selectOption('#level','');
    await page.selectOption('#topic','');
    await search('qqqqzzzz');
    await page.click('#results button:text("Clear search")');
    assert.equal(await text('#count'),'12,000');

    // Saved (with undo), Recent grouped by day.
    await page.click('#bookmark');
    assert.match(await text('#toast'),/Saved cses:1070/);
    await page.click('#toast button');
    await page.click('nav [data-view=saved]');
    assert.match(await text('#results'),/Nothing saved yet/);
    await page.click('#bookmark');
    assert.equal(await page.locator('#results [role=option]:visible').count(),1);
    await page.click('nav [data-view=recent]');
    assert.equal(await text('#results .head .ptitle'),'Today');

    // Palette: synonyms, hostile names, highlight.
    await press('Control+k');
    for (const [q,want] of [['help',/Help and setup/],['theme',/Themes, with a preview/],['dark',/Theme: verd Dark/],['dracula',/Theme: Dracula/],['stats',/Progress/],['settings',/Settings/],['run',/Start solving/],['submit',/Start solving/]]) {
      await page.fill('#action',q);
      assert.match(await text('#choices [aria-selected=true]'),want,q);
    }
    await page.fill('#action','onerror');
    assert.match(await text('#choices'),/<img/);
    assert.equal(await page.locator('#choices img').count(),0);
    await page.fill('#action','pair sum');
    await press('ArrowDown');
    assert.equal(await page.getAttribute('#action','aria-activedescendant'),'choice1');
    await press('Escape');

    // From inside the editor: palette, settings, neighbours, drawer.
    await page.click('nav [data-view=library]');
    await page.click('#prepare');
    await page.waitForSelector('.cm-content[contenteditable=true]');
    await page.click('.cm-content');
    await press('Control+k');
    await page.fill('#action','run');
    assert.match(await text('#choices [aria-selected=true]'),/Run tests/);
    await press('Escape','Control+Shift+P');
    assert.equal(await page.isVisible('#palette'),true);
    await press('Control+,');
    assert.equal(await page.isVisible('#prefs'),true);
    await press('Escape');
    await page.click('#crumb');
    assert.equal(await page.isVisible('#catalog'),true);
    await press('Escape');
    assert.equal(await page.isVisible('#catalog'),false);
    assert.equal(await page.evaluate(() => document.activeElement.classList.contains('cm-content')),true);
    const before = await text('#crumb');
    await press('Alt+ArrowDown');
    await page.waitForFunction(old => !document.getElementById('crumb').textContent.startsWith(old),before);

    // Spoilers, then a failed update keeps the list.
    await page.click('nav [data-view=library]');
    await page.click('#settings'); await page.click('#spoilers'); await press('Escape');
    assert.equal(await page.locator('#results .prating:not(:empty):visible').count(),0);
    await page.evaluate(() => window.offline = true);
    await page.click('#refresh');
    await page.waitForSelector('#toast:has-text("No network.")');
    assert.ok(await page.locator('#results [role=option]:visible').count() > 5);

    // "easy" is a rating, whatever the titles say, and the list explains it.
    const levels = await page.evaluate(async () => {
      const {search} = await import('./archive.js');
      return ['easy','medium graphs'].map(q => { const {hits,level} = search({query:q}); return [hits.length,Math.min(...hits.map(p => p.rating)),Math.max(...hits.map(p => p.rating)),level]; });
    });
    assert.ok(levels.every(l => l[0] > 0 && l[3]));
    assert.ok(levels[0][2] <= 1200 && levels[1][1] >= 1300 && levels[1][2] <= 1700);

    // Right-click: save a problem without opening it.
    await page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); });
    await page.click('[data-view=library]');
    const third = page.locator('.problem:not(.head):visible').nth(4), id = await third.locator('.pid').textContent();
    await third.click({button:'right'});
    assert.match(await page.textContent('.pickMenu'),/Open.*Save.*solved.*Copy link/);
    await page.click('.pickMenu [role=option]:has-text("Save")');
    await page.click('[data-view=saved]');
    await page.waitForSelector('.problem:visible .pid:text-is("' + id + '")');
    // The ID you type opens, whatever longer ID you opened last.
    await page.evaluate(async () => { const {archive} = await import('./archive.js'), {load,save} = await import('./ui.js'); const all = archive().filter(p => p.source !== 'cses'), short = all.find(p => all.some(l => l !== p && l.id.endsWith(p.id))), long = all.find(l => l !== short && l.id.endsWith(short?.id)); window.pair = short && [short.id,long.id]; });
    const [short,long] = await page.evaluate(() => window.pair);
    await page.evaluate(async id => (await import('./catalog.js')).mark((await import('./archive.js')).lookup(id)),long);
    await page.keyboard.press('Control+k');
    await page.keyboard.type(short);
    assert.ok((await page.locator('#choices [role=option]').first().textContent()).startsWith(short));
    await page.keyboard.press('Escape');
    // First run: nothing downloaded yet.
    await page.addInitScript(() => window.emptyArchive = true);
    await page.reload();
    await page.waitForSelector('#goHome svg');
    await page.click('nav [data-view=library]');
    await page.click('#download');
    await page.waitForFunction(() => window.calls.some(c => c[0] === 'list' && c[1].includes('--refresh')));
    assert.deepEqual(errors,[]);
  } finally { await close(); }
};

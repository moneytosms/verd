// Home, Progress, Review, Settings, Help and the tour against the synthetic bridge.
// Run: const test = require('./pages.cjs'); test(require('./drive.cjs').open, require('node:assert/strict'))
module.exports = async (open, assert) => {
  const {page,errors,close} = await open({width:1260,height:804,theme:'dark'});
  const sent = action => page.evaluate(a => calls.filter(c => c[0] === a).map(c => c[1]),action);
  const click = async selector => { await page.click(selector); };
  const hostile = '<img src=x onerror="window.pwned=1">';
  try {
    await page.evaluate(name => {
      const real = window.go.main.App.Request;
      const ok = result => ({schema_version:1,ok:true,result});
      const item = {id:'1401A',path:'/tmp/verd/1401/A/main.cpp',name,verdict:'WA',timestamp:Date.now() / 1000 - 60};
      let redo = [{id:'1400A',path:'/tmp/verd/1400/A/main.cpp',note:name,due:1},{id:name,path:'/tmp/b.cpp',note:'',due:Date.now() / 1000 + 3 * 86400}];
      window.go.main.App.Request = async (action,args) => {
        if (action !== 'redo' && action !== 'replay') return real(action,args);
        calls.push([action,args]);
        if (action === 'redo') {
          if (args[0] === 'done') redo = redo.filter(i => i.path !== args[1]);
          return ok({items:redo});
        }
        if (args[0] === 'show') return ok({...item,input:name,expected:'1 4\n',actual:'2 3\n',stderr:name});
        if (args[0] === 'run') return ok({...item,verdict:'AC'});
        return ok({items:[item]});
      };
      localStorage.setItem('verd.recent',JSON.stringify([{id:'9999Z',name,rating:1100,url:'https://codeforces.com/problemset/problem/9999/Z',at:Date.now() - 7200000}]));
    },hostile);

    // Home
    await click('#stats');
    await click('#goHome');
    await page.waitForSelector('#homeNext .prow');
    await page.waitForSelector('#homeDue .prow');
    assert.equal(await page.textContent('#homeLead h1'),hostile);
    assert.match(await page.textContent('#homeLead'),/2 hours ago/);
    assert.equal(await page.locator('#homeNext .prow').count(),5);
    assert.equal(await page.locator('#home .primary').count(),1);
    await page.click('#homeNext .segments button:has-text("Weak topics")');
    for (const note of await page.locator('#homeNext .note').allTextContents()) assert.match(note,/graphs|dp|data structures/);
    assert.ok(await page.locator('#homeActivity rect').count() > 150);

    // Progress
    await click('#stats');
    await page.waitForSelector('#export');
    assert.equal(await page.textContent('#statsHead .big'),'1342');
    await page.focus('.ratingChart');
    await page.keyboard.press('ArrowLeft');
    assert.match(await page.textContent('.readout'),/Contest .*1391/);
    await page.focus('.statsPage .cal');
    await page.keyboard.press('ArrowLeft');
    assert.match(await page.textContent('.statsPage .cal .tip'),/accepted/i);
    await page.click('.topicTable [data-key=tag]');
    assert.equal(await page.textContent('.topicTable tbody th'),'brute force');
    await click('#export');
    assert.deepEqual((await sent('export')).at(-1),['svg','dark','','']);
    await page.selectOption('#format','PDF');
    await page.selectOption('#paletteChoice','light');
    await page.check('#includeProfile');
    await page.check('#includeProblems');
    await click('#export');
    assert.deepEqual((await sent('export')).at(-1),['pdf','light','profile','problems']);
    await page.click('button:has-text("Sync now")');
    await page.waitForFunction(() => /Synced\./.test(document.querySelector('#statsHead')?.textContent));
    await page.click('.solvedList summary');
    await page.waitForSelector('.solvedList .prow');

    // Review
    await click('#practice');
    await page.waitForSelector('.caseHead');
    await page.click('.caseHead');
    await page.waitForSelector('.caseDetail pre');
    assert.equal(await page.locator('.caseDetail pre').first().textContent(),hostile);
    await page.click('button:has-text("Run again with current code")');
    await page.waitForSelector('.caseDetail [role=status].good');
    await page.click('[aria-label="Remove: 1400A"]');
    await page.click('.entry.removed button:has-text("Undo")');
    await page.waitForSelector('[aria-label="Remove: 1400A"]');
    assert.ok((await sent('redo')).every(a => a[0] !== 'done'));
    await page.clock.install();
    await page.click('[aria-label="Remove: 1400A"]');
    await page.clock.fastForward(9000);
    await page.waitForFunction(() => calls.some(c => c[0] === 'redo' && c[1][0] === 'done'));
    await page.click('[aria-label^="Not today:"]');
    assert.equal((await sent('redo')).at(-1)[0],'later');

    // Settings and Help
    await click('#settings');
    await page.check('#spoilers');
    assert.equal(await page.textContent('#prefSaved'),'Saved');
    assert.equal(await page.evaluate(() => JSON.parse(sessionStorage.getItem('fixture.prefs')).spoilers),true);
    await page.keyboard.press('Escape');
    await click('#goHome');
    assert.equal(await page.locator('#homeNext .prow .num[class*=" r"]').count(),0);
    assert.doesNotMatch((await page.locator('#homeNext .note').allTextContents()).join(),/graphs|dp|1342/);
    await click('#setup');
    await click('#extension summary');
    await click('#pair');
    await page.waitForFunction(() => /fixture-secret/.test(document.querySelector('#pairing').textContent));
    await page.check('#autoSubmit');
    assert.deepEqual((await sent('autoMode')).at(-1),['on']);
    await click('#extension summary');
    await page.waitForSelector('#pairing:empty',{state:'attached'});
    await page.keyboard.press('Escape');
    await click('#settings');
    await page.fill('#handle','someone');
    await click('#saveHandle');
    await page.waitForFunction(() => /Synced/.test(document.querySelector('#accountStatus').textContent));
    assert.deepEqual((await sent('account')).at(-1),['someone']);
    await page.keyboard.press('Escape');

    // Tour: every step lands on something visible and nothing is written.
    const stored = await page.evaluate(() => JSON.stringify(localStorage) + sessionStorage.getItem('fixture.prefs'));
    await click('#settings');
    await click('#tourStart');
    for (let i = 0; i < 7; i++) {
      const box = await page.locator('#highlight').boundingBox();
      assert.ok(box.width > 10 && box.height > 10,'Invisible tour step ' + i);
      await click('#forward');
    }
    await page.waitForSelector('#prefs[open]');
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => JSON.stringify(localStorage) + sessionStorage.getItem('fixture.prefs')),stored);

    // Timed practice: a pick, a limit, and a line in Progress about how it went.
    await click('#goHome');
    await click('.timed');
    await click('#drillForm button:has-text("Easy")');
    await click('#drillForm button:has-text("15 min")');
    await click('#drillForm .primary');
    await page.waitForSelector('.cm-content');
    assert.match(await page.textContent('#timer'),/1[45]:\d\d/);
    await click('#run');
    await page.waitForSelector('.tp-why');
    await click('#stats');
    assert.match(await page.textContent('#timedPractice .prow'),/not passed yet.*1 run/);
    // A round: one clock, the problems beside it, and a score in Progress.
    // The same three every time: some problems carry hints of their own.
    await page.evaluate(() => { Math.random = () => .5; });
    await click('#goHome');
    await click('.timed');
    await click('#drillForm button:has-text("Three")');
    await click('#drillForm .primary');
    await page.waitForSelector('#round button >> nth=2');
    // Every one inside the range that was asked for.
    const asked = await page.evaluate(async () => { const {rounds} = await import('./round.js'), {lookup} = await import('./archive.js'); return rounds()[0].ids.map(id => lookup(id).rating); });
    assert.ok(asked.every(r => r >= 800 && r <= 1200),String(asked));
    await page.waitForSelector('.cm-content');
    await click('#run');
    await page.waitForSelector('#round .tried');
    const first = await page.textContent('#crumb');
    await click('#round button >> nth=1');
    await page.waitForFunction(was => document.querySelector('#crumb').textContent !== was,first);
    assert.equal(await page.getAttribute('#round button >> nth=1','aria-pressed'),'true');
    // So do the arrows, both ways round.
    await page.keyboard.press('Alt+ArrowDown');
    await page.waitForSelector('#round button[aria-pressed=true] >> text=C');
    await page.keyboard.press('Alt+ArrowUp');
    await page.waitForSelector('#round button[aria-pressed=true] >> text=B');
    // Next stays inside the round.
    await page.keyboard.press('Control+k');
    await page.keyboard.type('next problem');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#round button[aria-pressed=true] >> text=C');
    await click('#round button >> nth=1');
    await page.waitForSelector('#round button[aria-pressed=true] >> text=B');
    // Hints open one at a time, and an answer is named before it is shown.
    await page.waitForSelector('.hints summary');
    await click('.hints summary');
    await page.waitForSelector('.hint');
    assert.equal(await page.locator('.hint').count(),1);
    assert.match(await page.textContent('.hint'),/n goes up to 200,000.*n log n/);
    while (await page.locator('.hintTools button:has-text("Another hint")').count()) await click('.hintTools button');
    await click('.hintTools button:has-text("Get the authors")');
    await click('.hintTools button:has-text("hint 1")');
    assert.match(await page.textContent('.hintBody'),/Look at the pairs/);
    assert.doesNotMatch(await page.textContent('.hintBody'),/Sum the best/);
    assert.match(await page.textContent('.hintTools button'),/Show the answer/);
    await click('#round .endRound');
    await click('.pickMenu [role=option]');
    assert.equal(await page.isHidden('#round'),true);
    await click('#stats');
    assert.match(await page.textContent('.roundRow'),/Round of 3.*0 of 3 passed the tests here.*1 run/);
    // Each problem of the last one has its own line.
    assert.equal(await page.locator('#timedPractice details[open] .prow').count(),3);
    assert.match(await page.textContent('#timedPractice details[open] .prow'),/A\. .*not passed, 1 failed run/);
    // The topic plan starts the box you click. It names topics, so it needs them shown.
    assert.equal(await page.locator('.plan').count(),0);
    await page.evaluate(() => document.getElementById('spoilers').click());
    // The study plan: a goal, a date, and what comes now.
    await page.evaluate(async () => (await import('./pages.js')).show('stats'));
    assert.equal(await page.locator('.plan').count(),0);
    await click('.planBox button:has-text("Plan for interviews")');
    await page.waitForSelector('.planBox .plan tr >> nth=3');
    await page.waitForSelector('.planBox:has-text("Pure contest puzzles are left out")');
    assert.equal(await page.locator('.planBox select[aria-label="How long"]').inputValue(),'4');
    assert.deepEqual(await page.evaluate(() => { const {goal,weeks,pace} = JSON.parse(localStorage.getItem('verd.plan')); return [goal,weeks,pace]; }),['interview',4,2]);
    await click('#goHome');
    await click('#stats');
    await click('.plan button');
    await page.waitForSelector('#detail h2');
    // It counts for the topic it was picked for, and no other.
    const picked = await page.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('verd.planFor'))));
    assert.equal(picked.length,1);
    assert.equal(picked[0][1],'implementation');
    // Authors who wrote only the answer do not cost you the steps before it.
    await page.evaluate(() => window.editorial = {status:'ok',url:'https://codeforces.com/blog/entry/7',parts:[
      {title:'Solution',hint:false,rich:[{kind:'p',children:[{kind:'text',text:'Sum the best pairs.'}]}]}]});
    await click('.hints summary');
    await click('.hintTools button:has-text("Get the authors")');
    await page.waitForSelector('.hintTools:has-text("only the full explanation")');
    assert.match(await page.textContent('.hintTools button'),/Another hint/);
    // Someone who never said which language they write is asked once.
    await page.evaluate(() => { for (const k of ['langs','started']) localStorage.removeItem('verd.' + k); });
    await click('#prepare');
    // It says what it asks, ticks nothing, and offers Python first.
    const question = await page.evaluate(() => { const o = document.querySelector('.pickMenu [role=option]'); return [o.dataset.heading,getComputedStyle(o,'::after').content,getComputedStyle(o).overflow,o.textContent,document.querySelectorAll('.pickMenu .chosen').length]; });
    assert.deepEqual(question,['Which language do you write in?','"Which language do you write in?"','visible','Python',0]);
    await click('.pickMenu [role=option]:has-text("Python")');
    await page.waitForSelector('.cm-content');
    // Saved, asked for from Home, is that list and not the solution left behind.
    await click('#goHome');
    await click('[data-view=saved]');
    await page.waitForFunction(() => !document.body.classList.contains('coding') && !document.body.classList.contains('browsing'));
    await click('#goHome');
    await click('#homeLead .primary');
    await page.waitForSelector('.cm-content');
    assert.ok((await sent('edit')).at(-1).includes('python'));
    // Closing the window saves instead of asking.
    await page.focus('.cm-content');
    await page.keyboard.type('x');
    await page.evaluate(() => window.closeWindow());
    await page.waitForFunction(() => window.quits === 1);
    assert.ok(await page.evaluate(() => calls.some(c => c[0] === 'save')));
    // Opened from Home, a problem is marked in the list, wherever that is.
    await page.evaluate(async () => (await import('./catalog.js')).browse({}));
    await click('#goHome');
    await click('#homeNext .prow >> nth=3');
    await page.waitForFunction(() => {
      const row = document.querySelector('#results [aria-current=true]'), box = document.getElementById('results').getBoundingClientRect();
      const at = row?.getBoundingClientRect();
      return at && at.top >= box.top - 1 && at.bottom <= box.bottom + 1;
    });
    // Saving from a list, without opening the problem.
    await click('#goHome');
    await click('.keepRow');
    assert.equal(await page.getAttribute('.keepRow','aria-pressed'),'true');
    // With CSES here, the interview plan is the classic questions, one topic each.
    const track = await page.evaluate(async () => {
      const {topics} = await import('./interview.js'), archive = await import('./archive.js');
      const ids = topics.flatMap(t => t.ids), real = window.realRequest = window.go.main.App.Request;
      window.go.main.App.Request = async (a,args) => a === 'catalog' ? {schema_version:1,ok:true,result:{revision:'track',tags:['x'],rows:ids.map(id => [id,'cses','Task ' + id,0,[0],0,9,''])}} : real(a,args);
      localStorage.setItem('verd.plan',JSON.stringify({goal:'interview',weeks:12,pace:3,at:Date.now()}));
      localStorage.setItem('verd.passed',JSON.stringify({[ids[0]]:Date.now()}));
      const {took} = await import('./interview.js');
      took(ids[0],'run'); took(ids[1],'run'); took(ids.at(-1),'run'); took(ids.at(-1),'run'); took(ids.at(-1),'hint');
      await archive.loadArchive(true);
      return {ids,unique:new Set(ids).size};
    });
    assert.equal(track.unique,track.ids.length);
    await click('#stats');
    await page.waitForSelector('.classics');
    assert.equal(await page.locator('.classic').count(),track.ids.length);
    assert.match(await page.textContent('.classics details[open] summary'),/Arrays.*1 failed run.*1 of 4/);
    assert.match(await page.textContent('.weakest'),/^Hardest for you so far: dynamic programming\.$/);
    if (process.env.SHOT) await page.screenshot({path:process.env.SHOT,fullPage:true});
    assert.match(await page.textContent('.classic.next'),new RegExp(track.ids[1]));
    await page.evaluate(() => { window.go.main.App.Request = window.realRequest; });
    // No handle, then no problems at all.
    await page.evaluate(async () => {
      window.noHistory = true;
      (await import('./archive.js')).forgetInsights();
    });
    await click('#stats');
    await page.waitForSelector('#statsHandle');
    await page.evaluate(async () => {
      window.emptyArchive = true;
      const archive = await import('./archive.js');
      const real = window.go.main.App.Request;
      window.go.main.App.Request = async (a,args) => a === 'catalog' ? {schema_version:1,ok:true,result:{revision:'0',tags:[],rows:[]}} : real(a,args);
      await archive.loadArchive(true);
    });
    await click('#goHome');
    await page.click('button:has-text("Download the problem list")');
    await page.waitForFunction(() => calls.some(c => c[0] === 'list' && c[1].includes('--refresh')));
    assert.equal(await page.evaluate(() => window.pwned),undefined);
    assert.deepEqual(errors,[]);
  } finally { await close(); }
};

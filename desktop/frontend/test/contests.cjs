// Contests, a shared round and direct submit against the synthetic bridge.
module.exports = async (open, assert) => {
  const {page,errors,close} = await open({width:1260,height:804,theme:'dark'});
  const sent = action => page.evaluate(a => calls.filter(c => c[0] === a).map(c => c[1]),action);
  const until = (action, test) => page.waitForFunction(([a,t]) => calls.some(c => c[0] === a && c[1].join(' ').includes(t)),[action,test]);
  try {
    await page.click('#goContests');
    await page.waitForSelector('.contestRow');
    assert.match(await page.textContent('.contestRow'),/Round Ahead.*2:00.*Get ready/);
    await page.click('.contestsPage .segments >> text=Past');
    await page.waitForSelector('.contestRow >> nth=1');
    assert.match(await page.textContent('.contestRow'),/Pinely <b>Round<\/b> 3.*2 of 6/);
    assert.equal(await page.locator('.cname b').count(),0);
    // Typing keeps its focus and place while the list is redrawn.
    await page.type('#contestSearch','911',{delay:120});
    await page.waitForFunction(() => document.querySelectorAll('.contestRow').length === 1);
    assert.equal(await page.inputValue('#contestSearch'),'911');
    assert.equal(await page.evaluate(() => document.activeElement.id),'contestSearch');

    // A virtual contest: clock, problems, report.
    await page.click('.contestRow >> text=Virtual');
    await page.waitForSelector('.nowRunning .contestProblem >> nth=2');
    assert.deepEqual((await sent('contest')).find(a => a[0] === 'start'),['start','1900']);
    assert.match(await page.textContent('.nowRunning .head'),/Codeforces Round 911.*Virtual contest.*1:59:|2:00:00/);
    assert.equal(await page.isDisabled('.contestRow >> text=Virtual'),true);
    await page.click('.contestProblem >> nth=1');
    await page.waitForSelector('#round button[aria-pressed=true] >> text=B');
    await page.waitForSelector('.cm-content');
    await page.keyboard.press('Alt+ArrowDown');
    await page.waitForSelector('#round button[aria-pressed=true] >> text=C');
    // A result that arrives from elsewhere shows after the next look.
    await page.evaluate(() => { Object.assign(session.problems[0],{status:'solved',result:'12m'}); dispatchEvent(new Event('focus')); });
    await page.waitForSelector('#round .passed >> text=A');
    // A timed round would end it, so it waits.
    await page.evaluate(async () => (await import('./round.js')).startRound(['1400A'],30,'x'));
    assert.match(await page.textContent('#toast'),/End the contest/);
    await page.click('#round .endRound');
    await page.click('.pickMenu [role=option]');
    await page.waitForFunction(() => /report\.md/.test(document.getElementById('toast').textContent));
    assert.equal(await page.isHidden('#round'),true);

    // A round started here is told to the others, and its passes too.
    await page.evaluate(async () => (await import('./round.js')).startRound(['1400A','1401A'],30,'Mine'));
    await until('round','start 1400A 1401A --minutes 30 --name Mine --start');
    await page.evaluate(async () => (await import('./round.js')).ranRound('1400A',true));
    await until('round','pass 1400A');
    await page.evaluate(async () => (await import('./round.js')).slowRound('1400A'));
    await until('round','pass 1400A --undo');
    assert.equal(await page.locator('#round .passed').count(),0);
    // Ended in the terminal, it ends here.
    await page.evaluate(() => { session = undefined; dispatchEvent(new Event('focus')); });
    await page.waitForFunction(() => document.getElementById('round').hidden);

    // One started in the terminal appears here, with what was run there.
    await page.evaluate(async () => {
      const t = Math.floor(Date.now() / 1000);
      await window.go.main.App.Request('round',['start','1403A','1404A','--minutes','45','--name','Theirs','--start',String(t - 60)]);
      Object.assign(session.problems[0],{wrong:2,runs:2});
      dispatchEvent(new Event('focus'));
    });
    await page.waitForSelector('#round .tried >> text=A');
    const mine = await page.evaluate(async () => (await import('./round.js')).activeRound());
    assert.deepEqual([mine.name,mine.minutes,mine.ids,mine.runs],['Theirs',45,['1403A','1404A'],{'1403A':2}]);
    await page.click('#goContests');
    await page.waitForSelector('.nowRunning >> text=End round');
    await page.click('.nowRunning >> text=End round');
    await page.click('.pickMenu [role=option]');
    await page.waitForFunction(() => !window.session);
    await page.waitForFunction(() => !document.querySelector('.nowRunning'));

    // Direct submit: a saved session, a switch, then one button.
    await page.click('#setup');
    await page.click('#directSubmit summary');
    await page.fill('#loginCookie','a=b');
    await page.click('#saveLogin');
    assert.match(await page.textContent('#directStatus'),/both headers/);
    await page.fill('#loginAgent','Mozilla/5.0');
    await page.click('#saveLogin');
    await page.waitForFunction(() => /the keyring/.test(document.getElementById('directStatus').textContent));
    assert.equal(await page.inputValue('#loginCookie'),'');
    await page.check('#directMode');
    await until('autoMode','direct');
    assert.equal(await page.isChecked('#autoSubmit'),false);
    await page.keyboard.press('Escape');
    await page.evaluate(async () => { const {openInRound} = await import('./round.js'); openInRound('1400A'); });
    await page.waitForSelector('#round',{state:'hidden'});
    await page.waitForSelector('.cm-content');
    await page.waitForSelector('#reviewSolution:not([disabled])');
    await page.click('#reviewSolution');
    await page.waitForSelector('.ve-auto');
    assert.match(await page.textContent('.ve-steps'),/session you saved/);
    await page.click('.ve-auto');
    await until('autoSubmit','1400');
    await page.waitForFunction(() => /Accepted/.test(document.querySelector('.ve-feedback')?.textContent));
    assert.deepEqual(errors,[]);
  } finally { await close(); }
};

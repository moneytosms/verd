// The reader, editor, test panel, timer and submission dialog.
module.exports = async (open,assert) => {
  const {page,errors,close} = await open();
  try {
    const click = s => page.locator(s).first().click();
    const press = k => page.keyboard.press(k);
    const calls = action => page.evaluate(a => window.calls.filter(c => c[0] === a).map(c => c[1]),action);
    // A wrapper over the fixture: canned results, conflicts and slow statements.
    await page.evaluate(() => {
      const real = window.go.main.App.Request;
      window.toggles = {};
      window.go.main.App.Request = async (a,args) => {
        const t = window.toggles;
        if (a === 'test' && t.result) { window.calls.push([a,args]); return {schema_version:1,ok:true,result:t.result}; }
        if (a === 'save' && t.conflict) return {schema_version:1,ok:false,error:{message:'File changed.'}};
        if (a === 'problem' && t.slow) await new Promise(r => t.release = r);
        const response = await real(a,args);
        if (a === 'problem' && t.hostile) response.result = {...response.result,name:'<img src=x id=pwn>',rich:undefined,statement:'<img src=x id=pwn>',samples:[{input:'<img src=x id=pwn>',output:'1'}]};
        if (a === 'problem' && t.empty) response.result = {id:response.result.id,url:response.result.url,name:'Empty',statement:''};
        return response;
      };
    });
    const openProblem = async id => {
      await click('[data-view=library]');
      await page.fill('#search',id);
      await press('Enter');
    };
    // The header comes from the archive before the statement arrives.
    await page.evaluate(() => window.toggles.slow = true);
    await openProblem('1400A');
    await page.waitForSelector('#detail h2:has-text("Pair Sum")');
    assert.equal(await page.locator('#detail .story').count(),0);
    await page.waitForSelector('.skeleton');
    await page.evaluate(() => { window.toggles.slow = false; window.toggles.release(); });
    await page.waitForSelector('#detail .rich');
    assert.equal(await page.locator('#detail .tabs').count(),0);
    await page.waitForSelector('.rich .display math');
    await page.waitForSelector('.rich .diagram img');
    await click('.rich .diagram');
    await click('.diagramView button:has-text("2×")');
    assert.equal(await page.locator('.diagramView .actual img').evaluate(img => img.offsetWidth),2000);
    await press('Escape');
    await page.evaluate(async () => {
      const {formatted} = await import('./statement.js');
      const sample = formatted([{kind:'script',children:[{kind:'text',text:'other'}]},
        {kind:'text',text:'$$$\\frac{1}{2}$$$ $$$\\unknownMath{x}$$$'},
        {kind:'code',children:[{kind:'text',text:'$$$x$$$'}]},
        {kind:'link',url:'javascript:alert(1)',children:[{kind:'text',text:'not a button'}]},
        {kind:'text',text:'<img src=x onerror=alert(1)>'}]);
      sample.id = 'untrusted';
      document.body.append(sample);
    });
    await page.waitForSelector('#untrusted math mfrac',{state:'attached'});
    assert.equal(await page.locator('#untrusted :is(script,button,iframe,img,a)').count(),0);
    assert.equal(await page.locator('#untrusted code').textContent(),'$$$x$$$');
    assert.match(await page.locator('#untrusted .raw').textContent(),/unknownMath/);
    await page.locator('#untrusted').evaluate(n => n.remove());
    await click('.samples .block button');
    assert.equal(await page.evaluate(() => window.copied),'4 8\n2 7 5 1\n');
    // Reopening is synchronous: no second request.
    const asked = (await calls('problem')).length;
    const synchronous = await page.evaluate(async () => {
      const {read} = await import('./reader.js');
      read('1400A');
      return Boolean(document.querySelector('#detail .rich'));
    });
    assert.ok(synchronous);
    assert.equal((await calls('problem')).length,asked);
    // Prefetch waits for interest, then fetches once.
    await page.evaluate(async () => {
      const {prefetch} = await import('./reader.js');
      prefetch('1401A'); prefetch('1403A'); prefetch('1403A');
    });
    await page.waitForFunction(() => window.calls.filter(c => c[0] === 'problem').some(c => c[1][0] === '1403A'));
    assert.ok(!(await calls('problem')).some(a => a[0] === '1401A'));
    // Untrusted text stays text, and a missing statement says so.
    await page.evaluate(() => window.toggles.hostile = true);
    await openProblem('1406A');
    await page.waitForSelector('#detail .samples');
    assert.equal(await page.locator('#pwn').count(),0);
    await page.evaluate(() => window.toggles = Object.assign(window.toggles,{hostile:false,empty:true}));
    await openProblem('1409A');
    await page.waitForSelector('.unavailable button:has-text("Try again")');
    await click('.unavailable button:has-text("Copy Codeforces link")');
    assert.match(await page.evaluate(() => window.copied),/problem\/1409\/A/);
    await page.evaluate(() => window.toggles.empty = false);
    await click('.unavailable button:has-text("Try again")');
    await page.waitForSelector('#detail .story');
    await openProblem('1400A');
    await click('.markSolved');
    await page.waitForSelector('.markSolved:has-text("unsolved")');
    assert.deepEqual((await calls('mark')).at(-1),['1400A','solved']);

    // Start solving by key: the caret is ready and colours are on.
    await page.focus('#reader');
    await press('e');
    await page.waitForSelector('.cm-content:focus');
    await page.waitForFunction(() => document.querySelectorAll('.cm-content .cm-line span').length > 4);
    assert.equal(await page.textContent('.ve-caret'),'Ln 5, Col 24');
    assert.ok(await page.isVisible('#timer button'));
    await press('Enter');
    await page.keyboard.type('f(');
    assert.match(await page.textContent('.cm-content'),/f\(\)/);
    // Splitters work from the keyboard. A narrow window moves the statement
    // above the code; the editor, its text and caret stay where they were.
    const col = page.locator('.splitter[aria-orientation=vertical]');
    await col.focus();
    await press('End');
    assert.equal(await col.getAttribute('aria-valuenow'),'50');
    await press('Home');
    await press('Enter');
    assert.equal(await page.isVisible('#task'),false);
    assert.equal(await page.evaluate(() => document.activeElement.id),'statementToggle');
    await press('Enter');
    await page.focus('.cm-content');
    const editor = await page.locator('.cm-content').elementHandle();
    await page.setViewportSize({width:840,height:570});
    await page.waitForSelector('.stacked #task');
    const above = page.locator('.splitter[aria-label="Statement height"]');
    const [read,code] = await Promise.all(['#task','.cm-content'].map(s => page.locator(s).boundingBox()));
    assert.ok(read.y + read.height <= code.y && read.width > 700,'the statement stands above the code');
    await above.focus();
    await press('ArrowDown');
    assert.equal(await above.getAttribute('aria-valuenow'),'47');
    await page.focus('.cm-content');
    await press('F4');
    await page.waitForSelector('#task',{state:'hidden'});
    await press('F4');
    await page.waitForSelector('#task');
    await press('F6');
    await press('F6');
    assert.ok(await editor.evaluate(n => n === document.querySelector('.cm-content')));
    await page.setViewportSize({width:1260,height:804});
    // Autosave, and a conflict keeps the draft and offers both ways out.
    await page.waitForFunction(() => window.calls.some(c => c[0] === 'save'),null,{timeout:3000});
    await page.waitForSelector('.ve-status:has-text("File saved")');
    await page.evaluate(() => window.toggles.conflict = true);
    await page.keyboard.type('x');
    await press('Control+s');
    await page.waitForSelector('#toast button:has-text("Discard my changes")');
    assert.match(await page.textContent('.ve-status'),/Not saved/);
    await openProblem('1401A');
    await page.waitForSelector('.cm-content:focus');
    assert.match(await page.textContent('#crumb'),/1400A/);
    await page.evaluate(() => window.toggles.conflict = false);
    await click('#toast button:has-text("Save again")');
    await page.waitForSelector('.ve-status:has-text("File saved")');

    // A failed run lands on the first differing token, visible at the smallest window.
    await page.setViewportSize({width:840,height:570});
    await press('Control+Enter');
    await page.waitForSelector('.tp-why');
    assert.equal(await page.textContent('.tp-why'),'Output line 1: expected 1, yours is 2.');
    assert.equal(await page.textContent('.tp-seg[aria-selected=true] b'),'Custom 1');
    assert.equal(await page.textContent('.tp-col:nth-child(3) mark.first'),'2');
    for (const s of ['.tp-col:nth-child(2) mark.first','.tp-col:nth-child(3) mark.first']) {
      const box = await page.locator(s).boundingBox();
      assert.ok(box.y + box.height <= 570,s + ' is below the window');
    }
    for (const s of ['body','main','#toolbar','.results'])
      assert.ok(await page.locator(s).evaluate(n => n.scrollWidth <= n.clientWidth + 1),s + ' overflows');
    await page.setViewportSize({width:1260,height:804});
    // Editing after a run marks the verdict as old.
    assert.equal(await page.locator('.tp.outdated').count(),0);
    await click('.cm-content');
    await page.keyboard.type(' ');
    await page.waitForSelector('.tp.outdated .tp-old');
    // Escape leaves the form and keeps the keyboard in the panel.
    await click('.tp-add');
    await press('Escape');
    assert.ok(await page.evaluate(() => document.activeElement.classList.contains('tp-seg')));
    // Add a test, then delete it and take that back.
    await click('.tp-add');
    await page.keyboard.type('1 2');
    await page.fill('#tp-expected','<img src=x id=pwn>');
    const runs = (await calls('test')).length;
    await press('Control+Enter');
    await page.waitForSelector('.tp-seg b:has-text("Custom 2")');
    await page.waitForFunction(n => window.calls.filter(c => c[0] === 'test').length === n + 1,runs);
    assert.equal(await page.locator('#pwn').count(),0);
    await click('.tp-seg:has-text("Custom 2")');
    await click('.tp-tools button:has-text("Delete")');
    await click('#toast button:has-text("Undo")');
    await page.waitForSelector('.tp-seg b:has-text("Custom 2")');
    // A running test can be stopped, and the panel says so.
    await page.evaluate(() => window.block = true);
    await click('#run');
    await click('#cancel');
    await page.waitForSelector('.report.bad:has-text("Run cancelled.")');
    await page.evaluate(() => window.block = false);
    // Compile error: message first, line marked, marker gone once the line changes.
    await page.evaluate(() => window.toggles.result = {verdict:'CE',passed:0,total:0,compile_error:'boom <img src=x id=pwn>',tests:[],
      diagnostics:[{file:'main.cpp',line:4,column:5,severity:'error',message:'bad <img src=x id=pwn>'}]});
    await click('#run');
    await page.waitForSelector('.cm-diag:has-text("bad <img")');
    await click('.tp-diag');
    assert.equal(await page.textContent('.ve-caret'),'Ln 4, Col 5');
    // Fixing the line fades its message but moves nothing until the next run.
    await page.keyboard.type(' ');
    assert.equal(await page.locator('.cm-diag:not(.cm-diag-old)').count(),0);
    assert.equal(await page.locator('.cm-diag-old').count(),1);
    assert.equal(await page.locator('.cm-diag-line').count(),0);
    assert.equal(await page.locator('#pwn').count(),0);
    // Accepted: the moment, the next step, and the timer stops.
    await page.evaluate(() => window.toggles.result = {verdict:'AC',passed:1,total:1,diagnostics:[],
      tests:[{name:'sample-1',verdict:'AC',input:'1',expected:'2',actual:'2',time_ms:1,memory_mb:1}]});
    await click('#run');
    await page.waitForSelector('.tp-verdict:has-text("The sample passed")');
    await page.waitForSelector('#timer button.done');
    assert.match(await page.textContent('.tp-head'),/in \d\d:\d\d/);

    // Passing small samples is not enough: an input at the limits shows a slow idea.
    await page.evaluate(() => window.toggles.big = {status:'slow',name:'n',n:200000,time_ms:3000,limit_ms:1000});
    await click('#run');
    await page.waitForSelector('.tp-verdict.warn:has-text("Passed, but too slow")');
    assert.match(await page.textContent('.tp-body'),/loop inside a loop/);
    // That is no pass, so the clock is running again.
    await page.waitForFunction(() => !document.querySelector('#timer .done, #timer .paused'));
    assert.match(await page.textContent('.tp-why'),/n = 200,000.*3,000 ms/);
    assert.equal(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('verd.passed') || localStorage.getItem('passed') || '{}')).length),0);
    await page.evaluate(() => window.toggles.big = {status:'fast',name:'n',n:200000,time_ms:90,limit_ms:1000});
    await click('#run');
    await page.waitForSelector('.tp-big:has-text("with n = 200,000")');
    await page.waitForSelector('.tp-submit.primary');
    // Another valid answer is for the person to check, and is never shown as a failure.
    await page.evaluate(() => { window.kept = window.toggles.result; window.toggles.result = {verdict:'??',passed:0,total:1,diagnostics:[],
      tests:[{name:'sample-1',verdict:'??',input:'1',expected:'1 2',actual:'2 1',time_ms:1}]}; });
    await click('#run');
    await page.waitForSelector('.tp-verdict.warn:has-text("Not checked")');
    assert.match(await page.textContent('.tp-why'),/more than one right answer/);
    await click('.tp-head button:has-text("I checked it")');
    await page.waitForSelector('.tp-verdict.good');
    await page.evaluate(() => window.toggles.result = window.kept);
    // Code that has changed is untested: running it again comes before submitting.
    await click('.cm-content');
    await page.keyboard.type(' ');
    await page.waitForSelector('.tp-submit.secondary');
    // Taking the change back makes the result true again.
    await press('Control+z');
    await page.waitForSelector('.tp-submit.primary');
    await page.keyboard.type(' ');
    await click('#run.primary');
    await page.waitForSelector('.tp-submit.primary');
    assert.equal(await page.isVisible('#reviewSolution'),false,'one Submit at a time');
    // A selection inside the current line stays visible.
    await page.click('.cm-line >> nth=0');
    await press('Shift+Home');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.cm-activeLine')).backgroundColor),'rgba(0, 0, 0, 0)');
    await press('End');
    // Deleting a test takes it out of the verdict too; undo puts both back.
    const custom = await page.getAttribute('.tp-seg:has-text("Custom")','data-key');
    await page.evaluate(name => window.toggles.result = {verdict:'WA',passed:1,total:2,diagnostics:[],
      tests:[{name:'sample-1',verdict:'AC',input:'1',expected:'2',actual:'2',time_ms:1},{name,verdict:'WA',input:'1',expected:'2',actual:'3',time_ms:1}]},custom);
    await click('#run');
    await page.waitForSelector('.tp-verdict:has-text("1 of 2")');
    await click('.tp-tools button:has-text("Delete")');
    await page.waitForSelector('.tp-verdict:has-text("The sample passed")');
    await click('#toast button');
    await page.waitForSelector('.tp-verdict:has-text("Wrong answer, 1 of 2")');
    await page.evaluate(() => window.toggles.result = {verdict:'AC',passed:1,total:1,diagnostics:[],
      tests:[{name:'sample-1',verdict:'AC',input:'1',expected:'2',actual:'2',time_ms:1}]});
    await click('#run');
    await page.waitForSelector('.tp-submit.primary');
    // The statement does not say that other answers count; the person can.
    await page.evaluate(() => window.toggles.result = {verdict:'WA',passed:0,total:1,diagnostics:[],
      tests:[{name:'sample-1',verdict:'WA',input:'4',expected:'2 4\n3 1',actual:'2 3\n4 1',time_ms:1}]});
    await click('#run');
    await click('.tp-several button');
    await page.waitForSelector('.tp-verdict:has-text("Not checked")');
    await click('#toast button');
    await page.waitForSelector('.tp-verdict:has-text("Wrong answer")');
    // Passing offers the smallest input, ready to fill in, until there is a test of your own.
    await page.evaluate(() => { window.toggles.big = {status:'unclear',small:'1 1\n0\n'}; window.toggles.result = {verdict:'AC',passed:1,total:1,diagnostics:[],
      tests:[{name:'sample-1',verdict:'AC',input:'1',expected:'2',actual:'2',time_ms:1}]}; });
    await click('#run');
    await page.waitForSelector('.tp-submit.primary');
    assert.equal(await page.locator('.tp-more').count(),0); // there are tests of their own
    for (let n = await page.locator('.tp-seg:has-text("Custom")').count(); n; n--) {
      await click('.tp-seg:has-text("Custom")');
      await click('.tp-tools button:has-text("Delete")');
      await page.waitForFunction(left => [...document.querySelectorAll('.tp-seg')].filter(t => /Custom/.test(t.textContent)).length === left,n - 1);
    }
    await click('.tp-more button');
    assert.equal(await page.inputValue('#tp-input'),'1 1\n0\n');
    await click('.tp-form button:has-text("Cancel")');
    // Codes of the wrong length are a slip in the format, not another right answer.
    await page.evaluate(() => window.toggles.result = {verdict:'??',passed:0,total:1,diagnostics:[],
      tests:[{name:'sample-1',verdict:'??',input:'2',expected:'00\n01\n11\n10',actual:'0\n1\n11\n10',time_ms:1}]});
    await click('#run');
    await page.waitForSelector('.tp-why:has-text("2 characters long")');
    await page.evaluate(() => window.toggles.result = {verdict:'AC',passed:1,total:1,diagnostics:[],
      tests:[{name:'sample-1',verdict:'AC',input:'1',expected:'2',actual:'2',time_ms:1}]});
    await click('#run');
    await page.waitForSelector('.tp-submit.primary');
    await click('#toast button');
    await page.waitForSelector('.tp-seg:has-text("Custom")');
    // A library snippet goes in as whole lines below the caret.
    await press('Control+k');
    await page.fill('#action','insert a snippet');
    await page.keyboard.press('Enter');
    await page.locator('.pickMenu [role=option]:has-text("bfs")').click();
    await page.waitForFunction(() => [...document.querySelectorAll('.ve-pane .cm-line')].some(l => l.textContent === 'void bfs() {'));
    await press('Control+z');
    // The code on screen can become the start of every new file.
    await press('Control+k');
    await page.fill('#action','own template');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#toast:has-text("files now start with this code")');
    assert.deepEqual(await page.evaluate(() => calls.filter(c => c[0] === 'template').at(-1)[1].map(String).map(s => /^\d+$/.test(s) ? 'line' : s)[0]),'save');
    await click('#toast button');
    await page.waitForSelector('#toast:has-text("Undone")');
    // Stress test: the helpers open as tabs, and what it finds becomes a test.
    await click('.tp-openStress');
    await page.waitForSelector('.tp-stress');
    await click('.tp-step button:has-text("brute.cpp")');
    assert.equal(await page.locator('.ve-pane:visible').count(),1);
    assert.equal(await page.textContent('.ve-name:visible'),'brute.cpp');
    await click('.tp-tools button:has-text("Find a failing input")');
    await page.waitForSelector('.tp-stress .tp-cols');
    assert.match(await page.textContent('.tp-stress'),/The answers differ on input 14/);
    assert.equal(await page.textContent('.tp-stress .tp-col:nth-child(3) mark.first'),'2');
    // Code known to break is not on the list of what passes, and running the samples does not put it back.
    const passing = () => page.evaluate(async () => (await import('./ui.js')).load('passed',{})['1400A'] > 0);
    assert.equal(await passing(),false);
    // Submitting code that is known to break says so first.
    await page.keyboard.press('Control+Shift+Enter');
    await page.waitForSelector('.ve-doubt:has-text("stress test found an input")');
    await page.click('.ve-close:visible');
    // Both ways to test are commands too.
    await page.keyboard.press('Control+k');
    await page.keyboard.type('add a test');
    assert.match(await page.textContent('#palette [role=option]'),/^Add a test/);
    await page.keyboard.press('Escape');
    await click('.tp-stress button:has-text("Save as a test")');
    await page.waitForFunction(() => window.calls.some(c => c[0] === 'cases' && c[1][0] === 'save' && c[1][3] === '2 3\n1 2\n'));
    assert.equal(await page.textContent('.ve-name:visible'),'main.cpp');
    await page.waitForFunction(() => !document.querySelector('.tp-stress'));
    await click('#run');
    await page.waitForSelector('.tp-slow:has-text("The stress test found an input")');
    await page.waitForSelector('.tp-submit.secondary');
    assert.equal(await passing(),false);
    // No difference among small inputs offers larger ones, and clears the mark.
    await page.evaluate(() => window.stressResult = {kind:'limit',iterations:1000,time_ms:900,input:'',expected:'',actual:'',detail:''});
    await click('.tp-openStress');
    await click('.tp-stress button:has-text("Find a failing input")');
    await click('.tp-stress button:has-text("Try larger inputs")');
    await page.waitForFunction(() => window.calls.some(c => c[0] === 'stress' && c[1][2] === '--large'));
    await page.waitForFunction(() => !document.querySelector('.tp-stress .tp-tools')?.textContent.includes('Try larger'));
    await click('#run');
    await page.waitForSelector('.tp-submit');
    assert.equal(await passing(),true);
    // Submission: nothing leaves until the one primary button.
    await click('.tp-submit');
    await page.waitForSelector('.ve-source');
    assert.equal((await calls('submitPage')).length,0);
    await click('.ve-compact');
    await page.waitForFunction(() => window.calls.some(c => c[0] === 'submitPage'));
    assert.match(await page.evaluate(() => window.copied),/int main/);
    await click('.ve-close');
    // With auto submit on, the browser extension does the rest and the verdict comes back.
    await page.evaluate(() => window.auto = window.unpaired = true);
    await click('.tp-submit');
    await page.waitForSelector('.ve-doubt:has-text("not connected")');
    assert.equal(await page.locator('.ve-auto').count(),0);
    await click('.ve-close');
    await page.evaluate(() => window.unpaired = false);
    await click('.tp-submit');
    await click('.ve-auto');
    await page.waitForSelector('.ve-feedback:has-text("Testing on test 3")');
    await page.waitForSelector('.ve-feedback:has-text("Accepted")');
    assert.deepEqual((await calls('autoSubmit'))[0],['/tmp/verd/1400/A/main.cpp','https://codeforces.com/problemset/problem/1400/A']);
    assert.equal((await calls('submitPage')).length,1);
    await click('.ve-close');
    await page.waitForSelector('.tp-next');
    await click('.tp-next');
    await page.waitForFunction(() => !document.querySelector('#crumb').textContent.includes('1400A'));

    // With autosave off, leaving a changed file asks first.
    await click('#settings');
    await page.locator('label:has(#autosave)').click();
    await press('Escape');
    await page.click('.cm-content'); // the next problem opened in the editor by itself
    await page.keyboard.type('// draft');
    await openProblem('1400A');
    await click('#toast button:has-text("Discard")');
    await page.waitForSelector('#crumb:has-text("1400A")');

    // Finding the failing case among many: fixed size, sized by its own first line, or not at all.
    assert.deepEqual(await page.evaluate(async () => {
      const {inputOf} = await import('./cases.js');
      return [['3\n1 2\n3 4\n5 6\n',2],['3\n2\n5 5\n1\n4\n3\n1 2 3\n',3],['2\n2 9\n1\n1\n3 9\n1\n1\n1\n',2],['2\n1 2 3\n4\n5\n',1],['4\n',1]].map(a => inputOf(...a)?.text);
    }),['3 4','3\n1 2 3','3 9\n1\n1\n1',null,null].map(v => v ?? undefined));

    // The diff and its pane stay quick on 256 KiB.
    const ms = await page.evaluate(async () => {
      const {compare,pane} = await import('./diff.js');
      const big = Array.from({length:40000},(_,i) => i).join(' ').slice(0,256 << 10);
      const other = big.replace('20000','x') + ' tail';
      const start = performance.now();
      const d = compare(big,other);
      document.body.append(pane(other,d.got,d.first.gotAt));
      void document.body.offsetHeight;
      const spent = performance.now() - start;
      document.body.lastChild.remove();
      return d.first.got === 'x' ? spent : -1;
    });
    assert.ok(ms >= 0 && ms < 150,'256 KiB diff: ' + ms);
    assert.deepEqual(errors,[]);
  } finally { await close(); }
};

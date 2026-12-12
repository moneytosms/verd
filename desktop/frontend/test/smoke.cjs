// Test-only desktop bridge. No network, user configuration, or real workspace.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { gzipSync } = require('node:zlib');
const dir = path.resolve(__dirname,'..');
const assets = fs.readdirSync(dir).filter(f => /\.(?:html|css|js)$/.test(f));

function fixture() {
  const names = ['Pair Sum','Distinct Values','The Last Train','Grid Paths','Shortest Route','Boundary Points','Road Construction','Lattice Walk','Prefix Queries','Range Updates','Colored Tiles'];
  const problems = Array.from({length:10000},(_,i) => {
    const cses = i % 5 === 2;
    return {
      id:cses ? 'cses:' + (1068+i) : (1400 + i) + 'A', source:cses ? 'cses' : 'cf',
      name:names[i%names.length],status:['unsolved','solved','attempted'][i%3],
      tags:[['implementation','math'],['sorting','data structures'],['Graph Algorithms'],['dp','graphs'],['shortest paths']][i%5],
      rating:cses ? 0 : 800 + (i%10)*100,
      url:cses ? 'https://cses.fi/problemset/task/' + (1068+i) + '/' : 'https://codeforces.com/problemset/problem/' + (1400+i) + '/A'
    };
  });
  const ok = result => ({schema_version:1,ok:true,result});
  const fail = message => ({schema_version:1,ok:false,error:{message,code:'fixture'}});
  window.calls = [];
  let cancel, pending, redo = [];
  let source = '#include <iostream>\n\nint main() {\n    int n, x;\n    std::cin >> n >> x;\n    return 0;\n}\n';
  let revision = '1'.repeat(64);
  window.runtime = {
    ClipboardSetText:text => { window.copied = text; return true; },
    EventsOn:(_, fn) => window.deliver = value => { pending = value; fn(); }
  };
  window.go = {main:{App:{
    Cancel:() => { cancel(fail('Run cancelled.')); return true; },
    Request:async (action,args) => {
      window.calls.push([action,args]);
      const get = name => args.includes(name) ? args[args.indexOf(name)+1] : '';
      switch (action) {
        case 'languageTools': {
          if (!args.length) return ok({node:true,version:'1.2.3',cpp:'System',python:window.testTool || 'System'});
          window.testTool = args[1] === 'pyright' ? 'Pyright 1.2.3' : 'System';
          return ok({changed:true});
        }
        case 'preferences': {
          const preferences = JSON.parse(sessionStorage.getItem('fixture.prefs'));
          return ok({exists:Boolean(preferences),preferences});
        }
        case 'savePreferences':sessionStorage.setItem('fixture.prefs',args[0]);return ok({});
        case 'stats':return ok({total:123,codeforces:94,cses:29,handle:'fixture',ratings:[{label:'<1200',count:12}],problems:[problems[0]]});
        case 'export':return ok({path:'/tmp/chart.' + args[0],format:args[0],total:123});
        case 'doctor':return ok({workspace:'/tmp/verd',lang:'cpp',languages:['cpp','python'],checks:[{level:'ok',name:'Compiler',detail:'g++'}]});
        case 'list': {
          const q = get('--query').toLowerCase();
          const source = get('--source'), status = get('--status'), max = +get('--max-rating');
          if (q === 'slow') await new Promise(resolve => {
            window.reply = resolve;
            document.body.dataset.slow = 'true';
          });
          const data = problems.filter(p => (!q || p.name.toLowerCase().includes(q)) && (!source || source === p.source) &&
            (!status || status === p.status) && (!max || (p.rating && p.rating <= max)));
          const start = +get('--offset');
          return ok({problems:data.slice(start,start + +get('--limit')),total:data.length});
        }
        case 'diagram': {
          if(args[0]!=='a'.repeat(64)) return fail('Missing diagram');
          const canvas=document.createElement('canvas');
          canvas.width=1000;canvas.height=194;
          const c=canvas.getContext('2d');
          c.fillStyle='#fff';c.fillRect(0,0,1000,194);
          c.strokeStyle='#2563eb';c.lineWidth=4;c.beginPath();
          c.moveTo(384,95);c.lineTo(384,41);c.lineTo(820,41);c.lineTo(820,95);c.stroke();
          c.font='600 32px sans-serif';c.textAlign='center';c.textBaseline='middle';
          for(const [i,n] of [2,7,5,1].entries()){
            const x=166+i*218;
            c.fillStyle=i%2?'#215eba':'#ecf0f6';c.beginPath();c.roundRect(x-88,78,176,92,15);c.fill();
            c.fillStyle=i%2?'white':'#334155';c.fillText(n,x,125);
          }
          return ok({png:canvas.toDataURL().split(',')[1]});
        }
        case 'problem': {
          const p = problems.find(p => p.url === args[0] || p.id === args[0]);
          const statement = 'You are given a sequence of integers and a target sum. Find two distinct positions whose values add up to the target.\n\nIf several pairs work, return any one of them.\nInput\nThe first line contains two integers n and x. The next line contains n integers.\nOutput\nPrint the two positions, or IMPOSSIBLE if there is no such pair.';
          if (!p && args[0] !== '0First') return fail('Problem unavailable');
          const text = text => ({kind:'text',text});
          const tag = (kind,...children) => ({kind,children});
          const rich = p?.id === '1400A' ? [
            tag('p',text('Find '),tag('strong',text('two distinct positions')),text(' in the array whose values add up to the target $$$x$$$. If several pairs work, print '),tag('em',text('any one')),text(' of them.')),
            tag('p',text('$$$$$$a_i + a_j = x, \\qquad 1 \\le i < j \\le n$$$$$$')),
            {kind:'img',diagram:'a'.repeat(64),text:'Pair sum example'},
            tag('h3',text('Input')),
            tag('p',text('The first line contains two integers $$$n$$$ and $$$x$$$. The next line contains $$$n$$$ integers.')),
            tag('h3',text('Output')),
            tag('p',text('Print the two positions, or '),tag('code',text('IMPOSSIBLE')),text(' if there is no such pair.')),
            tag('h3',text('Constraints')),
            tag('ul',tag('li',text('$$$1 \\le n \\le 2 \\cdot 10^5$$$')),tag('li',text('$$$1 \\le x, a_i \\le 10^9$$$'))),
            tag('table',tag('tbody',tag('tr',tag('th',text('Position')),tag('th',text('Value'))),
              tag('tr',tag('td',text('2')),tag('td',text('7'))),tag('tr',tag('td',text('4')),tag('td',text('1')))))
          ] : undefined;
          return ok({...(p || {id:'0First',name:'First lesson'}),statement,rich,time_limit_ms:1000,memory_limit_mb:256,
            samples:[{input:'4 8\n2 7 5 1\n',output:'2 4\n'}]});
        }
        case 'edit':return ok({path:'/tmp/verd/1400/A/main.cpp'});
        case 'read':return ok({path:args[0],revision,source});
        case 'save':
          if (args[1] !== revision) return fail('File changed.');
          source = args[2]; revision = '2'.repeat(64);
          return ok({path:args[0],revision,source});
        case 'submitPage':return ok({url:args[0]});
        case 'open':return ok({path:args[0]});
        case 'test': {
          if (window.block) return new Promise(resolve => cancel = resolve);
          return ok({verdict:'WA',passed:1,total:2,tests:[
            {name:'Sample 1',verdict:'AC',time_ms:2,memory_mb:1.2},
            {name:'Custom 1',verdict:'WA',input:'4 5\n2 7 5 3',expected:'1 4',actual:window.hostile ? '<img src=x onerror=alert(1)>' : '2 3',detail:'Expected 1 at token 1',time_ms:3,memory_mb:1.2}
          ]});
        }
        case 'workspace':return ok({workspace:'/tmp/next'});
        case 'handoff': { const p = pending; pending = null; return ok(p || {id:''}); }
        case 'pair':return ok({key:'fixture-secret',base:27184,port:27185});
        case 'enableBrowser':return ok({base:27184,port:27185});
        case 'redo':
          if (args[0] === 'add') redo = [{id:'1400A',path:args[1],due:2000000000}];
          if (args[0] === 'done') redo = [];
          return ok({items:redo});
        case 'replay':return ok({items:[]});
        default:throw Error('Unexpected request: ' + action);
      }
    }
  }}};
}
// Measure the scrollable CodeMirror viewport, not the containing pane or
// off-screen document. Exercise the release minimum as well as a laptop.
async function workbench(page, click, snapshot) {
  const press = key => page.keyboard.press(key);
  const coding = page.locator('.cm-scroller');
  const col = page.locator('.splitter[aria-orientation=vertical]');
  assert.equal(await page.isVisible('#catalog'),false);
  assert.equal(await page.isVisible('#testOutput'),false);
  assert.equal(await page.getAttribute('#reviewSolution','aria-label'),'Review submission');
  assert.equal(await page.getAttribute('html','data-theme'),'dark');
  await page.emulateMedia({colorScheme:'light'});
  await page.waitForSelector('html[data-theme=day]');
  await page.emulateMedia({colorScheme:'dark'});
  await page.waitForSelector('html[data-theme=dark]');
  const sizes = [];
  for (const [width,height,minWidth,minHeight] of [[1280,800,850,670],[840,570,780,440]]) {
    await page.setViewportSize({width,height});
    await page.waitForSelector('#task',{state:width > 999 ? 'visible' : 'hidden'});
    const regular = await coding.boundingBox();
    assert.ok(regular.width >= minWidth && regular.height >= minHeight);
    await page.focus('.cm-content');
    await press('F6');
    const focus = await coding.boundingBox();
    assert.ok(focus.width >= width-1 && focus.height >= minHeight);
    assert.equal(await page.isVisible('#task'),false);
    await press('F6');
    sizes.push({width,height,regular,focus});
  }
  console.log('Editor viewport:',JSON.stringify(sizes));
  await page.setViewportSize({width:1280,height:800});
  await col.waitFor({state:"visible"});
  await col.focus();
  await press('ArrowRight');
  assert.equal(await col.getAttribute('aria-valuenow'),'32');
  await press('Home');
  assert.equal(await col.getAttribute('aria-valuenow'),'24');
  await press('End');
  assert.equal(await col.getAttribute('aria-valuenow'),'50');
  const r = await col.boundingBox();
  const region = await page.locator('.workbench').boundingBox();
  await page.mouse.move(r.x+0.5,r.y+40);
  await page.mouse.down();
  await page.mouse.move(region.x+0.3*region.width,r.y+40,{steps:4});
  await page.mouse.up();
  assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('fixture.prefs')).statementWidth),30);
  assert.equal(await col.getAttribute('aria-valuenow'),'30');
  await col.focus();
  await press('Enter');
  assert.equal(await page.isVisible('#task'),false);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'statementToggle');
  await press('Enter');
  assert.equal(await page.isVisible('#task'),true);
  await click('#tests');
  await page.focus('.splitter[aria-orientation=horizontal]');
  await press('ArrowUp');
  assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('fixture.prefs')).testHeight),38);
  await press('Enter');
  assert.equal(await page.isVisible('#testOutput'),false);
  await click('#settings');
  await click('#tourStart');
  for (let i=0;i<8;i++) {
    const target = await page.locator('#highlight').boundingBox();
    assert.ok(target.width>10 && target.height>10,'Invisible step in editor tour: '+i);
    await click('#forward');
  }
  await page.waitForSelector('#prefs[open]');
  await click('[data-theme=night]');
  await page.waitForSelector('html[data-theme=night]');
  await click('#reset');
  await press('Escape');
  await page.focus('.cm-content');
  await press('Control+Shift+p');
  await page.fill('#action','Review submission');
  assert.equal(await page.locator('#choices button').count(),1);
  await click('#palette header button');
  await page.setViewportSize({width:1260,height:804});
  await snapshot('editor');
}

async function test() {
  const opts = {headless:true};
  if (process.env.SPARTICUZ) {
    const bundled = require('@sparticuz/chromium');
    bundled.setGraphicsMode = false;
    Object.assign(opts,{args:bundled.args.filter(arg => arg !== '--disable-web-security'),executablePath:await bundled.executablePath()});
  } else if (process.env.CHROME) opts.executablePath = process.env.CHROME;
  const browser = await chromium.launch(opts);
  try {
    const page = await browser.newPage({viewport:{width:1260,height:804}});
    await page.emulateMedia({colorScheme:'dark'});
    page.setDefaultTimeout(9000);
    const errors = [];
    const loaded = new Set();
    page.on('pageerror',e => errors.push(e.message));
    page.on('console',m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.route('**/*',r => {
      const u = new URL(r.request().url());
      const name = u.pathname.slice(1);
      if (u.origin !== 'https://verd.invalid' || !assets.includes(name)) return r.abort();
      loaded.add(name);
      return r.fulfill({path:path.join(dir,name)});
    });

    const click = selector => page.locator(selector).first().click();
    const snapshot = async name => {
      if (!process.env.SCREENSHOTS) return;
      const dest = path.resolve(process.env.SCREENSHOTS);
      fs.mkdirSync(dest,{recursive:true});
      const prefix = process.env.VERD_UI_CLI ? 'offline-' : 'fixture-';
      await page.screenshot({timeout:30000,path:path.join(dest,prefix+name+'.png')});
    };
    if (process.env.VERD_UI_CLI) {
      await require('./offline.cjs')(page,snapshot,process.env.VERD_UI_CLI);
      assert.deepEqual(errors,[]);
      return;
    }
    await page.addInitScript(fixture);
    await page.goto('https://verd.invalid/index.html');
    await page.waitForSelector('.problem');
    assert.equal(await page.locator('.problem').count(),50);
    const initial = [...loaded].reduce((n,f) => n + fs.statSync(path.join(dir,f)).size,0);
    assert(!loaded.has('katex.js'),'Math must load lazily');
    await snapshot('welcome');
    const prefsBefore = await page.evaluate(() => JSON.stringify(localStorage));
    const writes = () => page.evaluate(() => calls.filter(([action]) => !['preferences','handoff','list','doctor'].includes(action)));
    await click('#firstTour');
    assert.equal(await page.evaluate(() => document.activeElement.id),'forward');
    await page.keyboard.press('ArrowRight');
    await click('#forward');
    await click('#back');
    assert.equal(await page.textContent('#tourCount'),'Step 2 of 8');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await snapshot('tour');
    for (let i = 4; i <= 8; i++) {
      const visible = await page.evaluate(() => {
        const target = document.querySelector('#highlight').getBoundingClientRect();
        const coach = document.querySelector('#coach').getBoundingClientRect();
        return target.width>10 && target.height>10 &&
          (target.right<=coach.left || target.left>=coach.right || target.bottom<=coach.top || target.top>=coach.bottom);
      });
      assert.equal(visible,true,'Step ' + i + ' should spotlight a visible control');
      await click('#forward');
    }
    await page.waitForSelector('#tour',{state:'hidden'});
    assert.equal(await page.evaluate(() => JSON.stringify(localStorage)),prefsBefore);
    assert.deepEqual(await writes(),[]);
    await click('#settings');
    await click('#tourStart');
    await click('#skip');
    await page.waitForSelector('#prefs[open]');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#prefs',{state:'hidden'});
    await page.focus('#search');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('j');
    assert.match(await page.evaluate(() => document.activeElement.textContent),/1400A/);
    await page.keyboard.press('Control+k');
    await page.fill('#action','Settings');
    await page.keyboard.press('Enter');
    await click('#vim');
    await page.keyboard.press('Escape');
    await page.focus('#search');
    await page.keyboard.type('jkGg');
    assert.equal(await page.inputValue('#search'),'jkGg');
    await page.fill('#search','');
    await page.waitForSelector('#results[aria-busy=false]');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('j');
    assert.match(await page.evaluate(() => document.activeElement.textContent),/1401A/);
    await page.keyboard.press('G');
    assert.match(await page.evaluate(() => document.activeElement.textContent),/1449A/);
    await page.keyboard.press('g');
    await page.keyboard.press('g');
    assert.match(await page.evaluate(() => document.activeElement.textContent),/1400A/);
    await page.keyboard.press('Control+d');
    assert.doesNotMatch(await page.evaluate(() => document.activeElement.textContent),/1400A/);
    await page.keyboard.press('Control+u');
    await click('#stats');
    await click('#share summary');
    await click('#export');
    assert.deepEqual(await page.evaluate(() => calls.filter(c=>c[0]==='export').at(-1)[1]),['svg','dark','','']);
    await click('#includeProblems');
    await click('#includeProfile');
    await page.selectOption('#format','PDF');
    await page.selectOption('#paletteChoice','light');
    await click('#export');
    assert.deepEqual(await page.evaluate(() => calls.filter(c=>c[0]==='export').at(-1)[1]),['pdf','light','profile','problems']);
    await snapshot('stats');
    await page.keyboard.press('Escape');
    await click('#stats');
    assert.equal(await page.isChecked('#includeProfile'),false);
    await page.keyboard.press('Escape');
    await click('#start');
    assert.equal(await page.textContent('#detail h2'),'First lesson');
    await click('#next');
    assert.match(await page.textContent('#range'),/^51/);
    await click('#prev');
    await click('#search');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    assert.equal(await page.textContent('#detail h2'),'Pair Sum');
    await page.waitForSelector('.rich .display math');
    await page.waitForSelector('.rich .diagram img');
    assert.equal(await page.locator('.rich strong').first().textContent(),'two distinct positions');
    assert.equal(await page.locator('.rich em').first().textContent(),'any one');
    assert.equal(await page.locator('.rich .raw').count(),0);
    assert.equal(await page.locator('.rich th').count(),2);
    assert.equal(await page.locator('.rich li').count(),2);
    assert.equal(await page.locator('.rich .diagram img').evaluate(img=>img.naturalWidth),1000);
    await snapshot('reader');
    await click('.rich .diagram');
    await click('.diagramView button:has-text("Actual size")');
    assert.equal(await page.locator('.diagramView .actual img').evaluate(img=>img.offsetWidth),1000);
    await click('.diagramView button:has-text("2×")');
    assert.equal(await page.locator('.diagramView .actual img').evaluate(img=>img.offsetWidth),2000);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.diagramView[open]').count(),0);
    await page.evaluate(async()=>{
      const {formatted}=await import('./statement.js');
      const sample=formatted([
        {kind:'script',children:[{kind:'text',text:'other'}]},
        {kind:'text',text:'$$$\\frac{1}{2}$$$ $$$\\unknownMath{x}$$$'},
        {kind:'text',text:'$$$\\includegraphics{https://example.invalid/image.png}$$$'},
        {kind:'code',children:[{kind:'text',text:'$$$x$$$'}]},
        {kind:'link',url:'javascript:alert(1)',children:[{kind:'text',text:'not a button'}]},
        {kind:'text',text:'<img src=x onerror=alert(1)>'}
      ]);
      sample.id='untrusted';
      document.body.append(sample);
    });
    await page.waitForSelector('#untrusted math mfrac',{state:'attached'});
    assert.equal(await page.locator('#untrusted :is(script,button,iframe,img,a)').count(),0);
    assert.equal(await page.locator('#untrusted code').textContent(),'$$$x$$$');
    assert.match(await page.locator('#untrusted .raw').first().textContent(),/unknownMath/);
    await page.locator('#untrusted').evaluate(n=>n.remove());
    await click('.samples .block button');
    assert.equal(await page.evaluate(() => window.copied),'4 8\n2 7 5 1\n');
    await click('#bookmark');
    await click('[data-view=saved]');
    assert.equal(await page.locator('.problem').count(),1);
    await click('[data-view=library]');
    await click('#settings');
    await click('#vim');
    await page.keyboard.press('Escape');
    await click('#prepare');
    await page.waitForSelector('.cm-content[contenteditable=true]');
    assert.equal(await page.isVisible('#open'),false);
    assert.equal(await page.evaluate(() => calls.some(c => c[0] === 'open')),false);
    await page.waitForSelector('#task .rich math');
    await page.waitForSelector('#task .rich .diagram img');
    await workbench(page,click,snapshot);
    await click('.ve-review');
    await page.waitForSelector('.ve-dialog[open]');
    assert.equal(await page.isChecked('.ve-session input'),false);
    await click('.ve-copy');
    assert.match(await page.evaluate(() => copied),/int main/);
    assert.equal(await page.evaluate(() => calls.some(c => c[0]==='submitPage')),false);
    await click('.ve-compact');
    assert.equal(await page.evaluate(() => calls.filter(c=>c[0]==='submitPage').at(-1)[1][1]),'compact');
    await click('.ve-close');
    await click('.cm-content');
    await page.keyboard.press('Control+Home');
    await page.keyboard.type('// draft');
    await page.keyboard.press('Enter');
    await click('[data-view=library]');
    await page.locator('.problem').nth(1).click();
    assert.equal(await page.textContent('#detail h2'),'Pair Sum');
    assert.equal(await page.isVisible('#catalog'),false);
    assert.match(await page.textContent('.ve-status'),/Unsaved/);
    await page.focus('.cm-content');
    // Keep the actual view, editable draft and insertion point through both
    // the side-by-side toggle and the narrow reader modal.
    const original = await page.locator('.cm-content').elementHandle();
    await page.keyboard.press('Control+Home');
    await page.keyboard.press('End');
    const before = await page.textContent('.cm-content');
    const caret = await page.textContent('.ve-caret');
    for (const width of [1280,840]) {
      await page.setViewportSize({width,height:width === 840 ? 570 : 800});
      await page.waitForSelector('#task',{state:width === 840 ? 'hidden' : 'visible'});
      await page.keyboard.press('F4');
      if (width === 840) {
        await page.waitForSelector('.statementSheet[open] #task');
        await snapshot('compact-statement');
        await page.keyboard.press('Escape');
        await page.waitForSelector('.statementSheet',{state:'hidden'});
        await page.waitForSelector('.cm-content:focus');
      } else {
        assert.equal(await page.isVisible('#task'),false);
        await page.keyboard.press('F4');
        assert.equal(await page.isVisible('#task'),true);
      }
      await page.keyboard.press('F6');
      await page.keyboard.press('F6');
      assert.equal(await original.evaluate(el=>el === document.querySelector('.cm-content')),true);
      assert.equal(await page.textContent('.ve-caret'),caret);
      assert.equal(await page.textContent('.cm-content'),before);
      assert.equal(await page.textContent('.ve-status'),'Unsaved');
    }
    await page.setViewportSize({width:1260,height:804});
    await page.keyboard.press('Control+Enter');
    await page.waitForSelector('.tests');
    assert.equal(await page.textContent('.cm-content'),before);
    assert.equal(await page.isVisible('.cm-content'),true);
    await click('#tests');
    assert.equal(await page.isVisible('#testOutput'),false);
    assert.match(await page.textContent('#tests'),/WA/);
    await click('#tests');
    assert.equal(await page.evaluate(() => calls.some(c => c[0] === 'save' && c[1][2].includes('// draft'))),true);
    await click('#settings');
    await page.selectOption('#after','open');
    await page.keyboard.press('Escape');
    await click('#open');
    assert.equal(await page.evaluate(() => calls.some(c => c[0] === 'open')),true);
    await page.waitForSelector('.tests .block');
    assert.match(await page.textContent('.tests'),/Wrong answer/);
    await snapshot('tests');
    await page.evaluate(() => window.hostile = true);
    await click('#run');
    await page.waitForSelector('.tests .block');
    assert.match(await page.textContent('.tests'),/onerror/);
    assert.equal(await page.locator('.tests img').count(),0);
    await page.evaluate(() => window.block = true);
    await click('#run');
    await click('#tests');
    await click('#cancel');
    await page.waitForSelector('.report.bad',{state:'attached'});
    assert.equal(await page.isVisible('#testOutput'),false);
    await click('#tests');
    await page.waitForSelector('.report.bad');
    assert.equal(await page.textContent('.report.bad'),'Run cancelled.');
    await click('.taskBar button.link');
    await click('#practice');
    await click('#history button:text("Done")');
    assert.match(await page.textContent('#history'),/Queue redo/);
    await page.keyboard.press('Escape');
    await click('#setup');
    await click('#guide > details summary');
    await click('#enableBrowser');
    await click('#pair');
    assert.match(await page.textContent('#pairing'),/fixture-secret/);
    await page.keyboard.press('Escape');
    await page.waitForSelector('#pairing:empty',{state:'attached'});
    await page.evaluate(() => window.deliver({id:'cses:1070'}));
    await page.waitForSelector('#crumb:has-text("cses:1070")');
    assert.equal(await page.locator('#run').isDisabled(),true);
    await click('[data-source=cses]');
    assert.equal(await page.locator('.problem:not(:has-text("cses:"))').count(),0);
    await click('[data-source=cf]');
    await click('#filters');
    await page.selectOption('#rating','1000');
    await page.selectOption('#status','unsolved');
    assert.equal(await page.locator('.problem').count(),50);
    await click('#clear');
    await page.fill('#search','slow');
    await page.waitForSelector('body[data-slow]');
    await page.fill('#search','Train');
    await page.evaluate(() => window.reply());
    await page.waitForSelector('.problem:has-text("Train")');
    await page.fill('#search','cses1070');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#detail h2:has-text("The Last Train")');
    await click('#clear');
    await click('#settings');
    await click('button[data-theme=dusk]');
    await click('[data-surface=glass]');
    await click('#spoilers');
    await click('#reduce');
    await page.selectOption('#font','serif');
    assert.equal(await page.inputValue('#intelligence'),'off');
    await page.selectOption('#intelligence','manual');
    await snapshot('settings');
    assert.equal(await page.evaluate(() => calls.filter(([a]) => a === 'languageTools').length),0);
    await click('#languageTools > summary');
    await click('#languageTools button:has-text("Install Pyright")');
    await page.waitForSelector('#languageTools p:has-text("Python · Pyright 1.2.3")');
    await click('#languageTools button:has-text("Use system")');
    await page.waitForSelector('#languageTools p:has-text("Python · System")');
    assert.equal(await page.inputValue('#intelligence'),'manual');
    await click('#languageTools > summary');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.tags').count(),0);
    await page.reload();
    await page.waitForSelector('.problem');
    assert.equal(await page.getAttribute('html','data-theme'),'dusk');
    assert.equal(await page.inputValue('#intelligence'),'manual');
    assert.equal(await page.evaluate(() => localStorage.getItem('verd.prefs')),null);
    // Upgrade only known UI fields. Real workspace paths, pairing keys and source
    // must not be included even when legacy local storage contains extra keys.
    await page.evaluate(() => {
      sessionStorage.removeItem('fixture.prefs');
      localStorage.setItem('verd.prefs',JSON.stringify({theme:'dusk',font:'serif',surface:'glass',spoilers:true,reduce:true,intelligence:'auto',workspace:'/tmp/not-config',unknown:'fixture-secret'}));
    });
    await page.reload();
    await page.waitForSelector('.problem');
    assert.equal(await page.evaluate(() => localStorage.getItem('verd.prefs')),null);
    assert.equal(await page.evaluate(() => JSON.parse(sessionStorage.getItem('fixture.prefs')).font),'serif');
    assert.equal(await page.inputValue('#intelligence'),'off');
    assert.equal(await page.evaluate(() => calls.filter(c=>c[0]==='savePreferences').length),1);
    assert.equal(await page.evaluate(() => sessionStorage.getItem('fixture.prefs').includes('fixture-secret')),false);
    await page.reload();
    await page.waitForSelector('.problem');
    assert.equal(await page.evaluate(() => calls.filter(c=>c[0]==='savePreferences').length),0);
    await click('.problem');
    await snapshot('glass');
    await click('#settings');
    await click('#reset');
    await click('button[data-theme=day]');
    await page.keyboard.press('Escape');
    await snapshot('paper');
    await page.setViewportSize({width:840,height:570});
    await click('#settings');
    await page.selectOption('#size','20');
    await page.keyboard.press('Escape');
    await snapshot('small');
    for (const selector of ['body','aside','nav','main','#results','#reader','footer']) {
      assert.ok(await page.locator(selector).evaluate(n => n.scrollWidth <= n.clientWidth + 1),selector + ' horizontal overflow');
    }
    await click('#panel');
    assert.equal(await page.isVisible('nav'),false);
    await page.keyboard.press('/');
    assert.equal(await page.isVisible('nav'),true);
    await page.setViewportSize({width:1260,height:804});
    await click('#settings');
    await click('#reset');
    await page.keyboard.press('Escape');
    // Directly change a filter to bypass the 120ms typing debounce. Measure
    // dispatch through forced layout, including a 10k-row in-memory fixture scan.
    const timing = await page.evaluate(async () => {
      const durations = [];
      const results = document.getElementById('results');
      for (let i=0;i<110;i++) {
        const start = performance.now();
        document.getElementById('search').value = ['train','pair','values','grid'][i%4];
        document.getElementById('status').dispatchEvent(new Event('change'));
        while (results.getAttribute('aria-busy') === 'true') await Promise.resolve();
        void results.offsetHeight;
        if (i>=10) durations.push(performance.now()-start);
      }
      durations.sort((a,b) => a-b);
      return {n:durations.length,median_ms:durations[49],p95_ms:durations[94],rows:results.children.length};
    });
    assert.equal(timing.rows,50);
    const buffers = assets.map(file => fs.readFileSync(path.join(dir,file)));
    assert.deepEqual(errors,[]);
    console.log('PASS: desktop bridge fixture, keyboard, persistence, responsive layout, escaping and cancellation');
    console.log(JSON.stringify({chromium:browser.version(),initial_bytes:initial,bytes:buffers.reduce((n,b) => n+b.length,0),
      gzip_bytes:buffers.reduce((n,b) => n+gzipSync(b).length,0),fixture_search_layout:timing}));
  } finally { await browser.close(); }
}
test().catch(e => { console.error(e); process.exitCode = 1; });

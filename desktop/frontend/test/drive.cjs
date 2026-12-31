// Open the real frontend with the synthetic bridge for exploratory checks:
//   const {open} = require('./drive.cjs');
//   const {page,errors,close} = await open({width:1260,height:804,theme:'dark'});
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const path = require('node:path');
const { fixture } = require('./fixture.cjs');
const dir = path.resolve(__dirname,'..');

exports.open = async ({width = 1260,height = 804,theme = 'dark',scale = 1,prefs} = {}) => {
  const browser = await chromium.launch({headless:true,executablePath:process.env.CHROME});
  const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:scale});
  await page.emulateMedia({colorScheme:theme});
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror',e => errors.push(e.message));
  page.on('console',m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('**/*',r => {
    const u = new URL(r.request().url()), file = path.join(dir,u.pathname.slice(1));
    if (u.origin !== 'https://verd.invalid' || path.dirname(file) !== dir || !fs.existsSync(file)) return r.abort();
    return r.fulfill({path:file});
  });
  await page.addInitScript(fixture);
  if (prefs) await page.addInitScript(p => sessionStorage.getItem('fixture.prefs') || sessionStorage.setItem('fixture.prefs',p),JSON.stringify(prefs));
  await page.addInitScript(() => localStorage.getItem('verd.langs') || localStorage.setItem('verd.langs','{"":"cpp"}'));
  await page.goto('https://verd.invalid/index.html');
  await page.waitForFunction(() => window.calls?.some(c => c[0] === 'handoff'));
  return {page,errors,close:()=>browser.close()};
};

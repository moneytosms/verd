// Runs every UI check at once, each in its own browser. Pass names to run some:
//   node desktop/frontend/test/smoke.cjs list bench
// With VERD_UI_CLI set, only the real-CLI lesson runs.
const assert = require('node:assert/strict');
const {open} = require('./drive.cjs');

const names = process.env.VERD_UI_CLI ? ['offline'] : process.argv.length > 2 ? process.argv.slice(2) : ['shell','list','pages','bench','contests','controls'];
Promise.all(names.map(async name => {
  const start = performance.now();
  try {
    await require('./' + name + '.cjs')(open,assert);
    console.log('PASS ' + name + ' ' + ((performance.now() - start) / 1000).toFixed(1) + ' s');
  } catch (err) {
    process.exitCode = 1;
    console.error('FAIL ' + name + '\n' + (err.stack || err));
  }
}));

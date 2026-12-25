/* node unit tests for lessons.js checks + engine.js adaptive/progress logic.
   run: node tests/unit.test.cjs   (from the project root)
   the individual tests live in checks-basics.test.cjs, checks-later.test.cjs and engine.test.cjs,
   and this file gives them the shared helpers. */

'use strict';
const path = require('path');
const assert = require('assert');
const LESSONS = require(path.join(__dirname, '..', 'lessons.js'));
const E = require(path.join(__dirname, '..', 'engine.js'));

const IDS = LESSONS.map(l => l.id);
const byId = id => LESSONS.find(l => l.id === id);
let passed = 0, failed = 0;
const failures = [];

function test(name, fn) {
  try { fn(); passed++; }
  catch (err) { failed++; failures.push(name + '\n    ' + String(err.message).split('\n')[0]); }
}
function ok(cond, msg) { assert.ok(cond, msg || 'expected truthy'); }
function eq(a, b, msg) { assert.deepStrictEqual(a, b, msg); }

function evalNormal(id, code) { return E.evaluate(byId(id), code, 'normal'); }
function evalEasy(id, code) { return E.evaluate(byId(id), code, 'easy'); }
function texts(res) { return res.results.map(r => r.text).join(' | '); }

const T = { test, ok, eq, evalNormal, evalEasy, texts, LESSONS, E, IDS, byId };

require('./checks-basics.test.cjs')(T);
require('./checks-later.test.cjs')(T);
require('./engine.test.cjs')(T);

/* ---------- summary ---------- */

console.log('\nunit tests: ' + passed + ' passed, ' + failed + ' failed');
if (failed) {
  console.log('\nfailures:');
  failures.forEach(f => console.log('  ✗ ' + f));
  process.exit(1);
}

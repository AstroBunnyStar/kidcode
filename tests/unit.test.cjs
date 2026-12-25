/* node unit tests for lessons.js checks + engine.js adaptive/progress logic.
   run: node tests/unit.test.cjs   (from the project root) */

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

/* ---------- structure ---------- */

test('there are 11 lessons in the expected order', () => {
  eq(IDS, ['what-is-html', 'headings-and-paragraphs', 'lists-and-links', 'images', 'css-colors-fonts', 'boxes-and-layout', 'buttons', 'js-click-change', 'tidy-code', 'plan-first', 'build-your-own']);
});

test('the tidy helper is switched on for the later lessons only', () => {
  eq(LESSONS.map(l => !!l.tidy), [false, false, false, false, false, false, false, false, true, true, true]);
});

test('every lesson has the full shape', () => {
  LESSONS.forEach(l => {
    ok(typeof l.id === 'string' && /^[a-z0-9-]+$/.test(l.id), l.id + ' id');
    ok(typeof l.title === 'string' && l.title.length > 2, l.id + ' title');
    ok(typeof l.blurb === 'string' && l.blurb.length > 5, l.id + ' blurb');
    ok(Array.isArray(l.read) && l.read.length >= 2, l.id + ' read');
    ok(typeof l.example === 'string' && l.example.length > 2, l.id + ' example');
    ok(typeof l.task === 'string' && l.task.length > 10, l.id + ' task');
    ok(typeof l.starter === 'string' && l.starter.length > 2, l.id + ' starter');
    ok(typeof l.checks === 'function', l.id + ' checks');
    ok(Array.isArray(l.hints) && l.hints.length >= 3, l.id + ' hints');
    ok(Array.isArray(l.steps) && l.steps.length >= 3, l.id + ' steps');
    ok(l.easier && typeof l.easier.task === 'string' && typeof l.easier.starter === 'string' && typeof l.easier.checks === 'function', l.id + ' easier');
    ok(l.bonus && typeof l.bonus.task === 'string' && typeof l.bonus.check === 'function', l.id + ' bonus');
  });
});

test('lesson ids are unique and the copy has no em dashes', () => {
  eq(new Set(IDS).size, IDS.length);
  const blob = JSON.stringify(LESSONS) + require('fs').readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
  ok(!/\u2014/.test(blob), 'found an em dash');
  ok(!/elevate/i.test(blob), 'found corporate speak');
});

test('starter code fails the normal checks for every lesson', () => {
  LESSONS.forEach(l => {
    const res = evalNormal(l.id, l.starter);
    ok(!res.passed, l.id + ' starter should fail but passed');
    ok(res.results.length >= 1 && res.results.every(r => typeof r.text === 'string' && r.text.length > 3), l.id + ' messages');
  });
});

test('starter code also fails the easier checks for every lesson', () => {
  LESSONS.forEach(l => {
    const res = evalEasy(l.id, l.easier.starter);
    ok(!res.passed, l.id + ' easier starter should fail but passed');
  });
});

/* ---------- lesson 1 ---------- */

test('L1: good answer passes', () => {
  const r = evalNormal('what-is-html', '<h1>hello, internet!</h1>');
  ok(r.passed, texts(r));
});
test('L1: missing closing tag gives the closing tag message', () => {
  const r = evalNormal('what-is-html', '<h1>hello, internet!');
  ok(!r.passed);
  ok(/closing tag/.test(texts(r)) && /<\/h1>/.test(texts(r)), texts(r));
});
test('L1: empty heading fails kindly', () => {
  const r = evalNormal('what-is-html', '<h1>   </h1>');
  ok(!r.passed && /empty/.test(texts(r)), texts(r));
});
test('L1: h1 inside an HTML comment does not count', () => {
  const r = evalNormal('what-is-html', '<!-- <h1>nope</h1> -->\n<h2>hi</h2>');
  ok(!r.passed && /no <h1>/.test(texts(r)), texts(r));
});
test('L1: bonus needs an h2 with words', () => {
  const l = byId('what-is-html');
  ok(!E.evaluateBonus(l, '<h1>hi</h1>'));
  ok(E.evaluateBonus(l, '<h1>hi</h1>\n<h2>a subtitle</h2>'));
});

/* ---------- lesson 2 ---------- */

test('L2: good answer passes', () => {
  const r = evalNormal('headings-and-paragraphs', '<h1>my day</h1><p>one</p><p>two</p><p>three</p>');
  ok(r.passed, texts(r));
});
test('L2: only two paragraphs fails with a count message', () => {
  const r = evalNormal('headings-and-paragraphs', '<h1>my day</h1><p>one</p><p>two</p>');
  ok(!r.passed && /you have 2 with words/.test(texts(r)), texts(r));
});
test('L2: unclosed p is caught', () => {
  const r = evalNormal('headings-and-paragraphs', '<h1>my day</h1><p>one</p><p>two</p><p>three');
  ok(!r.passed && /every <p> needs a <\/p>/.test(texts(r)), texts(r));
});
test('L2: missing h1 is reported', () => {
  const r = evalNormal('headings-and-paragraphs', '<p>a</p><p>b</p><p>c</p>');
  ok(!r.passed && /no <h1>/.test(texts(r)), texts(r));
});
test('L2: bonus strong tag', () => {
  const l = byId('headings-and-paragraphs');
  ok(!E.evaluateBonus(l, '<p>hi there</p>'));
  ok(E.evaluateBonus(l, '<p>hi <strong>BOOM</strong></p>'));
});

/* ---------- lesson 3 ---------- */

const goodL3 = '<h2>stuff</h2><ul><li>a</li><li>b</li><li>c</li></ul><p><a href="https://example.com">cool</a></p>';
test('L3: good answer passes', () => {
  const r = evalNormal('lists-and-links', goodL3);
  ok(r.passed, texts(r));
});
test('L3: two list items fails', () => {
  const r = evalNormal('lists-and-links', '<ul><li>a</li><li>b</li></ul><a href="https://example.com">cool</a>');
  ok(!r.passed && /your list has 2 things/.test(texts(r)), texts(r));
});
test('L3: fake href fails', () => {
  const r = evalNormal('lists-and-links', goodL3.replace('https://example.com', '#'));
  ok(!r.passed && /placeholder/.test(texts(r)), texts(r));
});
test('L3: junk href fails (a bare word is not a web address)', () => {
  const r = evalNormal('lists-and-links', goodL3.replace('https://example.com', 'banana'));
  ok(!r.passed && /web address/.test(texts(r)), texts(r));
});
test('L3: javascript href fails', () => {
  const r = evalNormal('lists-and-links', goodL3.replace('https://example.com', 'javascript:alert(1)'));
  ok(!r.passed && /web address/.test(texts(r)), texts(r));
});
test('L3: plain domain href passes', () => {
  const r = evalNormal('lists-and-links', goodL3.replace('https://example.com', 'example.com'));
  ok(r.passed, texts(r));
});
test('L3: missing closing a fails', () => {
  const r = evalNormal('lists-and-links', goodL3.replace('</a>', ''));
  ok(!r.passed && /<\/a>/.test(texts(r)), texts(r));
});
test('L3: unclosed list fails', () => {
  const r = evalNormal('lists-and-links', '<ul><li>a</li><li>b</li><li>c</li><a href="https://example.com">cool</a>');
  ok(!r.passed && /<\/ul>/.test(texts(r)), texts(r));
});
test('L3: bonus link inside a list item', () => {
  const l = byId('lists-and-links');
  ok(!E.evaluateBonus(l, goodL3));
  ok(E.evaluateBonus(l, '<ul><li><a href="https://example.com">a</a></li><li>b</li></ul>'));
});

/* ---------- lesson 4 ---------- */

const moonSrc = "data:image/svg+xml,%3Csvg%3E%3C/svg%3E";
test('L4: good answer passes', () => {
  const r = evalNormal('images', `<img src="${moonSrc}" alt="a purple moon with a face" width="160">`);
  ok(r.passed, texts(r));
});
test('L4: empty alt fails', () => {
  const r = evalNormal('images', `<img src="${moonSrc}" alt="" width="160">`);
  ok(!r.passed && /alt is empty/.test(texts(r)), texts(r));
});
test('L4: missing alt fails', () => {
  const r = evalNormal('images', `<img src="${moonSrc}" width="160">`);
  ok(!r.passed && /no alt/.test(texts(r)), texts(r));
});
test('L4: missing width fails the normal check but passes the easy one', () => {
  const code = `<img src="${moonSrc}" alt="a moon">`;
  const normal = evalNormal('images', code), easy = evalEasy('images', code);
  ok(!normal.passed && /width="160"/.test(texts(normal)), texts(normal));
  ok(easy.passed, texts(easy));
});
test('L4: starter only fails on alt (stroke-width in the svg does not count as width)', () => {
  const starter = byId('images').starter;
  const r = evalNormal('images', starter);
  ok(!r.passed);
  const txt = texts(r);
  ok(/alt is empty/.test(txt), txt);
  ok(/still full size/.test(txt) && !/width set to/.test(txt), 'stroke-width must not count as width: ' + txt);
});
test('L4: no img fails', () => {
  const r = evalNormal('images', '<h2>no picture</h2>');
  ok(!r.passed && /no <img>/.test(texts(r)), texts(r));
});
test('L4: bonus needs two images with alts', () => {
  const l = byId('images');
  ok(!E.evaluateBonus(l, `<img src="${moonSrc}" alt="a moon">`));
  ok(!E.evaluateBonus(l, `<img src="${moonSrc}" alt="a moon"><img src="https://picsum.photos/200/150" alt="">`));
  ok(E.evaluateBonus(l, `<img src="${moonSrc}" alt="a moon"><img src="https://picsum.photos/200/150" alt="a photo">`));
});

/* ---------- lesson 5 ---------- */

test('L5: good answer passes', () => {
  const r = evalNormal('css-colors-fonts', '<style>h1 { color: #6a3d9a; } body { background: #fdf6d8; font-family: Georgia, serif; }</style><h1>hi</h1>');
  ok(r.passed, texts(r));
});
test('L5: starter colors fail as "still the starter"', () => {
  const r = evalNormal('css-colors-fonts', '<style>h1 { color: #1a1a1e; } body { background: #fffdf8; }</style>');
  ok(!r.passed, 'should fail');
  ok(/starter ink color/.test(texts(r)) && /background is still the starter/.test(texts(r)) && /font-family/.test(texts(r)), texts(r));
});
test('L5: background-color counts as background', () => {
  const r = evalNormal('css-colors-fonts', '<style>h1 { color: tomato; } body { background-color: lavender; font-family: Georgia, serif; }</style>');
  ok(r.passed, texts(r));
});
test('L5: easy mode only checks the heading color', () => {
  const r = evalEasy('css-colors-fonts', '<style>h1 { color: tomato; } body { background: #fffdf8; }</style>');
  ok(r.passed, texts(r));
});
test('L5: bonus needs h1 background + padding', () => {
  const l = byId('css-colors-fonts');
  ok(!E.evaluateBonus(l, '<style>h1 { color: tomato; }</style>'));
  ok(E.evaluateBonus(l, '<style>h1 { color: tomato; background: #f2b705; padding: 6px 12px; }</style>'));
});

/* ---------- lesson 6 ---------- */

test('L6: good answer passes', () => {
  const r = evalNormal('boxes-and-layout', '<style>.card { background: #f2b705; padding: 16px; border: 3px solid #1a1a1e; }</style>');
  ok(r.passed, texts(r));
});
test('L6: zero padding fails and border none fails', () => {
  const r = evalNormal('boxes-and-layout', '<style>.card { padding: 0; border: none; }</style>');
  ok(!r.passed && /padding: 16px/.test(texts(r)) && /turned off/.test(texts(r)), texts(r));
});
test('L6: missing .card rule fails', () => {
  const r = evalNormal('boxes-and-layout', '<style>card { padding: 16px; border: 3px solid black; }</style>');
  ok(!r.passed && /no \.card rule/.test(texts(r)), texts(r));
});
test('L6: easy mode only checks padding', () => {
  ok(evalEasy('boxes-and-layout', '<style>.card { background: #f2b705; padding: 16px; }</style>').passed);
});
test('L6: bonus needs border-radius + margin', () => {
  const l = byId('boxes-and-layout');
  ok(!E.evaluateBonus(l, '<style>.card { padding: 16px; border: 3px solid #000; border-radius: 12px; }</style>'));
  ok(E.evaluateBonus(l, '<style>.card { padding: 16px; border: 3px solid #000; border-radius: 12px; margin: 4px; }</style>'));
});

/* ---------- lesson 7 ---------- */

const goodL7 = '<style>button { background: #c9c3f2; padding: 10px 18px; } button:hover { background: #6a3d9a; }</style><button>do not press</button>';
test('L7: good answer passes', () => {
  const r = evalNormal('buttons', goodL7);
  ok(r.passed, texts(r));
});
test('L7: "press me" still there fails', () => {
  const r = evalNormal('buttons', goodL7.replace('do not press', 'press me'));
  ok(!r.passed && /be silly/.test(texts(r)), texts(r));
});
test('L7: no hover rule fails', () => {
  const r = evalNormal('buttons', '<style>button { background: gold; padding: 8px; }</style><button>poke</button>');
  ok(!r.passed && /no hover rule yet/.test(texts(r)), texts(r));
});
test('L7: missing padding fails', () => {
  const r = evalNormal('buttons', '<style>button { background: gold; } button:hover { background: pink; }</style><button>poke</button>');
  ok(!r.passed && /needs padding/.test(texts(r)), texts(r));
});
test('L7: empty hover rule fails', () => {
  const r = evalNormal('buttons', '<style>button { background: gold; padding: 9px; } button:hover { }</style><button>poke</button>');
  ok(!r.passed && /hover rule is empty/.test(texts(r)), texts(r));
});
test('L7: easy mode skips hover', () => {
  ok(evalEasy('buttons', '<style>button { background: gold; padding: 9px; }</style><button>poke</button>').passed);
});
test('L7: bonus needs border-radius + cursor pointer', () => {
  const l = byId('buttons');
  ok(!E.evaluateBonus(l, goodL7.replace('padding: 10px 18px;', 'padding: 10px 18px; border-radius: 999px;')));
  ok(E.evaluateBonus(l, goodL7.replace('padding: 10px 18px;', 'padding: 10px 18px; border-radius: 999px; cursor: pointer;')));
});

/* ---------- lesson 8 ---------- */

const goodL8a = '<h1 id="message">hi</h1><button id="magic">go</button><script>document.getElementById("magic").onclick = function() { document.getElementById("message").textContent = "you clicked!"; };</script>';
const goodL8b = '<h1 id="message">hi</h1><button id="magic">go</button><script>var m = document.getElementById("magic");\nm.addEventListener("click", function () { document.getElementById("message").innerHTML = "yay"; });</script>';
const goodL8c = '<h1 id="message">hi</h1><button id="magic" onclick="document.getElementById(\'message\').textContent=\'hey\'">go</button><script>/* inline */</script>';
test('L8: all three click styles pass', () => {
  ok(evalNormal('js-click-change', goodL8a).passed, 'onclick prop');
  ok(evalNormal('js-click-change', goodL8b).passed, 'addEventListener');
  ok(evalNormal('js-click-change', goodL8c).passed, 'inline onclick attr');
});
test('L8: the easy starter fails until PUT NEW WORDS HERE is replaced', () => {
  const starter = byId('js-click-change').easier.starter;
  const r = evalEasy('js-click-change', starter);
  ok(!r.passed && /PUT NEW WORDS HERE/.test(texts(r)), texts(r));
  ok(evalEasy('js-click-change', starter.replace('PUT NEW WORDS HERE', 'you clicked me!')).passed);
});
test('L8: empty script fails', () => {
  const r = evalNormal('js-click-change', '<h1 id="message">hi</h1><button id="magic">go</button><script>// nothing here yet\n</script>');
  ok(!r.passed && /no javascript in it yet/.test(texts(r)), texts(r));
});
test('L8: no script fails', () => {
  const r = evalNormal('js-click-change', '<h1 id="message">hi</h1><button id="magic">go</button>');
  ok(!r.passed && /no <script>/.test(texts(r)), texts(r));
});
test('L8: script that never hooks a click fails', () => {
  const r = evalNormal('js-click-change', '<h1 id="message">hi</h1><button id="magic">go</button><script>var x = 1 + 1;</script>');
  ok(!r.passed && /nothing is listening for a click/.test(texts(r)), texts(r));
});
test('L8: click that never changes text fails', () => {
  const r = evalNormal('js-click-change', '<h1 id="message">hi</h1><button id="magic">go</button><script>var magic = document.getElementById("magic"); magic.onclick = function () { alert("hi"); };</script>');
  ok(!r.passed && /nothing changes the words/.test(texts(r)), texts(r));
});
test('L8: changing some other element fails with a message', () => {
  const r = evalNormal('js-click-change', '<h1 id="message">hi</h1><button id="magic">go</button><script>var magic = document.getElementById("magic"); magic.onclick = function () { document.getElementById("other").textContent = "x"; };</script>');
  ok(!r.passed && /not the #message heading/.test(texts(r)), texts(r));
});
test('L8: bonus needs a style.color change', () => {
  const l = byId('js-click-change');
  ok(!E.evaluateBonus(l, goodL8a));
  ok(E.evaluateBonus(l, goodL8a.replace('};</script>', 'document.getElementById("message").style.color = "purple"; };</script>')));
});

/* ---------- lesson 9 ---------- */

const goodL9 = `<style>body { background: #fdf6d8; font-family: Georgia, serif; } h1 { color: #6a3d9a; }</style>
<h1>why frogs are perfect</h1>
<p>frogs are small and damp and they do not care about your opinions.</p>
<p>they also have great hats.</p>
<ul><li>good jumpers</li><li>good hats</li></ul>
<img src="https://picsum.photos/200/150" alt="a frog">`;
test('L9: good answer passes', () => {
  const r = evalNormal('build-your-own', goodL9);
  ok(r.passed, texts(r));
});
test('L9: emoji counts as a picture in normal mode', () => {
  const code = goodL9.replace(/<img[^>]*>/, '<p>frogs are perfect 🐸</p>');
  ok(evalNormal('build-your-own', code).passed, 'emoji should count');
});
test('L9: missing picture fails in normal mode but not in easy mode', () => {
  const code = goodL9.replace(/<img[^>]*>/, '');
  const normal = evalNormal('build-your-own', code);
  ok(!normal.passed && /add a picture/.test(texts(normal)), texts(normal));
  ok(evalEasy('build-your-own', code).passed, 'easy mode needs no picture');
});
test('L9: only one paragraph fails', () => {
  const r = evalNormal('build-your-own', goodL9.replace('<p>they also have great hats.</p>', ''));
  ok(!r.passed && /you have 1 <p> paragraph/.test(texts(r)), texts(r));
});
test('L9: no list and no link fails', () => {
  const r = evalNormal('build-your-own', goodL9.replace('<ul><li>good jumpers</li><li>good hats</li></ul>', ''));
  ok(!r.passed && /add a list/.test(texts(r)), texts(r));
});
test('L9: a real link can replace the list', () => {
  const code = goodL9.replace('<ul><li>good jumpers</li><li>good hats</li></ul>', '<p><a href="https://example.com">frog facts</a></p>');
  ok(evalNormal('build-your-own', code).passed);
});
test('L9: one css rule fails normal but passes easy', () => {
  const code = goodL9.replace(' h1 { color: #6a3d9a; }', '');
  ok(!evalNormal('build-your-own', code).passed);
  ok(evalEasy('build-your-own', code).passed);
});
test('L9: bonus needs a button click plus a text change', () => {
  const l = byId('build-your-own');
  ok(!E.evaluateBonus(l, goodL9));
  ok(E.evaluateBonus(l, goodL9 + '<button id="b">boop</button><script>document.getElementById("b").onclick = function () { document.getElementById("score").textContent = "1"; };</script>'));
});

/* ---------- engine: adaptive rules ---------- */

test('hintAllowance grows with wrong tries and caps at the hint count', () => {
  eq([0, 1, 2, 3, 4, 9].map(t => E.hintAllowance(t, 4)), [1, 2, 3, 4, 4, 4]);
  eq([0, 1, 2, 3].map(t => E.hintAllowance(t, 3)), [1, 2, 3, 3]);
});
test('steps show at 2 wrong tries, easier version at 3', () => {
  eq([0, 1, 2, 3].map(t => E.shouldShowSteps(t)), [false, false, true, true]);
  eq([0, 1, 2, 3].map(t => E.shouldOfferEasier(t)), [false, false, false, true]);
  eq([0, 1, 2, 3].map(t => E.shouldAutoReveal(t)), [false, false, true, true]);
});
test('autoHintCount reveals extra hints after wrong runs', () => {
  eq([0, 1, 2, 3, 4].map(t => E.autoHintCount(t, 4)), [0, 0, 2, 3, 4]);
  eq([2, 3].map(t => E.autoHintCount(t, 3)), [2, 3]);
});
test('evaluate never throws on a broken checker', () => {
  const fake = { easier: null, checks: () => { throw new Error('boom'); } };
  const res = E.evaluate(fake, 'x', 'normal');
  ok(!res.passed && /tripped/.test(res.results[0].text));
});

/* ---------- engine: progress, unlocks, skips ---------- */

function fresh() { return E.freshProgress(IDS); }

test('fresh progress: only lesson 1 is unlocked', () => {
  const p = fresh();
  eq(IDS.map((_, i) => E.isUnlocked(p, IDS, i)), IDS.map((_, i) => i === 0));
  eq(E.pickStart(p, IDS), 0);
  eq(E.doneCount(p, IDS), 0);
});

test('passing first try: done, next unlocked, bonus offered, firstTry true', () => {
  const p = fresh();
  E.markDone(p, IDS, 0);
  const r = p.lessons[IDS[0]];
  ok(r.done && r.firstTry && r.bonus === 'offered' && r.passedTries === 0, JSON.stringify(r));
  ok(E.isUnlocked(p, IDS, 1));
  ok(!E.isUnlocked(p, IDS, 2));
  eq(E.pickStart(p, IDS), 1);
  eq(E.doneCount(p, IDS), 1);
  const marks = E.lessonMarks(p, IDS, 0).map(m => m.kind);
  ok(marks.includes('first'), marks.join(','));
});

test('wrong tries before passing: no first-try bonus, extra help mark', () => {
  const p = fresh();
  E.recordWrong(p, IDS, 0); E.recordWrong(p, IDS, 0);
  p.lessons[IDS[0]].hints = 2;
  E.markDone(p, IDS, 0);
  const r = p.lessons[IDS[0]];
  ok(r.done && !r.firstTry && r.passedTries === 2 && r.bonus === 'none', JSON.stringify(r));
  const marks = E.lessonMarks(p, IDS, 0).map(m => m.kind);
  ok(marks.includes('help') && !marks.includes('first'), marks.join(','));
  ok(E.skipAheadTarget(IDS, 0) === 2);
});

test('easy path pass marks usedEasier and shows the easy mark', () => {
  const p = fresh();
  for (let i = 0; i < 3; i++) E.recordWrong(p, IDS, 0);
  const r = p.lessons[IDS[0]];
  r.easy = true; r.usedEasier = true; r.normalCode = 'old';
  E.markDone(p, IDS, 0);
  ok(r.done && !r.firstTry && r.usedEasier, JSON.stringify(r));
  const marks = E.lessonMarks(p, IDS, 0).map(m => m.kind);
  ok(marks.includes('easy'), marks.join(','));
});

test('a finished lesson keeps its done mark and first-try badge after later wrong runs', () => {
  const p = fresh();
  E.markDone(p, IDS, 0);
  E.recordWrong(p, IDS, 0); E.recordWrong(p, IDS, 0); E.recordWrong(p, IDS, 0);
  const r = p.lessons[IDS[0]];
  ok(r.done && r.firstTry && r.tried === 0 && r.bonus === 'offered', JSON.stringify(r));
});

test('skip ahead: jumps the next lesson, unlocks the one after', () => {
  const p = fresh();
  E.markDone(p, IDS, 0);
  eq(E.skipAheadTarget(IDS, 0), 2);
  const target = E.skipAhead(p, IDS, 0);
  eq(target, 2);
  ok(p.lessons[IDS[1]].skipped && p.lessons[IDS[1]].unlocked, 'middle lesson skipped + unlocked');
  ok(p.lessons[IDS[2]].unlocked, 'target unlocked');
  ok(!p.lessons[IDS[2]].skipped, 'target not skipped');
  ok(E.lessonMarks(p, IDS, 1).some(m => m.kind === 'skip'));
  ok(!p.lessons[IDS[3]].unlocked, 'lesson 4 still locked');
});

test('skip ahead is not offered near the end of the list', () => {
  eq(E.skipAheadTarget(IDS, 6), 8);
  eq(E.skipAheadTarget(IDS, 7), 9);
  eq(E.skipAheadTarget(IDS, 8), 10);
  eq(E.skipAheadTarget(IDS, 9), -1);
  eq(E.skipAheadTarget(IDS, 10), -1);
  eq(E.skipAhead(fresh(), IDS, 9), -1);
});

test('skipLesson marks the current lesson skipped and opens the next', () => {
  const p = fresh();
  const next = E.skipLesson(p, IDS, 0);
  eq(next, 1);
  ok(p.lessons[IDS[0]].skipped && !p.lessons[IDS[0]].done);
  ok(p.lessons[IDS[1]].unlocked);
  eq(E.lessonMarks(p, IDS, 0).map(m => m.kind).join(','), 'skip');
  eq(E.skipLesson(p, IDS, IDS.length - 1), -1);
});

test('jumpTo unlocks everything up to the target and marks the rest skipped', () => {
  const p = fresh();
  const at = E.jumpTo(p, IDS, 4);
  eq(at, 4);
  for (let i = 0; i < 5; i++) ok(E.isUnlocked(p, IDS, i), 'unlocked ' + i);
  for (let i = 0; i < 4; i++) ok(p.lessons[IDS[i]].skipped && !p.lessons[IDS[i]].done, 'skipped ' + i);
  ok(!p.lessons[IDS[4]].skipped);
  ok(!E.isUnlocked(p, IDS, 5));
  eq(E.pickStart(p, IDS), 4);
  eq(E.lessonMarks(p, IDS, 0).map(m => m.kind).join(','), 'skip');
});

test('jumping back to a skipped lesson un-skips it, jump index is clamped', () => {
  const p = fresh();
  E.jumpTo(p, IDS, 5);
  E.jumpTo(p, IDS, 2);
  ok(!p.lessons[IDS[2]].skipped && p.lessons[IDS[2]].unlocked);
  ok(p.lessons[IDS[3]].skipped, 'lesson after the new target stays skipped');
  eq(E.jumpTo(p, IDS, 999), IDS.length - 1);
  eq(E.jumpTo(p, IDS, -5), 0);
});

test('finishing every lesson leaves pickStart at -1 (all done)', () => {
  const p = fresh();
  for (let i = 0; i < IDS.length; i++) E.markDone(p, IDS, i);
  eq(E.doneCount(p, IDS), IDS.length);
  eq(E.pickStart(p, IDS), -1);
});

/* ---------- engine: storage + normalize ---------- */

test('normalizeProgress survives junk, missing lessons and wrong types', () => {
  const a = E.normalizeProgress(null, IDS);
  ok(a.lessons[IDS[0]].unlocked && !a.lessons[IDS[1]].unlocked);
  const b = E.normalizeProgress('garbage', IDS);
  ok(b.lessons[IDS[0]].unlocked);
  const c = E.normalizeProgress({ lessons: { [IDS[0]]: { unlocked: false, done: 'yes', tried: -4, hints: 'x', bonus: 'weird', code: 42, skipped: true }, [IDS[1]]: 'nope', unknown: { done: true } } }, IDS);
  const r = c.lessons[IDS[0]];
  ok(r.unlocked === true, 'first lesson always unlocked');
  ok(r.done === false && r.skipped === true && r.tried === 0 && r.hints === 0 && r.bonus === 'none' && r.code === null, JSON.stringify(r));
  ok(!('unknown' in c.lessons), 'unknown ids are dropped');
  const d = E.normalizeProgress({ lessons: { [IDS[1]]: { unlocked: true, skipped: true, done: true, tried: 2.7, hints: 500, bonus: 'done', bonusShown: true, code: 'x' } } }, IDS);
  const r2 = d.lessons[IDS[1]];
  ok(r2.done && !r2.skipped && r2.tried === 2 && r2.hints === 99 && r2.bonus === 'done' && r2.bonusShown && r2.code === 'x', JSON.stringify(r2));
});

test('loadJSON/saveJSON round trip, and broken json falls back', () => {
  const mem = {};
  const storage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  const p = fresh();
  E.markDone(p, IDS, 0);
  p.lessons[IDS[0]].code = '<h1>saved draft</h1>';
  ok(E.saveJSON(storage, E.PROGRESS_KEY, p));
  const back = E.normalizeProgress(E.loadJSON(storage, E.PROGRESS_KEY, null), IDS);
  ok(back.lessons[IDS[0]].done && back.lessons[IDS[0]].code === '<h1>saved draft</h1>');
  ok(E.isUnlocked(back, IDS, 1));
  mem[E.PROGRESS_KEY] = '{not json';
  eq(E.loadJSON(storage, E.PROGRESS_KEY, 'fallback'), 'fallback');
});

test('storage that throws never breaks saving or loading', () => {
  const bad = { getItem() { throw new Error('nope'); }, setItem() { throw new Error('nope'); }, removeItem() {} };
  eq(E.loadJSON(bad, 'k', 'fb'), 'fb');
  eq(E.saveJSON(bad, 'k', { a: 1 }), false);
  const s = E.getStorage();
  ok(typeof s.getItem === 'function' && typeof s.setItem === 'function');
});

/* ---------- engine: preview + export ---------- */

test('previewDoc wraps a snippet and keeps a full document', () => {
  const frag = E.previewDoc('<h1>hi</h1>');
  ok(/^<!doctype html>/i.test(frag) && frag.includes('<h1>hi</h1>') && frag.includes('<base target="_blank">') && frag.includes('window.onerror'), frag.slice(0, 80));
  const full = E.previewDoc('<!doctype html><html><head><title>x</title></head><body><p>hi</p></body></html>');
  ok(full.startsWith('<!doctype html>') && full.includes('<base target="_blank">') && full.includes('<p>hi</p>') && !/^<!doctype html><!doctype/i.test(full));
  const headless = E.previewDoc('<html><body>hi</body></html>');
  ok(headless.includes('window.onerror') && headless.includes('hi'));
});

test('fullDoc wraps snippets and leaves full pages alone', () => {
  const wrapped = E.fullDoc('<h1>mine</h1>');
  ok(/^<!doctype html>/i.test(wrapped) && wrapped.includes('<h1>mine</h1>') && wrapped.includes('</html>'));
  const doc = '<!doctype html>\n<html><head></head><body>as is</body></html>';
  eq(E.fullDoc(doc), doc);
});

/* ---------- lesson 9: keep it tidy ---------- */

const tidyStarter = byId('tidy-code').starter;
const goodTidy = `<style>
  /* sticker styles */
  .sticker { background: #c9c3f2; padding: 10px; border: 2px solid #1a1a1e; }
</style>

<!-- the sticker wall -->
<h1>my sticker wall</h1>

<p class="sticker">star sticker</p>
<p class="sticker">moon sticker</p>
<p class="sticker">frog sticker</p>`;
test('L9 tidy: good answer passes', () => {
  const r = evalNormal('tidy-code', goodTidy);
  ok(r.passed, texts(r));
});
test('L9 tidy: starter fails on comments, class and inline styles', () => {
  const r = evalNormal('tidy-code', tidyStarter);
  ok(!r.passed);
  const t = texts(r);
  ok(/no shared class/.test(t) && /still 3 style/.test(t) && /html comment/.test(t) && /css comment/.test(t), t);
});
test('L9 tidy: class with no css rule fails', () => {
  const r = evalNormal('tidy-code', goodTidy.replace(/\.sticker \{[^\n]*\n/, ''));
  ok(!r.passed && /no shared class/.test(texts(r)), texts(r));
});
test('L9 tidy: two inline styles left fails, one is fine', () => {
  const two = goodTidy.replace('<p class="sticker">moon', '<p class="sticker" style="color: red;">moon').replace('<p class="sticker">frog', '<p class="sticker" style="color: blue;">frog');
  const r = evalNormal('tidy-code', two);
  ok(!r.passed && /still 2 style/.test(texts(r)), texts(r));
  ok(evalNormal('tidy-code', goodTidy.replace('<p class="sticker">moon', '<p class="sticker" style="color: red;">moon')).passed);
});
test('L9 tidy: removing stickers fails', () => {
  const r = evalNormal('tidy-code', '<style>/* x */ .sticker { padding: 4px; }</style><!-- hi --><h1>wall</h1><p class="sticker">one</p>');
  ok(!r.passed && /have 1 sticker paragraph/.test(texts(r)), texts(r));
});
test('L9 tidy: easy mode needs the class on all three p and no inline styles', () => {
  ok(evalEasy('tidy-code', goodTidy).passed);
  ok(!evalEasy('tidy-code', tidyStarter).passed);
  const oneLeft = goodTidy.replace('<p class="sticker">star sticker</p>', '<p style="color: red;">star sticker</p>');
  ok(!evalEasy('tidy-code', oneLeft).passed);
});
test('L9 tidy: bonus needs a comment at the very top', () => {
  const l = byId('tidy-code');
  ok(!E.evaluateBonus(l, goodTidy));
  ok(E.evaluateBonus(l, '<!-- my sticker wall page -->\n' + goodTidy));
});

/* ---------- lesson 10: plan first, then build ---------- */

const planStarter = byId('plan-first').starter;
const goodPlan = `<!-- my plan
  what it is: a page about my cat
  who it is for: my family
  what it needs: three facts and a button
  build first: the heading and one fact
-->

<h1>biscuit the cat</h1>
<p>she sleeps 19 hours a day.</p>
<ul><li>nap spot one</li><li>nap spot two</li></ul>`;
test('L10 plan: good answer passes', () => {
  const r = evalNormal('plan-first', goodPlan);
  ok(r.passed, texts(r));
});
test('L10 plan: starter fails on the plan, heading and paragraph', () => {
  const r = evalNormal('plan-first', planStarter);
  ok(!r.passed);
  const t = texts(r);
  ok(/all "\.\.\."/.test(t) && /my project/.test(t) && /start building/.test(t), t);
});
test('L10 plan: empty plan lines are named', () => {
  const r = evalNormal('plan-first', planStarter.replace('what it is: ...', 'what it is: a cat page').replace('what it needs: ...', 'what it needs: '));
  ok(!r.passed && /still empty: who it is for, what it needs, build first/.test(texts(r)), texts(r));
});
test('L10 plan: needs one more build thing (list, link, button, picture)', () => {
  const r = evalNormal('plan-first', goodPlan.replace('<ul><li>nap spot one</li><li>nap spot two</li></ul>', ''));
  ok(!r.passed && /one more thing/.test(texts(r)), texts(r));
  ok(evalNormal('plan-first', goodPlan.replace(/<ul>[\s\S]*<\/ul>/, '<button>boop</button>')).passed);
  ok(evalNormal('plan-first', goodPlan.replace(/<ul>[\s\S]*<\/ul>/, '<a href="https://example.com">cats</a>')).passed);
  ok(evalNormal('plan-first', goodPlan.replace(/<ul>[\s\S]*<\/ul>/, '<img src="https://picsum.photos/200/150" alt="a cat">')).passed);
});
test('L10 plan: easy mode only needs two plan lines, a heading and a paragraph', () => {
  const easy = planStarter.replace('what it is: ...', 'what it is: a frog page').replace('build first: ...', 'build first: a heading').replace('<h1>my project</h1>', '<h1>frog page</h1>\n<p>frogs are great.</p>');
  const r = evalEasy('plan-first', easy);
  ok(r.passed, texts(r));
  ok(!evalEasy('plan-first', planStarter).passed);
});
test('L10 plan: bonus needs a to-do list on the page with a crossed-out item', () => {
  const l = byId('plan-first');
  ok(!E.evaluateBonus(l, goodPlan));
  ok(E.evaluateBonus(l, goodPlan.replace('<ul><li>nap spot one</li><li>nap spot two</li></ul>', '<ul><li><s>pick a title</s></li><li>add a photo</li></ul>')));
});

/* ---------- engine: sandbox pages, planner, storage separation ---------- */

function memStorage() {
  const mem = {};
  return { mem, getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
}

test('sandbox pages: add, rename, switch, delete, limit, file names', () => {
  const s = E.freshSandbox();
  const a = E.addPage(s, 'my pet page', 'pet', '<p>pet</p>');
  const b = E.addPage(s, '  my game  ', 'game', '<p>game</p>');
  const c = E.addPage(s, '', 'blank', '');
  ok(a.id === 'p1' && b.id === 'p2' && c.id === 'p3' && c.name === 'my page 3');
  ok(b.name === 'my game' && s.activeId === 'p3');
  ok(E.renamePage(s, 'p2', 'my star game') && E.getPage(s, 'p2').name === 'my star game');
  ok(!E.renamePage(s, 'p2', '   ') && E.getPage(s, 'p2').name === 'my star game');
  ok(E.deletePage(s, 'p3') && s.activeId === 'p2' && s.pages.length === 2);
  ok(E.activePage(s).id === 'p2');
  ok(!E.deletePage(s, 'nope'));
  for (let i = 0; i < 20; i++) E.addPage(s, 'extra ' + i, 'blank', '');
  eq(s.pages.length, E.MAX_PAGES);
  ok(E.deletePage(s, 'p1') && E.addPage(s, 'new one', 'blank', 'x').id === 'p1', 'freed id gets reused');
  eq(E.pageFileName('my pet page'), 'my-pet-page.html');
  eq(E.pageFileName('  '), 'my-own-site.html');
  eq(E.pageFileName("Bob's BIG page!!"), 'bob-s-big-page.html');
});

test('sandbox normalize survives junk and caps the pages', () => {
  const s = E.normalizeSandbox(null);
  ok(s.pages.length === 0 && s.planner.todos.length === 0 && s.activeId === null);
  ok(E.normalizeSandbox('garbage').pages.length === 0);
  const raw = { pages: ['nope', { id: 'p1', name: '  ', code: 5 }, { id: 'p1', name: 'dup', code: '<p>x</p>' }, { name: 'no id' }], activeId: 'zzz', planner: { title: 5, goal: 'g', todos: ['x', { text: '' }, { text: ' one ', done: 'yes' }, { text: 'two', done: true }] } };
  const s2 = E.normalizeSandbox(raw);
  eq(s2.pages.map(p => p.name), ['my page', 'dup', 'no id']);
  eq(new Set(s2.pages.map(p => p.id)).size, 3);
  ok(s2.activeId === s2.pages[0].id);
  eq(s2.planner.title, '');
  eq(s2.planner.goal, 'g');
  eq(s2.planner.todos.map(t => [t.text, t.done]), [['one', false], ['two', true]]);
  const many = E.normalizeSandbox({ pages: Array.from({ length: 30 }, (_, i) => ({ name: 'p' + i, code: '' })) });
  eq(many.pages.length, E.MAX_PAGES);
});

test('planner to-dos: add, toggle, delete, cap', () => {
  const s = E.freshSandbox();
  const t1 = E.addTodo(s, '  pick a name  ');
  const t2 = E.addTodo(s, 'add a picture');
  ok(t1.id === 't1' && t1.text === 'pick a name' && !t1.done);
  ok(t2.id === 't2');
  ok(E.addTodo(s, '   ') === null);
  ok(E.toggleTodo(s, 't1') && s.planner.todos[0].done);
  ok(E.toggleTodo(s, 't1') && !s.planner.todos[0].done);
  ok(!E.toggleTodo(s, 'nope'));
  ok(E.deleteTodo(s, 't1') && s.planner.todos.length === 1 && s.planner.todos[0].text === 'add a picture');
  ok(!E.deleteTodo(s, 'nope'));
  for (let i = 0; i < 50; i++) E.addTodo(s, 'thing ' + i);
  eq(s.planner.todos.length, E.MAX_TODOS);
  ok(E.addTodo(s, 'one too many') === null);
});

test('start over clears lesson progress and leaves sandbox pages + planner untouched', () => {
  const st = memStorage();
  const progress = fresh();
  E.markDone(progress, IDS, 0);
  E.saveJSON(st, E.PROGRESS_KEY, progress);
  const sandbox = E.freshSandbox();
  E.addPage(sandbox, 'my pet page', 'pet', '<h1>nibbles</h1>');
  E.addTodo(sandbox, 'add a photo');
  sandbox.planner.title = 'nibbles fan club';
  E.saveJSON(st, E.SANDBOX_KEY, sandbox);
  const sandboxBefore = st.getItem(E.SANDBOX_KEY);

  const after = E.resetProgressIn(st, IDS);
  ok(E.doneCount(after, IDS) === 0 && E.pickStart(after, IDS) === 0);
  eq(E.doneCount(E.normalizeProgress(E.loadJSON(st, E.PROGRESS_KEY, null), IDS), IDS), 0);
  eq(st.getItem(E.SANDBOX_KEY), sandboxBefore, 'sandbox save must not change on lesson reset');
  const kept = E.normalizeSandbox(E.loadJSON(st, E.SANDBOX_KEY, null));
  eq(kept.pages.map(p => p.name), ['my pet page']);
  eq(kept.pages[0].code, '<h1>nibbles</h1>');
  ok(kept.planner.title === 'nibbles fan club' && kept.planner.todos.length === 1);
  ok(E.PROGRESS_KEY !== E.SANDBOX_KEY);
});

test('jumping ahead and skipping never write the sandbox key', () => {
  const st = memStorage();
  E.saveJSON(st, E.SANDBOX_KEY, E.freshSandbox());
  const before = st.getItem(E.SANDBOX_KEY);
  const p = fresh();
  E.jumpTo(p, IDS, 6);
  E.skipAhead(p, IDS, 6);
  E.skipLesson(p, IDS, 0);
  E.saveJSON(st, E.PROGRESS_KEY, p);
  eq(st.getItem(E.SANDBOX_KEY), before);
});

test('old progress without the new lessons opens the lessons before the furthest open one', () => {
  const oldIds = IDS.filter(id => id !== 'tidy-code' && id !== 'plan-first');
  const oldProgress = E.freshProgress(oldIds);
  oldProgress.lessons['build-your-own'].unlocked = true;
  oldProgress.lessons['build-your-own'].done = true;
  const up = E.normalizeProgress(oldProgress, IDS);
  IDS.forEach(id => ok(up.lessons[id].unlocked, id + ' should be unlocked'));
  ok(up.lessons['build-your-own'].done);
  ok(!up.lessons['tidy-code'].done && !up.lessons['plan-first'].done);
  const freshP = E.normalizeProgress(null, IDS);
  ok(freshP.lessons[IDS[0]].unlocked && !freshP.lessons[IDS[1]].unlocked, 'fresh progress still only opens lesson 1');
});

/* ---------- engine: tidy helper ---------- */

test('tidyTips reports unclosed tags', () => {
  const tips = E.tidyTips('<h2>title</h2>\n<p>one\n<p>two</p>');
  ok(tips.some(t => t.kind === 'unclosed' && /<p>/.test(t.text)), JSON.stringify(tips));
});
test('tidyTips reports big gaps of empty lines', () => {
  const tips = E.tidyTips('<h1>hi</h1>\n\n\n\n<p>one</p>\n\n\n\n\n<p>two</p>');
  ok(tips.some(t => t.kind === 'blank'), JSON.stringify(tips));
  ok(!E.tidyTips('<h1>hi</h1>\n\n<p>one</p>').some(t => t.kind === 'blank'), 'one normal blank line is fine');
});
test('tidyTips reports repeated lines and repeated inline styles', () => {
  const line = '<p class="box">same sticker</p>';
  const repeatedLine = E.tidyTips('<h1>wall</h1>\n' + [line, line, line, line].join('\n'));
  ok(repeatedLine.some(t => t.kind === 'repeat' && /shows up 4 times/.test(t.text)), JSON.stringify(repeatedLine));
  const style = 'style="background: #c9c3f2; padding: 10px;"';
  const repeatedStyle = E.tidyTips('<h1>wall</h1>\n<p ' + style + '>a</p>\n<p ' + style + '>b</p>\n<p ' + style + '>c</p>');
  ok(repeatedStyle.some(t => t.kind === 'repeat' && /css class/.test(t.text)), JSON.stringify(repeatedStyle));
});
test('tidyTips asks for comments in bigger projects, but not in tiny snippets', () => {
  const long = '<h1>my big page</h1>\n' + Array.from({ length: 8 }, (_, i) => '<p>paragraph number ' + i + ' with a few words</p>').join('\n');
  ok(E.tidyTips(long).some(t => t.kind === 'comment'), 'should ask for a comment');
  ok(!E.tidyTips('<h1>tiny</h1>').some(t => t.kind === 'comment'), 'tiny snippet needs no comment');
  ok(!E.tidyTips('<!-- my page -->\n' + long).some(t => t.kind === 'comment'), 'a comment is enough');
});
test('tidyTips is quiet on clean code', () => {
  const clean = '<!-- my page -->\n<h1>hi</h1>\n<p>one sentence here.</p>\n<p>another sentence here.</p>\n';
  eq(E.tidyTips(clean), []);
});

/* ---------- summary ---------- */

console.log('\nunit tests: ' + passed + ' passed, ' + failed + ' failed');
if (failed) {
  console.log('\nfailures:');
  failures.forEach(f => console.log('  ✗ ' + f));
  process.exit(1);
}

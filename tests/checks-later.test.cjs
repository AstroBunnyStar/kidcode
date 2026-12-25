/* lesson checks part 2: build your own, keep it tidy, brainstorm. run through unit.test.cjs. */
'use strict';

module.exports = function (T) {
  const { test, ok, eq, evalNormal, evalEasy, texts, E, byId } = T;

  /* ---------- lesson 11 (old lesson 9): build your own ---------- */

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

  /* ---------- lesson 10: brainstorm first, then build ---------- */

  const brainstormStarter = byId('brainstorm').starter;
  const goodBrainstorm = `<!-- pick: a page about my cat
     first version: just the heading and three facts -->

<h1>my idea list</h1>
<ul>
  <li>my cat</li>
  <li>my left shoe</li>
  <li>why cereal is soup</li>
  <li>a page that says hi 100 times</li>
  <li>the moon, but pink</li>
</ul>`;
  test('L10 brainstorm: good answer passes', () => {
    const r = evalNormal('brainstorm', goodBrainstorm);
    ok(r.passed, texts(r));
  });
  test('L10 brainstorm: starter fails on the idea count and the pick', () => {
    const r = evalNormal('brainstorm', brainstormStarter);
    ok(!r.passed);
    const t = texts(r);
    ok(/0 ideas/.test(t) && /no pick yet/.test(t), t);
  });
  test('L10 brainstorm: the untouched starter idea does not count', () => {
    const code = goodBrainstorm.replace('<li>the moon, but pink</li>', '<li>my first idea</li>');
    const r = evalNormal('brainstorm', code);
    ok(!r.passed && /4 ideas/.test(texts(r)) && /add 1 more/.test(texts(r)), texts(r));
  });
  test('L10 brainstorm: four ideas fails with a kind count message', () => {
    const r = evalNormal('brainstorm', goodBrainstorm.replace('  <li>the moon, but pink</li>\n', ''));
    ok(!r.passed && /4 ideas/.test(texts(r)) && /silly ideas count/.test(texts(r)), texts(r));
  });
  test('L10 brainstorm: an unclosed list gets the closing tag message', () => {
    const r = evalNormal('brainstorm', goodBrainstorm.replace('</ul>', ''));
    ok(!r.passed && /closing <\/ul>/.test(texts(r)), texts(r));
  });
  test('L10 brainstorm: a pick without a first version fails, and the other way round too', () => {
    const noFirst = evalNormal('brainstorm', goodBrainstorm.replace('first version: just the heading and three facts', 'first version: ...'));
    ok(!noFirst.passed && /now shrink it/.test(texts(noFirst)), texts(noFirst));
    const noPick = evalNormal('brainstorm', goodBrainstorm.replace('pick: a page about my cat', 'pick: ...'));
    ok(!noPick.passed && /type your favourite idea after pick:/.test(texts(noPick)), texts(noPick));
  });
  test('L10 brainstorm: easy mode needs three ideas and only a pick', () => {
    const easyStarter = byId('brainstorm').easier.starter;
    ok(!evalEasy('brainstorm', easyStarter).passed);
    const easyCode = `<!-- pick: frogs -->\n<h1>ideas</h1><ul><li>frogs</li><li>my shoe</li><li>cereal soup</li></ul>`;
    ok(evalEasy('brainstorm', easyCode).passed, texts(evalEasy('brainstorm', easyCode)));
    ok(!evalNormal('brainstorm', easyCode).passed, 'the normal task still wants five ideas and a first version');
  });
  test('L10 brainstorm: bonus needs five ideas plus one crossed-out idea', () => {
    const l = byId('brainstorm');
    ok(!E.evaluateBonus(l, goodBrainstorm));
    ok(E.evaluateBonus(l, goodBrainstorm.replace('<li>my left shoe</li>', '<li><s>my left shoe</s></li>')));
  });
  test('L10 brainstorm: the final lesson points at the brainstorm lesson', () => {
    ok(/lesson\.html\?id=brainstorm/.test(byId('build-your-own').read.join(' ')), 'build your own should link to brainstorm');
  });
  test('L10 brainstorm: it sits in the same slot, so unlock order and badges still work', () => {
    const p = E.freshProgress(T.IDS);
    for (let i = 0; i < 9; i++) E.markDone(p, T.IDS, i);
    ok(E.isUnlocked(p, T.IDS, 9) && !E.isUnlocked(p, T.IDS, 10), 'lesson 10 opens after lesson 9');
    E.markDone(p, T.IDS, 9);
    ok(E.isUnlocked(p, T.IDS, 10), 'lesson 11 opens after brainstorm');
    ok(E.lessonMarks(p, T.IDS, 9).some(m => m.kind === 'first'), 'first try badge on brainstorm');
  });
};

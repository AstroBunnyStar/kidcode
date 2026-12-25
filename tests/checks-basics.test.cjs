/* lesson checks part 1: the lesson list shape and lessons 1 to 8. run through unit.test.cjs. */
'use strict';

module.exports = function (T) {
  const { test, ok, eq, evalNormal, evalEasy, texts, LESSONS, E, IDS, byId } = T;

  /* ---------- structure ---------- */

  test('there are 11 lessons in the expected order', () => {
    eq(IDS, ['what-is-html', 'headings-and-paragraphs', 'lists-and-links', 'images', 'css-colors-fonts', 'boxes-and-layout', 'buttons', 'js-click-change', 'tidy-code', 'brainstorm', 'build-your-own']);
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
    const blob = JSON.stringify(LESSONS) + require('fs').readFileSync(require('path').join(__dirname, '..', 'README.md'), 'utf8');
    ok(!/\u2014/.test(blob), 'found an em dash');
    ok(!/elevate/i.test(blob), 'found corporate speak');
  });

  test('the copy has no leftover planner talk or the old in-game name', () => {
    const blob = JSON.stringify(LESSONS) + require('fs').readFileSync(require('path').join(__dirname, '..', 'README.md'), 'utf8');
    ok(!/project planner/i.test(blob), 'planner should be gone');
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
};

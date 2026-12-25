/* engine tests: adaptive rules, progress, storage, old saves, sandbox pages, tidy helper, undo history.
   run through unit.test.cjs. */
'use strict';

module.exports = function (T) {
  const { test, ok, eq, LESSONS, E, IDS, byId } = T;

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

  /* ---------- engine: sandbox pages, old saves, reset separation ---------- */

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
    ok(s.pages.length === 0 && s.activeId === null && !('planner' in s));
    ok(E.normalizeSandbox('garbage').pages.length === 0);
    const raw = { pages: ['nope', { id: 'p1', name: '  ', code: 5 }, { id: 'p1', name: 'dup', code: '<p>x</p>' }, { name: 'no id' }], activeId: 'zzz' };
    const s2 = E.normalizeSandbox(raw);
    eq(s2.pages.map(p => p.name), ['my page', 'dup', 'no id']);
    eq(new Set(s2.pages.map(p => p.id)).size, 3);
    ok(s2.activeId === s2.pages[0].id);
    const many = E.normalizeSandbox({ pages: Array.from({ length: 30 }, (_, i) => ({ name: 'p' + i, code: '' })) });
    eq(many.pages.length, E.MAX_PAGES);
  });

  test('the site has no planner or to-do helpers left in the engine', () => {
    ['normalizePlanner', 'addTodo', 'toggleTodo', 'deleteTodo', 'MAX_TODOS'].forEach(k => ok(!(k in E), k + ' should be gone'));
  });

  test('old saves with planner data load fine and quietly drop it', () => {
    const raw = {
      v: 2, activeId: 'p1',
      pages: [{ id: 'p1', name: 'my pet page', template: 'pet', code: '<h1>nibbles</h1>' }],
      planner: { title: 'nibbles fan club', goal: 'for my friends', todos: [{ id: 't1', text: 'add a photo', done: true }] }
    };
    const s = E.normalizeSandbox(raw);
    eq(s.pages.map(p => p.name), ['my pet page']);
    eq(s.pages[0].code, '<h1>nibbles</h1>');
    ok(!('planner' in s), 'planner data is dropped');
    ok(!JSON.stringify(s).includes('nibbles fan club'));
    /* a junk planner value does not break the load either */
    const s2 = E.normalizeSandbox({ pages: [{ id: 'p1', name: 'x', code: 'y' }], planner: 'nonsense' });
    eq(s2.pages.length, 1);
    ok(!('planner' in s2));
  });

  test('start over clears lesson progress and leaves sandbox pages untouched', () => {
    const st = memStorage();
    const progress = fresh();
    E.markDone(progress, IDS, 0);
    E.saveJSON(st, E.PROGRESS_KEY, progress);
    const sandbox = E.freshSandbox();
    E.addPage(sandbox, 'my pet page', 'pet', '<h1>nibbles</h1>');
    E.saveJSON(st, E.SANDBOX_KEY, sandbox);
    const sandboxBefore = st.getItem(E.SANDBOX_KEY);

    const after = E.resetProgressIn(st, IDS);
    ok(E.doneCount(after, IDS) === 0 && E.pickStart(after, IDS) === 0);
    eq(E.doneCount(E.normalizeProgress(E.loadJSON(st, E.PROGRESS_KEY, null), IDS), IDS), 0);
    eq(st.getItem(E.SANDBOX_KEY), sandboxBefore, 'sandbox save must not change on lesson reset');
    const kept = E.normalizeSandbox(E.loadJSON(st, E.SANDBOX_KEY, null));
    eq(kept.pages.map(p => p.name), ['my pet page']);
    eq(kept.pages[0].code, '<h1>nibbles</h1>');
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
    const oldIds = IDS.filter(id => id !== 'tidy-code' && id !== 'brainstorm');
    const oldProgress = E.freshProgress(oldIds);
    oldProgress.lessons['build-your-own'].unlocked = true;
    oldProgress.lessons['build-your-own'].done = true;
    const up = E.normalizeProgress(oldProgress, IDS);
    IDS.forEach(id => ok(up.lessons[id].unlocked, id + ' should be unlocked'));
    ok(up.lessons['build-your-own'].done);
    ok(!up.lessons['tidy-code'].done && !up.lessons['brainstorm'].done);
    const freshP = E.normalizeProgress(null, IDS);
    ok(freshP.lessons[IDS[0]].unlocked && !freshP.lessons[IDS[1]].unlocked, 'fresh progress still only opens lesson 1');
  });

  test('old plan-first progress counts as the new brainstorm lesson', () => {
    const saved = { v: 1, last: 'plan-first', lessons: {
      'tidy-code': { unlocked: true, done: true, tried: 0, passedTries: 0, firstTry: true, bonus: 'done' },
      'plan-first': { unlocked: true, done: true, tried: 1, passedTries: 1, hints: 2, bonus: 'none', code: '<!-- my plan -->\n<h1>my project</h1>' },
      'build-your-own': { unlocked: true }
    } };
    const up = E.normalizeProgress(saved, IDS);
    const r = up.lessons['brainstorm'];
    ok(r.unlocked && r.done && r.tried === 1 && r.passedTries === 1 && r.hints === 2, JSON.stringify(r));
    ok(r.code === null, 'the old plan draft is dropped so the new starter shows');
    ok(E.isUnlocked(up, IDS, IDS.length - 1), 'the lesson after it stays unlocked');
    ok(!('plan-first' in up.lessons), 'the old id is not a lesson any more');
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

  /* ---------- engine: editor undo / redo history ---------- */

  test('history: typing bursts are one undo step, undo and redo walk the steps', () => {
    const h = E.createHistory();
    h.reset('<h1>hi</h1>');
    ok(!h.canUndo() && !h.canRedo());
    ok(h.undo() === null && h.redo() === null);
    h.record('<h1>hi</h1>a', 1000);
    h.record('<h1>hi</h1>ab', 1100);
    h.record('<h1>hi</h1>abc', 1200);
    ok(h.canUndo() && !h.canRedo());
    eq(h.value(), '<h1>hi</h1>abc');
    h.record('<p>new line</p>', 5000);
    eq(h.undo(), '<h1>hi</h1>abc');
    eq(h.undo(), '<h1>hi</h1>');
    ok(!h.canUndo());
    eq(h.undo(), null);
    ok(h.canRedo());
    eq(h.redo(), '<h1>hi</h1>abc');
    eq(h.redo(), '<p>new line</p>');
    ok(!h.canRedo());
    eq(h.redo(), null);
  });

  test('history: new typing clears redo, and the same text is not a new step', () => {
    const h = E.createHistory();
    h.reset('one');
    h.record('two', 1000);
    eq(h.undo(), 'one');
    ok(h.canRedo());
    h.record('three', 5000);
    ok(!h.canRedo(), 'typing after undo drops the redo branch');
    eq(h.undo(), 'one');
    ok(!h.record('one', 9000), 'the same text makes no step');
    ok(h.canRedo(), 'redo still holds the undone step');
    eq(h.redo(), 'three');
  });

  test('history: reset clears both stacks (reset is not an undo step)', () => {
    const h = E.createHistory();
    h.reset('old');
    h.record('typed', 1000);
    ok(h.canUndo());
    h.reset('starter');
    ok(!h.canUndo() && !h.canRedo());
    eq(h.value(), 'starter');
    eq(h.undo(), null);
  });

  test('history: the stack has a limit and keeps the newest steps', () => {
    const h = E.createHistory(3);
    h.reset('0');
    [1, 2, 3, 4, 5, 6].forEach(n => h.record(String(n), n * 5000));
    eq(h.undo(), '5'); eq(h.undo(), '4'); eq(h.undo(), '3');
    ok(!h.canUndo(), 'older steps fall off the end');
  });

  test('history: empty or missing text is safe', () => {
    const h = E.createHistory();
    h.reset(null);
    eq(h.value(), '');
    ok(h.record('x'));
    eq(h.undo(), '');
    eq(h.redo(), 'x');
    ok(h.record(undefined), 'missing text counts as an empty editor');
    eq(h.value(), '');
    ok(!h.record(null), 'null is empty too, so no new step');
    ok(typeof E.createHistory(0).undo === 'function');
  });
};
